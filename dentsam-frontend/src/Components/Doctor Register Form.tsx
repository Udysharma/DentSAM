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

const ASC_SEQ = '01234567890123456789';
const DESC_SEQ = '98765432109876543210';

function normalizeIndianDigits(raw: string): string {
  let d = raw.replace(/\D/g, '');
  if (d.length > 10 && d.startsWith('91')) d = d.slice(2);
  else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return d.slice(0, 10);
}

function validateIndianPhone(val?: string): string | true {
  if (!val) return true;
  const digits = val.replace(/\D/g, '');
  if (!digits) return true;
  if (digits.length !== 10) return 'Enter 10 digits after +91';
  if (!/^[6-9]/.test(digits)) return 'Must start with 6, 7, 8, or 9';
  if (/(.)\1{6,}/.test(digits) || new Set(digits).size <= 2) {
    return 'Enter a genuine number (too many repeated digits)';
  }
  for (let i = 0; i <= digits.length - 7; i++) {
    const chunk = digits.slice(i, i + 7);
    if (ASC_SEQ.includes(chunk) || DESC_SEQ.includes(chunk)) {
      return 'Sequential numbers (e.g. 9876543210) are not allowed';
    }
  }
  return true;
}

function DoctorRegister({ setEmail }: DoctorRegisterProps) {
  const baseURL = apiUrl('/api/auth/signup');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    setValue,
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
  const phoneDigits = (watchedFields.clinicPhone || '').replace(/\D/g, '');
  const isPhoneValid = phoneDigits.length === 10 && validateIndianPhone(phoneDigits) === true;

  async function onSubmit(data: FormData) {
    setLoading(true);
    const cleanPhone = (data.clinicPhone || '').replace(/\D/g, '');
    const payload = {
      ...data,
      clinicPhone: cleanPhone ? `+91 ${cleanPhone}` : undefined,
      clinicAddress: data.clinicAddress?.trim() || undefined,
    };
    try {
      await axios.post(baseURL, payload);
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
        .reg-phone-wrap {
          display: flex;
          align-items: center;
          border-radius: 14px;
          background: rgba(255, 255, 255, 0.08);
          border: 1px solid var(--glass-border);
          backdrop-filter: blur(10px);
          transition: border-color 180ms ease, box-shadow 180ms ease;
          overflow: hidden;
        }
        :root:not([data-theme='dark']) .reg-phone-wrap {
          background: rgba(255, 255, 255, 0.65);
          border-color: var(--line);
        }
        .reg-phone-wrap:focus-within {
          border-color: var(--ice);
          box-shadow: 0 0 0 3px rgba(127, 184, 234, 0.18);
        }
        .reg-phone-wrap.error {
          border-color: rgba(248, 113, 113, 0.85);
        }
        .reg-phone-prefix {
          flex-shrink: 0;
          padding: 12px 12px 12px 14px;
          border-right: 1px solid var(--line-soft);
          font-family: var(--mono);
          font-size: 13px;
          font-weight: 700;
          letter-spacing: 0.06em;
          color: var(--ice);
          user-select: none;
        }
        :root:not([data-theme='dark']) .reg-phone-prefix {
          color: var(--ice-strong);
        }
        .reg-phone-input {
          flex: 1;
          min-width: 0;
          border: 0 !important;
          border-radius: 0 !important;
          background: transparent !important;
          box-shadow: none !important;
          backdrop-filter: none !important;
          padding: 12px 14px !important;
        }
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
                  <small style={{ color: isPhoneValid ? 'var(--green)' : 'var(--muted)' }}>
                    {isPhoneValid ? 'Valid +91' : 'Optional'}
                  </small>
                </label>
                <div className={`reg-phone-wrap${errors.clinicPhone ? ' error' : ''}`}>
                  <span className="reg-phone-prefix" aria-hidden="true">+91</span>
                  <input
                    id="clinicPhone"
                    type="tel"
                    inputMode="numeric"
                    maxLength={16}
                    autoComplete="tel-national"
                    className={`ed-input reg-phone-input${errors.clinicPhone ? ' error' : ''}`}
                    placeholder="9876543210"
                    {...register('clinicPhone', {
                      validate: validateIndianPhone,
                      onChange: (e) => {
                        const clean = normalizeIndianDigits(e.target.value);
                        if (clean !== e.target.value) {
                          e.target.value = clean;
                          setValue('clinicPhone', clean, { shouldValidate: true });
                        }
                      },
                    })}
                  />
                </div>
                {errors.clinicPhone && (
                  <span className="ed-error">{errors.clinicPhone.message}</span>
                )}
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
