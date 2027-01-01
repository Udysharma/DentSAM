import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import api from '../lib/axiosInstance';
import {
  getCachedPatients,
  getCachedProfile,
  invalidateClinicCache,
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
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profile, setProfile] = useState<DoctorProfile | null>(initialProfile);
  const [patients, setPatients] = useState<PatientSummary[]>(initialPatients);
  const [patientsLoading, setPatientsLoading] = useState(!initialCache && initialPatients.length === 0 && !initialProfile);
  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );
  const sidebarRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLButtonElement>(null);
  const mainRef = useRef<HTMLDivElement>(null);
  const animatingRef = useRef(false);
  const prevOpenRef = useRef(false);

  const reducedMotion = () =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const openSidebar = useCallback(() => {
    if (sidebarOpen || animatingRef.current) return;
    setSidebarOpen(true);
  }, [sidebarOpen]);

  const closeSidebar = useCallback(() => {
    if (!sidebarOpen || animatingRef.current) return;
    const panel = sidebarRef.current;
    if (!panel || reducedMotion()) {
      setSidebarOpen(false);
      return;
    }
    animatingRef.current = true;
    gsap.killTweensOf(panel);
    gsap.to(panel, {
      opacity: 0,
      x: -26,
      scale: 0.96,
      duration: 0.32,
      ease: 'power2.inOut',
      onComplete: () => {
        animatingRef.current = false;
        setSidebarOpen(false);
      },
    });
  }, [sidebarOpen]);

  useEffect(() => {
    const wasOpen = prevOpenRef.current;
    prevOpenRef.current = sidebarOpen;
    if (reducedMotion()) return;

    if (sidebarOpen && !wasOpen) {
      const panel = sidebarRef.current;
      if (!panel) return;
      animatingRef.current = true;
      const items = panel.querySelectorAll('.ws-sidebar-anim');
      const cards = mainRef.current?.querySelectorAll('.ws-card') ?? [];
      const tl = gsap.timeline({
        onComplete: () => {
          animatingRef.current = false;
        },
      });
      tl.fromTo(
        panel,
        { opacity: 0, x: -32, scale: 0.95, clipPath: 'inset(0 0 18% 0 round 22px)' },
        { opacity: 1, x: 0, scale: 1, clipPath: 'inset(0 0 0% 0 round 22px)', duration: 0.52, ease: 'power3.out' }
      );
      if (items.length) {
        tl.fromTo(
          items,
          { opacity: 0, y: 14 },
          { opacity: 1, y: 0, duration: 0.42, stagger: 0.035, ease: 'power3.out' },
          0.1
        );
      }
      if (cards.length) {
        gsap.fromTo(
          cards,
          { scale: 0.985 },
          { scale: 1, duration: 0.42, stagger: 0.025, ease: 'power2.out', clearProps: 'transform' }
        );
      }
    } else if (!sidebarOpen && wasOpen) {
      const bar = barRef.current;
      const cards = mainRef.current?.querySelectorAll('.ws-card') ?? [];
      if (bar) {
        gsap.fromTo(
          bar,
          { opacity: 0, y: -10, scale: 0.94 },
          { opacity: 1, y: 0, scale: 1, duration: 0.42, ease: 'back.out(1.7)', clearProps: 'transform' }
        );
      }
      if (cards.length) {
        gsap.fromTo(
          cards,
          { scale: 0.985 },
          { scale: 1, duration: 0.4, stagger: 0.02, ease: 'power2.out', clearProps: 'transform' }
        );
      }
    }
  }, [sidebarOpen]);

  useEffect(() => {
    const id = setInterval(() => {
      setClock(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  // Satisfying elastic wave entrance when opening the workspace directly
  useEffect(() => {
    if (reducedMotion()) return;
    const bar = barRef.current;
    const main = mainRef.current;
    const headings = main?.querySelectorAll('.ws-section-head, h2, .section-number') ?? [];
    const cards = main?.querySelectorAll('.ws-card') ?? [];
    const rows = main?.querySelectorAll('.ws-patient-row, .ws-row') ?? [];
    const tl = gsap.timeline();

    if (bar) {
      tl.fromTo(
        bar,
        { opacity: 0, y: -28, scale: 0.96 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.62,
          ease: 'back.out(1.25)',
          clearProps: 'transform',
        },
        0
      );
    }
    if (headings.length) {
      tl.fromTo(
        headings,
        { opacity: 0, y: 18 },
        {
          opacity: 1,
          y: 0,
          duration: 0.48,
          stagger: 0.04,
          ease: 'power3.out',
          clearProps: 'transform',
        },
        0.08
      );
    }
    if (cards.length) {
      tl.fromTo(
        cards,
        { opacity: 0, y: 42, scale: 0.90 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.66,
          stagger: { each: 0.048, from: 'start' },
          ease: 'back.out(1.18)',
          clearProps: 'transform',
        },
        0.12
      );
    }
    if (rows.length) {
      tl.fromTo(
        rows,
        { opacity: 0, x: -20 },
        {
          opacity: 1,
          x: 0,
          duration: 0.46,
          stagger: 0.045,
          ease: 'power3.out',
          clearProps: 'transform',
        },
        0.38
      );
    }
    return () => {
      tl.kill();
    };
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

  const cleanName = fullName.replace(/^dr\.?\s+/i, '').trim();
  const nameParts = cleanName ? cleanName.split(/\s+/) : [];
  const docLead = nameParts.length > 1 ? `Dr. ${nameParts.slice(0, -1).join(' ')}` : cleanName ? `Dr. ${cleanName}` : 'Clinician';
  const docAccent = nameParts.length > 1 ? nameParts[nameParts.length - 1] : cleanName ? '' : 'Desk';
  const docInitials =
    nameParts.length >= 2
      ? `${nameParts[0][0]}${nameParts[nameParts.length - 1][0]}`.toUpperCase()
      : cleanName
        ? cleanName.slice(0, 2).toUpperCase()
        : 'DS';
  const displayDoctorName = fullName
    ? /^dr\.?\s/i.test(fullName)
      ? `${fullName}.`
      : `Dr. ${fullName}.`
    : 'Clinician Desk.';

  const recentPatients = patients.slice(-4).reverse();

  const handleLogout = () => {
    localStorage.removeItem('token');
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('dentsam_pending_email');
    invalidateClinicCache(undefined, { all: true });
    navigate('/');
  };

  return (
    <div className="ed-page ws-page">
      <style>{`
        .ws-page {
          padding-top: clamp(22px, 3vw, 36px);
        }
        .ws-topbar {
          width: var(--page);
          margin: 0 auto 28px;
          display: flex;
          align-items: stretch;
          gap: 14px;
        }
        .ws-doctor-bar {
          position: relative;
          overflow: hidden;
          flex: 1;
          min-width: 0;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: clamp(16px, 2.5vw, 32px);
          padding: clamp(16px, 2vw, 22px) clamp(20px, 2.6vw, 28px);
          border: 1px solid var(--glass-border, var(--line));
          border-radius: var(--glass-radius, 22px);
          background: var(--glass-bg, var(--paper));
          box-shadow: var(--glass-shadow);
          backdrop-filter: blur(var(--glass-blur, 24px));
          -webkit-backdrop-filter: blur(var(--glass-blur, 24px));
          color: var(--ink);
          cursor: pointer;
          transition: transform 280ms var(--ease), border-color 280ms ease, box-shadow 280ms ease;
        }
        .ws-doctor-bar::after {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(110deg, transparent 22%, rgba(255, 255, 255, 0.08) 50%, transparent 78%);
          transform: translateX(-110%);
          transition: transform 760ms var(--ease);
          pointer-events: none;
        }
        .ws-doctor-bar:hover::after,
        .ws-doctor-bar:focus-visible::after {
          transform: translateX(110%);
        }
        .ws-doctor-bar:hover,
        .ws-doctor-bar:focus-visible {
          transform: translateY(-2px);
          border-color: rgba(127, 184, 234, 0.78);
          box-shadow: 0 18px 48px rgba(0, 0, 0, 0.32), 0 0 0 1px rgba(127, 184, 234, 0.3);
          outline: none;
        }
        .ws-doctor-bar:active {
          transform: scale(0.992);
        }
        .ws-doctor-bar__brand {
          display: flex;
          align-items: center;
          gap: clamp(14px, 1.8vw, 20px);
          min-width: 0;
        }
        .ws-doc-medallion {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: clamp(46px, 4.2vw, 52px);
          height: clamp(46px, 4.2vw, 52px);
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.07);
          border: 1px solid var(--glass-border, var(--line));
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22);
          font-family: var(--serif);
          font-size: clamp(17px, 1.6vw, 20px);
          font-weight: 600;
          letter-spacing: 0.08em;
          color: var(--ink);
          flex-shrink: 0;
        }
        :root:not([data-theme='dark']) .ws-doc-medallion {
          background: rgba(255, 255, 255, 0.7);
        }
        .ws-doc-medallion__orbit {
          position: absolute;
          inset: -5px;
          border-radius: 50%;
          border: 1px dashed var(--line);
          animation: ws-orbit 20s linear infinite;
          pointer-events: none;
        }
        .ws-doc-medallion__dot {
          position: absolute;
          right: 1px;
          bottom: 1px;
          width: 10px;
          height: 10px;
          border-radius: 50%;
          background: var(--green, #34d399);
          border: 2px solid var(--bone, #0a0f14);
          box-shadow: 0 0 8px rgba(52, 211, 153, 0.75);
        }
        @keyframes ws-orbit {
          to { transform: rotate(360deg); }
        }
        @media (prefers-reduced-motion: reduce) {
          .ws-doc-medallion__orbit { animation: none; }
        }
        .ws-doctor-bar__name {
          font-family: var(--serif);
          font-size: clamp(26px, 2.7vw, 36px);
          font-weight: 600;
          letter-spacing: -0.02em;
          line-height: 1.05;
          color: var(--ink);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .ws-doctor-bar__name em,
        .ws-sidebar h1 em {
          font-style: italic;
          font-weight: 500;
          padding-left: 0.2em;
          color: var(--ink-soft);
          opacity: 0.88;
        }
        .ws-doctor-bar__mid {
          display: flex;
          align-items: center;
          gap: 12px;
          flex: 1;
          justify-content: center;
          min-width: 0;
        }
        .ws-doctor-bar__rule {
          flex: 1;
          max-width: 140px;
          height: 1px;
          background: linear-gradient(90deg, transparent, var(--line-soft), transparent);
        }
        .ws-doctor-bar__meta {
          display: inline-flex;
          align-items: center;
          gap: 12px;
          padding: 7px 14px;
          border-radius: 999px;
          border: 1px solid var(--line-soft, var(--line));
          background: rgba(255, 255, 255, 0.04);
          font-family: var(--mono);
          font-size: 10px;
          font-weight: 600;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: var(--muted);
          white-space: nowrap;
        }
        :root:not([data-theme='dark']) .ws-doctor-bar__meta {
          background: rgba(255, 255, 255, 0.55);
        }
        .ws-doctor-bar__meta strong {
          color: var(--ink-soft);
          font-weight: 600;
        }
        .ws-doctor-bar__right {
          display: inline-flex;
          align-items: center;
          gap: 12px;
          flex-shrink: 0;
        }
        .ws-doctor-bar__cta {
          font-family: var(--mono);
          font-size: 10px;
          font-weight: 600;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: var(--muted);
          transition: color 200ms ease;
        }
        .ws-doctor-bar:hover .ws-doctor-bar__cta {
          color: var(--ink);
        }
        .ws-doctor-bar__icon {
          display: inline-flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 4.5px;
          width: 42px;
          height: 42px;
          border-radius: 50%;
          border: 1px solid var(--glass-border, var(--line));
          background: rgba(255, 255, 255, 0.06);
          color: var(--ink-soft);
          flex-shrink: 0;
          transition: border-color 220ms ease, background 220ms ease, color 220ms ease;
        }
        :root:not([data-theme='dark']) .ws-doctor-bar__icon {
          background: rgba(255, 255, 255, 0.72);
        }
        .ws-doctor-bar__icon i {
          display: block;
          width: 16px;
          height: 1.6px;
          border-radius: 2px;
          background: currentColor;
          transition: transform 260ms var(--ease), width 260ms var(--ease);
        }
        .ws-doctor-bar__icon i:nth-child(2) {
          width: 11px;
        }
        .ws-doctor-bar:hover .ws-doctor-bar__icon {
          border-color: rgba(127, 184, 234, 0.78);
          background: rgba(255, 255, 255, 0.12);
          color: var(--ink);
        }
        .ws-doctor-bar:hover .ws-doctor-bar__icon i:nth-child(2) {
          width: 17px;
          transform: translateX(1px);
        }
        @media (max-width: 980px) {
          .ws-doctor-bar__mid {
            display: none;
          }
        }
        @media (max-width: 560px) {
          .ws-doctor-bar__cta {
            display: none;
          }
        }
        .ws-logout-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          padding: 0 clamp(22px, 2.4vw, 32px);
          min-height: 54px;
          border: 1px solid rgba(248, 113, 113, 0.45);
          border-radius: var(--glass-radius, 22px);
          background:
            linear-gradient(135deg, rgba(248, 113, 113, 0.14), rgba(255, 255, 255, 0.04)),
            var(--glass-bg, var(--paper));
          box-shadow: var(--glass-shadow);
          backdrop-filter: blur(var(--glass-blur, 24px));
          -webkit-backdrop-filter: blur(var(--glass-blur, 24px));
          color: #fecaca;
          font-family: var(--mono);
          font-size: 12.5px;
          font-weight: 700;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          white-space: nowrap;
          cursor: pointer;
          flex-shrink: 0;
          transition: transform 240ms var(--ease), border-color 240ms ease, background 240ms ease, box-shadow 240ms ease, color 240ms ease;
        }
        .ws-logout-btn:hover,
        .ws-logout-btn:focus-visible {
          transform: translateY(-2px);
          border-color: rgba(248, 113, 113, 0.9);
          background:
            linear-gradient(135deg, rgba(248, 113, 113, 0.26), rgba(248, 113, 113, 0.08)),
            var(--glass-bg, var(--paper));
          box-shadow: 0 14px 36px rgba(248, 113, 113, 0.18), 0 0 0 1px rgba(248, 113, 113, 0.3);
          color: #ffffff;
          outline: none;
        }
        .ws-logout-btn:active {
          transform: scale(0.985);
        }
        .ws-logout-btn--compact {
          min-height: 44px;
          padding: 0 22px;
          border-radius: 999px;
          font-size: 11.5px;
        }
        :root:not([data-theme='dark']) .ws-logout-btn {
          border-color: rgba(220, 38, 38, 0.38);
          background: linear-gradient(135deg, rgba(254, 226, 226, 0.72), rgba(255, 255, 255, 0.55));
          color: #b91c1c;
        }
        :root:not([data-theme='dark']) .ws-logout-btn:hover,
        :root:not([data-theme='dark']) .ws-logout-btn:focus-visible {
          border-color: rgba(220, 38, 38, 0.85);
          background: linear-gradient(135deg, rgba(254, 202, 202, 0.9), rgba(255, 255, 255, 0.75));
          color: #991b1b;
        }
        @media (max-width: 720px) {
          .ws-topbar {
            flex-direction: column;
          }
          .ws-logout-btn {
            width: 100%;
            min-height: 52px;
            border-radius: 18px;
          }
        }
        .ws-shell {
          width: var(--page);
          margin-inline: auto;
          display: grid;
          grid-template-columns: minmax(0, 1fr);
          gap: clamp(28px, 4vw, 52px);
          align-items: start;
        }
        .ws-shell.is-open {
          grid-template-columns: minmax(305px, 0.36fr) minmax(0, 0.64fr);
        }
        .ws-sidebar {
          position: sticky;
          top: clamp(22px, 3vw, 36px);
          border: 1px solid var(--line);
          background: var(--paper);
          padding: clamp(24px, 3vw, 36px);
          overflow: hidden;
          isolation: isolate;
          will-change: transform, opacity;
        }
        .ws-sidebar-toggle {
          width: 100%;
          text-align: left;
          background: none;
          border: 0;
          padding: 0;
          color: inherit;
          cursor: pointer;
          display: block;
        }
        .ws-sidebar-toggle:focus-visible {
          outline: 1px solid rgba(127, 184, 234, 0.7);
          outline-offset: 6px;
          border-radius: 10px;
        }
        .ws-sidebar-hint {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-family: var(--mono);
          font-size: 9px;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: var(--muted);
          opacity: 0.75;
          transition: color 200ms ease, opacity 200ms ease;
        }
        .ws-sidebar-toggle:hover .ws-sidebar-hint {
          color: var(--ice);
          opacity: 1;
        }
        @media (max-width: 520px) {
          .ws-doctor-bar {
            padding: 14px 16px;
            border-radius: 22px;
          }
          .ws-doctor-bar__name {
            font-size: 24px;
          }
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
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
        }
        .ws-shell.is-open .ws-grid {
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
        @media (max-width: 1200px) {
          .ws-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
        @media (max-width: 1040px) {
          .ws-shell,
          .ws-shell.is-open {
            grid-template-columns: 1fr;
          }
          .ws-sidebar {
            position: static;
          }
        }
        @media (max-width: 680px) {
          .ws-grid,
          .ws-shell.is-open .ws-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      {/* ── COLLAPSED DOCTOR MENU BAR (ONLY NAME WHEN CLOSED) ── */}
      {!sidebarOpen && (
        <div className="ws-topbar">
          <button
            ref={barRef}
            type="button"
            className="ws-doctor-bar"
            onClick={openSidebar}
            aria-expanded={false}
            aria-controls="ws-doctor-panel"
            aria-label={`Open clinician profile menu for ${displayDoctorName}`}
          >
            <span className="ws-doctor-bar__brand">
              <span className="ws-doc-medallion" aria-hidden="true">
                <span className="ws-doc-medallion__orbit" />
                {docInitials}
                <span className="ws-doc-medallion__dot" />
              </span>
              <span className="ws-doctor-bar__name">
                {docLead}
                {docAccent ? <em>{docAccent}.</em> : '.'}
              </span>
            </span>

            <span className="ws-doctor-bar__mid" aria-hidden="true">
              <span className="ws-doctor-bar__rule" />
              <span className="ws-doctor-bar__meta">
                <span>{getGreeting()} · Clinical Desk</span>
                <span>·</span>
                <strong>{clock}</strong>
                <span>·</span>
                <span>Ctrl+K</span>
              </span>
              <span className="ws-doctor-bar__rule" />
            </span>

            <span className="ws-doctor-bar__right">
              <span className="ws-doctor-bar__cta">Details</span>
              <span className="ws-doctor-bar__icon" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
            </span>
          </button>
          <button
            type="button"
            className="ws-logout-btn"
            onClick={handleLogout}
            aria-label="Log out of DentSAM"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>Logout</span>
          </button>
        </div>
      )}

      <div className={`ws-shell${sidebarOpen ? ' is-open' : ''}`}>
        {/* ── LEFT COLUMN: EXPANDED CLINICIAN PANEL (NO X BUTTON — CLICK HEADER OR DOUBLE-CLICK PANEL TO MINIMIZE) ── */}
        {sidebarOpen && (
          <aside
            ref={sidebarRef}
            id="ws-doctor-panel"
            className="ws-sidebar"
            aria-label="Clinician profile and status"
            onDoubleClick={(e) => {
              if ((e.target as HTMLElement).closest('a, button')) return;
              closeSidebar();
            }}
          >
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

            <div
              role="button"
              tabIndex={0}
              className="ws-sidebar-toggle ws-sidebar-anim"
              onClick={closeSidebar}
              onDoubleClick={closeSidebar}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  closeSidebar();
                }
              }}
              aria-expanded={true}
              aria-label="Minimize clinician profile panel"
              title="Click or double-click to minimize"
            >
              <p className="section-number" style={{ margin: 0 }}>
                <span className="live-dot" aria-hidden="true" />
                {getGreeting()} · Clinical Desk
              </p>

              <h1>
                {docLead}
                {docAccent ? <em>{docAccent}.</em> : '.'}
              </h1>
              <p className="ws-meta-time">
                LOCAL TIME · {clock} · CTRL+K
              </p>
            </div>

            <ul className="ws-detail-list ws-sidebar-anim">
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

            <div className="ws-mini-stats ws-sidebar-anim">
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

            <div className="ws-sidebar-anim" style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <Link to="/ImageUpload" className="ed-btn" style={{ flex: '1 1 auto' }}>
                <span>New X-Ray Scan</span>
                <span aria-hidden="true">↗</span>
              </Link>
              <Link to="/Profile" className="ed-btn ed-btn--ghost">
                <span>Edit Details</span>
              </Link>
            </div>

            <div className="ws-sidebar-engines ws-sidebar-anim">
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
        )}

        {/* ── RIGHT COLUMN: SERVICES CARDS GRID & QUICK CHART ACTIONS ── */}
        <div className="ws-main" ref={mainRef}>
          <section aria-labelledby="ws-services-title">
            <div className="ws-section-head">
              <div>
                <p className="section-number" style={{ marginBottom: '6px' }}>
                  01 / Clinic Services
                </p>
                <h2 id="ws-services-title">Select a service</h2>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <Link to="/MyPatients" className="text-link">
                  Patient directory ({patients.length}) <span aria-hidden="true">→</span>
                </Link>
                {sidebarOpen && (
                  <button
                    type="button"
                    className="ws-logout-btn ws-logout-btn--compact"
                    onClick={handleLogout}
                    aria-label="Log out of DentSAM"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                      <polyline points="16 17 21 12 16 7" />
                      <line x1="21" y1="12" x2="9" y2="12" />
                    </svg>
                    <span>Logout</span>
                  </button>
                )}
              </div>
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
