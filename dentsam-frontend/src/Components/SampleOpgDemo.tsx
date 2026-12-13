import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CLASS_DATA, getRec } from '../config/constants';

interface DemoFinding {
  id: string;
  tooth: string;
  label: keyof typeof CLASS_DATA;
  conf: number;
  box: { x: number; y: number; w: number; h: number };
  polygon: string;
}

const SAMPLE_FINDINGS: DemoFinding[] = [
  {
    id: 'f1',
    tooth: 'FDI #16',
    label: 'Caries',
    conf: 0.89,
    box: { x: 162, y: 84, w: 54, h: 86 },
    polygon: '170,92 206,90 210,136 196,164 172,162',
  },
  {
    id: 'f2',
    tooth: 'FDI #26',
    label: 'Fractured Teeth',
    conf: 0.92,
    box: { x: 564, y: 82, w: 56, h: 88 },
    polygon: '572,90 612,92 614,142 598,166 574,162',
  },
  {
    id: 'f3',
    tooth: 'FDI #36',
    label: 'Infection',
    conf: 0.78,
    box: { x: 528, y: 204, w: 58, h: 98 },
    polygon: '536,214 576,212 580,264 568,296 540,294',
  },
  {
    id: 'f4',
    tooth: 'FDI #48',
    label: 'Impacted teeth',
    conf: 0.67,
    box: { x: 108, y: 212, w: 66, h: 72 },
    polygon: '114,224 164,218 168,266 132,278 112,256',
  },
];

// Upper and lower schematic teeth coordinates for a realistic panoramic arch vector
const UPPER_TEETH_X = [120, 162, 206, 250, 290, 326, 360, 394, 428, 462, 498, 534, 574, 618, 660];
const LOWER_TEETH_X = [124, 168, 212, 254, 294, 330, 364, 396, 428, 460, 494, 530, 570, 614, 656];

export default function SampleOpgDemo() {
  const [viewMode, setViewMode] = useState<'box' | 'mask' | 'combined'>('combined');
  const [minConf, setMinConf] = useState(50);
  const [invert, setInvert] = useState(false);
  const [selectedId, setSelectedId] = useState<string>('f2');

  const visible = SAMPLE_FINDINGS.filter((f) => f.conf * 100 >= minConf);
  const selected = visible.find((f) => f.id === selectedId) || visible[0] || null;
  const selectedMeta = selected ? CLASS_DATA[selected.label] : null;

  return (
    <div className="ed-reveal demo-sandbox">
      {/* LEFT: INTERACTIVE SCHEMATIC OPG CANVAS */}
      <div style={{ background: invert ? '#ece8df' : '#0b0b0a', color: invert ? '#11110f' : '#f1eee6', display: 'flex', flexDirection: 'column' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '8px',
            padding: '12px 16px',
            borderBottom: invert ? '1px solid rgba(17,17,15,0.18)' : '1px solid rgba(241,238,230,0.16)',
            fontFamily: 'var(--mono)',
            fontSize: '10px',
            textTransform: 'uppercase',
          }}
        >
          <span>Interactive Sample OPG · Click Any Flagged Tooth</span>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {(['box', 'mask', 'combined'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                style={{
                  padding: '5px 10px',
                  border: '1px solid currentColor',
                  background: viewMode === mode ? (invert ? '#11110f' : '#f1eee6') : 'transparent',
                  color: viewMode === mode ? (invert ? '#f1eee6' : '#11110f') : 'inherit',
                  fontFamily: 'var(--mono)',
                  fontSize: '10px',
                  textTransform: 'uppercase',
                  cursor: 'pointer',
                }}
              >
                {mode}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setInvert((v) => !v)}
              style={{
                padding: '5px 10px',
                border: '1px solid currentColor',
                background: invert ? '#ff3126' : 'transparent',
                color: invert ? '#f1eee6' : 'inherit',
                fontFamily: 'var(--mono)',
                fontSize: '10px',
                textTransform: 'uppercase',
                cursor: 'pointer',
              }}
            >
              {invert ? 'Invert: ON' : 'Invert'}
            </button>
          </div>
        </div>

        <div style={{ padding: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg
            viewBox="0 0 800 360"
            style={{ width: '100%', height: 'auto', maxHeight: '340px' }}
            role="img"
            aria-label="Interactive panoramic OPG sample with dental detections"
          >
            {/* Mandible & maxilla panoramic jaw contour */}
            <path
              d="M 70 110 Q 400 45 730 110 L 748 250 Q 670 326 400 328 Q 130 326 52 250 Z"
              fill={invert ? 'rgba(17,17,15,0.06)' : 'rgba(241,238,230,0.05)'}
              stroke={invert ? 'rgba(17,17,15,0.22)' : 'rgba(241,238,230,0.22)'}
              strokeWidth="1.5"
            />
            <path
              d="M 105 182 Q 400 198 695 182"
              fill="none"
              stroke={invert ? 'rgba(17,17,15,0.2)' : 'rgba(241,238,230,0.18)'}
              strokeDasharray="4 4"
            />

            {/* Upper jaw schematic teeth */}
            {UPPER_TEETH_X.map((x, idx) => (
              <path
                key={`u-${idx}`}
                d={`M ${x} 95 Q ${x + 12} 72 ${x + 24} 95 L ${x + 22} 158 Q ${x + 12} 170 ${x + 2} 158 Z`}
                fill={invert ? 'rgba(17,17,15,0.14)' : 'rgba(241,238,230,0.16)'}
                stroke={invert ? 'rgba(17,17,15,0.28)' : 'rgba(241,238,230,0.26)'}
                strokeWidth="1"
              />
            ))}

            {/* Lower jaw schematic teeth */}
            {LOWER_TEETH_X.map((x, idx) => (
              <path
                key={`l-${idx}`}
                d={`M ${x + 2} 206 Q ${x + 12} 196 ${x + 22} 206 L ${x + 24} 274 Q ${x + 12} 296 ${x} 274 Z`}
                fill={invert ? 'rgba(17,17,15,0.14)' : 'rgba(241,238,230,0.16)'}
                stroke={invert ? 'rgba(17,17,15,0.28)' : 'rgba(241,238,230,0.26)'}
                strokeWidth="1"
              />
            ))}

            {/* Interactive YOLO + MobileSAM Detections */}
            {visible.map((f) => {
              const color = CLASS_DATA[f.label].color;
              const isSelected = selected?.id === f.id;
              return (
                <g
                  key={f.id}
                  onClick={() => setSelectedId(f.id)}
                  style={{ cursor: 'pointer' }}
                >
                  {(viewMode === 'mask' || viewMode === 'combined') && (
                    <polygon
                      points={f.polygon}
                      fill={color}
                      fillOpacity={isSelected ? 0.42 : 0.22}
                      stroke={color}
                      strokeWidth={isSelected ? 2 : 1}
                    />
                  )}
                  {(viewMode === 'box' || viewMode === 'combined') && (
                    <rect
                      x={f.box.x}
                      y={f.box.y}
                      width={f.box.w}
                      height={f.box.h}
                      fill="transparent"
                      stroke={color}
                      strokeWidth={isSelected ? 2.5 : 1.5}
                      strokeDasharray="5 3"
                    />
                  )}
                  <rect x={f.box.x} y={f.box.y - 18} width={118} height={18} fill={color} />
                  <text
                    x={f.box.x + 5}
                    y={f.box.y - 5}
                    fill="#ffffff"
                    fontSize="9.5"
                    fontFamily="monospace"
                    fontWeight="700"
                  >
                    {f.label} {(f.conf * 100).toFixed(0)}%
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div
          style={{
            padding: '10px 16px',
            borderTop: invert ? '1px solid rgba(17,17,15,0.18)' : '1px solid rgba(241,238,230,0.16)',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            fontFamily: 'var(--mono)',
            fontSize: '10px',
          }}
        >
          <span>MIN CONFIDENCE</span>
          <input
            type="range"
            min={0}
            max={95}
            step={1}
            value={minConf}
            onChange={(e) => setMinConf(Number(e.target.value))}
            style={{ flex: 1, accentColor: 'var(--red)' }}
            aria-label="Demo minimum confidence filter"
          />
          <span>{minConf}%</span>
        </div>
      </div>

      {/* RIGHT: INSPECTION PANEL */}
      <div
        style={{
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: '18px',
          borderLeft: '1px solid var(--line)',
        }}
      >
        <div>
          <p className="section-number" style={{ marginBottom: '12px' }}>
            Sample Inspection · {visible.length} / {SAMPLE_FINDINGS.length} Visible
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '18px' }}>
            {visible.map((f) => {
              const active = selected?.id === f.id;
              const clr = CLASS_DATA[f.label].color;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSelectedId(f.id)}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '9px 12px',
                    border: '1px solid ' + (active ? 'var(--ink)' : 'var(--line)'),
                    background: active ? 'var(--ink)' : 'var(--bone)',
                    color: active ? 'var(--bone)' : 'var(--ink)',
                    cursor: 'pointer',
                    fontSize: '12px',
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: clr }} />
                    {f.label} ({f.tooth})
                  </span>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: '10px' }}>
                    {(f.conf * 100).toFixed(0)}%
                  </span>
                </button>
              );
            })}
          </div>

          {selected && selectedMeta ? (
            <div style={{ padding: '14px', border: '1px solid var(--ink)', background: 'var(--bone)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--mono)', fontSize: '10px', marginBottom: '8px' }}>
                <strong>{selected.tooth} · {selected.label}</strong>
                <span style={{ color: selectedMeta.color }}>Severity: {selectedMeta.sev}</span>
              </div>
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--ink-soft)', lineHeight: 1.5 }}>
                {getRec(selectedMeta, selected.conf)}
              </p>
            </div>
          ) : (
            <p style={{ margin: 0, fontFamily: 'var(--mono)', fontSize: '11px', color: 'var(--muted)' }}>
              Lower the threshold slider to view findings.
            </p>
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
