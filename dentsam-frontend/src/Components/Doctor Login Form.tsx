import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiUrl } from '../config/api';
import WebGLField from './WebGLField';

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
      <style>{`
        .auth-shell {
          width: var(--page);
          margin-inline: auto;
          display: grid;
          grid-template-columns: 0.92fr 1.08fr;
          border: 1px solid var(--line);
          min-height: 620px;
        }
        .auth-aside {
          position: relative;
          overflow: hidden;
          padding: clamp(28px, 4vw, 52px);
          background: #11110f;
          color: #f1eee6;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          isolation: isolate;
        }
        .auth-aside .wasm-canvas,
        .auth-aside .canvas-fallback {
          inset: 0;
          width: 100%;
          height: 100%;
        }
        .auth-aside h1 {
          margin: 0 0 18px;
          font-size: clamp(42px, 5vw, 72px);
          font-weight: 560;
          letter-spacing: -0.06em;
          line-height: 0.88;
        }
        .auth-spec-list {
          list-style: none;
          padding: 0;
          margin: 28px 0 0;
          border-top: 1px solid rgba(241, 238, 230, 0.22);
        }
        .auth-spec-list li {
          padding: 12px 0;
          border-bottom: 1px solid rgba(241, 238, 230, 0.16);
          font-family: var(--mono);
          font-size: 11px;
          letter-spacing: 0.04em;
          color: rgba(241, 238, 230, 0.84);
        }
        .auth-form-panel {
          padding: clamp(28px, 4vw, 56px);
          background: var(--bone);
          display: flex;
          flex-direction: column;
          justify-content: center;
        }
        .auth-form {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }
        .oauth-row {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 10px;
        }
        .oauth-btn {
          min-height: 44px;
          border: 1px solid var(--line);
          background: transparent;
          color: var(--ink);
          font-family: var(--mono);
          font-size: 10px;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          transition: border-color 180ms ease, background 180ms ease;
        }
        .oauth-btn:hover:not(:disabled) {
          border-color: var(--ink);
          background: var(--paper);
        }
        @media (max-width: 900px) {
          .auth-shell { grid-template-columns: 1fr; }
          .auth-aside { min-height: 280px; }
        }
      `}</style>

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

      <div className="auth-shell">
        <aside className="auth-aside">
          <WebGLField mode={1} tone="dark" />
          <div style={{ position: 'relative', zIndex: 2 }}>
            <p className="section-number" style={{ color: 'rgba(241,238,230,0.65)' }}>
              01 / Clinician access
            </p>
            <h1>
              Doctor
              <br />
              Sign In.
            </h1>
            <p style={{ margin: 0, maxWidth: '360px', fontSize: '15px', color: 'rgba(241,238,230,0.78)' }}>
              Access panoramic OPG detection, patient records, scan comparisons, and PDF cost quotes.
            </p>
          </div>

          <ul className="auth-spec-list" style={{ position: 'relative', zIndex: 2 }}>
            <li>YOLO11 + MOBILESAM DETECTION ENGINE</li>
            <li>6 DENTAL PATHOLOGY CLASSES · 0.3S AVG</li>
            <li>ENCRYPTED PATIENT &amp; CLOUDINARY STORAGE</li>
          </ul>
        </aside>

        <div className="auth-form-panel">
          <div style={{ marginBottom: '28px' }}>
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

          <form onSubmit={handleSubmit} className="auth-form" noValidate>
            <div>
              <label className="ed-label" htmlFor="login-email">
                <span>Email Address</span>
                {validateEmail(email) && <span style={{ color: 'var(--green)' }}>Valid</span>}
              </label>
              <input
                id="login-email"
                type="email"
                className={`ed-input${errors.email ? ' error' : ''}`}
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
                className={`ed-input${errors.password ? ' error' : ''}`}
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
                style={{ fontFamily: 'var(--mono)', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.06em' }}
              >
                Forgot password?
              </Link>
              <Link
                to="/Register"
                style={{ fontFamily: 'var(--mono)', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.06em' }}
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
              <span style={{ flex: 1, height: 1, background: 'var(--line)' }} />
              <span>Or continue with</span>
              <span style={{ flex: 1, height: 1, background: 'var(--line)' }} />
            </div>

            <div className="oauth-row">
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
