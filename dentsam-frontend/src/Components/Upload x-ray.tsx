import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import api from '../lib/axiosInstance';
import {
  getCachedPatient,
  getCachedPatients,
  invalidateClinicCache,
  setCachedPatient,
  setCachedPatients,
} from '../lib/clinicCache';
import { aiUrl } from '../config/api';
import { CLASS_DATA, getRec } from '../config/constants';
import { generateTreatmentPlanFromDetections, TreatmentProcedure } from '../config/treatmentPlanHelper';
import Odontogram from './Odontogram';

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
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const prefilledClinicId: string = String(
    searchParams.get('clinicId') || (location.state as any)?.clinicId || ''
  );

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
    setValue,
  } = useForm();
  const watchedClinicId = watch('clinicId');

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const view = useRef({ scale: 1, pX: 0, pY: 0, hoveredIndex: -1 });
  const touchState = useRef<{ dist: number; lastX: number; lastY: number }>({ dist: 0, lastX: 0, lastY: 0 });

  const [hasImage, setHasImage] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [boxes, setBoxes] = useState<Detection[]>([]);
  const [activeFilters, setActiveFilters] = useState<{ [k: string]: boolean }>({});
  const [minConf, setMinConf] = useState<number>(0.25);
  const [viewMode, setViewMode] = useState<'box' | 'mask' | 'combined'>('combined');
  const [showAnnotations, setShowAnnotations] = useState(true);
  const [contrast, setContrast] = useState(100);
  const [brightness, setBrightness] = useState(100);
  const [invert, setInvert] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [zoomPct, setZoomPct] = useState(100);
  const [toolMode, setToolMode] = useState<'pan' | 'roi' | 'ruler'>('pan');
  const [manualLabel, setManualLabel] = useState<string>('Caries');
  const [rulers, setRulers] = useState<Array<{ x1: number; y1: number; x2: number; y2: number }>>([]);
  const drawOp = useRef<{ active: boolean; x1: number; y1: number; x2: number; y2: number }>({
    active: false,
    x1: 0,
    y1: 0,
    x2: 0,
    y2: 0,
  });

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [isDragActive, setIsDragActive] = useState(false);

  const [clinicPatients, setClinicPatients] = useState<PatientData[]>([]);
  const [patientQuery, setPatientQuery] = useState('');
  const [patientPickerOpen, setPatientPickerOpen] = useState(false);

  const [patientName, setPatientName] = useState('');
  const [patientDob, setPatientDob] = useState('');
  const [patientAge, setPatientAge] = useState('');
  const [patientSex, setPatientSex] = useState('');
  const [fetchingPatient, setFetchingPatient] = useState(false);
  const [patientStatus, setPatientStatus] = useState<'idle' | 'found' | 'not-found'>('idle');
  const [treatmentPlan, setTreatmentPlan] = useState<TreatmentProcedure[]>([]);
  const [editingTpIndex, setEditingTpIndex] = useState<number | null>(null);
  const [taggedTeeth, setTaggedTeeth] = useState<string[]>([]);

  const toggleTooth = (fdi: string) => {
    setTaggedTeeth((prev) =>
      prev.includes(fdi) ? prev.filter((t) => t !== fdi) : [...prev, fdi].sort()
    );
  };

  const applyFilterPreset = (preset: 'default' | 'caries' | 'endo' | 'bone') => {
    if (preset === 'default') {
      setContrast(100);
      setBrightness(100);
      setInvert(false);
    } else if (preset === 'caries') {
      setContrast(145);
      setBrightness(96);
      setInvert(false);
    } else if (preset === 'endo') {
      setContrast(165);
      setBrightness(112);
      setInvert(false);
    } else {
      setContrast(125);
      setBrightness(102);
      setInvert(true);
    }
  };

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
    setTreatmentPlan((prev) => [...prev, newProc]);
    setEditingTpIndex(treatmentPlan.length);
  };

  const calculateAge = (birthDate: string): number => {
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) age--;
    return age;
  };

  const fetchPatientDetails = useCallback(async (clinicId: string) => {
    if (!clinicId?.trim()) {
      setPatientStatus('idle');
      setPatientName('');
      setPatientDob('');
      setPatientAge('');
      setPatientSex('');
      return;
    }

    const applyPatient = (d: PatientData) => {
      setPatientName([d.firstName, d.middleName, d.lastName].filter(Boolean).join(' ') || '');
      setPatientDob(d.birthDate ? d.birthDate.split('T')[0] : '');
      setPatientAge(d.birthDate ? String(calculateAge(d.birthDate)) : d.age ? String(d.age) : '');
      setPatientSex(d.gender || '');
      setPatientStatus('found');
    };

    const cachedSingle =
      getCachedPatient<PatientData>(clinicId) ||
      getCachedPatients<PatientData>()?.find((p) => String(p.clinicId) === String(clinicId).trim());

    if (cachedSingle) {
      applyPatient(cachedSingle);
    } else {
      setFetchingPatient(true);
      setPatientStatus('idle');
    }

    try {
      const res = await api.get<PatientData>(`/api/dentists/patients/${clinicId}`);
      const d = res.data;
      setCachedPatient(clinicId, d);
      applyPatient(d);
      if (!cachedSingle) {
        toast.success('Patient record loaded.');
      }
    } catch {
      if (!cachedSingle) {
        setPatientName('');
        setPatientDob('');
        setPatientAge('');
        setPatientSex('');
        setPatientStatus('not-found');
        toast.error('Patient not found for this Clinic ID.');
      }
    } finally {
      setFetchingPatient(false);
    }
  }, []);

  const handleClinicIdBlur = (e: React.FocusEvent<HTMLInputElement>) => fetchPatientDetails(e.target.value);

  useEffect(() => {
    const cached = getCachedPatients<PatientData>();
    if (cached) {
      setClinicPatients(cached);
    }
    api
      .get<PatientData[]>('/api/dentists/patients')
      .then((res) => {
        if (Array.isArray(res.data)) {
          setClinicPatients(res.data);
          setCachedPatients(res.data);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (prefilledClinicId) {
      setValue('clinicId', prefilledClinicId);
      fetchPatientDetails(prefilledClinicId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!hasImage || saved) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [hasImage, saved]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const img = imageRef.current;
    if (!canvas || !img) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.filter = `contrast(${contrast}%) brightness(${brightness}%) invert(${invert ? 100 : 0}%)`;
    ctx.drawImage(img, 0, 0);
    ctx.restore();

    if (showAnnotations && boxes.length > 0) {
      boxes.forEach((item, i) => {
        const labelKey = typeof item.label === 'number' ? Object.keys(CLASS_DATA)[item.label] : item.label;
        if (!activeFilters[labelKey] || item.conf < minConf) return;
        const [x1, y1, x2, y2] = item.box;
        const mask = item.mask;
        const data = CLASS_DATA[labelKey] || { color: '#ff3126' };
        const color = data.color;
        ctx.save();

        if ((viewMode === 'mask' || viewMode === 'combined') && mask && mask.length > 0) {
          ctx.beginPath();
          ctx.moveTo(mask[0][0], mask[0][1]);
          for (let j = 1; j < mask.length; j++) ctx.lineTo(mask[j][0], mask[j][1]);
          ctx.closePath();
          ctx.fillStyle = color + '33';
          ctx.fill();
          ctx.lineWidth = 1;
          ctx.strokeStyle = color;
          ctx.stroke();
        }
        if (viewMode === 'box' || viewMode === 'combined') {
          ctx.strokeStyle = color;
          ctx.lineWidth = i === view.current.hoveredIndex ? 3 : 1.5;
          ctx.setLineDash([5, 3]);
          ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
          ctx.setLineDash([]);
        }
        ctx.font = "600 11px 'JetBrains Mono', monospace";
        const text = `${labelKey} ${(item.conf * 100).toFixed(0)}%`;
        const textWidth = ctx.measureText(text).width + 10;
        ctx.fillStyle = color;
        ctx.fillRect(x1, y1 - 20, textWidth, 20);
        ctx.fillStyle = '#fff';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, x1 + 5, y1 - 10);
        ctx.restore();
      });
    }

    // Draw saved linear measurements (rulers)
    for (const r of rulers) {
      const distPx = Math.hypot(r.x2 - r.x1, r.y2 - r.y1);
      const estMm = (distPx * 0.12).toFixed(1);
      ctx.save();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(r.x1, r.y1);
      ctx.lineTo(r.x2, r.y2);
      ctx.stroke();

      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(r.x1, r.y1, 3.5, 0, Math.PI * 2);
      ctx.arc(r.x2, r.y2, 3.5, 0, Math.PI * 2);
      ctx.fill();

      const mx = (r.x1 + r.x2) / 2;
      const my = (r.y1 + r.y2) / 2 - 10;
      const label = `${Math.round(distPx)}px (~${estMm}mm)`;
      ctx.font = "600 11px 'JetBrains Mono', monospace";
      const tw = ctx.measureText(label).width + 10;
      ctx.fillStyle = '#090908';
      ctx.fillRect(mx - tw / 2, my - 9, tw, 18);
      ctx.fillStyle = '#38bdf8';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, mx - tw / 2 + 5, my);
      ctx.restore();
    }

    // Live drag preview for ROI / Ruler
    if (drawOp.current.active) {
      const { x1, y1, x2, y2 } = drawOp.current;
      ctx.save();
      if (toolMode === 'roi') {
        ctx.strokeStyle = CLASS_DATA[manualLabel]?.color || '#ff3126';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1));
      } else if (toolMode === 'ruler') {
        const distPx = Math.hypot(x2 - x1, y2 - y1);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = "600 11px 'JetBrains Mono', monospace";
        ctx.fillStyle = '#38bdf8';
        ctx.fillText(`${Math.round(distPx)}px (~${(distPx * 0.12).toFixed(1)}mm)`, x2 + 8, y2 - 6);
      }
      ctx.restore();
    }
  }, [boxes, activeFilters, minConf, viewMode, showAnnotations, contrast, brightness, invert, rulers, toolMode, manualLabel]);

  useEffect(() => {
    draw();
  }, [draw]);

  const updateTransform = () => {
    if (canvasContainerRef.current) {
      const { scale, pX, pY } = view.current;
      canvasContainerRef.current.style.transform = `translate(${pX}px, ${pY}px) scale(${scale})`;
    }
    setZoomPct(Math.round(view.current.scale * 100));
  };

  const resetZoom = () => {
    const img = imageRef.current;
    const vp = viewportRef.current;
    if (!img || !vp) return;
    const vW = vp.clientWidth;
    const vH = vp.clientHeight;
    const scale = Math.min(vW / img.width, vH / img.height) * 0.92;
    view.current.scale = scale;
    view.current.pX = (vW - img.width * scale) / 2;
    view.current.pY = (vH - img.height * scale) / 2;
    updateTransform();
  };

  const adjustZoom = (delta: number) => {
    const newScale = view.current.scale + delta;
    if (newScale > 0.1 && newScale < 5) {
      view.current.scale = newScale;
      updateTransform();
    }
  };

  const toggleFullScreen = useCallback(() => {
    if (!document.fullscreenElement) {
      viewportRef.current?.requestFullscreen().catch(() => toast.error('Fullscreen not supported'));
    } else {
      document.exitFullscreen();
    }
  }, []);

  useEffect(() => {
    if (!hasImage) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === '1') setViewMode('box');
      else if (e.key === '2') setViewMode('mask');
      else if (e.key === '3') setViewMode('combined');
      else if (e.key.toLowerCase() === 'i') setInvert((v) => !v);
      else if (e.key.toLowerCase() === 'f') toggleFullScreen();
      else if (e.key === '0') resetZoom();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasImage, toggleFullScreen]);

  const getImgPos = (e: React.MouseEvent) => {
    const rect = viewportRef.current!.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left - view.current.pX) / view.current.scale,
      y: (e.clientY - rect.top - view.current.pY) / view.current.scale,
    };
  };

  const onViewportMouseDown = (e: React.MouseEvent) => {
    if (!imageRef.current || toolMode === 'pan' || e.button !== 0) return;
    const { x, y } = getImgPos(e);
    drawOp.current = { active: true, x1: x, y1: y, x2: x, y2: y };
    draw();
  };

  const onViewportMouseUp = () => {
    if (!drawOp.current.active) return;
    const { x1, y1, x2, y2 } = drawOp.current;
    drawOp.current.active = false;
    if (toolMode === 'roi') {
      const bx1 = Math.min(x1, x2);
      const by1 = Math.min(y1, y2);
      const bx2 = Math.max(x1, x2);
      const by2 = Math.max(y1, y2);
      if (bx2 - bx1 > 8 && by2 - by1 > 8) {
        setBoxes((prev) => [...prev, { box: [bx1, by1, bx2, by2], label: manualLabel, conf: 1.0 }]);
        setActiveFilters((prev) => ({ ...prev, [manualLabel]: true }));
        setSaved(false);
        toast.success(`Added manual ${manualLabel} region.`);
      }
      setToolMode('pan');
    } else if (toolMode === 'ruler') {
      if (Math.hypot(x2 - x1, y2 - y1) > 6) {
        setRulers((prev) => [...prev, { x1, y1, x2, y2 }]);
      }
    }
    draw();
  };

  const onViewportMouseMove = (e: React.MouseEvent) => {
    if (!imageRef.current) return;
    if (drawOp.current.active && toolMode !== 'pan') {
      const { x, y } = getImgPos(e);
      drawOp.current.x2 = x;
      drawOp.current.y2 = y;
      draw();
      return;
    }
    if (e.buttons === 1 && toolMode === 'pan') {
      view.current.pX += e.movementX;
      view.current.pY += e.movementY;
      updateTransform();
      return;
    }
    const { x, y } = getImgPos(e);
    let found = -1;
    for (let i = boxes.length - 1; i >= 0; i--) {
      const item = boxes[i];
      const labelKey = typeof item.label === 'number' ? Object.keys(CLASS_DATA)[item.label] : item.label;
      if (!activeFilters[labelKey] || !showAnnotations || item.conf < minConf) continue;
      const [bx1, by1, bx2, by2] = item.box;
      if (x >= bx1 && x <= bx2 && y >= by1 && y <= by2) {
        found = i;
        break;
      }
    }
    if (found !== view.current.hoveredIndex) {
      view.current.hoveredIndex = found;
      if (canvasRef.current) canvasRef.current.style.cursor = found !== -1 ? 'pointer' : 'crosshair';
      draw();
    }
  };

  const onViewportTouchStart = (e: React.TouchEvent) => {
    if (!imageRef.current) return;
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      touchState.current.dist = Math.hypot(dx, dy);
    } else if (e.touches.length === 1) {
      touchState.current.lastX = e.touches[0].clientX;
      touchState.current.lastY = e.touches[0].clientY;
    }
  };

  const onViewportTouchMove = (e: React.TouchEvent) => {
    if (!imageRef.current) return;
    if (e.touches.length === 2 && touchState.current.dist > 0) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const newDist = Math.hypot(dx, dy);
      const ratio = newDist / touchState.current.dist;
      const nextScale = Math.max(0.15, Math.min(5, view.current.scale * ratio));
      view.current.scale = nextScale;
      touchState.current.dist = newDist;
      updateTransform();
    } else if (e.touches.length === 1) {
      const dx = e.touches[0].clientX - touchState.current.lastX;
      const dy = e.touches[0].clientY - touchState.current.lastY;
      touchState.current.lastX = e.touches[0].clientX;
      touchState.current.lastY = e.touches[0].clientY;
      view.current.pX += dx;
      view.current.pY += dy;
      updateTransform();
    }
  };

  const onViewportWheel = (e: React.WheelEvent) => {
    if (!imageRef.current) return;
    adjustZoom(e.deltaY < 0 ? 0.1 : -0.1);
  };

  const onViewportClick = () => {
    setSelectedIndex(view.current.hoveredIndex !== -1 ? view.current.hoveredIndex : null);
  };

  const initFilters = (data: Detection[]) => {
    const filters: { [k: string]: boolean } = {};
    data.forEach((i) => {
      const lk = typeof i.label === 'number' ? Object.keys(CLASS_DATA)[i.label] : i.label;
      filters[lk] = true;
    });
    setActiveFilters(filters);
  };

  const handleUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Invalid file type — please upload an image.');
      return;
    }
    setBoxes([]);
    setRulers([]);
    setToolMode('pan');
    setSelectedIndex(null);
    setHasImage(true);
    setAnalyzing(true);
    setSaved(false);

    const img = new Image();
    img.src = URL.createObjectURL(file);
    await new Promise((r) => {
      img.onload = r;
    });
    imageRef.current = img;
    if (canvasRef.current) {
      canvasRef.current.width = img.width;
      canvasRef.current.height = img.height;
    }
    resetZoom();
    draw();
    toast.info('Running YOLO11 + MobileSAM inference…');

    try {
      const formData = new FormData();
      formData.append('image_file', file);
      const res = await fetch(aiUrl('/detect'), { method: 'POST', body: formData });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || `HTTP Error ${res.status}`);
      }
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        setBoxes(data);
        initFilters(data);
        toast.success(`Analysis complete — ${data.length} finding(s) detected.`);
      } else {
        toast.success('No anomalies detected — Healthy radiograph.');
      }
    } catch {
      toast.error('Error connecting to AI service.');
    } finally {
      setAnalyzing(false);
    }
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragActive(true);
  };
  const onDragLeave = () => setIsDragActive(false);
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragActive(false);
    if (e.dataTransfer.files.length) handleUpload(e.dataTransfer.files[0]);
  };
  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) handleUpload(e.target.files[0]);
  };
  const toggleFilter = (lbl: string) => setActiveFilters((prev) => ({ ...prev, [lbl]: !prev[lbl] }));

  const visibleBoxes = boxes.filter((i) => i.conf >= minConf);
  const findingsCounts: { [k: string]: number } = {};
  visibleBoxes.forEach((i) => {
    const lk = typeof i.label === 'number' ? Object.keys(CLASS_DATA)[i.label] : i.label;
    findingsCounts[lk] = (findingsCounts[lk] || 0) + 1;
  });

  const generatePdfDoc = async () => {
    const pName = patientName || 'Anonymous';
    const imgData = canvasRef.current ? canvasRef.current.toDataURL('image/jpeg', 0.95) : undefined;

    const formattedFindings = visibleBoxes.map((item) => {
      const lk = typeof item.label === 'number' ? Object.keys(CLASS_DATA)[item.label] : item.label;
      const d = CLASS_DATA[lk] || { sev: 'Unknown', rec: { high: 'Consult Dentist', medium: 'Consult Dentist', low: 'Consult Dentist' } };
      return {
        condition: lk,
        confidence: item.conf,
        severity: d.sev,
        suggestion: getRec(d, item.conf),
      };
    });

    const { generateDentSamPdfReport } = await import('../utils/pdfGenerator');
    const doc = generateDentSamPdfReport({
      title: 'AI Diagnostic Report',
      patientInfo: {
        name: pName,
        age: patientAge,
        sex: patientSex,
        totalFindings: visibleBoxes.length,
      },
      imageDataUrl: imgData,
      findings: formattedFindings,
      taggedTeeth,
      treatmentPlan: treatmentPlan
        .filter((tp) => tp.selected)
        .map((tp) => ({
          procedureName: tp.procedureName,
          condition: tp.condition,
          estCostMin: tp.estCostMin,
          estCostMax: tp.estCostMax,
        })),
    });

    return { doc, pName };
  };

  const downloadReport = async () => {
    if (!imageRef.current) {
      toast.error('No image to report');
      return;
    }
    const { doc, pName } = await generatePdfDoc();
    doc.save(`${pName.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_Diagnosis.pdf`);
    toast.success('PDF report downloaded.');
  };

  async function handleSave(data: any) {
    if (boxes.length === 0 || !imageRef.current) {
      toast.error('Please upload and analyze an X-ray first.');
      return;
    }
    if (patientStatus !== 'found') {
      toast.error('Enter a valid Clinic ID before saving.');
      return;
    }
    setSaving(true);
    setSaved(false);

    try {
      const imgData = canvasRef.current!.toDataURL('image/jpeg', 0.9);
      const blob = await (await fetch(imgData)).blob();
      if (blob.size === 0) {
        toast.error('Image data is empty.');
        setSaving(false);
        return;
      }
      const file = new File([blob], 'xray.jpg', { type: blob.type || 'image/jpeg' });
      const { doc } = await generatePdfDoc();
      const pdfFile = new File([doc.output('blob')], 'report.pdf', { type: 'application/pdf' });
      const formData = new FormData();
      formData.append('xray', file);
      formData.append('reportPdf', pdfFile);
      formData.append('xrayDate', data.xrayDate || new Date().toISOString().split('T')[0]);
      if (taggedTeeth.length > 0) {
        formData.append('taggedTeeth', JSON.stringify(taggedTeeth));
      }
      if (treatmentPlan.length > 0) {
        formData.append('treatmentPlan', JSON.stringify(treatmentPlan));
      }
      formData.append('detectionResult', JSON.stringify(boxes));
      await api.post(`/api/dentists/patients/${data.clinicId}/xrays`, formData);
      invalidateClinicCache(data.clinicId);
      setSaved(true);
      toast.success('X-ray and PDF report saved to patient record.');
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.response?.data?.message || 'Failed to save X-ray');
    } finally {
      setSaving(false);
    }
  }

  const selectedDetail = selectedIndex !== null ? boxes[selectedIndex] : null;
  const selectedLabel = selectedDetail
    ? typeof selectedDetail.label === 'number'
      ? Object.keys(CLASS_DATA)[selectedDetail.label]
      : selectedDetail.label
    : '';
  const selectedData = selectedLabel ? CLASS_DATA[selectedLabel] : null;

  return (
    <div className="ed-page">
      <style>{`
        .studio-shell {
          width: var(--page);
          margin-inline: auto;
        }
        .studio-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          flex-wrap: wrap;
          gap: 16px;
          padding-bottom: 24px;
          border-bottom: 1px solid var(--line);
          margin-bottom: 24px;
        }
        .studio-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.35fr) minmax(320px, 0.65fr);
          gap: 20px;
          align-items: start;
        }
        .studio-viewport-wrap {
          border: 1px solid var(--ink);
          background: #090908;
          color: #f1eee6;
          display: flex;
          flex-direction: column;
        }
        .studio-toolbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 8px;
          padding: 12px 16px;
          border-bottom: 1px solid rgba(241, 238, 230, 0.18);
          font-family: var(--mono);
          font-size: 10px;
          text-transform: uppercase;
        }
        .studio-tool-btn {
          padding: 6px 10px;
          border: 1px solid rgba(241, 238, 230, 0.25);
          background: transparent;
          color: #f1eee6;
          font-family: var(--mono);
          font-size: 10px;
          text-transform: uppercase;
          cursor: pointer;
        }
        .studio-tool-btn.active,
        .studio-tool-btn:hover {
          background: #f1eee6;
          color: #11110f;
          border-color: #f1eee6;
        }
        .studio-viewport {
          position: relative;
          height: min(68svh, 660px);
          overflow: hidden;
          background: #090908;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .studio-dropzone {
          border: 1px dashed rgba(241, 238, 230, 0.35);
          padding: clamp(32px, 6vw, 72px);
          text-align: center;
          cursor: pointer;
          max-width: 520px;
          width: calc(100% - 40px);
          transition: border-color 180ms ease, background 180ms ease;
        }
        .studio-dropzone.drag-active,
        .studio-dropzone:hover {
          border-color: var(--red);
          background: rgba(255, 49, 38, 0.06);
        }
        .studio-rail {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .studio-panel {
          border: 1px solid var(--line);
          background: var(--paper);
          padding: 20px;
        }
        .studio-range {
          width: 100%;
          accent-color: var(--red);
        }
        @media (max-width: 1040px) {
          .studio-grid { grid-template-columns: 1fr; }
        }
      `}</style>

      <div className="studio-shell">
        <div className="studio-header">
          <div>
            <p className="section-number" style={{ marginBottom: '8px' }}>
              <span className="live-dot" aria-hidden="true" />
              OPG Radiograph Studio · YOLO11 + MobileSAM
            </p>
            <h1 style={{ margin: 0, fontSize: 'clamp(34px, 4.5vw, 56px)', fontWeight: 560, letterSpacing: '-0.055em', lineHeight: 0.92 }}>
              Upload &amp; Analyze X-Ray.
            </h1>
          </div>
          {hasImage && (
            <button type="button" className="ed-btn ed-btn--ghost ed-btn--sm" onClick={() => fileInputRef.current?.click()}>
              <span>Load Another OPG</span>
              <span aria-hidden="true">↑</span>
            </button>
          )}
        </div>

        <div className="studio-grid">
          {/* LEFT: RADIOGRAPH CANVAS */}
          <div className="studio-viewport-wrap">
            <div className="studio-toolbar">
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                {(['box', 'mask', 'combined'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`studio-tool-btn${viewMode === m ? ' active' : ''}`}
                    onClick={() => setViewMode(m)}
                  >
                    {m}
                  </button>
                ))}
                {hasImage && (
                  <>
                    <span style={{ opacity: 0.35, margin: '0 2px' }}>|</span>
                    {(
                      [
                        ['pan', 'Pan'],
                        ['roi', '+ Box'],
                        ['ruler', 'Ruler'],
                      ] as const
                    ).map(([tm, label]) => (
                      <button
                        key={tm}
                        type="button"
                        className={`studio-tool-btn${toolMode === tm ? ' active' : ''}`}
                        onClick={() => setToolMode(tm)}
                      >
                        {label}
                      </button>
                    ))}
                    {toolMode === 'roi' && (
                      <select
                        value={manualLabel}
                        onChange={(e) => setManualLabel(e.target.value)}
                        style={{
                          padding: '4px 6px',
                          background: '#11110f',
                          color: '#f1eee6',
                          border: '1px solid rgba(241,238,230,0.3)',
                          fontFamily: 'var(--mono)',
                          fontSize: '10px',
                        }}
                      >
                        {Object.keys(CLASS_DATA).map((cls) => (
                          <option key={cls} value={cls}>
                            {cls}
                          </option>
                        ))}
                      </select>
                    )}
                    {rulers.length > 0 && (
                      <button type="button" className="studio-tool-btn" onClick={() => setRulers([])}>
                        Clear Rulers ({rulers.length})
                      </button>
                    )}
                  </>
                )}
              </div>

              <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
                <span style={{ opacity: 0.65, marginRight: '4px' }}>[1/2/3 · I · F · 0]</span>
                <button type="button" className="studio-tool-btn" onClick={() => adjustZoom(-0.15)}>-</button>
                <span style={{ minWidth: '42px', textAlign: 'center' }}>{zoomPct}%</span>
                <button type="button" className="studio-tool-btn" onClick={() => adjustZoom(0.15)}>+</button>
                <button type="button" className="studio-tool-btn" onClick={resetZoom}>Fit</button>
                <button type="button" className="studio-tool-btn" onClick={toggleFullScreen}>Fullscreen</button>
              </div>
            </div>

            <div
              ref={viewportRef}
              className="studio-viewport"
              data-lenis-prevent
              onDragOver={onDragOver}
              onDragLeave={onDragLeave}
              onDrop={onDrop}
              onMouseDown={onViewportMouseDown}
              onMouseUp={onViewportMouseUp}
              onMouseMove={onViewportMouseMove}
              onTouchStart={onViewportTouchStart}
              onTouchMove={onViewportTouchMove}
              onWheel={onViewportWheel}
              onClick={hasImage && toolMode === 'pan' ? onViewportClick : undefined}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={onFileChange}
              />

              {!hasImage ? (
                <div
                  className={`studio-dropzone${isDragActive ? ' drag-active' : ''}`}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <p className="section-number">
                    OPG Input · Drag &amp; Drop
                  </p>
                  <h2 style={{ margin: '0 0 12px', fontSize: '28px', letterSpacing: '-0.04em' }}>
                    Drop panoramic dental X-ray
                  </h2>
                  <p style={{ margin: '0 0 20px', fontSize: '13px', color: 'var(--ink-soft)' }}>
                    Supports JPEG, PNG, WEBP, and BMP. Inference runs immediately upon upload.
                  </p>
                  <span className="status-chip">Browse Local Files ↗</span>
                </div>
              ) : (
                <div
                  ref={canvasContainerRef}
                  style={{ position: 'absolute', top: 0, left: 0, transformOrigin: '0 0' }}
                >
                  <canvas ref={canvasRef} />
                </div>
              )}

              {analyzing && (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'rgba(9, 9, 8, 0.72)',
                    display: 'grid',
                    placeItems: 'center',
                    fontFamily: 'var(--mono)',
                    fontSize: '12px',
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                  }}
                >
                  Running YOLO11 + MobileSAM segmentation…
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: CONTROL RAIL */}
          <div className="studio-rail">
            {/* 01 / Record Details */}
            <div className="studio-panel">
              <p className="section-number" style={{ marginBottom: '14px' }}>01 / Patient Record</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '18px' }}>
                {clinicPatients.length > 0 && (
                  <div style={{ position: 'relative' }}>
                    <label className="ed-label" htmlFor="up-patientSearch">Quick Pick Patient</label>
                    <input
                      id="up-patientSearch"
                      type="text"
                      className="ed-input"
                      placeholder="Search by name or Clinic ID…"
                      value={patientQuery}
                      onFocus={() => setPatientPickerOpen(true)}
                      onBlur={() => setTimeout(() => setPatientPickerOpen(false), 160)}
                      onChange={(e) => {
                        setPatientQuery(e.target.value);
                        setPatientPickerOpen(true);
                      }}
                    />
                    {patientPickerOpen && (
                      <div
                        style={{
                          position: 'absolute',
                          left: 0,
                          right: 0,
                          top: '100%',
                          zIndex: 20,
                          maxHeight: '190px',
                          overflowY: 'auto',
                          border: '1px solid var(--ink)',
                          background: 'var(--paper)',
                        }}
                      >
                        {clinicPatients
                          .filter((p) => {
                            const q = patientQuery.trim().toLowerCase();
                            if (!q) return true;
                            const name = `${p.firstName || ''} ${p.lastName || ''}`.toLowerCase();
                            return name.includes(q) || String(p.clinicId || '').includes(q);
                          })
                          .slice(0, 6)
                          .map((p) => (
                            <button
                              key={String(p.clinicId)}
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                const cid = String(p.clinicId || '');
                                setValue('clinicId', cid);
                                setPatientQuery(`${p.firstName || ''} ${p.lastName || ''} (#${cid})`.trim());
                                setPatientPickerOpen(false);
                                fetchPatientDetails(cid);
                              }}
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                width: '100%',
                                textAlign: 'left',
                                padding: '8px 10px',
                                border: 0,
                                borderBottom: '1px solid var(--line)',
                                background: 'transparent',
                                color: 'inherit',
                                cursor: 'pointer',
                                fontSize: '12px',
                              }}
                            >
                              <strong>{p.firstName} {p.lastName}</strong>
                              <span style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)' }}>
                                #{p.clinicId}
                              </span>
                            </button>
                          ))}
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <label className="ed-label" htmlFor="up-clinicId">
                    <span>Clinic ID</span>
                    {fetchingPatient && <span>Loading…</span>}
                    {!fetchingPatient && patientStatus === 'found' && <span style={{ color: 'var(--green)' }}>Verified</span>}
                    {!fetchingPatient && patientStatus === 'not-found' && <span style={{ color: 'var(--red)' }}>Not Found</span>}
                  </label>
                  <input
                    id="up-clinicId"
                    type="text"
                    className={`ed-input${errors.clinicId ? ' error' : ''}`}
                    placeholder="Enter Clinic ID & blur"
                    {...register('clinicId', { required: true, onBlur: handleClinicIdBlur })}
                  />
                  {patientStatus === 'found' && (
                    <div style={{ marginTop: '10px', padding: '10px 12px', border: '1px solid var(--line)', background: 'var(--bone)', fontFamily: 'var(--mono)', fontSize: '10px' }}>
                      <strong>{patientName}</strong> · {patientSex || 'N/A'} · {patientAge ? `${patientAge} yrs` : 'N/A'}
                      {patientDob ? ` · DOB ${patientDob}` : ''}
                    </div>
                  )}
                </div>

                <div>
                  <label className="ed-label" htmlFor="up-date">X-Ray Date</label>
                  <input
                    id="up-date"
                    type="date"
                    className={`ed-input${errors.xrayDate ? ' error' : ''}`}
                    {...register('xrayDate', { required: true })}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleSubmit(handleSave)}
                disabled={saving || boxes.length === 0}
                className="ed-btn"
                style={{ width: '100%' }}
              >
                <span>{saving ? 'Saving to Cloud…' : saved ? 'Saved to Record ✓' : 'Save to Patient Record'}</span>
                <span aria-hidden="true">↗</span>
              </button>
              {saved && watchedClinicId && (
                <button
                  type="button"
                  className="ed-btn ed-btn--ghost ed-btn--sm"
                  style={{ width: '100%', marginTop: '8px' }}
                  onClick={() =>
                    navigate(`/CostAnalyzer?clinicId=${watchedClinicId}`, {
                      state: { clinicId: watchedClinicId },
                    })
                  }
                >
                  <span>Open Cost Quote</span>
                  <span aria-hidden="true">→</span>
                </button>
              )}
            </div>

            {hasImage && (
              <>
                {/* 02 / Image Adjustments */}
                <div className="studio-panel">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <p className="section-number" style={{ margin: 0 }}>02 / Radiograph Adjustments</p>
                    <button
                      type="button"
                      onClick={() => applyFilterPreset('default')}
                      style={{
                        background: 'none',
                        border: 0,
                        padding: 0,
                        cursor: 'pointer',
                        fontFamily: 'var(--mono)',
                        fontSize: '9px',
                        textTransform: 'uppercase',
                        textDecoration: 'underline',
                        color: 'var(--muted)',
                      }}
                    >
                      Reset
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px', marginBottom: '14px' }}>
                    {(
                      [
                        ['default', 'Default'],
                        ['caries', 'Caries'],
                        ['endo', 'Endo'],
                        ['bone', 'Bone'],
                      ] as const
                    ).map(([presetKey, label]) => (
                      <button
                        key={presetKey}
                        type="button"
                        onClick={() => applyFilterPreset(presetKey)}
                        style={{
                          padding: '6px 4px',
                          border: '1px solid var(--line)',
                          background: 'var(--bone)',
                          fontFamily: 'var(--mono)',
                          fontSize: '9px',
                          textTransform: 'uppercase',
                          cursor: 'pointer',
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {[
                      { label: 'Contrast', value: contrast, min: 50, max: 200, set: setContrast },
                      { label: 'Brightness', value: brightness, min: 50, max: 150, set: setBrightness },
                    ].map((ctrl) => (
                      <div key={ctrl.label}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--mono)', fontSize: '10px', marginBottom: '4px' }}>
                          <span>{ctrl.label}</span>
                          <span>{ctrl.value}%</span>
                        </div>
                        <input
                          type="range"
                          className="studio-range"
                          min={ctrl.min}
                          max={ctrl.max}
                          value={ctrl.value}
                          onChange={(e) => ctrl.set(Number(e.target.value))}
                        />
                      </div>
                    ))}
                    <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                      <button
                        type="button"
                        className={`ed-btn ed-btn--sm ${invert ? '' : 'ed-btn--ghost'}`}
                        style={{ flex: 1 }}
                        onClick={() => setInvert(!invert)}
                      >
                        {invert ? 'Invert: ON' : 'Invert Polarity'}
                      </button>
                      <button
                        type="button"
                        className="ed-btn ed-btn--ghost ed-btn--sm"
                        style={{ flex: 1 }}
                        onClick={downloadReport}
                      >
                        Download PDF ↓
                      </button>
                    </div>
                  </div>
                </div>

                {/* 02B / FDI Odontogram Tagging */}
                <div className="studio-panel">
                  <Odontogram
                    selectedTeeth={taggedTeeth}
                    onToggleTooth={toggleTooth}
                    onClear={() => setTaggedTeeth([])}
                  />
                </div>

                {/* 03 / Findings */}
                {boxes.length > 0 && (
                  <div className="studio-panel">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                      <p className="section-number" style={{ margin: 0 }}>03 / Detections</p>
                      <button
                        type="button"
                        onClick={() => setShowAnnotations(!showAnnotations)}
                        style={{
                          background: 'none',
                          border: '1px solid var(--line)',
                          padding: '3px 8px',
                          fontFamily: 'var(--mono)',
                          fontSize: '9px',
                          textTransform: 'uppercase',
                          cursor: 'pointer',
                        }}
                      >
                        {showAnnotations ? 'Visible' : 'Hidden'}
                      </button>
                    </div>

                    <div style={{ marginBottom: '12px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--mono)', fontSize: '10px', marginBottom: '4px' }}>
                        <span>Confidence Filter</span>
                        <span>≥ {Math.round(minConf * 100)}% ({visibleBoxes.length}/{boxes.length})</span>
                      </div>
                      <input
                        type="range"
                        className="studio-range"
                        min={15}
                        max={90}
                        step={5}
                        value={Math.round(minConf * 100)}
                        onChange={(e) => setMinConf(Number(e.target.value) / 100)}
                      />
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {Object.keys(findingsCounts).map((lbl) => {
                        const clr = CLASS_DATA[lbl]?.color || '#ff3126';
                        const sev = CLASS_DATA[lbl]?.sev || 'Unknown';
                        const confAvg =
                          visibleBoxes
                            .filter((b) => (typeof b.label === 'number' ? Object.keys(CLASS_DATA)[b.label] : b.label) === lbl)
                            .reduce((acc, b) => acc + b.conf, 0) / findingsCounts[lbl];

                        return (
                          <button
                            key={lbl}
                            type="button"
                            onClick={() => toggleFilter(lbl)}
                            style={{
                              textAlign: 'left',
                              border: '1px solid var(--line)',
                              background: 'var(--bone)',
                              padding: '10px 12px',
                              cursor: 'pointer',
                              opacity: activeFilters[lbl] ? 1 : 0.45,
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                              <span style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 600 }}>
                                <span style={{ width: 9, height: 9, borderRadius: '50%', background: clr }} />
                                {lbl}
                              </span>
                              <span style={{ fontFamily: 'var(--mono)', fontSize: '10px' }}>
                                {sev} · ×{findingsCounts[lbl]} · {(confAvg * 100).toFixed(0)}%
                              </span>
                            </div>
                            <div style={{ width: '100%', height: '3px', background: 'var(--line)' }}>
                              <div style={{ width: `${(confAvg * 100).toFixed(0)}%`, height: '100%', background: clr }} />
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {selectedDetail && selectedData && selectedIndex !== null && (
                      <div style={{ marginTop: '14px', padding: '12px', border: '1px solid var(--ink)', background: 'var(--bone)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontFamily: 'var(--mono)', fontSize: '10px', marginBottom: '6px' }}>
                          <strong>{selectedLabel}</strong>
                          <span>{(selectedDetail.conf * 100).toFixed(1)}% · {selectedData.sev}</span>
                        </div>
                        <p style={{ margin: '0 0 10px', fontSize: '12px', color: 'var(--ink-soft)', lineHeight: 1.45 }}>
                          {getRec(selectedData, selectedDetail.conf)}
                        </p>
                        <button
                          type="button"
                          className="ed-btn ed-btn--danger ed-btn--sm"
                          style={{ width: '100%' }}
                          onClick={() => {
                            const idxToRemove = selectedIndex;
                            setBoxes((prev) => prev.filter((_, idx) => idx !== idxToRemove));
                            setSelectedIndex(null);
                            setSaved(false);
                            toast.info(`Dismissed ${selectedLabel} finding.`);
                          }}
                        >
                          Dismiss Finding (False Positive)
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* 04 / Treatment Plan */}
                {treatmentPlan.length > 0 && (
                  <div className="studio-panel">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                      <p className="section-number" style={{ margin: 0 }}>04 / Treatment Plan</p>
                      <button
                        type="button"
                        onClick={handleAddCustomProcedure}
                        style={{
                          background: 'none',
                          border: '1px solid var(--ink)',
                          padding: '3px 8px',
                          fontFamily: 'var(--mono)',
                          fontSize: '9px',
                          textTransform: 'uppercase',
                          cursor: 'pointer',
                        }}
                      >
                        + Add
                      </button>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {treatmentPlan.map((tp, idx) => (
                        <div
                          key={tp.id}
                          style={{
                            border: '1px solid var(--line)',
                            background: 'var(--bone)',
                            padding: '10px 12px',
                            opacity: tp.selected ? 1 : 0.5,
                          }}
                        >
                          {editingTpIndex === idx ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                              <input
                                type="text"
                                className="ed-input"
                                style={{ padding: '4px 0', fontSize: '13px' }}
                                value={tp.procedureName}
                                onChange={(e) =>
                                  setTreatmentPlan((prev) =>
                                    prev.map((item, i) => (i === idx ? { ...item, procedureName: e.target.value } : item))
                                  )
                                }
                              />
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 75px 75px', gap: '8px' }}>
                                <input
                                  type="text"
                                  className="ed-input"
                                  style={{ padding: '4px 0', fontSize: '12px' }}
                                  value={tp.condition}
                                  onChange={(e) =>
                                    setTreatmentPlan((prev) =>
                                      prev.map((item, i) => (i === idx ? { ...item, condition: e.target.value } : item))
                                    )
                                  }
                                />
                                <input
                                  type="number"
                                  className="ed-input"
                                  style={{ padding: '4px 0', fontSize: '12px' }}
                                  value={tp.estCostMin}
                                  onChange={(e) =>
                                    setTreatmentPlan((prev) =>
                                      prev.map((item, i) =>
                                        i === idx ? { ...item, estCostMin: Number(e.target.value) || 0 } : item
                                      )
                                    )
                                  }
                                />
                                <input
                                  type="number"
                                  className="ed-input"
                                  style={{ padding: '4px 0', fontSize: '12px' }}
                                  value={tp.estCostMax}
                                  onChange={(e) =>
                                    setTreatmentPlan((prev) =>
                                      prev.map((item, i) =>
                                        i === idx ? { ...item, estCostMax: Number(e.target.value) || 0 } : item
                                      )
                                    )
                                  }
                                />
                              </div>
                              <button
                                type="button"
                                className="ed-btn ed-btn--sm"
                                onClick={() => setEditingTpIndex(null)}
                              >
                                Done
                              </button>
                            </div>
                          ) : (
                            <div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}>
                                  <input
                                    type="checkbox"
                                    checked={tp.selected}
                                    onChange={() =>
                                      setTreatmentPlan((prev) =>
                                        prev.map((item, i) => (i === idx ? { ...item, selected: !item.selected } : item))
                                      )
                                    }
                                    style={{ width: 'auto' }}
                                  />
                                  {tp.procedureName}
                                </label>
                                <div style={{ display: 'flex', gap: '6px', alignItems: 'center', fontFamily: 'var(--mono)', fontSize: '10px' }}>
                                  <span>₹{tp.estCostMin.toLocaleString('en-IN')}–{tp.estCostMax.toLocaleString('en-IN')}</span>
                                  <button type="button" onClick={() => setEditingTpIndex(idx)} style={{ background: 'none', border: 0, cursor: 'pointer', padding: 0 }}>Edit</button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setTreatmentPlan((prev) => prev.filter((_, i) => i !== idx));
                                      if (editingTpIndex === idx) setEditingTpIndex(null);
                                    }}
                                    style={{ background: 'none', border: 0, cursor: 'pointer', padding: 0, color: 'var(--red)' }}
                                  >
                                    ×
                                  </button>
                                </div>
                              </div>
                              <p style={{ margin: '4px 0 0 22px', fontSize: '11px', color: 'var(--muted)' }}>
                                {tp.condition} · {tp.description}
                              </p>
                            </div>
                          )}
                        </div>
                      ))}

                      <div
                        style={{
                          padding: '12px',
                          background: 'var(--ink)',
                          color: 'var(--bone)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontFamily: 'var(--mono)',
                          fontSize: '11px',
                        }}
                      >
                        <span>TOTAL ESTIMATE</span>
                        <strong>
                          ₹{treatmentPlan.filter((tp) => tp.selected).reduce((acc, tp) => acc + tp.estCostMin, 0).toLocaleString('en-IN')} – ₹{treatmentPlan.filter((tp) => tp.selected).reduce((acc, tp) => acc + tp.estCostMax, 0).toLocaleString('en-IN')}
                        </strong>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ImageUpload;
