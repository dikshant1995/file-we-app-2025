/**
 * Cholamandalam Finance — reads only what the dashboard shows for Chola.
 *
 * Dashboard fields used
 *   Interest Rates   roiAbove10L75kSal (≥ ₹10L & 75K+ Sal) · roiAbove75L50kSal (≥ ₹7.50L & 50K+ Sal) ·
 *                    roiAbove5L (≥ ₹5L) · defaultRoi (Standard / Default = 15%)
 *   Loan Capping     minLoan · maxLoan            Tenure  maxMonths
 *   FOIR table       ₹25k–₹30k slab1Foir / multiplierSlab1 · ₹30k+ slab2Foir / multiplier · ccObligation
 *   Demographics     shared table: minSalary, minExperienceGovt / minExperiencePvt, BT counts, CC BT POS cap …
 */
import { num, firstNum, rowForCategory, catIs, dashboardRules, ccObligationFromFoirRow, experienceGate } from '../shared/policyHelpers.js';

const L = 100000;
const incomeOf = (ctx) => ctx.income ?? ctx.basicSalary;

// FOIR column boundary as labelled on the dashboard ("₹30k+").
const FOIR_SLAB2_FROM = 30000;

// Max loan (owner 2026-11-25): the Loan Capping column is a plain maximum (Super A / A / Govt ₹30L, B / C / D ₹20L)
// whatever the salary; the Excel heading's "Govt 1L+ / Pvt 1.5L+ salary" condition is not applied.

// Govt employee or company category Govt.
const isGovtCase = (ctx) => ctx.isGovt || String(ctx.category || '').toLowerCase() === 'govt';

// Not applied (owner 2026-11-25): bank / NBFC employees ₹30K, RM / SM / SO / SFE designations,
// co-applicant rules (age 21–23, Cat A above ₹20L) — the form does not collect them.

export const rules = {
  ...dashboardRules,
  ccObligationPercent: ccObligationFromFoirRow,

  minSalary(ctx) {
    return firstNum(ctx.policy.demographics?.minSalary);
  },

  checkEligibility(ctx) {
    // Experience (owner 2026-11-25): Govt 3 months, everyone else 12 months.
    const d = ctx.policy.demographics || {};
    // Owner 2026-11-26: Govt 3 months · private Cat Super A / A 12 months (dashboard row) · other categories 24 months.
    const minExp = isGovtCase(ctx) ? (firstNum(d.minExperienceGovt) ?? 3)
      : catIs(ctx, 'Super A', 'A') ? (firstNum(d.minExperienceTotal, d.minExperiencePvt) ?? 12)
      : (firstNum(d.minExperienceOther) ?? 24);
    const exp = experienceGate(ctx, { total: minExp });
    if (exp) return exp;
    const minLoan = firstNum(rowForCategory(ctx.policy.loanCapping, ctx)?.minLoan);
    if (minLoan && ctx.desiredLoanAmount && ctx.desiredLoanAmount < minLoan) {
      return `Requested amount is below Cholamandalam Finance's minimum loan of ₹${minLoan.toLocaleString('en-IN')}.`;
    }
    return null;
  },

  foirAndMultiplier(ctx) {
    const row = rowForCategory(ctx.policy.foirMultiplier, ctx) || {};
    return incomeOf(ctx) >= FOIR_SLAB2_FROM
      ? { foir: firstNum(row.slab2Foir), multiplier: firstNum(row.multiplier) }
      : { foir: firstNum(row.slab1Foir), multiplier: firstNum(row.multiplierSlab1) };
  },

  interestRate(ctx, amount) {
    const r = rowForCategory(ctx.policy.interestRates, ctx) || {};
    const income = incomeOf(ctx);
    if (amount >= 10 * L && income >= 75000 && num(r.roiAbove10L75kSal) !== null) return { rate: num(r.roiAbove10L75kSal), slab: '≥ ₹10L & salary ≥ ₹75K' };
    if (amount >= 7.5 * L && income >= 50000 && num(r.roiAbove75L50kSal) !== null) return { rate: num(r.roiAbove75L50kSal), slab: '≥ ₹7.5L & salary ≥ ₹50K' };
    if (amount >= 5 * L && num(r.roiAbove5L) !== null) return { rate: num(r.roiAbove5L), slab: '≥ ₹5L' };
    return { rate: firstNum(r.defaultRoi), slab: 'Standard (15%)' };
  }
};
