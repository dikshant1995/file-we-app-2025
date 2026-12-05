// Title, description and breadcrumb of every public page on laxmicredit.com. One source for the React app
// (applySeo, on every route change) and for the build-time pre-render (scripts/prerender.mjs), which writes
// the same values into each page's static HTML so search engines see them without running JavaScript.
// Plain JS (no JSX, no browser APIs at import time) so Node can import it.
import { SITE_ROUTES } from './siteRoutes.js';
import { blogPosts } from '../data/blogData.js';

/** The live site redirects laxmicredit.com → www.laxmicredit.com, so www is the canonical host. */
export const SITE_URL = 'https://www.laxmicredit.com';
export const SITE_NAME = 'Laxmi Credit';
export const OG_IMAGE = SITE_URL + '/laxmi-logo.png';

const R = SITE_ROUTES;
const T = (t) => t + ' | Laxmi Credit';

/** path → { title, description, crumb (breadcrumb name), h1 (form pages only: heading of the pre-rendered intro) } */
export const PAGE_SEO = {
  '/': {
    title: 'Laxmi Credit — Compare personal loan offers from 15+ banks',
    description: 'Compare personal loan, balance transfer, top-up and OD limit offers from 15+ banks & NBFCs. Loans up to ₹1 crore, rates from 9.95% p.a., zero CIBIL impact.'
  },
  [R.product.pl]: {
    title: 'Personal Loan — compare offers from 15+ banks | Laxmi Credit', crumb: 'Personal Loan',
    description: 'See how much each of 15+ banks & NBFCs will lend you — amount, rate, EMI and tenure — before you apply. Up to ₹1 crore, rates from 9.95%, no CIBIL impact.'
  },
  [R.product.bt]: {
    title: 'Balance Transfer — move loans & cards to a lower rate | Laxmi Credit', crumb: 'Balance Transfer',
    description: 'Transfer running personal loans and credit card dues to a bank that charges less. See your new EMI and monthly saving bank by bank, with no CIBIL impact.'
  },
  [R.product.topup]: {
    title: 'Loan Top-Up — extra money on your running loan | Laxmi Credit', crumb: 'Loan Top-Up',
    description: 'Already paying a personal loan? Check how much extra your bank can give you as a top-up, and the EMI on it — in 60 seconds, with no CIBIL impact.'
  },
  [R.product.od]: {
    title: 'OD Limit — a credit line that charges only when used | Laxmi Credit', crumb: 'OD Limit',
    description: 'Check your eligibility for an overdraft limit with our OD partner banks. Pay interest only on the amount you use, from 9.95% p.a. No CIBIL impact.'
  },
  [R.form.pl]: {
    title: T('Personal Loan Eligibility Check'), crumb: 'Check Eligibility', h1: 'Personal loan eligibility',
    description: 'Check your personal loan eligibility with 15+ banks & NBFCs in 60 seconds. Free, no documents, zero CIBIL impact. 50% first-EMI cashback from Laxmi Credit*.'
  },
  [R.form.bt]: {
    title: T('Balance Transfer Check'), crumb: 'Balance Transfer Check', h1: 'Balance transfer check',
    description: 'Find out which banks will take over your running loans and card dues at a lower rate, and your new EMI. Results in 60 seconds, zero CIBIL impact.'
  },
  [R.form.topup]: {
    title: T('Loan Top-Up Check'), crumb: 'Loan Top-Up Check', h1: 'Loan top-up check',
    description: 'Check how much top-up you can get on your running personal loan, with the EMI on it. Free check, results in 60 seconds, zero CIBIL impact.'
  },
  [R.form.od]: {
    title: T('OD Limit Check'), crumb: 'OD Limit Check', h1: 'OD limit check',
    description: 'Check your soft eligibility for an overdraft (OD) limit with our partner banks in 60 seconds. Interest only on what you use. Free check, zero CIBIL impact.'
  },
  [R.legal.about]: {
    title: T('About us'), crumb: 'About us',
    description: 'Laxmi Credit is a free loan comparison platform for salaried borrowers. Who we are, how the eligibility check works, how we earn, and our registered office.'
  },
  [R.legal.privacy]: {
    title: T('Privacy Policy'), crumb: 'Privacy Policy',
    description: 'What information Laxmi Credit collects when you check your loan eligibility, how we use it and who we share it with.'
  },
  [R.legal.terms]: {
    title: T('Terms & Conditions'), crumb: 'Terms & Conditions',
    description: 'Terms of using Laxmi Credit: results are indicative, the final loan decision is the bank’s, and checking eligibility is free for borrowers.'
  },
  [R.legal.cashback]: {
    title: T('Cashback Terms & Conditions'), crumb: 'Cashback Terms',
    description: 'How the 50% first-EMI cashback works: paid by Laxmi Credit (not the bank) after your loan is disbursed through us and your first EMI is paid. T&C apply.'
  },
  '/blog': {
    title: T('Blog — loan tips & guides'), crumb: 'Blog',
    description: 'Guides from Laxmi Credit on personal loan eligibility, balance transfers, top-ups and getting a better rate from your bank.'
  }
};

/** SEO of a blog article, or null. */
const blogSeo = (slug) => {
  const post = blogPosts.find(p => p.slug === slug);
  return post ? { title: T(post.seo?.title || post.title), description: post.seo?.description || post.summary, crumb: post.title, post } : null;
};

/** Normalised path: no trailing slash except for "/". */
export const cleanPath = (path) => (path.replace(/\/+$/, '') || '/');

/** SEO for a path, or null for an unknown path (shown as "Page not found"). */
export function seoForPath(path) {
  const p = cleanPath(path);
  if (PAGE_SEO[p]) return PAGE_SEO[p];
  const m = p.match(/^\/blog\/([^/]+)$/);
  return m ? blogSeo(m[1]) : null;
}

export const canonicalUrl = (path) => SITE_URL + (cleanPath(path) === '/' ? '/' : cleanPath(path));

/** Every public path (for the sitemap and the pre-render). */
export const PUBLIC_PATHS = [...Object.keys(PAGE_SEO), ...blogPosts.map(p => '/blog/' + p.slug)];

/**
 * Date the product, form, legal and home pages last changed (sitemap <lastmod>). Change it when their text changes;
 * blog articles carry their own `updated` date in src/data/blogData.js.
 */
export const SITE_UPDATED = '2026-12-05';

/** IndexNow key (public by design): the same text is served at /<key>.txt so Bing can confirm the site sent the ping. */
export const INDEXNOW_KEY = '74a8e82cc3a17bc46d378022877eceaa';

/** ISO date a public path last changed. */
export function lastModified(path) {
  const post = seoForPath(path)?.post;
  if (post) return post.updated || post.published || SITE_UPDATED;
  if (cleanPath(path) === '/blog') return blogPosts.map(p => p.updated || p.published || '').sort().pop() || SITE_UPDATED;
  return SITE_UPDATED;
}

/** Updates the document head for the current route (browser only). */
export function applySeo(path) {
  const seo = seoForPath(path);
  const head = document.head;
  const setMeta = (attr, name, value) => {
    let el = head.querySelector(`meta[${attr}="${name}"]`);
    if (!el) { el = document.createElement('meta'); el.setAttribute(attr, name); head.appendChild(el); }
    el.setAttribute('content', value);
  };
  const title = seo ? seo.title : T('Page not found');
  document.title = title;
  const robots = head.querySelector('meta[name="robots"]');
  // Unknown URLs get the app's "Page not found" screen with HTTP 200, so tell search engines not to index them.
  if (!seo) {
    if (!robots) { const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex'; m.dataset.notFound = ''; head.appendChild(m); }
    return;
  }
  if (robots && robots.dataset.notFound !== undefined) robots.remove();
  const url = canonicalUrl(path);
  setMeta('name', 'description', seo.description);
  head.querySelector('link[rel="canonical"]')?.setAttribute('href', url);
  setMeta('property', 'og:title', title);
  setMeta('property', 'og:description', seo.description);
  setMeta('property', 'og:url', url);
  setMeta('name', 'twitter:title', title);
  setMeta('name', 'twitter:description', seo.description);
}
