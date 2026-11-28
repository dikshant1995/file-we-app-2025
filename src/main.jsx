import React, { Suspense, lazy } from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import CustomerFacingApp from './CustomerFacingApp.jsx'
import './index.css'

// Admin dashboard is code-split so customers never download it
const AdminPortalApp = lazy(() => import('./AdminPortalApp.jsx'))

// Domain Detection:
// 1. Production admin hosts (exact match): laxmicredit.in, www.laxmicredit.in, admin.laxmicredit.in
// 2. Local development only: ?mode=admin or a path starting with /admin
// 3. Environment override: VITE_APP_MODE === 'admin'
const hostname = typeof window !== 'undefined' ? window.location.hostname.toLowerCase() : '';
const pathname = typeof window !== 'undefined' ? window.location.pathname.toLowerCase() : '';
const urlParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;

const ADMIN_HOSTS = ['laxmicredit.in', 'www.laxmicredit.in', 'admin.laxmicredit.in'];
const LOCAL_HOSTS = ['localhost', '127.0.0.1'];

const isAdminDomain =
  ADMIN_HOSTS.includes(hostname) ||
  (LOCAL_HOSTS.includes(hostname) && (urlParams?.get('mode') === 'admin' || pathname.startsWith('/admin'))) ||
  import.meta.env.VITE_APP_MODE === 'admin';

// Enforce website icon (favicon) dynamically across both .in and .com
if (typeof document !== 'undefined') {
  let link = document.querySelector("link[rel*='icon']");
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.getElementsByTagName('head')[0].appendChild(link);
  }
  link.type = 'image/png';
  link.href = '/favicon.png';

  // The customer site is responsive; the admin dashboard keeps its fixed desktop canvas (see siteShell.css).
  if (!isAdminDomain) document.documentElement.classList.add('lx-site');

  // The admin console gets its own title and is kept out of search results. Customer pages keep the title
  // written into their HTML at build time (scripts/prerender.mjs) and update it per route (site/seo.js).
  if (isAdminDomain) {
    document.title = 'Laxmi Credit Core Admin - Enterprise Console';
    if (!document.querySelector('meta[name="robots"]')) {
      const robots = document.createElement('meta');
      robots.name = 'robots';
      robots.content = 'noindex, nofollow';
      document.head.appendChild(robots);
    }
  }
}

// Global Error Boundary to prevent white blank screen on any runtime exception
class GlobalErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.error('Laxmi Credit Caught Error:', error, errorInfo);
  }
  handleReset = () => {
    try {
      window.location.hash = '';
      sessionStorage.clear();
    } catch (e) {}
    window.location.reload();
  };
  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#0b1120',
          color: '#f8fafc',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          padding: '24px',
          textAlign: 'center'
        }}>
          <h2 style={{ color: '#F58220', fontSize: '1.8rem', marginBottom: '8px' }}>Laxmi Credit</h2>
          <p style={{ color: '#94a3b8', maxWidth: '480px', marginBottom: '24px', lineHeight: '1.5' }}>
            Something went wrong while loading this page. Please reload to continue.
          </p>
          <button
            onClick={this.handleReset}
            style={{
              padding: '10px 24px',
              backgroundColor: '#F58220',
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              fontWeight: 700,
              cursor: 'pointer',
              fontSize: '0.95rem'
            }}
          >
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

// Customer site: index.html keeps the page hidden (html.lx-boot) until the app has drawn it, its web fonts have
// loaded and the images on the first screen (bank logos) are in, so a first visit shows the finished page in one go
// instead of a fallback-font, logo-less version that then blinks into the real design. Never waits more than 3 s.
function revealWhenReady() {
  const html = document.documentElement;
  if (!html.classList.contains('lx-boot')) return;
  const reveal = () => html.classList.remove('lx-boot');
  setTimeout(reveal, 3000);
  const nextFrame = () => new Promise(r => requestAnimationFrame(() => r()));
  const appDrawn = () => new Promise(resolve => {
    const check = () => (document.querySelector('#root > :not([data-prerender])') ? resolve() : requestAnimationFrame(check));
    check();
  });
  const imagesOnScreen = () => [...document.querySelectorAll('#root img')]
    .filter(img => {
      if (img.complete) return false;
      const box = img.getBoundingClientRect(); // closed menus and sheets have no box: their images are not on screen
      return box.width > 0 && box.height > 0 && box.top < window.innerHeight;
    })
    .map(img => new Promise(r => { img.addEventListener('load', r, { once: true }); img.addEventListener('error', r, { once: true }); }));
  appDrawn()
    .then(nextFrame).then(nextFrame) // the site paints its icons and bank logos one frame after rendering
    .then(() => Promise.all([document.fonts ? document.fonts.ready : null, ...imagesOnScreen()]))
    .then(reveal, reveal);
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <GlobalErrorBoundary>
      <BrowserRouter>
        {isAdminDomain ? (
          <Suspense fallback={<div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b', fontFamily: 'system-ui, sans-serif' }}>Loading…</div>}>
            <AdminPortalApp />
          </Suspense>
        ) : (
          <CustomerFacingApp />
        )}
      </BrowserRouter>
    </GlobalErrorBoundary>
  </React.StrictMode>,
)

if (!isAdminDomain) revealWhenReady();
