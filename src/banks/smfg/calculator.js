/**
 * SMFG India Credit — reads only what the dashboard shows for SMFG.
 *
 * Dashboard fields used
 *   Interest Rates   roiBelow25k · roi25kTo30k · roi30kTo35k · roi35kTo40k · roi40kTo50k · roi50kTo75k · roi75kTo100k ·
 *                    roiAbove100k (one column per salary band, in the order of the salary-band table)
 *   Loan Capping     minLoan · maxLoan            Tenure  maxMonths
 *   FOIR tab         salaryBandsFoirAndMultiplier  band (salary range text) · foir · multiplier ("12 TO 13") · notes
 *   Demographics     shared table: minAge, maxAge, maxAgeGovt, retirement ages, minSalary,
 *                    minExperienceCurrent, ccObligationPercent, BT counts …
 */
import { firstNum, catIs, rowForCategory, parseIncomeBand, inIncomeBand, dashboardRules, experienceGate } from '../shared/policyHelpers.js';

// interestRates columns, in the same order as the salary-band rows.
const ROI_COLUMNS = ['roiBelow25k', 'roi25kTo30k', 'roi30kTo35k', 'roi35kTo40k', 'roi40kTo50k', 'roi50kTo75k', 'roi75kTo100k', 'roiAbove100k'];

// not on dashboard (only in the band note "PROP/PART/LLP FIRM MAX FOIR 55%"): FOIR cap for proprietorship / partnership / LLP firms.
const FIRM_MAX_FOIR = 55;

const incomeOf = (ctx) => ctx.income ?? ctx.basicSalary;
const bands = (ctx) => (Array.isArray(ctx.policy.salaryBandsFoirAndMultiplier) ? ctx.policy.salaryBandsFoirAndMultiplier : []);
const bandIndex = (ctx) => bands(ctx).findIndex(b => parseIncomeBand(b?.band) && inIncomeBand(incomeOf(ctx), b.band));
const band = (ctx) => bands(ctx)[bandIndex(ctx)] || null;

/** Multiplier text "LOW TO HIGH" → [low, high]; "Not Eligible" → null. */
const multiplierRange = (b) => {
  const nums = (String(b?.multiplier ?? '').match(/\d+(\.\d+)?/g) || []).map(Number);
  if (nums.length >= 2) return [Math.min(...nums), Math.max(...nums)];
  if (nums.length === 1) return [nums[0], nums[0]];
  return null;
};

const isFirm = (ctx) => /\bprop|propriet|partner|\bllp\b/i.test(`${ctx.companyType} ${ctx.companyName}`);

export const rules = {
  ...dashboardRules,

  ageLimits(ctx) {
    const d = ctx.policy.demographics || {};
    return { min: firstNum(d.minAge), max: ctx.isGovt ? firstNum(d.maxAgeGovt) : firstNum(d.maxAge) };
  },

  checkEligibility(ctx) {
    const b = band(ctx);
    if (b && (firstNum(b.foir) === 0 || !multiplierRange(b))) {
      return `${ctx.lenderName} does not lend in the ${b.band} salary band${b.notes ? ` (${b.notes})` : ''}.`;
    }
    return experienceGate(ctx, { current: firstNum(ctx.policy.demographics?.minExperienceCurrent) });
  },

  foirAndMultiplier(ctx) {
    const b = band(ctx);
    let foir = firstNum(b?.foir);
    if (foir !== null && isFirm(ctx)) foir = Math.min(foir, FIRM_MAX_FOIR);
    const range = multiplierRange(b);
    let multiplier = null;
    if (range) {
      const [lo, hi] = range;
      multiplier = catIs(ctx, 'Super A', 'A', 'Govt') ? hi : catIs(ctx, 'B') ? (lo + hi) / 2 : lo;
    }
    return { foir, multiplier };
  },

  interestRate(ctx) {
    const r = rowForCategory(ctx.policy.interestRates, ctx) || {};
    const i = bandIndex(ctx);
    const col = ROI_COLUMNS[i];
    const b = band(ctx);
    return { rate: col ? firstNum(r[col]) : null, slab: `Net salary ${b?.band || col}` };
  }
};
