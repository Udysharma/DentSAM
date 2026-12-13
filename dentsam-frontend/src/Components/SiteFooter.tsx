import { Link } from 'react-router-dom';

export default function SiteFooter() {
  const isLoggedIn = !!(localStorage.getItem('token') || sessionStorage.getItem('token'));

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
