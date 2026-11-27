/**
 * Bandhan Bank — reads only what the dashboard shows for Bandhan.
 *
 * Dashboard fields used
 *   Interest Rates   Metro table = interestRates, Non Metro table = interestRatesNonMetro (by metroCities list), columns roiAbove50k_750/700/650 · roi25kTo50k_750/700/650 · roiBelow25k_750/700/650
 *                    (net monthly income > ₹50K / ₹25K–₹50K / < ₹25K × CIBIL 750+ / 700–749 / 650–699)
 *   Loan Capping     minLoan · maxLoan            Tenure  maxMonths
 *   FOIR tab         salaryFoirSlabs  incomeSlab (<= 30000 / 30001 to 50000 / … / >= 75001) · foir
 *                    multiplierMatrix AB_GOVT / C / D × income row (<=30000, 30001-50000, 50001-75000, >75000) ×
 *                    tenure bucket (12m … 60m)
 *   Demographics     shared table: minSalary, minExperienceTotal, minCibilScore, ccObligationPercent, BT counts …
 */
import { num, firstNum, rowForCategory, catIs, byCategory, rowForIncome, dashboardRules, experienceGate, hasLoanWith } from '../shared/policyHelpers.js';

// Shown on the dashboard when the policy has no table / cell of its own (UnifiedBankPolicyManager.jsx).
const DASHBOARD_SHOWN_FOIR_SLABS = [
  { incomeSlab: '<= 30000', foir: 50 },
  { incomeSlab: '30001 to 50000', foir: 60 },
  { incomeSlab: '50001 to 75000', foir: 65 },
  { incomeSlab: '>= 75001', foir: 70 }
];
const DASHBOARD_SHOWN_MULTIPLIERS = {
  AB_GOVT: {
    '<=30000': { '12m': 6, '24m': 10, '36m': 14, '48m': 17, '60m': 20 },
    '30001-50000': { '12m': 7, '24m': 13, '36m': 15, '48m': 21, '60m': 22 },
    '50001-75000': { '12m': 8, '24m': 13, '36m': 16, '48m': 22, '60m': 24 },
    '>75000': { '12m': 9, '24m': 14, '36m': 18, '48m': 23, '60m': 25 }
  },
  C: {
    '<=30000': { '12m': 5, '24m': 7, '36m': 10, '48m': 12, '60m': 13 },
    '30001-50000': { '12m': 7, '24m': 9, '36m': 12, '48m': 14, '60m': 15 },
    '50001-75000': { '12m': 7, '24m': 10, '36m': 16, '48m': 17, '60m': 18 },
    '>75000': { '12m': 9, '24m': 11, '36m': 17, '48m': 18, '60m': 22 }
  },
  D: {
    '<=30000': { '12m': 5, '24m': 7, '36m': 10, '48m': 12, '60m': 13 },
    '30001-50000': { '12m': 7, '24m': 9, '36m': 12, '48m': 14, '60m': 15 },
    '50001-75000': { '12m': 7, '24m': 10, '36m': 16, '48m': 17, '60m': 18 },
    '>75000': { '12m': 9, '24m': 11, '36m': 17, '48m': 18, '60m': 22 }
  }
};
// Multiplier table rows and tenure columns exactly as the dashboard lays them out.
const INCOME_ROWS = [['<=30000', 30000], ['30001-50000', 50000], ['50001-75000', 75000], ['>75000', Infinity]];
const TENURE_BUCKETS = ['12m', '24m', '36m', '48m', '60m'];

// ROI column bands as labelled on the dashboard.
const ROI_INCOME_BANDS = [[50000.01, 'roiAbove50k'], [25000, 'roi25kTo50k'], [-Infinity, 'roiBelow25k']];
const ROI_CIBIL_BANDS = [[750, '750'], [700, '700'], [-Infinity, '650']];

// not on dashboard: category minimum salary (Loan Capping shows no salary column).
const MIN_SALARY_BY_CATEGORY = { D: 40000 };
// not on dashboard: card outstanding below this multiple of income carries no obligation.
const CC_EXEMPTION_THRESHOLD_MULTIPLIER = 3;
// not on dashboard: gold loans and KCC are not counted as obligations.
const EXEMPT_GOLD_LOAN_AND_KCC = true;
// not on dashboard: an existing Bandhan personal-loan customer is not eligible for a new one.
// Owner 2026-11-25: an existing loan with this lender is NOT a reject — its EMI counts as an obligation.
const ALLOW_EXISTING_CUSTOMER_PL = true;

const segmentOf = (ctx) => (catIs(ctx, 'D') ? 'D' : catIs(ctx, 'C') ? 'C' : 'AB_GOVT');

/** Multiplier per tenure bucket for the customer's segment and income, as [[months, multiplier]]. */
const buckets = (ctx) => {
  const seg = segmentOf(ctx);
  const income = ctx.income ?? ctx.basicSalary;
  const rowKey = (INCOME_ROWS.find(([, upTo]) => income <= upTo) || INCOME_ROWS[INCOME_ROWS.length - 1])[0];
  const saved = ctx.policy.multiplierMatrix?.[seg]?.[rowKey] || {};
  const shown = DASHBOARD_SHOWN_MULTIPLIERS[seg][rowKey];
  return TENURE_BUCKETS
    .map(t => [parseInt(t, 10), num(saved[t]) ?? num(shown[t])])
    .filter(([, v]) => v !== null);
};

const maxTenureMonths = (ctx) => {
  const catMax = firstNum(rowForCategory(ctx.policy.tenureRules, ctx)?.maxMonths);
  const b = buckets(ctx);
  const longest = b.length ? b[b.length - 1][0] : null;
  if (catMax === null) return longest;
  return longest === null ? catMax : Math.min(catMax, longest);
};

/** Tenure the engine will use (dashboard max → retirement age → requested tenure). */
const effectiveTenure = (ctx) => {
  const d = ctx.policy.demographics || {};
  let t = maxTenureMonths(ctx);
  if (!t) return null;
  const retire = ctx.isGovt ? firstNum(d.retirementGovt) : firstNum(d.retirementSalaried);
  if (ctx.age !== null && retire) t = Math.min(t, Math.floor((retire - ctx.age) * 12));
  return ctx.requestedTenureMonths ? Math.min(ctx.requestedTenureMonths, t) : t;
};

const pick = (value, bands) => bands.find(([min]) => value >= min)?.[1];

/** Customer city contains one of the dashboard metro city names → Metro table. */
const isMetro = (ctx) => {
  const city = String(ctx.city || '').toLowerCase();
  return Boolean(city) && (ctx.policy.metroCities || []).some(m => m && city.includes(String(m).toLowerCase().trim()));
};

/** Multiplier for a tenure: the tenure bucket (12m, 13–24m, …) that contains it. */
const multiplierForTenure = (ctx, tenureMonths) => {
  const b = buckets(ctx);
  const bucket = b.find(([m]) => tenureMonths !== null && m >= tenureMonths) || b[b.length - 1];
  return bucket ? bucket[1] : null;
};

export const rules = {
  ...dashboardRules,

  minSalary(ctx) {
    return byCategory(MIN_SALARY_BY_CATEGORY, ctx) ?? firstNum(ctx.policy.demographics?.minSalary);
  },

  checkEligibility(ctx) {
    // Owner 2026-11-25: only current-company experience (Excel 1 month); the overall 1 year is not applied.
    // Owner 2026-11-26: Excel "overall 1 year" = 12 months total work experience.
    const exp = experienceGate(ctx, { total: firstNum(ctx.policy.demographics?.minExperienceTotal, ctx.policy.demographics?.minExperienceCurrent) ?? 12 });
    if (exp) return exp;
    if (!ALLOW_EXISTING_CUSTOMER_PL && hasLoanWith(ctx, b => b.includes('bandhan'))) {
      return `Existing ${ctx.lenderName} customers with an active personal loan are not eligible for a new loan.`;
    }
    return null;
  },

  foirAndMultiplier(ctx) {
    const slabs = Array.isArray(ctx.policy.salaryFoirSlabs) ? ctx.policy.salaryFoirSlabs : DASHBOARD_SHOWN_FOIR_SLABS;
    const slab = rowForIncome(slabs, ctx.income, 'incomeSlab');
    return { foir: firstNum(slab?.foir), multiplier: multiplierForTenure(ctx, effectiveTenure(ctx)) };
  },

  // Multiplier changes with tenure: the result-card adjuster caps the amount per tenure with this.
  multiplierForTenure,

  maxTenureMonths,

  ccObligationPercent(ctx) {
    if (ctx.ccOutstanding < ctx.income * CC_EXEMPTION_THRESHOLD_MULTIPLIER) return 0;
    return firstNum(ctx.policy.demographics?.ccObligationPercent) ?? 0;
  },

  loanObligations(ctx) {
    if (!EXEMPT_GOLD_LOAN_AND_KCC || !(ctx.existingLoans || []).length) return ctx.existingEMI;
    return ctx.existingLoans
      .filter(l => !/gold|\bgl\b|kcc|kisan/i.test(String(l.type || l.loanType || '')))
      .reduce((s, l) => s + (num(l.monthlyEMI ?? l.emi ?? l.monthlyPayment) || 0), 0);
  },

  interestRate(ctx) {
    const metro = isMetro(ctx);
    const r = rowForCategory(metro ? ctx.policy.interestRates : ctx.policy.interestRatesNonMetro, ctx) || {};
    // CIBIL -1 (NTC) or not given → lowest band 650–699 (owner 2026-11-25).
    const score = ctx.isNtc || !(ctx.cibil > 0) ? -Infinity : ctx.cibil;
    const incomeKey = pick(ctx.income, ROI_INCOME_BANDS);
    const cibilKey = pick(score, ROI_CIBIL_BANDS);
    return { rate: num(r[`${incomeKey}_${cibilKey}`]), slab: `${metro ? 'Metro' : 'Non Metro'} · income ${incomeKey.replace('roi', '')} · CIBIL ${cibilKey}+` };
  }
};
