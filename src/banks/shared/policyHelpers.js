/**
 * Helpers shared by every lender calculator.
 * A lender calculator turns (dashboard policy + customer profile) into the factors
 * the engine needs. It must read numbers ONLY from `ctx.policy` — never hardcode them.
 */

/** Number or null (never NaN). Accepts "10.5", "10.5%", "₹1,00,000". */
export const num = (v) => {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const n = Number(String(v).replace(/[₹,%\s]/g, ''));
  return Number.isFinite(n) ? n : null;
};

/** First value that is a real number. */
export const firstNum = (...vals) => {
  for (const v of vals) {
    const n = num(v);
    if (n !== null) return n;
  }
  return null;
};

const squash = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9+]/g, '');

const GROUPS = [
  ['SUPERA', 'SUPERPRIME', 'A+', 'APLUS', 'SCATA', 'CATSA', 'CATAA', 'CSCAA', 'TATAGROUP'],
  ['A', 'CATA', 'CATGA', 'CATEGORYA', 'CSCA', 'ACE'],
  ['B', 'CATB', 'CATGB', 'CATEGORYB', 'CSCB'],
  ['C', 'CATC', 'CATGC', 'CATEGORYC', 'CSCC', 'OTHERS', 'SILVER'],
  ['D', 'CATD', 'CATGD', 'CATEGORYD', 'CSCD', 'CATDU', 'UNLISTED'],
  ['GOVT', 'GOVERNMENT', 'GOV', 'PSU'],
  ['ARMYPROFILE', 'ARMY', 'DEFENSE', 'DEFENCE'],
  ['NRICASE', 'NRI'],
  ['OPENMARKET']
];

/** True when two category labels mean the same category. */
export const sameCategory = (a, b) => {
  const x = squash(a);
  const y = squash(b);
  if (!x || !y) return false;
  if (x === y) return true;
  return GROUPS.some(g => g.includes(x) && g.includes(y));
};

/**
 * Find the policy row for the customer's category.
 * Tries the lender's own raw label first (e.g. ICICI "Preferred"), then the normalized one.
 */
export const rowForCategory = (rows, ctx) => {
  if (!Array.isArray(rows) || rows.length === 0) return null;
  const label = (r) => r?.category ?? r?.tier;
  const candidates = [ctx.rawCategory, ctx.category].filter(Boolean);
  for (const c of candidates) {
    const exact = rows.find(r => squash(label(r)) === squash(c));
    if (exact) return exact;
  }
  for (const c of candidates) {
    const loose = rows.find(r => sameCategory(label(r), c));
    if (loose) return loose;
  }
  return null;
};

export const catIs = (ctx, ...labels) => labels.some(l => sameCategory(ctx.category, l) || sameCategory(ctx.rawCategory, l));

/** Customer has a running home loan / LAP (used by several FOIR rules). */
export const hasHomeLoan = (ctx, { includeLap = true } = {}) => {
  const types = (ctx.existingLoanTypes || []).map(t => String(t).toLowerCase());
  const loans = [...(ctx.existingLoans || []), ...(ctx.btLoans || [])].map(l => String(l.type || l.loanType || '').toLowerCase());
  const all = [...types, ...loans];
  return all.some(t => t.includes('home') || t === 'hl' || (includeLap && (t.includes('property') || t === 'lap')));
};

/** Standard reducing-balance EMI. */
export const emiFor = (principal, annualRate, months) => {
  if (!principal || principal <= 0 || !months) return 0;
  const r = (annualRate || 0) / 12 / 100;
  if (r === 0) return Math.round(principal / months);
  const f = Math.pow(1 + r, months);
  return Math.round((principal * r * f) / (f - 1));
};

/** Largest principal whose EMI fits in `emi`. */
export const principalFor = (emi, annualRate, months) => {
  if (!emi || emi <= 0 || !months) return 0;
  const r = (annualRate || 0) / 12 / 100;
  if (r === 0) return Math.round(emi * months);
  const f = Math.pow(1 + r, months);
  return Math.round((emi * (f - 1)) / (r * f));
};

/** Pick the first slab whose condition matches, e.g. pickSlab(income, [[100000, 30], [75000, 28], [0, 24]]). */
export const pickByMin = (value, pairs) => {
  for (const [min, out] of pairs) {
    if (out === null || out === undefined) continue;
    if (value >= min) return out;
  }
  return null;
};

// ---------------------------------------------------------------------------
// Dashboard-only reading.
// Calculators may read only the fields the admin dashboard (Bank Policies) shows for
// that lender. Anything the dashboard has no field for lives as a named constant at the
// top of the lender's calculator, marked `// not on dashboard`.
// ---------------------------------------------------------------------------

const UNIT = { K: 1000, L: 100000, LAC: 100000, LACS: 100000, LAKH: 100000, LAKHS: 100000 };

/** Numbers with their unit in a band label: "25K TO 50K" → [{n:25000}, {n:50000}]; "1.5-2.5 L" → [150000, 250000]. */
const labelNumbers = (s) => {
  const out = [];
  const re = /([<>]=?)?\s*(\d+(?:\.\d+)?)\s*(LAKHS|LAKH|LACS|LAC|K|L)?(?![A-Z])/g;
  let m;
  while ((m = re.exec(s))) out.push({ op: m[1] || '', n: Number(m[2]), unit: m[3] || '' });
  // "1.5-2.5 L": a unit written once after the second number applies to both
  if (out.length === 2 && !out[0].unit && out[1].unit) out[0].unit = out[1].unit;
  return out.map(x => ({ op: x.op, v: x.n * (UNIT[x.unit] || 1) }));
};

/**
 * Income band from a dashboard label: "<= 25K", "Up to ₹25,000", "25K TO 50K", "30001 to 50000",
 * ">50k-75k", "INR 20K - <50K", "> 75K", ">= 75001", "100K and Above", "1 LAC ABOVE", "Income Less Than 25K".
 * A range "X TO Y" includes Y unless `upperExclusive` (or the label writes "<Y").
 */
export const parseIncomeBand = (label, { upperExclusive = false } = {}) => {
  const s = String(label || '').toUpperCase().replace(/\(.*?\)/g, ' ').replace(/[₹,]/g, '').replace(/INR/g, ' ').trim();
  const nums = labelNumbers(s);
  if (!nums.length) return null;
  const lead = s.match(/(<=|<|>=|>|UP TO|UPTO|LESS THAN|\bLT\b|ABOVE|\bGT\b|MORE THAN)/);
  const tailAbove = /(\+|AND ABOVE|ABOVE|& ABOVE|ONWARDS)\s*$/.test(s);
  if (nums.length >= 2) {
    const lowExcl = Boolean(lead && /^(>|ABOVE|GT|MORE THAN)$/.test(lead[1])) || nums[0].op === '>';
    const highExcl = upperExclusive || nums[1].op === '<';
    return { min: nums[0].v, max: nums[1].v, minIncl: !lowExcl, maxIncl: !highExcl };
  }
  const v = nums[0].v;
  const op = (lead && lead[1]) || nums[0].op || (tailAbove ? '>=' : '');
  if (op === '<=' || op === 'UP TO' || op === 'UPTO') return { min: -Infinity, max: v, minIncl: true, maxIncl: true };
  if (op === '<' || op === 'LESS THAN' || op === 'LT') return { min: -Infinity, max: v, minIncl: true, maxIncl: false };
  if (op === '>=' || tailAbove) return { min: v, max: Infinity, minIncl: true, maxIncl: true };
  if (op === '>' || op === 'ABOVE' || op === 'GT' || op === 'MORE THAN') return { min: v, max: Infinity, minIncl: false, maxIncl: true };
  return null;
};

export const inIncomeBand = (value, label, opts) => {
  const b = parseIncomeBand(label, opts);
  if (!b || value === null || value === undefined) return false;
  const lowOk = b.minIncl ? value >= b.min : value > b.min;
  const highOk = b.maxIncl ? value <= b.max : value < b.max;
  return lowOk && highOk;
};

/** First row (in dashboard order) whose label band contains the value. */
export const rowForIncome = (rows, value, labelKey, opts) =>
  (Array.isArray(rows) ? rows : []).find(r => inIncomeBand(value, r?.[labelKey], opts)) || null;

/** Value from a {category → value} constant map ('default' when the category is not listed). */
export const byCategory = (map, ctx) => {
  const key = Object.keys(map).find(k => k !== 'default' && catIs(ctx, k));
  return key !== undefined ? map[key] : (map.default ?? null);
};

/**
 * Standard rules restricted to the fields the dashboard shows for every lender
 * (Demographic Rules table, Loan Capping min / max, Tenure max). Every calculator spreads
 * this first and overrides what its lender does differently.
 */
export const dashboardRules = {
  minSalary(ctx) {
    return firstNum(ctx.policy.demographics?.minSalary);
  },
  ageLimits(ctx) {
    const d = ctx.policy.demographics || {};
    return { min: firstNum(d.minAge), max: firstNum(d.maxAge) };
  },
  incentivePercent(ctx) {
    return firstNum(ctx.policy.demographics?.incentivePercent) ?? 0;
  },
  ccObligationPercent(ctx) {
    return firstNum(ctx.policy.demographics?.ccObligationPercent) ?? 0;
  },
  btLimits(ctx) {
    const d = ctx.policy.demographics || {};
    return {
      maxPl: firstNum(d.plBtAllowedCount) ?? 0,
      maxCc: firstNum(d.ccBtAllowedCount) ?? 0,
      maxApp: null,
      maxTotal: firstNum(d.totalBtCaseCap),
      totalPosMultiple: firstNum(d.maxBtPosSalaryMultiple)
    };
  },
  maxLoan(ctx) {
    return firstNum(rowForCategory(ctx.policy.loanCapping, ctx)?.maxLoan);
  },
  minLoan(ctx) {
    return firstNum(rowForCategory(ctx.policy.loanCapping, ctx)?.minLoan) ?? 0;
  },
  maxTenureMonths(ctx) {
    return firstNum(rowForCategory(ctx.policy.tenureRules, ctx)?.maxMonths);
  },
  processingFeePercent() {
    return null; // no processing-fee field on the dashboard
  }
};

/** CC obligation for lenders whose dashboard FOIR table has a per-category ccObligation column. */
export const ccObligationFromFoirRow = (ctx) =>
  firstNum(rowForCategory(ctx.policy.foirMultiplier, ctx)?.ccObligation, ctx.policy.demographics?.ccObligationPercent) ?? 0;

/** Experience gate on the months the dashboard shows plus any `// not on dashboard` constant. */
// Owner 2026-11-26: the form asks TOTAL work experience (all jobs). Every bank's experience rule — whether the
// policy calls it total or current company — is checked against that total, using the larger of the two minimums.
export const experienceGate = (ctx, { total, current }) => {
  const need = Math.max(Number(total) || 0, Number(current) || 0);
  const have = ctx.workExpTotalMonths ?? ctx.workExpCurrentMonths;
  if (need && have !== null && have !== undefined && have < need) {
    return `${ctx.lenderName} needs at least ${need} months total work experience (yours: ${have}).`;
  }
  return null;
};

/** Customer already has a loan with this lender (matched on the lender name text). */
export const hasLoanWith = (ctx, test) =>
  [...(ctx.existingLoanBanks || []), ...(ctx.existingLoans || []).map(l => l.lender || l.bank)]
    .some(b => test(String(b || '').toLowerCase()));
