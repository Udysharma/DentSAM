import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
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
      const { data } = await axios.post(apiUrl('/api/auth/forgot-password'), { email });
      if (data?.otpCode) {
        setOtp(data.otpCode);
        alert(`OTP sent! Your verification code is: ${data.otpCode}`);
      } else {
        alert('OTP sent to your email!');
      }
      setStep('otp');
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) {
      alert('Please enter 6-digit OTP');
      return;
    }
    setStep('password');
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (newPassword.length < 6) {
      alert('Password must be at least 6 characters');
      return;
    }

    if (newPassword !== confirmPassword) {
      alert('Passwords do not match!');
      return;
    }

    setLoading(true);

    try {
      await axios.post(apiUrl('/api/auth/reset-password'), {
        email,
        OTP: otp,
        newPassword,
      });
      alert('Password reset successful! Please login with your new password.');
      navigate('/login');
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    setLoading(true);
    try {
      const { data } = await axios.post(apiUrl('/api/auth/forgot-password'), { email });
      if (data?.otpCode) {
        setOtp(data.otpCode);
        alert(`New OTP sent! Your code is: ${data.otpCode}`);
      } else {
        alert('New OTP sent to your email!');
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="forgot-password-container">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');

        .forgot-password-container {
          min-height: 100vh;
          background: var(--app-bg);
          font-family: 'Inter', sans-serif;
          padding: 40px 20px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .reset-card {
          max-width: 500px;
          width: 100%;
          background: var(--app-surface);
          border-radius: 24px;
          padding: 40px;
          box-shadow: var(--app-shadow);
          border: 1px solid var(--app-border);
        }

        .reset-header {
          text-align: center;
          margin-bottom: 32px;
        }

        .icon-wrapper {
          width: 80px;
          height: 80px;
          margin: 0 auto 20px;
          background: linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 2.5rem;
          color: #ffffff;
        }

        .reset-title {
          font-size: 1.75rem;
          font-weight: 700;
          color: var(--app-text);
          margin-bottom: 8px;
        }

        .reset-subtitle {
          font-size: 0.95rem;
          color: var(--app-muted);
        }

        .steps-indicator {
          display: flex;
          justify-content: center;
          gap: 12px;
          margin-bottom: 32px;
        }

        .step-dot {
          width: 12px;
          height: 12px;
          border-radius: 50%;
          background: var(--app-border);
          transition: all 0.3s;
        }

        .step-dot.active {
          background: var(--app-accent);
          width: 32px;
          border-radius: 6px;
        }

        .form-group {
          margin-bottom: 20px;
        }

        .form-label {
          display: block;
          font-size: 0.875rem;
          font-weight: 600;
          color: var(--app-text);
          margin-bottom: 8px;
        }

        .input-wrapper {
          position: relative;
        }

        .form-input {
          width: 100%;
          padding: 12px 16px;
          border: 2px solid var(--app-input-border);
          border-radius: 12px;
          font-size: 0.95rem;
          transition: all 0.2s;
          background: var(--app-input-bg);
          color: var(--app-text);
        }

        .form-input:focus {
          outline: none;
          border-color: #14b8c8;
          box-shadow: 0 0 0 4px rgba(20, 184, 200, 0.12);
        }

        .toggle-password {
          position: absolute;
          right: 12px;
          top: 50%;
          transform: translateY(-50%);
          background: none;
          border: none;
          cursor: pointer;
          padding: 8px;
          color: #94a3b8;
        }

        .submit-button {
          width: 100%;
          padding: 14px;
          background: linear-gradient(135deg, #14b8c8 0%, #0d8a96 100%);
          color: white;
          border: none;
          border-radius: 12px;
          font-size: 1rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s;
        }

        .submit-button:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 8px 20px rgba(20, 184, 200, 0.24);
        }

        .submit-button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .back-link {
          text-align: center;
          margin-top: 20px;
        }

        .back-link a {
          color: #8be7f0;
          text-decoration: none;
          font-size: 0.875rem;
          transition: color 0.2s;
        }

        .back-link a:hover {
          color: #d7fbff;
          text-decoration: underline;
        }

        .resend-button {
          background: none;
          border: none;
          color: #8be7f0;
          text-decoration: underline;
          cursor: pointer;
          font-size: 0.875rem;
          margin-top: 12px;
        }

        .resend-button:hover {
          color: #d7fbff;
        }

        .info-box {
          background: rgba(20,184,200,0.08);
          border: 1px solid rgba(20,184,200,0.18);
          border-radius: 12px;
          padding: 12px 16px;
          margin-bottom: 20px;
          font-size: 0.875rem;
          color: #d7fbff;
        }

        .otp-input {
          text-align: center;
          font-size: 1.5rem;
          letter-spacing: 8px;
          font-weight: 600;
        }

        .password-requirements {
          font-size: 0.75rem;
          color: #94a3b8;
          margin-top: 6px;
        }
      `}</style>

      <div className="reset-card">
        <div className="reset-header">
          <div className="icon-wrapper">
            {step === 'email' && '🔐'}
            {step === 'otp' && '📧'}
            {step === 'password' && '🔑'}
          </div>
          <h2 className="reset-title">
            {step === 'email' && 'Forgot Password?'}
            {step === 'otp' && 'Verify OTP'}
            {step === 'password' && 'Set New Password'}
          </h2>
          <p className="reset-subtitle">
            {step === 'email' && "Enter your email to receive a reset code"}
            {step === 'otp' && "Enter the 6-digit code sent to your email"}
            {step === 'password' && "Create a new password for your account"}
          </p>
        </div>

        <div className="steps-indicator">
          <div className={`step-dot ${step === 'email' ? 'active' : ''}`} />
          <div className={`step-dot ${step === 'otp' ? 'active' : ''}`} />
          <div className={`step-dot ${step === 'password' ? 'active' : ''}`} />
        </div>

        {/* Step 1: Email */}
        {step === 'email' && (
          <form onSubmit={handleRequestOTP}>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input
                type="email"
                className="form-input"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="submit-button" disabled={loading}>
              {loading ? 'Sending OTP...' : 'Send Reset Code'}
            </button>
          </form>
        )}

        {/* Step 2: OTP */}
        {step === 'otp' && (
          <form onSubmit={handleVerifyOTP}>
            <div className="info-box">
              OTP sent to: <strong>{email}</strong>
              {otp && (
                <div style={{ marginTop: '10px', padding: '10px', background: 'rgba(20, 184, 200, 0.15)', borderRadius: '10px', textAlign: 'center', border: '1px dashed #14b8c8' }}>
                  <span style={{ fontSize: '0.85rem', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Verification Code (Auto-Detected):</span>
                  <strong style={{ fontSize: '1.4rem', letterSpacing: '4px', color: '#38bdf8' }}>{otp}</strong>
                </div>
              )}
            </div>
            <div className="form-group">
              <label className="form-label">Enter 6-Digit OTP</label>
              <input
                type="text"
                className="form-input otp-input"
                placeholder="000000"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                maxLength={6}
                required
              />
              <button
                type="button"
                className="resend-button"
                onClick={handleResendOTP}
                disabled={loading}
              >
                Resend OTP
              </button>
            </div>
            <button type="submit" className="submit-button" disabled={loading}>
              Verify OTP
            </button>
          </form>
        )}

        {/* Step 3: New Password */}
        {step === 'password' && (
          <form onSubmit={handleResetPassword}>
            <div className="form-group">
              <label className="form-label">New Password</label>
              <div className="input-wrapper">
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  placeholder="Enter new password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="toggle-password"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? '👁️' : '👁️‍🗨️'}
                </button>
              </div>
              <div className="password-requirements">
                Password must be at least 6 characters
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Confirm Password</label>
              <input
                type={showPassword ? 'text' : 'password'}
                className="form-input"
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="submit-button" disabled={loading}>
              {loading ? 'Resetting...' : 'Reset Password'}
            </button>
          </form>
        )}

        <div className="back-link">
          <a href="/login">← Back to Login</a>
        </div>
      </div>
    </div>
  );
}

export default ForgotPassword;