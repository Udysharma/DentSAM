import axios from "axios";
import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { apiUrl } from '../config/api';
import { motion } from "framer-motion";

function OTP(props: any) {
    const [otpValues, setOtpValues] = useState<string[]>(Array(6).fill(""));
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

        const newOtpValues = [...otpValues];
        newOtpValues[index] = value;
        setOtpValues(newOtpValues);

        if (value !== "" && index < 5) {
            inputRefs.current[index + 1]?.focus();
        }
    };

    const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Backspace") {
            if (otpValues[index] === "" && index > 0) {
                inputRefs.current[index - 1]?.focus();
            } else {
                const newOtpValues = [...otpValues];
                newOtpValues[index] = "";
                setOtpValues(newOtpValues);
            }
        }
    };

    const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
        e.preventDefault();
        const pastedData = e.clipboardData.getData("text").slice(0, 6).split("");
        if (pastedData.some(char => isNaN(Number(char)))) return;
        
        const newOtpValues = [...otpValues];
        pastedData.forEach((char, i) => {
            if (i < 6) newOtpValues[i] = char;
        });
        setOtpValues(newOtpValues);
        
        const nextIndex = Math.min(pastedData.length, 5);
        inputRefs.current[nextIndex]?.focus();
    };

    async function onSubmit(e: any) {
        e?.preventDefault();
        const OTP = otpValues.join("");
        if (OTP.length !== 6) {
            alert("Please enter a valid 6-digit OTP.");
            return;
        }

        setLoading(true);

        try {
            const res = await axios.post(apiUrl('/api/auth/verify'), {
                email: props.email,
                OTP
            });

            const token = res.data.token;
            if (token) {
                localStorage.setItem('token', token);
                sessionStorage.setItem('token', token);
            }
            // Clear the persisted pending-verification email
            sessionStorage.removeItem('dentsam_pending_email');

            setLoading(false);
            alert('Verification successful!');
            navigate("/MainFunctions", { replace: true });
        } catch (err: any) {
            setLoading(false);
            alert(err.response?.data?.message || 'Verification failed');
        }
    }

    async function resend(e: any) {
        e?.preventDefault();
        setResendLoading(true);

        try {
            const { data } = await axios.post(apiUrl('/api/auth/generateNewOTP'), {
                email: props.email
            });
            setResendLoading(false);
            if (data?.otpCode && typeof data.otpCode === 'string' && data.otpCode.length === 6) {
                setOtpValues(data.otpCode.split(''));
                alert(`New OTP sent! Your code is: ${data.otpCode}`);
            } else {
                alert('New OTP sent to your email!');
            }
        } catch (err: any) {
            setResendLoading(false);
            alert(err.response?.data?.message || 'Failed to send OTP');
        }
    }

    return (
        <div className="login-container">
            <div className="tilt-wrap">
                <motion.div 
                    className="login-card"
                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={{ duration: 0.5, ease: "easeOut" }}
                >
                    <div className="scan-line"></div>
                    
                    <div className="login-header">
                        <div className="logo-container">
                            <div className="orbit-ring"></div>
                            <div className="pulse-ring"></div>
                            <svg className="logo-icon" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M21.2 8.4c.5.38.8.97.8 1.6v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V10a2 2 0 0 1 .8-1.6l8-6a2 2 0 0 1 2.4 0l8 6Z"></path>
                                <path d="m22 10-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 10"></path>
                            </svg>
                        </div>
                        <motion.h1 
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2 }}
                        >
                            Verify Email
                        </motion.h1>
                        <motion.p
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.3 }}
                        >
                            We sent a 6-digit code to <strong>{props.email}</strong>
                        </motion.p>
                    </div>

                    <form className="login-form" onSubmit={onSubmit}>
                        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', margin: '1.5rem 0' }}>
                            {otpValues.map((val, i) => (
                                <input
                                    key={i}
                                    ref={(el) => (inputRefs.current[i] = el)}
                                    type="text"
                                    inputMode="numeric"
                                    maxLength={1}
                                    value={val}
                                    onChange={(e) => handleChange(i, e.target.value)}
                                    onKeyDown={(e) => handleKeyDown(i, e)}
                                    onPaste={handlePaste}
                                    autoComplete="off"
                                    style={{
                                        width: '3.25rem',
                                        height: '3.75rem',
                                        fontSize: '1.5rem',
                                        textAlign: 'center',
                                        borderRadius: '0.5rem',
                                        border: '1.5px solid var(--app-input-border)',
                                        background: 'var(--app-input-bg)',
                                        color: 'var(--app-text)',
                                        outline: 'none',
                                        transition: 'all 0.2s',
                                        fontWeight: 600,
                                        boxShadow: 'var(--app-shadow-sm)'
                                    }}
                                    onFocus={(e) => {
                                        e.target.style.borderColor = 'var(--app-accent)';
                                        e.target.style.boxShadow = 'var(--app-shadow-glow)';
                                        e.target.style.background = 'var(--app-surface)';
                                    }}
                                    onBlur={(e) => {
                                        e.target.style.borderColor = 'var(--app-input-border)';
                                        e.target.style.boxShadow = 'var(--app-shadow-sm)';
                                        e.target.style.background = 'var(--app-input-bg)';
                                    }}
                                />
                            ))}
                        </div>

                        <button 
                            className="submit-button" 
                            type="submit"
                            disabled={loading || otpValues.join("").length !== 6}
                        >
                            {loading ? <div className="spinner"></div> : 'Verify & Continue'}
                        </button>

                        <div className="signup-link" style={{ marginTop: '1rem' }}>
                            Didn't receive the code?{' '}
                            <button
                                type="button"
                                onClick={resend}
                                disabled={resendLoading || loading}
                                style={{
                                    background: 'none',
                                    border: 'none',
                                    color: 'var(--app-accent)',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                    padding: 0,
                                    fontSize: 'inherit',
                                    textDecoration: 'none',
                                    transition: 'color 0.2s'
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.textDecoration = 'underline'}
                                onMouseLeave={(e) => e.currentTarget.style.textDecoration = 'none'}
                            >
                                {resendLoading ? 'Sending...' : 'Click to resend'}
                            </button>
                        </div>
                    </form>
                </motion.div>
            </div>
        </div>
    );
}

export default OTP;