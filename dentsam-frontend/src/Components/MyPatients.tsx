import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../lib/axiosInstance';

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
}

export default function MyPatients() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [filtered, setFiltered] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Patient | null>(null);
  const [sortKey, setSortKey] = useState<'name' | 'age' | 'id'>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    fetchPatients();
  }, []);

  // Filter + sort
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const q = search.toLowerCase().trim();
    let result = patients.filter(p =>
      !q ||
      `${p.firstName} ${p.middleName || ''} ${p.lastName}`.toLowerCase().includes(q) ||
      String(p.clinicId).includes(q) ||
      p.email?.toLowerCase().includes(q)
    );
    result = [...result].sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'name') {
        cmp = `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`);
      } else if (sortKey === 'age') {
        const ageA = a.birthDate ? calcAge(a.birthDate) : a.age;
        const ageB = b.birthDate ? calcAge(b.birthDate) : b.age;
        cmp = ageA - ageB;
      } else {
        cmp = a.clinicId - b.clinicId;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    setFiltered(result);
  }, [search, patients, sortKey, sortDir]);

  async function fetchPatients() {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/api/dentists/patients');
      setPatients(res.data);
      setFiltered(res.data);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load patients');
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(patient: Patient) {
    setDeletingId(patient.clinicId);
    try {
      await api.delete(`/api/dentists/patients/${patient.clinicId}`);
      setPatients(prev => prev.filter(p => p.clinicId !== patient.clinicId));
      setConfirmDelete(null);
    } catch (err: any) {
      setToast(err.response?.data?.error || 'Failed to delete patient.');
    } finally {
      setDeletingId(null);
    }
  }

  const calcAge = (birthDate: string) => {
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    return age;
  };

  return (
    <div style={{
      minHeight: 'calc(100dvh - var(--navbar-h))',
      background: 'var(--app-bg)',
      padding: 'clamp(1.5rem, 4vw, 2.5rem)',
      fontFamily: "'Inter', sans-serif",
    }}>
      <style>{`
        .mp-sort-btn {
          display: flex; align-items: center; gap: 5px;
          padding: 6px 13px; border-radius: 8px;
          border: 1.5px solid var(--app-border);
          background: var(--app-surface-2);
          color: var(--app-text-secondary); font-size: 0.78rem; font-weight: 600;
          cursor: pointer; transition: all 0.18s;
          font-family: 'Inter', sans-serif;
        }
        .mp-sort-btn:hover, .mp-sort-btn.active {
          border-color: var(--app-accent);
          color: var(--app-accent);
          background: var(--app-accent-glow);
        }
        .mp-toast {
          position: fixed; top: 84px; left: 50%; transform: translateX(-50%);
          display: flex; align-items: center; gap: 10px;
          padding: 11px 20px; border-radius: 10px;
          font-size: 0.87rem; font-weight: 500; z-index: 9999;
          background: rgba(239,68,68,0.12); border: 1px solid rgba(239,68,68,0.3);
          color: #f87171; white-space: nowrap; max-width: 90vw;
          box-shadow: 0 8px 32px rgba(0,0,0,0.2);
          animation: mpToast 0.3s cubic-bezier(0.16,1,0.3,1) both;
          font-family: 'Inter', sans-serif;
        }
        @keyframes mpToast {
          from { opacity: 0; transform: translateX(-50%) translateY(-12px); }
          to   { opacity: 1; transform: translateX(-50%) translateY(0); }
        }
      `}</style>

      {/* Error Toast */}
      {toast && <div className="mp-toast">⚠️ {toast}</div>}

      <div style={{ maxWidth: '64rem', margin: '0 auto' }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h2 style={{ fontFamily: "'Inter', sans-serif", fontSize: 'clamp(1.3rem, 3vw, 1.75rem)', fontWeight: 800, color: 'var(--app-text)', margin: 0 }}>
              My Patients
            </h2>
            <p style={{ color: 'var(--app-muted)', fontSize: '0.88rem', margin: '0.25rem 0 0' }}>
              {filtered.length} of {patients.length} patient{patients.length !== 1 ? 's' : ''}
            </p>
          </div>
          <button className="app-btn app-btn-primary" onClick={() => navigate('/PatientRegister')}>
            + Add Patient
          </button>
        </div>

        {/* Search + Sort */}
        <div style={{ marginBottom: '1.25rem', display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
          <input
            className="app-input"
            type="text"
            placeholder="Search by name, clinic ID or email…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ flex: '1 1 220px', minWidth: 0 }}
          />
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--app-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Sort:</span>
            {(['name', 'age', 'id'] as const).map(key => (
              <button
                key={key}
                className={`mp-sort-btn${sortKey === key ? ' active' : ''}`}
                onClick={() => {
                  if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
                  else { setSortKey(key); setSortDir('asc'); }
                }}
              >
                {key === 'name' ? '🔤 Name' : key === 'age' ? '🎂 Age' : '🆔 ID'}
                {sortKey === key && <span>{sortDir === 'asc' ? ' ↑' : ' ↓'}</span>}
              </button>
            ))}
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="app-alert app-alert-error anim-slide-down" style={{ marginBottom: '1rem' }}>
            ⚠️ {error}
          </div>
        )}

        {/* Loading — Skeleton Cards */}
        {loading && (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(18rem, 100%), 1fr))',
            gap: '1rem',
          }}>
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="skeleton-card" style={{ animationDelay: `${i * 0.06}s` }}>
                {/* Avatar + name row */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem' }}>
                  <div className="skeleton skeleton-avatar" />
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                    <div className="skeleton skeleton-line" style={{ width: '70%' }} />
                    <div className="skeleton skeleton-line-sm" />
                  </div>
                </div>
                {/* Badge row */}
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  <div className="skeleton skeleton-badge" />
                  <div className="skeleton skeleton-badge" style={{ width: '3rem' }} />
                </div>
                {/* Button row */}
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <div className="skeleton skeleton-btn" style={{ flex: 1 }} />
                  <div className="skeleton skeleton-btn" style={{ width: '2.5rem' }} />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty state */}
        {!loading && filtered.length === 0 && (
          <div className="empty-state anim-fade-in">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            <p>{search ? 'No patients match your search.' : 'No patients yet. Add your first patient!'}</p>
            {!search && (
              <button className="app-btn app-btn-primary" onClick={() => navigate('/PatientRegister')}>
                Add First Patient
              </button>
            )}
          </div>
        )}

        {/* Patient grid */}
        {!loading && filtered.length > 0 && (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(18rem, 100%), 1fr))',
            gap: '1rem',
          }}>
            {filtered.map((patient, idx) => (
              <div
                key={patient._id}
                className="app-card anim-fade-up"
                style={{ animationDelay: `${idx * 0.04}s`, cursor: 'pointer', position: 'relative' }}
                onClick={() => navigate('/ViewPatient', { state: { prefillId: patient.clinicId } })}
              >
                {/* Avatar + Name */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem', marginBottom: '1rem' }}>
                  <div style={{
                    width: '2.75rem', height: '2.75rem', borderRadius: '50%', flexShrink: 0,
                    background: 'linear-gradient(135deg, var(--app-accent), var(--app-accent-2, #7a5cff))',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: 'white', fontFamily: "'Inter', sans-serif", fontWeight: 700, fontSize: '1rem',
                  }}>
                    {(patient.firstName?.charAt(0) || '?').toUpperCase()}
                    {(patient.lastName?.charAt(0) || '').toUpperCase()}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <p style={{ fontWeight: 600, color: 'var(--app-text)', margin: 0, fontSize: '0.95rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {patient.firstName} {patient.middleName || ''} {patient.lastName}
                    </p>
                    <p style={{ fontSize: '0.75rem', color: 'var(--app-muted)', margin: 0 }}>
                      ID: {patient.clinicId}
                    </p>
                  </div>
                </div>

                {/* Info chips */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '1rem' }}>
                  <span className="app-badge app-badge-accent">{patient.gender || 'Unknown'}</span>
                  <span className="app-badge" style={{ background: 'var(--app-surface-2)', color: 'var(--app-muted)', border: '1px solid var(--app-border)' }}>
                  {patient.birthDate ? calcAge(patient.birthDate) : patient.age} yrs
                  </span>
                </div>

                {/* Action row */}
                <div style={{ display: 'flex', gap: '0.5rem' }} onClick={e => e.stopPropagation()}>
                  <button
                    className="app-btn app-btn-secondary app-btn-sm"
                    style={{ flex: 1 }}
                    onClick={() => navigate('/ImageUpload', { state: { clinicId: patient.clinicId } })}
                  >
                    📤 Upload X-Ray
                  </button>
                  <button
                    className="app-btn app-btn-danger app-btn-sm"
                    style={{ flexShrink: 0 }}
                    onClick={() => setConfirmDelete(patient)}
                    disabled={deletingId === patient.clinicId}
                  >
                    🗑
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Delete confirmation modal */}
      {confirmDelete && (
        <div style={{
          position: 'fixed', inset: 0, background: 'var(--app-overlay)',
          backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center',
          justifyContent: 'center', zIndex: 9999, padding: '1rem',
        }}>
          <div className="app-card anim-scale-in" style={{ maxWidth: '24rem', width: '100%', textAlign: 'center' }}>
            <div style={{ fontSize: '3rem', marginBottom: '0.75rem' }}>🗑️</div>
            <h3 style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, color: 'var(--app-text)', margin: '0 0 0.5rem' }}>
              Delete Patient?
            </h3>
            <p style={{ color: 'var(--app-muted)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
              <strong style={{ color: 'var(--app-text)' }}>
                {confirmDelete.firstName} {confirmDelete.lastName}
              </strong> and <strong>all their X-rays</strong> will be permanently deleted. This cannot be undone.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
              <button className="app-btn app-btn-secondary" onClick={() => setConfirmDelete(null)}>
                Cancel
              </button>
              <button
                className="app-btn app-btn-danger"
                onClick={() => handleDelete(confirmDelete)}
                disabled={deletingId !== null}
              >
                {deletingId !== null ? 'Deleting…' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
