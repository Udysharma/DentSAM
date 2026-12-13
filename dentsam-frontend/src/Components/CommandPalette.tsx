import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../lib/axiosInstance';
import { useTheme } from '../context/ThemeContext';

interface PatientSummary {
  _id: string;
  firstName: string;
  lastName?: string;
  clinicId: number;
}

interface CommandItem {
  id: string;
  group: string;
  label: string;
  hint: string;
  action: () => void;
}

export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [patients, setPatients] = useState<PatientSummary[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  const isLoggedIn = !!(localStorage.getItem('token') || sessionStorage.getItem('token'));

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    const onCustomOpen = () => setOpen(true);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('dentsam:open-palette', onCustomOpen);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('dentsam:open-palette', onCustomOpen);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    setTimeout(() => inputRef.current?.focus(), 20);

    if (isLoggedIn) {
      api
        .get('/api/dentists/patients')
        .then((res) => {
          if (Array.isArray(res.data)) setPatients(res.data);
        })
        .catch(() => {});
    }
  }, [open, isLoggedIn]);

  if (!open) return null;

  const go = (to: string, state?: any) => {
    setOpen(false);
    navigate(to, state ? { state } : undefined);
  };

  const baseCommands: CommandItem[] = [
    { id: 'home', group: 'Pages', label: 'Overview', hint: '/', action: () => go('/') },
    { id: 'about', group: 'Pages', label: 'Architecture & Team', hint: '/AboutUs', action: () => go('/AboutUs') },
    {
      id: 'theme',
      group: 'Preferences',
      label: theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode',
      hint: 'Theme',
      action: () => {
        toggleTheme();
        setOpen(false);
      },
    },
    ...(isLoggedIn
      ? [
          { id: 'ws', group: 'Workspace', label: 'Clinical Workspace', hint: '/MainFunctions', action: () => go('/MainFunctions') },
          { id: 'upload', group: 'Workspace', label: 'Upload & Analyze OPG X-Ray', hint: '/ImageUpload', action: () => go('/ImageUpload') },
          { id: 'addp', group: 'Workspace', label: 'Register New Patient', hint: '/PatientRegister', action: () => go('/PatientRegister') },
          { id: 'myp', group: 'Workspace', label: 'My Patients Directory', hint: '/MyPatients', action: () => go('/MyPatients') },
          { id: 'viewp', group: 'Workspace', label: 'Lookup Patient by Clinic ID', hint: '/ViewPatient', action: () => go('/ViewPatient') },
          { id: 'compare', group: 'Workspace', label: 'Compare Before / After Scans', hint: '/CompareXrays', action: () => go('/CompareXrays') },
          { id: 'cost', group: 'Workspace', label: 'Treatment Cost Analyzer', hint: '/CostAnalyzer', action: () => go('/CostAnalyzer') },
          { id: 'profile', group: 'Workspace', label: 'Doctor Profile & Credentials', hint: '/Profile', action: () => go('/Profile') },
          { id: 'fb', group: 'Workspace', label: 'Submit Feedback', hint: '/Feedback', action: () => go('/Feedback') },
        ]
      : [
          { id: 'login', group: 'Account', label: 'Doctor Login', hint: '/Login', action: () => go('/Login') },
          { id: 'reg', group: 'Account', label: 'Register Clinic Account', hint: '/Register', action: () => go('/Register') },
        ]),
  ];

  const patientCommands: CommandItem[] = patients.slice(0, 30).map((p) => {
    const fullName = `${p.firstName} ${p.lastName || ''}`.trim();
    return {
      id: `pat-${p._id}`,
      group: 'Patients',
      label: `${fullName} · Clinic #${p.clinicId}`,
      hint: 'Open Dossier',
      action: () => go('/ViewPatient', { prefillId: p.clinicId }),
    };
  });

  const q = query.trim().toLowerCase();
  const allItems = [...baseCommands, ...patientCommands].filter(
    (item) =>
      !q ||
      item.label.toLowerCase().includes(q) ||
      item.group.toLowerCase().includes(q) ||
      item.hint.toLowerCase().includes(q)
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (allItems.length ? (i + 1) % allItems.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => (allItems.length ? (i - 1 + allItems.length) % allItems.length : 0));
    } else if (e.key === 'Enter' && allItems[activeIndex]) {
      e.preventDefault();
      allItems[activeIndex].action();
    }
  };

  return (
    <div className="ed-modal-overlay" onClick={() => setOpen(false)}>
      <div
        className="ed-modal"
        style={{ maxWidth: '580px', padding: 0 }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Quick command palette"
      >
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--ink)', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontFamily: 'var(--mono)', fontSize: '11px', color: 'var(--red)', fontWeight: 700 }}>
            &gt;
          </span>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Jump to workflow, patient name, or Clinic ID…"
            style={{
              flex: 1,
              border: 0,
              background: 'transparent',
              outline: 'none',
              fontSize: '15px',
              color: 'var(--ink)',
            }}
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            style={{
              border: '1px solid var(--line)',
              background: 'transparent',
              padding: '3px 8px',
              fontFamily: 'var(--mono)',
              fontSize: '9px',
              cursor: 'pointer',
            }}
          >
            ESC
          </button>
        </div>

        <div style={{ maxHeight: '360px', overflowY: 'auto' }}>
          {allItems.length === 0 ? (
            <div style={{ padding: '28px 20px', fontFamily: 'var(--mono)', fontSize: '11px', color: 'var(--muted)' }}>
              No matching pages or patients.
            </div>
          ) : (
            allItems.map((item, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.action}
                  onMouseEnter={() => setActiveIndex(idx)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '12px 20px',
                    border: 0,
                    borderBottom: '1px solid var(--line-soft)',
                    background: active ? 'var(--ink)' : 'transparent',
                    color: active ? 'var(--bone)' : 'var(--ink)',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span
                      style={{
                        fontFamily: 'var(--mono)',
                        fontSize: '9px',
                        textTransform: 'uppercase',
                        opacity: 0.65,
                        minWidth: '76px',
                      }}
                    >
                      {item.group}
                    </span>
                    <span style={{ fontSize: '13px', fontWeight: 600 }}>{item.label}</span>
                  </span>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: '10px', opacity: 0.65 }}>
                    {item.hint}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
