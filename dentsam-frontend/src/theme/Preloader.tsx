import { useEffect, useState } from 'react';

const SEEN_KEY = 'dentsam-preloaded';

/** Full-screen intro that slides up once per browser session. */
export default function Preloader() {
  const [mounted, setMounted] = useState(() => !sessionStorage.getItem(SEEN_KEY));
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!mounted) return;
    sessionStorage.setItem(SEEN_KEY, '1');
    const slide = setTimeout(() => setLeaving(true), 2200);
    const remove = setTimeout(() => setMounted(false), 3500);
    return () => {
      clearTimeout(slide);
      clearTimeout(remove);
    };
  }, [mounted]);

  if (!mounted) return null;

  return (
    <div className={`preloader${leaving ? ' is-leaving' : ''}`} role="status" aria-label="Loading DentSAM">
      <video autoPlay loop muted playsInline>
        <source src="/loader.mp4?v=4x" type="video/mp4" />
      </video>
      <div className="preloader__shade" />
      <div className="preloader__copy">
        <h1>
          DENT<span>SAM</span>
        </h1>
        <p>AI Dental Diagnostics</p>
        <small>Calibrating detection models…</small>
      </div>
    </div>
  );
}
