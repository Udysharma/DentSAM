import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import axios from 'axios';
import { startAuthentication } from '@simplewebauthn/browser';
import { apiUrl } from '../config/api';
import '../theme/doctorAuth.css';

interface DoctorAuthPortalProps {
  initialMode: 'login' | 'register';
  setEmail: (email: string) => void;
}

interface RegisterFormData {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  medicalId: string;
  yearsOfExperience: number;
  clinicPhone?: string;
  clinicAddress?: string;
}

interface Star {
  x: number;
  y: number;
  radius: number;
  baseAlpha: number;
  speed: number;
  phase: number;
  tint: string;
}

interface GatherParticle {
  sx: number;
  sy: number;
  targetX: number;
  targetProgress: number;
  size: number;
  color: string;
  swirl: number;
}

const REMEMBER_KEY = 'dentsam_remember_email';
const ASC_SEQ = '01234567890123456789';
const DESC_SEQ = '98765432109876543210';

interface RealProfileData {
  firstName?: string;
  lastName?: string;
  email?: string;
  medicalId?: string;
  yearsOfExperience?: number;
  clinicAddress?: string;
}

interface RealPatientData {
  _id?: string;
  firstName?: string;
  lastName?: string;
  fullName?: string;
  name?: string;
  xrayCount?: number;
}

interface LiveStats {
  loading: boolean;
  error: boolean;
  doctorName: string;
  email: string;
  medicalId: string;
  yearsOfExperience: number | null;
  clinicAddress: string;
  patientCount: number | null;
  totalXrays: number | null;
  patientsWithXrays: number;
  recentPatients: string[];
}

function normalizeIndianDigits(raw: string): string {
  let d = raw.replace(/\D/g, '');
  if (d.length > 10 && d.startsWith('91')) d = d.slice(2);
  else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return d.slice(0, 10);
}

function validateIndianPhone(val?: string): string | true {
  if (!val) return true;
  const digits = val.replace(/\D/g, '');
  if (!digits) return true;
  if (digits.length !== 10) return 'Enter 10 digits after +91';
  if (!/^[6-9]/.test(digits)) return 'Must start with 6, 7, 8, or 9';
  if (/(.)\1{6,}/.test(digits) || new Set(digits).size <= 2) {
    return 'Enter a genuine number (too many repeated digits)';
  }
  for (let i = 0; i <= digits.length - 7; i++) {
    const chunk = digits.slice(i, i + 7);
    if (ASC_SEQ.includes(chunk) || DESC_SEQ.includes(chunk)) {
      return 'Sequential numbers (e.g. 9876543210) are not allowed';
    }
  }
  return true;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function useCountUp(target: number | null, active: boolean, delayMs: number): number | null {
  const [val, setVal] = useState<number | null>(target);
  useEffect(() => {
    if (target === null) {
      setVal(null);
      return;
    }
    if (!active || window.matchMedia('(prefers-reduced-motion: reduce)').matches || target === 0) {
      setVal(target);
      return;
    }
    setVal(0);
    let frameId = 0;
    const startTimer = window.setTimeout(() => {
      const start = performance.now();
      const duration = 680;
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        setVal(Math.round(target * eased));
        if (t < 1) frameId = requestAnimationFrame(step);
      };
      frameId = requestAnimationFrame(step);
    }, delayMs);
    return () => {
      window.clearTimeout(startTimer);
      if (frameId) cancelAnimationFrame(frameId);
    };
  }, [target, active, delayMs]);
  return val;
}

const DoctorAuthPortal: React.FC<DoctorAuthPortalProps> = ({ initialMode, setEmail }) => {
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [loginEmail, setLoginEmail] = useState(() => {
    try {
      return localStorage.getItem(REMEMBER_KEY) || '';
    } catch {
      return '';
    }
  });
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(() => {
    try {
      return Boolean(localStorage.getItem(REMEMBER_KEY));
    } catch {
      return false;
    }
  });
  const [showLoginPw, setShowLoginPw] = useState(false);
  const [showRegPw, setShowRegPw] = useState(false);

  const [loginLoading, setLoginLoading] = useState(false);
  const [passkeyLoading, setPasskeyLoading] = useState(false);
  const [regLoading, setRegLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [hasErrorGlow, setHasErrorGlow] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Welcome transition state (100% live backend data)
  const [panelExiting, setPanelExiting] = useState(false);
  const [panelHidden, setPanelHidden] = useState(false);
  const [floodState, setFloodState] = useState<'idle' | 'flooding' | 'settled'>('idle');
  const [welcomeShown, setWelcomeShown] = useState(false);
  const [welcomeVisible, setWelcomeVisible] = useState(false);
  const [welcomeLeaving, setWelcomeLeaving] = useState(false);
  const [liveStats, setLiveStats] = useState<LiveStats>({
    loading: false,
    error: false,
    doctorName: '',
    email: '',
    medicalId: '',
    yearsOfExperience: null,
    clinicAddress: '',
    patientCount: null,
    totalXrays: null,
    patientsWithXrays: 0,
    recentPatients: [],
  });

  // Intro animation DOM refs
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const introOverlayRef = useRef<HTMLDivElement | null>(null);
  const scanLineRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const timersRef = useRef<number[]>([]);
  const toastTimerRef = useRef<number | null>(null);

  const animRef = useRef({
    introRunning: false,
    introStart: 0,
    starAlpha: 0.9,
    starTargetAlpha: 0.22,
    buildStartDelay: 560,
    buildDuration: 1400,
    stars: [] as Star[],
    particles: [] as GatherParticle[],
  });

  const {
    register,
    handleSubmit: handleRegSubmit,
    setValue,
    watch,
    formState: { errors: regErrors },
  } = useForm<RegisterFormData>({ mode: 'onChange' });

  const watched = watch();
  const requiredFields: (keyof RegisterFormData)[] = [
    'firstName',
    'lastName',
    'email',
    'password',
    'medicalId',
    'yearsOfExperience',
  ];
  const filledRequired = requiredFields.filter((f) => {
    const v = watched[f];
    return v !== undefined && v !== '' && v !== null && !Number.isNaN(v);
  }).length;
  const progressPct = Math.round((filledRequired / requiredFields.length) * 100);

  const pwdVal = watched.password || '';
  const pwdScore = (() => {
    if (!pwdVal) return 0;
    let s = 0;
    if (pwdVal.length >= 6) s++;
    if (/[A-Z]/.test(pwdVal)) s++;
    if (/[0-9]/.test(pwdVal)) s++;
    if (/[^A-Za-z0-9]/.test(pwdVal)) s++;
    return s;
  })();

  const phoneDigits = (watched.clinicPhone || '').replace(/\D/g, '');
  const isPhoneValid = phoneDigits.length === 10 && validateIndianPhone(phoneDigits) === true;

  // Keep mode synced when route switches directly between /Login and /Register
  useEffect(() => {
    setMode(initialMode);
    setFeedback(null);
    setHasErrorGlow(false);
  }, [initialMode]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 3200);
  }, []);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const triggerErrorShake = useCallback((message: string) => {
    setFeedback({ type: 'error', text: message });
    setHasErrorGlow(true);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) {
      setIsShaking(false);
      // Force reflow on the next frame so repeated shakes replay cleanly
      requestAnimationFrame(() => {
        if (panelRef.current) void panelRef.current.offsetWidth;
        setIsShaking(true);
      });
    }
  }, []);

  // Switch tab + keep URL in sync (/Login <-> /Register)
  const switchMode = (next: 'login' | 'register') => {
    setFeedback(null);
    setHasErrorGlow(false);
    setIsShaking(false);
    setMode(next);
    const targetPath = next === 'register' ? '/Register' : '/Login';
    if (window.location.pathname.toLowerCase() !== targetPath.toLowerCase()) {
      navigate(targetPath, { replace: true });
    }
  };

  // Intro Canvas + Scan-Line Build Sequence
  const startIntro = useCallback(() => {
    clearTimers();
    setPanelHidden(false);
    setPanelExiting(false);
    setFloodState('idle');
    setWelcomeShown(false);
    setWelcomeVisible(false);
    setFeedback(null);
    setHasErrorGlow(false);

    const canvas = canvasRef.current;
    const overlay = introOverlayRef.current;
    const beam = scanLineRef.current;
    const panel = panelRef.current;
    if (!canvas || !overlay || !beam || !panel) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      animRef.current.introRunning = false;
      overlay.classList.add('is-cleared');
      beam.style.opacity = '0';
      panel.classList.remove('is-building');
      panel.style.clipPath = '';
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const buildStars = (w: number, h: number): Star[] => {
      const count = Math.min(125, Math.max(50, Math.floor((w * h) / 12000)));
      return Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        radius: Math.random() * 1.55 + 0.35,
        baseAlpha: Math.random() * 0.65 + 0.25,
        speed: Math.random() * 0.003 + 0.0012,
        phase: Math.random() * Math.PI * 2,
        tint:
          Math.random() > 0.72
            ? '255, 255, 255'
            : Math.random() > 0.5
              ? '214, 222, 232'
              : '190, 200, 214',
      }));
    };

    const spawnParticles = (rect: DOMRect, w: number, h: number): GatherParticle[] => {
      const count = Math.min(90, Math.max(48, Math.floor(rect.width / 10)));
      return Array.from({ length: count }, () => {
        const side = Math.random();
        let sx = 0;
        let sy = 0;
        if (side < 0.25) {
          sx = Math.random() * w;
          sy = Math.random() * Math.max(40, rect.top);
        } else if (side < 0.5) {
          sx = Math.random() * w;
          sy = rect.bottom + Math.random() * Math.max(40, h - rect.bottom);
        } else if (side < 0.75) {
          sx = Math.random() * Math.max(40, rect.left);
          sy = Math.random() * h;
        } else {
          sx = rect.right + Math.random() * Math.max(40, w - rect.right);
          sy = Math.random() * h;
        }
        return {
          sx,
          sy,
          targetX: rect.left + Math.random() * rect.width,
          targetProgress: Math.random(),
          size: Math.random() * 2.2 + 1.0,
          color: Math.random() > 0.35 ? '240, 244, 248' : '200, 210, 222',
          swirl: (Math.random() - 0.5) * 60,
        };
      });
    };

    const sizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      animRef.current.stars = buildStars(w, h);
    };

    sizeCanvas();
    overlay.classList.remove('is-cleared');
    panel.classList.add('is-building');
    panel.style.clipPath = 'inset(0 0 100% 0 round 26px)';
    beam.style.opacity = '0';

    requestAnimationFrame(() => {
      const rect = panel.getBoundingClientRect();
      animRef.current.particles = spawnParticles(rect, window.innerWidth, window.innerHeight);
      animRef.current.starAlpha = 0.96;
      animRef.current.starTargetAlpha = 0.96;
      animRef.current.introStart = performance.now();
      animRef.current.introRunning = true;

      const render = (now: number) => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        ctx.clearRect(0, 0, w, h);

        let sweepProgress = -1;
        const state = animRef.current;

        if (state.introRunning && panelRef.current && scanLineRef.current) {
          const r = panelRef.current.getBoundingClientRect();
          const elapsed = now - state.introStart;

          if (elapsed < state.buildStartDelay) {
            const lineIn = Math.min(1, Math.max(0, (elapsed - 200) / 340));
            scanLineRef.current.style.left = `${r.left - 18}px`;
            scanLineRef.current.style.width = `${r.width + 36}px`;
            scanLineRef.current.style.transform = `translate3d(0, ${r.top}px, 0) scaleX(${0.15 + 0.85 * easeOutCubic(lineIn)})`;
            scanLineRef.current.style.opacity = String(lineIn);
            sweepProgress = 0;
          } else {
            const t = Math.min(1, (elapsed - state.buildStartDelay) / state.buildDuration);
            const eased = easeInOutQuad(t);
            sweepProgress = eased;

            const y = r.top + r.height * eased;
            scanLineRef.current.style.left = `${r.left - 18}px`;
            scanLineRef.current.style.width = `${r.width + 36}px`;
            scanLineRef.current.style.transform = `translate3d(0, ${y}px, 0) scaleX(1)`;
            scanLineRef.current.style.opacity = t > 0.9 ? String((1 - t) / 0.1) : '1';
            panelRef.current.style.clipPath = `inset(0 0 ${(1 - eased) * 100}% 0 round 26px)`;

            if (t > 0.18 && introOverlayRef.current && !introOverlayRef.current.classList.contains('is-cleared')) {
              introOverlayRef.current.classList.add('is-cleared');
              state.starTargetAlpha = 0.24;
            }

            if (t >= 1) {
              state.introRunning = false;
              state.particles = [];
              scanLineRef.current.style.opacity = '0';
              panelRef.current.classList.remove('is-building');
              panelRef.current.style.clipPath = '';
              panelRef.current.classList.add('is-built-flash');
              timersRef.current.push(
                window.setTimeout(() => {
                  panelRef.current?.classList.remove('is-built-flash');
                }, 520)
              );
            }
          }

          if (sweepProgress >= 0) {
            for (const p of state.particles) {
              const winStart = Math.max(0, p.targetProgress - 0.52);
              const localT = (sweepProgress - winStart) / Math.max(0.18, p.targetProgress - winStart);
              if (localT < 0 || localT > 1.08) continue;
              const pull = easeOutCubic(Math.min(1, localT));
              const targetY = r.top + r.height * p.targetProgress;
              const x = p.sx + (p.targetX - p.sx) * pull + Math.sin(pull * Math.PI) * p.swirl * 0.35;
              const y = p.sy + (targetY - p.sy) * pull;
              const fade = localT > 0.85 ? Math.max(0, 1 - (localT - 0.85) / 0.23) : Math.min(1, localT * 2.2);

              ctx.beginPath();
              ctx.arc(x, y, p.size * (1 - pull * 0.35), 0, Math.PI * 2);
              ctx.fillStyle = `rgba(${p.color}, ${(fade * 0.9).toFixed(3)})`;
              ctx.shadowColor = `rgba(${p.color}, 0.85)`;
              ctx.shadowBlur = 10;
              ctx.fill();
            }
            ctx.shadowBlur = 0;
          }
        }

        state.starAlpha += (state.starTargetAlpha - state.starAlpha) * 0.04;
        if (state.starAlpha > 0.01) {
          for (const star of state.stars) {
            const twinkle = 0.45 + 0.55 * Math.sin(now * star.speed + star.phase);
            const alpha = star.baseAlpha * twinkle * state.starAlpha;
            ctx.beginPath();
            ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${star.tint}, ${alpha.toFixed(3)})`;
            ctx.fill();
          }
        }

        rafRef.current = requestAnimationFrame(render);
      };

      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(render);
    });
  }, []);

  useEffect(() => {
    startIntro();
    const onResize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      const ctx = canvas.getContext('2d');
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      clearTimers();
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [startIntro]);

  // Fetch real doctor profile & patient/X-ray counts from MongoDB
  const loadLiveStats = useCallback(async (emailFallback: string, token?: string) => {
    setLiveStats({
      loading: true,
      error: false,
      doctorName: '',
      email: emailFallback,
      medicalId: '',
      yearsOfExperience: null,
      clinicAddress: '',
      patientCount: null,
      totalXrays: null,
      patientsWithXrays: 0,
      recentPatients: [],
    });

    const headers: Record<string, string> = {};
    const authToken = token || sessionStorage.getItem('token') || localStorage.getItem('token');
    if (authToken) headers.Authorization = `Bearer ${authToken}`;

    try {
      const [profileRes, patientsRes] = await Promise.all([
        fetch(apiUrl('/api/dentists/profile'), { headers, credentials: 'include' }),
        fetch(apiUrl('/api/dentists/patients'), { headers, credentials: 'include' }),
      ]);

      const profile: RealProfileData = profileRes.ok ? await profileRes.json() : {};
      const patientsRaw = patientsRes.ok ? await patientsRes.json() : null;
      const patients: RealPatientData[] = Array.isArray(patientsRaw) ? patientsRaw : [];

      const fullName = [profile.firstName, profile.lastName].filter(Boolean).join(' ').trim();
      const totalXrays = patients.reduce((sum, p) => sum + (Number(p.xrayCount) || 0), 0);
      const patientsWithXrays = patients.filter((p) => (Number(p.xrayCount) || 0) > 0).length;
      const recentPatients = patients
        .slice(-3)
        .reverse()
        .map((p) => p.fullName || p.name || [p.firstName, p.lastName].filter(Boolean).join(' ').trim())
        .filter(Boolean);

      setLiveStats({
        loading: false,
        error: !profileRes.ok && !patientsRes.ok,
        doctorName: fullName,
        email: profile.email || emailFallback,
        medicalId: profile.medicalId || '',
        yearsOfExperience:
          typeof profile.yearsOfExperience === 'number' && !Number.isNaN(profile.yearsOfExperience)
            ? profile.yearsOfExperience
            : null,
        clinicAddress: profile.clinicAddress || '',
        patientCount: patientsRes.ok ? patients.length : null,
        totalXrays: patientsRes.ok ? totalXrays : null,
        patientsWithXrays,
        recentPatients,
      });
    } catch {
      setLiveStats((prev) => ({ ...prev, loading: false, error: true }));
    }
  }, []);

  // Success transition: Fade panel -> soft light flood -> "Welcome, Dr. ..." + real DB cards
  const playWelcomeTransition = (emailVal: string, token?: string) => {
    void loadLiveStats(emailVal, token);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setPanelHidden(true);
      setFloodState('settled');
      setWelcomeShown(true);
      setWelcomeVisible(true);
      return;
    }

    setPanelExiting(true);
    setFloodState('flooding');

    timersRef.current.push(
      window.setTimeout(() => {
        setPanelHidden(true);
        setFloodState('settled');
        setWelcomeShown(true);
        requestAnimationFrame(() => {
          requestAnimationFrame(() => setWelcomeVisible(true));
        });
      }, 620)
    );
  };

  // Real DentSAM Login (no fake accounts or demo bypass)
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setHasErrorGlow(false);

    const emailClean = loginEmail.trim();
    if (!emailClean || !loginPassword) {
      triggerErrorShake('Please enter both your email and password.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailClean)) {
      triggerErrorShake('Please enter a valid clinic email address.');
      return;
    }

    try {
      if (rememberMe) localStorage.setItem(REMEMBER_KEY, emailClean);
      else localStorage.removeItem(REMEMBER_KEY);
    } catch {
      // Ignore storage errors
    }

    setLoginLoading(true);
    try {
      const response = await fetch(apiUrl('/api/auth/signin'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: emailClean, password: loginPassword }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || data.error || 'Invalid email or password.');
      }
      if (data.token) {
        localStorage.setItem('token', data.token);
        sessionStorage.setItem('token', data.token);
      }
      setEmail(emailClean);
      playWelcomeTransition(emailClean, data.token);
    } catch (err: any) {
      triggerErrorShake(err?.message || 'Invalid email or password.');
    } finally {
      setLoginLoading(false);
    }
  };

  // Real DentSAM Register (OTP Verification Flow)
  const onRegisterSubmit = async (data: RegisterFormData) => {
    setFeedback(null);
    setHasErrorGlow(false);
    setRegLoading(true);

    const cleanPhone = (data.clinicPhone || '').replace(/\D/g, '');
    const payload = {
      ...data,
      clinicPhone: cleanPhone ? `+91 ${cleanPhone}` : undefined,
      clinicAddress: data.clinicAddress?.trim() || undefined,
    };

    try {
      await axios.post(apiUrl('/api/auth/signup'), payload);
      setEmail(data.email);
      navigate('/MailVerification', { replace: true });
    } catch (err: any) {
      triggerErrorShake(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          'Registration failed. Please check your details and try again.'
      );
    } finally {
      setRegLoading(false);
    }
  };

  const handlePasskeyLogin = async () => {
    setFeedback(null);
    setHasErrorGlow(false);

    if (typeof window === 'undefined' || typeof window.PublicKeyCredential === 'undefined') {
      triggerErrorShake('Passkeys are not supported on this browser or device.');
      return;
    }

    setPasskeyLoading(true);
    try {
      const optRes = await fetch(apiUrl('/api/auth/passkey/login/options'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
      });
      const options = await optRes.json();
      if (!optRes.ok) {
        throw new Error(options?.message || 'Could not start passkey sign-in.');
      }

      const assertion = await startAuthentication({ optionsJSON: options });

      const verifyRes = await fetch(apiUrl('/api/auth/passkey/login/verify'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ credential: assertion }),
      });
      const data = await verifyRes.json();
      if (!verifyRes.ok) {
        throw new Error(data?.message || 'Passkey authentication failed.');
      }

      if (data.token) {
        localStorage.setItem('token', data.token);
        sessionStorage.setItem('token', data.token);
      }
      const authedEmail = data?.user?.email || '';
      if (authedEmail) {
        setLoginEmail(authedEmail);
        setEmail(authedEmail);
      }
      playWelcomeTransition(authedEmail, data.token);
    } catch (err: any) {
      if (err?.name === 'NotAllowedError' || err?.name === 'AbortError') {
        setFeedback({ type: 'error', text: 'Passkey sign-in was cancelled.' });
      } else {
        triggerErrorShake(err?.message || 'Passkey sign-in failed.');
      }
    } finally {
      setPasskeyLoading(false);
    }
  };

  const handleSocialLogin = (provider: 'google' | 'facebook' | 'apple') => {
    if (provider === 'google') {
      window.location.href = apiUrl('/api/auth/google');
    } else {
      showToast(`${provider.charAt(0).toUpperCase() + provider.slice(1)} login is coming soon.`);
    }
  };

  const handleOpenDestination = (targetRoute: string) => {
    if (welcomeLeaving) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      navigate(targetRoute);
      return;
    }
    setWelcomeLeaving(true);
    timersRef.current.push(
      window.setTimeout(() => {
        navigate(targetRoute);
      }, 390)
    );
  };

  const handleOpenWorkspace = () => handleOpenDestination('/MainFunctions');

  const animPatients = useCountUp(liveStats.patientCount, welcomeVisible && !liveStats.loading, 420);
  const animXrays = useCountUp(liveStats.totalXrays, welcomeVisible && !liveStats.loading, 620);
  const animExp = useCountUp(liveStats.yearsOfExperience, welcomeVisible && !liveStats.loading, 820);

  return (
    <div className="dap-root">
      {/* Dark Dental Clinic Background */}
      <div className="dap-bg" aria-hidden="true" />
      <div className="dap-vignette" aria-hidden="true" />
      <div ref={introOverlayRef} className="dap-intro-overlay" aria-hidden="true" />
      <div
        className={`dap-light-flood${floodState === 'flooding' ? ' is-flooding' : ''}${floodState === 'settled' ? ' is-settled' : ''}`}
        aria-hidden="true"
      />
      <canvas ref={canvasRef} className="dap-canvas" aria-hidden="true" />
      <div ref={scanLineRef} className="dap-scan-line" aria-hidden="true">
        <span className="dap-scan-core" />
      </div>

      {/* Top Corner Controls */}
      <Link to="/" className="dap-corner-pill dap-home-pill">
        <span aria-hidden="true">←</span>
        <span>DentSAM Home</span>
      </Link>
      <button type="button" className="dap-corner-pill dap-replay-pill" onClick={startIntro} title="Replay intro animation">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
          <path d="M3 3v5h5" />
        </svg>
        <span>Replay intro</span>
      </button>

      <main className="dap-stage">
        {/* Classic Sliding Curved Split-Panel Auth Container */}
        <section
          ref={panelRef}
          className={`dap-split-shell${mode === 'register' ? ' is-active' : ''}${panelExiting ? ' is-exiting' : ''}${hasErrorGlow ? ' has-error' : ''}${isShaking ? ' is-shaking' : ''}`}
          aria-label="Doctor authentication portal"
          hidden={panelHidden}
        >
          {/* Mobile Switcher */}
          <div className="dap-mobile-toggle" role="tablist" aria-label="Authentication mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={mode === 'login' ? 'is-active' : ''}
              onClick={() => switchMode('login')}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={mode === 'register' ? 'is-active' : ''}
              onClick={() => switchMode('register')}
            >
              Sign Up
            </button>
          </div>

          {/* LEFT PANE: Sign In Form */}
          <div className="dap-form-pane dap-sign-in-pane">
            <div className="dap-signin-inner">
              <h1 className="dap-split-title">Sign In</h1>

              <div className="dap-social-icons" role="group" aria-label="Social sign-in options">
                <button
                  type="button"
                  className="dap-icon-tile"
                  title="Continue with Google"
                  aria-label="Continue with Google"
                  onClick={() => handleSocialLogin('google')}
                  disabled={loginLoading}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3.3 14.7 2.3 12 2.3 6.6 2.3 2.3 6.6 2.3 12s4.3 9.7 9.7 9.7c5.6 0 9.3-3.9 9.3-9.5 0-.6-.1-1.1-.2-1.6H12Z" />
                    <path fill="#34A853" d="M3.4 7.5l3.2 2.4C7.4 7.9 9.5 6 12 6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3.3 14.7 2.3 12 2.3c-3.7 0-6.9 2.1-8.6 5.2Z" />
                    <path fill="#FBBC05" d="M12 21.7c2.6 0 4.8-.9 6.4-2.3l-3-2.5c-.8.6-1.9 1-3.4 1-2.6 0-4.7-1.7-5.5-4l-3.2 2.5c1.6 3.2 4.9 5.3 8.7 5.3Z" />
                    <path fill="#4285F4" d="M21.3 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.5c-.3 1.4-1.1 2.4-2.1 3.1l3 2.5c1.8-1.6 2.9-4.1 2.9-7.9Z" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="dap-icon-tile"
                  title="Continue with Facebook"
                  aria-label="Continue with Facebook"
                  onClick={() => handleSocialLogin('facebook')}
                  disabled={loginLoading}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="#1877F2" aria-hidden="true">
                    <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.99 3.66 9.12 8.44 9.88v-6.99H7.9V12h2.54V9.8c0-2.51 1.49-3.89 3.78-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99C18.34 21.12 22 16.99 22 12Z" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="dap-icon-tile"
                  title="Continue with Apple"
                  aria-label="Continue with Apple"
                  onClick={() => handleSocialLogin('apple')}
                  disabled={loginLoading}
                >
                  <svg width="19" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M16.37 12.82c-.02-2.25 1.84-3.34 1.92-3.39-1.05-1.53-2.68-1.74-3.26-1.76-1.39-.14-2.71.82-3.41.82-.71 0-1.79-.8-2.95-.78-1.52.02-2.92.88-3.7 2.24-1.58 2.74-.4 6.8 1.13 9.02.75 1.09 1.64 2.31 2.81 2.27 1.13-.05 1.55-.73 2.92-.73 1.36 0 1.75.73 2.94.71 1.22-.02 1.99-1.11 2.73-2.2.86-1.26 1.22-2.48 1.24-2.54-.03-.01-2.35-.9-2.37-3.66ZM14.12 6.23c.62-.75 1.04-1.79.93-2.83-.9.04-1.99.6-2.63 1.35-.58.67-1.08 1.73-.95 2.75 1 .08 2.02-.51 2.65-1.27Z" />
                  </svg>
                </button>
              </div>

              <p className="dap-or-line">or use your clinic email &amp; password</p>

              {feedback && mode === 'login' && (
                <div className={`dap-feedback${feedback.type === 'error' ? ' is-error' : ' is-success'}`} role="alert" aria-live="polite">
                  {feedback.text}
                </div>
              )}

              <form className="dap-form" onSubmit={handleLoginSubmit} noValidate>
                <div className="dap-input-group">
                  <label htmlFor="dap-login-email" className="dap-sr-only">Email</label>
                  <input
                    id="dap-login-email"
                    type="email"
                    className="dap-clean-input"
                    placeholder="Email"
                    autoComplete="username"
                    value={loginEmail}
                    onChange={(e) => {
                      setLoginEmail(e.target.value);
                      if (hasErrorGlow) setHasErrorGlow(false);
                    }}
                    disabled={loginLoading}
                    required
                  />
                </div>

                <div className="dap-input-group">
                  <label htmlFor="dap-login-password" className="dap-sr-only">Password</label>
                  <input
                    id="dap-login-password"
                    type={showLoginPw ? 'text' : 'password'}
                    className="dap-clean-input has-toggle"
                    placeholder="Password"
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => {
                      setLoginPassword(e.target.value);
                      if (hasErrorGlow) setHasErrorGlow(false);
                    }}
                    disabled={loginLoading}
                    required
                  />
                  <button
                    type="button"
                    className="dap-pw-toggle"
                    aria-label={showLoginPw ? 'Hide password' : 'Show password'}
                    onClick={() => setShowLoginPw((v) => !v)}
                  >
                    {showLoginPw ? (
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                        <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c6.2 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                        <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3.8 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                        <line x1="2" x2="22" y1="2" y2="22" />
                      </svg>
                    ) : (
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M2 12s3.8-7 10-7 10 7 10 7-3.8 7-10 7-10-7-10-7Z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>

                <div className="dap-meta-row">
                  <label className="dap-remember">
                    <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
                    <span className="dap-check" aria-hidden="true" />
                    <span>Remember me</span>
                  </label>
                  <Link to="/ForgotPassword" className="dap-text-link">
                    Forgot Your Password?
                  </Link>
                </div>

                <button type="submit" className="dap-primary-btn" disabled={loginLoading || passkeyLoading}>
                  {loginLoading ? 'Signing in…' : 'Sign In'}
                </button>

                <button
                  type="button"
                  className="dap-passkey-btn"
                  onClick={handlePasskeyLogin}
                  disabled={loginLoading || passkeyLoading}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4" />
                    <path d="M14 13.12c0 2.38 0 6.38-1 8.88" />
                    <path d="M17.29 21.02c.12-.6.43-2.3.5-3.02" />
                    <path d="M2 12a10 10 0 0 1 18-6" />
                    <path d="M2 16h.01" />
                    <path d="M21.8 16c.2-2 .131-5.354 0-6" />
                    <path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2" />
                    <path d="M8.65 22c.21-.66.45-1.32.57-2" />
                    <path d="M9 6.8a6 6 0 0 1 9 5.2v2" />
                  </svg>
                  <span>{passkeyLoading ? 'Verify on device…' : 'Sign in with Passkey'}</span>
                </button>
              </form>
            </div>
          </div>

          {/* RIGHT PANE: Create Your Clinic Account (slides cleanly into view) */}
          <div className="dap-form-pane dap-sign-up-pane">
            {feedback && mode === 'register' && (
              <div className={`dap-feedback${feedback.type === 'error' ? ' is-error' : ' is-success'}`} role="alert" aria-live="polite">
                {feedback.text}
              </div>
            )}

            <form className="dap-reg-form" onSubmit={handleRegSubmit(onRegisterSubmit)} noValidate>
              <div>
                <h1 className="dap-reg-title">Create your clinic account</h1>
                <p className="dap-reg-subtitle">
                  Already have an account?{' '}
                  <button type="button" className="dap-inline-link" onClick={() => switchMode('login')}>
                    Log In
                  </button>
                </p>
              </div>

              <div>
                <div className="dap-progress-meta">
                  <span>Profile completion</span>
                  <span className={`dap-progress-pct${progressPct >= 75 ? ' is-high' : ''}`}>{progressPct}%</span>
                </div>
                <div className="dap-progress-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progressPct}>
                  <div className="dap-progress-fill" style={{ width: `${progressPct}%` }} />
                </div>
              </div>

              <div className="dap-field-grid">
                <div className="dap-field-block">
                  <label className="dap-field-label" htmlFor="dap-firstName">First Name</label>
                  <input
                    id="dap-firstName"
                    type="text"
                    className={`dap-rect-input${regErrors.firstName ? ' is-invalid' : ''}`}
                    placeholder="First name"
                    {...register('firstName', { required: 'Required' })}
                  />
                  {regErrors.firstName && <span className="dap-field-error">{regErrors.firstName.message}</span>}
                </div>

                <div className="dap-field-block">
                  <label className="dap-field-label" htmlFor="dap-lastName">Last Name</label>
                  <input
                    id="dap-lastName"
                    type="text"
                    className={`dap-rect-input${regErrors.lastName ? ' is-invalid' : ''}`}
                    placeholder="Last name"
                    {...register('lastName', { required: 'Required' })}
                  />
                  {regErrors.lastName && <span className="dap-field-error">{regErrors.lastName.message}</span>}
                </div>
              </div>

              <div className="dap-field-block">
                <label className="dap-field-label" htmlFor="dap-reg-email">Email Address</label>
                <input
                  id="dap-reg-email"
                  type="email"
                  className={`dap-rect-input${regErrors.email ? ' is-invalid' : ''}`}
                  placeholder="doctor@clinic.com"
                  {...register('email', {
                    required: 'Required',
                    pattern: {
                      value: /^[^@ ]+@[^@ ]+\.[^@ .]{2,}$/,
                      message: 'Invalid email address',
                    },
                  })}
                />
                {regErrors.email && <span className="dap-field-error">{regErrors.email.message}</span>}
              </div>

              <div className="dap-field-block">
                <div className="dap-field-label-row">
                  <label className="dap-field-label" htmlFor="dap-reg-password">Password</label>
                  <button type="button" className="dap-field-action" onClick={() => setShowRegPw((v) => !v)}>
                    {showRegPw ? 'Hide' : 'Show'}
                  </button>
                </div>
                <input
                  id="dap-reg-password"
                  type={showRegPw ? 'text' : 'password'}
                  className={`dap-rect-input${regErrors.password ? ' is-invalid' : ''}`}
                  placeholder="Minimum 6 characters"
                  {...register('password', {
                    required: 'Required',
                    minLength: { value: 6, message: 'Min 6 characters' },
                  })}
                />
                {pwdVal && (
                  <div className="dap-pwd-bars">
                    {[1, 2, 3, 4].map((level) => (
                      <div
                        key={level}
                        className={`dap-pwd-bar${pwdScore >= level ? (pwdScore === 4 ? ' is-strong' : ' is-active') : ''}`}
                      />
                    ))}
                  </div>
                )}
                {regErrors.password && <span className="dap-field-error">{regErrors.password.message}</span>}
              </div>

              <div className="dap-field-grid">
                <div className="dap-field-block">
                  <label className="dap-field-label" htmlFor="dap-medicalId">Medical License ID</label>
                  <input
                    id="dap-medicalId"
                    type="text"
                    className={`dap-rect-input${regErrors.medicalId ? ' is-invalid' : ''}`}
                    placeholder="DENT-849201"
                    {...register('medicalId', { required: 'Required' })}
                  />
                  {regErrors.medicalId && <span className="dap-field-error">{regErrors.medicalId.message}</span>}
                </div>

                <div className="dap-field-block">
                  <label className="dap-field-label" htmlFor="dap-experience">Experience (Years)</label>
                  <input
                    id="dap-experience"
                    type="number"
                    className={`dap-rect-input${regErrors.yearsOfExperience ? ' is-invalid' : ''}`}
                    placeholder="5"
                    {...register('yearsOfExperience', {
                      required: 'Required',
                      valueAsNumber: true,
                      min: { value: 0, message: 'Invalid' },
                    })}
                  />
                  {regErrors.yearsOfExperience && <span className="dap-field-error">{regErrors.yearsOfExperience.message}</span>}
                </div>
              </div>

              <div className="dap-field-grid">
                <div className="dap-field-block">
                  <div className="dap-field-label-row">
                    <label className="dap-field-label" htmlFor="dap-clinicPhone">Clinic Phone</label>
                    <span className={`dap-optional-tag${isPhoneValid ? ' is-valid' : ''}`}>
                      {isPhoneValid ? 'Valid +91' : 'Optional'}
                    </span>
                  </div>
                  <div className={`dap-phone-wrap${regErrors.clinicPhone ? ' is-invalid' : ''}`}>
                    <span className="dap-phone-prefix" aria-hidden="true">+91</span>
                    <input
                      id="dap-clinicPhone"
                      type="tel"
                      inputMode="numeric"
                      maxLength={16}
                      autoComplete="tel-national"
                      className="dap-phone-input"
                      placeholder="9876543210"
                      {...register('clinicPhone', {
                        validate: validateIndianPhone,
                        onChange: (e) => {
                          const clean = normalizeIndianDigits(e.target.value);
                          if (clean !== e.target.value) {
                            e.target.value = clean;
                            setValue('clinicPhone', clean, { shouldValidate: true });
                          }
                        },
                      })}
                    />
                  </div>
                  {regErrors.clinicPhone && <span className="dap-field-error">{regErrors.clinicPhone.message}</span>}
                </div>

                <div className="dap-field-block">
                  <div className="dap-field-label-row">
                    <label className="dap-field-label" htmlFor="dap-clinicAddress">Clinic Address</label>
                    <span className="dap-optional-tag">Optional</span>
                  </div>
                  <input
                    id="dap-clinicAddress"
                    type="text"
                    className="dap-rect-input"
                    placeholder="Street & city"
                    {...register('clinicAddress')}
                  />
                </div>
              </div>

              <button type="submit" className="dap-create-btn" disabled={regLoading}>
                <span>{regLoading ? 'Creating Account…' : 'Create Account'}</span>
                <span aria-hidden="true">↗</span>
              </button>
            </form>
          </div>

          {/* SLIDING CURVED OVERLAY TOGGLE PANEL */}
          <div className="dap-toggle-container" aria-hidden={false}>
            <div className="dap-toggle-track">
              {/* Shown on LEFT when Register is active */}
              <div className="dap-toggle-panel dap-toggle-left">
                <div className="dap-overlay-art" aria-hidden="true">
                  <div className="dap-overlay-aura" />
                  <div className="dap-overlay-img-wrap">
                    <img src="/auth/doctor-nurse.png" alt="" className="dap-overlay-img" draggable={false} />
                    <div className="dap-floor-shadow" />
                  </div>
                </div>
                <h2 className="dap-overlay-title">Welcome Back!</h2>
                <p className="dap-overlay-desc">
                  Already have a DentSAM clinic account? Sign in to access your patient X-rays and diagnostics.
                </p>
                <button type="button" className="dap-ghost-btn" onClick={() => switchMode('login')}>
                  Sign In
                </button>
              </div>

              {/* Shown on RIGHT when Login is active */}
              <div className="dap-toggle-panel dap-toggle-right">
                <div className="dap-overlay-art" aria-hidden="true">
                  <div className="dap-overlay-aura" />
                  <div className="dap-overlay-img-wrap">
                    <img src="/auth/doctor-nurse.png" alt="" className="dap-overlay-img" draggable={false} />
                    <div className="dap-floor-shadow" />
                  </div>
                </div>
                <h2 className="dap-overlay-title">Hello, Doctor!</h2>
                <p className="dap-overlay-desc">
                  Register with your clinic credentials to unlock AI panoramic OPG analysis and patient records.
                </p>
                <button type="button" className="dap-ghost-btn" onClick={() => switchMode('register')}>
                  Sign Up
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Welcome Screen with 100% Real MongoDB Data */}
        <section
          className={`dap-welcome${welcomeVisible ? ' is-visible' : ''}${welcomeLeaving ? ' is-leaving' : ''}`}
          aria-label="Doctor welcome dashboard"
          hidden={!welcomeShown}
        >
          <div className="dap-welcome-header">
            <span className="dap-sample-pill">
              <span
                aria-hidden="true"
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  background: '#34d399',
                  marginRight: 8,
                  display: 'inline-block',
                  boxShadow: '0 0 8px rgba(52, 211, 153, 0.7)',
                }}
              />
              Authenticated · Live Clinic Data
            </span>
            <h2 className="dap-welcome-title">
              {liveStats.doctorName ? `Welcome, Dr. ${liveStats.doctorName}` : 'Welcome, Doctor'}
            </h2>
            <p className="dap-welcome-subtitle">
              Signed in as {liveStats.email || loginEmail}
              {liveStats.medicalId ? ` · License ${liveStats.medicalId}` : ''}
            </p>
          </div>

          <div className="dap-summary-grid">
            {[
              {
                index: '01',
                tag: 'Patients',
                route: '/MyPatients',
                delay: '0.38s',
                value: liveStats.loading ? '…' : animPatients !== null ? String(animPatients) : '—',
                unit: liveStats.loading || animPatients === null ? '' : animPatients === 1 ? 'record' : 'records',
                label: 'Registered Patients',
                desc: liveStats.loading
                  ? 'Loading your patient directory…'
                  : liveStats.error
                    ? 'Unable to load live patient count.'
                    : liveStats.recentPatients.length > 0
                      ? `Recent: ${liveStats.recentPatients.join(', ')}`
                      : 'No patients registered yet.',
                icon: (
                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                  </svg>
                ),
              },
              {
                index: '02',
                tag: 'OPG Scans',
                route: '/ImageUpload',
                delay: '0.58s',
                value: liveStats.loading ? '…' : animXrays !== null ? String(animXrays) : '—',
                unit: liveStats.loading || animXrays === null ? '' : animXrays === 1 ? 'scan' : 'scans',
                label: 'Stored Dental X-Rays',
                desc: liveStats.loading
                  ? 'Counting stored X-ray scans…'
                  : liveStats.error
                    ? 'Unable to load live X-ray count.'
                    : liveStats.totalXrays && liveStats.totalXrays > 0
                      ? `Across ${liveStats.patientsWithXrays} patient${liveStats.patientsWithXrays === 1 ? '' : 's'} on file`
                      : 'No X-rays uploaded yet.',
                icon: (
                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 3c-2.6 0-4.8 1.5-5.7 3.8-.5 1.3-.3 3.2.5 5 .7 1.6 1 3.7 1.2 6.2.1 1.7 1.6 2.5 2.4 1 .7-1.3.9-2.8 1.6-2.8s.9 1.5 1.6 2.8c.8 1.5 2.3.7 2.4-1 .2-2.5.5-4.6 1.2-6.2.8-1.8 1-3.7.5-5C16.8 4.5 14.6 3 12 3Z" />
                  </svg>
                ),
              },
              {
                index: '03',
                tag: 'Profile',
                route: '/Profile',
                delay: '0.78s',
                value: liveStats.loading ? '…' : animExp !== null ? String(animExp) : '—',
                unit: liveStats.loading || animExp === null ? '' : animExp === 1 ? 'yr' : 'yrs',
                label: 'Clinical Experience',
                desc: liveStats.loading
                  ? 'Fetching your doctor profile…'
                  : liveStats.error
                    ? 'Unable to load doctor profile.'
                    : [
                        liveStats.medicalId ? `ID ${liveStats.medicalId}` : 'License ID not set',
                        liveStats.clinicAddress ? liveStats.clinicAddress : null,
                      ]
                        .filter(Boolean)
                        .join(' · '),
                icon: (
                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="8" y1="13" x2="16" y2="13" />
                    <line x1="8" y1="17" x2="13" y2="17" />
                  </svg>
                ),
              },
            ].map((card, i) => (
              <button
                key={card.index}
                type="button"
                className="dap-summary-card"
                style={{
                  ['--delay' as string]: card.delay,
                  ['--exit-delay' as string]: `${i * 0.055}s`,
                }}
                onClick={() => handleOpenDestination(card.route)}
                onMouseMove={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
                  e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
                }}
              >
                <div className="dap-card-top">
                  <div className="dap-card-index-row">
                    <span className="dap-card-icon dap-icon-mint" aria-hidden="true">
                      {card.icon}
                    </span>
                    <span className="dap-card-num">{card.index}</span>
                  </div>
                  <span className="dap-card-tag">{card.tag}</span>
                </div>

                <div className="dap-card-body">
                  <div className="dap-card-value-row">
                    <p className="dap-card-value">{card.value}</p>
                    {card.unit && <span className="dap-card-value-unit">{card.unit}</span>}
                  </div>
                  <h3 className="dap-card-label">{card.label}</h3>
                </div>

                <div className="dap-card-footer">
                  <p className="dap-card-desc">{card.desc}</p>
                  <span className="dap-card-arrow" aria-hidden="true">↗</span>
                </div>
              </button>
            ))}
          </div>

          <div className="dap-welcome-actions">
            <button
              type="button"
              className="dap-primary-btn"
              style={{ width: 'auto', paddingInline: 28 }}
              onClick={handleOpenWorkspace}
            >
              Open DentSAM Workspace ↗
            </button>
          </div>
        </section>
      </main>

      {toastMsg && (
        <div className="dap-toast" role="status" aria-live="polite">
          {toastMsg}
        </div>
      )}
    </div>
  );
};

export default DoctorAuthPortal;
