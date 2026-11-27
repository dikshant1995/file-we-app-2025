/**
 * AU Small Finance Bank — reads only what the dashboard shows for AU.
 *
 * Dashboard fields used
 *   Interest Rates   roiMatrixDetailed: segment (CIBIL ≥ / < 750 × loan ≥ / < ₹2 Lakhs, or NTC) ×
 *                    salaryLabel (> ₹1.50 Lakhs / ₹50K – ₹1.50 Lakhs / < ₹50,000) × rates.superA / catA / catB / catC /
 *                    catD (CAT D / GOVT) / other. The dashboard shows the built-in matrix unless the saved one has 18 rows.
 *   Loan Capping     minLoan · maxLoan · demographics.rentedBachelorMaxLoan (single + rented, 5L)      Tenure  maxMonths
 *   FOIR tab         etcCustomerSlabs, shown as two salary tables: 'Super A, A, B, D (Govt)' → foirP1 · multP1 · capP1 (Lakhs)
 *                    and 'C, Others, Unlisted' → foirP0 · multP0 · capP0 (Lakhs). Card obligation → demographics.ccObligationPercent
 *   Demographics     shared table: minAge, maxAge, maxAgeGovt, minExperienceTotal, incentivePercent, BT counts …
 */
import { num, firstNum, rowForCategory, catIs, rowForIncome, dashboardRules, experienceGate } from '../shared/policyHelpers.js';
import { AU_BANK_EXCEL_POLICY } from '../../config/auBankPolicy.js';

const LAKH = 100000;
// Shown on the dashboard when a matrix cell is empty (UnifiedBankPolicyManager.jsx).
const DASHBOARD_SHOWN_EMPTY_RATE = 17;

// ROI segment split as labelled on the dashboard ("CIBIL < 750", "Loan < ₹2 Lakhs").
const ROI_CIBIL_CUTOFF = 750;
const ROI_LOAN_AMOUNT_CUTOFF = 200000;

// not on dashboard as a field (banner text only): Priority 1 = Super Cat A, Cat A, Cat B, Cat D (Govt); others Priority 0.
// AU's "Cat D" means Govt (owner 2026-11-26): a private customer in category D is treated as "Others" (Priority 0, Others ROI column).
const PRIORITY_1_CATEGORIES = ['Super A', 'A', 'B', 'Govt'];
// not on dashboard: minimum net monthly income by priority and city.
const MIN_SALARY = { priority1Metro: 30000, priority1NonMetro: 20000, priority0Metro: 35000, priority0NonMetro: 25000, ntc: 30000 };
// not on dashboard: new-to-credit customers only in these categories, capped at ₹3L.
const NTC_PERMITTED_CATEGORIES = ['Super A', 'A', 'B', 'Govt'];
const NTC_MAX_LOAN = 300000;
// not on dashboard: thin CIBIL (score below this) for Priority 0 categories is capped at ₹7.5L.
const THIN_CIBIL_SCORE_BELOW = 700;
const THIN_CIBIL_MAX_LOAN = 750000;
// not on dashboard: months in the current company.
const MIN_EXPERIENCE_CURRENT_MONTHS = 12;

// AU company list (owner 2026-11-26): its 'CAT D' = Govt (Priority 1, Govt column); 'OTHERS' and unlisted companies = Others (Priority 0).
const rawIs = (ctx, re) => re.test(String(ctx.rawCategory || '').toUpperCase());
const isListGovtD = (ctx) => ctx.categoryFromCompanyList && rawIs(ctx, /^CAT\s*D$/);
const isOthers = (ctx) => Boolean(ctx.companyNotInList) || (ctx.categoryFromCompanyList && rawIs(ctx, /OTHERS/));
const isPriority1 = (ctx) => !isOthers(ctx) && (ctx.isGovt || isListGovtD(ctx) || PRIORITY_1_CATEGORIES.some(c => catIs(ctx, c)));
// Excel capping: PG / rented bachelor → single + rented house.
const isRentedBachelor = (ctx) => String(ctx.maritalStatus || '').toLowerCase() === 'single' && String(ctx.livingStatus || '').toLowerCase().includes('rent');
const isMetro = (ctx) => String(ctx.cityTier || '').toUpperCase() === 'METRO';
const etcSlab = (ctx) => rowForIncome(ctx.policy.etcCustomerSlabs, ctx.income ?? ctx.basicSalary, 'nmiSlab');

/** The matrix the dashboard shows: the saved one when it has all 18 rows, else the built-in one. */
const roiMatrix = (ctx) => {
  const saved = ctx.policy.roiMatrixDetailed;
  return Array.isArray(saved) && saved.length === 18 ? saved : (AU_BANK_EXCEL_POLICY.roiMatrixDetailed || []);
};

/** Dashboard column for the category (Govt shares the "CAT D / GOVT" column). */
const roiColumn = (ctx) => {
  if (isOthers(ctx)) return 'other';
  if (isListGovtD(ctx)) return 'catD';
  if (catIs(ctx, 'Super A')) return 'superA';
  if (catIs(ctx, 'Govt')) return 'catD';
  if (catIs(ctx, 'A')) return 'catA';
  if (catIs(ctx, 'B')) return 'catB';
  if (catIs(ctx, 'C')) return 'catC';
  if (catIs(ctx, 'D')) return 'other'; // private Cat D → Others column (AU's CAT D column is Govt)
  return 'other';
};

export const rules = {
  ...dashboardRules,
  // Card obligation % comes from the Demographic tab (Credit Card Obligation Factor). AU's FOIR tab shows only the
  // two salary tables (owner 2026-11-27), so the old category table is no longer read.
  ccObligationPercent: (ctx) => firstNum(ctx.policy.demographics?.ccObligationPercent) ?? 5,

  ageLimits(ctx) {
    const d = ctx.policy.demographics || {};
    return { min: firstNum(d.minAge), max: ctx.isGovt ? firstNum(d.maxAgeGovt) : firstNum(d.maxAge) };
  },

  minSalary(ctx) {
    if (ctx.isNtc) return MIN_SALARY.ntc;
    const p1 = isPriority1(ctx);
    const metro = isMetro(ctx);
    return p1 ? (metro ? MIN_SALARY.priority1Metro : MIN_SALARY.priority1NonMetro)
      : (metro ? MIN_SALARY.priority0Metro : MIN_SALARY.priority0NonMetro);
  },

  checkEligibility(ctx) {
    if (ctx.isNtc && !(isPriority1(ctx) && (ctx.isGovt || isListGovtD(ctx) || NTC_PERMITTED_CATEGORIES.some(c => catIs(ctx, c))))) {
      return `${ctx.lenderName} lends to new-to-credit customers only in categories ${NTC_PERMITTED_CATEGORIES.join(', ')}.`;
    }
    return experienceGate(ctx, { total: firstNum(ctx.policy.demographics?.minExperienceTotal), current: MIN_EXPERIENCE_CURRENT_MONTHS });
  },

  foirAndMultiplier(ctx) {
    const s = etcSlab(ctx);
    if (!s) return { foir: null, multiplier: null };
    return isPriority1(ctx)
      ? { foir: firstNum(s.foirP1), multiplier: firstNum(s.multP1) }
      : { foir: firstNum(s.foirP0), multiplier: firstNum(s.multP0) };
  },

  maxLoan(ctx) {
    const cap = rowForCategory(ctx.policy.loanCapping, ctx) || {};
    const p1 = isPriority1(ctx);
    const s = etcSlab(ctx);
    const caps = [num(cap.maxLoan)];
    const slabCap = num(p1 ? s?.capP1 : s?.capP0);
    if (slabCap !== null) caps.push(slabCap * LAKH);
    if (ctx.isNtc) caps.push(NTC_MAX_LOAN);
    if (!p1 && !ctx.isNtc && ctx.cibil !== null && ctx.cibil < THIN_CIBIL_SCORE_BELOW) caps.push(THIN_CIBIL_MAX_LOAN);
    if (isRentedBachelor(ctx)) caps.push(firstNum(ctx.policy.demographics?.rentedBachelorMaxLoan) ?? 500000);
    const valid = caps.filter(c => c !== null && c > 0);
    return valid.length ? Math.min(...valid) : null;
  },

  interestRate(ctx, amount) {
    const big = amount >= ROI_LOAN_AMOUNT_CUTOFF;
    // CIBIL not given → the < 750 band (owner 2026-11-26).
    const high = ctx.cibil !== null && ctx.cibil >= ROI_CIBIL_CUTOFF;
    const segment = ctx.isNtc
      ? (big ? 'NTC_GTE200K' : 'NTC_LT200K')
      : `${high ? 'GTE750' : 'LT750'}_LA_${big ? 'GTE200K' : 'LT200K'}`;
    const income = ctx.income ?? ctx.basicSalary;
    const row = rowForIncome(roiMatrix(ctx).filter(m => m.segment === segment), income, 'salaryLabel');
    const rate = row ? (num(row.rates?.[roiColumn(ctx)]) ?? DASHBOARD_SHOWN_EMPTY_RATE) : null;
    return { rate, slab: row ? `${row.segmentLabel || segment} · ${row.salaryLabel}` : segment };
  }
};
