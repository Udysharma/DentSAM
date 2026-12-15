import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import api from '../lib/axiosInstance';
import { getCachedPatients, invalidateClinicCache, setCachedPatients } from '../lib/clinicCache';

interface Patient {
  _id: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  email: string;
  phone: string;
  gender: string;
  age: number;
  birthDate: string;
  clinicId: number;
  userName: string;
  xrayCount?: number;
}

export default function MyPatients() {
  const navigate = useNavigate();
  const initialPatients = getCachedPatients<Patient>() ?? [];
  const [patients, setPatients] = useState<Patient[]>(initialPatients);
  const [filtered, setFiltered] = useState<Patient[]>(initialPatients);
  const [loading, setLoading] = useState(initialPatients.length === 0);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Patient | null>(null);
  const [sortKey, setSortKey] = useState<'name' | 'age' | 'id' | 'xrays'>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [filterMode, setFilterMode] = useState<'all' | 'withXray' | 'noXray' | 'male' | 'female'>('all');
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setConfirmDelete(null);
        return;
      }
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.key === '/') {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    fetchPatients();
  }, []);

  const calcAge = (birthDate: string) => {
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    return age;
  };

  useEffect(() => {
    const q = search.toLowerCase().trim();
    let result = patients.filter((p) => {
      const matchesQuery =
        !q ||
        `${p.firstName} ${p.middleName || ''} ${p.lastName}`.toLowerCase().includes(q) ||
        String(p.clinicId).includes(q) ||
        p.email?.toLowerCase().includes(q);
      if (!matchesQuery) return false;
      const count = p.xrayCount ?? 0;
      if (filterMode === 'withXray') return count > 0;
      if (filterMode === 'noXray') return count === 0;
      if (filterMode === 'male') return (p.gender || '').toUpperCase() === 'MALE';
      if (filterMode === 'female') return (p.gender || '').toUpperCase() === 'FEMALE';
      return true;
    });
    result = [...result].sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'name') {
        cmp = `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`);
      } else if (sortKey === 'age') {
        const ageA = a.birthDate ? calcAge(a.birthDate) : a.age;
        const ageB = b.birthDate ? calcAge(b.birthDate) : b.age;
        cmp = ageA - ageB;
      } else if (sortKey === 'xrays') {
        cmp = (a.xrayCount ?? 0) - (b.xrayCount ?? 0);
      } else {
        cmp = a.clinicId - b.clinicId;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    setFiltered(result);
  }, [search, patients, sortKey, sortDir, filterMode]);

  async function fetchPatients() {
    const cached = getCachedPatients<Patient>();
    if (!cached) {
      setLoading(true);
    }
    setError('');
    try {
      const res = await api.get('/api/dentists/patients');
      setPatients(res.data);
      setFiltered(res.data);
      setCachedPatients(res.data);
    } catch (err: any) {
      if (!cached) {
        setError(
          err.response?.data?.error ||
            err.response?.data?.message ||
            'Failed to load patients — backend may be waking up or blocked by CORS.'
        );
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(patient: Patient) {
    setDeletingId(patient.clinicId);
    try {
      await api.delete(`/api/dentists/patients/${patient.clinicId}`);
      invalidateClinicCache(patient.clinicId);
      setPatients((prev) => {
        const next = prev.filter((p) => p.clinicId !== patient.clinicId);
        setCachedPatients(next);
        return next;
      });
      setConfirmDelete(null);
      toast.success('Patient deleted.');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to delete patient.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div>
      <section className="page-intro">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            flexWrap: 'wrap',
            gap: '20px',
          }}
        >
          <div>
            <p className="section-number">Clinic directory / records</p>
            <h1>My Patients.</h1>
          </div>
          <button type="button" className="ed-btn" onClick={() => navigate('/PatientRegister')}>
            <span>+ Register Patient</span>
            <span aria-hidden="true">↗</span>
          </button>
        </div>

        <div className="history-stats" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
          <span>
            <strong>{patients.length}</strong>
            Total records
          </span>
          <span>
            <strong>{patients.reduce((acc, p) => acc + (p.xrayCount ?? 0), 0)}</strong>
            Saved OPG scans
          </span>
          <span>
            <strong>{filtered.length}</strong>
            Showing in view
          </span>
          <span>
            <strong>{sortKey.toUpperCase()}</strong>
            Sort ({sortDir.toUpperCase()})
          </span>
        </div>
      </section>

      <div className="ed-shell" style={{ padding: '36px 0 96px' }}>
        {/* Sticky Filter Bar */}
        <div className="timeline-filters" style={{ marginBottom: '28px' }}>
          <div>
            <label className="ed-label" htmlFor="mp-search">Search directory (Press /)</label>
            <input
              ref={searchRef}
              id="mp-search"
              type="text"
              className="ed-input"
              style={{ padding: '6px 0', fontSize: '14px' }}
              placeholder="Filter by patient name, Clinic ID, or email…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '10px' }}>
              {(
                [
                  ['all', 'All'],
                  ['withXray', 'Has OPGs'],
                  ['noXray', 'Needs OPG'],
                  ['male', 'Male'],
                  ['female', 'Female'],
                ] as const
              ).map(([fm, label]) => {
                const active = filterMode === fm;
                return (
                  <button
                    key={fm}
                    type="button"
                    onClick={() => setFilterMode(fm)}
                    style={{
                      padding: '5px 10px',
                      border: '1px solid ' + (active ? 'var(--ink)' : 'var(--line)'),
                      background: active ? 'var(--ink)' : 'transparent',
                      color: active ? 'var(--bone)' : 'var(--muted)',
                      fontFamily: 'var(--mono)',
                      fontSize: '9.5px',
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      cursor: 'pointer',
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            {(['name', 'age', 'id', 'xrays'] as const).map((key) => {
              const active = sortKey === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
                    else {
                      setSortKey(key);
                      setSortDir('asc');
                    }
                  }}
                  style={{
                    padding: '9px 14px',
                    border: '1px solid ' + (active ? 'var(--ink)' : 'var(--line)'),
                    background: active ? 'var(--ink)' : 'transparent',
                    color: active ? 'var(--bone)' : 'var(--ink)',
                    fontFamily: 'var(--mono)',
                    fontSize: '10px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    cursor: 'pointer',
                  }}
                >
                  {key}
                  {active ? (sortDir === 'asc' ? ' ↑' : ' ↓') : ''}
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <div className="ed-alert ed-alert--error" style={{ marginBottom: '20px' }}>
            {error}
          </div>
        )}

        {loading && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(min(300px, 100%), 1fr))',
              gap: '16px',
            }}
          >
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="skeleton-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div className="skeleton skeleton-avatar" />
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div className="skeleton skeleton-line" style={{ width: '70%' }} />
                    <div className="skeleton skeleton-line-sm" />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <div className="skeleton skeleton-badge" />
                  <div className="skeleton skeleton-badge" />
                </div>
                <div className="skeleton skeleton-btn" />
              </div>
            ))}
          </div>
        )}

        {!loading && filtered.length === 0 && (
          <div className="empty-state">
            <p>{search ? 'No patients match your search filter.' : 'No patients registered yet.'}</p>
            {!search && (
              <button type="button" className="ed-btn" onClick={() => navigate('/PatientRegister')}>
                <span>Register First Patient</span>
                <span aria-hidden="true">↗</span>
              </button>
            )}
          </div>
        )}

        {!loading && filtered.length > 0 && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(min(300px, 100%), 1fr))',
              gap: '16px',
            }}
          >
            {filtered.map((patient) => (
              <article
                key={patient._id}
                className="ed-card ed-card--interactive"
                style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '18px' }}
                onClick={() =>
                  navigate(`/ViewPatient?clinicId=${patient.clinicId}`, {
                    state: { prefillId: patient.clinicId },
                  })
                }
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
                    <div
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '50%',
                        border: '1px solid var(--ink)',
                        background: 'var(--bone)',
                        display: 'grid',
                        placeItems: 'center',
                        fontFamily: 'var(--mono)',
                        fontSize: '13px',
                        fontWeight: 600,
                        flexShrink: 0,
                      }}
                    >
                      {(patient.firstName?.charAt(0) || '?').toUpperCase()}
                      {(patient.lastName?.charAt(0) || '').toUpperCase()}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <h3
                        style={{
                          margin: 0,
                          fontSize: '18px',
                          fontWeight: 600,
                          letterSpacing: '-0.02em',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {patient.firstName} {patient.middleName || ''} {patient.lastName}
                      </h3>
                      <span style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)' }}>
                        ID #{patient.clinicId}
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  <span className="ed-badge">{patient.gender || 'Unknown'}</span>
                  <span className="ed-badge">
                    {patient.birthDate ? calcAge(patient.birthDate) : patient.age} yrs
                  </span>
                  {typeof patient.xrayCount === 'number' && (
                    <span className="ed-badge">
                      {patient.xrayCount} OPG{patient.xrayCount !== 1 ? 's' : ''}
                    </span>
                  )}
                </div>

                <div
                  style={{ display: 'flex', gap: '8px', marginTop: 'auto', flexWrap: 'wrap' }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    className="ed-btn ed-btn--sm"
                    style={{ flex: 1 }}
                    onClick={() =>
                      navigate(`/ImageUpload?clinicId=${patient.clinicId}`, {
                        state: { clinicId: patient.clinicId },
                      })
                    }
                  >
                    <span>Upload X-Ray</span>
                    <span aria-hidden="true">↗</span>
                  </button>
                  <button
                    type="button"
                    className="ed-btn ed-btn--ghost ed-btn--sm"
                    onClick={() =>
                      navigate(`/CostAnalyzer?clinicId=${patient.clinicId}`, {
                        state: { clinicId: patient.clinicId },
                      })
                    }
                  >
                    Quote
                  </button>
                  <button
                    type="button"
                    className="ed-btn ed-btn--ghost ed-btn--sm"
                    onClick={() =>
                      navigate(`/CompareXrays?clinicId=${patient.clinicId}`, {
                        state: { clinicId: patient.clinicId },
                      })
                    }
                  >
                    Compare
                  </button>
                  <button
                    type="button"
                    className="ed-btn ed-btn--danger ed-btn--sm"
                    onClick={() => setConfirmDelete(patient)}
                    disabled={deletingId === patient.clinicId}
                    aria-label={`Delete ${patient.firstName}`}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {confirmDelete && (
        <div className="ed-modal-overlay">
          <div className="ed-modal">
            <p className="section-number" style={{ color: 'var(--red)' }}>Destructive action</p>
            <h3 style={{ margin: '0 0 12px', fontSize: '28px', letterSpacing: '-0.04em' }}>
              Delete Patient?
            </h3>
            <p style={{ margin: '0 0 24px', color: 'var(--ink-soft)', fontSize: '15px' }}>
              <strong>{confirmDelete.firstName} {confirmDelete.lastName}</strong> and{' '}
              <strong>all their X-rays</strong> will be permanently deleted.
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button type="button" className="ed-btn ed-btn--ghost" onClick={() => setConfirmDelete(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="ed-btn ed-btn--danger"
                onClick={() => handleDelete(confirmDelete)}
                disabled={deletingId !== null}
              >
                {deletingId !== null ? 'Deleting…' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
