import axios from 'axios';
import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { apiUrl } from '../config/api';

function Feedback() {
    const baseURL = apiUrl('/api/dentists/feedback');
    const { register, handleSubmit, formState: { errors }, reset } = useForm();
    const [rating, setRating] = useState(0);
    const [hoveredRating, setHoveredRating] = useState(0);
    const [loading, setLoading] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [toast, setToast] = useState<{ msg: string; type: 'error' | 'warn' } | null>(null);
    const navigate = useNavigate();

    // Auto-dismiss toast
    useEffect(() => {
        if (!toast) return;
        const t = setTimeout(() => setToast(null), 3500);
        return () => clearTimeout(t);
    }, [toast]);

    async function onSubmit(data: any) {
        if (rating === 0) {
            setToast({ msg: '⭐ Please select a star rating before submitting.', type: 'warn' });
            return;
        }
        setLoading(true);

        const token = localStorage.getItem('token') || sessionStorage.getItem('token');
        const authToken = token?.startsWith('Bearer ') ? token : `Bearer ${token}`;

        try {
            await axios.post(baseURL, { ...data, rating }, {
                headers: { authorization: authToken },
            });
            setLoading(false);
            setSubmitted(true);
            reset();
            setRating(0);
            setTimeout(() => navigate('/MainFunctions', { replace: true }), 2200);
        } catch (err: any) {
            setLoading(false);
            setToast({ msg: err.response?.data?.error || 'Something went wrong. Please try again.', type: 'error' });
        }
    }

    const ratingLabels = ['', 'Poor', 'Fair', 'Good', 'Very Good', 'Excellent'];
    const ratingColors = ['', '#ef4444', '#f97316', '#eab308', '#3b82f6', '#10b981'];

    return (
        <div style={styles.container}>
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap');
                * { box-sizing: border-box; }
                .star-btn {
                    background: none; border: none; cursor: pointer;
                    padding: 4px; transition: transform 0.2s;
                    font-size: 2.5rem; line-height: 1;
                }
                .star-btn:hover { transform: scale(1.25) rotate(-5deg); }
                .feedback-input {
                    width: 100%; padding: 14px 16px;
                    border: 1.5px solid var(--app-input-border);
                    background: var(--app-input-bg); color: var(--app-text);
                    border-radius: 12px; font-size: 0.95rem; resize: vertical;
                    transition: all 0.2s; font-family: 'Inter', sans-serif;
                }
                .feedback-input option { background: var(--app-surface); color: var(--app-text); }
                .feedback-input:focus {
                    outline: none; border-color: var(--app-accent);
                    box-shadow: 0 0 0 3px var(--app-accent-glow);
                }
                .submit-btn {
                    width: 100%; padding: 14px;
                    background: linear-gradient(135deg, var(--app-accent), var(--app-accent-2, #8b5cf6));
                    color: white; border: none; border-radius: 12px;
                    font-size: 1rem; font-weight: 600; cursor: pointer;
                    transition: all 0.25s cubic-bezier(0.16,1,0.3,1);
                    display: flex; align-items: center; justify-content: center; gap: 8px;
                    box-shadow: 0 4px 20px var(--app-accent-glow);
                    position: relative; overflow: hidden;
                }
                .submit-btn::after {
                    content: '';
                    position: absolute; inset: 0;
                    background: rgba(255,255,255,0.15);
                    transform: translateX(-110%) skewX(-8deg);
                    transition: transform 0.4s cubic-bezier(0.16,1,0.3,1);
                }
                .submit-btn:hover:not(:disabled)::after { transform: translateX(110%) skewX(-8deg); }
                .submit-btn:hover:not(:disabled) {
                    transform: translateY(-2px);
                    box-shadow: 0 8px 32px var(--app-accent-glow-strong);
                    filter: brightness(1.08);
                }
                .submit-btn:disabled { opacity: 0.55; cursor: not-allowed; }

                /* Spinner */
                .fb-spinner {
                    width: 18px; height: 18px;
                    border: 2.5px solid rgba(255,255,255,0.3);
                    border-top-color: white;
                    border-radius: 50%;
                    animation: spin 0.75s linear infinite;
                    flex-shrink: 0;
                }
                @keyframes spin { to { transform: rotate(360deg); } }

                /* Toast */
                .fb-toast {
                    position: fixed; top: 84px; left: 50%; transform: translateX(-50%);
                    display: flex; align-items: center; gap: 10px;
                    padding: 12px 20px; border-radius: 10px;
                    font-size: 0.87rem; font-weight: 500; z-index: 9999;
                    box-shadow: 0 8px 32px rgba(0,0,0,0.2);
                    animation: toastIn 0.3s cubic-bezier(0.16,1,0.3,1) both;
                    white-space: nowrap; max-width: 90vw;
                    font-family: 'Inter', sans-serif;
                }
                .fb-toast.error {
                    background: var(--app-danger-bg, rgba(239,68,68,0.12));
                    border: 1px solid var(--app-danger-border, rgba(239,68,68,0.3));
                    color: var(--app-danger, #f87171);
                }
                .fb-toast.warn {
                    background: rgba(245,158,11,0.12);
                    border: 1px solid rgba(245,158,11,0.3);
                    color: #fbbf24;
                }
                @keyframes toastIn {
                    from { opacity: 0; transform: translateX(-50%) translateY(-12px); }
                    to   { opacity: 1; transform: translateX(-50%) translateY(0); }
                }

                /* Success animation */
                @keyframes successPop {
                    0%   { transform: scale(0.5) rotate(-10deg); opacity: 0; }
                    60%  { transform: scale(1.15) rotate(5deg); }
                    100% { transform: scale(1) rotate(0deg); opacity: 1; }
                }
                .success-icon { animation: successPop 0.55s cubic-bezier(0.34,1.56,0.64,1) both; }
            `}</style>

            {/* Toast notification */}
            {toast && (
                <div className={`fb-toast ${toast.type}`}>
                    {toast.type === 'error' ? '⚠️' : '⭐'} {toast.msg}
                </div>
            )}

            <div style={styles.bgDecor1} />
            <div style={styles.bgDecor2} />

            <div style={styles.wrapper}>

                {/* Header */}
                <div style={styles.header}>
                    <div style={styles.headerIcon}>💬</div>
                    <h1 style={styles.title}>Share Your Feedback</h1>
                    <p style={styles.subtitle}>Help us improve DentSAM with your valuable feedback</p>
                </div>

                <div style={styles.card}>

                    {submitted ? (
                        <div style={styles.successBox}>
                            <div className="success-icon" style={{ fontSize: '4rem', marginBottom: '16px' }}>🎉</div>
                            <h3 style={{ color: 'var(--app-success, #34d399)', fontWeight: 700, margin: 0 }}>
                                Thank you for your feedback!
                            </h3>
                            <p style={{ color: 'var(--app-muted)', marginTop: '8px', fontSize: '0.9rem' }}>
                                Redirecting to dashboard...
                            </p>
                            {/* Progress bar */}
                            <div style={{ marginTop: 20, height: 3, background: 'var(--app-border)', borderRadius: 2, overflow: 'hidden' }}>
                                <div style={{
                                    height: '100%',
                                    background: 'linear-gradient(90deg, var(--app-accent), var(--app-accent-2, #8b5cf6))',
                                    borderRadius: 2,
                                    animation: 'progressFill 2.2s linear forwards',
                                }} />
                            </div>
                            <style>{`@keyframes progressFill { from { width: 0 } to { width: 100% } }`}</style>
                        </div>
                    ) : (
                        <>
                            {/* Star Rating */}
                            <div style={styles.ratingSection}>
                                <label style={styles.label}>How would you rate your experience?</label>
                                <div style={styles.starsRow}>
                                    {[1, 2, 3, 4, 5].map((index) => (
                                        <button
                                            key={index}
                                            type="button"
                                            className="star-btn"
                                            onClick={() => setRating(index)}
                                            onMouseEnter={() => setHoveredRating(index)}
                                            onMouseLeave={() => setHoveredRating(0)}
                                        >
                                            <span style={{
                                                color: index <= (hoveredRating || rating)
                                                    ? ratingColors[hoveredRating || rating]
                                                    : 'var(--app-border)',
                                                transition: 'color 0.15s, transform 0.15s',
                                                display: 'block',
                                                transform: index <= (hoveredRating || rating) ? 'scale(1.1)' : 'scale(1)',
                                            }}>
                                                ★
                                            </span>
                                        </button>
                                    ))}
                                </div>
                                {(hoveredRating || rating) > 0 && (
                                    <div style={{
                                        marginTop: '8px', fontWeight: 700,
                                        color: ratingColors[hoveredRating || rating],
                                        fontSize: '0.95rem', letterSpacing: '0.02em',
                                    }}>
                                        {ratingLabels[hoveredRating || rating]}
                                    </div>
                                )}
                            </div>

                            {/* Category */}
                            <div style={styles.formGroup}>
                                <label style={styles.label}>Category</label>
                                <select
                                    className="feedback-input"
                                    {...register('category', { required: true })}
                                    style={{ cursor: 'pointer' }}
                                >
                                    <option value="">Select a category</option>
                                    <option value="ui">User Interface</option>
                                    <option value="detection">X-Ray Detection</option>
                                    <option value="performance">Performance</option>
                                    <option value="feature">Feature Request</option>
                                    <option value="bug">Bug Report</option>
                                    <option value="other">Other</option>
                                </select>
                                {errors.category && (
                                    <span style={styles.errorText}>⚠️ Please select a category</span>
                                )}
                            </div>

                            {/* Feedback Text */}
                            <div style={styles.formGroup}>
                                <label style={styles.label}>Your Feedback</label>
                                <textarea
                                    className="feedback-input"
                                    placeholder="Share your thoughts, suggestions, or report issues..."
                                    rows={5}
                                    {...register('feedback', { required: true, minLength: 10 })}
                                    style={errors.feedback ? { borderColor: '#ef4444' } : {}}
                                />
                                {errors.feedback && (
                                    <span style={styles.errorText}>⚠️ Please enter at least 10 characters</span>
                                )}
                            </div>

                            {/* Submit */}
                            <button
                                className="submit-btn"
                                onClick={handleSubmit(onSubmit)}
                                disabled={loading}
                            >
                                {loading ? (
                                    <>
                                        <span className="fb-spinner" />
                                        Submitting...
                                    </>
                                ) : (
                                    '📤 Submit Feedback'
                                )}
                            </button>

                            {/* Cancel */}
                            <button
                                type="button"
                                onClick={() => navigate('/MainFunctions')}
                                style={styles.cancelBtn}
                            >
                                ← Back to Dashboard
                            </button>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}

const styles: { [key: string]: React.CSSProperties } = {
    container: {
        minHeight: 'calc(100dvh - var(--navbar-h))',
        background: 'var(--app-bg)',
        padding: '40px 20px',
        position: 'relative',
        overflow: 'hidden',
        fontFamily: "'Inter', sans-serif",
    },
    bgDecor1: {
        position: 'absolute',
        width: '400px', height: '400px', borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(6, 182, 212, 0.08) 0%, transparent 70%)',
        top: '-100px', right: '-100px', pointerEvents: 'none',
    },
    bgDecor2: {
        position: 'absolute',
        width: '300px', height: '300px', borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(139, 92, 246, 0.08) 0%, transparent 70%)',
        bottom: '-50px', left: '-50px', pointerEvents: 'none',
    },
    wrapper: { maxWidth: '580px', margin: '0 auto', position: 'relative', zIndex: 1 },
    header: { textAlign: 'center', marginBottom: '32px' },
    headerIcon: { fontSize: '3rem', marginBottom: '12px' },
    title: {
        fontSize: 'clamp(1.5rem, 4vw, 2rem)', fontWeight: 800,
        color: 'var(--app-text)', margin: 0, letterSpacing: '-0.03em',
    },
    subtitle: { color: 'var(--app-muted)', fontSize: '0.95rem', marginTop: '8px' },
    card: {
        background: 'var(--app-surface)', borderRadius: '20px',
        padding: 'clamp(1.5rem, 5vw, 2.25rem)',
        boxShadow: 'var(--app-shadow)', border: '1px solid var(--app-border)',
        position: 'relative', overflow: 'hidden',
    },
    ratingSection: {
        textAlign: 'center', marginBottom: '24px', padding: '20px 16px',
        background: 'var(--app-surface-2)', borderRadius: '14px',
        border: '1px solid var(--app-border)',
    },
    starsRow: { display: 'flex', justifyContent: 'center', gap: '4px', marginTop: '12px' },
    formGroup: { marginBottom: '18px' },
    label: {
        display: 'block', fontSize: '0.82rem', fontWeight: 600,
        color: 'var(--app-text)', marginBottom: '8px',
        textTransform: 'uppercase', letterSpacing: '0.06em',
    },
    errorText: { color: 'var(--app-danger, #ef4444)', fontSize: '0.78rem', marginTop: '6px', display: 'block' },
    successBox: { textAlign: 'center', padding: '40px 20px' },
    cancelBtn: {
        width: '100%', padding: '12px', background: 'none',
        border: '1.5px solid var(--app-border)', borderRadius: '12px',
        fontSize: '0.9rem', color: 'var(--app-muted)', cursor: 'pointer',
        marginTop: '10px', transition: 'all 0.2s', fontFamily: "'Inter', sans-serif",
    },
};

export default Feedback;