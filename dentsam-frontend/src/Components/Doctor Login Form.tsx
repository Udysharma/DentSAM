import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiUrl } from '../config/api';

interface LoginFormProps {
  setEmail: (email: string) => void;
}

interface FormErrors {
  email?: string;
  password?: string;
}

const DoctorLogin: React.FC<LoginFormProps> = ({ setEmail }) => {
  const [email, setEmailState] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [infoToast, setInfoToast] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!infoToast) return;
    const t = setTimeout(() => setInfoToast(null), 3000);
    return () => clearTimeout(t);
  }, [infoToast]);

  const validateEmail = (val: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};
    if (!email) newErrors.email = 'Email is required';
    else if (!validateEmail(email)) newErrors.email = 'Please enter a valid email';

    if (!password) newErrors.password = 'Password is required';
    else if (password.length < 6) newErrors.password = 'Password must be at least 6 characters';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validateForm()) return;
    setIsLoading(true);
    setErrors({});
    try {
      const response = await fetch(apiUrl('/api/auth/signin'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Login failed');
      }
      if (data.token) {
        localStorage.setItem('token', data.token);
        sessionStorage.setItem('token', data.token);
      }
      setEmail(email);
      navigate('/MainFunctions');
    } catch (error: any) {
      setErrors({
        email: error.message || 'Invalid email or password.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSocialLogin = (provider: 'google' | 'facebook' | 'apple') => {
    if (provider === 'google') {
      window.location.href = apiUrl('/api/auth/google');
    } else {
      setInfoToast(`${provider.charAt(0).toUpperCase() + provider.slice(1)} login is coming soon.`);
    }
  };

  return (
    <div className="ed-page">
      {infoToast && (
        <div
          className="ed-alert"
          style={{
            position: 'fixed',
            top: '96px',
            right: '24px',
            zIndex: 9999,
            background: 'var(--ink)',
            color: 'var(--bone)',
          }}
        >
          {infoToast}
        </div>
      )}

      <div className="auth-open-shell">
        <div className="auth-open-intro">
          <div>
            <p className="section-number" style={{ marginBottom: '14px' }}>
              01 / Clinician Access
            </p>
            <h1>
              Doctor
              <br />
              Sign In.
            </h1>
          </div>

          <p className="auth-open-lead">
            Open your panoramic OPG workspace for AI lesion segmentation, longitudinal scan comparisons,
            and patient cost quotations.
          </p>

          <ul className="auth-open-specs">
            <li>
              <span>Detection Pipeline</span>
              <strong>YOLO11 + MobileSAM</strong>
            </li>
            <li>
              <span>Pathology Scope</span>
              <strong>6 Classes · 0.3s Avg</strong>
            </li>
            <li>
              <span>Clinic Archive</span>
              <strong>Encrypted Records &amp; PDFs</strong>
            </li>
          </ul>
        </div>

        <div className="auth-open-form">
          <div style={{ marginBottom: '32px' }}>
            <p className="section-number" style={{ marginBottom: '8px' }}>
              Credentials
            </p>
            <h2
              style={{
                margin: 0,
                fontSize: 'clamp(28px, 3vw, 40px)',
                fontWeight: 560,
                letterSpacing: '-0.04em',
              }}
            >
              Enter your workspace
            </h2>
          </div>

          <form
            onSubmit={handleSubmit}
            style={{ display: 'flex', flexDirection: 'column', gap: '26px' }}
            noValidate
          >
            <div>
              <label className="ed-label" htmlFor="login-email">
                <span>Email Address</span>
                {validateEmail(email) && <span style={{ color: 'var(--green)' }}>Valid</span>}
              </label>
              <input
                id="login-email"
                type="email"
                className={`ed-input auth-open-input${errors.email ? ' error' : ''}`}
                value={email}
                onChange={(e) => {
                  setEmailState(e.target.value);
                  if (errors.email) setErrors({ ...errors, email: undefined });
                }}
                placeholder="doctor@clinic.com"
                disabled={isLoading}
                required
              />
              {errors.email && <span className="ed-error">{errors.email}</span>}
            </div>

            <div>
              <label className="ed-label" htmlFor="login-password">
                <span>Password</span>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    background: 'none',
                    border: 0,
                    padding: 0,
                    cursor: 'pointer',
                    color: 'var(--muted)',
                    fontFamily: 'var(--mono)',
                    fontSize: '10px',
                    textTransform: 'uppercase',
                  }}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </label>
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                className={`ed-input auth-open-input${errors.password ? ' error' : ''}`}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) setErrors({ ...errors, password: undefined });
                }}
                placeholder="••••••••"
                disabled={isLoading}
                required
              />
              {errors.password && <span className="ed-error">{errors.password}</span>}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Link
                to="/ForgotPassword"
                style={{
                  fontFamily: 'var(--mono)',
                  fontSize: '10px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                }}
              >
                Forgot password?
              </Link>
              <Link
                to="/Register"
                style={{
                  fontFamily: 'var(--mono)',
                  fontSize: '10px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                }}
              >
                Create account ↗
              </Link>
            </div>

            <button type="submit" className="ed-btn" disabled={isLoading} style={{ width: '100%' }}>
              <span>{isLoading ? 'Signing in…' : 'Sign In'}</span>
              <span aria-hidden="true">↗</span>
            </button>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                fontFamily: 'var(--mono)',
                fontSize: '10px',
                color: 'var(--muted)',
                textTransform: 'uppercase',
              }}
            >
              <span style={{ flex: 1, height: 1, background: 'var(--line-soft)' }} />
              <span>Or continue with</span>
              <span style={{ flex: 1, height: 1, background: 'var(--line-soft)' }} />
            </div>

            <div className="auth-open-oauth">
              <button
                type="button"
                className="oauth-btn"
                onClick={() => handleSocialLogin('google')}
                disabled={isLoading}
              >
                Google ↗
              </button>
              <button
                type="button"
                className="oauth-btn"
                onClick={() => handleSocialLogin('facebook')}
                disabled={isLoading}
              >
                Facebook
              </button>
              <button
                type="button"
                className="oauth-btn"
                onClick={() => handleSocialLogin('apple')}
                disabled={isLoading}
              >
                Apple
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default DoctorLogin;
