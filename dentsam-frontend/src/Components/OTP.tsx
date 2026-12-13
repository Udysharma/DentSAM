import axios from 'axios';
import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { apiUrl } from '../config/api';

function OTP(props: { email: string | null }) {
  const [otpValues, setOtpValues] = useState<string[]>(Array(6).fill(''));
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const navigate = useNavigate();
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (!props.email) {
      navigate('/Register', { replace: true });
    }
  }, [props.email, navigate]);

  if (!props.email) return null;

  const handleChange = (index: number, value: string) => {
    if (isNaN(Number(value))) return;
    const next = [...otpValues];
    next[index] = value;
    setOtpValues(next);
    if (value !== '' && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (otpValues[index] === '' && index > 0) {
        inputRefs.current[index - 1]?.focus();
      } else {
        const next = [...otpValues];
        next[index] = '';
        setOtpValues(next);
      }
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').slice(0, 6).split('');
    if (pastedData.some((char) => isNaN(Number(char)))) return;

    const next = [...otpValues];
    pastedData.forEach((char, i) => {
      if (i < 6) next[i] = char;
    });
    setOtpValues(next);
    const nextIndex = Math.min(pastedData.length, 5);
    inputRefs.current[nextIndex]?.focus();
  };

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const code = otpValues.join('');
    if (code.length !== 6) {
      toast.error('Please enter a valid 6-digit OTP.');
      return;
    }
    setLoading(true);
    try {
      const res = await axios.post(apiUrl('/api/auth/verify'), {
        email: props.email,
        OTP: code,
      });
      const token = res.data.token;
      if (token) {
        localStorage.setItem('token', token);
        sessionStorage.setItem('token', token);
      }
      sessionStorage.removeItem('dentsam_pending_email');
      toast.success('Email verified successfully.');
      navigate('/MainFunctions', { replace: true });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Verification failed');
    } finally {
      setLoading(false);
    }
  }

  async function resend() {
    setResendLoading(true);
    try {
      await axios.post(apiUrl('/api/auth/generateNewOTP'), {
        email: props.email,
      });
      toast.success('New OTP sent to your email.');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to send OTP');
    } finally {
      setResendLoading(false);
    }
  }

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
        <p className="section-number">Verification / 6-digit code</p>
        <h1
          style={{
            margin: '0 0 12px',
            fontSize: 'clamp(36px, 5vw, 56px)',
            fontWeight: 560,
            letterSpacing: '-0.06em',
            lineHeight: 0.9,
          }}
        >
          Verify Email.
        </h1>
        <p style={{ margin: '0 0 32px', color: 'var(--ink-soft)', fontSize: '15px' }}>
          Enter the 6-digit confirmation code dispatched to <strong>{props.email}</strong>.
        </p>

        <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '10px' }}>
            {otpValues.map((val, i) => (
              <input
                key={i}
                ref={(el) => {
                  inputRefs.current[i] = el;
                }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={val}
                onChange={(e) => handleChange(i, e.target.value)}
                onKeyDown={(e) => handleKeyDown(i, e)}
                onPaste={handlePaste}
                autoComplete="off"
                aria-label={`OTP digit ${i + 1}`}
                style={{
                  height: '60px',
                  textAlign: 'center',
                  fontFamily: 'var(--mono)',
                  fontSize: '22px',
                  fontWeight: 600,
                  border: '1px solid var(--ink)',
                  background: 'var(--paper)',
                  color: 'var(--ink)',
                  outline: 'none',
                }}
              />
            ))}
          </div>

          <button
            type="submit"
            className="ed-btn"
            disabled={loading || otpValues.join('').length !== 6}
            style={{ width: '100%' }}
          >
            <span>{loading ? 'Verifying…' : 'Verify & Continue'}</span>
            <span aria-hidden="true">↗</span>
          </button>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontFamily: 'var(--mono)',
              fontSize: '10px',
              textTransform: 'uppercase',
            }}
          >
            <span style={{ color: 'var(--muted)' }}>No code received?</span>
            <button
              type="button"
              onClick={resend}
              disabled={resendLoading || loading}
              style={{
                background: 'none',
                border: 0,
                padding: 0,
                cursor: 'pointer',
                color: 'var(--red)',
                fontWeight: 600,
                textDecoration: 'underline',
              }}
            >
              {resendLoading ? 'Sending…' : 'Resend OTP'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default OTP;
