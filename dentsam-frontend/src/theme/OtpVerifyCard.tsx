import { useCallback, useEffect, useRef, useState } from 'react';
import type { ClipboardEvent, FormEvent, KeyboardEvent, ReactNode } from 'react';
import gsap from 'gsap';
import './otp.css';

type Phase = 'idle' | 'verifying' | 'success' | 'error';

interface Props {
  /** Number of digits (DentSAM uses 6). */
  length?: number;
  /** Shown under the title, e.g. the email the code was sent to. */
  target: string;
  /** Resolve = code accepted. Reject/throw = code refused. The animation waits for this. */
  onVerify: (code: string) => Promise<void>;
  /** Called after the success animation has finished (e.g. navigate away). */
  onVerified: () => void;
  /** Called when the user asks for a new code. */
  onResend: () => Promise<void>;
  cooldownSeconds?: number;
  titlePrefix?: string;
  titleAccent?: string;
  successTitlePrefix?: string;
  successTitleAccent?: string;
  successSubtitle?: string;
  submitLabel?: string;
  verifyingLabel?: string;
  successLabel?: string;
  headerSlot?: ReactNode;
  footerSlot?: ReactNode;
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const pad = (n: number) => String(n).padStart(2, '0');

const KeyIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="8" cy="15" r="4" /><path d="M10.8 12.2 20 3m-4 4 3 3m-5.5-.5 2 2" />
  </svg>
);
const ShieldIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6l-7-3Z" /><path d="m9 12 2 2 4-4" />
  </svg>
);
const CheckIcon = () => (
  <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);

export default function OtpVerifyCard({
  length = 6,
  target,
  onVerify,
  onVerified,
  onResend,
  cooldownSeconds = 60,
  titlePrefix = 'Verify',
  titleAccent = 'Email',
  successTitlePrefix = 'Verified',
  successTitleAccent = 'Successfully',
  successSubtitle = 'Email confirmed. Opening your workspace…',
  submitLabel = 'Verify & Proceed',
  verifyingLabel = 'Verifying Code…',
  successLabel = 'Verified & Secured',
  headerSlot,
  footerSlot,
}: Props) {
  const [digits, setDigits] = useState<string[]>(() => Array(length).fill(''));
  const [phase, setPhase] = useState<Phase>('idle');
  const [cooldown, setCooldown] = useState(cooldownSeconds);
  const [errorMsg, setErrorMsg] = useState('');
  const [resending, setResending] = useState(false);

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const boxRefs = useRef<(HTMLDivElement | null)[]>([]);
  const stageRef = useRef<HTMLDivElement>(null);
  const coreRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const alive = useRef(true);
  const reduced = useRef(false);

  useEffect(() => {
    alive.current = true;
    reduced.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    inputRefs.current[0]?.focus();
    const stageEl = stageRef.current;
    return () => {
      alive.current = false;
      gsap.killTweensOf('.otp-box, .otp-core, .otp-ring');
      if (stageEl) gsap.killTweensOf(stageEl);
    };
  }, []);

  // Re-focus the first box whenever the card returns to a clean idle state
  // (inputs are disabled while verifying, so focus must wait for the re-render).
  useEffect(() => {
    if (phase === 'idle' && digits.every((d) => !d)) inputRefs.current[0]?.focus();
  }, [phase, digits]);

  // Resend countdown
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  /* ------------------------------------------------------------------ */
  /*  Animation: row -> ring -> orbit -> collapse -> check               */
  /* ------------------------------------------------------------------ */
  const sequence = useCallback(
    async (code: string) => {
      const boxes = boxRefs.current.filter(Boolean) as HTMLDivElement[];
      const stage = stageRef.current;
      if (!stage || boxes.length === 0) return;

      gsap.set(boxes, { x: 0, y: 0, rotation: 0, scale: 1, opacity: 1 });
      const sr = stage.getBoundingClientRect();
      const sx = sr.left + sr.width / 2;
      const dx = boxes.map((b) => {
        const r = b.getBoundingClientRect();
        return r.left + r.width / 2 - sx;
      });
      const n = boxes.length;
      const R = Math.min(78, sr.width / 2 - 36);
      const st = { p: 0, a: 0, r: 1, s: 1 };
      const render = () => {
        boxes.forEach((el, i) => {
          const th = ((-90 + (i * 360) / n + st.a) * Math.PI) / 180;
          const tx = R * st.r * Math.cos(th) - dx[i];
          const ty = R * st.r * Math.sin(th);
          gsap.set(el, { x: tx * st.p, y: ty * st.p, rotation: st.a * st.p, scale: st.s });
        });
      };

      // Verification runs in parallel with the animation.
      let settled = false;
      let ok = false;
      let reason = 'Verification failed';
      onVerify(code)
        .then(() => {
          ok = true;
        })
        .catch((e: unknown) => {
          ok = false;
          if (e instanceof Error && e.message) reason = e.message;
        })
        .finally(() => {
          settled = true;
        });

      if (reduced.current) {
        while (alive.current && !settled) await wait(80);
      } else {
        // 1. gather into a ring
        await gsap.to(st, { p: 1, duration: 0.75, ease: 'power3.out', onUpdate: render });
        // 2. orbit — keeps spinning until the server answers (min. one full turn)
        let spins = 0;
        while (alive.current && (!settled || spins < 1)) {
          const from = st.a;
          await gsap.to(st, { a: from + 360, duration: 1.7, ease: 'power2.inOut', onUpdate: render });
          spins += 1;
        }
        if (!alive.current) return;

        if (ok) {
          // 3. collapse to the centre
          await gsap.to(st, { r: 0, s: 0.86, duration: 0.55, ease: 'power3.in', onUpdate: render });
        } else {
          // back to the row, then shake
          const turns = Math.round(st.a / 360) * 360;
          await gsap.to(st, { a: turns, duration: 0.35, ease: 'power2.out', onUpdate: render });
          await gsap.to(st, { p: 0, s: 1, duration: 0.55, ease: 'power3.inOut', onUpdate: render });
          gsap.set(boxes, { rotation: 0, x: 0, y: 0 });
        }
      }

      if (!alive.current) return;

      if (ok) {
        setPhase('success');
        if (!reduced.current) {
          const tl = gsap.timeline();
          tl.to(boxes, { opacity: 0, scale: 0.5, duration: 0.18 }, 0)
            .fromTo(
              coreRef.current,
              { scale: 0, rotation: -90, opacity: 0 },
              { scale: 1, rotation: 0, opacity: 1, duration: 0.55, ease: 'back.out(2.2)' },
              0.1
            )
            .fromTo(
              ringRef.current,
              { scale: 0.25, opacity: 0.95 },
              { scale: 1.7, opacity: 0, duration: 1, ease: 'power2.out' },
              0.05
            );
          await tl;
        } else {
          gsap.set(boxes, { opacity: 0 });
          gsap.set(coreRef.current, { opacity: 1, scale: 1, rotation: 0 });
        }
        await wait(1500);
        if (alive.current) onVerified();
      } else {
        setErrorMsg(reason);
        setPhase('error');
        if (!reduced.current) {
          await gsap.fromTo(
            stage,
            { x: 0 },
            { x: 0, duration: 0.5, ease: 'none', keyframes: { x: [-10, 10, -8, 8, -4, 4, 0] } }
          );
        }
        if (!alive.current) return;
        setDigits(Array(length).fill(''));
        await wait(250);
        if (alive.current) setPhase('idle');
      }
    },
    [length, onVerified, onVerify]
  );

  const submit = useCallback(
    async (values: string[]) => {
      const code = values.join('');
      if (code.length !== length || busy.current) return;
      busy.current = true;
      setErrorMsg('');
      setPhase('verifying');
      try {
        await sequence(code);
      } finally {
        busy.current = false;
      }
    },
    [length, sequence]
  );

  /* ------------------------------------------------------------------ */
  /*  Input handling (typing, paste, backspace, arrow navigation)        */
  /* ------------------------------------------------------------------ */
  const handleChange = (i: number, raw: string) => {
    const v = raw.replace(/\D/g, '').slice(-1);
    if (raw !== '' && v === '') return;
    const next = [...digits];
    next[i] = v;
    setDigits(next);
    if (errorMsg) setErrorMsg('');
    if (v && i < length - 1) inputRefs.current[i + 1]?.focus();
    if (v && next.every(Boolean)) setTimeout(() => submit(next), 380);
  };

  const handleKeyDown = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (!digits[i] && i > 0) {
        inputRefs.current[i - 1]?.focus();
      } else {
        const next = [...digits];
        next[i] = '';
        setDigits(next);
      }
    } else if (e.key === 'ArrowLeft' && i > 0) inputRefs.current[i - 1]?.focus();
    else if (e.key === 'ArrowRight' && i < length - 1) inputRefs.current[i + 1]?.focus();
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length).split('');
    if (!pasted.length) return;
    const next = Array(length).fill('');
    pasted.forEach((c, i) => {
      next[i] = c;
    });
    setDigits(next);
    if (errorMsg) setErrorMsg('');
    inputRefs.current[Math.min(pasted.length, length - 1)]?.focus();
    if (next.every(Boolean)) setTimeout(() => submit(next), 380);
  };

  const handleResend = async () => {
    if (cooldown > 0 || resending || phase !== 'idle') return;
    setResending(true);
    try {
      await onResend();
      if (alive.current) setCooldown(cooldownSeconds);
    } catch {
      // Errors are surfaced by onResend toast handler
    } finally {
      if (alive.current) setResending(false);
    }
  };

  const filled = digits.every(Boolean);
  const isSuccess = phase === 'success';
  const isVerifying = phase === 'verifying';

  return (
    <form
      className={`otp-card is-${phase}`}
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        submit(digits);
      }}
      aria-live="polite"
    >
      {headerSlot && <div className="otp-head-slot">{headerSlot}</div>}

      <div className="otp-badge" aria-hidden="true">
        {isSuccess ? <ShieldIcon /> : <KeyIcon />}
      </div>

      <h1 className="otp-title">
        {isSuccess ? (
          <>
            {successTitlePrefix} <em>{successTitleAccent}</em>
          </>
        ) : (
          <>
            {titlePrefix} <em>{titleAccent}</em>
          </>
        )}
      </h1>
      <p className="otp-sub">
        {isSuccess ? (
          successSubtitle
        ) : (
          <>
            Enter the {length}-digit code sent to <strong>{target}</strong>
          </>
        )}
      </p>

      <div className="otp-stage" ref={stageRef}>
        <div className="otp-row" role="group" aria-label="One-time code">
          {digits.map((d, i) => (
            <div
              key={i}
              ref={(el) => {
                boxRefs.current[i] = el;
              }}
              className={`otp-box${d ? ' is-filled' : ''}`}
            >
              <input
                ref={(el) => {
                  inputRefs.current[i] = el;
                }}
                type="text"
                inputMode="numeric"
                autoComplete={i === 0 ? 'one-time-code' : 'off'}
                maxLength={1}
                value={d}
                disabled={phase !== 'idle'}
                onChange={(e) => handleChange(i, e.target.value)}
                onKeyDown={(e) => handleKeyDown(i, e)}
                onPaste={handlePaste}
                aria-label={`Digit ${i + 1} of ${length}`}
              />
            </div>
          ))}
        </div>
        <div className="otp-ring" ref={ringRef} aria-hidden="true" />
        <div className="otp-core" ref={coreRef} aria-hidden="true">
          <CheckIcon />
        </div>
      </div>

      <p className={`otp-error${errorMsg ? ' is-visible' : ''}`} role="alert">
        {errorMsg || '\u00a0'}
      </p>

      <div className="otp-resend">
        <span>Didn’t receive the code?</span>
        {cooldown > 0 ? (
          <b>
            Resend in {pad(Math.floor(cooldown / 60))}:{pad(cooldown % 60)}
          </b>
        ) : (
          <button type="button" onClick={handleResend} disabled={resending || phase !== 'idle'}>
            {resending ? 'Sending…' : 'Resend code'}
          </button>
        )}
      </div>

      <button type="submit" className="otp-btn" disabled={!isSuccess && (!filled || phase !== 'idle')}>
        {isSuccess ? (
          <>
            <ShieldIcon /> {successLabel}
          </>
        ) : isVerifying ? (
          <>
            <span className="otp-spinner" aria-hidden="true" /> {verifyingLabel}
          </>
        ) : (
          <>
            {submitLabel} <span aria-hidden="true">→</span>
          </>
        )}
      </button>

      {footerSlot && <div className="otp-foot-slot">{footerSlot}</div>}
    </form>
  );
}
