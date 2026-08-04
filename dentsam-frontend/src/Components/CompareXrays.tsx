import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import api from '../lib/axiosInstance';

interface XRay {
  _id: string;
  imageUrl: string;
  reportPdfUrl?: string;
  detectionResult?: Array<{ label: string; conf: number }>;
  detectionComment?: string;
  createdAt: string;
  xrayDate?: string;
}

interface PatientRef {
  patientId: string;
  patientName: string;
  patientClinicId: number;
}

export default function CompareXrays() {
  const navigate = useNavigate();
  const location = useLocation();

  const prefillClinicId = (location.state as any)?.clinicId || '';

  const [patients, setPatients] = useState<PatientRef[]>([]);
  const [selectedClinicId, setSelectedClinicId] = useState<string>(String(prefillClinicId));
  const [xrays, setXrays] = useState<XRay[]>([]);
  const [loadingPatients, setLoadingPatients] = useState(false);
  const [loadingXrays, setLoadingXrays] = useState(false);

  const [xrayAIndex, setXrayAIndex] = useState<number>(0);
  const [xrayBIndex, setXrayBIndex] = useState<number>(1);

  const [sliderPos, setSliderPos] = useState<number>(50); // percentage 0-100
  const [viewMode, setViewMode] = useState<'split' | 'sideBySide'>('split');
  const isDragging = useRef<boolean>(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchPatients();
  }, []);

  useEffect(() => {
    if (selectedClinicId) {
      fetchXrays(selectedClinicId);
    }
  }, [selectedClinicId]);

  const fetchPatients = async () => {
    setLoadingPatients(true);
    try {
      const res = await api.get('/api/dentists/patients');
      if (Array.isArray(res.data)) {
        setPatients(res.data.map((p: any) => ({
          patientId: p._id,
          patientName: [p.firstName, p.lastName].filter(Boolean).join(' ') || p.userName || `Patient #${p.clinicId}`,
          patientClinicId: p.clinicId,
        })));
        if (!selectedClinicId && res.data.length > 0) {
          setSelectedClinicId(String(res.data[0].clinicId));
        }
      }
    } catch {
      toast.error('Failed to load patients list.');
    } finally {
      setLoadingPatients(false);
    }
  };

  const fetchXrays = async (cid: string) => {
    setLoadingXrays(true);
    try {
      const res = await api.get(`/api/dentists/patients/${cid}/xrays`);
      if (Array.isArray(res.data)) {
        setXrays(res.data);
        if (res.data.length >= 2) {
          setXrayAIndex(0);
          setXrayBIndex(1);
        } else if (res.data.length === 1) {
          setXrayAIndex(0);
          setXrayBIndex(0);
        }
      }
    } catch {
      toast.error('Failed to load X-rays for selected patient.');
      setXrays([]);
    } finally {
      setLoadingXrays(false);
    }
  };

  // Slider Movement Handlers
  const handleMouseDown = () => { isDragging.current = true; };
  const handleMouseUp = () => { isDragging.current = false; };
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDragging.current || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const pct = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setSliderPos(pct);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!containerRef.current || e.touches.length === 0) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.touches[0].clientX - rect.left;
    const pct = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setSliderPos(pct);
  };

  const xrayA = xrays[xrayAIndex];
  const xrayB = xrays[xrayBIndex];

  return (
    <div style={{ maxWidth: '1200px', margin: '30px auto', padding: '0 20px 60px' }}>
      {/* Top Banner */}
      <div style={{
        background: 'var(--app-gradient-hero, linear-gradient(135deg, rgba(6, 182, 212, 0.15) 0%, var(--app-surface-2) 100%))',
        border: '1px solid var(--app-border)',
        borderRadius: '20px',
        padding: '24px 28px',
        marginBottom: '28px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '16px',
        boxShadow: 'var(--app-shadow-md, 0 4px 20px rgba(0,0,0,0.05))'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{
            fontSize: '32px',
            width: '56px',
            height: '56px',
            borderRadius: '16px',
            background: 'var(--app-accent-glow)',
            border: '1px solid var(--app-accent)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            🩻
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '22px', fontWeight: 800, color: 'var(--app-text)' }}>
              Before vs. After Visual Comparison
            </h1>
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--app-muted)' }}>
              Compare pre-treatment vs. post-treatment OPG scans with interactive split-slider
            </p>
          </div>
        </div>

        <button
          onClick={() => navigate('/MainFunctions')}
          style={{
            background: 'var(--app-surface-2)',
            border: '1px solid var(--app-border)',
            color: 'var(--app-text-secondary)',
            padding: '10px 18px',
            borderRadius: '12px',
            cursor: 'pointer',
            fontWeight: 600,
            fontSize: '13px'
          }}
        >
          ← Back to Dashboard
        </button>
      </div>

      {/* Patient & Scan Selection Controls */}
      <div style={{
        background: 'var(--app-surface)',
        border: '1px solid var(--app-border)',
        borderRadius: '18px',
        padding: '20px 24px',
        marginBottom: '24px',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '20px',
        alignItems: 'end',
        boxShadow: 'var(--app-shadow-md, 0 4px 20px rgba(0,0,0,0.05))'
      }}>
        {/* Patient Picker */}
        <div>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--app-muted)', marginBottom: '6px' }}>
            SELECT PATIENT
          </label>
          <select
            value={selectedClinicId}
            onChange={(e) => setSelectedClinicId(e.target.value)}
            disabled={loadingPatients}
            style={{
              width: '100%',
              padding: '11px 14px',
              background: 'var(--app-input-bg)',
              border: '1px solid var(--app-border)',
              borderRadius: '10px',
              color: 'var(--app-text)',
              fontSize: '14px',
              outline: 'none'
            }}
          >
            {patients.map(p => (
              <option key={p.patientClinicId} value={p.patientClinicId}>
                {p.patientName} (Clinic ID: #{p.patientClinicId})
              </option>
            ))}
          </select>
        </div>

        {/* Scan A (Before) */}
        <div>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#ef4444', marginBottom: '6px' }}>
            🔴 SCAN A (BEFORE / PRE-OP)
          </label>
          <select
            value={xrayAIndex}
            onChange={(e) => setXrayAIndex(Number(e.target.value))}
            disabled={loadingXrays || xrays.length === 0}
            style={{
              width: '100%',
              padding: '11px 14px',
              background: 'var(--app-input-bg)',
              border: '1px solid var(--app-border)',
              borderRadius: '10px',
              color: 'var(--app-text)',
              fontSize: '14px',
              outline: 'none'
            }}
          >
            {xrays.map((x, i) => (
              <option key={x._id} value={i}>
                Scan #{i + 1} ({x.xrayDate ? new Date(x.xrayDate).toLocaleDateString() : new Date(x.createdAt).toLocaleDateString()}) - {x.detectionResult?.length || 0} findings
              </option>
            ))}
          </select>
        </div>

        {/* Scan B (After) */}
        <div>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#10b981', marginBottom: '6px' }}>
            🟢 SCAN B (AFTER / POST-OP)
          </label>
          <select
            value={xrayBIndex}
            onChange={(e) => setXrayBIndex(Number(e.target.value))}
            disabled={loadingXrays || xrays.length === 0}
            style={{
              width: '100%',
              padding: '11px 14px',
              background: 'var(--app-input-bg)',
              border: '1px solid var(--app-border)',
              borderRadius: '10px',
              color: 'var(--app-text)',
              fontSize: '14px',
              outline: 'none'
            }}
          >
            {xrays.map((x, i) => (
              <option key={x._id} value={i}>
                Scan #{i + 1} ({x.xrayDate ? new Date(x.xrayDate).toLocaleDateString() : new Date(x.createdAt).toLocaleDateString()}) - {x.detectionResult?.length || 0} findings
              </option>
            ))}
          </select>
        </div>

        {/* View Mode Toggle */}
        <div>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--app-muted)', marginBottom: '6px' }}>
            COMPARISON MODE
          </label>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={() => setViewMode('split')}
              style={{
                flex: 1,
                padding: '10px',
                borderRadius: '8px',
                border: '1px solid ' + (viewMode === 'split' ? 'var(--app-accent)' : 'var(--app-border)'),
                background: viewMode === 'split' ? 'var(--app-accent-glow)' : 'var(--app-input-bg)',
                color: viewMode === 'split' ? 'var(--app-accent)' : 'var(--app-muted)',
                fontWeight: 700,
                fontSize: '12px',
                cursor: 'pointer'
              }}
            >
              ↔ Split Slider
            </button>
            <button
              onClick={() => setViewMode('sideBySide')}
              style={{
                flex: 1,
                padding: '10px',
                borderRadius: '8px',
                border: '1px solid ' + (viewMode === 'sideBySide' ? 'var(--app-accent)' : 'var(--app-border)'),
                background: viewMode === 'sideBySide' ? 'var(--app-accent-glow)' : 'var(--app-input-bg)',
                color: viewMode === 'sideBySide' ? 'var(--app-accent)' : 'var(--app-muted)',
                fontWeight: 700,
                fontSize: '12px',
                cursor: 'pointer'
              }}
            >
              ☖ Side-by-Side
            </button>
          </div>
        </div>
      </div>

      {loadingXrays ? (
        <div style={{ textAlign: 'center', padding: '60px', color: '#38bdf8', fontWeight: 600 }}>
          Loading X-Ray comparison data...
        </div>
      ) : xrays.length < 2 ? (
        <div style={{
          background: 'var(--app-surface)',
          border: '1px dashed var(--app-border)',
          borderRadius: '20px',
          padding: '50px 20px',
          textAlign: 'center',
          boxShadow: 'var(--app-shadow-md, 0 4px 20px rgba(0,0,0,0.05))'
        }}>
          <div style={{ fontSize: '40px', marginBottom: '12px' }}>🩻</div>
          <h3 style={{ margin: '0 0 8px', color: 'var(--app-text)' }}>Insufficient X-Rays for Comparison</h3>
          <p style={{ margin: 0, color: 'var(--app-muted)', fontSize: '14px' }}>
            This patient currently has {xrays.length} X-Ray scan on record. At least 2 scans are needed to compare before vs. after progress.
          </p>
        </div>
      ) : (
        <>
          {/* Main Comparison Canvas Container */}
          {viewMode === 'split' ? (
            <div style={{ marginBottom: '30px' }}>
              <div
                ref={containerRef}
                onMouseDown={handleMouseDown}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                onMouseMove={handleMouseMove}
                onTouchMove={handleTouchMove}
                style={{
                  position: 'relative',
                  width: '100%',
                  height: '520px',
                  borderRadius: '20px',
                  overflow: 'hidden',
                  border: '1px solid rgba(56, 189, 248, 0.3)',
                  boxShadow: '0 25px 50px -12px rgba(0,0,0,0.6)',
                  cursor: 'ew-resize',
                  userSelect: 'none',
                  background: 'var(--app-surface-2)'
                }}
              >
                {/* Background Image: Scan B (After) */}
                <img
                  src={xrayB?.imageUrl}
                  alt="Scan B After"
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: 'contain'
                  }}
                />

                {/* Foreground Clipped Image: Scan A (Before) */}
                <div style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  bottom: 0,
                  width: `${sliderPos}%`,
                  overflow: 'hidden'
                }}>
                  <img
                    src={xrayA?.imageUrl}
                    alt="Scan A Before"
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: containerRef.current ? `${containerRef.current.clientWidth}px` : '100%',
                      height: '100%',
                      objectFit: 'contain'
                    }}
                  />
                </div>

                {/* Vertical Divider Handle */}
                <div style={{
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  left: `${sliderPos}%`,
                  width: '3px',
                  background: '#38bdf8',
                  boxShadow: '0 0 15px #38bdf8, 0 0 30px #38bdf8',
                  transform: 'translateX(-50%)',
                  pointerEvents: 'none'
                }}>
                  <div style={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    background: '#0284c7',
                    border: '2px solid #38bdf8',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#ffffff',
                    fontSize: '14px',
                    fontWeight: 800,
                    boxShadow: '0 0 20px rgba(56,189,248,0.6)'
                  }}>
                    ↔
                  </div>
                </div>

                {/* Labels Overlay */}
                <div style={{
                  position: 'absolute',
                  top: '16px',
                  left: '16px',
                  background: 'rgba(239, 68, 68, 0.85)',
                  color: '#ffffff',
                  padding: '6px 14px',
                  borderRadius: '8px',
                  fontSize: '12px',
                  fontWeight: 700,
                  letterSpacing: '0.05em'
                }}>
                  🔴 BEFORE: Scan #{xrayAIndex + 1}
                </div>

                <div style={{
                  position: 'absolute',
                  top: '16px',
                  right: '16px',
                  background: 'rgba(34, 197, 94, 0.85)',
                  color: '#ffffff',
                  padding: '6px 14px',
                  borderRadius: '8px',
                  fontSize: '12px',
                  fontWeight: 700,
                  letterSpacing: '0.05em'
                }}>
                  🟢 AFTER: Scan #{xrayBIndex + 1}
                </div>
              </div>
            </div>
          ) : (
            /* Side-by-Side Mode */
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '20px', marginBottom: '30px' }}>
              <div style={{
                background: 'var(--app-surface)',
                border: '1px solid rgba(239, 68, 68, 0.4)',
                borderRadius: '16px',
                padding: '16px',
                overflow: 'hidden',
                boxShadow: 'var(--app-shadow-md, 0 4px 20px rgba(0,0,0,0.05))'
              }}>
                <div style={{ fontSize: '13px', fontWeight: 700, color: '#ef4444', marginBottom: '12px' }}>
                  🔴 SCAN A (BEFORE / PRE-OP)
                </div>
                <img
                  src={xrayA?.imageUrl}
                  alt="Scan A"
                  style={{ width: '100%', height: '340px', objectFit: 'contain', borderRadius: '12px', background: 'var(--app-surface-2)' }}
                />
              </div>

              <div style={{
                background: 'var(--app-surface)',
                border: '1px solid rgba(16, 185, 129, 0.4)',
                borderRadius: '16px',
                padding: '16px',
                overflow: 'hidden',
                boxShadow: 'var(--app-shadow-md, 0 4px 20px rgba(0,0,0,0.05))'
              }}>
                <div style={{ fontSize: '13px', fontWeight: 700, color: '#10b981', marginBottom: '12px' }}>
                  🟢 SCAN B (AFTER / POST-OP)
                </div>
                <img
                  src={xrayB?.imageUrl}
                  alt="Scan B"
                  style={{ width: '100%', height: '340px', objectFit: 'contain', borderRadius: '12px', background: 'var(--app-surface-2)' }}
                />
              </div>
            </div>
          )}

          {/* Diagnostic Comparison Summary Card */}
          <div style={{
            background: 'var(--app-surface)',
            border: '1px solid var(--app-border)',
            borderRadius: '20px',
            padding: '24px',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '24px',
            boxShadow: 'var(--app-shadow-md, 0 4px 20px rgba(0,0,0,0.05))'
          }}>
            <div>
              <h4 style={{ margin: '0 0 12px', color: '#ef4444', fontSize: '15px' }}>
                🔴 Scan A Findings ({xrayA?.detectionResult?.length || 0})
              </h4>
              {xrayA?.detectionResult && xrayA.detectionResult.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {xrayA.detectionResult.map((d, i) => (
                    <div key={i} style={{ padding: '8px 12px', background: 'var(--app-surface-2)', borderRadius: '8px', fontSize: '13px', color: 'var(--app-text)', display: 'flex', justifyContent: 'space-between' }}>
                      <span>{d.label}</span>
                      <span style={{ color: 'var(--app-accent)', fontWeight: 700 }}>{(d.conf * 100).toFixed(1)}%</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ margin: 0, fontSize: '13px', color: 'var(--app-muted)' }}>No anomaly detections recorded.</p>
              )}
              {xrayA?.detectionComment && (
                <p style={{ marginTop: '12px', fontSize: '12px', color: 'var(--app-text-secondary)', fontStyle: 'italic' }}>
                  Note: "{xrayA.detectionComment}"
                </p>
              )}
            </div>

            <div>
              <h4 style={{ margin: '0 0 12px', color: '#10b981', fontSize: '15px' }}>
                🟢 Scan B Findings ({xrayB?.detectionResult?.length || 0})
              </h4>
              {xrayB?.detectionResult && xrayB.detectionResult.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {xrayB.detectionResult.map((d, i) => (
                    <div key={i} style={{ padding: '8px 12px', background: 'var(--app-surface-2)', borderRadius: '8px', fontSize: '13px', color: 'var(--app-text)', display: 'flex', justifyContent: 'space-between' }}>
                      <span>{d.label}</span>
                      <span style={{ color: 'var(--app-accent)', fontWeight: 700 }}>{(d.conf * 100).toFixed(1)}%</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ margin: 0, fontSize: '13px', color: 'var(--app-muted)' }}>No anomaly detections recorded.</p>
              )}
              {xrayB?.detectionComment && (
                <p style={{ marginTop: '12px', fontSize: '12px', color: 'var(--app-text-secondary)', fontStyle: 'italic' }}>
                  Note: "{xrayB.detectionComment}"
                </p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
