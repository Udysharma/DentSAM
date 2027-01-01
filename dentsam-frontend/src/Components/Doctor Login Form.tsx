import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiUrl } from '../config/api';
import AuthSplitShell from './AuthSplitShell';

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
  const [needsVerification, setNeedsVerification] = useState(false);
  const [infoToast, setInfoToast] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!infoToast) return;
    const t = setTimeout(() => setInfoToast(null), 3000);
    return () => clearTimeout(t);
  }, [infoToast]);

  const validateEmail = (val: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);

  const validateForm = (): boolean => {
    const cleanEmail = email.trim();
    const newErrors: FormErrors = {};
    if (!cleanEmail) newErrors.email = 'Email is required';
    else if (!validateEmail(cleanEmail)) newErrors.email = 'Please enter a valid email';

    if (!password) newErrors.password = 'Password is required';
    else if (password.length < 6) newErrors.password = 'Password must be at least 6 characters';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validateForm()) return;
    const cleanEmail = email.trim();
    setIsLoading(true);
    setErrors({});
    setNeedsVerification(false);
    try {
      const response = await fetch(apiUrl('/api/auth/signin'), {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, password }),
      });
      const data = await response.json();
      if (!response.ok) {
        if (response.status === 403) {
          setNeedsVerification(true);
        }
        throw new Error(data.message || 'Login failed');
      }
      if (data.token) {
        localStorage.setItem('token', data.token);
        sessionStorage.setItem('token', data.token);
      }
      setEmail(cleanEmail);
      navigate('/MainFunctions');
    } catch (error: any) {
      setErrors({
        email: error.message || 'Invalid email or password.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyEmail = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail) return;
    setIsLoading(true);
    try {
      await fetch(apiUrl('/api/auth/generateNewOTP'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail }),
      });
    } catch {
      // Navigate to verification step regardless so user can enter or resend OTP
    } finally {
      setIsLoading(false);
    }
    setEmail(cleanEmail);
    navigate('/MailVerification');
  };

  const handleSocialLogin = (provider: 'google' | 'facebook' | 'apple') => {
    if (provider === 'google') {
      window.location.href = apiUrl('/api/auth/google');
    } else {
      setInfoToast(`${provider.charAt(0).toUpperCase() + provider.slice(1)} login is coming soon.`);
    }
  };

  return (
    <>
      {infoToast && (
        <div
          className="ed-alert"
          style={{
            position: 'fixed',
            top: '24px',
            right: '24px',
            zIndex: 9999,
            background: 'var(--ink)',
            color: 'var(--bone)',
          }}
        >
          {infoToast}
        </div>
      )}

      <AuthSplitShell
        mode="login"
        title="Log in to your account"
        switchPrompt="Don't have an account?"
        switchLabel="Sign Up"
        switchTo="/Register"
        showcaseTitle={
          <>
            Read panoramic OPGs
            <br />
            faster with DentSAM
          </>
        }
        showcaseBody="Detect cavities, periapical lesions, and impacted teeth in 0.3s, compare pre/post-op scans, and export patient PDFs."
      >
        <div className="auth-split-providers">
          <button
            type="button"
            className="auth-split-provider-btn auth-split-provider-btn--full"
            onClick={() => handleSocialLogin('google')}
            disabled={isLoading}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>

          <div className="auth-split-provider-row">
            <button
              type="button"
              className="auth-split-provider-btn"
              onClick={() => handleSocialLogin('facebook')}
              disabled={isLoading}
            >
              Facebook
            </button>
            <button
              type="button"
              className="auth-split-provider-btn"
              onClick={() => handleSocialLogin('apple')}
              disabled={isLoading}
            >
              Apple
            </button>
          </div>
        </div>

        <div className="auth-split-divider">
          <span />
          <p>Or with email and password</p>
          <span />
        </div>

        <form onSubmit={handleSubmit} className="auth-split-form" noValidate>
          <div className="auth-split-field">
            <label htmlFor="login-email">
              <span>Email Address</span>
              {validateEmail(email) && <span className="auth-split-ok">Valid</span>}
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              className={`auth-split-input${errors.email ? ' error' : ''}`}
              value={email}
              onChange={(e) => {
                setEmailState(e.target.value);
                if (errors.email) setErrors({ ...errors, email: undefined });
              }}
              placeholder="doctor@clinic.com"
              disabled={isLoading}
              required
            />
            {errors.email && (
              <span className="ed-error">
                {errors.email}
                {needsVerification && (
                  <>
                    {' '}
                    <button
                      type="button"
                      onClick={handleVerifyEmail}
                      style={{
                        background: 'none',
                        border: 0,
                        padding: 0,
                        marginLeft: 6,
                        color: 'var(--ice)',
                        fontWeight: 600,
                        textDecoration: 'underline',
                        cursor: 'pointer',
                      }}
                    >
                      Verify email with OTP →
                    </button>
                  </>
                )}
              </span>
            )}
          </div>

          <div className="auth-split-field">
            <label htmlFor="login-password">
              <span>Password</span>
              <button
                type="button"
                className="auth-split-inline-btn"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </label>
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              className={`auth-split-input${errors.password ? ' error' : ''}`}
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

          <div className="auth-split-meta-row">
            <Link to="/ForgotPassword">Forgot password?</Link>
          </div>

          <button type="submit" className="auth-split-submit" disabled={isLoading}>
            <span>{isLoading ? 'Signing in…' : 'Sign In'}</span>
            <span aria-hidden="true">↗</span>
          </button>
        </form>
      </AuthSplitShell>
    </>
  );
};

export default DoctorLogin;
