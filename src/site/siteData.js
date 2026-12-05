import { blogPosts } from '../data/blogData.js';
// Content of the customer site (products, worked examples, legal text) and the small HTML template helpers,
// taken from the approved design sample. Figures in the examples come from the eligibility engine for one
// sample profile (TCS, salary 60,000, CIBIL 760).
/* eslint-disable */

const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
const lakh = n => '₹' + (n / 1e5).toFixed(2) + ' L';
const emi = (p, roi, m) => { const r = roi / 1200; return p * r * Math.pow(1 + r, m) / (Math.pow(1 + r, m) - 1); };
const yrs = m => (m % 12 ? (m / 12).toFixed(1) : m / 12) + ' years';

const ICON = {
  rupee: '<path d="M7 5h10M7 10h10M7 5c6 0 6 10 0 10h-1l8 6"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.2-4 4.2-6 8-6s6.8 2 8 6"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  scale: '<path d="M12 3v18M6 21h12M4 7h16M7 7l-3 7a3.5 3.5 0 0 0 6 0zM17 7l-3 7a3.5 3.5 0 0 0 6 0z"/>',
  badge: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="m9 12 2 2 4-4"/>',
  swap: '<path d="M4 8h14l-3-3M20 16H6l3 3"/>',
  headset: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>',
  gift: '<rect x="3" y="8" width="18" height="5" rx="1"/><path d="M5 13v8h14v-8M12 8v13M12 8c-2-4-6-4-6-1s6 1 6 1zm0 0c2-4 6-4 6-1s-6 1-6 1z"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>',
  id: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="12" r="2"/><path d="M14 10h4M14 14h3"/>',
  file: '<path d="M6 3h9l4 4v14H6z"/><path d="M9 12h7M9 16h7"/>',
  plus: '<path d="M12 19V5M5 12l7-7 7 7"/>',
  od: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18"/><path d="M7 15h3"/><path d="M15 15h2"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  repeat: '<path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12"/><path d="M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/>',
  layers: '<path d="M12 3 2 8l10 5 10-5z"/><path d="m2 13 10 5 10-5"/>',
  heart: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.500-7 10-7 10z"/><path d="M9 11h2l1-2 1 4 1-2h2"/>',
  rings: '<circle cx="9" cy="14" r="5"/><circle cx="15" cy="14" r="5"/><path d="m8 4 1 2M16 4l-1 2"/>',
  home: '<path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  cap: '<path d="M2 9 12 4l10 5-10 5z"/><path d="M6 11.500V16c2 2 10 2 12 0v-4.500"/>',
  plane: '<path d="M3 13 21 4l-6 17-3-7z"/><path d="m12 14 9-10"/>',
  brief: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 13h18"/>'
};
const LOGO = {AX: '/logos/AX.png', CH: '/logos/CH.png', IC: '/logos/IC.png', PF: '/logos/PF.png', KO: '/logos/KO.png', AB: '/logos/AB.png', AF: '/logos/AF.png', ID: '/logos/ID.png', IN: '/logos/IN.png', BA: '/logos/BA.png', PI: '/logos/PI.png', TC: '/logos/TC.png', HD: '/logos/HD.png', IB: '/logos/IB.png', LT: '/logos/LT.png', AU: '/logos/AU.png', SM: '/logos/SM.png'};
const BANK_NAME = {AX: 'Axis Bank', CH: 'Cholamandalam', IC: 'ICICI Bank', PF: 'Poonawalla Fincorp', KO: 'Kotak Mahindra Bank', AB: 'Aditya Birla Finance', AF: 'Axis Finance', ID: 'IDFC FIRST Bank', IN: 'InCred Finance', BA: 'Bandhan Bank', PI: 'Piramal Finance', TC: 'Tata Capital', HD: 'HDFC Bank', IB: 'IndusInd Bank', LT: 'L&amp;T Finance', AU: 'AU Small Finance Bank', SM: 'SMFG India Credit'};
/** alt text of a bank logo image */
const logoAlt = (k) => (BANK_NAME[k] ? BANK_NAME[k] + ' logo' : '');
/* swap bank initials for the bank's logo wherever a .mono tile holds a known bank code */
function paintLogos(root){ if (!root) return; (root).querySelectorAll('.mono').forEach(el => { const k = el.textContent.trim(); if (LOGO[k] && !el.classList.contains('lg')) { el.classList.add('lg'); el.innerHTML = `<img src="${LOGO[k]}" alt="${logoAlt(k)}">`; } else if (!LOGO[k] && el.classList.contains('lg') && !el.querySelector('img')) el.classList.remove('lg'); }); }
const svg = (n, s) => `<svg class="i" viewBox="0 0 24 24"${s ? ` style="width:${s}px;height:${s}px"` : ''}>${ICON[n]}</svg>`;
const paintIcons = root => root.querySelectorAll('[data-icon]').forEach(el => { if (!el.innerHTML.trim()) el.innerHTML = svg(el.dataset.icon); });

/* ---------- REAL ENGINE FIGURES (sample customer: TCS, ₹60,000, CIBIL 760, age 32, Jaipur) ---------- */
const PL = [
  ['Axis Bank','AX','Super A',2160000,9.99,84,35847],['Cholamandalam','CH','Super A',2100000,14.5,84,39936],['ICICI Bank','IC','Elite',2076791,10.5,72,39000],
  ['Poonawalla Fincorp','PF','Super A',2021065,15,84,39000],['Kotak Mahindra Bank','KO','Super A',1860000,9.95,72,34411],['Aditya Birla Finance','AB','Cat B',1818619,15.55,72,39000],
  ['Axis Finance','AF','Super A',1560000,13.5,84,28805],['IDFC FIRST Bank','ID','Super A',1500000,10.99,84,25676],['SMFG India Credit','SM','Super A',1500000,18.5,60,38499],
  ['InCred Finance','IN','Cat B',1500000,13.49,60,34507],['Bandhan Bank','BA','Cat A',1440000,12.15,60,32141],['Piramal Finance','PI','Super A',1440000,13.99,72,29665],
  ['Tata Capital','TC','Super A',1410000,14,96,24494],['HDFC Bank','HD','Cat B',1320000,11,84,22602],['IndusInd Bank','IB','Super A',1200000,9.99,84,19915],
  ['L&T Finance','LT','Super A',1200000,14,72,24727],['AU Small Finance Bank','AU','Super A',1200000,14,60,27922]
].map(([name,m,tier,amt,roi,ten,e], i) => ({ i, name, m, tier, amt, roi, ten, emi: e, ok: true }));
const BT_OUT = 420000, BT_OLD = 10500 + 6000; // ₹3L loan (EMI ₹10,500) + ₹1.2L card dues (5% = ₹6,000 / month)
const BT = [
  ['Axis Bank','AX',1987200,9.99,84],['Poonawalla Fincorp','PF',1649611,16.25,84],['Axis Finance','AF',1404000,18,84],['IDFC FIRST Bank','ID',1350000,10.25,84],
  ['SMFG India Credit','SM',1350000,18.5,60],['Piramal Finance','PI',1296000,13.99,72],['Tata Capital','TC',1269000,14,96]
].map(([name,m,amt,roi,ten], i) => ({ i, name, m, tier: 'BT eligible', amt, roi, ten, emi: emi(BT_OUT, roi, ten), ok: true }))
 .concat([
  { i: 7, name: 'Cholamandalam', m: 'CH', ok: false, why: 'Cholamandalam allows BT only up to 5× monthly salary (₹3.00L); you want to move ₹4.20L.' },
  { i: 8, name: 'Aditya Birla Finance', m: 'AB', ok: false, why: 'Aditya Birla Finance allows BT only up to 6× monthly salary (₹3.60L); you want to move ₹4.20L.' },
  { i: 9, name: 'Kotak Mahindra Bank', m: 'KO', ok: false, why: 'Kotak Mahindra Bank does not allow credit-card balance transfer.' },
  { i: 10, name: 'HDFC Bank', m: 'HD', ok: false, why: 'HDFC Bank does not allow credit-card balance transfer.' },
  { i: 11, name: 'ICICI Bank', m: 'IC', ok: false, why: 'ICICI Bank does not allow credit-card balance transfer.' },
  { i: 12, name: 'Bandhan Bank', m: 'BA', ok: false, why: 'Bandhan Bank does not allow credit-card balance transfer.' },
  { i: 13, name: 'IndusInd Bank', m: 'IB', ok: false, why: 'IndusInd Bank does not allow credit-card balance transfer.' },
  { i: 14, name: 'L&T Finance', m: 'LT', ok: false, why: 'L&T Finance does not allow credit-card balance transfer.' },
  { i: 15, name: 'AU Small Finance Bank', m: 'AU', ok: false, why: 'AU Small Finance Bank does not allow credit-card balance transfer.' },
  { i: 16, name: 'InCred Finance', m: 'IN', ok: false, why: 'InCred Finance does not allow credit-card balance transfer.' }
 ]);
const TOPUP = [{ i: 0, name: 'HDFC Bank', m: 'HD', tier: 'Your running loan', amt: 820000, cap: 1320000, run: 500000, roi: 11, ten: 84, emi: 14040, ok: true }];
const OD = [
  ['Cholamandalam','CH',2100000,14.5,84],['Kotak Mahindra Bank','KO',1860000,9.95,72],['Aditya Birla Finance','AB',2135219,15.55,96],
  ['IDFC FIRST Bank','ID',1500000,10.99,84],['Tata Capital','TC',1410000,14,96]
].map(([name,m,amt,roi,ten], i) => ({ i, name, m, tier: 'OD partner', amt, roi, ten, perLakh: 100000 * roi / 1200, ok: true }));

/* ---------- PRODUCTS ---------- */
const P = {
  pl: {
    name: 'Personal Loan', icon: 'rupee', ic: 'b', short: 'A fresh loan for any need', tag: 'Up to ₹1 crore',
    card: 'Fresh loan for a wedding, travel, medical bills or anything else. Up to ₹1 crore.',
    kicker: 'Fresh personal loan', h1: 'A fresh personal loan, <span class="hl">sized to your salary</span>.',
    sub: 'See exactly how much each of 15+ banks &amp; NBFCs will lend you — amount, rate, EMI and tenure — before you apply anywhere. No collateral, no CIBIL impact while you compare.',
    cta: 'Check my personal loan offers', formTitle: 'Personal loan eligibility', s4: 'Existing EMIs',
    stats: [['₹1 Cr','Maximum loan'],['9.95%','Rates from (p.a.)'],['8 yrs','Longest tenure']],
    what: [['rupee','Up to ₹1 crore, unsecured','No collateral or guarantor. Use it for a wedding, travel, medical needs, home renovation or anything else.'],['clock','Tenure up to 8 years','A longer tenure keeps the EMI comfortable. You choose the tenure on your result card.'],['scale','Every bank decides differently','The same profile can get very different amounts at different banks. We show all of them side by side.']],
    how: [
      ['Your income','In-hand salary, plus incentives only where that bank counts them.','Income = salary + eligible incentive'],
      ['Your company category','Your employer is graded differently at each bank (Super A, A, B, C…). A better category means a higher FOIR and a lower rate.','Category → bank’s FOIR % and rate'],
      ['Your EMI room (FOIR)','Banks allow a set share of your income to go to EMIs. Your current EMIs and card dues are subtracted.','EMI room = income × FOIR − current EMIs'],
      ['Loan from your EMI room','We convert that EMI room into a loan at the bank’s rate and longest tenure.','Loan = EMI room ÷ EMI per ₹1 lakh'],
      ['Bank limits','The result is capped by the bank’s salary multiplier and its maximum loan.','Offer = lowest of loan, salary × multiplier, bank max']],
    faqs: [['How much personal loan can I get?','It depends on your salary, employer category, existing EMIs and each bank’s rules. Partner banks lend up to ₹1 crore.'],['Will checking reduce my CIBIL score?','No. We do not pull your credit report — you enter your score and we match your details with each bank’s policy. A bank makes an enquiry only when you apply with it.'],['Can I move an existing loan here?','Fresh loans only on this page. To move a costly loan or card dues, use Balance Transfer.'],['What is the minimum salary needed?','Most partner banks need a net monthly salary of ₹25,000 or more. A few start from ₹15,000.'],['Do I have to upload documents to check?','No. Nothing is uploaded on this website. After you choose a bank, our loan expert tells you what that bank needs.'],['Is there any fee?','No. Checking and comparing is free for borrowers. Any processing fee is charged by the lending bank under its own terms.'],['What happens after I see my offers?','You select the bank or banks you like and submit. A Laxmi Credit loan expert then calls you and takes your application to the bank.']]
  },
  bt: {
    name: 'Balance Transfer', icon: 'swap', ic: 'o', short: 'Move costly loans & card dues', tag: 'Lower EMI',
    card: 'Move a high-interest loan or credit card dues to a lower rate — often with extra cash on top.',
    kicker: 'Balance transfer', h1: 'Move costly loans to a <span class="hl">lower rate</span>.',
    sub: 'Transfer running personal loans and credit card dues to a bank that charges less. One EMI, lower interest — and many banks give extra cash on top.',
    cta: 'Check my balance transfer offers', formTitle: 'Balance transfer check', s4: 'Loans to move',
    stats: [['9.99%','BT rates from (p.a.)'],['₹9,530','Monthly saving in example'],['1','EMI instead of many']],
    what: [['swap','Lower interest','Move a high-interest personal loan or credit card dues to a lower bank rate — balance transfer rates start from 9.99% p.a.'],['layers','One EMI instead of many','Club several loans and cards into a single, smaller monthly EMI.'],['plus','Extra cash on top','Many banks lend more than your outstanding — the extra comes to you.']],
    how: [
      ['Your running loans & cards','You list each loan or card: bank, outstanding amount and EMI.','Total to move = sum of outstanding'],
      ['Each bank’s BT rules','Banks want some EMIs paid first, and some cap BT at a multiple of salary (e.g. 5× or 6×). We check each one.','e.g. Cholamandalam ≤ 5× salary, Aditya Birla ≤ 6×'],
      ['More EMI room','The EMIs of loans being closed are removed from your obligations, so your EMI room grows.','EMI room = income × FOIR − EMIs you keep'],
      ['New EMI & savings','The new loan clears your outstanding (plus any extra). We compare your old outgo with the new EMI.','Saving = old EMIs − new EMI']],
    faqs: [['Which loans can I transfer?','Running personal loans and credit card dues. Home and car loans are not moved here.'],['Do I need to have paid some EMIs?','Most banks want a few EMIs paid on the loan being moved. We check each bank’s rule for you.'],['Can I get extra money with BT?','Yes — many banks lend more than the outstanding. The extra is paid to you.'],['How much can I save?','It depends on your outstanding amount, the months left and the gap between your current rate and the new one. The check shows your new EMI and monthly saving for each bank.'],['Can I transfer credit card dues?','Yes, with the banks that accept them. Some partner banks take over only loans; your result shows which ones accept card dues.'],['Are there any charges?','The new bank may charge a processing fee and your current lender may charge a foreclosure fee. Both are set by the lenders. Checking on Laxmi Credit is free.'],['Will the check affect my CIBIL score?','No. We do not pull your credit report. A bank makes an enquiry only when you apply with it.']]
  },
  topup: {
    name: 'Loan Top-Up', icon: 'plus', ic: 'n', short: 'Extra money on a running loan', tag: 'No fresh start',
    card: 'Already paying a loan? Get extra funds on top of it from the same bank.',
    kicker: 'Loan top-up', h1: 'Need more? <span class="hl">Top up</span> your running loan.',
    sub: 'Already paying a personal loan? Get extra money on top of it from the same bank — your current outstanding is adjusted, and you continue with one EMI.',
    cta: 'Check my top-up', formTitle: 'Loan top-up check', s4: 'Running loan',
    stats: [['₹8.20L','Top-up in example'],['1','Bank: where your loan runs'],['60 sec','To see your top-up']],
    what: [['plus','Extra funds on your loan','Get additional money on top of your running loan, from the same bank.'],['shield','Same bank','We check the top-up with the bank where your loan is already running.'],['clock','Fresh tenure','The new amount runs on a fresh tenure, so the EMI stays manageable.']],
    how: [
      ['Your running loan','Bank, outstanding amount, EMI and how long it has been running.','We check the bank your loan is with'],
      ['Today’s eligibility at that bank','We calculate how much that bank would lend you today, using your current salary and category. The running loan’s EMI is not counted against you, because it gets closed.','Capacity = bank’s loan for your profile'],
      ['Top-up amount','Your outstanding is adjusted out of that capacity.','Top-up = capacity − outstanding'],
      ['Top-up EMI','We show the EMI on the top-up at the bank’s rate and tenure.','EMI on top-up amount']],
    faqs: [['Which bank gives the top-up?','The bank where your loan is running. If you have loans at more than one bank, we check each of them.'],['How long should my loan have run?','Usually at least 6–12 EMIs. Tell us how long it has been running and we check the bank’s rule.'],['What if my outstanding is too high?','If the outstanding is equal to or more than what the bank can lend today, a top-up isn’t possible yet — we’ll tell you clearly.'],['Will my EMI change?','Yes. Your outstanding and the top-up continue as one loan on a fresh tenure, with a new EMI. The check shows the EMI on the top-up.'],['Is a top-up better than a new loan?','A top-up keeps things with your current bank and a single EMI. A new loan lets you compare rates across banks. It is worth checking both.'],['Can I move my loan to another bank and take extra money?','Yes. That is a balance transfer with extra funds. Use the Balance Transfer check to see which banks offer it.'],['Will the check affect my CIBIL score?','No. We do not pull your credit report. A bank makes an enquiry only when you apply with it.']]
  },
  od: {
    name: 'OD Limit', icon: 'od', ic: 'g', short: 'Credit line — pay only for use', tag: 'Interest on use',
    card: 'Check your soft eligibility for a credit line. Draw anytime and pay interest only on what you use.',
    kicker: 'Overdraft (OD) limit', h1: 'A credit line that charges <span class="hl">only when you use it</span>.',
    sub: 'An OD limit is an amount the bank sanctions that you can draw anytime. Interest is charged only on the amount you use, for the days you use it. Repay and the limit is free again.',
    cta: 'Check my OD limit', formTitle: 'OD limit check', s4: 'Existing EMIs',
    stats: [['5','OD partner banks'],['₹21.35L','Highest limit in example'],['₹0','Interest on unused limit']],
    what: [['clock','Interest only on usage','An unused limit costs ₹0 in interest. Draw and repay anytime.'],['repeat','Use it again and again','Repay and the limit is available again — ideal for planned and surprise expenses.'],['layers','Close old loans with it','Optionally clear running loans from the limit — their EMIs stop.']],
    how: [
      ['OD partners','OD limits are offered by 5 partners: Tata Capital, Aditya Birla Finance, Kotak Mahindra Bank, Cholamandalam and IDFC FIRST Bank.','5 partner banks'],
      ['Limit sizing','Your limit is sized with the same bank policy as a loan: income, company category, FOIR and the bank’s caps.','Limit = bank’s eligible amount'],
      ['Interest on what you use','Interest is charged only on the amount you draw.','Monthly interest = used × rate ÷ 12'],
      ['Optional: close loans','If you clear running loans from the limit, that amount is used from the limit and those EMIs stop.','Available = limit − loans cleared']],
    faqs: [['How is OD different from a loan?','A loan gives you the full amount with a fixed EMI. An OD gives you a limit; you draw what you need and pay interest only on that.'],['Is there a charge on the unused limit?','There is no interest on the unused part. Any processing fee is as per the bank’s own terms.'],['Which banks offer OD?','Tata Capital, Aditya Birla Finance, Kotak Mahindra Bank, Cholamandalam and IDFC FIRST Bank.'],['How is the interest calculated?','Only on the amount you have drawn, for the time you have it. As a rough guide, monthly interest is the amount used × rate ÷ 12.'],['Can I repay and use the limit again?','Yes. When you repay, that part of the limit is available to draw again.'],['Does the 50% first-EMI cashback apply to OD?','An OD has no fixed first EMI, so cashback on OD is as confirmed by our loan expert at the time of application.'],['Will the check affect my CIBIL score?','No. We do not pull your credit report. A bank makes an enquiry only when you apply with it.']]
  }
};
const ORDER = ['pl', 'bt', 'topup', 'od'];

/* guides (blog articles) suggested on each product page and on the home page */
const GUIDES = {
  home: ['does-checking-loan-eligibility-affect-cibil-score', 'personal-loan-on-50000-salary', 'why-banks-offer-different-loan-amounts'],
  pl: ['what-is-foir-personal-loan', 'personal-loan-on-50000-salary', 'does-checking-loan-eligibility-affect-cibil-score'],
  bt: ['balance-transfer-guide-2026', 'credit-card-dues-to-personal-loan', 'top-up-loan-vs-new-personal-loan'],
  topup: ['top-up-loan-vs-new-personal-loan', 'balance-transfer-guide-2026', 'how-to-improve-loan-eligibility'],
  od: ['od-limit-vs-personal-loan', 'does-checking-loan-eligibility-affect-cibil-score', 'what-is-foir-personal-loan']
};
const escHtml = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** Cards linking to the guides of a page ('home' or a product key). */
const guideCardsHTML = (k) => (GUIDES[k] || []).map(slug => blogPosts.find(p => p.slug === slug)).filter(Boolean)
  .map(p => `<a class="prod" href="/blog/${p.slug}"><h4 style="margin-top:0">${escHtml(p.title)}</h4><p>${escHtml(p.summary)}</p><span class="go">Read the guide ${svg('arrow', 16)}</span></a>`).join('');

/* worked examples (engine figures) */
function exampleHTML(k){
  if (k === 'pl') { const e = emi(2160000, 9.99, 84);
    return { t: 'Worked example · Axis Bank', s: 'TCS employee, ₹60,000 salary, CIBIL 760, no EMIs', rows: [['Income considered','₹60,000'],['Company category','Super A'],['FOIR at Axis Bank','75% → ₹45,000'],['Loan from EMI room (9.99%, 84 m)',inr(45000 / emi(100000, 9.99, 84) * 100000)],['Salary × multiplier (36×)','₹21,60,000'],['Bank maximum','₹50,00,000']], res: ['Your offer', '₹21,60,000'], foot: 'EMI ' + inr(e) + ' · lowest of the three limits wins' }; }
  if (k === 'bt') { const ne = emi(BT_OUT, 9.99, 84);
    return { t: 'Worked example · Axis Bank', s: '₹3L personal loan (EMI ₹10,500) + ₹1.2L card dues', rows: [['Total to move','₹4,20,000'],['Old monthly outgo','₹16,500'],['New rate · tenure','9.99% · 84 months'],['New EMI on ₹4.20L',inr(ne)],['Extra cash available',inr(1987200 - BT_OUT)]], res: ['You save every month', inr(BT_OLD - ne)], foot: 'Card dues counted at 5% of outstanding per month' }; }
  if (k === 'topup') return { t: 'Worked example · HDFC Bank', s: 'Running HDFC loan: ₹5L outstanding, EMI ₹12,500', rows: [['HDFC capacity today','₹13,20,000'],['Running outstanding','− ₹5,00,000'],['Rate · tenure','11% · 84 months'],['EMI on top-up','₹14,040']], res: ['Your top-up', '₹8,20,000'], foot: 'Top-up = capacity − outstanding' };
  const used = 200000, mi = used * 9.95 / 1200;
  return { t: 'Worked example · Kotak Mahindra Bank', s: 'Limit ₹18.60L at 9.95% p.a.', rows: [['Approved limit','₹18,60,000'],['You use','₹2,00,000'],['Interest per day',inr(used * 9.95 / 36500)],['Unused ₹16.60L costs','₹0']], res: ['Interest this month', inr(mi)], foot: 'Monthly interest = used × rate ÷ 12' };
}
function visualHTML(k){
  const row = (m, name, sub, amt, tag, top) => `<div class="hrow${top ? ' htop' : ''}"><span class="mono">${m}</span><div class="hname"><b>${name}</b><span>${sub}</span></div><div class="hright"><div class="amt">${amt}</div>${tag ? `<span class="tagb">${tag}</span>` : ''}</div></div>`;
  const chipCb = t => `<div class="hchip h2c"><span class="pct">50%</span><div>${t}<small>from Laxmi Credit*</small></div></div>`;
  const chipOk = (a, b2) => `<div class="hchip h1c"><span class="tick">✓</span><div>${a}<small>${b2}</small></div></div>`;
  if (k === 'pl') return `<div class="visual">${chipCb('of your 1st EMI back')}<div class="hcard">
      <div class="hhead"><div><small>Eligibility report · Rohan Sharma</small><div class="ht">17 banks checked</div></div><span class="okb">Ready</span></div>
      ${PL.slice(0, 4).map((b, i) => row(b.m, b.name, `${b.roi.toFixed(2)}% · ${yrs(b.ten)}${i ? '' : ' · EMI ' + inr(b.emi)}`, lakh(b.amt), i ? '' : 'Best offer', !i)).join('')}
      <div class="hfoot"><span>+ 13 more banks</span><span class="cib">CIBIL 760 · unchanged</span></div></div>${chipOk('Soft check only', 'Your score stays safe')}</div>`;

  /* Balance transfer — two debts merge into one EMI */
  if (k === 'bt') { const ne = emi(BT_OUT, 9.99, 84);
    return `<div class="visual">${chipCb('of your 1st EMI back')}<div class="vz vbt">
      <div class="vzhero"><small>You save every month</small><b>${inr(BT_OLD - ne)}</b><span>by moving ₹4.20 L to one lower-rate loan</span></div>
      <div class="vzbody">
        <div class="vmerge">
          <div class="vdebts">
            <div class="vdebt"><i>${svg('rupee', 16)}</i><div><b>Personal loan</b><span>₹3.00 L outstanding</span></div><em>₹10,500</em></div>
            <div class="vdebt"><i>${svg('card', 16)}</i><div><b>Credit card dues</b><span>₹1.20 L outstanding</span></div><em>₹6,000</em></div>
          </div>
          <div class="vjoin"><span></span><i>${svg('arrow', 16)}</i></div>
          <div class="vone"><span class="mono">AX</span><div><small>One EMI at Axis Bank</small><b>${inr(ne)}</b><span>9.99% · 7 years</span></div></div>
        </div>
        <div class="vzfoot"><span>Old outgo <s>₹16,500</s> / month</span><span class="g">+ ${lakh(1987200 - BT_OUT)} extra cash available</span></div>
      </div></div>${chipOk('Soft check only', 'No CIBIL impact')}</div>`; }

  /* Top-up — capacity minus running loan = top-up */
  if (k === 'topup') return `<div class="visual">${chipCb('of your 1st EMI back')}<div class="vz vtu">
      <div class="vzbody">
        <div class="vtuhead"><span class="mono">HD</span><div><small>Top-up check · HDFC Bank</small><b>Eligible for a top-up</b></div><span class="okb">12+ EMIs paid</span></div>
        <div class="vmeter"><div class="vmfill" style="width:37.9%"><span>Running ₹5.00 L</span></div><div class="vmtop"><span>Top-up ₹8.20 L</span></div></div>
        <div class="vmscale"><span>₹0</span><span>HDFC can lend you ₹13.20 L today</span></div>
        <div class="veq"><div><small>Capacity</small><b>₹13.20 L</b></div><i>−</i><div><small>Running loan</small><b>₹5.00 L</b></div><i>=</i><div class="res"><small>Your top-up</small><b>₹8.20 L</b></div></div>
        <div class="vzfoot"><span>Top-up EMI <b>₹14,040</b></span><span>11.00% · 7 years</span><span class="g">Same bank as your running loan</span></div>
      </div></div>${chipOk('Same bank', 'On your running loan')}</div>`;

  /* OD limit — a credit line shown as a card with a usage meter */
  const od = OD.find(b => b.name.startsWith('Kotak')), used = 200000;
  return `<div class="visual"><div class="hchip h2c"><span class="pct">₹0</span><div>interest on unused limit<small>pay only for what you use</small></div></div><div class="vz vod">
      <div class="vcc"><div class="vcct"><span class="vchip"></span><span class="vcclab">OD LIMIT · CREDIT LINE</span><span class="mono">KO</span></div>
        <small>Available limit</small><b>${inr(od.amt)}</b>
        <div class="vccb"><span>ROHAN SHARMA</span><span>${od.roi.toFixed(2)}% p.a. · only on usage</span></div></div>
      <div class="vzbody">
        <div class="vuse"><div class="vusebar"><span style="width:${(used / od.amt * 100).toFixed(1)}%"></span></div><div class="vuselab"><span><i class="u"></i>Used ${lakh(used)}</span><span><i></i>Unused ${lakh(od.amt - used)}</span></div></div>
        <div class="vtwo"><div><small>Interest this month</small><b>${inr(used * od.roi / 1200)}</b><span>on ${lakh(used)} used</span></div><div class="z"><small>On the unused limit</small><b>₹0</b><span>no interest</span></div></div>
      </div></div>${chipOk('Draw anytime', 'Repay and reuse')}</div>`;
}
function renderProduct(k){
  const p = P[k], ex = exampleHTML(k);
  return `
  <section class="phero"><div class="wrap">
    <div>
      <div class="crumbs"><a href="#" data-go="home">Home</a> / ${p.name}</div>
      <span class="kicker">${p.kicker}</span>
      <h1>${p.h1}</h1>
      <p class="sub">${p.sub}</p>
      <div class="ctas"><a class="btn btn-o" href="#" data-go="form:${k}">${p.cta} →</a><a class="btn btn-line" href="#pcalc">How we calculate</a></div>
      <div class="pstats">${p.stats.map(s => `<div class="pstat"><b>${s[0]}</b><span>${s[1]}</span></div>`).join('')}</div>
    </div>
    ${visualHTML(k)}
  </div></section>
  <section><div class="wrap">
    <div class="head"><span class="kicker">What it is</span><h2 class="h2">${k === 'od' ? 'An OD limit, simply explained' : k === 'topup' ? 'A top-up, simply explained' : k === 'bt' ? 'Balance transfer, simply explained' : 'A personal loan, simply explained'}</h2></div>
    <div class="feats">${p.what.map((w, i) => `<div class="feat"><div class="ic ${['b','o','n'][i]}">${svg(w[0])}</div><h4>${w[1]}</h4><p>${w[2]}</p></div>`).join('')}</div>
  </div></section>
  <section class="bg2" id="pcalc"><div class="wrap">
    <div class="head"><span class="kicker">How we calculate</span><h2 class="h2">Exactly how we work out your <span class="hl">${{pl:'personal loan',bt:'balance transfer',topup:'top-up',od:'OD limit'}[k]}</span></h2><p class="lede">The same checks the bank runs — done for every partner bank, in seconds, using each bank’s own policy.</p></div>
    <div class="howgrid">
      <div class="how">${p.how.map((h, i) => `<div class="hstep"><div class="hname">${i + 1}</div><div><h4>${h[0]}</h4><p>${h[1]}</p><span class="fx">${h[2]}</span></div></div>`).join('')}</div>
      <div class="excard"><h4>${ex.t}</h4><div class="exsub">${ex.s}</div>${ex.rows.map(r => `<div class="ln"><span>${r[0]}</span><b>${r[1]}</b></div>`).join('')}<div class="res"><span>${ex.res[0]}</span><b>${ex.res[1]}</b></div><div class="exfoot">${ex.foot}. Figures from our eligibility engine for a sample profile; your result depends on your details.</div></div>
    </div>
  </div></section>
  <section><div class="wrap">
    <div class="two">
      <div class="panel"><h4>Who can apply</h4>
        <div class="kv"><span>Employment</span><b>Salaried</b></div>
        <div class="kv"><span>Age</span><b>21 – 60 years*</b></div>
        <div class="kv"><span>Net monthly salary</span><b>From ₹15,000*</b></div>
        <div class="kv"><span>${k === 'od' ? 'Partner banks' : 'Partner banks checked'}</span><b>${k === 'od' ? '5 OD partners' : k === 'topup' ? 'Bank of your running loan' : '15+ banks &amp; NBFCs'}</b></div>
        <p style="font-size:.74rem;color:var(--muted);margin-top:10px">*Varies by bank: most need ₹25,000+ salary; a few allow age up to 63 at loan end.</p>
      </div>
      <div class="panel"><h4>Documents (only after you choose a bank)</h4>
        <div class="docs"><div class="doc"><i>${svg('card', 17)}</i>PAN card</div><div class="doc"><i>${svg('id', 17)}</i>Aadhaar card</div><div class="doc"><i>${svg('file', 17)}</i>3 months' bank statements</div><div class="doc"><i>${svg('file', 17)}</i>${k === 'bt' || k === 'topup' ? 'Loan statement of running loan' : "3 months' salary slips"}</div></div>
      </div>
    </div>
  </div></section>
  <section class="bg2"><div class="wrap">
    <div class="xfaq eq">
      <div class="xfaqL">
        <span class="kicker">FAQs</span>
        <h2 class="h2">${p.name} <span class="hl">questions</span></h2>
        <div class="xhelp">
          <b>Still have a question?</b>
          <p>Talk to a loan advisor — Mon to Sat, 9:30 AM to 7:00 PM.</p>
          <div class="callnum"><i><svg class="i" viewBox="0 0 24 24" style="width:16px;height:16px"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg></i><b>+91 70144 39276</b></div>
        </div>
      </div>
      <div class="faq">${p.faqs.map((f, i) => `<details${i ? '' : ' open'}><summary>${f[0]}</summary><p>${f[1]}</p></details>`).join('')}</div>
    </div>
  </div></section>
  <section><div class="wrap">
    <div class="head"><span class="kicker">Guides</span><h2 class="h2">Worth reading <span class="hl">before you apply</span></h2></div>
    <div class="prods g3">${guideCardsHTML(k)}</div>
    <p style="margin-top:18px"><a href="/blog" style="color:var(--blue);font-weight:700">All guides →</a></p>
  </div></section>
  <div class="wrap" style="margin-top:96px"><div class="final"><h2>${p.cta.replace('Check my', 'Check your')} in <span>60 seconds</span></h2><p>Free. Soft check only. No impact on your CIBIL score.</p><a class="btn btn-o" href="#" data-go="form:${k}">${p.cta} →</a></div></div>`;
}

const LEGAL = {
  about: { title: 'About Laxmi Credit', updated: '5 December 2026', intro: 'Laxmi Credit is a loan comparison platform for salaried borrowers in India. This page explains who we are, what we do and how we earn.', sec: [
    ['What we do', ['You fill one short form with your salary, employer and running EMIs. We compare those details with the lending policy of each of our 15+ partner banks and NBFCs and show you, for every one of them, the loan amount, interest rate, EMI and tenure you are likely to get.', 'You can check four things: a personal loan, a balance transfer of running loans and credit card dues, a top-up on a running loan, and an overdraft (OD) limit.', 'When you choose a bank, a Laxmi Credit loan expert calls you and takes your application to that bank, up to disbursal.']],
    ['What we are not', ['Laxmi Credit is not a bank, an NBFC or a lender. We do not sanction or disburse loans.', 'The figures we show are indicative. The final loan amount, rate, EMI, tenure and approval are decided only by the bank after you apply.']],
    ['How we earn', ['Checking and comparing on Laxmi Credit is free for borrowers. We do not charge you any fee.', 'We are paid by the partner bank when a loan is disbursed through us. The 50% first-EMI cashback we give customers comes from our own funds, not from the bank.']],
    ['How the eligibility check works', ['You enter your own details, including your CIBIL score if you know it. We do not pull your credit report, so no enquiry is recorded with the credit bureau and your score is not affected.', 'A bank makes an enquiry only when you choose to apply with it.']],
    ['Your information', ['We use your details to work out your eligibility and to contact you about the offers you checked. We share them only with the banks you select and with service providers who work for us. We do not sell your information. The Privacy Policy on this website has the full details.']],
    ['Partner banks and NBFCs', ['ICICI Bank, HDFC Bank, Axis Bank, Kotak Mahindra Bank, IDFC FIRST Bank, IndusInd Bank, Bandhan Bank, AU Small Finance Bank, Tata Capital, Poonawalla Fincorp, Axis Finance, Cholamandalam, L&amp;T Finance, SMFG India Credit, Piramal Finance, InCred Finance and Aditya Birla Finance.']],
    ['Company details and contact', ['Registered office: Laxmi Credit, P N 22, Pal Link Road, Shyam Nagar, Jodhpur, Rajasthan – 342008.', 'GSTIN: 08KROPK5350Q1ZQ.', 'Phone: +91 70144 39276, +91 95091 88340. Email: support@laxmicredit.com.', 'Working hours: Monday to Saturday, 9:30 AM to 7:00 PM IST.']] ] },
  privacy: { title: 'Privacy Policy', intro: 'This policy explains what information Laxmi Credit collects when you check your loan eligibility, how we use it and who we share it with.', sec: [
    ['Who we are', ['Laxmi Credit is a loan comparison and facilitation platform for salaried borrowers. We are not a bank or a lender. Registered office: P N 22, Pal Link Road, Shyam Nagar, Jodhpur, Rajasthan – 342008. GSTIN: 08KROPK5350Q1ZQ.']],
    ['Information we collect', ['The details you enter in our eligibility form: your name and mobile number; state and city; monthly salary, incentives and the loan amount you need; age, CIBIL score as told by you, marital status and house type; employment type, total work experience and company name; and your running loans and credit cards (lender, outstanding amount, EMI).', 'We do not pull your credit report and we do not ask you to upload any document on this website.']],
    ['How we use it', ['To work out your indicative eligibility against each partner bank’s lending policy and show you the result.', 'To contact you by phone, SMS, WhatsApp or email about the offers you checked and to take your application forward.', 'To improve our service and keep records as required by law.']],
    ['Who we share it with', ['With the partner banks and NBFCs you select, and their authorised representatives, so that your application can be processed.', 'With service providers who host our website and data for us, under confidentiality obligations.', 'With authorities when the law requires it. We do not sell your information.']],
    ['Storage and security', ['Your details are stored on secure cloud servers with access limited to authorised Laxmi Credit staff. Data sent between your browser and our website is encrypted. A draft of your form may be kept in your browser for the current session so you do not lose what you typed; it is not kept after the session ends.']],
    ['Your choices', ['You can ask us to correct or delete your details, or to stop contacting you, by writing to support@laxmicredit.com or calling +91 70144 39276 / +91 95091 88340. We act on such requests within a reasonable time, unless the law requires us to keep the record.']],
    ['Changes to this policy', ['We may update this policy from time to time. The latest version will always be on this page.']] ] },
  terms: { title: 'Terms & Conditions', intro: 'By using the Laxmi Credit website you agree to these terms. Please read them before you check your eligibility.', sec: [
    ['What Laxmi Credit does', ['Laxmi Credit compares the lending policies of its partner banks and NBFCs against the details you enter, and shows you indicative offers for a personal loan, balance transfer, loan top-up or overdraft (OD) limit. We then help you apply to the bank you choose. We are not a lender and we do not sanction or disburse loans.']],
    ['Results are indicative', ['The amounts, interest rates, EMIs and tenures shown are soft-eligibility, indicative values worked out from each bank’s policy using the details you entered. They are not a sanction or a guarantee of a loan.', 'The final loan amount, rate, EMI, tenure, fees and approval are decided only by the bank after you apply and it verifies your documents and credit record.']],
    ['Your responsibilities', ['You agree to give true, accurate and complete information, and to use the website only for yourself. Incorrect details (for example salary, CIBIL score, company or existing EMIs) will make the result inaccurate.']],
    ['No fee to borrowers', ['Checking eligibility and comparing offers on Laxmi Credit is free. Any processing fee, interest or other charge on a loan is charged by the lending bank under its own terms. Laxmi Credit is paid by the partner bank when a loan is disbursed.']],
    ['Contact from us', ['By submitting the form you agree that Laxmi Credit and the partner banks you select may contact you by phone, SMS, WhatsApp or email about your application, even if your number is registered under DND.']],
    ['Cashback offer', ['The 50% first-EMI cashback is a separate offer from Laxmi Credit and is governed by the Cashback Terms & Conditions on this website.']],
    ['Limitation of liability', ['We take care to keep bank policies and calculations up to date, but banks change their policies without notice and we cannot guarantee that every figure is current or error-free. Laxmi Credit is not liable for a bank’s decision to approve, reduce or reject a loan, or for any loss arising from reliance on indicative results.']],
    ['Governing law', ['These terms are governed by the laws of India. Courts at Jodhpur, Rajasthan have jurisdiction over any dispute.']],
    ['Contact', ['support@laxmicredit.com · +91 70144 39276 · +91 95091 88340 · Mon to Sat, 9:30 AM to 7:00 PM.']] ] },
  cashback: { title: 'Cashback Terms & Conditions', intro: 'Laxmi Credit gives you 50% of your first EMI back when your loan is processed through us. These terms explain how it works.', sec: [
    ['The offer', ['If your loan is applied for and disbursed through Laxmi Credit, we pay you a cashback equal to 50% of your first EMI on that loan.', 'The cashback is paid by Laxmi Credit from its own funds. It is not an offer from any bank or NBFC, and it is the same whichever partner bank you choose.']],
    ['Who is eligible', ['You checked your eligibility on Laxmi Credit and applied to the bank through a Laxmi Credit loan expert.', 'The loan was sanctioned and disbursed by the partner bank.', 'You have paid your first EMI to the bank on time.']],
    ['How and when it is paid', ['After your first EMI is paid, Laxmi Credit transfers the cashback to your bank account. Our loan expert will confirm the amount and collect your account details.', 'The cashback amount is calculated on the first EMI as per the bank’s repayment schedule.']],
    ['When cashback does not apply', ['The loan is cancelled, rejected or not disbursed.', 'You applied to the bank directly or through another agent or channel for the same loan.', 'The details given to us were false or incomplete.', 'For an overdraft (OD) limit there is no fixed first EMI, so cashback on OD is as confirmed by our loan expert at the time of application.']],
    ['General', ['One cashback per disbursed loan. Laxmi Credit may change or withdraw the offer for new applications at any time; applications already disbursed are not affected.', 'Any tax on the cashback, if applicable, is borne by the customer. In case of a dispute, Laxmi Credit’s decision is final, subject to the Terms & Conditions of this website.']] ] }
};
function renderLegal(k){
  const d = LEGAL[k] || LEGAL.privacy;
  return `<div class="lghead"><div class="wrap"><div class="crumbs"><a href="#" data-go="home">Home</a> / ${d.title}</div><h1>${d.title}</h1><p>${d.intro}</p><span class="lgdate">Last updated: ${d.updated || '27 November 2026'}</span></div></div>
  <div class="wrap lgwrap">
    <nav class="lgnav">${Object.keys(LEGAL).map(x => `<a href="#" data-go="legal:${x}" class="${x === k ? 'on' : ''}">${LEGAL[x].title}</a>`).join('')}</nav>
    <article class="lgbody">${d.sec.map((x, i) => `<section><h3><i>${i + 1}</i>${x[0]}</h3>${x[1].length > 1 ? '<ul>' + x[1].map(t => `<li>${t}</li>`).join('') + '</ul>' : `<p>${x[1][0]}</p>`}</section>`).join('')}</article>
  </div>`;
}

/* lists built from the product data (home product cards, product chooser, phone menu, phone products sheet) */
const productCardsHTML = () => ORDER.map(k => `<a class="prod" href="#" data-go="product:${k}"><span class="ic ${P[k].ic}">${svg(P[k].icon)}</span><h4>${P[k].name}</h4><p>${P[k].card}</p><span class="go">Learn more ${svg('arrow', 16)}</span></a>`).join('');
const chooserOptsHTML = () => ORDER.map(k => `<button class="opt" data-go="form:${k}"><span class="ic ${P[k].ic}">${svg(P[k].icon)}</span><span class="ot"><b>${P[k].name}</b><span>${P[k].short}</span><em>${P[k].tag}</em></span><span class="arr">${svg('arrow', 18)}</span></button>`).join('');
const mnavListHTML = () => ORDER.map(k => `<a href="#" data-go="product:${k}"><span class="ic ${P[k].ic}" style="width:38px;height:38px;border-radius:12px">${svg(P[k].icon, 18)}</span><span>${P[k].name}<small>${P[k].short}</small></span></a>`).join('');
const loanSheetListHTML = () => ORDER.map(k => `<a href="#" data-go="product:${k}"><span class="ic ${P[k].ic}" style="width:42px;height:42px;border-radius:13px">${svg(P[k].icon, 19)}</span><span><b>${P[k].name}</b><small>${P[k].short}</small></span>${svg('arrow', 16)}</a>`).join('');

export { inr, lakh, emi, yrs, ICON, svg, paintIcons, paintLogos, P, ORDER, LEGAL, renderProduct, renderLegal, LOGO, logoAlt, guideCardsHTML, productCardsHTML, chooserOptsHTML, mnavListHTML, loanSheetListHTML };
