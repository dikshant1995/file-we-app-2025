/**
 * Piramal Finance — reads only what the dashboard shows for Piramal.
 *
 * Dashboard fields used
 *   Interest Rates   cibilVentileBands[].roi (ROI by ventile / CIBIL band, same for every category)
 *   Loan Capping     minLoan · maxLoan            Tenure  maxMonths
 *   FOIR tab         cibilVentileBands  cibilRange (CIBIL range text) · lowFoir · medFoir · highFoir ·
 *                    eliteMult · catBCMult · govtHighNmiMult (Govt ≥ 60K) · govtLowNmiMult · btGovtHighNmiMult · othersMult
 *   Demographics     shared table: minSalary, minExperienceTotal, ccObligationPercent, BT counts …
 */
import { firstNum, rowForCategory, catIs, byCategory, dashboardRules, experienceGate, hasLoanWith } from '../shared/policyHelpers.js';

// Shown on the dashboard when the table has no row of its own (UnifiedBankPolicyManager.jsx).
const DASHBOARD_SHOWN_VENTILE_BANDS = [
  { cibilRange: '< 700 / NTC', lowFoir: 40, medFoir: 50, highFoir: 55, eliteMult: 7.5, catBCMult: 6, govtHighNmiMult: 5, govtLowNmiMult: 5, btGovtHighNmiMult: 5, othersMult: 5 },
  { cibilRange: '700 – 729', lowFoir: 40, medFoir: 55, highFoir: 60, eliteMult: 9, catBCMult: 7.5, govtHighNmiMult: 6, govtLowNmiMult: 6, btGovtHighNmiMult: 7, othersMult: 6 },
  { cibilRange: '730 – 749', lowFoir: 50, medFoir: 65, highFoir: 70, eliteMult: 15, catBCMult: 10, govtHighNmiMult: 8, govtLowNmiMult: 8, btGovtHighNmiMult: 10, othersMult: 8 },
  { cibilRange: '750 – 774', lowFoir: 50, medFoir: 65, highFoir: 70, eliteMult: 24, catBCMult: 15, govtHighNmiMult: 15, govtLowNmiMult: 12, btGovtHighNmiMult: 18, othersMult: 12 },
  { cibilRange: '775 – 800+', lowFoir: 50, medFoir: 65, highFoir: 70, eliteMult: 30, catBCMult: 22, govtHighNmiMult: 20, govtLowNmiMult: 15, btGovtHighNmiMult: 24, othersMult: 18 }
];

// Boundary as labelled on the dashboard multiplier table ("Govt (≥ 60K)").
const GOVT_HIGH_NMI_FROM = 60000;

// not on dashboard: income from which the band's medium / high FOIR applies (below → low FOIR).
const VENTILE_MED_FOIR_FROM_INCOME = 35000;
const VENTILE_HIGH_FOIR_FROM_INCOME = 40000;
// not on dashboard: OD tenure (tenure note "OD: 84M | OD + >1L Salary: 96M" for Super A / A).
const OD_MAX_TENURE_MONTHS = 84;
const OD_HIGH_INCOME_ABOVE = 100000;
const OD_HIGH_INCOME_MAX_TENURE_BY_CATEGORY = { 'Super A': 96, A: 96, default: 84 };
// not on dashboard: months in the current job.
const MIN_EXPERIENCE_CURRENT_MONTHS = 12;
// not on dashboard: salary must have PF deduction.
const PF_MANDATORY = true;
// not on dashboard: credit-card BT only together with at least one personal-loan BT.
const REQUIRE_PL_BT_WITH_CC_BT = true;
// not on dashboard: a running Piramal personal loan → not eligible (unless it is being transferred).
// Owner 2026-11-25: an existing loan with this lender is NOT a reject — its EMI counts as an obligation (BT / top-up handle it separately).
const REJECT_IF_EXISTING_PIRAMAL_LOAN = false;

/** "< 700 / NTC" → {min: -∞, max: 699}; "700 – 729" → {700, 729}; "775 – 800+" → {775, ∞}. */
const cibilBand = (label) => {
  const s = String(label || '');
  const n = (s.match(/\d+/g) || []).map(Number);
  if (!n.length) return null;
  if (/^\s*</.test(s)) return { min: -Infinity, max: n[0] - 1 };
  if (n.length >= 2) return { min: n[0], max: /\+\s*$/.test(s) ? Infinity : n[1] };
  return { min: n[0], max: Infinity };
};

const ventileBand = (ctx) => {
  const rows = Array.isArray(ctx.policy.cibilVentileBands) ? ctx.policy.cibilVentileBands : DASHBOARD_SHOWN_VENTILE_BANDS;
  const bands = rows.map(r => ({ r, b: cibilBand(r.cibilRange) })).filter(x => x.b).sort((a, b) => a.b.min - b.b.min);
  if (!bands.length) return null;
  // NTC or CIBIL not given → the NTC row (owner 2026-11-26), else the lowest band.
  if (ctx.cibil === null || ctx.isNtc || !(ctx.cibil > 0)) return rows.find(r => /ntc/i.test(String(r.cibilRange || r.ventileBand || ''))) || bands[0].r;
  const hit = bands.find(x => ctx.cibil >= x.b.min && ctx.cibil <= x.b.max);
  if (hit) return hit.r;
  return ctx.cibil < bands[0].b.min ? bands[0].r : bands[bands.length - 1].r;
};

const isOd = (ctx) => ['od', 'od_bt'].includes(String(ctx.productMode || ctx.mode || '').toLowerCase());

export const rules = {
  ...dashboardRules,
  // Unlisted company (not on this bank's list): use the Cat D row (C when there is no D) — Excel / owner 2026-11-26.
  unlistedUsesLowestCategory: true,

  checkEligibility(ctx) {
    if (PF_MANDATORY && ctx.hasPfDeduction === false) return 'Piramal Finance needs a salary with PF deduction.';
    if (REJECT_IF_EXISTING_PIRAMAL_LOAN && !ctx.isBTMode && hasLoanWith(ctx, b => b.includes('piramal'))) {
      return 'Existing Piramal Finance personal-loan customers are not eligible for a new Piramal loan.';
    }
    return experienceGate(ctx, { total: firstNum(ctx.policy.demographics?.minExperienceTotal), current: MIN_EXPERIENCE_CURRENT_MONTHS });
  },

  foirAndMultiplier(ctx) {
    const band = ventileBand(ctx) || {};
    const income = ctx.income ?? ctx.basicSalary;
    const foir = income < VENTILE_MED_FOIR_FROM_INCOME ? firstNum(band.lowFoir)
      : income < VENTILE_HIGH_FOIR_FROM_INCOME ? firstNum(band.medFoir)
      : firstNum(band.highFoir);

    let multiplier;
    if (ctx.isGovt || catIs(ctx, 'Govt')) {
      multiplier = income >= GOVT_HIGH_NMI_FROM
        ? (ctx.isBTMode ? firstNum(band.btGovtHighNmiMult) : firstNum(band.govtHighNmiMult))
        : firstNum(band.govtLowNmiMult);
    } else if (catIs(ctx, 'Super A', 'A')) {
      multiplier = firstNum(band.eliteMult);
    } else if (catIs(ctx, 'B', 'C')) {
      multiplier = firstNum(band.catBCMult);
    } else {
      multiplier = firstNum(band.othersMult);
    }
    return { foir, multiplier };
  },

  interestRate(ctx) {
    const band = ventileBand(ctx) || {};
    return { rate: firstNum(band.roi), slab: `Ventile ${band.ventileBand || band.cibilRange || ''}` };
  },

  maxTenureMonths(ctx) {
    const max = firstNum(rowForCategory(ctx.policy.tenureRules, ctx)?.maxMonths);
    if (!isOd(ctx)) return max;
    const income = ctx.income ?? ctx.basicSalary;
    return income > OD_HIGH_INCOME_ABOVE ? byCategory(OD_HIGH_INCOME_MAX_TENURE_BY_CATEGORY, ctx) : OD_MAX_TENURE_MONTHS;
  },

  checkBalanceTransfer(ctx) {
    if (REQUIRE_PL_BT_WITH_CC_BT && ctx.btCcCount > 0 && ctx.btPlCount === 0) {
      return 'Piramal Finance allows credit-card BT only together with at least 1 personal-loan BT.';
    }
    return null;
  }
};
