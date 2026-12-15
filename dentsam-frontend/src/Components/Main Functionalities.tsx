import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api from '../lib/axiosInstance';
import {
  getCachedPatients,
  getCachedProfile,
  setCachedPatients,
  setCachedProfile,
} from '../lib/clinicCache';

interface PatientSummary {
  _id: string;
  firstName: string;
  lastName?: string;
  clinicId: number;
  gender?: string;
  age?: number;
  birthDate?: string;
  xrayCount?: number;
}

interface DoctorProfile {
  firstName?: string;
  lastName?: string;
  email?: string;
  userName?: string;
  yearsOfExperience?: number | string;
  medicalId?: string;
  clinicAddress?: string;
  clinicPhone?: string;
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

const WS_CACHE_KEY = 'dentsam_ws_cache';

function readWsCache(token: string | null): { patients?: PatientSummary[]; profile?: DoctorProfile } | null {
  if (!token) return null;
  try {
    const raw = sessionStorage.getItem(WS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.tokenKey === token.slice(-16)) return parsed;
    return null;
  } catch {
    return null;
  }
}

export default function MainFunctionalities() {
  const location = useLocation();
  const navigate = useNavigate();
  const initialToken = localStorage.getItem('token') || sessionStorage.getItem('token');
  const initialCache = readWsCache(initialToken);
  const initialPatients = initialCache?.patients ?? getCachedPatients<PatientSummary>() ?? [];
  const initialProfile = initialCache?.profile ?? getCachedProfile<DoctorProfile>() ?? null;

  const [doctorName, setDoctorName] = useState('');
  const [profile, setProfile] = useState<DoctorProfile | null>(initialProfile);
  const [patients, setPatients] = useState<PatientSummary[]>(initialPatients);
  const [patientsLoading, setPatientsLoading] = useState(!initialCache && initialPatients.length === 0 && !initialProfile);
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
    const paramToken = params.get('token');
    if (paramToken) {
      localStorage.setItem('token', paramToken);
      sessionStorage.setItem('token', paramToken);
      window.history.replaceState({}, '', '/MainFunctions');
    }
    const activeToken = paramToken || localStorage.getItem('token') || sessionStorage.getItem('token');
    const cached = readWsCache(activeToken);
    const sharedPatients = cached?.patients ?? getCachedPatients<PatientSummary>() ?? undefined;
    const sharedProfile = cached?.profile ?? getCachedProfile<DoctorProfile>() ?? undefined;
    if (sharedPatients || sharedProfile) {
      if (sharedPatients) setPatients(sharedPatients);
      if (sharedProfile) setProfile(sharedProfile);
      setPatientsLoading(false);
    } else {
      setPatientsLoading(true);
    }

    setDoctorName(getDoctorName());

    Promise.allSettled([api.get('/api/dentists/patients'), api.get('/api/dentists/profile')])
      .then(([patientsRes, profileRes]) => {
        const nextPatients =
          patientsRes.status === 'fulfilled' && Array.isArray(patientsRes.value.data)
            ? patientsRes.value.data
            : sharedPatients ?? [];
        const nextProfile =
          profileRes.status === 'fulfilled' && profileRes.value.data
            ? profileRes.value.data
            : sharedProfile ?? null;

        setPatients(nextPatients);
        setProfile(nextProfile);
        if (patientsRes.status === 'fulfilled' && Array.isArray(patientsRes.value.data)) {
          setCachedPatients(patientsRes.value.data);
        }
        if (profileRes.status === 'fulfilled' && profileRes.value.data) {
          setCachedProfile(profileRes.value.data);
        }

        if (activeToken) {
          try {
            sessionStorage.setItem(
              WS_CACHE_KEY,
              JSON.stringify({
                tokenKey: activeToken.slice(-16),
                patients: nextPatients,
                profile: nextProfile,
              })
            );
          } catch { /* ignore storage quota */ }
        }
      })
      .finally(() => setPatientsLoading(false));
  }, [location]);

  const fullName =
    profile?.firstName || profile?.lastName
      ? `${profile.firstName || ''} ${profile.lastName || ''}`.trim()
      : doctorName;

  const recentPatients = patients.slice(-4).reverse();

  return (
    <div className="ed-page">
      <style>{`
        .ws-shell {
          width: var(--page);
          margin-inline: auto;
          display: grid;
          grid-template-columns: minmax(300px, 0.37fr) minmax(0, 0.63fr);
          gap: clamp(28px, 4vw, 52px);
          align-items: start;
        }
        .ws-sidebar {
          position: sticky;
          top: calc(var(--header-height) + 24px);
          border: 1px solid var(--line);
          background: var(--paper);
          padding: clamp(24px, 3vw, 36px);
          overflow: hidden;
          isolation: isolate;
        }
        .ws-sidebar-svg {
          position: absolute;
          top: 16px;
          right: 16px;
          width: 112px;
          height: 112px;
          pointer-events: none;
          z-index: -1;
          opacity: 0.22;
        }
        .ws-sidebar h1 {
          margin: 12px 0 8px;
          font-size: clamp(32px, 3.4vw, 48px);
          font-weight: 560;
          letter-spacing: -0.055em;
          line-height: 0.94;
        }
        .ws-meta-time {
          font-family: var(--mono);
          font-size: 10px;
          letter-spacing: 0.08em;
          color: var(--muted);
          text-transform: uppercase;
        }
        .ws-detail-list {
          margin: 24px 0;
          padding: 0;
          list-style: none;
          border-top: 1px solid var(--line);
        }
        .ws-detail-list li {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          padding: 11px 0;
          border-bottom: 1px solid var(--line);
          font-size: 13px;
        }
        .ws-detail-list li span:first-child {
          font-family: var(--mono);
          font-size: 10px;
          letter-spacing: 0.07em;
          text-transform: uppercase;
          color: var(--muted);
          flex-shrink: 0;
        }
        .ws-detail-list li span:last-child {
          text-align: right;
          font-weight: 500;
          word-break: break-word;
        }
        .ws-mini-stats {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          border-top: 1px solid var(--line);
          border-left: 1px solid var(--line);
          margin-bottom: 22px;
          background: var(--bone);
        }
        .ws-mini-stat {
          padding: 14px;
          border-right: 1px solid var(--line);
          border-bottom: 1px solid var(--line);
        }
        .ws-mini-stat strong {
          display: block;
          font-size: 20px;
          font-weight: 600;
          letter-spacing: -0.04em;
          margin-bottom: 2px;
        }
        .ws-mini-stat span {
          font-family: var(--mono);
          font-size: 9.5px;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          color: var(--muted);
        }
        .ws-sidebar-engines {
          margin-top: 24px;
          padding-top: 18px;
          border-top: 1px solid var(--line);
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .ws-engine-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 12.5px;
        }
        .ws-main {
          display: flex;
          flex-direction: column;
          gap: 48px;
        }
        .ws-section-head {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          flex-wrap: wrap;
          gap: 14px;
          margin-bottom: 20px;
        }
        .ws-section-head h2 {
          margin: 0;
          font-size: clamp(28px, 3.2vw, 44px);
          font-weight: 560;
          letter-spacing: -0.05em;
          line-height: 0.95;
        }
        .ws-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
        }
        .ws-card {
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          min-height: 210px;
          padding: clamp(22px, 2.5vw, 30px);
          border: 1px solid var(--line);
          background: var(--bone);
          text-decoration: none;
          transition: transform 200ms var(--ease), border-color 200ms ease, background 200ms ease;
        }
        .ws-card:hover,
        .ws-card:focus-visible {
          transform: translateY(-3px);
          border-color: var(--red);
          background: linear-gradient(155deg, rgba(255, 49, 38, 0.14) 0%, var(--paper) 65%);
          outline: none;
        }
        .ws-card:active {
          transform: translateY(-1px) scale(0.992);
          border-color: var(--red);
          background: linear-gradient(155deg, rgba(255, 49, 38, 0.24) 0%, var(--paper) 65%);
        }
        .ws-card-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
        }
        .ws-card .status-chip {
          transition: border-color 200ms ease, color 200ms ease;
        }
        .ws-card:hover .status-chip,
        .ws-card:focus-visible .status-chip,
        .ws-card:active .status-chip {
          border-color: rgba(127, 184, 234, 0.65);
          color: var(--red);
        }
        .ws-title {
          margin: 0 0 8px;
          font-size: clamp(22px, 2.2vw, 30px);
          font-weight: 560;
          letter-spacing: -0.04em;
          line-height: 1;
        }
        .ws-desc {
          margin: 0 0 18px;
          font-size: 13.5px;
          line-height: 1.5;
          color: var(--ink-soft);
        }
        .ws-arrow {
          font-family: var(--mono);
          font-size: 10.5px;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          transition: transform 220ms var(--ease), color 200ms ease;
        }
        .ws-card:hover .ws-arrow,
        .ws-card:focus-visible .ws-arrow,
        .ws-card:active .ws-arrow {
          transform: translateX(5px);
          color: var(--red);
        }
        .ws-patient-list {
          border: 1px solid var(--line);
          border-bottom: 0;
        }
        .ws-patient-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 14px;
          padding: 16px 20px;
          border-bottom: 1px solid var(--line);
          background: var(--paper);
        }
        @media (max-width: 1040px) {
          .ws-shell {
            grid-template-columns: 1fr;
          }
          .ws-sidebar {
            position: static;
          }
        }
        @media (max-width: 680px) {
          .ws-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div className="ws-shell">
        {/* ── LEFT COLUMN: CLINICIAN NAME, DETAILS & LIVE TELEMETRY ── */}
        <aside className="ws-sidebar" aria-label="Clinician profile and status">
          <svg
            className="ws-sidebar-svg"
            viewBox="0 0 120 120"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="60" cy="60" r="50" stroke="currentColor" strokeWidth="1" strokeDasharray="3 4" />
            <circle cx="60" cy="60" r="34" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1" />
            <path
              d="M60 32 C47 32 40 41 39 51 C38 60 43 68 45 77 C47 85 49 91 53 91 C56 91 58 83 60 77 C62 83 64 91 67 91 C71 91 73 85 75 77 C77 68 82 60 81 51 C80 41 73 32 60 32 Z"
              stroke="currentColor"
              strokeWidth="1.25"
            />
            <circle cx="96" cy="24" r="3" fill="var(--red)" />
          </svg>

          <p className="section-number" style={{ margin: 0 }}>
            <span className="live-dot" aria-hidden="true" />
            {getGreeting()} · Clinical Desk
          </p>

          <h1>{fullName ? (/^dr\.?\s/i.test(fullName) ? `${fullName}.` : `Dr. ${fullName}.`) : 'Clinician Desk.'}</h1>
          <p className="ws-meta-time">
            LOCAL TIME · {clock} · CTRL+K
          </p>

          <ul className="ws-detail-list">
            <li>
              <span>License ID</span>
              <span>{profile?.medicalId || 'Not set'}</span>
            </li>
            <li>
              <span>Experience</span>
              <span>
                {profile?.yearsOfExperience !== undefined && profile?.yearsOfExperience !== ''
                  ? `${profile.yearsOfExperience} yrs`
                  : '—'}
              </span>
            </li>
            <li>
              <span>Email</span>
              <span>{profile?.email || '—'}</span>
            </li>
            <li>
              <span>Clinic Phone</span>
              <span>{profile?.clinicPhone || '—'}</span>
            </li>
            <li>
              <span>Clinic Address</span>
              <span>{profile?.clinicAddress || 'Update in Profile'}</span>
            </li>
          </ul>

          <div className="ws-mini-stats">
            <div className="ws-mini-stat">
              <strong>{patientsLoading ? '—' : patients.length}</strong>
              <span>Patients</span>
            </div>
            <div className="ws-mini-stat">
              <strong>{patientsLoading ? '—' : patients.reduce((acc, p) => acc + (p.xrayCount ?? 0), 0)}</strong>
              <span>Saved OPGs</span>
            </div>
            <div className="ws-mini-stat">
              <strong>6 Classes</strong>
              <span>Pathologies</span>
            </div>
            <div className="ws-mini-stat">
              <strong>3 Active</strong>
              <span>AI Engines</span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <Link to="/ImageUpload" className="ed-btn" style={{ flex: '1 1 auto' }}>
              <span>New X-Ray Scan</span>
              <span aria-hidden="true">↗</span>
            </Link>
            <Link to="/Profile" className="ed-btn ed-btn--ghost">
              <span>Edit Details</span>
            </Link>
          </div>

          <div className="ws-sidebar-engines">
            <span className="section-number" style={{ margin: '0 0 2px' }}>
              Inference Engines
            </span>
            {AI_MODELS.map((m) => (
              <div key={m.name} className="ws-engine-row">
                <div>
                  <strong>{m.name}</strong>{' '}
                  <span style={{ color: 'var(--muted)', fontSize: '11px' }}>· {m.role}</span>
                </div>
                <span style={{ fontFamily: 'var(--mono)', fontSize: '10px', textTransform: 'uppercase' }}>
                  <span className="live-dot" aria-hidden="true" />
                  {m.status}
                </span>
              </div>
            ))}
          </div>
        </aside>

        {/* ── RIGHT COLUMN: SERVICES CARDS GRID & QUICK CHART ACTIONS ── */}
        <div className="ws-main">
          <section aria-labelledby="ws-services-title">
            <div className="ws-section-head">
              <div>
                <p className="section-number" style={{ marginBottom: '6px' }}>
                  01 / Clinic Services
                </p>
                <h2 id="ws-services-title">Select a service</h2>
              </div>
              <Link to="/MyPatients" className="text-link">
                Patient directory ({patients.length}) <span aria-hidden="true">→</span>
              </Link>
            </div>

            <div className="ws-grid">
              {MENU_ITEMS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="ws-card"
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
                      <span>Open service</span>
                      <span aria-hidden="true">→</span>
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          <section aria-labelledby="ws-recent-title">
            <div className="ws-section-head">
              <div>
                <p className="section-number" style={{ marginBottom: '6px' }}>
                  02 / Recent patients
                </p>
                <h2 id="ws-recent-title">Quick chart actions</h2>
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
              <div className="ws-patient-list">
                {recentPatients.map((p) => (
                  <div key={p._id} className="ws-patient-row">
                    <div>
                      <strong style={{ fontSize: '16px', display: 'block' }}>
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
                        onClick={() =>
                          navigate(`/ImageUpload?clinicId=${p.clinicId}`, {
                            state: { clinicId: p.clinicId },
                          })
                        }
                      >
                        Upload X-Ray ↗
                      </button>
                      <button
                        type="button"
                        className="ed-btn ed-btn--ghost ed-btn--sm"
                        onClick={() =>
                          navigate(`/ViewPatient?clinicId=${p.clinicId}`, {
                            state: { prefillId: p.clinicId },
                          })
                        }
                      >
                        View Chart
                      </button>
                      <button
                        type="button"
                        className="ed-btn ed-btn--ghost ed-btn--sm"
                        onClick={() =>
                          navigate(`/CostAnalyzer?clinicId=${p.clinicId}`, {
                            state: { clinicId: p.clinicId },
                          })
                        }
                      >
                        Cost Quote
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
