import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { toast } from 'sonner';
import registerImage from '../assets/Register patient data.png';
import api from '../lib/axiosInstance';
import { invalidateClinicCache } from '../lib/clinicCache';

interface PatientFormData {
  firstName: string;
  lastName: string;
  email: string;
  gender: 'MALE' | 'FEMALE';
  phone: string;
  clinicId: number;
  birthDate: string;
}

function generatePatientId(): number {
  const timestampPart = Date.now() % 100000;
  const randomPart = Math.floor(Math.random() * 10);
  return Number(`${timestampPart}${randomPart}`.slice(-6).padStart(6, '0'));
}

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)*\.[a-zA-Z]{2,}$/;

function isStrictValidEmail(value: string): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  if (trimmed.includes('..')) return false;
  return EMAIL_REGEX.test(trimmed);
}

function PatientRegister() {
  const [loading, setLoading] = useState(false);
  const [patientId, setPatientId] = useState<number | null>(null);
  const [registeredPatient, setRegisteredPatient] = useState<PatientFormData | null>(null);
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
    watch,
    setValue,
  } = useForm<PatientFormData>({ mode: 'onChange' });

  const watchedFields = watch();

  const generateId = () => {
    const newId = generatePatientId();
    setPatientId(newId);
    setValue('clinicId', newId, { shouldValidate: true });
  };

  const calculateAge = (birthDate: string): number => {
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  async function onSubmit(data: PatientFormData) {
    if (!patientId) {
      toast.error('Please generate a Patient ID first.');
      return;
    }

    setLoading(true);
    try {
      const payload = { ...data, middleName: '' };
      await api.post('/api/dentists/patients', payload);
      invalidateClinicCache();
      setRegisteredPatient(data);
      toast.success('Patient registered successfully.');
    } catch (err: any) {
      const errMsg =
        err.response?.data?.message || err.response?.data?.error || 'Failed to register patient';
      if (errMsg.toLowerCase().includes('clinic') || errMsg.toLowerCase().includes('exist')) {
        generateId();
        toast.warning('That Patient ID was taken. A new ID has been generated — please submit again.');
      } else {
        toast.error(errMsg);
      }
    } finally {
      setLoading(false);
    }
  }

  const downloadRegistrationPDF = async () => {
    if (!registeredPatient) return;

    const fullName = `${registeredPatient.firstName} ${registeredPatient.lastName || ''}`.trim();
    const ageVal = registeredPatient.birthDate
      ? `${calculateAge(registeredPatient.birthDate)}`
      : undefined;

    const { generateDentSamPdfReport } = await import('../utils/pdfGenerator');
    const doc = generateDentSamPdfReport({
      title: 'Patient Registration Receipt',
      patientInfo: {
        name: fullName,
        clinicId: registeredPatient.clinicId,
        sex: registeredPatient.gender,
        age: ageVal,
        birthDate: registeredPatient.birthDate
          ? new Date(registeredPatient.birthDate).toLocaleDateString()
          : undefined,
        phone: registeredPatient.phone,
        email: registeredPatient.email,
        scanDate: new Date().toLocaleDateString(),
      },
      doctorNotes:
        'Registration complete. Keep this Clinic ID for future visits and X-ray diagnostic records.',
    });

    const safeName = fullName.replace(/[^a-z0-9]/gi, '_').toLowerCase() || 'patient';
    doc.save(`${safeName}_registration_receipt.pdf`);
  };

  const filledFieldsCount = Object.values(watchedFields).filter(Boolean).length;
  const progressPercentage = Math.min(100, Math.round((filledFieldsCount / 6) * 100));

  return (
    <div className="ed-page">
      <style>{`
        .preg-shell {
          width: var(--page);
          margin-inline: auto;
          display: grid;
          grid-template-columns: 0.85fr 1.15fr;
          border: 1px solid var(--line);
        }
        .preg-aside {
          padding: clamp(28px, 4vw, 48px);
          background: var(--paper);
          border-right: 1px solid var(--line);
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 24px;
        }
        .preg-aside h1 {
          margin: 0 0 14px;
          font-size: clamp(38px, 4.8vw, 66px);
          font-weight: 560;
          letter-spacing: -0.06em;
          line-height: 0.9;
        }
        .preg-main {
          padding: clamp(28px, 4vw, 52px);
          background: var(--bone);
        }
        .preg-2col {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 24px;
        }
        .preg-gender-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
          margin-top: 8px;
        }
        .preg-gender-box {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px 16px;
          border: 1px solid var(--line);
          cursor: pointer;
          font-family: var(--mono);
          font-size: 11px;
          text-transform: uppercase;
        }
        .preg-gender-box input {
          width: auto;
          margin: 0;
          accent-color: var(--red);
        }
        @media (max-width: 960px) {
          .preg-shell { grid-template-columns: 1fr; }
          .preg-aside { border-right: 0; border-bottom: 1px solid var(--line); }
        }
        @media (max-width: 620px) {
          .preg-2col { grid-template-columns: 1fr; }
        }
      `}</style>

      <div className="preg-shell">
        <aside className="preg-aside">
          <div>
            <p className="section-number">01 / Patient intake</p>
            <h1>
              Register
              <br />
              Patient.
            </h1>
            <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: '15px', lineHeight: 1.55 }}>
              Assign a unique 6-digit Clinic ID and create an encrypted record ready for panoramic
              OPG analysis and PDF reporting.
            </p>
          </div>

          <div className="reg-image-box" style={{ border: '1px solid var(--glass-border)', padding: '18px' }}>
            <img
              src={registerImage}
              alt="Patient registration"
              style={{ width: '100%', maxHeight: '240px', objectFit: 'contain' }}
            />
          </div>

          <button
            type="button"
            className="ed-btn ed-btn--ghost"
            onClick={() => navigate('/MainFunctions')}
            style={{ alignSelf: 'flex-start' }}
          >
            <span>← Back to Workspace</span>
          </button>
        </aside>

        <div className="preg-main">
          {!registeredPatient ? (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <span className="section-number" style={{ margin: 0 }}>
                  Intake completion
                </span>
                <span style={{ fontFamily: 'var(--mono)', fontSize: '11px', fontWeight: 600 }}>
                  {progressPercentage}%
                </span>
              </div>
              <div style={{ width: '100%', height: '3px', background: 'var(--line)', margin: '10px 0 28px' }}>
                <div
                  style={{
                    width: `${progressPercentage}%`,
                    height: '100%',
                    background: 'var(--red)',
                    transition: 'width 250ms var(--ease)',
                  }}
                />
              </div>

              <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
                <div className="preg-2col">
                  <div>
                    <label className="ed-label" htmlFor="p-firstName">First Name</label>
                    <input
                      id="p-firstName"
                      type="text"
                      className={`ed-input${errors.firstName ? ' error' : ''}`}
                      placeholder="First name"
                      {...register('firstName', { required: 'First name is required' })}
                    />
                    {errors.firstName && <span className="ed-error">{errors.firstName.message}</span>}
                  </div>

                  <div>
                    <label className="ed-label" htmlFor="p-lastName">
                      <span>Last Name</span>
                      <small style={{ color: 'var(--muted)' }}>Optional</small>
                    </label>
                    <input
                      id="p-lastName"
                      type="text"
                      className="ed-input"
                      placeholder="Last name"
                      {...register('lastName')}
                    />
                  </div>
                </div>

                <div>
                  <label className="ed-label" htmlFor="p-email">Email Address</label>
                  <input
                    id="p-email"
                    type="email"
                    className={`ed-input${errors.email ? ' error' : ''}`}
                    placeholder="patient@domain.com"
                    {...register('email', {
                      required: 'Email is required',
                      validate: (value) => isStrictValidEmail(value) || 'Please enter a valid email',
                    })}
                  />
                  {errors.email && <span className="ed-error">{errors.email.message}</span>}
                </div>

                <div>
                  <span className="ed-label">Gender</span>
                  <div className="preg-gender-grid">
                    <label className="preg-gender-box">
                      <input type="radio" value="MALE" {...register('gender', { required: true })} />
                      <span>Male</span>
                    </label>
                    <label className="preg-gender-box">
                      <input type="radio" value="FEMALE" {...register('gender', { required: true })} />
                      <span>Female</span>
                    </label>
                  </div>
                  {errors.gender && <span className="ed-error">Gender is required</span>}
                </div>

                <div className="preg-2col">
                  <div>
                    <label className="ed-label" htmlFor="p-phone">Phone Number</label>
                    <input
                      id="p-phone"
                      type="tel"
                      className={`ed-input${errors.phone ? ' error' : ''}`}
                      placeholder="+91 98765 43210"
                      {...register('phone', {
                        required: 'Phone is required',
                        pattern: {
                          value: /^[+]?[\d\s-]{10,}$/,
                          message: 'Invalid phone number',
                        },
                      })}
                    />
                    {errors.phone && <span className="ed-error">{errors.phone.message}</span>}
                  </div>

                  <div>
                    <label className="ed-label" htmlFor="p-clinicId">
                      <span>Clinic ID</span>
                      <button
                        type="button"
                        onClick={generateId}
                        style={{
                          background: 'none',
                          border: 0,
                          padding: 0,
                          cursor: 'pointer',
                          color: 'var(--red)',
                          fontFamily: 'var(--mono)',
                          fontSize: '10px',
                          fontWeight: 600,
                          textDecoration: 'underline',
                        }}
                      >
                        {patientId ? 'Regenerate ↻' : 'Generate ID'}
                      </button>
                    </label>
                    <input
                      id="p-clinicId"
                      type="number"
                      className="ed-input"
                      readOnly
                      placeholder="Click Generate ID"
                      {...register('clinicId', {
                        required: 'Patient ID is required',
                        valueAsNumber: true,
                        min: { value: 1, message: 'Invalid ID' },
                      })}
                    />
                    {errors.clinicId && <span className="ed-error">{errors.clinicId.message}</span>}
                  </div>
                </div>

                <div className="preg-2col">
                  <div>
                    <label className="ed-label" htmlFor="p-birthDate">Birth Date</label>
                    <input
                      id="p-birthDate"
                      type="date"
                      className={`ed-input${errors.birthDate ? ' error' : ''}`}
                      {...register('birthDate', { required: 'Birth date is required' })}
                    />
                    {errors.birthDate && <span className="ed-error">{errors.birthDate.message}</span>}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: '12px' }}>
                    <span style={{ fontFamily: 'var(--mono)', fontSize: '11px', color: 'var(--muted)' }}>
                      {watchedFields.birthDate
                        ? `CALCULATED AGE: ${calculateAge(watchedFields.birthDate)} YEARS`
                        : 'SELECT BIRTH DATE TO COMPUTE AGE'}
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  className="ed-btn"
                  disabled={loading || !isValid || !patientId}
                  style={{ width: '100%', marginTop: '8px' }}
                >
                  <span>{loading ? 'Registering Patient…' : 'Register Patient'}</span>
                  <span aria-hidden="true">↗</span>
                </button>
              </form>
            </>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <p className="section-number" style={{ color: 'var(--green)', margin: 0 }}>
                <span className="live-dot" aria-hidden="true" />
                Registration confirmed
              </p>
              <h2
                style={{
                  margin: 0,
                  fontSize: 'clamp(34px, 4vw, 52px)',
                  fontWeight: 560,
                  letterSpacing: '-0.05em',
                }}
              >
                {registeredPatient.firstName} {registeredPatient.lastName || ''}
              </h2>

              <div
                style={{
                  borderTop: '1px solid var(--line)',
                  borderBottom: '1px solid var(--line)',
                  padding: '20px 0',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: '16px',
                  fontFamily: 'var(--mono)',
                  fontSize: '11px',
                }}
              >
                <div>
                  <span style={{ display: 'block', color: 'var(--muted)', fontSize: '9px' }}>CLINIC ID</span>
                  <strong style={{ fontSize: '18px' }}>#{registeredPatient.clinicId}</strong>
                </div>
                <div>
                  <span style={{ display: 'block', color: 'var(--muted)', fontSize: '9px' }}>GENDER</span>
                  <strong style={{ fontSize: '18px' }}>{registeredPatient.gender}</strong>
                </div>
                <div>
                  <span style={{ display: 'block', color: 'var(--muted)', fontSize: '9px' }}>PHONE</span>
                  <strong style={{ fontSize: '15px' }}>{registeredPatient.phone || 'N/A'}</strong>
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                <button type="button" className="ed-btn" onClick={downloadRegistrationPDF}>
                  <span>Download Receipt PDF</span>
                  <span aria-hidden="true">↓</span>
                </button>
                <button
                  type="button"
                  className="ed-btn ed-btn--ghost"
                  onClick={() =>
                    navigate('/ImageUpload', { state: { clinicId: registeredPatient.clinicId }, replace: true })
                  }
                >
                  <span>Proceed to Upload X-Ray</span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default PatientRegister;
