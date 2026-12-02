/**
 * Personal-loan eligibility engine.
 *
 * Flow for every enabled lender (same flow for PL, Top-Up and OD):
 *   1. Company category  — customer's company looked up in THAT lender's company list
 *                          (dashboard → Company Category List). Govt employees → 'Govt'.
 *   2. Policy            — the lender's dashboard policy (policyStore: saved policy for the
 *                          customer's city → All India → built-in default file).
 *   3. Factors           — the lender's calculator (src/banks/<id>/calculator.js) reads the policy
 *                          and returns gates, FOIR, multiplier, ROI slab, caps and tenure.
 *   4. Offer             — this file applies the factors the same way for every lender.
 *
 * No policy numbers live in this file.
 */
import { LENDERS, loadBankPolicies, getEffectivePolicy, getPolicySource, isLenderEnabled } from './policyStore.js';
import { getCompanyCategoriesForBanks, lenderHasCompanyList, resolveTypedCompanyName } from './companyDatabaseService.js';
import { normalizeCompanyName } from './companyNameIndex.js';
import { LENDER_RULES } from '../banks/index.js';
import { num, firstNum, rowForCategory, emiFor, principalFor } from '../banks/shared/policyHelpers.js';
import { getCityTier } from '../utils/policyUtils.js';
import { maxAmountForTenure } from './offerQuote.js';

// ---------------------------------------------------------------------------
// Standard rules. A lender calculator overrides only what its policy does differently.
// ---------------------------------------------------------------------------
export const standardRules = {
  /** Category-specific minimum net salary. */
  minSalary(ctx) {
    const d = ctx.policy.demographics || {};
    const cap = rowForCategory(ctx.policy.loanCapping, ctx);
    return firstNum(cap?.minSalary, d.minSalary);
  },

  ageLimits(ctx) {
    const d = ctx.policy.demographics || {};
    return {
      min: firstNum(d.minAge),
      max: ctx.isGovt ? firstNum(d.maxAgeGovt, d.maxAge) : firstNum(d.maxAgePvt, d.maxAge)
    };
  },

  /** Extra lender-specific gates. Return a rejection reason or null. */
  checkEligibility() { return null; },

  /** Share of average incentive the lender counts (0-100). */
  incentivePercent(ctx) {
    return firstNum(ctx.policy.demographics?.incentivePercent) ?? 0;
  },

  /** { foir: percent, multiplier: number | null (null = FOIR-only lender) } */
  foirAndMultiplier(ctx) {
    const row = rowForCategory(ctx.policy.foirMultiplier, ctx) || {};
    return {
      foir: firstNum(row.maxFoir, row.slab2Foir, row.slab1Foir),
      multiplier: ctx.policy.isFoirOnly ? null : firstNum(row.multiplier)
    };
  },

  /** Percent of active (non-BT) credit-card outstanding counted as monthly obligation. */
  ccObligationPercent(ctx) {
    const row = rowForCategory(ctx.policy.foirMultiplier, ctx);
    return firstNum(row?.ccObligation, ctx.policy.demographics?.ccObligationPercent) ?? 5;
  },

  /** Monthly EMIs of running loans that stay running (BT loans excluded). */
  loanObligations(ctx) {
    return ctx.existingEMI;
  },

  /** ROI for a given loan amount: { rate, slab }. Standard: amount slabs on the category row. */
  interestRate(ctx, amount) {
    const r = rowForCategory(ctx.policy.interestRates, ctx) || {};
    const slabs = [
      [5000000, r.roiAbove50L, '≥ ₹50L'],
      [3500000, r.roiAbove35L, '≥ ₹35L'],
      [2000000, firstNum(r.roiAbove20L, r.roi20Lto30L), '≥ ₹20L'],
      [1500000, firstNum(r.roi15Lto20L, r.roiAbove15L), '≥ ₹15L'],
      [1000000, firstNum(r.roi10Lto15L, r.roi10Lto20L, r.roiAbove10L), '₹10L–₹15L'],
      [0, firstNum(r.roi5Lto10L, r.roiBelow10L, r.roi1Lto10L, r.roiBelow20L), '< ₹10L']
    ];
    for (const [min, rate, slab] of slabs) {
      const n = num(rate);
      if (n !== null && amount >= min) return { rate: n, slab };
    }
    const fallback = firstNum(r.defaultRoi, r.minRoi);
    return { rate: fallback, slab: 'Category rate' };
  },

  maxLoan(ctx) {
    return firstNum(rowForCategory(ctx.policy.loanCapping, ctx)?.maxLoan);
  },

  minLoan(ctx) {
    return firstNum(rowForCategory(ctx.policy.loanCapping, ctx)?.minLoan, ctx.policy.demographics?.minLoanAmount) ?? 0;
  },

  maxTenureMonths(ctx) {
    return firstNum(rowForCategory(ctx.policy.tenureRules, ctx)?.maxMonths);
  },

  /** Balance-transfer limits from the dashboard (counts; total BT outstanding as a multiple of salary only where the bank's Excel says so). */
  btLimits(ctx) {
    const d = ctx.policy.demographics || {};
    const plAllowed = d.allowPlBt !== false && !d.btNotAllowed && !d.isFreshOnly;
    const ccAllowed = d.allowCcBt === true;
    return {
      maxPl: plAllowed ? firstNum(d.plBtAllowedCount, d.maxPlBt) ?? 0 : 0,
      maxCc: ccAllowed ? firstNum(d.ccBtAllowedCount, d.maxCcBt) ?? 0 : 0,
      maxApp: d.allowAppLoanBt ? firstNum(d.maxAppLoanBtCount, d.maxAppLoanBt) : null,
      maxTotal: firstNum(d.totalBtCaseCap, d.maxBtCountTotal),
      totalPosMultiple: firstNum(d.maxBtPosSalaryMultiple)
    };
  },

  /** Extra BT rules beyond counts. Return a rejection reason or null. */
  checkBalanceTransfer() { return null; },

  processingFeePercent(ctx) {
    return firstNum(ctx.policy.demographics?.processingFeePercent);
  }
};

const rulesFor = (id) => ({ ...standardRules, ...(LENDER_RULES[id] || {}) });

// ---------------------------------------------------------------------------
// Customer profile (built once per request)
// ---------------------------------------------------------------------------
const toNum = (v) => num(v) ?? 0;

// Form choice → months (lower end of each range). Must match CustomerLoanForm.
const experienceMonths = (code) => ({
  below_3m: 2, '3m_to_6m': 3, '6m_to_12m': 6, '1y_to_2y': 12, '3m_to_24m': 12, above_24m: 25
}[code] ?? null);

const loanType = (l) => String(l?.type || l?.loanType || '').toLowerCase();
const isCardLoan = (l) => { const t = loanType(l); return t.includes('card') || t.includes('cc') || t.includes('credit'); };
const isAppLoan = (l) => loanType(l).includes('app');
/** A personal loan (not a card, home loan, app loan or 'other' loan). Form values: loanType 'pl' | 'hl' | 'other'. */
const isPersonalLoan = (l) => {
  if (isCardLoan(l)) return false;
  const code = String(l?.loanType || '').toLowerCase().trim();
  if (code) return code === 'pl' || code.includes('personal');
  const t = String(l?.type || '').toLowerCase();
  return !t || t.includes('personal');
};

export const buildProfile = (userData) => {
  const btLoans = (userData.loansForBT?.length ? userData.loansForBT : userData.selectedLoansForBT) || [];
  const isBTMode = Boolean(userData.isBTMode || (userData.wantsBT && btLoans.length > 0));
  const loanEmi = (l) => toNum(l.monthlyEMI ?? l.emi ?? l.monthlyPayment);
  const loanPos = (l) => toNum(l.outstandingAmount ?? l.pos ?? l.creditLimitUsed ?? l.balance ?? l.amount);

  const btTotalEMI = isBTMode ? btLoans.reduce((s, l) => s + loanEmi(l), 0) : 0;
  const btTotalOutstanding = isBTMode ? btLoans.reduce((s, l) => s + loanPos(l), 0) : 0;
  const btIds = new Set(isBTMode ? btLoans.map(l => l.id).filter(Boolean) : []);

  // Running loans that are NOT being transferred keep their EMI as an obligation.
  const existingLoans = (userData.existingLoans || []).filter(l => !btIds.has(l.id));
  const listedEmi = existingLoans.reduce((s, l) => s + loanEmi(l), 0);
  const formEmi = Math.max(0, toNum(userData.existingEMI) - btTotalEMI);
  const existingEMI = existingLoans.length > 0 ? listedEmi : formEmi;

  const creditCards = (userData.creditCards || []).filter(c => !c.isBT);
  const ccOutstanding = creditCards.reduce((s, c) => s + toNum(c.outstandingAmount ?? c.creditLimitUsed), 0);

  const rawCibil = userData.cibilScore ?? userData.creditScore;
  const cibil = rawCibil === null || rawCibil === undefined || rawCibil === '' ? null : num(rawCibil);

  const basicSalary = toNum(userData.basicSalary ?? userData.monthlySalary ?? userData.monthlyIncome);
  const totalMonths = num(userData.totalWorkExperience) ?? num(userData.workExperienceMonths) ?? experienceMonths(userData.workExperience);
  const currentMonths = num(userData.currentCompanyExperience) ?? experienceMonths(userData.workExperience);
  const tenureYears = num(userData.loanTenure);

  return {
    companyName: String(userData.companyName || '').trim(),
    productMode: userData.productMode || 'pl', // 'pl' | 'topup' | 'od'
    hasPfDeduction: userData.hasPfDeduction ?? userData.hasPpfDeduction ?? null,
    companyType: userData.companyType || '',
    userCategory: userData.category || userData.companyCategory || null,
    employmentType: userData.employmentType || 'salaried',
    isGovt: userData.employmentType === 'government',
    basicSalary,
    averageIncentive: toNum(userData.averageIncentive),
    // Lowest of the last 3 months' incentive (banks that count the minimum month). Null when the months are unknown.
    minIncentive: (() => {
      const m = [userData.incentiveMonth1, userData.incentiveMonth2, userData.incentiveMonth3].map(num);
      return m.every(v => v === null) ? null : Math.min(...m.map(v => v ?? 0));
    })(),
    age: num(userData.age),
    cibil,
    isNtc: cibil === -1 || cibil === 0,
    state: userData.state || '',
    city: userData.city || '',
    livingStatus: userData.livingStatus || '', // 'owned' | 'rented'
    cityTier: getCityTier(userData.city, userData.state) || '',
    salaryMode: userData.salaryMode || 'bank',
    maritalStatus: userData.maritalStatus || '',
    designation: userData.designation || userData.jobRole || userData.profession || '',
    workExpTotalMonths: totalMonths,
    workExpCurrentMonths: currentMonths,
    existingLoans,
    existingLoanTypes: userData.existingLoanTypes || [],
    existingLoanBanks: userData.existingLoanBanks || [],
    existingEMI,
    hasEverHomeLoan: Boolean(userData.hasEverHomeLoan || userData.hasHomeLoan || userData.everHL || userData.hlStatus),
    creditCards,
    ccOutstanding,
    isBTMode,
    btLoans: isBTMode ? btLoans : [],
    btTotalEMI,
    btTotalOutstanding,
    btCcCount: isBTMode ? btLoans.filter(isCardLoan).length : 0,
    btAppCount: isBTMode ? btLoans.filter(isAppLoan).length : 0,
    btPlCount: isBTMode ? btLoans.filter(l => !isCardLoan(l) && !isAppLoan(l)).length : 0,
    btCcOutstanding: isBTMode ? btLoans.filter(isCardLoan).reduce((s, l) => s + loanPos(l), 0) : 0,
    desiredLoanAmount: num(userData.desiredLoanAmount),
    requestedTenureMonths: tenureYears ? tenureYears * 12 : null
  };
};

// ---------------------------------------------------------------------------
// One lender
// ---------------------------------------------------------------------------
const reject = (ctx, reason, extra = {}) => ({
  bankName: ctx.lenderName,
  bankId: ctx.lenderId,
  eligible: false,
  reason,
  category: ctx.category,
  policySource: ctx.policySource,
  ...extra
});

const fmt = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;

const sameLender = (lenderName, lenderId, text) => {
  const l = String(text || '').toLowerCase().trim();
  if (!l || l === 'other') return false;
  const name = lenderName.toLowerCase();
  if (lenderId === 'axis-bank') return l.includes('axis') && !l.includes('fin');
  if (lenderId === 'axis-fin') return l.includes('axis') && l.includes('fin');
  if (lenderId === 'lnt') return l.includes('l&t') || l.includes('lnt');
  if (lenderId === 'abfl') return l.includes('aditya') || l.includes('abfl');
  if (lenderId === 'au-bank') return /\bau\b/.test(l);
  const key = name.split(' ')[0];
  return l.includes(key);
};

// Unlisted company rate = the bank's Category D rate + this much (owner 2026-11-27: fixed 2% for every bank).
export const UNLISTED_ROI_PREMIUM = 2;

export const evaluateLender = (rules, ctx) => {
  const d = ctx.policy.demographics || {};

  if (ctx.category === 'Caution') {
    return reject(ctx, `${ctx.companyName || 'This company'} is on ${ctx.lenderName}'s caution / negative company list.`);
  }

  // (Owner 2026-11-27: the form no longer asks how salary is received, so there is no cash-salary check.)

  // PF: owner 2026-12-02 — banks marked "PF deduction required" on the dashboard reject a salary without PF deduction.
  if (d.pfDeductionRequired === true && ctx.hasPfDeduction === false) {
    return reject(ctx, `${ctx.lenderName} needs a salary with PF deduction.`);
  }

  // 2. Balance-transfer gates
  if (ctx.isBTMode) {
    const lim = rules.btLimits(ctx);
    const btReject = (reason) => reject(ctx, reason, { isBTMode: true, btNotAllowed: true });
    if (ctx.btLoans.some(l => sameLender(ctx.lenderName, ctx.lenderId, l.lender || l.bank))) {
      return btReject(`Your ${ctx.lenderName} loan or card cannot be transferred to ${ctx.lenderName} itself (same-bank balance transfer is not allowed).`);
    }
    // Only the per-type counts from the dashboard are checked. There is no combined "total BT" limit.
    // Count 0 = that BT type is not allowed at this bank. Owner 2026-11-27: the bank still appears in the results,
    // marked "not allowed" with the reason (it is no longer hidden). Card dues the customer keeps are a separate
    // matter — they always count as an obligation (ccObligation %), whether or not the bank allows card BT.
    if (ctx.btCcCount > 0 && !(lim.maxCc > 0)) {
      return btReject(`${ctx.lenderName} does not allow credit-card balance transfer.`);
    }
    if (ctx.btPlCount > 0 && !(lim.maxPl > 0)) {
      return btReject(`${ctx.lenderName} does not allow personal-loan balance transfer.`);
    }
    if ((lim.maxPl ?? 0) === 0 && (lim.maxCc ?? 0) === 0) {
      return btReject(`${ctx.lenderName} does not offer balance transfer (fresh loans only).`);
    }
    if (ctx.btCcCount > lim.maxCc) {
      return btReject(`${ctx.lenderName} allows at most ${lim.maxCc} credit-card BT (${ctx.btCcCount} selected).`);
    }
    if (ctx.btPlCount > lim.maxPl) {
      return btReject(`${ctx.lenderName} allows at most ${lim.maxPl} personal-loan BT (${ctx.btPlCount} selected).`);
    }
    if (lim.maxApp !== null && lim.maxApp !== undefined && ctx.btAppCount > lim.maxApp) {
      return btReject(`${ctx.lenderName} allows at most ${lim.maxApp} app-loan BT (${ctx.btAppCount} selected).`);
    }
    // Owner 2026-11-26: total outstanding of everything selected for BT (loans + cards) ≤ N × salary,
    // only for banks whose Excel gives such a limit (dashboard: demographics.maxBtPosSalaryMultiple).
    if (lim.totalPosMultiple && ctx.btTotalOutstanding > ctx.basicSalary * lim.totalPosMultiple) {
      return btReject(`${ctx.lenderName} allows balance transfer up to ${lim.totalPosMultiple}× monthly salary (${fmt(ctx.basicSalary * lim.totalPosMultiple)}). Your total BT outstanding of all selected loans and cards is ${fmt(ctx.btTotalOutstanding)}.`);
    }
    const special = rules.checkBalanceTransfer(ctx);
    if (special) return btReject(special);
  }

  // 3. Demographic gates (dashboard → Demographics)
  const ages = rules.ageLimits(ctx);
  if (ctx.age !== null && ages.min !== null && ctx.age < ages.min) return reject(ctx, `Minimum age for ${ctx.lenderName} is ${ages.min} years.`);
  if (ctx.age !== null && ages.max !== null && ctx.age > ages.max) return reject(ctx, `Maximum age for ${ctx.lenderName} is ${ages.max} years.`);

  const minCibil = firstNum(d.minCibilScore);
  if (ctx.cibil !== null && ctx.cibil > 0 && minCibil && ctx.cibil < minCibil) {
    return reject(ctx, `${ctx.lenderName} needs CIBIL ${minCibil}+ (yours: ${ctx.cibil}).`);
  }

  const minSalary = rules.minSalary(ctx);
  if (minSalary && ctx.basicSalary < minSalary) {
    return reject(ctx, `${ctx.lenderName} needs minimum net salary ${fmt(minSalary)} for category ${ctx.category} (yours: ${fmt(ctx.basicSalary)}).`);
  }

  // Unlisted company = not in this bank's company list (owner 2026-11-26, AKSHAY BOHRA sheet):
  // demographics.unlistedAllowed false → not funded; true → unlistedMinSalary (age < 30: unlistedMinSalaryUnder30) and unlistedMaxLoan.
  // Axis Finance list label 'U' = unlisted (owner 2026-11-26).
  const isUnlisted = Boolean(ctx.companyNotInList) || /UNLISTED/i.test(String(ctx.rawCategory || '')) || String(ctx.rawCategory || '').trim().toUpperCase() === 'U';
  if (isUnlisted && d.unlistedAllowed === false) {
    return reject(ctx, `${ctx.companyName || 'Your company'} is not on ${ctx.lenderName}'s approved company list, and ${ctx.lenderName} does not fund unlisted companies.`);
  }
  if (isUnlisted && d.unlistedAllowed === true) {
    const unlistedMin = (ctx.age !== null && ctx.age < 30 && num(d.unlistedMinSalaryUnder30)) || num(d.unlistedMinSalary);
    if (unlistedMin && ctx.basicSalary < unlistedMin) {
      return reject(ctx, `${ctx.lenderName} needs minimum net salary ${fmt(unlistedMin)} for companies not on its list (yours: ${fmt(ctx.basicSalary)}).`);
    }
    // Banks whose Excel gives unlisted companies the lowest row (Tata 'UNLISTED / CAT D'; IndusInd, Poonawalla, Piramal by the
    // same Cat D rule as the rate): FOIR, multiplier, tenure and caps come from Category D (C when the bank has no D row).
    if (rules.unlistedUsesLowestCategory) {
      const lowest = ['D', 'C'].find(cat => {
        const t = { ...ctx, category: cat, rawCategory: cat, income: ctx.basicSalary };
        return rowForCategory(ctx.policy.foirMultiplier, t) || rules.foirAndMultiplier(t)?.foir;
      });
      if (lowest) ctx = { ...ctx, category: lowest, rawCategory: lowest };
    }
    // Owner 2026-11-27: unlisted ROI = this bank's Category D rate (C if the bank has no D) + 2%. Fixed for every bank,
    // not a dashboard setting. The base rate is read as a listed Category D customer (AU: its 'Others' column, because
    // AU's own 'CAT D' column is Govt).
    // Owner 2026-11-27: a bank whose own policy already gives an unlisted rate (IDFC: Unlisted base ROI table) keeps that
    // rate; the +2% rule is only for banks with no unlisted rate of their own.
    const premium = UNLISTED_ROI_PREMIUM;
    const baseRate = rules.interestRate;
    if (!rules.unlistedHasOwnRoi) rules = {
      ...rules,
      interestRate: (c, amount) => {
        let r = null;
        for (const cat of ['D', 'C']) {
          r = baseRate({ ...c, category: cat, rawCategory: cat, categoryFromCompanyList: true }, amount);
          if (num(r?.rate) !== null) break;
        }
        if (num(r?.rate) === null) r = baseRate(c, amount);
        if (num(r?.rate) === null) return r;
        return { rate: Math.round((num(r.rate) + premium) * 100) / 100, slab: `Unlisted: ${r.slab} + ${premium}%` };
      }
    };
  }

  const special = rules.checkEligibility(ctx);
  if (special) return reject(ctx, special);

  // 4. Income the lender counts
  const incentivePct = rules.incentivePercent(ctx) ?? 0;
  // Incentive basis (dashboard): 'average' of the last 3 months (default) or the 'minimum' (lowest) month.
  const incentiveBasis = d.incentiveBasis === 'minimum' ? 'minimum' : 'average';
  const incentiveBase = incentiveBasis === 'minimum' && ctx.minIncentive !== null ? ctx.minIncentive : ctx.averageIncentive;
  // Some banks count incentive only up to a share of salary (demographics.incentiveMaxPercentOfSalary, e.g. Poonawalla 25%).
  const incentiveCap = num(d.incentiveMaxPercentOfSalary);
  const incentiveCounted = Math.round(Math.min(incentiveBase * incentivePct / 100, incentiveCap !== null ? ctx.basicSalary * incentiveCap / 100 : Infinity));
  const income = ctx.basicSalary + incentiveCounted;
  const fctx = { ...ctx, income, incentiveCounted };

  // 5. FOIR / multiplier
  const { foir, multiplier } = rules.foirAndMultiplier(fctx);
  if (!foir) return reject(ctx, `FOIR is not set for category ${ctx.category} in ${ctx.lenderName}'s dashboard policy.`);

  // 6. Obligations
  const ccPct = rules.ccObligationPercent(fctx) ?? 0;
  const ccObligation = Math.round(ctx.ccOutstanding * ccPct / 100);
  const loanObligation = Math.round(rules.loanObligations(fctx) || 0);
  const totalObligations = loanObligation + ccObligation;
  const foirCap = income * foir / 100;
  const emiRoom = foirCap - totalObligations;
  if (emiRoom <= 0) {
    return reject(ctx, `Existing EMIs (${fmt(totalObligations)}) use up the ${foir}% FOIR limit of ${fmt(foirCap)}.`);
  }

  // 7. Tenure: dashboard max, capped by retirement age and the customer's requested tenure
  const retirementAge = ctx.isGovt ? firstNum(d.retirementGovt, d.retirementAge, d.retirementSalaried) : firstNum(d.retirementSalaried, d.retirementAge);
  // Months left before retirement, for lenders whose eligibility-tenure formula must run on the retirement-capped tenure (ABFL).
  fctx.monthsToRetire = ctx.age !== null && retirementAge ? Math.floor((retirementAge - ctx.age) * 12) : null;
  let maxTenure = rules.maxTenureMonths(fctx);
  if (!maxTenure) return reject(ctx, `Tenure is not set for category ${ctx.category} in ${ctx.lenderName}'s dashboard policy.`);
  if (ctx.age !== null && retirementAge) {
    const monthsToRetire = Math.floor((retirementAge - ctx.age) * 12);
    // Lenders with a minimum tenure (rules.minTenureMonths) need at least that much time before retirement.
    const minTenure = (rules.minTenureMonths && rules.minTenureMonths(fctx)) || 12;
    if (monthsToRetire < minTenure) {
      return reject(ctx, minTenure > 12
        ? `${ctx.lenderName} needs at least ${minTenure / 12} years of tenure, but only ${Math.max(0, monthsToRetire)} months are left before retirement age (${retirementAge}).`
        : `Less than a year left before ${ctx.lenderName}'s retirement age (${retirementAge}).`);
    }
    maxTenure = Math.min(maxTenure, monthsToRetire);
  }
  const tenure = ctx.requestedTenureMonths ? Math.min(ctx.requestedTenureMonths, maxTenure) : maxTenure;

  // 8. Capacity: min(FOIR capacity, multiplier capacity, cap). ROI depends on the amount, so iterate.
  const multiplierAmount = multiplier ? Math.max(0, (income - totalObligations) * multiplier) : Infinity;
  // Owner 2026-11-26: a bachelor (marital status single) gets at most demographics.bachelorMaxLoan (₹20L) from any bank.
  const isBachelor = String(ctx.maritalStatus || '').toLowerCase() === 'single';
  const bachelorCap = isBachelor ? num(d.bachelorMaxLoan) : null;
  const lenderCap = rules.maxLoan(fctx) ?? Infinity;
  const unlistedCap = isUnlisted && d.unlistedAllowed === true ? num(d.unlistedMaxLoan) : null;
  const cap = Math.min(lenderCap, bachelorCap || Infinity, unlistedCap || Infinity);
  let rateInfo = rules.interestRate(fctx, Math.min(cap, multiplierAmount));
  let maxEligible = 0;
  for (let i = 0; i < 6; i++) {
    if (!num(rateInfo?.rate)) break;
    const foirAmount = principalFor(emiRoom, rateInfo.rate, tenure);
    maxEligible = Math.min(foirAmount, multiplierAmount, cap);
    const next = rules.interestRate(fctx, maxEligible);
    if (next.rate === rateInfo.rate) break;
    rateInfo = next;
  }
  if (!num(rateInfo?.rate)) return reject(ctx, `Interest rate is not set for category ${ctx.category} in ${ctx.lenderName}'s dashboard policy.`);
  // If the amount and its rate slab never settled (amount near a slab boundary), use the higher
  // of the two rates and recompute the amount with it, so the EMI never exceeds the FOIR room.
  const slabRate = rules.interestRate(fctx, maxEligible);
  if (num(slabRate?.rate) && slabRate.rate > rateInfo.rate) rateInfo = slabRate;
  maxEligible = Math.min(principalFor(emiRoom, rateInfo.rate, tenure), multiplierAmount, cap);
  maxEligible = Math.floor(maxEligible);

  const minLoan = rules.minLoan(fctx) || 0;
  if (maxEligible < minLoan) {
    return reject(ctx, `Eligible amount ${fmt(maxEligible)} is below ${ctx.lenderName}'s minimum loan of ${fmt(minLoan)}.`);
  }

  // 9. Customer's requested amount (ROI re-picked for the amount actually taken)
  let loanAmount = maxEligible;
  let finalRate = rateInfo;
  if (ctx.desiredLoanAmount && ctx.desiredLoanAmount > 0 && ctx.desiredLoanAmount < maxEligible) {
    loanAmount = Math.round(ctx.desiredLoanAmount);
    finalRate = rules.interestRate(fctx, loanAmount);
  }
  const monthlyEMI = emiFor(loanAmount, finalRate.rate, tenure);

  // Data for the result-card adjuster (customer changes amount / tenure within these locks).
  const tenureRow = rowForCategory(ctx.policy.tenureRules, ctx);
  const minTenureMonths = Math.min(maxTenure,
    (rules.minTenureMonths && rules.minTenureMonths(fctx)) || firstNum(tenureRow?.minMonths) || 12);
  // ROI by amount (sampled every ₹5,000). Some lenders also change ROI with tenure, so the table
  // is built per tenure; tenures that give the same table share one entry.
  const buildRoiTable = (tenureMonths) => {
    const tctx = { ...fctx, requestedTenureMonths: tenureMonths };
    const table = [];
    const step = 5000;
    for (let amt = Math.max(minLoan, step); amt <= maxEligible + step; amt += step) {
      const a = Math.min(amt, maxEligible);
      const r = rules.interestRate(tctx, a);
      const last = table[table.length - 1];
      if (last && last.rate === r.rate && last.slab === r.slab) last.to = a;
      else table.push({ from: a, to: a, rate: r.rate, slab: r.slab });
      if (a === maxEligible) break;
    }
    return table;
  };
  const roiTable = buildRoiTable(maxTenure);
  const roiTables = [];
  if (JSON.stringify(buildRoiTable(minTenureMonths)) !== JSON.stringify(roiTable)) {
    for (let t = minTenureMonths; t <= maxTenure; t++) {
      const table = t === maxTenure ? roiTable : buildRoiTable(t);
      const last = roiTables[roiTables.length - 1];
      if (last && JSON.stringify(last.table) === JSON.stringify(table)) last.toTenure = t;
      else roiTables.push({ fromTenure: t, toTenure: t, table });
    }
  }
  const adjust = {
    minLoan,
    maxLoan: maxEligible,
    minTenureMonths,
    maxTenureMonths: maxTenure,
    emiRoom: Math.round(emiRoom),
    multiplierAmount: Number.isFinite(multiplierAmount) ? Math.round(multiplierAmount) : null,
    cap: Number.isFinite(cap) ? cap : null,
    roiTable,
    roiTables // only when ROI depends on tenure: [{ fromTenure, toTenure, table }]
  };
  // Lenders whose multiplier depends on tenure (rules.multiplierForTenure): the adjuster caps the amount
  // per tenure with that tenure's multiplier: [{ fromTenure, toTenure, multiplier, amount }].
  if (rules.multiplierForTenure) {
    const list = [];
    for (let t = adjust.minTenureMonths; t <= maxTenure; t++) {
      const m = num(rules.multiplierForTenure(fctx, t));
      const amount = m ? Math.floor(Math.max(0, (income - totalObligations) * m)) : null;
      const last = list[list.length - 1];
      if (last && last.multiplier === m) last.toTenure = t;
      else list.push({ fromTenure: t, toTenure: t, multiplier: m, amount });
    }
    adjust.multiplierByTenure = list;
  }
  // Short tenures where even the minimum loan does not fit the EMI room would show ₹0 on the card:
  // the adjuster starts at the shortest tenure that can offer at least the minimum loan.
  while (adjust.minTenureMonths < maxTenure) {
    const best = maxAmountForTenure(adjust, adjust.minTenureMonths);
    if (best > 0 && best >= (minLoan || 0)) break;
    adjust.minTenureMonths += 1;
  }

  const limitingFactor = maxEligible === Math.floor(cap) ? (unlistedCap && cap === unlistedCap && unlistedCap < lenderCap ? `Unlisted company maximum ₹${Math.round(unlistedCap / 100000)}L` : bachelorCap && cap === bachelorCap && bachelorCap < lenderCap ? `Bachelor maximum ₹${Math.round(bachelorCap / 100000)}L` : 'Lender maximum loan cap')
    : maxEligible === Math.floor(multiplierAmount) ? `Salary multiplier (${multiplier}×)`
    : `FOIR (${foir}%)`;

  const result = {
    bankName: ctx.lenderName,
    bankId: ctx.lenderId,
    eligible: true,
    reason: null,
    // Owner 2026-11-26: a company not on this bank's list is shown as 'Unlisted' (the engine may use the bank's lowest row internally).
    category: isUnlisted ? 'Unlisted' : ctx.category,
    companyCategoryRaw: isUnlisted ? null : ctx.rawCategory,
    policySource: ctx.policySource,
    salaryMode: ctx.salaryMode,
    loanAmount,
    maxEligibleLoan: maxEligible,
    monthlyEMI,
    interestRate: finalRate.rate,
    appliedRoiSlab: finalRate.slab,
    loanTenureMonths: tenure,
    loanTenure: Math.round((tenure / 12) * 10) / 10,
    maxTenureMonths: maxTenure,
    maxTenure: Math.round((maxTenure / 12) * 10) / 10,
    multiplier,
    foirPercentage: foir / 100,
    processingFee: rules.processingFeePercent(fctx),
    incentiveConsidered: incentiveCounted,
    ccObligation,
    adjust,
    details: {
      incomeConsidered: income,
      incentiveConsidered: incentiveCounted,
      incentivePercent: incentivePct,
      incentiveBasis,
      foirPercentage: `${foir}%`,
      multiplier: multiplier ? `${multiplier}x` : 'FOIR only',
      foirCap: Math.round(foirCap),
      availableEMI: Math.round(emiRoom),
      loanObligations: loanObligation,
      creditCardObligation: ccObligation,
      creditCardObligationPercentage: `${ccPct}%`,
      totalObligations,
      multiplierLoanAmount: Number.isFinite(multiplierAmount) ? Math.round(multiplierAmount) : null,
      maxLoanCap: Number.isFinite(cap) ? cap : null,
      maxEligibleLoan: maxEligible,
      limitingFactor,
      appliedRoiSlab: finalRate.slab
    }
  };

  if (ctx.isBTMode) {
    result.isBTMode = true;
    result.totalDebtCleared = ctx.btTotalOutstanding;
    result.btTotalOutstanding = ctx.btTotalOutstanding;
    result.freshAmountDisbursed = Math.max(0, loanAmount - ctx.btTotalOutstanding);
    if (maxEligible < ctx.btTotalOutstanding) {
      return {
        ...result,
        eligible: false,
        btNotAllowed: true,
        loanAmount: 0,
        reason: `Eligible amount (${fmt(maxEligible)}) is less than the balance to transfer (${fmt(ctx.btTotalOutstanding)}).`
      };
    }
  }
  return result;
};

// ---------------------------------------------------------------------------
// All lenders
// ---------------------------------------------------------------------------
/**
 * BT request that includes a loan from this same lender: that lender cannot take its own loan in BT,
 * so its card shows a TOP-UP instead — only if the customer has paid 6–12 or more EMIs on that loan.
 * Top-up = lender's eligibility (that loan not counted as an obligation) − outstanding of that loan.
 */
const evaluateSameLenderTopUp = (rules, ctx, userData, ownLoans) => {
  const name = ctx.lenderName;
  const outstanding = ownLoans.reduce((s, l) => s + (num(l.outstandingAmount ?? l.pos ?? l.amount) || 0), 0);
  const base = { isTopUp: true, productType: 'Top-Up Loan', isBTMode: false, runningLoanOutstanding: outstanding };
  if (!ownLoans.every(l => l.emisPaidOk === true)) {
    return { ...reject(ctx, `EMIs paid on your ${name} loan are less than 6–12, so you are not eligible for a top-up from ${name}.`), ...base };
  }
  const ownIds = new Set(ownLoans.map(l => l.id));
  const topUpProfile = buildProfile({
    ...userData,
    wantsBT: false,
    isBTMode: false,
    loansForBT: [],
    selectedLoansForBT: [],
    existingLoans: (userData.existingLoans || []).filter(l => !ownIds.has(l.id)),
    existingEMI: Math.max(0, (num(userData.existingEMI) || 0) - ownLoans.reduce((s, l) => s + (num(l.monthlyEMI ?? l.emi) || 0), 0)),
    creditCards: (userData.creditCards || []).map(c => ({ ...c, isBT: false }))
  });
  const r = evaluateLender(rules, { ...ctx, ...topUpProfile, lenderId: ctx.lenderId, lenderName: name });
  if (!r.eligible) return { ...r, ...base };
  const capacity = r.maxEligibleLoan;
  const topUp = Math.max(0, capacity - outstanding);
  if (topUp <= 0) {
    return { ...reject(ctx, `Your ${name} loan outstanding (${fmt(outstanding)}) is more than your ${name} eligibility (${fmt(capacity)}), so no top-up is possible.`), ...base, totalCapacity: capacity };
  }
  return {
    ...r,
    ...base,
    totalCapacity: capacity,
    loanAmount: topUp,
    monthlyEMI: emiFor(topUp, r.interestRate, r.loanTenureMonths),
    adjust: undefined,
    reason: null
  };
};

export const calculateLoanEligibility = async (userData) => {
  const profile = buildProfile(userData);
  await loadBankPolicies();

  const active = LENDERS.filter(l => isLenderEnabled(l.id));
  let companyCats = {};
  if (profile.companyName && !profile.isGovt) {
    try {
      companyCats = await getCompanyCategoriesForBanks(profile.companyName, active.map(l => l.id)) || {};
      // Typed (not picked from the list) or shortened name that no list has as written:
      // look for the full name in the lists before treating the company as unlisted.
      const values = Object.values(companyCats);
      if (values.length && values.every(v => v === null)) {
        const full = await resolveTypedCompanyName(profile.companyName);
        if (full && normalizeCompanyName(full) !== normalizeCompanyName(profile.companyName)) {
          companyCats = await getCompanyCategoriesForBanks(full, active.map(l => l.id)) || {};
          profile.companyMatchedAs = full;
        }
      }
    } catch (err) {
      console.warn('Company category lookup failed; using the customer-selected category.', err?.message);
    }
  }

  const results = active.map(({ id, name }) => {
    const location = { state: profile.state, city: profile.city };
    const policy = getEffectivePolicy(id, location);
    const found = companyCats[id];
    const ctx = {
      ...profile,
      lenderId: id,
      lenderName: name,
      policy: policy || {},
      policySource: getPolicySource(id, location),
      category: profile.isGovt ? 'Govt' : (found?.category || profile.userCategory || 'B'),
      rawCategory: profile.isGovt ? 'Govt' : (found?.raw || null),
      categoryFromCompanyList: Boolean(found),
      // Company given, bank has a company list, the lookup worked and the company is not in it → unlisted for this bank.
      companyNotInList: Boolean(profile.companyName) && !profile.isGovt && lenderHasCompanyList(id) && found === null
    };
    if (!policy) return reject(ctx, `No dashboard policy found for ${name}.`);
    try {
      // Owner 2026-11-26: a running personal loan with THIS bank → this bank's card shows a top-up, in a fresh-loan
      // request and in a BT request alike (whether or not that loan was picked for BT). Other banks are unaffected.
      // OD is a separate product, and the Top-Up product page does its own per-bank calculation (topUpService).
      const sameBankTopUpApplies = profile.productMode !== 'od' && profile.productMode !== 'topup';
      const ownLoans = sameBankTopUpApplies
        ? [...profile.btLoans, ...(userData.existingLoans || [])]
            .filter((l, i, all) => all.findIndex(x => (x.id ?? x) === (l.id ?? l)) === i)
            .filter(l => isPersonalLoan(l) && sameLender(name, id, l.lender || l.bank))
        : [];
      if (ownLoans.length) return evaluateSameLenderTopUp(rulesFor(id), ctx, userData, ownLoans);
      return evaluateLender(rulesFor(id), ctx);
    } catch (err) {
      console.error(`Eligibility error for ${name}:`, err);
      return reject(ctx, `Could not calculate for ${name}: ${err.message}`);
    }
  });

  // Lenders that do not allow the selected BT type (count 0 on the dashboard) are not shown.
  // Same-lender top-up cards (BT request) come after all BT cards.
  const shown = results.filter(r => !r.hideFromResults);
  return [...shown.filter(r => !r.isTopUp), ...shown.filter(r => r.isTopUp)];
};
