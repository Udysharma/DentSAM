import { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Toaster } from 'sonner';

import { ThemeProvider, useTheme } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import './App.css';
import Home from './Components/Home ';
import NavBar from './Components/NavBar';
import SiteFooter from './Components/SiteFooter';
import Chatbot from './Components/Chatbot';
import CommandPalette from './Components/CommandPalette';
import ProtectedRoute from './Components/ProtectedRoute';
import ErrorBoundary from './Components/ErrorBoundary';
import api from './lib/axiosInstance';

// Route-level code splitting keeps jsPDF, html2canvas, and heavy canvases out of the initial bundle
const ImageUpload = lazy(() => import('./Components/Upload x-ray'));
const DisplayDetection = lazy(() => import('./Components/Display Detection'));
const DoctorRegister = lazy(() => import('./Components/Doctor Register Form'));
const PatientRegister = lazy(() => import('./Components/Add Patient Form'));
const DoctorLogin = lazy(() => import('./Components/Doctor Login Form'));
const MainFunctionalities = lazy(() => import('./Components/Main Functionalities'));
const ViewPatient = lazy(() => import('./Components/View Patient'));
const AboutUs = lazy(() => import('./Components/AboutUs'));
const Feedback = lazy(() => import('./Components/Feedback'));
const OTP = lazy(() => import('./Components/OTP'));
const ViewXrays = lazy(() => import('./Components/Old X-Rays'));
const ForgotPassword = lazy(() => import('./Components/ForgotPassword'));
const MyPatients = lazy(() => import('./Components/MyPatients'));
const Profile = lazy(() => import('./Components/Profile'));
const CompareXrays = lazy(() => import('./Components/CompareXrays'));
const CostAnalyzer = lazy(() => import('./Components/CostAnalyzer'));

const EMAIL_SESSION_KEY = 'dentsam_pending_email';

function RouteFallback() {
  return (
    <div
      style={{
        minHeight: '60svh',
        display: 'grid',
        placeItems: 'center',
        fontFamily: 'var(--mono)',
        fontSize: '11px',
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
        color: 'var(--muted)',
      }}
    >
      Loading view…
    </div>
  );
}

function ScrollReadingProgress() {
  const [ratio, setRatio] = useState(0);

  useEffect(() => {
    let ticking = false;
    const update = () => {
      const max = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      setRatio(Math.min(Math.max(window.scrollY / max, 0), 1));
      ticking = false;
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    update();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="reading-progress" aria-hidden="true">
      <span style={{ transform: `scaleX(${ratio})` }} />
    </div>
  );
}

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

function PageWrapper({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  return (
    <motion.div
      key={location.pathname}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      style={{ minHeight: '100%', display: 'flex', flexDirection: 'column' }}
    >
      <div style={{ flex: 1 }}>
        <Suspense fallback={<RouteFallback />}>{children}</Suspense>
      </div>
      <SiteFooter />
    </motion.div>
  );
}

function ThemedToaster() {
  const { theme } = useTheme();
  return (
    <Toaster
      theme={theme as 'light' | 'dark'}
      position="bottom-right"
      closeButton
      toastOptions={{
        style: {
          borderRadius: '0px',
          border: '1px solid var(--ink)',
          background: 'var(--bone)',
          color: 'var(--ink)',
          fontFamily: 'var(--mono)',
          fontSize: '11px',
        },
      }}
    />
  );
}

function ServerWarmupHandler() {
  useEffect(() => {
    api.get('/api/health').catch(() => {
      // Background warmup — fail silently
    });
  }, []);
  return null;
}

function OAuthTokenHandler() {
  useEffect(() => {
    const hash = window.location.hash;
    if (hash.startsWith('#token=')) {
      const token = hash.slice('#token='.length);
      if (token) {
        localStorage.setItem('token', token);
        sessionStorage.setItem('token', token);
        window.history.replaceState(null, '', window.location.pathname);
      }
    }
  }, []);
  return null;
}

function AnimatedRoutes({
  email,
  handleVerification,
}: {
  email: string | null;
  handleVerification: (newEmail: string) => void;
}) {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<PageWrapper><Home /></PageWrapper>} />
        <Route path="/Register" element={<PageWrapper><DoctorRegister setEmail={handleVerification} /></PageWrapper>} />
        <Route path="/Login" element={<PageWrapper><DoctorLogin setEmail={handleVerification} /></PageWrapper>} />
        <Route path="/MailVerification" element={<PageWrapper><OTP email={email} /></PageWrapper>} />
        <Route path="/AboutUs" element={<PageWrapper><AboutUs /></PageWrapper>} />
        <Route path="/ForgotPassword" element={<PageWrapper><ForgotPassword /></PageWrapper>} />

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

        <Route path="*" element={<PageWrapper><Home /></PageWrapper>} />
      </Routes>
    </AnimatePresence>
  );
}

function App() {
  const [email, setEmail] = useState<string | null>(() => {
    return sessionStorage.getItem(EMAIL_SESSION_KEY) || null;
  });

  const handleVerification = (newEmail: string) => {
    setEmail(newEmail);
    sessionStorage.setItem(EMAIL_SESSION_KEY, newEmail);
  };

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
            <OAuthTokenHandler />
            <ServerWarmupHandler />
            <div style={{ minHeight: '100svh', background: 'var(--bone)', color: 'var(--ink)' }}>
              <ScrollReadingProgress />
              <NavProgressBar />
              <NavBar />
              <CommandPalette />
              <Chatbot />
              <button
                className={`back-to-top${showTop ? ' visible' : ''}`}
                onClick={scrollToTop}
                aria-label="Back to top"
                title="Back to top"
              >
                ↑
              </button>
              <ThemedToaster />
              <main id="main">
                <AnimatedRoutes email={email} handleVerification={handleVerification} />
              </main>
            </div>
          </ErrorBoundary>
        </BrowserRouter>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
