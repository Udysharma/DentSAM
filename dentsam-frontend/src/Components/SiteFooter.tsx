import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { invalidateClinicCache } from '../lib/clinicCache';

export default function SiteFooter() {
  useLocation();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  const isLoggedIn = !!(localStorage.getItem('token') || sessionStorage.getItem('token'));

  const handleLogout = () => {
    localStorage.removeItem('token');
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('dentsam_pending_email');
    invalidateClinicCache(undefined, { all: true });
    navigate('/');
  };

  return (
    <footer className="site-footer">
      <div>
        <span className="footer-mark">DS/26</span>
        <p>
          DentSAM — AI-powered panoramic OPG &amp; dental radiograph diagnostics built on YOLO11,
          MobileSAM, and clinical cloud workflows.
        </p>
      </div>
      <div className="footer-links">
        <Link to="/">Overview</Link>
        <Link to="/AboutUs">Architecture</Link>
        {isLoggedIn ? (
          <>
            <Link to="/MainFunctions">Workspace</Link>
            <Link to="/ImageUpload">Upload X-Ray</Link>
            <button type="button" onClick={toggleTheme}>
              {isDark ? 'Light' : 'Dark'}
            </button>
            <button type="button" className="footer-logout-btn" onClick={handleLogout}>
              Logout ↗
            </button>
          </>
        ) : (
          <>
            <Link to="/Login">Doctor Login</Link>
            <Link to="/Register">Register Clinic</Link>
          </>
        )}
      </div>
      <p className="footer-fine">
        © 2026 DENTSAM PLATFORM. EDUCATIONAL &amp; RESEARCH DIAGNOSTIC TOOL — NOT A SUBSTITUTE FOR PROFESSIONAL CLINICAL DIAGNOSIS.
      </p>
    </footer>
  );
}
