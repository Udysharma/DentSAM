import { Link, useNavigate } from 'react-router-dom';
import React, { useEffect, useState } from 'react';
import axios from 'axios';
import HeroGlassCards from '../theme/HeroGlassCards';
import PipelineDiagram from './PipelineDiagram';
import Monogram3D from './Monogram3D';
import SampleOpgDemo from './SampleOpgDemo';
import { CLASS_DATA } from '../config/constants';
import { apiUrl } from '../config/api';
import imgRadar from '../assets/1.jpg';
import imgSignal from '../assets/2.jpg';

interface CapabilityItem {
  index: string;
  status: string;
  palette: 'radar' | 'signal' | 'orbit' | 'soft';
  eyebrow: string;
  title: string;
  summary: string;
  to: string;
  cta: string;
  specs: string[];
}

const CAPABILITIES: CapabilityItem[] = [
  {
    index: '01',
    status: 'YOLO11 + SAM',
    palette: 'radar',
    eyebrow: 'Panoramic X-ray scan',
    title: 'OPG Detection',
    summary:
      'Upload a panoramic dental X-ray to highlight caries, fractures, impacted teeth, and periapical infections directly on the radiograph.',
    to: '/ImageUpload',
    cta: 'Open X-Ray Studio',
    specs: [
      'YOLO11 (best5.pt) bounding box detection across 6 dental conditions',
      'MobileSAM polygon masks over affected teeth and roots',
      'Live contrast, brightness, polarity invert, and fullscreen zoom',
      'Save scan and report straight to a Clinic ID record',
    ],
  },
  {
    index: '02',
    status: 'PDF & INR Quotes',
    palette: 'signal',
    eyebrow: 'Treatment billing',
    title: 'Cost Analyzer',
    summary:
      'Turn detected findings into an editable INR treatment estimate, apply clinic discounts or insurance offsets, and print the patient PDF.',
    to: '/CostAnalyzer',
    cta: 'Open Cost Analyzer',
    specs: [
      'Maps scan findings to standard restorative and surgical procedures',
      'Edit procedure names, notes, and min/max INR fee ranges inline',
      'Supports percentage discounts and insurance deductions',
      'Exports clean patient-ready diagnostic and quotation PDFs',
    ],
  },
  {
    index: '03',
    status: 'Before / After',
    palette: 'orbit',
    eyebrow: 'Follow-up review',
    title: 'Compare Scans',
    summary:
      'Compare earlier and follow-up OPGs with an interactive split slider or side-by-side layout to verify healing and treatment results.',
    to: '/CompareXrays',
    cta: 'Open Scan Comparator',
    specs: [
      'Drag split slider across pre-op and post-op radiographs',
      'Switch between split overlay and side-by-side layout',
      'Compare recorded findings and doctor notes per visit',
      'Jump directly from any patient X-ray history page',
    ],
  },
  {
    index: '04',
    status: 'Clinic Records',
    palette: 'soft',
    eyebrow: 'Patient charts',
    title: 'Patient Dossier',
    summary:
      'Keep Clinic IDs, patient contact details, stored panoramic X-rays, and clinician notes organized in one searchable directory.',
    to: '/MyPatients',
    cta: 'Open Patient Directory',
    specs: [
      '6-digit Clinic ID generator with auto-fill during X-ray upload',
      'Search and sort patients by name, age, or Clinic ID',
      'Edit patient demographics or download registration receipts',
      'Browse past OPGs with full-resolution lightbox view',
    ],
  },
];

const PIPELINE_STEPS = [
  {
    step: 'STEP 01',
    title: 'Upload the panoramic OPG',
    desc: 'Drop a JPEG, PNG, WEBP, or BMP radiograph into the viewer. Adjust contrast, brightness, or polarity before checking detections.',
  },
  {
    step: 'STEP 02',
    title: 'Review boxes and tooth masks',
    desc: 'Toggle bounding boxes and MobileSAM segmentation masks, filter by class, and click any highlighted area to inspect confidence and clinical notes.',
  },
  {
    step: 'STEP 03',
    title: 'Save chart and download PDF',
    desc: 'Link the scan to a patient Clinic ID, edit recommended procedures and INR pricing, and export the diagnostic report as a PDF.',
  },
];

function CardArt({ palette }: { palette: CapabilityItem['palette'] }) {
  if (palette === 'radar') {
    return <img className="project-card__bg-img" src={imgRadar} alt="" loading="lazy" />;
  }
  if (palette === 'signal') {
    return <img className="project-card__bg-img" src={imgSignal} alt="" loading="lazy" />;
  }
  if (palette === 'orbit') {
    return (
      <svg className="project-card__art" viewBox="0 0 600 420" fill="none" aria-hidden="true">
        <circle cx="380" cy="175" r="115" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1" />
        <circle
          cx="380"
          cy="175"
          r="70"
          stroke="currentColor"
          strokeOpacity="0.45"
          strokeWidth="1"
          strokeDasharray="4 4"
        />
        <line x1="380" y1="28" x2="380" y2="322" stroke="var(--red)" strokeWidth="1.5" />
        <circle cx="380" cy="175" r="10" stroke="currentColor" strokeWidth="1.5" fill="var(--card-bg, transparent)" />
        <circle cx="295" cy="135" r="3" fill="currentColor" />
        <circle cx="462" cy="212" r="3" fill="var(--red)" />
      </svg>
    );
  }
  return (
    <svg className="project-card__art" viewBox="0 0 600 420" fill="none" aria-hidden="true">
      <rect x="292" y="50" width="172" height="224" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1" />
      <path d="M 292 66 L 292 50 L 308 50" stroke="var(--red)" strokeWidth="1.5" />
      <path d="M 448 274 L 464 274 L 464 258" stroke="var(--red)" strokeWidth="1.5" />
      <path
        d="M 378 68 C 340 68, 316 94, 314 126 C 312 152, 326 176, 332 204 C 336 226, 342 254, 354 256 C 364 258, 370 232, 378 214 C 386 232, 392 258, 402 256 C 414 254, 420 226, 424 204 C 430 176, 444 152, 442 126 C 440 94, 416 68, 378 68 Z"
        stroke="currentColor"
        strokeOpacity="0.48"
        strokeWidth="1.4"
      />
      <line x1="378" y1="68" x2="378" y2="214" stroke="var(--red)" strokeOpacity="0.55" strokeDasharray="4 4" />
      <circle cx="354" cy="256" r="3" fill="var(--red)" />
    </svg>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [activePreview, setActivePreview] = useState<CapabilityItem | null>(null);
  const [selectedTier, setSelectedTier] = useState<'high' | 'medium' | 'low'>('high');

  const [aiQuestion, setAiQuestion] = useState('');
  const [aiReply, setAiReply] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    setIsLoggedIn(!!(localStorage.getItem('token') || sessionStorage.getItem('token')));
  }, []);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.querySelectorAll('.ed-reveal').forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: '0px 0px -6%', threshold: 0.08 }
    );
    const targets = document.querySelectorAll('.ed-reveal');
    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActivePreview(null);
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, []);

  const handleQuickAiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = aiQuestion.trim();
    if (!q || aiLoading) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await axios.post(apiUrl('/api/chat'), { message: q });
      setAiReply(res.data.reply);
    } catch {
      setAiError('Could not reach the backend chat service right now. Please try again shortly.');
    } finally {
      setAiLoading(false);
    }
  };

  const conditions = Object.entries(CLASS_DATA);

  return (
    <div>
      {/* ── HERO ── */}
      <section className="hero founder-hero" aria-labelledby="hero-title">
        <HeroGlassCards />
        <div className="hero-index">
          <span>DentSAM · Dental OPG Platform</span>
          <span>YOLO11 · MOBILESAM · CLINICAL CHARTS</span>
        </div>

        <div className="hero-copy">
          <p className="kicker">
            <span className="live-dot" aria-hidden="true" />
            Dental radiograph workspace
          </p>
          <h1 id="hero-title">
            Read panoramic
            <br />
            X-rays faster.
          </h1>
          <div className="hero-bottom">
            <div>
              <p>
                Upload an OPG scan, inspect flagged caries, fractures, and infections on an
                interactive canvas, and save the PDF report directly to the patient’s chart.
              </p>
              <div className="hero-actions">
                {isLoggedIn ? (
                  <>
                    <Link to="/MainFunctions" className="ed-btn">
                      <span>Open Workspace</span>
                      <span aria-hidden="true">↗</span>
                    </Link>
                    <Link to="/ImageUpload" className="ed-btn ed-btn--ghost">
                      <span>Upload X-Ray</span>
                      <span aria-hidden="true">→</span>
                    </Link>
                  </>
                ) : (
                  <>
                    <Link to="/Register" className="ed-btn">
                      <span>Register Clinic</span>
                      <span aria-hidden="true">↗</span>
                    </Link>
                    <Link to="/Login" className="ed-btn ed-btn--ghost">
                      <span>Doctor Login</span>
                      <span aria-hidden="true">→</span>
                    </Link>
                  </>
                )}
              </div>
            </div>
            <a className="round-link" href="#modules">
              <span>View<br />modules</span>
              <span aria-hidden="true">↓</span>
            </a>
          </div>
        </div>

        <p className="hero-signature">
          <span>DentSAM v2.1</span>
          <span>6 Dental Conditions · Patient Charts · PDF Reports</span>
        </p>
      </section>

      {/* ── 01 / FOUR CLINICAL MODULES (GEOMETRIC TEMPLATE STYLE) ── */}
      <section className="section" id="modules" aria-labelledby="modules-title">
        <header className="section-heading">
          <p className="section-number">01 / What’s inside</p>
          <h2 id="modules-title">
            Four core
            <br />
            clinic workflows.
          </h2>
          <p>
            Built around what happens during a dental visit: scanning the OPG, pricing treatment,
            checking follow-up radiographs, and keeping patient files together.
          </p>
        </header>

        <div className="project-grid">
          {CAPABILITIES.map((item) => (
            <article key={item.index} className={`project-card project-card--${item.palette} ed-reveal`}>
              <button
                type="button"
                onClick={() => (isLoggedIn ? navigate(item.to) : setActivePreview(item))}
                aria-label={`${item.title} — ${item.cta}`}
              >
                <div className="project-card__meta">
                  <span>{item.index}</span>
                  <span>{item.status}</span>
                </div>
                <div className="project-card__field" aria-hidden="true">
                  <CardArt palette={item.palette} />
                </div>
                <div className="project-card__copy">
                  <p>{item.eyebrow}</p>
                  <h3>{item.title}</h3>
                  <p>{item.summary}</p>
                  <span className="text-link">
                    {isLoggedIn ? item.cta : 'Preview workflow'}{' '}
                    <span aria-hidden="true">↗</span>
                  </span>
                </div>
              </button>
            </article>
          ))}
        </div>
      </section>

      {/* ── 02 / INTERACTIVE SAMPLE OPG SANDBOX ── */}
      <section className="section" aria-labelledby="demo-title">
        <header className="section-heading">
          <p className="section-number">02 / Try the radiograph viewer</p>
          <h2 id="demo-title">Test the detection canvas.</h2>
          <p>
            No login needed to preview how DentSAM inspects a panoramic scan. Switch between boxes
            and masks, adjust the confidence threshold, or click a flagged tooth.
          </p>
        </header>

        <SampleOpgDemo />
      </section>

      {/* ── 03 / MONOGRAM & CHAIRSIDE REVIEW ── */}
      <section className="section founder-thesis" aria-labelledby="thesis-title">
        <Monogram3D />

        <div className="thesis-copy ed-reveal">
          <p className="section-number">03 / Chairside review</p>
          <h2 id="thesis-title">Built for quick second opinions.</h2>
          <blockquote>
            “Reviewing a panoramic film shouldn’t require switching between three separate apps.”
          </blockquote>
          <p>
            DentSAM keeps detection overlays, brightness/contrast tools, doctor notes, and patient
            history in one place. Click any highlighted tooth to view its confidence score and
            recommended clinical action, or hide overlays to inspect the raw film.
          </p>
          <Link className="text-link" to="/AboutUs">
            See how the system is structured <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </section>

      {/* ── 03 / WORKFLOW STEPS ── */}
      <section className="section" aria-labelledby="pipeline-title">
        <header className="section-heading section-heading--row">
          <div>
            <p className="section-number">04 / Workflow</p>
            <h2 id="pipeline-title">From upload to saved chart.</h2>
          </div>
          <p>
            No complicated setup between appointments. Upload an OPG, verify what the detector
            flagged, and attach the report to the patient’s Clinic ID.
          </p>
        </header>

        <ol className="mini-timeline">
          {PIPELINE_STEPS.map((s) => (
            <li key={s.step} className="ed-reveal">
              <time>{s.step}</time>
              <span className="timeline-dot" aria-hidden="true" />
              <div>
                <h3>{s.title}</h3>
                <p>{s.desc}</p>
              </div>
            </li>
          ))}
        </ol>

        <Link className="wide-link" to="/AboutUs">
          <span>Read technical overview and team</span>
          <span aria-hidden="true">→</span>
        </Link>
      </section>

      {/* ── 04 / STACK DIAGRAM ── */}
      <section className="section build-teaser" aria-labelledby="stack-title">
        <PipelineDiagram />

        <div className="ed-reveal">
          <p className="section-number">05 / Architecture</p>
          <h2 id="stack-title">Three services working together.</h2>
          <p>
            The React frontend draws bounding boxes and segmentation masks directly on an HTML5
            Canvas. Node.js handles clinic login, OTP verification, and patient records, while a
            Python FastAPI service runs the YOLO11 and MobileSAM models — packaged with Docker and
            orchestrated on Kubernetes.
          </p>
          <div className="infra-pills" aria-label="Deployment and container infrastructure">
            <span>Docker</span>
            <span>Kubernetes</span>
            <span>FastAPI</span>
            <span>Express API</span>
          </div>
          <Link className="text-link" to={isLoggedIn ? '/MainFunctions' : '/Register'}>
            {isLoggedIn ? 'Go to workspace' : 'Create clinic account'}{' '}
            <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </section>

      {/* ── 05 / CONDITIONS COVERED ── */}
      <section className="section" aria-labelledby="conditions-title">
        <header className="section-heading section-heading--row">
          <div>
            <p className="section-number">06 / Conditions covered</p>
            <h2 id="conditions-title">Six dental findings.</h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'flex-start' }}>
            <span style={{ fontFamily: 'var(--mono)', fontSize: '10px', textTransform: 'uppercase', color: 'var(--muted)' }}>
              Confidence threshold view
            </span>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {([
                ['high', '≥ 75% High'],
                ['medium', '50–74% Medium'],
                ['low', '< 50% Low'],
              ] as const).map(([tier, label]) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setSelectedTier(tier)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '30px',
                    border: '1px solid ' + (selectedTier === tier ? 'var(--ink)' : 'var(--line)'),
                    background: selectedTier === tier ? 'var(--ink)' : 'transparent',
                    color: selectedTier === tier ? 'var(--bone)' : 'var(--ink)',
                    fontFamily: 'var(--mono)',
                    fontSize: '10px',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    cursor: 'pointer',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </header>

        <div className="guestbook-strip">
          {conditions.map(([name, info]) => (
            <article key={name} className="guestbook-note ed-reveal">
              <div>
                <h4>{name}</h4>
                <p>{info.rec[selectedTier]}</p>
              </div>
              <div className="guestbook-note__meta">
                <span>Severity: {info.sev}</span>
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: '50%',
                    background: info.color,
                    display: 'inline-block',
                  }}
                />
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ── 06 / CLINIC ACCESS & DENTAL Q&A ── */}
      <section className="contact-section" aria-labelledby="access-title">
        <div className="contact-intro">
          <p className="section-number">07 / Clinic desk</p>
          <h2 id="access-title">Get started or ask a question.</h2>
          <p>
            Try a quick dental question using the clinic assistant on the right, or sign in to
            manage patient charts and analyze OPGs.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginTop: '28px' }}>
            {isLoggedIn ? (
              <>
                <Link to="/MainFunctions" className="ed-btn">
                  <span>Open Workspace</span>
                  <span aria-hidden="true">↗</span>
                </Link>
                <Link to="/ImageUpload" className="ed-btn ed-btn--ghost">
                  <span>Upload X-Ray</span>
                  <span aria-hidden="true">→</span>
                </Link>
              </>
            ) : (
              <>
                <Link to="/Login" className="ed-btn">
                  <span>Doctor Sign In</span>
                  <span aria-hidden="true">↗</span>
                </Link>
                <Link to="/Register" className="ed-btn ed-btn--ghost">
                  <span>Register Clinic</span>
                  <span aria-hidden="true">→</span>
                </Link>
              </>
            )}
          </div>
        </div>

        <form
          onSubmit={handleQuickAiSubmit}
          className="ed-card"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '24px',
            padding: 'clamp(24px, 4vw, 44px)',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingBottom: '14px',
              borderBottom: '1px solid var(--line-soft)',
              fontFamily: 'var(--mono)',
              fontSize: '10px',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.14em',
              color: 'var(--muted)',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', color: 'var(--ink)' }}>
              <span className="live-dot" aria-hidden="true" />
              Dental Q&amp;A
            </span>
            <span>Clinic Assistant</span>
          </div>

          <div>
            <label className="ed-label" htmlFor="home-ai-query">
              <span>Ask about an OPG finding or dental condition</span>
            </label>
            <textarea
              id="home-ai-query"
              className="ed-textarea"
              rows={3}
              placeholder="e.g. How do periapical radiolucencies appear on a panoramic OPG?"
              value={aiQuestion}
              onChange={(e) => setAiQuestion(e.target.value)}
              maxLength={350}
              required
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
            <button type="submit" className="ed-btn" disabled={aiLoading || !aiQuestion.trim()}>
              <span>{aiLoading ? 'Checking…' : 'Send Question'}</span>
              <span aria-hidden="true">↗</span>
            </button>
            <span style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)' }}>
              {aiQuestion.length} / 350
            </span>
          </div>

          {aiError && <div className="ed-alert ed-alert--error">{aiError}</div>}
          {aiReply && (
            <div style={{ borderTop: '1px solid var(--line)', paddingTop: '18px' }}>
              <p className="section-number" style={{ marginBottom: '8px' }}>Reply</p>
              <p style={{ margin: 0, fontSize: '15px', lineHeight: 1.6, color: 'var(--ink)' }}>
                {aiReply}
              </p>
            </div>
          )}
        </form>
      </section>

      {/* Module Preview Modal */}
      {activePreview && (
        <div className="ed-modal-overlay" onClick={() => setActivePreview(null)}>
          <div className="ed-modal" style={{ maxWidth: '580px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <span className="section-number" style={{ margin: 0 }}>
                Module {activePreview.index} · {activePreview.status}
              </span>
              <button
                type="button"
                onClick={() => setActivePreview(null)}
                style={{ background: 'none', border: 0, fontSize: '24px', cursor: 'pointer', lineHeight: 1 }}
                aria-label="Close module preview"
              >
                ×
              </button>
            </div>

            <h3 style={{ margin: '0 0 10px', fontSize: '34px', fontWeight: 560, letterSpacing: '-0.05em', lineHeight: 0.95 }}>
              {activePreview.title}
            </h3>
            <p style={{ margin: '0 0 18px', fontSize: '15px', color: 'var(--ink-soft)', lineHeight: 1.55 }}>
              {activePreview.summary}
            </p>

            <ul className="technical-list" style={{ margin: '0 0 24px' }}>
              {activePreview.specs.map((spec) => (
                <li key={spec} style={{ padding: '10px 0' }}>
                  {spec}
                </li>
              ))}
            </ul>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="ed-btn"
                onClick={() => {
                  setActivePreview(null);
                  navigate('/Login');
                }}
              >
                <span>Sign In to Open</span>
                <span aria-hidden="true">↗</span>
              </button>
              <button
                type="button"
                className="ed-btn ed-btn--ghost"
                onClick={() => {
                  setActivePreview(null);
                  navigate('/Register');
                }}
              >
                <span>Register Clinic</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
