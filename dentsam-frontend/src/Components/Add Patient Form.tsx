import { useForm } from 'react-hook-form';
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from 'react';
import jsPDF from 'jspdf';
import registerImage from '../assets/Register patient data.png';
import api from '../lib/axiosInstance';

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
  if (!EMAIL_REGEX.test(trimmed)) return false;
  return true;
}

function PatientRegister() {
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [patientId, setPatientId] = useState<number | null>(null);
  const [registeredPatient, setRegisteredPatient] = useState<PatientFormData | null>(null);
  const [shake, setShake] = useState(false);
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
    watch,
    setValue
  } = useForm<PatientFormData>({ mode: 'onChange' });

  const watchedFields = watch();

  useEffect(() => {
    setMounted(true);
  }, []);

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

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 500);
  };

  async function onSubmit(data: PatientFormData) {
    if (!patientId) {
      alert('Please generate a Patient ID first.');
      triggerShake();
      return;
    }

    setLoading(true);

    try {
      const payload = { ...data, middleName: "" };
      await api.post('/api/dentists/patients', payload);
      setLoading(false);
      setRegisteredPatient(data);
    } catch (err: any) {
      setLoading(false);
      triggerShake();
      const errMsg = err.response?.data?.message || err.response?.data?.error || 'Failed to register patient';
      if (errMsg.toLowerCase().includes('clinic') || errMsg.toLowerCase().includes('exist')) {
        generateId();
        alert('That Patient ID was already taken. A new one has been generated — please submit again.');
      } else {
        alert(errMsg);
      }
    }
  }

  const downloadRegistrationPDF = () => {
    if (!registeredPatient) return;

    const doc = new jsPDF();
    const fullName = `${registeredPatient.firstName} ${registeredPatient.lastName || ''}`.trim();

    doc.setFillColor(37, 99, 235);
    doc.rect(0, 0, 210, 32, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(20);
    doc.text('DentSAM — Patient Registration', 14, 18);
    doc.setFontSize(10);
    doc.text('Registration Confirmation Receipt', 14, 26);

    doc.setTextColor(30, 41, 59);
    doc.setFontSize(12);

    let y = 46;
    const row = (label: string, value: string) => {
      doc.setFont('helvetica', 'bold');
      doc.text(`${label}:`, 14, y);
      doc.setFont('helvetica', 'normal');
      doc.text(value || 'N/A', 70, y);
      y += 10;
    };

    row('Patient Name', fullName);
    row('Clinic ID', String(registeredPatient.clinicId));
    row('Gender', registeredPatient.gender);
    row('Birth Date', registeredPatient.birthDate ? new Date(registeredPatient.birthDate).toLocaleDateString() : 'N/A');
    row('Age', registeredPatient.birthDate ? `${calculateAge(registeredPatient.birthDate)} years` : 'N/A');
    row('Phone', registeredPatient.phone);
    row('Email', registeredPatient.email);
    row('Registered On', new Date().toLocaleString());

    doc.setDrawColor(226, 232, 240);
    doc.line(14, y, 196, y);
    y += 10;
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text('Please keep this Clinic ID for future visits and X-ray records.', 14, y);

    const safeName = fullName.replace(/[^a-z0-9]/gi, '_').toLowerCase() || 'patient';
    doc.save(`${safeName}_registration_receipt.pdf`);
  };

  const proceedToUpload = () => {
    navigate("/ImageUpload", { replace: true });
  };

  const getFieldValue = (fieldName: keyof PatientFormData) => watchedFields[fieldName];

  const isFieldValid = (fieldName: keyof PatientFormData) => {
    const value = getFieldValue(fieldName);
    if (value === undefined || value === null || value === '') return false;
    if (fieldName === 'email') {
      return isStrictValidEmail(String(value)) && !errors.email;
    }
    if (fieldName === 'phone') return /^[+]?[\d\s-]{10,}$/.test(value as string) && !errors.phone;
    return true;
  };

  const filledFieldsCount = Object.values(watchedFields).filter(Boolean).length;
  const totalRequiredFields = 6;
  const progressPercentage = Math.min(100, Math.round((filledFieldsCount / totalRequiredFields) * 100));

  return (
    <div className={`preg-container ${mounted ? 'mounted' : ''}`}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');

        .preg-container * { box-sizing: border-box; }

        .preg-container {
          min-height: 100vh;
          background: var(--app-bg);
          font-family: 'Inter', sans-serif;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 40px 20px;
          position: relative;
          overflow: hidden;
        }

        .preg-bg-blob {
          position: absolute;
          border-radius: 50%;
          filter: blur(80px);
          opacity: 0.3;
          animation: pregFloat 20s ease-in-out infinite;
        }

        .preg-bg-blob-1 {
          width: 500px;
          height: 500px;
          background: var(--app-accent-glow);
          top: -10%;
          right: -10%;
        }

        .preg-bg-blob-2 {
          width: 400px;
          height: 400px;
          background: var(--app-accent-glow);
          bottom: -10%;
          left: -10%;
          animation-delay: -10s;
        }

        @keyframes pregFloat {
          0%, 100% { transform: translate(0, 0) scale(1); }
          33% { transform: translate(30px, -30px) scale(1.1); }
          66% { transform: translate(-20px, 20px) scale(0.9); }
        }

        .preg-wrapper {
          max-width: 1200px;
          width: 100%;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 60px;
          align-items: center;
          position: relative;
          z-index: 1;
        }

        @media (max-width: 1024px) {
          .preg-wrapper { grid-template-columns: 1fr; max-width: 580px; }
          .preg-image-section { display: none; }
        }

        .preg-image-section {
          opacity: 0;
          transform: translateX(-30px);
          transition: all 0.8s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .mounted .preg-image-section { opacity: 1; transform: translateX(0); }

        .preg-image-wrapper { position: relative; }

        .preg-image-wrapper::before {
          content: '';
          position: absolute;
          inset: -20px;
          background: var(--app-accent-glow);
          border-radius: 30px;
          transform: rotate(-3deg);
          z-index: -1;
        }

        .preg-image-section img {
          width: 100%;
          max-width: 500px;
          border-radius: 20px;
          filter: drop-shadow(0 25px 50px rgba(0, 0, 0, 0.08));
        }

        .preg-form-section {
          opacity: 0;
          transform: translateY(30px);
          transition: all 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.2s;
        }

        .mounted .preg-form-section { opacity: 1; transform: translateY(0); }

        .preg-form-card {
          background: var(--app-surface-glass);
          backdrop-filter: blur(20px);
          border-radius: 24px;
          padding: 48px;
          box-shadow: 0 20px 25px -5px rgb(0 0 0 / 0.05), 0 8px 10px -6px rgb(0 0 0 / 0.05);
          border: 1px solid var(--app-border);
        }

        @media (max-width: 640px) { .preg-form-card { padding: 32px 24px; } }

        .preg-form-header { text-align: center; margin-bottom: 32px; }

        .preg-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6px 14px;
          background: linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%);
          color: #2563eb;
          font-size: 0.75rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          border-radius: 20px;
          margin-bottom: 16px;
        }

        .preg-form-header h2 { font-size: 2rem; font-weight: 700; color: var(--app-text); margin-bottom: 8px; }
        .preg-form-subtitle { font-size: 0.9375rem; color: var(--app-subtext); }
        .preg-progress-container { margin-bottom: 32px; }
        .preg-progress-label { display: flex; justify-content: space-between; font-size: 0.75rem; color: var(--app-subtext); margin-bottom: 8px; font-weight: 500; }
        .preg-progress-bar-outer { height: 8px; background: var(--app-border); border-radius: 4px; overflow: hidden; }
        .preg-progress-bar-inner { height: 100%; background: linear-gradient(90deg, #3b82f6 0%, #60a5fa 100%); transition: width 0.3s ease; position: relative; }
        .preg-progress-bar-inner::after { content: ''; position: absolute; top: 0; left: -100%; width: 100%; height: 100%; background: linear-gradient(90deg, transparent, rgba(255,255,255,0.4), transparent); animation: pregShimmer 2s infinite; }
        @keyframes pregShimmer { 100% { left: 100%; } }
        .preg-form { display: flex; flex-direction: column; gap: 20px; }
        .preg-row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
        @media (max-width: 640px) { .preg-row { grid-template-columns: 1fr; } }
        .preg-group { display: flex; flex-direction: column; gap: 6px; }
        .preg-gender-options { display: flex; gap: 16px; margin-top: 4px; }
        .preg-gender-option { flex: 1; display: flex; align-items: center; gap: 8px; padding: 12px 16px; border: 2px solid var(--app-border); border-radius: 12px; cursor: pointer; transition: all 0.2s ease; color: var(--app-text); background: var(--app-surface); }
        .preg-gender-option:hover { border-color: var(--app-accent); background: var(--app-accent-glow); }
        .preg-gender-option input[type="radio"] { width: 18px; height: 18px; cursor: pointer; }
        .preg-info-box { background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%); border: 1px solid #bfdbfe; border-radius: 12px; padding: 12px 16px; font-size: 0.875rem; color: #2563eb; display: flex; align-items: center; gap: 8px; }
        .preg-id-row { display: flex; gap: 8px; }
        .preg-generate-btn { white-space: nowrap; padding: 0 18px; border: none; border-radius: 12px; background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); color: white; font-size: 0.85rem; font-weight: 600; cursor: pointer; transition: all 0.2s ease; }
        .preg-generate-btn:hover { transform: translateY(-1px); box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3); }
        .preg-id-placeholder { width: 100%; padding: 12px 16px; border: 2px dashed var(--app-border); border-radius: 12px; font-size: 0.9375rem; color: var(--app-subtext); background: var(--app-bg); }
        .preg-submit-section { margin-top: 8px; }
        .preg-submit-button { width: 100%; padding: 14px 28px; background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); color: white; border: none; border-radius: 12px; font-size: 0.9375rem; font-weight: 600; cursor: pointer; transition: all 0.3s ease; box-shadow: 0 4px 14px rgba(59, 130, 246, 0.3); }
        .preg-submit-button:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 8px 25px rgba(59, 130, 246, 0.4); }
        .preg-submit-button:disabled { opacity: 0.6; cursor: not-allowed; }
        .preg-loading-overlay { position: fixed; inset: 0; background: rgba(255, 255, 255, 0.95); backdrop-filter: blur(10px); display: flex; align-items: center; justify-content: center; z-index: 9999; }
        .preg-spinner-ring { width: 60px; height: 60px; border: 3px solid transparent; border-top-color: #3b82f6; border-right-color: #3b82f6; border-radius: 50%; animation: pregSpin 1s linear infinite; }
        @keyframes pregSpin { to { transform: rotate(360deg); } }

        .preg-success { text-align: center; padding: 8px 0; }
        .preg-success-icon { font-size: 3rem; margin-bottom: 12px; }
        .preg-success-title { font-size: 1.75rem; font-weight: 700; color: var(--app-text); margin-bottom: 8px; }
        .preg-success-subtitle { font-size: 0.9375rem; color: var(--app-subtext); margin-bottom: 24px; }
        .preg-success-summary { background: var(--app-bg); border: 1px solid var(--app-border); border-radius: 14px; padding: 16px 20px; margin-bottom: 24px; text-align: left; }
        .preg-success-row { display: flex; justify-content: space-between; padding: 8px 0; font-size: 0.875rem; color: var(--app-subtext); border-bottom: 1px solid var(--app-border); }
        .preg-success-row:last-child { border-bottom: none; }
        .preg-success-row strong { color: var(--app-text); }
        .preg-pdf-button {
          width: 100%; padding: 14px 28px; margin-bottom: 12px;
          background: linear-gradient(135deg, #dc2626 0%, #f97316 100%); color: white;
          border: none; border-radius: 12px; font-size: 0.9375rem; font-weight: 600;
          cursor: pointer; transition: all 0.3s ease; box-shadow: 0 4px 14px rgba(220, 38, 38, 0.25);
        }
        .preg-pdf-button:hover { transform: translateY(-2px); box-shadow: 0 8px 25px rgba(220, 38, 38, 0.35); }
        .preg-continue-button {
          width: 100%; padding: 14px 28px;
          background: transparent; color: var(--app-accent); border: 2px solid var(--app-accent);
          border-radius: 12px; font-size: 0.9375rem; font-weight: 600;
          cursor: pointer; transition: all 0.2s ease;
        }
        .preg-continue-button:hover { background: var(--app-accent-glow); }
      `}</style>

      <div className="preg-bg-blob preg-bg-blob-1" />
      <div className="preg-bg-blob preg-bg-blob-2" />

      <div className="preg-wrapper">
        <div className="preg-image-section">
          <div className="preg-image-wrapper">
            <img src={registerImage} alt="Patient Registration" />
          </div>
        </div>

        <div className="preg-form-section">
          <div className={`preg-form-card ${shake ? 'shake' : ''}`}>
            {!registeredPatient ? (
              <>
                <div className="preg-form-header">
                  <div className="preg-badge">New Patient</div>
                  <h2>Patient Registration</h2>
                  <p className="preg-form-subtitle">Add a new patient to the system</p>
                </div>

                <div className="preg-progress-container">
                  <div className="preg-progress-label">
                    <span>Form Completion</span>
                    <span>{progressPercentage}%</span>
                  </div>
                  <div className="preg-progress-bar-outer">
                    <div className="preg-progress-bar-inner" style={{ width: `${progressPercentage}%` }} />
                  </div>
                </div>

                <form className="preg-form" onSubmit={handleSubmit(onSubmit)}>
                  <div className="preg-row">
                    <div className="preg-group">
                      <div className="float-group">
                        <input
                          className={errors.firstName ? 'error' : ''}
                          type="text"
                          id="firstName"
                          placeholder=" "
                          {...register("firstName", { required: "First name is required" })}
                        />
                        <label htmlFor="firstName">First Name</label>
                        {isFieldValid('firstName') && (
                          <svg className="input-valid-icon visible" style={{ right: '12px' }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" width="14" height="14">
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                        )}
                      </div>
                      {errors.firstName && <span className="preg-error-message">⚠ {errors.firstName.message}</span>}
                    </div>

                    <div className="preg-group">
                      <div className="float-group">
                        <input
                          type="text"
                          id="lastName"
                          placeholder=" "
                          {...register("lastName")}
                        />
                        <label htmlFor="lastName">Last Name (Optional)</label>
                        {isFieldValid('lastName') && (
                          <svg className="input-valid-icon visible" style={{ right: '12px' }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" width="14" height="14">
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="preg-group">
                    <div className="float-group">
                      <input
                        className={errors.email ? 'error' : ''}
                        type="email"
                        id="email"
                        placeholder=" "
                        {...register("email", {
                          required: "Email is required",
                          validate: (value) => isStrictValidEmail(value) || "Please enter a valid email"
                        })}
                      />
                      <label htmlFor="email">Email Address</label>
                      {isFieldValid('email') && (
                        <svg className="input-valid-icon visible" style={{ right: '12px' }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" width="14" height="14">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      )}
                    </div>
                    {errors.email && <span className="preg-error-message">⚠ {errors.email.message}</span>}
                  </div>

                  <div className="preg-group">
                    <label className="preg-label preg-required">Gender</label>
                    <div className="preg-gender-options">
                      <label className="preg-gender-option">
                        <input type="radio" value="MALE" {...register("gender", { required: true })} />
                        <span>Male</span>
                      </label>
                      <label className="preg-gender-option">
                        <input type="radio" value="FEMALE" {...register("gender", { required: true })} />
                        <span>Female</span>
                      </label>
                    </div>
                    {errors.gender && <span className="preg-error-message">⚠ Gender is required</span>}
                  </div>

                  <div className="preg-row">
                    <div className="preg-group">
                      <div className="float-group">
                        <input
                          className={errors.phone ? 'error' : ''}
                          type="tel"
                          id="phone"
                          placeholder=" "
                          {...register("phone", {
                            required: "Phone is required",
                            pattern: {
                              value: /^[+]?[\d\s-]{10,}$/,
                              message: "Invalid phone number"
                            }
                          })}
                        />
                        <label htmlFor="phone">Phone Number</label>
                        {isFieldValid('phone') && (
                          <svg className="input-valid-icon visible" style={{ right: '12px' }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" width="14" height="14">
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                        )}
                      </div>
                      {errors.phone && <span className="preg-error-message">⚠ {errors.phone.message}</span>}
                    </div>

                    <div className="preg-group">
                      <div className="preg-group">
                        {patientId ? (
                          <div className="preg-id-row">
                            <div className="float-group" style={{ flex: 1 }}>
                              <input
                                type="number"
                                id="clinicId"
                                placeholder=" "
                                readOnly
                                {...register("clinicId", {
                                  required: "Patient ID is required",
                                  valueAsNumber: true,
                                  min: { value: 1, message: "Invalid ID" }
                                })}
                              />
                              <label htmlFor="clinicId">Patient ID</label>
                              {isFieldValid('clinicId') && (
                                <svg className="input-valid-icon visible" style={{ right: '12px' }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" width="14" height="14">
                                  <polyline points="20 6 9 17 4 12" />
                                </svg>
                              )}
                            </div>
                            <button type="button" className="preg-generate-btn" onClick={generateId}>
                              ↻
                            </button>
                          </div>
                        ) : (
                          <div className="preg-id-row">
                            <div className="preg-id-placeholder" style={{ flex: 1 }}>Not generated yet</div>
                            <button type="button" className="preg-generate-btn" onClick={generateId}>
                              Generate
                            </button>
                          </div>
                        )}
                      </div>
                      <span className="preg-hint-text" style={{ marginTop: '2px' }}>Click Generate to create a unique Patient ID</span>
                      {errors.clinicId && <span className="preg-error-message">⚠ {errors.clinicId.message}</span>}
                    </div>
                  </div>

                  <div className="preg-group">
                    <div className="float-group">
                      <input
                        className={errors.birthDate ? 'error' : ''}
                        type="date"
                        id="birthDate"
                        placeholder=" "
                        {...register("birthDate", { required: "Birth date is required" })}
                      />
                      <label htmlFor="birthDate">Birth Date</label>
                      {isFieldValid('birthDate') && (
                        <svg className="input-valid-icon visible" style={{ right: '12px' }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" width="14" height="14">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      )}
                    </div>
                    {errors.birthDate && <span className="preg-error-message">⚠ {errors.birthDate.message}</span>}
                  </div>

                  {watchedFields.birthDate && (
                    <div className="preg-info-box">
                      ℹ️ Patient Age: {calculateAge(watchedFields.birthDate)} years
                    </div>
                  )}

                  <div className="preg-submit-section">
                    <button type="submit" className="preg-submit-button" disabled={loading || !isValid || !patientId}>
                      {loading ? 'Registering...' : 'Register Patient →'}
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <div className="preg-success">
                <div className="preg-success-icon"></div>
                <h2 className="preg-success-title">Patient Registered!</h2>
                <p className="preg-success-subtitle">
                  {registeredPatient.firstName} {registeredPatient.lastName || ''} has been added successfully.
                </p>

                <div className="preg-success-summary">
                  <div className="preg-success-row">
                    <span>Clinic ID</span>
                    <strong>{registeredPatient.clinicId}</strong>
                  </div>
                  <div className="preg-success-row">
                    <span>Gender</span>
                    <strong>{registeredPatient.gender}</strong>
                  </div>
                  <div className="preg-success-row">
                    <span>Phone</span>
                    <strong>{registeredPatient.phone || 'N/A'}</strong>
                  </div>
                </div>

                <button className="preg-pdf-button" onClick={downloadRegistrationPDF}>
                  📄 Download Registration PDF
                </button>
                <button className="preg-continue-button" onClick={proceedToUpload}>
                  Continue to Upload X-Ray →
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {loading && (
        <div className="preg-loading-overlay">
          <div className="preg-spinner-ring" />
        </div>
      )}
    </div>
  );
}

export default PatientRegister;
