import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import '../App.css';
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
  const [shake, setShake] = useState(false);
  const [infoToast, setInfoToast] = useState<string | null>(null);
  const navigate = useNavigate();

  // Auto-dismiss info toast
  React.useEffect(() => {
    if (!infoToast) return;
    const t = setTimeout(() => setInfoToast(null), 3000);
    return () => clearTimeout(t);
  }, [infoToast]);

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 500);
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};
    if (!email) {
      newErrors.email = 'Email is required';
    } else if (!validateEmail(email)) {
      newErrors.email = 'Please enter a valid email';
    }
    if (!password) {
      newErrors.password = 'Password is required';
    } else if (password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) {
      triggerShake();
    }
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
      console.error('Login error:', error);
      triggerShake();
      setErrors({
        email: error.message || 'Invalid email or password.'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSocialLogin = (provider: 'google' | 'facebook' | 'apple') => {
    if (provider === 'google') {
      window.location.href = apiUrl('/api/auth/google');
    } else {
      setInfoToast(`${provider.charAt(0).toUpperCase() + provider.slice(1)} login is coming soon!`);
    }
  };

  const handleForgotPassword = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    navigate('/ForgotPassword');
  };

  return (
    <div className="login-container">
      <style>{`
        .login-info-toast {
          position: fixed; top: 84px; left: 50%; transform: translateX(-50%);
          display: flex; align-items: center; gap: 8px;
          padding: 11px 20px; border-radius: 10px; z-index: 9999;
          background: rgba(6,182,212,0.12); border: 1px solid rgba(6,182,212,0.3);
          color: var(--app-accent); font-size: 0.87rem; font-weight: 500;
          white-space: nowrap; max-width: 90vw;
          box-shadow: 0 8px 32px rgba(0,0,0,0.15);
          animation: liToast 0.3s cubic-bezier(0.16,1,0.3,1) both;
          font-family: 'Inter', sans-serif;
        }
        @keyframes liToast {
          from { opacity: 0; transform: translateX(-50%) translateY(-12px); }
          to   { opacity: 1; transform: translateX(-50%) translateY(0); }
        }
        .login-container {
          min-height: calc(100dvh - var(--navbar-h));
          display: flex;
          align-items: center;
          justify-content: center;
          padding: clamp(1.25rem, 3vw, 2rem);
          background: var(--app-bg);
          position: relative;
          overflow: hidden;
          transition: background 0.3s;
        }

        /* Ambient orbs simplified */
        .login-container::before {
          content: '';
          position: fixed;
          width: clamp(18rem, 40vw, 36rem);
          height: clamp(18rem, 40vw, 36rem);
          border-radius: 50%;
          background: radial-gradient(circle, var(--app-accent-glow), transparent 70%);
          top: -10rem; right: -10rem;
          pointer-events: none;
          filter: blur(40px);
        }

        /* Subtle grid */
        .login-grid-bg {
          position: fixed; inset: 0;
          background-image:
            linear-gradient(var(--app-border) 1px, transparent 1px),
            linear-gradient(90deg, var(--app-border) 1px, transparent 1px);
          background-size: 56px 56px;
          pointer-events: none; z-index: 0; opacity: 0.18;
        }

        @keyframes auroraShift {
          0%   { opacity: 0.7; transform: scale(1); }
          50%  { opacity: 1;   transform: scale(1.05); }
          100% { opacity: 0.8; transform: scale(1.02); }
        }
        @keyframes shimmerBanner {
          0%   { background-position: -200% center; }
          100% { background-position:  200% center; }
        }
        @keyframes scaleIn {
          from { opacity: 0; transform: scale(0.95) translateY(10px); }
          to   { opacity: 1; transform: scale(1) translateY(0); }
        }
        @keyframes pulseDot {
          0%, 100% { opacity: 1; transform: scale(1); }
          50%       { opacity: 0.5; transform: scale(0.75); }
        }

        /* ── 2-Column Card ── */
        .login-2col {
          position: relative; z-index: 1;
          width: 100%;
          max-width: min(900px, calc(100% - 2rem));
          display: grid;
          grid-template-columns: 1fr 1fr;
          border-radius: 1.25rem;
          overflow: hidden;
          box-shadow: var(--app-shadow-lg);
          border: 1px solid var(--app-border);
          animation: scaleIn 0.4s ease-out;
        }

        /* Left panel — branding */
        .login-brand-panel {
          background: var(--app-surface-glass);
          backdrop-filter: blur(16px);
          padding: clamp(2rem, 5vw, 3.5rem);
          display: flex; flex-direction: column;
          justify-content: space-between;
          position: relative; overflow: hidden;
          border-right: 1px solid var(--app-border);
        }
        /* Mesh grid inside panel */
        .login-brand-panel::before {
          content: '';
          position: absolute; inset: 0;
          background-image:
            linear-gradient(var(--app-border) 1px, transparent 1px),
            linear-gradient(90deg, var(--app-border) 1px, transparent 1px);
          background-size: 40px 40px;
          opacity: 0.25;
          pointer-events: none;
        }
        /* Aurora blobs */
        .login-brand-panel::after {
          content: '';
          position: absolute; inset: 0;
          background:
            radial-gradient(ellipse 70% 60% at 20% 20%, var(--aurora-1, rgba(8,145,178,0.2)) 0%, transparent 65%),
            radial-gradient(ellipse 50% 50% at 80% 80%, var(--aurora-2, rgba(124,58,237,0.12)) 0%, transparent 60%);
          pointer-events: none;
          animation: auroraShift 10s ease-in-out infinite alternate;
        }

        .brand-top { position: relative; z-index: 1; }
        .brand-logo-mark {
          width: 52px; height: 52px; border-radius: 14px;
          background: var(--app-accent-glow);
          border: 1px solid var(--app-border-glow);
          display: flex; align-items: center; justify-content: center;
          font-size: 1.6rem;
          color: var(--app-accent); margin-bottom: 1.75rem;
          box-shadow: 0 0 20px var(--app-accent-glow);
          animation: pulseDot 3s ease-in-out infinite;
        }
        .brand-headline {
          font-family: 'Inter', sans-serif;
          font-size: clamp(1.4rem, 2.5vw, 1.9rem);
          font-weight: 800; color: var(--app-text); line-height: 1.18;
          letter-spacing: -0.025em; margin-bottom: 1rem;
        }
        .brand-headline .brand-hl {
          background: linear-gradient(135deg, var(--app-accent), var(--app-neon-violet, #8b5cf6));
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        .brand-sub {
          font-size: 0.875rem; font-weight: 400;
          color: var(--app-muted); line-height: 1.65;
        }

        .brand-features { position: relative; z-index: 1; margin: 2rem 0; }
        .brand-feature {
          display: flex; align-items: center; gap: 12px;
          padding: 11px 0;
          border-bottom: 1px solid var(--app-border);
          color: var(--app-text-secondary);
          font-size: 0.85rem; font-weight: 500;
        }
        .brand-feature:last-child { border-bottom: none; }
        .brand-feature-dot {
          width: 7px; height: 7px; border-radius: 50%;
          background: linear-gradient(135deg, var(--app-accent), var(--app-neon-violet, #8b5cf6));
          flex-shrink: 0;
          box-shadow: 0 0 10px var(--app-accent-glow);
        }

        .brand-bottom {
          position: relative; z-index: 1;
          font-family: 'Inter', sans-serif;
          font-size: 0.72rem; color: var(--app-muted);
          font-weight: 600; text-transform: uppercase; letter-spacing: 0.07em;
          display: flex; align-items: center; gap: 8px;
        }
        .brand-bottom::before {
          content: '';
          width: 6px; height: 6px; border-radius: 50%;
          background: var(--app-success);
          box-shadow: 0 0 8px var(--app-success);
          animation: pulseDot 2s ease-in-out infinite;
        }


        /* Right panel — form */
        .login-form-panel {
          background: var(--app-surface);
          padding: clamp(2rem, 5vw, 3rem);
          display: flex; flex-direction: column;
          justify-content: center;
          position: relative;
        }
        .login-form-panel::before {
          content: '';
          position: absolute; top: 0; left: 0; right: 0; height: 3px;
          background: linear-gradient(90deg, var(--app-accent), var(--app-neon-violet, #8b5cf6), var(--app-neon-cyan, #22d3ee));
          background-size: 200% 100%;
          animation: shimmerBanner 4s linear infinite;
          border-radius: 0;
        }

        .scan-line {
          position: absolute;
          top: 0; left: 0; right: 0;
          height: 2px;
          background: linear-gradient(90deg, transparent, var(--app-accent), transparent);
          animation: scanAnim 3s ease-in-out infinite;
          opacity: 0.4;
        }

        .login-form-header { margin-bottom: 2rem; }
        .login-form-header h1 {
          font-family: 'Inter', sans-serif;
          font-size: clamp(1.35rem, 3vw, 1.75rem);
          font-weight: 700; color: var(--app-text);
          letter-spacing: -0.02em; margin: 0 0 0.375rem;
        }
        .login-form-header p {
          font-size: 0.875rem; color: var(--app-muted); margin: 0;
        }

        .login-form { display: flex; flex-direction: column; gap: 1.125rem; }

        .input-group { display: flex; flex-direction: column; gap: 0.375rem; }

        .error-text {
          font-size: 0.78rem; color: var(--app-danger); padding-left: 0.25rem;
        }

        .forgot-password { text-align: right; margin-top: -0.375rem; }
        .forgot-password a {
          font-size: 0.82rem; color: var(--app-accent);
          text-decoration: none; font-weight: 500;
          transition: opacity 0.2s;
        }
        .forgot-password a:hover { opacity: 0.75; }

        .submit-button {
          width: 100%; padding: 0.9rem;
          background: var(--app-button-bg);
          color: var(--app-button-text); border: none; border-radius: 0.625rem;
          font-family: 'Inter', sans-serif; font-size: 0.95rem; font-weight: 600;
          cursor: pointer;
          transition: all 0.2s ease;
          display: flex; align-items: center; justify-content: center; gap: 0.625rem;
        }
        .submit-button:hover:not(:disabled) {
          background: var(--app-button-hover);
          transform: translateY(-1px);
          box-shadow: var(--app-shadow-accent);
        }
        .submit-button:active:not(:disabled) { transform: translateY(0); }
        .submit-button:disabled { opacity: 0.65; cursor: not-allowed; }

        .spinner {
          width: 1.1rem; height: 1.1rem;
          border: 2.5px solid rgba(255,255,255,0.3);
          border-top-color: currentColor;
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
        }

        .divider {
          display: flex; align-items: center; gap: 0.75rem;
          color: var(--app-muted); font-size: 0.82rem;
        }
        .divider::before, .divider::after {
          content: ''; flex: 1; height: 1px; background: var(--app-border);
        }

        .social-buttons { display: flex; gap: 0.625rem; justify-content: center; }
        .social-button {
          flex: 1; height: 3rem;
          display: flex; align-items: center; justify-content: center;
          border-radius: 0.75rem; border: 1.5px solid var(--app-border);
          background: var(--app-surface-2); cursor: pointer;
          transition: all 0.2s ease;
        }
        .social-button:hover {
          border-color: var(--app-accent);
          background: var(--app-surface);
          transform: translateY(-2px);
          box-shadow: var(--app-shadow);
        }
        .social-button svg { width: 1.35rem; height: 1.35rem; }

        .signup-link {
          text-align: center; font-size: 0.84rem;
          color: var(--app-muted); margin: 0;
        }
        .signup-link a { color: var(--app-accent); text-decoration: none; font-weight: 600; }
        .signup-link a:hover { text-decoration: underline; }

        /* Responsive: stack on small screens */
        @media (max-width: 700px) {
          .login-2col { grid-template-columns: 1fr; }
          .login-brand-panel { display: none; }
          .login-form-panel { border-radius: 1.5rem; }
        }
      `}</style>

      <div className="login-grid-bg" aria-hidden="true" />

      {/* Info toast (social login coming soon) */}
      {infoToast && (
        <div className="login-info-toast">ℹ️ {infoToast}</div>
      )}

      <div className={`login-2col${shake ? ' shake' : ''}`}>

        {/* ── LEFT: Branding Panel ── */}
        <div className="login-brand-panel">
          <div className="brand-top">
            <div className="brand-logo-mark">🦷</div>
            <h2 className="brand-headline">
              <span className="brand-hl">AI-Powered</span><br />Dental Diagnostics
            </h2>
            <p className="brand-sub">
              Upload X-rays, get instant AI analysis, and deliver better patient outcomes — all in one platform.
            </p>
          </div>

          <div className="brand-features">
            {[
              'YOLO11 + SAM detection engine',
              'Secure patient record management',
              '12+ dental disease classes',
              'Cloud-backed encrypted reports',
              '0.3s average inference time',
            ].map((f) => (
              <div key={f} className="brand-feature">
                <div className="brand-feature-dot" />
                {f}
              </div>
            ))}
          </div>

          <div className="brand-bottom">DentSAM v2.1 · System Online</div>
        </div>

        {/* ── RIGHT: Form Panel ── */}
        <div className="login-form-panel">
          <div className="scan-line" />

          <div className="login-form-header">
            <h1>Doctor Login</h1>
            <p>Please enter your credentials to access the system</p>
          </div>

          <form onSubmit={handleSubmit} className="login-form">
            <div className="input-group">
              <div className="float-group">
                <input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => {
                    setEmailState(e.target.value);
                    if (errors.email) setErrors({ ...errors, email: undefined });
                  }}
                  placeholder=" "
                  className={errors.email ? 'error' : ''}
                  disabled={isLoading}
                  required
                />
                <label htmlFor="email">Email Address</label>
                {validateEmail(email) && (
                  <svg className="input-valid-icon visible" style={{ right: '12px' }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" width="16" height="16">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                )}
              </div>
              {errors.email && <span className="error-text">{errors.email}</span>}
            </div>

            <div className="input-group">
              <div className="float-group" style={{ position: 'relative' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors({ ...errors, password: undefined });
                  }}
                  placeholder=" "
                  className={errors.password ? 'error' : ''}
                  disabled={isLoading}
                  required
                />
                <label htmlFor="password">Password</label>
                <button
                  type="button"
                  className="toggle-password"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={isLoading}
                  style={{ right: '12px' }}
                >
                  {showPassword ? (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
              {errors.password && <span className="error-text">{errors.password}</span>}
            </div>

            <div className="forgot-password">
              <a href="/ForgotPassword" onClick={handleForgotPassword}>
                Forgot password?
              </a>
            </div>

            <button type="submit" className="submit-button" disabled={isLoading}>
              {isLoading ? (
                <>
                  <span className="spinner" />
                  <span>Signing in...</span>
                </>
              ) : (
                <span>Sign In →</span>
              )}
            </button>

            <div className="divider">
              <span>Or sign in with</span>
            </div>

            <div className="social-buttons">
              <button type="button" className="social-button" onClick={() => handleSocialLogin('google')} disabled={isLoading}>
                <svg viewBox="0 0 24 24" width="20" height="20">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
              </button>
              <button type="button" className="social-button" onClick={() => handleSocialLogin('facebook')} disabled={isLoading}>
                <svg viewBox="0 0 24 24" fill="#1877F2" width="20" height="20">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                </svg>
              </button>
              <button type="button" className="social-button" onClick={() => handleSocialLogin('apple')} disabled={isLoading}>
                <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
                  <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/>
                </svg>
              </button>
            </div>

            <p className="signup-link">
              Don't have an account? <a href="/Register">Create account</a>
            </p>
          </form>
        </div>

      </div>
    </div>
  );
};

export default DoctorLogin;