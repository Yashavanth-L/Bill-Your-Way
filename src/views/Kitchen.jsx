import { Clock, CheckCircle, ChefHat, Play, Home, CheckSquare, Square, AlertCircle, Filter, Sparkles, Bell, Lock, KeyRound, LogOut, ShieldCheck, Users, Check, Flame } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { sound } from '../utils/sound';
import { showToast } from '../utils/toast';
import { useTenant, useTenantOrders, useTenantTables } from '../hooks/useTenantStore';
import { useServiceRequests, useRestaurantSettings } from '../hooks/useStore';

export default function Kitchen() {
  const { restaurantSlug } = useParams();
  const { restaurant, effectiveSlug, isLoaded, isNotFound } = useTenant(restaurantSlug || 'aura-dining');
  const slug = restaurantSlug || effectiveSlug || 'aura-dining';
  const { orders, updateOrderStatus } = useTenantOrders(slug);
  const { tables } = useTenantTables(slug);
  const { requests, resolveServiceRequest } = useServiceRequests();
  const { restrictKitchenAdminAccess } = useRestaurantSettings();
  const isKitchenRestricted = restaurant?.restrictKitchenAdminAccess ?? restrictKitchenAdminAccess;
  const [now, setNow] = useState(Date.now());
  const [statusFilter, setStatusFilter] = useState('active'); // 'active', 'pending', 'preparing', 'ready', 'delivered'
  const [checkedItems, setCheckedItems] = useState({}); // { `${orderId}-${itemIdx}`: boolean }

  const pendingRequests = requests.filter(r => r.status === 'pending');

  // Security Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState(() => sessionStorage.getItem('aura_kitchen_authenticated') === 'true');
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  const handlePinSubmit = (e) => {
    e.preventDefault();
    const kitchenPin = localStorage.getItem('aura_kitchen_pin') || '1234';
    if (pinInput === kitchenPin) {
      sound.playTap();
      setIsAuthenticated(true);
      sessionStorage.setItem('aura_kitchen_authenticated', 'true');
      setPinError(false);
      showToast('Kitchen Portal Unlocked', 'success');
    } else {
      setPinError(true);
      sound.playTap();
      showToast('Incorrect Kitchen PIN Code', 'error');
    }
  };

  const handleLockOut = () => {
    sound.playTap();
    setIsAuthenticated(false);
    sessionStorage.removeItem('aura_kitchen_authenticated');
    showToast('Kitchen Portal Locked', 'warning');
  };

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const toggleItemChecked = (orderId, idx) => {
    sound.playTap();
    const key = `${orderId}-${idx}`;
    setCheckedItems(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const getBorderColor = (status) => {
    switch(status) {
      case 'pending': return 'var(--warning)';
      case 'preparing': return 'var(--accent)';
      case 'ready': return 'var(--success)';
      default: return 'var(--text-muted)';
    }
  };

  const getStatusBadge = (status) => {
    switch(status) {
      case 'pending': return <span className="badge badge-pending">Pending</span>;
      case 'preparing': return <span className="badge badge-preparing">Preparing</span>;
      case 'ready': return <span className="badge badge-ready">Ready</span>;
      case 'delivered': return <span className="badge badge-delivered">Delivered</span>;
      default: return null;
    }
  };

  // Filters
  const safeOrders = orders || [];
  const activeOrders = safeOrders.filter(o => o && o.status !== 'delivered');
  const pastOrders = safeOrders.filter(o => o && o.status === 'delivered');

  const filteredOrders = safeOrders.filter(o => {
    if (!o) return false;
    if (statusFilter === 'active') return o.status !== 'delivered';
    if (statusFilter === 'delivered') return o.status === 'delivered';
    return o.status === statusFilter;
  });

  // LOADING STATE WHILE FETCHING FROM CLOUD
  if (!isLoaded && !restaurant) {
    return (
      <div className="container animate-fade-in" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', color: 'var(--text-muted)' }}>
          <Sparkles size={32} className="animate-pulse" color="var(--primary)" />
          <span>Loading kitchen display...</span>
        </div>
      </div>
    );
  }

  // IF RESTAURANT IS NOT FOUND OR DELETED
  if (isNotFound) {
    return (
      <div className="container animate-fade-in" style={{ maxWidth: '520px', margin: '4rem auto', textAlign: 'center', padding: '1rem' }}>
        <div className="glass" style={{ padding: '3rem 2rem', borderRadius: '24px', boxShadow: '0 20px 60px rgba(0,0,0,0.5)' }}>
          <div style={{ width: '64px', height: '64px', borderRadius: '20px', background: 'rgba(239, 68, 68, 0.15)', color: 'var(--danger)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem' }}>
            <ChefHat size={32} />
          </div>
          <h2 style={{ fontSize: '1.75rem', marginBottom: '0.75rem' }}>Kitchen Not Found</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: 1.6, marginBottom: '2rem' }}>
            The kitchen display system for <strong>"{slug}"</strong> is not active because this restaurant has been removed.
          </p>
          <Link to="/" className="btn btn-primary touch-target" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 1.5rem', borderRadius: '14px' }}>
            <Home size={18} /> Return to Platform Hub
          </Link>
        </div>
      </div>
    );
  }

  // IF NOT AUTHENTICATED: RENDER PIN SECURITY LOCK SCREEN
  if (!isAuthenticated) {
    return (
      <div className="container animate-fade-in" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '70vh' }}>
        <div className="glass responsive-lock-card">
          <div style={{ background: 'rgba(6, 182, 212, 0.15)', padding: '1.25rem', borderRadius: '50%', width: 'fit-content', margin: '0 auto 1.5rem' }}>
            <ChefHat size={54} color="var(--accent)" />
          </div>

          <h2 style={{ fontSize: '2.2rem', marginBottom: '0.5rem' }}>Kitchen Protection</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: 1.5, marginBottom: '2rem' }}>
            Restricted access portal for kitchen staff & head chefs.
          </p>

          <form onSubmit={handlePinSubmit}>
            <div className="input-group" style={{ textAlign: 'left', marginBottom: '1.5rem' }}>
              <label style={{ fontSize: '0.85rem' }}>Kitchen Security PIN</label>
              <div style={{ position: 'relative' }}>
                <KeyRound size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)' }} />
                <input 
                  type="password" 
                  maxLength="6"
                  autoComplete="current-password"
                  className="input-field touch-target" 
                  style={{ paddingLeft: '2.8rem', fontSize: '1.2rem', letterSpacing: '0.2em', textAlign: 'center' }}
                  placeholder="••••"
                  value={pinInput}
                  onChange={e => { setPinInput(e.target.value); setPinError(false); }}
                  autoFocus
                  required
                />
              </div>
              {pinError && <span style={{ color: 'var(--danger)', fontSize: '0.8rem', marginTop: '0.4rem', display: 'block' }}>Incorrect passcode PIN code. Please try again.</span>}
            </div>

            <button type="submit" className="btn btn-primary touch-target" style={{ width: '100%', padding: '0.85rem', background: 'linear-gradient(135deg, var(--accent), var(--primary))' }}>
              <Lock size={18} /> Unlock Kitchen Display
            </button>
          </form>

          <div style={{ marginTop: '2rem', borderTop: '1px solid var(--border)', paddingTop: '1.25rem' }}>
            <Link to="/" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '0.85rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
              <Home size={14} /> Back to Guest Portal
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container animate-fade-in" style={{ paddingBottom: '4rem' }}>
      
      {/* Header Banner */}
      <div className="glass responsive-card-pad" style={{ marginBottom: '1.1rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.65rem' }}>
          <div>
            <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--accent)', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <ChefHat size={14} /> LIVE KITCHEN DISPLAY (KDS)
            </span>
            <h2 style={{ fontSize: '1.85rem', margin: 0 }}>Executive <span className="text-accent-gradient">Chef Hub</span></h2>
          </div>

          <div style={{ display: 'flex', gap: '0.45rem', flexShrink: 0, alignItems: 'center' }}>
            {!isKitchenRestricted && (
              <Link
                to={slug ? `/r/${slug}/admin` : '/admin'}
                onClick={() => sound.playTap()}
                className="btn btn-secondary touch-target"
                style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem', padding: '0.4rem 0.75rem', textDecoration: 'none', minHeight: '36px' }}
                title="Open Admin POS from Kitchen"
                aria-label="Open Admin POS"
              >
                <Lock size={14} color="var(--primary)" />
                <span>Admin POS</span>
              </Link>
            )}

            <button 
              onClick={handleLockOut}
              className="btn btn-secondary touch-target"
              style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem', padding: '0.4rem 0.75rem', minHeight: '36px' }}
              title="Lock Kitchen Portal"
              aria-label="Lock Kitchen Display"
            >
              <LogOut size={14} /> Lock
            </button>
          </div>
        </div>

        {/* Full-Width Scrollable Filter Pills */}
        <div className="kds-filter-bar">
          {[
            { id: 'active', label: `Active (${activeOrders.length})` },
            { id: 'pending', label: 'Pending' },
            { id: 'preparing', label: 'Preparing' },
            { id: 'ready', label: 'Ready' },
            { id: 'delivered', label: 'Completed' }
          ].map(f => (
            <button
              key={f.id}
              onClick={() => { setStatusFilter(f.id); sound.playTap(); }}
              className={`category-pill touch-target ${statusFilter === f.id ? 'active' : ''}`}
              style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem', minHeight: '36px' }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live Table Service / Waiter Calls Banner */}
      {pendingRequests.length > 0 && (
        <div className="glass responsive-card-pad" style={{ marginBottom: '1.25rem', borderLeft: '4px solid var(--warning)', background: 'rgba(234, 179, 8, 0.08)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
            <Bell size={19} color="var(--warning)" className="animate-pulse" />
            <h4 style={{ margin: 0, fontSize: '1.05rem', color: 'var(--warning)' }}>
              Active Table Service Requests ({pendingRequests.length})
            </h4>
          </div>

          <div className="request-cards-grid">
            {pendingRequests.map(req => (
              <div key={req.id} style={{ background: 'var(--surface-subtle)', padding: '0.75rem 0.9rem', borderRadius: '12px', border: '1px solid var(--glass-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 800, fontSize: '0.98rem' }}>Table {req.tableNo} - <span style={{ color: 'var(--warning)' }}>{req.requestType}</span></div>
                  {req.customNote && <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>"{req.customNote}"</div>}
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                    {new Date(req.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <button
                  onClick={() => { resolveServiceRequest(req.id); showToast(`Table ${req.tableNo} service request resolved!`, 'success'); }}
                  className="btn btn-success touch-target"
                  style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem', flexShrink: 0, minHeight: '36px' }}
                  aria-label={`Mark Table ${req.tableNo} service request resolved`}
                >
                  <Check size={14} /> Resolved
                </button>
              </div>
            ))}
          </div>
        </div>
      )}


      {/* Orders Grid */}
      <div className="kds-orders-grid">
        {filteredOrders.map(order => {
          let timeRemainingStr = null;
          let isOverdue = false;

          if (order.status === 'preparing' && order.prepStartTime) {
            const elapsedMs = now - order.prepStartTime;
            const totalPrepMs = (order.totalPrepTime || 10) * 60 * 1000;
            const remainingMs = totalPrepMs - elapsedMs;
            
            if (remainingMs <= 0) {
              isOverdue = true;
              timeRemainingStr = "OVERDUE";
            } else {
              const mins = Math.floor(remainingMs / 60000);
              const secs = Math.floor((remainingMs % 60000) / 1000);
              timeRemainingStr = `${mins}:${secs.toString().padStart(2, '0')}`;
            }
          }

          const tableInfo = tables.find(t => t.number.toString() === order.tableNo);

          return (
            <div 
              key={order.id} 
              className="glass" 
              style={{ 
                padding: '1.5rem', 
                borderTop: `5px solid ${getBorderColor(order.status)}`,
                display: 'flex',
                flexDirection: 'column',
                boxShadow: isOverdue ? '0 0 25px rgba(239, 68, 68, 0.4)' : undefined
              }}
            >
              {/* Card Top Info */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.85rem', gap: '0.5rem' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                    <h3 style={{ fontSize: '1.45rem', margin: 0 }}>Table {order.tableNo}</h3>
                    {tableInfo && (
                      <span style={{ fontSize: '0.74rem', background: 'var(--surface-badge)', padding: '0.15rem 0.45rem', borderRadius: '6px', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                        <Users size={11} /> {tableInfo.capacity || 4}p
                      </span>
                    )}
                    <span style={{ fontSize: '0.78rem', opacity: 0.6 }}>#{order.id.slice(-4)}</span>
                  </div>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginTop: '0.2rem' }}>
                    <Clock size={12} style={{ display: 'inline', marginRight: '4px' }} />
                    {new Date(order.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                {getStatusBadge(order.status)}
              </div>

              {/* Prep Countdown Banner */}
              {order.status === 'preparing' && (
                <div style={{ 
                  background: isOverdue ? 'rgba(239, 68, 68, 0.16)' : 'rgba(6, 182, 212, 0.12)', 
                  border: `1px solid ${isOverdue ? 'var(--danger)' : 'var(--accent)'}`,
                  padding: '0.5rem 0.85rem', 
                  borderRadius: '10px', 
                  marginBottom: '0.85rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontWeight: 800,
                  fontSize: '0.88rem',
                  color: isOverdue ? 'var(--danger)' : 'var(--accent)'
                }}>
                  <span>Target Prep Timer:</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    {isOverdue ? <AlertCircle size={16} /> : <Clock size={16} />}
                    {timeRemainingStr}
                  </span>
                </div>
              )}

              {/* Customer Special Note */}
              {order.note && (
                <div style={{ background: 'rgba(245, 158, 11, 0.12)', border: '1px dashed var(--warning)', color: 'var(--warning)', padding: '0.5rem 0.75rem', borderRadius: '8px', fontSize: '0.84rem', marginBottom: '0.85rem', fontWeight: 600 }}>
                  Note: "{order.note}"
                </div>
              )}

              {/* Item Checklist */}
              <div style={{ background: 'var(--surface-subtle)', border: '1px solid var(--glass-border)', padding: '0.85rem', borderRadius: '12px', marginBottom: '1rem', flex: 1 }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', fontWeight: 700, marginBottom: '0.5rem', letterSpacing: '0.05em' }}>ORDER ITEMS CHECKLIST:</div>
                {order.items.map((item, idx) => {
                  const itemKey = `${order.id}-${idx}`;
                  const isDone = !!checkedItems[itemKey];

                  return (
                    <div 
                      key={idx} 
                      onClick={() => toggleItemChecked(order.id, idx)}
                      style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '0.6rem', 
                        padding: '0.4rem 0',
                        borderBottom: idx !== order.items.length - 1 ? '1px dashed var(--glass-border)' : 'none',
                        cursor: 'pointer',
                        textDecoration: isDone ? 'line-through' : 'none',
                        opacity: isDone ? 0.45 : 1
                      }}
                    >
                      {isDone ? <CheckSquare size={18} color="var(--success)" /> : <Square size={18} color="var(--text-muted)" />}
                      <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>{item.quantity}x {item.name}</span>
                    </div>
                  );
                })}
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: '0.75rem', marginTop: 'auto' }}>
                {order.status === 'pending' && (
                  <button 
                    onClick={() => updateOrderStatus(order.id, 'preparing')}
                    className="btn btn-outline touch-target" 
                    style={{ flex: 1, borderColor: 'var(--accent)', color: 'var(--accent)' }}
                    aria-label={`Start preparation for Table ${order.tableNo}`}
                  >
                    <Play size={18} /> Start Preparation
                  </button>
                )}
                
                {order.status === 'preparing' && (
                  <button 
                    onClick={() => updateOrderStatus(order.id, 'ready')}
                    className="btn btn-success touch-target" 
                    style={{ flex: 1 }}
                    aria-label={`Mark order ready for Table ${order.tableNo}`}
                  >
                    <CheckCircle size={18} /> Mark Order Ready
                  </button>
                )}

                {order.status === 'ready' && (
                  <button 
                    onClick={() => updateOrderStatus(order.id, 'delivered')}
                    className="btn btn-primary touch-target" 
                    style={{ flex: 1 }}
                    aria-label={`Mark order served and delivered for Table ${order.tableNo}`}
                  >
                    <ChefHat size={18} /> Mark Served & Delivered
                  </button>
                )}

                {order.status === 'delivered' && (
                  <div style={{ textAlign: 'center', width: '100%', color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600 }}>
                    ✓ Delivered to Table
                  </div>
                )}
              </div>


            </div>
          );
        })}

        {filteredOrders.length === 0 && (
          <div className="glass-panel" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '5rem 2rem' }}>
            <ChefHat size={64} color="var(--text-muted)" style={{ opacity: 0.75, marginBottom: '1.25rem' }} />
            <h3 style={{ color: 'var(--text-muted)' }}>Kitchen Queue Empty</h3>
            <p style={{ color: 'var(--text-dim)', fontSize: '0.95rem', marginTop: '0.5rem' }}>No orders currently match the selected status filter.</p>
          </div>
        )}
      </div>

    </div>
  );
}
