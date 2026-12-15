import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import api from '../lib/axiosInstance';
import {
  getCachedPatient,
  getCachedPatients,
  getCachedXrays,
  invalidateClinicCache,
  setCachedPatient,
  setCachedXrays,
} from '../lib/clinicCache';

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
  const [searchParams, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [patient, setPatient] = useState<PatientData | null>(null);
  const [error, setError] = useState<string>('');
  const [showEditModal, setShowEditModal] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const { register, handleSubmit, setValue } = useForm<FormData>();
  const {
    register: registerEdit,
    handleSubmit: handleEditSubmit,
    reset: resetEdit,
    formState: { errors: editErrors },
  } = useForm<EditFormData>();

  const prefillId = searchParams.get('clinicId') || (location.state as any)?.prefillId;
  useEffect(() => {
    if (prefillId) {
      setValue('clinicId', String(prefillId));
      fetchPatient(String(prefillId));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowEditModal(false);
        setConfirmDelete(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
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
    const cached =
      getCachedPatient<PatientData>(clinicIdStr) ||
      getCachedPatients<PatientData>()?.find((p) => String(p.clinicId) === String(clinicIdStr).trim()) ||
      null;

    setError('');
    setSearchParams({ clinicId: clinicIdStr }, { replace: true });

    if (cached) {
      setPatient(cached);
      setLoading(false);
    } else {
      setLoading(true);
      setPatient(null);
    }

    try {
      const res = await api.get(`/api/dentists/patients/${clinicIdStr}`);
      setCachedPatient(clinicIdStr, res.data);
      setPatient(res.data);
    } catch (err: any) {
      if (!cached) {
        setError(err.response?.data?.message || err.response?.data?.error || 'Patient not found');
      }
    } finally {
      setLoading(false);
    }
  }

  async function onViewPatient(data: FormData) {
    await fetchPatient(data.clinicId);
  }

  async function onViewXrays() {
    if (!patient) return;
    const fullName = [patient.firstName, patient.middleName, patient.lastName].filter(Boolean).join(' ');
    const cachedXrays = getCachedXrays(patient.clinicId);
    if (cachedXrays) {
      navigate(`/ViewOldXrays?clinicId=${patient.clinicId}`, {
        state: { xrays: cachedXrays, clinicId: patient.clinicId, patientName: fullName },
      });
      return;
    }
    setLoading(true);
    try {
      const res = await api.get(`/api/dentists/patients/${patient.clinicId}/xrays`);
      setCachedXrays(patient.clinicId, res.data);
      navigate(`/ViewOldXrays?clinicId=${patient.clinicId}`, {
        state: { xrays: res.data, clinicId: patient.clinicId, patientName: fullName },
      });
    } catch (err: any) {
      setError(err.response?.data?.message || 'No X-rays found');
    } finally {
      setLoading(false);
    }
  }

  const onUploadXray = () => {
    if (patient) {
      navigate(`/ImageUpload?clinicId=${patient.clinicId}`, { state: { clinicId: patient.clinicId } });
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
      invalidateClinicCache(patient.clinicId);
      setCachedPatient(patient.clinicId, res.data);
      setPatient(res.data);
      setShowEditModal(false);
      toast.success('Patient record updated.');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to update patient');
    } finally {
      setEditLoading(false);
    }
  }

  async function handleDeletePatient() {
    if (!patient) return;
    setDeleteLoading(true);
    try {
      await api.delete(`/api/dentists/patients/${patient.clinicId}`);
      invalidateClinicCache(patient.clinicId);
      setPatient(null);
      setConfirmDelete(false);
      toast.success('Patient deleted.');
      navigate('/MyPatients');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to delete patient');
    } finally {
      setDeleteLoading(false);
    }
  }

  return (
    <div>
      <section className="page-intro">
        <p className="section-number">Patient dossier / lookup</p>
        <h1>View Patient.</h1>
        <form
          onSubmit={handleSubmit(onViewPatient)}
          style={{
            marginTop: '36px',
            display: 'grid',
            gridTemplateColumns: '1fr auto',
            gap: '16px',
            alignItems: 'end',
            maxWidth: '680px',
          }}
        >
          <div>
            <label className="ed-label" htmlFor="vp-clinicId">Clinic ID</label>
            <input
              id="vp-clinicId"
              className="ed-input"
              type="text"
              placeholder="Enter Clinic ID (e.g. 123456)"
              defaultValue={prefillId || ''}
              {...register('clinicId', { required: true })}
            />
          </div>
          <button type="submit" className="ed-btn" disabled={loading}>
            <span>{loading ? 'Searching…' : 'Search Record'}</span>
            <span aria-hidden="true">→</span>
          </button>
        </form>
      </section>

      <div className="ed-shell" style={{ padding: '48px 0 96px' }}>
        {error && (
          <div className="ed-alert ed-alert--error" style={{ marginBottom: '28px' }}>
            {error}
          </div>
        )}

        {loading && (
          <div className="skeleton-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div className="skeleton skeleton-avatar" />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div className="skeleton skeleton-line" style={{ width: '40%' }} />
                <div className="skeleton skeleton-line-sm" />
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="skeleton" style={{ height: '64px' }} />
              ))}
            </div>
          </div>
        )}

        {patient && !loading && (
          <div style={{ border: '1px solid var(--ink)', background: 'var(--paper)', padding: 'clamp(24px, 4vw, 48px)' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '20px',
                paddingBottom: '28px',
                borderBottom: '1px solid var(--line)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                <div
                  style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '50%',
                    border: '1px solid var(--ink)',
                    background: 'var(--ink)',
                    color: 'var(--bone)',
                    display: 'grid',
                    placeItems: 'center',
                    fontFamily: 'var(--mono)',
                    fontSize: '18px',
                    fontWeight: 600,
                  }}
                >
                  {(patient.firstName?.charAt(0) || '?').toUpperCase()}
                  {(patient.lastName?.charAt(0) || '').toUpperCase()}
                </div>
                <div>
                  <p className="section-number" style={{ marginBottom: '6px' }}>
                    Clinic ID #{patient.clinicId}
                  </p>
                  <h2
                    style={{
                      margin: 0,
                      fontSize: 'clamp(28px, 4vw, 48px)',
                      fontWeight: 560,
                      letterSpacing: '-0.05em',
                      lineHeight: 0.95,
                    }}
                  >
                    {patient.firstName || 'Unknown'} {patient.middleName || ''} {patient.lastName || ''}
                  </h2>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button type="button" className="ed-btn" onClick={onViewXrays}>
                  <span>View X-Rays</span>
                  <span aria-hidden="true">↗</span>
                </button>
                <button type="button" className="ed-btn ed-btn--ghost" onClick={onUploadXray}>
                  <span>Upload X-Ray</span>
                  <span aria-hidden="true">→</span>
                </button>
                <button
                  type="button"
                  className="ed-btn ed-btn--ghost"
                  onClick={() =>
                    navigate(`/CostAnalyzer?clinicId=${patient.clinicId}`, {
                      state: { clinicId: patient.clinicId },
                    })
                  }
                >
                  <span>Cost Quote</span>
                </button>
                <button type="button" className="ed-btn ed-btn--ghost" onClick={openEditModal}>
                  <span>Edit</span>
                </button>
                <button type="button" className="ed-btn ed-btn--danger" onClick={() => setConfirmDelete(true)}>
                  <span>Delete</span>
                </button>
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '0',
                marginTop: '24px',
                borderTop: '1px solid var(--line)',
                borderLeft: '1px solid var(--line)',
              }}
            >
              {[
                ['Email', patient.email || 'N/A'],
                ['Phone', patient.phone || 'N/A'],
                ['Gender', patient.gender || 'N/A'],
                [
                  'Age',
                  `${patient.birthDate ? calculateAge(patient.birthDate) : patient.age || 'N/A'} years`,
                ],
                [
                  'Birth Date',
                  patient.birthDate ? new Date(patient.birthDate).toLocaleDateString() : 'N/A',
                ],
                ['Username', patient.userName || 'N/A'],
              ].map(([label, val]) => (
                <div
                  key={label}
                  style={{
                    padding: '18px 20px',
                    borderRight: '1px solid var(--line)',
                    borderBottom: '1px solid var(--line)',
                    background: 'var(--bone)',
                  }}
                >
                  <span
                    style={{
                      display: 'block',
                      fontFamily: 'var(--mono)',
                      fontSize: '9px',
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      color: 'var(--muted)',
                      marginBottom: '6px',
                    }}
                  >
                    {label}
                  </span>
                  <strong style={{ fontSize: '15px', fontWeight: 600 }}>{val}</strong>
                </div>
              ))}
            </div>
          </div>
        )}

        {!patient && !loading && !error && (
          <div className="empty-state">
            <p>Enter a Clinic ID above or pick a patient from your directory to inspect their dossier.</p>
            <button type="button" className="ed-btn ed-btn--ghost" onClick={() => navigate('/MyPatients')}>
              <span>Open Patient Directory</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {showEditModal && patient && (
        <div className="ed-modal-overlay">
          <div className="ed-modal">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h3 style={{ margin: 0, fontSize: '26px', letterSpacing: '-0.04em' }}>Edit Patient</h3>
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                style={{ background: 'none', border: 0, fontSize: '24px', cursor: 'pointer' }}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleEditSubmit(onEditSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div>
                  <label className="ed-label">First Name</label>
                  <input className="ed-input" {...registerEdit('firstName', { required: true })} />
                  {editErrors.firstName && <span className="ed-error">Required</span>}
                </div>
                <div>
                  <label className="ed-label">Last Name</label>
                  <input className="ed-input" {...registerEdit('lastName', { required: true })} />
                  {editErrors.lastName && <span className="ed-error">Required</span>}
                </div>
              </div>
              <div>
                <label className="ed-label">Email</label>
                <input className="ed-input" type="email" {...registerEdit('email', { required: true })} />
              </div>
              <div>
                <label className="ed-label">Phone</label>
                <input className="ed-input" {...registerEdit('phone', { required: true })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div>
                  <label className="ed-label">Gender</label>
                  <select className="ed-select" {...registerEdit('gender')}>
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                  </select>
                </div>
                <div>
                  <label className="ed-label">Birth Date</label>
                  <input className="ed-input" type="date" {...registerEdit('birthDate')} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '8px' }}>
                <button type="button" className="ed-btn ed-btn--ghost" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="ed-btn" disabled={editLoading}>
                  {editLoading ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {confirmDelete && patient && (
        <div className="ed-modal-overlay">
          <div className="ed-modal">
            <p className="section-number" style={{ color: 'var(--red)' }}>Destructive action</p>
            <h3 style={{ margin: '0 0 12px', fontSize: '28px', letterSpacing: '-0.04em' }}>Delete Patient?</h3>
            <p style={{ margin: '0 0 24px', color: 'var(--ink-soft)', fontSize: '15px' }}>
              <strong>{patient.firstName} {patient.lastName}</strong> and all associated X-rays will be
              permanently deleted.
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button type="button" className="ed-btn ed-btn--ghost" onClick={() => setConfirmDelete(false)}>
                Cancel
              </button>
              <button type="button" className="ed-btn ed-btn--danger" onClick={handleDeletePatient} disabled={deleteLoading}>
                {deleteLoading ? 'Deleting…' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ViewPatient;
