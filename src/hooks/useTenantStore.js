import { useState, useEffect, useCallback } from 'react';
import { sound } from '../utils/sound';
import { 
  isFirebaseConfigured, 
  cloudSaveRestaurant, 
  cloudDeleteRestaurant, 
  cloudSubscribeRestaurants, 
  cloudFetchRestaurants,
  cloudSubscribeMenu,
  cloudSaveMenu,
  cloudSubscribeOrders,
  cloudSaveOrders,
  cloudSubscribeTables,
  cloudSaveTables
} from '../services/firebase';

export const STARTER_MENUS = {
  FINE_DINING: [
    {
      id: 'fd-1',
      name: 'Cosmic Truffle Burger',
      price: 84.99,
      category: 'Mains',
      prepTime: 12,
      image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80',
      description: 'Angus beef patty with truffle aioli, aged cheddar & caramelized onions on a brioche bun.',
      isVeg: false,
      isSpicy: false,
      isGF: false,
      inStock: true
    },
    {
      id: 'fd-2',
      name: 'Nebula Loaded Fries',
      price: 76.99,
      category: 'Sides',
      prepTime: 8,
      image: 'https://images.unsplash.com/photo-1576107232684-1279f390859f?auto=format&fit=crop&w=600&q=80',
      description: 'Crispy seasoned fries smothered in melted jack cheese, jalapeños & house avocado drizzle.',
      isVeg: true,
      isSpicy: true,
      isGF: true,
      inStock: true
    },
    {
      id: 'fd-3',
      name: 'Galactic Berry Shake',
      price: 59.99,
      category: 'Drinks',
      prepTime: 5,
      image: 'https://images.unsplash.com/photo-1572490122747-3968b75bb8ef?auto=format&fit=crop&w=600&q=80',
      description: 'Creamy artisan vanilla gelato blended with wild berries & topped with galaxy sprinkles.',
      isVeg: true,
      isSpicy: false,
      isGF: true,
      inStock: true
    },
    {
      id: 'fd-4',
      name: 'Starlight Artisan Pizza',
      price: 120,
      category: 'Mains',
      prepTime: 15,
      image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=600&q=80',
      description: 'Wood-fired sourdough base with San Marzano tomatoes, fresh mozzarella, and basil oil.',
      isVeg: true,
      isSpicy: false,
      isGF: false,
      inStock: true
    },
    {
      id: 'fd-5',
      name: 'Firebird Spicy Wings',
      price: 120,
      category: 'Starters',
      prepTime: 10,
      image: 'https://images.unsplash.com/photo-1567620832903-9fc6debc209f?auto=format&fit=crop&w=600&q=80',
      description: 'Crispy jumbo wings tossed in smoked habanero glaze with blue cheese dipping sauce.',
      isVeg: false,
      isSpicy: true,
      isGF: false,
      inStock: true
    },
    {
      id: 'fd-6',
      name: 'Supernova Lava Cake',
      price: 69,
      category: 'Desserts',
      prepTime: 7,
      image: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=600&q=80',
      description: 'Warm Belgian dark chocolate lava cake served with espresso gelato.',
      isVeg: true,
      isSpicy: false,
      isGF: false,
      inStock: true
    }
  ],
  INDIAN_DELIGHT: [
    {
      id: 'ind-1',
      name: 'Paneer Butter Masala',
      price: 120,
      category: 'Curries',
      prepTime: 15,
      image: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=600&q=80',
      description: 'Cottage cheese simmered in rich creamy tomato and butter gravy with aromatic spices.',
      isVeg: true,
      isSpicy: false,
      isGF: true,
      inStock: true
    },
    {
      id: 'ind-2',
      name: 'Chicken Dum Biryani',
      price: 150,
      category: 'Rice & Biryani',
      prepTime: 18,
      image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80',
      description: 'Fragrant basmati rice layered with spiced chicken, caramelized onions & saffron.',
      isVeg: false,
      isSpicy: true,
      isGF: true,
      inStock: true
    },
    {
      id: 'ind-3',
      name: 'Garlic Butter Naan',
      price: 35,
      category: 'Breads',
      prepTime: 6,
      image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=600&q=80',
      description: 'Clay-oven baked flatbread brushed with roasted garlic butter and fresh coriander.',
      isVeg: true,
      isSpicy: false,
      isGF: false,
      inStock: true
    },
    {
      id: 'ind-4',
      name: 'Mango Lassi',
      price: 45,
      category: 'Drinks',
      prepTime: 4,
      image: 'https://images.unsplash.com/photo-1546173159-315724a31696?auto=format&fit=crop&w=600&q=80',
      description: 'Traditional yogurt smoothie blended with Alphonso mango pulp and cardamom.',
      isVeg: true,
      isSpicy: false,
      isGF: true,
      inStock: true
    }
  ],
  CAFE_BAKERY: [
    {
      id: 'cafe-1',
      name: 'Signature Caramel Macchiato',
      price: 75,
      category: 'Coffee',
      prepTime: 5,
      image: 'https://images.unsplash.com/photo-1485808191679-5f86510681a2?auto=format&fit=crop&w=600&q=80',
      description: 'Freshly steamed milk with vanilla-flavored syrup marked with espresso and caramel.',
      isVeg: true,
      isSpicy: false,
      isGF: true,
      inStock: true
    },
    {
      id: 'cafe-2',
      name: 'Almond Croissant',
      price: 125,
      category: 'Pastries',
      prepTime: 3,
      image: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=600&q=80',
      description: 'Flaky French butter pastry filled with rich almond cream and topped with toasted almonds.',
      isVeg: true,
      isSpicy: false,
      isGF: false,
      inStock: true
    },
    {
      id: 'cafe-3',
      name: 'Avocado Toast & Poached Egg',
      price: 95,
      category: 'Breakfast',
      prepTime: 8,
      image: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=600&q=80',
      description: 'Toasted sourdough with smashed avocado, feta cheese, chili flakes and organic egg.',
      isVeg: false,
      isSpicy: true,
      isGF: false,
      inStock: true
    }
  ]
};

export const DEFAULT_RESTAURANTS = [
  {
    id: 'aura-dining',
    slug: 'aura-dining',
    name: 'Aura Dining & Lounge',
    tagline: 'Exquisite Cuisine & Hospitality',
    cuisine: 'Fine Dining & Continental',
    phone: '+91 98765 43210',
    email: 'contact@auradining.com',
    address: '104 Skyway Blvd, Grand Horizon',
    currency: '₹',
    taxRate: 5.0,
    tableCount: 6,
    paymentDetails: {
      name: 'Aura Dining',
      upiId: 'auradining@upi',
      paymentUrl: 'upi://pay?pa=auradining@upi&pn=AuraDining',
      qrImageUrl: ''
    },
    isActive: true,
    logoUrl: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=400&q=80',
    createdAt: '2026-01-01T00:00:00.000Z'
  }
];

// Helper to generate tables
export function generateDefaultTables(count = 6, prefix = 'table') {
  return Array.from({ length: count }, (_, i) => ({
    id: `${i + 1}`,
    number: i + 1,
    capacity: (i % 3 === 0) ? 6 : (i % 2 === 0) ? 2 : 4,
    token: `${prefix}${String(i + 1).padStart(2, '0')}secret`
  }));
}

// Storage keys
const RESTAURANTS_KEY = 'platform_restaurants';

function getStoredRestaurants() {
  try {
    const raw = localStorage.getItem(RESTAURANTS_KEY);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
    return DEFAULT_RESTAURANTS;
  } catch (err) {
    console.error('Error loading restaurants:', err);
    return [];
  }
}

// ----------------------------------------------------
// 1. Hook: useRestaurants (Super-Admin / Platform Portal)
// ----------------------------------------------------
export function useRestaurants() {
  const [restaurants, setRestaurants] = useState(() => getStoredRestaurants() || []);
  const [isLoaded, setIsLoaded] = useState(() => !isFirebaseConfigured() || (getStoredRestaurants() && getStoredRestaurants().length > 0));
  const [isCloudSync, setIsCloudSync] = useState(() => isFirebaseConfigured());

  useEffect(() => {
    // Check if cloud Firebase Firestore is configured
    if (isFirebaseConfigured()) {
      setIsCloudSync(true);
      // Real-time Firestore sync
      const unsubscribe = cloudSubscribeRestaurants((cloudList) => {
        const safeList = Array.isArray(cloudList) ? cloudList : [];
        setRestaurants(safeList);
        setIsLoaded(true);
        localStorage.setItem(RESTAURANTS_KEY, JSON.stringify(safeList));
      });

      const handleStorage = (e) => {
        if (!e.key || e.key === RESTAURANTS_KEY || e.key.endsWith('_tables')) {
          setRestaurants(getStoredRestaurants() || []);
        }
      };
      window.addEventListener('storage', handleStorage);

      return () => {
        unsubscribe();
        window.removeEventListener('storage', handleStorage);
      };
    } else {
      setIsCloudSync(false);
      setIsLoaded(true);
      const handleStorage = (e) => {
        if (!e.key || e.key === RESTAURANTS_KEY || e.key.endsWith('_tables')) {
          setRestaurants(getStoredRestaurants() || []);
        }
      };
      window.addEventListener('storage', handleStorage);
      return () => window.removeEventListener('storage', handleStorage);
    }
  }, []);

  const saveRestaurants = useCallback((newList) => {
    setRestaurants(newList);
    localStorage.setItem(RESTAURANTS_KEY, JSON.stringify(newList));
    window.dispatchEvent(new Event('storage'));
  }, []);

  const addRestaurant = useCallback((data) => {
    const slug = data.slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-');
    const newRestaurant = {
      id: slug,
      slug: slug,
      name: data.name.trim(),
      tagline: data.tagline || 'Exquisite Cuisine & Hospitality',
      cuisine: data.cuisine || 'Multi-Cuisine',
      phone: data.phone || '',
      email: data.email || '',
      address: data.address || '',
      currency: data.currency || '₹',
      taxRate: Number(data.taxRate) || 5.0,
      tableCount: 0,
      paymentDetails: {
        name: data.name,
        upiId: data.upiId || `${slug}@upi`,
        paymentUrl: data.paymentUrl || `upi://pay?pa=${data.upiId || slug + '@upi'}&pn=${encodeURIComponent(data.name)}`,
        qrImageUrl: data.qrImageUrl || ''
      },
      isActive: true,
      logoUrl: data.logoUrl || 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=400&q=80',
      createdAt: new Date().toISOString()
    };

    const updatedList = [newRestaurant, ...restaurants.filter(r => r.slug !== slug)];
    saveRestaurants(updatedList);

    // Initialize clean empty tables for new restaurant (0 tables by default)
    const initialTables = [];
    localStorage.setItem(`tenant_${slug}_tables`, JSON.stringify(initialTables));

    // Initialize empty menu for new restaurant
    const starterItems = [];
    localStorage.setItem(`tenant_${slug}_menu`, JSON.stringify(starterItems));

    // Initialize empty orders
    localStorage.setItem(`tenant_${slug}_orders`, JSON.stringify([]));

    // Save to Firebase Firestore if connected
    if (isFirebaseConfigured()) {
      cloudSaveRestaurant(newRestaurant);
      cloudSaveMenu(slug, starterItems);
      cloudSaveTables(slug, initialTables);
      cloudSaveOrders(slug, []);
    }

    return newRestaurant;
  }, [restaurants, saveRestaurants]);

  const updateRestaurant = useCallback((slug, updates) => {
    let target = null;
    const updatedList = restaurants.map(r => {
      if (r.slug === slug) {
        target = {
          ...r,
          ...updates,
          paymentDetails: {
            ...r.paymentDetails,
            ...(updates.paymentDetails || {})
          }
        };
        return target;
      }
      return r;
    });
    saveRestaurants(updatedList);
    if (target && isFirebaseConfigured()) {
      cloudSaveRestaurant(target);
    }
  }, [restaurants, saveRestaurants]);

  const deleteRestaurant = useCallback((slug) => {
    const updatedList = restaurants.filter(r => r.slug !== slug);
    saveRestaurants(updatedList);
    
    // Delete from Firebase Firestore if connected
    if (isFirebaseConfigured()) {
      cloudDeleteRestaurant(slug);
    }

    // Cleanup tenant storage
    localStorage.removeItem(`tenant_${slug}_menu`);
    localStorage.removeItem(`tenant_${slug}_tables`);
    localStorage.removeItem(`tenant_${slug}_orders`);
  }, [restaurants, saveRestaurants]);

  const toggleRestaurantStatus = useCallback((slug) => {
    const updatedList = restaurants.map(r => r.slug === slug ? { ...r, isActive: !r.isActive } : r);
    saveRestaurants(updatedList);
  }, [restaurants, saveRestaurants]);

  return {
    restaurants,
    isLoaded,
    addRestaurant,
    updateRestaurant,
    deleteRestaurant,
    toggleRestaurantStatus
  };
}

// ----------------------------------------------------
// 2. Hook: useTenant (Get active restaurant metadata)
// ----------------------------------------------------
export function useTenant(slug = 'aura-dining') {
  const { restaurants, isLoaded, updateRestaurant } = useRestaurants();
  const safeList = Array.isArray(restaurants) ? restaurants : [];
  let currentRestaurant = safeList.find(r => r && r.slug === slug) || null;

  // Graceful Fallback: If requested slug (or default 'aura-dining') is not found, but other restaurants exist, resolve to first active restaurant!
  if (!currentRestaurant && (slug === 'aura-dining' || !slug) && safeList.length > 0) {
    currentRestaurant = safeList.find(r => r && r.isActive) || safeList[0];
  }

  const effectiveSlug = currentRestaurant?.slug || slug;
  const isNotFound = isLoaded && !currentRestaurant;

  return {
    restaurant: currentRestaurant,
    effectiveSlug,
    isLoaded,
    isNotFound,
    currency: currentRestaurant?.currency || '₹',
    taxRate: currentRestaurant?.taxRate ?? 5.0,
    updateRestaurant: (updates) => currentRestaurant ? updateRestaurant(currentRestaurant.slug, updates) : null
  };
}

// ----------------------------------------------------
// 3. Hook: useTenantMenu
// ----------------------------------------------------
export function useTenantMenu(slug = 'aura-dining') {
  const key = `tenant_${slug}_menu`;

  const getMenu = useCallback(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) {
        const defaultItems = slug === 'aura-dining' ? (STARTER_MENUS.FINE_DINING || []) : [];
        localStorage.setItem(key, JSON.stringify(defaultItems));
        return defaultItems;
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [key, slug]);

  const [menu, setMenu] = useState(getMenu);

  useEffect(() => {
    setMenu(getMenu());

    if (isFirebaseConfigured() && slug) {
      const unsubscribe = cloudSubscribeMenu(slug, (cloudItems) => {
        if (Array.isArray(cloudItems)) {
          setMenu(cloudItems);
          localStorage.setItem(key, JSON.stringify(cloudItems));
        } else if (cloudItems === null) {
          // Document does not exist in Firestore yet: seed it from current local menu!
          const current = getMenu();
          if (current && current.length > 0) {
            cloudSaveMenu(slug, current);
          }
        }
      });
      return () => unsubscribe();
    } else {
      const handleStorage = (e) => {
        if (!e.key || e.key === key) setMenu(getMenu());
      };
      window.addEventListener('storage', handleStorage);
      return () => window.removeEventListener('storage', handleStorage);
    }
  }, [slug, key, getMenu]);

  const saveMenu = useCallback((newMenu) => {
    setMenu(newMenu);
    localStorage.setItem(key, JSON.stringify(newMenu));
    window.dispatchEvent(new Event('storage'));
    if (isFirebaseConfigured() && slug) {
      cloudSaveMenu(slug, newMenu);
    }
  }, [key, slug]);

  const addItem = useCallback((item) => {
    const parsedPrice = typeof item.price === 'number' ? item.price : parseFloat(item.price);
    const newItem = {
      ...item,
      id: item.id || Date.now().toString(),
      price: isNaN(parsedPrice) ? 0 : Number(parsedPrice.toFixed(2)),
      inStock: item.inStock !== false
    };
    setMenu(prevMenu => {
      const baseMenu = (prevMenu && prevMenu.length > 0) ? prevMenu : getMenu();
      const newMenu = [...(baseMenu || []), newItem];
      localStorage.setItem(key, JSON.stringify(newMenu));
      window.dispatchEvent(new Event('storage'));
      if (isFirebaseConfigured() && slug) {
        cloudSaveMenu(slug, newMenu);
      }
      return newMenu;
    });
  }, [key, slug, getMenu]);

  const updateItem = useCallback((idOrItem, maybeUpdated) => {
    let targetId;
    let updates;
    if (typeof idOrItem === 'object' && idOrItem !== null) {
      targetId = idOrItem.id;
      updates = idOrItem;
    } else {
      targetId = idOrItem;
      updates = maybeUpdated || {};
    }

    if (updates.price !== undefined && updates.price !== null) {
      const parsed = typeof updates.price === 'number' ? updates.price : parseFloat(updates.price);
      updates.price = isNaN(parsed) ? 0 : Number(parsed.toFixed(2));
    }

    setMenu(prevMenu => {
      const baseMenu = (prevMenu && prevMenu.length > 0) ? prevMenu : getMenu();
      const newMenu = (baseMenu || []).map(item => 
        String(item.id) === String(targetId) ? { ...item, ...updates, id: item.id } : item
      );
      localStorage.setItem(key, JSON.stringify(newMenu));
      window.dispatchEvent(new Event('storage'));
      if (isFirebaseConfigured() && slug) {
        cloudSaveMenu(slug, newMenu);
      }
      return newMenu;
    });
  }, [key, slug, getMenu]);

  const deleteItem = useCallback((id) => {
    setMenu(prevMenu => {
      const baseMenu = (prevMenu && prevMenu.length > 0) ? prevMenu : getMenu();
      const newMenu = (baseMenu || []).filter(item => String(item.id) !== String(id));
      localStorage.setItem(key, JSON.stringify(newMenu));
      window.dispatchEvent(new Event('storage'));
      if (isFirebaseConfigured() && slug) {
        cloudSaveMenu(slug, newMenu);
      }
      return newMenu;
    });
  }, [key, slug, getMenu]);

  const toggleStock = useCallback((id) => {
    setMenu(prevMenu => {
      const baseMenu = (prevMenu && prevMenu.length > 0) ? prevMenu : getMenu();
      const newMenu = (baseMenu || []).map(item => 
        String(item.id) === String(id) ? { ...item, inStock: !item.inStock } : item
      );
      localStorage.setItem(key, JSON.stringify(newMenu));
      window.dispatchEvent(new Event('storage'));
      if (isFirebaseConfigured() && slug) {
        cloudSaveMenu(slug, newMenu);
      }
      return newMenu;
    });
  }, [key, slug, getMenu]);

  return { menu: menu || [], addItem, updateItem, deleteItem, toggleStock };
}

// ----------------------------------------------------
// 4. Hook: useTenantOrders
// ----------------------------------------------------
export function useTenantOrders(slug = 'aura-dining') {
  const key = `tenant_${slug}_orders`;

  const getOrders = useCallback(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }, [key]);

  const [orders, setOrders] = useState(getOrders);

  useEffect(() => {
    setOrders(getOrders());

    if (isFirebaseConfigured() && slug) {
      const unsubscribe = cloudSubscribeOrders(slug, (cloudList) => {
        if (Array.isArray(cloudList)) {
          setOrders(cloudList);
          localStorage.setItem(key, JSON.stringify(cloudList));
        }
      });
      return () => unsubscribe();
    } else {
      const handleStorage = (e) => {
        if (!e.key || e.key === key) setOrders(getOrders());
      };
      window.addEventListener('storage', handleStorage);
      return () => window.removeEventListener('storage', handleStorage);
    }
  }, [slug, key, getOrders]);

  const saveOrders = useCallback((newOrders) => {
    setOrders(newOrders);
    localStorage.setItem(key, JSON.stringify(newOrders));
    window.dispatchEvent(new Event('storage'));
    if (isFirebaseConfigured() && slug) {
      cloudSaveOrders(slug, newOrders);
    }
  }, [key, slug]);

  const addOrder = useCallback((order) => {
    const newOrder = {
      ...order,
      id: `ord-${Date.now()}`,
      restaurantSlug: slug,
      status: 'pending',
      paid: false,
      timestamp: new Date().toISOString()
    };
    const currentOrders = getOrders();
    const updated = [...currentOrders, newOrder];
    saveOrders(updated);
    sound?.playBell?.();
    return newOrder;
  }, [slug, getOrders, saveOrders]);

  const updateOrderStatus = useCallback((id, status) => {
    const currentOrders = getOrders();
    const updated = currentOrders.map(order => {
      if (order.id === id) {
        if (status === 'preparing') sound?.playTap?.();
        if (status === 'served' || status === 'delivered') sound?.playComplete?.();
        return { ...order, status };
      }
      return order;
    });
    saveOrders(updated);
  }, [getOrders, saveOrders]);

  const markPaid = useCallback((id, paymentMethod = 'UPI', receiptNumber = '') => {
    const currentOrders = getOrders();
    const updated = currentOrders.map(order => {
      if (order.id === id) {
        sound?.playComplete?.();
        return {
          ...order,
          paid: true,
          status: 'delivered',
          paymentMethod,
          receiptNumber: receiptNumber || `RCP-${Date.now().toString().slice(-6)}`,
          paidAt: new Date().toISOString()
        };
      }
      return order;
    });
    saveOrders(updated);
  }, [getOrders, saveOrders]);

  const deleteOrder = useCallback((id) => {
    const currentOrders = getOrders();
    saveOrders(currentOrders.filter(o => o.id !== id));
  }, [getOrders, saveOrders]);

  const clearCompletedOrders = useCallback(() => {
    const currentOrders = getOrders();
    saveOrders(currentOrders.filter(o => !o.paid && o.status !== 'delivered'));
  }, [getOrders, saveOrders]);

  return {
    orders: orders || [],
    addOrder,
    updateOrderStatus,
    markPaid,
    deleteOrder,
    clearCompletedOrders
  };
}

// ----------------------------------------------------
// 5. Hook: useTenantTables
// ----------------------------------------------------
export function useTenantTables(slug = 'aura-dining') {
  const key = `tenant_${slug}_tables`;

  const getTables = useCallback(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) {
        const initial = slug === 'aura-dining' ? generateDefaultTables(6, slug) : [];
        localStorage.setItem(key, JSON.stringify(initial));
        return initial;
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [key, slug]);

  const [tables, setTables] = useState(getTables);

  useEffect(() => {
    setTables(getTables());

    if (isFirebaseConfigured() && slug) {
      const unsubscribe = cloudSubscribeTables(slug, (cloudList) => {
        if (Array.isArray(cloudList)) {
          setTables(cloudList);
          localStorage.setItem(key, JSON.stringify(cloudList));

          // Auto-sync tableCount with restaurant metadata
          try {
            const stored = getStoredRestaurants();
            const target = stored.find(r => r && r.slug === slug);
            if (target && target.tableCount !== cloudList.length) {
              const updated = stored.map(r => r.slug === slug ? { ...r, tableCount: cloudList.length } : r);
              localStorage.setItem(RESTAURANTS_KEY, JSON.stringify(updated));
              window.dispatchEvent(new Event('storage'));
            }
          } catch (e) {
            // ignore
          }
        }
      });
      return () => unsubscribe();
    } else {
      const handleStorage = (e) => {
        if (!e.key || e.key === key) setTables(getTables());
      };
      window.addEventListener('storage', handleStorage);
      return () => window.removeEventListener('storage', handleStorage);
    }
  }, [slug, key, getTables]);

  const saveTables = useCallback((newTables) => {
    setTables(newTables);
    localStorage.setItem(key, JSON.stringify(newTables));
    window.dispatchEvent(new Event('storage'));
    if (isFirebaseConfigured() && slug) {
      cloudSaveTables(slug, newTables);
    }

    // Auto-sync tableCount to parent restaurant record and Hub
    try {
      const stored = getStoredRestaurants();
      const target = stored.find(r => r && r.slug === slug);
      if (target && target.tableCount !== newTables.length) {
        const updatedTarget = { ...target, tableCount: newTables.length };
        const updatedList = stored.map(r => r.slug === slug ? updatedTarget : r);
        localStorage.setItem(RESTAURANTS_KEY, JSON.stringify(updatedList));
        window.dispatchEvent(new Event('storage'));
        if (isFirebaseConfigured()) {
          cloudSaveRestaurant(updatedTarget);
        }
      }
    } catch (err) {
      console.error('Error syncing tableCount to Hub:', err);
    }
  }, [key, slug]);

  const addTable = useCallback((capacity = 4) => {
    const current = getTables();
    const nextNum = current.length > 0 ? Math.max(...current.map(t => t.number || 0)) + 1 : 1;
    const newTable = {
      id: Date.now().toString(),
      number: nextNum,
      capacity: Number(capacity) || 4,
      token: `${slug}${String(nextNum).padStart(2, '0')}secret`
    };
    saveTables([...current, newTable]);
    return newTable;
  }, [getTables, saveTables, slug]);

  const updateTable = useCallback((id, updates) => {
    const current = getTables();
    saveTables(current.map(t => t.id === id ? { ...t, ...updates } : t));
  }, [getTables, saveTables]);

  const deleteTable = useCallback((id) => {
    const current = getTables();
    saveTables(current.filter(t => t.id !== id));
  }, [getTables, saveTables]);

  const regenerateToken = useCallback((id) => {
    const current = getTables();
    const randomHex = Math.random().toString(36).substring(2, 8);
    saveTables(current.map(t => t.id === id ? { ...t, token: `${slug}t${t.number}_${randomHex}` } : t));
  }, [getTables, saveTables, slug]);

  return {
    tables: tables || [],
    addTable,
    updateTable,
    deleteTable,
    regenerateToken
  };
}
