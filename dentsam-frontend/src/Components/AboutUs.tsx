import { Link } from 'react-router-dom';
import shivanandImg from '../assets/shivanand.jpg';
import guideImg from '../assets/guide.jpg';
import udayImg from '../assets/udaysharma.jpeg';
import WebGLField from './WebGLField';

const TEAM = [
  { initials: 'AS', name: 'Amit Kumar Sanger', role: 'Guide & Mentor', image: guideImg },
  { initials: 'SS', name: 'Shivanand Shukla', role: 'Backend & DevOps Developer', image: shivanandImg },
  { initials: 'US', name: 'Uday Sharma', role: 'ML, AI & DevOps Developer', image: udayImg },
  { initials: 'UN', name: 'Unnati', role: 'Frontend Developer' },
];

const TECH_STACK = [
  'React 18',
  'TypeScript',
  'Vite',
  'Node.js 20',
  'Express',
  'MongoDB Atlas',
  'YOLO11',
  'MobileSAM',
  'FastAPI',
  'Cloudinary',
  'Docker',
  'Kubernetes',
];

const METRICS = [
  { value: '98%', label: 'Detection Accuracy' },
  { value: '0.3s', label: 'Inference Time' },
  { value: '6', label: 'Pathology Classes' },
  { value: '3-Tier', label: 'Decoupled Stack' },
];

export default function AboutUs() {
  return (
    <div>
      {/* ── PAGE INTRO ── */}
      <section className="page-intro" style={{ position: 'relative', overflow: 'clip' }}>
        <WebGLField mode={4} />
        <p className="section-number">Project Architecture / Overview</p>
        <h1>
          How DentSAM
          <br />
          works.
        </h1>
        <p className="page-intro__lead">
          DentSAM connects a React radiograph canvas, an Express + MongoDB clinic backend, and a
          FastAPI detection service running YOLO11 and MobileSAM.
        </p>
        <div className="history-stats">
          {METRICS.map((m) => (
            <span key={m.label}>
              <strong>{m.value}</strong>
              {m.label}
            </span>
          ))}
        </div>
      </section>

      {/* ── ARCHITECTURE MAP ── */}
      <section className="section" aria-labelledby="arch-map-title">
        <header className="section-heading">
          <p className="section-number">01 / System topology</p>
          <h2 id="arch-map-title">Three separate services.</h2>
          <p>
            Keeping image inference separate from authentication and patient records lets the UI
            stay responsive while YOLO11 and MobileSAM process radiographs.
          </p>
        </header>

        <div className="architecture-map">
          <div className="architecture-node architecture-node--source">
            <span>Client Studio · Port 4000</span>
            <strong>React 18 + TypeScript + Canvas</strong>
            <p>Interactive pan/zoom OPG viewer, confidence thresholding, split-slider comparison, and jsPDF report generation.</p>
          </div>

          <div className="architecture-branch" aria-hidden="true">
            <i />
            <i />
          </div>

          <div className="architecture-node architecture-node--wasm">
            <span>Backend Engine · Port 4001</span>
            <strong>Node.js + Express</strong>
            <p>JWT + HttpOnly refresh cookies, OTP via Brevo API, Google OAuth, Groq dental chatbot, and Mongoose schemas.</p>
          </div>

          <div className="architecture-arrow" aria-hidden="true">⇄</div>

          <div className="architecture-node architecture-node--wasm">
            <span>AI Inference · Port 4002</span>
            <strong>FastAPI + YOLO11 + SAM</strong>
            <p>Object detection (best5.pt), MobileSAM polygon mask segmentation, and ROI CNN feature classification.</p>
          </div>

          <div className="architecture-branch" aria-hidden="true">
            <i />
            <i />
          </div>

          <div className="architecture-node architecture-node--edge">
            <span>Persistence &amp; Storage</span>
            <strong>MongoDB Atlas + Cloudinary</strong>
            <p>Clinic-scoped patient demographics, annotated OPG scans, and archival PDF reports stored securely in the cloud.</p>
          </div>
        </div>
      </section>

      {/* ── MODULAR DESIGN CHAPTERS ── */}
      <article className="build-chapter">
        <div className="eng-left-col">
          <div>
            <p className="section-number">02 / Engineering notes</p>
            <h2>Built to stay maintainable.</h2>
            <p className="eng-left-lead">
              Each runtime scales independently behind clean REST contracts, isolated containers,
              and Kubernetes manifests.
            </p>
          </div>

          <div className="ed-card eng-topology-card">
            <div className="eng-topology-card__head">
              <span>SERVICE TOPOLOGY</span>
              <span className="eng-status-pill">
                <i aria-hidden="true" /> 3 CONTAINERS
              </span>
            </div>

            <div className="eng-node-list">
              <div className="eng-node-row">
                <div>
                  <strong>Frontend Studio</strong>
                  <span>React 18 · Vite + Canvas</span>
                </div>
                <code>:4000</code>
              </div>
              <div className="eng-node-row">
                <div>
                  <strong>Core API &amp; Auth</strong>
                  <span>Node 20 · Express + MongoDB</span>
                </div>
                <code>:4001</code>
              </div>
              <div className="eng-node-row">
                <div>
                  <strong>AI Inference Pod</strong>
                  <span>FastAPI · YOLO11 + MobileSAM</span>
                </div>
                <code>:4002</code>
              </div>
              <div className="eng-node-row">
                <div>
                  <strong>Orchestration</strong>
                  <span>Docker Compose · Kubernetes k8s/</span>
                </div>
                <code>YAML</code>
              </div>
            </div>

            <div className="eng-topology-card__foot">
              <span>Independent model weight upgrades</span>
              <span>Zero-downtime rollout ready</span>
            </div>
          </div>
        </div>
        <div>
          <p>
            Because the FastAPI model server runs independently of the Node.js API, model weights
            can be updated or scaled via Docker and Kubernetes without touching patient records or
            login sessions.
          </p>
          <ul className="technical-list">
            <li>Decoupled ML microservice for frictionless YOLO11 / SAM weight upgrades</li>
            <li>Silent JWT access-token refresh interceptor with HttpOnly refresh cookies</li>
            <li>Client-side HTML5 Canvas compositing for instant contrast, brightness, and inversion</li>
            <li>Automated PDF synthesis combining annotated scans, findings, and INR cost estimates</li>
          </ul>
          <div className="binding-grid">
            {TECH_STACK.map((tech) => (
              <span key={tech}>{tech}</span>
            ))}
          </div>
        </div>
      </article>

      {/* ── TEAM ── */}
      <section className="section" aria-labelledby="team-title">
        <header className="section-heading">
          <p className="section-number">03 / People</p>
          <h2 id="team-title">Built by the team.</h2>
          <p>
            Developed under mentorship to bridge computer vision research with practical dental
            clinic workflows.
          </p>
        </header>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '18px',
          }}
        >
          {TEAM.map((member, idx) => (
            <article
              key={member.name}
              style={{
                border: '1px solid var(--line)',
                background: 'var(--paper)',
                padding: '28px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                minHeight: '300px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  marginBottom: '28px',
                }}
              >
                <span className="section-number" style={{ margin: 0 }}>
                  0{idx + 1}
                </span>
                {member.image ? (
                  <img
                    src={member.image}
                    alt={member.name}
                    style={{
                      width: '72px',
                      height: '72px',
                      borderRadius: '50%',
                      objectFit: 'cover',
                      border: '1px solid var(--ink)',
                    }}
                  />
                ) : (
                  <div
                    style={{
                      width: '72px',
                      height: '72px',
                      borderRadius: '50%',
                      border: '1px solid var(--ink)',
                      display: 'grid',
                      placeItems: 'center',
                      fontFamily: 'var(--mono)',
                      fontSize: '18px',
                      fontWeight: 600,
                    }}
                  >
                    {member.initials}
                  </div>
                )}
              </div>
              <div>
                <h3
                  style={{
                    margin: '0 0 8px',
                    fontSize: '26px',
                    fontWeight: 560,
                    letterSpacing: '-0.04em',
                    lineHeight: 1.05,
                  }}
                >
                  {member.name}
                </h3>
                <p
                  style={{
                    margin: 0,
                    fontFamily: 'var(--mono)',
                    fontSize: '10px',
                    letterSpacing: '0.07em',
                    textTransform: 'uppercase',
                    color: 'var(--muted)',
                  }}
                >
                  {member.role}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="section" style={{ paddingBottom: '120px' }}>
        <p className="section-number">04 / Deployment</p>
        <h2
          style={{
            margin: '0 0 28px',
            fontSize: 'clamp(40px, 6.5vw, 96px)',
            fontWeight: 560,
            letterSpacing: '-0.065em',
            lineHeight: 0.93,
          }}
        >
          Ready for clinical workflows.
        </h2>
        <p style={{ maxWidth: '680px', color: 'var(--ink-soft)', fontSize: '17px', margin: '0 0 36px' }}>
          Containerized for Docker Compose, Render, Modal, Vercel, and Kubernetes — designed so
          clinicians can upload OPGs and review structured findings immediately.
        </p>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <Link to="/Login" className="ed-btn">
            <span>Doctor Sign In</span>
            <span aria-hidden="true">↗</span>
          </Link>
          <Link to="/Register" className="ed-btn ed-btn--ghost">
            <span>Create Account</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
