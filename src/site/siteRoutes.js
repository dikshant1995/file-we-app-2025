// URL of every customer-site page, shared by the React app and the build-time pre-render (scripts/prerender.mjs).
// Plain JS (no JSX, no browser APIs) so Node can import it.

/** Where each data-go target lives. Form URLs are the long-standing ones, so ads and old links keep working. */
export const SITE_ROUTES = {
  product: { pl: '/products/personal-loan', bt: '/products/balance-transfer', topup: '/products/loan-top-up', od: '/products/od-limit' },
  form: { pl: '/personal-loan', bt: '/balance-transfer', topup: '/top-up-loan', od: '/od-limit' },
  legal: { about: '/about', privacy: '/privacy-policy', terms: '/terms-and-conditions', cashback: '/cashback-terms' }
};

/** URL for a data-go target ("home", "product:pl", ...). "choose" opens the product chooser; without JS it goes to the eligibility form. */
export function pathForTarget(target) {
  const [group, key] = String(target).split(':');
  if (group === 'home') return '/';
  if (group === 'blog') return '/blog';
  if (group === 'choose') return SITE_ROUTES.form.pl;
  return SITE_ROUTES[group]?.[key] || null;
}

/** Turns `href="#" data-go="x"` into `href="/real/url" data-go="x"` so search engines can follow the link. Clicks are still handled in SiteShell. */
export const withHrefs = (html) => html.replace(/href="#" data-go="([^"]+)"/g, (m, target) => {
  const path = pathForTarget(target);
  return path ? `href="${path}" data-go="${target}"` : m;
});
