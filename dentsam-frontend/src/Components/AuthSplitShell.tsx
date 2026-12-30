import React from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';

interface AuthSplitShellProps {
  mode: 'login' | 'register';
  title: string;
  switchPrompt: string;
  switchLabel: string;
  switchTo: string;
  showcaseTitle: React.ReactNode;
  showcaseBody: string;
  children: React.ReactNode;
}

const MOSAIC_ARCS = [
  { r: 220, a0: 195, a1: 252, fill: 'rgba(127, 184, 234, 0.24)' },
  { r: 320, a0: 205, a1: 248, fill: 'rgba(58, 134, 200, 0.34)' },
  { r: 320, a0: 248, a1: 288, fill: 'rgba(20, 184, 166, 0.26)' },
  { r: 420, a0: 185, a1: 225, fill: 'rgba(127, 184, 234, 0.82)' },
  { r: 420, a0: 225, a1: 262, fill: 'rgba(14, 116, 144, 0.55)' },
  { r: 420, a0: 262, a1: 298, fill: 'rgba(58, 134, 200, 0.48)' },
  { r: 520, a0: 192, a1: 230, fill: 'rgba(15, 76, 117, 0.52)' },
  { r: 520, a0: 230, a1: 268, fill: 'rgba(56, 189, 248, 0.72)' },
  { r: 520, a0: 268, a1: 306, fill: 'rgba(20, 184, 166, 0.78)' },
  { r: 620, a0: 175, a1: 215, fill: 'rgba(127, 184, 234, 0.16)' },
  { r: 620, a0: 215, a1: 255, fill: 'rgba(14, 165, 233, 0.88)' },
  { r: 620, a0: 255, a1: 295, fill: 'rgba(17, 94, 89, 0.65)' },
];

function polarSectorPath(cx: number, cy: number, rInner: number, rOuter: number, deg0: number, deg1: number): string {
  const rad0 = (deg0 * Math.PI) / 180;
  const rad1 = (deg1 * Math.PI) / 180;
  const x0o = cx + rOuter * Math.cos(rad0);
  const y0o = cy + rOuter * Math.sin(rad0);
  const x1o = cx + rOuter * Math.cos(rad1);
  const y1o = cy + rOuter * Math.sin(rad1);
  const x1i = cx + rInner * Math.cos(rad1);
  const y1i = cy + rInner * Math.sin(rad1);
  const x0i = cx + rInner * Math.cos(rad0);
  const y0i = cy + rInner * Math.sin(rad0);
  const large = deg1 - deg0 > 180 ? 1 : 0;
  return `M ${x0o.toFixed(1)} ${y0o.toFixed(1)} A ${rOuter} ${rOuter} 0 ${large} 1 ${x1o.toFixed(1)} ${y1o.toFixed(1)} L ${x1i.toFixed(1)} ${y1i.toFixed(1)} A ${rInner} ${rInner} 0 ${large} 0 ${x0i.toFixed(1)} ${y0i.toFixed(1)} Z`;
}

export default function AuthSplitShell({
  mode,
  title,
  switchPrompt,
  switchLabel,
  switchTo,
  showcaseTitle,
  showcaseBody,
  children,
}: AuthSplitShellProps) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <div className={`auth-split-page auth-split-page--${mode}`}>
      <aside className="auth-split-rail">
        <div className="auth-split-rail__top">
          <Link to="/" className="auth-split-brand" aria-label="DentSAM home">
            <span className="brand-mark" aria-hidden="true">DS</span>
            <span className="auth-split-brand__name">DentSAM</span>
          </Link>

          <button
            type="button"
            className="auth-split-theme-btn"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to Light mode' : 'Switch to Dark mode'}
          >
            {isDark ? 'Light' : 'Dark'}
          </button>
        </div>

        <div className="auth-split-rail__body">
          <div className="auth-split-head">
            <h1>{title}</h1>
            <p className="auth-split-switch">
              {switchPrompt}{' '}
              <Link to={switchTo}>{switchLabel}</Link>
            </p>
          </div>

          {children}
        </div>
      </aside>

      <section className="auth-split-showcase" aria-label="DentSAM clinical showcase">
        <svg
          className="auth-split-mosaic"
          viewBox="0 0 900 900"
          preserveAspectRatio="xMaxYMax slice"
          aria-hidden="true"
        >
          {[220, 320, 420, 520, 620, 720, 820].map((r) => (
            <circle
              key={`ring-${r}`}
              cx="880"
              cy="900"
              r={r}
              fill="none"
              stroke="rgba(127, 184, 234, 0.12)"
              strokeWidth="1"
            />
          ))}
          {[175, 195, 215, 235, 255, 275, 295].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <line
                key={`ray-${deg}`}
                x1="880"
                y1="900"
                x2={(880 + 840 * Math.cos(rad)).toFixed(1)}
                y2={(900 + 840 * Math.sin(rad)).toFixed(1)}
                stroke="rgba(127, 184, 234, 0.1)"
                strokeWidth="1"
              />
            );
          })}
          {MOSAIC_ARCS.map((arc, idx) => (
            <path
              key={idx}
              d={polarSectorPath(880, 900, arc.r, arc.r + 98, arc.a0, arc.a1)}
              fill={arc.fill}
              stroke="rgba(4, 19, 28, 0.55)"
              strokeWidth="1.5"
            />
          ))}
        </svg>

        <div className="auth-split-showcase__content">
          <p className="auth-split-showcase__eyebrow">DENTSAM CLINICAL SUITE</p>
          <h2>{showcaseTitle}</h2>
          <p className="auth-split-showcase__copy">{showcaseBody}</p>
          <Link to="/AboutUs" className="auth-split-showcase__link">
            <span>Explore Architecture</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>

        <div className="auth-split-showcase__footer">
          <span>YOLO11 + MobileSAM</span>
          <span>6 OPG Pathologies</span>
          <span>0.3s Avg Inference</span>
          <span>FDI 32 Notation</span>
        </div>
      </section>
    </div>
  );
}
