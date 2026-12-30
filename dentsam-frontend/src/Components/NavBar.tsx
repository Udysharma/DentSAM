import { useLocation, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useTheme } from '../context/ThemeContext';
import { invalidateClinicCache } from '../lib/clinicCache';

interface NavLinkItem {
  text: string;
  target: string;
  isLogout?: boolean;
  isPrimary?: boolean;
}

const NAV_CONFIG: Record<string, { public: NavLinkItem[]; authed: NavLinkItem[] }> = {
  '/': {
    public: [
      { text: 'Architecture', target: '/AboutUs' },
      { text: 'Register', target: '/Register' },
      { text: 'Doctor Login', target: '/Login', isPrimary: true },
    ],
    authed: [
      { text: 'Workspace', target: '/MainFunctions' },
      { text: 'Upload X-Ray', target: '/ImageUpload' },
      { text: 'Patients', target: '/MyPatients' },
      { text: 'Architecture', target: '/AboutUs' },
      { text: 'Logout', target: '/', isLogout: true, isPrimary: true },
    ],
  },
  '/AboutUs': {
    public: [
      { text: 'Overview', target: '/' },
      { text: 'Register', target: '/Register' },
      { text: 'Doctor Login', target: '/Login', isPrimary: true },
    ],
    authed: [
      { text: 'Overview', target: '/' },
      { text: 'Workspace', target: '/MainFunctions' },
      { text: 'Upload X-Ray', target: '/ImageUpload' },
      { text: 'Logout', target: '/', isLogout: true, isPrimary: true },
    ],
  },
  '/Login': {
    public: [
      { text: 'Overview', target: '/' },
      { text: 'Architecture', target: '/AboutUs' },
      { text: 'Create Account', target: '/Register', isPrimary: true },
    ],
    authed: [
      { text: 'Overview', target: '/' },
      { text: 'Workspace', target: '/MainFunctions', isPrimary: true },
    ],
  },
  '/Register': {
    public: [
      { text: 'Overview', target: '/' },
      { text: 'Architecture', target: '/AboutUs' },
      { text: 'Doctor Login', target: '/Login', isPrimary: true },
    ],
    authed: [
      { text: 'Overview', target: '/' },
      { text: 'Workspace', target: '/MainFunctions', isPrimary: true },
    ],
  },
  '/ForgotPassword': {
    public: [
      { text: 'Overview', target: '/' },
      { text: 'Doctor Login', target: '/Login', isPrimary: true },
    ],
    authed: [
      { text: 'Overview', target: '/' },
      { text: 'Workspace', target: '/MainFunctions', isPrimary: true },
    ],
  },
  '/MailVerification': {
    public: [
      { text: 'Overview', target: '/' },
      { text: 'Architecture', target: '/AboutUs' },
    ],
    authed: [
      { text: 'Overview', target: '/' },
      { text: 'Workspace', target: '/MainFunctions', isPrimary: true },
    ],
  },
};

const WORKSPACE_LINKS: Record<string, NavLinkItem[]> = {
  '/MainFunctions': [
    { text: 'Upload X-Ray', target: '/ImageUpload' },
    { text: 'Patients', target: '/MyPatients' },
    { text: 'Compare', target: '/CompareXrays' },
    { text: 'Profile', target: '/Profile' },
    { text: 'Logout', target: '/', isLogout: true, isPrimary: true },
  ],
  '/Profile': [
    { text: 'Workspace', target: '/MainFunctions' },
    { text: 'Compare', target: '/CompareXrays' },
    { text: 'Logout', target: '/', isLogout: true, isPrimary: true },
  ],
  '/CompareXrays': [
    { text: 'Workspace', target: '/MainFunctions' },
    { text: 'Cost Analyzer', target: '/CostAnalyzer' },
    { text: 'Logout', target: '/', isLogout: true, isPrimary: true },
  ],
  '/CostAnalyzer': [
    { text: 'Workspace', target: '/MainFunctions' },
    { text: 'Compare', target: '/CompareXrays' },
    { text: 'Logout', target: '/', isLogout: true, isPrimary: true },
  ],
};

const DEFAULT_WORKSPACE_LINKS: NavLinkItem[] = [
  { text: 'Workspace', target: '/MainFunctions' },
  { text: 'Upload X-Ray', target: '/ImageUpload' },
  { text: 'Patients', target: '/MyPatients' },
  { text: 'Logout', target: '/', isLogout: true, isPrimary: true },
];

export default function NavBar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  const [mobileOpen, setMobileOpen] = useState(false);
  const [hiddenOnScroll, setHiddenOnScroll] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(
    () => !!(localStorage.getItem('token') || sessionStorage.getItem('token'))
  );
  const [doctorInitials, setDoctorInitials] = useState('');
  const [doctorName, setDoctorName] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    setIsLoggedIn(!!token);
    setMobileOpen(false);
    document.body.style.overflow = '';

    try {
      if (!token) {
        setDoctorInitials('');
        setDoctorName('');
        return;
      }
      const payload = JSON.parse(atob(token.split('.')[1]));
      const name = payload?.name || payload?.firstName || '';
      const initials = name
        ? name
            .split(' ')
            .map((n: string) => n[0])
            .join('')
            .substring(0, 2)
            .toUpperCase()
        : 'DR';
      setDoctorInitials(initials);
      setDoctorName(name);
    } catch {
      setDoctorInitials('');
      setDoctorName('');
    }
  }, [location.pathname]);

  useEffect(() => {
    let previousY = window.scrollY;
    let ticking = false;

    const update = () => {
      const currentY = window.scrollY;
      setHiddenOnScroll(currentY > previousY && currentY > 180 && !mobileOpen);
      previousY = currentY;
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [mobileOpen]);

  const toggleMenu = () => {
    const next = !mobileOpen;
    setMobileOpen(next);
    document.body.style.overflow = next ? 'hidden' : '';
  };

  const handleNavigation = (link: NavLinkItem) => {
    if (link.isLogout) {
      localStorage.removeItem('token');
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('dentsam_pending_email');
      invalidateClinicCache(undefined, { all: true });
      setIsLoggedIn(false);
    }
    setMobileOpen(false);
    document.body.style.overflow = '';
    navigate(link.target);
  };

  const routeEntry = NAV_CONFIG[location.pathname];
  const links: NavLinkItem[] = routeEntry
    ? isLoggedIn
      ? routeEntry.authed
      : routeEntry.public
    : WORKSPACE_LINKS[location.pathname] || DEFAULT_WORKSPACE_LINKS;

  if (
    (isLoggedIn && location.pathname === '/MainFunctions') ||
    location.pathname === '/Login' ||
    location.pathname === '/Register'
  ) {
    return null;
  }

  return (
    <header className={`site-header${hiddenOnScroll ? ' is-hidden' : ''}`}>
      <button
        type="button"
        className="brand"
        onClick={() => handleNavigation({ text: 'Home', target: '/' })}
        aria-label="DentSAM home"
      >
        <span className="brand-mark" aria-hidden="true">DS</span>
        <span className="brand-word">DentSAM</span>
      </button>

      <span className="nav-hover-cue" aria-hidden="true">
        <i />
        <span>Menu</span>
      </span>

      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <button
          type="button"
          className="nav-theme-btn nav-theme-btn--mobile"
          onClick={toggleTheme}
          title={isDark ? 'Switch to Light mode' : 'Switch to Dark mode'}
          aria-label={isDark ? 'Switch to Light mode' : 'Switch to Dark mode'}
          aria-pressed={isDark}
        >
          <span>{isDark ? 'Light' : 'Dark'}</span>
        </button>
        <button
          className="menu-button"
          type="button"
          aria-expanded={mobileOpen}
          aria-controls="site-nav"
          onClick={toggleMenu}
        >
          <span>{mobileOpen ? 'Close' : 'Menu'}</span>
          <span className="menu-glyph" aria-hidden="true" />
        </button>
      </div>

      <nav
        className={`site-nav${mobileOpen ? ' is-open' : ''}`}
        id="site-nav"
        aria-label="Primary"
      >
        {links.map((link) => {
          const isCurrent = location.pathname === link.target && !link.isLogout;
          return (
            <button
              key={`${link.text}-${link.target}`}
              type="button"
              onClick={() => handleNavigation(link)}
              aria-current={isCurrent ? 'page' : undefined}
              className={`site-nav__link${link.isPrimary ? ' nav-cta' : ''}${
                link.isLogout ? ' nav-cta--danger' : ''
              }`}
            >
              {link.text}
              {link.isPrimary && !link.isLogout && <span aria-hidden="true"> ↗</span>}
            </button>
          );
        })}

        {isLoggedIn && doctorInitials && (
          <button
            type="button"
            className="nav-doctor-chip"
            onClick={() => handleNavigation({ text: 'Profile', target: '/Profile' })}
            title={doctorName ? `Dr. ${doctorName} — View Profile` : 'Doctor Profile'}
            aria-label="Doctor Profile"
          >
            {doctorInitials}
          </button>
        )}

        <button
          type="button"
          className="nav-theme-btn"
          onClick={() => window.dispatchEvent(new Event('dentsam:open-palette'))}
          title="Quick jump (Ctrl+K)"
          aria-label="Open command palette"
        >
          <span>Ctrl+K</span>
        </button>

        <button
          type="button"
          className="nav-theme-btn"
          onClick={toggleTheme}
          title={isDark ? 'Switch to Light mode' : 'Switch to Dark mode'}
          aria-label={isDark ? 'Switch to Light mode' : 'Switch to Dark mode'}
          aria-pressed={isDark}
        >
          {isDark ? (
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
            </svg>
          ) : (
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          )}
          <span>{isDark ? 'Light' : 'Dark'}</span>
        </button>
      </nav>
    </header>
  );
}
