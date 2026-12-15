import React, { useCallback, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { apiUrl } from '../config/api';
import OtpVerifyCard from '../theme/OtpVerifyCard';

type Step = 'email' | 'otp' | 'password';

function ForgotPassword() {
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const handleRequestOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post(apiUrl('/api/auth/forgot-password'), { email });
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
      toast.error(msg);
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
    setStep('password');
  }, []);

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match.');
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
      toast.error(err.response?.data?.message || 'Failed to reset password.');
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

  const stepIndex = step === 'email' ? 1 : step === 'otp' ? 2 : 3;

  const stepHeader = (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <p className="section-number" style={{ margin: 0 }}>
        Recovery / Step 0{stepIndex} of 03
      </p>
      <div style={{ display: 'flex', gap: '6px' }}>
        {[1, 2, 3].map((n) => (
          <span
            key={n}
            style={{
              width: n === stepIndex ? '24px' : '8px',
              height: '4px',
              borderRadius: '99px',
              background: n <= stepIndex ? 'var(--ice)' : 'var(--line)',
              transition: 'width 200ms ease',
            }}
          />
        ))}
      </div>
    </div>
  );

  return (
    <div
      className="ed-page"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        paddingTop: 'clamp(104px, 12vh, 132px)',
        paddingBottom: '48px',
      }}
    >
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
                onClick={() => setStep('email')}
                style={{
                  background: 'none',
                  border: 0,
                  padding: 0,
                  cursor: 'pointer',
                  color: 'var(--muted)',
                  fontFamily: 'var(--mono)',
                  fontSize: '10px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                }}
              >
                ← Change Email
              </button>
              <Link
                to="/Login"
                style={{ fontFamily: 'var(--mono)', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.06em' }}
              >
                Back to Sign In
              </Link>
            </>
          }
        />
      ) : (
        <div className="ed-card auth-glass-card" style={{ margin: 'auto 0' }}>
          <div style={{ marginBottom: '18px' }}>{stepHeader}</div>

          <h1 className="auth-glass-card__title">Reset Password.</h1>
          <p style={{ margin: '0 0 28px', color: 'var(--ink-soft)', fontSize: '15px' }}>
            {step === 'email' && 'Enter your registered clinic email to receive a 6-digit recovery code.'}
            {step === 'password' && 'Set a new password for your clinician account.'}
          </p>

          {step === 'email' && (
            <form onSubmit={handleRequestOTP} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div>
                <label className="ed-label" htmlFor="fp-email">Email Address</label>
                <input
                  id="fp-email"
                  type="email"
                  className="ed-input"
                  placeholder="doctor@clinic.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="ed-btn" disabled={loading} style={{ width: '100%' }}>
                <span>{loading ? 'Sending OTP…' : 'Send Recovery Code'}</span>
                <span aria-hidden="true">↗</span>
              </button>
            </form>
          )}

          {step === 'password' && (
            <form onSubmit={handleResetPassword} style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
              <div>
                <label className="ed-label" htmlFor="fp-new-pwd">
                  <span>New Password</span>
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      background: 'none',
                      border: 0,
                      padding: 0,
                      cursor: 'pointer',
                      fontFamily: 'var(--mono)',
                      fontSize: '10px',
                      textTransform: 'uppercase',
                      color: 'var(--muted)',
                    }}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </label>
                <input
                  id="fp-new-pwd"
                  type={showPassword ? 'text' : 'password'}
                  className="ed-input"
                  placeholder="Minimum 6 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="ed-label" htmlFor="fp-confirm-pwd">Confirm Password</label>
                <input
                  id="fp-confirm-pwd"
                  type={showPassword ? 'text' : 'password'}
                  className="ed-input"
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="ed-btn" disabled={loading} style={{ width: '100%' }}>
                <span>{loading ? 'Resetting…' : 'Update Password'}</span>
                <span aria-hidden="true">↗</span>
              </button>
            </form>
          )}

          <div
            style={{
              marginTop: '24px',
              paddingTop: '18px',
              borderTop: '1px solid var(--line)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            <Link
              to="/Login"
              style={{ fontFamily: 'var(--mono)', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.06em' }}
            >
              ← Back to Sign In
            </Link>
            {step === 'password' && (
              <button
                type="button"
                onClick={() => setStep('otp')}
                style={{
                  background: 'none',
                  border: 0,
                  padding: 0,
                  cursor: 'pointer',
                  color: 'var(--muted)',
                  fontFamily: 'var(--mono)',
                  fontSize: '10px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                }}
              >
                Re-enter Code →
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default ForgotPassword;
