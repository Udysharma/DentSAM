import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import api from '../lib/axiosInstance';
import {
  getCachedPatients,
  getCachedXrays,
  mapPatientRefs,
  PatientRef,
  setCachedPatients,
  setCachedXrays,
} from '../lib/clinicCache';

interface XRay {
  _id: string;
  imageUrl: string;
  reportPdfUrl?: string;
  detectionResult?: Array<{ label: string; conf: number }>;
  detectionComment?: string;
  createdAt: string;
  xrayDate?: string;
}

export default function CompareXrays() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const prefillClinicId = searchParams.get('clinicId') || (location.state as any)?.clinicId || '';
  const initialRawPatients = getCachedPatients<any>();
  const initialClinicId = String(
    prefillClinicId || (initialRawPatients && initialRawPatients.length > 0 ? initialRawPatients[0].clinicId : '')
  );
  const initialXrays = initialClinicId ? getCachedXrays<XRay>(initialClinicId) ?? [] : [];

  const [patients, setPatients] = useState<PatientRef[]>(() =>
    initialRawPatients ? mapPatientRefs(initialRawPatients) : []
  );
  const [selectedClinicId, setSelectedClinicId] = useState<string>(initialClinicId);
  const [xrays, setXrays] = useState<XRay[]>(initialXrays);
  const [loadingPatients, setLoadingPatients] = useState(false);
  const [loadingXrays, setLoadingXrays] = useState(false);

  const [xrayAIndex, setXrayAIndex] = useState<number>(0);
  const [xrayBIndex, setXrayBIndex] = useState<number>(initialXrays.length >= 2 ? 1 : 0);

  const [sliderPos, setSliderPos] = useState<number>(50);
  const [viewMode, setViewMode] = useState<'split' | 'sideBySide'>('split');
  const [zoom, setZoom] = useState<number>(1);
  const [contrast, setContrast] = useState<number>(100);
  const [invertPolarity, setInvertPolarity] = useState<boolean>(false);
  const [offsetX, setOffsetX] = useState<number>(0);
  const [offsetY, setOffsetY] = useState<number>(0);
  const isDragging = useRef<boolean>(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchPatients();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selectedClinicId) {
      setSearchParams({ clinicId: selectedClinicId }, { replace: true });
      fetchXrays(selectedClinicId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedClinicId]);

  const fetchPatients = async () => {
    const cached = getCachedPatients<any>();
    if (cached && cached.length > 0) {
      setPatients(mapPatientRefs(cached));
      if (!selectedClinicId) {
        setSelectedClinicId(String(cached[0].clinicId));
      }
    } else {
      setLoadingPatients(true);
    }

    try {
      const res = await api.get('/api/dentists/patients');
      if (Array.isArray(res.data)) {
        setCachedPatients(res.data);
        setPatients(mapPatientRefs(res.data));
        if (!selectedClinicId && res.data.length > 0) {
          setSelectedClinicId(String(res.data[0].clinicId));
        }
      }
    } catch {
      if (!cached) {
        toast.error('Failed to load patients list.');
      }
    } finally {
      setLoadingPatients(false);
    }
  };

  const fetchXrays = async (cid: string) => {
    const cached = getCachedXrays<XRay>(cid);
    if (cached) {
      setXrays(cached);
      setXrayAIndex(0);
      setXrayBIndex(cached.length >= 2 ? 1 : 0);
    } else {
      setLoadingXrays(true);
    }

    try {
      const res = await api.get(`/api/dentists/patients/${cid}/xrays`);
      if (Array.isArray(res.data)) {
        setCachedXrays(cid, res.data);
        setXrays(res.data);
        if (!cached || cached.length !== res.data.length) {
          if (res.data.length >= 2) {
            setXrayAIndex(0);
            setXrayBIndex(1);
          } else {
            setXrayAIndex(0);
            setXrayBIndex(0);
          }
        }
      }
    } catch {
      if (!cached) {
        toast.error('Failed to load X-rays for selected patient.');
        setXrays([]);
      }
    } finally {
      setLoadingXrays(false);
    }
  };

  const handleMouseDown = () => {
    isDragging.current = true;
  };
  const handleMouseUp = () => {
    isDragging.current = false;
  };
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDragging.current || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    setSliderPos(Math.max(0, Math.min(100, (x / rect.width) * 100)));
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!containerRef.current || e.touches.length === 0) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.touches[0].clientX - rect.left;
    setSliderPos(Math.max(0, Math.min(100, (x / rect.width) * 100)));
  };

  const xrayA = xrays[xrayAIndex];
  const xrayB = xrays[xrayBIndex];

  return (
    <div>
      <section className="page-intro">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            flexWrap: 'wrap',
            gap: '20px',
          }}
        >
          <div>
            <p className="section-number">Longitudinal radiology / pre vs post-op</p>
            <h1>Compare X-Rays.</h1>
          </div>
          <button type="button" className="ed-btn ed-btn--ghost" onClick={() => navigate('/MainFunctions')}>
            <span>← Back to Workspace</span>
          </button>
        </div>
      </section>

      <div className="ed-shell" style={{ padding: '36px 0 96px' }}>
        {/* Controls */}
        <div
          className="ed-card"
          style={{
            marginBottom: '24px',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: '20px',
            alignItems: 'end',
          }}
        >
          <div>
            <label className="ed-label" htmlFor="cx-patient">Select Patient</label>
            <select
              id="cx-patient"
              className="ed-select"
              value={selectedClinicId}
              onChange={(e) => setSelectedClinicId(e.target.value)}
              disabled={loadingPatients}
            >
              {patients.map((p) => (
                <option key={p.patientClinicId} value={p.patientClinicId}>
                  {p.patientName} (#{p.patientClinicId})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="ed-label" htmlFor="cx-scanA" style={{ color: 'var(--red)' }}>
              Scan A (Before)
            </label>
            <select
              id="cx-scanA"
              className="ed-select"
              value={xrayAIndex}
              onChange={(e) => setXrayAIndex(Number(e.target.value))}
              disabled={loadingXrays || xrays.length === 0}
            >
              {xrays.map((x, i) => (
                <option key={x._id} value={i}>
                  Scan #{i + 1} (
                  {x.xrayDate
                    ? new Date(x.xrayDate).toLocaleDateString()
                    : new Date(x.createdAt).toLocaleDateString()}
                  ) · {x.detectionResult?.length || 0} findings
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="ed-label" htmlFor="cx-scanB" style={{ color: 'var(--green)' }}>
              Scan B (After)
            </label>
            <select
              id="cx-scanB"
              className="ed-select"
              value={xrayBIndex}
              onChange={(e) => setXrayBIndex(Number(e.target.value))}
              disabled={loadingXrays || xrays.length === 0}
            >
              {xrays.map((x, i) => (
                <option key={x._id} value={i}>
                  Scan #{i + 1} (
                  {x.xrayDate
                    ? new Date(x.xrayDate).toLocaleDateString()
                    : new Date(x.createdAt).toLocaleDateString()}
                  ) · {x.detectionResult?.length || 0} findings
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="ed-label">View Mode</span>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '6px' }}>
              <button
                type="button"
                className={`ed-btn ed-btn--sm ${viewMode === 'split' ? '' : 'ed-btn--ghost'}`}
                onClick={() => setViewMode('split')}
              >
                Split Slider
              </button>
              <button
                type="button"
                className={`ed-btn ed-btn--sm ${viewMode === 'sideBySide' ? '' : 'ed-btn--ghost'}`}
                onClick={() => setViewMode('sideBySide')}
              >
                Side-by-Side
              </button>
            </div>
          </div>
        </div>

        {loadingXrays ? (
          <div className="ed-card" style={{ textAlign: 'center', padding: '56px 24px' }}>
            <p className="section-number" style={{ margin: 0 }}>Loading radiograph comparison…</p>
          </div>
        ) : xrays.length < 2 ? (
          <div className="empty-state">
            <p>
              This patient has {xrays.length} scan on record. At least 2 scans are required to compare
              before vs. after progression.
            </p>
            <button
              type="button"
              className="ed-btn"
              onClick={() =>
                navigate(`/ImageUpload?clinicId=${selectedClinicId}`, {
                  state: { clinicId: selectedClinicId },
                })
              }
            >
              <span>Upload Another Scan</span>
              <span aria-hidden="true">↗</span>
            </button>
          </div>
        ) : (
          <>
            {/* Diagnostic Alignment & Enhancement Bar */}
            <div
              className="ed-card"
              style={{
                marginBottom: '16px',
                padding: '14px 20px',
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '18px',
                fontFamily: 'var(--mono)',
                fontSize: '10px',
                textTransform: 'uppercase',
              }}
            >
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>Zoom {Math.round(zoom * 100)}%</span>
                <input
                  type="range"
                  min={1}
                  max={2.5}
                  step={0.1}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  style={{ width: '90px', accentColor: 'var(--red)' }}
                />
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>Contrast {contrast}%</span>
                <input
                  type="range"
                  min={70}
                  max={180}
                  step={5}
                  value={contrast}
                  onChange={(e) => setContrast(Number(e.target.value))}
                  style={{ width: '90px', accentColor: 'var(--red)' }}
                />
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>Scan B X {offsetX > 0 ? `+${offsetX}` : offsetX}px</span>
                <input
                  type="range"
                  min={-40}
                  max={40}
                  step={1}
                  value={offsetX}
                  onChange={(e) => setOffsetX(Number(e.target.value))}
                  style={{ width: '80px', accentColor: 'var(--red)' }}
                />
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>Scan B Y {offsetY > 0 ? `+${offsetY}` : offsetY}px</span>
                <input
                  type="range"
                  min={-40}
                  max={40}
                  step={1}
                  value={offsetY}
                  onChange={(e) => setOffsetY(Number(e.target.value))}
                  style={{ width: '80px', accentColor: 'var(--red)' }}
                />
              </label>
              <button
                type="button"
                className={`ed-btn ed-btn--sm ${invertPolarity ? '' : 'ed-btn--ghost'}`}
                onClick={() => setInvertPolarity((v) => !v)}
              >
                {invertPolarity ? 'Invert: ON' : 'Invert'}
              </button>
              <button
                type="button"
                className="ed-btn ed-btn--ghost ed-btn--sm"
                onClick={() => {
                  setZoom(1);
                  setContrast(100);
                  setInvertPolarity(false);
                  setOffsetX(0);
                  setOffsetY(0);
                }}
              >
                Reset
              </button>
            </div>

            {viewMode === 'split' ? (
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
                  border: '1px solid var(--ink)',
                  overflow: 'hidden',
                  cursor: 'ew-resize',
                  userSelect: 'none',
                  background: '#090908',
                  marginBottom: '24px',
                }}
              >
                <img
                  src={xrayB?.imageUrl}
                  alt="Scan B After"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: 'contain',
                    transform: `translate(${offsetX}px, ${offsetY}px) scale(${zoom})`,
                    filter: `contrast(${contrast}%) invert(${invertPolarity ? 100 : 0}%)`,
                  }}
                />

                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    bottom: 0,
                    width: `${sliderPos}%`,
                    overflow: 'hidden',
                  }}
                >
                  <img
                    src={xrayA?.imageUrl}
                    alt="Scan A Before"
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: containerRef.current ? `${containerRef.current.clientWidth}px` : '100%',
                      height: '100%',
                      objectFit: 'contain',
                      transform: `scale(${zoom})`,
                      filter: `contrast(${contrast}%) invert(${invertPolarity ? 100 : 0}%)`,
                    }}
                  />
                </div>

                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    left: `${sliderPos}%`,
                    width: '2px',
                    background: 'var(--red)',
                    transform: 'translateX(-50%)',
                    pointerEvents: 'none',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      top: '50%',
                      left: '50%',
                      transform: 'translate(-50%, -50%)',
                      width: '36px',
                      height: '36px',
                      borderRadius: '50%',
                      background: '#11110f',
                      border: '1px solid #f1eee6',
                      color: '#f1eee6',
                      display: 'grid',
                      placeItems: 'center',
                      fontFamily: 'var(--mono)',
                      fontSize: '12px',
                    }}
                  >
                    ↔
                  </div>
                </div>

                <div
                  style={{
                    position: 'absolute',
                    top: '14px',
                    left: '14px',
                    background: 'var(--red)',
                    color: '#f1eee6',
                    padding: '5px 10px',
                    fontFamily: 'var(--mono)',
                    fontSize: '10px',
                    textTransform: 'uppercase',
                  }}
                >
                  Before · Scan #{xrayAIndex + 1}
                </div>

                <div
                  style={{
                    position: 'absolute',
                    top: '14px',
                    right: '14px',
                    background: '#11110f',
                    border: '1px solid #2bb673',
                    color: '#2bb673',
                    padding: '5px 10px',
                    fontFamily: 'var(--mono)',
                    fontSize: '10px',
                    textTransform: 'uppercase',
                  }}
                >
                  After · Scan #{xrayBIndex + 1}
                </div>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px', marginBottom: '24px' }}>
                <div className="ed-card" style={{ overflow: 'hidden' }}>
                  <p className="section-number" style={{ color: 'var(--red)' }}>Scan A · Before</p>
                  <div style={{ overflow: 'hidden', background: '#090908' }}>
                    <img
                      src={xrayA?.imageUrl}
                      alt="Scan A"
                      style={{
                        width: '100%',
                        height: '340px',
                        objectFit: 'contain',
                        transform: `scale(${zoom})`,
                        filter: `contrast(${contrast}%) invert(${invertPolarity ? 100 : 0}%)`,
                      }}
                    />
                  </div>
                </div>
                <div className="ed-card" style={{ overflow: 'hidden' }}>
                  <p className="section-number" style={{ color: 'var(--green)' }}>Scan B · After</p>
                  <div style={{ overflow: 'hidden', background: '#090908' }}>
                    <img
                      src={xrayB?.imageUrl}
                      alt="Scan B"
                      style={{
                        width: '100%',
                        height: '340px',
                        objectFit: 'contain',
                        transform: `translate(${offsetX}px, ${offsetY}px) scale(${zoom})`,
                        filter: `contrast(${contrast}%) invert(${invertPolarity ? 100 : 0}%)`,
                      }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Findings Summary */}
            <div className="ed-card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '24px' }}>
              <div>
                <p className="section-number" style={{ color: 'var(--red)' }}>
                  Scan A Findings ({xrayA?.detectionResult?.length || 0})
                </p>
                {xrayA?.detectionResult && xrayA.detectionResult.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {xrayA.detectionResult.map((d, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', border: '1px solid var(--line)', background: 'var(--bone)', fontSize: '13px' }}>
                        <span>{d.label}</span>
                        <strong style={{ fontFamily: 'var(--mono)', fontSize: '11px' }}>{(d.conf * 100).toFixed(1)}%</strong>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ margin: 0, color: 'var(--muted)', fontSize: '13px' }}>No detections recorded.</p>
                )}
                {xrayA?.detectionComment && (
                  <p style={{ marginTop: '12px', fontSize: '12px', color: 'var(--ink-soft)' }}>Note: {xrayA.detectionComment}</p>
                )}
              </div>

              <div>
                <p className="section-number" style={{ color: 'var(--green)' }}>
                  Scan B Findings ({xrayB?.detectionResult?.length || 0})
                </p>
                {xrayB?.detectionResult && xrayB.detectionResult.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {xrayB.detectionResult.map((d, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', border: '1px solid var(--line)', background: 'var(--bone)', fontSize: '13px' }}>
                        <span>{d.label}</span>
                        <strong style={{ fontFamily: 'var(--mono)', fontSize: '11px' }}>{(d.conf * 100).toFixed(1)}%</strong>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ margin: 0, color: 'var(--muted)', fontSize: '13px' }}>No detections recorded.</p>
                )}
                {xrayB?.detectionComment && (
                  <p style={{ marginTop: '12px', fontSize: '12px', color: 'var(--ink-soft)' }}>Note: {xrayB.detectionComment}</p>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
