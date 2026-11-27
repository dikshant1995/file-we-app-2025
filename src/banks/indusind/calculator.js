/**
 * IndusInd Bank — reads only what the dashboard shows for IndusInd.
 *
 * Dashboard fields used
 *   Interest Rates   roiAbove15L (≥ ₹15L) · roi10Lto15L (₹10L–₹15L) · roiBelow10L (< ₹10L)
 *   Loan Capping     minLoan · maxLoan            Tenure  maxMonths
 *   FOIR table       ₹20K–₹35K slab1Foir · ₹35K–₹50K slab2Foir · ≥ ₹50K maxFoir (owned 70%, C 60%) · rentedFoir (rented 65%) · hlLapFoir (HL/LAP running) ·
 *                    < ₹75K multiplierBelow75k · ₹75K–₹1.25L multiplier75kTo125k · ≥ ₹1.25L multiplierAbove125k · ccObligation
 *                    (a category with no FOIR row, e.g. Cat D, is not funded)
 *   Demographics     shared table (experience row shows minExperienceTotal)
 */
import { num, firstNum, rowForCategory, dashboardRules, ccObligationFromFoirRow, experienceGate, hasLoanWith, hasHomeLoan } from '../shared/policyHelpers.js';

// Column boundaries as labelled on the dashboard (ROI and FOIR tables).
// Anything not explicitly 'owned' (rented, or a blank answer) gets the rented FOIR.
const isRented = (ctx) => !/own/.test(String(ctx.livingStatus || '').toLowerCase());
const ROI_10L = 1000000;
const ROI_15L = 1500000;
const FOIR_SLAB2_FROM = 35000;
const FOIR_MAX_FROM = 50000;
const MULT_MID_FROM = 75000;
const MULT_TOP_FROM = 125000;

// not on dashboard (only in the tenure note "CIBIL -1 H TO 48 TENURE"): max tenure for NTC customers.
const NTC_MAX_TENURE_MONTHS = 48;
// not on dashboard: a running IndusInd personal loan → not eligible for a new one.
// Owner 2026-11-25: an existing loan with this lender is NOT a reject — its EMI counts as an obligation (BT / top-up handle it separately).
const REJECT_IF_EXISTING_INDUSIND_LOAN = false;


export const rules = {
  ...dashboardRules,
  // Unlisted company (not on this bank's list): use the Cat D row (C when there is no D) — Excel / owner 2026-11-26.
  unlistedUsesLowestCategory: true,
  ccObligationPercent: ccObligationFromFoirRow,

  checkEligibility(ctx) {
    if (!rowForCategory(ctx.policy.foirMultiplier, ctx)) {
      return `IndusInd Bank does not fund Category ${ctx.category} companies.`;
    }
    if (REJECT_IF_EXISTING_INDUSIND_LOAN && hasLoanWith(ctx, b => b.includes('indusind'))) {
      return 'Existing IndusInd Bank personal-loan customers are not eligible for a new IndusInd loan.';
    }
    return experienceGate(ctx, { total: firstNum(ctx.policy.demographics?.minExperienceTotal) });
  },

  foirAndMultiplier(ctx) {
    const r = rowForCategory(ctx.policy.foirMultiplier, ctx) || {};
    const income = ctx.income ?? ctx.basicSalary;
    let foir;
    if (income < FOIR_SLAB2_FROM) foir = firstNum(r.slab1Foir);
    else if (income < FOIR_MAX_FROM) foir = firstNum(r.slab2Foir);
    else if (num(r.hlLapFoir) && hasHomeLoan(ctx, { includeLap: true })) foir = num(r.hlLapFoir); // Excel: HL or LAP running → up to 75%
    else foir = (isRented(ctx) && num(r.rentedFoir)) ? Math.min(num(r.rentedFoir), firstNum(r.maxFoir) ?? 100) : firstNum(r.maxFoir); // owned maxFoir 70 / rented rentedFoir 65
    const multiplier = income >= MULT_TOP_FROM ? firstNum(r.multiplierAbove125k)
      : income >= MULT_MID_FROM ? firstNum(r.multiplier75kTo125k)
      : firstNum(r.multiplierBelow75k);
    return { foir, multiplier };
  },

  interestRate(ctx, amount) {
    const r = rowForCategory(ctx.policy.interestRates, ctx) || {};
    if (amount >= ROI_15L) return { rate: firstNum(r.roiAbove15L), slab: '≥ ₹15L' };
    if (amount >= ROI_10L) return { rate: firstNum(r.roi10Lto15L, r.roiAbove15L), slab: '₹10L–₹15L' };
    return { rate: firstNum(r.roiBelow10L), slab: '< ₹10L' };
  },

  maxTenureMonths(ctx) {
    const max = firstNum(rowForCategory(ctx.policy.tenureRules, ctx)?.maxMonths);
    if (ctx.isNtc && max) return Math.min(max, NTC_MAX_TENURE_MONTHS);
    return num(max);
  }
};
