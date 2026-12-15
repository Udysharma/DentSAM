import { useState, useEffect } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import api from '../lib/axiosInstance';
import {
  getCachedPatient,
  getCachedPatients,
  getCachedXrays,
  invalidateClinicCache,
  mapPatientRefs,
  PatientRef,
  setCachedPatient,
  setCachedPatients,
  setCachedXrays,
} from '../lib/clinicCache';
import { generateTreatmentPlanFromDetections, TreatmentProcedure } from '../config/treatmentPlanHelper';

export default function CostAnalyzer() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const prefillClinicId = searchParams.get('clinicId') || (location.state as any)?.clinicId || '';
  const initialRawPatients = getCachedPatients<any>();
  const initialClinicId = String(
    prefillClinicId || (initialRawPatients && initialRawPatients.length > 0 ? initialRawPatients[0].clinicId : '')
  );

  const [patients, setPatients] = useState<PatientRef[]>(() =>
    initialRawPatients ? mapPatientRefs(initialRawPatients) : []
  );
  const [selectedClinicId, setSelectedClinicId] = useState<string>(initialClinicId);
  const [patientDetails, setPatientDetails] = useState<any>(null);
  const [latestXrayId, setLatestXrayId] = useState<string | null>(null);
  const [latestTaggedTeeth, setLatestTaggedTeeth] = useState<string[]>([]);
  const [procedures, setProcedures] = useState<TreatmentProcedure[]>([]);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  const [discountPct, setDiscountPct] = useState<number>(0);
  const [insuranceCoverage, setInsuranceCoverage] = useState<number>(0);
  const [loadingPatients, setLoadingPatients] = useState(false);
  const [loadingPatientData, setLoadingPatientData] = useState(false);
  const [savingPlan, setSavingPlan] = useState(false);

  useEffect(() => {
    fetchPatients();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selectedClinicId) {
      setSearchParams({ clinicId: selectedClinicId }, { replace: true });
      fetchPatientAndXrays(selectedClinicId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedClinicId]);

  const generateDefaultProcedures = (): TreatmentProcedure[] => [
    {
      id: 'def_1',
      condition: 'Caries Restoration',
      procedureName: 'Composite Filling & Hygiene Scaling',
      description: 'Restorative resin filling and professional dental scaling.',
      estCostMin: 150,
      estCostMax: 280,
      selected: true,
    },
    {
      id: 'def_2',
      condition: 'Root Protection',
      procedureName: 'Fluoride Varnish & Desensitization',
      description: 'Topical enamel re-mineralization treatment.',
      estCostMin: 80,
      estCostMax: 140,
      selected: true,
    },
  ];

  const applyXraysToPlanner = (xData: any[]) => {
    if (Array.isArray(xData) && xData.length > 0) {
      const latestXray = xData[xData.length - 1];
      setLatestXrayId(latestXray._id || null);
      setLatestTaggedTeeth(Array.isArray(latestXray.taggedTeeth) ? latestXray.taggedTeeth : []);
      if (Array.isArray(latestXray.treatmentPlan) && latestXray.treatmentPlan.length > 0) {
        setProcedures(latestXray.treatmentPlan);
      } else if (latestXray.detectionResult && latestXray.detectionResult.length > 0) {
        setProcedures(generateTreatmentPlanFromDetections(latestXray.detectionResult));
      } else {
        setProcedures(generateDefaultProcedures());
      }
    } else {
      setLatestXrayId(null);
      setLatestTaggedTeeth([]);
      setProcedures(generateDefaultProcedures());
    }
  };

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

  const fetchPatientAndXrays = async (cid: string) => {
    const cachedPatient =
      getCachedPatient<any>(cid) ||
      getCachedPatients<any>()?.find((p) => String(p.clinicId) === String(cid).trim()) ||
      null;
    const cachedXrays = getCachedXrays<any>(cid);

    if (cachedPatient) {
      setPatientDetails(cachedPatient);
    }
    if (cachedXrays) {
      applyXraysToPlanner(cachedXrays);
    }
    if (!cachedPatient || !cachedXrays) {
      setLoadingPatientData(true);
    }

    try {
      const [pRes, xRes] = await Promise.all([
        api.get(`/api/dentists/patients/${cid}`),
        api.get(`/api/dentists/patients/${cid}/xrays`),
      ]);
      setCachedPatient(cid, pRes.data);
      setPatientDetails(pRes.data);

      if (Array.isArray(xRes.data)) {
        setCachedXrays(cid, xRes.data);
        applyXraysToPlanner(xRes.data);
      } else {
        applyXraysToPlanner([]);
      }
    } catch {
      if (!cachedPatient && !cachedXrays) {
        toast.error('Failed to fetch patient records for cost analysis.');
        setProcedures(generateDefaultProcedures());
      }
    } finally {
      setLoadingPatientData(false);
    }
  };

  const handleSavePlanToRecord = async () => {
    if (!latestXrayId) {
      toast.error('No saved X-ray scan found for this patient to attach the plan.');
      return;
    }
    setSavingPlan(true);
    try {
      await api.patch(`/api/dentists/xrays/${latestXrayId}`, {
        treatmentPlan: procedures,
      });
      invalidateClinicCache(selectedClinicId);
      toast.success('Treatment plan synced to patient record.');
    } catch {
      toast.error('Failed to save treatment plan.');
    } finally {
      setSavingPlan(false);
    }
  };

  const handleAddCustomProcedure = () => {
    const newProc: TreatmentProcedure = {
      id: `proc_${Date.now()}`,
      condition: 'Custom Condition',
      procedureName: 'Custom Dental Procedure',
      description: 'Custom procedure description',
      estCostMin: 150,
      estCostMax: 300,
      selected: true,
    };
    setProcedures((prev) => [...prev, newProc]);
    setEditingIndex(procedures.length);
  };

  const rawMinTotal = procedures.filter((p) => p.selected).reduce((acc, p) => acc + p.estCostMin, 0);
  const rawMaxTotal = procedures.filter((p) => p.selected).reduce((acc, p) => acc + p.estCostMax, 0);

  const discountAmountMin = (rawMinTotal * discountPct) / 100;
  const discountAmountMax = (rawMaxTotal * discountPct) / 100;

  const finalMinTotal = Math.max(0, rawMinTotal - discountAmountMin - insuranceCoverage);
  const finalMaxTotal = Math.max(0, rawMaxTotal - discountAmountMax - insuranceCoverage);

  const handleExportPDF = async () => {
    const fullName = patientDetails
      ? [patientDetails.firstName, patientDetails.lastName].filter(Boolean).join(' ')
      : 'Patient';

    const { generateDentSamPdfReport } = await import('../utils/pdfGenerator');
    const doc = generateDentSamPdfReport({
      title: 'Treatment Cost Quotation',
      patientInfo: {
        name: fullName,
        clinicId: selectedClinicId,
        sex: patientDetails?.gender,
        age: patientDetails?.age,
        phone: patientDetails?.phone,
        email: patientDetails?.email,
        scanDate: new Date().toLocaleDateString(),
      },
      taggedTeeth: latestTaggedTeeth,
      treatmentPlan: procedures
        .filter((p) => p.selected)
        .map((p) => ({
          procedureName: p.procedureName,
          condition: p.condition,
          estCostMin: p.estCostMin,
          estCostMax: p.estCostMax,
        })),
      doctorNotes: `Quotation Summary: Discount Applied: ${discountPct}% | Insurance Coverage: Rs. ${insuranceCoverage.toLocaleString('en-IN')} | Net Total Payable: Rs. ${finalMinTotal.toLocaleString('en-IN')} - Rs. ${finalMaxTotal.toLocaleString('en-IN')}.`,
    });

    doc.save(`Treatment_Cost_Quotation_ClinicID_${selectedClinicId}.pdf`);
    toast.success('Cost Quotation PDF downloaded.');
  };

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
            <p className="section-number">Financial estimator / procedure ledger</p>
            <h1>Cost Analyzer.</h1>
          </div>
          <button type="button" className="ed-btn ed-btn--ghost" onClick={() => navigate('/MainFunctions')}>
            <span>← Back to Workspace</span>
          </button>
        </div>
      </section>

      <div className="ed-shell" style={{ padding: '36px 0 96px' }}>
        <div
          className="ed-card"
          style={{
            marginBottom: '24px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            flexWrap: 'wrap',
            gap: '20px',
          }}
        >
          <div style={{ flex: 1, minWidth: '240px' }}>
            <label className="ed-label" htmlFor="ca-patient">Select Patient for Cost Estimate</label>
            <select
              id="ca-patient"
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
          <button type="button" className="ed-btn" onClick={handleAddCustomProcedure}>
            <span>+ Add Custom Procedure</span>
            <span aria-hidden="true">↗</span>
          </button>
        </div>

        {loadingPatientData ? (
          <div className="ed-card" style={{ textAlign: 'center', padding: '56px 24px' }}>
            <p className="section-number" style={{ margin: 0 }}>Calculating treatment ledger…</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px', alignItems: 'start' }}>
            {/* Procedures */}
            <div className="ed-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
                <span className="section-number" style={{ margin: 0 }}>Recommended Procedures</span>
                <span style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)' }}>
                  {procedures.filter((p) => p.selected).length} SELECTED
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {procedures.map((proc, idx) => (
                  <div
                    key={proc.id}
                    style={{
                      padding: '14px',
                      border: '1px solid ' + (proc.selected ? 'var(--ink)' : 'var(--line)'),
                      background: 'var(--bone)',
                      opacity: proc.selected ? 1 : 0.5,
                    }}
                  >
                    {editingIndex === idx ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <input
                          type="text"
                          className="ed-input"
                          style={{ padding: '6px 0', fontSize: '14px' }}
                          value={proc.procedureName}
                          onChange={(e) =>
                            setProcedures((prev) =>
                              prev.map((p, i) => (i === idx ? { ...p, procedureName: e.target.value } : p))
                            )
                          }
                          placeholder="Procedure Name"
                        />
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px 90px', gap: '10px' }}>
                          <input
                            type="text"
                            className="ed-input"
                            style={{ padding: '6px 0', fontSize: '13px' }}
                            value={proc.condition}
                            onChange={(e) =>
                              setProcedures((prev) =>
                                prev.map((p, i) => (i === idx ? { ...p, condition: e.target.value } : p))
                              )
                            }
                            placeholder="Condition"
                          />
                          <input
                            type="number"
                            className="ed-input"
                            style={{ padding: '6px 0', fontSize: '13px' }}
                            value={proc.estCostMin}
                            onChange={(e) =>
                              setProcedures((prev) =>
                                prev.map((p, i) =>
                                  i === idx ? { ...p, estCostMin: Number(e.target.value) || 0 } : p
                                )
                              )
                            }
                            placeholder="Min ₹"
                          />
                          <input
                            type="number"
                            className="ed-input"
                            style={{ padding: '6px 0', fontSize: '13px' }}
                            value={proc.estCostMax}
                            onChange={(e) =>
                              setProcedures((prev) =>
                                prev.map((p, i) =>
                                  i === idx ? { ...p, estCostMax: Number(e.target.value) || 0 } : p
                                )
                              )
                            }
                            placeholder="Max ₹"
                          />
                        </div>
                        <input
                          type="text"
                          className="ed-input"
                          style={{ padding: '6px 0', fontSize: '13px' }}
                          value={proc.description}
                          onChange={(e) =>
                            setProcedures((prev) =>
                              prev.map((p, i) => (i === idx ? { ...p, description: e.target.value } : p))
                            )
                          }
                          placeholder="Clinical notes"
                        />
                        <button
                          type="button"
                          className="ed-btn ed-btn--sm"
                          style={{ alignSelf: 'flex-end' }}
                          onClick={() => setEditingIndex(null)}
                        >
                          Done
                        </button>
                      </div>
                    ) : (
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                          <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '14px', fontWeight: 600, cursor: 'pointer' }}>
                            <input
                              type="checkbox"
                              checked={proc.selected}
                              onChange={() =>
                                setProcedures((prev) =>
                                  prev.map((p, i) => (i === idx ? { ...p, selected: !p.selected } : p))
                                )
                              }
                              style={{ width: 'auto' }}
                            />
                            {proc.procedureName}
                          </label>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontFamily: 'var(--mono)', fontSize: '11px' }}>
                            <strong>
                              ₹{proc.estCostMin.toLocaleString('en-IN')} – ₹{proc.estCostMax.toLocaleString('en-IN')}
                            </strong>
                            <button type="button" onClick={() => setEditingIndex(idx)} style={{ background: 'none', border: 0, cursor: 'pointer', padding: 0 }}>
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setProcedures((prev) => prev.filter((_, i) => i !== idx))}
                              style={{ background: 'none', border: 0, cursor: 'pointer', padding: 0, color: 'var(--red)' }}
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                        <p style={{ margin: '6px 0 0 24px', fontSize: '12px', color: 'var(--muted)' }}>
                          Target: <strong>{proc.condition}</strong> · {proc.description}
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Financial Breakdown */}
            <div className="ed-card">
              <p className="section-number" style={{ marginBottom: '18px' }}>Financial Breakdown &amp; Adjustments</p>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '24px' }}>
                <div>
                  <label className="ed-label" htmlFor="ca-disc">Clinic Discount (%)</label>
                  <input
                    id="ca-disc"
                    type="number"
                    min="0"
                    max="100"
                    className="ed-input"
                    value={discountPct}
                    onChange={(e) => setDiscountPct(Number(e.target.value) || 0)}
                  />
                </div>
                <div>
                  <label className="ed-label" htmlFor="ca-ins">Insurance Coverage (₹)</label>
                  <input
                    id="ca-ins"
                    type="number"
                    min="0"
                    className="ed-input"
                    value={insuranceCoverage}
                    onChange={(e) => setInsuranceCoverage(Number(e.target.value) || 0)}
                  />
                </div>
              </div>

              <div style={{ border: '1px solid var(--glass-border)', borderRadius: '14px', background: 'var(--paper)', padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--mono)', fontSize: '11px' }}>
                  <span style={{ color: 'var(--muted)' }}>SUBTOTAL RANGE</span>
                  <strong>₹{rawMinTotal.toLocaleString('en-IN')} – ₹{rawMaxTotal.toLocaleString('en-IN')}</strong>
                </div>
                {discountPct > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--mono)', fontSize: '11px', color: 'var(--green)' }}>
                    <span>DISCOUNT ({discountPct}%)</span>
                    <span>-₹{discountAmountMin.toLocaleString('en-IN')} – -₹{discountAmountMax.toLocaleString('en-IN')}</span>
                  </div>
                )}
                {insuranceCoverage > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--mono)', fontSize: '11px' }}>
                    <span>INSURANCE OFFSET</span>
                    <span>-₹{insuranceCoverage.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div style={{ borderTop: '1px solid var(--ink)', paddingTop: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: '11px', fontWeight: 700 }}>NET TOTAL PAYABLE</span>
                  <strong style={{ fontSize: '22px', letterSpacing: '-0.04em' }}>
                    ₹{finalMinTotal.toLocaleString('en-IN')} – ₹{finalMaxTotal.toLocaleString('en-IN')}
                  </strong>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <button type="button" className="ed-btn" style={{ width: '100%' }} onClick={handleExportPDF}>
                  <span>Export Cost Quotation PDF</span>
                  <span aria-hidden="true">↓</span>
                </button>
                {latestXrayId && (
                  <button
                    type="button"
                    className="ed-btn ed-btn--ghost"
                    style={{ width: '100%' }}
                    onClick={handleSavePlanToRecord}
                    disabled={savingPlan}
                  >
                    <span>{savingPlan ? 'Syncing Plan…' : 'Save Plan to Patient Record'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
