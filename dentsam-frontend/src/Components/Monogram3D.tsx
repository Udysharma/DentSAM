import { useEffect, useRef } from 'react';
import gsap from 'gsap';

const EXTRUDE_DEPTHS = [-24, -17, -10, -3, 6, 14];

/**
 * Interactive 3D Glass Monogram ("DS") for the 03 / Chairside Review section.
 * Combines extruded Z-depth letter layers, dual counter-rotating 3D orbital
 * gyroscope rings, and pointer-reactive GSAP tilt + specular lighting.
 */
export default function Monogram3D() {
  const frameRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const rigRef = useRef<HTMLDivElement>(null);
  const wordRef = useRef<HTMLDivElement>(null);

  const tiltRef = useRef<{
    rx: (v: number) => void;
    ry: (v: number) => void;
    glowX: (v: number) => void;
    glowY: (v: number) => void;
  } | null>(null);
  const reducedMotion = useRef(false);

  useEffect(() => {
    const frame = frameRef.current;
    const stage = stageRef.current;
    const rig = rigRef.current;
    if (!frame || !stage || !rig) return;

    reducedMotion.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion.current) return;

    const ctx = gsap.context(() => {
      // Autonomous slow 3D float + subtle gimbal sway when idle
      gsap.to(stage, {
        y: -9,
        duration: 3.4,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
      gsap.to(rig, {
        rotationY: 14,
        rotationX: -7,
        duration: 4.4,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });

      tiltRef.current = {
        rx: gsap.quickTo(stage, 'rotationX', { duration: 0.55, ease: 'power3.out' }),
        ry: gsap.quickTo(stage, 'rotationY', { duration: 0.55, ease: 'power3.out' }),
        glowX: (v: number) => frame.style.setProperty('--mx', `${v}%`),
        glowY: (v: number) => frame.style.setProperty('--my', `${v}%`),
      };
    }, frame);

    return () => {
      tiltRef.current = null;
      ctx.revert();
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const frame = frameRef.current;
    const tilt = tiltRef.current;
    if (!frame || !tilt || reducedMotion.current) return;
    const r = frame.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width;
    const ny = (e.clientY - r.top) / r.height;
    tilt.ry((nx - 0.5) * 36);
    tilt.rx((0.5 - ny) * 28);
    tilt.glowX(Math.round(nx * 100));
    tilt.glowY(Math.round(ny * 100));
  };

  const handlePointerLeave = () => {
    const tilt = tiltRef.current;
    if (!tilt || reducedMotion.current) return;
    tilt.rx(0);
    tilt.ry(0);
    tilt.glowX(50);
    tilt.glowY(45);
  };

  const handleSpin = () => {
    const word = wordRef.current;
    if (!word || reducedMotion.current) return;
    gsap.to(word, {
      rotationY: '+=360',
      duration: 1.15,
      ease: 'power3.inOut',
      overwrite: 'auto',
    });
  };

  return (
    <div
      ref={frameRef}
      className="portrait-frame portrait-frame--3d ed-reveal"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={handleSpin}
      role="button"
      tabIndex={0}
      aria-label="Interactive 3D DentSAM monogram. Move pointer to tilt or click to rotate."
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleSpin();
        }
      }}
    >
      <div className="mono3d-spotlight" aria-hidden="true" />

      <div className="mono3d-top" aria-hidden="true">
        <span>03 · STUDIO CORE</span>
        <span className="mono3d-cue">
          <i className="mono3d-dot" />
          INTERACTIVE 3D
        </span>
      </div>

      <div className="mono3d-viewport" aria-hidden="true">
        <div ref={stageRef} className="mono3d-stage">
          <div ref={rigRef} className="mono3d-rig">
            <div className="mono3d-halo" />

            <div className="mono3d-orbit mono3d-orbit--outer">
              <span className="mono3d-sat mono3d-sat--a" />
              <span className="mono3d-sat mono3d-sat--b" />
            </div>
            <div className="mono3d-orbit mono3d-orbit--inner">
              <span className="mono3d-sat mono3d-sat--c" />
            </div>

            <div ref={wordRef} className="mono3d-word">
              {EXTRUDE_DEPTHS.map((z, idx) => (
                <div
                  key={z}
                  className={`mono3d-layer mono3d-layer--d${Math.min(idx, 4)}`}
                  style={{ transform: `translate3d(0, 0, ${z}px)` }}
                >
                  <span className="mono3d-char mono3d-char--d">D</span>
                  <span className="mono3d-char mono3d-char--s">S</span>
                </div>
              ))}

              <div className="mono3d-layer mono3d-layer--front">
                <span className="mono3d-char mono3d-char--d mono3d-face--d">D</span>
                <span className="mono3d-char mono3d-char--s mono3d-face--s">S</span>
              </div>
            </div>

            <div className="mono3d-reticle" />
          </div>

          <div className="mono3d-floor" />
        </div>
      </div>

      <p>DentSAM · YOLO11 + MobileSAM · Panoramic OPG</p>
    </div>
  );
}
