import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import api from '../lib/axiosInstance';
import { generateTreatmentPlanFromDetections, TreatmentProcedure } from '../config/treatmentPlanHelper';
import { generateDentSamPdfReport } from '../utils/pdfGenerator';

interface PatientRef {
  patientId: string;
  patientName: string;
  patientClinicId: number;
}

export default function CostAnalyzer() {
  const navigate = useNavigate();
  const location = useLocation();

  const prefillClinicId = (location.state as any)?.clinicId || '';

  const [patients, setPatients] = useState<PatientRef[]>([]);
  const [selectedClinicId, setSelectedClinicId] = useState<string>(String(prefillClinicId));
  const [patientDetails, setPatientDetails] = useState<any>(null);
  const [procedures, setProcedures] = useState<TreatmentProcedure[]>([]);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  const [discountPct, setDiscountPct] = useState<number>(0);
  const [insuranceCoverage, setInsuranceCoverage] = useState<number>(0);
  const [loadingPatients, setLoadingPatients] = useState(false);
  const [loadingPatientData, setLoadingPatientData] = useState(false);

  useEffect(() => {
    fetchPatients();
  }, []);

  useEffect(() => {
    if (selectedClinicId) {
      fetchPatientAndXrays(selectedClinicId);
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

  const fetchPatientAndXrays = async (cid: string) => {
    setLoadingPatientData(true);
    try {
      // 1. Fetch patient record
      const pRes = await api.get(`/api/dentists/patients/${cid}`);
      setPatientDetails(pRes.data);

      // 2. Fetch patient X-rays
      const xRes = await api.get(`/api/dentists/patients/${cid}/xrays`);
      if (Array.isArray(xRes.data) && xRes.data.length > 0) {
        const latestXray = xRes.data[xRes.data.length - 1]; // latest scan
        if (latestXray.detectionResult && latestXray.detectionResult.length > 0) {
          setProcedures(generateTreatmentPlanFromDetections(latestXray.detectionResult));
        } else {
          setProcedures(generateDefaultProcedures());
        }
      } else {
        setProcedures(generateDefaultProcedures());
      }
    } catch {
      toast.error('Failed to fetch patient records for cost analysis.');
      setProcedures(generateDefaultProcedures());
    } finally {
      setLoadingPatientData(false);
    }
  };

  const generateDefaultProcedures = (): TreatmentProcedure[] => [
    {
      id: `def_1`,
      condition: 'Caries Restoration',
      procedureName: 'Composite Filling & Hygiene Scaling',
      description: 'Restorative resin filling and professional dental scaling.',
      estCostMin: 150,
      estCostMax: 280,
      selected: true,
    },
    {
      id: `def_2`,
      condition: 'Root Protection',
      procedureName: 'Fluoride Varnish & Desensitization',
      description: 'Topical enamel re-mineralization treatment.',
      estCostMin: 80,
      estCostMax: 140,
      selected: true,
    }
  ];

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
    setProcedures(prev => [...prev, newProc]);
    setEditingIndex(procedures.length);
  };

  // Cost Calculations
  const rawMinTotal = procedures.filter(p => p.selected).reduce((acc, p) => acc + p.estCostMin, 0);
  const rawMaxTotal = procedures.filter(p => p.selected).reduce((acc, p) => acc + p.estCostMax, 0);

  const discountAmountMin = (rawMinTotal * discountPct) / 100;
  const discountAmountMax = (rawMaxTotal * discountPct) / 100;

  const finalMinTotal = Math.max(0, rawMinTotal - discountAmountMin - insuranceCoverage);
  const finalMaxTotal = Math.max(0, rawMaxTotal - discountAmountMax - insuranceCoverage);

  // Generate Official Quotation PDF
  const handleExportPDF = () => {
    const fullName = patientDetails ? [patientDetails.firstName, patientDetails.lastName].filter(Boolean).join(' ') : 'Patient';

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
      treatmentPlan: procedures.filter(p => p.selected).map(p => ({
        procedureName: p.procedureName,
        condition: p.condition,
        estCostMin: p.estCostMin,
        estCostMax: p.estCostMax,
      })),
      doctorNotes: `Quotation Summary: Discount Applied: ${discountPct}% | Insurance Coverage: ₹${insuranceCoverage.toLocaleString('en-IN')} | Net Total Payable: ₹${finalMinTotal.toLocaleString('en-IN')} - ₹${finalMaxTotal.toLocaleString('en-IN')}.`
    });

    doc.save(`Treatment_Cost_Quotation_ClinicID_${selectedClinicId}.pdf`);
    toast.success('Cost Quotation PDF downloaded successfully!');
  };

  return (
    <div style={{ maxWidth: '1100px', margin: '30px auto', padding: '0 20px 60px' }}>
      {/* Top Banner */}
      <div style={{
        background: 'var(--app-gradient-hero, linear-gradient(135deg, rgba(56, 189, 248, 0.15) 0%, var(--app-surface-2) 100%))',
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
            📊
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '22px', fontWeight: 800, color: 'var(--app-text)' }}>
              Dental Treatment Cost Analyzer & Financial Estimator
            </h1>
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--app-muted)' }}>
              Auto-generate, customize, and print cost quotations and procedure estimates for patients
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

      {/* Patient Selection Bar */}
      <div style={{
        background: 'var(--app-surface)',
        border: '1px solid var(--app-border)',
        borderRadius: '18px',
        padding: '20px 24px',
        marginBottom: '24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '16px',
        boxShadow: 'var(--app-shadow-md, 0 4px 20px rgba(0,0,0,0.05))'
      }}>
        <div style={{ flex: 1, minWidth: '240px' }}>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--app-muted)', marginBottom: '6px' }}>
            SELECT PATIENT FOR COST ESTIMATE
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

        <button
          onClick={handleAddCustomProcedure}
          style={{
            background: 'var(--app-accent)',
            border: 'none',
            color: '#ffffff',
            padding: '12px 20px',
            borderRadius: '12px',
            fontWeight: 700,
            fontSize: '13px',
            cursor: 'pointer',
            boxShadow: '0 4px 14px rgba(37, 99, 235, 0.3)'
          }}
        >
          ➕ Add Custom Procedure
        </button>
      </div>

      {loadingPatientData ? (
        <div style={{ textAlign: 'center', padding: '60px', color: 'var(--app-accent)', fontWeight: 600 }}>
          Calculating patient cost analysis...
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px' }}>
          {/* Left Column: Editable Procedures List */}
          <div style={{
            background: 'var(--app-surface)',
            border: '1px solid var(--app-border)',
            borderRadius: '20px',
            padding: '24px',
            boxShadow: 'var(--app-shadow-md, 0 4px 20px rgba(0,0,0,0.05))'
          }}>
            <h3 style={{ margin: '0 0 16px', fontSize: '17px', fontWeight: 700, color: 'var(--app-accent)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>📋 Recommended Procedures & Pricing</span>
              <span style={{ fontSize: '12px', color: 'var(--app-muted)', fontWeight: 400 }}>
                {procedures.filter(p => p.selected).length} selected
              </span>
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {procedures.map((proc, idx) => (
                <div
                  key={proc.id}
                  style={{
                    padding: '14px',
                    borderRadius: '12px',
                    background: 'var(--app-surface-2)',
                    border: `1px solid ${proc.selected ? 'var(--app-border)' : 'transparent'}`,
                    opacity: proc.selected ? 1 : 0.5,
                    transition: 'all 0.2s'
                  }}
                >
                  {editingIndex === idx ? (
                    /* Inline Editing Mode */
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <input
                        type="text"
                        value={proc.procedureName}
                        onChange={(e) => setProcedures(prev => prev.map((p, i) => i === idx ? { ...p, procedureName: e.target.value } : p))}
                        placeholder="Procedure Name"
                        style={{ width: '100%', padding: '8px 12px', background: 'var(--app-input-bg)', border: '1px solid var(--app-border)', borderRadius: '8px', color: 'var(--app-text)', fontSize: '13px' }}
                      />
                      <div style={{ display: 'flex', gap: '10px' }}>
                        <input
                          type="text"
                          value={proc.condition}
                          onChange={(e) => setProcedures(prev => prev.map((p, i) => i === idx ? { ...p, condition: e.target.value } : p))}
                          placeholder="Condition / Target Tooth"
                          style={{ flex: 1, padding: '8px 12px', background: 'var(--app-input-bg)', border: '1px solid var(--app-border)', borderRadius: '8px', color: 'var(--app-text)', fontSize: '13px' }}
                        />
                        <input
                          type="number"
                          value={proc.estCostMin}
                          onChange={(e) => setProcedures(prev => prev.map((p, i) => i === idx ? { ...p, estCostMin: Number(e.target.value) || 0 } : p))}
                          placeholder="Min (₹)"
                          style={{ width: '95px', padding: '8px 12px', background: 'var(--app-input-bg)', border: '1px solid var(--app-border)', borderRadius: '8px', color: 'var(--app-text)', fontSize: '13px' }}
                        />
                        <input
                          type="number"
                          value={proc.estCostMax}
                          onChange={(e) => setProcedures(prev => prev.map((p, i) => i === idx ? { ...p, estCostMax: Number(e.target.value) || 0 } : p))}
                          placeholder="Max (₹)"
                          style={{ width: '95px', padding: '8px 12px', background: 'var(--app-input-bg)', border: '1px solid var(--app-border)', borderRadius: '8px', color: 'var(--app-text)', fontSize: '13px' }}
                        />
                      </div>
                      <input
                        type="text"
                        value={proc.description}
                        onChange={(e) => setProcedures(prev => prev.map((p, i) => i === idx ? { ...p, description: e.target.value } : p))}
                        placeholder="Clinical process details / Cure notes"
                        style={{ width: '100%', padding: '8px 12px', background: 'var(--app-input-bg)', border: '1px solid var(--app-border)', borderRadius: '8px', color: 'var(--app-text)', fontSize: '13px' }}
                      />
                      <button
                        onClick={() => setEditingIndex(null)}
                        style={{ alignSelf: 'flex-end', background: 'var(--app-accent)', border: 'none', color: '#fff', padding: '6px 14px', borderRadius: '6px', fontWeight: 700, fontSize: '12px', cursor: 'pointer' }}
                      >
                        ✓ Done Editing
                      </button>
                    </div>
                  ) : (
                    /* Display Mode */
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontSize: '14px', fontWeight: 700, color: 'var(--app-text)' }}>
                          <input
                            type="checkbox"
                            checked={proc.selected}
                            onChange={() => setProcedures(prev => prev.map((p, i) => i === idx ? { ...p, selected: !p.selected } : p))}
                          />
                          {proc.procedureName}
                        </label>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--app-accent)', fontFamily: 'monospace' }}>
                            ₹{proc.estCostMin.toLocaleString('en-IN')} - ₹{proc.estCostMax.toLocaleString('en-IN')}
                          </span>
                          <button
                            onClick={() => setEditingIndex(idx)}
                            title="Edit Procedure & Cost"
                            style={{ background: 'none', border: 'none', color: 'var(--app-accent)', cursor: 'pointer', fontSize: '14px' }}
                          >
                            ✏️
                          </button>
                          <button
                            onClick={() => setProcedures(prev => prev.filter((_, i) => i !== idx))}
                            title="Remove Item"
                            style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '14px' }}
                          >
                            🗑️
                          </button>
                        </div>
                      </div>
                      <p style={{ margin: '4px 0 0 28px', fontSize: '12px', color: 'var(--app-muted)' }}>
                        Target: <strong style={{ color: 'var(--app-text-secondary)' }}>{proc.condition}</strong> • {proc.description}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Financial Calculation Summary */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{
              background: 'var(--app-surface)',
              border: '1px solid var(--app-border)',
              borderRadius: '20px',
              padding: '24px',
              boxShadow: 'var(--app-shadow-md, 0 4px 20px rgba(0,0,0,0.05))'
            }}>
              <h3 style={{ margin: '0 0 16px', fontSize: '17px', fontWeight: 700, color: 'var(--app-accent)' }}>
                💳 Financial Breakdown & Adjustments
              </h3>

              {/* Adjustments Form */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '20px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--app-muted)', marginBottom: '6px' }}>
                    CLINIC DISCOUNT (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={discountPct}
                    onChange={(e) => setDiscountPct(Number(e.target.value) || 0)}
                    placeholder="0%"
                    style={{ width: '100%', padding: '10px 12px', background: 'var(--app-input-bg)', border: '1px solid var(--app-border)', borderRadius: '8px', color: 'var(--app-text)', fontSize: '14px' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--app-muted)', marginBottom: '6px' }}>
                    INSURANCE COVERAGE (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={insuranceCoverage}
                    onChange={(e) => setInsuranceCoverage(Number(e.target.value) || 0)}
                    placeholder="₹0"
                    style={{ width: '100%', padding: '10px 12px', background: 'var(--app-input-bg)', border: '1px solid var(--app-border)', borderRadius: '8px', color: 'var(--app-text)', fontSize: '14px' }}
                  />
                </div>
              </div>

              {/* Calculation Summary Box */}
              <div style={{
                background: 'var(--app-surface-2)',
                border: '1px solid var(--app-border)',
                borderRadius: '14px',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: 'var(--app-muted)' }}>
                  <span>Subtotal Range:</span>
                  <span style={{ color: 'var(--app-text)', fontWeight: 600 }}>₹{rawMinTotal.toLocaleString('en-IN')} - ₹{rawMaxTotal.toLocaleString('en-IN')}</span>
                </div>
                {discountPct > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#10b981' }}>
                    <span>Discount ({discountPct}%):</span>
                    <span>-₹{discountAmountMin.toLocaleString('en-IN')} - -₹{discountAmountMax.toLocaleString('en-IN')}</span>
                  </div>
                )}
                {insuranceCoverage > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: 'var(--app-accent)' }}>
                    <span>Insurance Coverage:</span>
                    <span>-₹{insuranceCoverage.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div style={{ borderTop: '1px solid var(--app-border)', paddingTop: '10px', display: 'flex', justifyContent: 'space-between', fontSize: '16px', fontWeight: 800 }}>
                  <span style={{ color: 'var(--app-text)' }}>NET TOTAL PAYABLE:</span>
                  <span style={{ color: 'var(--app-accent)', fontFamily: 'monospace' }}>
                    ₹{finalMinTotal.toLocaleString('en-IN')} - ₹{finalMaxTotal.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <button
                onClick={handleExportPDF}
                style={{
                  width: '100%',
                  marginTop: '20px',
                  background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                  border: '1px solid #38bdf8',
                  color: '#ffffff',
                  padding: '12px',
                  borderRadius: '12px',
                  fontWeight: 700,
                  fontSize: '14px',
                  cursor: 'pointer',
                  boxShadow: '0 0 20px rgba(56, 189, 248, 0.4)'
                }}
              >
                📄 Export Official Cost Quotation PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
