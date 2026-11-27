/**
 * Tata Capital — reads only what the dashboard shows for Tata.
 *
 * Dashboard fields used
 *   Interest Rates   roi50L (₹50 Lakh Special) · roi20Lto50L (₹20L–₹50L) · roiBelow20L (< ₹20 Lakh)
 *                    (the Cat D row is hidden on the ROI tab → constant below)
 *   Loan Capping     minLoan · maxLoan            Tenure  maxMonths
 *   FOIR tab         tataFoirSlabs   label (<= 25K / 25K TO 50K / 50K TO 75K / > 75K) · maxFoir (one column)
 *                    tataMultiplierMatrix  category · multAbove75k · mult50kTo75k · multBelow50k
 *   Demographics     shared table: minAge, maxAge, minSalary, minExperienceTotal, ccObligationPercent, BT counts …
 *
 * When the saved policy has no tataFoirSlabs / tataMultiplierMatrix / roi50L / roi20Lto50L, the dashboard
 * displays built-in values; the same values are used here (DASHBOARD_SHOWN_* below) so customers get what
 * the admin sees.
 */
import { num, firstNum, rowForCategory, sameCategory, catIs, rowForIncome, dashboardRules, experienceGate, hasLoanWith } from '../shared/policyHelpers.js';

const L = 100000;

// Shown on the dashboard when the policy has no table / value of its own (UnifiedBankPolicyManager.jsx).
const DASHBOARD_SHOWN_FOIR_SLABS = [
  { label: '<= 25K', maxFoir: 45 },
  { label: '25K TO 50K', maxFoir: 55 },
  { label: '50K TO 75K', maxFoir: 60 },
  { label: '> 75K', maxFoir: 70 }
];
const DASHBOARD_SHOWN_MULTIPLIERS = [
  { category: 'SUPER A', multAbove75k: 27, mult50kTo75k: 23.5, multBelow50k: 20 },
  { category: 'CAT A', multAbove75k: 27, mult50kTo75k: 23.5, multBelow50k: 20 },
  { category: 'CAT B', multAbove75k: 25, mult50kTo75k: 22, multBelow50k: 19 },
  { category: 'CAT C', multAbove75k: 18, mult50kTo75k: 18, multBelow50k: 15 },
  { category: 'UNLISTED / CAT D', multAbove75k: 15, mult50kTo75k: 15, multBelow50k: 9 },
  { category: 'GOVT', multAbove75k: 27, mult50kTo75k: 23.5, multBelow50k: 20 }
];
const dashboardShownRoi50L = () => 10.99;
const dashboardShownRoi20Lto50L = (ctx) => (catIs(ctx, 'C') ? 13.00 : 12.00); // banker Excel: Cat C 20L+ = 13%

// Multiplier column boundaries as labelled on the dashboard (> 75K / 50K TO 75K / < 50K).
const MULT_TOP_ABOVE = 75000;
const MULT_MID_FROM = 50000;

// not on dashboard: Cat D ROI row (hidden on the ROI tab; values of the Tata policy file).
const CAT_D_ROI = { roi50L: 13.50, roi20Lto50L: 13.50, roiBelow20L: 16.00 };
// not on dashboard: Cat B tenure when income ≤ ₹75K (tenure note: "CAT B Income > ₹75,000 84 months (else 72 months)").
const CAT_B_LOW_INCOME_MAX_TENURE = 72;
const CAT_B_LOW_INCOME_UP_TO = 75000;
// not on dashboard: maximum age for government employees.
const MAX_AGE_GOVT = 60;
// not on dashboard: months in the current job, waived when age ≥ / CIBIL > / income > these values.
const MIN_EXPERIENCE_CURRENT_MONTHS = 12;
const STABILITY_WAIVER = { minAge: 26, minCibilScore: 750, minIncome: 50000 };
// not on dashboard: a running Tata Capital loan → not eligible for a new one.
// Owner 2026-11-25: an existing loan with this lender is NOT a reject — its EMI counts as an obligation (BT / top-up handle it separately).
const REJECT_IF_EXISTING_TATA_LOAN = false;

/** Row for the category; also matches combined labels like 'UNLISTED / CAT D'. */
const categoryRow = (rows, ctx) => {
  const direct = rowForCategory(rows, ctx);
  if (direct || !Array.isArray(rows)) return direct;
  return rows.find(r => String(r.category ?? r.tier ?? '').split('/').some(part =>
    [ctx.rawCategory, ctx.category].filter(Boolean).some(c => sameCategory(part.trim(), c)))) || null;
};

const incomeOf = (ctx) => ctx.income ?? ctx.basicSalary;
const foirSlabs = (ctx) => (Array.isArray(ctx.policy.tataFoirSlabs) ? ctx.policy.tataFoirSlabs : DASHBOARD_SHOWN_FOIR_SLABS);
const multiplierRows = (ctx) => (Array.isArray(ctx.policy.tataMultiplierMatrix) ? ctx.policy.tataMultiplierMatrix : DASHBOARD_SHOWN_MULTIPLIERS);

export const rules = {
  ...dashboardRules,
  // Unlisted company (not on this bank's list): use the Cat D row (C when there is no D) — Excel / owner 2026-11-26.
  unlistedUsesLowestCategory: true,

  ageLimits(ctx) {
    const d = ctx.policy.demographics || {};
    return { min: firstNum(d.minAge), max: ctx.isGovt ? MAX_AGE_GOVT : firstNum(d.maxAge) };
  },

  checkEligibility(ctx) {
    const d = ctx.policy.demographics || {};
    if (REJECT_IF_EXISTING_TATA_LOAN && hasLoanWith(ctx, b => b.includes('tata'))) {
      return 'Existing Tata Capital personal-loan customers are not eligible for a new Tata Capital loan.';
    }
    const total = experienceGate(ctx, { total: firstNum(d.minExperienceTotal) });
    if (total) return total;

    if (ctx.workExpTotalMonths !== null && ctx.workExpTotalMonths < MIN_EXPERIENCE_CURRENT_MONTHS) {
      const pct = firstNum(d.incentivePercent) ?? 0;
      const income = ctx.basicSalary + ctx.averageIncentive * pct / 100;
      const waived = ctx.age !== null && ctx.age >= STABILITY_WAIVER.minAge
        && ctx.cibil !== null && ctx.cibil > STABILITY_WAIVER.minCibilScore
        && income > STABILITY_WAIVER.minIncome;
      if (!waived) return `Tata Capital needs ${MIN_EXPERIENCE_CURRENT_MONTHS} months total work experience (yours: ${ctx.workExpTotalMonths}).`;
    }

    const minLoan = firstNum(rowForCategory(ctx.policy.loanCapping, ctx)?.minLoan);
    if (minLoan && ctx.desiredLoanAmount && ctx.desiredLoanAmount < minLoan) {
      return `Requested amount is below Tata Capital's minimum loan of ₹${minLoan.toLocaleString('en-IN')}.`;
    }
    return null;
  },

  foirAndMultiplier(ctx) {
    const income = incomeOf(ctx);
    const slab = rowForIncome(foirSlabs(ctx), income, 'label') || {};
    const foir = firstNum(slab.maxFoir); // one Max FOIR column, no secured / unsecured split
    const m = categoryRow(multiplierRows(ctx), ctx) || {};
    const multiplier = income > MULT_TOP_ABOVE ? firstNum(m.multAbove75k)
      : income >= MULT_MID_FROM ? firstNum(m.mult50kTo75k)
      : firstNum(m.multBelow50k);
    return { foir, multiplier };
  },

  interestRate(ctx, amount) {
    const isD = catIs(ctx, 'D');
    const r = isD ? CAT_D_ROI : (rowForCategory(ctx.policy.interestRates, ctx) || {});
    const roi50L = isD ? r.roi50L : (num(r.roi50L) ?? dashboardShownRoi50L(ctx));
    const roi20L = isD ? r.roi20Lto50L : (num(r.roi20Lto50L) ?? dashboardShownRoi20Lto50L(ctx));
    if (amount >= 50 * L) return { rate: num(roi50L), slab: '≥ ₹50L' };
    if (amount > 20 * L) return { rate: num(roi20L), slab: '₹20L–₹50L' };
    return { rate: num(r.roiBelow20L) ?? (catIs(ctx, 'C') ? 14.50 : 14.00), slab: '≤ ₹20L' }; // dashboard shows 14.50 / 14.00 when empty
  },

  /** Tenure table minimum (24 months): the customer needs that much time before retirement. */
  minTenureMonths(ctx) {
    return firstNum(rowForCategory(ctx.policy.tenureRules, ctx)?.minMonths);
  },

  maxTenureMonths(ctx) {
    const max = firstNum(rowForCategory(ctx.policy.tenureRules, ctx)?.maxMonths);
    if (catIs(ctx, 'B') && incomeOf(ctx) <= CAT_B_LOW_INCOME_UP_TO && max) return Math.min(max, CAT_B_LOW_INCOME_MAX_TENURE);
    return max;
  }
};
