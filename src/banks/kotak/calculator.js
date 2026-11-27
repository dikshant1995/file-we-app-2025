/**
 * Kotak Mahindra Bank — reads only what the dashboard shows for Kotak.
 *
 * Dashboard fields used
 *   Interest Rates   roiAbove15L (≥ ₹15L) · roi10Lto15L (₹10L–₹15L) · roiBelow10L (< ₹10L)
 *   Loan Capping     minLoan · maxLoan
 *   Tenure           maxMonths
 *   FOIR table       slab1Foir (₹25K–₹35K) · slab2Foir (₹35K–₹40K) · maxFoir (₹40K+) · multiplier · ccObligation
 *   Demographics     minAge · maxAge · retirement ages · minSalary · minCibilScore · ccObligationPercent ·
 *                    incentivePercent · PL / CC BT counts · CC BT POS cap · total BT cap
 *                    (experience row shows minExperienceCurrent)
 */
import { rowForCategory, firstNum, byCategory, dashboardRules, ccObligationFromFoirRow, experienceGate } from '../shared/policyHelpers.js';

// FOIR column boundaries as labelled on the dashboard FOIR table.
const FOIR_SLAB2_FROM = 35000;
const FOIR_MAX_FROM = 40000;

// not on dashboard: category minimum salary (Loan Capping shows no salary column).
const MIN_SALARY_BY_CATEGORY = { C: 35000, D: 35000 };
// not on dashboard: FOIR when a home loan is running (old Kotak hlFoir column).
// Banker Excel: "70% + 5% IF HL LIVE 10 LAKHS & ABOVE" — the home loan's original amount taken.
const HOME_LOAN_FOIR_BY_CATEGORY = { D: 60, default: 75 };
const HOME_LOAN_MIN_AMOUNT = 1000000; // not on dashboard: ₹10 lakh home loan taken

/** A running (not being transferred) home loan whose original amount taken is ₹10 lakh or more. */
const hasBigHomeLoan = (ctx) => (ctx.existingLoans || []).some(l => {
  const type = String(l.type || l.loanType || '').toLowerCase();
  const isHomeLoan = type === 'hl' || type.includes('home');
  return isHomeLoan && Number(l.hlLoanAmount || 0) >= HOME_LOAN_MIN_AMOUNT;
});

export const rules = {
  ...dashboardRules,
  ccObligationPercent: ccObligationFromFoirRow,

  minSalary(ctx) {
    return byCategory(MIN_SALARY_BY_CATEGORY, ctx) ?? firstNum(ctx.policy.demographics?.minSalary);
  },

  checkEligibility(ctx) {
    return experienceGate(ctx, { current: firstNum(ctx.policy.demographics?.minExperienceCurrent) });
  },

  foirAndMultiplier(ctx) {
    const row = rowForCategory(ctx.policy.foirMultiplier, ctx) || {};
    const income = ctx.income ?? ctx.basicSalary;
    let foir = income >= FOIR_MAX_FROM ? firstNum(row.maxFoir)
      : income >= FOIR_SLAB2_FROM ? firstNum(row.slab2Foir)
      : firstNum(row.slab1Foir);
    if (hasBigHomeLoan(ctx)) foir = byCategory(HOME_LOAN_FOIR_BY_CATEGORY, ctx);
    return { foir, multiplier: firstNum(row.multiplier) };
  },

  /** Dashboard Tenure table minimum (2 years): the customer needs that much time before retirement. */
  minTenureMonths(ctx) {
    return firstNum(rowForCategory(ctx.policy.tenureRules, ctx)?.minMonths);
  },

  interestRate(ctx, amount) {
    const r = rowForCategory(ctx.policy.interestRates, ctx) || {};
    if (amount >= 1500000) return { rate: firstNum(r.roiAbove15L), slab: '≥ ₹15L' };
    if (amount >= 1000000) return { rate: firstNum(r.roi10Lto15L), slab: '₹10L–₹15L' };
    return { rate: firstNum(r.roiBelow10L), slab: '< ₹10L' };
  }
};
