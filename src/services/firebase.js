// Firebase Firestore Client & Realtime Cloud Sync Adapter
import { initializeApp, getApps } from 'firebase/app';
import { 
  getFirestore, 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  onSnapshot 
} from 'firebase/firestore';
import { 
  getAuth, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  onAuthStateChanged 
} from 'firebase/auth';

const STORAGE_KEY_FIREBASE_CONFIG = 'aura_firebase_custom_config';

export const SUPER_ADMIN_EMAILS = [
  'yashvanthyuvi8055@gmail.com'
];

// Retrieve config from localStorage or import.meta.env
export function getFirebaseConfig() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_FIREBASE_CONFIG);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (e) {
    // ignore
  }

  return {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyD7qxdjcT7vMP3SITz_TxYvobYD-eraU9k',
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'restaurantms-f13cc.firebaseapp.com',
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'restaurantms-f13cc',
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'restaurantms-f13cc.firebasestorage.app',
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '656042668045',
    appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:656042668045:web:395a5cc7ebfeb3994a6544'
  };
}

export function saveCustomFirebaseConfig(config) {
  localStorage.setItem(STORAGE_KEY_FIREBASE_CONFIG, JSON.stringify(config));
  window.dispatchEvent(new Event('firebase_config_updated'));
}

export function isFirebaseConfigured() {
  const cfg = getFirebaseConfig();
  return Boolean(cfg.apiKey && cfg.projectId);
}

let firestoreDb = null;
let firebaseAuth = null;

export function getFirestoreInstance() {
  if (firestoreDb) return firestoreDb;
  const cfg = getFirebaseConfig();
  if (!cfg.apiKey || !cfg.projectId) return null;

  try {
    const apps = getApps();
    const app = apps.length === 0 ? initializeApp(cfg) : apps[0];
    firestoreDb = getFirestore(app);
    return firestoreDb;
  } catch (err) {
    console.error('Failed to initialize Firebase Firestore:', err);
    return null;
  }
}

export function getFirebaseAuthInstance() {
  if (firebaseAuth) return firebaseAuth;
  const cfg = getFirebaseConfig();
  if (!cfg.apiKey || !cfg.projectId) return null;

  try {
    const apps = getApps();
    const app = apps.length === 0 ? initializeApp(cfg) : apps[0];
    firebaseAuth = getAuth(app);
    return firebaseAuth;
  } catch (err) {
    console.error('Failed to initialize Firebase Auth:', err);
    return null;
  }
}

export function isSuperAdminEmail(email) {
  if (!email || typeof email !== 'string') return false;
  const normalized = email.trim().toLowerCase();
  return SUPER_ADMIN_EMAILS.some(e => e.toLowerCase() === normalized);
}

export async function loginSuperAdminWithGoogle() {
  const auth = getFirebaseAuthInstance();
  if (!auth) throw new Error('Firebase Auth is not configured');

  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, provider);
  const user = result.user;

  if (!isSuperAdminEmail(user?.email)) {
    await signOut(auth);
    throw new Error(`Unauthorized Account: ${user?.email || 'Unknown'}. Access restricted strictly to owner (yashvanthyuvi8055@gmail.com).`);
  }

  return user;
}

export async function logoutSuperAdmin() {
  const auth = getFirebaseAuthInstance();
  if (auth) {
    await signOut(auth);
  }
}

export function subscribeSuperAdminAuth(callback) {
  const auth = getFirebaseAuthInstance();
  if (!auth) {
    callback(null, false);
    return () => {};
  }

  return onAuthStateChanged(auth, (user) => {
    if (user && isSuperAdminEmail(user.email)) {
      callback(user, true);
    } else {
      callback(user, false);
    }
  });
}

// -----------------------------------------------------------------
// Cloud Firestore Data Operations
// -----------------------------------------------------------------

// 1. Fetch All Restaurants from Firestore
export async function cloudFetchRestaurants() {
  const db = getFirestoreInstance();
  if (!db) return null;
  try {
    const querySnapshot = await getDocs(collection(db, 'restaurants'));
    const list = [];
    querySnapshot.forEach(docSnap => {
      list.push({ id: docSnap.id, ...docSnap.data() });
    });
    return list;
  } catch (err) {
    console.error('Error fetching restaurants from Firestore:', err);
    return null;
  }
}

// 2. Save / Update Restaurant in Firestore
export async function cloudSaveRestaurant(restaurant) {
  const db = getFirestoreInstance();
  if (!db) return false;
  try {
    const docRef = doc(db, 'restaurants', restaurant.slug);
    await setDoc(docRef, restaurant, { merge: true });
    return true;
  } catch (err) {
    console.error('Error saving restaurant to Firestore:', err);
    return false;
  }
}

// 3. Delete Restaurant from Firestore
export async function cloudDeleteRestaurant(slug) {
  const db = getFirestoreInstance();
  if (!db) return false;
  try {
    const docRef = doc(db, 'restaurants', slug);
    await deleteDoc(docRef);
    try {
      await deleteDoc(doc(db, 'restaurants', slug, 'data', 'menu'));
      await deleteDoc(doc(db, 'restaurants', slug, 'data', 'orders'));
      await deleteDoc(doc(db, 'restaurants', slug, 'data', 'tables'));
    } catch (e) {}
    return true;
  } catch (err) {
    console.error('Error deleting restaurant from Firestore:', err);
    return false;
  }
}

// 4. Realtime Listener for Restaurants
export function cloudSubscribeRestaurants(onUpdate) {
  const db = getFirestoreInstance();
  if (!db) return () => {};
  try {
    return onSnapshot(collection(db, 'restaurants'), (snapshot) => {
      const list = [];
      snapshot.forEach(docSnap => {
        list.push({ id: docSnap.id, ...docSnap.data() });
      });
      onUpdate(list);
    }, (err) => {
      console.warn('Firestore restaurants subscription error:', err);
    });
  } catch (err) {
    return () => {};
  }
}

// 5. Tenant Menu Sync
export function cloudSubscribeMenu(slug, onUpdate) {
  const db = getFirestoreInstance();
  if (!db || !slug) return () => {};
  try {
    const docRef = doc(db, 'restaurants', slug, 'data', 'menu');
    return onSnapshot(docRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        onUpdate(data?.items || []);
      } else {
        // Doc doesn't exist yet in cloud Firestore: signal caller so it can seed
        onUpdate(null);
      }
    }, (err) => {
      console.warn(`Firestore menu subscription error (${slug}):`, err);
    });
  } catch (err) {
    return () => {};
  }
}

export async function cloudSaveMenu(slug, items) {
  const db = getFirestoreInstance();
  if (!db || !slug) return false;
  try {
    // Sanitize items: ensure no undefined fields (which break Firestore) and price is numeric
    const cleanItems = (Array.isArray(items) ? items : []).map(item => {
      const parsedPrice = typeof item.price === 'number' ? item.price : parseFloat(item.price);
      return {
        id: String(item.id || Date.now()),
        name: String(item.name || '').trim(),
        price: isNaN(parsedPrice) ? 0 : Number(parsedPrice.toFixed(2)),
        category: String(item.category || 'Mains').trim(),
        subcategory: String(item.subcategory || '').trim(),
        prepTime: Number(item.prepTime) || 10,
        image: String(item.image || ''),
        description: String(item.description || ''),
        isVeg: Boolean(item.isVeg),
        isSpicy: Boolean(item.isSpicy),
        isGF: Boolean(item.isGF),
        inStock: item.inStock !== false
      };
    });

    const docRef = doc(db, 'restaurants', slug, 'data', 'menu');
    await setDoc(docRef, { items: cleanItems, updatedAt: new Date().toISOString() }, { merge: true });
    return true;
  } catch (err) {
    console.error(`Error saving menu for ${slug}:`, err);
    return false;
  }
}

// 6. Tenant Orders Sync
export function cloudSubscribeOrders(slug, onUpdate) {
  const db = getFirestoreInstance();
  if (!db || !slug) return () => {};
  try {
    const docRef = doc(db, 'restaurants', slug, 'data', 'orders');
    return onSnapshot(docRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        onUpdate(data.list || []);
      }
    }, (err) => {
      console.warn(`Firestore orders subscription error (${slug}):`, err);
    });
  } catch (err) {
    return () => {};
  }
}

export async function cloudSaveOrders(slug, list) {
  const db = getFirestoreInstance();
  if (!db || !slug) return false;
  try {
    const docRef = doc(db, 'restaurants', slug, 'data', 'orders');
    await setDoc(docRef, { list, updatedAt: new Date().toISOString() }, { merge: true });
    return true;
  } catch (err) {
    console.error(`Error saving orders for ${slug}:`, err);
    return false;
  }
}

// 7. Tenant Tables Sync
export function cloudSubscribeTables(slug, onUpdate) {
  const db = getFirestoreInstance();
  if (!db || !slug) return () => {};
  try {
    const docRef = doc(db, 'restaurants', slug, 'data', 'tables');
    return onSnapshot(docRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        onUpdate(data.list || []);
      }
    }, (err) => {
      console.warn(`Firestore tables subscription error (${slug}):`, err);
    });
  } catch (err) {
    return () => {};
  }
}

export async function cloudSaveTables(slug, list) {
  const db = getFirestoreInstance();
  if (!db || !slug) return false;
  try {
    const docRef = doc(db, 'restaurants', slug, 'data', 'tables');
    await setDoc(docRef, { list, updatedAt: new Date().toISOString() }, { merge: true });
    return true;
  } catch (err) {
    console.error(`Error saving tables for ${slug}:`, err);
    return false;
  }
}
