/**
 * L&T Finance — reads only what the dashboard shows for L&T.
 *
 * Dashboard fields used
 *   Interest Rates   roi30L (loan at the ₹30L maximum) · roi20Lto30L · roi10Lto20L · roi1Lto10L
 *   Loan Capping     minLoan · maxLoan · rentedCap (Cat D rented)      Tenure  maxMonths
 *   FOIR table       ₹25K–₹50K slab1Foir / mult1 · ₹50K–₹1L slab2Foir / mult2 · ₹1L–₹2L slab3Foir / mult3 ·
 *                    ≥ ₹2L maxFoir / mult4 · ccObligation
 *   Demographics     shared table: minCibilScore, minExperienceTotal, BT counts …
 */
import { num, firstNum, rowForCategory, catIs, dashboardRules, ccObligationFromFoirRow, experienceGate, hasLoanWith } from '../shared/policyHelpers.js';

const L = 100000;
// Income slab boundaries as labelled on the dashboard FOIR table.
const SLAB2_FROM = 50000;
const SLAB3_FROM = 100000;
const SLAB4_FROM = 200000;

// not on dashboard: new-to-credit (no CIBIL) profiles are not funded.
const ALLOW_NTC = false;
// not on dashboard: months salary credit in the current job.
const MIN_EXPERIENCE_CURRENT_MONTHS = 6;
// not on dashboard: a running L&T personal loan → not eligible (unless it is being transferred).
// Owner 2026-11-25: an existing loan with this lender is NOT a reject — its EMI counts as an obligation (BT / top-up handle it separately).
const REJECT_IF_EXISTING_LNT_LOAN = false;

// Anything not explicitly 'owned' (rented, or a blank answer) counts as rented for the Cat D rented cap.
const isRented = (ctx) => !/own/.test(String(ctx.livingStatus || '').toLowerCase());
// A blank / unknown living status is NOT treated as owned.
const isOwned = (ctx) => /own/.test(String(ctx.livingStatus || '').toLowerCase());
// not on dashboard (Excel LNT L16/L17): conditions for the Super A / A 10.99% rate besides the owned house.
const SUPER_ROI_MIN_INCOME = 175000;
const SUPER_ROI_MIN_CIBIL = 775;
const isLntLoan = (b) => b.includes('l&t') || b.includes('l & t') || b.includes('lnt');

export const rules = {
  ...dashboardRules,
  ccObligationPercent: ccObligationFromFoirRow,

  checkEligibility(ctx) {
    if (!ALLOW_NTC && ctx.isNtc) {
      return `L&T Finance needs an established credit history (CIBIL ${firstNum(ctx.policy.demographics?.minCibilScore) ?? ''}+); new-to-credit profiles are not funded.`;
    }
    if (REJECT_IF_EXISTING_LNT_LOAN && !ctx.isBTMode && hasLoanWith(ctx, isLntLoan)) {
      return 'Existing L&T Finance personal-loan customers are not eligible for a new L&T loan.';
    }
    return experienceGate(ctx, { total: firstNum(ctx.policy.demographics?.minExperienceTotal), current: MIN_EXPERIENCE_CURRENT_MONTHS });
  },

  foirAndMultiplier(ctx) {
    const r = rowForCategory(ctx.policy.foirMultiplier, ctx) || {};
    const income = ctx.income ?? ctx.basicSalary;
    if (income >= SLAB4_FROM) return { foir: firstNum(r.maxFoir), multiplier: firstNum(r.mult4) };
    if (income >= SLAB3_FROM) return { foir: firstNum(r.slab3Foir), multiplier: firstNum(r.mult3) };
    if (income >= SLAB2_FROM) return { foir: firstNum(r.slab2Foir), multiplier: firstNum(r.mult2) };
    return { foir: firstNum(r.slab1Foir), multiplier: firstNum(r.mult1) };
  },

  interestRate(ctx, amount) {
    const r = rowForCategory(ctx.policy.interestRates, ctx) || {};
    // ₹30L maximum → category rate. Super A / A 10.99% only with an owned house AND salary ≥ ₹1.75L AND CIBIL ≥ 775
    // (Excel LNT L16/L17 "10.99 (OWNED HOUSE) 1.75K SALARY / 775 CIBIL"); otherwise the 20–30L rate.
    const premiumOk = isOwned(ctx) && (ctx.income ?? ctx.basicSalary) >= SUPER_ROI_MIN_INCOME && ctx.cibil !== null && ctx.cibil >= SUPER_ROI_MIN_CIBIL;
    if (amount >= 30 * L && num(r.roi30L) !== null && (!catIs(ctx, 'Super A', 'A') || premiumOk)) return { rate: num(r.roi30L), slab: '₹30L (max loan)' };
    if (amount >= 20 * L) return { rate: firstNum(r.roi20Lto30L), slab: '₹20L – ₹30L' };
    if (amount >= 10 * L) return { rate: firstNum(r.roi10Lto20L), slab: '₹10L – ₹20L' };
    return { rate: firstNum(r.roi1Lto10L), slab: '₹1L – ₹10L' };
  },

  maxLoan(ctx) {
    const cap = rowForCategory(ctx.policy.loanCapping, ctx) || {};
    const max = firstNum(cap.maxLoan);
    const rented = num(cap.rentedCap);
    if (rented !== null && isRented(ctx)) return max !== null ? Math.min(max, rented) : rented;
    return max;
  }

};
