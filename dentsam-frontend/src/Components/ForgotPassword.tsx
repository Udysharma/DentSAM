import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { apiUrl } from '../config/api';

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

  const handleVerifyOTP = (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) {
      toast.error('Please enter the 6-digit OTP.');
      return;
    }
    setStep('password');
  };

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

  const handleResendOTP = async () => {
    setLoading(true);
    try {
      await axios.post(apiUrl('/api/auth/forgot-password'), { email });
      toast.success('New OTP sent to your email.');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to resend OTP.');
    } finally {
      setLoading(false);
    }
  };

  const stepIndex = step === 'email' ? 1 : step === 'otp' ? 2 : 3;

  return (
    <div
      className="ed-page"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          width: 'min(520px, calc(100vw - 32px))',
          border: '1px solid var(--ink)',
          background: 'var(--bone)',
          padding: 'clamp(28px, 5vw, 48px)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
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
                  background: n <= stepIndex ? 'var(--red)' : 'var(--line)',
                  transition: 'width 200ms ease',
                }}
              />
            ))}
          </div>
        </div>

        <h1
          style={{
            margin: '0 0 12px',
            fontSize: 'clamp(36px, 5vw, 54px)',
            fontWeight: 560,
            letterSpacing: '-0.06em',
            lineHeight: 0.9,
          }}
        >
          Reset Password.
        </h1>
        <p style={{ margin: '0 0 28px', color: 'var(--ink-soft)', fontSize: '15px' }}>
          {step === 'email' && 'Enter your registered clinic email to receive a 6-digit recovery code.'}
          {step === 'otp' && `Enter the 6-digit code sent to ${email}.`}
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

        {step === 'otp' && (
          <form onSubmit={handleVerifyOTP} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div>
              <label className="ed-label" htmlFor="fp-otp">6-Digit OTP</label>
              <input
                id="fp-otp"
                type="text"
                className="ed-input"
                style={{ fontFamily: 'var(--mono)', fontSize: '24px', letterSpacing: '0.3em' }}
                placeholder="000000"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                required
              />
            </div>
            <button type="submit" className="ed-btn" disabled={loading || otp.length !== 6} style={{ width: '100%' }}>
              <span>Continue to Password</span>
              <span aria-hidden="true">→</span>
            </button>
            <button
              type="button"
              onClick={handleResendOTP}
              disabled={loading}
              style={{
                background: 'none',
                border: 0,
                padding: 0,
                cursor: 'pointer',
                fontFamily: 'var(--mono)',
                fontSize: '10px',
                textTransform: 'uppercase',
                textDecoration: 'underline',
                alignSelf: 'flex-start',
              }}
            >
              Resend OTP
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

        <div style={{ marginTop: '24px', paddingTop: '18px', borderTop: '1px solid var(--line)' }}>
          <Link
            to="/Login"
            style={{ fontFamily: 'var(--mono)', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.06em' }}
          >
            ← Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}

export default ForgotPassword;
