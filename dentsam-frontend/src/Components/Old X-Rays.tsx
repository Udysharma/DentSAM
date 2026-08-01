import { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import api from '../lib/axiosInstance';

interface Detection {
  label: string;
  conf: number;
  box?: number[];
  mask?: number[][];
}

interface XRay {
  _id: string;
  imageUrl: string;
  xrayDate?: string;
  detectionResult?: Detection[];
  detectionComment?: string;
}

export default function ViewXrays() {
  const location = useLocation();
  const navigate = useNavigate();

  const [xrays, setXrays] = useState<XRay[]>((location.state as any)?.xrays || []);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<XRay | null>(null);
  const [lightbox, setLightbox] = useState<{ url: string; label: string } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  // Close lightbox on Escape
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape') setLightbox(null);
  }, []);
  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // Guard: if navigated here without data (e.g. direct URL)
  if (xrays.length === 0 && !deletingId) {
    return (
      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center', minHeight: 'calc(100dvh - var(--navbar-h))',
        background: 'var(--app-bg)', gap: '1.25rem', padding: '2rem',
      }}>
        <div style={{ opacity: 0.7, textAlign: 'center' }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ width: '4.5rem', height: '4.5rem', marginBottom: '1rem', color: 'var(--app-accent)' }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15a4.5 4.5 0 0 0 4.5 4.5H18a3.75 3.75 0 0 0 1.956-6.966m-1.956 6.966c.075-.407.1-.815.1-1.22 0-3.98-3.234-7.2-7.2-7.2-3.74 0-6.818 2.85-7.142 6.502a3.75 3.75 0 0 0-4.896 4.382ZM12 5.25v7.5m0-7.5 3 3m-3-3-3 3" />
          </svg>
          <p style={{ color: 'var(--app-muted)', fontSize: '0.95rem', fontWeight: 500 }}>
            No X-ray reports available for this patient.
          </p>
        </div>
        <button className="app-btn app-btn-secondary" onClick={() => navigate('/ViewPatient')}>
          ← Back to Patient Search
        </button>
      </div>
    );
  }

  // ── Delete X-ray ──────────────────────────────────────────────
  async function handleDeleteXray(xray: XRay) {
    setDeletingId(xray._id);
    try {
      await api.delete(`/api/dentists/xrays/${xray._id}`);
      setXrays(prev => prev.filter(x => x._id !== xray._id));
      setConfirmDelete(null);
    } catch (err: any) {
      setToast(err.response?.data?.error || 'Failed to delete X-ray. Please try again.');
    } finally {
      setDeletingId(null);
    }
  }

  // ── PDF Report ────────────────────────────────────────────────
  function downloadPDF(xray: XRay, idx: number) {
    const doc = new jsPDF();

    doc.setFillColor(14, 165, 233);
    doc.rect(0, 0, 210, 28, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('DentSAM — Dental X-Ray Report', 14, 12);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 22);
    if (xray.xrayDate) doc.text(`X-Ray Date: ${new Date(xray.xrayDate).toLocaleDateString()}`, 120, 22);

    doc.setTextColor(0, 0, 0);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(`X-Ray #${idx + 1}`, 14, 40);

    if (xray.detectionResult && xray.detectionResult.length > 0) {
      const rows = xray.detectionResult.map(d => [d.label, `${(d.conf * 100).toFixed(1)}%`]);
      autoTable(doc, {
        startY: 46,
        head: [['Condition', 'Confidence']],
        body: rows,
        headStyles: { fillColor: [14, 165, 233] },
      });
    } else {
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text('No anomalies detected — Healthy!', 14, 50);
    }

    if (xray.detectionComment) {
      const finalY = (doc as any).lastAutoTable?.finalY || 60;
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text("Doctor's Note:", 14, finalY + 12);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.text(xray.detectionComment, 14, finalY + 20, { maxWidth: 180 });
    }

    doc.save(`xray-report-${idx + 1}.pdf`);
  }

  return (
    <div style={{
      background: 'var(--app-bg)',
      minHeight: 'calc(100dvh - var(--navbar-h))',
      padding: 'clamp(1.5rem, 4vw, 2.5rem)',
      fontFamily: "'Inter', sans-serif",
    }}>
      <style>{`
        /* Lightbox */
        .xr-lightbox-overlay {
          position: fixed; inset: 0; z-index: 10000;
          background: rgba(0,0,0,0.92);
          backdrop-filter: blur(10px);
          display: flex; flex-direction: column;
          align-items: center; justify-content: center;
          animation: lbFadeIn 0.22s ease both;
          padding: 1.5rem;
        }
        @keyframes lbFadeIn {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        .xr-lightbox-img {
          max-width: min(90vw, 900px);
          max-height: 80dvh;
          object-fit: contain;
          border-radius: 12px;
          border: 1px solid rgba(6,182,212,0.2);
          box-shadow: 0 0 60px rgba(6,182,212,0.1);
          animation: lbScaleIn 0.25s cubic-bezier(0.16,1,0.3,1) both;
        }
        @keyframes lbScaleIn {
          from { transform: scale(0.92); opacity: 0; }
          to   { transform: scale(1); opacity: 1; }
        }
        .xr-lightbox-bar {
          display: flex; align-items: center; justify-content: space-between;
          width: min(90vw, 900px); margin-bottom: 14px;
          color: rgba(255,255,255,0.75); font-size: 0.82rem; font-weight: 500;
          font-family: 'Inter', sans-serif;
        }
        .xr-lightbox-close {
          background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.18);
          color: white; border-radius: 8px; padding: 6px 14px;
          cursor: pointer; font-size: 0.82rem; font-weight: 600;
          transition: background 0.18s;
        }
        .xr-lightbox-close:hover { background: rgba(255,255,255,0.2); }
        .xr-lightbox-actions {
          margin-top: 14px; display: flex; gap: 10px;
        }
        .xr-lightbox-btn {
          background: rgba(6,182,212,0.15); border: 1px solid rgba(6,182,212,0.3);
          color: var(--app-accent, #06b6d4); border-radius: 8px; padding: 8px 18px;
          cursor: pointer; font-size: 0.84rem; font-weight: 600;
          font-family: 'Inter', sans-serif;
          transition: all 0.18s;
        }
        .xr-lightbox-btn:hover { background: rgba(6,182,212,0.25); }

        /* Toast */
        .xr-toast {
          position: fixed; top: 84px; left: 50%; transform: translateX(-50%);
          display: flex; align-items: center; gap: 10px;
          padding: 12px 20px; border-radius: 10px;
          font-size: 0.87rem; font-weight: 500; z-index: 9999;
          background: rgba(239,68,68,0.12); border: 1px solid rgba(239,68,68,0.3);
          color: #f87171; white-space: nowrap; max-width: 90vw;
          box-shadow: 0 8px 32px rgba(0,0,0,0.2);
          animation: toastSlideIn 0.3s cubic-bezier(0.16,1,0.3,1) both;
          font-family: 'Inter', sans-serif;
        }
        @keyframes toastSlideIn {
          from { opacity: 0; transform: translateX(-50%) translateY(-12px); }
          to   { opacity: 1; transform: translateX(-50%) translateY(0); }
        }

        /* Thumbnail hover caret */
        .xr-thumb-wrap { position: relative; cursor: zoom-in; border-radius: 0.75rem; overflow: hidden; border: 1px solid var(--app-border); }
        .xr-thumb-overlay {
          position: absolute; inset: 0;
          background: rgba(6,182,212,0.1);
          display: flex; align-items: center; justify-content: center;
          opacity: 0; transition: opacity 0.2s;
          font-size: 1.1rem; color: white; font-weight: 600; gap: 8px;
          font-family: 'Inter', sans-serif;
        }
        .xr-thumb-wrap:hover .xr-thumb-overlay { opacity: 1; }
        .xr-zoom-badge {
          background: rgba(0,0,0,0.55); padding: 6px 12px; border-radius: 6px;
          display: flex; align-items: center; gap: 6px; backdrop-filter: blur(4px);
          border: 1px solid rgba(6,182,212,0.3);
        }
      `}</style>

      {/* Error toast */}
      {toast && (
        <div className="xr-toast">
          ⚠️ {toast}
        </div>
      )}

      {/* Lightbox */}
      {lightbox && (
        <div className="xr-lightbox-overlay" onClick={() => setLightbox(null)}>
          <div className="xr-lightbox-bar" onClick={e => e.stopPropagation()}>
            <span>🔍 {lightbox.label}</span>
            <button className="xr-lightbox-close" onClick={() => setLightbox(null)}>✕ Close (Esc)</button>
          </div>
          <img
            src={lightbox.url}
            alt={lightbox.label}
            className="xr-lightbox-img"
            onClick={e => e.stopPropagation()}
          />
          <div className="xr-lightbox-actions" onClick={e => e.stopPropagation()}>
            <button
              className="xr-lightbox-btn"
              onClick={() => {
                const link = document.createElement('a');
                link.href = lightbox.url;
                link.download = `${lightbox.label.replace(/\s/g, '_')}.jpg`;
                link.click();
              }}
            >
              ⬇ Download Image
            </button>
          </div>
        </div>
      )}

      <div style={{ maxWidth: '56rem', margin: '0 auto' }}>

        {/* Header */}
        <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <button className="app-btn app-btn-secondary" onClick={() => navigate(-1)} style={{ flexShrink: 0 }}>
            ← Back
          </button>
          <h2 style={{
            fontFamily: "'Inter', sans-serif", fontSize: 'clamp(1.2rem, 2.5vw, 1.5rem)',
            fontWeight: 700, color: 'var(--app-text)', margin: 0, flex: 1,
          }}>
            Patient X-Rays
            <span style={{ marginLeft: '0.75rem', fontSize: '0.8rem', color: 'var(--app-muted)', fontWeight: 400 }}>
              {xrays.length} record{xrays.length !== 1 ? 's' : ''}
            </span>
          </h2>
        </div>

        {/* X-Ray cards */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {xrays.map((xray, idx) => (
            <div key={xray._id} className={`app-card anim-fade-up stagger-${(idx % 6) + 1}`}>

              {/* Card header */}
              <div style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                <span style={{ fontWeight: 700, color: 'var(--app-text)', fontSize: '0.95rem' }}>
                  📋 X-Ray #{idx + 1}
                </span>
                {xray.xrayDate && (
                  <span style={{ fontSize: '0.78rem', color: 'var(--app-muted)', fontFamily: 'monospace' }}>
                    {new Date(xray.xrayDate).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })}
                  </span>
                )}
              </div>

              {/* Image — click to lightbox, button to open AI viewer */}
              {xray.imageUrl ? (
                <div
                  className="xr-thumb-wrap"
                  onClick={() => setLightbox({ url: xray.imageUrl, label: `X-Ray #${idx + 1}` })}
                  title="Click to enlarge"
                >
                  <img
                    src={xray.imageUrl}
                    alt={`X-Ray #${idx + 1}`}
                    style={{ width: '100%', objectFit: 'contain', maxHeight: '28rem', background: '#000', display: 'block' }}
                  />
                  <div className="xr-thumb-overlay">
                    <div className="xr-zoom-badge">
                      🔎 Click to Enlarge
                    </div>
                  </div>
                </div>
              ) : (
                <div style={{
                  height: '10rem', borderRadius: '0.75rem', background: 'var(--app-surface-2)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--app-muted)',
                }}>Image unavailable</div>
              )}

              {/* Detection findings */}
              {xray.detectionResult && xray.detectionResult.length > 0 && (
                <div style={{ marginTop: '1rem' }}>
                  <p style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--app-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: '0.5rem' }}>
                    AI Findings ({xray.detectionResult.length})
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                    {Array.from(new Set(xray.detectionResult.map(d => d.label))).map(label => (
                      <span key={label} className="app-badge app-badge-accent">{label}</span>
                    ))}
                  </div>
                </div>
              )}

              {/* Doctor comment */}
              {xray.detectionComment && (
                <div className="app-info-item" style={{ marginTop: '1rem' }}>
                  <div className="app-info-label">Doctor's Note</div>
                  <div className="app-info-value">{xray.detectionComment}</div>
                </div>
              )}

              {/* Actions */}
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1.25rem', flexWrap: 'wrap' }}>
                <button
                  className="app-btn app-btn-primary app-btn-sm"
                  style={{ flex: 1 }}
                  onClick={() => navigate('/DisplayDetection', { state: { xray } })}
                >
                  🔍 Open in AI Viewer
                </button>
                <button
                  className="app-btn app-btn-secondary app-btn-sm"
                  style={{ flex: 1 }}
                  onClick={() => downloadPDF(xray, idx)}
                >
                  📄 Download PDF
                </button>
                {xray.imageUrl && (
                  <button
                    className="app-btn app-btn-secondary app-btn-sm"
                    style={{ flexShrink: 0 }}
                    onClick={() => setLightbox({ url: xray.imageUrl, label: `X-Ray #${idx + 1}` })}
                    title="View full image"
                  >
                    🔎
                  </button>
                )}
                <button
                  className="app-btn app-btn-danger app-btn-sm"
                  onClick={() => setConfirmDelete(xray)}
                  disabled={deletingId === xray._id}
                  style={{ flexShrink: 0 }}
                >
                  🗑
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Delete confirmation modal */}
      {confirmDelete && (
        <div style={{
          position: 'fixed', inset: 0, background: 'var(--app-overlay)',
          backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center',
          justifyContent: 'center', zIndex: 9999, padding: '1rem',
        }}>
          <div className="app-card anim-scale-in" style={{ maxWidth: '22rem', width: '100%', textAlign: 'center' }}>
            <div style={{ fontSize: '3rem', marginBottom: '0.75rem' }}>🗑️</div>
            <h3 style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, color: 'var(--app-text)', margin: '0 0 0.5rem' }}>
              Delete this X-Ray?
            </h3>
            <p style={{ color: 'var(--app-muted)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
              This X-ray and its AI analysis will be <strong style={{ color: 'var(--app-text)' }}>permanently deleted</strong>. This cannot be undone.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
              <button className="app-btn app-btn-secondary" onClick={() => setConfirmDelete(null)}>Cancel</button>
              <button
                className="app-btn app-btn-danger"
                onClick={() => handleDeleteXray(confirmDelete)}
                disabled={deletingId !== null}
              >
                {deletingId ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
