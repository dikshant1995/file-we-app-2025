/**
 * HDFC Bank — reads only what the dashboard shows for HDFC.
 *
 * Dashboard fields used
 *   Interest Rates   roiAbove20L (20 LAKH +) · roi15Lto20L (15 LAKH+) · roi10Lto15L (10-15 LAKH) · roi5Lto10L (5-10 LAKH)
 *                    (the Cat D row is hidden on the ROI tab → constant below)
 *   Loan Capping     minLoan · maxLoan            Tenure  maxMonths
 *   FOIR table       ₹25K–₹35K slab1Foir / mult1 · ₹35K–₹50K slab35kFoir / mult1_35k ·
 *                    ₹50K–₹75K slab2Foir / mult2 · ≥ ₹75K maxFoir / mult3 · ccObligation
 *   Demographics     shared table (experience row shows minExperienceTotal)
 */
import { rowForCategory, firstNum, catIs, dashboardRules, ccObligationFromFoirRow, experienceGate, hasLoanWith } from '../shared/policyHelpers.js';

// FOIR / multiplier column boundaries as labelled on the dashboard FOIR table.
const MULT_35K_FROM = 35000;
const SLAB2_FROM = 50000;
const MAX_FROM = 75000;

// not on dashboard: Cat D ROI row (hidden on the ROI tab; values of the HDFC policy file).
const CAT_D_ROI = { roiAbove20L: 10.75, roi15Lto20L: 11.25, roi10Lto15L: 12.00, roi5Lto10L: 12.75 }; // not in Excel: Cat C + 0.50% (owner 2026-11-25)
// not on dashboard: a customer with a running HDFC loan is not eligible for a new one.
// Owner 2026-11-25: an existing loan with this lender is NOT a reject — its EMI counts as an obligation (BT / top-up handle it separately).
const REJECT_IF_EXISTING_HDFC_LOAN = false;

export const rules = {
  ...dashboardRules,
  ccObligationPercent: ccObligationFromFoirRow,

  checkEligibility(ctx) {
    if (REJECT_IF_EXISTING_HDFC_LOAN && hasLoanWith(ctx, b => b.includes('hdfc'))) {
      return `Existing ${ctx.lenderName} loan customers are not eligible for a new personal loan from ${ctx.lenderName}.`;
    }
    return experienceGate(ctx, { total: firstNum(ctx.policy.demographics?.minExperienceTotal) });
  },

  foirAndMultiplier(ctx) {
    const row = rowForCategory(ctx.policy.foirMultiplier, ctx) || {};
    const inc = ctx.income;
    if (inc >= MAX_FROM) return { foir: firstNum(row.maxFoir), multiplier: firstNum(row.mult3) };
    if (inc >= SLAB2_FROM) return { foir: firstNum(row.slab2Foir), multiplier: firstNum(row.mult2) };
    if (inc >= MULT_35K_FROM) return { foir: firstNum(row.slab35kFoir, row.slab1Foir), multiplier: firstNum(row.mult1_35k) };
    return { foir: firstNum(row.slab1Foir), multiplier: firstNum(row.mult1) };
  },

  interestRate(ctx, amount) {
    const r = catIs(ctx, 'D') ? CAT_D_ROI : (rowForCategory(ctx.policy.interestRates, ctx) || {});
    if (amount >= 2000000) return { rate: firstNum(r.roiAbove20L), slab: '≥ ₹20L' };
    if (amount >= 1500000) return { rate: firstNum(r.roi15Lto20L), slab: '≥ ₹15L' };
    if (amount >= 1000000) return { rate: firstNum(r.roi10Lto15L), slab: '₹10L–₹15L' };
    return { rate: firstNum(r.roi5Lto10L), slab: '< ₹10L' };
  }
};
