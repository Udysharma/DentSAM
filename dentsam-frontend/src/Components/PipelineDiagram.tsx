import { useEffect, useRef } from 'react';

interface PipelineNode {
  id: number;
  cx: number;
  cy: number;
  align: 'right' | 'left';
  title: string;
  desc: string;
  accent?: boolean;
  delay: string;
  ringDir: 'cw' | 'ccw';
}

const NODES: PipelineNode[] = [
  {
    id: 1,
    cx: 136,
    cy: 108,
    align: 'right',
    title: 'OPG Radiograph Upload',
    desc: 'Scan goes in',
    delay: '0s',
    ringDir: 'cw',
  },
  {
    id: 2,
    cx: 584,
    cy: 278,
    align: 'left',
    title: 'React + HTML5 Canvas Viewer',
    desc: 'Zoom, pan, adjust contrast',
    delay: '-1.2s',
    ringDir: 'ccw',
  },
  {
    id: 3,
    cx: 136,
    cy: 450,
    align: 'right',
    title: 'FastAPI · YOLO11 + MobileSAM',
    desc: 'Detects and outlines findings',
    accent: true,
    delay: '-2.4s',
    ringDir: 'cw',
  },
  {
    id: 4,
    cx: 584,
    cy: 622,
    align: 'left',
    title: 'Express API + MongoDB Atlas',
    desc: 'Saves records and history',
    accent: true,
    delay: '-3.6s',
    ringDir: 'ccw',
  },
  {
    id: 5,
    cx: 136,
    cy: 792,
    align: 'right',
    title: 'Cloudinary Storage + jsPDF',
    desc: 'Stores image, builds the PDF',
    delay: '-4.8s',
    ringDir: 'cw',
  },
];

const CURVE_PATH =
  'M 136 108 ' +
  'C 136 212, 584 174, 584 278 ' +
  'C 584 382, 136 346, 136 450 ' +
  'C 136 554, 584 518, 584 622 ' +
  'C 584 726, 136 690, 136 792';

function NodeIcon({ id }: { id: number }) {
  switch (id) {
    case 1:
      // Upload arrow
      return (
        <g stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M0 7V-9" />
          <path d="M-7 -2L0 -9L7 -2" />
          <path d="M-11 11H11" />
        </g>
      );
    case 2:
      // Magnifier
      return (
        <g stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <circle cx="-2" cy="-2" r="9" />
          <path d="M4.5 4.5L11 11" />
        </g>
      );
    case 3:
      // Scan-target corners
      return (
        <g stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M-11 -5V-11H-5" />
          <path d="M5 -11H11V-5" />
          <path d="M11 5V11H5" />
          <path d="M-5 11H-11V5" />
          <circle cx="0" cy="0" r="3.5" />
        </g>
      );
    case 4:
      // Database cylinder
      return (
        <g stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <ellipse cx="0" cy="-8" rx="9" ry="3.8" />
          <path d="M-9 -8V8C-9 10.1 -5 11.8 0 11.8C5 11.8 9 10.1 9 8V-8" />
          <path d="M-9 0C-9 2.1 -5 3.8 0 3.8C5 3.8 9 2.1 9 0" />
        </g>
      );
    default:
      // Document with folded corner
      return (
        <g stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M-8 -11H3L9 -5V11H-8Z" />
          <path d="M3 -11V-5H9" />
          <path d="M-4 1H5" />
          <path d="M-4 6H3" />
        </g>
      );
  }
}

export default function PipelineDiagram() {
  const rootRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const trailRef = useRef<SVGPathElement>(null);
  const pulseRef = useRef<SVGCircleElement>(null);
  const nodeRefs = useRef<(SVGGElement | null)[]>([]);
  const rippleRefs = useRef<(SVGCircleElement | null)[]>([]);

  useEffect(() => {
    const root = rootRef.current;
    const path = pathRef.current;
    const trail = trailRef.current;
    const pulse = pulseRef.current;
    if (!root || !path || !trail || !pulse) return;

    const totalLen = path.getTotalLength();
    path.style.setProperty('--path-len', `${totalLen}`);

    // Compute exact path distance for each node center
    const nodeLengths = NODES.map((n) => {
      let bestDist = 0;
      let minD2 = Infinity;
      const samples = 240;
      for (let i = 0; i <= samples; i++) {
        const s = (i / samples) * totalLen;
        const pt = path.getPointAtLength(s);
        const dx = pt.x - n.cx;
        const dy = pt.y - n.cy;
        const d2 = dx * dx + dy * dy;
        if (d2 < minD2) {
          minD2 = d2;
          bestDist = s;
        }
      }
      return bestDist;
    });

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      root.classList.add('is-entered');
      return;
    }

    // Trigger draw-in entrance when visible
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          root.classList.add('is-entered');
          io.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    io.observe(root);

    const CYCLE_MS = 9000;
    const TRAIL_LEN = 115;
    let startTs: number | null = null;
    let lastCycle = -1;
    let triggered = new Set<number>();
    const activeTimers: number[] = [];
    let rafId = 0;

    const triggerNode = (idx: number) => {
      const nodeEl = nodeRefs.current[idx];
      const rippleEl = rippleRefs.current[idx];
      if (nodeEl) {
        nodeEl.classList.add('is-active');
        const t = window.setTimeout(() => nodeEl.classList.remove('is-active'), 750);
        activeTimers.push(t);
      }
      if (rippleEl) {
        rippleEl.classList.remove('is-rippling');
        // Force reflow so SVG animation restarts cleanly
        void rippleEl.getBoundingClientRect();
        rippleEl.classList.add('is-rippling');
      }
    };

    const tick = (ts: number) => {
      if (startTs === null) startTs = ts;
      const elapsed = ts - startTs;
      const cycle = Math.floor(elapsed / CYCLE_MS);
      if (cycle !== lastCycle) {
        lastCycle = cycle;
        triggered = new Set<number>();
      }

      const t = (elapsed % CYCLE_MS) / CYCLE_MS;
      // Travel from 0 -> totalLen with smooth pause at end of loop
      const travelProgress = Math.min(t / 0.88, 1);
      const dist = travelProgress * totalLen;
      const pt = path.getPointAtLength(dist);

      pulse.setAttribute('cx', pt.x.toFixed(2));
      pulse.setAttribute('cy', pt.y.toFixed(2));
      const headOpacity = travelProgress > 0.96 ? Math.max(0, (1 - travelProgress) / 0.04) : travelProgress < 0.02 ? travelProgress / 0.02 : 1;
      pulse.style.opacity = headOpacity.toFixed(3);

      const visibleTrail = Math.min(TRAIL_LEN, dist);
      trail.style.strokeDasharray = `${visibleTrail.toFixed(2)} ${totalLen.toFixed(2)}`;
      trail.style.strokeDashoffset = `${(-(dist - visibleTrail)).toFixed(2)}`;
      trail.style.opacity = headOpacity.toFixed(3);

      nodeLengths.forEach((nDist, idx) => {
        if (!triggered.has(idx) && dist >= nDist) {
          triggered.add(idx);
          triggerNode(idx);
        }
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      io.disconnect();
      cancelAnimationFrame(rafId);
      activeTimers.forEach((id) => clearTimeout(id));
    };
  }, []);

  return (
    <div ref={rootRef} className="pipeline-flow" aria-hidden="true">
      <div className="pipeline-flow__blobs">
        <span className="pipeline-blob pipeline-blob--a" />
        <span className="pipeline-blob pipeline-blob--b" />
        <span className="pipeline-blob pipeline-blob--c" />
      </div>

      <svg
        className="pipeline-svg"
        viewBox="0 0 720 900"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <radialGradient id="pipe-halo-blue" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#4f93d6" stopOpacity="0.48" />
            <stop offset="55%" stopColor="#4f93d6" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#4f93d6" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="pipe-node-glass" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgba(255, 255, 255, 0.12)" />
            <stop offset="100%" stopColor="rgba(14, 20, 28, 0.78)" />
          </linearGradient>

          <linearGradient id="pipe-node-blue" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgba(99, 166, 232, 0.42)" />
            <stop offset="100%" stopColor="rgba(26, 54, 92, 0.85)" />
          </linearGradient>

          <linearGradient id="pipe-comet" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4f93d6" />
            <stop offset="65%" stopColor="#89c4f7" />
            <stop offset="100%" stopColor="#ffffff" />
          </linearGradient>

          <filter id="pipe-glow" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Base smooth S-curve */}
        <path ref={pathRef} d={CURVE_PATH} className="pipeline-curve-base" />

        {/* Continuous flowing dotted blue line */}
        <path d={CURVE_PATH} className="pipeline-curve-dots" />

        {/* Comet trail driven by rAF */}
        <path ref={trailRef} d={CURVE_PATH} className="pipeline-curve-trail" filter="url(#pipe-glow)" />

        {/* Bright pulse head driven by rAF */}
        <circle ref={pulseRef} cx="136" cy="108" r="5" className="pipeline-pulse-head" filter="url(#pipe-glow)" />

        {/* 5 Circular Nodes + Labels */}
        {NODES.map((node, idx) => {
          const labelX = node.align === 'right' ? node.cx + 76 : node.cx - 76;
          const anchor = node.align === 'right' ? 'start' : 'end';
          return (
            <g
              key={node.id}
              className="pipeline-node-float"
              style={{ animationDelay: node.delay }}
            >
              <g
                ref={(el) => {
                  nodeRefs.current[idx] = el;
                }}
                className={`pipeline-node${node.accent ? ' is-accent' : ''}`}
                style={{ '--pop-delay': `${0.45 + idx * 0.14}s` } as React.CSSProperties}
              >
                {/* Soft blue halo for nodes 3 and 4 */}
                {node.accent && (
                  <circle cx={node.cx} cy={node.cy} r="94" fill="url(#pipe-halo-blue)" />
                )}

                {/* Expanding ripple ring fired when pulse arrives */}
                <circle
                  ref={(el) => {
                    rippleRefs.current[idx] = el;
                  }}
                  cx={node.cx}
                  cy={node.cy}
                  r="46"
                  className="pipeline-ripple"
                />

                {/* Slowly rotating dashed outer ring */}
                <circle
                  cx={node.cx}
                  cy={node.cy}
                  r="58"
                  className={`pipeline-outer-ring pipeline-outer-ring--${node.ringDir}`}
                  style={{ transformOrigin: `${node.cx}px ${node.cy}px` }}
                />

                {/* Round glass node (radius 46) */}
                <circle
                  cx={node.cx}
                  cy={node.cy}
                  r="46"
                  className="pipeline-circle"
                  fill={node.accent ? 'url(#pipe-node-blue)' : 'url(#pipe-node-glass)'}
                />

                {/* Line icon inside circle */}
                <g
                  transform={`translate(${node.cx}, ${node.cy})`}
                  className="pipeline-icon"
                >
                  <NodeIcon id={node.id} />
                </g>

                {/* Labels on inner side of node */}
                <text
                  x={labelX}
                  y={node.cy - 6}
                  textAnchor={anchor}
                  className="pipeline-label-title"
                >
                  {node.title}
                </text>
                <text
                  x={labelX}
                  y={node.cy + 20}
                  textAnchor={anchor}
                  className="pipeline-label-desc"
                >
                  {node.desc}
                </text>
              </g>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
