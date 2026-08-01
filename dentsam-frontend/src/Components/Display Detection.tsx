import axios from "axios";
import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useForm } from "react-hook-form";
import { useLocation, useNavigate } from 'react-router-dom';
import { apiUrl } from '../config/api';
import { CLASS_DATA, getRec } from '../config/constants';


interface Detection {
  box: number[];
  label: string;
  conf: number;
  mask: number[][];
  features: Record<string, number> | null;
}

function DisplayDetection() {
  const location = useLocation();
  const navigate = useNavigate();

  // xray is passed via navigate('/DisplayDetection', { state: { xray: {...} } })
  const xray = (location.state as any)?.xray || null;

  const baseURL = apiUrl(`/api/dentists/xrays/${xray?._id}/comments`);
  const { register, handleSubmit, formState: { errors }, reset } = useForm();
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);
  const [viewMode, setViewMode] = useState<'box' | 'mask' | 'combined'>('combined');
  const [minConf, setMinConf] = useState(0); // 0–100 percentage threshold
  const [copied, setCopied] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const canvasWrapRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  // All hooks MUST be declared before any conditional return (React rules)
  const detections: Detection[] = useMemo(() => xray?.detectionResult || [], [xray?.detectionResult]);

  // Filter detections by confidence threshold
  const visibleDetections = useMemo(
    () => detections.filter(d => d.conf * 100 >= minConf),
    [detections, minConf]
  );

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;

    // Draw original image
    ctx.drawImage(img, 0, 0);

    // Draw detections
    visibleDetections.forEach((item, i) => {
      const data = CLASS_DATA[item.label] || { color: "#ffffff" };
      const color = data.color;
      const [x1, y1, x2, y2] = item.box;

      ctx.save();

      // --- MASK ---
      if ((viewMode === 'mask' || viewMode === 'combined') && item.mask && item.mask.length > 0) {
        ctx.beginPath();
        ctx.moveTo(item.mask[0][0], item.mask[0][1]);
        for (let j = 1; j < item.mask.length; j++) {
          ctx.lineTo(item.mask[j][0], item.mask[j][1]);
        }
        ctx.closePath();
        ctx.fillStyle = color + "33";
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = color;
        ctx.stroke();
      }

      // --- BOX ---
      if (viewMode === 'box' || viewMode === 'combined') {
        ctx.strokeStyle = color;
        ctx.lineWidth = i === selectedIndex ? 3 : 1.5;
        ctx.setLineDash([5, 3]);
        ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
        ctx.setLineDash([]);
      }

      // --- LABEL ---
      ctx.font = "600 11px 'Inter', sans-serif";
      const text = `${item.label} ${(item.conf * 100).toFixed(0)}%`;
      const textWidth = ctx.measureText(text).width + 8;

      ctx.fillStyle = color;
      ctx.fillRect(x1, y1 - 20, textWidth, 20);

      ctx.fillStyle = "#fff";
      ctx.textBaseline = "middle";
      ctx.fillText(text, x1 + 4, y1 - 10);

      ctx.restore();
    });
  }, [visibleDetections, viewMode, selectedIndex]);

  useEffect(() => {
    if (!xray?.imageUrl) return;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = xray.imageUrl;
    img.onload = () => {
      imgRef.current = img;
      drawCanvas();
    };
  }, [xray?.imageUrl, drawCanvas]);

  useEffect(() => {
    drawCanvas();
  }, [viewMode, selectedIndex, minConf, drawCanvas]);

  // Fullscreen handler
  const handleFullscreen = useCallback(() => {
    const el = canvasWrapRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  }, []);

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handler);
    return () => document.removeEventListener('fullscreenchange', handler);
  }, []);

  // Guard: if navigated here without data, show friendly message
  // (declared AFTER all hooks to avoid rules-of-hooks violation)
  if (!xray) {
    return (
      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center', minHeight: 'calc(100dvh - var(--navbar-h))',
        background: 'var(--app-bg)', gap: '1rem', padding: '2rem'
      }}>
        <p style={{ color: 'var(--app-muted)', fontSize: '1rem' }}>
          No X-ray data available. Please view X-rays from a patient record.
        </p>
        <button className="app-btn app-btn-primary" onClick={() => navigate('/ViewPatient')}>
          ← Back to Patient Search
        </button>
      </div>
    );
  }

  // ==========================================
  // COMMENT SUBMIT
  // ==========================================
  async function onSubmit(data: any) {
    setLoading(true);
    setSaved(false);
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    const authToken = token?.startsWith('Bearer ') ? token : `Bearer ${token}`;
    const config = {
      headers: { authorization: authToken || '' },
    };
    try {
      await axios.post(baseURL, data, config);
      setSaved(true);
      reset();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Something went wrong!');
    } finally {
      setLoading(false);
    }
  }

  // Count findings by label (from visible detections only)
  const findingCounts: Record<string, number> = {};
  visibleDetections.forEach(d => {
    findingCounts[d.label] = (findingCounts[d.label] || 0) + 1;
  });

  const selectedDetection = selectedIndex >= 0 ? visibleDetections[selectedIndex] : null;
  const selectedData = selectedDetection ? CLASS_DATA[selectedDetection.label] : null;

  // Copy feature data to clipboard
  const handleCopyFeatures = () => {
    if (!selectedDetection?.features) return;
    const text = Object.entries(selectedDetection.features)
      .map(([k, v]) => `${k}: ${v}`)
      .join('\n');
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="detect-container">

      {/* Page Header */}
      <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: 'clamp(1.4rem, 3vw, 2rem)', fontWeight: 700, color: 'var(--app-text)', margin: 0 }}>
          🦷 Detection Results
        </h2>
        <p style={{ color: 'var(--app-muted)', marginTop: '0.4rem', fontSize: '0.9rem' }}>
          AI-powered dental X-ray analysis
          {detections.length > 0 && (
            <span style={{ marginLeft: '0.5rem', color: 'var(--app-accent)', fontWeight: 600 }}>
              · {visibleDetections.length} of {detections.length} findings shown
            </span>
          )}
        </p>
      </div>

      {/* Main layout */}
      <div style={{
        display: 'flex', gap: '1.25rem',
        maxWidth: '1400px', margin: '0 auto',
        flexWrap: 'wrap', alignItems: 'flex-start',
      }}>

        {/* ── LEFT PANEL ── */}
        <div style={{ flex: '1 1 600px', display: 'flex', flexDirection: 'column', gap: '1rem' }}>

          {/* X-Ray Canvas Card */}
          <div className="detect-card">
            <div className="detect-card-header">
              <span style={{ color: 'var(--app-text)', fontWeight: 600, fontSize: '0.88rem' }}>
                📷 X-Ray Analysis
              </span>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                {/* View mode toggle */}
                <div style={{ display: 'flex' }}>
                  <button className={`detect-mode-btn${viewMode === 'box' ? ' active' : ''}`} onClick={() => setViewMode('box')}>☐ Box</button>
                  <button className={`detect-mode-btn${viewMode === 'mask' ? ' active' : ''}`} onClick={() => setViewMode('mask')}>◇ Mask</button>
                  <button className={`detect-mode-btn${viewMode === 'combined' ? ' active' : ''}`} onClick={() => setViewMode('combined')}>⊞ Both</button>
                </div>

                {/* Fullscreen button */}
                <button
                  className="fullscreen-btn"
                  onClick={handleFullscreen}
                  title={isFullscreen ? 'Exit fullscreen' : 'View fullscreen'}
                  aria-label="Toggle fullscreen"
                >
                  {isFullscreen ? (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="14" height="14">
                      <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 0 2-2h3M3 16h3a2 2 0 0 0 2 2v3"/>
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="14" height="14">
                      <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Confidence slider bar */}
            <div style={{ padding: '0.6rem 1rem', borderBottom: '1px solid var(--app-border)', background: 'var(--app-surface-2)', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span style={{ fontSize: '0.72rem', color: 'var(--app-muted)', fontWeight: 600, whiteSpace: 'nowrap', fontFamily: 'monospace' }}>
                MIN CONF
              </span>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={minConf}
                onChange={e => {
                  const v = Number(e.target.value);
                  setMinConf(v);
                  setSelectedIndex(-1);
                  // Update CSS custom property for slider fill
                  e.target.style.setProperty('--conf-pct', `${v}%`);
                }}
                className="conf-slider"
                style={{ '--conf-pct': `${minConf}%` } as React.CSSProperties}
                aria-label="Minimum confidence threshold"
              />
              <span style={{
                fontSize: '0.75rem', fontWeight: 700, fontFamily: 'monospace',
                color: 'var(--app-accent)', minWidth: '2.5rem', textAlign: 'right'
              }}>
                {minConf}%
              </span>
            </div>

            <div className="detect-card-body" ref={canvasWrapRef} style={{
              background: 'var(--app-bg)',
              ...(isFullscreen ? { position: 'fixed', inset: 0, zIndex: 9999, background: '#000', padding: '2rem' } : {})
            }}>
              {xray?.imageUrl ? (
                <canvas
                  ref={canvasRef}
                  onClick={(e) => {
                    const canvas = canvasRef.current;
                    if (!canvas) return;
                    const rect = canvas.getBoundingClientRect();
                    const scaleX = canvas.width / rect.width;
                    const scaleY = canvas.height / rect.height;
                    const x = (e.clientX - rect.left) * scaleX;
                    const y = (e.clientY - rect.top) * scaleY;

                    for (let i = visibleDetections.length - 1; i >= 0; i--) {
                      const [bx1, by1, bx2, by2] = visibleDetections[i].box;
                      if (x >= bx1 && x <= bx2 && y >= by1 && y <= by2) {
                        setSelectedIndex(i);
                        return;
                      }
                    }
                    setSelectedIndex(-1);
                  }}
                  style={{ maxWidth: '100%', maxHeight: '500px', objectFit: 'contain', borderRadius: '8px', cursor: 'crosshair' }}
                />
              ) : (
                <div style={{ textAlign: 'center', padding: '60px' }}>
                  <div style={{ fontSize: '3rem', marginBottom: '12px' }}>📷</div>
                  <p style={{ color: 'var(--app-muted)' }}>No X-Ray image loaded</p>
                </div>
              )}
            </div>
          </div>

          {/* Findings List */}
          {visibleDetections.length > 0 && (
            <div className="detect-panel">
              <h4 style={{ color: 'var(--app-muted)', fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', margin: '0 0 10px', letterSpacing: '0.06em' }}>
                🔍 Detected Conditions ({visibleDetections.length})
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {visibleDetections.map((d, i) => {
                  const data = CLASS_DATA[d.label] || { color: '#fff' };
                  return (
                    <div
                      key={i}
                      className={`detect-finding-row${selectedIndex === i ? ' selected' : ''}`}
                      onClick={() => setSelectedIndex(i)}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: data.color, display: 'inline-block', flexShrink: 0 }} />
                        <span style={{ color: 'var(--app-text)', fontWeight: 500, fontSize: '0.875rem' }}>{d.label}</span>
                      </div>
                      <span style={{
                        background: data.color + '22', color: data.color,
                        padding: '2px 10px', borderRadius: '20px',
                        fontSize: '0.72rem', fontWeight: 700,
                      }}>
                        {(d.conf * 100).toFixed(0)}%
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Empty / healthy state */}
          {visibleDetections.length === 0 && xray && (
            <div className="detect-panel" style={{ textAlign: 'center', padding: '1.5rem' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>✅</div>
              <p style={{ color: 'var(--app-success)', fontWeight: 600, margin: 0 }}>
                {minConf > 0
                  ? `No findings above ${minConf}% confidence. Try lowering the threshold.`
                  : 'No dental anomalies detected — Healthy!'}
              </p>
            </div>
          )}
        </div>

        {/* ── RIGHT PANEL ── */}
        <div style={{ flex: '1 1 340px', display: 'flex', flexDirection: 'column', gap: '1rem' }}>

          {/* Selected Detection Detail */}
          {selectedDetection && selectedData && (
            <div className="detect-detail-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ width: '14px', height: '14px', borderRadius: '50%', background: selectedData.color, display: 'inline-block' }} />
                  <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: 'var(--app-text)' }}>
                    {selectedDetection.label}
                  </h3>
                </div>
                <span style={{
                  background: 'var(--app-surface-2)', border: '1px solid var(--app-border)',
                  padding: '4px 12px', borderRadius: '8px', fontSize: '0.875rem',
                  fontWeight: 700, color: selectedData.color, fontFamily: 'monospace',
                }}>
                  {(selectedDetection.conf * 100).toFixed(1)}%
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--app-border)', fontSize: '0.875rem' }}>
                <span style={{ color: 'var(--app-muted)' }}>Severity</span>
                <span style={{ fontWeight: 700, color: selectedData.color }}>{selectedData.sev}</span>
              </div>

              <div style={{ padding: '8px 0', fontSize: '0.875rem' }}>
                <span style={{ color: 'var(--app-muted)', display: 'block', marginBottom: '6px' }}>Clinical Suggestion</span>
                <p style={{ color: 'var(--app-text-secondary)', margin: 0, lineHeight: 1.6 }}>{getRec(selectedData, selectedDetection.conf)}</p>
              </div>

              {/* Feature Analysis */}
              {selectedDetection.features && (
                <div className="detect-features-box">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ color: 'var(--app-muted)', fontSize: '0.72rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Feature Analysis
                    </span>
                    <button
                      onClick={handleCopyFeatures}
                      title="Copy features to clipboard"
                      style={{
                        background: 'none', border: 'none', cursor: 'pointer',
                        color: copied ? 'var(--app-success)' : 'var(--app-muted)',
                        fontSize: '0.72rem', fontWeight: 600, padding: '2px 6px',
                        borderRadius: '4px', transition: 'color 0.2s',
                        fontFamily: 'monospace',
                      }}
                    >
                      {copied ? '✓ Copied' : '⧉ Copy'}
                    </button>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px', fontSize: '0.72rem' }}>
                    {Object.entries(selectedDetection.features).map(([key, val]) => (
                      <div key={key} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid var(--app-border)' }}>
                        <span style={{ color: 'var(--app-muted)' }}>{key}</span>
                        <span style={{ color: 'var(--app-text)', fontFamily: 'monospace' }}>{val}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Doctor's Comment */}
          <div className="detect-comment-card">
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--app-text)', margin: 0 }}>
              💬 Doctor's Comment
            </h3>
            <p style={{ color: 'var(--app-muted)', fontSize: '0.8rem', marginTop: '6px', marginBottom: '1.25rem' }}>
              Add your diagnosis and recommendations
            </p>

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--app-muted)', marginBottom: '8px' }}>
                Comment
              </label>
              <textarea
                className="detect-textarea"
                placeholder="Enter your diagnosis, observations, and treatment recommendations..."
                rows={5}
                style={{ borderColor: errors.comment ? 'var(--app-danger)' : undefined }}
                {...register("comment", { required: "Comment is required" })}
              />
              {errors.comment && (
                <span style={{ color: 'var(--app-danger)', fontSize: '0.8rem', marginTop: '4px', display: 'block' }}>
                  ⚠️ {errors.comment.message as string}
                </span>
              )}
            </div>

            <button className="detect-save-btn" onClick={handleSubmit(onSubmit)} disabled={loading}>
              {loading ? '⏳ Saving...' : '💾 Save Comment'}
            </button>

            {saved && (
              <div className="detect-success-box">
                ✅ Comment saved successfully!
              </div>
            )}
          </div>

          {/* Summary Stats */}
          {visibleDetections.length > 0 && (
            <div className="detect-stats-card">
              <h4 style={{ color: 'var(--app-muted)', fontSize: '0.72rem', fontWeight: 600, textTransform: 'uppercase', margin: '0 0 10px', letterSpacing: '0.05em' }}>
                Summary
              </h4>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {Object.entries(findingCounts).map(([label, count]) => {
                  const data = CLASS_DATA[label] || { color: '#fff' };
                  return (
                    <div key={label} style={{
                      display: 'flex', alignItems: 'center', gap: '6px',
                      background: data.color + '15', border: `1px solid ${data.color}33`,
                      borderRadius: '20px', padding: '4px 12px',
                    }}>
                      <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: data.color }} />
                      <span style={{ fontSize: '0.72rem', color: data.color, fontWeight: 600 }}>{label}: {count}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default DisplayDetection;