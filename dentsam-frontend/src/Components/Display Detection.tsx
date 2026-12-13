import axios from 'axios';
import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { apiUrl } from '../config/api';
import { CLASS_DATA, getRec } from '../config/constants';
import Odontogram from './Odontogram';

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

  const xray = (location.state as any)?.xray || null;

  const baseURL = apiUrl(`/api/dentists/xrays/${xray?._id}/comments`);
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm();
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);
  const [viewMode, setViewMode] = useState<'box' | 'mask' | 'combined'>('combined');
  const [minConf, setMinConf] = useState(0);
  const [copied, setCopied] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [taggedTeeth, setTaggedTeeth] = useState<string[]>([]);

  const toggleTooth = (fdi: string) => {
    setTaggedTeeth((prev) =>
      prev.includes(fdi) ? prev.filter((t) => t !== fdi) : [...prev, fdi].sort()
    );
  };

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const canvasWrapRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const detections: Detection[] = useMemo(() => xray?.detectionResult || [], [xray?.detectionResult]);

  const visibleDetections = useMemo(
    () => detections.filter((d) => d.conf * 100 >= minConf),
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
    ctx.drawImage(img, 0, 0);

    visibleDetections.forEach((item, i) => {
      const data = CLASS_DATA[item.label] || { color: '#ff3126' };
      const color = data.color;
      const [x1, y1, x2, y2] = item.box;
      ctx.save();

      if ((viewMode === 'mask' || viewMode === 'combined') && item.mask && item.mask.length > 0) {
        ctx.beginPath();
        ctx.moveTo(item.mask[0][0], item.mask[0][1]);
        for (let j = 1; j < item.mask.length; j++) {
          ctx.lineTo(item.mask[j][0], item.mask[j][1]);
        }
        ctx.closePath();
        ctx.fillStyle = color + '33';
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = color;
        ctx.stroke();
      }

      if (viewMode === 'box' || viewMode === 'combined') {
        ctx.strokeStyle = color;
        ctx.lineWidth = i === selectedIndex ? 3 : 1.5;
        ctx.setLineDash([5, 3]);
        ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
        ctx.setLineDash([]);
      }

      ctx.font = "600 11px 'JetBrains Mono', monospace";
      const text = `${item.label} ${(item.conf * 100).toFixed(0)}%`;
      const textWidth = ctx.measureText(text).width + 10;
      ctx.fillStyle = color;
      ctx.fillRect(x1, y1 - 20, textWidth, 20);
      ctx.fillStyle = '#fff';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, x1 + 5, y1 - 10);
      ctx.restore();
    });
  }, [visibleDetections, viewMode, selectedIndex]);

  useEffect(() => {
    if (!xray?.imageUrl) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = xray.imageUrl;
    img.onload = () => {
      imgRef.current = img;
      drawCanvas();
    };
  }, [xray?.imageUrl, drawCanvas]);

  useEffect(() => {
    drawCanvas();
  }, [viewMode, selectedIndex, minConf, drawCanvas]);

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

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === '1') setViewMode('box');
      else if (e.key === '2') setViewMode('mask');
      else if (e.key === '3') setViewMode('combined');
      else if (e.key.toLowerCase() === 'f') handleFullscreen();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleFullscreen]);

  if (!xray) {
    return (
      <div className="ed-page" style={{ display: 'grid', placeItems: 'center' }}>
        <div className="empty-state" style={{ maxWidth: '480px' }}>
          <p>No X-ray data available. Open a radiograph from a patient record.</p>
          <button type="button" className="ed-btn" onClick={() => navigate('/ViewPatient')}>
            <span>← Back to Patient Search</span>
          </button>
        </div>
      </div>
    );
  }

  async function onSubmit(data: any) {
    setLoading(true);
    setSaved(false);
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    const authToken = token?.startsWith('Bearer ') ? token : `Bearer ${token}`;
    try {
      const payload = {
        ...data,
        comment:
          taggedTeeth.length > 0
            ? `${data.comment}\n[Tagged FDI Teeth: ${taggedTeeth.map((t) => `#${t}`).join(', ')}]`
            : data.comment,
      };
      await axios.post(baseURL, payload, { headers: { authorization: authToken || '' } });
      setSaved(true);
      reset();
      toast.success('Clinical comment saved.');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to save comment.');
    } finally {
      setLoading(false);
    }
  }

  const findingCounts: Record<string, number> = {};
  visibleDetections.forEach((d) => {
    findingCounts[d.label] = (findingCounts[d.label] || 0) + 1;
  });

  const selectedDetection = selectedIndex >= 0 ? visibleDetections[selectedIndex] : null;
  const selectedData = selectedDetection ? CLASS_DATA[selectedDetection.label] : null;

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
    <div className="ed-page">
      <div className="ed-shell">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            flexWrap: 'wrap',
            gap: '16px',
            paddingBottom: '24px',
            borderBottom: '1px solid var(--line)',
            marginBottom: '24px',
          }}
        >
          <div>
            <p className="section-number" style={{ marginBottom: '8px' }}>
              Saved scan inspection · {visibleDetections.length} / {detections.length} findings
            </p>
            <h1 style={{ margin: 0, fontSize: 'clamp(34px, 4.5vw, 56px)', fontWeight: 560, letterSpacing: '-0.055em', lineHeight: 0.92 }}>
              Detection Results.
            </h1>
          </div>
          <button type="button" className="ed-btn ed-btn--ghost ed-btn--sm" onClick={() => navigate(-1)}>
            <span>← Back</span>
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px', alignItems: 'start' }}>
          {/* LEFT: CANVAS + DETECTIONS */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ border: '1px solid var(--ink)', background: '#090908', color: '#f1eee6' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '8px',
                  padding: '12px 16px',
                  borderBottom: '1px solid rgba(241,238,230,0.18)',
                  fontFamily: 'var(--mono)',
                  fontSize: '10px',
                  textTransform: 'uppercase',
                }}
              >
                <span>X-Ray Overlay</span>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {(['box', 'mask', 'combined'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setViewMode(m)}
                      style={{
                        padding: '5px 10px',
                        border: '1px solid rgba(241,238,230,0.3)',
                        background: viewMode === m ? '#f1eee6' : 'transparent',
                        color: viewMode === m ? '#11110f' : '#f1eee6',
                        fontFamily: 'var(--mono)',
                        fontSize: '10px',
                        textTransform: 'uppercase',
                        cursor: 'pointer',
                      }}
                    >
                      {m}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleFullscreen}
                    style={{
                      padding: '5px 10px',
                      border: '1px solid rgba(241,238,230,0.3)',
                      background: 'transparent',
                      color: '#f1eee6',
                      fontFamily: 'var(--mono)',
                      fontSize: '10px',
                      textTransform: 'uppercase',
                      cursor: 'pointer',
                    }}
                  >
                    {isFullscreen ? 'Exit' : 'Fullscreen'}
                  </button>
                </div>
              </div>

              <div
                style={{
                  padding: '10px 16px',
                  borderBottom: '1px solid rgba(241,238,230,0.14)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  fontFamily: 'var(--mono)',
                  fontSize: '10px',
                }}
              >
                <span>MIN CONF</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={minConf}
                  onChange={(e) => {
                    setMinConf(Number(e.target.value));
                    setSelectedIndex(-1);
                  }}
                  style={{ flex: 1, accentColor: 'var(--red)' }}
                />
                <span>{minConf}%</span>
              </div>

              <div
                ref={canvasWrapRef}
                style={{
                  padding: '16px',
                  display: 'flex',
                  justifyContent: 'center',
                  background: '#090908',
                  ...(isFullscreen ? { position: 'fixed', inset: 0, zIndex: 9999 } : {}),
                }}
              >
                {xray?.imageUrl ? (
                  <canvas
                    ref={canvasRef}
                    onClick={(e) => {
                      const canvas = canvasRef.current;
                      if (!canvas) return;
                      const rect = canvas.getBoundingClientRect();
                      const x = (e.clientX - rect.left) * (canvas.width / rect.width);
                      const y = (e.clientY - rect.top) * (canvas.height / rect.height);
                      for (let i = visibleDetections.length - 1; i >= 0; i--) {
                        const [bx1, by1, bx2, by2] = visibleDetections[i].box;
                        if (x >= bx1 && x <= bx2 && y >= by1 && y <= by2) {
                          setSelectedIndex(i);
                          return;
                        }
                      }
                      setSelectedIndex(-1);
                    }}
                    style={{ maxWidth: '100%', maxHeight: '500px', objectFit: 'contain', cursor: 'crosshair' }}
                  />
                ) : (
                  <p style={{ padding: '48px 0', fontFamily: 'var(--mono)', fontSize: '11px' }}>
                    No X-ray image available
                  </p>
                )}
              </div>
            </div>

            {visibleDetections.length > 0 ? (
              <div className="ed-card">
                <p className="section-number" style={{ marginBottom: '12px' }}>
                  Detected Conditions ({visibleDetections.length})
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {visibleDetections.map((d, i) => {
                    const data = CLASS_DATA[d.label] || { color: '#ff3126' };
                    const selected = selectedIndex === i;
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setSelectedIndex(i)}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '10px 14px',
                          border: '1px solid ' + (selected ? 'var(--ink)' : 'var(--line)'),
                          background: selected ? 'var(--ink)' : 'var(--bone)',
                          color: selected ? 'var(--bone)' : 'var(--ink)',
                          cursor: 'pointer',
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', fontWeight: 600 }}>
                          <span style={{ width: 9, height: 9, borderRadius: '50%', background: data.color }} />
                          {d.label}
                        </span>
                        <span style={{ fontFamily: 'var(--mono)', fontSize: '11px' }}>
                          {(d.conf * 100).toFixed(0)}%
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="ed-card" style={{ textAlign: 'center' }}>
                <p style={{ margin: 0, fontFamily: 'var(--mono)', fontSize: '11px' }}>
                  {minConf > 0
                    ? `No findings above ${minConf}% threshold.`
                    : 'No dental anomalies detected — Healthy.'}
                </p>
              </div>
            )}
          </div>

          {/* RIGHT: DETAIL + DOCTOR COMMENT */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {selectedDetection && selectedData && (
              <div className="ed-card" style={{ borderColor: 'var(--ink)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                  <h3 style={{ margin: 0, fontSize: '22px', letterSpacing: '-0.03em' }}>{selectedDetection.label}</h3>
                  <span className="ed-badge">{(selectedDetection.conf * 100).toFixed(1)}%</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderTop: '1px solid var(--line)', borderBottom: '1px solid var(--line)', fontFamily: 'var(--mono)', fontSize: '11px' }}>
                  <span>SEVERITY</span>
                  <strong style={{ color: selectedData.color }}>{selectedData.sev}</strong>
                </div>
                <p style={{ margin: '14px 0 0', fontSize: '14px', color: 'var(--ink-soft)', lineHeight: 1.5 }}>
                  {getRec(selectedData, selectedDetection.conf)}
                </p>

                {selectedDetection.features && (
                  <div style={{ marginTop: '18px', paddingTop: '14px', borderTop: '1px solid var(--line)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <span className="section-number" style={{ margin: 0 }}>ROI Feature Telemetry</span>
                      <button
                        type="button"
                        onClick={handleCopyFeatures}
                        style={{ background: 'none', border: 0, cursor: 'pointer', fontFamily: 'var(--mono)', fontSize: '10px', textDecoration: 'underline' }}
                      >
                        {copied ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', fontFamily: 'var(--mono)', fontSize: '10px' }}>
                      {Object.entries(selectedDetection.features).map(([k, v]) => (
                        <div key={k} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--line-soft)', paddingBottom: '4px' }}>
                          <span style={{ color: 'var(--muted)' }}>{k}</span>
                          <span>{v}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="ed-card">
              <Odontogram
                selectedTeeth={taggedTeeth}
                onToggleTooth={toggleTooth}
                onClear={() => setTaggedTeeth([])}
              />
            </div>

            <div className="ed-card">
              <p className="section-number" style={{ marginBottom: '10px' }}>Doctor’s Comment</p>
              <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                  <label className="ed-label" htmlFor="dd-comment">Diagnosis &amp; Recommendations</label>
                  <textarea
                    id="dd-comment"
                    className={`ed-textarea${errors.comment ? ' error' : ''}`}
                    rows={5}
                    placeholder="Enter clinical observations and treatment recommendations…"
                    {...register('comment', { required: 'Comment is required' })}
                  />
                  {errors.comment && <span className="ed-error">{errors.comment.message as string}</span>}
                </div>
                <button type="submit" className="ed-btn" disabled={loading}>
                  <span>{loading ? 'Saving…' : 'Save Comment'}</span>
                  <span aria-hidden="true">↗</span>
                </button>
                {saved && (
                  <div className="ed-alert ed-alert--success">Comment saved successfully.</div>
                )}
              </form>
            </div>

            {visibleDetections.length > 0 && (
              <div className="ed-card">
                <p className="section-number" style={{ marginBottom: '12px' }}>Summary Counts</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {Object.entries(findingCounts).map(([label, count]) => (
                    <span key={label} className="ed-badge">
                      {label}: {count}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default DisplayDetection;
