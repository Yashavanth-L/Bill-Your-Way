import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import MainPortal from './views/MainPortal';
import Home from './views/Home';
import Admin from './views/Admin';
import User from './views/User';
import Kitchen from './views/Kitchen';
import Toast from './components/Toast';
import Navbar from './components/Navbar';
import MetadataManager from './components/MetadataManager';

function App() {
  return (
    <Router>
      {/* Dynamic Title and Favicon Manager */}
      <MetadataManager />
      {/* Skip to Main Content Link for Keyboard and Screen Reader Accessibility */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Visually hidden live announcer for screen readers */}
      <div 
        id="a11y-live-announcer" 
        className="sr-only" 
        role="status" 
        aria-live="polite" 
        aria-atomic="true" 
      />

      <div className="app-container">
        <Navbar />
        <Toast />
        <main id="main-content" tabIndex="-1" style={{ outline: 'none' }}>
          <Routes>
            {/* Main Platform Super-Admin & Directory */}
            <Route path="/" element={<MainPortal />} />
            <Route path="/portal" element={<MainPortal />} />
            <Route path="/demo" element={<Home />} />

            {/* Tenant-Scoped Routes */}
            <Route path="/r/:restaurantSlug" element={<User />} />
            <Route path="/r/:restaurantSlug/table/:tableNo" element={<User />} />
            <Route path="/r/:restaurantSlug/user" element={<User />} />
            <Route path="/r/:restaurantSlug/user/:tableNo" element={<User />} />
            <Route path="/r/:restaurantSlug/admin" element={<Admin />} />
            <Route path="/r/:restaurantSlug/kitchen" element={<Kitchen />} />

            {/* Legacy & Fallback Routes (Default to aura-dining) */}
            <Route path="/admin" element={<Admin />} />
            <Route path="/user" element={<User />} />
            <Route path="/user/:tableNo" element={<User />} />
            <Route path="/kitchen" element={<Kitchen />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;

