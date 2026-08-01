import { useForm } from 'react-hook-form';
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from 'react';
import registerImage from '../assets/Register.png';
import { apiUrl } from '../config/api';

interface FormData {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  medicalId: string;
  yearsOfExperience: number;
  clinicPhone?: string;
  clinicAddress?: string;
}

interface DoctorRegisterProps {
  setEmail: (email: string) => void;
}

function DoctorRegister({ setEmail }: DoctorRegisterProps) {
  const baseURL = apiUrl('/api/auth/signup');
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [shake, setShake] = useState(false);

  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors },
    watch
  } = useForm<FormData>({ mode: 'onChange' });

  const watchedFields = watch();

  useEffect(() => {
    setMounted(true);
  }, []);

  const requiredFields: (keyof FormData)[] = ['firstName', 'lastName', 'email', 'password', 'medicalId', 'yearsOfExperience'];
  const filledCount = requiredFields.filter(field => {
    const value = watchedFields[field];
    return value !== undefined && value !== '' && value !== null && !Number.isNaN(value);
  }).length;
  const progressPercentage = Math.round((filledCount / requiredFields.length) * 100);

  // Password strength logic
  const getPasswordStrength = (pass: string) => {
    if (!pass) return { score: 0, label: '', css: '' };
    let score = 0;
    if (pass.length >= 6) score++;
    if (/[A-Z]/.test(pass)) score++;
    if (/[0-9]/.test(pass)) score++;
    if (/[^A-Za-z0-9]/.test(pass)) score++;

    switch (score) {
      case 1: return { score: 25, label: 'Weak', css: 'active-weak weak' };
      case 2: return { score: 50, label: 'Fair', css: 'active-fair fair' };
      case 3: return { score: 75, label: 'Good', css: 'active-good good' };
      case 4: return { score: 100, label: 'Strong', css: 'active-strong strong' };
      default: return { score: 0, label: '', css: '' };
    }
  };

  const pwdVal = watchedFields.password || '';
  const pwdStrength = getPasswordStrength(pwdVal);

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 500);
  };

  async function onSubmit(data: FormData) {
    setLoading(true);
    try {
      const res = await axios.post(baseURL, data);
      setLoading(false);
      setEmail(data.email);
      if (res.data?.otpCode) {
        alert(`Registration successful! Your verification OTP is: ${res.data.otpCode}`);
      }
      navigate("/MailVerification", { replace: true });
    } catch (err: any) {
      setLoading(false);
      triggerShake();
      alert(err.response?.data?.error || err.response?.data?.message || "Registration failed. Please try again.");
    }
  }

  const isFieldValid = (fieldName: keyof FormData) => {
    const value = watchedFields[fieldName];
    if (!value) return false;
    if (fieldName === 'email') return /^[^@ ]+@[^@ ]+\.[^@ .]{2,}$/.test(value as string);
    if (fieldName === 'password') return (value as string).length >= 6;
    return true;
  };

  return (
    <div className={`register-container ${mounted ? 'mounted' : ''}`}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Inter:wght@700;800&display=swap');

        .register-container {
          min-height: calc(100dvh - var(--navbar-h));
          background: var(--app-bg);
          font-family: 'Inter', sans-serif;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: clamp(1.25rem, 3vw, 2.5rem) clamp(1rem, 3vw, 1.5rem);
          position: relative;
          overflow: hidden;
          transition: background 0.3s;
        }

        .register-container::before {
          content: '';
          position: fixed; inset: 0;
          background: 
            radial-gradient(circle at 20% 50%, var(--app-accent-glow) 0%, transparent 45%),
            radial-gradient(circle at 80% 20%, rgba(99, 102, 241, 0.07) 0%, transparent 45%);
          pointer-events: none;
        }

        .orb {
          position: absolute;
          border-radius: 50%;
          filter: blur(60px);
          animation: float 15s ease-in-out infinite;
          pointer-events: none;
        }

        .orb-1 {
          width: 400px; height: 400px;
          background: radial-gradient(circle, var(--app-accent-glow) 0%, transparent 70%);
          top: -100px; right: -100px;
        }
        .orb-2 {
          width: 300px; height: 300px;
          background: radial-gradient(circle, rgba(99, 102, 241, 0.08) 0%, transparent 70%);
          bottom: -80px; left: -80px;
          animation-delay: -7s;
        }
        .orb-3 {
          width: 200px; height: 200px;
          background: radial-gradient(circle, rgba(16, 185, 129, 0.06) 0%, transparent 70%);
          top: 50%; left: 20%;
          animation-delay: -3s;
        }

        @keyframes float {
          0%, 100% { transform: translate(0, 0) scale(1); }
          33% { transform: translate(20px, -20px) scale(1.05); }
          66% { transform: translate(-15px, 15px) scale(0.95); }
        }

        .register-wrapper {
          max-width: 1100px;
          width: 100%;
          display: grid;
          grid-template-columns: 1fr 1.2fr;
          gap: 60px;
          align-items: center;
          position: relative;
          z-index: 1;
        }

        @media (max-width: 1024px) {
          .register-wrapper {
            grid-template-columns: 1fr;
            max-width: 520px;
          }
          .image-section { display: none; }
        }

        .image-section {
          opacity: 0;
          transform: translateX(-40px);
          transition: all 0.9s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .mounted .image-section {
          opacity: 1;
          transform: translateX(0);
        }

        .image-card {
          position: relative;
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 28px;
          padding: 40px;
          backdrop-filter: blur(20px);
          overflow: hidden;
        }

        .image-card::before {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(135deg, rgba(14, 165, 233, 0.05) 0%, transparent 100%);
          border-radius: 28px;
        }

        .image-card img {
          width: 100%;
          border-radius: 16px;
          filter: drop-shadow(0 20px 40px rgba(0, 0, 0, 0.3));
        }

        .image-stats {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
          margin-top: 24px;
        }

        .stat-card {
          background: var(--app-surface-2);
          border: 1px solid var(--app-border);
          border-radius: 16px;
          padding: 16px;
          text-align: center;
          transition: all 0.3s ease;
        }
        .stat-card:hover {
          border-color: var(--app-accent-glow);
          transform: translateY(-2px);
        }

        .stat-value {
          font-size: 1.5rem; font-weight: 700;
          background: var(--app-gradient-brand);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        .stat-label {
          font-size: 0.75rem;
          color: var(--app-muted);
          margin-top: 4px;
        }

        .form-section {
          opacity: 0;
          transform: translateY(30px);
          transition: all 0.9s cubic-bezier(0.16, 1, 0.3, 1) 0.15s;
        }
        .mounted .form-section { opacity: 1; transform: translateY(0); }

        .form-card {
          background: var(--app-surface);
          backdrop-filter: blur(24px);
          -webkit-backdrop-filter: blur(24px);
          border-radius: 1.75rem;
          padding: clamp(1.75rem, 4vw, 2.75rem);
          border: 1px solid var(--app-border);
          box-shadow: var(--app-shadow-lg);
          position: relative; overflow: hidden;
        }
        .form-card::before {
          content: '';
          position: absolute; top: 0; left: 0; right: 0; height: 3px;
          background: var(--app-gradient-brand);
          border-radius: 1.75rem 1.75rem 0 0;
        }

        @media (max-width: 640px) {
          .form-card { padding: 1.5rem 1.25rem; border-radius: 1.25rem; }
        }

        .form-header { text-align: center; margin-bottom: 1.75rem; }

        .badge {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 6px 16px;
          background: var(--app-accent-glow);
          border: 1px solid var(--app-border-glow);
          color: var(--app-accent);
          font-size: 0.68rem; font-weight: 600;
          text-transform: uppercase; letter-spacing: 0.1em;
          border-radius: 999px; margin-bottom: 1rem;
          font-family: monospace;
        }

        .form-header h2 {
          font-family: 'Inter', sans-serif;
          font-size: clamp(1.5rem, 3vw, 2rem); font-weight: 800;
          color: var(--app-text); margin-bottom: 0.5rem; letter-spacing: -0.025em;
        }
        .form-subtitle { font-size: 0.88rem; color: var(--app-muted); }

        .progress-container {
          margin-bottom: 1.5rem;
          background: var(--app-surface-2);
          border: 1px solid var(--app-border);
          border-radius: 1rem; padding: 1rem 1.25rem;
        }
        .progress-label {
          display: flex; justify-content: space-between; align-items: center;
          font-size: 0.78rem; color: var(--app-muted);
          margin-bottom: 10px; font-weight: 500;
        }
        .progress-percentage {
          font-size: 0.9rem; font-weight: 700; color: var(--app-accent);
        }
        .progress-track {
          height: 6px; background: var(--app-border);
          border-radius: 3px; overflow: hidden;
        }
        .progress-fill {
          height: 100%;
          background: var(--app-gradient-brand);
          border-radius: 3px;
          transition: width 0.4s cubic-bezier(0.16, 1, 0.3, 1);
          position: relative;
          min-width: ${progressPercentage > 0 ? '8px' : '0px'};
        }
        .progress-fill::after {
          content: '';
          position: absolute; top: 0; left: -100%;
          width: 100%; height: 100%;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.35), transparent);
          animation: shimmer 2s infinite;
        }
        @keyframes shimmer { 100% { left: 100%; } }
        .progress-steps {
          display: flex; justify-content: space-between; margin-top: 8px;
        }
        .progress-step { font-size: 0.62rem; color: var(--app-muted); opacity: 0.7; }

        .doctor-form {
          display: flex;
          flex-direction: column;
          gap: 18px;
        }

        .form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 14px;
        }

        @media (max-width: 480px) {
          .form-row { grid-template-columns: 1fr; }
        }

        .form-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .form-group { display: flex; flex-direction: column; gap: 6px; }

        .error-text {
          font-size: 0.75rem; color: var(--app-danger);
          display: flex; align-items: center; gap: 3px; margin-top: 2px;
        }
        .hint-text { font-size: 0.72rem; color: var(--app-muted); margin-top: 2px; }

        .submit-section { margin-top: 4px; }

        .submit-button {
          width: 100%; padding: 0.9rem 1.75rem;
          background: var(--app-gradient-brand);
          color: white; border: none; border-radius: 0.75rem;
          font-size: 0.95rem; font-weight: 700; font-family: 'Inter', sans-serif;
          cursor: pointer;
          transition: transform 0.2s ease, box-shadow 0.2s ease, filter 0.2s ease;
          box-shadow: 0 4px 20px var(--app-accent-glow);
          position: relative; overflow: hidden;
          letter-spacing: 0.03em;
        }
        .submit-button::before {
          content: '';
          position: absolute; top: 0; left: -100%;
          width: 100%; height: 100%;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.15), transparent);
          transition: left 0.5s ease;
        }
        .submit-button:hover::before { left: 100%; }
        .submit-button:hover:not(:disabled) {
          filter: brightness(1.1);
          transform: translateY(-2px);
          box-shadow: 0 10px 32px var(--app-accent-glow);
        }
        .submit-button:active:not(:disabled) { transform: translateY(0); }
        .submit-button:disabled { opacity: 0.5; cursor: not-allowed; }

        .form-footer { margin-top: 20px; text-align: center; }
        .login-link { font-size: 0.875rem; color: var(--app-muted); }
        .login-link a {
          color: var(--app-accent); text-decoration: none;
          font-weight: 600; transition: opacity 0.2s;
        }
        .login-link a:hover { opacity: 0.75; }

        .loading-overlay {
          position: fixed; inset: 0;
          background: var(--app-overlay);
          backdrop-filter: blur(10px);
          display: flex; flex-direction: column;
          align-items: center; justify-content: center;
          z-index: 9999; gap: 16px;
        }
        .spinner {
          width: 48px; height: 48px;
          border: 3px solid var(--app-border);
          border-top-color: var(--app-accent);
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }
        @keyframes spin { to { transform: rotate(360deg); } }

        .loading-text {
          color: var(--text);
          font-size: 1rem;
          font-weight: 500;
        }
      `}</style>

      {/* Animated Orbs */}
      <div className="orb orb-1" />
      <div className="orb orb-2" />
      <div className="orb orb-3" />

      <div className="register-wrapper">
        {/* Left Image Section */}
        <div className="image-section">
          <div className="image-card">
            <img src={registerImage} alt="Doctor Registration" />
            <div className="image-stats">
              <div className="stat-card">
                <div className="stat-value">500+</div>
                <div className="stat-label">Doctors</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">10K+</div>
                <div className="stat-label">Patients</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">98%</div>
                <div className="stat-label">Accuracy</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">24/7</div>
                <div className="stat-label">Support</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Form Section */}
        <div className="form-section">
          <div className={`form-card ${shake ? 'shake' : ''}`}>
            <div className="form-header">
              <div className="badge">◆ Medical Professional</div>
              <h2>Create Account</h2>
              <p className="form-subtitle">Join dental diagnostic platform</p>
            </div>

            <div className="progress-container">
              <div className="progress-label">
                <span>Profile Completion</span>
                <span className="progress-percentage">{progressPercentage}%</span>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${progressPercentage}%` }} />
              </div>
              <div className="progress-steps">
                <span className="progress-step">Basic Info</span>
                <span className="progress-step">Credentials</span>
                <span className="progress-step">Clinic Info</span>
              </div>
            </div>

            <form className="doctor-form" onSubmit={handleSubmit(onSubmit)}>
              <div className="form-row">
                <div className="form-group">
                  <div className="float-group">
                    <input
                      className={errors.firstName ? 'error' : ''}
                      type="text"
                      id="firstName"
                      placeholder=" "
                      {...register("firstName", { required: "Required" })}
                    />
                    <label htmlFor="firstName">First Name</label>
                    {isFieldValid('firstName') && (
                      <svg className="input-valid-icon visible" style={{ right: '12px' }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" width="14" height="14">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    )}
                  </div>
                  {errors.firstName && <span className="error-text">⚠ Required</span>}
                </div>

                <div className="form-group">
                  <div className="float-group">
                    <input
                      className={errors.lastName ? 'error' : ''}
                      type="text"
                      id="lastName"
                      placeholder=" "
                      {...register("lastName", { required: "Required" })}
                    />
                    <label htmlFor="lastName">Last Name</label>
                    {isFieldValid('lastName') && (
                      <svg className="input-valid-icon visible" style={{ right: '12px' }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" width="14" height="14">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    )}
                  </div>
                  {errors.lastName && <span className="error-text">⚠ Required</span>}
                </div>
              </div>

              <div className="form-group">
                <div className="float-group">
                  <input
                    className={errors.email ? 'error' : ''}
                    type="email"
                    id="email"
                    placeholder=" "
                    {...register("email", {
                      required: "Required",
                      pattern: {
                        value: /^[^@ ]+@[^@ ]+\.[^@ .]{2,}$/,
                        message: "Invalid email"
                      }
                    })}
                  />
                  <label htmlFor="email">Email Address</label>
                  {isFieldValid('email') && (
                    <svg className="input-valid-icon visible" style={{ right: '12px' }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" width="14" height="14">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </div>
                {errors.email && <span className="error-text">⚠ {errors.email.message}</span>}
              </div>

              <div className="form-group">
                <div className="float-group">
                  <input
                    className={errors.password ? 'error' : ''}
                    type="password"
                    id="password"
                    placeholder=" "
                    {...register("password", {
                      required: "Required",
                      minLength: { value: 6, message: "Min 6 characters" }
                    })}
                  />
                  <label htmlFor="password">Password</label>
                  {isFieldValid('password') && (
                    <svg className="input-valid-icon visible" style={{ right: '12px' }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" width="14" height="14">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </div>
                {pwdVal && (
                  <div style={{ marginTop: '2px' }}>
                    <div className="pwd-strength-bar">
                      <div className={`pwd-strength-seg ${pwdStrength.score >= 25 ? pwdStrength.css.split(' ')[0] : ''}`} />
                      <div className={`pwd-strength-seg ${pwdStrength.score >= 50 ? pwdStrength.css.split(' ')[0] : ''}`} />
                      <div className={`pwd-strength-seg ${pwdStrength.score >= 75 ? pwdStrength.css.split(' ')[0] : ''}`} />
                      <div className={`pwd-strength-seg ${pwdStrength.score >= 100 ? pwdStrength.css.split(' ')[0] : ''}`} />
                    </div>
                    <div className={`pwd-strength-label ${pwdStrength.css.split(' ')[1] || ''}`}>
                      Strength: {pwdStrength.label}
                    </div>
                  </div>
                )}
                {errors.password
                  ? <span className="error-text">⚠ {errors.password.message}</span>
                  : !pwdVal && <span className="hint-text">Minimum 6 characters</span>
                }
              </div>

              <div className="form-row">
                <div className="form-group">
                  <div className="float-group">
                    <input
                      className={errors.medicalId ? 'error' : ''}
                      type="text"
                      id="medicalId"
                      placeholder=" "
                      {...register("medicalId", { required: "Required" })}
                    />
                    <label htmlFor="medicalId">Medical License ID</label>
                    {isFieldValid('medicalId') && (
                      <svg className="input-valid-icon visible" style={{ right: '12px' }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" width="14" height="14">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    )}
                  </div>
                  {errors.medicalId && <span className="error-text">⚠ Required</span>}
                </div>

                <div className="form-group">
                  <div className="float-group">
                    <input
                      className={errors.yearsOfExperience ? 'error' : ''}
                      type="number"
                      id="yearsOfExperience"
                      placeholder=" "
                      {...register("yearsOfExperience", {
                        required: "Required",
                        valueAsNumber: true,
                        min: { value: 0, message: "Invalid" }
                      })}
                    />
                    <label htmlFor="yearsOfExperience">Experience (Years)</label>
                    {isFieldValid('yearsOfExperience') && (
                      <svg className="input-valid-icon visible" style={{ right: '12px' }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" width="14" height="14">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    )}
                  </div>
                  {errors.yearsOfExperience && <span className="error-text">⚠ Required</span>}
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <div className="float-group">
                    <input
                      type="tel"
                      id="clinicPhone"
                      placeholder=" "
                      {...register("clinicPhone")}
                    />
                    <label htmlFor="clinicPhone">Clinic Phone</label>
                  </div>
                </div>

                <div className="form-group">
                  <div className="float-group">
                    <input
                      type="text"
                      id="clinicAddress"
                      placeholder=" "
                      {...register("clinicAddress")}
                    />
                    <label htmlFor="clinicAddress">Clinic Address</label>
                  </div>
                </div>
              </div>

              <div className="submit-section">
                <button type="submit" className="submit-button" disabled={loading}>
                  {loading ? 'Creating Account...' : 'Create Account →'}
                </button>
              </div>

              <div className="form-footer">
                <p className="login-link">
                  Already have an account? <a href="/login">Sign In</a>
                </p>
              </div>
            </form>
          </div>
        </div>
      </div>

      {loading && (
        <div className="loading-overlay">
          <div className="spinner" />
          <div className="loading-text">Creating Your Account...</div>
        </div>
      )}
    </div>
  );
}

export default DoctorRegister;