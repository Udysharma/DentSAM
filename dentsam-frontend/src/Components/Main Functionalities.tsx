import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api from '../lib/axiosInstance';
import WebGLField from './WebGLField';

interface PatientSummary {
  _id: string;
  firstName: string;
  lastName?: string;
  clinicId: number;
  gender?: string;
  age?: number;
  birthDate?: string;
}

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

const MENU_ITEMS = [
  {
    index: '01',
    to: '/ImageUpload',
    title: 'Upload X-Ray',
    description: 'Upload panoramic OPG radiographs for YOLO11 + MobileSAM detection and PDF synthesis.',
    tag: 'OPG Studio',
    featured: true,
  },
  {
    index: '02',
    to: '/PatientRegister',
    title: 'Register Patient',
    description: 'Create a new patient profile with a generated Clinic ID and registration receipt PDF.',
    tag: 'Intake',
    featured: false,
  },
  {
    index: '03',
    to: '/ViewPatient',
    title: 'View Patient',
    description: 'Look up a patient by Clinic ID, inspect demographics, edit records, or browse stored OPGs.',
    tag: 'Lookup',
    featured: false,
  },
  {
    index: '04',
    to: '/MyPatients',
    title: 'My Patients',
    description: 'Browse, search, and sort your complete clinic patient directory in one consolidated view.',
    tag: 'Directory',
    featured: false,
  },
  {
    index: '05',
    to: '/CompareXrays',
    title: 'Compare X-Rays',
    description: 'Compare pre-op versus post-op radiographs with an interactive split-slider and side-by-side mode.',
    tag: 'Follow-up',
    featured: false,
  },
  {
    index: '06',
    to: '/CostAnalyzer',
    title: 'Cost Analyzer',
    description: 'Build editable procedure plans from detections, apply discounts, and export INR quotations.',
    tag: 'Billing',
    featured: false,
  },
  {
    index: '07',
    to: '/Profile',
    title: 'Doctor Profile',
    description: 'Manage your medical license ID, clinic details, experience, and account password.',
    tag: 'Account',
    featured: false,
  },
  {
    index: '08',
    to: '/Feedback',
    title: 'Feedback',
    description: 'Submit platform ratings, feature requests, and bug reports.',
    tag: 'Support',
    featured: false,
  },
];

const AI_MODELS = [
  { name: 'YOLO11', role: 'Object Detection · best5.pt', status: 'Online' },
  { name: 'MobileSAM', role: 'Polygon Mask Segmentation', status: 'Online' },
  { name: 'ReportGen', role: 'Clinical PDF Synthesis', status: 'Online' },
];

export default function MainFunctionalities() {
  const location = useLocation();
  const navigate = useNavigate();
  const [doctorName, setDoctorName] = useState('');
  const [patients, setPatients] = useState<PatientSummary[]>([]);
  const [patientsLoading, setPatientsLoading] = useState(true);
  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );

  useEffect(() => {
    const id = setInterval(() => {
      setClock(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const token = params.get('token');
    if (token) {
      localStorage.setItem('token', token);
      sessionStorage.setItem('token', token);
      window.history.replaceState({}, '', '/MainFunctions');
    }
    setDoctorName(getDoctorName());
    setPatientsLoading(true);
    api
      .get('/api/dentists/patients')
      .then((res) => {
        setPatients(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => setPatients([]))
      .finally(() => setPatientsLoading(false));
  }, [location]);

  const recentPatients = patients.slice(-4).reverse();

  return (
    <div>
      <style>{`
        .ws-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          border-top: 1px solid var(--line);
          border-left: 1px solid var(--line);
        }
        .ws-card {
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          min-height: 230px;
          padding: clamp(24px, 3vw, 38px);
          border-right: 1px solid var(--line);
          border-bottom: 1px solid var(--line);
          background: var(--bone);
          text-decoration: none;
          transition: background 200ms ease, color 200ms ease;
        }
        .ws-card:hover {
          background: var(--paper);
        }
        .ws-card--featured {
          background: var(--ink);
          color: var(--bone);
        }
        .ws-card--featured:hover {
          background: #1c1b18;
          color: #f1eee6;
        }
        .ws-card--featured .section-number,
        .ws-card--featured .ws-desc {
          color: color-mix(in srgb, var(--bone) 74%, transparent);
        }
        [data-theme='dark'] .ws-card--featured:hover {
          background: #e5e1d7;
          color: #11110f;
        }
        .ws-card-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 24px;
        }
        .ws-title {
          margin: 0 0 10px;
          font-size: clamp(26px, 3vw, 40px);
          font-weight: 560;
          letter-spacing: -0.045em;
          line-height: 0.96;
        }
        .ws-desc {
          margin: 0 0 22px;
          font-size: 14px;
          line-height: 1.5;
          color: var(--ink-soft);
          max-width: 440px;
        }
        .ws-arrow {
          font-family: var(--mono);
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          display: inline-flex;
          align-items: center;
          gap: 10px;
          transition: transform 250ms var(--ease);
        }
        .ws-card:hover .ws-arrow {
          transform: translateX(6px);
        }
        .ws-telemetry {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 16px;
        }
        .ws-model-card {
          border: 1px solid var(--line);
          background: var(--paper);
          padding: 22px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 16px;
        }
        .ws-patient-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 14px;
          padding: 18px 20px;
          border-top: 1px solid var(--line);
          background: var(--paper);
        }
        .ws-patient-row:last-child {
          border-bottom: 1px solid var(--line);
        }
        @media (max-width: 820px) {
          .ws-grid,
          .ws-telemetry {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      {/* ── INTRO HEADER ── */}
      <section className="page-intro" style={{ position: 'relative', overflow: 'clip' }}>
        <WebGLField mode={2} />
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            marginBottom: '18px',
          }}
        >
          <p className="section-number" style={{ margin: 0 }}>
            <span className="live-dot" aria-hidden="true" />
            {getGreeting()} · Clinical Workspace
          </p>
          <span
            style={{
              fontFamily: 'var(--mono)',
              fontSize: '11px',
              letterSpacing: '0.06em',
              color: 'var(--muted)',
            }}
          >
            LOCAL TIME · {clock} · CTRL+K TO JUMP
          </span>
        </div>

        <h1>{doctorName ? `Dr. ${doctorName}.` : 'Clinician Desk.'}</h1>

        <div className="history-stats">
          <span>
            <strong>{patientsLoading ? '—' : patients.length}</strong>
            Registered patients
          </span>
          <span>
            <strong>3 Active</strong>
            Detection &amp; PDF services
          </span>
          <span>
            <strong>6 Classes</strong>
            Pathology taxonomy
          </span>
          <span>
            <strong>FDI 32</strong>
            Tooth chart tagging
          </span>
        </div>
      </section>

      {/* ── MODULES GRID ── */}
      <section className="section" style={{ paddingTop: '64px', borderTop: 0 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            marginBottom: '28px',
            flexWrap: 'wrap',
            gap: '16px',
          }}
        >
          <div>
            <p className="section-number" style={{ marginBottom: '8px' }}>
              01 / Clinic workflows
            </p>
            <h2
              style={{
                margin: 0,
                fontSize: 'clamp(32px, 4vw, 54px)',
                fontWeight: 560,
                letterSpacing: '-0.05em',
              }}
            >
              Select a workflow
            </h2>
          </div>
          <Link to="/ImageUpload" className="ed-btn">
            <span>New X-Ray Scan</span>
            <span aria-hidden="true">↗</span>
          </Link>
        </div>

        <div className="ws-grid">
          {MENU_ITEMS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`ws-card${item.featured ? ' ws-card--featured' : ''}`}
            >
              <div className="ws-card-top">
                <span className="section-number" style={{ margin: 0 }}>
                  {item.index}
                </span>
                <span className="status-chip">{item.tag}</span>
              </div>
              <div>
                <h3 className="ws-title">{item.title}</h3>
                <p className="ws-desc">{item.description}</p>
                <span className="ws-arrow">
                  <span>Open module</span>
                  <span aria-hidden="true">→</span>
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ── LIVE CLINIC PATIENTS QUICK FEED ── */}
      <section className="section" style={{ paddingTop: '72px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            marginBottom: '24px',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div>
            <p className="section-number" style={{ marginBottom: '6px' }}>
              02 / Recent patients
            </p>
            <h2 style={{ margin: 0, fontSize: 'clamp(28px, 3.5vw, 44px)', fontWeight: 560, letterSpacing: '-0.04em' }}>
              Quick chart actions
            </h2>
          </div>
          <Link to="/MyPatients" className="text-link">
            View all {patients.length} patients <span aria-hidden="true">→</span>
          </Link>
        </div>

        {patientsLoading ? (
          <div className="ed-card">
            <p className="section-number" style={{ margin: 0 }}>Loading clinic records…</p>
          </div>
        ) : recentPatients.length === 0 ? (
          <div className="empty-state">
            <p>No patients registered in your clinic yet.</p>
            <Link to="/PatientRegister" className="ed-btn">
              <span>Register First Patient</span>
              <span aria-hidden="true">↗</span>
            </Link>
          </div>
        ) : (
          <div style={{ borderLeft: '1px solid var(--line)', borderRight: '1px solid var(--line)' }}>
            {recentPatients.map((p) => (
              <div key={p._id} className="ws-patient-row">
                <div>
                  <strong style={{ fontSize: '17px', display: 'block' }}>
                    {p.firstName} {p.lastName || ''}
                  </strong>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)' }}>
                    CLINIC ID #{p.clinicId} {p.gender ? `· ${p.gender}` : ''}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="ed-btn ed-btn--sm"
                    onClick={() => navigate('/ImageUpload', { state: { clinicId: p.clinicId } })}
                  >
                    Upload X-Ray ↗
                  </button>
                  <button
                    type="button"
                    className="ed-btn ed-btn--ghost ed-btn--sm"
                    onClick={() => navigate('/ViewPatient', { state: { prefillId: p.clinicId } })}
                  >
                    View Chart
                  </button>
                  <button
                    type="button"
                    className="ed-btn ed-btn--ghost ed-btn--sm"
                    onClick={() => navigate('/CostAnalyzer', { state: { clinicId: p.clinicId } })}
                  >
                    Cost Quote
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ── SUBSYSTEM STATUS ── */}
      <section className="section" style={{ paddingTop: '72px', paddingBottom: '96px' }}>
        <p className="section-number">03 / Inference pipeline status</p>
        <div className="ws-telemetry">
          {AI_MODELS.map((m) => (
            <div key={m.name} className="ws-model-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: '20px', letterSpacing: '-0.03em' }}>{m.name}</strong>
                <span style={{ fontFamily: 'var(--mono)', fontSize: '10px', textTransform: 'uppercase' }}>
                  <span className="live-dot" aria-hidden="true" />
                  {m.status}
                </span>
              </div>
              <span style={{ fontFamily: 'var(--mono)', fontSize: '11px', color: 'var(--muted)' }}>
                {m.role}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
