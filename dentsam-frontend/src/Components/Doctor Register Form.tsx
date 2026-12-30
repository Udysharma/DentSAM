import { useForm } from 'react-hook-form';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { toast } from 'sonner';
import { apiUrl } from '../config/api';
import AuthSplitShell from './AuthSplitShell';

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
  const [showPassword, setShowPassword] = useState(false);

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
      toast.error(
        err.response?.data?.error || err.response?.data?.message || 'Registration failed. Please try again.'
      );
    }
  }

  return (
    <AuthSplitShell
      mode="register"
      title="Create your clinic account"
      switchPrompt="Already have an account?"
      switchLabel="Log In"
      switchTo="/Login"
      showcaseTitle={
        <>
          Set up your AI dental
          <br />
          workspace in seconds
        </>
      }
      showcaseBody="Verify your medical credentials via email OTP to unlock panoramic OPG detection, patient directories, and INR treatment quotations."
    >
      <div className="auth-split-progress">
        <div className="auth-split-progress__meta">
          <span>Profile completion</span>
          <strong>{progressPercentage}%</strong>
        </div>
        <div className="auth-split-progress__track">
          <div className="auth-split-progress__fill" style={{ width: `${progressPercentage}%` }} />
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="auth-split-form auth-split-form--compact" noValidate>
        <div className="auth-split-grid-2">
          <div className="auth-split-field">
            <label htmlFor="firstName">First Name</label>
            <input
              id="firstName"
              type="text"
              autoComplete="given-name"
              className={`auth-split-input${errors.firstName ? ' error' : ''}`}
              placeholder="First name"
              {...register('firstName', { required: 'Required' })}
            />
            {errors.firstName && <span className="ed-error">{errors.firstName.message}</span>}
          </div>

          <div className="auth-split-field">
            <label htmlFor="lastName">Last Name</label>
            <input
              id="lastName"
              type="text"
              autoComplete="family-name"
              className={`auth-split-input${errors.lastName ? ' error' : ''}`}
              placeholder="Last name"
              {...register('lastName', { required: 'Required' })}
            />
            {errors.lastName && <span className="ed-error">{errors.lastName.message}</span>}
          </div>
        </div>

        <div className="auth-split-field">
          <label htmlFor="email">Email Address</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            className={`auth-split-input${errors.email ? ' error' : ''}`}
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

        <div className="auth-split-field">
          <label htmlFor="password">
            <span>Password</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '12px' }}>
              {pwdStrength.label && <span className="auth-split-muted">{pwdStrength.label}</span>}
              <button
                type="button"
                className="auth-split-inline-btn"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </span>
          </label>
          <input
            id="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            className={`auth-split-input${errors.password ? ' error' : ''}`}
            placeholder="Minimum 6 characters"
            {...register('password', {
              required: 'Required',
              minLength: { value: 6, message: 'Min 6 characters' },
            })}
          />
          {pwdVal && (
            <div className="auth-split-pwd-bars">
              {[25, 50, 75, 100].map((threshold) => (
                <div
                  key={threshold}
                  className={`auth-split-pwd-bar${
                    pwdStrength.score >= threshold ? (pwdStrength.score === 100 ? ' strong' : ' active') : ''
                  }`}
                />
              ))}
            </div>
          )}
          {errors.password && <span className="ed-error">{errors.password.message}</span>}
        </div>

        <div className="auth-split-grid-2">
          <div className="auth-split-field">
            <label htmlFor="medicalId">Medical License ID</label>
            <input
              id="medicalId"
              type="text"
              className={`auth-split-input${errors.medicalId ? ' error' : ''}`}
              placeholder="DENT-849201"
              {...register('medicalId', { required: 'Required' })}
            />
            {errors.medicalId && <span className="ed-error">{errors.medicalId.message}</span>}
          </div>

          <div className="auth-split-field">
            <label htmlFor="yearsOfExperience">Experience (Years)</label>
            <input
              id="yearsOfExperience"
              type="number"
              className={`auth-split-input${errors.yearsOfExperience ? ' error' : ''}`}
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

        <div className="auth-split-grid-2">
          <div className="auth-split-field">
            <label htmlFor="clinicPhone">
              <span>Clinic Phone</span>
              <span className={isPhoneValid ? 'auth-split-ok' : 'auth-split-muted'}>
                {isPhoneValid ? 'Valid +91' : 'Optional'}
              </span>
            </label>
            <div className={`auth-split-phone${errors.clinicPhone ? ' error' : ''}`}>
              <span className="auth-split-phone__prefix" aria-hidden="true">+91</span>
              <input
                id="clinicPhone"
                type="tel"
                inputMode="numeric"
                maxLength={16}
                autoComplete="tel-national"
                className="auth-split-input auth-split-phone__input"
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

          <div className="auth-split-field">
            <label htmlFor="clinicAddress">
              <span>Clinic Address</span>
              <span className="auth-split-muted">Optional</span>
            </label>
            <input
              id="clinicAddress"
              type="text"
              autoComplete="street-address"
              className="auth-split-input"
              placeholder="Street & city"
              {...register('clinicAddress')}
            />
          </div>
        </div>

        <button type="submit" className="auth-split-submit" disabled={loading}>
          <span>{loading ? 'Creating Account…' : 'Create Account'}</span>
          <span aria-hidden="true">↗</span>
        </button>
      </form>
    </AuthSplitShell>
  );
}

export default DoctorRegister;
