/**
 * Customer eligibility report (A4 PDF).
 *
 *   buildEligibilityReportHtml({ form, results, generatedAt, choices }) -> HTML string
 *   downloadEligibilityReport({ form, results, fileName, onProgress, choices }) -> Promise<{ fileName, pages }>
 *
 * `form`    = the object the results page gets as `metadata` (see combinedData in CustomerFacingApp.jsx).
 * `results` = the engine result array the results page gets.
 * `choices` = optional { [bankName]: { amount, tenure } } — the amount / tenure the customer picked on a card
 *             (the results page passes its own; the admin page leaves it out = each bank's default offer).
 *
 * Used by the customer results page and by the admin Lead Management page, where both objects come out of
 * Firestore via JSON (no functions, Infinity turned into null, fields may be missing) — so everything here
 * reads defensively and works on plain data only.
 *
 * Every figure follows the results page (CustomerResultsDisplay.jsx): same product detection, same default
 * sort, same quote (max amount at max tenure unless the customer chose otherwise), same reject reasons.
 */
import { quoteOffer } from './offerQuote.js';
import { emiFor } from '../banks/shared/policyHelpers.js';
import { lenderDisplayName, otherLoanLabel } from '../config/lenderLists.js';

// ── formatting ─────────────────────────────────────────────────────────
const DASH = '—';
const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const has = (v) => v !== undefined && v !== null && String(v).trim() !== '';
const esc = (v) => String(v ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const inr = (n) => `₹${Math.round(num(n)).toLocaleString('en-IN')}`;
/** Money a customer typed: blank / 0 / not a number -> "—". */
const money = (v) => (has(v) && num(v) > 0 ? inr(v) : DASH);
const lakhWords = (n) => `₹${(num(n) / 1e5).toFixed(2)} lakh`;
const lakhShort = (n) => `₹${(num(n) / 1e5).toFixed(2)}L`;
const pct = (r) => `${num(r).toFixed(2)}%`;
const yrs = (m) => {
  const v = num(m);
  if (!v) return DASH;
  return `${v % 12 ? (v / 12).toFixed(1) : v / 12} ${v === 12 ? 'year' : 'years'}`;
};
const yrsShort = (m) => { const v = num(m); return v ? `${v % 12 ? (v / 12).toFixed(1) : v / 12} yrs` : DASH; };
const tenureText = (m) => (num(m) ? `${yrs(m)} (${num(m)} months)` : DASH);
const text = (v) => (has(v) ? esc(String(v).trim()) : DASH);
const titleCase = (s) => String(s || '').replace(/\b([a-z])/g, (m) => m.toUpperCase());
const yesNo = (v) => (v === true || v === 'true' || v === 'yes' ? 'Yes' : (v === false || v === 'false' || v === 'no' ? 'No' : DASH));

const ADVISOR_PHONE = '+91 70144 39276';
const SUPPORT_EMAIL = 'support@laxmicredit.com';
const CARD_PAYMENT_SHARE = 0.05; // same 5% of card dues the form, engine and results page use

const LENDERS = {
  'kotak mahindra bank': 'Kotak Mahindra Bank', 'hdfc bank': 'HDFC Bank', 'icici bank': 'ICICI Bank',
  'sbi cards / sbi bank': 'State Bank of India (SBI)', 'axis bank': 'Axis Bank', 'indusind bank': 'IndusInd Bank',
  'idfc bank': 'IDFC First Bank', 'rbl bank': 'RBL Bank', 'standard chartered bank': 'Standard Chartered Bank',
  'hsbc bank': 'HSBC Bank', 'bandhan bank': 'Bandhan Bank', 'cholamandalam finance': 'Cholamandalam Finance',
  'tata capital': 'Tata Capital', 'poonawala finance': 'Poonawala Finance', 'axis finance': 'Axis Finance',
  'piramal finance': 'Piramal Finance', 'l&t finance': 'L&T Finance', 'smfg india credit': 'SMFG India Credit',
  'incred finance': 'Incred Finance', 'au small finance bank': 'AU Small Finance Bank',
  'aditya birla finance': 'Aditya Birla Finance', other: 'Other Bank / NBFC (Not Listed)'
};
const lenderName = (v) => {
  if (!has(v)) return '';
  const key = String(v).trim().toLowerCase();
  const full = lenderDisplayName(key);
  return LENDERS[key] || (full !== key ? full : (String(v) === key ? titleCase(String(v)) : String(v)));
};
const LOAN_TYPES = { pl: 'Personal Loan', hl: 'Home Loan', other: 'Other Loan' };
const loanTypeOf = (l) => {
  const t = l?.loanType || (l?.type === 'Home Loan' ? 'hl' : (l?.type === 'Other Loan' ? 'other' : 'pl'));
  if (t === 'other' && l?.otherPurpose) return otherLoanLabel(l.otherPurpose);
  return LOAN_TYPES[t] || 'Personal Loan';
};
const EXPERIENCE = {
  below_3m: 'Less than 3 months', '3m_to_6m': '3 to 6 months', '6m_to_12m': '6 to 12 months',
  '1y_to_2y': '1 to 2 years', '3m_to_24m': '3 to 24 months', above_24m: 'More than 2 years'
};
const PRODUCTS = {
  pl: { title: 'Personal Loan eligibility', short: 'Personal Loan' },
  bt: { title: 'Balance Transfer eligibility', short: 'Balance Transfer' },
  topup: { title: 'Loan Top-Up eligibility', short: 'Loan Top-Up' },
  od: { title: 'OD Limit eligibility', short: 'OD Limit' }
};

/** Engine `adjust` after a JSON round trip: Infinity came back as null — put it back so quoteOffer works. */
const cleanAdjust = (adj) => {
  if (!adj || typeof adj !== 'object') return null;
  const fixRows = (rows) => (Array.isArray(rows)
    ? rows.filter(r => r && Number.isFinite(Number(r.rate)))
      .map(r => ({ ...r, from: num(r.from), to: r.to == null ? Infinity : num(r.to), rate: num(r.rate) }))
    : []);
  const out = {
    ...adj,
    maxLoan: adj.maxLoan == null ? Infinity : num(adj.maxLoan),
    minLoan: num(adj.minLoan),
    emiRoom: num(adj.emiRoom),
    minTenureMonths: num(adj.minTenureMonths),
    maxTenureMonths: num(adj.maxTenureMonths),
    roiTable: fixRows(adj.roiTable)
  };
  if (Array.isArray(adj.roiTables)) out.roiTables = adj.roiTables.map(x => ({ ...x, table: fixRows(x?.table) }));
  if (!out.maxTenureMonths || !out.minTenureMonths || (!out.roiTable.length && !out.roiTables?.length)) return null;
  return out;
};

const safeQuote = (adjust, amount, tenure) => {
  try {
    const q = quoteOffer(adjust, amount, tenure);
    return q && q.amount > 0 && Number.isFinite(q.emi) && q.rate != null ? q : null;
  } catch {
    return null;
  }
};

// ── the model: the same figures the results page shows ──────────────────
const buildModel = ({ form, results, choices }) => {
  const f = form && typeof form === 'object' ? form : {};
  const list = (Array.isArray(results) ? results : []).filter(r => r && typeof r === 'object');
  const picks = choices && typeof choices === 'object' ? choices : {};

  const isTopUpMode = Boolean(f.productMode === 'topup' || f.mode === 'topup' || (list.length > 0 && list.every(r => r.isTopUp)));
  const sameBankTopUps = isTopUpMode ? [] : list.filter(r => r.isTopUp);
  const mainResults = isTopUpMode ? list : list.filter(r => !r.isTopUp);
  const isODMode = Boolean(f.productMode === 'od' || f.mode === 'od' || list.some(r => r.isOD));
  const isODBT = Boolean(isODMode && (f.wantsBT || f.isBTMode
    || (Array.isArray(f.loansForBT) && f.loansForBT.length > 0) || list.some(r => r.isODBT)));

  // Balance transfer: what is being moved
  const btList = Array.isArray(f.loansForBT) ? f.loansForBT.filter(Boolean) : [];
  const isCard = (l) => l?.type === 'Credit Card' || (l?.creditLimitUsed !== undefined && l?.monthlyEMI === undefined);
  const btCards = btList.filter(isCard);
  const btLoans = btList.filter(l => !isCard(l));
  const btOut = num(list.find(r => num(r.btTotalOutstanding) > 0)?.btTotalOutstanding)
    || btList.reduce((s, l) => s + num(l.outstandingAmount ?? l.creditLimitUsed), 0);
  const btLoanEmi = btLoans.reduce((s, l) => s + num(l.monthlyEMI ?? l.emi), 0);
  const btCardPay = btCards.reduce((s, c) => s + num(c.creditLimitUsed ?? c.outstandingAmount) * CARD_PAYMENT_SHARE, 0);
  const btOld = Math.round(btLoanEmi + btCardPay);
  const btParts = [
    btLoans.length ? `${btLoans.length} loan${btLoans.length > 1 ? 's' : ''}` : '',
    btCards.length ? `${btCards.length} card${btCards.length > 1 ? 's' : ''}` : ''
  ].filter(Boolean).join(' + ');

  const hasBTData = !isTopUpMode && !isODMode && btOut > 0 && Boolean(
    f.uiMode === 'bt' || f.isBTMode || f.wantsBT || list.some(r => r.isBTMode)
  );
  const k = isTopUpMode ? 'topup' : (isODMode ? 'od' : (hasBTData ? 'bt' : 'pl'));

  const offerAmt = (b) => (b.isTopUp
    ? num(b.topUpAmount || b.loanAmount)
    : (b.isOD ? num(b.odLimit || b.loanAmount) : num(b.maxEligibleLoan || b.loanAmount)));
  const adjOf = (b) => (b.eligible && !b.isTopUp && !b.isOD ? cleanAdjust(b.adjust) : null);
  const maxTenureOf = (b) => num(adjOf(b)?.maxTenureMonths || b.loanTenureMonths || b.maxTenureMonths);

  // The amount / tenure the card shows (customer's choice, else max amount at max tenure).
  const quoteFor = (b) => {
    const adj = adjOf(b);
    if (!adj) return null;
    const choice = picks[b.bankName] || {};
    const t = Math.min(adj.maxTenureMonths, Math.max(adj.minTenureMonths, Math.round(num(choice.tenure) || adj.maxTenureMonths)));
    const bounds = safeQuote(adj, 0, t);
    if (!bounds) return null;
    const btMin = b.isBTMode ? num(b.btTotalOutstanding) : 0;
    const minAmount = Math.min(bounds.maxAmount, Math.max(bounds.minAmount, btMin));
    const amount = Math.min(bounds.maxAmount, Math.max(minAmount, num(choice.amount) || bounds.maxAmount));
    return safeQuote(adj, amount, t);
  };
  const btQuote = (b, tenure) => {
    const t = tenure || maxTenureOf(b);
    const adj = adjOf(b);
    const q = adj ? safeQuote(adj, btOut, t) : null;
    if (q) return { amount: q.amount, emi: q.emi, rate: q.rate, t: q.tenureMonths };
    return { amount: btOut, emi: emiFor(btOut, num(b.interestRate), t), rate: num(b.interestRate), t };
  };

  const SORT_FN = {
    amt: (a, b) => offerAmt(b) - offerAmt(a),
    roi: (a, b) => num(a.interestRate) - num(b.interestRate) || offerAmt(b) - offerAmt(a),
    save: (a, b) => btQuote(a).emi - btQuote(b).emi
  };
  const sortKey = { pl: 'amt', bt: 'save', topup: 'amt', od: 'roi' }[k];
  const eligibleMain = [...mainResults.filter(r => r.eligible)].sort(SORT_FN[sortKey]);
  const rejectedMain = mainResults.filter(r => !r.eligible);
  const topUpEligible = sameBankTopUps.filter(r => r.eligible);
  const topUpRejected = sameBankTopUps.filter(r => !r.eligible);

  const tierText = (b) => (b.category === 'Unlisted' ? 'Unlisted company'
    : (has(b.category) ? `Company category ${esc(b.category)} at this bank` : ''));

  /** One eligible bank, as its card on the results page shows it. */
  const offerOf = (b) => {
    const sameBank = Boolean(b.isTopUp && !isTopUpMode);
    const base = { bank: b, sameBank, tier: tierText(b), facts: [], hl: null };
    if (b.isTopUp) {
      const emi = num(b.monthlyEMI);
      const facts = [];
      if (num(b.totalCapacity) > 0) facts.push(['Bank can lend you today', inr(b.totalCapacity)]);
      if (num(b.runningLoanOutstanding) > 0) facts.push(['Running loan outstanding', `− ${inr(b.runningLoanOutstanding)}`]);
      facts.push(['Top-up amount', inr(offerAmt(b)), 'g']);
      return {
        ...base, kind: 'topup',
        amountLabel: 'Top-up amount', amount: offerAmt(b),
        metrics: [['Top-up EMI', inr(emi)], ['Interest rate', `${pct(b.interestRate)} p.a.`], ['Tenure', tenureText(b.loanTenureMonths)]],
        facts, cashback: emi / 2,
        cells: [
          ['Bank can lend today', num(b.totalCapacity) > 0 ? inr(b.totalCapacity) : DASH],
          ['Running loan', num(b.runningLoanOutstanding) > 0 ? `− ${inr(b.runningLoanOutstanding)}` : DASH],
          ['Top-up amount', inr(offerAmt(b)), 'hi'],
          ['Rate p.a.', pct(b.interestRate)], ['EMI / month', inr(emi)], ['Tenure', yrsShort(b.loanTenureMonths)]
        ]
      };
    }
    if (b.isOD || isODMode) {
      const rate = num(b.interestRate);
      const limit = offerAmt(b);
      const perDay = num(b.dailyInterestPerLakh) || (100000 * rate) / 36500;
      const perMonth = num(b.monthlyInterestPerLakh) || Math.round((100000 * rate) / 1200);
      if (b.isODBT || isODBT) {
        const facts = [['Total OD limit', inr(b.totalSanctionedLimit || limit)]];
        facts.push(['Old loans cleared from the limit', `− ${inr(b.debtClearedPOS || b.utilizedODLimit)}`]);
        facts.push(['Free limit, ₹0 interest until used', inr(b.availableODLimit), 'g']);
        if (num(b.oldLoanEMI) > 0) facts.push(['Your loan EMI today', inr(b.oldLoanEMI)]);
        facts.push(['Interest on the used limit / month', inr(b.monthlyInterestOnUsed)]);
        return {
          ...base, kind: 'od',
          amountLabel: 'OD limit', amount: num(b.totalSanctionedLimit) || limit,
          metrics: [['Interest rate', `${pct(rate)} p.a.`], ['Interest on used / month', inr(b.monthlyInterestOnUsed)], ['Repayment', 'No fixed EMI']],
          facts, cashback: 0,
          cells: [
            ['Total OD limit', inr(b.totalSanctionedLimit || limit), 'hi'],
            ['Loans cleared', `− ${inr(b.debtClearedPOS || b.utilizedODLimit)}`],
            ['Free limit (₹0 int.)', inr(b.availableODLimit)],
            ['Rate p.a.', pct(rate)], ['Interest on used / mo', inr(b.monthlyInterestOnUsed)]
          ]
        };
      }
      return {
        ...base, kind: 'od',
        amountLabel: 'OD limit', amount: limit,
        metrics: [['Interest rate', `${pct(rate)} p.a.`], ['Per ₹1 lakh used', `${inr(perDay)} / day · ${inr(perMonth)} / month`], ['Repayment', 'No fixed EMI']],
        facts: [['Interest is charged only on the amount you use', 'Unused limit: ₹0 interest']],
        cashback: 0,
        cells: [
          ['OD limit', inr(limit), 'hi'], ['Rate p.a.', pct(rate)],
          ['Interest per ₹1L used', `${inr(perMonth)} / mo`], ['Unused limit', '₹0 interest'], ['Repayment', 'No fixed EMI']
        ]
      };
    }
    if (k === 'bt') {
      const q = quoteFor(b);
      const t = q ? q.tenureMonths : maxTenureOf(b);
      const v = btQuote(b, t);
      const maxAmt = q ? q.maxAmount : offerAmt(b);
      const saving = btOld - v.emi;
      const facts = [
        ['Loans' + (btCards.length ? ' and cards' : '') + ' moved to this bank', inr(btOut)],
        [`New single EMI on ${lakhShort(v.amount)}`, inr(v.emi)]
      ];
      if (btOld > 0) facts.push(['What you pay on them today', inr(btOld)]);
      if (btOld > 0 && saving > 0) facts.push(['You save every month', inr(saving), 'g']);
      facts.push(['Extra cash in hand, up to', inr(Math.max(0, maxAmt - btOut)), 'g']);
      return {
        ...base, kind: 'bt',
        amountLabel: 'Total loan up to', amount: maxAmt,
        metrics: [['New EMI', inr(v.emi)], ['Interest rate', `${pct(v.rate)} p.a.`], ['Tenure', tenureText(v.t)]],
        facts, cashback: v.emi / 2,
        cells: [
          ['Total loan up to', inr(maxAmt), 'hi'], ['Rate p.a.', pct(v.rate)], ['New EMI', inr(v.emi)],
          ['Tenure', yrsShort(v.t)], ['Saves / month', btOld > 0 && saving > 0 ? inr(saving) : DASH, 'g'],
          ['Extra cash', inr(Math.max(0, maxAmt - btOut)), 'g']
        ]
      };
    }
    const q = quoteFor(b);
    if (q) {
      const facts = [];
      if (q.amount < q.maxAmount) facts.push(['Approved up to', inr(q.maxAmount)]);
      return {
        ...base, kind: 'pl',
        amountLabel: q.amount < q.maxAmount ? 'Your chosen amount' : 'Approved up to', amount: q.amount,
        metrics: [['EMI', `${inr(q.emi)} / month`], ['Interest rate', `${pct(q.rate)} p.a.`], ['Tenure', tenureText(q.tenureMonths)]],
        facts, cashback: q.emi / 2,
        cells: [
          [q.amount < q.maxAmount ? 'Chosen amount' : 'Approved up to', inr(q.amount), 'hi'], ['Rate p.a.', pct(q.rate)],
          ['EMI / month', inr(q.emi)], ['Tenure', yrsShort(q.tenureMonths)]
        ]
      };
    }
    const emi = num(b.monthlyEMI);
    return {
      ...base, kind: 'pl',
      amountLabel: 'Approved up to', amount: offerAmt(b),
      metrics: [['EMI', `${inr(emi)} / month`], ['Interest rate', `${pct(b.interestRate)} p.a.`], ['Tenure', tenureText(b.loanTenureMonths)]],
      facts: [], cashback: emi / 2,
      cells: [
        ['Approved up to', inr(offerAmt(b)), 'hi'], ['Rate p.a.', pct(b.interestRate)],
        ['EMI / month', inr(emi)], ['Tenure', yrsShort(b.loanTenureMonths)]
      ]
    };
  };

  const notAllowed = (b) => {
    const r = String(b.reason || '').toLowerCase();
    return Boolean(b.btNotAllowed || r.includes('not allow') || r.includes('fresh funding'));
  };
  const rejectOf = (b) => ({
    bank: b,
    sameBank: Boolean(b.isTopUp && !isTopUpMode),
    status: b.isTopUp ? 'Top-up not possible' : (notAllowed(b) ? 'Not allowed' : 'Not eligible'),
    unlisted: b.category === 'Unlisted',
    reason: has(b.reason) ? String(b.reason) : 'Does not match this bank’s criteria.'
  });

  const offers = [...eligibleMain, ...topUpEligible].map(offerOf);
  const rejects = [...rejectedMain, ...topUpRejected].map(rejectOf);
  const mainOffers = offers.filter(o => !o.sameBank);

  // Summary
  const topAmt = mainOffers.reduce((best, o) => (!best || o.amount > best.amount ? o : best), null);
  const rateOf = (o) => (k === 'bt' ? num(btQuote(o.bank).rate) : num(o.bank.interestRate));
  const lowRate = mainOffers.reduce((best, o) => (!best || rateOf(o) < rateOf(best) ? o : best), null);
  const best = mainOffers[0] || null;

  return {
    f, k, list, isODBT, btList, btLoans, btCards, btOut, btOld, btParts, offers, rejects, mainOffers,
    nMain: mainResults.length, nOk: eligibleMain.length, nTopUps: sameBankTopUps.length,
    topAmt, lowRate, rateOf, best, btQuote
  };
};

// ── HTML ────────────────────────────────────────────────────────────────
// Compact, table-based layout (2–3 A4 pages). Only solid colours: html2canvas paints CSS gradients and
// translucent fills as tiles, which showed up as a grid / lines in the PDF.
const CSS = `
.rp{width:100%;box-sizing:border-box;background:#fff;color:#1F2937;font-family:'Plus Jakarta Sans','Segoe UI',Arial,sans-serif;font-size:10px;line-height:1.4;-webkit-font-smoothing:antialiased}
.rp *{box-sizing:border-box}
.rp .top{display:flex;align-items:center;justify-content:space-between;padding:0 2px 8px}
.rp .brand{display:flex;align-items:center;gap:8px}
.rp .logo{width:36px;height:36px;border-radius:9px;background:#fff url(__LOGO__) center/150% no-repeat;border:1px solid #E6EAF4}
.rp .wm{font-family:'Mulish',sans-serif;font-weight:900;font-style:italic;font-size:20px;letter-spacing:-.3px;line-height:1}
.rp .wm .a{color:#F58220}.rp .wm .b{color:#1E40AF}
.rp .wmimg{height:24px;display:block}
.rp .tag{font-size:8.5px;color:#64748B;font-weight:600;margin-top:2px}
.rp .meta{text-align:right;font-size:8.5px;color:#64748B;line-height:1.5}
.rp .meta b{color:#0B1238;font-weight:700}
.rp .band{display:flex;align-items:stretch;gap:10px;background:#F3F6FD;border:1px solid #DCE4F6;border-left:4px solid #F58220;border-radius:10px;padding:10px 12px}
.rp .band .l{flex:1;min-width:0}
.rp .band .k{font-size:8px;font-weight:800;letter-spacing:.6px;text-transform:uppercase;color:#B45309}
.rp .band h1{font-family:'Fraunces',Georgia,serif;font-weight:600;font-size:18px;line-height:1.2;margin:2px 0 2px;color:#0B1238}
.rp .band .who{font-size:10px;font-weight:600;color:#334155}
.rp .band .say{margin-top:5px;font-size:11px;font-weight:700;color:#0B1238}
.rp .band .say b{color:#1E40AF;font-weight:800}
.rp .stats{display:flex;gap:6px;align-items:stretch}
.rp .stat{width:104px;background:#fff;border:1px solid #DCE4F6;border-radius:8px;padding:6px 8px}
.rp .stat small{display:block;font-size:7.5px;font-weight:800;color:#64748B;text-transform:uppercase;letter-spacing:.3px}
.rp .stat b{display:block;font-size:13px;font-weight:800;color:#0B1238;margin-top:2px;line-height:1.15}
.rp .stat span{display:block;font-size:7.5px;color:#64748B;font-weight:600;margin-top:1px;line-height:1.25}
.rp .stat.hi b{color:#1E40AF}
.rp .sh{display:flex;align-items:baseline;justify-content:space-between;border-bottom:1.5px solid #F58220;padding-bottom:3px;margin:12px 0 6px}
.rp .sh h2{font-family:'Fraunces',Georgia,serif;font-weight:600;font-size:13.5px;color:#0B1238;margin:0}
.rp .sh span{font-size:8.5px;color:#64748B;font-weight:600}
.rp .sub{font-size:8.5px;font-weight:800;letter-spacing:.4px;text-transform:uppercase;color:#1E40AF;margin:8px 0 3px}
.rp table.grid{width:100%;border-collapse:collapse;table-layout:fixed}
.rp table.grid td{border:1px solid #E6EAF4;padding:4px 7px;vertical-align:top}
.rp table.grid td small{display:block;font-size:7.5px;font-weight:700;color:#64748B;text-transform:uppercase;letter-spacing:.3px}
.rp table.grid td b{display:block;font-size:10px;font-weight:700;color:#0B1238;word-break:break-word}
.rp table.grid td.tot{background:#FFF7EE}
.rp table.grid td.tot b{color:#B45309;font-size:11px}
.rp table.grid td b i{font-style:normal;font-weight:600;color:#64748B;font-size:8.5px}
.rp .tb{margin:0}
.rp .tr{display:flex;align-items:center;border:1px solid #E6EAF4;border-top:0;background:#fff}
.rp .tr.th{border-top:1px solid #E6EAF4;background:#EEF2FB}
.rp .tr.th .c{font-size:7.5px;font-weight:800;color:#1E40AF;text-transform:uppercase;letter-spacing:.3px;padding-top:4px;padding-bottom:4px}
.rp .tr.alt{background:#FAFBFE}
.rp .tr.best{background:#FFF8F0}
.rp .tr.total{background:#FFF7EE}
.rp .tr.total .c{font-weight:800;color:#B45309}
.rp .c{padding:4px 6px;font-size:9.5px;color:#0B1238;font-weight:600;min-width:0;word-break:break-word}
.rp .c.n{flex:0 0 30px;text-align:center;color:#64748B;font-weight:800;white-space:nowrap;padding-left:4px;padding-right:4px}
.rp .c.bank{flex:2.1}
.rp .c.bank b{display:block;font-weight:800;font-size:9.8px}
.rp .c.bank span{display:block;font-size:7.8px;color:#64748B;font-weight:600}
.rp .c.v{flex:1;text-align:right}
.rp .tr.th .c.v{text-align:right}
.rp .c.v.hi{color:#1E40AF;font-weight:800}
.rp .c.v.g{color:#0B6B43;font-weight:700}
.rp .c.w{flex:1.3}
.rp .c.st{flex:0 0 84px}
.rp .c.why{flex:4;font-weight:500;color:#374151}
.rp .c.bank span.star{display:inline-block;background:#F58220;color:#fff;border-radius:4px;padding:0 4px;font-size:7px;font-weight:800;margin-left:4px;vertical-align:1px}
.rp .pill{display:inline-block;border-radius:999px;padding:1px 7px;font-size:7.8px;font-weight:800;white-space:nowrap}
.rp .pill.no{background:#FDECEC;color:#B42318}
.rp .pill.na{background:#FFF4E0;color:#92400E}
.rp .pill.tu{background:#E8EEFF;color:#1E40AF}
.rp .tnote{font-size:8px;color:#64748B;font-weight:600;margin-top:3px}
.rp .tnote b{color:#B45309}
.rp .empty{border:1px dashed #CBD5E1;border-radius:8px;padding:8px 10px;color:#475569;font-size:9.5px}
.rp .note{margin-top:12px;border:1px solid #DCE4F6;border-radius:10px;background:#F8FAFF;padding:9px 12px;font-size:8.8px;line-height:1.55;color:#334155}
.rp .note b{color:#0B1238}
.rp .note .cbl{color:#B45309;font-weight:700}
.rp .note .sup{margin-top:5px;padding-top:5px;border-top:1px solid #DCE4F6;display:flex;justify-content:space-between;font-weight:700;color:#0B1238}
.rp .avoid{page-break-inside:avoid;break-inside:avoid}
`;

const heading = (title, note) => `<div class="sh avoid"><h2>${title}</h2><span>${note || ''}</span></div>`;

/** Gradient "Laxmi credit" wordmark drawn on a canvas (html2canvas cannot paint gradient text). */
const wordmarkImage = () => {
  try {
    if (typeof document === 'undefined') return '';
    const scale = 3;
    const font = `italic 900 ${26 * scale}px Mulish, 'Plus Jakarta Sans', sans-serif`;
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d');
    if (!ctx) return '';
    ctx.font = font;
    const label = 'Laxmi credit';
    const w = Math.ceil(ctx.measureText(label).width) + 8 * scale;
    c.width = w;
    c.height = 36 * scale;
    ctx.font = font;
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#F58220');
    g.addColorStop(1, '#1E40AF');
    ctx.fillStyle = g;
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 2 * scale, c.height / 2);
    return c.toDataURL('image/png');
  } catch {
    return '';
  }
};

const formatStamp = (d) => {
  const dt = d instanceof Date ? d : new Date(d || Date.now());
  const ok = !Number.isNaN(dt.getTime()) ? dt : new Date();
  const date = ok.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  const time = ok.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
  return { date, time };
};

/** Key / value grid: cells = [label, valueHtml, cls?, colspan?]; `cols` cells per row. */
const grid = (cells, cols = 4) => {
  const rows = [];
  let row = [];
  let used = 0;
  cells.filter(Boolean).forEach((c) => {
    const span = c[3] || 1;
    if (used + span > cols) { rows.push(row); row = []; used = 0; }
    row.push(`<td${span > 1 ? ` colspan="${span}"` : ''}${c[2] ? ` class="${c[2]}"` : ''}><small>${esc(c[0])}</small><b>${c[1]}</b></td>`);
    used += span;
  });
  if (row.length) {
    if (used < cols) row.push(`<td colspan="${cols - used}"></td>`);
    rows.push(row);
  }
  return `<table class="grid avoid">${rows.map(r => `<tr>${r.join('')}</tr>`).join('')}</table>`;
};

/**
 * Table made of div rows (each row stays on one page). cols = [{ h, cls }], rows = [{ cells: [html], cls }].
 * The header row is kept with the first data row.
 */
const table = (cols, rows, lead = '') => {
  const head = `<div class="tr th">${cols.map(c => `<div class="c ${c.cls}">${c.h}</div>`).join('')}</div>`;
  const line = (r, i) => `<div class="tr${r.cls ? ` ${r.cls}` : ''}${!r.cls && i % 2 ? ' alt' : ''}">${r.cells.map((v, j) => `<div class="c ${cols[j].cls}">${v}</div>`).join('')}</div>`;
  if (!rows.length) return '';
  return `<div class="tb"><div class="avoid">${lead}${head}${line(rows[0], 0)}</div>${rows.slice(1).map((r, i) => `<div class="avoid">${line(r, i + 1)}</div>`).join('')}</div>`;
};

/** Everything the customer filled in: one grid + income line + loans / cards tables. */
const detailsHtml = (m) => {
  const f = m.f;
  const cibil = f.cibilScore ?? f.creditScore;
  const isNtc = Boolean(f.isNewToCredit || cibil === -1 || cibil === '-1');
  const inc = [f.incentiveMonth1, f.incentiveMonth2, f.incentiveMonth3].map(num);
  const incSum = inc.reduce((s, x) => s + x, 0);
  const incAvg = num(f.averageIncentive) || (incSum > 0 ? incSum / 3 : 0);
  const salary = num(f.basicSalary) || num(f.monthlyIncome);
  const emp = f.employmentType === 'government' ? 'Government'
    : (f.employmentType === 'salaried' ? 'Private (salaried)' : (has(f.employmentType) ? titleCase(f.employmentType) : DASH));
  const marital = f.maritalStatus === 'single' ? 'Unmarried' : (has(f.maritalStatus) ? titleCase(f.maritalStatus) : DASH);
  const living = has(f.livingStatus) ? (/own/i.test(f.livingStatus) ? 'Owned' : (/rent/i.test(f.livingStatus) ? 'Rented' : titleCase(f.livingStatus))) : DASH;

  const profile = grid([
    ['Full name', text(f.customerName || f.name)],
    ['Mobile', text(f.mobileNumber)],
    ['City, state', has(f.city) || has(f.state) ? esc([f.city, f.state].filter(has).join(', ')) : DASH],
    ['Age', has(f.age) && num(f.age) > 0 ? `${num(f.age)} years` : DASH],
    ['Company', f.employmentType === 'government' && !has(f.companyName) ? 'Government' : text(f.companyName), '', 2],
    ['Employment', esc(emp)],
    ['Work experience', has(f.workExperience) ? esc(EXPERIENCE[f.workExperience] || f.workExperience) : DASH],
    ['CIBIL score', isNtc ? 'New to credit' : (has(cibil) && num(cibil) > 0 ? esc(cibil) : DASH)],
    ['Marital status', esc(marital)],
    ['House', esc(living)],
    ['PF / PPF deducted', yesNo(f.hasPpfDeduction ?? f.hasPfDeduction)]
  ]);

  const incText = incSum > 0
    ? `${inc.map(x => (x > 0 ? inr(x) : '₹0')).join(' + ')} = ${inr(incSum)}`
    : 'None';
  const income = grid([
    ['Monthly in-hand salary', salary > 0 ? inr(salary) : DASH],
    ['Incentives, last 3 months', incText, '', 2],
    ['Average incentive / month', incAvg > 0 ? `${inr(incAvg)} <i>(${incSum > 0 && Math.round(incSum / 3) === Math.round(incAvg) ? `${inr(incSum)} ÷ 3` : 'average'})</i>` : DASH],
    // Owner 2026-12-02: no single "total income" — every bank counts incentive its own way.
    ['Income each bank counts', incAvg > 0
      ? 'Salary + incentive as each bank counts it <i>(50–100%, or the lowest month; shown under each bank below)</i>'
      : 'Salary only (no incentive entered).', 'tot', 2],
    ...(m.k === 'pl' || m.k === 'bt' ? [['Loan amount asked', money(f.askedLoanAmount)]] : []),
    ['Product checked', esc(PRODUCTS[m.k].short)]
  ]);

  const loans = (Array.isArray(f.existingLoans) ? f.existingLoans : []).filter(Boolean)
    .filter(l => has(l.lender) || num(l.monthlyEMI ?? l.emi) > 0 || num(l.outstandingAmount) > 0);
  const cards = (Array.isArray(f.creditCards) ? f.creditCards : []).filter(Boolean)
    .filter(c => has(c.lender || c.cardName) || num(c.creditLimit) > 0 || num(c.creditLimitUsed ?? c.outstandingAmount) > 0);
  const btIds = new Set((Array.isArray(f.selectedLoansForBT) ? f.selectedLoansForBT : []).map(String));
  const topUpIds = new Set((Array.isArray(f.topUpLoans) ? f.topUpLoans : []).map(l => String(l?.id)));
  const flagOf = (x) => {
    if (m.k === 'topup' && has(x?.id) && topUpIds.has(String(x.id))) return 'To top up';
    if (m.k !== 'topup' && has(x?.id) && btIds.has(String(x.id)) && (f.wantsBT || m.k === 'bt' || m.isODBT)) return 'To transfer';
    return '';
  };

  let obligations = '';
  if (loans.length) {
    const totEmi = loans.reduce((s, l) => s + num(l.monthlyEMI ?? l.emi), 0);
    const totPos = loans.reduce((s, l) => s + num(l.outstandingAmount), 0);
    obligations += `${table(
      [{ h: '#', cls: 'n' }, { h: 'Loan', cls: 'bank' }, { h: 'Outstanding (POS)', cls: 'v' }, { h: 'EMI / month', cls: 'v' }, { h: 'EMIs paid', cls: 'v' }, { h: 'Note', cls: 'v' }],
      [...loans.map((l, i) => {
        const isHl = (l.loanType || '') === 'hl' || l.type === 'Home Loan';
        return {
          cells: [
            String(i + 1),
            (l.loanType === 'other' && !has(l.lender))
              ? `<b>${esc(loanTypeOf(l))}</b>`
              : `<b>${esc(lenderName(l.lender) || 'Lender not given')}</b><span>${esc(loanTypeOf(l))}${isHl && num(l.hlLoanAmount) > 0 ? ` · taken ${inr(l.hlLoanAmount)}` : ''}</span>`,
            money(l.outstandingAmount), money(l.monthlyEMI ?? l.emi),
            l.emisPaidOk === true ? '6–12 or more' : (l.emisPaidOk === false ? 'Less than 6–12' : DASH),
            esc(flagOf(l)) || DASH
          ]
        };
      }), ...(loans.length > 1 ? [{ cls: 'total', cells: ['', 'Total', totPos > 0 ? inr(totPos) : DASH, totEmi > 0 ? inr(totEmi) : DASH, '', ''] }] : [])],
      '<div class="sub">Existing loans</div>'
    )}`;
  }
  if (cards.length) {
    const used = (c) => num(c.creditLimitUsed ?? c.outstandingAmount);
    obligations += `${table(
      [{ h: '#', cls: 'n' }, { h: 'Card', cls: 'bank' }, { h: 'Limit used', cls: 'v' }, { h: 'Counted / month (5%)', cls: 'v' }, { h: 'Note', cls: 'v' }],
      cards.map((c, i) => ({
        cells: [
          String(i + 1), `<b>${esc(lenderName(c.lender || c.cardName) || 'Card')}</b>`,
          money(c.creditLimitUsed ?? c.outstandingAmount),
          used(c) > 0 ? inr(used(c) * CARD_PAYMENT_SHARE) : DASH, esc(flagOf(c)) || DASH
        ]
      })),
      '<div class="sub">Credit cards</div>'
    )}`;
  }
  if (!loans.length && !cards.length) obligations = grid([['Existing loans', 'None'], ['Credit cards', 'None'], ['EMIs / month', DASH], ['Card payments / month', DASH]]);

  // Balance transfer (or OD + BT) selection, top-up loans
  let selection = '';
  if ((m.k === 'bt' || m.isODBT) && m.btList.length) {
    selection = `${table(
      [{ h: '#', cls: 'n' }, { h: 'Loan / card', cls: 'bank' }, { h: 'Amount moved', cls: 'v' }, { h: 'You pay today / month', cls: 'v' }],
      [...m.btList.map((l, i) => {
        const card = l?.type === 'Credit Card' || (l?.creditLimitUsed !== undefined && l?.monthlyEMI === undefined);
        const amt = num(l.outstandingAmount ?? l.creditLimitUsed);
        return {
          cells: [
            String(i + 1),
            `<b>${esc(lenderName(card ? (l.lender || l.cardName) : l.lender) || (card ? 'Card' : 'Loan'))}</b><span>${card ? 'Credit card' : esc(loanTypeOf(l))}</span>`,
            amt > 0 ? inr(amt) : DASH,
            card ? (amt > 0 ? `${inr(amt * CARD_PAYMENT_SHARE)} <span style="color:#64748B">(5%)</span>` : DASH) : money(l.monthlyEMI ?? l.emi)
          ]
        };
      }), { cls: 'total', cells: ['', 'Total', m.btOut > 0 ? inr(m.btOut) : DASH, m.btOld > 0 ? inr(m.btOld) : DASH] }],
      `<div class="sub">${m.isODBT ? 'Loans to clear with the OD limit' : 'Selected for balance transfer'} · ${esc(m.btParts)}</div>`
    )}`;
  } else if (m.k === 'topup' && Array.isArray(f.topUpLoans) && f.topUpLoans.length) {
    selection = `${table(
      [{ h: '#', cls: 'n' }, { h: 'Bank', cls: 'bank' }, { h: 'Running outstanding', cls: 'v' }, { h: 'Running EMI', cls: 'v' }, { h: 'EMIs paid', cls: 'v' }],
      f.topUpLoans.filter(Boolean).map((l, i) => ({
        cells: [String(i + 1), `<b>${esc(lenderName(l.bank) || 'Bank')}</b>`, money(l.runningAmount), money(l.runningEMI),
          l.tenurePassed === 'below_6m' ? 'Less than 6–12' : (has(l.tenurePassed) ? '6–12 or more' : DASH)]
      })),
      '<div class="sub">Running loan to top up</div>'
    )}`;
  }

  return `${heading('Customer details', 'Exactly as entered')}${profile}<div class="sub avoid">Income</div>${income}${obligations}${selection}`;
};

const tierOf = (b) => (b.category === 'Unlisted' ? 'Unlisted company' : (has(b.category) ? `Category ${esc(b.category)}` : ''));

/** "Income counted ₹63,500 (₹3,500 incentive)": the income this bank used (its own incentive rule). */
const incomeCountedText = (b) => {
  const d = b?.details || {};
  const income = num(d.incomeConsidered);
  if (!(income > 0)) return '';
  const inc = num(d.incentiveConsidered);
  return `Income counted ${inr(income)}${inc > 0 ? ` (${inr(inc)} incentive${d.incentiveBasis === 'minimum' ? ', lowest month' : ''})` : ''}`;
};

const offersHtml = (m) => {
  const title = { pl: 'Banks where you are eligible', bt: 'Banks that can take over your loans', topup: 'Your top-up', od: 'Your OD limits' }[m.k];
  const order = { pl: 'highest amount first', bt: 'lowest new EMI first', topup: 'highest amount first', od: 'lowest rate first' }[m.k];
  if (!m.offers.length) {
    return `${heading(title, '0 eligible')}<div class="empty avoid">No ${m.k === 'od' ? 'OD partner' : 'bank'} could offer ${m.k === 'od' ? 'a limit' : 'a loan'} for these details today. Each one&rsquo;s reason is listed below. If any detail was entered wrongly, correct it and check again — checking does not affect your CIBIL score.</div>`;
  }
  const tableFor = (offers, numbered, lead) => {
    const showCb = offers.some(o => o.cashback > 0);
    const first = offers[0].cells || [];
    const cols = [{ h: '#', cls: 'n' }, { h: 'Bank', cls: 'bank' },
      ...first.map(c => ({ h: esc(c[0]), cls: `v${c[2] ? ` ${c[2]}` : ''}` })),
      ...(showCb ? [{ h: 'Cashback*', cls: 'v g' }] : [])];
    const rows = offers.map((o, i) => {
      const b = o.bank;
      const best = numbered && i === 0 && m.mainOffers.length > 1;
      const sub = [o.sameBank ? 'Top-up on your running loan' : '', tierOf(b), incomeCountedText(b)].filter(Boolean).join(' · ');
      return {
        cls: best ? 'best' : '',
        cells: [
          numbered ? String(i + 1) : 'TU',
          `<b>${esc(b.bankName || 'Bank')}${best ? `<span class="star">${m.k === 'bt' ? 'LOWEST EMI' : (m.k === 'od' ? 'LOWEST RATE' : 'TOP PICK')}</span>` : ''}</b>${sub ? `<span>${sub}</span>` : ''}`,
          ...(o.cells || []).map(c => c[1]),
          ...(showCb ? [o.cashback > 0 ? inr(o.cashback) : DASH] : [])
        ]
      };
    });
    return table(cols, rows, lead);
  };
  const main = m.offers.filter(o => !o.sameBank);
  const same = m.offers.filter(o => o.sameBank);
  const anyCb = m.offers.some(o => o.cashback > 0);
  const head = heading(title, `${m.nOk} eligible · ${order}`).replace(' avoid', '');
  return `${main.length ? tableFor(main, true, head) : `<div class="avoid">${head}</div>`}
    ${same.length ? tableFor(same, false, '<div class="sub">Top-up on your running loan</div>') : ''}
    ${anyCb ? '<div class="tnote avoid"><b>*Cashback</b> = 50% of your first EMI, paid by Laxmi Credit (not the bank). *T&amp;C apply</div>' : ''}`;
};

const rejectsHtml = (m) => {
  if (!m.rejects.length) return '';
  const rows = m.rejects.map((r, i) => {
    const pill = r.bank.isTopUp ? 'tu' : (r.status === 'Not allowed' ? 'na' : 'no');
    const sub = [r.sameBank ? 'Top-up on running loan' : '', r.unlisted ? 'Unlisted company' : ''].filter(Boolean).join(' · ');
    return {
      cells: [String(i + 1), `<b>${esc(r.bank.bankName || 'Bank')}</b>${sub ? `<span>${esc(sub)}</span>` : ''}`,
        `<span class="pill ${pill}">${esc(r.status)}</span>`, esc(r.reason)]
    };
  });
  const head = heading(m.k === 'od' ? 'OD partners not available' : 'Banks not available', `${m.rejects.length} · with the exact reason`).replace(' avoid', '');
  return table([{ h: '#', cls: 'n' }, { h: 'Bank', cls: 'w' }, { h: 'Status', cls: 'st' }, { h: 'Reason', cls: 'why' }], rows, head);
};

const heroSay = (m) => {
  const name = String(m.f.customerName || m.f.name || '').trim();
  const first = name ? name.split(/\s+/)[0] : '';
  const say = (t) => (first ? `${esc(first)}, ${t}` : t.charAt(0).toUpperCase() + t.slice(1));
  if (m.k === 'pl') return m.topAmt ? say(`you&rsquo;re eligible for up to <b>${lakhWords(m.topAmt.amount)}</b>.`) : say('no bank could offer a loan for these details today.');
  if (m.k === 'bt') {
    if (!m.best) return say(`no bank could take over your ${lakhShort(m.btOut)} for these details today.`);
    const v = m.btQuote(m.best.bank);
    const saving = m.btOld - v.emi;
    return m.btOld > 0 && saving > 0
      ? say(`move ${lakhShort(m.btOut)} to ${pct(v.rate)} and save <b>${inr(saving)} a month</b>.`)
      : say(`move ${lakhShort(m.btOut)} into one EMI of <b>${inr(v.emi)} a month</b>.`);
  }
  if (m.k === 'topup') {
    const names = [...new Set(m.list.map(r => r.bankName).filter(Boolean))].join(', ');
    return m.best ? say(`you can top up <b>${lakhWords(m.best.amount)}</b> on your ${esc(m.best.bank.bankName)} loan.`)
      : say(`a top-up on your ${esc(names || 'running')} loan is not possible right now.`);
  }
  return m.topAmt ? say(`your OD limit can go up to <b>${lakhWords(m.topAmt.amount)}</b>.`) : say('no OD partner could offer a limit for these details today.');
};

const statsHtml = (m) => {
  const word = m.k === 'od' ? 'Partners' : 'Banks';
  const stats = [
    ['', `${word} eligible`, `${m.nOk} / ${m.nMain}`, m.nTopUps ? `+ ${m.nTopUps} same-bank top-up` : `${m.nMain - m.nOk} not available`],
    ['hi', m.k === 'od' ? 'Highest limit' : (m.k === 'topup' ? 'Top-up' : 'Highest amount'), m.topAmt ? lakhShort(m.topAmt.amount) : DASH, m.topAmt ? esc(m.topAmt.bank.bankName) : ''],
    ['', 'Lowest rate', m.lowRate ? pct(m.rateOf(m.lowRate)) : DASH, m.lowRate ? esc(m.lowRate.bank.bankName) : '']
  ];
  return `<div class="stats">${stats.map(s => `<div class="stat ${s[0]}"><small>${s[1]}</small><b>${s[2]}</b><span>${s[3]}</span></div>`).join('')}</div>`;
};

/** Report HTML (self-contained: styles inline in a <style> block, images by absolute URL / data URL). */
export const buildEligibilityReportHtml = ({ form, results, generatedAt, choices } = {}) => {
  const m = buildModel({ form, results, choices });
  const f = m.f;
  const { date, time } = formatStamp(generatedAt);
  const origin = typeof window !== 'undefined' && window.location ? window.location.origin : '';
  const logo = `${origin}/laxmi-logo.png`;
  const wm = wordmarkImage();
  const name = String(f.customerName || f.name || '').trim();

  return `<div class="rp">
  <style>${CSS.replace('__LOGO__', `'${logo}'`)}</style>
  <div class="top avoid">
    <div class="brand">
      <div class="logo"></div>
      <div>${wm ? `<img class="wmimg" src="${wm}" alt="Laxmi credit" />` : '<div class="wm"><span class="a">Laxmi</span> <span class="b">credit</span></div>'}
        <div class="tag">Compare loan offers from 15+ banks</div></div>
    </div>
    <div class="meta">Generated on <b>${esc(date)}</b> at <b>${esc(time)}</b><br />${ADVISOR_PHONE} · ${SUPPORT_EMAIL}</div>
  </div>
  <div class="band avoid">
    <div class="l">
      <div class="k">Soft eligibility · indicative values</div>
      <h1>${PRODUCTS[m.k].title} report</h1>
      <div class="who">Prepared for ${name ? esc(name) : 'you'}${has(f.mobileNumber) ? ` · ${esc(f.mobileNumber)}` : ''}</div>
      <div class="say">${heroSay(m)}</div>
    </div>
    ${statsHtml(m)}
  </div>
  ${detailsHtml(m)}
  ${offersHtml(m)}
  ${rejectsHtml(m)}
  <div class="note avoid">
    <b>Soft eligibility, indicative values.</b> Worked out from each bank&rsquo;s lending policy using the details entered above. The final amount, interest rate, EMI and tenure are decided by the bank after you apply and it checks your documents. Loans are subject to lender approval. Checking eligibility here does not affect your CIBIL score.
    ${m.k !== 'od' ? '<br /><span class="cbl">Cashback: 50% of your first EMI back from Laxmi Credit (not the bank). *T&amp;C apply</span>' : ''}
    <div class="sup"><span>Need help choosing? Mon–Sat, 9:30 AM – 7:00 PM</span><span>${ADVISOR_PHONE} · ${SUPPORT_EMAIL}</span></div>
  </div>
</div>`;
};

// ── PDF ─────────────────────────────────────────────────────────────────
const PAGE_MARGIN = [9, 9, 17, 9]; // mm: top, left, bottom, right

const fileNameFor = (form) => {
  const raw = String(form?.customerName || form?.name || '').trim();
  const first = (raw.split(/\s+/)[0] || '').replace(/[^a-zA-Z0-9]/g, '') || 'Customer';
  return `${first}_Laxmi_Credit_Eligibility_Report.pdf`;
};

const waitForFonts = async () => {
  try {
    if (typeof document === 'undefined' || !document.fonts) return;
    const loads = ["600 20px 'Fraunces'", "500 12px 'Plus Jakarta Sans'", "800 12px 'Plus Jakarta Sans'", "italic 900 24px 'Mulish'"]
      .map(fnt => document.fonts.load(fnt).catch(() => null));
    await Promise.race([Promise.all(loads).then(() => document.fonts.ready), new Promise(r => setTimeout(r, 2500))]);
  } catch { /* fonts are a nicety */ }
};

/** Brand strip at the top and the footer (disclaimer, cashback, support, page x of n) on every page. */
const decoratePages = (pdf, product) => {
  const total = pdf.internal.getNumberOfPages();
  const W = pdf.internal.pageSize.getWidth();
  const H = pdf.internal.pageSize.getHeight();
  const from = [30, 64, 175];
  const to = [245, 130, 32];
  const L = PAGE_MARGIN[1];
  const R = W - PAGE_MARGIN[3];
  const lines = [
    'Laxmi Credit · soft eligibility, indicative values · final amount, rate, EMI and tenure are decided by the bank after you apply · loans subject to lender approval'
  ];
  if (product !== 'od') lines.push('50% of your first EMI back from Laxmi Credit (not the bank). *T&C apply');
  for (let i = 1; i <= total; i++) {
    pdf.setPage(i);
    // brand strip: two solid bars (a stepped gradient showed thin lines in some PDF viewers)
    pdf.setFillColor(...from);
    pdf.rect(0, 0, W * 0.72, 1.8, 'F');
    pdf.setFillColor(...to);
    pdf.rect(W * 0.72, 0, W * 0.28, 1.8, 'F');
    // footer
    let y = H - PAGE_MARGIN[2] + 5;
    pdf.setDrawColor(226, 232, 240);
    pdf.setLineWidth(0.25);
    pdf.line(L, y - 2.5, R, y - 2.5);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(6.8);
    pdf.setTextColor(100, 116, 139);
    lines.forEach((ln, idx) => {
      const wrapped = pdf.splitTextToSize(ln, R - L);
      if (idx === 1) pdf.setTextColor(180, 83, 9);
      pdf.text(wrapped, L, y);
      y += wrapped.length * 3;
    });
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(7.2);
    pdf.setTextColor(11, 18, 56);
    pdf.text(`Support ${ADVISOR_PHONE}  ·  ${SUPPORT_EMAIL}`, L, y + 0.6);
    pdf.text(`Page ${i} of ${total}`, R, y + 0.6, { align: 'right' });
  }
  return total;
};

/**
 * Render the report to a multi-page A4 PDF and save it.
 * Resolves with { fileName, pages }. onProgress(stage) gets 'preparing' | 'rendering' | 'saving' | 'done'.
 */
export const downloadEligibilityReport = async ({ form, results, fileName, onProgress, choices, save = true } = {}) => {
  const step = (s) => { try { if (typeof onProgress === 'function') onProgress(s); } catch { /* ignore */ } };
  step('preparing');
  await waitForFonts();
  const name = has(fileName) ? String(fileName) : fileNameFor(form);
  const html = buildEligibilityReportHtml({ form, results, generatedAt: new Date(), choices });
  const m = buildModel({ form, results, choices });

  const { default: html2pdf } = await import('html2pdf.js');
  step('rendering');
  const opt = {
    margin: PAGE_MARGIN,
    filename: name,
    image: { type: 'png' }, // PNG: no JPEG block noise on coloured areas
    html2canvas: { scale: 2, useCORS: true, logging: false, backgroundColor: '#ffffff', letterRendering: true },
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait', compress: true },
    pagebreak: { mode: ['css', 'legacy'], avoid: ['.avoid'] }
  };
  const worker = html2pdf().set(opt).from(html).toPdf();
  const pdf = await worker.get('pdf');
  const pages = decoratePages(pdf, m.k);
  if (!save) {
    // Caller shares the file itself (admin "Share" buttons)
    step('done');
    return { fileName: name, pages, blob: pdf.output('blob') };
  }
  step('saving');
  pdf.save(name);
  step('done');
  return { fileName: name, pages };
};

export default downloadEligibilityReport;
