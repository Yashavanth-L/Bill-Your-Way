import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChefHat, Utensils, LayoutDashboard, Sparkles, Volume2, VolumeX, Palette, Clock, Lock, Sliders, Eye, Accessibility, HelpCircle, X, Check, Vibrate, Bell } from 'lucide-react';
import { sound } from '../utils/sound';
import { useOrders, useCurrency, useServiceRequests } from '../hooks/useStore';

export default function Navbar() {
  const location = useLocation();
  const { orders } = useOrders();
  const { currency, setCurrency } = useCurrency();
  const { requests } = useServiceRequests();
  const [muted, setMuted] = useState(sound.isMuted());
  const [haptics, setHaptics] = useState(sound.isHapticsEnabled());
  const [theme, setTheme] = useState(() => localStorage.getItem('aura_theme') || 'monochrome');
  const [showThemePicker, setShowThemePicker] = useState(false);
  const [showA11yModal, setShowA11yModal] = useState(false);
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
  const [fontSize, setFontSize] = useState(() => localStorage.getItem('aura_font_size') || 'normal');
  const [highContrast, setHighContrast] = useState(() => localStorage.getItem('aura_contrast') === 'high');
  const [reducedMotion, setReducedMotion] = useState(() => localStorage.getItem('aura_reduced_motion') === 'true');
  const [timeStr, setTimeStr] = useState('');

  const activeOrdersCount = orders.filter(o => o.status !== 'delivered' && !o.paid).length;
  const pendingServiceCount = requests.filter(r => r.status === 'pending').length;
  const isCustomerPage = location.pathname.startsWith('/user');
  const isKitchenPage = location.pathname === '/kitchen';
  const isAdminPage = location.pathname.startsWith('/admin');

  // Theme Sync
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('aura_theme', theme);
  }, [theme]);

  // Accessibility Attributes Sync
  useEffect(() => {
    if (fontSize === 'normal') {
      document.documentElement.removeAttribute('data-font-size');
    } else {
      document.documentElement.setAttribute('data-font-size', fontSize);
    }
    localStorage.setItem('aura_font_size', fontSize);
  }, [fontSize]);

  useEffect(() => {
    if (highContrast) {
      document.documentElement.setAttribute('data-contrast', 'high');
      localStorage.setItem('aura_contrast', 'high');
    } else {
      document.documentElement.removeAttribute('data-contrast');
      localStorage.setItem('aura_contrast', 'normal');
    }
  }, [highContrast]);

  useEffect(() => {
    if (reducedMotion) {
      document.documentElement.setAttribute('data-reduced-motion', 'true');
      localStorage.setItem('aura_reduced_motion', 'true');
    } else {
      document.documentElement.removeAttribute('data-reduced-motion');
      localStorage.setItem('aura_reduced_motion', 'false');
    }
  }, [reducedMotion]);

  // Live Clock
  useEffect(() => {
    const updateTime = () => {
      const d = new Date();
      setTimeStr(d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Global Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Don't trigger when user is typing in an input or textarea
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) {
        if (e.key === 'Escape') {
          e.target.blur();
        }
        return;
      }

      if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        e.preventDefault();
        setShowShortcutsModal(prev => !prev);
        sound.playTap();
      } else if (e.key === 'Escape') {
        setShowShortcutsModal(false);
        setShowA11yModal(false);
        setShowThemePicker(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const toggleSound = () => {
    const isMuted = sound.toggleMute();
    setMuted(isMuted);
    if (!isMuted) sound.playTap();
  };

  const toggleHaptics = () => {
    const enabled = sound.toggleHaptics();
    setHaptics(enabled);
    sound.playTap();
  };

  const themes = [
    { id: 'monochrome', name: 'Monochrome Dark', color: '#ffffff' },
    { id: 'monochrome-light', name: 'Monochrome Light', color: '#18181b' },
    { id: 'cosmic', name: 'Cosmic Dark', color: '#8b5cf6' },
    { id: 'emerald', name: 'Emerald Luxe', color: '#10b981' },
    { id: 'gold', name: 'Midnight Gold', color: '#f59e0b' },
    { id: 'light', name: 'Clean Light', color: '#7c3aed' },
  ];

  return (
    <div className="container main-navbar">
      <div className="glass" style={{ padding: '0.75rem 1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
        
        {/* Brand Logo */}
        <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.65rem' }} onClick={() => sound.playTap()} aria-label="Aura Dining Home">
          <div className="brand-logo-icon" style={{ background: 'linear-gradient(135deg, var(--primary), var(--secondary))', padding: '0.45rem', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 15px var(--primary-glow)' }}>
            <Sparkles size={20} color={theme === 'monochrome' ? '#090a0c' : 'white'} />
          </div>
          <div>
            <h1 style={{ fontSize: '1.25rem', margin: 0, lineHeight: 1.1 }} className="text-gradient">Aura Dining</h1>
            <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.05em' }}>
              {isCustomerPage ? 'GUEST PORTAL' : isKitchenPage ? 'KITCHEN SYSTEM' : isAdminPage ? 'ADMIN CENTER' : 'SMART SUITE'}
            </span>
          </div>
        </Link>

        {/* Portal Navigation Links - Dynamically Scope Based on User Role */}
        <nav aria-label="Primary Navigation" style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
          {/* Landing / Gateway Link */}
          {!isCustomerPage && (
            <Link 
              to="/" 
              onClick={() => sound.playTap()}
              className={`btn ${location.pathname === '/' ? 'btn-primary' : 'btn-secondary'} touch-target`}
              style={{ padding: '0.45rem 0.85rem', fontSize: '0.85rem' }}
            >
              <span>Home</span>
            </Link>
          )}

          {/* Show Admin link ONLY when on Admin portal or landing page */}
          {!isCustomerPage && !isKitchenPage && (
            <Link 
              to="/admin" 
              onClick={() => sound.playTap()}
              className={`btn ${location.pathname.startsWith('/admin') ? 'btn-primary' : 'btn-secondary'} touch-target`}
              style={{ padding: '0.45rem 0.85rem', fontSize: '0.85rem' }}
            >
              <Lock size={14} />
              <span>Admin</span>
            </Link>
          )}

          {/* Customer Link */}
          {isCustomerPage && (
            <div className="badge badge-preparing customer-dining-badge" style={{ padding: '0.45rem 0.85rem', fontSize: '0.8rem' }}>
              <Utensils size={13} /> <span>Guest Dining</span>
            </div>
          )}

          {/* Kitchen Display Link (Visible on Kitchen & Staff views) */}
          {(isKitchenPage || isAdminPage || location.pathname === '/') && (
            <Link 
              to="/kitchen" 
              onClick={() => sound.playTap()}
              className={`btn ${location.pathname === '/kitchen' ? 'btn-primary' : 'btn-secondary'} touch-target`}
              style={{ padding: '0.45rem 0.85rem', fontSize: '0.85rem', position: 'relative' }}
              aria-label={`Kitchen display, ${activeOrdersCount} pending orders`}
            >
              <ChefHat size={15} />
              <span>Kitchen</span>
              {activeOrdersCount > 0 && (
                <span style={{ 
                  position: 'absolute', 
                  top: '-4px', 
                  right: '-4px', 
                  background: 'var(--danger)', 
                  color: 'white', 
                  borderRadius: '9999px', 
                  width: '18px', 
                  height: '18px', 
                  fontSize: '0.7rem', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  fontWeight: 'bold'
                }}>
                  {activeOrdersCount}
                </span>
              )}
            </Link>
          )}

          {/* Live Table Service / Waiter Call Badge for Staff/Admin */}
          {!isCustomerPage && pendingServiceCount > 0 && (
            <Link
              to="/kitchen"
              onClick={() => sound.playTap()}
              className="badge touch-target"
              style={{
                background: 'rgba(234, 179, 8, 0.2)',
                border: '1px solid var(--warning)',
                color: 'var(--warning)',
                padding: '0.45rem 0.75rem',
                fontSize: '0.8rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                textDecoration: 'none'
              }}
              title={`${pendingServiceCount} active waiter service calls from tables`}
            >
              <Bell size={14} className="animate-bell-ring" />
              <span>{pendingServiceCount} Waiter {pendingServiceCount === 1 ? 'Call' : 'Calls'}</span>
            </Link>
          )}
        </nav>

        {/* Control Tools (Clock, Sound, Accessibility, Theme) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          {/* System Clock */}
          <div className="navbar-clock" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: 'var(--text-muted)', fontSize: '0.8rem', fontWeight: 600, background: 'rgba(0,0,0,0.2)', padding: '0.35rem 0.65rem', borderRadius: '9999px' }} title="Current local time">
            <Clock size={13} color="var(--accent)" />
            <span>{timeStr}</span>
          </div>

          {/* Currency Switcher Toggle - Admin Only */}
          {isAdminPage && (
            <div style={{ display: 'flex', gap: '2px', background: 'rgba(0,0,0,0.25)', padding: '3px', borderRadius: '10px', border: '1px solid var(--border)' }}>
              <button
                onClick={() => { setCurrency('₹'); sound.playTap(); }}
                style={{
                  padding: '0.25rem 0.6rem',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  borderRadius: '7px',
                  border: 'none',
                  background: currency === '₹' ? 'linear-gradient(135deg, var(--primary), var(--secondary))' : 'transparent',
                  color: currency === '₹' ? '#fff' : 'var(--text-muted)',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
                title="Switch to Indian Rupee (₹)"
                aria-label="Switch to Indian Rupee"
              >
                ₹ INR
              </button>
              <button
                onClick={() => { setCurrency('$'); sound.playTap(); }}
                style={{
                  padding: '0.25rem 0.6rem',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  borderRadius: '7px',
                  border: 'none',
                  background: currency === '$' ? 'linear-gradient(135deg, var(--primary), var(--secondary))' : 'transparent',
                  color: currency === '$' ? '#fff' : 'var(--text-muted)',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
                title="Switch to US Dollar ($)"
                aria-label="Switch to US Dollar"
              >
                $ USD
              </button>
            </div>
          )}

          {/* Sound Toggle Button */}
          <button 
            onClick={toggleSound}
            className="btn btn-secondary btn-icon"
            title={muted ? "Unmute Audio Effects" : "Mute Audio Effects"}
            aria-label={muted ? "Unmute Audio Effects" : "Mute Audio Effects"}
            style={{ color: muted ? 'var(--text-muted)' : 'var(--accent)' }}
          >
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>

          {/* Accessibility Suite Button */}
          <div style={{ position: 'relative' }}>
            <button 
              onClick={() => { setShowA11yModal(!showA11yModal); setShowThemePicker(false); sound.playTap(); }}
              className="btn btn-secondary btn-icon"
              title="Accessibility & Display Settings"
              aria-label="Accessibility & Display Settings"
              aria-expanded={showA11yModal}
              style={{ color: (highContrast || fontSize !== 'normal' || reducedMotion) ? 'var(--accent)' : 'inherit' }}
            >
              <Accessibility size={18} />
            </button>

            {showA11yModal && (
              <div className="glass" style={{ 
                position: 'absolute', 
                right: 0, 
                top: 'calc(100% + 0.5rem)', 
                width: '280px', 
                padding: '1.25rem', 
                zIndex: 300, 
                display: 'flex', 
                flexDirection: 'column', 
                gap: '1rem',
                boxShadow: '0 15px 45px rgba(0,0,0,0.6)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.5rem' }}>
                  <div style={{ fontWeight: 800, fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <Eye size={16} color="var(--primary)" /> Accessibility
                  </div>
                  <button 
                    onClick={() => setShowA11yModal(false)}
                    style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
                    aria-label="Close accessibility settings"
                  >
                    <X size={16} />
                  </button>
                </div>

                {/* Font Size Scaling */}
                <div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                    TEXT SIZE SCALING
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.35rem' }}>
                    {[
                      { id: 'normal', label: '100%' },
                      { id: 'large', label: '112%' },
                      { id: 'xl', label: '125%' }
                    ].map(f => (
                      <button
                        key={f.id}
                        onClick={() => { setFontSize(f.id); sound.playTap(); }}
                        className={`btn ${fontSize === f.id ? 'btn-primary' : 'btn-secondary'}`}
                        style={{ padding: '0.35rem 0.5rem', fontSize: '0.78rem' }}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* High Contrast Toggle */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>High Contrast</span>
                  <button
                    onClick={() => { setHighContrast(!highContrast); sound.playTap(); }}
                    className={`btn ${highContrast ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ padding: '0.3rem 0.75rem', fontSize: '0.78rem' }}
                    aria-pressed={highContrast}
                  >
                    {highContrast ? 'ON' : 'OFF'}
                  </button>
                </div>

                {/* Reduced Motion Toggle */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Reduce Motion</span>
                  <button
                    onClick={() => { setReducedMotion(!reducedMotion); sound.playTap(); }}
                    className={`btn ${reducedMotion ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ padding: '0.3rem 0.75rem', fontSize: '0.78rem' }}
                    aria-pressed={reducedMotion}
                  >
                    {reducedMotion ? 'ON' : 'OFF'}
                  </button>
                </div>

                {/* Haptic Feedback Toggle */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Haptic Vibration</span>
                  <button
                    onClick={toggleHaptics}
                    className={`btn ${haptics ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ padding: '0.3rem 0.75rem', fontSize: '0.78rem' }}
                    aria-pressed={haptics}
                  >
                    {haptics ? 'ON' : 'OFF'}
                  </button>
                </div>

                {/* Keyboard Shortcuts Button */}
                <button
                  onClick={() => { setShowShortcutsModal(true); setShowA11yModal(false); sound.playTap(); }}
                  className="btn btn-secondary"
                  style={{ width: '100%', fontSize: '0.8rem', padding: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}
                >
                  <HelpCircle size={14} /> Keyboard Shortcuts (?)
                </button>
              </div>
            )}
          </div>

          {/* Theme Switcher Button */}
          <div style={{ position: 'relative' }}>
            <button 
              onClick={() => { setShowThemePicker(!showThemePicker); setShowA11yModal(false); sound.playTap(); }}
              className="btn btn-secondary btn-icon"
              title="Change Color Theme"
              aria-label="Change Color Theme"
              aria-expanded={showThemePicker}
            >
              <Palette size={18} color="var(--primary)" />
            </button>

            {showThemePicker && (
              <div className="glass" style={{ 
                position: 'absolute', 
                right: 0, 
                top: 'calc(100% + 0.5rem)', 
                width: '180px', 
                padding: '0.5rem', 
                zIndex: 300, 
                display: 'flex', 
                flexDirection: 'column', 
                gap: '0.35rem' 
              }}>
                {themes.map(t => (
                  <button
                    key={t.id}
                    onClick={() => {
                      setTheme(t.id);
                      setShowThemePicker(false);
                      sound.playTap();
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.6rem',
                      padding: '0.5rem 0.75rem',
                      borderRadius: '8px',
                      border: 'none',
                      background: theme === t.id ? 'rgba(255,255,255,0.12)' : 'transparent',
                      color: 'var(--text-main)',
                      fontWeight: theme === t.id ? 700 : 500,
                      cursor: 'pointer',
                      textAlign: 'left',
                      fontSize: '0.85rem'
                    }}
                  >
                    <span style={{ width: '12px', height: '12px', borderRadius: '50%', background: t.color }} />
                    {t.name}
                  </button>
                ))}
              </div>
            )}
          </div>

        </div>

      </div>

      {/* Keyboard Shortcuts Dialog Modal */}
      {showShortcutsModal && (
        <div className="drawer-backdrop" style={{ justifyContent: 'center', alignItems: 'center' }} onClick={() => setShowShortcutsModal(false)}>
          <div 
            className="glass" 
            style={{ maxWidth: '440px', width: '90%', padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.25rem', position: 'relative' }} 
            onClick={e => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="shortcuts-dialog-title"
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 id="shortcuts-dialog-title" style={{ fontSize: '1.35rem', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <HelpCircle size={20} color="var(--primary)" /> Keyboard Shortcuts
              </h3>
              <button 
                onClick={() => setShowShortcutsModal(false)}
                className="btn btn-secondary btn-icon"
                aria-label="Close shortcuts modal"
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0', borderBottom: '1px solid var(--glass-border)' }}>
                <span style={{ fontSize: '0.9rem' }}>Focus Food Search</span>
                <kbd className="kbd-shortcut">/</kbd>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0', borderBottom: '1px solid var(--glass-border)' }}>
                <span style={{ fontSize: '0.9rem' }}>Open / Close Cart Drawer</span>
                <kbd className="kbd-shortcut">C</kbd>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0', borderBottom: '1px solid var(--glass-border)' }}>
                <span style={{ fontSize: '0.9rem' }}>Close Modals & Drawers</span>
                <kbd className="kbd-shortcut">Escape</kbd>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0', borderBottom: '1px solid var(--glass-border)' }}>
                <span style={{ fontSize: '0.9rem' }}>This Shortcuts Help Modal</span>
                <kbd className="kbd-shortcut">?</kbd>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0' }}>
                <span style={{ fontSize: '0.9rem' }}>Skip to Main Content</span>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Press <kbd className="kbd-shortcut">Tab</kbd> on load</span>
              </div>
            </div>

            <button 
              onClick={() => setShowShortcutsModal(false)}
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '0.5rem' }}
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

