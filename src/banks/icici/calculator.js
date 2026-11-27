/**
 * ICICI Bank — reads only what the dashboard shows for ICICI.
 *
 * Category   ← ICICI's own label from its company list (Super Prime / Preferred / Elite / Open Market /
 *              Govt / Army Profile). A normalized category is mapped: Super A → Super Prime, A → Preferred,
 *              B → Elite, C / D → Open Market, Govt → Govt, Army → Army Profile.
 *
 * Dashboard fields used
 *   Interest Rates   roiCibil775 (CIBIL 775+ & ₹75k+ Sal, ≥ 20L) · roiCibil750 (CIBIL 750–774 & ₹75k+ Sal, ≥ 20L) ·
 *                    defaultRoi (Default Applied ROI)
 *   Loan Capping     minLoan (₹6.10L, pan-India) · maxLoan      Tenure  maxMonths
 *   FOIR table       slab1Foir (Standard Base FOIR) · maxFoir (Standard Max FOIR) · hlFoir (HL Running) · ccObligation
 *                    — no multiplier column: ICICI is FOIR-only
 *   Demographics     shared table: minSalary, minCibilScore, minExperienceTotal, BT counts …
 */
import { rowForCategory, firstNum, num, hasHomeLoan, sameCategory, dashboardRules, ccObligationFromFoirRow, experienceGate, hasLoanWith } from '../shared/policyHelpers.js';

// Special-ROI conditions as labelled on the dashboard ROI columns ("₹75k+ Sal (≥20L)").
const CIBIL_ROI_MIN_INCOME = 75000;
const CIBIL_ROI_MIN_LOAN = 2000000;

// not on dashboard: FOIR income slabs (below ₹30K base FOIR; ₹30K–₹50K middle FOIR; from ₹50K max FOIR).
const FOIR_SLAB2_FROM = 30000;
const FOIR_MAX_FROM = 50000;
const MIDDLE_FOIR_BY_CATEGORY = { 'Open Market': 50, default: 55 };
// not on dashboard: minimum salary (Excel: Pvt 30K, Open Market 75K; Govt / Army → demographics.minSalary 25K).
const MIN_SALARY_BY_LABEL = { 'Super Prime': 30000, Preferred: 30000, Elite: 30000, 'Open Market': 75000 };
// not on dashboard: new-to-credit (no CIBIL) applicants allowed.
const ALLOW_NTC = true;
// not on dashboard: months in the current company.
const MIN_EXPERIENCE_CURRENT_MONTHS = 12;
// not on dashboard: a running ICICI loan → not eligible for a new one.
// Owner 2026-11-25: an existing loan with this lender is NOT a reject — its EMI counts as an obligation (BT / top-up handle it separately).
const REJECT_IF_EXISTING_ICICI_LOAN = false;

const squash = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9+]/g, '');

// Normalized category → ICICI dashboard row label (labels, not numbers).
const NORMALIZED_TO_ICICI = [
  ['Super A', 'Super Prime'],
  ['A', 'Preferred'],
  ['B', 'Elite'],
  ['C', 'Open Market'],
  ['D', 'Open Market'],
  ['Govt', 'Govt'],
  ['Army Profile', 'Army Profile']
];
const ICICI_LABELS = ['Super Prime', 'Preferred', 'Elite', 'Open Market', 'Govt', 'Army Profile'];

const iciciLabel = (ctx) => {
  if (ctx.isGovt) return 'Govt';
  for (const c of [ctx.rawCategory, ctx.category]) {
    if (!c) continue;
    const own = ICICI_LABELS.find(l => squash(l) === squash(c));
    if (own) return own;
  }
  for (const c of [ctx.rawCategory, ctx.category]) {
    const hit = NORMALIZED_TO_ICICI.find(([n]) => sameCategory(n, c));
    if (hit) return hit[1];
  }
  return ctx.rawCategory || ctx.category;
};

/** Row of an ICICI table for the customer's ICICI category. */
const rowOf = (rows, ctx) => {
  const label = iciciLabel(ctx);
  return rowForCategory(rows, { rawCategory: label, category: label });
};
const labelCtx = (ctx) => ({ rawCategory: iciciLabel(ctx), category: iciciLabel(ctx) });


export const rules = {
  ...dashboardRules,

  minSalary(ctx) {
    const label = iciciLabel(ctx);
    return MIN_SALARY_BY_LABEL[label] ?? firstNum(ctx.policy.demographics?.minSalary);
  },

  checkEligibility(ctx) {
    if (ctx.isNtc && !ALLOW_NTC) return `${ctx.lenderName} does not accept new-to-credit (no CIBIL history) applicants.`;
    if (REJECT_IF_EXISTING_ICICI_LOAN && hasLoanWith(ctx, b => b.includes('icici'))) {
      return `Existing ${ctx.lenderName} loan customers are not eligible for a new personal loan from ${ctx.lenderName}.`;
    }
    if (!rowOf(ctx.policy.foirMultiplier, ctx)) return `${ctx.lenderName} has no policy for category ${iciciLabel(ctx)}.`;
    // Excel: Open Market needs CIBIL 750+ (new-to-credit is not enough for Open Market).
    const omMinCibil = firstNum(ctx.policy.demographics?.minCibilOpenMarket);
    if (iciciLabel(ctx) === 'Open Market' && omMinCibil && !(ctx.cibil >= omMinCibil)) {
      return `${ctx.lenderName} needs CIBIL ${omMinCibil}+ for Open Market companies${ctx.cibil > 0 ? ` (yours: ${ctx.cibil})` : ''}.`;
    }
    const exp = experienceGate(ctx, { total: firstNum(ctx.policy.demographics?.minExperienceTotal), current: MIN_EXPERIENCE_CURRENT_MONTHS });
    if (exp) return exp;
    const minLoan = rules.minLoan(ctx);
    if (ctx.desiredLoanAmount > 0 && minLoan && ctx.desiredLoanAmount < minLoan) {
      return `${ctx.lenderName} minimum loan is ₹${Math.round(minLoan).toLocaleString('en-IN')} (requested ₹${Math.round(ctx.desiredLoanAmount).toLocaleString('en-IN')}).`;
    }
    return null;
  },

  foirAndMultiplier(ctx) {
    const row = rowOf(ctx.policy.foirMultiplier, ctx) || {};
    let foir;
    if (num(row.hlFoir) && hasHomeLoan(ctx, { includeLap: false })) foir = num(row.hlFoir);
    else if (ctx.income >= FOIR_MAX_FROM) foir = firstNum(row.maxFoir);
    else if (ctx.income >= FOIR_SLAB2_FROM) foir = MIDDLE_FOIR_BY_CATEGORY[iciciLabel(ctx)] ?? MIDDLE_FOIR_BY_CATEGORY.default;
    else foir = firstNum(row.slab1Foir);
    return { foir, multiplier: null };
  },

  ccObligationPercent(ctx) {
    return ccObligationFromFoirRow({ ...ctx, ...labelCtx(ctx) });
  },

  /**
   * ROI (owner 2026-11-25, Excel "CIBIL based and loan amount based pricing"):
   *   1. Excel notes (not Open Market): CIBIL 775+ / 750–774 & salary ≥ notes.minSalary & loan ≥ notes.minLoan
   *      → notes.roiCibil775 / notes.roiCibil750.
   *   2. Otherwise iciciRoiGrid (main or openMarket) row by CIBIL band × loan-amount column.
   *      CIBIL -1 / not given → the 725 – 749 row.
   */
  interestRate(ctx, amount) {
    const label = iciciLabel(ctx);
    const isOM = label === 'Open Market';
    const notes = ctx.policy.iciciRoiNotes || {};
    const grids = ctx.policy.iciciRoiGrid || {};
    // Excel ROI table is for salary ₹30K+ (Open Market ₹50K+). Below ₹30K (Govt / Army ₹25K–₹30K) → mainBelow table.
    const below = !isOM && num(grids.mainMinSalary) !== null && ctx.income < num(grids.mainMinSalary) && (grids.mainBelow || []).length;
    const grid = (isOM ? grids.openMarket : below ? grids.mainBelow : grids.main) || [];
    const score = ctx.cibil > 0 ? ctx.cibil : 725;
    if (!isOM && amount >= (num(notes.minLoan) ?? Infinity) && ctx.income >= (num(notes.minSalary) ?? Infinity) && ctx.cibil > 0) {
      if (ctx.cibil >= 775 && num(notes.roiCibil775) !== null) return { rate: num(notes.roiCibil775), slab: 'Excel note: CIBIL 775+ & salary 75K+ & loan ≥ ₹20L' };
      if (ctx.cibil >= 750 && num(notes.roiCibil750) !== null) return { rate: num(notes.roiCibil750), slab: 'Excel note: CIBIL 750–774 & salary 75K+ & loan ≥ ₹20L' };
    }
    const bandMin = (b) => { const m = String(b || '').match(/\d+/); return m ? Number(m[0]) : 0; };
    const rows = [...grid].sort((a, b) => bandMin(a.scoreBand) - bandMin(b.scoreBand));
    let row = rows[0];
    for (const r of rows) if (score >= bandMin(r.scoreBand)) row = r;
    if (!row) return { rate: null, slab: '-' };
    const [key, slabLabel] = isOM
      ? (amount < 500000 ? ['lt5L', '< ₹5L'] : amount < 1000000 ? ['l5To10L', '₹5L–₹10L'] : ['l10To15L', '₹10L–₹15L'])
      : (amount < 500000 ? ['lt5L', '< ₹5L'] : amount < 1000000 ? ['l5To10L', '₹5L–₹10L'] : amount < 2000000 ? ['l10To20L', '₹10L–₹20L'] : ['gte20L', '≥ ₹20L']);
    return { rate: num(row[key]), slab: `${isOM ? 'Open Market' : label}${below ? ' · salary < ₹30K table' : ''} · CIBIL ${row.scoreBand} · ${slabLabel}` };
  },

  maxLoan(ctx) {
    return firstNum(rowOf(ctx.policy.loanCapping, ctx)?.maxLoan);
  },

  minLoan(ctx) {
    // Owner 2026-11-25: the Excel minimum (₹6.10L) applies pan-India, not only in Rajasthan.
    return firstNum(rowOf(ctx.policy.loanCapping, ctx)?.minLoan) ?? 0;
  },

  maxTenureMonths(ctx) {
    return firstNum(rowOf(ctx.policy.tenureRules, ctx)?.maxMonths);
  }
};

/** ICICI row label used for this customer (exported for tests / UI). */
export const resolveIciciCategory = iciciLabel;
