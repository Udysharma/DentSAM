import { useForm } from 'react-hook-form';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { toast } from 'sonner';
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

  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm<FormData>({ mode: 'onChange' });

  const watchedFields = watch();

  const requiredFields: (keyof FormData)[] = [
    'firstName',
    'lastName',
    'email',
    'password',
    'medicalId',
    'yearsOfExperience',
  ];
  const filledCount = requiredFields.filter((field) => {
    const value = watchedFields[field];
    return value !== undefined && value !== '' && value !== null && !Number.isNaN(value);
  }).length;
  const progressPercentage = Math.round((filledCount / requiredFields.length) * 100);

  const getPasswordStrength = (pass: string) => {
    if (!pass) return { score: 0, label: '' };
    let score = 0;
    if (pass.length >= 6) score++;
    if (/[A-Z]/.test(pass)) score++;
    if (/[0-9]/.test(pass)) score++;
    if (/[^A-Za-z0-9]/.test(pass)) score++;
    const labels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
    return { score: score * 25, label: labels[score] };
  };

  const pwdVal = watchedFields.password || '';
  const pwdStrength = getPasswordStrength(pwdVal);

  async function onSubmit(data: FormData) {
    setLoading(true);
    try {
      await axios.post(baseURL, data);
      setLoading(false);
      setEmail(data.email);
      navigate('/MailVerification', { replace: true });
    } catch (err: any) {
      setLoading(false);
      toast.error(err.response?.data?.error || err.response?.data?.message || 'Registration failed. Please try again.');
    }
  }

  return (
    <div className="ed-page">
      <style>{`
        .reg-shell {
          width: var(--page);
          margin-inline: auto;
          display: grid;
          grid-template-columns: 0.85fr 1.15fr;
          border: 1px solid var(--line);
        }
        .reg-aside {
          padding: clamp(28px, 4vw, 48px);
          background: var(--paper);
          border-right: 1px solid var(--line);
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 28px;
        }
        .reg-aside h1 {
          margin: 0 0 16px;
          font-size: clamp(38px, 4.8vw, 68px);
          font-weight: 560;
          letter-spacing: -0.06em;
          line-height: 0.9;
        }
        .reg-image-box {
          border: 1px solid var(--line);
          background: var(--bone);
          padding: 18px;
        }
        .reg-image-box img {
          width: 100%;
          max-height: 260px;
          object-fit: contain;
        }
        .reg-form-panel {
          padding: clamp(28px, 4vw, 52px);
          background: var(--bone);
        }
        .reg-grid-2 {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 24px;
        }
        .reg-progress-track {
          width: 100%;
          height: 3px;
          background: var(--line);
          margin: 10px 0 28px;
        }
        .reg-progress-fill {
          height: 100%;
          background: var(--red);
          transition: width 250ms var(--ease);
        }
        .pwd-bars {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 4px;
          margin-top: 8px;
        }
        .pwd-bar {
          height: 3px;
          background: var(--line);
        }
        .pwd-bar.active { background: var(--ink); }
        .pwd-bar.strong { background: var(--green); }
        @media (max-width: 960px) {
          .reg-shell { grid-template-columns: 1fr; }
          .reg-aside { border-right: 0; border-bottom: 1px solid var(--line); }
        }
        @media (max-width: 620px) {
          .reg-grid-2 { grid-template-columns: 1fr; }
        }
      `}</style>

      <div className="reg-shell">
        <aside className="reg-aside">
          <div>
            <p className="section-number">01 / Clinic onboarding</p>
            <h1>
              Create
              <br />
              Doctor
              <br />
              Account.
            </h1>
            <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: '15px', lineHeight: 1.55 }}>
              Register your medical credentials to receive OTP verification and unlock DentSAM’s
              OPG diagnostics and patient management suite.
            </p>
          </div>

          <div className="reg-image-box">
            <img src={registerImage} alt="Dental clinic onboarding illustration" />
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              borderTop: '1px solid var(--line)',
              paddingTop: '18px',
              gap: '16px',
              fontFamily: 'var(--mono)',
              fontSize: '10px',
              textTransform: 'uppercase',
            }}
          >
            <div>
              <strong style={{ display: 'block', fontSize: '24px', fontFamily: 'var(--sans)', letterSpacing: '-0.04em' }}>
                0.3s
              </strong>
              Inference speed
            </div>
            <div>
              <strong style={{ display: 'block', fontSize: '24px', fontFamily: 'var(--sans)', letterSpacing: '-0.04em' }}>
                OTP
              </strong>
              Email verification
            </div>
          </div>
        </aside>

        <div className="reg-form-panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span className="section-number" style={{ margin: 0 }}>
              Profile completion
            </span>
            <span style={{ fontFamily: 'var(--mono)', fontSize: '11px', fontWeight: 600 }}>
              {progressPercentage}%
            </span>
          </div>
          <div className="reg-progress-track">
            <div className="reg-progress-fill" style={{ width: `${progressPercentage}%` }} />
          </div>

          <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: '22px' }} noValidate>
            <div className="reg-grid-2">
              <div>
                <label className="ed-label" htmlFor="firstName">First Name</label>
                <input
                  id="firstName"
                  type="text"
                  className={`ed-input${errors.firstName ? ' error' : ''}`}
                  placeholder="First name"
                  {...register('firstName', { required: 'Required' })}
                />
                {errors.firstName && <span className="ed-error">{errors.firstName.message}</span>}
              </div>

              <div>
                <label className="ed-label" htmlFor="lastName">Last Name</label>
                <input
                  id="lastName"
                  type="text"
                  className={`ed-input${errors.lastName ? ' error' : ''}`}
                  placeholder="Last name"
                  {...register('lastName', { required: 'Required' })}
                />
                {errors.lastName && <span className="ed-error">{errors.lastName.message}</span>}
              </div>
            </div>

            <div>
              <label className="ed-label" htmlFor="email">Email Address</label>
              <input
                id="email"
                type="email"
                className={`ed-input${errors.email ? ' error' : ''}`}
                placeholder="doctor@clinic.com"
                {...register('email', {
                  required: 'Required',
                  pattern: {
                    value: /^[^@ ]+@[^@ ]+\.[^@ .]{2,}$/,
                    message: 'Invalid email address',
                  },
                })}
              />
              {errors.email && <span className="ed-error">{errors.email.message}</span>}
            </div>

            <div>
              <label className="ed-label" htmlFor="password">
                <span>Password</span>
                {pwdStrength.label && <span>Strength: {pwdStrength.label}</span>}
              </label>
              <input
                id="password"
                type="password"
                className={`ed-input${errors.password ? ' error' : ''}`}
                placeholder="Minimum 6 characters"
                {...register('password', {
                  required: 'Required',
                  minLength: { value: 6, message: 'Min 6 characters' },
                })}
              />
              {pwdVal && (
                <div className="pwd-bars">
                  {[25, 50, 75, 100].map((threshold) => (
                    <div
                      key={threshold}
                      className={`pwd-bar${pwdStrength.score >= threshold ? (pwdStrength.score === 100 ? ' strong' : ' active') : ''}`}
                    />
                  ))}
                </div>
              )}
              {errors.password && <span className="ed-error">{errors.password.message}</span>}
            </div>

            <div className="reg-grid-2">
              <div>
                <label className="ed-label" htmlFor="medicalId">Medical License ID</label>
                <input
                  id="medicalId"
                  type="text"
                  className={`ed-input${errors.medicalId ? ' error' : ''}`}
                  placeholder="DENT-849201"
                  {...register('medicalId', { required: 'Required' })}
                />
                {errors.medicalId && <span className="ed-error">{errors.medicalId.message}</span>}
              </div>

              <div>
                <label className="ed-label" htmlFor="yearsOfExperience">Experience (Years)</label>
                <input
                  id="yearsOfExperience"
                  type="number"
                  className={`ed-input${errors.yearsOfExperience ? ' error' : ''}`}
                  placeholder="5"
                  {...register('yearsOfExperience', {
                    required: 'Required',
                    valueAsNumber: true,
                    min: { value: 0, message: 'Invalid' },
                  })}
                />
                {errors.yearsOfExperience && (
                  <span className="ed-error">{errors.yearsOfExperience.message}</span>
                )}
              </div>
            </div>

            <div className="reg-grid-2">
              <div>
                <label className="ed-label" htmlFor="clinicPhone">
                  <span>Clinic Phone</span>
                  <small style={{ color: 'var(--muted)' }}>Optional</small>
                </label>
                <input
                  id="clinicPhone"
                  type="tel"
                  className="ed-input"
                  placeholder="+91 98765 43210"
                  {...register('clinicPhone')}
                />
              </div>

              <div>
                <label className="ed-label" htmlFor="clinicAddress">
                  <span>Clinic Address</span>
                  <small style={{ color: 'var(--muted)' }}>Optional</small>
                </label>
                <input
                  id="clinicAddress"
                  type="text"
                  className="ed-input"
                  placeholder="Clinic street & city"
                  {...register('clinicAddress')}
                />
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '16px',
                flexWrap: 'wrap',
                marginTop: '8px',
              }}
            >
              <button type="submit" className="ed-btn" disabled={loading}>
                <span>{loading ? 'Creating Account…' : 'Create Account'}</span>
                <span aria-hidden="true">↗</span>
              </button>

              <Link
                to="/Login"
                style={{ fontFamily: 'var(--mono)', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.06em' }}
              >
                Already registered? Sign In →
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default DoctorRegister;
