import React, { useState, useRef, useEffect, useCallback } from "react";
import axios from "axios";
import { useForm } from "react-hook-form";
import { useLocation } from 'react-router-dom';
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { motion, AnimatePresence } from "framer-motion";
import { apiUrl, aiUrl } from '../config/api';
import { useTheme } from '../context/ThemeContext';
import { CLASS_DATA, getRec } from '../config/constants';
import { generateDentSamPdfReport } from '../utils/pdfGenerator';
import { generateTreatmentPlanFromDetections, TreatmentProcedure } from '../config/treatmentPlanHelper';
import teeth from '../assets/image9.png';

interface Detection {
  box: [number, number, number, number];
  mask?: [number, number][];
  label: string | number;
  conf: number;
}

interface PatientData {
  firstName?: string;
  middleName?: string;
  lastName?: string;
  age?: number;
  birthDate?: string;
  gender?: string;
  clinicId?: number | string;
}

function ImageUpload() {
  const location = useLocation();
  const prefilledClinicId: string = String((location.state as any)?.clinicId || '');

  const { register, handleSubmit, formState: { errors }, setValue } = useForm();

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const logoRef = useRef<HTMLImageElement>(null);
  const view = useRef({ scale: 1, pX: 0, pY: 0, hoveredIndex: -1 });

  const { theme } = useTheme();
  const [hasImage, setHasImage] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [boxes, setBoxes] = useState<Detection[]>([]);
  const [activeFilters, setActiveFilters] = useState<{ [k: string]: boolean }>({});
  const [viewMode, setViewMode] = useState<"box" | "mask" | "combined">("combined");
  const [showAnnotations, setShowAnnotations] = useState(true);
  const [contrast, setContrast] = useState(100);
  const [brightness, setBrightness] = useState(100);
  const [invert, setInvert] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [zoomPct, setZoomPct] = useState(100);

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [isDragActive, setIsDragActive] = useState(false);

  const [patientName, setPatientName] = useState("");
  const [patientDob, setPatientDob] = useState("");
  const [patientAge, setPatientAge] = useState("");
  const [patientSex, setPatientSex] = useState("");
  const [fetchingPatient, setFetchingPatient] = useState(false);
  const [patientStatus, setPatientStatus] = useState<"idle" | "found" | "not-found">("idle");
  const [treatmentPlan, setTreatmentPlan] = useState<TreatmentProcedure[]>([]);
  const [editingTpIndex, setEditingTpIndex] = useState<number | null>(null);

  useEffect(() => {
    if (boxes.length > 0) {
      setTreatmentPlan(generateTreatmentPlanFromDetections(boxes));
    } else {
      setTreatmentPlan([]);
    }
  }, [boxes]);

  const handleAddCustomProcedure = () => {
    const newProc: TreatmentProcedure = {
      id: `custom_${Date.now()}`,
      condition: 'Custom Condition',
      procedureName: 'Custom Dental Procedure',
      description: 'Custom clinical process to cure.',
      estCostMin: 150,
      estCostMax: 300,
      selected: true,
    };
    setTreatmentPlan(prev => [...prev, newProc]);
    setEditingTpIndex(treatmentPlan.length);
  };

  // ── Toast ──────────────────────────────────────────────────────────────
  const [toast, setToast] = useState<{ msg: string; type: "info" | "success" | "error" } | null>(null);
  const showToast = (msg: string, type: "info" | "success" | "error" = "info") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const calculateAge = (birthDate: string): number => {
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) age--;
    return age;
  };

  // ── Patient fetch ───────────────────────────────────────────────────────
  const fetchPatientDetails = useCallback(async (clinicId: string) => {
    if (!clinicId?.trim()) {
      setPatientStatus("idle"); setPatientName(""); setPatientDob(""); setPatientAge(""); setPatientSex("");
      return;
    }
    setFetchingPatient(true); setPatientStatus("idle");
    const token = localStorage.getItem("token") || sessionStorage.getItem("token");
    const authToken = token?.startsWith("Bearer ") ? token : `Bearer ${token}`;
    try {
      const res = await axios.get<PatientData>(apiUrl(`/api/dentists/patients/${clinicId}`), { headers: { authorization: authToken } });
      const d = res.data;
      setPatientName([d.firstName, d.middleName, d.lastName].filter(Boolean).join(" ") || "");
      setPatientDob(d.birthDate ? d.birthDate.split('T')[0] : "");
      setPatientAge(d.birthDate ? String(calculateAge(d.birthDate)) : d.age ? String(d.age) : "");
      setPatientSex(d.gender || "");
      setPatientStatus("found");
      showToast("Patient details loaded", "success");
    } catch {
      setPatientName(""); setPatientDob(""); setPatientAge(""); setPatientSex("");
      setPatientStatus("not-found");
      showToast("Patient not found for this Clinic ID", "error");
    } finally {
      setFetchingPatient(false);
    }
  }, []);

  const handleClinicIdBlur = (e: React.FocusEvent<HTMLInputElement>) => fetchPatientDetails(e.target.value);

  useEffect(() => {
    if (prefilledClinicId) { setValue('clinicId', prefilledClinicId); fetchPatientDetails(prefilledClinicId); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Canvas draw ─────────────────────────────────────────────────────────
  const draw = useCallback(() => {
    const canvas = canvasRef.current, img = imageRef.current;
    if (!canvas || !img) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.filter = `contrast(${contrast}%) brightness(${brightness}%) invert(${invert ? 100 : 0}%)`;
    ctx.drawImage(img, 0, 0);
    ctx.restore();

    if (showAnnotations && boxes.length > 0) {
      boxes.forEach((item, i) => {
        const labelKey = typeof item.label === "number" ? Object.keys(CLASS_DATA)[item.label] : item.label;
        if (!activeFilters[labelKey]) return;
        const [x1, y1, x2, y2] = item.box;
        const mask = item.mask;
        const data = CLASS_DATA[labelKey] || { color: "#fff" };
        const color = data.color;
        ctx.save();
        if ((viewMode === "mask" || viewMode === "combined") && mask && mask.length > 0) {
          ctx.beginPath(); ctx.moveTo(mask[0][0], mask[0][1]);
          for (let j = 1; j < mask.length; j++) ctx.lineTo(mask[j][0], mask[j][1]);
          ctx.closePath(); ctx.fillStyle = color + "33"; ctx.fill();
          ctx.lineWidth = 1; ctx.strokeStyle = color; ctx.stroke();
        }
        if (viewMode === "box" || viewMode === "combined") {
          ctx.strokeStyle = color; ctx.lineWidth = i === view.current.hoveredIndex ? 3 : 1.5;
          ctx.setLineDash([5, 3]); ctx.strokeRect(x1, y1, x2 - x1, y2 - y1); ctx.setLineDash([]);
        }
        ctx.font = "600 11px 'Inter', sans-serif";
        const text = `${labelKey} ${(item.conf * 100).toFixed(0)}%`;
        const textWidth = ctx.measureText(text).width + 8;
        ctx.fillStyle = color;
        ctx.fillRect(x1, y1 - 20, textWidth, 20);
        ctx.fillStyle = "#fff"; ctx.textBaseline = "middle";
        ctx.fillText(text, x1 + 4, y1 - 10);
        ctx.restore();
      });
    }
  }, [boxes, activeFilters, viewMode, showAnnotations, contrast, brightness, invert]);

  useEffect(() => { draw(); }, [draw]);

  const updateTransform = () => {
    if (canvasContainerRef.current) {
      const { scale, pX, pY } = view.current;
      canvasContainerRef.current.style.transform = `translate(${pX}px, ${pY}px) scale(${scale})`;
    }
    setZoomPct(Math.round(view.current.scale * 100));
  };

  const resetZoom = () => {
    const img = imageRef.current, vp = viewportRef.current;
    if (!img || !vp) return;
    const vW = vp.clientWidth, vH = vp.clientHeight;
    const scale = Math.min(vW / img.width, vH / img.height) * 0.9;
    view.current.scale = scale;
    view.current.pX = (vW - img.width * scale) / 2;
    view.current.pY = (vH - img.height * scale) / 2;
    updateTransform();
  };

  const adjustZoom = (delta: number) => {
    const newScale = view.current.scale + delta;
    if (newScale > 0.1 && newScale < 5) { view.current.scale = newScale; updateTransform(); }
  };

  const toggleFullScreen = () => {
    if (!document.fullscreenElement) {
      viewportRef.current?.requestFullscreen().catch(() => showToast("Fullscreen not supported", "error"));
    } else {
      document.exitFullscreen();
    }
  };

  const getImgPos = (e: React.MouseEvent) => {
    const rect = viewportRef.current!.getBoundingClientRect();
    return { x: (e.clientX - rect.left - view.current.pX) / view.current.scale, y: (e.clientY - rect.top - view.current.pY) / view.current.scale };
  };

  const onViewportMouseMove = (e: React.MouseEvent) => {
    if (!imageRef.current) return;
    if (e.buttons === 1) { view.current.pX += e.movementX; view.current.pY += e.movementY; updateTransform(); return; }
    const { x, y } = getImgPos(e);
    let found = -1;
    for (let i = boxes.length - 1; i >= 0; i--) {
      const item = boxes[i];
      const labelKey = typeof item.label === "number" ? Object.keys(CLASS_DATA)[item.label] : item.label;
      if (!activeFilters[labelKey] || !showAnnotations) continue;
      const [bx1, by1, bx2, by2] = item.box;
      if (x >= bx1 && x <= bx2 && y >= by1 && y <= by2) { found = i; break; }
    }
    if (found !== view.current.hoveredIndex) {
      view.current.hoveredIndex = found;
      if (canvasRef.current) canvasRef.current.style.cursor = found !== -1 ? "pointer" : "crosshair";
      draw();
    }
  };

  const onViewportClick = () => {
    setSelectedIndex(view.current.hoveredIndex !== -1 ? view.current.hoveredIndex : null);
  };

  const initFilters = (data: Detection[]) => {
    const filters: { [k: string]: boolean } = {};
    data.forEach(i => { const lk = typeof i.label === "number" ? Object.keys(CLASS_DATA)[i.label] : i.label; filters[lk] = true; });
    setActiveFilters(filters);
  };

  // ── Upload & detect ─────────────────────────────────────────────────────
  const handleUpload = async (file: File) => {
    if (!file.type.startsWith("image/")) { showToast("Invalid file type", "error"); return; }
    setBoxes([]); setSelectedIndex(null); setHasImage(true); setAnalyzing(true); setSaved(false);
    const img = new Image();
    img.src = URL.createObjectURL(file);
    await new Promise(r => { img.onload = r; });
    imageRef.current = img;
    if (canvasRef.current) { canvasRef.current.width = img.width; canvasRef.current.height = img.height; }
    resetZoom(); draw(); showToast("Processing OPG...", "info");
    try {
      const formData = new FormData(); formData.append("image_file", file);
      const res = await fetch(aiUrl('/detect'), { method: "POST", body: formData });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || `HTTP Error ${res.status}`);
      }
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) { setBoxes(data); initFilters(data); showToast(`Analysis complete — ${data.length} finding(s)`, "success"); }
      else { showToast("No anomalies detected — Healthy!", "success"); }
    } catch { showToast("Error connecting to AI service", "error"); }
    finally { setAnalyzing(false); }
  };

  const onDragOver = (e: React.DragEvent) => { e.preventDefault(); setIsDragActive(true); };
  const onDragLeave = () => setIsDragActive(false);
  const onDrop = (e: React.DragEvent) => { e.preventDefault(); setIsDragActive(false); if (e.dataTransfer.files.length) handleUpload(e.dataTransfer.files[0]); };
  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => { if (e.target.files?.length) handleUpload(e.target.files[0]); };
  const toggleFilter = (lbl: string) => setActiveFilters(prev => ({ ...prev, [lbl]: !prev[lbl] }));

  const findingsCounts: { [k: string]: number } = {};
  boxes.forEach(i => {
    const lk = typeof i.label === "number" ? Object.keys(CLASS_DATA)[i.label] : i.label;
    findingsCounts[lk] = (findingsCounts[lk] || 0) + 1;
  });

  // ── PDF ─────────────────────────────────────────────────────────────────
  const generatePdfDoc = () => {
    const pName = patientName || "Anonymous";
    const imgData = canvasRef.current ? canvasRef.current.toDataURL("image/jpeg", 0.95) : undefined;

    const formattedFindings = boxes.map((item) => {
      const lk = typeof item.label === "number" ? Object.keys(CLASS_DATA)[item.label] : item.label;
      const d = CLASS_DATA[lk] || { sev: 'Unknown' };
      return {
        condition: lk,
        confidence: item.conf,
        severity: d.sev,
        suggestion: getRec(d, item.conf)
      };
    });

    const doc = generateDentSamPdfReport({
      title: 'AI Diagnostic Report',
      patientInfo: {
        name: pName,
        age: patientAge,
        sex: patientSex,
        totalFindings: boxes.length
      },
      imageDataUrl: imgData,
      findings: formattedFindings,
      treatmentPlan: treatmentPlan.filter(tp => tp.selected).map(tp => ({
        procedureName: tp.procedureName,
        condition: tp.condition,
        estCostMin: tp.estCostMin,
        estCostMax: tp.estCostMax
      }))
    });

    return { doc, pName };
  };

  const downloadReport = () => {
    if (!imageRef.current) { showToast("No image to report", "error"); return; }
    const { doc, pName } = generatePdfDoc();
    doc.save(`${pName.replace(/[^a-z0-9]/gi, "_").toLowerCase()}_Diagnosis.pdf`);
    showToast("PDF Downloaded", "success");
  };

  // ── Save to patient ─────────────────────────────────────────────────────
  async function handleSave(data: any) {
    if (boxes.length === 0 || !imageRef.current) { showToast("Please upload and analyze an X-ray first!", "error"); return; }
    if (patientStatus !== "found") { showToast("Enter a valid Clinic ID before saving", "error"); return; }
    setSaving(true); setSaved(false);
    const baseURL = apiUrl(`/api/dentists/patients/${data.clinicId}/xrays`);
    const token = localStorage.getItem("token") || sessionStorage.getItem("token");
    const authToken = token?.startsWith("Bearer ") ? token : `Bearer ${token}`;
    try {
      const imgData = canvasRef.current!.toDataURL("image/jpeg", 0.9);
      const blob = await (await fetch(imgData)).blob();
      if (blob.size === 0) { showToast("Image data is empty!", "error"); setSaving(false); return; }
      const file = new File([blob], "xray.jpg", { type: blob.type || "image/jpeg" });
      const { doc } = generatePdfDoc();
      const pdfFile = new File([doc.output('blob')], "report.pdf", { type: "application/pdf" });
      const formData = new FormData();
      formData.append("xray", file); formData.append("reportPdf", pdfFile);
      formData.append("xrayDate", data.xrayDate || new Date().toISOString().split("T")[0]);
      await axios.post(baseURL, formData, { headers: { Authorization: authToken } });
      setSaved(true); showToast("X-ray & Report saved to patient record ✓", "success");
    } catch (err: any) {
      showToast(err.response?.data?.error || err.response?.data?.message || "Failed to save X-ray", "error");
    } finally { setSaving(false); }
  }

  const selectedDetail = selectedIndex !== null ? boxes[selectedIndex] : null;
  const selectedLabel = selectedDetail ? (typeof selectedDetail.label === "number" ? Object.keys(CLASS_DATA)[selectedDetail.label] : selectedDetail.label) : "";
  const selectedData = selectedLabel ? CLASS_DATA[selectedLabel] : null;

  const toastColors: Record<string, string> = { success: "#22c55e", error: "#ef4444", info: "var(--app-accent)" };

  return (
    <div className="detect-container" style={{ position: 'relative' }}>
      <style>{`
        .xr-input {
          width: 100%; padding: 9px 13px; border-radius: 8px; font-size: 0.83rem;
          background: var(--app-input-bg); border: 1px solid var(--app-input-border);
          color: var(--app-text); outline: none; font-family: 'Inter', sans-serif;
          transition: border-color .18s, box-shadow .18s;
        }
        .xr-input::placeholder { color: var(--app-muted); }
        .xr-input:focus { border-color: var(--app-accent); box-shadow: 0 0 0 3px var(--app-accent-glow); }
        .xr-input:disabled { opacity: 0.5; cursor: not-allowed; }
        
        .xr-section-title {
          font-size: 0.62rem; font-weight: 700; color: var(--app-muted);
          text-transform: uppercase; letter-spacing: 0.12em; margin: 0 0 12px;
          display: flex; align-items: center; gap: 6px;
        }
        .xr-section-title::before {
          content: ''; width: 14px; height: 2px;
          background: var(--app-accent); border-radius: 2px; flex-shrink: 0;
        }
          
        .detect-panel {
          background: var(--app-surface);
          border: 1px solid var(--app-border);
          border-radius: 14px;
          padding: 18px 20px;
          box-shadow: var(--app-shadow-sm);
          transition: box-shadow 0.25s ease, transform 0.25s ease, border-color 0.25s ease;
          position: relative;
          overflow: hidden;
        }
        .detect-panel::before {
          content: '';
          position: absolute;
          top: 0; left: 0; right: 0;
          height: 1.5px;
          background: linear-gradient(90deg, var(--app-accent), var(--app-accent-2, #8b5cf6));
          opacity: 0;
          transition: opacity 0.25s;
        }
        .detect-panel:hover {
          box-shadow: var(--app-shadow);
          transform: translateY(-2px);
          border-color: rgba(6,182,212,0.3);
        }
        .detect-panel:hover::before { opacity: 0.8; }
        [data-theme='dark'] .detect-panel {
          background: var(--app-surface);
          border-color: rgba(6,182,212,0.12);
          box-shadow: var(--app-shadow-sm), 0 0 0 1px rgba(6,182,212,0.04);
        }
        [data-theme='dark'] .detect-panel:hover {
          border-color: rgba(6,182,212,0.28);
          box-shadow: var(--app-shadow), 0 0 0 1px rgba(6,182,212,0.1);
        }

        /* Upload zone */
        .xr-upload-zone {
          border: 2px dashed var(--app-border); border-radius: 14px;
          padding: 36px 20px; text-align: center; cursor: pointer;
          transition: all .25s cubic-bezier(0.16,1,0.3,1);
          background: var(--app-surface-2);
          position: relative;
          overflow: hidden;
        }
        .xr-upload-zone::before {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(135deg, var(--app-accent-glow), transparent);
          opacity: 0;
          transition: opacity .25s;
        }
        .xr-upload-zone:hover { border-color: var(--app-accent); border-style: solid; }
        .xr-upload-zone:hover::before { opacity: 1; }
        .xr-upload-zone.drag-active {
          border-color: var(--app-accent) !important; border-style: solid !important;
          background: var(--app-accent-glow) !important;
          transform: scale(1.02);
        }
        .xr-upload-zone.drag-active::before { opacity: 1; }
        .upload-cloud-icon {
          font-size: 2.5rem;
          margin-bottom: 10px;
          display: block;
          animation: floatAnim 3.5s ease-in-out infinite;
          filter: drop-shadow(0 4px 12px var(--app-accent-glow));
          transition: filter .2s;
        }
        .xr-upload-zone:hover .upload-cloud-icon {
          filter: drop-shadow(0 6px 20px var(--app-accent-glow-strong));
        }
          
        .xr-action-btn {
          display: flex; align-items: center; justify-content: center; gap: 7px;
          width: 100%; padding: 11px 16px; border-radius: 9px; border: none;
          font-size: 0.84rem; font-weight: 600; cursor: pointer;
          font-family: 'Inter', sans-serif;
          transition: all .22s cubic-bezier(0.16,1,0.3,1);
          position: relative; overflow: hidden;
        }
        .xr-action-btn::after {
          content: '';
          position: absolute; inset: 0;
          background: rgba(255,255,255,0.15);
          transform: translateX(-110%) skewX(-8deg);
          transition: transform 0.45s cubic-bezier(0.16,1,0.3,1);
          pointer-events: none;
        }
        .xr-action-btn:hover:not(:disabled)::after { transform: translateX(110%) skewX(-8deg); }
        .xr-action-btn:hover:not(:disabled) {
          transform: translateY(-2px);
          filter: brightness(1.12);
          box-shadow: 0 6px 20px rgba(0,0,0,0.2);
        }
        .xr-action-btn:active:not(:disabled) { transform: translateY(0); }
        .xr-action-btn:disabled { opacity: 0.45; cursor: not-allowed; }
        
        .xr-range { width: 100%; height: 4px; -webkit-appearance: none; appearance: none;
          background: var(--app-border); border-radius: 2px; outline: none; cursor: pointer; }
        .xr-range::-webkit-slider-thumb { -webkit-appearance: none; height: 14px; width: 14px;
          border-radius: 50%; background: var(--app-accent); cursor: pointer;
          border: 2px solid var(--app-surface); box-shadow: 0 0 0 2px var(--app-accent), 0 0 8px var(--app-accent-glow); }

        /* Viewer header toolbar icons */
        .viewer-icon-btn {
          width: 30px; height: 30px;
          display: flex; align-items: center; justify-content: center;
          border-radius: 7px;
          background: var(--app-surface-2);
          border: 1px solid var(--app-border);
          color: var(--app-muted);
          cursor: pointer;
          transition: all 0.18s ease;
          font-size: 0.75rem;
          font-weight: 700;
          font-family: 'JetBrains Mono', monospace;
        }
        .viewer-icon-btn:hover {
          border-color: var(--app-accent);
          color: var(--app-accent);
          background: var(--app-accent-glow);
        }

        /* Finding row enhanced */
        .xr-finding-row {
          padding: 10px 12px;
          border-radius: 10px;
          cursor: pointer;
          border: 1px solid transparent;
          transition: all 0.2s ease;
          position: relative;
          overflow: hidden;
        }
        .xr-finding-row:hover {
          background: var(--app-surface-2);
          border-color: var(--app-border);
          transform: translateX(3px);
        }
        .xr-finding-row.active {
          background: var(--app-accent-glow);
          border-color: var(--app-accent);
        }

        /* Analyzing overlay */
        @keyframes neuralRing {
          0%   { transform: scale(0.8); opacity: 0.6; }
          50%  { transform: scale(1.4); opacity: 0; }
          100% { transform: scale(0.8); opacity: 0; }
        }
      `}</style>
      
      <img ref={logoRef} src={teeth} style={{ display: 'none' }} alt="DentSAM Logo" crossOrigin="anonymous" />

      {/* AI Scan Progress */}
      {analyzing && <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: 3, zIndex: 9999, background: 'var(--app-accent-glow)' }}><motion.div style={{ height: '100%', background: 'var(--app-accent)' }} animate={{ width: ['0%', '100%'] }} transition={{ duration: 2, repeat: Infinity }} /></div>}

      {/* Toast notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -10, x: '-50%' }} animate={{ opacity: 1, y: 0, x: '-50%' }} exit={{ opacity: 0, y: -10, x: '-50%' }}
            style={{
              position: 'fixed', top: 80, left: '50%', zIndex: 9999,
              background: 'var(--app-surface)', border: `1px solid ${toastColors[toast.type]}55`,
              color: toastColors[toast.type], padding: '10px 20px', borderRadius: 8,
              fontSize: '0.85rem', fontWeight: 600, boxShadow: 'var(--app-shadow-lg)',
              display: 'flex', alignItems: 'center', gap: 8,
            }}
          >
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: toastColors[toast.type] }} />
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Page Header */}
      <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
        <h2 style={{
          fontSize: 'clamp(1.4rem, 3vw, 2rem)', fontWeight: 800,
          color: 'var(--app-text)', margin: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12,
          letterSpacing: '-0.03em',
        }}>
          <span style={{ fontSize: '1.6rem' }}>🦷</span>
          Upload &amp; Analyze X-Ray
        </h2>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.75rem', marginTop: '0.6rem', flexWrap: 'wrap' }}>
          {['YOLO11', 'MobileSAM', 'AI-powered'].map(tag => (
            <span key={tag} style={{
              fontFamily: 'monospace', fontSize: '0.62rem', fontWeight: 700,
              letterSpacing: '0.1em', textTransform: 'uppercase',
              color: 'var(--app-accent)',
              background: 'var(--app-accent-glow)',
              border: '1px solid var(--app-border-glow)',
              padding: '3px 10px', borderRadius: '999px',
            }}>{tag}</span>
          ))}
          {boxes.length > 0 && (
            <span style={{ marginLeft: '0.5rem', color: 'var(--app-accent)', fontWeight: 600 }}>
              · {boxes.length} finding{boxes.length !== 1 ? 's' : ''} detected
            </span>
          )}
        </div>
      </div>

      {/* Main Layout */}
      <div style={{ display: 'flex', gap: '1.25rem', maxWidth: '1400px', margin: '0 auto', flexWrap: 'wrap', alignItems: 'flex-start' }}>

        {/* ── LEFT PANEL (Canvas) ── */}
        <div style={{ flex: '1 1 600px', display: 'flex', flexDirection: 'column', gap: '1rem', minWidth: 0 }}>
          <div className="detect-card" style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 180px)', minHeight: 500, padding: 0, overflow: 'hidden' }}>

            {/* Header / Toolbar */}
            <div className="detect-card-header" style={{ padding: '14px 20px', borderBottom: '1px solid var(--app-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--app-text)', fontWeight: 700, fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ color: 'var(--app-accent)' }}>📷</span> X-Ray Viewer
              </span>

              {hasImage && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                  {/* View mode toggle */}
                  <div style={{ display: 'flex' }}>
                    <button className={`detect-mode-btn${viewMode === 'box' ? ' active' : ''}`} onClick={() => setViewMode('box')}>☐ Box</button>
                    <button className={`detect-mode-btn${viewMode === 'mask' ? ' active' : ''}`} onClick={() => setViewMode('mask')}>◇ Mask</button>
                    <button className={`detect-mode-btn${viewMode === 'combined' ? ' active' : ''}`} onClick={() => setViewMode('combined')}>⊞ Both</button>
                  </div>

                  {/* Zoom controls */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'var(--app-bg)', padding: '3px 8px', borderRadius: 8, border: '1px solid var(--app-border)' }}>
                    <button className="viewer-icon-btn" onClick={() => adjustZoom(-0.1)} title="Zoom out">−</button>
                    <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--app-accent)', width: 36, textAlign: 'center', fontFamily: 'monospace' }}>{zoomPct}%</span>
                    <button className="viewer-icon-btn" onClick={() => adjustZoom(0.1)} title="Zoom in">+</button>
                    <div style={{ width: 1, height: 12, background: 'var(--app-border)' }} />
                    <button className="viewer-icon-btn" onClick={resetZoom} title="Fit to screen">FIT</button>
                    <div style={{ width: 1, height: 12, background: 'var(--app-border)' }} />
                    <button className="viewer-icon-btn" onClick={toggleFullScreen} title="Fullscreen">⛶</button>
                  </div>
                </div>
              )}
            </div>

            {/* Canvas Area */}
            <div
              className="detect-card-body"
              style={{ flex: 1, position: 'relative', overflow: 'hidden', padding: 0 }}
              onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop}
            >
              <div
                ref={viewportRef}
                onMouseMove={onViewportMouseMove} onClick={onViewportClick}
                style={{ width: '100%', height: '100%', position: 'relative', overflow: 'hidden', cursor: hasImage ? 'crosshair' : 'default', background: 'var(--app-bg)' }}
              >
                <div ref={canvasContainerRef} style={{ position: 'absolute', top: 0, left: 0, transformOrigin: '0 0', visibility: hasImage ? 'visible' : 'hidden' }}>
                  <canvas ref={canvasRef} style={{ display: 'block' }} />
                </div>
              </div>

              {!hasImage && !analyzing && (
                <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none', gap: 6 }}>
                  <div style={{ fontSize: '3.5rem', marginBottom: 8, opacity: 0.35, animation: 'floatAnim 4s ease-in-out infinite' }}>📥</div>
                  <p style={{ color: 'var(--app-text)', fontWeight: 700, margin: 0, fontSize: '0.95rem', opacity: 0.7 }}>Drop OPG X-Ray Here</p>
                  <p style={{ color: 'var(--app-muted)', fontSize: '0.78rem', margin: 0, opacity: 0.6 }}>or use the upload panel on the right</p>
                  {/* Dashed border animation hint */}
                  <div style={{
                    position: 'absolute', inset: 20,
                    border: '2px dashed var(--app-border)',
                    borderRadius: 16,
                    opacity: 0.4,
                    pointerEvents: 'none',
                  }} />
                </div>
              )}

              {analyzing && (
                <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'var(--app-surface-glass)', backdropFilter: 'blur(8px)', zIndex: 10, gap: 16 }}>
                  {/* Neural rings */}
                  <div style={{ position: 'relative', width: 80, height: 80, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {[1, 2, 3].map(i => (
                      <div key={i} style={{
                        position: 'absolute', inset: 0,
                        border: `2px solid var(--app-accent)`,
                        borderRadius: '50%',
                        opacity: 0,
                        animation: `neuralRing ${1.2 + i * 0.3}s ease-out ${i * 0.25}s infinite`,
                      }} />
                    ))}
                    <div style={{
                      width: 48, height: 48,
                      background: 'linear-gradient(135deg, var(--app-accent), var(--app-accent-2, #8b5cf6))',
                      borderRadius: '50%',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '1.5rem',
                      animation: 'neuralPulse 1.5s ease-in-out infinite',
                      boxShadow: '0 0 32px var(--app-accent-glow)',
                    }}>🧠</div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <p style={{ color: 'var(--app-text)', fontWeight: 700, margin: '0 0 4px', fontSize: '0.95rem' }}>Running AI Inference...</p>
                    <p style={{ color: 'var(--app-muted)', margin: 0, fontSize: '0.75rem', fontFamily: 'monospace' }}>YOLO11 · MobileSAM · analyzing</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── RIGHT PANEL (Controls) ── */}
        <div style={{ flex: '1 1 320px', minWidth: '280px', maxWidth: '400px', display: 'flex', flexDirection: 'column', gap: '1rem' }}>

          {/* Patient Record Card */}
          <div className="detect-panel">
            <span className="xr-section-title">Record Details</span>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
              <div>
                <label style={{ fontSize: '0.7rem', color: 'var(--app-muted)', marginBottom: 4, display: 'block' }}>Clinic ID</label>
                <div style={{ position: 'relative' }}>
                  <input className="xr-input" type="text" placeholder="Enter ID & press Tab" {...register("clinicId", { required: true, onBlur: handleClinicIdBlur })} style={{ borderColor: errors.clinicId ? 'var(--app-danger)' : undefined }} />
                  <div style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)' }}>
                    {fetchingPatient && <span>⏳</span>}
                    {!fetchingPatient && patientStatus === 'found' && <span style={{ color: 'var(--app-success)' }}>✓</span>}
                    {!fetchingPatient && patientStatus === 'not-found' && <span style={{ color: 'var(--app-danger)' }}>✗</span>}
                  </div>
                </div>
                {patientStatus === 'found' && (
                  <div style={{ marginTop: 6, padding: '8px 10px', background: 'rgba(34, 197, 94, 0.08)', border: '1px solid rgba(34, 197, 94, 0.25)', borderRadius: 8 }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--app-success)', fontWeight: 700, marginBottom: 2 }}>
                      ✓ {patientName}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--app-text-secondary)', display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      <span>Sex: <strong style={{ color: 'var(--app-text)' }}>{patientSex || 'N/A'}</strong></span>
                      <span>Age: <strong style={{ color: 'var(--app-text)' }}>{patientAge ? patientAge + ' yrs' : 'N/A'}</strong></span>
                      {patientDob && <span>DOB: <strong style={{ color: 'var(--app-accent)' }}>{patientDob}</strong></span>}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label style={{ fontSize: '0.7rem', color: 'var(--app-muted)', marginBottom: 4, display: 'block' }}>X-Ray Date</label>
                <input className="xr-input" type="date" {...register("xrayDate", { required: true })} style={{ borderColor: errors.xrayDate ? 'var(--app-danger)' : undefined }} />
              </div>
            </div>

            <button
              onClick={handleSubmit(handleSave)}
              disabled={saving || boxes.length === 0}
              className="xr-action-btn"
              style={{
                background: saving || boxes.length === 0 ? 'var(--app-surface-2)' : 'linear-gradient(135deg, #06b6d4, #3b82f6)',
                color: saving || boxes.length === 0 ? 'var(--app-muted)' : '#ffffff',
                border: 'none',
              }}
            >
              {saving ? 'Saving...' : saved ? '✅ Saved Successfully' : '💾 Save to Patient Record'}
            </button>
          </div>

          {!hasImage && (
            <div className="detect-panel">
              <span className="xr-section-title">Upload Image</span>
              <div
                className={`xr-upload-zone ${isDragActive ? 'drag-active' : ''}`}
                onClick={() => fileInputRef.current?.click()}
              >
                <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={onFileChange} />
                <span className="upload-cloud-icon">☁️</span>
                <p style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--app-text)', margin: '0 0 6px', position: 'relative', zIndex: 1 }}>Upload X-Ray</p>
                <p style={{ fontSize: '0.7rem', color: 'var(--app-muted)', margin: '0 0 10px', position: 'relative', zIndex: 1 }}>Click or drag-and-drop OPG image</p>
                <div style={{ display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'wrap', position: 'relative', zIndex: 1 }}>
                  {['JPEG', 'PNG', 'WEBP', 'BMP'].map(fmt => (
                    <span key={fmt} style={{
                      fontSize: '0.57rem', fontWeight: 700, letterSpacing: '0.1em',
                      color: 'var(--app-muted)', background: 'var(--app-surface)',
                      border: '1px solid var(--app-border)',
                      padding: '2px 7px', borderRadius: '4px',
                      fontFamily: 'monospace',
                    }}>{fmt}</span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {hasImage && (
            <>
              {/* Adjustments */}
              <div className="detect-panel">
                <span className="xr-section-title">Adjustments</span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {[{ label: 'Contrast', value: contrast, min: 50, max: 200, set: setContrast },
                  { label: 'Brightness', value: brightness, min: 50, max: 150, set: setBrightness }].map(ctrl => (
                    <div key={ctrl.label}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: 6 }}>
                        <span style={{ color: 'var(--app-text-secondary)' }}>{ctrl.label}</span>
                        <span style={{ color: 'var(--app-accent)', fontWeight: 600 }}>{ctrl.value}%</span>
                      </div>
                      <input type="range" className="xr-range" min={ctrl.min} max={ctrl.max} value={ctrl.value} onChange={e => ctrl.set(Number(e.target.value))} />
                    </div>
                  ))}
                  <button
                    onClick={() => setInvert(!invert)}
                    style={{
                      width: '100%', padding: '8px', border: '1px solid var(--app-border)', borderRadius: 8,
                      background: invert ? 'var(--app-accent-glow)' : 'transparent', color: invert ? 'var(--app-accent)' : 'var(--app-text)',
                      fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer',
                    }}
                  >
                    {invert ? '🔃 Invert: ON' : '🔃 Invert Colors'}
                  </button>
                </div>
              </div>

              {/* PDF Report */}
              <div className="detect-panel">
                <button onClick={downloadReport} className="xr-action-btn" style={{ background: 'linear-gradient(135deg, #f43f5e, #fb923c)', border: 'none', color: '#ffffff' }}>
                  📄 Download PDF Report
                </button>
              </div>

              {/* Findings */}
              {Object.keys(findingsCounts).length > 0 && (
                <div className="detect-panel">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <span className="xr-section-title" style={{ margin: 0 }}>Findings</span>
                    <button onClick={() => setShowAnnotations(!showAnnotations)} style={{
                      background: showAnnotations ? 'var(--app-accent-glow)' : 'var(--app-surface-2)',
                      border: `1px solid ${showAnnotations ? 'var(--app-border-glow)' : 'var(--app-border)'}`,
                      color: showAnnotations ? 'var(--app-accent)' : 'var(--app-muted)',
                      fontSize: '0.65rem', cursor: 'pointer', fontWeight: 700,
                      padding: '3px 10px', borderRadius: 6,
                      fontFamily: 'monospace', letterSpacing: '0.06em', textTransform: 'uppercase',
                      transition: 'all 0.18s',
                    }}>
                      {showAnnotations ? '● Visible' : '○ Hidden'}
                    </button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                    {Object.keys(findingsCounts).map(lbl => {
                      const clr = CLASS_DATA[lbl]?.color || '#fff';
                      const sev = CLASS_DATA[lbl]?.sev || 'Unknown';
                      const sevClass = sev?.toLowerCase().includes('critical') ? 'critical'
                        : sev?.toLowerCase().includes('high') ? 'high'
                        : sev?.toLowerCase().includes('medium') ? 'medium'
                        : sev?.toLowerCase().includes('low') ? 'low' : 'normal';
                      const confAvg = boxes
                        .filter(b => (typeof b.label === 'number' ? Object.keys(CLASS_DATA)[b.label] : b.label) === lbl)
                        .reduce((acc, b) => acc + b.conf, 0) / findingsCounts[lbl];
                      return (
                        <div
                          key={lbl}
                          className={`xr-finding-row${activeFilters[lbl] ? '' : ''}`}
                          onClick={() => toggleFilter(lbl)}
                          style={{ opacity: activeFilters[lbl] ? 1 : 0.45 }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <span style={{ width: 9, height: 9, borderRadius: '50%', background: clr, boxShadow: `0 0 8px ${clr}80`, display: 'inline-block', flexShrink: 0 }} />
                              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--app-text)' }}>{lbl}</span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <span className={`sev-badge ${sevClass}`}>{sev}</span>
                              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: clr, fontFamily: 'monospace' }}>×{findingsCounts[lbl]}</span>
                            </div>
                          </div>
                          {/* Confidence bar */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <div className="conf-bar-wrap" style={{ flex: 1 }}>
                              <div
                                className="conf-bar-fill"
                                style={{
                                  width: `${(confAvg * 100).toFixed(0)}%`,
                                  '--fill-start': clr,
                                  '--fill-end': clr + '99',
                                } as React.CSSProperties}
                              />
                            </div>
                            <span style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--app-muted)', fontFamily: 'monospace', flexShrink: 0, width: 32, textAlign: 'right' }}>
                              {(confAvg * 100).toFixed(0)}%
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Treatment Plan & Cost Estimator */}
              {treatmentPlan.length > 0 && (
                <div className="detect-panel" style={{ border: '1px solid rgba(6, 182, 212, 0.3)', background: 'rgba(6, 182, 212, 0.03)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <span className="xr-section-title" style={{ margin: 0 }}>📑 AI Treatment Plan & Cost</span>
                    <button
                      type="button"
                      onClick={handleAddCustomProcedure}
                      style={{
                        background: 'var(--app-accent-glow)',
                        border: '1px solid var(--app-accent)',
                        color: 'var(--app-accent)',
                        fontSize: '0.65rem',
                        fontWeight: 700,
                        padding: '3px 8px',
                        borderRadius: 4,
                        cursor: 'pointer'
                      }}
                    >
                      ➕ Add Procedure
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {treatmentPlan.map((tp, idx) => (
                      <div
                        key={tp.id}
                        style={{
                          padding: '10px 12px',
                          borderRadius: '8px',
                          background: 'var(--app-surface-2)',
                          border: `1px solid ${tp.selected ? 'rgba(6, 182, 212, 0.3)' : 'var(--app-border)'}`,
                          opacity: tp.selected ? 1 : 0.5,
                          transition: 'all 0.2s'
                        }}
                      >
                        {editingTpIndex === idx ? (
                          /* Inline Editable Procedure Form */
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            <div style={{ display: 'flex', gap: 8 }}>
                              <input
                                type="text"
                                className="xr-input"
                                value={tp.procedureName}
                                placeholder="Procedure Name / Process to Cure"
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setTreatmentPlan(prev => prev.map((item, i) => i === idx ? { ...item, procedureName: val } : item));
                                }}
                              />
                            </div>
                            <div style={{ display: 'flex', gap: 8 }}>
                              <input
                                type="text"
                                className="xr-input"
                                value={tp.condition}
                                placeholder="Target Disease / Condition"
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setTreatmentPlan(prev => prev.map((item, i) => i === idx ? { ...item, condition: val } : item));
                                }}
                              />
                              <input
                                type="number"
                                className="xr-input"
                                value={tp.estCostMin}
                                placeholder="Min Cost (₹)"
                                style={{ width: '100px' }}
                                onChange={(e) => {
                                  const val = Number(e.target.value) || 0;
                                  setTreatmentPlan(prev => prev.map((item, i) => i === idx ? { ...item, estCostMin: val } : item));
                                }}
                              />
                              <input
                                type="number"
                                className="xr-input"
                                value={tp.estCostMax}
                                placeholder="Max Cost (₹)"
                                style={{ width: '100px' }}
                                onChange={(e) => {
                                  const val = Number(e.target.value) || 0;
                                  setTreatmentPlan(prev => prev.map((item, i) => i === idx ? { ...item, estCostMax: val } : item));
                                }}
                              />
                            </div>
                            <input
                              type="text"
                              className="xr-input"
                              value={tp.description}
                              placeholder="Clinical process to cure / treatment details"
                              onChange={(e) => {
                                const val = e.target.value;
                                setTreatmentPlan(prev => prev.map((item, i) => i === idx ? { ...item, description: val } : item));
                              }}
                            />
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, marginTop: 4 }}>
                              <button
                                type="button"
                                onClick={() => setEditingTpIndex(null)}
                                style={{
                                  background: 'linear-gradient(135deg, #0284c7, #0369a1)',
                                  border: 'none',
                                  color: '#fff',
                                  fontSize: '0.7rem',
                                  fontWeight: 700,
                                  padding: '4px 12px',
                                  borderRadius: 6,
                                  cursor: 'pointer'
                                }}
                              >
                                ✓ Save Procedure
                              </button>
                            </div>
                          </div>
                        ) : (
                          /* Standard Procedure Row View */
                          <>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.8rem', fontWeight: 700, color: 'var(--app-text)' }}>
                                <input
                                  type="checkbox"
                                  checked={tp.selected}
                                  onChange={() => {
                                    setTreatmentPlan(prev => prev.map((item, i) => i === idx ? { ...item, selected: !item.selected } : item));
                                  }}
                                />
                                {tp.procedureName}
                              </label>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--app-accent)', fontFamily: 'monospace' }}>
                                  ₹{tp.estCostMin.toLocaleString('en-IN')} - ₹{tp.estCostMax.toLocaleString('en-IN')}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setEditingTpIndex(idx)}
                                  title="Edit Procedure & Cost"
                                  style={{
                                    background: 'none',
                                    border: 'none',
                                    color: '#38bdf8',
                                    fontSize: '0.75rem',
                                    cursor: 'pointer',
                                    padding: '0 2px'
                                  }}
                                >
                                  ✏️
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setTreatmentPlan(prev => prev.filter((_, i) => i !== idx));
                                    if (editingTpIndex === idx) setEditingTpIndex(null);
                                  }}
                                  title="Remove Procedure"
                                  style={{
                                    background: 'none',
                                    border: 'none',
                                    color: '#ef4444',
                                    fontSize: '0.75rem',
                                    cursor: 'pointer',
                                    padding: '0 2px'
                                  }}
                                >
                                  🗑️
                                </button>
                              </div>
                            </div>
                            <p style={{ margin: '2px 0 0 24px', fontSize: '0.7rem', color: 'var(--app-muted)' }}>
                              Target: <strong style={{ color: 'var(--app-text-secondary)' }}>{tp.condition}</strong> • {tp.description}
                            </p>
                          </>
                        )}
                      </div>
                    ))}

                    {/* Total Cost Summary */}
                    <div style={{
                      marginTop: 6,
                      padding: '10px 12px',
                      borderRadius: 8,
                      background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.15), rgba(59, 130, 246, 0.15))',
                      border: '1px solid rgba(6, 182, 212, 0.4)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--app-text)' }}>
                        TOTAL ESTIMATED COST:
                      </span>
                      <span style={{ fontSize: '0.9rem', fontWeight: 800, color: '#38bdf8', fontFamily: 'monospace' }}>
                        ₹{treatmentPlan.filter(tp => tp.selected).reduce((acc, tp) => acc + tp.estCostMin, 0).toLocaleString('en-IN')} - ₹{treatmentPlan.filter(tp => tp.selected).reduce((acc, tp) => acc + tp.estCostMax, 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Selected Finding Detail */}
              <AnimatePresence>
                {selectedDetail && selectedData && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="detect-panel" style={{ overflow: 'hidden' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                      <span style={{ width: 12, height: 12, borderRadius: '50%', background: selectedData.color }} />
                      <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{selectedLabel}</span>
                      <span style={{ marginLeft: 'auto', fontSize: '0.75rem', fontWeight: 600, color: selectedData.color }}>{(selectedDetail.conf * 100).toFixed(1)}%</span>
                    </div>
                    <div style={{ fontSize: '0.8rem' }}>
                      <p style={{ margin: '0 0 4px', color: 'var(--app-muted)' }}>Severity: <span style={{ color: selectedData.color, fontWeight: 600 }}>{selectedData.sev}</span></p>
                      <p style={{ margin: 0, color: 'var(--app-text-secondary)' }}>{selectedData.rec}</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          )}

        </div>
      </div>
    </div>
  );
}

export default ImageUpload;
