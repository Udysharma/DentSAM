import { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import api from '../lib/axiosInstance';
import {
  getCachedPatient,
  getCachedXrays,
  invalidateClinicCache,
  setCachedPatient,
  setCachedXrays,
} from '../lib/clinicCache';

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
  createdAt?: string;
  detectionResult?: Detection[];
  detectionComment?: string;
  taggedTeeth?: string[];
}

export default function ViewXrays() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const routeState = (location.state as any) || {};
  const clinicId: string | number | undefined = searchParams.get('clinicId') || routeState.clinicId;
  const cachedXrays = clinicId ? getCachedXrays<XRay>(clinicId) : null;
  const initialXrays: XRay[] =
    Array.isArray(routeState.xrays) && routeState.xrays.length > 0
      ? routeState.xrays
      : cachedXrays ?? [];

  const cachedPatient = clinicId ? getCachedPatient<any>(clinicId) : null;
  const cachedPatientName = cachedPatient
    ? [cachedPatient.firstName, cachedPatient.middleName, cachedPatient.lastName].filter(Boolean).join(' ')
    : undefined;

  const [patientName, setPatientName] = useState<string | undefined>(
    routeState.patientName || cachedPatientName
  );

  const [xrays, setXrays] = useState<XRay[]>(initialXrays);
  const [loading, setLoading] = useState<boolean>(Boolean(clinicId && initialXrays.length === 0));
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<XRay | null>(null);
  const [lightbox, setLightbox] = useState<{ url: string; label: string } | null>(null);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      setLightbox(null);
      setConfirmDelete(null);
    }
  }, []);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  useEffect(() => {
    if (clinicId) {
      if (initialXrays.length === 0) {
        setLoading(true);
      }
      Promise.allSettled([
        api.get(`/api/dentists/patients/${clinicId}/xrays`),
        api.get(`/api/dentists/patients/${clinicId}`),
      ])
        .then(([xRes, pRes]) => {
          if (xRes.status === 'fulfilled' && Array.isArray(xRes.value.data)) {
            setXrays(xRes.value.data);
            setCachedXrays(clinicId, xRes.value.data);
          }
          if (pRes.status === 'fulfilled' && pRes.value.data) {
            const p = pRes.value.data;
            setCachedPatient(clinicId, p);
            const name = [p.firstName, p.middleName, p.lastName].filter(Boolean).join(' ');
            if (name) setPatientName(name);
          }
        })
        .finally(() => setLoading(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clinicId]);

  if (loading) {
    return (
      <div className="ed-page" style={{ display: 'grid', placeItems: 'center' }}>
        <p className="section-number" style={{ margin: 0 }}>Loading clinic radiographs…</p>
      </div>
    );
  }

  if (xrays.length === 0 && !deletingId) {
    return (
      <div className="ed-page" style={{ display: 'grid', placeItems: 'center' }}>
        <div className="empty-state" style={{ maxWidth: '480px' }}>
          <p>No X-ray reports available for this patient.</p>
          <button
            type="button"
            className="ed-btn ed-btn--ghost"
            onClick={() => navigate(clinicId ? `/ViewPatient?clinicId=${clinicId}` : '/ViewPatient')}
          >
            <span>← Back to Patient Dossier</span>
          </button>
        </div>
      </div>
    );
  }

  async function handleDeleteXray(xray: XRay) {
    setDeletingId(xray._id);
    try {
      await api.delete(`/api/dentists/xrays/${xray._id}`);
      if (clinicId) {
        invalidateClinicCache(clinicId);
      } else {
        invalidateClinicCache();
      }
      setXrays((prev) => {
        const next = prev.filter((x) => x._id !== xray._id);
        if (clinicId) setCachedXrays(clinicId, next);
        return next;
      });
      setConfirmDelete(null);
      toast.success('X-ray deleted.');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to delete X-ray.');
    } finally {
      setDeletingId(null);
    }
  }

  async function downloadPDF(xray: XRay, idx: number) {
    const formattedFindings = (xray.detectionResult || []).map((d) => ({
      condition: d.label,
      confidence: d.conf,
    }));

    const scanDateRaw = xray.xrayDate || xray.createdAt;
    const { generateDentSamPdfReport } = await import('../utils/pdfGenerator');
    const doc = generateDentSamPdfReport({
      title: 'AI Diagnostic Report',
      patientInfo: {
        name: patientName || (clinicId ? `Patient #${clinicId}` : 'Patient'),
        clinicId,
        scanDate: scanDateRaw ? new Date(scanDateRaw).toLocaleDateString() : new Date().toLocaleDateString(),
        totalFindings: formattedFindings.length,
      },
      imageDataUrl: xray.imageUrl,
      findings: formattedFindings,
      taggedTeeth: xray.taggedTeeth,
      doctorNotes: xray.detectionComment,
    });

    doc.save(`xray-report-${idx + 1}.pdf`);
    toast.success('Diagnostic PDF downloaded.');
  }

  return (
    <div>
      {lightbox && (
        <div className="ed-modal-overlay" onClick={() => setLightbox(null)}>
          <div
            style={{ width: 'min(960px, 94vw)', display: 'flex', flexDirection: 'column', gap: '14px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#f1eee6', fontFamily: 'var(--mono)', fontSize: '11px' }}>
              <span>{lightbox.label}</span>
              <button type="button" className="ed-btn ed-btn--sm" onClick={() => setLightbox(null)}>
                Close (Esc)
              </button>
            </div>
            <img
              src={lightbox.url}
              alt={lightbox.label}
              style={{ width: '100%', maxHeight: '78svh', objectFit: 'contain', background: '#000', border: '1px solid #f1eee6' }}
            />
            <div>
              <button
                type="button"
                className="ed-btn ed-btn--sm"
                onClick={() => {
                  const link = document.createElement('a');
                  link.href = lightbox.url;
                  link.download = `${lightbox.label.replace(/\s/g, '_')}.jpg`;
                  link.click();
                }}
              >
                Download Image ↓
              </button>
            </div>
          </div>
        </div>
      )}

      <section className="page-intro">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <p className="section-number">
              Radiograph archive · {xrays.length} record{xrays.length !== 1 ? 's' : ''}
            </p>
            <h1>Patient X-Rays.</h1>
          </div>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button type="button" className="ed-btn ed-btn--ghost" onClick={() => navigate(-1)}>
              <span>← Back</span>
            </button>
            <button
              type="button"
              className="ed-btn"
              onClick={() =>
                navigate(clinicId ? `/CompareXrays?clinicId=${clinicId}` : '/CompareXrays', {
                  state: { clinicId },
                })
              }
            >
              <span>Compare Scans</span>
              <span aria-hidden="true">↗</span>
            </button>
          </div>
        </div>
      </section>

      <div className="ed-shell" style={{ padding: '40px 0 96px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(420px, 100%), 1fr))', gap: '20px' }}>
          {xrays.map((xray, idx) => (
            <article key={xray._id} className="ed-card" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="section-number" style={{ margin: 0 }}>Scan #{idx + 1}</span>
                {xray.xrayDate && (
                  <span style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)' }}>
                    {new Date(xray.xrayDate).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })}
                  </span>
                )}
              </div>

              {xray.imageUrl ? (
                <div
                  onClick={() => setLightbox({ url: xray.imageUrl, label: `X-Ray #${idx + 1}` })}
                  style={{ border: '1px solid var(--ink)', background: '#090908', cursor: 'zoom-in', overflow: 'hidden' }}
                >
                  <img
                    src={xray.imageUrl}
                    alt={`X-Ray #${idx + 1}`}
                    style={{ width: '100%', height: '280px', objectFit: 'contain' }}
                  />
                </div>
              ) : (
                <div style={{ height: '200px', border: '1px solid var(--line)', display: 'grid', placeItems: 'center', fontFamily: 'var(--mono)', fontSize: '11px' }}>
                  Image unavailable
                </div>
              )}

              {xray.detectionResult && xray.detectionResult.length > 0 && (
                <div>
                  <span className="section-number" style={{ marginBottom: '8px', display: 'block' }}>
                    AI Findings ({xray.detectionResult.length})
                  </span>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {Array.from(new Set(xray.detectionResult.map((d) => d.label))).map((label) => (
                      <span key={label} className="ed-badge">{label}</span>
                    ))}
                  </div>
                </div>
              )}

              {xray.detectionComment && (
                <div style={{ padding: '12px', borderLeft: '2px solid var(--ink)', background: 'var(--bone)', fontSize: '13px' }}>
                  <span className="section-number" style={{ marginBottom: '4px', display: 'block' }}>Doctor’s Note</span>
                  {xray.detectionComment}
                </div>
              )}

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: 'auto' }}>
                <button
                  type="button"
                  className="ed-btn ed-btn--sm"
                  style={{ flex: 1 }}
                  onClick={() => navigate('/DisplayDetection', { state: { xray } })}
                >
                  <span>Open AI Viewer</span>
                  <span aria-hidden="true">↗</span>
                </button>
                <button
                  type="button"
                  className="ed-btn ed-btn--ghost ed-btn--sm"
                  style={{ flex: 1 }}
                  onClick={() => downloadPDF(xray, idx)}
                >
                  <span>PDF Report</span>
                  <span aria-hidden="true">↓</span>
                </button>
                <button
                  type="button"
                  className="ed-btn ed-btn--danger ed-btn--sm"
                  onClick={() => setConfirmDelete(xray)}
                  disabled={deletingId === xray._id}
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>

      {confirmDelete && (
        <div className="ed-modal-overlay">
          <div className="ed-modal">
            <p className="section-number" style={{ color: 'var(--red)' }}>Destructive action</p>
            <h3 style={{ margin: '0 0 12px', fontSize: '28px', letterSpacing: '-0.04em' }}>Delete X-Ray?</h3>
            <p style={{ margin: '0 0 24px', color: 'var(--ink-soft)', fontSize: '15px' }}>
              This radiograph and its AI analysis will be permanently deleted.
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button type="button" className="ed-btn ed-btn--ghost" onClick={() => setConfirmDelete(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="ed-btn ed-btn--danger"
                onClick={() => handleDeleteXray(confirmDelete)}
                disabled={deletingId !== null}
              >
                {deletingId ? 'Deleting…' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
