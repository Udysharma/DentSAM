import React, { useCallback, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { apiUrl } from '../config/api';
import OtpVerifyCard from '../theme/OtpVerifyCard';
import '../theme/doctorAuth.css';

type Step = 'email' | 'otp' | 'password';

function ForgotPassword() {
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isShaking, setIsShaking] = useState(false);
  const shellRef = useRef<HTMLElement | null>(null);
  const navigate = useNavigate();

  const triggerError = (msg: string) => {
    setErrorMsg(msg);
    toast.error(msg);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) {
      setIsShaking(false);
      requestAnimationFrame(() => {
        if (shellRef.current) void shellRef.current.offsetWidth;
        setIsShaking(true);
      });
    }
  };

  const handleRequestOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      triggerError('Please enter a valid registered clinic email address.');
      return;
    }

    setLoading(true);
    try {
      await axios.post(apiUrl('/api/auth/forgot-password'), { email: cleanEmail });
      setEmail(cleanEmail);
      setOtp('');
      toast.success('OTP sent to your email.');
      setStep('otp');
    } catch (err: any) {
      const msg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        (err.response?.status === 404
          ? 'No account found with this email address.'
          : 'Failed to send OTP. Please try again.');
      triggerError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = useCallback(
    async (code: string) => {
      try {
        await axios.post(apiUrl('/api/auth/verify-reset-otp'), {
          email,
          OTP: code,
        });
        setOtp(code);
        toast.success('OTP verified.');
      } catch (err: unknown) {
        const msg =
          axios.isAxiosError(err) && err.response?.data?.message
            ? String(err.response.data.message)
            : 'Invalid or expired OTP.';
        toast.error(msg);
        throw new Error(msg);
      }
    },
    [email]
  );

  const handleOtpVerified = useCallback(() => {
    setErrorMsg(null);
    setStep('password');
  }, []);

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (newPassword.length < 6) {
      triggerError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      triggerError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      await axios.post(apiUrl('/api/auth/reset-password'), {
        email,
        OTP: otp,
        newPassword,
      });
      toast.success('Password reset successful. Please sign in.');
      navigate('/Login');
    } catch (err: any) {
      triggerError(err.response?.data?.message || 'Failed to reset password.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = useCallback(async () => {
    setLoading(true);
    try {
      await axios.post(apiUrl('/api/auth/forgot-password'), { email });
      toast.success('New OTP sent to your email.');
    } catch (err: unknown) {
      const msg =
        axios.isAxiosError(err) && err.response?.data?.message
          ? String(err.response.data.message)
          : 'Failed to resend OTP.';
      toast.error(msg);
      throw new Error(msg);
    } finally {
      setLoading(false);
    }
  }, [email]);

  const pwdScore = (() => {
    if (!newPassword) return 0;
    let s = 0;
    if (newPassword.length >= 6) s++;
    if (/[A-Z]/.test(newPassword)) s++;
    if (/[0-9]/.test(newPassword)) s++;
    if (/[^A-Za-z0-9]/.test(newPassword)) s++;
    return s;
  })();

  const passwordsMatch = confirmPassword.length > 0 && confirmPassword === newPassword;
  const stepIndex = step === 'email' ? 1 : step === 'otp' ? 2 : 3;

  const stepHeader = (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
      <span
        style={{
          fontSize: '11px',
          fontWeight: 600,
          letterSpacing: '0.09em',
          textTransform: 'uppercase',
          color: 'var(--dap-dim)',
        }}
      >
        Recovery · Step 0{stepIndex} / 03
      </span>
      <div style={{ display: 'flex', gap: '6px' }} aria-hidden="true">
        {[1, 2, 3].map((n) => (
          <span
            key={n}
            style={{
              width: n === stepIndex ? '24px' : '8px',
              height: '4px',
              borderRadius: '99px',
              background: n <= stepIndex ? '#7fb8ea' : 'rgba(255, 255, 255, 0.16)',
              boxShadow: n === stepIndex ? '0 0 8px rgba(127, 184, 234, 0.5)' : 'none',
              transition: 'width 220ms ease, background-color 220ms ease',
            }}
          />
        ))}
      </div>
    </div>
  );

  return (
    <div className="dap-root">
      <div className="dap-bg" aria-hidden="true" />
      <div className="dap-vignette" aria-hidden="true" />

      <Link to="/Login" className="dap-corner-pill dap-home-pill">
        <span aria-hidden="true">←</span>
        <span>Back to Sign In</span>
      </Link>

      <main className="dap-stage">
        {step === 'otp' ? (
          <OtpVerifyCard
            target={email}
            onVerify={handleVerifyOTP}
            onVerified={handleOtpVerified}
            onResend={handleResendOTP}
            titlePrefix="Verify"
            titleAccent="Code"
            successTitlePrefix="Code"
            successTitleAccent="Confirmed"
            successSubtitle="Code accepted. Set your new password…"
            submitLabel="Verify & Continue"
            verifyingLabel="Checking Code…"
            successLabel="Code Confirmed"
            headerSlot={stepHeader}
            footerSlot={
              <>
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setStep('email');
                  }}
                  style={{
                    background: 'none',
                    border: 0,
                    padding: 0,
                    cursor: 'pointer',
                    color: 'var(--dap-muted)',
                    fontFamily: 'inherit',
                    fontSize: '12px',
                    fontWeight: 500,
                  }}
                >
                  ← Change Email
                </button>
                <Link to="/Login" className="dap-text-link">
                  Back to Sign In
                </Link>
              </>
            }
          />
        ) : (
          <section
            ref={shellRef}
            className={`dap-split-shell dap-recovery-shell${errorMsg ? ' has-error' : ''}${isShaking ? ' is-shaking' : ''}`}
            aria-label="Password recovery"
          >
            {/* Left Pane: Email or New Password Form */}
            <div className="dap-form-pane dap-sign-in-pane" style={{ opacity: 1, transform: 'none', pointerEvents: 'auto' }}>
              <div className="dap-signin-inner" style={{ maxWidth: '360px', alignItems: 'stretch', textAlign: 'left' }}>
                <div style={{ marginBottom: '20px' }}>{stepHeader}</div>

                <h1 className="dap-reg-title" style={{ marginBottom: '8px', fontSize: 'clamp(1.9rem, 2.8vw, 2.4rem)' }}>
                  {step === 'email' ? 'Reset Password' : 'Create New Password'}
                </h1>
                <p className="dap-reg-subtitle" style={{ marginBottom: '20px', lineHeight: 1.5 }}>
                  {step === 'email'
                    ? 'Enter your registered clinic email and we will send a 6-digit recovery OTP.'
                    : `Setting a new password for ${email}.`}
                </p>

                {errorMsg && (
                  <div className="dap-feedback is-error" role="alert" aria-live="polite">
                    {errorMsg}
                  </div>
                )}

                {step === 'email' && (
                  <form onSubmit={handleRequestOTP} className="dap-form" noValidate>
                    <div className="dap-field-block">
                      <label className="dap-field-label" htmlFor="fp-email">Email Address</label>
                      <input
                        id="fp-email"
                        type="email"
                        className="dap-clean-input"
                        placeholder="doctor@clinic.com"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (errorMsg) setErrorMsg(null);
                        }}
                        disabled={loading}
                        required
                      />
                    </div>

                    <button type="submit" className="dap-primary-btn" disabled={loading} style={{ width: '100%', marginTop: '10px' }}>
                      {loading ? 'Sending Code…' : 'Send Recovery Code'}
                    </button>
                  </form>
                )}

                {step === 'password' && (
                  <form onSubmit={handleResetPassword} className="dap-form" noValidate>
                    <div className="dap-field-block">
                      <div className="dap-field-label-row">
                        <label className="dap-field-label" htmlFor="fp-new-pwd">New Password</label>
                        <button
                          type="button"
                          className="dap-field-action"
                          onClick={() => setShowPassword((v) => !v)}
                        >
                          {showPassword ? 'Hide' : 'Show'}
                        </button>
                      </div>
                      <input
                        id="fp-new-pwd"
                        type={showPassword ? 'text' : 'password'}
                        className="dap-clean-input"
                        placeholder="Minimum 6 characters"
                        autoComplete="new-password"
                        value={newPassword}
                        onChange={(e) => {
                          setNewPassword(e.target.value);
                          if (errorMsg) setErrorMsg(null);
                        }}
                        disabled={loading}
                        required
                      />
                      {newPassword && (
                        <div className="dap-pwd-bars">
                          {[1, 2, 3, 4].map((level) => (
                            <div
                              key={level}
                              className={`dap-pwd-bar${pwdScore >= level ? (pwdScore === 4 ? ' is-strong' : ' is-active') : ''}`}
                            />
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="dap-field-block">
                      <div className="dap-field-label-row">
                        <label className="dap-field-label" htmlFor="fp-confirm-pwd">Confirm Password</label>
                        {confirmPassword && (
                          <span className={`dap-optional-tag${passwordsMatch ? ' is-valid' : ''}`} style={!passwordsMatch ? { color: '#f87171' } : undefined}>
                            {passwordsMatch ? 'Matches ✓' : 'Does not match'}
                          </span>
                        )}
                      </div>
                      <input
                        id="fp-confirm-pwd"
                        type={showPassword ? 'text' : 'password'}
                        className="dap-clean-input"
                        placeholder="Re-enter new password"
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => {
                          setConfirmPassword(e.target.value);
                          if (errorMsg) setErrorMsg(null);
                        }}
                        disabled={loading}
                        required
                      />
                    </div>

                    <button type="submit" className="dap-primary-btn" disabled={loading} style={{ width: '100%', marginTop: '10px' }}>
                      {loading ? 'Updating…' : 'Update Password'}
                    </button>

                    <button
                      type="button"
                      className="dap-field-action"
                      style={{ alignSelf: 'center', marginTop: '6px' }}
                      onClick={() => {
                        setErrorMsg(null);
                        setStep('otp');
                      }}
                    >
                      Re-enter OTP Code →
                    </button>
                  </form>
                )}
              </div>
            </div>

            {/* Right Curved Glass Overlay Panel */}
            <div className="dap-toggle-container" aria-hidden={false}>
              <div className="dap-toggle-track">
                <div className="dap-toggle-panel dap-toggle-right">
                  <div className="dap-overlay-art" aria-hidden="true">
                    <div className="dap-overlay-aura" />
                    <div className="dap-overlay-img-wrap">
                      <img src="/auth/doctor-nurse.png" alt="" className="dap-overlay-img" draggable={false} />
                      <div className="dap-floor-shadow" />
                    </div>
                  </div>
                  <h2 className="dap-overlay-title">Account Recovery</h2>
                  <p className="dap-overlay-desc">
                    Verify your identity with a one-time email code to safely restore access to your DentSAM workspace.
                  </p>
                  <Link to="/Login" className="dap-ghost-btn" style={{ textDecoration: 'none' }}>
                    Sign In
                  </Link>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default ForgotPassword;
