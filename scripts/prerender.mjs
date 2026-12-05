#!/usr/bin/env node
/**
 * Pre-renders every public page of the customer site (laxmicredit.com) after `vite build`.
 *
 *   node scripts/prerender.mjs      (run by `npm run build`)
 *
 * For each path in PUBLIC_PATHS (src/site/seo.js) it writes dist/<path>/index.html: the built index.html with
 *   - the page's own <title>, meta description, canonical URL, Open Graph / Twitter tags,
 *   - JSON-LD structured data (Organization + WebSite on home, BreadcrumbList on inner pages, FAQPage where the page has FAQs,
 *     BlogPosting on blog articles),
 *   - the page's real markup inside #root (same HTML the React app renders), so search engines do not depend on JavaScript.
 * React replaces #root on load, so visitors see the same page as before.
 * It also writes dist/spa.html (plain app shell, the fallback for every other URL; see vercel.json), dist/sitemap.xml
 * (with each page's last-changed date) and dist/llms.txt (a short plain-text guide to the site for AI assistants).
 *
 * New public page? Add it to PAGE_SEO in src/site/seo.js, its markup below in bodyFor(), and its path to the
 * pre-rendered route in vercel.json. The script stops the build if vercel.json does not route a pre-rendered page.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HEADER_HTML, FOOTER_HTML, OVERLAYS_HTML, HOME_HTML } from '../src/site/siteHtml.js';
import { P, svg, LOGO, logoAlt, renderProduct, renderLegal, productCardsHTML, guideCardsHTML, chooserOptsHTML, mnavListHTML, loanSheetListHTML } from '../src/site/siteData.js';
import { SITE_ROUTES, withHrefs } from '../src/site/siteRoutes.js';
import { SITE_URL, SITE_NAME, OG_IMAGE, PUBLIC_PATHS, PAGE_SEO, INDEXNOW_KEY, seoForPath, canonicalUrl, lastModified } from '../src/site/seo.js';
import { blogPosts, articleDateLine, relatedPosts } from '../src/data/blogData.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const text = (html) => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const keyOf = (group, p) => Object.keys(SITE_ROUTES[group]).find(k => SITE_ROUTES[group][k] === p);

/* ---------- page markup (mirrors what the React components render) ---------- */

/** What paintIcons / paintLogos do in the browser, done on the string. */
const paint = (html) => html
  .replace(/<(\w+)([^>]*\bdata-icon="(\w+)"[^>]*)>\s*<\/\1>/g, (m, tag, attrs, icon) => `<${tag}${attrs}>${svg(icon)}</${tag}>`)
  .replace(/<(\w+) class="([^"]*\bmono\b[^"]*)"([^>]*)>\s*([A-Z]{2})\s*<\/\1>/g, (m, tag, cls, rest, k) =>
    LOGO[k] ? `<${tag} class="${cls} lg"${rest}><img src="${LOGO[k]}" alt="${logoAlt(k)}"></${tag}>` : m);

const fill = (html, id, inner) => html.replace(new RegExp(`(id="${id}"[^>]*>)(</\\w+>)`), `$1${inner}$2`);

function shell(page, productKey, main) {
  let header = fill(HEADER_HTML, 'mnavList', mnavListHTML());
  if (productKey) header = header.replace(`data-go="product:${productKey}">`, `data-go="product:${productKey}" class="on">`);
  let overlays = fill(fill(OVERLAYS_HTML, 'loanSheetList', loanSheetListHTML()), 'opts', chooserOptsHTML())
    .replace('data-tab="home" class="on"', 'data-tab="home"');
  if (page === 'home') overlays = overlays.replace('data-tab="home"', 'data-tab="home" class="on"');
  if (page === 'product') overlays = overlays.replace('data-tab="loans"', 'data-tab="loans" class="on"');
  const footer = FOOTER_HTML.replace(/© \d{4}/, '© ' + new Date().getFullYear());
  return paint(withHrefs(`<div class="customer-facing-app lx js" data-page="${page}" data-prerender><div class="lx-island">${header}</div>${main}<div class="lx-island">${footer}</div><div class="lx-island">${overlays}</div></div>`));
}

const FORM_INTRO = {
  pl: 'Enter your salary, company and running EMIs once. We match them against the lending policy of 15+ banks &amp; NBFCs and show the loan amount, rate, EMI and tenure each one can offer you.',
  bt: 'Tell us your running personal loans and credit card dues. We show which banks will take them over at a lower rate, your new EMI and how much you save every month.',
  topup: 'Tell us about your running personal loan. We work out how much extra the same bank can give you on top of it, and the EMI on the top-up.',
  od: 'Check the overdraft limit our OD partner banks can give you. You pay interest only on the amount you actually use.'
};

function formPage(k, seo) {
  const names = { pl: 'Personal Loan', bt: 'Balance Transfer', topup: 'Top-Up Loan', od: 'OD Limit' };
  return `<div class="form-page"><div class="lxform"><div class="ahead"><div class="wrap">
    <div class="crumbs"><a href="/" data-go="home">Home</a> / ${names[k]} / Check eligibility</div>
    <h1>${seo.h1}</h1>
    <p>About 60 seconds · Soft check only · Your CIBIL score is not affected</p>
  </div></div>
  <div class="wrap" style="padding-top:24px;padding-bottom:48px;line-height:1.6"><p style="margin-bottom:12px">${FORM_INTRO[k]}</p>
    <p style="margin-bottom:12px">Free to check. No documents needed. 50% of your first EMI back from Laxmi Credit when your loan is disbursed through us (<a href="${SITE_ROUTES.legal.cashback}">T&amp;C apply</a>). Results are indicative; the final decision is the bank’s.</p>
    <p><a href="${SITE_ROUTES.product[k]}" style="color:#2563EB;font-weight:600">How we calculate your ${names[k].toLowerCase()}</a></p></div></div></div>`;
}

const blogHome = () => `<div class="blog-home-page"><div class="blog-nav-header"><a href="/" class="back-to-home">← Back to Home</a></div>
  <div class="blog-hero"><h1 class="text-glow">Financial <span class="gradient-text-ai">Knowledge Hub</span></h1><p>Expert insights to help you navigate the world of personal finance and loans.</p></div>
  <div class="blog-grid">${blogPosts.map(post => `<article class="blog-card glass-panel"><div class="blog-card-content"><div class="blog-date">${esc(post.date)}</div><h2 class="blog-title">${esc(post.title)}</h2><p class="blog-summary">${esc(post.summary)}</p><a href="/blog/${post.slug}" class="read-more-btn">Read Full Article <span class="arrow">→</span></a></div></article>`).join('')}</div></div>`;

const blogArticle = (post) => `<div class="blog-article-page"><div class="article-container"><a href="/blog" class="back-to-blog">← Back to Insights</a>
  <header class="article-header"><div class="article-meta"><span>${esc(articleDateLine(post))} • By ${esc(post.author)}</span></div><h1 class="article-title gradient-text-ai">${esc(post.title)}</h1></header>
  <div class="article-content">${post.content}</div>
  <div class="article-related"><h3>More guides</h3><ul>${relatedPosts(post).map(r => `<li><a href="/blog/${r.slug}">${esc(r.title)}</a></li>`).join('')}</ul></div>
  <div class="article-footer glass-panel"><h3>Ready to check your eligibility?</h3><p>Our AI analyzes 15+ banks to find your best matches instantly.</p><a href="/" class="cta-btn">Check Eligibility Now</a></div></div></div>`;

/** { page (data-page), productKey, main } for a path. */
function bodyFor(p, seo) {
  if (p === '/') return { page: 'home', main: `<main id="home" class="screen on">${fill(fill(HOME_HTML, 'prodCards', productCardsHTML()), 'guideCards', guideCardsHTML('home'))}</main>` };
  let k = keyOf('product', p);
  if (k) return { page: 'product', productKey: k, main: `<main id="product" class="screen on">${renderProduct(k)}</main>` };
  k = keyOf('legal', p);
  if (k) return { page: 'legal', main: `<main id="legal" class="screen on">${renderLegal(k)}</main>` };
  k = keyOf('form', p);
  if (k) return { page: 'form', productKey: k, main: formPage(k, seo) };
  if (p === '/blog') return { page: 'other', main: blogHome() };
  if (seo.post) return { page: 'other', main: blogArticle(seo.post) };
  throw new Error('prerender: no markup for ' + p);
}

/* ---------- structured data ---------- */

const ORGANIZATION = {
  '@type': 'Organization',
  '@id': SITE_URL + '/#organization',
  name: SITE_NAME,
  url: SITE_URL + '/',
  logo: { '@type': 'ImageObject', url: SITE_URL + '/laxmi-logo.png', width: 512, height: 512 },
  email: 'support@laxmicredit.com',
  telephone: '+91-70144-39276',
  // the brand's own profiles elsewhere, so search engines treat them as the same organisation
  sameAs: ['https://www.facebook.com/profile.php?id=61596997776966', 'https://www.instagram.com/laxmicreditofficial/'],
  address: { '@type': 'PostalAddress', streetAddress: 'P N 22, Pal Link Road, Shyam Nagar', addressLocality: 'Jodhpur', addressRegion: 'Rajasthan', postalCode: '342008', addressCountry: 'IN' },
  contactPoint: [{ '@type': 'ContactPoint', telephone: '+91-70144-39276', email: 'support@laxmicredit.com', contactType: 'customer service', areaServed: 'IN', availableLanguage: ['English', 'Hindi'] }]
};
const WEBSITE = { '@type': 'WebSite', '@id': SITE_URL + '/#website', name: SITE_NAME, alternateName: 'LaxmiCredit', url: SITE_URL + '/', inLanguage: 'en-IN', publisher: { '@id': SITE_URL + '/#organization' } };

/** Breadcrumb trail of a path: [[name, path], ...] after Home. */
function trail(p, seo) {
  const formKey = keyOf('form', p);
  if (formKey) return [[P[formKey].name, SITE_ROUTES.product[formKey]], [seo.crumb, p]];
  if (p.startsWith('/blog/')) return [['Blog', '/blog'], [seo.crumb, p]];
  return [[seo.crumb, p]];
}

function faqsIn(html) {
  const out = [];
  for (const m of html.matchAll(/<details[^>]*>\s*<summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g)) out.push([text(m[1]), text(m[2])]);
  return out;
}

function jsonLd(p, seo, main) {
  const blocks = [];
  if (p === '/') blocks.push({ '@context': 'https://schema.org', '@graph': [ORGANIZATION, WEBSITE] });
  else blocks.push({
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [['Home', '/'], ...trail(p, seo)].map(([name, at], i) => ({ '@type': 'ListItem', position: i + 1, name, item: canonicalUrl(at) }))
  });
  if (seo.post) blocks.push({
    '@context': 'https://schema.org', '@type': 'BlogPosting',
    headline: seo.post.title, description: seo.description,
    datePublished: seo.post.published, dateModified: seo.post.updated || seo.post.published,
    author: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL + '/' },
    publisher: { '@type': 'Organization', name: SITE_NAME, logo: { '@type': 'ImageObject', url: SITE_URL + '/laxmi-logo.png' } },
    image: OG_IMAGE, inLanguage: 'en-IN', mainEntityOfPage: canonicalUrl(p)
  });
  const faqs = faqsIn(main);
  if (faqs.length) blocks.push({
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } }))
  });
  // "<" escaped so text inside JSON can never close the script tag
  return blocks.map(b => `<script type="application/ld+json">${JSON.stringify(b).replace(/</g, '\\u003c')}</script>`).join('\n    ');
}

/* ---------- head ---------- */

function headTags(p, seo, main) {
  const url = canonicalUrl(p);
  return `<title>${esc(seo.title)}</title>
    <meta name="description" content="${esc(seo.description)}" />
    <link rel="canonical" href="${url}" />
    <meta property="og:type" content="${seo.post ? 'article' : 'website'}" />
    <meta property="og:site_name" content="${SITE_NAME}" />
    <meta property="og:locale" content="en_IN" />
    <meta property="og:title" content="${esc(seo.title)}" />
    <meta property="og:description" content="${esc(seo.description)}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${OG_IMAGE}" />
    <meta name="twitter:card" content="summary" />
    <meta name="twitter:title" content="${esc(seo.title)}" />
    <meta name="twitter:description" content="${esc(seo.description)}" />
    <meta name="twitter:image" content="${OG_IMAGE}" />${seo.post ? `
    <meta property="article:published_time" content="${seo.post.published}" />
    <meta property="article:modified_time" content="${seo.post.updated || seo.post.published}" />` : ''}
    ${jsonLd(p, seo, main)}`;
}

/** The built index.html without its page-specific head tags (they are re-added per page). */
function baseTemplate() {
  const html = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
  if (html.includes(' data-prerender>')) throw new Error('prerender: dist/index.html is already pre-rendered; run vite build first');
  const stripped = html
    .replace(/\s*<title>[\s\S]*?<\/title>/, '')
    .replace(/\s*<meta name="description"[^>]*>/, '')
    .replace(/\s*<link rel="canonical"[^>]*>/, '')
    .replace(/\s*<meta (?:property="og:|property="article:|name="twitter:)[^>]*>/g, '');
  if (!/<meta name="viewport"[^>]*>/.test(stripped) || !stripped.includes('<div id="root"></div>')) throw new Error('prerender: unexpected index.html layout');
  return stripped;
}

function render(template, p) {
  const seo = seoForPath(p);
  const { page, productKey, main } = bodyFor(p, seo);
  return template
    .replace(/(<meta name="viewport"[^>]*>)/, `$1\n    ${headTags(p, seo, main).replace(/\$/g, '$$$$')}`)
    .replace('<div id="root"></div>', () => `<div id="root">${shell(page, productKey, main)}</div>`);
}

/* ---------- checks against vercel.json ---------- */

function routedByVercel(p) {
  const routes = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8')).routes || [];
  const pre = routes.find(r => typeof r.dest === 'string' && r.dest.endsWith('/index.html') && r.dest.includes('$1'));
  return Boolean(pre && new RegExp(pre.src).test(p));
}

/* ---------- run ---------- */

const template = baseTemplate();

// Fallback for every other URL (and the admin console): the plain app shell with the site-wide description.
const home = seoForPath('/');
fs.writeFileSync(path.join(DIST, 'spa.html'), template.replace(/(<meta name="viewport"[^>]*>)/,
  `$1\n    <title>${esc(home.title)}</title>\n    <meta name="description" content="${esc(home.description)}" />`));

const missing = [];
for (const p of PUBLIC_PATHS) {
  const file = p === '/' ? path.join(DIST, 'index.html') : path.join(DIST, ...p.split('/').filter(Boolean), 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, render(template, p));
  if (p !== '/' && !routedByVercel(p)) missing.push(p);
}

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${PUBLIC_PATHS.map(p => `  <url><loc>${canonicalUrl(p)}</loc><lastmod>${lastModified(p)}</lastmod></url>`).join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(DIST, 'sitemap.xml'), sitemap);

// llms.txt: a short guide to the site for AI assistants (https://llmstxt.org). Built from the same page list.
const link = (p) => `- [${(PAGE_SEO[p].crumb || PAGE_SEO[p].title).replace(/ \| Laxmi Credit$/, '')}](${canonicalUrl(p)}): ${PAGE_SEO[p].description}`;
const R = SITE_ROUTES;
const llms = `# ${SITE_NAME}

> ${SITE_NAME} (${SITE_URL.replace('https://', '')}) is a free loan comparison platform in India for salaried borrowers. A borrower fills one short form and sees, for 15+ partner banks and NBFCs, the loan amount, interest rate, EMI and tenure each one can offer, in about 60 seconds. The check is a soft check and does not affect the CIBIL score.

Key facts:
- ${SITE_NAME} is a loan comparison and facilitation platform. It is not a bank or a lender and does not sanction or disburse loans. Results are indicative; the final decision is the lender's.
- Products compared: personal loan, balance transfer (of running personal loans and credit card dues), loan top-up, and overdraft (OD) limit.
- Checking eligibility is free for borrowers and needs no documents.
- Offer: 50% of the first EMI back as cashback, paid by ${SITE_NAME} (not by the bank) after a loan is disbursed through ${SITE_NAME}. Terms apply.
- Registered office: ${ORGANIZATION.address.streetAddress}, ${ORGANIZATION.address.addressLocality}, ${ORGANIZATION.address.addressRegion} ${ORGANIZATION.address.postalCode}, India. Phone ${ORGANIZATION.telephone}. Email ${ORGANIZATION.email}.

## Products

${Object.values(R.product).map(link).join('\n')}

## Check eligibility

${Object.values(R.form).map(link).join('\n')}

## Guides

${blogPosts.map(post => `- [${post.title}](${canonicalUrl('/blog/' + post.slug)}): ${post.summary}`).join('\n')}

## Policies

${Object.values(R.legal).map(link).join('\n')}
`;
fs.writeFileSync(path.join(DIST, 'llms.txt'), llms);

if (missing.length) {
  console.error('prerender: vercel.json does not route these pre-rendered pages (add them to the pre-rendered route):\n  ' + missing.join('\n  '));
  process.exit(1);
}
// IndexNow: on a production build, tell Bing (and the other IndexNow engines) which pages changed in the last two days,
// going by each page's last-changed date. Never fails the build.
if (process.env.VERCEL_ENV === 'production' || process.env.INDEXNOW_DRY_RUN) {
  const since = new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString().slice(0, 10);
  const urlList = PUBLIC_PATHS.filter(p => lastModified(p) >= since).map(canonicalUrl);
  const host = SITE_URL.replace('https://', '');
  if (!fs.existsSync(path.join(DIST, INDEXNOW_KEY + '.txt'))) console.warn('indexnow: key file missing from dist/, ping skipped');
  else if (!urlList.length) console.log('indexnow: no page changed in the last two days');
  else if (process.env.INDEXNOW_DRY_RUN) console.log('indexnow (dry run): would send ' + urlList.length + ' URLs\n  ' + urlList.join('\n  '));
  else {
    try {
      const res = await fetch('https://api.indexnow.org/indexnow', {
        method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, signal: AbortSignal.timeout(10000),
        body: JSON.stringify({ host, key: INDEXNOW_KEY, keyLocation: `${SITE_URL}/${INDEXNOW_KEY}.txt`, urlList })
      });
      console.log(`indexnow: sent ${urlList.length} URLs, HTTP ${res.status}`);
    } catch (err) { console.warn('indexnow: ping failed (' + (err?.message || err) + ')'); }
  }
}

console.log(`prerender: ${PUBLIC_PATHS.length} pages, spa.html, sitemap.xml and llms.txt written to dist/`);
