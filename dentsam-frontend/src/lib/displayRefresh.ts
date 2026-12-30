const STANDARD_RATES = [60, 75, 90, 120, 144, 165, 240, 360];

/**
 * Snap a measured frame rate (Hz) to the closest standard panel refresh rate
 * when within 8% tolerance, clamped to [30, 360] Hz.
 */
export function snapRefreshRate(measuredHz: number): number {
  if (!Number.isFinite(measuredHz) || measuredHz <= 0) return 60;
  const clamped = Math.max(30, Math.min(360, measuredHz));
  for (const std of STANDARD_RATES) {
    if (Math.abs(clamped - std) <= std * 0.08) {
      return std;
    }
  }
  return Math.round(clamped);
}

/**
 * Frame-rate-independent lerp factor calibrated from a 60Hz reference alpha.
 * Keeps pointer smoothing identical on 60Hz, 120Hz, 144Hz, and 240Hz displays.
 */
export function frameLerp(alphaAt60Hz: number, dtSeconds: number): number {
  const safeDt = Math.max(0.001, Math.min(0.1, dtSeconds));
  const clampedAlpha = Math.max(0, Math.min(0.99, alphaAt60Hz));
  return 1 - Math.pow(1 - clampedAlpha, safeDt * 60);
}

/**
 * Sample live requestAnimationFrame intervals to match display refresh rate
 * and expose it on :root (--display-hz, --frame-ms, data-refresh-hz).
 */
export function observeDisplayRefreshRate(onChange?: (hz: number) => void): () => void {
  if (typeof window === 'undefined' || typeof requestAnimationFrame === 'undefined') {
    return () => {};
  }

  let rafId = 0;
  let timerId = 0;
  let lastHz = 0;

  const measure = () => {
    if (document.visibilityState !== 'visible') return;
    cancelAnimationFrame(rafId);

    const deltas: number[] = [];
    let prev = 0;
    let frames = 0;

    const sample = (ts: number) => {
      if (prev > 0) {
        const dt = ts - prev;
        if (dt >= 2 && dt <= 50) {
          deltas.push(dt);
        }
      }
      prev = ts;
      frames += 1;

      if (frames < 20 && deltas.length < 16) {
        rafId = requestAnimationFrame(sample);
        return;
      }

      if (deltas.length >= 6) {
        deltas.sort((a, b) => a - b);
        const medianMs = deltas[Math.floor(deltas.length / 2)];
        const hz = snapRefreshRate(1000 / medianMs);
        if (hz !== lastHz) {
          lastHz = hz;
          const root = document.documentElement;
          root.dataset.refreshHz = String(hz);
          root.style.setProperty('--display-hz', String(hz));
          root.style.setProperty('--frame-ms', `${(1000 / hz).toFixed(2)}ms`);
          onChange?.(hz);
        }
      }
    };

    rafId = requestAnimationFrame(sample);
  };

  const scheduleMeasure = () => {
    window.clearTimeout(timerId);
    timerId = window.setTimeout(measure, 180);
  };

  measure();
  window.addEventListener('resize', scheduleMeasure, { passive: true });
  document.addEventListener('visibilitychange', scheduleMeasure);

  return () => {
    cancelAnimationFrame(rafId);
    window.clearTimeout(timerId);
    window.removeEventListener('resize', scheduleMeasure);
    document.removeEventListener('visibilitychange', scheduleMeasure);
  };
}
