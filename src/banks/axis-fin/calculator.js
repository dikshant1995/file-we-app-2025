/**
 * Axis Finance — reads only what the dashboard shows for Axis Finance.
 *
 * Dashboard fields used
 *   Interest Rates   roi5Lto25L (₹5L – ₹25L) · roiCcBt (Credit Card BT / App BT)
 *   Loan Capping     minLoan · maxLoan            Tenure  maxMonths
 *   FOIR tab         foirMultiplier[category].maxFoir (FOIR by category) · salaryMultiplierSlabs minSalary/maxSalary · multiplier
 *                    (multiplier by salary only; Cat D row noMultiplier → FOIR only)
 *   Demographics     shared table: minSalary, minExperienceTotal, ccObligationPercent, BT counts …
 */
import { num, firstNum, rowForCategory, dashboardRules, experienceGate, hasLoanWith } from '../shared/policyHelpers.js';

// Shown on the dashboard when the row has no value of its own (UnifiedBankPolicyManager.jsx).
const DASHBOARD_SHOWN_CC_BT_ROI = 18.00;

// not on dashboard: months in the current job.
const MIN_EXPERIENCE_CURRENT_MONTHS = 6;
// not on dashboard: gold-loan obligation (% of outstanding) and KCC outstanding exempt from obligation.
const GOLD_LOAN_OBLIGATION_PERCENT = 1;
const KCC_EXEMPTION_LIMIT = 1500000;
// not on dashboard: a running Axis Finance loan → not eligible for a new one.
// Owner 2026-11-25: an existing loan with this lender is NOT a reject — its EMI counts as an obligation (BT / top-up handle it separately).
const REJECT_IF_EXISTING_AXIS_FIN_LOAN = false;

const isAxisFinLoan = (b) => b.includes('axis') && b.includes('fin');
const salarySlab = (ctx) => {
  const inc = ctx.income ?? ctx.basicSalary;
  return (ctx.policy.salaryMultiplierSlabs || []).find(r => inc >= (num(r.minSalary) ?? 0) && (num(r.maxSalary) === null || inc <= num(r.maxSalary))) || null;
};

const loanType = (l) => String(l?.type || l?.loanType || '').toLowerCase();
const loanEmi = (l) => num(l.monthlyEMI ?? l.emi ?? l.monthlyPayment) ?? 0;
const loanPos = (l) => num(l.outstandingAmount ?? l.pos ?? l.balance ?? l.amount) ?? 0;

export const rules = {
  ...dashboardRules,

  checkEligibility(ctx) {
    const d = ctx.policy.demographics || {};
    if (REJECT_IF_EXISTING_AXIS_FIN_LOAN && hasLoanWith(ctx, isAxisFinLoan)) {
      return 'Existing Axis Finance personal-loan customers are not eligible for a new Axis Finance loan.';
    }
    const exp = experienceGate(ctx, { total: firstNum(d.minExperienceTotal), current: MIN_EXPERIENCE_CURRENT_MONTHS });
    if (exp) return exp;
    const minLoan = firstNum(rowForCategory(ctx.policy.loanCapping, ctx)?.minLoan);
    if (minLoan && ctx.desiredLoanAmount && ctx.desiredLoanAmount < minLoan) {
      return `Requested amount is below Axis Finance's minimum loan of ₹${minLoan.toLocaleString('en-IN')}.`;
    }
    return null;
  },

  // Owner 2026-11-25: FOIR by company category; multiplier by salary slab; Cat D FOIR only (no multiplier).
  foirAndMultiplier(ctx) {
    const row = rowForCategory(ctx.policy.foirMultiplier, ctx) || {};
    const multiplier = row.noMultiplier ? null : firstNum(salarySlab(ctx)?.multiplier);
    return { foir: firstNum(row.maxFoir), multiplier };
  },

  ccObligationPercent(ctx) {
    return firstNum(ctx.policy.demographics?.ccObligationPercent) ?? 5;
  },

  loanObligations(ctx) {
    const loans = ctx.existingLoans || [];
    if (loans.length === 0) return ctx.existingEMI;
    return loans.reduce((sum, l) => {
      const t = loanType(l);
      // The form no longer asks the outstanding of "other" loans (owner 2026-12-04: only their EMI). Without an
      // outstanding, the gold / KCC rules cannot apply, so the loan's EMI counts like any other loan.
      const pos = loanPos(l);
      if (t.includes('gold') && pos > 0) return sum + pos * GOLD_LOAN_OBLIGATION_PERCENT / 100;
      if ((t.includes('kcc') || t.includes('kisan')) && pos > 0 && pos <= KCC_EXEMPTION_LIMIT) return sum;
      return sum + loanEmi(l);
    }, 0);
  },

  interestRate(ctx) {
    const r = rowForCategory(ctx.policy.interestRates, ctx) || {};
    if (ctx.isBTMode && (ctx.btCcCount > 0 || ctx.btAppCount > 0)) {
      return { rate: num(r.roiCcBt) ?? DASHBOARD_SHOWN_CC_BT_ROI, slab: 'Credit Card / App loan BT' };
    }
    return { rate: firstNum(r.roi5Lto25L), slab: '₹5L – ₹25L' };
  }
};
