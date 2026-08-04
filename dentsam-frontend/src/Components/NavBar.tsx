import { useLocation, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import teeth from '../assets/image9.png';
import { useTheme } from '../context/ThemeContext';

interface NavLink {
    text: string;
    target: string;
    isLogout?: boolean;
    isPrimary?: boolean;
}

interface NavConfig {
    links: NavLink[];
}

type NavConfigMap = {
    [key: string]: NavConfig;
}

export default function NavBar() {
    const location = useLocation();
    const navigate = useNavigate();
    const [scrolled, setScrolled] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);

    // Re-check token on every route change so the navbar instantly
    // reflects auth state (login / logout / OAuth callback).
    const [isLoggedIn, setIsLoggedIn] = useState(
        () => !!(localStorage.getItem('token') || sessionStorage.getItem('token'))
    );

    useEffect(() => {
        setIsLoggedIn(!!(localStorage.getItem('token') || sessionStorage.getItem('token')));
    }, [location.pathname]);

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 20);
        window.addEventListener('scroll', onScroll);
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    // Close mobile menu on route change
    useEffect(() => { setMobileOpen(false); }, [location.pathname]);

    const navConfig: NavConfigMap = {
        '/': isLoggedIn
            ? {
                // Logged-in users on the home page: show Dashboard + Logout
                links: [
                    { text: 'Dashboard', target: '/MainFunctions' },
                    { text: 'About Us', target: '/AboutUs' },
                    { text: 'Logout', target: '/', isLogout: true, isPrimary: true }
                ]
              }
            : {
                // Public view
                links: [
                    { text: 'Login', target: '/Login' },
                    { text: 'About Us', target: '/AboutUs', isPrimary: true }
                ]
              },
        '/Register': {
            links: [
                { text: 'Home', target: '/' },
                { text: 'About Us', target: '/AboutUs' }
            ]
        },
        '/Login': {
            links: [
                { text: 'Home', target: '/' },
                { text: 'About Us', target: '/AboutUs' }
            ]
        },
        '/ForgotPassword': {
            links: [
                { text: 'Home', target: '/' },
                { text: 'Login', target: '/Login' }
            ]
        },
        '/AboutUs': {
            links: [
                { text: 'Home', target: '/' },
                { text: 'Login', target: '/Login' }
            ]
        },
        '/MailVerification': {
            links: [
                { text: 'Home', target: '/' },
                { text: 'About Us', target: '/AboutUs' }
            ]
        },
        '/MainFunctions': {
            links: [
                { text: 'Profile', target: '/Profile' },
                { text: 'About Us', target: '/AboutUs' },
                { text: 'Logout', target: '/', isLogout: true, isPrimary: true }
            ]
        },
        '/Profile': {
            links: [
                { text: 'Compare X-Rays', target: '/CompareXrays' },
                { text: 'Dashboard', target: '/MainFunctions' },
                { text: 'Logout', target: '/', isLogout: true, isPrimary: true }
            ]
        },
        '/CompareXrays': {
            links: [
                { text: 'Cost Analyzer', target: '/CostAnalyzer' },
                { text: 'Dashboard', target: '/MainFunctions' },
                { text: 'Logout', target: '/', isLogout: true, isPrimary: true }
            ]
        },
        '/CostAnalyzer': {
            links: [
                { text: 'Dashboard', target: '/MainFunctions' },
                { text: 'Logout', target: '/', isLogout: true, isPrimary: true }
            ]
        },
        '/ImageUpload': {
            links: [
                { text: 'Dashboard', target: '/MainFunctions' },
                { text: 'Logout', target: '/', isLogout: true, isPrimary: true }
            ]
        },
        '/DisplayDetection': {
            links: [
                { text: 'Dashboard', target: '/MainFunctions' },
                { text: 'Logout', target: '/', isLogout: true, isPrimary: true }
            ]
        },
        '/PatientRegister': {
            links: [
                { text: 'Dashboard', target: '/MainFunctions' },
                { text: 'Logout', target: '/', isLogout: true, isPrimary: true }
            ]
        },
        '/ViewPatient': {
            links: [
                { text: 'Dashboard', target: '/MainFunctions' },
                { text: 'Logout', target: '/', isLogout: true, isPrimary: true }
            ]
        },
        '/Feedback': {
            links: [
                { text: 'Dashboard', target: '/MainFunctions' },
                { text: 'Logout', target: '/', isLogout: true, isPrimary: true }
            ]
        },
        '/ViewOldXrays': {
            links: [
                { text: 'Dashboard', target: '/MainFunctions' },
                { text: 'Logout', target: '/', isLogout: true, isPrimary: true }
            ]
        },
        '/MyPatients': {
            links: [
                { text: 'Dashboard', target: '/MainFunctions' },
                { text: 'Logout', target: '/', isLogout: true, isPrimary: true }
            ]
        },
    };

    const currentNav: NavConfig = navConfig[location.pathname] || navConfig['/'];

    const [doctorInitials, setDoctorInitials] = useState('');
    const [doctorName, setDoctorName] = useState('');

    useEffect(() => {
        const getDoctorInfo = (): { initials: string; name: string } => {
            try {
                const token = localStorage.getItem('token') || sessionStorage.getItem('token');
                if (!token) return { initials: '', name: '' };
                const payload = JSON.parse(atob(token.split('.')[1]));
                const name = payload?.name || payload?.firstName || '';
                const initials = name
                    ? name.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase()
                    : 'D';
                return { initials, name };
            } catch {
                return { initials: '', name: '' };
            }
        };
        const info = getDoctorInfo();
        setDoctorInitials(info.initials);
        setDoctorName(info.name);
    }, [location.pathname]);

    const handleNavigation = (link: NavLink): void => {
        if (link.isLogout) {
            localStorage.removeItem('token');
            sessionStorage.removeItem('token');
            sessionStorage.removeItem('dentsam_pending_email');
            setIsLoggedIn(false);
        }
        navigate(link.target);
        setMobileOpen(false);
    };

    const { theme, toggleTheme } = useTheme();
    const isDark = theme === 'dark';

    return (
        <>
            <style>{`
                /* ── Mobile drawer ── */
                .mobile-drawer {
                    position: fixed;
                    top: var(--navbar-h);
                    left: 0; right: 0;
                    background: var(--app-surface-glass);
                    border-bottom: 1px solid var(--app-border);
                    box-shadow: 0 12px 32px rgba(0,0,0,0.14);
                    z-index: 999;
                    padding: 0.75rem 1rem 1rem;
                    display: flex;
                    flex-direction: column;
                    gap: 0.375rem;
                    animation: drawerSlide 0.25s cubic-bezier(0.16,1,0.3,1) both;
                    backdrop-filter: blur(28px);
                    -webkit-backdrop-filter: blur(28px);
                }
                @keyframes drawerSlide {
                    from { opacity: 0; transform: translateY(-12px); }
                    to   { opacity: 1; transform: translateY(0); }
                }
                .mobile-drawer-link {
                    display: flex; align-items: center; justify-content: space-between;
                    padding: 0.7rem 1rem;
                    border-radius: 0.75rem;
                    border: 1px solid transparent;
                    background: transparent;
                    color: var(--app-text-secondary);
                    font-family: 'Inter', sans-serif;
                    font-size: 0.9rem;
                    font-weight: 500;
                    cursor: pointer;
                    text-align: left;
                    transition: all 0.18s ease;
                    width: 100%;
                }
                .mobile-drawer-link:hover, .mobile-drawer-link.active {
                    background: var(--app-surface-2);
                    border-color: var(--app-border);
                    color: var(--app-accent);
                }
                .mobile-drawer-link.primary {
                    background: var(--app-button-bg);
                    color: var(--app-button-text);
                    font-weight: 700;
                }
                .mobile-drawer-link.primary:hover {
                    background: var(--app-button-hover);
                }
                .mobile-drawer-link.logout {
                    color: var(--app-danger);
                }
                .mobile-drawer-link.logout:hover {
                    background: var(--app-danger-bg);
                    border-color: var(--app-danger-border);
                }
                .mobile-drawer-divider {
                    border: none; border-top: 1px solid var(--app-border); margin: 0.25rem 0;
                }
                .mobile-drawer-meta {
                    display: flex; align-items: center; justify-content: space-between;
                    padding: 0.5rem 0.5rem 0;
                }
                .mobile-drawer-theme {
                    display: flex; align-items: center; gap: 0.5rem;
                    font-size: 0.78rem; color: var(--app-muted);
                    font-family: monospace;
                }

                /* ── Hamburger button ── */
                .hamburger-btn {
                    display: none;
                    flex-direction: column;
                    justify-content: center;
                    align-items: center;
                    gap: 4.5px;
                    width: 2.25rem; height: 2.25rem;
                    background: var(--app-surface-2);
                    border: 1px solid var(--app-border);
                    border-radius: 0.5rem;
                    cursor: pointer;
                    padding: 0;
                    margin-left: 0.25rem;
                    transition: all 0.2s ease;
                    flex-shrink: 0;
                }
                .hamburger-btn:hover {
                    border-color: var(--app-accent);
                    background: var(--app-accent-glow);
                }
                .hamburger-bar {
                    width: 16px; height: 1.5px;
                    background: var(--app-text);
                    border-radius: 2px;
                    transition: all 0.25s cubic-bezier(0.16,1,0.3,1);
                    transform-origin: center;
                }
                .hamburger-btn.open .hamburger-bar:nth-child(1) {
                    transform: translateY(6px) rotate(45deg);
                }
                .hamburger-btn.open .hamburger-bar:nth-child(2) {
                    opacity: 0; transform: scaleX(0);
                }
                .hamburger-btn.open .hamburger-bar:nth-child(3) {
                    transform: translateY(-6px) rotate(-45deg);
                }

                @media (max-width: 40rem) {
                    .hamburger-btn { display: flex; }
                    .navbar-links-desktop { display: none !important; }
                    .mobile-controls { display: flex !important; }
                }
                .mobile-controls {
                    display: none;
                    align-items: center;
                    gap: 0.5rem;
                }

                /* Backdrop */
                .mobile-backdrop {
                    position: fixed; inset: 0; top: var(--navbar-h);
                    z-index: 998; background: var(--app-overlay);
                    backdrop-filter: blur(2px);
                    -webkit-backdrop-filter: blur(2px);
                }

                /* Avatar Chip Polish */
                .nav-avatar-chip {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    width: 2.1rem; height: 2.1rem;
                    border-radius: 50%;
                    background: linear-gradient(135deg, var(--app-accent), #7a5cff);
                    color: white;
                    font-family: 'Inter', sans-serif;
                    font-size: 0.85rem; font-weight: 800;
                    box-shadow: 0 0 0 2px var(--app-surface), 0 0 0 4px var(--app-accent-glow);
                    position: relative;
                }
                .nav-avatar-chip::after {
                    content: '';
                    position: absolute;
                    bottom: 0; right: 0;
                    width: 8px; height: 8px;
                    background: #10b981;
                    border-radius: 50%;
                    border: 2px solid var(--app-surface);
                }

                /* Tooth logo: white in dark mode */
                .navbar-logo img {
                    transition: filter 0.3s ease;
                }
                [data-theme='dark'] .navbar-logo img {
                    filter: invert(1) brightness(2);
                }
            `}</style>

            <nav className={`modern-navbar${scrolled ? ' scrolled' : ''}`}>
                <div className="navbar-container">

                    <div className="navbar-logo" onClick={() => navigate('/') }>
                        <img src={teeth} alt="Dentsam logo" />
                        <span className="logo-text">Dent<span>SAM</span></span>
                        {location.pathname !== '/' && (
                            <span className="route-pill">
                                {location.pathname.replace('/', '')}
                            </span>
                        )}
                    </div>

                    {/* Desktop links */}
                    <div className="navbar-links navbar-links-desktop" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        {currentNav.links.map((link: NavLink, index: number) => (
                            <button
                                key={index}
                                className={[
                                    'nav-link-btn',
                                    link.isPrimary && !link.isLogout ? 'primary' : '',
                                    link.isLogout ? 'logout' : '',
                                    // Active if pathname exactly matches or starts with target (for nested routes)
                                    (!link.isLogout && (location.pathname === link.target || (link.target !== '/' && location.pathname.startsWith(link.target)))) ? 'active' : ''
                                ].filter(Boolean).join(' ')}
                                onClick={() => handleNavigation(link)}
                            >
                                {link.isLogout ? '⏻ ' : ''}
                                {link.text}
                            </button>
                        ))}
                        {doctorInitials && (
                            <div className="nav-avatar-chip" title={doctorName ? `Dr. ${doctorName}` : 'Doctor Profile'}>
                                {doctorInitials}
                            </div>
                        )}
                        <button className="theme-toggle-btn" onClick={toggleTheme} aria-label="Toggle theme">
                            {theme === 'light' ? '🌙' : '☀️'}
                        </button>
                    </div>

                    {/* Mobile: theme + hamburger */}
                    <div className="mobile-controls">
                        <button className="theme-toggle-btn" onClick={toggleTheme} aria-label="Toggle theme">
                            {theme === 'light' ? '🌙' : '☀️'}
                        </button>
                        <button
                            className={`hamburger-btn${mobileOpen ? ' open' : ''}`}
                            onClick={() => setMobileOpen(v => !v)}
                            aria-label="Toggle navigation menu"
                            aria-expanded={mobileOpen}
                        >
                            <span className="hamburger-bar" />
                            <span className="hamburger-bar" />
                            <span className="hamburger-bar" />
                        </button>
                    </div>

                </div>
            </nav>

            {/* Mobile Drawer */}
            {mobileOpen && (
                <>
                    <div className="mobile-backdrop" onClick={() => setMobileOpen(false)} />
                    <div className="mobile-drawer" role="menu">
                        {currentNav.links.map((link: NavLink, index: number) => (
                            <button
                                key={index}
                                className={[
                                    'mobile-drawer-link',
                                    link.isPrimary && !link.isLogout ? 'primary' : '',
                                    link.isLogout ? 'logout' : '',
                                    location.pathname === link.target ? 'active' : ''
                                ].filter(Boolean).join(' ')}
                                onClick={() => handleNavigation(link)}
                                role="menuitem"
                            >
                                <span>{link.isLogout ? '⏻ ' : ''}{link.text}</span>
                                <span style={{ fontSize: '0.8rem', opacity: 0.5 }}>→</span>
                            </button>
                        ))}
                        <hr className="mobile-drawer-divider" />
                        <div className="mobile-drawer-meta">
                            <div className="mobile-drawer-theme">
                                {isDark ? '☀️ Light mode' : '🌙 Dark mode'}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                {doctorInitials && (
                                    <div className="nav-avatar-chip" title="Doctor Profile">{doctorInitials}</div>
                                )}
                                <button className="theme-toggle-btn" onClick={toggleTheme} aria-label="Toggle theme">
                                    {theme === 'light' ? '🌙' : '☀️'}
                                </button>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </>
    );
}