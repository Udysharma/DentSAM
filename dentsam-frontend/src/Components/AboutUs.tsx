import { useState, useEffect, useRef } from 'react';
import shivanandImg from '../assets/shivanand.jpg';
import guideImg from '../assets/guide.jpg';
import udayImg from '../assets/udaysharma.jpeg';

function useInView(threshold = 0.1) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setInView(true); obs.disconnect(); }
    }, { threshold });
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return { ref, inView };
}

const TEAM = [
  { initials: 'AS', name: 'Amit Kumar Sanger', role: 'Guide & Mentor', color: '#f59e0b', image: guideImg },
  { initials: 'SS', name: 'Shivanad Shukla', role: 'Backend & DevOps Developer', color: '#3b82f6', image: shivanandImg },
  { initials: 'US', name: 'Uday Sharma', role: 'ML, AI & DevOps Developer', color: '#10b981', image: udayImg },
  { initials: 'UN', name: 'Unnati', role: 'Frontend Developer', color: '#8b5cf6' },
];

const TECH_STACK = [
  { name: 'React', color: '#61DAFB', bg: 'rgba(97,218,251,0.1)' },
  { name: 'TypeScript', color: '#3178C6', bg: 'rgba(49,120,198,0.1)' },
  { name: 'Node.js', color: '#339933', bg: 'rgba(51,153,51,0.1)' },
  { name: 'MongoDB', color: '#47A248', bg: 'rgba(71,162,72,0.1)' },
  { name: 'YOLO11', color: '#14b8c8', bg: 'rgba(20,184,200,0.1)' },
  { name: 'SAM', color: '#8b5cf6', bg: 'rgba(139,92,246,0.1)' },
  { name: 'FastAPI', color: '#009688', bg: 'rgba(0,150,136,0.1)' },
  { name: 'REST API', color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' },
];

const METRICS = [
  { value: '98%', label: 'Detection Accuracy', color: '#10b981' },
  { value: '0.3s', label: 'Inference Time', color: '#3b82f6' },
  { value: '12+', label: 'Disease Classes', color: '#8b5cf6' },
  { value: '100%', label: 'Modular Design', color: '#14b8c8' },
];

function AboutUs() {
  const [, setActiveFeature] = useState(0);
  const { ref: archRef, inView: archInView } = useInView();
  const { ref: featRef, inView: featInView } = useInView();
  const { ref: metricRef, inView: metricInView } = useInView();
  const { ref: teamRef, inView: teamInView } = useInView();

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveFeature((prev) => (prev + 1) % 3);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="about-root">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&family=JetBrains+Mono:wght@300;400;500&display=swap');

        .about-root {
          min-height: calc(100dvh - var(--navbar-h));
          background: var(--app-bg);
          color: var(--app-text);
          font-family: 'Inter', sans-serif;
          position: relative;
          overflow-x: hidden;
          transition: background 0.3s, color 0.3s;
        }

        /* Ambient bg orbs */
        .about-root::before {
          content: '';
          position: fixed; top: -10%; right: -8%;
          width: 480px; height: 480px; border-radius: 50%;
          background: radial-gradient(circle, var(--app-accent-glow), transparent 70%);
          pointer-events: none; z-index: 0; filter: blur(60px);
        }
        .about-root::after {
          content: '';
          position: fixed; bottom: -8%; left: -8%;
          width: 360px; height: 360px; border-radius: 50%;
          background: radial-gradient(circle, rgba(139,92,246,0.08), transparent 70%);
          pointer-events: none; z-index: 0; filter: blur(60px);
        }

        /* Grid lines */
        .about-grid-bg {
          position: fixed; inset: 0;
          background-image:
            linear-gradient(var(--app-border) 1px, transparent 1px),
            linear-gradient(90deg, var(--app-border) 1px, transparent 1px);
          background-size: 60px 60px;
          pointer-events: none; z-index: 0; opacity: 0.25;
        }

        .about-content {
          position: relative; z-index: 1;
          max-width: 1200px;
          margin: 0 auto;
          padding: clamp(2.5rem, 5vw, 5rem) clamp(1rem, 4vw, 2.5rem) 4rem;
        }

        /* ── HERO ── */
        .about-hero {
          margin-bottom: clamp(3rem, 6vw, 5.5rem);
          animation: fadeUp 0.7s cubic-bezier(0.16,1,0.3,1) both;
        }
        .about-breadcrumb {
          display: inline-flex; align-items: center; gap: 8px;
          font-family: monospace;
          font-size: 0.65rem; font-weight: 500;
          color: var(--app-accent); letter-spacing: 0.15em;
          text-transform: uppercase; margin-bottom: 20px;
        }
        .about-breadcrumb::before {
          content: ''; width: 22px; height: 1px; background: var(--app-accent);
        }
        .about-main-title {
          font-size: clamp(2.5rem, 6vw, 4.5rem);
          font-weight: 800; line-height: 1.05;
          letter-spacing: -0.04em;
          color: var(--app-text);
          margin-bottom: 1.5rem;
        }
        .about-main-title .hl {
          background: var(--app-gradient-brand);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        .about-main-sub {
          font-size: clamp(1rem, 2vw, 1.2rem);
          font-weight: 400;
          color: var(--app-muted);
          line-height: 1.75;
          max-width: 700px;
        }

        /* ── SECTION HEADERS ── */
        .section-label {
          font-family: monospace;
          font-size: 0.65rem; font-weight: 600;
          color: var(--app-accent); letter-spacing: 0.15em;
          text-transform: uppercase; margin-bottom: 8px;
          display: flex; align-items: center; gap: 8px;
        }
        .section-label::before {
          content: ''; width: 20px; height: 1px; background: var(--app-accent);
        }
        .section-title-lg {
          font-size: clamp(1.5rem, 3vw, 2.2rem); font-weight: 800;
          color: var(--app-text); letter-spacing: -0.03em;
          margin: 0 0 1rem;
        }
        .section-desc {
          font-size: 0.95rem; color: var(--app-muted); line-height: 1.7;
          max-width: 600px; margin-bottom: 2.5rem;
        }

        /* ── ARCH SECTION ── */
        .arch-section {
          background: var(--app-surface);
          border: 1px solid var(--app-border);
          border-radius: 1.75rem;
          padding: clamp(2rem, 5vw, 3.5rem);
          margin-bottom: 2rem;
          box-shadow: var(--app-shadow);
          position: relative; overflow: hidden;
          opacity: 0; transform: translateY(28px);
          transition: opacity 0.7s ease, transform 0.7s cubic-bezier(0.16,1,0.3,1);
        }
        .arch-section.in-view { opacity: 1; transform: translateY(0); }
        .arch-section::before {
          content: '';
          position: absolute; top: 0; left: 0; right: 0; height: 3px;
          background: var(--app-gradient-brand);
          border-radius: 1.75rem 1.75rem 0 0;
        }

        .arch-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
          margin-bottom: 2rem;
        }
        @media (max-width: 900px) {
          .arch-grid { grid-template-columns: 1fr; }
        }

        .arch-card {
          padding: 28px;
          background: var(--app-surface-glass);
          border: 1px solid var(--app-border);
          border-radius: 1.25rem;
          backdrop-filter: blur(12px);
          transition: all 0.3s cubic-bezier(0.16,1,0.3,1);
          position: relative; overflow: hidden;
        }
        .arch-card::before {
          content: '';
          position: absolute; top: 0; left: 0; right: 0; height: 2.5px;
          background: var(--arch-color, var(--app-accent));
          opacity: 0; transition: opacity 0.28s;
          border-radius: inherit;
        }
        .arch-card:hover {
          transform: translateY(-5px);
          border-color: var(--app-border-glow);
          box-shadow: var(--app-shadow-lg);
        }
        .arch-card:hover::before { opacity: 1; }
        .arch-num {
          font-family: monospace; font-size: 0.65rem;
          color: var(--arch-color, var(--app-accent)); letter-spacing: 0.14em;
          text-transform: uppercase; margin-bottom: 14px;
          opacity: 0.75;
        }
        .arch-card-title {
          font-size: 1.1rem; font-weight: 700; color: var(--app-text);
          margin-bottom: 10px;
        }
        .arch-card-desc {
          font-size: 0.88rem; line-height: 1.7; color: var(--app-muted);
        }

        /* Tech stack tags */
        .tech-stack-box {
          background: var(--app-surface-2);
          border: 1px solid var(--app-border);
          border-radius: 1rem; padding: 1.25rem 1.5rem;
        }
        .tech-box-label {
          font-family: monospace; font-size: 0.65rem;
          color: var(--app-muted); letter-spacing: 0.12em;
          text-transform: uppercase; margin-bottom: 1rem;
        }
        .tech-tags { display: flex; flex-wrap: wrap; gap: 8px; }
        .tech-tag {
          font-family: monospace; font-size: 0.75rem;
          font-weight: 600; padding: 6px 14px; border-radius: 8px;
          border: 1px solid; transition: all 0.2s ease;
          cursor: default;
        }
        .tech-tag:hover { transform: translateY(-2px); filter: brightness(1.15); }

        /* ── FEATURES SECTION ── */
        .features-section {
          display: grid; grid-template-columns: 1fr 1fr;
          gap: 20px; margin-bottom: 2rem;
          opacity: 0; transform: translateY(28px);
          transition: opacity 0.7s ease 0.1s, transform 0.7s cubic-bezier(0.16,1,0.3,1) 0.1s;
        }
        .features-section.in-view { opacity: 1; transform: translateY(0); }
        @media (max-width: 768px) { .features-section { grid-template-columns: 1fr; } }

        .feature-card {
          background: var(--app-surface);
          border: 1px solid var(--app-border);
          border-radius: 1.5rem; padding: 2.5rem;
          box-shadow: var(--app-shadow);
          transition: all 0.3s ease; position: relative; overflow: hidden;
        }
        .feature-card:hover {
          transform: translateY(-4px);
          box-shadow: var(--app-shadow-lg);
          border-color: var(--app-border-glow);
        }
        .feature-card::before {
          content: '';
          position: absolute; top: 0; left: 0; right: 0; height: 2.5px;
          background: var(--app-gradient-brand); opacity: 0; transition: opacity 0.3s;
          border-radius: inherit;
        }
        .feature-card:hover::before { opacity: 1; }

        .fi-icon {
          width: 54px; height: 54px; border-radius: 14px;
          display: flex; align-items: center; justify-content: center;
          font-size: 1.5rem; margin-bottom: 1.25rem;
          background: var(--app-accent-glow);
          border: 1px solid var(--app-border-glow);
        }
        .fi-title { font-size: 1.3rem; font-weight: 700; color: var(--app-text); margin-bottom: 0.75rem; }
        .fi-desc { font-size: 0.9rem; line-height: 1.75; color: var(--app-muted); margin-bottom: 1.25rem; }
        .fi-list { list-style: none; padding: 0; margin: 0; }
        .fi-list li {
          font-size: 0.88rem; color: var(--app-text-secondary);
          padding: 8px 0 8px 24px; position: relative; line-height: 1.55;
          border-bottom: 1px solid var(--app-border);
        }
        .fi-list li:last-child { border-bottom: none; }
        .fi-list li::before {
          content: '→'; position: absolute; left: 0;
          color: var(--app-accent); font-weight: 700;
        }

        /* ── METRICS SECTION ── */
        .metrics-section {
          background: var(--app-surface);
          border: 1px solid var(--app-border);
          border-radius: 1.75rem;
          padding: clamp(2rem, 5vw, 3.5rem);
          margin-bottom: 2rem;
          position: relative; overflow: hidden;
          opacity: 0; transform: translateY(28px);
          transition: opacity 0.7s ease, transform 0.7s cubic-bezier(0.16,1,0.3,1);
        }
        .metrics-section.in-view { opacity: 1; transform: translateY(0); }
        .metrics-section::before {
          content: '';
          position: absolute; top: 0; left: 0; right: 0; height: 3px;
          background: var(--app-gradient-brand);
          border-radius: 1.75rem 1.75rem 0 0;
        }
        .metrics-grid {
          display: grid; grid-template-columns: repeat(4, 1fr);
          gap: 24px;
        }
        @media (max-width: 900px) { .metrics-grid { grid-template-columns: repeat(2, 1fr); } }
        @media (max-width: 480px) { .metrics-grid { grid-template-columns: 1fr; } }

        .metric-item {
          text-align: center; padding: 1.5rem 1rem;
          border-radius: 1.1rem;
          background: var(--app-surface-glass);
          border: 1px solid var(--app-border);
          backdrop-filter: blur(10px);
          transition: all 0.25s ease;
        }
        .metric-item:hover {
          transform: translateY(-4px);
          border-color: var(--app-border-glow);
          box-shadow: var(--app-shadow);
        }
        .metric-value {
          font-family: monospace;
          font-size: 2.5rem; font-weight: 700;
          line-height: 1; margin-bottom: 0.5rem; display: block;
        }
        .metric-label {
          font-family: monospace;
          font-size: 0.68rem; color: var(--app-muted);
          text-transform: uppercase; letter-spacing: 0.1em;
        }

        /* ── TEAM SECTION ── */
        .team-section {
          opacity: 0; transform: translateY(28px);
          transition: opacity 0.7s ease 0.1s, transform 0.7s cubic-bezier(0.16,1,0.3,1) 0.1s;
          margin-bottom: 2rem;
        }
        .team-section.in-view { opacity: 1; transform: translateY(0); }

        .team-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 18px;
        }
        @media (max-width: 1000px) { .team-grid { grid-template-columns: repeat(2, 1fr); } }
        @media (max-width: 500px) { .team-grid { grid-template-columns: 1fr; } }

        .t-card {
          background: var(--app-surface-glass);
          backdrop-filter: blur(16px);
          border: 1px solid var(--app-border);
          border-radius: 1.25rem;
          padding: 2rem 1.25rem;
          text-align: center;
          transition: transform 0.28s cubic-bezier(0.16,1,0.3,1), box-shadow 0.28s ease, border-color 0.28s ease;
          position: relative; overflow: hidden;
        }
        .t-card::before {
          content: '';
          position: absolute; top: 0; left: 0; right: 0; height: 3px;
          background: var(--tc-color, var(--app-accent));
          opacity: 0; transition: opacity 0.28s;
          border-radius: inherit;
        }
        .t-card:hover {
          transform: translateY(-6px);
          border-color: rgba(8,145,178,0.28);
          box-shadow: var(--app-shadow-lg), 0 0 0 1px var(--app-accent-glow);
        }
        .t-card:hover::before { opacity: 1; }

        .t-avatar {
          width: 4.5rem; height: 4.5rem;
          border-radius: 50%; margin: 0 auto 1rem;
          display: flex; align-items: center; justify-content: center;
          font-family: 'Inter', sans-serif; font-size: 1.35rem; font-weight: 800;
          color: white;
          position: relative;
          box-shadow: 0 4px 20px rgba(0,0,0,0.15);
        }
        .t-avatar::after {
          content: ''; position: absolute; inset: -4px;
          border-radius: 50%;
          border: 2px solid rgba(8,145,178,0.25);
          animation: pulseRing 2.5s ease-in-out infinite;
        }
        .t-name {
          font-size: 0.95rem; font-weight: 700; color: var(--app-text);
          margin-bottom: 4px;
        }
        .t-role {
          font-family: monospace;
          font-size: 0.68rem; color: var(--app-muted);
          letter-spacing: 0.08em; text-transform: uppercase;
        }

        /* ── DEPLOYMENT CARD ── */
        .deploy-card {
          background: var(--app-surface);
          border: 1px solid var(--app-border);
          border-radius: 1.75rem; padding: 3rem;
          text-align: center; box-shadow: var(--app-shadow);
          position: relative; overflow: hidden;
          animation: fadeUp 0.7s ease 0.6s both;
        }
        .deploy-card::before {
          content: '';
          position: absolute; top: 0; left: 0; right: 0; height: 3px;
          background: linear-gradient(90deg, #10b981, #059669, #10b981);
          background-size: 200% 100%;
          animation: shimmerBanner 3s linear infinite;
          border-radius: inherit;
        }
        @keyframes shimmerBanner {
          0%   { background-position: -200% center; }
          100% { background-position:  200% center; }
        }
        .deploy-badge {
          display: inline-flex; align-items: center; gap: 8px;
          background: linear-gradient(135deg, rgba(16,185,129,0.15), rgba(5,150,105,0.1));
          color: #10b981; padding: 10px 20px; border-radius: 999px;
          font-family: monospace;
          font-size: 0.72rem; font-weight: 600;
          text-transform: uppercase; letter-spacing: 0.1em;
          border: 1px solid rgba(16,185,129,0.25);
          margin-bottom: 1.5rem;
        }
        .deploy-badge::before { content: '✓'; font-weight: 900; }
        .deploy-title {
          font-size: clamp(1.4rem, 3vw, 2rem); font-weight: 800;
          color: var(--app-text); margin-bottom: 1rem; letter-spacing: -0.02em;
        }
        .deploy-text {
          font-size: 1rem; color: var(--app-muted); line-height: 1.75;
          max-width: 680px; margin: 0 auto;
        }

        @keyframes pulseRing {
          0%   { transform: scale(0.9); opacity: 0.7; }
          70%  { transform: scale(1.3); opacity: 0; }
          100% { transform: scale(1.3); opacity: 0; }
        }
      `}</style>

      <div className="about-grid-bg" aria-hidden="true" />

      <div className="about-content">

        {/* ── HERO ── */}
        <div className="about-hero">
          <div className="about-breadcrumb">About the Project</div>
          <h1 className="about-main-title">
            <span className="hl">Dental Disease</span>
            <br />Detection System
          </h1>
          <p className="about-main-sub">
            A modern web-based diagnostic platform leveraging machine learning to revolutionize
            dental healthcare through intelligent, accurate, and scalable disease detection.
          </p>
        </div>

        {/* ── ARCHITECTURE ── */}
        <div className={`arch-section${archInView ? ' in-view' : ''}`} ref={archRef}>
          <div className="section-label">Architecture</div>
          <h2 className="section-title-lg">System Architecture</h2>
          <p className="section-desc">
            A three-tier modular system engineered for scalability, reliability, and clinical accuracy.
          </p>

          <div className="arch-grid">
            {[
              { num: '01', title: 'Frontend Layer', desc: 'Responsive React + TypeScript interface with real-time feedback, dark/light mode, and seamless diagnostic workflows.', color: '#3b82f6' },
              { num: '02', title: 'Backend Engine', desc: 'Node.js REST API handling authentication, data orchestration, and secure patient record management.', color: '#8b5cf6' },
              { num: '03', title: 'ML Service', desc: 'Decoupled FastAPI service running YOLO11 object detection + SAM segmentation, integrated via RESTful APIs.', color: '#14b8c8' },
            ].map((a) => (
              <div key={a.num} className="arch-card" style={{ '--arch-color': a.color } as React.CSSProperties}>
                <div className="arch-num">LAYER {a.num}</div>
                <div className="arch-card-title">{a.title}</div>
                <p className="arch-card-desc">{a.desc}</p>
              </div>
            ))}
          </div>

          <div className="tech-stack-box">
            <div className="tech-box-label">Technology Stack</div>
            <div className="tech-tags">
              {TECH_STACK.map((t) => (
                <span
                  key={t.name}
                  className="tech-tag"
                  style={{ color: t.color, background: t.bg, borderColor: `${t.color}35` }}
                >
                  {t.name}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* ── FEATURES ── */}
        <div className={`features-section${featInView ? ' in-view' : ''}`} ref={featRef}>
          <div className="feature-card">
            <div className="fi-icon">🔧</div>
            <div className="fi-title">Modular Architecture</div>
            <p className="fi-desc">
              Clean separation of concerns enables independent development, testing, and deployment of system components.
            </p>
            <ul className="fi-list">
              <li>Decoupled ML module for easy model updates</li>
              <li>API-first integration approach</li>
              <li>Independent service scalability</li>
              <li>Simplified maintenance workflow</li>
            </ul>
          </div>

          <div className="feature-card">
            <div className="fi-icon">⚡</div>
            <div className="fi-title">Performance Optimized</div>
            <p className="fi-desc">
              Engineered for speed and reliability with optimized data flow and efficient resource management.
            </p>
            <ul className="fi-list">
              <li>Fast inference response times (0.3s avg)</li>
              <li>Optimized API communication layers</li>
              <li>Efficient data processing pipeline</li>
              <li>Scalable infrastructure design</li>
            </ul>
          </div>
        </div>

        {/* ── METRICS ── */}
        <div className={`metrics-section${metricInView ? ' in-view' : ''}`} ref={metricRef}>
          <div className="section-label" style={{ marginBottom: '1.5rem' }}>Performance</div>
          <div className="metrics-grid">
            {METRICS.map((m) => (
              <div className="metric-item" key={m.label}>
                <span className="metric-value" style={{ color: m.color }}>{m.value}</span>
                <div className="metric-label">{m.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* ── TEAM ── */}
        <div className={`team-section${teamInView ? ' in-view' : ''}`} ref={teamRef}>
          <div className="section-label" style={{ marginBottom: '8px' }}>People</div>
          <h2 className="section-title-lg">Meet the Team</h2>
          <p className="section-desc">The students behind DentSAM — built with passion for AI and healthcare.</p>

          <div className="team-grid">
            {TEAM.map((member) => (
              <div key={member.name} className="t-card" style={{ '--tc-color': member.color } as React.CSSProperties}>
                <div className="t-avatar" style={{ background: member.image ? 'transparent' : `linear-gradient(135deg, ${member.color}, ${member.color}99)` }}>
                  {member.image ? (
                    <img src={member.image} alt={member.name} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                  ) : (
                    member.initials
                  )}
                </div>
                <div className="t-name">{member.name}</div>
                <div className="t-role">{member.role}</div>
              </div>
            ))}
          </div>
        </div>

        {/* ── DEPLOYMENT ── */}
        <div className="deploy-card">
          <div className="deploy-badge">Production Ready</div>
          <h3 className="deploy-title">Built for Real-World Deployment</h3>
          <p className="deploy-text">
            This project demonstrates practical implementation of full-stack development principles,
            showcasing clean architecture, scalable design patterns, and readiness for healthcare
            environments where accuracy and reliability are paramount.
          </p>
        </div>

      </div>
    </div>
  );
}

export default AboutUs;