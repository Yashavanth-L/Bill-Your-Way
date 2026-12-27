import { useState, useEffect } from 'react';
import { sound } from '../utils/sound';

export function useMenu() {
  const [menu, setMenu] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('restaurant_menu') || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const handleStorage = () => setMenu(JSON.parse(localStorage.getItem('restaurant_menu')));
    window.addEventListener('storage', handleStorage);
    window.addEventListener('menu_updated', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('menu_updated', handleStorage);
    };
  }, []);

  const addMenuItem = (item) => {
    const newMenu = [...menu, { ...item, id: Date.now().toString(), inStock: true }];
    localStorage.setItem('restaurant_menu', JSON.stringify(newMenu));
    window.dispatchEvent(new Event('menu_updated'));
  };

  const removeMenuItem = (id) => {
    const newMenu = menu.filter(item => item.id !== id);
    localStorage.setItem('restaurant_menu', JSON.stringify(newMenu));
    window.dispatchEvent(new Event('menu_updated'));
  };

  const updateMenuItem = (idOrItem, maybeUpdated) => {
    let targetId;
    let updates;
    if (typeof idOrItem === 'object' && idOrItem !== null) {
      targetId = idOrItem.id;
      updates = idOrItem;
    } else {
      targetId = idOrItem;
      updates = maybeUpdated || {};
    }
    const newMenu = (menu || []).map(item => 
      String(item.id) === String(targetId) ? { ...item, ...updates, id: item.id } : item
    );
    localStorage.setItem('restaurant_menu', JSON.stringify(newMenu));
    window.dispatchEvent(new Event('menu_updated'));
  };

  const toggleStockStatus = (id) => {
    const newMenu = menu.map(item => item.id === id ? { ...item, inStock: !item.inStock } : item);
    localStorage.setItem('restaurant_menu', JSON.stringify(newMenu));
    window.dispatchEvent(new Event('menu_updated'));
  };

  return { menu, addMenuItem, removeMenuItem, updateMenuItem, toggleStockStatus };
}

export function useOrders() {
  const [orders, setOrders] = useState(() => JSON.parse(localStorage.getItem('restaurant_orders')));

  useEffect(() => {
    const handleStorage = () => setOrders(JSON.parse(localStorage.getItem('restaurant_orders')));
    window.addEventListener('storage', handleStorage);
    window.addEventListener('orders_updated', handleStorage);
    
    const interval = setInterval(handleStorage, 1500);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('orders_updated', handleStorage);
      clearInterval(interval);
    };
  }, []);

  const placeOrder = (tableNo, items, note = '') => {
    const total = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const totalPrepTime = items.reduce((max, item) => Math.max(max, item.prepTime || 10), 0);
    
    const newOrder = {
      id: Date.now().toString(),
      tableNo,
      items,
      total,
      totalPrepTime,
      note,
      status: 'pending', // pending -> preparing -> ready -> delivered
      timestamp: new Date().toISOString()
    };

    const newOrders = [newOrder, ...orders];
    localStorage.setItem('restaurant_orders', JSON.stringify(newOrders));
    window.dispatchEvent(new Event('orders_updated'));
    sound.playOrderPlaced();
    sound.playKitchenAlert();
  };

  const updateOrderStatus = (orderId, status) => {
    const newOrders = orders.map(o => {
      if (o.id === orderId) {
        const updates = { status };
        if (status === 'preparing' && o.status !== 'preparing') {
          updates.prepStartTime = Date.now();
        }
        return { ...o, ...updates };
      }
      return o;
    });
    localStorage.setItem('restaurant_orders', JSON.stringify(newOrders));
    window.dispatchEvent(new Event('orders_updated'));
    sound.playTap();
  };

  const clearTable = (tableNo) => {
    const newOrders = orders.map(o => o.tableNo === tableNo ? { ...o, paid: true } : o);
    localStorage.setItem('restaurant_orders', JSON.stringify(newOrders));
    window.dispatchEvent(new Event('orders_updated'));
  };

  return { orders, placeOrder, updateOrderStatus, clearTable };
}

export function useTables() {
  const [tables, setTables] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('restaurant_tables') || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const handleStorage = () => {
      try {
        setTables(JSON.parse(localStorage.getItem('restaurant_tables') || '[]'));
      } catch {
        setTables([]);
      }
    };
    window.addEventListener('storage', handleStorage);
    window.addEventListener('tables_updated', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('tables_updated', handleStorage);
    };
  }, []);

  const addTable = (number, capacity = 4) => {
    if (tables.find(t => t.number === number)) return;
    const newTables = [
      ...tables, 
      { 
        id: Date.now().toString(), 
        number, 
        capacity: Math.max(1, parseInt(capacity, 10) || 4),
        token: Math.random().toString(36).substring(2, 15) 
      }
    ];
    localStorage.setItem('restaurant_tables', JSON.stringify(newTables));
    window.dispatchEvent(new Event('tables_updated'));
  };

  const updateTable = (id, updates) => {
    const newTables = tables.map(t => t.id === id ? { ...t, ...updates } : t);
    localStorage.setItem('restaurant_tables', JSON.stringify(newTables));
    window.dispatchEvent(new Event('tables_updated'));
  };

  const removeTable = (id) => {
    const newTables = tables.filter(t => t.id !== id);
    localStorage.setItem('restaurant_tables', JSON.stringify(newTables));
    window.dispatchEvent(new Event('tables_updated'));
  };

  const regenerateTableToken = (number) => {
    const newTables = tables.map(t => t.number.toString() === number.toString() ? { ...t, token: Math.random().toString(36).substring(2, 15) } : t);
    localStorage.setItem('restaurant_tables', JSON.stringify(newTables));
    window.dispatchEvent(new Event('tables_updated'));
  };

  return { tables, addTable, updateTable, removeTable, regenerateTableToken };
}

export function usePaymentDetails() {
  const [paymentDetails, setPaymentDetails] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('restaurant_payment_details') || '{"name":"","paymentUrl":"","qrImageUrl":""}');
    } catch {
      return { name: '', paymentUrl: '', qrImageUrl: '' };
    }
  });

  useEffect(() => {
    const handleStorage = () => {
      try {
        setPaymentDetails(JSON.parse(localStorage.getItem('restaurant_payment_details') || '{"name":"","paymentUrl":"","qrImageUrl":""}'));
      } catch {
        setPaymentDetails({ name: '', paymentUrl: '', qrImageUrl: '' });
      }
    };
    window.addEventListener('storage', handleStorage);
    window.addEventListener('payment_updated', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('payment_updated', handleStorage);
    };
  }, []);

  const updatePaymentDetails = (details) => {
    localStorage.setItem('restaurant_payment_details', JSON.stringify(details));
    setPaymentDetails(details);
    window.dispatchEvent(new Event('payment_updated'));
  };

  return { paymentDetails, updatePaymentDetails };
}

export function useCurrency() {
  const [currency, setCurrencyState] = useState(() => localStorage.getItem('restaurant_currency') || '₹');

  useEffect(() => {
    const handleStorage = () => setCurrencyState(localStorage.getItem('restaurant_currency') || '₹');
    window.addEventListener('storage', handleStorage);
    window.addEventListener('currency_updated', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('currency_updated', handleStorage);
    };
  }, []);

  const setCurrency = (symbol) => {
    localStorage.setItem('restaurant_currency', symbol);
    setCurrencyState(symbol);
    window.dispatchEvent(new Event('currency_updated'));
  };

  const formatPrice = (amount) => {
    const num = typeof amount === 'number' ? amount : parseFloat(amount) || 0;
    return `${currency}${num.toFixed(2)}`;
  };

  return { currency, setCurrency, formatPrice };
}

export function useServiceRequests() {
  const [requests, setRequests] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('restaurant_service_requests') || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const handleStorage = () => {
      try {
        setRequests(JSON.parse(localStorage.getItem('restaurant_service_requests') || '[]'));
      } catch {
        setRequests([]);
      }
    };
    window.addEventListener('storage', handleStorage);
    window.addEventListener('service_requests_updated', handleStorage);
    const interval = setInterval(handleStorage, 1500);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('service_requests_updated', handleStorage);
      clearInterval(interval);
    };
  }, []);

  const requestService = (tableNo, requestType = 'Waiter Assistance', customNote = '') => {
    const newReq = {
      id: Date.now().toString(),
      tableNo,
      requestType,
      customNote,
      status: 'pending',
      timestamp: new Date().toISOString()
    };
    const updated = [newReq, ...requests];
    localStorage.setItem('restaurant_service_requests', JSON.stringify(updated));
    window.dispatchEvent(new Event('service_requests_updated'));
    sound.playKitchenAlert();
    sound.announce(`Assistance requested for Table ${tableNo}: ${requestType}`);
    return newReq;
  };

  const resolveServiceRequest = (id) => {
    const updated = requests.map(r => r.id === id ? { ...r, status: 'resolved' } : r);
    localStorage.setItem('restaurant_service_requests', JSON.stringify(updated));
    window.dispatchEvent(new Event('service_requests_updated'));
    sound.playTap();
  };

  const clearResolvedRequests = () => {
    const updated = requests.filter(r => r.status !== 'resolved');
    localStorage.setItem('restaurant_service_requests', JSON.stringify(updated));
    window.dispatchEvent(new Event('service_requests_updated'));
    sound.playTap();
  };

  return { requests, requestService, resolveServiceRequest, clearResolvedRequests };
}

export function useRestaurantSettings() {
  const [settings, setSettings] = useState(() => {
    try {
      const stored = localStorage.getItem('restaurant_settings');
      return stored ? JSON.parse(stored) : { waiterCallEnabled: true, audioAnnouncements: true, restrictKitchenAdminAccess: false };
    } catch {
      return { waiterCallEnabled: true, audioAnnouncements: true, restrictKitchenAdminAccess: false };
    }
  });

  useEffect(() => {
    const handleStorage = () => {
      try {
        const stored = localStorage.getItem('restaurant_settings');
        setSettings(stored ? JSON.parse(stored) : { waiterCallEnabled: true, audioAnnouncements: true, restrictKitchenAdminAccess: false });
      } catch {
        setSettings({ waiterCallEnabled: true, audioAnnouncements: true, restrictKitchenAdminAccess: false });
      }
    };
    window.addEventListener('storage', handleStorage);
    window.addEventListener('restaurant_settings_updated', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('restaurant_settings_updated', handleStorage);
    };
  }, []);

  const updateSettings = (updates) => {
    const newSettings = { ...settings, ...updates };
    localStorage.setItem('restaurant_settings', JSON.stringify(newSettings));
    setSettings(newSettings);
    window.dispatchEvent(new Event('restaurant_settings_updated'));
  };

  const toggleWaiterCall = () => {
    const nextVal = !settings.waiterCallEnabled;
    updateSettings({ waiterCallEnabled: nextVal });
    return nextVal;
  };

  const toggleRestrictKitchenAdminAccess = () => {
    const nextVal = !settings.restrictKitchenAdminAccess;
    updateSettings({ restrictKitchenAdminAccess: nextVal });
    return nextVal;
  };

  return { 
    settings, 
    updateSettings, 
    toggleWaiterCall, 
    waiterCallEnabled: settings.waiterCallEnabled ?? true,
    toggleRestrictKitchenAdminAccess,
    restrictKitchenAdminAccess: Boolean(settings.restrictKitchenAdminAccess)
  };
}



