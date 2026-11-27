import React, { useState, useEffect } from 'react';
import AdminDashboard from './components/AdminDashboard.jsx';
import AdminLogin, { fetchAdminProfile } from './components/admin/AdminLogin.jsx';
import { auth } from './config/firebase.js';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { ShieldCheck, LogOut, ExternalLink, Lock } from 'lucide-react';
import laxmiLogo from './assets/laxmi-logo.png';
import './AdminPortalApp.css';

// Legacy keys from older builds. They held the admin profile (which used to grant
// access) and a plaintext admin password. Always purge them; never read them.
const LEGACY_ADMIN_KEYS = ['laxmi_admin_user', 'laxmi_admin_custom_password', 'laxmi_leads', 'laxmi_customer_database'];
const purgeLegacyAdminStorage = () => {
  try {
    LEGACY_ADMIN_KEYS.forEach((k) => localStorage.removeItem(k));
  } catch (e) {}
};

/**
 * Dedicated Admin Portal Application
 * Exclusively served on laxmicredit.in (and ?mode=admin)
 *
 * Access is derived ONLY from Firebase Auth (onAuthStateChanged) plus the
 * users/{uid} Firestore doc having an admin role (see fetchAdminProfile).
 */
// LOCAL TESTING ONLY: skip login when running `npm run dev` on localhost.
// `import.meta.env.DEV` is false in production builds, so this code is removed from the live site.
const LOCAL_DEV_BYPASS = import.meta.env.DEV &&
  ['localhost', '127.0.0.1'].includes(typeof window !== 'undefined' ? window.location.hostname : '');
const LOCAL_DEV_PROFILE = { uid: 'local-dev', email: 'local-dev@localhost', displayName: 'Local Dev (no login)', role: 'ceo' };

export default function AdminPortalApp() {
  const [user, setUser] = useState(LOCAL_DEV_BYPASS ? LOCAL_DEV_PROFILE : null);
  const [loading, setLoading] = useState(!LOCAL_DEV_BYPASS);

  useEffect(() => {
    if (LOCAL_DEV_BYPASS) return undefined;
    purgeLegacyAdminStorage();

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        if (!firebaseUser || firebaseUser.isAnonymous) {
          // Anonymous sessions belong to the customer lead flow; they never get admin access.
          setUser(null);
          purgeLegacyAdminStorage();
          return;
        }
        const profile = await fetchAdminProfile(firebaseUser);
        // Ignore stale results if the signed-in user changed meanwhile
        if (auth.currentUser?.uid !== firebaseUser.uid) return;
        if (profile) {
          setUser(profile);
        } else {
          setUser(null);
          await signOut(auth);
        }
      } catch (err) {
        console.error('Admin Auth Listener Error:', err);
        setUser(null);
      } finally {
        setLoading(false);
      }
    });

    // Fallback: if auth / Firestore is unreachable, stop the spinner and show the login form
    const timer = setTimeout(() => setLoading(false), 8000);

    return () => {
      unsubscribe();
      clearTimeout(timer);
    };
  }, []);

  // Called by AdminLogin only after it verified the users/{uid} role itself.
  const handleLoginSuccess = (verifiedProfile) => {
    if (auth.currentUser && verifiedProfile?.uid === auth.currentUser.uid) {
      setUser(verifiedProfile);
    }
  };

  const handleLogout = async () => {
    purgeLegacyAdminStorage();
    setUser(null);
    try {
      await signOut(auth);
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  if (loading) {
    return (
      <div className="admin-portal-loader-screen">
        <div className="admin-portal-spinner"></div>
        <p>Connecting to Laxmi Credit Secure Core...</p>
      </div>
    );
  }

  // If not logged in, show sleek dedicated login screen
  if (!user) {
    return (
      <div className="admin-portal-login-wrapper">
        <div className="admin-portal-login-topbar">
          <div className="admin-portal-brand" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <img src={laxmiLogo} alt="Laxmi Credit Icon" style={{ height: '30px', width: 'auto', objectFit: 'contain' }} />
            <span className="brand-orange">Laxmi</span>
            <span className="brand-blue">Credit</span>
            <span className="brand-domain-badge">Enterprise Console</span>
          </div>
          <a 
            href="https://laxmicredit.com" 
            target="_blank" 
            rel="noopener noreferrer" 
            className="admin-portal-consumer-link"
          >
            <span>Visit Customer Website</span>
            <ExternalLink size={14} />
          </a>
        </div>

        <AdminLogin 
          onLoginSuccess={handleLoginSuccess}
          onBack={null} // No customer fallback inside admin domain
        />
      </div>
    );
  }

  // Once authenticated, render complete Admin Dashboard
  return (
    <div className="admin-portal-container">
      {/* Top Bar with Security Badge, Domain indicator, and Logout */}
      <div className="admin-portal-system-banner">
        <div className="system-banner-left" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <img src={laxmiLogo} alt="Laxmi Credit Icon" style={{ height: '22px', width: 'auto', objectFit: 'contain' }} />
          <span className="system-badge">Laxmi Credit Core Admin</span>
          <span className="system-domain-pill">laxmicredit.in</span>
          <span className="system-status-indicator">
            <span className="pulse-dot"></span>
            Cloud Firestore Connected
          </span>
        </div>

        <div className="system-banner-right">
          <a 
            href="https://laxmicredit.com" 
            target="_blank" 
            rel="noopener noreferrer" 
            className="banner-customer-link"
            title="Open customer website in new tab"
          >
            <span>Customer Website (laxmicredit.com)</span>
            <ExternalLink size={12} />
          </a>
          <button 
            onClick={handleLogout}
            className="system-logout-btn"
            title="Sign out of Admin Console"
          >
            <LogOut size={14} />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      <AdminDashboard 
        initialUser={user} 
        onBackToCustomer={handleLogout} 
      />
    </div>
  );
}
