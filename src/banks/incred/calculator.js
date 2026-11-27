/**
 * InCred Finance — reads only what the dashboard shows for InCred (FOIR-only lender).
 *
 * Dashboard fields used
 *   Interest Rates   roiByLoanAmount[] (ROI by loan-amount slab, same for every category and salary)
 *   Loan Capping     minLoan · maxLoan            Tenure  minMonths (24, enforced) · maxMonths
 *   FOIR tab         salaryFoirSlabs  salarySlab (15K - 20K … > 40K) · baseFoir · aaBonusFoir · ccObligation
 *   Demographics     shared table: minSalary, minExperienceTotal, ccObligationPercent, BT counts (0 = fresh only) …
 */
import { num, firstNum, rowForCategory, rowForIncome, dashboardRules, experienceGate } from '../shared/policyHelpers.js';

// Shown on the dashboard when a slab has no value of its own (UnifiedBankPolicyManager.jsx).
const DASHBOARD_SHOWN_BASE_FOIR_BY_ROW = [40, 50, 60, 65];
const DASHBOARD_SHOWN_AA_BONUS = 5;
const DASHBOARD_SHOWN_SLAB_CC_OBLIGATION = 5;

// not on dashboard: months in the current company.
const MIN_EXPERIENCE_CURRENT_MONTHS = 3;
// not on dashboard: gold-loan / KCC obligation as % of outstanding.
const GOLD_LOAN_OBLIGATION_PERCENT = 5;
const KCC_OBLIGATION_PERCENT = 5;

const slabs = (ctx) => (Array.isArray(ctx.policy.salaryFoirSlabs) ? ctx.policy.salaryFoirSlabs : []);
const slab = (ctx) => rowForIncome(slabs(ctx), ctx.income ?? ctx.basicSalary, 'salarySlab');
const loanType = (l) => String(l.type || l.loanType || '').toLowerCase();

export const rules = {
  ...dashboardRules,

  checkEligibility(ctx) {
    return experienceGate(ctx, { total: firstNum(ctx.policy.demographics?.minExperienceTotal), current: MIN_EXPERIENCE_CURRENT_MONTHS });
  },

  foirAndMultiplier(ctx) {
    const s = slab(ctx);
    if (!s) return { foir: null, multiplier: null };
    const idx = slabs(ctx).indexOf(s);
    const base = num(s.baseFoir) ?? DASHBOARD_SHOWN_BASE_FOIR_BY_ROW[Math.min(idx, DASHBOARD_SHOWN_BASE_FOIR_BY_ROW.length - 1)];
    const bonus = num(s.aaBonusFoir) ?? DASHBOARD_SHOWN_AA_BONUS;
    return { foir: base + bonus, multiplier: null };
  },

  ccObligationPercent(ctx) {
    const s = slab(ctx);
    return s ? (num(s.ccObligation) ?? DASHBOARD_SHOWN_SLAB_CC_OBLIGATION) : (firstNum(ctx.policy.demographics?.ccObligationPercent) ?? 0);
  },

  loanObligations(ctx) {
    if (!(ctx.existingLoans || []).length) return ctx.existingEMI;
    return ctx.existingLoans.reduce((sum, l) => {
      const t = loanType(l);
      const emi = num(l.monthlyEMI ?? l.emi ?? l.monthlyPayment) || 0;
      const pos = num(l.outstandingAmount ?? l.pos ?? l.balance);
      const pct = /gold|\bgl\b/.test(t) ? GOLD_LOAN_OBLIGATION_PERCENT : /kcc|kisan/.test(t) ? KCC_OBLIGATION_PERCENT : null;
      return sum + (pct !== null && pos ? pos * pct / 100 : emi);
    }, 0);
  },

  // ROI depends on the LOAN AMOUNT only (owner 2026-11-27) — not on salary or category.
  interestRate(ctx, amount) {
    const rows = (Array.isArray(ctx.policy.roiByLoanAmount) ? ctx.policy.roiByLoanAmount : [])
      .filter(r => num(r.roi) !== null)
      .sort((a, b) => (num(a.minAmount) ?? 0) - (num(b.minAmount) ?? 0));
    if (!rows.length) return { rate: null, slab: '-' };
    const a = num(amount) ?? 0;
    // highest slab whose start is at or below the amount; below the first slab → first slab
    const row = [...rows].reverse().find(r => a >= (num(r.minAmount) ?? 0)) || rows[0];
    return { rate: num(row.roi), slab: `Loan ${row.slab}` };
  },

  // Excel tenure 24–60 months: fewer than 24 months before age 55 → not eligible.
  minTenureMonths(ctx) {
    return firstNum(rowForCategory(ctx.policy.tenureRules, ctx)?.minMonths) ?? 24;
  }
};
