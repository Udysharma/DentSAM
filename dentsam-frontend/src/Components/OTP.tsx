import axios from 'axios';
import { useCallback, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { apiUrl } from '../config/api';
import OtpVerifyCard from '../theme/OtpVerifyCard';
import '../theme/doctorAuth.css';

function OTP(props: { email: string | null }) {
  const navigate = useNavigate();

  useEffect(() => {
    if (!props.email) {
      navigate('/Register', { replace: true });
    }
  }, [props.email, navigate]);

  const handleVerify = useCallback(
    async (code: string) => {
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
      } catch (err: unknown) {
        const message =
          axios.isAxiosError(err) && err.response?.data?.message
            ? String(err.response.data.message)
            : 'Verification failed';
        toast.error(message);
        throw new Error(message);
      }
    },
    [props.email]
  );

  const handleVerified = useCallback(() => {
    navigate('/MainFunctions', { replace: true });
  }, [navigate]);

  const handleResend = useCallback(async () => {
    try {
      await axios.post(apiUrl('/api/auth/generateNewOTP'), {
        email: props.email,
      });
      toast.success('New OTP sent to your email.');
    } catch (err: unknown) {
      const message =
        axios.isAxiosError(err) && err.response?.data?.message
          ? String(err.response.data.message)
          : 'Failed to send OTP';
      toast.error(message);
      throw new Error(message);
    }
  }, [props.email]);

  if (!props.email) return null;

  return (
    <div className="dap-root">
      <div className="dap-bg" aria-hidden="true" />
      <div className="dap-vignette" aria-hidden="true" />

      <Link to="/Register" className="dap-corner-pill dap-home-pill">
        <span aria-hidden="true">←</span>
        <span>Back to Register</span>
      </Link>

      <main className="dap-stage">
        <OtpVerifyCard
          target={props.email}
          onVerify={handleVerify}
          onVerified={handleVerified}
          onResend={handleResend}
        />
      </main>
    </div>
  );
}

export default OTP;
