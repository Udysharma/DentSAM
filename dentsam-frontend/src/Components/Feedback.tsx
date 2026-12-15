import axios from 'axios';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { apiUrl } from '../config/api';

const RATING_LABELS = ['', 'Poor', 'Fair', 'Good', 'Very Good', 'Excellent'];

function Feedback() {
  const baseURL = apiUrl('/api/dentists/feedback');
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm();
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const navigate = useNavigate();

  async function onSubmit(data: any) {
    if (rating === 0) {
      toast.warning('Please select a rating before submitting.');
      return;
    }
    setLoading(true);

    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    const authToken = token?.startsWith('Bearer ') ? token : `Bearer ${token}`;

    try {
      await axios.post(baseURL, { ...data, rating }, { headers: { authorization: authToken } });
      setLoading(false);
      setSubmitted(true);
      reset();
      setRating(0);
      toast.success('Feedback submitted.');
      setTimeout(() => navigate('/MainFunctions', { replace: true }), 2000);
    } catch (err: any) {
      setLoading(false);
      toast.error(err.response?.data?.error || 'Something went wrong. Please try again.');
    }
  }

  return (
    <div>
      <section className="page-intro">
        <p className="section-number">Platform feedback / clinician notes</p>
        <h1>Share Feedback.</h1>
        <p className="page-intro__lead">
          Report radiograph edge cases, suggest clinical workflow improvements, or rate your
          diagnostic experience.
        </p>
      </section>

      <div className="ed-shell" style={{ padding: '48px 0 96px', maxWidth: '720px' }}>
        {submitted ? (
          <div style={{ border: '1px solid var(--ink)', background: 'var(--paper)', padding: '40px' }}>
            <p className="section-number" style={{ color: 'var(--green)' }}>
              <span className="live-dot" aria-hidden="true" />
              Received
            </p>
            <h2 style={{ margin: '0 0 12px', fontSize: '36px', letterSpacing: '-0.04em' }}>
              Thank you for the review.
            </h2>
            <p style={{ margin: 0, color: 'var(--ink-soft)' }}>
              Returning to clinical workspace…
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
            <div>
              <span className="ed-label">
                <span>Experience Rating</span>
                {(hoveredRating || rating) > 0 && (
                  <span style={{ color: 'var(--red)' }}>{RATING_LABELS[hoveredRating || rating]}</span>
                )}
              </span>
              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                {[1, 2, 3, 4, 5].map((index) => {
                  const active = index <= (hoveredRating || rating);
                  return (
                    <button
                      key={index}
                      type="button"
                      onClick={() => setRating(index)}
                      onMouseEnter={() => setHoveredRating(index)}
                      onMouseLeave={() => setHoveredRating(0)}
                      aria-label={`Rate ${index} stars`}
                      style={{
                        width: '52px',
                        height: '52px',
                        borderRadius: '14px',
                        border: '1px solid ' + (active ? 'var(--ink)' : 'var(--line)'),
                        background: active ? 'var(--ink)' : 'transparent',
                        color: active ? 'var(--bone)' : 'var(--muted)',
                        fontSize: '20px',
                        cursor: 'pointer',
                        transition: 'background 150ms ease, color 150ms ease',
                      }}
                    >
                      ★
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="ed-label" htmlFor="fb-category">Category</label>
              <select
                id="fb-category"
                className={`ed-select${errors.category ? ' error' : ''}`}
                {...register('category', { required: true })}
              >
                <option value="">Select a category</option>
                <option value="ui">User Interface</option>
                <option value="detection">X-Ray Detection</option>
                <option value="performance">Performance</option>
                <option value="feature">Feature Request</option>
                <option value="bug">Bug Report</option>
                <option value="other">Other</option>
              </select>
              {errors.category && <span className="ed-error">Please select a category</span>}
            </div>

            <div>
              <label className="ed-label" htmlFor="fb-text">Notes &amp; Observations</label>
              <textarea
                id="fb-text"
                className={`ed-textarea${errors.feedback ? ' error' : ''}`}
                rows={5}
                placeholder="Write your clinical feedback here…"
                {...register('feedback', {
                  required: 'Feedback is required',
                  minLength: { value: 10, message: 'Please write at least 10 characters' },
                })}
              />
              {errors.feedback && <span className="ed-error">{errors.feedback.message as string}</span>}
            </div>

            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <button type="submit" className="ed-btn" disabled={loading}>
                <span>{loading ? 'Submitting…' : 'Submit Feedback'}</span>
                <span aria-hidden="true">↗</span>
              </button>
              <button type="button" className="ed-btn ed-btn--ghost" onClick={() => navigate('/MainFunctions')}>
                <span>Cancel</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default Feedback;
