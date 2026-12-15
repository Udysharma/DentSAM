import { useCallback, useEffect, useState } from 'react';

const SEEN_KEY = 'dentsam-preloaded';

/** Full-screen intro that slides up once per browser session, skippable via click or Escape. */
export default function Preloader() {
  const [mounted, setMounted] = useState(() => !sessionStorage.getItem(SEEN_KEY));
  const [leaving, setLeaving] = useState(false);

  const dismiss = useCallback(() => {
    setLeaving(true);
    window.setTimeout(() => setMounted(false), 700);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    sessionStorage.setItem(SEEN_KEY, '1');
    const slide = window.setTimeout(() => setLeaving(true), 1400);
    const remove = window.setTimeout(() => setMounted(false), 2200);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        dismiss();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(slide);
      window.clearTimeout(remove);
      window.removeEventListener('keydown', onKey);
    };
  }, [mounted, dismiss]);

  if (!mounted) return null;

  return (
    <div
      className={`preloader${leaving ? ' is-leaving' : ''}`}
      role="status"
      aria-label="Loading DentSAM"
      onClick={dismiss}
      style={{ cursor: 'pointer' }}
    >
      <video autoPlay loop muted playsInline>
        <source src="/loader.mp4?v=4x" type="video/mp4" />
      </video>
      <div className="preloader__shade" />
      <div className="preloader__copy">
        <h1>
          DENT<span>SAM</span>
        </h1>
        <p>AI Dental Diagnostics</p>
        <small>Calibrating detection models · Click or Esc to skip</small>
      </div>
    </div>
  );
}
