import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { Link } from 'react-router-dom';
import { CLASS_DATA } from '../config/constants';

type ViewMode = 'box' | 'mask' | 'combined';
type Arch = 'upper' | 'lower';
type ToothKind = 'central' | 'lateral' | 'canine' | 'premolar' | 'molar';

interface DemoFinding {
  id: string;
  num: 1 | 2 | 3 | 4;
  tooth: string;
  arch: Arch;
  toothIdx: number;
  label: keyof typeof CLASS_DATA;
  shortTag: string;
  conf: number;
  sevLevel: 'High' | 'Medium';
  center: { x: number; y: number };
  rx: number;
  ry: number;
  polygon: string;
  labelPos: { x: number; y: number; rot: number };
  pathology: 'caries' | 'fracture' | 'infection' | 'impacted';
  clinicalNote: string;
}

const ARCH_POSITIONS = [
  { x: 136, yOff: -8, tilt: -7, kind: 'molar' as ToothKind, width: 34 },
  { x: 186, yOff: -4, tilt: -5, kind: 'molar' as ToothKind, width: 32 },
  { x: 234, yOff: 0, tilt: -3, kind: 'premolar' as ToothKind, width: 24 },
  { x: 274, yOff: 3, tilt: -2, kind: 'premolar' as ToothKind, width: 24 },
  { x: 312, yOff: 5, tilt: -1.5, kind: 'canine' as ToothKind, width: 20 },
  { x: 347, yOff: 7, tilt: -0.8, kind: 'lateral' as ToothKind, width: 18 },
  { x: 382, yOff: 8, tilt: 0, kind: 'central' as ToothKind, width: 22 },
  { x: 418, yOff: 8, tilt: 0, kind: 'central' as ToothKind, width: 22 },
  { x: 453, yOff: 7, tilt: 0.8, kind: 'lateral' as ToothKind, width: 18 },
  { x: 488, yOff: 5, tilt: 1.5, kind: 'canine' as ToothKind, width: 20 },
  { x: 526, yOff: 3, tilt: 2, kind: 'premolar' as ToothKind, width: 24 },
  { x: 566, yOff: 0, tilt: 3, kind: 'premolar' as ToothKind, width: 24 },
  { x: 614, yOff: -4, tilt: 5, kind: 'molar' as ToothKind, width: 32 },
  { x: 664, yOff: -8, tilt: 7, kind: 'molar' as ToothKind, width: 34 },
];

const FILLING_TEETH = new Set(['u-1', 'u-12', 'l-2', 'l-11']);

const SAMPLE_FINDINGS: DemoFinding[] = [
  {
    id: 'f1',
    num: 1,
    tooth: 'FDI #16',
    arch: 'upper',
    toothIdx: 3,
    label: 'Caries',
    shortTag: 'caries',
    conf: 0.89,
    sevLevel: 'Medium',
    center: { x: 274, y: 128 },
    rx: 27,
    ry: 44,
    polygon: '259,95 289,93 292,140 282,166 264,165 256,138',
    labelPos: { x: 274, y: 40, rot: -2 },
    pathology: 'caries',
    clinicalNote:
      'Radiolucency reaching dentin on the crown. Plan a restoration and check the depth against the pulp on a bitewing.',
  },
  {
    id: 'f2',
    num: 2,
    tooth: 'FDI #26',
    arch: 'upper',
    toothIdx: 10,
    label: 'Fractured Teeth',
    shortTag: 'fracture',
    conf: 0.92,
    sevLevel: 'High',
    center: { x: 526, y: 128 },
    rx: 27,
    ry: 44,
    polygon: '510,93 542,95 545,140 536,166 516,165 508,138',
    labelPos: { x: 526, y: 40, rot: 1.5 },
    pathology: 'fracture',
    clinicalNote:
      'Confirmed fracture. Assess pulp vitality immediately. Crown, splint or extraction indicated depending on fracture level.',
  },
  {
    id: 'f3',
    num: 3,
    tooth: 'FDI #36',
    arch: 'lower',
    toothIdx: 10,
    label: 'Infection',
    shortTag: 'infection',
    conf: 0.78,
    sevLevel: 'High',
    center: { x: 526, y: 242 },
    rx: 28,
    ry: 45,
    polygon: '512,202 540,203 546,246 534,284 518,284 508,244',
    labelPos: { x: 526, y: 315, rot: -1.6 },
    pathology: 'infection',
    clinicalNote:
      'Periapical radiolucency suggests infection. Test pulp vitality. Root canal treatment or extraction may be needed.',
  },
  {
    id: 'f4',
    num: 4,
    tooth: 'FDI #48',
    arch: 'lower',
    toothIdx: 0,
    label: 'Impacted teeth',
    shortTag: 'impacted',
    conf: 0.67,
    sevLevel: 'Medium',
    center: { x: 142, y: 240 },
    rx: 33,
    ry: 44,
    polygon: '122,206 164,218 166,256 132,282 114,250',
    labelPos: { x: 158, y: 315, rot: 2 },
    pathology: 'impacted',
    clinicalNote:
      'Tooth is blocked from erupting. Check angulation and nerve distance before planning surgical removal.',
  },
];

function seededNoise(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/** Smooth Catmull-Rom closed/overlapping grease-pencil loop converted to cubic Beziers */
function buildOrganicLoop(cx: number, cy: number, rx: number, ry: number, seed: number): string {
  const steps = 18;
  const turns = 1.12;
  const pts: Array<{ x: number; y: number }> = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = -0.35 + t * Math.PI * 2 * turns;
    const rScale = 0.94 + t * 0.1 + (seededNoise(seed + i * 3.1) - 0.5) * 0.11;
    const jx = (seededNoise(seed + i * 5.7) - 0.5) * 3.2;
    const jy = (seededNoise(seed + i * 8.3) - 0.5) * 3.2;
    pts.push({
      x: cx + Math.cos(angle) * rx * rScale + jx,
      y: cy + Math.sin(angle) * ry * rScale + jy,
    });
  }

  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

/** Renders an anatomically distinct tooth centered at (0,0) with crown & roots facing appropriately */
function AnatomicalTooth({
  arch,
  kind,
  width,
  hasFilling,
  pathology,
}: {
  arch: Arch;
  kind: ToothKind;
  width: number;
  hasFilling: boolean;
  pathology?: DemoFinding['pathology'];
}) {
  const dir = arch === 'upper' ? -1 : 1; // root direction (-1 up for upper, +1 down for lower)
  const cw = width;
  const ch = kind === 'molar' ? 25 : kind === 'premolar' ? 24 : kind === 'canine' ? 27 : 25;
  const rh = kind === 'canine' ? 40 : kind === 'molar' ? 32 : 35;
  const hw = cw / 2;

  // Crown silhouette (centered near y = 0..dir*-ch)
  let crownPath = '';
  if (kind === 'canine') {
    crownPath = `M ${-hw} ${-dir * 4} Q ${-hw * 0.9} ${-dir * (ch * 0.72)} 0 ${-dir * (ch + 3)} Q ${hw * 0.9} ${-dir * (ch * 0.72)} ${hw} ${-dir * 4} Q ${hw * 0.65} ${dir * 6} ${-hw * 0.65} ${dir * 6} Z`;
  } else if (kind === 'premolar') {
    crownPath = `M ${-hw} ${-dir * 4} Q ${-hw * 0.85} ${-dir * ch} ${-hw * 0.32} ${-dir * (ch - 3)} Q 0 ${-dir * (ch - 7)} ${hw * 0.32} ${-dir * (ch - 3)} Q ${hw * 0.85} ${-dir * ch} ${hw} ${-dir * 4} Q ${hw * 0.7} ${dir * 6} ${-hw * 0.7} ${dir * 6} Z`;
  } else if (kind === 'molar') {
    crownPath = `M ${-hw} ${-dir * 3} Q ${-hw} ${-dir * (ch - 1)} ${-hw * 0.45} ${-dir * ch} Q 0 ${-dir * (ch - 5)} ${hw * 0.45} ${-dir * ch} Q ${hw} ${-dir * (ch - 1)} ${hw} ${-dir * 3} Q ${hw * 0.78} ${dir * 7} ${-hw * 0.78} ${dir * 7} Z`;
  } else {
    crownPath = `M ${-hw} ${-dir * 2} Q ${-hw * 0.92} ${-dir * ch} 0 ${-dir * ch} Q ${hw * 0.92} ${-dir * ch} ${hw} ${-dir * 2} Q ${hw * 0.6} ${dir * 6} ${-hw * 0.6} ${dir * 6} Z`;
  }

  // Root shapes
  const roots: string[] = [];
  const canals: string[] = [];
  if (kind === 'molar') {
    roots.push(`M ${-hw * 0.72} ${dir * 4} Q ${-hw * 0.88} ${dir * (rh * 0.6)} ${-hw * 0.46} ${dir * rh} Q ${-hw * 0.2} ${dir * (rh * 0.65)} ${-hw * 0.14} ${dir * 6} Z`);
    roots.push(`M ${-hw * 0.18} ${dir * 5} Q 0 ${dir * (rh * 0.62)} 0 ${dir * (rh - 2)} Q ${hw * 0.14} ${dir * (rh * 0.6)} ${hw * 0.18} ${dir * 5} Z`);
    roots.push(`M ${hw * 0.14} ${dir * 6} Q ${hw * 0.2} ${dir * (rh * 0.65)} ${hw * 0.46} ${dir * rh} Q ${hw * 0.88} ${dir * (rh * 0.6)} ${hw * 0.72} ${dir * 4} Z`);
    canals.push(`M ${-hw * 0.42} ${dir * 2} Q ${-hw * 0.56} ${dir * (rh * 0.55)} ${-hw * 0.44} ${dir * (rh * 0.86)}`);
    canals.push(`M ${hw * 0.42} ${dir * 2} Q ${hw * 0.56} ${dir * (rh * 0.55)} ${hw * 0.44} ${dir * (rh * 0.86)}`);
  } else if (kind === 'premolar') {
    roots.push(`M ${-hw * 0.62} ${dir * 4} Q ${-hw * 0.66} ${dir * (rh * 0.6)} ${-hw * 0.28} ${dir * rh} Q ${-hw * 0.05} ${dir * (rh * 0.62)} 0 ${dir * 8} Z`);
    roots.push(`M 0 ${dir * 8} Q ${hw * 0.05} ${dir * (rh * 0.62)} ${hw * 0.28} ${dir * rh} Q ${hw * 0.66} ${dir * (rh * 0.6)} ${hw * 0.62} ${dir * 4} Z`);
    canals.push(`M ${-hw * 0.26} ${dir * 2} Q ${-hw * 0.34} ${dir * (rh * 0.58)} ${-hw * 0.26} ${dir * (rh * 0.86)}`);
    canals.push(`M ${hw * 0.26} ${dir * 2} Q ${hw * 0.34} ${dir * (rh * 0.58)} ${hw * 0.26} ${dir * (rh * 0.86)}`);
  } else {
    roots.push(`M ${-hw * 0.56} ${dir * 4} Q ${-hw * 0.48} ${dir * (rh * 0.6)} 0 ${dir * rh} Q ${hw * 0.48} ${dir * (rh * 0.6)} ${hw * 0.56} ${dir * 4} Z`);
    canals.push(`M 0 ${dir * 1} L 0 ${dir * (rh * 0.85)}`);
  }

  return (
    <g>
      {/* Dimmer roots + subtle dark periodontal ligament rim */}
      {roots.map((rPath, i) => (
        <path
          key={i}
          d={rPath}
          fill="url(#opg-root-grad)"
          stroke="rgba(8, 12, 18, 0.68)"
          strokeWidth="1.2"
        />
      ))}
      {/* Pulp chamber & canal */}
      {canals.map((cPath, i) => (
        <path key={i} d={cPath} fill="none" stroke="rgba(18, 24, 32, 0.55)" strokeWidth="1" strokeLinecap="round" />
      ))}
      {/* Enamel crown */}
      <path d={crownPath} fill="url(#opg-enamel-grad)" stroke="rgba(255, 255, 255, 0.34)" strokeWidth="0.85" />

      {/* Bright radiopaque filling restoration on select teeth */}
      {hasFilling && (
        <rect
          x={-hw * 0.34}
          y={dir === -1 ? ch * 0.42 : -ch * 0.72}
          width={hw * 0.68}
          height={6.5}
          rx={1.5}
          fill="rgba(255, 255, 255, 0.86)"
        />
      )}

      {/* Subtle radiographic pathology micro-details visible under 2.6x zoom */}
      {pathology === 'caries' && (
        <ellipse cx={hw * 0.38} cy={-dir * (ch * 0.55)} rx={4.2} ry={5.5} fill="rgba(10, 14, 20, 0.78)" />
      )}
      {pathology === 'fracture' && (
        <path
          d={`M ${-hw * 0.15} ${-dir * (ch - 2)} L ${hw * 0.08} ${-dir * 8} L ${-hw * 0.06} ${dir * 16}`}
          fill="none"
          stroke="rgba(10, 14, 20, 0.85)"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
      )}
      {pathology === 'infection' && (
        <circle cx={0} cy={dir * (rh + 3)} r={9} fill="rgba(8, 12, 18, 0.72)" stroke="rgba(255,255,255,0.12)" strokeWidth="0.6" />
      )}
    </g>
  );
}

export default function SampleOpgDemo() {
  const [viewMode, setViewMode] = useState<ViewMode>('combined');
  const [minConf, setMinConf] = useState(50);
  const [invert, setInvert] = useState(false);
  const [selectedId, setSelectedId] = useState<string>('f2');
  const [hasEntered, setHasEntered] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false
  );
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false
  );

  // Loupe focal position in SVG coordinates (800x370)
  const [lensPos, setLensPos] = useState<{ x: number; y: number }>({ x: 526, y: 124 });
  const [isTrackingPointer, setIsTrackingPointer] = useState(false);
  const [loupeVisible, setLoupeVisible] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false
  );

  const rootRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const visible = useMemo(() => SAMPLE_FINDINGS.filter((f) => f.conf * 100 >= minConf), [minConf]);
  const selected = useMemo(
    () => visible.find((f) => f.id === selectedId) || visible[0] || null,
    [visible, selectedId]
  );
  const selectedMeta = selected ? CLASS_DATA[selected.label] : null;

  // Respect prefers-reduced-motion live updates
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setReducedMotion(mq.matches);
      if (mq.matches) {
        setHasEntered(true);
        setLoupeVisible(true);
      }
    };
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Scroll entrance trigger
  useEffect(() => {
    const el = rootRef.current;
    if (!el || hasEntered) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setHasEntered(true);
          obs.disconnect();
        }
      },
      { threshold: 0.18 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [hasEntered]);

  // Show loupe smoothly after strokes draw in
  useEffect(() => {
    if (!hasEntered || loupeVisible) return;
    const timer = window.setTimeout(() => setLoupeVisible(true), reducedMotion ? 0 : 1200);
    return () => window.clearTimeout(timer);
  }, [hasEntered, loupeVisible, reducedMotion]);

  // Glide loupe to active finding when not actively tracking pointer
  useEffect(() => {
    if (!isTrackingPointer && selected) {
      setLensPos(selected.center);
    }
  }, [selected, isTrackingPointer]);

  // Keep selectedId synchronized when confidence filter hides it
  useEffect(() => {
    if (visible.length > 0 && !visible.some((f) => f.id === selectedId)) {
      setSelectedId(visible[0].id);
    }
  }, [visible, selectedId]);

  const loops = useMemo(
    () =>
      SAMPLE_FINDINGS.map((f, idx) => ({
        id: f.id,
        path: buildOrganicLoop(f.center.x, f.center.y, f.rx, f.ry, idx * 41 + 17),
      })),
    []
  );

  const handlePointerMove = useCallback((e: PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const ctm = svg.getScreenCTM();
    if (!ctm) return;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const local = pt.matrixTransform(ctm.inverse());
    const clampedX = Math.max(54, Math.min(746, local.x));
    const clampedY = Math.max(46, Math.min(324, local.y));
    setIsTrackingPointer(true);
    setLoupeVisible(true);
    setLensPos({ x: clampedX, y: clampedY });
  }, []);

  const handlePointerLeave = useCallback(() => {
    setIsTrackingPointer(false);
    if (selected) setLensPos(selected.center);
  }, [selected]);

  const handleFindingKeyDown = useCallback((e: KeyboardEvent<SVGCircleElement>, id: string) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setSelectedId(id);
      setIsTrackingPointer(false);
    }
  }, []);

  const LENS_R = 64;
  const ZOOM = 2.6;
  const lensTransition =
    isTrackingPointer || reducedMotion ? 'none' : 'transform 0.72s cubic-bezier(0.22, 1, 0.36, 1)';

  return (
    <div
      ref={rootRef}
      className="ed-reveal demo-sandbox"
      data-demo-active={hasEntered ? '1' : '0'}
    >
      {/* LEFT: TRANSLUCENT RADIOLOGY LIGHT-PLATE WITH 2.6x OPTICAL LOUPE */}
      <div className={`demo-sandbox__canvas${invert ? ' is-inverted' : ''}`}>
        <div className="demo-sandbox__toolbar">
          <span>Interactive Panoramic OPG · Move pointer for 2.6× loupe or click a finding</span>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {(
              [
                { id: 'box', label: 'Loop' },
                { id: 'mask', label: 'Mask' },
                { id: 'combined', label: 'Combined' },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                className={`studio-tool-btn${viewMode === mode.id ? ' active' : ''}`}
                onClick={() => setViewMode(mode.id)}
              >
                {mode.label}
              </button>
            ))}
            <button
              type="button"
              className={`studio-tool-btn${invert ? ' is-invert-on' : ''}`}
              onClick={() => setInvert((v) => !v)}
            >
              {invert ? 'Flip Film: ON' : 'Flip Film'}
            </button>
          </div>
        </div>

        <div className="demo-sandbox__stage">
          <div className="demo-film-frame">
            {/* Subtle machined glass clips anchoring the radiograph sheet */}
            <div className="demo-film-clip demo-film-clip--l" aria-hidden="true" />
            <div className="demo-film-clip demo-film-clip--r" aria-hidden="true" />

            <svg
              ref={svgRef}
              viewBox="0 0 800 370"
              className="demo-opg-svg"
              role="img"
              aria-label="Interactive panoramic dental radiograph with anatomical teeth, detection overlays, and optical 2.6x magnifying lens"
              onPointerMove={handlePointerMove}
              onPointerLeave={handlePointerLeave}
            >
              <defs>
                <radialGradient id="opg-plate-glow" cx="50%" cy="48%" r="58%">
                  <stop offset="0%" stopColor="rgba(165, 206, 240, 0.16)" />
                  <stop offset="65%" stopColor="rgba(127, 184, 234, 0.04)" />
                  <stop offset="100%" stopColor="rgba(4, 10, 18, 0.34)" />
                </radialGradient>

                <linearGradient id="opg-enamel-grad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="rgba(244, 248, 252, 0.62)" />
                  <stop offset="100%" stopColor="rgba(210, 224, 238, 0.34)" />
                </linearGradient>

                <linearGradient id="opg-root-grad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="rgba(182, 198, 214, 0.24)" />
                  <stop offset="100%" stopColor="rgba(130, 148, 166, 0.12)" />
                </linearGradient>

                <filter id="opg-film-grain" x="0%" y="0%" width="100%" height="100%">
                  <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="2" seed="7" result="noise" />
                  <feColorMatrix type="saturate" values="0" in="noise" result="monoNoise" />
                  <feComponentTransfer in="monoNoise">
                    <feFuncA type="linear" slope="0.06" />
                  </feComponentTransfer>
                </filter>

                <filter id="opg-pencil-wax" x="-15%" y="-15%" width="130%" height="130%">
                  <feTurbulence type="fractalNoise" baseFrequency="0.14" numOctaves="2" seed="3" result="waxNoise" />
                  <feDisplacementMap in="SourceGraphic" in2="waxNoise" scale="1.6" xChannelSelector="R" yChannelSelector="G" />
                </filter>

                <radialGradient id="opg-lens-glare" cx="32%" cy="28%" r="65%">
                  <stop offset="0%" stopColor="rgba(255, 255, 255, 0.24)" />
                  <stop offset="45%" stopColor="rgba(127, 184, 234, 0.05)" />
                  <stop offset="100%" stopColor="rgba(0, 0, 0, 0.18)" />
                </radialGradient>

                <clipPath id="opg-lens-clip">
                  <circle cx="0" cy="0" r={LENS_R} />
                </clipPath>

                {/* Complete radiograph + detection scene cloned once normally and once inside 2.6x loupe */}
                <g id="opg-loupe-world">
                  {/* Radiograph plate group: Invert CSS filter applies ONLY here, never to AI marks */}
                  <g className={`demo-xray-film${invert ? ' is-flipped' : ''}`}>
                    <rect x="14" y="10" width="772" height="350" rx="16" fill="url(#opg-plate-glow)" />

                    {/* Panoramic ascending ramus & mandibular jawbone contour */}
                    <path
                      d="M 64 96 Q 94 74 128 84 Q 400 38 672 84 Q 706 74 736 96 L 748 228 Q 730 302 628 318 Q 400 338 172 318 Q 70 302 52 228 Z"
                      fill="rgba(220, 230, 240, 0.045)"
                      stroke="rgba(230, 238, 246, 0.16)"
                      strokeWidth="1.2"
                    />

                    {/* Maxillary sinus shadows (left & right radiolucent pockets) */}
                    <path
                      d="M 186 112 Q 240 62 318 96 Q 270 124 202 124 Z"
                      fill="rgba(6, 10, 16, 0.34)"
                      stroke="rgba(220, 230, 240, 0.08)"
                    />
                    <path
                      d="M 614 112 Q 560 62 482 96 Q 530 124 598 124 Z"
                      fill="rgba(6, 10, 16, 0.34)"
                      stroke="rgba(220, 230, 240, 0.08)"
                    />

                    {/* Hard palate line */}
                    <path
                      d="M 192 104 Q 400 84 608 104"
                      fill="none"
                      stroke="rgba(235, 242, 248, 0.16)"
                      strokeWidth="1.1"
                    />

                    {/* Occlusal plane gap */}
                    <path
                      d="M 96 184 Q 400 198 704 184"
                      fill="none"
                      stroke="rgba(4, 8, 14, 0.45)"
                      strokeWidth="10"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 104 184 Q 400 198 696 184"
                      fill="none"
                      stroke="rgba(220, 232, 244, 0.12)"
                      strokeDasharray="4 5"
                      strokeWidth="0.9"
                    />

                    {/* Mandibular nerve canal (dotted anatomical trace) */}
                    <path
                      d="M 88 228 Q 146 286 290 298 Q 400 306 510 298 Q 654 286 712 228"
                      fill="none"
                      stroke="rgba(225, 235, 245, 0.22)"
                      strokeWidth="1.1"
                      strokeDasharray="3 5"
                    />

                    {/* 14 Upper Anatomical Teeth */}
                    {ARCH_POSITIONS.map((t, idx) => {
                      const y = 158 - t.yOff;
                      const finding = SAMPLE_FINDINGS.find((f) => f.arch === 'upper' && f.toothIdx === idx);
                      const isVis = finding ? finding.conf * 100 >= minConf : false;
                      return (
                        <g key={`u-${idx}`} transform={`translate(${t.x}, ${y}) rotate(${t.tilt})`}>
                          <AnatomicalTooth
                            arch="upper"
                            kind={t.kind}
                            width={t.width}
                            hasFilling={FILLING_TEETH.has(`u-${idx}`)}
                            pathology={isVis ? finding?.pathology : undefined}
                          />
                        </g>
                      );
                    })}

                    {/* 14 Lower Anatomical Teeth */}
                    {ARCH_POSITIONS.map((t, idx) => {
                      const isImpacted = idx === 0;
                      const y = isImpacted ? 222 : 212 + t.yOff * 0.4;
                      const tilt = isImpacted ? 31 : -t.tilt * 0.7;
                      const finding = SAMPLE_FINDINGS.find((f) => f.arch === 'lower' && f.toothIdx === idx);
                      const isVis = finding ? finding.conf * 100 >= minConf : false;
                      return (
                        <g key={`l-${idx}`} transform={`translate(${t.x}, ${y}) rotate(${tilt})`}>
                          <AnatomicalTooth
                            arch="lower"
                            kind={t.kind}
                            width={t.width}
                            hasFilling={FILLING_TEETH.has(`l-${idx}`)}
                            pathology={isVis ? finding?.pathology : undefined}
                          />
                        </g>
                      );
                    })}

                    {/* Film grain texture */}
                    <rect x="14" y="10" width="772" height="350" rx="16" filter="url(#opg-film-grain)" opacity="0.9" />

                    {/* Lead "R" orientation badge & bottom radiograph telemetry */}
                    <g opacity="0.82">
                      <rect x="30" y="24" width="22" height="22" rx="5" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.28)" />
                      <text x="41" y="39.5" textAnchor="middle" fill="#f4f8fc" fontSize="12" fontFamily="var(--sans)" fontWeight="700">
                        R
                      </text>
                    </g>
                    <text x="30" y="346" fill="rgba(220, 232, 245, 0.45)" fontSize="9" fontFamily="var(--sans)" fontWeight="600" letterSpacing="0.14em">
                      OPG · SAMPLE 0142 · 70 KVP · 10 MA
                    </text>
                    <text x="770" y="346" textAnchor="end" fill="rgba(220, 232, 245, 0.45)" fontSize="9" fontFamily="var(--sans)" fontWeight="600" letterSpacing="0.14em">
                      PANORAMIC · 14×2 ARCH
                    </text>
                  </g>

                  {/* AI Segmentation Masks & Hand-Drawn Organic Annotation Loops */}
                  {SAMPLE_FINDINGS.map((f, idx) => {
                    const color = CLASS_DATA[f.label].color;
                    const isVisible = f.conf * 100 >= minConf;
                    const isSelected = selected?.id === f.id;
                    const loopPath = loops[idx].path;
                    const tagText = `${f.num} · ${f.shortTag} ${Math.round(f.conf * 100)}%`;
                    const pillW = tagText.length * 6.4 + 18;
                    const pillX = Math.max(24, Math.min(776 - pillW, f.labelPos.x - pillW / 2));

                    return (
                      <g
                        key={f.id}
                        style={{
                          opacity: isVisible ? 1 : 0.08,
                          pointerEvents: isVisible ? 'auto' : 'none',
                          transition: 'opacity 0.35s ease',
                        }}
                      >
                        {(viewMode === 'mask' || viewMode === 'combined') && (
                          <polygon
                            points={f.polygon}
                            fill={color}
                            fillOpacity={isSelected ? 0.36 : 0.18}
                            stroke={color}
                            strokeWidth={isSelected ? 1.8 : 1.1}
                            strokeLinejoin="round"
                            style={{
                              opacity: hasEntered ? 1 : 0,
                              transition: reducedMotion
                                ? 'none'
                                : `opacity 0.5s ease ${idx * 0.14 + 0.35}s, fill-opacity 0.25s ease, stroke-width 0.25s ease`,
                            }}
                          />
                        )}

                        {(viewMode === 'box' || viewMode === 'combined') && (
                          <path
                            d={loopPath}
                            pathLength={1}
                            fill="none"
                            stroke={color}
                            strokeWidth={isSelected ? 2.8 : 1.85}
                            strokeLinecap="round"
                            strokeDasharray={1}
                            strokeDashoffset={hasEntered ? 0 : 1}
                            filter="url(#opg-pencil-wax)"
                            style={{
                              transition: reducedMotion
                                ? 'none'
                                : `stroke-dashoffset 0.85s cubic-bezier(0.22, 1, 0.36, 1) ${idx * 0.14}s, stroke-width 0.25s ease`,
                            }}
                          />
                        )}

                        {/* Callout badge positioned cleanly above upper row / below lower row */}
                        <g
                          transform={`translate(${pillX}, ${f.labelPos.y}) rotate(${f.labelPos.rot}, ${pillW / 2}, 9)`}
                          style={{
                            opacity: hasEntered ? 1 : 0,
                            transition: reducedMotion ? 'none' : `opacity 0.45s ease ${idx * 0.14 + 0.55}s`,
                          }}
                        >
                          <rect
                            x="0"
                            y="0"
                            width={pillW}
                            height="20"
                            rx="10"
                            fill={isSelected ? color : 'rgba(10, 16, 24, 0.82)'}
                            stroke={color}
                            strokeWidth={isSelected ? 1.4 : 1}
                          />
                          <text
                            x={pillW / 2}
                            y="13.5"
                            textAnchor="middle"
                            fill="#ffffff"
                            fontSize="9.8"
                            fontFamily="var(--sans)"
                            fontWeight="700"
                            letterSpacing="0.03em"
                          >
                            {tagText}
                          </text>
                        </g>
                      </g>
                    );
                  })}
                </g>
              </defs>

              {/* 1. Render base OPG film & detections */}
              <use href="#opg-loupe-world" />

              {/* 2. Optical 2.6x Magnifying Loupe rendered in sync with pointer / active finding */}
              <g
                className={`demo-loupe${loupeVisible && visible.length > 0 ? ' is-visible' : ''}`}
                style={{
                  transform: `translate(${lensPos.x}px, ${lensPos.y}px)`,
                  transformOrigin: '0 0',
                  transition: `${lensTransition}, opacity 0.45s ease`,
                  pointerEvents: 'none',
                }}
              >
                {/* Drop shadow halo under lens */}
                <circle cx="0" cy="4" r={LENS_R + 6} fill="rgba(0, 0, 0, 0.45)" />

                {/* Loupe handle angled down-right */}
                <g transform="rotate(42)">
                  <rect x={LENS_R + 2} y="-5.5" width="46" height="11" rx="5.5" fill="#18222d" stroke="rgba(127, 184, 234, 0.42)" strokeWidth="1.2" />
                  <line x1={LENS_R + 10} y1="-2" x2={LENS_R + 40} y2="-2" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" strokeLinecap="round" />
                </g>

                {/* Dark optical lens backing + 2.6x clipped clone */}
                <circle cx="0" cy="0" r={LENS_R} fill="rgba(7, 12, 18, 0.94)" />
                <g clipPath="url(#opg-lens-clip)">
                  <g
                    style={{
                      transform: `scale(${ZOOM}) translate(${-lensPos.x}px, ${-lensPos.y}px)`,
                      transformOrigin: '0 0',
                      transition: lensTransition,
                    }}
                  >
                    <use href="#opg-loupe-world" />
                  </g>
                </g>

                {/* Optical lens glass curvature & machined rim */}
                <circle cx="0" cy="0" r={LENS_R} fill="url(#opg-lens-glare)" />
                <path
                  d={`M ${-LENS_R * 0.62} ${-LENS_R * 0.44} A ${LENS_R * 0.78} ${LENS_R * 0.78} 0 0 1 ${LENS_R * 0.25} ${-LENS_R * 0.72}`}
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.34)"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <circle cx="0" cy="0" r={LENS_R} fill="none" stroke="rgba(127, 184, 234, 0.65)" strokeWidth="1.5" />
                <circle cx="0" cy="0" r={LENS_R + 3.2} fill="none" stroke="#18222e" strokeWidth="5.5" />
                <circle cx="0" cy="0" r={LENS_R + 6} fill="none" stroke="rgba(255, 255, 255, 0.2)" strokeWidth="0.9" />
              </g>

              {/* 3. Accessible keyboard/click hit circles over flagged teeth */}
              {visible.map((f) => (
                <circle
                  key={`hit-${f.id}`}
                  cx={f.center.x}
                  cy={f.center.y}
                  r={38}
                  fill="transparent"
                  tabIndex={0}
                  role="button"
                  aria-pressed={selected?.id === f.id}
                  aria-label={`Inspect finding ${f.num}: ${f.label} on ${f.tooth}, confidence ${Math.round(f.conf * 100)} percent`}
                  className="demo-hit-target"
                  onClick={() => {
                    setSelectedId(f.id);
                    setIsTrackingPointer(false);
                  }}
                  onKeyDown={(e) => handleFindingKeyDown(e, f.id)}
                />
              ))}
            </svg>
          </div>
        </div>

        <div className="demo-sandbox__slider">
          <span>MIN CONFIDENCE</span>
          <input
            type="range"
            min={0}
            max={95}
            step={1}
            value={minConf}
            onChange={(e) => setMinConf(Number(e.target.value))}
            style={{ flex: 1, accentColor: 'var(--ice)' }}
            aria-label="Demo minimum confidence filter"
          />
          <span>{minConf}%</span>
        </div>
      </div>

      {/* RIGHT: FROSTED GLASS INSPECTION RAIL + INDEX MEDALLIONS + CLINICAL NOTE */}
      <div className="demo-sandbox__rail">
        <div>
          <div className="demo-rail__top">
            <p className="section-number" style={{ margin: 0 }}>
              Sample Inspection · {visible.length} / {SAMPLE_FINDINGS.length} Visible
            </p>
            {/* Numbered index medallions 1..4 */}
            <div className="demo-stickers" role="group" aria-label="Jump to finding by number">
              {SAMPLE_FINDINGS.map((f) => {
                const isVis = f.conf * 100 >= minConf;
                const active = selected?.id === f.id && isVis;
                const clr = CLASS_DATA[f.label].color;
                return (
                  <button
                    key={f.id}
                    type="button"
                    disabled={!isVis}
                    onClick={() => {
                      setSelectedId(f.id);
                      setIsTrackingPointer(false);
                    }}
                    className={`demo-sticker${active ? ' is-active' : ''}${!isVis ? ' is-dim' : ''}`}
                    style={{ '--sticker-color': clr } as CSSProperties}
                    aria-label={`Finding ${f.num}: ${f.label} (${f.tooth})`}
                  >
                    {f.num}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="demo-sandbox__list">
            {visible.map((f) => {
              const active = selected?.id === f.id;
              const clr = CLASS_DATA[f.label].color;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(f.id);
                    setIsTrackingPointer(false);
                  }}
                  className={`demo-finding-btn${active ? ' is-active' : ''}`}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '9px', fontWeight: 600 }}>
                    <span className="demo-finding-num">{f.num}</span>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: clr }} />
                    {f.label} ({f.tooth})
                  </span>
                  <span className="demo-finding-btn__conf">{(f.conf * 100).toFixed(0)}%</span>
                </button>
              );
            })}
          </div>

          {selected && selectedMeta ? (
            <div key={selected.id} className="demo-detail-card">
              <div className="demo-detail-card__head">
                <strong className="demo-detail-card__title">
                  {selected.label}
                </strong>
                <span
                  className={`demo-severity-stamp${selected.sevLevel === 'High' ? ' is-high' : ''}`}
                >
                  {selected.sevLevel.toUpperCase()}
                </span>
              </div>
              <div className="demo-detail-card__meta">
                <span>{selected.tooth}</span>
                <span style={{ color: selectedMeta.color }}>
                  AI confidence {Math.round(selected.conf * 100)}%
                </span>
              </div>
              <p className="demo-detail-card__note">
                {selected.clinicalNote}
              </p>
            </div>
          ) : (
            <div className="demo-detail-card">
              <p className="demo-detail-card__body">
                All marks filtered out. Lower the confidence slider to restore findings.
              </p>
            </div>
          )}
        </div>

        <Link to="/ImageUpload" className="ed-btn" style={{ width: '100%' }}>
          <span>Upload Your Own OPG</span>
          <span aria-hidden="true">↗</span>
        </Link>
      </div>
    </div>
  );
}
