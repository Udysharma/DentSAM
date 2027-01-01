import { useState, useEffect, useCallback } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { Toaster } from 'sonner';

import { ThemeProvider, useTheme } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import './App.css';
import './theme/glass.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource/cormorant-garamond/700.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import VideoBackground from './theme/VideoBackground';
import Preloader from './theme/Preloader';
import SmoothScroll from './theme/SmoothScroll';
import PageMotion from './theme/PageMotion';
import Home from './Components/Home ';
import NavBar from './Components/NavBar';
import SiteFooter from './Components/SiteFooter';
import Chatbot from './Components/Chatbot';
import CommandPalette from './Components/CommandPalette';
import ProtectedRoute from './Components/ProtectedRoute';
import ErrorBoundary from './Components/ErrorBoundary';
import api from './lib/axiosInstance';

import ImageUpload from './Components/Upload x-ray';
import DisplayDetection from './Components/Display Detection';
import DoctorRegister from './Components/Doctor Register Form';
import PatientRegister from './Components/Add Patient Form';
import DoctorLogin from './Components/Doctor Login Form';
import MainFunctionalities from './Components/Main Functionalities';
import ViewPatient from './Components/View Patient';
import AboutUs from './Components/AboutUs';
import Feedback from './Components/Feedback';
import OTP from './Components/OTP';
import ViewXrays from './Components/Old X-Rays';
import ForgotPassword from './Components/ForgotPassword';
import MyPatients from './Components/MyPatients';
import Profile from './Components/Profile';
import CompareXrays from './Components/CompareXrays';
import CostAnalyzer from './Components/CostAnalyzer';

const EMAIL_SESSION_KEY = 'dentsam_pending_email';

function ScrollToTopOnRoute() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

function NavProgressBar() {
  const location = useLocation();
  const [active, setActive] = useState(false);

  useEffect(() => {
    setActive(true);
    const t = setTimeout(() => setActive(false), 220);
    return () => clearTimeout(t);
  }, [location.pathname]);

  return (
    <div className="progress-bar-wrap" style={{ opacity: active ? 1 : 0, transition: 'opacity 0.18s ease' }}>
      {active && <div className="progress-bar-fill" />}
    </div>
  );
}

function ThemedToaster() {
  const { theme } = useTheme();
  return (
    <Toaster
      theme={theme as 'light' | 'dark'}
      position="bottom-right"
      offset={{ bottom: 76, right: 18 }}
      closeButton
      toastOptions={{
        style: {
          borderRadius: '16px',
          border: '1px solid var(--glass-border)',
          background: 'var(--app-surface-glass-2)',
          backdropFilter: 'blur(18px)',
          WebkitBackdropFilter: 'blur(18px)',
          boxShadow: 'var(--glass-shadow)',
          color: 'var(--ink)',
          fontFamily: 'var(--sans)',
          fontSize: '12px',
          fontWeight: 500,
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

function AppRoutes({
  email,
  handleVerification,
}: {
  email: string | null;
  handleVerification: (newEmail: string) => void;
}) {
  return (
    <>
      <ScrollToTopOnRoute />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/Register" element={<DoctorRegister setEmail={handleVerification} />} />
        <Route path="/Login" element={<DoctorLogin setEmail={handleVerification} />} />
        <Route path="/MailVerification" element={<OTP email={email} />} />
        <Route path="/AboutUs" element={<AboutUs />} />
        <Route path="/ForgotPassword" element={<ForgotPassword />} />

        <Route path="/MainFunctions" element={<ProtectedRoute><MainFunctionalities /></ProtectedRoute>} />
        <Route path="/PatientRegister" element={<ProtectedRoute><PatientRegister /></ProtectedRoute>} />
        <Route path="/ImageUpload" element={<ProtectedRoute><ImageUpload /></ProtectedRoute>} />
        <Route path="/DisplayDetection" element={<ProtectedRoute><DisplayDetection /></ProtectedRoute>} />
        <Route path="/ViewPatient" element={<ProtectedRoute><ViewPatient /></ProtectedRoute>} />
        <Route path="/ViewOldXrays" element={<ProtectedRoute><ViewXrays /></ProtectedRoute>} />
        <Route path="/MyPatients" element={<ProtectedRoute><MyPatients /></ProtectedRoute>} />
        <Route path="/Profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="/CompareXrays" element={<ProtectedRoute><CompareXrays /></ProtectedRoute>} />
        <Route path="/CostAnalyzer" element={<ProtectedRoute><CostAnalyzer /></ProtectedRoute>} />
        <Route path="/Feedback" element={<ProtectedRoute><Feedback /></ProtectedRoute>} />

        <Route path="*" element={<Home />} />
      </Routes>
    </>
  );
}

function AppLayout({
  email,
  handleVerification,
  showTop,
  scrollToTop,
}: {
  email: string | null;
  handleVerification: (newEmail: string) => void;
  showTop: boolean;
  scrollToTop: () => void;
}) {
  const { pathname } = useLocation();
  const isAuthSplit = /^\/(login|register|forgotpassword|mailverification)\/?$/i.test(pathname);

  if (isAuthSplit) {
    return (
      <>
        <ThemedToaster />
        <AppRoutes email={email} handleVerification={handleVerification} />
      </>
    );
  }

  return (
    <div className="glass-shell">
      <NavProgressBar />
      <NavBar />
      <CommandPalette />
      <Chatbot />
      {!isAuthSplit && (
        <button
          className={`back-to-top${showTop ? ' visible' : ''}`}
          onClick={scrollToTop}
          aria-label="Back to top"
          title="Back to top"
        >
          ↑
        </button>
      )}
      <ThemedToaster />
      <main
        id="main"
        style={{
          minHeight: isAuthSplit ? '100svh' : 'calc(100svh - var(--header-height))',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div style={{ flex: 1 }}>
          <AppRoutes email={email} handleVerification={handleVerification} />
        </div>
        {!isAuthSplit && <SiteFooter />}
      </main>
    </div>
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
            <VideoBackground />
            <Preloader />
            <SmoothScroll />
            <PageMotion />
            <AppLayout
              email={email}
              handleVerification={handleVerification}
              showTop={showTop}
              scrollToTop={scrollToTop}
            />
          </ErrorBoundary>
        </BrowserRouter>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
