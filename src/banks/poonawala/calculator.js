/**
 * Poonawalla Fincorp — reads only what the dashboard shows for Poonawalla (pure FOIR lender).
 *
 * Dashboard fields used
 *   Rate grids       rateGrids.superCatCatAGovtRatna / govtCatBCatEduDefence / categoryC / categoryD / categoryE:
 *                    slab text (NTH up to 50K / >50K–75K / >75K / >100K & LA ≥ 20L / ≥ 35L) × min700 · min730 · min750 · min780
 *   Loan Capping     minLoan · maxLoan            Tenure  maxMonths
 *   FOIR tab         foirMatrixSlabs  label (30k-50k … >2.5 L) · catA · catB ("CAT B / GOVT") · catC · catD
 *   Demographics     shared table: minSalary, minExperienceTotal, minCibilScore, ccObligationPercent, BT counts …
 */
import { num, firstNum, rowForCategory, catIs, rowForIncome, dashboardRules, experienceGate } from '../shared/policyHelpers.js';

const L = 100000;

// not on dashboard as fields (static "Additional ROI" table text only): ROI markups.
const RATE_MARKUPS = {
  ntcScoreMarkup: 1.00, ntcMinRoi: 14.50,
  btUpTo2CcAppLoan: 1.25, btUpTo2MinRoi: 15.00,
  bt3To4CcAppLoan: 2.25, bt3To4MinRoi: 16.25,
  btMoreThan4CcAppLoan: 3.35, btMoreThan4MinRoi: 17.25,
  foir6YearTenureMarkup: 0.25, foir7YearTenureMarkup: 0.50
};
// not on dashboard (banner text only): city-wise maximum loan.
const CITY_MAX_LOAN = { METRO: 6000000, 'TIER 1': 5000000, 'TIER 2': 4000000, OTHERS: 2500000 };
// Dashboard → Demographic & Age Rules (Poonawalla rows): demographics.allowNtcInTier1And2AndCatA,
// demographics.maxCcPosMultiplier. These are only the fallbacks when the policy has no value.
const ALLOW_NTC_IN_TIER_1_2_CAT_A = true;
const MAX_CC_POS_MULTIPLIER = 4;
// not on dashboard: app-loan BT count.
const MAX_APP_LOAN_BT = 3;

const incomeOf = (ctx) => ctx.income ?? ctx.basicSalary;
const isCatA = (ctx) => catIs(ctx, 'Super A', 'A');

/** FOIR column; the dashboard column "CAT B / GOVT" covers government employees. */
const foirColumn = (ctx) => {
  if (ctx.isGovt || catIs(ctx, 'Govt', 'B')) return 'catB';
  if (isCatA(ctx)) return 'catA';
  if (catIs(ctx, 'C')) return 'catC';
  if (catIs(ctx, 'D')) return 'catD';
  return null;
};

const rateGrid = (ctx) => {
  const g = ctx.policy.rateGrids || {};
  if (isCatA(ctx)) return g.superCatCatAGovtRatna;
  if (ctx.isGovt || catIs(ctx, 'Govt', 'B')) return g.govtCatBCatEduDefence;
  if (catIs(ctx, 'C')) return g.categoryC;
  if (catIs(ctx, 'D')) return g.categoryD;
  return g.categoryE;
};

const CIBIL_COLUMNS = [[780, 'min780'], [750, 'min750'], [730, 'min730'], [0, 'min700']];

/** Rate in a grid row for the customer's CIBIL (falls back to the next lower column; NTC / not given → min700). */
const rateForCibil = (row, cibil) => {
  const score = cibil && cibil > 0 ? cibil : 0;
  const start = CIBIL_COLUMNS.findIndex(([min]) => score >= min);
  for (const [, key] of CIBIL_COLUMNS.slice(start)) {
    const n = num(row?.[key]);
    if (n !== null) return { rate: n, column: key };
  }
  return null;
};

/** Same tenure the engine will use: dashboard max, capped by retirement and the requested tenure. */
const tenureFor = (ctx) => {
  const d = ctx.policy.demographics || {};
  let t = firstNum(rowForCategory(ctx.policy.tenureRules, ctx)?.maxMonths) ?? 0;
  const retire = ctx.isGovt ? firstNum(d.retirementGovt) : firstNum(d.retirementSalaried);
  if (ctx.age !== null && retire) t = Math.min(t, Math.floor((retire - ctx.age) * 12));
  return ctx.requestedTenureMonths ? Math.min(ctx.requestedTenureMonths, t) : t;
};

export const rules = {
  ...dashboardRules,
  // Unlisted company (not on this bank's list): use the Cat D row (C when there is no D) — Excel / owner 2026-11-26.
  unlistedUsesLowestCategory: true,

  btLimits(ctx) {
    return { ...dashboardRules.btLimits(ctx), maxApp: MAX_APP_LOAN_BT };
  },

  checkEligibility(ctx) {
    const d = ctx.policy.demographics || {};
    // Banker Excel: minimum work experience 2 years (one experience check; the form asks one question).
    const exp = experienceGate(ctx, { total: firstNum(d.minExperienceTotal) });
    if (exp) return exp;

    if (ctx.isNtc) {
      const allowNtc = d.allowNtcInTier1And2AndCatA ?? ALLOW_NTC_IN_TIER_1_2_CAT_A;
      const tier = String(ctx.cityTier || '').toUpperCase();
      const tierOk = tier.includes('METRO') || tier.includes('TIER 1') || tier.includes('TIER 2');
      if (!allowNtc || !tierOk || !isCatA(ctx)) {
        return 'Poonawalla Fincorp accepts no-credit-history (CIBIL 0 / -1) applicants only in Metro / Tier 1 / Tier 2 cities and Category A companies.';
      }
    }

    // Banker Excel 'CC POS MORE THEN 4 TIME NOT ALLOW' (owner 2026-11-26): only for card BT — if the cards selected for BT
    // total more than 4 × salary, card BT is not allowed. Personal-loan BT has no such limit.
    const maxPos = firstNum(d.maxCcPosMultiplier) ?? MAX_CC_POS_MULTIPLIER;
    if (ctx.isBTMode && ctx.btCcCount > 0 && ctx.btCcOutstanding > ctx.basicSalary * maxPos) {
      return `Poonawalla Fincorp allows credit-card BT only when the total card outstanding is up to ${maxPos}× monthly salary (₹${Math.round(ctx.basicSalary * maxPos).toLocaleString('en-IN')}). Your cards selected for BT total ₹${Math.round(ctx.btCcOutstanding).toLocaleString('en-IN')}. Personal-loan BT is still possible without the cards.`;
    }

    const minLoan = firstNum(rowForCategory(ctx.policy.loanCapping, ctx)?.minLoan);
    if (minLoan && ctx.desiredLoanAmount && ctx.desiredLoanAmount < minLoan) {
      return `Requested amount is below Poonawalla Fincorp's minimum loan of ₹${minLoan.toLocaleString('en-IN')}.`;
    }
    return null;
  },

  foirAndMultiplier(ctx) {
    const slab = rowForIncome(ctx.policy.foirMatrixSlabs, incomeOf(ctx), 'label');
    const col = foirColumn(ctx);
    return { foir: col ? firstNum(slab?.[col]) : null, multiplier: null };
  },

  interestRate(ctx, amount) {
    const rows = rateGrid(ctx) || [];
    const income = incomeOf(ctx);
    const find = (re) => rows.find(r => re.test(String(r.slab || '')));
    const candidates = [];
    if (income > L && amount >= 35 * L) candidates.push(find(/35\s*L/i));
    if (income > L && amount >= 20 * L) candidates.push(find(/20\s*L/i));
    if (income > 75000) candidates.push(find(/>\s*75K/i));
    if (income > 50000) candidates.push(find(/>\s*50K/i));
    candidates.push(find(/(up to|≤|<=)\s*50K/i));

    let picked = null;
    for (const row of candidates) {
      const hit = row && rateForCibil(row, ctx.cibil);
      if (hit) { picked = { ...hit, slab: row.slab }; break; }
    }
    if (!picked) return { rate: null, slab: 'Not set' };

    const m = RATE_MARKUPS;
    let rate = picked.rate;
    const notes = [`${picked.slab} / CIBIL ${picked.column.replace('min', '')}+`];

    if (ctx.isNtc) {
      rate = Math.max(rate + m.ntcScoreMarkup, m.ntcMinRoi);
      notes.push('NTC markup');
    }

    const cardAppBt = ctx.isBTMode ? ctx.btCcCount + ctx.btAppCount : 0;
    if (cardAppBt > 0) {
      const [add, floor] = cardAppBt <= 2 ? [m.btUpTo2CcAppLoan, m.btUpTo2MinRoi]
        : cardAppBt <= 4 ? [m.bt3To4CcAppLoan, m.bt3To4MinRoi]
        : [m.btMoreThan4CcAppLoan, m.btMoreThan4MinRoi];
      rate = Math.max(rate + add, floor);
      notes.push(`${cardAppBt} card/app BT markup`);
    }

    const tenure = tenureFor(ctx);
    const tenureAdd = tenure > 72 ? m.foir7YearTenureMarkup : tenure > 60 ? m.foir6YearTenureMarkup : null;
    if (tenureAdd) {
      rate += tenureAdd;
      notes.push(`${tenure > 72 ? 7 : 6}-year tenure markup`);
    }

    return { rate: Math.round(rate * 100) / 100, slab: notes.join(' + ') };
  },

  maxLoan(ctx) {
    const catCap = firstNum(rowForCategory(ctx.policy.loanCapping, ctx)?.maxLoan);
    const tier = String(ctx.cityTier || '').toUpperCase();
    const cityCap = CITY_MAX_LOAN[tier] ?? CITY_MAX_LOAN.OTHERS;
    const caps = [catCap, cityCap].filter(v => v !== null);
    return caps.length ? Math.min(...caps) : null;
  }
};
