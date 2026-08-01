import axios from 'axios';
import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useLocation } from 'react-router-dom';
import { apiUrl } from '../config/api';
import api from '../lib/axiosInstance';

interface PatientData {
  firstName: string;
  middleName?: string;
  lastName: string;
  userName: string;
  email: string;
  phone: string;
  gender: string;
  birthDate: string;
  age: number;
  clinicId: number;
  medicalHistory?: string;
  dentalHistory?: string;
}

interface FormData {
  clinicId: string;
}

interface EditFormData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  gender: string;
  birthDate: string;
}

function ViewPatient() {
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(false);
  const [patient, setPatient] = useState<PatientData | null>(null);
  const [error, setError] = useState<string>('');
  const [showEditModal, setShowEditModal] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const { register, handleSubmit } = useForm<FormData>();
  const {
    register: registerEdit,
    handleSubmit: handleEditSubmit,
    reset: resetEdit,
    formState: { errors: editErrors },
  } = useForm<EditFormData>();

  // Pre-fill from MyPatients card click
  const prefillId = (location.state as any)?.prefillId;
  useEffect(() => {
    if (prefillId) {
      fetchPatient(String(prefillId));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const calculateAge = (birthDate: string): number => {
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    return age;
  };

  async function fetchPatient(clinicIdStr: string) {
    setLoading(true);
    setError('');
    setPatient(null);

    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    if (!token) {
      setLoading(false);
      setError('Session expired! Please login again.');
      navigate('/Login');
      return;
    }

    const authToken = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
    try {
      const res = await axios.get(
        apiUrl(`/api/dentists/patients/${clinicIdStr}`),
        { headers: { authorization: authToken } }
      );
      setPatient(res.data);
    } catch (err: any) {
      setError(err.response?.data?.message || err.response?.data?.error || 'Patient not found');
    } finally {
      setLoading(false);
    }
  }

  async function onViewPatient(data: FormData) {
    await fetchPatient(data.clinicId);
  }

  async function onViewXrays() {
    if (!patient) return;
    setLoading(true);
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    const authToken = token?.startsWith('Bearer ') ? token : `Bearer ${token}`;
    try {
      const res = await axios.get(
        apiUrl(`/api/dentists/patients/${patient.clinicId}/xrays`),
        { headers: { authorization: authToken } }
      );
      navigate('/ViewOldXrays', { state: { xrays: res.data }, replace: true });
    } catch (err: any) {
      setError(err.response?.data?.message || 'No X-rays found');
    } finally {
      setLoading(false);
    }
  }

  const onUploadXray = () => {
    if (patient) {
      navigate('/ImageUpload', { state: { clinicId: patient.clinicId } });
    } else {
      setError('Please search for a patient first');
    }
  };

  function openEditModal() {
    if (!patient) return;
    resetEdit({
      firstName: patient.firstName,
      lastName: patient.lastName,
      email: patient.email,
      phone: patient.phone,
      gender: patient.gender,
      birthDate: patient.birthDate?.substring(0, 10) || '',
    });
    setShowEditModal(true);
  }

  async function onEditSubmit(data: EditFormData) {
    if (!patient) return;
    setEditLoading(true);
    try {
      const res = await api.patch(`/api/dentists/patients/${patient.clinicId}`, data);
      setPatient(res.data);
      setShowEditModal(false);
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to update patient');
    } finally {
      setEditLoading(false);
    }
  }

  async function handleDeletePatient() {
    if (!patient) return;
    setDeleteLoading(true);
    try {
      await api.delete(`/api/dentists/patients/${patient.clinicId}`);
      setPatient(null);
      setConfirmDelete(false);
      navigate('/MyPatients');
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to delete patient');
    } finally {
      setDeleteLoading(false);
    }
  }

  return (
    <div className="view-patient-container">

      {/* Search Card */}
      <div className="search-card anim-fade-up">
        <div className="search-header">
          <h2>View Patient</h2>
          <p className="search-subtitle">Enter patient clinic ID to view details</p>
        </div>
        <form className="search-form" onSubmit={handleSubmit(onViewPatient)}>
          <input
            className="search-input"
            type="text"
            placeholder="Enter Clinic ID (e.g., 12345)"
            defaultValue={prefillId || ''}
            {...register('clinicId', { required: true })}
          />
          <button type="submit" className="search-button" disabled={loading}>
            {loading ? 'Searching…' : 'Search'}
          </button>
        </form>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="error-alert anim-slide-down">
          <span>⚠️</span>
          <span>{error}</span>
        </div>
      )}

      {/* Skeleton Loading State */}
      {loading && (
        <div className="patient-card anim-fade-up" style={{ pointerEvents: 'none' }}>
          <div className="patient-header">
            <div className="avatar app-skeleton" style={{ background: 'none' }} />
            <div className="patient-name" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div className="app-skeleton app-skeleton-text" style={{ width: '14rem', height: '1.5rem', borderRadius: '6px' }} />
              <div className="app-skeleton app-skeleton-text short" style={{ height: '1rem', borderRadius: '4px' }} />
            </div>
          </div>
          <div className="info-grid" style={{ marginTop: '1.5rem' }}>
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div className="info-item" key={i} style={{ borderLeftColor: 'var(--app-border)' }}>
                <div className="app-skeleton app-skeleton-text short" style={{ height: '0.7rem', marginBottom: '8px' }} />
                <div className="app-skeleton app-skeleton-text medium" style={{ height: '1rem' }} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Patient Card */}
      {patient && !loading && (
        <div className="patient-card anim-fade-up">
          <div className="patient-header">
            <div className="avatar">
              {(patient.firstName?.charAt(0) || '?').toUpperCase()}
              {(patient.lastName?.charAt(0) || '').toUpperCase()}
            </div>
            <div className="patient-name">
              <h3>{patient.firstName || 'Unknown'} {patient.middleName || ''} {patient.lastName || ''}</h3>
              <p className="patient-id">Clinic ID: {patient.clinicId}</p>
            </div>
          </div>

          <div className="info-grid">
            <div className="info-item"><div className="info-label">Email</div><div className="info-value">{patient.email || 'N/A'}</div></div>
            <div className="info-item"><div className="info-label">Phone</div><div className="info-value">{patient.phone || 'N/A'}</div></div>
            <div className="info-item"><div className="info-label">Gender</div><div className="info-value">{patient.gender || 'N/A'}</div></div>
            <div className="info-item">
              <div className="info-label">Age</div>
              <div className="info-value">{patient.birthDate ? calculateAge(patient.birthDate) : (patient.age || 'N/A')} years</div>
            </div>
            <div className="info-item">
              <div className="info-label">Birth Date</div>
              <div className="info-value">{patient.birthDate ? new Date(patient.birthDate).toLocaleDateString() : 'N/A'}</div>
            </div>
            <div className="info-item"><div className="info-label">Username</div><div className="info-value">{patient.userName || 'N/A'}</div></div>
          </div>

          <div className="actions">
            <button className="action-button primary-button" onClick={onViewXrays}>📊 View X-Rays</button>
            <button className="action-button secondary-button" onClick={onUploadXray}>📤 Upload X-Ray</button>
            <button className="action-button secondary-button" onClick={openEditModal}>✏️ Edit Patient</button>
            <button className="action-button" style={{ background: '#ef4444', color: '#fff', border: 'none' }} onClick={() => setConfirmDelete(true)}>🗑 Delete</button>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!patient && !loading && !error && (
        <div className="empty-state anim-fade-in" style={{ opacity: 0.7 }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ width: '4rem', height: '4rem', marginBottom: '1rem', color: 'var(--app-accent)' }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
          </svg>
          <p style={{ fontSize: '0.95rem', fontWeight: 500, color: 'var(--app-muted)' }}>Enter a clinic ID above to retrieve patient record details</p>
        </div>
      )}

      {/* ── Edit Patient Modal ──────────────────────────────────── */}
      {showEditModal && patient && (
        <div style={{
          position: 'fixed', inset: 0, background: 'var(--app-overlay)',
          backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center',
          justifyContent: 'center', zIndex: 9999, padding: '1rem',
        }}>
          <div className="app-card anim-scale-in" style={{ maxWidth: '28rem', width: '100%', maxHeight: '90dvh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, color: 'var(--app-text)', margin: 0 }}>
                Edit Patient
              </h3>
              <button
                onClick={() => setShowEditModal(false)}
                style={{ background: 'none', border: 'none', fontSize: '1.4rem', color: 'var(--app-muted)', cursor: 'pointer', lineHeight: 1 }}
              >×</button>
            </div>

            <form onSubmit={handleEditSubmit(onEditSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label className="app-label">First Name</label>
                  <input className="app-input" {...registerEdit('firstName', { required: true })} />
                  {editErrors.firstName && <span className="app-error">Required</span>}
                </div>
                <div>
                  <label className="app-label">Last Name</label>
                  <input className="app-input" {...registerEdit('lastName', { required: true })} />
                  {editErrors.lastName && <span className="app-error">Required</span>}
                </div>
              </div>
              <div>
                <label className="app-label">Email</label>
                <input className="app-input" type="email" {...registerEdit('email', { required: true })} />
              </div>
              <div>
                <label className="app-label">Phone</label>
                <input className="app-input" {...registerEdit('phone', { required: true })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label className="app-label">Gender</label>
                  <select className="app-input" {...registerEdit('gender')}>
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                  </select>
                </div>
                <div>
                  <label className="app-label">Birth Date</label>
                  <input className="app-input" type="date" {...registerEdit('birthDate')} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                <button type="button" className="app-btn app-btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="app-btn app-btn-primary" disabled={editLoading}>
                  {editLoading ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Delete Confirmation Modal ───────────────────────────── */}
      {confirmDelete && patient && (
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
                {patient.firstName} {patient.lastName}
              </strong> and all their X-rays will be permanently deleted.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
              <button className="app-btn app-btn-secondary" onClick={() => setConfirmDelete(false)}>Cancel</button>
              <button className="app-btn app-btn-danger" onClick={handleDeletePatient} disabled={deleteLoading}>
                {deleteLoading ? 'Deleting…' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ViewPatient;