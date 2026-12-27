import { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { 
  Plus, 
  Building2, 
  Utensils, 
  ChefHat, 
  LayoutDashboard, 
  QrCode, 
  ExternalLink, 
  Copy, 
  Check, 
  Edit3, 
  Trash2, 
  Search, 
  Sparkles, 
  Smartphone, 
  Layers, 
  MapPin, 
  Phone, 
  X, 
  CheckCircle2, 
  Power, 
  Printer, 
  Database, 
  ShieldAlert, 
  Lock, 
  ShieldCheck, 
  Key
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useRestaurants } from '../hooks/useTenantStore';
import { 
  getFirebaseConfig, 
  saveCustomFirebaseConfig, 
  isFirebaseConfigured,
  loginSuperAdminWithGoogle,
  logoutSuperAdmin,
  subscribeSuperAdminAuth
} from '../services/firebase';
import { sound } from '../utils/sound';
import { showToast } from '../utils/toast';

export default function MainPortal() {
  const { 
    restaurants, 
    addRestaurant, 
    updateRestaurant, 
    deleteRestaurant, 
    toggleRestaurantStatus 
  } = useRestaurants();

  // Super-Admin Security Authentication (Firebase Auth + Fallback Passcode)
  const [currentUser, setCurrentUser] = useState(null);
  const [isFirebaseAuthed, setIsFirebaseAuthed] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [showPinFallback, setShowPinFallback] = useState(false);
  const [pinError, setPinError] = useState(false);
  const [sessionAuthed, setSessionAuthed] = useState(() => sessionStorage.getItem('aura_platform_auth') === 'true');

  const isAuthenticated = isFirebaseAuthed || sessionAuthed;

  // Realtime subscription to Firebase Auth state
  useEffect(() => {
    const unsubscribe = subscribeSuperAdminAuth((user, isAuthorized) => {
      setCurrentUser(user);
      setIsFirebaseAuthed(isAuthorized);
      if (isAuthorized) {
        sessionStorage.setItem('aura_platform_auth', 'true');
        setAuthError('');
      }
    });
    return () => unsubscribe();
  }, []);

  // Google Sign-In Handler
  const handleGoogleLogin = async () => {
    try {
      setIsAuthLoading(true);
      setAuthError('');
      sound.playTap();
      const user = await loginSuperAdminWithGoogle();
      setCurrentUser(user);
      setIsFirebaseAuthed(true);
      sessionStorage.setItem('aura_platform_auth', 'true');
      sound.playComplete();
      showToast(`Welcome Owner (${user.email})!`, 'success');
    } catch (err) {
      console.error('Super-Admin Auth Error:', err);
      sound.playKitchenAlert();
      setAuthError(err.message || 'Authentication failed');
      showToast(err.message || 'Authentication failed', 'error');
    } finally {
      setIsAuthLoading(false);
    }
  };

  // Emergency / Offline Passcode Fallback
  const handlePinSubmit = (e) => {
    e.preventDefault();
    const storedPin = localStorage.getItem('aura_master_pin') || '8055';
    if (pinInput === storedPin) {
      sessionStorage.setItem('aura_platform_auth', 'true');
      setSessionAuthed(true);
      setPinError(false);
      sound.playComplete();
      showToast('Master Platform Hub Unlocked via Passcode', 'success');
    } else {
      setPinError(true);
      sound.playKitchenAlert();
      showToast('Incorrect Master Passcode', 'error');
    }
  };

  const handleLockPortal = async () => {
    sessionStorage.removeItem('aura_platform_auth');
    setSessionAuthed(false);
    setIsFirebaseAuthed(false);
    setCurrentUser(null);
    setPinInput('');
    sound.playTap();
    try {
      await logoutSuperAdmin();
    } catch {
      // ignore
    }
    showToast('Platform Hub Locked & Signed Out', 'info');
  };

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'inactive'

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingRestaurant, setEditingRestaurant] = useState(null);
  const [qrModalRestaurant, setQrModalRestaurant] = useState(null);
  const [isCloudConfigModalOpen, setIsCloudConfigModalOpen] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState(null);
  const [isCloudConnected, setIsCloudConnected] = useState(() => isFirebaseConfigured());

  // Close modals on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsAddModalOpen(false);
        setQrModalRestaurant(null);
        setIsCloudConfigModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Cloud Config Form
  const [cloudConfigForm, setCloudConfigForm] = useState(getFirebaseConfig);

  // Form State for Add / Edit
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    tagline: '',
    cuisine: 'Multi-Cuisine',
    phone: '',
    email: '',
    address: '',
    currency: '₹',
    taxRate: '5.0',
    tableCount: '0',
    upiId: '',
    logoUrl: ''
  });

  // Safe restaurants array
  const safeRestaurants = useMemo(() => Array.isArray(restaurants) ? restaurants : [], [restaurants]);

  // Filtered restaurants
  const filteredRestaurants = useMemo(() => {
    return safeRestaurants.filter(r => {
      if (!r) return false;
      const matchesSearch = 
        (r.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (r.cuisine || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (r.slug || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (r.address || '').toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = 
        statusFilter === 'all' ||
        (statusFilter === 'active' && r.isActive) ||
        (statusFilter === 'inactive' && !r.isActive);

      return matchesSearch && matchesStatus;
    });
  }, [safeRestaurants, searchTerm, statusFilter]);

  // Helper to accurately resolve live table count for any tenant
  const getRestaurantTableCount = (r) => {
    if (!r) return 0;
    try {
      const raw = localStorage.getItem(`tenant_${r.slug}_tables`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.length;
      }
    } catch {
      // ignore
    }
    return r.tableCount !== undefined && r.tableCount !== null ? Number(r.tableCount) : 0;
  };

  // Aggregate Platform Stats
  const totalRestaurants = safeRestaurants.length;
  const activeRestaurants = safeRestaurants.filter(r => r.isActive).length;
  const totalTables = safeRestaurants.reduce((sum, r) => sum + getRestaurantTableCount(r), 0);

  // Handle open Add Modal
  const handleOpenAddModal = () => {
    sound.playTap();
    setFormData({
      name: '',
      slug: '',
      tagline: '',
      cuisine: 'Multi-Cuisine',
      phone: '',
      email: '',
      address: '',
      currency: '₹',
      taxRate: '5.0',
      tableCount: '0',
      upiId: '',
      logoUrl: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=400&q=80'
    });
    setEditingRestaurant(null);
    setIsAddModalOpen(true);
  };

  // Handle open Edit Modal
  const handleOpenEditModal = (restaurant) => {
    sound.playTap();
    setEditingRestaurant(restaurant);
    setFormData({
      name: restaurant.name || '',
      slug: restaurant.slug || '',
      tagline: restaurant.tagline || '',
      cuisine: restaurant.cuisine || 'Multi-Cuisine',
      phone: restaurant.phone || '',
      email: restaurant.email || '',
      address: restaurant.address || '',
      currency: restaurant.currency || '₹',
      taxRate: String(restaurant.taxRate ?? '5.0'),
      tableCount: String(restaurant.tableCount || '6'),
      upiId: restaurant.paymentDetails?.upiId || '',
      logoUrl: restaurant.logoUrl || ''
    });
    setIsAddModalOpen(true);
  };

  // Handle Name change to auto-suggest slug
  const handleNameChange = (e) => {
    const val = e.target.value;
    if (!editingRestaurant) {
      const generatedSlug = val.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
      setFormData(prev => ({
        ...prev,
        name: val,
        slug: generatedSlug,
        upiId: generatedSlug ? `${generatedSlug}@upi` : ''
      }));
    } else {
      setFormData(prev => ({ ...prev, name: val }));
    }
  };

  // Handle Save (Add or Update)
  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      showToast('Please enter a restaurant name', 'error');
      return;
    }
    if (!formData.slug.trim()) {
      showToast('Please specify a valid slug / URL handle', 'error');
      return;
    }

    if (editingRestaurant) {
      updateRestaurant(editingRestaurant.slug, {
        name: formData.name,
        tagline: formData.tagline,
        cuisine: formData.cuisine,
        phone: formData.phone,
        email: formData.email,
        address: formData.address,
        currency: formData.currency,
        taxRate: parseFloat(formData.taxRate) || 0,
        tableCount: parseInt(formData.tableCount, 10) || 6,
        logoUrl: formData.logoUrl,
        paymentDetails: {
          name: formData.name,
          upiId: formData.upiId,
          paymentUrl: `upi://pay?pa=${formData.upiId}&pn=${encodeURIComponent(formData.name)}`
        }
      });
      showToast(`Updated "${formData.name}" successfully!`, 'success');
    } else {
      // Check if slug already exists
      if (restaurants.some(r => r.slug === formData.slug)) {
        showToast('A restaurant with this URL slug already exists. Please choose a unique slug.', 'error');
        return;
      }
      addRestaurant(formData);
      showToast(`Registered "${formData.name}" successfully!`, 'success');
    }

    sound.playComplete();
    setIsAddModalOpen(false);
  };

  // Handle Delete
  const handleDelete = (slug, name) => {
    if (window.confirm(`Are you sure you want to delete "${name}"? All its menus, tables, and orders will be removed.`)) {
      deleteRestaurant(slug);
      showToast(`Deleted ${name}`, 'info');
      sound.playTap();
    }
  };

  // Handle Copy URL
  const handleCopyUrl = (url, slug) => {
    sound.playTap();
    navigator.clipboard.writeText(url);
    setCopiedSlug(slug);
    showToast('Direct URL copied to clipboard!', 'success');
    setTimeout(() => setCopiedSlug(null), 2000);
  };

  const originUrl = window.location.origin + window.location.pathname;

  // IF NOT AUTHENTICATED: RENDER MASTER PASSCODE & GOOGLE AUTH LOCK SCREEN
  if (!isAuthenticated) {
    return (
      <div className="container animate-fade-in" style={{ maxWidth: '460px', margin: '4rem auto', textAlign: 'center', padding: '0 1rem' }}>
        <div className="glass responsive-lock-card" style={{ borderRadius: '24px', position: 'relative', overflow: 'hidden', boxShadow: '0 20px 60px rgba(0,0,0,0.18)', margin: '0 auto' }}>
          
          <div className="portal-lock-icon-wrap" style={{
            width: '64px',
            height: '64px',
            borderRadius: '20px',
            background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1.5rem',
            boxShadow: '0 8px 25px var(--primary-glow)'
          }}>
            <ShieldCheck size={32} color="white" />
          </div>

          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            padding: '0.25rem 0.75rem',
            borderRadius: '9999px',
            background: 'rgba(255, 107, 0, 0.15)',
            border: '1px solid var(--glass-border)',
            fontSize: '0.75rem',
            fontWeight: 800,
            color: 'var(--primary)',
            marginBottom: '0.75rem',
            letterSpacing: '0.05em'
          }}>
            <Lock size={13} /> SUPER-ADMIN RESTRICTED
          </div>

          <h2 style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>Platform Owner Hub</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.75rem', lineHeight: 1.5 }}>
            Access is strictly restricted to the platform owner. Sign in with your verified Google account to manage restaurants, cloud databases, and tenant billing.
          </p>

          {/* Authentication Error Alert */}
          {authError && (
            <div style={{
              background: 'rgba(239, 68, 68, 0.15)',
              border: '1px solid var(--danger)',
              borderRadius: '12px',
              padding: '0.75rem 1rem',
              color: 'var(--danger)',
              fontSize: '0.84rem',
              textAlign: 'left',
              marginBottom: '1.5rem',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.6rem'
            }}>
              <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong>Access Blocked</strong>
                <div style={{ marginTop: '2px', fontSize: '0.8rem', opacity: 0.9 }}>{authError}</div>
              </div>
            </div>
          )}

          {/* Primary: Google Sign-in for Platform Owner */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={isAuthLoading}
            className="btn touch-target"
            style={{
              width: '100%',
              padding: '0.9rem 1.25rem',
              fontSize: '0.95rem',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.75rem',
              borderRadius: '14px',
              background: 'white',
              color: '#1f2937',
              border: '1px solid #e5e7eb',
              boxShadow: '0 4px 15px rgba(0,0,0,0.15)',
              cursor: isAuthLoading ? 'wait' : 'pointer',
              transition: 'transform 0.15s ease'
            }}
          >
            {isAuthLoading ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span className="spinner" style={{ width: '18px', height: '18px', border: '2px solid #ccc', borderTopColor: '#000', borderRadius: '50%', display: 'inline-block', animation: 'spin 0.8s linear infinite' }} />
                <span>Verifying Owner Identity...</span>
              </div>
            ) : (
              <>
                <svg width="20" height="20" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
                <span>Continue with Google</span>
              </>
            )}
          </button>

          <div style={{ marginTop: '0.85rem', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            Authorized Super-Admin: <strong style={{ color: 'var(--text-main)' }}>yashvanthyuvi8055@gmail.com</strong>
          </div>

          {/* Toggle for Emergency Offline Passcode */}
          <div style={{ marginTop: '1.75rem', paddingTop: '1.25rem', borderTop: '1px solid var(--glass-border)' }}>
            <button
              type="button"
              onClick={() => setShowPinFallback(prev => !prev)}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
                fontSize: '0.78rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                textDecoration: 'underline'
              }}
            >
              <Key size={13} /> {showPinFallback ? 'Hide Emergency Passcode' : 'Use Offline Emergency Passcode'}
            </button>

            {showPinFallback && (
              <form onSubmit={handlePinSubmit} style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div style={{ position: 'relative' }}>
                  <Lock size={16} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="password"
                    maxLength={10}
                    autoComplete="current-password"
                    className={`input-field ${pinError ? 'input-error' : ''}`}
                    placeholder="Enter Master Passcode"
                    value={pinInput}
                    onChange={(e) => { setPinInput(e.target.value); setPinError(false); }}
                    style={{
                      paddingLeft: '2.5rem',
                      fontSize: '1rem',
                      textAlign: 'center'
                    }}
                  />
                </div>

                {pinError && (
                  <div style={{ color: 'var(--danger)', fontSize: '0.8rem', fontWeight: 600 }}>
                    Incorrect master security passcode.
                  </div>
                )}

                <button
                  type="submit"
                  className="btn btn-secondary touch-target"
                  style={{
                    padding: '0.7rem',
                    fontSize: '0.88rem',
                    fontWeight: 700,
                    borderRadius: '12px'
                  }}
                >
                  Unlock with Passcode
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container animate-fade-in" style={{ paddingBottom: '5rem' }}>
      
      {/* Platform Hero Banner */}
      <div className="responsive-card-pad" style={{
        marginTop: '0.5rem',
        marginBottom: '1.75rem',
        background: 'linear-gradient(135deg, var(--surface-subtle), var(--bg-card))',
        border: '1px solid var(--glass-border-hover)',
        borderRadius: '22px',
        position: 'relative',
        overflow: 'hidden'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1.5rem' }}>
          <div style={{ maxWidth: '680px' }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.35rem 1rem',
              borderRadius: '9999px',
              background: 'var(--primary-glow)',
              border: '1px solid var(--glass-border-hover)',
              marginBottom: '1rem',
              fontSize: '0.82rem',
              fontWeight: 700,
              color: 'var(--primary)'
            }}>
              <Sparkles size={15} /> MULTI-TENANT RESTAURANT PLATFORM
            </div>

            <h1 style={{ fontSize: '2.8rem', lineHeight: 1.15, marginBottom: '0.75rem' }}>
              Central Restaurant <span className="text-gradient">Management Hub</span>
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '1.05rem', lineHeight: 1.6 }}>
              Deploy, configure, and operate independent digital dining portals for each restaurant. Each establishment receives its own isolated menus, table QR codes, POS billing, and real-time Kitchen Display System (KDS).
            </p>

            {/* Authenticated Owner Badge */}
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.45rem',
              marginTop: '0.85rem',
              padding: '0.4rem 0.85rem',
              borderRadius: '12px',
              background: 'rgba(34, 197, 94, 0.12)',
              border: '1px solid rgba(34, 197, 94, 0.3)',
              fontSize: '0.78rem',
              color: 'var(--success)',
              maxWidth: '100%',
              wordBreak: 'break-word'
            }}>
              <ShieldCheck size={15} style={{ flexShrink: 0 }} />
              <span>Owner: <strong>{currentUser?.email || 'yashvanthyuvi8055@gmail.com'}</strong></span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center', width: '100%' }}>
            <button
              onClick={handleLockPortal}
              className="btn btn-secondary touch-target"
              style={{
                padding: '0.7rem 1rem',
                fontSize: '0.88rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                borderRadius: '14px',
                flex: '1 1 auto'
              }}
              title="Lock & Sign Out of Super-Admin Platform Hub"
            >
              <Lock size={16} color="var(--accent)" />
              <span>Lock & Sign Out</span>
            </button>

            <button
              onClick={() => { sound.playTap(); setIsCloudConfigModalOpen(true); }}
              className="btn btn-secondary touch-target"
              style={{
                padding: '0.7rem 1rem',
                fontSize: '0.88rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                borderRadius: '14px',
                flex: '1 1 auto'
              }}
              title="Configure Cloud Firestore Database synchronization"
            >
              <Database size={16} color={isCloudConnected ? 'var(--success)' : 'var(--warning)'} />
              <span>{isCloudConnected ? 'Cloud Synced' : 'Connect Cloud DB'}</span>
            </button>

            <button
              onClick={handleOpenAddModal}
              className="btn btn-primary touch-target"
              style={{
                padding: '0.75rem 1.25rem',
                fontSize: '0.92rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                borderRadius: '14px',
                flex: '1 1 100%',
                boxShadow: '0 8px 20px var(--primary-glow)'
              }}
            >
              <Plus size={18} /> Add New Restaurant
            </button>
          </div>
        </div>

        {/* Global Stats Grid */}
        <div className="portal-stats-grid" style={{
          marginTop: '1.5rem',
          paddingTop: '1.25rem',
          borderTop: '1px solid var(--glass-border)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0 }}>
            <div style={{ padding: '0.6rem', borderRadius: '12px', background: 'rgba(255, 107, 0, 0.14)', color: 'var(--primary)', flexShrink: 0 }}>
              <Building2 size={20} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, lineHeight: 1.15 }}>{totalRestaurants}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Establishments</div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0 }}>
            <div style={{ padding: '0.6rem', borderRadius: '12px', background: 'rgba(0, 230, 118, 0.14)', color: 'var(--success)', flexShrink: 0 }}>
              <CheckCircle2 size={20} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, lineHeight: 1.15 }}>{activeRestaurants}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Active & Live</div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0 }}>
            <div style={{ padding: '0.6rem', borderRadius: '12px', background: 'rgba(0, 229, 255, 0.14)', color: 'var(--accent)', flexShrink: 0 }}>
              <Layers size={20} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, lineHeight: 1.15 }}>{totalTables}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Active Tables</div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0 }}>
            <div style={{ padding: '0.6rem', borderRadius: '12px', background: 'rgba(255, 171, 0, 0.14)', color: 'var(--warning)', flexShrink: 0 }}>
              <Smartphone size={20} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, lineHeight: 1.15 }}>100%</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>QR Ready</div>
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem',
        marginBottom: '2rem'
      }}>
        <div style={{ position: 'relative', flex: '1 1 300px', maxWidth: '480px' }}>
          <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            type="text"
            className="input-field"
            placeholder="Search by restaurant name, cuisine, slug..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ paddingLeft: '2.8rem', width: '100%' }}
          />
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <button
            onClick={() => { sound.playTap(); setStatusFilter('all'); }}
            className={`btn ${statusFilter === 'all' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
          >
            All ({restaurants.length})
          </button>
          <button
            onClick={() => { sound.playTap(); setStatusFilter('active'); }}
            className={`btn ${statusFilter === 'active' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
          >
            Active ({activeRestaurants})
          </button>
          <button
            onClick={() => { sound.playTap(); setStatusFilter('inactive'); }}
            className={`btn ${statusFilter === 'inactive' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
          >
            Inactive ({restaurants.length - activeRestaurants})
          </button>
        </div>
      </div>

      {/* Restaurants Grid */}
      {filteredRestaurants.length === 0 ? (
        <div className="glass-panel" style={{ padding: '3.5rem 2rem', textAlign: 'center' }}>
          <Building2 size={48} color="var(--text-muted)" style={{ margin: '0 auto 1rem', opacity: 0.75 }} />
          <h3 style={{ fontSize: '1.4rem', marginBottom: '0.5rem' }}>No restaurants found</h3>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
            {searchTerm ? `No restaurants matching "${searchTerm}"` : 'Get started by creating your first restaurant establishment!'}
          </p>
          <button onClick={handleOpenAddModal} className="btn btn-primary touch-target">
            <Plus size={18} /> Register Restaurant
          </button>
        </div>
      ) : (
        <div className="portal-restaurants-grid">
          {filteredRestaurants.map(restaurant => {
            const customerUrl = `${originUrl}#/r/${restaurant.slug}/table/1`;
            const adminUrl = `/r/${restaurant.slug}/admin`;
            const kitchenUrl = `/r/${restaurant.slug}/kitchen`;
            const userUrl = `/r/${restaurant.slug}/table/1`;

            return (
              <div
                key={restaurant.slug}
                className="glass glass-interactive"
                style={{
                  borderRadius: '20px',
                  display: 'flex',
                  flexDirection: 'column',
                  overflow: 'hidden',
                  position: 'relative',
                  border: restaurant.isActive ? '1px solid var(--glass-border)' : '1px solid rgba(255,255,255,0.06)',
                  opacity: restaurant.isActive ? 1 : 0.75
                }}
              >
                {/* Card Header Image & Badges */}
                <div style={{ height: '140px', position: 'relative', overflow: 'hidden', background: '#1a1a24' }}>
                  {restaurant.logoUrl && (
                    <img
                      src={restaurant.logoUrl}
                      alt={restaurant.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'brightness(0.65)' }}
                    />
                  )}
                  <div style={{
                    position: 'absolute',
                    top: '0.85rem',
                    left: '0.85rem',
                    right: '0.85rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <span style={{
                      padding: '0.3rem 0.75rem',
                      borderRadius: '9999px',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      background: 'rgba(0,0,0,0.6)',
                      backdropFilter: 'blur(8px)',
                      color: '#ffffff',
                      border: '1px solid rgba(255,255,255,0.2)'
                    }}>
                      {restaurant.cuisine || 'Multi-Cuisine'}
                    </span>

                    <button
                      onClick={() => { sound.playTap(); toggleRestaurantStatus(restaurant.slug); }}
                      className={`badge ${restaurant.isActive ? 'badge-ready' : 'badge-pending'}`}
                      style={{ cursor: 'pointer', border: 'none', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                      title="Click to toggle active status"
                    >
                      <Power size={12} /> {restaurant.isActive ? 'Live' : 'Paused'}
                    </button>
                  </div>

                  <div style={{
                    position: 'absolute',
                    bottom: '0.85rem',
                    left: '1rem',
                    display: 'flex',
                    alignItems: 'baseline',
                    gap: '0.4rem'
                  }}>
                    <span className="portal-slug-badge">
                      /#/r/{restaurant.slug}
                    </span>
                  </div>
                </div>

                {/* Card Body */}
                <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', flex: 1, gap: '1rem' }}>
                  
                  <div>
                    <h3 style={{ fontSize: '1.45rem', marginBottom: '0.25rem' }}>{restaurant.name}</h3>
                    {restaurant.tagline && (
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', fontStyle: 'italic', marginBottom: '0.5rem' }}>
                        "{restaurant.tagline}"
                      </p>
                    )}
                  </div>

                  {/* Metadata Row */}
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: '0.5rem',
                    background: 'var(--surface-subtle)',
                    padding: '0.75rem',
                    borderRadius: '12px',
                    border: '1px solid var(--glass-border)',
                    textAlign: 'center'
                  }}>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>TABLES</div>
                      <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--primary)' }}>{getRestaurantTableCount(restaurant)}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>CURRENCY</div>
                      <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--accent)' }}>{restaurant.currency || '₹'}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>TAX RATE</div>
                      <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--success)' }}>{restaurant.taxRate ?? 5.0}%</div>
                    </div>
                  </div>

                  {/* Contact / Location snippet */}
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    {restaurant.address && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <MapPin size={13} color="var(--primary)" />
                        <span style={{ textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>{restaurant.address}</span>
                      </div>
                    )}
                    {restaurant.phone && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <Phone size={13} color="var(--accent)" />
                        <span>{restaurant.phone}</span>
                      </div>
                    )}
                  </div>

                  {/* Direct Launch Portals Grid */}
                  <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                    
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      Workspace Direct Access:
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
                      
                      {/* Customer Menu Link */}
                      <Link
                        to={userUrl}
                        onClick={() => sound.playTap()}
                        className="btn btn-secondary touch-target"
                        style={{
                          padding: '0.65rem 0.4rem',
                          fontSize: '0.78rem',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: '0.3rem',
                          textAlign: 'center',
                          textDecoration: 'none'
                        }}
                        title="Open Customer QR Ordering Menu"
                      >
                        <Utensils size={18} color="var(--primary)" />
                        <span style={{ fontWeight: 700 }}>Menu (QR)</span>
                      </Link>

                      {/* Admin POS Link */}
                      <Link
                        to={adminUrl}
                        onClick={() => sound.playTap()}
                        className="btn btn-secondary touch-target"
                        style={{
                          padding: '0.65rem 0.4rem',
                          fontSize: '0.78rem',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: '0.3rem',
                          textAlign: 'center',
                          textDecoration: 'none'
                        }}
                        title="Open Restaurant Admin & POS"
                      >
                        <LayoutDashboard size={18} color="var(--accent)" />
                        <span style={{ fontWeight: 700 }}>Admin POS</span>
                      </Link>

                      {/* Kitchen KDS Link */}
                      <Link
                        to={kitchenUrl}
                        onClick={() => sound.playTap()}
                        className="btn btn-secondary touch-target"
                        style={{
                          padding: '0.65rem 0.4rem',
                          fontSize: '0.78rem',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: '0.3rem',
                          textAlign: 'center',
                          textDecoration: 'none'
                        }}
                        title="Open Kitchen Display System"
                      >
                        <ChefHat size={18} color="var(--warning)" />
                        <span style={{ fontWeight: 700 }}>Kitchen</span>
                      </Link>
                    </div>

                    {/* Bottom Utility Bar (QR Codes & Copy & Edit & Delete) */}
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      paddingTop: '0.75rem',
                      borderTop: '1px solid var(--glass-border)',
                      marginTop: '0.3rem'
                    }}>
                      <button
                        onClick={() => { sound.playTap(); setQrModalRestaurant(restaurant); }}
                        className="btn btn-ghost"
                        style={{ padding: '0.35rem 0.65rem', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                      >
                        <QrCode size={15} color="var(--primary)" /> Table QRs
                      </button>

                      <button
                        onClick={() => handleCopyUrl(customerUrl, restaurant.slug)}
                        className="btn btn-ghost"
                        style={{ padding: '0.35rem 0.65rem', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                        title="Copy Customer Menu URL"
                      >
                        {copiedSlug === restaurant.slug ? <Check size={15} color="var(--success)" /> : <Copy size={15} />}
                        {copiedSlug === restaurant.slug ? 'Copied' : 'Copy Link'}
                      </button>

                      <button
                        onClick={() => handleOpenEditModal(restaurant)}
                        className="btn btn-ghost"
                        style={{ padding: '0.35rem 0.65rem', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                        title="Edit Restaurant Details"
                      >
                        <Edit3 size={15} color="var(--accent)" />
                      </button>

                      <button
                        onClick={() => handleDelete(restaurant.slug, restaurant.name)}
                        className="btn btn-ghost-danger"
                        style={{ padding: '0.35rem 0.65rem', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                        title="Delete Restaurant"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>

                  </div>

                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Restaurant Modal */}
      {isAddModalOpen && createPortal(
        <div 
          onClick={() => setIsAddModalOpen(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            width: '100vw',
            height: '100vh',
            background: 'rgba(0, 0, 0, 0.85)',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 99999,
            padding: '1.5rem',
            cursor: 'pointer'
          }}
        >
          <div 
            className="glass animate-slide-up responsive-card-pad" 
            onClick={e => e.stopPropagation()}
            style={{
              background: 'var(--surface-elevated)',
              border: '1px solid var(--glass-border-hover)',
              borderRadius: '22px',
              width: '100%',
              maxWidth: '680px',
              maxHeight: '90dvh',
              overflowY: 'auto',
              cursor: 'default',
              boxShadow: '0 25px 80px rgba(0, 0, 0, 0.45)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{ background: 'var(--primary-glow)', padding: '0.6rem', borderRadius: '12px', color: 'var(--primary)' }}>
                  <Building2 size={24} />
                </div>
                <div>
                  <h2 style={{ fontSize: '1.5rem' }}>{editingRestaurant ? 'Edit Restaurant' : 'Register New Restaurant'}</h2>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    {editingRestaurant ? `Modify configuration for ${editingRestaurant.name}` : 'Provision a dedicated workspace and custom URL'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  sound.playTap();
                  setIsAddModalOpen(false);
                }}
                className="btn btn-ghost touch-target"
                style={{ borderRadius: '50%', padding: '0.5rem', cursor: 'pointer' }}
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              
              {/* Name and Slug */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.4rem', color: 'var(--text-muted)' }}>
                    RESTAURANT NAME *
                  </label>
                  <input
                    type="text"
                    required
                    className="input-field"
                    placeholder="e.g. Royal Spice Bistro"
                    value={formData.name}
                    onChange={handleNameChange}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.4rem', color: 'var(--text-muted)' }}>
                    URL SLUG / HANDLE *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingRestaurant)}
                    className="input-field"
                    placeholder="e.g. royal-spice"
                    value={formData.slug}
                    onChange={(e) => setFormData(prev => ({ ...prev, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') }))}
                  />
                  <div style={{ fontSize: '0.72rem', color: 'var(--accent)', marginTop: '0.25rem' }}>
                    Live URL: <code>/#/r/{formData.slug || 'your-slug'}</code>
                  </div>
                </div>
              </div>

              {/* Tagline and Cuisine */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.4rem', color: 'var(--text-muted)' }}>
                    TAGLINE / SLOGAN
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="e.g. Authentic Dum Biryani & Kebabs"
                    value={formData.tagline}
                    onChange={(e) => setFormData(prev => ({ ...prev, tagline: e.target.value }))}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.4rem', color: 'var(--text-muted)' }}>
                    CUISINE CATEGORY
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="e.g. Indian, Fast Food, Cafe"
                    value={formData.cuisine}
                    onChange={(e) => setFormData(prev => ({ ...prev, cuisine: e.target.value }))}
                  />
                </div>
              </div>

              {/* Contact Information */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.4rem', color: 'var(--text-muted)' }}>
                    CONTACT PHONE
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="+91 98765 43210"
                    value={formData.phone}
                    onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.4rem', color: 'var(--text-muted)' }}>
                    CONTACT EMAIL
                  </label>
                  <input
                    type="email"
                    className="input-field"
                    placeholder="manager@restaurant.com"
                    value={formData.email}
                    onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                  />
                </div>
              </div>

              {/* Address */}
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.4rem', color: 'var(--text-muted)' }}>
                  LOCATION / ADDRESS
                </label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. 42 Food Street, Indiranagar, Bengaluru"
                  value={formData.address}
                  onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                />
              </div>

              {/* Currency & Tax Rate */}
              <div className="form-grid-2">
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.4rem', color: 'var(--text-muted)' }}>
                    CURRENCY SYMBOL
                  </label>
                  <select
                    className="input-field"
                    value={formData.currency}
                    onChange={(e) => setFormData(prev => ({ ...prev, currency: e.target.value }))}
                  >
                    <option value="₹">₹ (INR)</option>
                    <option value="$">$ (USD)</option>
                    <option value="€">€ (EUR)</option>
                    <option value="£">£ (GBP)</option>
                    <option value="AED">AED</option>
                    <option value="¥">¥ (JPY)</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.4rem', color: 'var(--text-muted)' }}>
                    TAX / GST RATE (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="50"
                    className="input-field"
                    value={formData.taxRate}
                    onChange={(e) => setFormData(prev => ({ ...prev, taxRate: e.target.value }))}
                  />
                </div>
              </div>

              {/* UPI ID for Payments */}
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.4rem', color: 'var(--text-muted)' }}>
                  UPI ID (FOR DIGITAL PAYMENTS & BILL QR)
                </label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. restaurantname@upi"
                  value={formData.upiId}
                  onChange={(e) => setFormData(prev => ({ ...prev, upiId: e.target.value }))}
                />
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem' }}>
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="btn btn-secondary touch-target"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary touch-target"
                  style={{ minWidth: '140px' }}
                >
                  {editingRestaurant ? 'Save Changes' : 'Create Restaurant'}
                </button>
              </div>

            </form>
          </div>
        </div>,
        document.body
      )}

      {/* QR Codes Modal */}
      {qrModalRestaurant && createPortal(
        <div 
          onClick={() => setQrModalRestaurant(null)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            width: '100vw',
            height: '100vh',
            background: 'rgba(0, 0, 0, 0.85)',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 99999,
            padding: '1.5rem',
            cursor: 'pointer'
          }}
        >
          <div 
            className="glass animate-slide-up responsive-card-pad" 
            onClick={e => e.stopPropagation()}
            style={{
              background: 'var(--surface-elevated)',
              border: '1px solid var(--glass-border-hover)',
              borderRadius: '22px',
              width: '100%',
              maxWidth: '860px',
              maxHeight: '90dvh',
              overflowY: 'auto',
              cursor: 'default',
              boxShadow: '0 25px 80px rgba(0, 0, 0, 0.45)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{ background: 'var(--primary-glow)', padding: '0.6rem', borderRadius: '12px', color: 'var(--primary)' }}>
                  <QrCode size={24} />
                </div>
                <div>
                  <h2 style={{ fontSize: '1.5rem' }}>{qrModalRestaurant.name} — Table QR Codes</h2>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    Print or test live contactless table ordering QR codes
                  </p>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    window.print();
                  }}
                  className="btn btn-secondary touch-target"
                  style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', cursor: 'pointer' }}
                >
                  <Printer size={16} /> Print Sheets
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    sound.playTap();
                    setQrModalRestaurant(null);
                  }}
                  className="btn btn-ghost touch-target"
                  style={{ borderRadius: '50%', padding: '0.5rem', cursor: 'pointer' }}
                  aria-label="Close modal"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="portal-qr-grid">
              {(() => {
                let actualTables = [];
                try {
                  const raw = localStorage.getItem(`tenant_${qrModalRestaurant.slug}_tables`);
                  if (raw) {
                    const parsed = JSON.parse(raw);
                    if (Array.isArray(parsed) && parsed.length > 0) {
                      actualTables = parsed;
                    }
                  }
                } catch {
                  // fallback
                }
                if (actualTables.length === 0) {
                  return (
                    <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
                      <QrCode size={48} style={{ opacity: 0.5, marginBottom: '0.85rem' }} />
                      <h4 style={{ margin: 0, fontSize: '1.2rem', color: 'var(--text-main)' }}>No Dining Tables Yet</h4>
                      <p style={{ margin: '0.5rem 0 1.25rem', fontSize: '0.85rem' }}>
                        Create tables in the Admin POS to generate dining QR codes.
                      </p>
                      <Link
                        to={`/r/${qrModalRestaurant.slug}/admin`}
                        onClick={() => setQrModalRestaurant(null)}
                        className="btn btn-primary touch-target"
                        style={{ textDecoration: 'none', display: 'inline-flex', padding: '0.5rem 1rem', fontSize: '0.85rem' }}
                      >
                        Open Table & QR Studio
                      </Link>
                    </div>
                  );
                }

                return actualTables.map((table, i) => {
                  const tableNo = table.number || (i + 1);
                  const qrUrl = `${originUrl}#/r/${qrModalRestaurant.slug}/table/${tableNo}?token=${table.token || `${qrModalRestaurant.slug}${String(tableNo).padStart(2, '0')}secret`}`;

                  return (
                    <div
                      key={table.id || tableNo}
                      className="glass-panel"
                      style={{
                        padding: '1.25rem',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        textAlign: 'center',
                        gap: '0.85rem'
                      }}
                    >
                      <div style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--primary)' }}>
                        Table {tableNo}
                      </div>

                      <div style={{
                        background: '#fff',
                        padding: '0.85rem',
                        borderRadius: '12px',
                        display: 'inline-flex',
                        boxShadow: '0 4px 16px rgba(0,0,0,0.3)'
                      }}>
                        <QRCodeSVG
                          value={qrUrl}
                          size={140}
                          level="M"
                          includeMargin={false}
                        />
                      </div>

                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', width: '100%', wordBreak: 'break-all' }}>
                        <code>table/{tableNo}</code>
                      </div>

                      <div style={{ display: 'flex', gap: '0.5rem', width: '100%' }}>
                        <Link
                          to={`/r/${qrModalRestaurant.slug}/table/${tableNo}?token=${table.token || `${qrModalRestaurant.slug}${String(tableNo).padStart(2, '0')}secret`}`}
                          target="_blank"
                          className="btn btn-secondary touch-target"
                          style={{ flex: 1, padding: '0.4rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem', textDecoration: 'none' }}
                        >
                          <ExternalLink size={13} /> Test
                        </Link>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleCopyUrl(qrUrl, `t-${tableNo}`);
                          }}
                          className="btn btn-ghost touch-target"
                          style={{ padding: '0.4rem 0.6rem', fontSize: '0.75rem', cursor: 'pointer' }}
                          title="Copy QR URL"
                        >
                          {copiedSlug === `t-${tableNo}` ? <Check size={14} color="var(--success)" /> : <Copy size={14} />}
                        </button>
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Cloud Database Configuration Modal */}
      {isCloudConfigModalOpen && createPortal(
        <div 
          onClick={() => setIsCloudConfigModalOpen(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            width: '100vw',
            height: '100vh',
            background: 'rgba(0, 0, 0, 0.85)',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 99999,
            padding: '1.5rem',
            cursor: 'pointer'
          }}
        >
          <div 
            className="glass animate-slide-up responsive-card-pad" 
            onClick={e => e.stopPropagation()}
            style={{
              background: 'var(--surface-elevated)',
              border: '1px solid var(--glass-border-hover)',
              borderRadius: '22px',
              width: '100%',
              maxWidth: '620px',
              maxHeight: '90dvh',
              overflowY: 'auto',
              cursor: 'default',
              boxShadow: '0 25px 80px rgba(0, 0, 0, 0.45)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{ background: 'var(--primary-glow)', padding: '0.6rem', borderRadius: '12px', color: 'var(--primary)' }}>
                  <Database size={24} />
                </div>
                <div>
                  <h2 style={{ fontSize: '1.5rem' }}>Cloud Database Setup</h2>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    Connect to Firebase Firestore for permanent cloud storage & realtime sync
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  sound.playTap();
                  setIsCloudConfigModalOpen(false);
                }}
                className="btn btn-ghost touch-target"
                style={{ borderRadius: '50%', padding: '0.5rem', cursor: 'pointer' }}
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            <div style={{
              background: 'rgba(0, 230, 118, 0.08)',
              border: '1px solid rgba(0, 230, 118, 0.25)',
              borderRadius: '14px',
              padding: '1rem',
              marginBottom: '1.5rem',
              fontSize: '0.85rem',
              lineHeight: 1.5,
              color: 'var(--text-main)'
            }}>
              <div style={{ fontWeight: 700, color: 'var(--success)', marginBottom: '0.3rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <CheckCircle2 size={16} /> Firebase Project: <code>restaurantms-f13cc</code>
              </div>
              When connected to Firestore, all additions, menu changes, table configurations, and deletions persist forever in Google Cloud and sync live across all phones and tablets.
            </div>

            <form onSubmit={(e) => {
              e.preventDefault();
              saveCustomFirebaseConfig(cloudConfigForm);
              setIsCloudConnected(isFirebaseConfigured());
              showToast('Firebase Cloud settings saved!', 'success');
              setIsCloudConfigModalOpen(false);
              window.location.reload();
            }} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
              
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.4rem', color: 'var(--text-muted)' }}>
                  FIREBASE API KEY (WEB API KEY)
                </label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. AIzaSyB..."
                  value={cloudConfigForm.apiKey || ''}
                  onChange={(e) => setCloudConfigForm(prev => ({ ...prev, apiKey: e.target.value.trim() }))}
                />
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.3rem' }}>
                  Found in Firebase Console &rarr; Project Settings &rarr; General &rarr; Your Apps &rarr; Web SDK configuration.
                </div>
              </div>

              <div className="form-grid-2">
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.4rem', color: 'var(--text-muted)' }}>
                    PROJECT ID
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    value={cloudConfigForm.projectId || 'restaurantms-f13cc'}
                    onChange={(e) => setCloudConfigForm(prev => ({ ...prev, projectId: e.target.value.trim() }))}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.4rem', color: 'var(--text-muted)' }}>
                    APP ID
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="e.g. 1:656042668045:web:..."
                    value={cloudConfigForm.appId || ''}
                    onChange={(e) => setCloudConfigForm(prev => ({ ...prev, appId: e.target.value.trim() }))}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.4rem', color: 'var(--text-muted)' }}>
                  AUTH DOMAIN
                </label>
                <input
                  type="text"
                  className="input-field"
                  value={cloudConfigForm.authDomain || 'restaurantms-f13cc.firebaseapp.com'}
                  onChange={(e) => setCloudConfigForm(prev => ({ ...prev, authDomain: e.target.value.trim() }))}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem' }}>
                <button
                  type="button"
                  onClick={() => setIsCloudConfigModalOpen(false)}
                  className="btn btn-secondary touch-target"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary touch-target"
                  style={{ minWidth: '160px' }}
                >
                  Save & Connect Cloud
                </button>
              </div>

            </form>
          </div>
        </div>,
        document.body
      )}

    </div>
  );
}

