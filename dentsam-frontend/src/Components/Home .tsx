import { Link } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { useTheme } from "../context/ThemeContext";

function Counter({ value, duration = 1500 }: { value: string; duration?: number }) {
  const [count, setCount] = useState(0);
  const target = parseFloat(value);
  const isFloat = value.includes('.');
  const suffix = value.replace(/[0-9.]/g, '');

  useEffect(() => {
    if (isNaN(target)) return;
    let startTimestamp: number | null = null;
    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      setCount(progress * target);
      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    };
    window.requestAnimationFrame(step);
  }, [value, duration, target]);

  if (isNaN(target)) return <span>{value}</span>;
  return <span>{isFloat ? count.toFixed(1) : Math.floor(count)}{suffix}</span>;
}

// Intersection Observer hook for scroll-triggered animations
function useInView(threshold = 0.15) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setInView(true);
        obs.disconnect();
      }
    }, { threshold });
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return { ref, inView };
}

export default function Home() {
  const { theme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [subText, setSubText] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const { ref: howRef, inView: howInView } = useInView();
  const { ref: trustRef, inView: trustInView } = useInView();

  const heroChips = ['AI-assisted triage', 'Secure sign in', 'Patient-ready insights'];
  const quickStats = [
    { value: '98%', label: 'Accuracy' },
    { value: '0.3s', label: 'Scan Time' },
    { value: '12+', label: 'Diseases' },
  ];

  const howSteps = [
    {
      num: '01',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" width="28" height="28">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="17 8 12 3 7 8" />
          <line x1="12" y1="3" x2="12" y2="15" />
        </svg>
      ),
      title: 'Upload X-Ray',
      desc: 'Drag-and-drop or select a panoramic dental X-ray image directly from your device.',
      color: '#3b82f6',
    },
    {
      num: '02',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" width="28" height="28">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
          <circle cx="11" cy="11" r="3" />
        </svg>
      ),
      title: 'AI Analysis',
      desc: 'YOLO11 + SAM instantly scans for 12+ dental conditions with sub-second inference.',
      color: '#8b5cf6',
    },
    {
      num: '03',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" width="28" height="28">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
        </svg>
      ),
      title: 'Get Report',
      desc: 'Receive a structured patient-ready diagnostic report with annotated findings.',
      color: '#10b981',
    },
  ];

  const trustBadges = [
    { icon: '🔒', label: 'HIPAA-Ready' },
    { icon: '🤖', label: 'YOLO11 + SAM' },
    { icon: '☁️', label: 'Cloud Backed' },
    { icon: '🦷', label: '12+ Diseases' },
    { icon: '⚡', label: '0.3s Inference' },
  ];

  const isDark = theme === 'dark';
  const fullText = "Advanced neural network for real-time dental disease detection. Upload X-rays. Get instant AI diagnosis. Improve patient outcomes.";

  useEffect(() => {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    setIsLoggedIn(!!token);

    setMounted(true);

    let index = 0;
    const typeInterval = setInterval(() => {
      setSubText(fullText.substring(0, index));
      index++;
      if (index > fullText.length) {
        clearInterval(typeInterval);
      }
    }, 15);

    return () => {
      clearInterval(typeInterval);
    };
  }, []);

  return (
    <div ref={containerRef} className={`home-root ${mounted ? 'mounted' : ''}`} data-dark={isDark}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@300;400;500&display=swap');

        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&display=swap');
        .home-root {
          min-height: calc(100dvh - var(--navbar-h));
          background: var(--app-bg);
          font-family: 'Inter', sans-serif;
          overflow-x: hidden;
          position: relative;
          transition: background 0.3s ease;
        }

        /* Using global theme variables from index.css */

        .corner {
          position: fixed; width: 36px; height: 36px;
          pointer-events: none; z-index: 50;
        }
        .corner::before, .corner::after {
          content:''; position:absolute;
          background: var(--app-accent); opacity: 0.35;
        }
        .corner::before { width:100%; height:1px; }
        .corner::after  { width:1px; height:100%; }
        .corner-tl { top:20px; left:20px; }
        .corner-tr { top:20px; right:20px; transform:scaleX(-1); }
        .corner-bl { bottom:20px; left:20px; transform:scaleY(-1); }
        .corner-br { bottom:20px; right:20px; transform:scale(-1); }

        .status-bar {
          position: fixed; top:0; left:0; right:0; height:44px;
          display:flex; align-items:center; justify-content:space-between;
          padding:0 32px; z-index:200;
          pointer-events: none;
        }
        .status-left, .status-right {
          display:flex; align-items:center; gap:18px;
          font-family:'monospace',monospace; font-size:0.62rem;
          color: var(--app-muted); letter-spacing:0.1em; text-transform:uppercase;
        }
        .status-dot {
          width:5px; height:5px;
          background: var(--app-accent);
          border-radius:50%;
          animation: pulseDot 2s infinite;
          box-shadow: 0 0 6px var(--app-accent);
        }

        .main-layout {
          min-height:calc(100dvh - var(--navbar-h));
          display:flex; align-items:center; justify-content:center;
          position:relative; z-index:10;
          padding:clamp(1.5rem,5vw,3.75rem) clamp(1rem,4vw,2.5rem);
        }

        .content-wrapper {
          max-width:min(1440px,100%); width:100%;
          display:grid;
          grid-template-columns:minmax(0,1.1fr) minmax(340px,0.9fr);
          gap:clamp(28px,8vw,120px); align-items:center;
        }

        .text-side {
          opacity:0; transform:translateX(-32px);
          transition:opacity 0.9s cubic-bezier(0.16,1,0.3,1),transform 0.9s cubic-bezier(0.16,1,0.3,1);
        }
        .mounted .text-side { opacity:1; transform:translateX(0); }

        .hero-panel {
          position:relative;
          padding:40px 36px 44px;
          border:1px solid var(--app-border);
          border-radius:28px;
          background: var(--app-surface-glass);
          backdrop-filter: blur(20px);
          box-shadow: var(--app-shadow-lg), 0 0 0 1px var(--app-glass-border, rgba(255,255,255,0.5));
          transition:transform 0.35s ease,box-shadow 0.35s ease,border-color 0.35s ease;
          overflow: hidden;
        }
        /* Mesh grid overlay */
        .hero-panel::before {
          content:'';
          position:absolute; inset:0; border-radius:28px;
          background-image:
            linear-gradient(var(--app-border) 1px, transparent 1px),
            linear-gradient(90deg, var(--app-border) 1px, transparent 1px);
          background-size: 36px 36px;
          opacity: 0.35;
          pointer-events:none;
        }
        /* Aurora gradient corners */
        .hero-panel::after {
          content: '';
          position: absolute; inset: 0; border-radius: 28px;
          background:
            radial-gradient(ellipse 50% 40% at 0% 0%, var(--aurora-1, rgba(8,145,178,0.18)) 0%, transparent 60%),
            radial-gradient(ellipse 40% 40% at 100% 100%, var(--aurora-2, rgba(124,58,237,0.12)) 0%, transparent 60%);
          pointer-events: none;
        }
        .hero-panel > * { position:relative; z-index:1; }
        .hero-panel:hover {
          transform:translateY(-6px);
          border-color: var(--app-border-glow);
          box-shadow: var(--app-shadow-lg),
            0 0 0 1px var(--app-border-glow),
            0 48px 80px rgba(8,145,178,0.12),
            0 0 60px var(--app-accent-glow);
        }

        .eyebrow {
          display:inline-flex; align-items:center; gap:8px;
          font-family:'monospace',monospace; font-size:0.68rem; font-weight:500;
          color: var(--app-accent); letter-spacing:0.15em; text-transform:uppercase;
          margin-bottom:22px; opacity:0; transform:translateY(10px);
          transition:opacity 0.6s ease 0.3s,transform 0.6s ease 0.3s;
        }
        .mounted .eyebrow { opacity:1; transform:translateY(0); }
        .eyebrow-line { width:26px; height:1px; background: var(--app-accent); }

        .hero-title {
          font-family: 'Syne', sans-serif;
          font-size:clamp(3.5rem,7.5vw,6.5rem); font-weight:800;
          line-height:0.92; letter-spacing:-0.04em;
          color: var(--app-text); margin-bottom:10px; overflow:hidden;
        }
        .hero-title .line {
          display:block; opacity:0; transform:translateY(100%);
          transition:opacity 0.7s ease,transform 0.7s cubic-bezier(0.16,1,0.3,1);
        }
        .mounted .hero-title .line-1 { opacity:1; transform:translateY(0); transition-delay:0.1s; }
        .mounted .hero-title .line-2 { opacity:1; transform:translateY(0); transition-delay:0.22s; }
        .hero-title .accent {
          background: linear-gradient(135deg,
            var(--app-accent) 0%,
            var(--app-neon-violet, #8b5cf6) 45%,
            var(--app-neon-cyan, #22d3ee) 80%,
            var(--app-accent) 100%
          );
          background-size: 300% auto;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          animation: heroGradFlow 5s linear infinite;
          display: inline-block;
          filter: drop-shadow(0 0 20px var(--app-accent-glow));
        }
        @keyframes heroGradFlow {
          0%   { background-position: 0% center; }
          50%  { background-position: 150% center; }
          100% { background-position: 300% center; }
        }

        .hero-sub {
          font-family:'monospace',monospace; font-size:0.78rem; font-weight:300;
          color: var(--app-muted); letter-spacing:0.04em;
          margin-bottom:38px; line-height:1.75; max-width:380px;
          opacity:0; transform:translateY(14px);
          transition:opacity 0.7s ease 0.5s,transform 0.7s ease 0.5s;
        }
        .mounted .hero-sub { opacity:1; transform:translateY(0); }

        .hero-chips {
          display:flex; flex-wrap:wrap; gap:8px; margin-bottom:24px;
        }
        .hero-chip {
          display:inline-flex; align-items:center; gap:7px;
          padding:7px 12px; border-radius:999px;
          border:1px solid var(--app-border);
          background: var(--app-surface-2);
          color: var(--app-text-secondary);
          font-family:'monospace',monospace; font-size:0.66rem;
          letter-spacing:0.08em; text-transform:uppercase;
          transition:all 0.2s ease;
        }
        .hero-chip::before {
          content:''; width:5px; height:5px; border-radius:50%;
          background: var(--app-accent);
          box-shadow: 0 0 8px var(--app-accent);
        }
        .hero-chip:hover {
          transform:translateY(-2px);
          border-color: rgba(8,145,178,0.3);
          background: var(--app-accent-glow);
          color: var(--app-accent);
        }

        .cta-row {
          display:flex; align-items:center; gap:12px; flex-wrap:wrap;
          opacity:0; transform:translateY(14px);
          transition:opacity 0.7s ease 0.65s,transform 0.7s ease 0.65s;
        }
        .mounted .cta-row { opacity:1; transform:translateY(0); }

        .btn-join {
          display:inline-flex; align-items:center; gap:9px;
          padding:14px 30px;
          background: var(--app-button-bg);
          color: var(--app-button-text);
          font-family:'Inter',sans-serif; font-size:0.88rem; font-weight:700;
          letter-spacing:0.05em; text-transform:uppercase; text-decoration:none;
          border:none; border-radius:10px; cursor:pointer; overflow:hidden;
          position:relative;
          box-shadow: 0 4px 18px var(--app-accent-glow), 0 0 0 1px rgba(8,145,178,0.15);
          transition:transform 0.22s,box-shadow 0.22s,background 0.22s;
        }
        .btn-join::after {
          content:''; position:absolute; inset:0;
          background:rgba(255,255,255,0.12);
          transform:translateX(-105%) skewX(-8deg);
          transition:transform 0.35s cubic-bezier(0.16,1,0.3,1);
        }
        .btn-join:hover::after { transform:translateX(105%) skewX(-8deg); }
        .btn-join:hover {
          background: var(--app-button-hover);
          box-shadow: 0 10px 28px var(--app-accent-glow), 0 0 0 1px rgba(8,145,178,0.25);
          transform:translateY(-3px);
        }
        .btn-join-text, .btn-join-arrow { position:relative; z-index:1; }
        .btn-join-arrow { transition:transform 0.2s; }
        .btn-join:hover .btn-join-arrow { transform:translateX(4px); }

        .btn-login {
          display:inline-flex; align-items:center; gap:9px;
          padding:14px 28px;
          background: transparent;
          color: var(--app-text);
          font-family:'Inter',sans-serif; font-size:0.88rem; font-weight:600;
          letter-spacing:0.05em; text-transform:uppercase; text-decoration:none;
          border:1.5px solid var(--app-border); border-radius:10px; cursor:pointer;
          transition:all 0.22s;
        }
        .btn-login:hover {
          border-color: var(--app-accent);
          color: var(--app-accent);
          background: var(--app-accent-glow);
          transform:translateY(-3px);
        }
        .btn-login-text, .btn-login-arrow { position:relative; z-index:1; }
        .btn-login-arrow { color: var(--app-muted); transition:transform 0.2s,color 0.2s; }
        .btn-login:hover .btn-login-arrow { transform:translateX(4px); color: var(--app-accent); }

        .action-strip {
          display:flex; gap:8px; margin-top:16px; flex-wrap:wrap;
        }
        .action-pill {
          padding:7px 12px; border-radius:999px;
          background: var(--app-surface-2);
          border:1px solid var(--app-border);
          color: var(--app-muted);
          font-family:'monospace',monospace; font-size:0.65rem;
          letter-spacing:0.08em; text-transform:uppercase;
          transition:all 0.2s;
        }
        .action-pill:hover {
          transform:translateY(-2px);
          border-color: rgba(8,145,178,0.25);
          color: var(--app-accent);
          background: var(--app-accent-glow);
        }

        .stats-row {
          display:flex; gap:36px; margin-top:48px; padding-top:28px;
          border-top:1px solid var(--app-border);
          opacity:0; transition:opacity 0.7s ease 0.85s; flex-wrap:wrap;
        }
        .mounted .stats-row { opacity:1; }
        .stat { display:flex; flex-direction:column; gap:4px; min-width:80px; transition:transform 0.22s; }
        .stat:hover { transform:translateY(-3px); }
        .stat-num {
          font-family:'Inter',sans-serif;
          font-size:1.75rem; font-weight:800;
          background: linear-gradient(135deg, var(--app-text) 50%, var(--app-accent) 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          letter-spacing:-0.03em; line-height:1;
        }
        .stat-label {
          font-family:'monospace',monospace; font-size:0.62rem;
          color: var(--app-muted); letter-spacing:0.1em; text-transform:uppercase;
        }

        /* Visual side */
        .visual-side {
          position:relative; height:500px;
          opacity:0; transform:translateX(36px);
          transition:opacity 0.9s cubic-bezier(0.16,1,0.3,1) 0.2s,transform 0.9s cubic-bezier(0.16,1,0.3,1) 0.2s;
        }
        .mounted .visual-side { opacity:1; transform:translateX(0); }
        .visual-side:hover .tooth-svg { filter: drop-shadow(0 0 72px var(--app-accent-glow)); }
        .visual-side:hover .data-card { transform:translateY(-4px); border-color:rgba(8,145,178,0.32); }

        .tooth-display { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; }
        .tooth-svg {
          width:260px; height:260px;
          filter: drop-shadow(0 0 48px var(--app-accent-glow));
          animation:floatTooth2 6s ease-in-out infinite;
          transition:filter 0.35s;
        }
        @keyframes floatTooth2 {
          0%,100%{transform:translateY(0)rotate(0deg)}
          33%{transform:translateY(-14px)rotate(1deg)}
          66%{transform:translateY(7px)rotate(-1deg)}
        }

        .orbit-ring {
          position:absolute; top:50%; left:50%;
          width:340px; height:340px; margin:-170px 0 0 -170px;
          border:1px dashed var(--app-border); border-radius:50%;
          animation:spinRing 20s linear infinite;
        }
        .orbit-ring-2 {
          width:420px; height:420px; margin:-210px 0 0 -210px;
          border-style:solid; border-color: var(--app-border);
          animation-duration:34s; animation-direction:reverse;
        }
        @keyframes spinRing { to{transform:rotate(360deg)} }
        .orbit-dot {
          position:absolute; top:-4px; left:50%;
          width:8px; height:8px;
          background: var(--app-accent); border-radius:50%; margin-left:-4px;
          box-shadow:0 0 12px var(--app-accent);
        }

        .data-card {
          position:absolute;
          background: var(--app-surface);
          border:1px solid var(--app-border);
          border-radius:12px; padding:12px 16px;
          font-family:'monospace',monospace;
          backdrop-filter:blur(12px);
          box-shadow: var(--app-shadow);
          transition:all 0.25s;
          min-width: 140px;
        }
        .data-card-1 { top:56px; right:0; animation:floatC1 7s ease-in-out infinite; }
        .data-card-2 { bottom:72px; left:0; animation:floatC2 8s ease-in-out infinite 1s; }
        @keyframes floatC1{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
        @keyframes floatC2{0%,100%{transform:translateY(0)}50%{transform:translateY(10px)}}

        .card-label { font-size:0.6rem; color: var(--app-muted); letter-spacing:0.12em; text-transform:uppercase; margin-bottom:5px; }
        .card-value { font-size:1.05rem; font-weight:500; color: var(--app-text); }
        .card-value .hl { color: var(--app-accent); }
        .card-bar-row { display:flex; gap:3px; margin-top:9px; }
        .card-bar { height:3px; border-radius:2px; background: var(--app-border); flex:1; }
        .card-bar.on { background: var(--app-accent); }



        /* ── Particle Field ── */
        .home-particles {
          position: fixed;
          inset: 0;
          pointer-events: none;
          z-index: 0;
          overflow: hidden;
        }
        .hp {
          position: absolute;
          border-radius: 50%;
          background: var(--app-accent);
          opacity: 0;
          animation: hpDrift var(--hp-dur, 10s) linear var(--hp-del, 0s) infinite;
        }
        @keyframes hpDrift {
          0%   { transform: translateY(105vh) scale(0.3); opacity: 0; }
          8%   { opacity: var(--hp-op, 0.35); }
          92%  { opacity: var(--hp-op, 0.35); }
          100% { transform: translateY(-12vh) scale(1.1); opacity: 0; }
        }

        /* ── AI Badge ── */
        .ai-badge {
          display: inline-flex; align-items: center; gap: 7px;
          padding: 5px 12px 5px 10px; border-radius: 999px;
          background: linear-gradient(135deg, rgba(8,145,178,0.12), rgba(124,58,237,0.1));
          border: 1px solid rgba(8,145,178,0.22);
          color: var(--app-accent);
          font-family: monospace; font-size: 0.62rem;
          font-weight: 500; letter-spacing: 0.1em; text-transform: uppercase;
          margin-bottom: 18px; width: fit-content;
          animation: fadeUp 0.6s ease 0.7s both;
        }
        .ai-badge-dot {
          width: 6px; height: 6px; border-radius: 50%;
          background: var(--app-accent); flex-shrink: 0;
          box-shadow: 0 0 8px var(--app-accent);
          animation: pulseDot 1.8s ease-in-out infinite;
        }

        /* ── Typing Cursor ── */
        .type-cursor {
          display: inline-block;
          width: 2px;
          height: 0.85em;
          background: var(--app-accent);
          margin-left: 2px;
          vertical-align: middle;
          border-radius: 1px;
          animation: cursorBlink 0.85s step-end infinite;
        }
        @keyframes cursorBlink {
          0%,100% { opacity: 1; }
          50%      { opacity: 0; }
        }

        /* ── HOW IT WORKS SECTION ── */
        .hiw-section {
          position: relative;
          z-index: 10;
          padding: clamp(4rem, 8vw, 7rem) clamp(1rem, 4vw, 2.5rem);
          background: var(--app-surface);
          border-top: 1px solid var(--app-border);
          border-bottom: 1px solid var(--app-border);
        }
        .hiw-inner {
          max-width: min(1280px,100%);
          margin: 0 auto;
        }
        .hiw-header {
          text-align: center;
          margin-bottom: clamp(2.5rem, 5vw, 4rem);
          opacity: 0;
          transform: translateY(24px);
          transition: opacity 0.7s ease, transform 0.7s cubic-bezier(0.16,1,0.3,1);
        }
        .hiw-header.in-view { opacity: 1; transform: translateY(0); }
        .hiw-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 24px;
          position: relative;
        }
        .hiw-step {
          background: var(--app-surface-glass);
          border: 1px solid var(--app-border);
          border-radius: 20px;
          padding: 32px 28px;
          position: relative;
          overflow: hidden;
          backdrop-filter: blur(12px);
          opacity: 0;
          transform: translateY(28px);
          transition: opacity 0.6s ease, transform 0.6s cubic-bezier(0.16,1,0.3,1),
                      box-shadow 0.28s ease, border-color 0.28s ease;
        }
        .hiw-step.in-view { opacity: 1; transform: translateY(0); }
        .hiw-step:hover {
          transform: translateY(-6px);
          border-color: var(--step-color, var(--app-accent));
          box-shadow: 0 20px 48px rgba(0,0,0,0.08), 0 0 0 1px color-mix(in srgb, var(--step-color, var(--app-accent)) 20%, transparent);
        }
        .hiw-step::before {
          content: '';
          position: absolute;
          top: 0; left: 0; right: 0;
          height: 3px;
          background: var(--step-color, var(--app-accent));
          opacity: 0;
          transition: opacity 0.28s;
          border-radius: 20px 20px 0 0;
        }
        .hiw-step:hover::before { opacity: 1; }
        .hiw-step-num {
          font-family: monospace;
          font-size: 0.65rem;
          color: var(--step-color, var(--app-accent));
          letter-spacing: 0.15em;
          text-transform: uppercase;
          margin-bottom: 16px;
          opacity: 0.75;
        }
        .hiw-icon-wrap {
          width: 60px; height: 60px;
          border-radius: 16px;
          display: flex; align-items: center; justify-content: center;
          background: color-mix(in srgb, var(--step-color, var(--app-accent)) 12%, transparent);
          color: var(--step-color, var(--app-accent));
          margin-bottom: 20px;
          transition: all 0.28s;
          box-shadow: 0 4px 16px color-mix(in srgb, var(--step-color, var(--app-accent)) 18%, transparent);
        }
        .hiw-step:hover .hiw-icon-wrap {
          transform: scale(1.1) rotate(-6deg);
          background: color-mix(in srgb, var(--step-color, var(--app-accent)) 20%, transparent);
        }
        .hiw-title {
          font-family: 'Inter', sans-serif;
          font-size: 1.15rem; font-weight: 700;
          color: var(--app-text);
          margin-bottom: 10px;
          letter-spacing: -0.01em;
        }
        .hiw-desc {
          font-family: monospace;
          font-size: 0.78rem; font-weight: 300;
          color: var(--app-muted);
          line-height: 1.75;
        }
        /* Step connector line */
        .hiw-connector {
          position: absolute;
          top: 48px;
          left: calc(33.33% + 12px);
          width: calc(33.33% - 24px);
          height: 1px;
          background: linear-gradient(90deg, var(--app-border), var(--app-accent), var(--app-border));
          pointer-events: none;
          z-index: 2;
          opacity: 0;
          transition: opacity 0.6s ease 0.3s;
        }
        .hiw-connector-2 {
          left: calc(66.66% + 12px);
        }
        .hiw-section.in-view .hiw-connector { opacity: 0.5; }
        .hiw-connector-dot {
          position: absolute;
          top: -3px; left: 50%;
          width: 7px; height: 7px;
          border-radius: 50%;
          background: var(--app-accent);
          box-shadow: 0 0 10px var(--app-accent);
          transform: translateX(-50%);
          animation: pulseDot 2s ease-in-out infinite;
        }

        /* ── TRUST STRIP SECTION ── */
        .trust-section {
          position: relative;
          z-index: 10;
          padding: 2.5rem clamp(1rem, 4vw, 2.5rem);
          border-bottom: 1px solid var(--app-border);
          overflow: hidden;
        }
        .trust-inner {
          max-width: min(1280px,100%);
          margin: 0 auto;
          text-align: center;
        }
        .trust-label {
          font-family: monospace;
          font-size: 0.65rem;
          color: var(--app-muted);
          letter-spacing: 0.12em;
          text-transform: uppercase;
          margin-bottom: 1.5rem;
          opacity: 0;
          transition: opacity 0.6s ease;
        }
        .trust-label.in-view { opacity: 1; }
        /* Marquee overrides */
        .trust-marquee-wrapper {
          overflow: hidden;
          position: relative;
          opacity: 0;
          transition: opacity 0.7s ease 0.2s;
        }
        .trust-marquee-wrapper.in-view { opacity: 1; }
        .trust-marquee-wrapper::before,
        .trust-marquee-wrapper::after {
          content: '';
          position: absolute;
          top: 0; bottom: 0;
          width: 80px;
          z-index: 2;
          pointer-events: none;
        }
        .trust-marquee-wrapper::before {
          left: 0;
          background: linear-gradient(90deg, var(--app-bg), transparent);
        }
        .trust-marquee-wrapper::after {
          right: 0;
          background: linear-gradient(-90deg, var(--app-bg), transparent);
        }
        .trust-marquee-track {
          display: flex;
          gap: 1rem;
          width: max-content;
          animation: trustMarquee 25s linear infinite;
        }
        .trust-marquee-track:hover { animation-play-state: paused; }
        @keyframes trustMarquee {
          0%   { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .trust-chip {
          display: inline-flex; align-items: center; gap: 0.5rem;
          font-family: monospace;
          font-size: 0.7rem; font-weight: 600;
          color: var(--app-muted);
          letter-spacing: 0.08em; text-transform: uppercase;
          border: 1px solid var(--app-border);
          padding: 0.55rem 1.25rem;
          border-radius: 999px;
          background: var(--app-surface);
          transition: all 0.25s ease;
          cursor: default;
          white-space: nowrap;
          box-shadow: var(--app-shadow-sm);
        }
        .trust-chip:hover {
          color: var(--app-accent);
          border-color: var(--app-border-glow);
          background: var(--app-accent-glow);
          transform: translateY(-2px);
          box-shadow: 0 4px 16px var(--app-accent-glow);
        }
        .trust-chip .chip-icon { font-size: 1rem; }

        @media(max-width:1100px){
          .content-wrapper{ grid-template-columns:1fr; }
          .visual-side{ order:-1; width:100%; height:min(44vw,380px); max-width:560px; justify-self:center; }
          .hero-panel{ max-width:100%; }
          .hiw-grid{ grid-template-columns:1fr; }
          .hiw-connector { display: none; }
        }
        @media(max-width:768px){
          .main-layout{ padding:20px 14px 40px; }
          .hero-panel{ padding:22px 18px 24px; border-radius:18px; }
          .hero-title{ font-size:clamp(2.8rem,13vw,4.5rem); }
          .cta-row{ flex-direction:column; align-items:stretch; }
          .btn-join,.btn-login{ width:100%; justify-content:center; }
          .stats-row{ gap:18px; }
          .stat-num{ font-size:1.45rem; }
          .visual-side{ height:300px; }
          .hiw-section{ padding:3rem 1rem; }
        }
      `}</style>

      {/* Particle Field */}
      <div className="home-particles" aria-hidden="true">
        {[
          { x: '7%', s: 3, dur: 9, del: 0, op: 0.28 },
          { x: '14%', s: 4, dur: 13, del: 2.1, op: 0.22 },
          { x: '22%', s: 2, dur: 10, del: 4.5, op: 0.35 },
          { x: '31%', s: 5, dur: 8, del: 1.2, op: 0.18 },
          { x: '39%', s: 3, dur: 12, del: 6.8, op: 0.30 },
          { x: '48%', s: 2, dur: 11, del: 0.6, op: 0.25 },
          { x: '55%', s: 6, dur: 14, del: 3.3, op: 0.15 },
          { x: '63%', s: 3, dur: 9, del: 7.1, op: 0.28 },
          { x: '72%', s: 4, dur: 10, del: 1.8, op: 0.22 },
          { x: '79%', s: 2, dur: 13, del: 5.5, op: 0.33 },
          { x: '86%', s: 5, dur: 8, del: 2.9, op: 0.18 },
          { x: '92%', s: 3, dur: 12, del: 4.0, op: 0.26 },
        ].map((p, i) => (
          <div
            key={i}
            className="hp"
            style={{
              left: p.x,
              width: `${p.s}px`,
              height: `${p.s}px`,
              '--hp-dur': `${p.dur}s`,
              '--hp-del': `${p.del}s`,
              '--hp-op': p.op,
            } as React.CSSProperties}
          />
        ))}
      </div>

      <div className="corner corner-tl" />
      <div className="corner corner-tr" />
      <div className="corner corner-bl" />
      <div className="corner corner-br" />

      <div className="status-bar">
        <div className="status-left">
          <div className="status-dot" />
          <span>DentSAM v2.1</span>
        </div>
        <div className="status-right">
          <span>SYSTEM ONLINE</span>
          <span>MODEL READY</span>
          <div className="status-dot" />
        </div>
      </div>



      {/* ── HERO SECTION ── */}
      <div className="main-layout">
        <div className="content-wrapper">

          <div className="text-side">
            <div className="hero-panel">
              <div className="ai-badge">
                <div className="ai-badge-dot" />
                Powered by YOLO11 + SAM
              </div>

              <div className="eyebrow">
                <div className="eyebrow-line" />
                AI Dental Intelligence
              </div>

              <div className="hero-chips">
                {heroChips.map((chip, ci) => (
                  <span key={chip} className="hero-chip" style={{ animationDelay: `${0.2 + ci * 0.1}s` }}>{chip}</span>
                ))}
              </div>

              <h1 className="hero-title">
                <span className="line line-1">Dent</span>
                <span className="line line-2"><span className="accent">SAM</span></span>
              </h1>

              <p className="hero-sub" style={{ minHeight: '3.5rem' }}>
                {subText}<span className="type-cursor" />
              </p>

              <div className="cta-row">
                {isLoggedIn ? (
                  <Link to="/MainFunctions" className="btn-join">
                    <span className="btn-join-text">Go to Dashboard</span>
                    <span className="btn-join-arrow">→</span>
                  </Link>
                ) : (
                  <>
                    <Link to="/Register" className="btn-join">
                      <span className="btn-join-text">Join Now</span>
                      <span className="btn-join-arrow">→</span>
                    </Link>
                    <Link to="/Login" className="btn-login">
                      <span className="btn-login-text">Login</span>
                      <span className="btn-login-arrow">→</span>
                    </Link>
                  </>
                )}
              </div>

              <div className="action-strip">
                <span className="action-pill">Live detection</span>
                <span className="action-pill">Secure patient flow</span>
                <span className="action-pill">Cloud-backed reports</span>
              </div>

              <div className="stats-row">
                {quickStats.map((stat) => (
                  <div className="stat" key={stat.label}>
                    <div className="stat-num">
                      <Counter value={stat.value} />
                    </div>
                    <div className="stat-label">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="visual-side">
            <div className="tooth-display">
              <div className="orbit-ring"><div className="orbit-dot" /></div>
              <div className="orbit-ring orbit-ring-2">
                <div className="orbit-dot" style={{ opacity: 0.5 }} />
              </div>

              <svg className="tooth-svg" viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="tG" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#e8e0d0" stopOpacity="0.9" />
                    <stop offset="100%" stopColor="#c8bfa8" stopOpacity="0.7" />
                  </linearGradient>
                  <linearGradient id="gG" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--app-accent)" stopOpacity="0.8" />
                    <stop offset="100%" stopColor="var(--app-accent)" stopOpacity="0" />
                  </linearGradient>
                  <filter id="glow">
                    <feGaussianBlur stdDeviation="3" result="blur" />
                    <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
                  </filter>
                </defs>
                <path d="M100 20 C75 20,55 35,50 55 C45 72,48 85,52 100 C56 115,58 130,60 150 C62 165,68 178,80 180 C88 181,93 175,96 165 L100 148 L104 165 C107 175,112 181,120 180 C132 178,138 165,140 150 C142 130,144 115,148 100 C152 85,155 72,150 55 C145 35,125 20,100 20Z"
                  fill="url(#tG)" stroke="var(--app-accent)" strokeWidth="0.8" filter="url(#glow)" strokeOpacity="0.3" />
                <path d="M96 148 L96 178" stroke="rgba(0,0,0,0.1)" strokeWidth="1" />
                <path d="M104 148 L104 178" stroke="rgba(0,0,0,0.1)" strokeWidth="1" />
                <path d="M80 30 C72 38,68 50,70 62" stroke="white" strokeWidth="3" strokeLinecap="round" opacity="0.4" />
                <rect x="48" y="70" width="104" height="2" fill="url(#gG)" opacity="0.9">
                  <animate attributeName="y" values="30;175;30" dur="3s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0;0.9;0" dur="3s" repeatCount="indefinite" />
                </rect>
                <circle cx="85" cy="80" r="6" fill="none" stroke="#f43f5e" strokeWidth="1.5" opacity="0.85">
                  <animate attributeName="r" values="6;10;6" dur="2s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.85;0.3;0.85" dur="2s" repeatCount="indefinite" />
                </circle>
                <circle cx="85" cy="80" r="2" fill="#f43f5e" opacity="0.9" />
                <circle cx="115" cy="95" r="5" fill="none" stroke="var(--app-accent)" strokeWidth="1.5" opacity="0.7">
                  <animate attributeName="r" values="5;8;5" dur="2.5s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.7;0.2;0.7" dur="2.5s" repeatCount="indefinite" />
                </circle>
                <circle cx="115" cy="95" r="2" fill="var(--app-accent)" opacity="0.9" />
              </svg>
            </div>

            <div className="data-card data-card-1">
              <div className="card-label">Detection</div>
              <div className="card-value"><span className="hl">Cavity</span> Found</div>
              <div className="card-bar-row">
                {[1, 1, 1, 1, 0, 0, 0].map((a, i) => <div key={i} className={`card-bar ${a ? 'on' : ''}`} />)}
              </div>
            </div>

            <div className="data-card data-card-2">
              <div className="card-label">Confidence</div>
              <div className="card-value"><span className="hl">97.4</span>%</div>
              <div className="card-bar-row">
                {[1, 1, 1, 1, 1, 1, 0].map((a, i) => <div key={i} className={`card-bar ${a ? 'on' : ''}`} />)}
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* ── HOW IT WORKS SECTION ── */}
      <section className={`hiw-section${howInView ? ' in-view' : ''}`}>
        <div className="hiw-inner" ref={howRef}>
          <div className={`hiw-header${howInView ? ' in-view' : ''}`}>
            <div className="section-eyebrow">How it works</div>
            <h2 className="section-heading">Three steps to AI diagnosis</h2>
            <p className="section-sub" style={{ margin: '0 auto' }}>
              From upload to report in seconds — our streamlined workflow puts the power of AI in every dental appointment.
            </p>
          </div>

          <div className="hiw-grid" style={{ position: 'relative' }}>
            {/* Connector lines */}
            <div className="hiw-connector">
              <div className="hiw-connector-dot" />
            </div>
            <div className="hiw-connector hiw-connector-2">
              <div className="hiw-connector-dot" />
            </div>

            {howSteps.map((step, i) => (
              <div
                key={step.num}
                className={`hiw-step${howInView ? ' in-view' : ''}`}
                style={{
                  '--step-color': step.color,
                  transitionDelay: howInView ? `${i * 0.12}s` : '0s',
                } as React.CSSProperties}
              >
                <div className="hiw-step-num">STEP {step.num}</div>
                <div className="hiw-icon-wrap">{step.icon}</div>
                <div className="hiw-title">{step.title}</div>
                <p className="hiw-desc">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TRUST STRIP ── */}
      <section className="trust-section" ref={trustRef}>
        <div className="trust-inner">
          <div className={`trust-label${trustInView ? ' in-view' : ''}`}>
            Trusted by clinics · Powered by world-class AI
          </div>
          <div className={`trust-marquee-wrapper${trustInView ? ' in-view' : ''}`}>
            <div className="trust-marquee-track">
              {/* Render twice for seamless loop */}
              {[...trustBadges, ...trustBadges].map((b, idx) => (
                <span key={idx} className="trust-chip">
                  <span className="chip-icon">{b.icon}</span>
                  {b.label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}
