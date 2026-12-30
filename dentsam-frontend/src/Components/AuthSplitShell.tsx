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
  { r: 190, a0: 270, a1: 325, fill: 'rgba(127, 184, 234, 0.22)' },
  { r: 280, a0: 278, a1: 322, fill: 'rgba(58, 134, 200, 0.34)' },
  { r: 280, a0: 322, a1: 365, fill: 'rgba(20, 184, 166, 0.28)' },
  { r: 370, a0: 266, a1: 306, fill: 'rgba(127, 184, 234, 0.72)' },
  { r: 370, a0: 306, a1: 344, fill: 'rgba(14, 116, 144, 0.56)' },
  { r: 370, a0: 344, a1: 382, fill: 'rgba(58, 134, 200, 0.44)' },
  { r: 460, a0: 272, a1: 312, fill: 'rgba(15, 76, 117, 0.5)' },
  { r: 460, a0: 312, a1: 350, fill: 'rgba(56, 189, 248, 0.68)' },
  { r: 460, a0: 350, a1: 388, fill: 'rgba(20, 184, 166, 0.72)' },
  { r: 550, a0: 265, a1: 305, fill: 'rgba(127, 184, 234, 0.16)' },
  { r: 550, a0: 305, a1: 342, fill: 'rgba(14, 165, 233, 0.78)' },
  { r: 550, a0: 342, a1: 382, fill: 'rgba(17, 94, 89, 0.62)' },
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
      <section className="auth-split-showcase" aria-label="DentSAM clinical showcase">
        <svg
          className="auth-split-mosaic"
          viewBox="0 0 700 900"
          preserveAspectRatio="xMinYMax slice"
          aria-hidden="true"
        >
          {[190, 280, 370, 460, 550, 640, 730].map((r) => (
            <circle
              key={`ring-${r}`}
              cx="20"
              cy="900"
              r={r}
              fill="none"
              stroke="rgba(127, 184, 234, 0.14)"
              strokeWidth="1"
            />
          ))}
          {[265, 285, 305, 325, 345, 365, 385].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <line
                key={`ray-${deg}`}
                x1="20"
                y1="900"
                x2={(20 + 760 * Math.cos(rad)).toFixed(1)}
                y2={(900 + 760 * Math.sin(rad)).toFixed(1)}
                stroke="rgba(127, 184, 234, 0.1)"
                strokeWidth="1"
              />
            );
          })}
          {MOSAIC_ARCS.map((arc, idx) => (
            <path
              key={idx}
              d={polarSectorPath(20, 900, arc.r, arc.r + 88, arc.a0, arc.a1)}
              fill={arc.fill}
              stroke="rgba(4, 19, 28, 0.58)"
              strokeWidth="1.5"
            />
          ))}
        </svg>

        <div className="auth-split-showcase__scrim" aria-hidden="true" />

        <div className="auth-split-showcase__top">
          <Link to="/" className="auth-split-brand" aria-label="DentSAM home">
            <span className="brand-mark" aria-hidden="true">DS</span>
            <span className="auth-split-brand__name">DentSAM</span>
          </Link>
        </div>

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
          <span>6 Pathologies</span>
          <span>0.3s Avg</span>
          <span>FDI 32 Chart</span>
        </div>
      </section>

      <main className="auth-split-rail">
        <div className="auth-split-rail__top">
          <nav className="auth-split-top-nav" aria-label="Quick links">
            <Link to="/">Overview</Link>
            <Link to="/AboutUs">Architecture</Link>
          </nav>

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
      </main>
    </div>
  );
}
