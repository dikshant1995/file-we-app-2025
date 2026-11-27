/**
 * Axis Bank (not Axis Finance) — reads only what the dashboard shows for Axis Bank.
 *
 * Dashboard fields used
 *   Interest Rates   roiAbove15L (15L Above) · roi10Lto15L (10L to 15L) · roiBelow10L (Below 10L)
 *   Loan Capping     minLoan · maxLoan            Tenure  maxMonths
 *   FOIR table       ₹25K–₹35K slab1Foir / mult1 · ₹35K–₹40K slab2Foir / mult2 · ≥ ₹40K maxFoir / mult3 · ccObligation
 *                    (same values for every category; Cat D funded)
 *   Demographics     shared table: minSalary, minExperienceTotal, …
 */
import { rowForCategory, firstNum, dashboardRules, ccObligationFromFoirRow, experienceGate } from '../shared/policyHelpers.js';

// FOIR column boundaries as labelled on the dashboard FOIR table.
const SLAB2_FROM = 35000;
const MAX_FROM = 40000;


export const rules = {
  ...dashboardRules,
  ccObligationPercent: ccObligationFromFoirRow,

  checkEligibility(ctx) {
    if (!rowForCategory(ctx.policy.foirMultiplier, ctx)) {
      return `${ctx.lenderName} does not fund category ${ctx.category} companies.`;
    }
    return experienceGate(ctx, { total: firstNum(ctx.policy.demographics?.minExperienceTotal) });
  },

  foirAndMultiplier(ctx) {
    const row = rowForCategory(ctx.policy.foirMultiplier, ctx) || {};
    const inc = ctx.income;
    if (inc >= MAX_FROM) return { foir: firstNum(row.maxFoir), multiplier: firstNum(row.mult3) };
    if (inc >= SLAB2_FROM) return { foir: firstNum(row.slab2Foir), multiplier: firstNum(row.mult2) };
    return { foir: firstNum(row.slab1Foir), multiplier: firstNum(row.mult1) };
  },

  interestRate(ctx, amount) {
    const r = rowForCategory(ctx.policy.interestRates, ctx) || {};
    if (amount >= 1500000) return { rate: firstNum(r.roiAbove15L), slab: '≥ ₹15L' };
    if (amount >= 1000000) return { rate: firstNum(r.roi10Lto15L), slab: '₹10L–₹15L' };
    return { rate: firstNum(r.roiBelow10L), slab: '< ₹10L' };
  }
};
