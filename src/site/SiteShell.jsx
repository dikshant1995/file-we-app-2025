import React, { useCallback, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { HEADER_HTML, FOOTER_HTML, OVERLAYS_HTML } from './siteHtml.js';
import { paintIcons, paintLogos, chooserOptsHTML, mnavListHTML, loanSheetListHTML } from './siteData.js';
import { SITE_ROUTES, withHrefs } from './siteRoutes.js';
import './lx.css';
import './siteShell.css';

export { SITE_ROUTES };
const HEADER = withHrefs(HEADER_HTML), FOOTER = withHrefs(FOOTER_HTML), OVERLAYS = withHrefs(OVERLAYS_HTML);
const keyFor = (group, path) => Object.keys(SITE_ROUTES[group]).find(k => SITE_ROUTES[group][k] === path) || null;

/** Which product a path belongs to (product page or its form), or null. */
export const productKeyForPath = (path) => keyFor('product', path) || keyFor('form', path);

const REVEAL = '.head,.xwhy>div,.xneeds,.prod,.pcard,.xphase,.xb,.xc,.xdocs,.rv,.ecalc,.xfaqL,.final,.feat,.hstep,.excard,.panel,.cb,.best';

/**
 * Page frame of the customer site: header, footer, phone tab bar, product chooser, help sheets and feedback form.
 * The static markup comes from the design sample (siteHtml.js); one click handler on the root turns its
 * data-go links and buttons into behaviour. Links also carry their real URL (withHrefs) so search engines can
 * follow them and ctrl/middle-click opens them in a new tab.
 *
 * page: 'home' | 'product' | 'legal' | 'form' | 'results' | 'other'  (drives data-page, which the stylesheet reads)
 */
export default function SiteShell({ page, children }) {
  const root = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const fbRating = useRef(5);
  const q = (sel) => root.current?.querySelector(sel);

  const lockScroll = (on) => { document.body.style.overflow = on ? 'hidden' : ''; };
  const closeOverlays = useCallback(() => {
    root.current?.querySelectorAll('.chooser.show,.sheet.show,.mnav.open').forEach(el => el.classList.remove('show', 'open'));
    lockScroll(false);
  }, []);
  const openChooser = useCallback(() => {
    closeOverlays();
    q('#chooser')?.classList.add('show');
    lockScroll(true);
  }, [closeOverlays]);
  const openSheet = (id) => { closeOverlays(); q('#' + id)?.classList.add('show'); lockScroll(true); };

  const paintStars = () => root.current?.querySelectorAll('#fbStars button').forEach(b => b.classList.toggle('on', +b.dataset.s <= fbRating.current));
  const showFeedback = (open) => {
    closeOverlays();
    const m = q('#fbModal'); if (!m) return;
    m.classList.toggle('show', open);
    lockScroll(open);
    if (open) { q('#fbForm').hidden = false; q('#fbDone').hidden = true; q('#fbErr').hidden = true; paintStars(); }
  };

  const go = useCallback((target) => {
    const [group, key] = String(target).split(':');
    if (group === 'choose') { openChooser(); return; }
    closeOverlays();
    const path = group === 'home' ? '/' : group === 'blog' ? '/blog' : SITE_ROUTES[group]?.[key];
    if (!path) return;
    navigate(path);
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [navigate, openChooser, closeOverlays]);

  // Fill the lists that the sample builds from the product data (chooser, phone menu, products sheet).
  useEffect(() => {
    const el = root.current; if (!el) return;
    q('#opts').innerHTML = chooserOptsHTML();
    q('#mnavList').innerHTML = withHrefs(mnavListHTML());
    q('#loanSheetList').innerHTML = withHrefs(loanSheetListHTML());
    const year = el.querySelector('.fbottom span');
    if (year) year.innerHTML = year.innerHTML.replace(/© \d{4}/, '© ' + new Date().getFullYear());
    const onKey = (e) => { if (e.key === 'Escape') { closeOverlays(); q('#fbModal')?.classList.remove('show'); } };
    document.addEventListener('keydown', onKey);
    // Warm the company-name suggestions as soon as any page opens (owner 2026-12-04): by the time the customer
    // reaches the company field, the first letters already have suggestions.
    const idle = window.requestIdleCallback ? (fn) => window.requestIdleCallback(fn, { timeout: 1500 }) : (fn) => setTimeout(fn, 800);
    const idleId = idle(() => { import('../services/companyDatabaseService.js').then(m => m.preloadCompanySuggestions()).catch(() => {}); });
    return () => {
      document.removeEventListener('keydown', onKey); lockScroll(false);
      if (window.cancelIdleCallback && window.requestIdleCallback) window.cancelIdleCallback(idleId);
    };
  }, [closeOverlays]);

  // After every navigation: close overlays, mark the current menu item / tab, paint icons and logos, arm scroll reveal.
  useEffect(() => {
    const el = root.current; if (!el) return;
    closeOverlays();
    const prod = productKeyForPath(location.pathname);
    el.querySelectorAll('#menu a').forEach(a => a.classList.toggle('on', Boolean(prod) && a.dataset.go === 'product:' + prod));
    el.querySelectorAll('#tabbar button').forEach(b => b.classList.toggle('on', (b.dataset.tab === 'home' && page === 'home') || (b.dataset.tab === 'loans' && page === 'product')));
    const io = 'IntersectionObserver' in window ? new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      const t = e.target; t.classList.add('in'); io.unobserve(t);
      setTimeout(() => { t.classList.remove('rvl', 'in'); t.style.transitionDelay = ''; }, 1400);
    }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }) : null;
    const frame = requestAnimationFrame(() => {
      paintIcons(el); paintLogos(el);
      if (page === 'home' || page === 'product') el.querySelectorAll('main.screen').forEach(m => m.querySelectorAll(REVEAL).forEach(x => {
        if (x.dataset.rv) return;
        x.dataset.rv = 1; x.classList.add('rvl');
        x.style.transitionDelay = Math.min([...x.parentElement.children].indexOf(x), 5) * 70 + 'ms';
        io ? io.observe(x) : x.classList.add('in');
      }));
    });
    return () => { cancelAnimationFrame(frame); io?.disconnect(); };
  }, [location.pathname, page, closeOverlays]);

  const onClick = (e) => {
    const t = e.target;
    const goEl = t.closest('[data-go]');
    // ctrl/cmd/shift/middle click on a real link: let the browser open it in a new tab or window
    if (goEl && goEl.tagName === 'A' && (e.ctrlKey || e.metaKey || e.shiftKey || e.button > 0)) return;
    if (goEl) { e.preventDefault(); go(goEl.dataset.go); return; }

    if (t.closest('#burger')) { q('#mnav')?.classList.toggle('open'); return; }
    if (t.closest('#chClose') || t === q('#chooser')) { closeOverlays(); return; }
    if (t.classList?.contains('sheet')) { closeOverlays(); return; }

    const tab = t.closest('#tabbar button');
    if (tab) {
      const name = tab.dataset.tab;
      if (name === 'home') go('home');
      else if (name === 'loans') openSheet('loanSheet');
      else if (name === 'check') openChooser();
      else if (name === 'help') openSheet('helpSheet');
      else if (name === 'emi') {
        const scrollToCalc = () => { const c = document.getElementById('calc'); if (c) window.scrollTo({ top: c.getBoundingClientRect().top + window.scrollY - 70, behavior: 'instant' }); };
        if (location.pathname === '/') scrollToCalc(); else { navigate('/'); setTimeout(scrollToCalc, 120); }
      }
      return;
    }

    // feedback form
    if (t.closest('#fbOpen') || t.closest('#helpFb')) { showFeedback(true); return; }
    if (t.closest('#fbClose') || t.closest('#fbDoneClose') || t === q('#fbModal')) { showFeedback(false); return; }
    const star = t.closest('#fbStars button');
    if (star) { fbRating.current = +star.dataset.s; paintStars(); return; }
    const topic = t.closest('#fbTopic button');
    if (topic) { topic.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === topic)); return; }

    // phone tab sets, fold-open steps and footer groups, "more questions"
    const seg = t.closest('.mseg button');
    if (seg) {
      const box = seg.parentElement, target = document.getElementById(box.dataset.for);
      box.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === seg));
      if (target) target.dataset.show = seg.dataset.i;
      return;
    }
    const stepEl = t.closest('#product .hstep');
    if (stepEl) { stepEl.classList.toggle('open'); return; }
    const group = t.closest('.fgrid2 h5');
    if (group) { group.parentElement.classList.toggle('fopen'); return; }
    const faqBtn = t.closest('#faqBtn');
    if (faqBtn) {
      const more = q('#faqMore'), open = more.hidden;
      more.hidden = !open; faqBtn.classList.toggle('open', open);
      faqBtn.querySelector('span').textContent = open ? 'Show fewer questions' : 'Show 8 more questions';
      return;
    }

    const dead = t.closest('a[href="#"]');
    if (dead) e.preventDefault();
  };

  // Feedback goes to the owner's Telegram through /api/feedback (owner 2026-12-02: no email field, no mail app).
  // If it cannot be sent, the visitor is told to try again — never a "thank you" for feedback that did not arrive.
  const fbSending = useRef(false);
  const onSubmit = async (e) => {
    if (e.target.id !== 'fbForm') return;
    e.preventDefault();
    if (fbSending.current) return;
    const text = q('#fbText').value.trim();
    const err = q('#fbErr');
    if (!text) { err.textContent = 'Please write a comment before sending.'; err.hidden = false; q('#fbText').focus(); return; }
    err.hidden = true;
    const topic = q('#fbTopic button.on')?.textContent || 'General';
    const btn = q('#fbForm button[type="submit"]');
    fbSending.current = true;
    if (btn) { btn.disabled = true; btn.textContent = 'Sending…'; }
    let ok = false;
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, topic, rating: fbRating.current, page: window.location.pathname })
      });
      ok = res.ok && (await res.json().catch(() => ({}))).ok === true;
    } catch { ok = false; }
    fbSending.current = false;
    if (btn) { btn.disabled = false; btn.textContent = 'Send feedback'; }
    if (!ok) {
      err.textContent = 'Could not send right now. Please check your internet and try again.';
      err.hidden = false;
      return;
    }
    q('#fbForm').hidden = true; q('#fbDone').hidden = false;
    q('#fbText').value = ''; fbRating.current = 5;
  };

  return (
    <div ref={root} className="customer-facing-app lx js" data-page={page} onClick={onClick} onSubmit={onSubmit}>
      <div className="lx-island" dangerouslySetInnerHTML={{ __html: HEADER }} />
      {children}
      <div className="lx-island" dangerouslySetInnerHTML={{ __html: FOOTER }} />
      <div className="lx-island" dangerouslySetInnerHTML={{ __html: OVERLAYS }} />
    </div>
  );
}
