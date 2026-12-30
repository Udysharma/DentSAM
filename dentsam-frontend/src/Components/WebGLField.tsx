import { useEffect, useRef, useState } from 'react';
import { useTheme } from '../context/ThemeContext';
import { frameLerp } from '../lib/displayRefresh';

interface WebGLFieldProps {
  mode?: 0 | 1 | 2 | 3 | 4;
  tone?: 'auto' | 'dark' | 'light';
  className?: string;
}

interface DustPoint {
  theta: number;
  radius: number;
  yFrac: number;
  speed: number;
  size: number;
  red: boolean;
}

const DUST_POINTS: DustPoint[] = Array.from({ length: 36 }, (_, i) => ({
  theta: ((i * 2.39996) % (Math.PI * 2)),
  radius: 0.72 + ((i * 17) % 55) / 100,
  yFrac: (((i * 31) % 100) / 100 - 0.5) * 1.35,
  speed: 0.14 + ((i * 7) % 15) * 0.014,
  size: 1 + (i % 3) * 0.4,
  red: i % 6 === 0,
}));

const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

/**
 * DentSAM 3D Generative Volumetric Tooth Tomography & Clinical Telemetry Canvas
 * Pure 60fps 3D perspective renderer calibrated to Bone/Ink/Vermilion design tokens.
 */
export default function WebGLField({ mode = 0, tone = 'auto', className = '' }: WebGLFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const { theme } = useTheme();
  const isDarkRef = useRef(tone === 'dark' || (tone === 'auto' && theme === 'dark'));

  useEffect(() => {
    isDarkRef.current = tone === 'dark' || (tone === 'auto' && theme === 'dark');
  }, [theme, tone]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };

    const onPointerMove = (e: PointerEvent) => {
      pointer.tx = e.clientX / Math.max(window.innerWidth, 1);
      pointer.ty = e.clientY / Math.max(window.innerHeight, 1);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    let width = 1;
    let height = 1;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const bounds = canvas.getBoundingClientRect();
      width = Math.max(1, bounds.width);
      height = Math.max(1, bounds.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    setReady(true);

    let rafId = 0;
    let lastTime = 0;

    const render = (time: number) => {
      if (document.visibilityState === 'visible') {
        const dt = lastTime > 0 ? (time - lastTime) / 1000 : 1 / 60;
        lastTime = time;
        const smooth = frameLerp(0.055, dt);

        const dark = isDarkRef.current;
        pointer.x += (pointer.tx - pointer.x) * smooth;
        pointer.y += (pointer.ty - pointer.y) * smooth;

        ctx.clearRect(0, 0, width, height);

        const ink = dark ? '241, 238, 230' : '17, 17, 15';
        const vermilion = dark ? '255, 69, 58' : '255, 49, 38';
        const t = reducedMotion ? 1.8 : time * 0.001;

        const unit = Math.min(width, height);
        const cx = width * (mode === 0 ? 0.53 : 0.54) + (pointer.x - 0.5) * 18;
        const cy = height * (mode === 0 ? 0.45 : 0.5) + (pointer.y - 0.5) * 14;

        // 3D rotation angles (continuous orbital turn + gentle mouse tilt)
        const yaw = t * 0.24 + (pointer.x - 0.5) * 0.55;
        const pitch = 0.28 + Math.sin(t * 0.35) * 0.07 + (pointer.y - 0.5) * 0.32;
        const cosY = Math.cos(yaw);
        const sinY = Math.sin(yaw);
        const cosP = Math.cos(pitch);
        const sinP = Math.sin(pitch);

        const fov = unit * 2.4;
        const project = (x: number, y: number, z: number) => {
          const x1 = x * cosY - z * sinY;
          const z1 = x * sinY + z * cosY;
          const y2 = y * cosP - z1 * sinP;
          const z2 = y * sinP + z1 * cosP;
          const depth = fov / Math.max(fov + z2, fov * 0.35);
          return {
            x: cx + x1 * depth,
            y: cy + y2 * depth,
            z: z2,
            scale: depth,
            depthAlpha: Math.max(0.22, Math.min(1, 0.72 - z2 / (unit * 0.85))),
          };
        };

        // Subtle radial illumination behind sculpture
        const halo = ctx.createRadialGradient(cx, cy, 8, cx, cy, unit * 0.44);
        halo.addColorStop(0, `rgba(${vermilion}, ${dark ? 0.11 : 0.07})`);
        halo.addColorStop(0.55, `rgba(${ink}, ${dark ? 0.03 : 0.02})`);
        halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = halo;
        ctx.fillRect(0, 0, width, height);

        if (mode === 0) {
          // ── HERO: 3D VOLUMETRIC TOOTH TOPOGRAPHY & TOMOGRAPHIC SCAN SLICE ──
          const maxW = unit * 0.23;
          const halfH = unit * 0.30;
          const sliceCount = 22;
          const scanFrac = (Math.sin(t * 0.7) + 1) * 0.5; // 0 (crown top) .. 1 (root apex)
          const scanY = -halfH + scanFrac * (halfH * 2);

          // Helper computing 3D crown or twin-root contour radius at slice s (0..1) and angle a
          const crownRadius = (s: number, a: number) => {
            // Smooth crown cusps -> narrow cervical neck -> root trunk
            const topTaper = Math.pow(smoothstep(0.0, 0.18, s), 0.65);
            const neckPinch = 1 - 0.34 * smoothstep(0.32, 0.54, s);
            const cuspRipple = 1 + (0.095 * Math.cos(4 * a) + 0.04 * Math.sin(2 * a)) * (1 - smoothstep(0.15, 0.5, s));
            return maxW * (0.28 + 0.72 * topTaper) * neckPinch * cuspRipple;
          };

          const drawSliceLoop = (
            y: number,
            points: Array<{ x: number; y: number; z: number }>,
            prox: number,
            isActiveLine: boolean
          ) => {
            const proj = points.map((pt) => project(pt.x, y, pt.z));
            if (proj.length === 0) return;

            ctx.beginPath();
            for (let i = 0; i < proj.length; i++) {
              if (i === 0) ctx.moveTo(proj[i].x, proj[i].y);
              else ctx.lineTo(proj[i].x, proj[i].y);
            }
            ctx.closePath();

            if (prox > 0.08) {
              ctx.fillStyle = `rgba(${vermilion}, ${prox * (dark ? 0.14 : 0.1)})`;
              ctx.fill();
            }

            ctx.strokeStyle =
              prox > 0.2
                ? `rgba(${vermilion}, ${0.42 + prox * 0.58})`
                : `rgba(${ink}, ${dark ? 0.22 + prox * 0.2 : 0.2 + prox * 0.2})`;
            ctx.lineWidth = isActiveLine ? 1.85 : prox > 0.2 ? 1.35 : 0.9;
            ctx.stroke();

            // Subtle SAM surface sample dots along highlighted contour
            if (prox > 0.55) {
              for (let i = 0; i < proj.length; i += 7) {
                ctx.fillStyle = `rgba(${vermilion}, ${0.65 + prox * 0.35})`;
                ctx.beginPath();
                ctx.arc(proj[i].x, proj[i].y, 2 * proj[i].scale, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          };

          // Background calibration circle behind sculpture
          const bgRingR = unit * 0.37;
          ctx.strokeStyle = `rgba(${ink}, ${dark ? 0.11 : 0.1})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          for (let i = 0; i <= 72; i++) {
            const a = (i / 72) * Math.PI * 2;
            const p = project(Math.cos(a) * bgRingR, 0, Math.sin(a) * bgRingR);
            if (i === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
          }
          ctx.stroke();

          // Store meridian guide points across crown slices for vertical architectural ribs
          const crownMeridians: Array<Array<{ x: number; y: number; z: number }>> = Array.from(
            { length: 8 },
            () => []
          );

          // Draw 22 anatomical horizontal slice contours
          for (let idx = 0; idx < sliceCount; idx++) {
            const s = idx / (sliceCount - 1);
            const y = -halfH + s * (halfH * 2);
            const prox = Math.max(0, 1 - Math.abs(s - scanFrac) / 0.13);
            const isClosest = Math.abs(s - scanFrac) < 1 / (sliceCount * 2);

            if (s <= 0.52) {
              // Single crown / cervical contour
              const pts: Array<{ x: number; y: number; z: number }> = [];
              const segs = 48;
              for (let i = 0; i < segs; i++) {
                const a = (i / segs) * Math.PI * 2;
                const r = crownRadius(s, a);
                const x = Math.cos(a) * r;
                const z = Math.sin(a) * r * 0.78;
                pts.push({ x, y, z });
                if (i % 6 === 0) {
                  crownMeridians[i / 6].push({ x, y, z });
                }
              }
              drawSliceLoop(y, pts, prox, isClosest);
            } else {
              // Twin bifurcated root contours (left mesial & right distal roots)
              const rootProg = (s - 0.52) / 0.48; // 0..1 down to root tips
              const splitX = maxW * (0.28 + 0.24 * Math.sin(rootProg * Math.PI * 0.65));
              const rx = maxW * 0.36 * (1 - 0.78 * Math.pow(rootProg, 1.15));
              const rz = rx * 0.85;
              const segs = 28;

              for (const side of [-1, 1]) {
                const pts: Array<{ x: number; y: number; z: number }> = [];
                for (let i = 0; i < segs; i++) {
                  const a = (i / segs) * Math.PI * 2;
                  // Slight natural root curvature toward distal tip
                  const bend = side * Math.pow(rootProg, 1.6) * maxW * 0.14;
                  const x = side * splitX + bend + Math.cos(a) * rx;
                  const z = Math.sin(a) * rz;
                  pts.push({ x, y, z });
                }
                drawSliceLoop(y, pts, prox, isClosest);
              }
            }
          }

          // Delicate vertical meridian ribs along crown & neck
          ctx.lineWidth = 0.85;
          ctx.strokeStyle = `rgba(${ink}, ${dark ? 0.14 : 0.12})`;
          for (const rib of crownMeridians) {
            ctx.beginPath();
            for (let i = 0; i < rib.length; i++) {
              const p = project(rib[i].x, rib[i].y, rib[i].z);
              if (i === 0) ctx.moveTo(p.x, p.y);
              else ctx.lineTo(p.x, p.y);
            }
            ctx.stroke();
          }

          // Floating 3D Tomographic Scan Frame tracking scanY
          const frameW = maxW * 1.38;
          const frameD = maxW * 1.12;
          const corners = [
            project(-frameW, scanY, -frameD),
            project(frameW, scanY, -frameD),
            project(frameW, scanY, frameD),
            project(-frameW, scanY, frameD),
          ];
          ctx.strokeStyle = `rgba(${vermilion}, ${dark ? 0.5 : 0.44})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          corners.forEach((c, idx) => (idx === 0 ? ctx.moveTo(c.x, c.y) : ctx.lineTo(c.x, c.y)));
          ctx.closePath();
          ctx.stroke();

          // Orbiting red focal marker around scan frame
          const scanOrbA = t * 1.35;
          const scanDot = project(Math.cos(scanOrbA) * frameW, scanY, Math.sin(scanOrbA) * frameD);
          ctx.fillStyle = `rgba(${vermilion}, 0.95)`;
          ctx.beginPath();
          ctx.arc(scanDot.x, scanDot.y, 2.8 * scanDot.scale, 0, Math.PI * 2);
          ctx.fill();

          // Depth micro-particles around volume
          for (const dp of DUST_POINTS) {
            const a = dp.theta + t * dp.speed;
            const rad = bgRingR * dp.radius;
            const p = project(Math.cos(a) * rad, dp.yFrac * halfH, Math.sin(a) * rad);
            ctx.fillStyle = dp.red
              ? `rgba(${vermilion}, ${0.55 * p.depthAlpha})`
              : `rgba(${ink}, ${0.22 * p.depthAlpha})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, dp.size * p.scale, 0, Math.PI * 2);
            ctx.fill();
          }

          // Centered telemetry caption strictly beneath the 3D volume (never near hero headline)
          const activeSliceNum = Math.min(sliceCount, Math.max(1, Math.round(scanFrac * (sliceCount - 1)) + 1));
          ctx.font = '500 9px "JetBrains Mono", monospace';
          ctx.fillStyle = `rgba(${ink}, ${dark ? 0.4 : 0.46})`;
          ctx.textAlign = 'center';
          ctx.fillText(
            `SAM CONTOUR SLICE · ${String(activeSliceNum).padStart(2, '0')}/${sliceCount} · Z=${Math.round(scanFrac * 100)}%`,
            cx,
            height * 0.89
          );
        } else if (mode === 1) {
          // ── LOGIN PANEL: CONTINUOUS RED ECG PULSE TRACE ON DARK THEME ──
          const baseY = height * 0.57 + (pointer.y - 0.5) * 10;
          const amp = Math.min(height * 0.135, 74);

          ctx.strokeStyle = `rgba(${ink}, 0.045)`;
          ctx.lineWidth = 1;
          const gStep = 36;
          for (let gx = 0; gx < width; gx += gStep) {
            ctx.beginPath();
            ctx.moveTo(gx, 0);
            ctx.lineTo(gx, height);
            ctx.stroke();
          }
          for (let gy = 0; gy < height; gy += gStep) {
            ctx.beginPath();
            ctx.moveTo(0, gy);
            ctx.lineTo(width, gy);
            ctx.stroke();
          }

          ctx.strokeStyle = `rgba(${ink}, 0.09)`;
          ctx.beginPath();
          ctx.moveTo(0, baseY);
          ctx.lineTo(width, baseY);
          ctx.stroke();

          const speed = reducedMotion ? 0 : t * 72;
          const period = Math.max(width * 0.44, 200);
          const ecgWave = (xPx: number) => {
            const p = (((xPx + speed) % period) + period) % period / period;
            if (p > 0.16 && p < 0.23) {
              return -Math.sin(((p - 0.16) / 0.07) * Math.PI) * 0.14;
            }
            if (p >= 0.27 && p < 0.305) {
              return ((p - 0.27) / 0.035) * 0.22;
            }
            if (p >= 0.305 && p < 0.345) {
              return 0.22 - ((p - 0.305) / 0.04) * 1.22;
            }
            if (p >= 0.345 && p < 0.385) {
              return -1.0 + ((p - 0.345) / 0.04) * 1.44;
            }
            if (p >= 0.385 && p < 0.425) {
              return 0.44 * (1 - (p - 0.385) / 0.04);
            }
            if (p > 0.48 && p < 0.60) {
              return -Math.sin(((p - 0.48) / 0.12) * Math.PI) * 0.23;
            }
            return 0;
          };

          const headX = width * 0.90;

          ctx.strokeStyle = `rgba(${vermilion}, 0.16)`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(headX, baseY);
          ctx.lineTo(width, baseY);
          ctx.stroke();

          const traceGrad = ctx.createLinearGradient(0, baseY, headX, baseY);
          traceGrad.addColorStop(0, `rgba(${vermilion}, 0.03)`);
          traceGrad.addColorStop(0.35, `rgba(${vermilion}, 0.28)`);
          traceGrad.addColorStop(0.78, `rgba(${vermilion}, 0.72)`);
          traceGrad.addColorStop(1, `rgba(${vermilion}, 1)`);

          ctx.save();
          ctx.strokeStyle = traceGrad;
          ctx.lineWidth = 2.1;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.shadowColor = `rgba(${vermilion}, 0.75)`;
          ctx.shadowBlur = 12;
          ctx.beginPath();
          for (let x = 0; x <= headX; x += 1.5) {
            const y = baseY + ecgWave(x) * amp;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();

          const headY = baseY + ecgWave(headX) * amp;
          const headGlow = ctx.createRadialGradient(headX, headY, 0, headX, headY, 24);
          headGlow.addColorStop(0, `rgba(${vermilion}, 0.6)`);
          headGlow.addColorStop(1, 'rgba(255, 49, 38, 0)');
          ctx.shadowBlur = 0;
          ctx.fillStyle = headGlow;
          ctx.beginPath();
          ctx.arc(headX, headY, 24, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#ff3126';
          ctx.beginPath();
          ctx.arc(headX, headY, 3.3, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#fff5f3';
          ctx.beginPath();
          ctx.arc(headX, headY, 1.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          // ── SUBPAGE MODES (Workspace / About: 3D Orbital Calibration Field) ──
          const ringR = unit * 0.36;

          ctx.strokeStyle = `rgba(${ink}, ${dark ? 0.14 : 0.12})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(cx - ringR * 1.15, cy);
          ctx.lineTo(cx + ringR * 1.15, cy);
          ctx.moveTo(cx, cy - ringR * 1.15);
          ctx.lineTo(cx, cy + ringR * 1.15);
          ctx.stroke();

          for (let c = 1; c <= 3; c++) {
            ctx.save();
            if (c !== 2) ctx.setLineDash([3, 6]);
            ctx.strokeStyle = `rgba(${ink}, ${dark ? 0.18 : 0.15})`;
            ctx.beginPath();
            ctx.arc(cx, cy, (ringR * c) / 3, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          const orbitNodes: Array<{ x: number; y: number; red: boolean }> = [];
          for (let ringIdx = 0; ringIdx < 4; ringIdx++) {
            const tiltX = 0.45 + ringIdx * 0.38 + Math.sin(t * 0.25 + ringIdx) * 0.14;
            const tiltZ = ringIdx * 0.52 + t * (0.09 + ringIdx * 0.03);
            const r = ringR * (0.48 + ringIdx * 0.17);
            const isAccent = ringIdx === 1;

            ctx.strokeStyle = isAccent
              ? `rgba(${vermilion}, ${dark ? 0.55 : 0.45})`
              : `rgba(${ink}, ${dark ? 0.24 : 0.2})`;
            ctx.lineWidth = isAccent ? 1.25 : 1;
            ctx.beginPath();
            for (let i = 0; i <= 72; i++) {
              const a = (i / 72) * Math.PI * 2;
              const lx = Math.cos(a) * r;
              const ly = Math.sin(a) * r * Math.sin(tiltX);
              const lz = Math.sin(a) * r * Math.cos(tiltX);
              const rx = lx * Math.cos(tiltZ) - ly * Math.sin(tiltZ);
              const ry = lx * Math.sin(tiltZ) + ly * Math.cos(tiltZ);
              const p = project(rx, ry, lz);
              if (i === 0) ctx.moveTo(p.x, p.y);
              else ctx.lineTo(p.x, p.y);
            }
            ctx.stroke();

            for (let k = 0; k < 2; k++) {
              const a = t * (0.45 + ringIdx * 0.12) * (ringIdx % 2 === 0 ? 1 : -1) + k * Math.PI + ringIdx;
              const lx = Math.cos(a) * r;
              const ly = Math.sin(a) * r * Math.sin(tiltX);
              const lz = Math.sin(a) * r * Math.cos(tiltX);
              const rx = lx * Math.cos(tiltZ) - ly * Math.sin(tiltZ);
              const ry = lx * Math.sin(tiltZ) + ly * Math.cos(tiltZ);
              const p = project(rx, ry, lz);
              orbitNodes.push({ x: p.x, y: p.y, red: isAccent || (k === 0 && ringIdx === 3) });
            }
          }

          for (let i = 0; i < orbitNodes.length; i++) {
            const ni = orbitNodes[i];
            const nj = orbitNodes[(i + 1) % orbitNodes.length];
            ctx.strokeStyle = `rgba(${ink}, ${dark ? 0.16 : 0.14})`;
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(ni.x, ni.y);
            ctx.lineTo(nj.x, nj.y);
            ctx.stroke();

            ctx.fillStyle = ni.red ? `rgba(${vermilion}, 0.92)` : `rgba(${ink}, ${dark ? 0.72 : 0.65})`;
            ctx.beginPath();
            ctx.arc(ni.x, ni.y, ni.red ? 3 : 2.1, 0, Math.PI * 2);
            ctx.fill();
          }

          const sweepA = t * 0.7;
          ctx.strokeStyle = `rgba(${vermilion}, 0.85)`;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(cx, cy, ringR, sweepA, sweepA + 1.15);
          ctx.stroke();
        }
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(render);
      }
    };

    if (reducedMotion) {
      render(0);
    } else {
      rafId = requestAnimationFrame(render);
    }

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, [mode]);

  return (
    <>
      <canvas
        ref={canvasRef}
        className={`wasm-canvas ${ready ? 'is-ready' : ''} ${className}`}
        aria-hidden="true"
      />
      <div className={`canvas-fallback ${ready ? 'is-hidden' : ''}`} aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </div>
    </>
  );
}
