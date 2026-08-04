import { useState, useEffect, useCallback } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Toaster } from 'sonner';

import { ThemeProvider, useTheme } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import './App.css';
import ImageUpload from './Components/Upload x-ray';
import DisplayDetection from './Components/Display Detection';
import NavBar from './Components/NavBar';
import DoctorRegister from './Components/Doctor Register Form';
import PatientRegister from './Components/Add Patient Form';
import DoctorLogin from './Components/Doctor Login Form';
import Home from './Components/Home ';
import MainFunctionalities from './Components/Main Functionalities';
import ViewPatient from './Components/View Patient';
import AboutUs from './Components/AboutUs';
import Feedback from './Components/Feedback';
import OTP from './Components/OTP';
import ViewXrays from './Components/Old X-Rays';
import ForgotPassword from './Components/ForgotPassword';
import Chatbot from './Components/Chatbot';
import MyPatients from './Components/MyPatients';
import Profile from './Components/Profile';
import CompareXrays from './Components/CompareXrays';
import CostAnalyzer from './Components/CostAnalyzer';
import ProtectedRoute from './Components/ProtectedRoute';
import ErrorBoundary from './Components/ErrorBoundary';

// ── Session key used to persist the pending-verification email ──
const EMAIL_SESSION_KEY = 'dentsam_pending_email';

// ── Top progress bar that flashes on every route change ──
function NavProgressBar() {
  const location = useLocation();
  const [active, setActive] = useState(false);

  useEffect(() => {
    setActive(true);
    const t = setTimeout(() => setActive(false), 600);
    return () => clearTimeout(t);
  }, [location.pathname]);

  return (
    <div className="progress-bar-wrap" style={{ opacity: active ? 1 : 0, transition: 'opacity 0.3s ease' }}>
      {active && <div className="progress-bar-fill" />}
    </div>
  );
}

// ── Page wrapper that fades/slides in on every route change ──
function PageWrapper({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  return (
    <motion.div
      key={location.pathname}
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      style={{ height: '100%' }}
    >
      {children}
    </motion.div>
  );
}

function ThemedToaster() {
  const { theme } = useTheme();
  return <Toaster theme={theme as 'light'|'dark'|'system'} richColors position="bottom-right" closeButton />;
}

import api from './lib/axiosInstance';

// ── Server Warmup Handler ───────────────────────────────────────────────────
// Render Free Tier sleeps after 15m inactivity. Pinging /api/health on app load
// wakes up the backend in parallel while the user navigates.
function ServerWarmupHandler() {
  useEffect(() => {
    api.get('/api/health').catch(() => {
      // Background warmup — fail silently
    });
  }, []);
  return null;
}

// ── OAuth hash-token extractor ────────────────────────────────────────────────
// The backend redirects to /MainFunctions#token=<jwt> (hash fragment).
// Hash fragments are never sent to servers or logged, unlike query params.
// This component reads the hash on mount, stores the token, and clears the hash.
function OAuthTokenHandler() {
  useEffect(() => {
    const hash = window.location.hash;
    if (hash.startsWith('#token=')) {
      const token = hash.slice('#token='.length);
      if (token) {
        localStorage.setItem('token', token);
        sessionStorage.setItem('token', token);
        // Remove the token from the URL bar without adding a history entry
        window.history.replaceState(null, '', window.location.pathname);
      }
    }
  }, []);
  return null;
}

function AnimatedRoutes({ email, handleVerification }: any) {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        {/* Public routes */}
        <Route path="/" element={<PageWrapper><Home /></PageWrapper>} />
        <Route path="/Register" element={<PageWrapper><DoctorRegister setEmail={handleVerification} /></PageWrapper>} />
        <Route path="/Login" element={<PageWrapper><DoctorLogin setEmail={handleVerification} /></PageWrapper>} />
        <Route path="/MailVerification" element={<PageWrapper><OTP email={email} /></PageWrapper>} />
        <Route path="/AboutUs" element={<PageWrapper><AboutUs /></PageWrapper>} />
        <Route path="/ForgotPassword" element={<PageWrapper><ForgotPassword /></PageWrapper>} />

        {/* Protected routes — require valid token */}
        <Route path="/MainFunctions" element={<PageWrapper><ProtectedRoute><MainFunctionalities /></ProtectedRoute></PageWrapper>} />
        <Route path="/PatientRegister" element={<PageWrapper><ProtectedRoute><PatientRegister /></ProtectedRoute></PageWrapper>} />
        <Route path="/ImageUpload" element={<PageWrapper><ProtectedRoute><ImageUpload /></ProtectedRoute></PageWrapper>} />
        <Route path="/DisplayDetection" element={<PageWrapper><ProtectedRoute><DisplayDetection /></ProtectedRoute></PageWrapper>} />
        <Route path="/ViewPatient" element={<PageWrapper><ProtectedRoute><ViewPatient /></ProtectedRoute></PageWrapper>} />
        <Route path="/ViewOldXrays" element={<PageWrapper><ProtectedRoute><ViewXrays /></ProtectedRoute></PageWrapper>} />
        <Route path="/MyPatients" element={<PageWrapper><ProtectedRoute><MyPatients /></ProtectedRoute></PageWrapper>} />
        <Route path="/Profile" element={<PageWrapper><ProtectedRoute><Profile /></ProtectedRoute></PageWrapper>} />
        <Route path="/CompareXrays" element={<PageWrapper><ProtectedRoute><CompareXrays /></ProtectedRoute></PageWrapper>} />
        <Route path="/CostAnalyzer" element={<PageWrapper><ProtectedRoute><CostAnalyzer /></ProtectedRoute></PageWrapper>} />
        <Route path="/Feedback" element={<PageWrapper><ProtectedRoute><Feedback /></ProtectedRoute></PageWrapper>} />

        {/* Fallback */}
        <Route path="*" element={<PageWrapper><Home /></PageWrapper>} />
      </Routes>
    </AnimatePresence>
  );
}

function App() {
  // ── Email state — initialised from sessionStorage so a page refresh on
  // the OTP screen doesn't lose the email and redirect users to /Register.
  const [email, setEmail] = useState<string | null>(() => {
    return sessionStorage.getItem(EMAIL_SESSION_KEY) || null;
  });

  const handleVerification = (newEmail: string) => {
    setEmail(newEmail);
    // Persist so the OTP page still works after a hard refresh
    sessionStorage.setItem(EMAIL_SESSION_KEY, newEmail);
  };

  // Clear persisted email once the user has verified (navigated away from /MailVerification)
  // by listening to storage and cleaning up on unmount (app-level).
  useEffect(() => {
    return () => {
      // Intentionally not clearing here — OTP.tsx clears on successful verification
    };
  }, []);

  // ── Back-to-top ──
  const [showTop, setShowTop] = useState(false);
  const handleScroll = useCallback(() => {
    setShowTop(window.scrollY > 300);
  }, []);
  useEffect(() => {
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);
  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  return (
    <ThemeProvider>
      <ToastProvider>
        <BrowserRouter>
          <ErrorBoundary>
            {/* Extracts token from URL hash on Google OAuth callback */}
            <OAuthTokenHandler />
            {/* Wakes up Render backend if sleeping */}
            <ServerWarmupHandler />
            <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: 'var(--app-bg)', color: 'var(--app-text)' }}>
              <NavProgressBar />
              <NavBar />
              <Chatbot />
              {/* Back to top */}
              <button
                className={`back-to-top${showTop ? ' visible' : ''}`}
                onClick={scrollToTop}
                aria-label="Back to top"
                title="Back to top"
              >
                ↑
              </button>
              <ThemedToaster />
              <div style={{ flex: 1, minHeight: 0, position: 'relative', overflow: 'auto' }}>
                <AnimatedRoutes email={email} handleVerification={handleVerification} />
              </div>
            </div>
          </ErrorBoundary>
        </BrowserRouter>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
