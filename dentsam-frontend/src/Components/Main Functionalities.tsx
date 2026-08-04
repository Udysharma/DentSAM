import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import api from '../lib/axiosInstance';

// ── Helper: decode JWT name ──
function getDoctorName(): string {
  try {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    if (!token) return '';
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload?.name || payload?.firstName || payload?.email?.split('@')[0] || '';
  } catch {
    return '';
  }
}

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function StatCounter({ target, suffix }: { target: number, suffix: string }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let startTimestamp: number | null = null;
    const duration = 1800;
    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 3); // cubic ease-out
      setCount(ease * target);
      if (progress < 1) window.requestAnimationFrame(step);
    };
    window.requestAnimationFrame(step);
  }, [target]);
  return <span>{Math.floor(count)}{suffix}</span>;
}

function LiveClock() {
  const [time, setTime] = useState(() => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  const [date, setDate] = useState(() => new Date().toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' }));
  useEffect(() => {
    const id = setInterval(() => {
      setTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      setDate(new Date().toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' }));
    }, 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <div style={{ textAlign: 'right' }}>
      <div className="clock-time">{time}</div>
      <div className="clock-date">{date}</div>
    </div>
  );
}

// Individual card
function DashCard({ item, index, mounted }: {
  item: { to: string; icon: React.ReactNode; title: string; description: string; accentColor: string; tag: string; gradient: string; };
  index: number;
  mounted: boolean;
}) {
  return (
    <Link
      to={item.to}
      className={`dash-card bento-card-${index}${mounted ? ' mounted' : ''}`}
      style={{
        '--card-accent': item.accentColor,
        '--card-gradient': item.gradient,
        animationDelay: `${0.05 + index * 0.08}s`
      } as React.CSSProperties}
    >
      {/* Animated background glow */}
      <div className="dash-card-glow" />
      {/* Content */}
      <div className="dash-card-inner">
        <div className="dash-icon-wrap">
          {item.icon}
        </div>
        <div className="dash-content">
          <div className="dash-tag">{item.tag}</div>
          <div className="dash-title">{item.title}</div>
          <p className="dash-desc">{item.description}</p>
        </div>
        <div className="dash-arrow">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" width="16" height="16">
            <line x1="5" y1="12" x2="19" y2="12"/>
            <polyline points="12 5 19 12 12 19"/>
          </svg>
        </div>
      </div>
    </Link>
  );
}

const ACTIVITY_ITEMS = [
  { color: '#3b82f6', icon: '👤', label: 'New patient registered', sub: 'Patient profile created · 2 min ago' },
  { color: '#8b5cf6', icon: '🧠', label: 'X-Ray analysis complete', sub: 'Cavity detected at 97.4% confidence · 18 min ago' },
  { color: '#10b981', icon: '📄', label: 'Report generated', sub: 'PDF report ready for download · 1 hr ago' },
  { color: '#f59e0b', icon: '⭐', label: 'Feedback submitted', sub: 'Dr. received a 5-star review · Yesterday' },
];

const AI_MODELS = [
  { name: 'YOLO11', desc: 'Object Detection', status: 'online', color: '#06b6d4' },
  { name: 'MobileSAM', desc: 'Segmentation', status: 'online', color: '#8b5cf6' },
  { name: 'ReportGen', desc: 'PDF Generation', status: 'online', color: '#10b981' },
];

function MainFunctionalities() {
  const location = useLocation();
  const [doctorName, setDoctorName] = useState('');
  const [mounted, setMounted] = useState(false);
  const [patientCount, setPatientCount] = useState<number | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const token = params.get('token');
    if (token) {
      localStorage.setItem('token', token);
      sessionStorage.setItem('token', token);
      window.history.replaceState({}, '', '/MainFunctions');
    }
    setDoctorName(getDoctorName());
    const t = setTimeout(() => setMounted(true), 30);
    api.get('/api/dentists/patients')
      .then(res => setPatientCount(Array.isArray(res.data) ? res.data.length : null))
      .catch(() => setPatientCount(null));
    return () => clearTimeout(t);
  }, [location]);

  const menuItems = [
    {
      to: '/PatientRegister',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
          <circle cx="9" cy="7" r="4"/>
          <line x1="19" y1="8" x2="19" y2="14"/>
          <line x1="22" y1="11" x2="16" y2="11"/>
        </svg>
      ),
      title: 'Register Patient',
      description: 'Add a new patient to your clinic and create their digital medical profile',
      accentColor: '#3b82f6',
      gradient: 'linear-gradient(135deg, rgba(59,130,246,0.15), rgba(99,102,241,0.08))',
      tag: 'New',
    },
    {
      to: '/ImageUpload',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
          <polyline points="17 8 12 3 7 8"/>
          <line x1="12" y1="3" x2="12" y2="15"/>
        </svg>
      ),
      title: 'Upload X-Ray',
      description: 'Upload panoramic X-rays for instant AI-powered anomaly detection',
      accentColor: '#8b5cf6',
      gradient: 'linear-gradient(135deg, rgba(139,92,246,0.15), rgba(6,182,212,0.08))',
      tag: 'AI',
    },
    {
      to: '/ViewPatient',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14 2 14 8 20 8"/>
          <line x1="16" y1="13" x2="8" y2="13"/>
          <line x1="16" y1="17" x2="8" y2="17"/>
          <polyline points="10 9 9 9 8 9"/>
        </svg>
      ),
      title: 'View Patient',
      description: 'Search, view and manage patient records and X-ray history',
      accentColor: '#10b981',
      gradient: 'linear-gradient(135deg, rgba(16,185,129,0.12), rgba(20,184,166,0.08))',
      tag: 'Records',
    },
    {
      to: '/MyPatients',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
          <circle cx="9" cy="7" r="4"/>
          <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
          <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
        </svg>
      ),
      title: 'My Patients',
      description: 'View and manage all registered patients in one consolidated view',
      accentColor: '#14b8a6',
      gradient: 'linear-gradient(135deg, rgba(20,184,166,0.12), rgba(6,182,212,0.08))',
      tag: 'All',
    },
    {
      to: '/CompareXrays',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="3" width="20" height="18" rx="2"/>
          <line x1="12" y1="3" x2="12" y2="21"/>
          <polyline points="8 8 5 12 8 16"/>
          <polyline points="16 8 19 12 16 16"/>
        </svg>
      ),
      title: 'Compare X-Rays',
      description: 'Compare pre-op vs. post-op OPG scans with interactive split-slider',
      accentColor: '#ec4899',
      gradient: 'linear-gradient(135deg, rgba(236,72,153,0.15), rgba(168,85,247,0.08))',
      tag: 'Visual',
    },
    {
      to: '/CostAnalyzer',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="12" y1="1" x2="12" y2="23"/>
          <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
        </svg>
      ),
      title: 'Cost Analyzer',
      description: 'Auto-calculate treatment costs, apply discounts, and print official patient estimates',
      accentColor: '#10b981',
      gradient: 'linear-gradient(135deg, rgba(16,185,129,0.15), rgba(59,130,246,0.08))',
      tag: 'Finance',
    },
    {
      to: '/Profile',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
          <circle cx="12" cy="7" r="4"/>
        </svg>
      ),
      title: 'Doctor Profile',
      description: 'View and update your personal info, clinic address, and account security',
      accentColor: '#38bdf8',
      gradient: 'linear-gradient(135deg, rgba(56,189,248,0.15), rgba(2,132,199,0.08))',
      tag: 'Account',
    },
    {
      to: '/Feedback',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
        </svg>
      ),
      title: 'Feedback',
      description: 'Share your thoughts to help improve the DentSAM platform',
      accentColor: '#f59e0b',
      gradient: 'linear-gradient(135deg, rgba(245,158,11,0.12), rgba(251,146,60,0.06))',
      tag: 'Help',
    },
  ];

  return (
    <div className="dashboard-root">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@300;400;500&display=swap');

        .dashboard-root {
          min-height: calc(100dvh - var(--navbar-h));
          background-color: var(--app-bg);
          background-image: 
            linear-gradient(rgba(255, 255, 255, 0.015) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255, 255, 255, 0.015) 1px, transparent 1px);
          background-size: 32px 32px;
          padding: clamp(1.5rem, 4vw, 2.5rem) clamp(1rem, 3vw, 1.25rem) clamp(2rem, 5vw, 3.75rem);
          transition: background 0.3s;
          position: relative;
          overflow-x: hidden;
        }
        [data-theme='dark'] .dashboard-root {
          background-image: 
            linear-gradient(rgba(6,182,212,0.04) 1px, transparent 1px),
            linear-gradient(90deg, rgba(6,182,212,0.04) 1px, transparent 1px);
        }

        .dashboard-wrapper { 
          max-width: 1420px; 
          margin: 0 auto; 
          position: relative; 
          z-index: 1; 
          display: grid;
          grid-template-columns: 340px 1fr;
          gap: 2rem;
          align-items: start;
        }

        /* ── Welcome Banner ── */
        .welcome-banner {
          display: flex;
          flex-direction: column;
          gap: 1rem;
          background: var(--app-surface);
          border: 1px solid var(--app-border);
          border-radius: 1.25rem;
          padding: 1.5rem 1.75rem;
          margin-bottom: 1.5rem;
          box-shadow: var(--app-shadow-sm);
          animation: fadeUp 0.4s cubic-bezier(0.16,1,0.3,1) both;
          position: relative;
          overflow: hidden;
        }
        .welcome-banner::before {
          content: '';
          position: absolute;
          top: 0; left: 0; right: 0;
          height: 2px;
          background: linear-gradient(90deg, var(--app-accent), var(--app-accent-2, #8b5cf6), var(--app-accent-3, #10b981));
          opacity: 0.8;
        }
        [data-theme='dark'] .welcome-banner {
          background: linear-gradient(135deg, rgba(6,182,212,0.06), rgba(139,92,246,0.04));
          border-color: rgba(6,182,212,0.18);
          box-shadow: var(--app-shadow), 0 0 0 1px rgba(6,182,212,0.08);
        }
        [data-theme='dark'] .welcome-banner::before {
          opacity: 1;
          box-shadow: 0 0 12px var(--app-accent-glow);
        }
        
        .welcome-left { display: flex; align-items: center; gap: 1.1rem; }
        .welcome-avatar {
          width: 3.5rem; height: 3.5rem; border-radius: 50%;
          background: linear-gradient(135deg, var(--app-accent), var(--app-accent-2, #8b5cf6));
          display: flex; align-items: center; justify-content: center;
          font-family: 'Inter', sans-serif; font-size: 1.35rem;
          font-weight: 800; color: white; flex-shrink: 0;
          box-shadow: 0 4px 16px var(--app-accent-glow), 0 0 0 3px var(--app-surface), 0 0 0 5px var(--app-border);
          position: relative;
        }
        .welcome-avatar::after {
          content: '';
          position: absolute;
          bottom: 1px; right: 1px;
          width: 10px; height: 10px;
          background: #22c55e;
          border-radius: 50%;
          border: 2px solid var(--app-surface);
          box-shadow: 0 0 8px rgba(34,197,94,0.6);
        }
        .welcome-text .greeting {
          font-size: 0.63rem; color: var(--app-muted); font-weight: 600;
          text-transform: uppercase; letter-spacing: 0.14em;
          font-family: 'JetBrains Mono', monospace;
        }
        .welcome-text .name {
          font-family: 'Inter', sans-serif; font-size: 1.2rem;
          font-weight: 800; color: var(--app-text); margin: 2px 0 0;
          letter-spacing: -0.03em;
        }
        .welcome-right {
          display: flex; align-items: center;
          justify-content: space-between;
          gap: 1.5rem;
        }
        .clock-time {
          font-family: 'JetBrains Mono', monospace;
          font-size: 1.35rem; font-weight: 500;
          color: var(--app-accent);
          letter-spacing: 0.06em;
          text-shadow: 0 0 24px var(--app-accent-glow);
          line-height: 1;
        }
        .clock-date {
          font-family: 'JetBrains Mono', monospace;
          font-size: 0.6rem;
          color: var(--app-muted);
          letter-spacing: 0.08em;
          text-transform: uppercase;
          margin-top: 4px;
        }
        .welcome-status {
          display: flex; align-items: center; gap: 0.45rem;
          font-size: 0.6rem; color: var(--app-muted);
          font-family: 'JetBrains Mono', monospace;
          letter-spacing: 0.1em; text-transform: uppercase;
          padding: 0.35rem 0.8rem;
          background: rgba(34,197,94,0.08);
          border: 1px solid rgba(34,197,94,0.2);
          border-radius: 999px;
        }
        .status-dot-green {
          width: 7px; height: 7px; border-radius: 50%;
          background: #22c55e;
          box-shadow: 0 0 10px rgba(34,197,94,0.8);
          animation: pulseDot 2s ease-in-out infinite;
          flex-shrink: 0;
        }

        /* ── Quick Stats ── */
        .quick-stats-col {
          display: flex; flex-direction: column; gap: 8px; margin-bottom: 1.5rem;
          animation: fadeUp 0.5s ease 0.1s both;
        }
        .stat-chip {
          background: var(--app-surface);
          border: 1px solid var(--app-border);
          padding: 10px 14px; border-radius: 10px;
          display: flex; align-items: center; gap: 10px;
          font-size: 0.8rem; color: var(--app-text);
          box-shadow: var(--app-shadow-sm);
          transition: all 0.25s cubic-bezier(0.16,1,0.3,1);
          position: relative;
          overflow: hidden;
          cursor: default;
        }
        .stat-chip::after {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(135deg, var(--chip-color, transparent) 0%, transparent 100%);
          opacity: 0;
          transition: opacity 0.25s;
        }
        .stat-chip:hover {
          transform: translateX(4px);
          box-shadow: var(--app-shadow);
          border-color: var(--chip-color, var(--app-border-focus));
        }
        .stat-chip:hover::after { opacity: 0.05; }
        [data-theme='dark'] .stat-chip {
          background: rgba(6,182,212,0.03);
          border-color: rgba(6,182,212,0.12);
        }
        [data-theme='dark'] .stat-chip:hover {
          border-color: var(--chip-color, var(--app-accent));
          background: rgba(6,182,212,0.06);
        }
        .stat-chip-left { display: flex; align-items: center; gap: 8px; flex: 1; }
        .stat-chip .val { 
          font-weight: 700; color: var(--app-accent); 
          font-family: 'JetBrains Mono', monospace;
          margin-left: auto;
          font-size: 0.85rem;
        }
        .stat-chip .dot { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; }
        .stat-chip .dot.blue   { background: #3b82f6; box-shadow: 0 0 8px rgba(59,130,246,0.5); }
        .stat-chip .dot.purple { background: #8b5cf6; box-shadow: 0 0 8px rgba(139,92,246,0.5); }
        .stat-chip .dot.green  { background: #10b981; box-shadow: 0 0 8px rgba(16,185,129,0.5); }
        .stat-chip .dot.amber  { background: #f59e0b; box-shadow: 0 0 8px rgba(245,158,11,0.5); }

        /* ── Dashboard Cards (Bento Box) ── */
        .bento-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(270px, 1fr));
          grid-auto-rows: minmax(140px, auto);
          gap: 14px;
          margin-bottom: 2.5rem;
        }
        
        .bento-card-0 { grid-column: span 2; grid-row: span 2; }
        .bento-card-1 { grid-column: span 1; grid-row: span 2; }

        @media (max-width: 800px) {
          .bento-card-0, .bento-card-1 { grid-column: span 1; grid-row: span 1; }
        }

        .dash-card {
          display: flex; flex-direction: column; justify-content: center;
          background: var(--app-surface);
          border: 1px solid var(--app-border);
          border-radius: 18px;
          text-decoration: none; cursor: pointer;
          box-shadow: var(--app-shadow-sm);
          position: relative; overflow: hidden;
          opacity: 0; transform: translateY(24px);
          transition: box-shadow 0.3s ease, transform 0.3s cubic-bezier(0.16,1,0.3,1), border-color 0.3s ease;
          min-height: 140px;
          height: 100%;
        }
        .dash-card:hover {
          transform: translateY(-5px);
          box-shadow: var(--app-shadow), 0 0 0 1px color-mix(in srgb, var(--card-accent) 30%, transparent);
          border-color: color-mix(in srgb, var(--card-accent) 40%, transparent);
        }
        [data-theme='dark'] .dash-card {
          background: var(--app-surface);
          border-color: rgba(6,182,212,0.1);
          box-shadow: var(--app-shadow-sm), 0 0 0 1px rgba(6,182,212,0.04);
        }
        [data-theme='dark'] .dash-card:hover {
          border-color: color-mix(in srgb, var(--card-accent) 50%, transparent);
          box-shadow: var(--app-shadow), 0 0 32px color-mix(in srgb, var(--card-accent) 18%, transparent);
        }
        .dash-card.mounted {
          animation: fadeUp 0.55s cubic-bezier(0.16,1,0.3,1) both;
        }

        /* Animated background glow on card */
        .dash-card-glow {
          position: absolute;
          inset: 0;
          background: var(--card-gradient, transparent);
          opacity: 0;
          transition: opacity 0.4s ease;
          pointer-events: none;
          z-index: 0;
        }
        .dash-card:hover .dash-card-glow { opacity: 1; }

        /* Colored top border on card */
        .dash-card::before {
          content: '';
          position: absolute;
          top: 0; left: 0; right: 0;
          height: 2px;
          background: var(--card-accent);
          opacity: 0;
          transition: opacity 0.3s ease;
          z-index: 3;
        }
        .dash-card:hover::before { opacity: 1; }

        .dash-card-inner {
          display: flex; align-items: center; gap: 18px;
          padding: 26px 28px;
          position: relative; z-index: 1;
        }

        .dash-icon-wrap {
          width: 58px; height: 58px; border-radius: 14px;
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
          background: color-mix(in srgb, var(--card-accent) 8%, var(--app-surface-2));
          color: var(--card-accent); 
          transition: all 0.3s cubic-bezier(0.16,1,0.3,1);
          border: 1px solid color-mix(in srgb, var(--card-accent) 20%, var(--app-border));
        }
        .dash-card:hover .dash-icon-wrap {
          background: color-mix(in srgb, var(--card-accent) 14%, transparent);
          border-color: color-mix(in srgb, var(--card-accent) 45%, transparent);
          transform: scale(1.08) rotate(-2deg);
          box-shadow: 0 8px 24px color-mix(in srgb, var(--card-accent) 30%, transparent);
        }
        .dash-icon-wrap svg { width: 26px; height: 26px; }

        .dash-content { flex: 1; min-width: 0; }
        .dash-tag {
          display: inline-block; font-size: 0.58rem; font-weight: 700;
          letter-spacing: 0.12em; text-transform: uppercase;
          color: var(--card-accent);
          background: color-mix(in srgb, var(--card-accent) 10%, transparent);
          border: 1px solid color-mix(in srgb, var(--card-accent) 30%, transparent);
          padding: 3px 9px; border-radius: 6px; margin-bottom: 8px;
          font-family: 'JetBrains Mono', monospace;
        }
        .dash-title {
          font-family: 'Inter', sans-serif; font-size: 1.05rem; font-weight: 700;
          color: var(--app-text); margin: 0 0 6px; letter-spacing: -0.02em;
        }
        .dash-desc { font-size: 0.81rem; color: var(--app-muted); line-height: 1.65; margin: 0; }

        .dash-arrow {
          width: 36px; height: 36px; border-radius: 10px;
          display: flex; align-items: center; justify-content: center;
          color: var(--app-muted); background: var(--app-surface-2);
          flex-shrink: 0; transition: all 0.3s cubic-bezier(0.16,1,0.3,1);
          border: 1px solid transparent;
        }
        .dash-card:hover .dash-arrow {
          background: var(--card-accent); color: white;
          transform: translateX(6px);
          box-shadow: 0 6px 20px color-mix(in srgb, var(--card-accent) 55%, transparent);
          border-color: transparent;
        }

        /* ── Recent Activity ── */
        .activity-section {
          animation: fadeUp 0.5s ease 0.3s both;
        }
        .activity-header {
          display: flex; align-items: center; justify-content: space-between;
          margin-bottom: 14px;
        }
        .activity-title {
          font-family: 'Inter', sans-serif; font-size: 0.85rem; font-weight: 700;
          color: var(--app-text); letter-spacing: -0.01em;
          display: flex; align-items: center; gap: 8px;
        }
        .activity-badge {
          font-family: 'JetBrains Mono', monospace; font-size: 0.57rem;
          color: #22c55e; background: rgba(34,197,94,0.08);
          border: 1px solid rgba(34,197,94,0.2);
          padding: 3px 10px; border-radius: 999px;
          letter-spacing: 0.1em;
          display: flex; align-items: center; gap: 5px;
        }
        .activity-badge::before {
          content: '';
          width: 6px; height: 6px; border-radius: 50%;
          background: #22c55e;
          box-shadow: 0 0 8px rgba(34,197,94,0.8);
          animation: pulseDot 1.5s ease-in-out infinite;
        }
        .activity-list { display: flex; flex-direction: column; gap: 6px; }
        .activity-row {
          display: flex; align-items: stretch; gap: 0;
          border-radius: 12px;
          background: var(--app-surface-2);
          border: 1px solid var(--app-border);
          transition: all 0.25s ease;
          cursor: default;
          overflow: hidden;
        }
        .activity-row:hover {
          border-color: var(--app-border-glow);
          background: var(--app-surface);
          transform: translateX(5px);
          box-shadow: var(--app-shadow-sm);
        }
        [data-theme='dark'] .activity-row {
          background: rgba(6,182,212,0.03);
          border-color: rgba(6,182,212,0.1);
        }
        [data-theme='dark'] .activity-row:hover {
          background: rgba(6,182,212,0.07);
          border-color: rgba(6,182,212,0.25);
        }
        .activity-color-bar {
          width: 3px;
          align-self: stretch;
          flex-shrink: 0;
          border-radius: 12px 0 0 12px;
        }
        .activity-inner {
          display: flex; align-items: flex-start; gap: 10px;
          padding: 11px 14px;
          flex: 1;
        }
        .activity-icon {
          font-size: 0.9rem; margin-top: 1px; flex-shrink: 0;
          opacity: 0.85;
        }
        .activity-text .a-label {
          font-size: 0.825rem; color: var(--app-text); font-weight: 600; margin-bottom: 2px;
        }
        .activity-text .a-sub {
          font-family: 'JetBrains Mono', monospace;
          font-size: 0.6rem; color: var(--app-muted);
          letter-spacing: 0.02em;
        }

        /* ── AI Models Status Panel ── */
        .ai-status-section {
          margin-top: 1.25rem;
          animation: fadeUp 0.5s ease 0.4s both;
        }
        .ai-status-header {
          display: flex; align-items: center; justify-content: space-between;
          margin-bottom: 10px;
        }
        .ai-status-title {
          font-family: 'Inter', sans-serif; font-size: 0.85rem; font-weight: 700;
          color: var(--app-text);
        }
        .ai-status-list { display: flex; flex-direction: column; gap: 6px; }
        .ai-model-row {
          display: flex; align-items: center; justify-content: space-between;
          padding: 9px 14px;
          background: var(--app-surface);
          border: 1px solid var(--app-border);
          border-radius: 10px;
          transition: all 0.22s;
        }
        [data-theme='dark'] .ai-model-row {
          background: rgba(6,182,212,0.03);
          border-color: rgba(6,182,212,0.1);
        }
        .ai-model-row:hover {
          border-color: var(--model-color, var(--app-accent));
          box-shadow: 0 0 0 1px color-mix(in srgb, var(--model-color, var(--app-accent)) 20%, transparent);
          transform: translateX(3px);
        }
        .ai-model-info { display: flex; align-items: center; gap: 10px; }
        .ai-model-dot {
          width: 8px; height: 8px; border-radius: 50%;
          background: var(--model-color, #10b981);
          box-shadow: 0 0 10px var(--model-color, #10b981);
          animation: pulseDot 2s ease-in-out infinite;
          flex-shrink: 0;
        }
        .ai-model-name { font-size: 0.8rem; font-weight: 700; color: var(--app-text); }
        .ai-model-desc { font-size: 0.68rem; color: var(--app-muted); font-family: 'JetBrains Mono', monospace; }
        .ai-online-badge {
          font-size: 0.57rem; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase;
          font-family: 'JetBrains Mono', monospace;
          color: #10b981; background: rgba(16,185,129,0.1);
          border: 1px solid rgba(16,185,129,0.22);
          padding: 2px 8px; border-radius: 999px;
        }

        /* ── Footer ── */
        .dashboard-footer {
          text-align: center; margin-top: 32px; padding: 16px;
          color: var(--app-muted); font-size: 0.78rem;
          display: flex; align-items: center; justify-content: center; gap: 8px;
          border-top: 1px solid var(--app-border);
          font-family: 'JetBrains Mono', monospace;
          letter-spacing: 0.04em;
        }

        @media (max-width: 1024px) {
          .dashboard-wrapper { grid-template-columns: 1fr; }
        }
        @media (max-width: 600px) {
          .dash-card-inner { padding: 18px; gap: 14px; }
          .dash-icon-wrap { width: 50px; height: 50px; border-radius: 12px; }
          .welcome-banner { padding: 1.25rem 1.25rem; }
          .clock-time { font-size: 1.1rem; }
          .welcome-status { display: none; }
          .stat-chip { width: 100%; }
        }
      `}</style>

      <div className="dashboard-wrapper">
        {/* ── LEFT PANEL ── */}
        <div className="dashboard-left">

          {/* ── Welcome Banner ── */}
          <div className="welcome-banner">
            <div className="welcome-left">
              <div className="welcome-avatar">
                {doctorName ? doctorName.charAt(0).toUpperCase() : '🩺'}
              </div>
              <div className="welcome-text">
                <div className="greeting">{getGreeting()}</div>
                <p className="name">
                  {doctorName ? `Dr. ${doctorName}` : 'Doctor'}
                </p>
              </div>
            </div>
            <div className="welcome-right">
              <LiveClock />
              <div className="welcome-status">
                <div className="status-dot-green" />
                Online
              </div>
            </div>
          </div>

          {/* ── Quick Stats ── */}
          <div className="quick-stats-col">
            <div className="stat-chip" style={{ '--chip-color': '#3b82f6' } as React.CSSProperties}>
              <div className="stat-chip-left">
                <div className="dot blue" />
                <span>Total Patients</span>
              </div>
              <span className="val">
                {patientCount !== null
                  ? <StatCounter target={patientCount} suffix="" />
                  : '—'}
              </span>
            </div>
            <div className="stat-chip" style={{ '--chip-color': '#8b5cf6' } as React.CSSProperties}>
              <div className="stat-chip-left">
                <div className="dot purple" />
                <span>AI Models</span>
              </div>
              <span className="val"><StatCounter target={3} suffix="" /> active</span>
            </div>
            <div className="stat-chip" style={{ '--chip-color': '#10b981' } as React.CSSProperties}>
              <div className="stat-chip-left">
                <div className="dot green" />
                <span>Encryption</span>
              </div>
              <span className="val"><StatCounter target={256} suffix="-bit" /></span>
            </div>
            <div className="stat-chip" style={{ '--chip-color': '#f59e0b' } as React.CSSProperties}>
              <div className="stat-chip-left">
                <div className="dot amber" />
                <span>System Uptime</span>
              </div>
              <span className="val"><StatCounter target={99} suffix="%" /></span>
            </div>
          </div>
          
          {/* ── Recent Activity ── */}
          <div className="activity-section">
            <div className="activity-header">
              <div className="activity-title">
                Recent Activity
              </div>
              <span className="activity-badge">LIVE</span>
            </div>
            <div className="activity-list">
              {ACTIVITY_ITEMS.map((item, i) => (
                <div className="activity-row" key={i}>
                  <div className="activity-color-bar" style={{ background: item.color, boxShadow: `0 0 8px ${item.color}60` }} />
                  <div className="activity-inner">
                    <div className="activity-icon">{item.icon}</div>
                    <div className="activity-text">
                      <div className="a-label">{item.label}</div>
                      <div className="a-sub">{item.sub}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ── AI Models Status ── */}
          <div className="ai-status-section">
            <div className="ai-status-header">
              <div className="ai-status-title">AI System Status</div>
              <span className="activity-badge" style={{ color: '#06b6d4', background: 'rgba(6,182,212,0.08)', borderColor: 'rgba(6,182,212,0.2)' }}>
                INFERENCE READY
              </span>
            </div>
            <div className="ai-status-list">
              {AI_MODELS.map((model, i) => (
                <div
                  className="ai-model-row"
                  key={i}
                  style={{ '--model-color': model.color } as React.CSSProperties}
                >
                  <div className="ai-model-info">
                    <div className="ai-model-dot" style={{ background: model.color, boxShadow: `0 0 10px ${model.color}` }} />
                    <div>
                      <div className="ai-model-name">{model.name}</div>
                      <div className="ai-model-desc">{model.desc}</div>
                    </div>
                  </div>
                  <span className="ai-online-badge">● online</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── RIGHT PANEL ── */}
        <div className="dashboard-right">
          <div className="bento-grid">
            {menuItems.map((item, index) => (
              <DashCard key={index} item={item} index={index} mounted={mounted} />
            ))}
          </div>

          <div className="dashboard-footer">
            🔒 &nbsp;All data encrypted · HIPAA-compliant · DentSAM v2.0
          </div>
        </div>
      </div>
    </div>
  );
}

export default MainFunctionalities;