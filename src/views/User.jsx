import { useState, useEffect, useRef } from 'react';
import { useServiceRequests, useRestaurantSettings } from '../hooks/useStore';
import { useTenant, useTenantMenu, useTenantOrders, useTenantTables } from '../hooks/useTenantStore';
import { ShoppingCart, Plus, Minus, Send, QrCode, CreditCard, Clock, Copy, Check, AlertTriangle, Search, Filter, Info, Users, Heart, Sparkles, CheckCircle2, ChevronRight, X, Bell, UtensilsCrossed, HelpCircle, ShieldCheck, Mail, Phone, MessageSquare, Printer, Share2, FileText, ChevronDown, ChevronUp, FileDown, Lock } from 'lucide-react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { showToast } from '../utils/toast';
import { sound } from '../utils/sound';
import { generateReceiptText, sendViaWhatsApp, sendViaSMS, sendViaEmail, printReceipt } from '../utils/receiptUtils';
import { downloadPdfInvoice, sendPdfToEmail, sharePdfInvoice } from '../utils/pdfReceiptUtils';

const servicePresets = [
  { icon: '🙋‍♂️', title: 'Waiter Assistance' },
  { icon: '💧', title: 'Request Water' },
  { icon: '🍴', title: 'Cutlery / Napkins' },
  { icon: '🧽', title: 'Clean Table' },
  { icon: '💳', title: 'Bill & Payment' },
  { icon: '💬', title: 'Custom Request' }
];

const instructionPresets = [
  'Less Spicy',
  'Extra Spicy',
  'No Onion/Garlic',
  'Extra Napkins',
  'Sauce on the Side',
  'Serve Hot'
];

export default function User() {
  const { restaurantSlug, tableNo } = useParams();
  const { restaurant, effectiveSlug, isLoaded, isNotFound, currency } = useTenant(restaurantSlug || 'aura-dining');
  const slug = restaurantSlug || effectiveSlug || 'aura-dining';
  const { menu } = useTenantMenu(slug);
  const { orders, addOrder } = useTenantOrders(slug);
  const { tables } = useTenantTables(slug);
  const paymentDetails = restaurant?.paymentDetails || {
    name: restaurant?.name || 'Restaurant',
    paymentUrl: `upi://pay?pa=${slug}@upi&pn=${encodeURIComponent(restaurant?.name || 'Restaurant')}`,
    qrImageUrl: ''
  };

  const formatPrice = (amount) => {
    const num = typeof amount === 'number' ? amount : parseFloat(amount) || 0;
    return `${currency}${num.toFixed(2)}`;
  };

  const placeOrder = (tNo, items, note = '') => {
    const total = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const totalPrepTime = items.reduce((max, item) => Math.max(max, item.prepTime || 10), 0);
    addOrder({
      tableNo: tNo,
      items,
      total,
      totalPrepTime,
      note,
      status: 'pending'
    });
    sound.playOrderPlaced();
  };

  const { requestService } = useServiceRequests();
  const { waiterCallEnabled } = useRestaurantSettings();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  
  const searchInputRef = useRef(null);

  const safeOrders = orders || [];
  const safeMenu = menu || [];
  const safeTables = tables || [];

  const tableOrders = safeOrders.filter(o => o && String(o.tableNo) === String(tableNo) && !o.paid);
  const allDelivered = tableOrders.length > 0 && tableOrders.every(o => o && o.status === 'delivered');
  
  const [cart, setCart] = useState([]);
  const [cartNotes, setCartNotes] = useState('');

  // Automatically sync cart items with latest menu prices
  useEffect(() => {
    if (!menu || menu.length === 0 || cart.length === 0) return;
    setCart(prevCart => {
      let hasChange = false;
      const synced = prevCart.map(cartItem => {
        const menuItem = menu.find(m => String(m.id) === String(cartItem.id));
        if (menuItem && Number(menuItem.price) !== Number(cartItem.price)) {
          hasChange = true;
          return { ...cartItem, price: Number(menuItem.price) };
        }
        return cartItem;
      });
      return hasChange ? synced : prevCart;
    });
  }, [menu]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterVeg, setFilterVeg] = useState(false);
  const [filterNonVeg, setFilterNonVeg] = useState(false);
  const [filterSpicy, setFilterSpicy] = useState(false);
  const [filterGF, setFilterGF] = useState(false);
  const [selectedItemModal, setSelectedItemModal] = useState(null);
  
  // Mobile Cart Drawer & Live Order Tracker State
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);
  const [isTrackerModalOpen, setIsTrackerModalOpen] = useState(false);

  // Call Waiter / Service Modal State
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [serviceType, setServiceType] = useState('Waiter Assistance');
  const [serviceNote, setServiceNote] = useState('');
  
  // Digital Receipt Sender States
  const [receiptPhone, setReceiptPhone] = useState('');
  const [receiptEmail, setReceiptEmail] = useState('');
  const [receiptTab, setReceiptTab] = useState('email'); // 'email' (WhatsApp/SMS commented out)
  const [showReceiptPreview, setShowReceiptPreview] = useState(false);
  const [receiptCopied, setReceiptCopied] = useState(false);

  const [isTableClosed, setIsTableClosed] = useState(false);
  const [isBillModalOpen, setIsBillModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [now, setNow] = useState(Date.now());
  
  // Split bill calculator states
  const [splitCount, setSplitCount] = useState(1);
  const [tipPercent, setTipPercent] = useState(10);


  // Live timer interval
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  // Keyboard navigation shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) {
        if (e.key === 'Escape') {
          e.target.blur();
        }
        return;
      }

      if (e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
        sound.playTap();
      } else if (e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        setIsCartDrawerOpen(prev => !prev);
        sound.playTap();
      } else if (e.key === 'Escape') {
        setSelectedItemModal(null);
        setIsServiceModalOpen(false);
        setIsCartDrawerOpen(false);
        setIsTrackerModalOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // LOADING STATE WHILE FETCHING FROM CLOUD
  if (!isLoaded && !restaurant) {
    return (
      <div className="container animate-fade-in" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', color: 'var(--text-muted)' }}>
          <Sparkles size={32} className="animate-pulse" color="var(--primary)" />
          <span>Loading dining menu...</span>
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
            <AlertTriangle size={32} />
          </div>
          <h2 style={{ fontSize: '1.75rem', marginBottom: '0.75rem' }}>Restaurant Not Found</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: 1.6, marginBottom: '2rem' }}>
            The dining establishment <strong>"{slug}"</strong> does not exist or has been removed from the platform.
          </p>
          <Link to="/" className="btn btn-primary touch-target" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 1.5rem', borderRadius: '14px' }}>
            Return to Platform
          </Link>
        </div>
      </div>
    );
  }

  // IF RESTAURANT IS PAUSED BY SUPER ADMIN
  if (restaurant && !restaurant.isActive) {
    return (
      <div className="container animate-fade-in" style={{ maxWidth: '520px', margin: '4rem auto', textAlign: 'center', padding: '1rem' }}>
        <div className="glass" style={{ padding: '3rem 2rem', borderRadius: '24px', boxShadow: '0 20px 60px rgba(0,0,0,0.5)' }}>
          <div style={{ width: '64px', height: '64px', borderRadius: '20px', background: 'rgba(234, 179, 8, 0.15)', color: 'var(--warning)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem' }}>
            <Clock size={32} />
          </div>
          <h2 style={{ fontSize: '1.75rem', marginBottom: '0.75rem' }}>Service Paused</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: 1.6, marginBottom: '2rem' }}>
            <strong>{restaurant.name}</strong> is currently not accepting digital orders. Please ask your server for assistance.
          </p>
        </div>
      </div>
    );
  }

  if (!tableNo) {
    return (
      <div className="container animate-fade-in" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '75vh', textAlign: 'center' }}>
        <div className="glass" style={{ padding: '3.5rem 2.5rem', maxWidth: '540px', width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div style={{ background: 'var(--primary-glow)', padding: '1.25rem', borderRadius: '50%', marginBottom: '1.5rem' }}>
            <QrCode size={64} color="var(--primary)" />
          </div>
          <h2 style={{ fontSize: '2.2rem', marginBottom: '0.75rem' }}>Please Scan Table QR Code</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '1rem', lineHeight: 1.6, marginBottom: '2rem' }}>
            Scan the QR code on your dining table to open the live interactive menu and place orders.
          </p>

          {tables.length > 0 && (
            <>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
                OR SELECT A DEMO TABLE TO TEST:
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.75rem', width: '100%' }}>
                {tables.map(t => (
                  <Link 
                    key={t.id} 
                    to={`/r/${slug}/table/${t.number}?token=${t.token}`} 
                    onClick={() => sound.playTap()}
                    className="btn btn-secondary touch-target"
                    style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.2rem', padding: '0.75rem' }}
                    aria-label={`Select demo Table ${t.number}, ${t.capacity || 4} guests`}
                  >
                    <span style={{ fontWeight: 800 }}>Table {t.number}</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Users size={12} /> {t.capacity || 4} Guests
                    </span>
                  </Link>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  const table = tables.find(t => t.number.toString() === tableNo);
  const isValidToken = table && table.token === token;

  if (tableNo && !isValidToken) {
    return (
      <div className="container animate-fade-in" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '75vh', textAlign: 'center' }}>
        <div className="glass" style={{ padding: '3.5rem 2.5rem', maxWidth: '540px', width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div style={{ background: 'rgba(239, 68, 68, 0.15)', padding: '1.25rem', borderRadius: '50%', marginBottom: '1.5rem' }}>
            <AlertTriangle size={64} color="var(--danger)" />
          </div>
          <h2 style={{ fontSize: '2.2rem', marginBottom: '0.75rem', color: 'var(--danger)' }}>Invalid QR Code</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '1rem', lineHeight: 1.6, marginBottom: '2rem' }}>
            This table QR code is invalid or has expired. Please scan the updated QR code on your table.
          </p>
          {tables.length > 0 && (
            <Link 
              to={`/r/${slug}/table/${tables[0].number}?token=${tables[0].token}`} 
              onClick={() => sound.playTap()}
              className="btn btn-primary touch-target"
            >
              Switch to Active Table {tables[0].number}
            </Link>
          )}
        </div>
      </div>
    );
  }

  // Filter Categories
  const categories = ['All', ...new Set(safeMenu.map(item => item?.category).filter(Boolean))];

  // Filter Items
  const filteredMenu = safeMenu.filter(item => {
    if (!item) return false;
    const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
    const matchesSearch = (item.name || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (item.description && item.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesVeg = !filterVeg || item.isVeg;
    const matchesNonVeg = !filterNonVeg || !item.isVeg;
    const matchesSpicy = !filterSpicy || item.isSpicy;
    const matchesGF = !filterGF || item.isGF;
    return matchesCat && matchesSearch && matchesVeg && matchesNonVeg && matchesSpicy && matchesGF;
  });

  const addToCart = (item) => {
    if (!item.inStock) {
      showToast(`${item.name} is currently out of stock.`, 'warning');
      return;
    }
    sound.playTap();
    const existing = cart.find(c => c.id === item.id);
    if (existing) {
      setCart(cart.map(c => c.id === item.id ? { ...c, quantity: c.quantity + 1 } : c));
    } else {
      setCart([...cart, { ...item, quantity: 1 }]);
    }
    sound.announce(`Added 1 ${item.name} to cart.`);
  };

  const removeFromCart = (id) => {
    sound.playTap();
    const existing = cart.find(c => c.id === id);
    if (!existing) return;
    if (existing.quantity === 1) {
      setCart(cart.filter(c => c.id !== id));
      sound.announce(`Removed ${existing.name} from cart.`);
    } else {
      setCart(cart.map(c => c.id === id ? { ...c, quantity: c.quantity - 1 } : c));
      sound.announce(`Updated ${existing.name} quantity to ${existing.quantity - 1}.`);
    }
  };

  const addInstructionPreset = (text) => {
    sound.playTap();
    if (cartNotes.includes(text)) {
      setCartNotes(cartNotes.replace(text, '').replace(/,\s*,/g, ',').trim());
    } else {
      setCartNotes(cartNotes ? `${cartNotes}, ${text}` : text);
    }
  };

  const handleOrder = () => {
    if (cart.length === 0) return;
    placeOrder(tableNo, cart, cartNotes);
    setCart([]);
    setCartNotes('');
    setIsCartDrawerOpen(false);
    showToast(`Order sent to kitchen for Table ${tableNo}!`, 'success');
  };

  const handleServiceSubmit = (e) => {
    e.preventDefault();
    requestService(tableNo, serviceType, serviceNote);
    setIsServiceModalOpen(false);
    setServiceNote('');
    showToast(`Service request (${serviceType}) sent! Staff is on the way.`, 'success');
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(paymentDetails.paymentUrl);
    setCopied(true);
    sound.playTap();
    setTimeout(() => setCopied(false), 2000);
  };

  const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const tableTotalRaw = tableOrders.reduce((sum, o) => sum + o.total, 0);
  const tipAmount = (tableTotalRaw * tipPercent) / 100;
  const grandTotal = tableTotalRaw + tipAmount;
  const perPersonAmount = splitCount > 0 ? grandTotal / splitCount : grandTotal;

  // Consolidate identical items across orders for clean receipt
  const allTableItems = tableOrders.flatMap(o => o.items);
  const consolidatedItems = [];
  allTableItems.forEach(i => {
    const exist = consolidatedItems.find(ci => ci.id === i.id);
    if (exist) {
      exist.quantity += i.quantity;
    } else {
      consolidatedItems.push({ ...i });
    }
  });

  const receiptContent = generateReceiptText({
    restaurantName: paymentDetails.name || 'Aura Dining & Lounge',
    tableNo,
    items: consolidatedItems,
    subtotal: tableTotalRaw,
    tipPercent,
    tipAmount,
    grandTotal,
    splitCount,
    perPersonAmount: splitCount > 1 ? perPersonAmount : null,
    currency,
    paymentUrl: paymentDetails.paymentUrl
  });

  /*
  // WhatsApp and SMS functions temporarily commented out
  const handleSendWhatsApp = () => {
    if (!receiptPhone.trim()) {
      showToast('Please enter customer mobile number for WhatsApp receipt.', 'warning');
      return;
    }
    sound.playTap();
    sendViaWhatsApp(receiptPhone, receiptContent);
    showToast(`WhatsApp receipt dispatch initiated for +${receiptPhone.replace(/[^0-9]/g, '')}!`, 'success');
  };

  const handleSendSMS = () => {
    if (!receiptPhone.trim()) {
      showToast('Please enter customer mobile number for SMS receipt.', 'warning');
      return;
    }
    sound.playTap();
    sendViaSMS(receiptPhone, receiptContent);
    showToast(`SMS receipt prepared for ${receiptPhone}!`, 'success');
  };
  */

  const getReceiptOrderData = () => ({
    restaurantName: paymentDetails.name || 'Aura Dining & Lounge',
    tableNo,
    items: tableOrders.flatMap(o => o.items),
    subtotal: tableTotalRaw,
    tipPercent,
    tipAmount,
    grandTotal,
    splitCount,
    perPersonAmount,
    currency,
    orderId: tableOrders[0]?.id || Date.now().toString().slice(-6),
    date: new Date().toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }),
    paymentMode: 'UPI / Online'
  });

  const handleDownloadPdf = () => {
    try {
      sound.playTap();
      const fileName = downloadPdfInvoice(getReceiptOrderData());
      showToast(`Generated & downloaded PDF bill: ${fileName}`, 'success');
    } catch (err) {
      console.error(err);
      showToast('Could not generate PDF. Please try again.', 'error');
    }
  };

  const handleSharePdf = async () => {
    try {
      sound.playTap();
      const res = await sharePdfInvoice(getReceiptOrderData());
      if (res.method === 'native-file') {
        showToast('PDF Tax Invoice shared successfully!', 'success');
      } else if (res.method === 'native-text-download') {
        showToast(`PDF invoice downloaded (${res.fileName}) & share opened!`, 'success');
      } else if (res.method === 'download') {
        showToast(`PDF invoice downloaded: ${res.fileName}`, 'success');
      }
    } catch (err) {
      console.error(err);
      showToast('Could not share PDF. Please try downloading instead.', 'error');
    }
  };

  const handleSendEmail = (provider = 'gmail') => {
    if (!receiptEmail.trim() || !receiptEmail.includes('@')) {
      showToast('Please enter a valid email address.', 'warning');
      return;
    }
    sound.playTap();
    try {
      const orderData = getReceiptOrderData();
      const fileName = sendPdfToEmail(receiptEmail, orderData, provider);
      const providerLabel = provider === 'gmail' ? 'Gmail Web' : provider === 'outlook' ? 'Outlook Web' : 'Mail App';
      showToast(`Official PDF bill (${fileName}) downloaded & opened in ${providerLabel}!`, 'success');
    } catch (err) {
      sendViaEmail(receiptEmail, receiptContent, tableNo, provider);
      showToast(`Opening bill receipt in ${provider}!`, 'success');
    }
  };

  const handleCopyReceipt = () => {
    navigator.clipboard.writeText(receiptContent);
    setReceiptCopied(true);
    sound.playTap();
    showToast('Itemized invoice copied to clipboard!', 'success');
    setTimeout(() => setReceiptCopied(false), 2000);
  };

  const handlePrintReceipt = () => {
    sound.playTap();
    printReceipt(receiptContent, paymentDetails.name);
    showToast('Opening printable receipt...', 'success');
  };

  const renderBillingModule = (isModalMode = false) => {
    return (
      <div className={isModalMode ? "" : "bill-receipt-paper"} style={isModalMode ? { border: 'none', background: 'transparent', padding: 0, boxShadow: 'none' } : {}}>
        {/* Bill Header */}
        <div className="bill-header-row">
          <div>
            <div style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--primary)', letterSpacing: '0.06em' }}>
              {paymentDetails.name ? paymentDetails.name.toUpperCase() : 'AURA DINING & LOUNGE'}
            </div>
            <h4 style={{ margin: '0.2rem 0', fontSize: '1.25rem' }}>Dining Bill & Settlement</h4>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <span>Table {tableNo}</span> • <span>Invoice #{tableOrders[0]?.id || Date.now().toString().slice(-6)}</span>
            </div>
          </div>
          <div className="badge badge-delivered" style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem', fontWeight: 700 }}>
            <CheckCircle2 size={13} /> {allDelivered ? 'Delivered' : 'Running Bill'}
          </div>
        </div>

        {/* Itemized Table of Ordered Dishes */}
        <div style={{ marginBottom: '1.25rem' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.5rem', display: 'flex', justifyContent: 'space-between' }}>
            <span>ITEM & QUANTITY</span>
            <span>TOTAL</span>
          </div>
          <div className="bill-itemized-list">
            {consolidatedItems.map(item => (
              <div key={item.id} className="bill-item-row">
                <div className="bill-item-name">
                  <span className={`veg-symbol ${item.isVeg ? 'veg' : 'non-veg'}`} style={{ width: '13px', height: '13px' }}>
                    <span className="veg-symbol-dot" style={{ width: '4px', height: '4px' }} />
                  </span>
                  <span>{item.name}</span>
                  <span className="bill-item-qty">{item.quantity}x</span>
                </div>
                <div className="bill-item-price">
                  {formatPrice(item.price * item.quantity)}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Interactive Split Bill Section */}
        <div className="split-bill-card">
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <Users size={15} color="var(--primary)" /> Split Across Guests
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              {splitCount === 1 ? 'Single payer' : `Split into ${splitCount} equal shares`}
            </div>
          </div>
          <div className="split-counter-controls">
            <button
              onClick={() => { setSplitCount(Math.max(1, splitCount - 1)); sound.playTap(); }}
              className="split-control-btn touch-target"
              aria-label="Decrease split guests"
            >
              <Minus size={14} />
            </button>
            <span style={{ fontWeight: 800, fontSize: '0.9rem', minWidth: '22px', textAlign: 'center' }}>
              {splitCount}
            </span>
            <button
              onClick={() => { setSplitCount(splitCount + 1); sound.playTap(); }}
              className="split-control-btn touch-target"
              aria-label="Increase split guests"
            >
              <Plus size={14} />
            </button>
          </div>
        </div>

        {/* Interactive Service Tip Selector */}
        <div className="tip-selector-container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-muted)' }}>
              Add Service Tip:
            </span>
            {tipPercent > 0 && (
              <span style={{ fontSize: '0.78rem', color: 'var(--primary)', fontWeight: 700 }}>
                +{formatPrice(tipAmount)}
              </span>
            )}
          </div>
          <div className="tip-pills-grid">
            {[0, 5, 10, 15].map(pct => (
              <button
                key={pct}
                type="button"
                onClick={() => { setTipPercent(pct); sound.playTap(); }}
                className={`tip-pill-btn touch-target ${tipPercent === pct ? 'active' : ''}`}
              >
                <span>{pct === 0 ? 'No Tip' : `${pct}%`}</span>
                <span style={{ fontSize: '0.68rem', opacity: 0.85 }}>
                  {pct === 0 ? '0' : formatPrice((tableTotalRaw * pct) / 100)}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Real-time Summary Breakdown */}
        <div className="bill-summary-breakdown">
          <div className="bill-summary-line">
            <span>Dishes Subtotal ({consolidatedItems.reduce((s, i) => s + i.quantity, 0)} items):</span>
            <span style={{ color: 'var(--text-main)', fontWeight: 600 }}>{formatPrice(tableTotalRaw)}</span>
          </div>
          <div className="bill-summary-line">
            <span>Taxes & GST (Included):</span>
            <span style={{ color: 'var(--text-main)' }}>{formatPrice((tableTotalRaw * 0.05))} (5%)</span>
          </div>
          <div className="bill-summary-line">
            <span>Staff Tip ({tipPercent}%):</span>
            <span style={{ color: 'var(--text-main)', fontWeight: 600 }}>{formatPrice(tipAmount)}</span>
          </div>
          <div className="bill-grand-total-row">
            <span>Grand Total:</span>
            <span className="text-gradient">{formatPrice(grandTotal)}</span>
          </div>
          {splitCount > 1 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--accent)', fontWeight: 800, fontSize: '0.95rem', marginTop: '0.35rem', paddingTop: '0.35rem', borderTop: '1px dashed rgba(255,255,255,0.1)' }}>
              <span>Per Person ({splitCount}x):</span>
              <span>{formatPrice(perPersonAmount)}</span>
            </div>
          )}
        </div>

        {/* UPI / QR Payment Card */}
        <div className="upi-payment-box">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: 'var(--text-main)', fontWeight: 700, fontSize: '0.9rem' }}>
            <QrCode size={18} color="var(--primary)" />
            <span>Scan to Pay via Any UPI App</span>
          </div>

          {paymentDetails.qrImageUrl ? (
            <div className="upi-qr-frame">
              <img src={paymentDetails.qrImageUrl} alt="Payment QR Code" />
            </div>
          ) : (
            <div className="upi-qr-frame" style={{ flexDirection: 'column', color: '#000', fontSize: '0.8rem', textAlign: 'center' }}>
              <QrCode size={64} color="#000" />
              <span style={{ fontWeight: 700, marginTop: '0.4rem' }}>{paymentDetails.upiId || 'merchant@upi'}</span>
            </div>
          )}

          {/* Quick UPI Intent Link for Mobile & Copy Button */}
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {paymentDetails.paymentUrl && (
              <a
                href={paymentDetails.paymentUrl}
                className="btn btn-success touch-target"
                style={{ width: '100%', padding: '0.65rem', fontSize: '0.88rem', fontWeight: 800, textAlign: 'center', textDecoration: 'none' }}
              >
                ⚡ Open UPI App to Pay {formatPrice(perPersonAmount)}
              </a>
            )}

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', background: 'var(--surface-badge)', padding: '0.4rem 0.65rem', borderRadius: '8px', justifyContent: 'space-between', border: '1px solid var(--glass-border)' }}>
              <span style={{ fontFamily: 'monospace', fontSize: '0.75rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--text-muted)' }}>
                {paymentDetails.paymentUrl || `upi://pay?pa=${paymentDetails.upiId}&am=${grandTotal}`}
              </span>
              <button
                onClick={handleCopy}
                className="touch-target"
                style={{ background: 'none', border: 'none', color: 'var(--accent)', cursor: 'pointer', padding: '0.2rem', display: 'flex', flexShrink: 0, minHeight: '32px', minWidth: '32px' }}
                title="Copy Payment Link"
                aria-label="Copy Payment Link"
              >
                {copied ? <Check size={16} color="var(--success)" /> : <Copy size={16} />}
              </button>
            </div>
          </div>
        </div>

        {/* Digital Bill Receipt Dispatch Suite */}
        <div style={{ borderTop: '1px solid var(--glass-border)', paddingTop: '1.15rem' }}>
          {/* Primary Quick PDF Share Action */}
          <button
            type="button"
            onClick={handleSharePdf}
            className="btn btn-primary touch-target"
            style={{ width: '100%', padding: '0.65rem 1rem', fontSize: '0.9rem', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', marginBottom: '1.15rem' }}
            title="Share official PDF Invoice directly to WhatsApp, Telegram, AirDrop, or other apps"
          >
            <Share2 size={17} />
            <span>Share Bill as PDF</span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.75rem' }}>
            <FileDown size={16} color="var(--primary)" />
            <h5 style={{ margin: 0, fontSize: '0.92rem' }}>Send or Download Invoice</h5>
          </div>

          {/* 
          // Mode Selector Tabs (Commented out WhatsApp/SMS)
          <div className="digital-receipt-tabs-bar">
            <button
              type="button"
              onClick={() => { setReceiptTab('phone'); sound.playTap(); }}
              className={`touch-target ${receiptTab === 'phone' ? 'btn btn-primary' : 'btn btn-secondary'}`}
              style={{ padding: '0.4rem 0.6rem', fontSize: '0.8rem', gap: '0.35rem' }}
            >
              <Phone size={14} /> Mobile Phone
            </button>
            <button
              type="button"
              onClick={() => { setReceiptTab('email'); sound.playTap(); }}
              className={`touch-target ${receiptTab === 'email' ? 'btn btn-primary' : 'btn btn-secondary'}`}
              style={{ padding: '0.4rem 0.6rem', fontSize: '0.8rem', gap: '0.35rem' }}
            >
              <Mail size={14} /> Email ID
            </button>
          </div>
          */}

          {/* 
          // PHONE / WHATSAPP / SMS SENDER (Commented out)
          {receiptTab === 'phone' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              <div className="input-group">
                <label style={{ fontSize: '0.75rem' }}>Customer Mobile Number</label>
                <div style={{ position: 'relative' }}>
                  <Phone size={15} color="var(--text-muted)" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="tel"
                    className="input-field"
                    style={{ paddingLeft: '2.4rem', fontSize: '0.85rem', height: '40px' }}
                    placeholder="e.g. 9876543210 or +91..."
                    value={receiptPhone}
                    onChange={e => setReceiptPhone(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={handleSendWhatsApp}
                  className="btn btn-outline touch-target"
                  style={{ borderColor: 'var(--success)', color: 'var(--success)', padding: '0.5rem', fontSize: '0.8rem', gap: '0.4rem' }}
                >
                  <MessageSquare size={15} /> Send WhatsApp
                </button>
                <button
                  type="button"
                  onClick={handleSendSMS}
                  className="btn btn-secondary touch-target"
                  style={{ padding: '0.5rem', fontSize: '0.8rem', gap: '0.4rem' }}
                >
                  <Phone size={15} /> Send via SMS
                </button>
              </div>
            </div>
          {/* EMAIL SENDER */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            <div className="input-group">
              <label style={{ fontSize: '0.75rem' }}>Customer Email Address</label>
              <div style={{ position: 'relative' }}>
                <Mail size={15} color="var(--text-muted)" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="email"
                  className="input-field"
                  style={{ paddingLeft: '2.4rem', fontSize: '0.85rem', height: '40px' }}
                  placeholder="e.g. customer@example.com"
                  value={receiptEmail}
                  onChange={e => setReceiptEmail(e.target.value)}
                />
              </div>
            </div>

            <div style={{ background: 'rgba(224, 168, 77, 0.1)', border: '1px solid rgba(224, 168, 77, 0.3)', padding: '0.45rem 0.65rem', borderRadius: '8px', fontSize: '0.75rem', color: 'var(--primary)' }}>
              📄 Generates official itemized <strong>PDF Tax Invoice</strong> for customer.
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              <button
                type="button"
                onClick={() => handleSendEmail('gmail')}
                className="btn btn-primary touch-target"
                style={{ width: '100%', padding: '0.55rem', fontSize: '0.82rem', gap: '0.45rem', background: '#ea4335', borderColor: '#ea4335', color: '#fff' }}
                title="Generate PDF & open pre-filled bill in Gmail web composer"
              >
                <Mail size={15} /> Send PDF Bill to Gmail
              </button>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.45rem' }}>
                <button
                  type="button"
                  onClick={() => handleSendEmail('mailto')}
                  className="btn btn-secondary touch-target"
                  style={{ padding: '0.45rem', fontSize: '0.78rem', gap: '0.35rem' }}
                  title="Generate PDF & open system default mail app"
                >
                  <Mail size={14} /> Mail App
                </button>
                <button
                  type="button"
                  onClick={() => handleSendEmail('outlook')}
                  className="btn btn-secondary touch-target"
                  style={{ padding: '0.45rem', fontSize: '0.78rem', gap: '0.35rem' }}
                  title="Generate PDF & open in Outlook web composer"
                >
                  <Mail size={14} /> Outlook Web
                </button>
              </div>
            </div>
          </div>

          {/* Auxiliary Download PDF, Print & Copy Actions */}
          <div className="receipt-action-grid">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="btn btn-primary touch-target"
              style={{ padding: '0.45rem', fontSize: '0.76rem', gap: '0.3rem', background: 'rgba(224, 168, 77, 0.2)', borderColor: 'var(--primary)', color: 'var(--primary)' }}
              title="Download official PDF Tax Invoice directly"
            >
              <FileDown size={14} /> Download PDF
            </button>
            <button
              type="button"
              onClick={handlePrintReceipt}
              className="btn btn-secondary touch-target"
              style={{ padding: '0.45rem', fontSize: '0.76rem', gap: '0.3rem' }}
              title="Print or Save PDF invoice"
            >
              <Printer size={14} /> Print
            </button>
            <button
              type="button"
              onClick={handleCopyReceipt}
              className="btn btn-secondary touch-target"
              style={{ padding: '0.45rem', fontSize: '0.76rem', gap: '0.3rem' }}
              title="Copy itemized bill text"
            >
              {receiptCopied ? <Check size={14} color="var(--success)" /> : <Copy size={14} />}
              <span>{receiptCopied ? 'Copied!' : 'Copy Bill'}</span>
            </button>
          </div>

          {/* Collapsible Receipt Preview */}
          <div style={{ marginTop: '0.75rem' }}>
            <button
              type="button"
              onClick={() => { setShowReceiptPreview(!showReceiptPreview); sound.playTap(); }}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                fontSize: '0.75rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.3rem',
                padding: '0.2rem 0'
              }}
            >
              <FileText size={13} />
              <span>{showReceiptPreview ? 'Hide itemized receipt preview' : 'View itemized receipt preview'}</span>
              {showReceiptPreview ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>

            {showReceiptPreview && (
              <div style={{ marginTop: '0.5rem', background: '#000', color: '#10b981', padding: '0.75rem', borderRadius: '8px', fontFamily: 'monospace', fontSize: '0.72rem', whiteSpace: 'pre-wrap', lineHeight: 1.3, maxHeight: '200px', overflowY: 'auto', border: '1px solid var(--glass-border)' }}>
                {receiptContent}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderOrderTrackerContent = (isModalMode = false) => (
    <>
      {/* List of active orders for this table */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.25rem', maxHeight: isModalMode ? '52dvh' : '350px', overflowY: 'auto' }}>
        {tableOrders.map(order => {
          let timeRemaining = null;
          if (order.status === 'preparing' && order.prepStartTime) {
            const elapsedMs = now - order.prepStartTime;
            const totalPrepMs = (order.totalPrepTime || 10) * 60 * 1000;
            const remainingMs = Math.max(0, totalPrepMs - elapsedMs);
            const mins = Math.floor(remainingMs / 60000);
            const secs = Math.floor((remainingMs % 60000) / 1000);
            timeRemaining = `${mins}:${secs.toString().padStart(2, '0')}`;
          }

          const steps = ['pending', 'preparing', 'ready', 'delivered'];
          const currentStepIdx = steps.indexOf(order.status);

          return (
            <div key={order.id} className="glass-panel" style={{ padding: '0.95rem', background: 'var(--surface-subtle)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem', gap: '0.5rem' }}>
                <span style={{ fontWeight: 800, fontSize: '0.95rem' }}>Order #{order.id.slice(-4)}</span>
                <span className={`badge badge-${order.status}`} style={{ textTransform: 'capitalize' }}>{order.status}</span>
              </div>

              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.7rem' }}>
                {order.items.map(i => `${i.quantity}x ${i.name}`).join(', ')}
              </div>

              {/* Visual Stepper */}
              <div className="order-stepper" aria-label={`Order status: ${order.status}`}>
                {steps.map((st, idx) => (
                  <div key={st} className={`step-item ${idx <= currentStepIdx ? 'completed' : ''} ${idx === currentStepIdx ? 'active' : ''}`}>
                    <div className="step-circle">
                      {idx < currentStepIdx ? <CheckCircle2 size={15} /> : idx + 1}
                    </div>
                    <span className="step-label" style={{ textTransform: 'capitalize' }}>{st}</span>
                  </div>
                ))}
              </div>

              {timeRemaining && (
                <div style={{ marginTop: '0.7rem', background: 'rgba(6, 182, 212, 0.14)', border: '1px solid rgba(6, 182, 212, 0.3)', padding: '0.4rem 0.7rem', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--accent)', fontSize: '0.82rem', fontWeight: 700 }}>
                  <span>Chef Preparing Order...</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Clock size={14} /> {timeRemaining}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Close Table & Split Bill Action */}
      {!isTableClosed ? (
        <button 
          onClick={() => {
            sound.playTap();
            setIsTableClosed(true);
            setIsTrackerModalOpen(false);
            setIsBillModalOpen(true);
          }}
          className={`btn ${allDelivered ? 'btn-danger' : 'btn-primary'} touch-target`}
          style={{ width: '100%' }}
          aria-label="Request bill and settle payment"
        >
          <CreditCard size={18} /> Request Bill & Pay ({formatPrice(tableTotalRaw)})
        </button>
      ) : isModalMode ? (
        <button
          onClick={() => {
            sound.playTap();
            setIsTrackerModalOpen(false);
            setIsBillModalOpen(true);
          }}
          className="btn btn-primary touch-target"
          style={{ width: '100%' }}
        >
          <CreditCard size={18} /> View Bill & Pay ({formatPrice(tableTotalRaw)})
        </button>
      ) : (
        renderBillingModule(false)
      )}
    </>
  );

  return (
    <div className="container animate-fade-in page-bottom-spacer">
      
      {/* Sleek Dining Table Header Banner */}
      <div className="glass user-header-glass" style={{ padding: '0.85rem 1.25rem', marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.65rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', minWidth: 0 }}>
          <div className="table-badge-header" style={{ background: 'linear-gradient(135deg, var(--primary), var(--secondary))', color: 'var(--on-primary)', padding: '0.4rem 0.8rem', borderRadius: '11px', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '0.4rem', boxShadow: '0 4px 12px var(--primary-glow)', fontSize: '0.86rem', whiteSpace: 'nowrap' }}>
            <Sparkles size={14} />
            <span>Table {tableNo}</span>
          </div>
          {table && (
            <span style={{ fontSize: '0.75rem', background: 'var(--surface-badge)', padding: '0.25rem 0.55rem', borderRadius: '9999px', display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontWeight: 600, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
              <Users size={12} /> {table.capacity || 4} Seats
            </span>
          )}
        </div>

        <div className="user-header-right">
          {/* Quick Call Waiter Header Action (Shown only when enabled by Admin) */}
          {waiterCallEnabled && (
            <button 
              onClick={() => { setIsServiceModalOpen(true); sound.playTap(); }}
              className="btn btn-secondary touch-target"
              style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', minHeight: '36px', borderColor: 'rgba(217, 119, 6, 0.45)', whiteSpace: 'nowrap' }}
              aria-label="Call Waiter or Request Assistance"
            >
              <Bell size={14} color="var(--warning)" className="animate-bell-ring" />
              <span>Call Waiter</span>
            </button>
          )}

          {/* Quick Cart Drawer Icon (Desktop only since mobile has sticky bottom cart bar) */}
          {cartItemCount > 0 && (
            <button
              onClick={() => { setIsCartDrawerOpen(true); sound.playTap(); }}
              className="btn btn-primary touch-target mobile-hide"
              style={{ padding: '0.4rem 0.8rem', fontSize: '0.82rem', minHeight: '36px', alignItems: 'center', gap: '0.35rem' }}
              aria-label="Open Cart Drawer"
            >
              <ShoppingCart size={15} />
              <span>{cartItemCount}</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Grid: Menu vs Cart/Status Drawer */}
      <div className="user-layout-grid">
        {/* Left Main Column: Search, Filter Tabs & Food Cards */}
        <div>
          {/* Active Order Quick Tracker for Mobile */}
          {tableOrders.length > 0 && (
            <div className="glass mobile-only-order-banner" style={{ padding: '0.7rem 0.85rem', marginBottom: '0.85rem', borderLeft: '4px solid var(--accent)', justifyContent: 'space-between', alignItems: 'center', borderRadius: '12px', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0, flex: '1 1 160px' }}>
                <Clock size={16} color="var(--accent)" className="animate-pulse" style={{ flexShrink: 0 }} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 800, fontSize: '0.84rem' }}>Table {tableNo} Active ({tableOrders.length} {tableOrders.length === 1 ? 'order' : 'orders'})</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    {allDelivered ? 'Delivered! Ready for bill & payment.' : 'Kitchen is preparing your dishes.'}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.4rem', flexShrink: 0 }}>
                <button 
                  onClick={() => {
                    setIsTrackerModalOpen(true);
                    sound.playTap();
                  }}
                  className="btn btn-primary touch-target"
                  style={{ padding: '0.35rem 0.65rem', fontSize: '0.74rem', gap: '0.28rem', minHeight: '34px' }}
                  aria-label="Open live order tracker"
                >
                  <Clock size={13} />
                  <span>Track Live</span>
                </button>
                <button 
                  onClick={() => {
                    setIsBillModalOpen(true);
                    setIsTableClosed(true);
                    sound.playTap();
                  }}
                  className="btn btn-secondary touch-target"
                  style={{ padding: '0.35rem 0.65rem', fontSize: '0.74rem', gap: '0.28rem', minHeight: '34px' }}
                  aria-label="View bill and settlement modal"
                >
                  <CreditCard size={13} color="var(--primary)" />
                  <span>Bill</span>
                </button>
              </div>
            </div>
          )}

          {/* Search & Filter Bar */}
          <div className="glass user-search-filter-wrap" style={{ padding: '0.85rem 1rem', marginBottom: '1.15rem', display: 'flex', gap: '0.65rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <div className="user-search-input-box" style={{ flex: 1, minWidth: '220px', position: 'relative' }}>
              <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
              <input 
                ref={searchInputRef}
                type="text" 
                className="input-field" 
                style={{ paddingLeft: '2.5rem', paddingRight: searchQuery ? '2.5rem' : '1rem', height: '42px', fontSize: '0.9rem' }}
                placeholder="Search food, drinks, desserts..." 
                aria-label="Search menu items"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '0.2rem', display: 'flex', alignItems: 'center' }}
                  aria-label="Clear search"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            {/* Dietary Toggle Chips */}
            <div className="dietary-chips-group" style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
              <button 
                onClick={() => { 
                  const nextVal = !filterVeg;
                  setFilterVeg(nextVal); 
                  if (nextVal) setFilterNonVeg(false);
                  sound.playTap(); 
                }}
                className={`dietary-chip ${filterVeg ? 'dietary-veg' : ''} touch-target`}
                style={{ opacity: filterVeg ? 1 : 0.7, padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
                aria-pressed={filterVeg}
              >
                🌱 Veg Only
              </button>
              <button 
                onClick={() => { 
                  const nextVal = !filterNonVeg;
                  setFilterNonVeg(nextVal); 
                  if (nextVal) setFilterVeg(false);
                  sound.playTap(); 
                }}
                className={`dietary-chip ${filterNonVeg ? 'dietary-nonveg' : ''} touch-target`}
                style={{ opacity: filterNonVeg ? 1 : 0.7, padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
                aria-pressed={filterNonVeg}
              >
                🍗 Non-Veg Only
              </button>
              <button 
                onClick={() => { setFilterSpicy(!filterSpicy); sound.playTap(); }}
                className={`dietary-chip ${filterSpicy ? 'dietary-spicy' : ''} touch-target`}
                style={{ 
                  opacity: filterSpicy ? 1 : 0.7, 
                  padding: '0.4rem 0.75rem', 
                  fontSize: '0.8rem',
                  ...(filterSpicy ? { background: 'rgba(249, 115, 22, 0.15)', color: '#f97316', border: '1px solid rgba(249, 115, 22, 0.4)' } : {})
                }}
                aria-pressed={filterSpicy}
              >
                🌶️ Spicy Only
              </button>
              <button 
                onClick={() => { setFilterGF(!filterGF); sound.playTap(); }}
                className={`dietary-chip ${filterGF ? 'allergen-tag-gf' : ''} touch-target`}
                style={{ opacity: filterGF ? 1 : 0.7, padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
                aria-pressed={filterGF}
              >
                🌾 Gluten Free
              </button>
              {(filterVeg || filterNonVeg || filterSpicy || filterGF) && (
                <button
                  onClick={() => { setFilterVeg(false); setFilterNonVeg(false); setFilterSpicy(false); setFilterGF(false); sound.playTap(); }}
                  style={{ background: 'none', border: 'none', color: 'var(--accent)', fontSize: '0.78rem', cursor: 'pointer', padding: '0.3rem 0.5rem', fontWeight: 600 }}
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* Sticky Category Tabs */}
          <div className="category-filter-bar" role="tablist" aria-label="Food Categories" style={{ marginBottom: '1.25rem' }}>
            {categories.map(cat => {
              const count = cat === 'All' ? menu.length : menu.filter(m => m.category === cat).length;
              return (
                <button
                  key={cat}
                  role="tab"
                  aria-selected={selectedCategory === cat}
                  onClick={() => { setSelectedCategory(cat); sound.playTap(); }}
                  className={`category-pill touch-target ${selectedCategory === cat ? 'active' : ''}`}
                >
                  {cat} <span style={{ opacity: 0.85, fontSize: '0.72rem', background: selectedCategory === cat ? 'rgba(255,255,255,0.22)' : 'var(--surface-badge)', padding: '0.1rem 0.4rem', borderRadius: '9999px' }}>{count}</span>
                </button>
              );
            })}
          </div>

          {/* Food Cards List / Grid */}
          <div className="food-items-container">
            {filteredMenu.map(item => {
              const cartItem = cart.find(c => c.id === item.id);
              const qty = cartItem ? cartItem.quantity : 0;

              return (
                <div key={item.id} className="glass glass-interactive modern-food-item-card" style={{ opacity: item.inStock ? 1 : 0.6 }}>
                  {/* Left Side: Food Info */}
                  <div className="food-item-info">
                    <div className="food-item-header">
                      {/* Veg / Non-Veg Indicator Emblem */}
                      <span className={`veg-symbol ${item.isVeg ? 'veg' : 'non-veg'}`} title={item.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}>
                        <span className="veg-symbol-dot" />
                      </span>
                      {item.isSpicy && <span className="dietary-mini-chip">🌶️ Spicy</span>}
                      {item.isGF && <span className="dietary-mini-chip">🌾 GF</span>}
                      <span className="food-prep-pill">
                        <Clock size={11} color="var(--accent)" /> {item.prepTime || 10}m
                      </span>
                    </div>

                    <div className="food-title-row">
                      <h4 className="food-item-title">{item.name}</h4>
                      <button
                        onClick={() => { setSelectedItemModal(item); sound.playTap(); }}
                        className="btn-info-icon touch-target"
                        title="View details & allergens"
                        aria-label={`View details for ${item.name}`}
                      >
                        <Info size={16} />
                      </button>
                    </div>

                    <div className="food-item-price text-gradient">
                      {formatPrice(item.price)}
                    </div>

                    <p className="food-item-desc">
                      {item.description || 'Prepared fresh on order by our executive chef.'}
                    </p>
                  </div>

                  {/* Right Side: Food Image & Add / Stepper Button */}
                  <div className="food-item-media-wrap">
                    <div className="food-item-img-box">
                      <img
                        src={item.image}
                        alt={item.name}
                        loading="lazy"
                        className="food-item-img"
                        onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80'; }}
                      />
                      {!item.inStock && (
                        <div className="sold-out-overlay">
                          <span>SOLD OUT</span>
                        </div>
                      )}
                    </div>

                    {/* Action Stepper Box */}
                    <div className="food-item-action-box">
                      {qty === 0 ? (
                        <button
                          onClick={() => addToCart(item)}
                          disabled={!item.inStock}
                          className="btn-add-food touch-target"
                          aria-label={`Add ${item.name} to cart`}
                        >
                          <Plus size={14} /> ADD
                        </button>
                      ) : (
                        <div className="food-stepper-box">
                          <button
                            onClick={() => removeFromCart(item.id)}
                            className="stepper-btn touch-target"
                            aria-label={`Decrease ${item.name} quantity`}
                          >
                            <Minus size={13} />
                          </button>
                          <span className="stepper-qty">{qty}</span>
                          <button
                            onClick={() => addToCart(item)}
                            className="stepper-btn touch-target"
                            aria-label={`Increase ${item.name} quantity`}
                          >
                            <Plus size={13} />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                </div>
              );
            })}
          </div>

          {filteredMenu.length === 0 && (
            <div className="glass-panel" style={{ padding: '4rem 2rem', textAlign: 'center', marginTop: '2rem' }}>
              <Filter size={48} color="var(--text-muted)" style={{ opacity: 0.75, marginBottom: '1rem' }} />
              <h3 style={{ color: 'var(--text-muted)' }}>No food items match your filter</h3>
              <p style={{ color: 'var(--text-dim)', fontSize: '0.9rem', marginTop: '0.5rem' }}>Try searching for a different keyword or resetting filters.</p>
            </div>
          )}
        </div>

        {/* Right Sticky Column: Cart & Table Order Timeline */}
        <div id="user-order-stepper-anchor" className="user-cart-sidebar" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {/* Cart Card (Desktop sidebar only; mobile uses sticky bottom cart bar + bottom-sheet drawer) */}
          {!isTableClosed && (
            <div className="glass desktop-only-cart" style={{ padding: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <ShoppingCart color="var(--primary)" size={22} />
                  <h3 style={{ margin: 0, fontSize: '1.3rem' }}>Your Cart</h3>
                </div>
                {cartItemCount > 0 && (
                  <span className="badge badge-preparing">{cartItemCount} items</span>
                )}
              </div>

              {cart.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2.5rem 0', color: 'var(--text-muted)' }}>
                  <ShoppingCart size={40} color="var(--text-muted)" style={{ opacity: 0.75, marginBottom: '0.75rem' }} />
                  <p style={{ fontSize: '0.95rem' }}>Your cart is empty.</p>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>Select delicious dishes from the menu!</span>
                </div>
              ) : (
                <>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.25rem', maxHeight: '300px', overflowY: 'auto' }}>
                    {cart.map(item => (
                      <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--surface-subtle)', border: '1px solid var(--glass-border)', padding: '0.75rem', borderRadius: '12px' }}>
                        <div style={{ flex: 1, paddingRight: '0.5rem', minWidth: 0 }}>
                          <h5 style={{ margin: 0, fontSize: '0.95rem' }}>{item.name}</h5>
                          <span style={{ color: 'var(--primary)', fontSize: '0.85rem', fontWeight: 700 }}>{formatPrice(item.price * item.quantity)}</span>
                        </div>
                        
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', background: 'var(--bg-dark)', border: '1px solid var(--glass-border)', padding: '0.15rem 0.3rem', borderRadius: '8px' }}>
                          <button 
                            onClick={() => removeFromCart(item.id)} 
                            style={{ background: 'none', border: 'none', color: 'var(--text-main)', cursor: 'pointer', padding: '0.3rem', display: 'flex', alignItems: 'center', justifyContent: 'center', minWidth: '28px', minHeight: '28px' }}
                            aria-label={`Decrease ${item.name} in cart`}
                          >
                            <Minus size={14} />
                          </button>
                          <span style={{ fontWeight: 700, fontSize: '0.85rem', minWidth: '18px', textAlign: 'center', color: 'var(--text-main)' }}>{item.quantity}</span>
                          <button 
                            onClick={() => addToCart(item)} 
                            style={{ background: 'none', border: 'none', color: 'var(--text-main)', cursor: 'pointer', padding: '0.3rem', display: 'flex', alignItems: 'center', justifyContent: 'center', minWidth: '28px', minHeight: '28px' }}
                            aria-label={`Increase ${item.name} in cart`}
                          >
                            <Plus size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Instruction Presets */}
                  <div style={{ marginBottom: '1rem' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
                      QUICK KITCHEN PRESETS:
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                      {instructionPresets.map(preset => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => addInstructionPreset(preset)}
                          className={`preset-instruction-btn ${cartNotes.includes(preset) ? 'active' : ''}`}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Chef Notes input */}
                  <div className="input-group" style={{ marginBottom: '1.25rem' }}>
                    <label style={{ fontSize: '0.75rem' }}>Custom Note for Kitchen</label>
                    <input 
                      type="text" 
                      className="input-field" 
                      style={{ padding: '0.6rem 0.8rem', fontSize: '0.85rem' }}
                      placeholder="e.g. Extra sauce, no onions..." 
                      value={cartNotes}
                      onChange={e => setCartNotes(e.target.value)}
                    />
                  </div>

                  <div style={{ borderTop: '1px solid var(--glass-border)', paddingTop: '1rem', marginBottom: '1.25rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '1.25rem' }}>
                      <span>Subtotal</span>
                      <span className="text-gradient">{formatPrice(cartTotal)}</span>
                    </div>
                  </div>

                  <button 
                    onClick={handleOrder}
                    className="btn btn-primary touch-target" 
                    style={{ width: '100%' }}
                  >
                    <Send size={18} /> Place Order Now
                  </button>
                </>
              )}
            </div>
          )}

          {/* Table Live Orders & Status Stepper (Desktop sidebar; mobile uses floating side button & bottom sheet) */}
          {tableOrders.length > 0 && (
            <div className="glass desktop-only-tracker" style={{ padding: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1.25rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.75rem' }}>
                <Clock color="var(--accent)" size={22} />
                <h3 style={{ margin: 0, fontSize: '1.3rem' }}>Live Order Tracker</h3>
              </div>
              {renderOrderTrackerContent(false)}
            </div>
          )}

        </div>

      </div>

      {/* Floating Call Waiter Button (Only shown when enabled by Admin) */}
      {waiterCallEnabled && (
        <button 
          onClick={() => { setIsServiceModalOpen(true); sound.playTap(); }}
          className={`call-waiter-btn touch-target ${cart.length > 0 && !isTableClosed ? 'has-cart' : ''}`}
          aria-label="Request Table Service"
        >
          <Bell size={17} />
          <span>Call Waiter</span>
        </button>
      )}

      {/* Floating Mobile Cart Bar */}
      {cart.length > 0 && !isTableClosed && (
        <div className="mobile-cart-float-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0 }}>
            <div className="cart-bar-badge">
              {cartItemCount}
            </div>
            <div style={{ minWidth: 0 }}>
              <div className="cart-bar-sub">{cartItemCount === 1 ? '1 Item Added' : `${cartItemCount} Items Added`}</div>
              <div className="cart-bar-total">{formatPrice(cartTotal)}</div>
            </div>
          </div>
          <button 
            onClick={() => {
              setIsCartDrawerOpen(true);
              sound.playTap();
            }}
            className="cart-bar-cta"
          >
            <ShoppingCart size={16} /> View Cart
          </button>
        </div>
      )}

      {/* Slide-over Mobile Cart Drawer / Bottom Sheet */}
      {isCartDrawerOpen && (
        <div className="drawer-backdrop" onClick={() => setIsCartDrawerOpen(false)}>
          <div 
            className="drawer-panel" 
            onClick={e => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="mobile-cart-title"
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                <ShoppingCart color="var(--primary)" size={20} />
                <h3 id="mobile-cart-title" style={{ margin: 0, fontSize: '1.2rem' }}>Your Cart ({cartItemCount})</h3>
              </div>
              <button 
                onClick={() => setIsCartDrawerOpen(false)}
                className="btn btn-secondary btn-icon"
                style={{ minHeight: '36px', minWidth: '36px', padding: '0.4rem' }}
                aria-label="Close cart drawer"
              >
                <X size={18} />
              </button>
            </div>

            {cart.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2.5rem 0', color: 'var(--text-muted)' }}>
                <ShoppingCart size={44} color="var(--text-muted)" style={{ opacity: 0.7, marginBottom: '0.75rem' }} />
                <h4>Your cart is empty</h4>
                <p style={{ fontSize: '0.85rem' }}>Browse the menu and add dishes.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', flex: 1, minHeight: 0 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', overflowY: 'auto', flex: 1, maxHeight: '42dvh' }}>
                  {cart.map(item => (
                    <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--surface-subtle)', border: '1px solid var(--glass-border)', padding: '0.75rem', borderRadius: '12px', gap: '0.5rem' }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <h5 style={{ margin: 0, fontSize: '0.95rem' }}>{item.name}</h5>
                        <span style={{ color: 'var(--primary)', fontSize: '0.86rem', fontWeight: 700 }}>{formatPrice(item.price * item.quantity)}</span>
                      </div>
                      
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', background: 'var(--bg-dark)', border: '1px solid var(--glass-border)', padding: '0.15rem 0.3rem', borderRadius: '10px', flexShrink: 0 }}>
                        <button 
                          onClick={() => removeFromCart(item.id)} 
                          style={{ background: 'none', border: 'none', color: 'var(--text-main)', cursor: 'pointer', padding: '0.35rem', display: 'flex', alignItems: 'center', justifyContent: 'center', minWidth: '30px', minHeight: '30px' }}
                          aria-label={`Decrease ${item.name}`}
                        >
                          <Minus size={15} />
                        </button>
                        <span style={{ fontWeight: 800, fontSize: '0.92rem', minWidth: '20px', textAlign: 'center', color: 'var(--text-main)' }}>{item.quantity}</span>
                        <button 
                          onClick={() => addToCart(item)} 
                          style={{ background: 'none', border: 'none', color: 'var(--text-main)', cursor: 'pointer', padding: '0.35rem', display: 'flex', alignItems: 'center', justifyContent: 'center', minWidth: '30px', minHeight: '30px' }}
                          aria-label={`Increase ${item.name}`}
                        >
                          <Plus size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Instruction Presets */}
                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
                    QUICK PRESETS:
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                    {instructionPresets.map(preset => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => addInstructionPreset(preset)}
                        className={`preset-instruction-btn ${cartNotes.includes(preset) ? 'active' : ''}`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Chef Notes */}
                <div className="input-group">
                  <label style={{ fontSize: '0.8rem' }}>Kitchen Special Request</label>
                  <input 
                    type="text" 
                    className="input-field" 
                    placeholder="e.g. Extra napkins, sauce on side..." 
                    value={cartNotes}
                    onChange={e => setCartNotes(e.target.value)}
                  />
                </div>

                {/* Subtotal & Order */}
                <div style={{ borderTop: '1px solid var(--glass-border)', paddingTop: '1rem', marginTop: 'auto' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '1.35rem', marginBottom: '1rem' }}>
                    <span>Subtotal:</span>
                    <span className="text-gradient">{formatPrice(cartTotal)}</span>
                  </div>
                  <button 
                    onClick={handleOrder}
                    className="btn btn-primary touch-target" 
                    style={{ width: '100%', padding: '0.85rem' }}
                  >
                    <Send size={18} /> Place Order ({cartItemCount} items)
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Call Waiter / Service Request Modal (Only shown when enabled) */}
      {waiterCallEnabled && isServiceModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsServiceModalOpen(false)}>
          <div 
            className="modal-content" 
            style={{ maxWidth: '460px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.1rem' }} 
            onClick={e => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="service-modal-title"
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Bell size={22} color="var(--warning)" className="animate-bell-ring" />
                <h3 id="service-modal-title" style={{ fontSize: '1.35rem', margin: 0 }}>Call Table Service</h3>
              </div>
              <button 
                onClick={() => setIsServiceModalOpen(false)}
                className="btn btn-secondary btn-icon"
                aria-label="Close service dialog"
              >
                <X size={16} />
              </button>
            </div>

            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.5, margin: 0 }}>
              Need assistance for Table <strong>{tableNo}</strong>? Select your request type and staff will be notified immediately.
            </p>

            <form onSubmit={handleServiceSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '0.5rem' }}>
                {servicePresets.map(preset => (
                  <button
                    key={preset.title}
                    type="button"
                    onClick={() => { setServiceType(preset.title); sound.playTap(); }}
                    className={`btn ${serviceType === preset.title ? 'btn-primary' : 'btn-secondary'} touch-target`}
                    style={{ justifyContent: 'flex-start', gap: '0.75rem', padding: '0.65rem 1rem' }}
                  >
                    <span style={{ fontSize: '1.1rem' }}>{preset.icon}</span>
                    <span style={{ fontWeight: 600 }}>{preset.title}</span>
                  </button>
                ))}
              </div>

              <div className="input-group">
                <label style={{ fontSize: '0.8rem' }}>Additional Detail (Optional)</label>
                <input 
                  type="text" 
                  className="input-field" 
                  placeholder="e.g. 2 glasses of cold water..." 
                  value={serviceNote}
                  onChange={e => setServiceNote(e.target.value)}
                />
              </div>

              <button type="submit" className="btn btn-primary touch-target" style={{ width: '100%', marginTop: '0.5rem' }}>
                <Bell size={16} /> Notify Dining Staff
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Item Detail Modal */}
      {selectedItemModal && (
        <div className="modal-backdrop" onClick={() => setSelectedItemModal(null)}>
          <div 
            className="modal-content" 
            style={{ maxWidth: '500px', overflow: 'hidden', position: 'relative', padding: 0 }}
            onClick={e => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="item-modal-title"
          >
            <button 
              onClick={() => { setSelectedItemModal(null); sound.playTap(); }}
              style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'rgba(0,0,0,0.6)', border: 'none', color: 'white', borderRadius: '50%', padding: '0.5rem', cursor: 'pointer', zIndex: 10 }}
              aria-label="Close details modal"
            >
              <X size={20} />
            </button>

            <div style={{ height: '240px', width: '100%', overflow: 'hidden' }}>
              <img src={selectedItemModal.image} alt={selectedItemModal.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80'; }} />
            </div>

            <div style={{ padding: '1.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                <h3 id="item-modal-title" style={{ fontSize: '1.5rem', margin: 0 }}>{selectedItemModal.name}</h3>
                <span className="text-gradient" style={{ fontSize: '1.4rem', fontWeight: 800 }}>{formatPrice(selectedItemModal.price)}</span>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
                {selectedItemModal.isVeg ? (
                  <span className="dietary-chip dietary-veg">🌱 Vegetarian</span>
                ) : (
                  <span className="dietary-chip dietary-nonveg">🥩 Non-Vegetarian</span>
                )}
                {selectedItemModal.isSpicy && <span className="dietary-chip dietary-nonveg">🌶️ Spicy</span>}
                {selectedItemModal.isGF && <span className="allergen-tag allergen-tag-gf">🌾 Gluten-Free</span>}
                <span className="badge badge-preparing"><Clock size={12} /> {selectedItemModal.prepTime || 10} min prep</span>
              </div>

              <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: 1.6, marginBottom: '1.75rem' }}>
                {selectedItemModal.description}
              </p>

              <button 
                onClick={() => {
                  addToCart(selectedItemModal);
                  setSelectedItemModal(null);
                }}
                className="btn btn-primary touch-target"
                style={{ width: '100%' }}
              >
                <Plus size={18} /> Add to Cart ({formatPrice(selectedItemModal.price)})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Side Button for Live Order Tracker (Mobile / Tablet) */}
      {tableOrders.length > 0 && (
        <button
          type="button"
          onClick={() => {
            setIsTrackerModalOpen(true);
            sound.playTap();
          }}
          className="live-order-side-btn"
          aria-label={`View live orders (${tableOrders.length})`}
          title="View Live Order Tracker"
        >
          <span className="live-dot" />
          <Clock size={15} />
          <span className="side-btn-label">Live Order</span>
          <span className="side-btn-count">{tableOrders.length}</span>
        </button>
      )}

      {/* Live Order Tracker Bottom-Sheet Modal (Mobile / Tablet) */}
      {isTrackerModalOpen && tableOrders.length > 0 && (
        <div className="modal-backdrop" onClick={() => setIsTrackerModalOpen(false)}>
          <div
            className="modal-content"
            style={{ maxWidth: '500px', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}
            onClick={e => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="live-tracker-modal-title"
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.7rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Clock color="var(--accent)" size={20} className="animate-pulse" />
                <h3 id="live-tracker-modal-title" style={{ margin: 0, fontSize: '1.2rem' }}>
                  Live Order Tracker (Table {tableNo})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsTrackerModalOpen(false)}
                className="btn btn-secondary btn-icon"
                style={{ minHeight: '36px', minWidth: '36px', padding: '0.4rem' }}
                aria-label="Close live order tracker"
              >
                <X size={18} />
              </button>
            </div>

            {renderOrderTrackerContent(true)}
          </div>
        </div>
      )}

      {/* Dedicated Luxury Dining Bill & Settlement Modal */}
      {isBillModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsBillModalOpen(false)}>
          <div 
            className="modal-content glass-modal-mobile" 
            onClick={e => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="bill-settlement-modal-title"
            style={{ maxWidth: '560px', width: '100%', maxHeight: '92vh', overflowY: 'auto', padding: '1.5rem', borderRadius: '18px' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <CreditCard color="var(--primary)" size={22} />
                <h3 id="bill-settlement-modal-title" style={{ margin: 0, fontSize: '1.3rem' }}>Table {tableNo} Bill</h3>
              </div>
              <button 
                onClick={() => setIsBillModalOpen(false)}
                className="touch-target"
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '0.3rem' }}
                aria-label="Close bill modal"
              >
                <X size={20} />
              </button>
            </div>

            {/* Render Full Billing Content */}
            {renderBillingModule(true)}
          </div>
        </div>
      )}

      {/* Customer Dining Footer with Discreet Staff Portal Link */}
      <footer style={{
        marginTop: '3.5rem',
        paddingTop: '1.5rem',
        paddingBottom: '2rem',
        borderTop: '1px solid var(--glass-border)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '0.5rem',
        color: 'var(--text-muted)',
        fontSize: '0.78rem',
        textAlign: 'center'
      }}>
        <div>{paymentDetails.name || 'Restaurant Dining OS'} • Table {tableNo}</div>
        <Link
          to={`/r/${restaurantSlug || 'aura-dining'}/admin`}
          style={{
            color: 'var(--text-muted)',
            textDecoration: 'none',
            fontSize: '0.72rem',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.3rem',
            opacity: 0.5,
            transition: 'opacity 0.2s',
            marginTop: '0.25rem'
          }}
          onMouseEnter={e => e.currentTarget.style.opacity = '1'}
          onMouseLeave={e => e.currentTarget.style.opacity = '0.5'}
          title="Restaurant Manager / Staff Portal"
        >
          <Lock size={11} /> Staff Access
        </Link>
      </footer>

    </div>
  );
}

