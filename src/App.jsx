import { HashRouter as Router, Routes, Route } from 'react-router-dom';
import Home from './views/Home';
import Admin from './views/Admin';
import User from './views/User';
import Kitchen from './views/Kitchen';
import Toast from './components/Toast';
import Navbar from './components/Navbar';

function App() {
  return (
    <Router>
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
            <Route path="/" element={<Home />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/user" element={<User />} />
            <Route path="/user/:tableNo" element={<User />} />
            <Route path="/kitchen" element={<Kitchen />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;

