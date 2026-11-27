/**
 * IDFC First Bank — reads only what the dashboard shows for IDFC.
 *
 * Dashboard fields used
 *   ROI tables       (owner 2026-11-25) BT case → idfcBtMinRoiMatrix · Unlisted company → idfcBaseRoiMatrix ·
 *                    Cat C / D → idfcNonBtCatCdRoiMatrix · Super A / A / B (and Govt) → idfcNonBtCatAceRoiMatrix
 *                    each: scoreBand (775+ / 750 - 774 / … / LT 700) × lt5L · l5To10L · l10To15L · gt15L
 *   Loan Capping     minLoan · maxLoan            Tenure  maxMonths
 *   FOIR tab         idfcFoirMatrix  nthBand (INR 20K - 40K … INR > 75K, GOVT) · catSaAB · catCD
 *                    idfcMultiplierMatrix  category (CAT SA & CAT A / CAT B / CAT C / CAT D) · nthLt50k · nth50kTo75k · nthGt75k
 *   Demographics     shared table: minAge, minSalary, minExperienceTotal, ccObligationPercent, BT counts …
 */
import { firstNum, num, catIs, dashboardRules, experienceGate } from '../shared/policyHelpers.js';

// Multiplier columns as labelled on the dashboard (NTH < 50K / 50K - 75K / > 75K).
const MULT_MID_FROM = 50000;
const MULT_TOP_ABOVE = 75000;

// not on dashboard: total experience up to this many months caps the loan at ₹15L ("3 months for <= 15L, 2 years for >15L").
const LOW_EXPERIENCE_MONTHS = 24;
const LOW_EXPERIENCE_MAX_LOAN = 1500000;
// not on dashboard: CIBIL band used for the ROI tables when there is no score (NTC).
const ROI_CIBIL_WHEN_UNKNOWN = 750;
/**
 * Unlisted company: not found in IDFC's company list (or labelled Unlisted there).
 * Priced from the base ROI table; FOIR / multiplier as Cat D (the Excel has no Unlisted row).
 */
const isUnlisted = (ctx) => !ctx.isGovt && (
  (Boolean(ctx.companyName) && !ctx.categoryFromCompanyList) || /UNLISTED/i.test(String(ctx.rawCategory || ''))
);
const isCD = (ctx) => !ctx.isGovt && (catIs(ctx, 'C', 'D') || isUnlisted(ctx));

/** "INR 20K - 40K" → {lo: 20000, hi: 40000}; "INR > 75K" → {lo: 75000, hi: Infinity, open: true}. */
const parseIncomeBand = (label) => {
  const s = String(label || '').toUpperCase();
  const nums = [...s.matchAll(/(\d+(?:\.\d+)?)\s*(K|L)?/g)].map(m => Number(m[1]) * (m[2] === 'L' ? 100000 : m[2] === 'K' ? 1000 : 1));
  if (!nums.length) return null;
  if (s.includes('>') || s.includes('GT') || s.includes('ABOVE')) return { lo: nums[0], hi: Infinity, open: true };
  if (s.includes('<') || s.includes('LT') || s.includes('BELOW')) return { lo: -Infinity, hi: nums[0] };
  return { lo: nums[0], hi: nums[1] ?? Infinity };
};

/** "775+" / "725+" → 775 / 725; "750 - 774" → 750; "LT 700" → -Infinity. */
const parseScoreBand = (label) => {
  const s = String(label || '').toUpperCase();
  const n = s.match(/\d+/);
  if (!n) return null;
  if (s.includes('LT') || s.includes('<') || s.includes('BELOW')) return -Infinity;
  return Number(n[0]);
};

const foirFromMatrix = (ctx) => {
  const rows = ctx.policy.idfcFoirMatrix;
  if (!Array.isArray(rows) || !rows.length) return null;
  const col = isCD(ctx) ? 'catCD' : 'catSaAB';
  if (ctx.isGovt) {
    const g = rows.find(r => String(r.nthBand || '').toUpperCase().includes('GOVT'));
    if (g && num(g[col]) !== null) return num(g[col]);
  }
  const bands = rows
    .map(r => ({ r, b: parseIncomeBand(r.nthBand) }))
    .filter(x => x.b && !String(x.r.nthBand).toUpperCase().includes('GOVT'))
    .sort((a, b) => a.b.lo - b.b.lo);
  if (!bands.length) return null;
  // Highest band whose lower bound the income reaches ("> X" bands need income above X).
  let pick = bands[0];
  for (const x of bands) {
    if (x.b.open ? ctx.income > x.b.lo : ctx.income >= x.b.lo) pick = x;
  }
  return num(pick.r[col]);
};

const multiplierFromMatrix = (ctx) => {
  const rows = ctx.policy.idfcMultiplierMatrix;
  if (!Array.isArray(rows) || !rows.length) return null;
  const tokensOf = (r) => String(r.category || '').toUpperCase().replace(/CAT(EGORY)?/g, ' ').split(/[^A-Z]+/).filter(Boolean);
  const want = isUnlisted(ctx) ? 'D' : ctx.isGovt || catIs(ctx, 'A') ? 'A' : catIs(ctx, 'Super A') ? 'SA' : catIs(ctx, 'B') ? 'B' : catIs(ctx, 'C') ? 'C' : catIs(ctx, 'D') ? 'D' : null;
  const row = rows.find(r => tokensOf(r).includes(want));
  if (!row) return null;
  if (ctx.income > MULT_TOP_ABOVE) return num(row.nthGt75k);
  if (ctx.income >= MULT_MID_FROM) return num(row.nth50kTo75k);
  return num(row.nthLt50k);
};

const roiMatrixFor = (ctx) => {
  const p = ctx.policy;
  const has = (m) => Array.isArray(m) && m.length > 0;
  if (ctx.isBTMode) return has(p.idfcBtMinRoiMatrix) ? { m: p.idfcBtMinRoiMatrix, name: 'BT min ROI' } : null;
  if (isUnlisted(ctx)) return has(p.idfcBaseRoiMatrix) ? { m: p.idfcBaseRoiMatrix, name: 'Unlisted (base table)' } : null;
  if (isCD(ctx)) return has(p.idfcNonBtCatCdRoiMatrix) ? { m: p.idfcNonBtCatCdRoiMatrix, name: 'Cat C/D' } : null;
  return has(p.idfcNonBtCatAceRoiMatrix) ? { m: p.idfcNonBtCatAceRoiMatrix, name: 'Cat ACE (Super A / A / B)' } : null;
};

export const rules = {
  ...dashboardRules,
  // IDFC's policy has its own Unlisted ROI table (idfcBaseRoiMatrix), so the general 'Cat D + 2%' unlisted rule is not applied.
  unlistedHasOwnRoi: true,

  checkEligibility(ctx) {
    // Banker Excel / owner: experience in the current company under 3 months → not eligible;
    // 3 months to 2 years → up to ₹15L (see maxLoan); above 2 years → up to the category cap (₹1 Cr).
    const minMonths = firstNum(ctx.policy.demographics?.minExperienceTotal);
    const months = ctx.workExpTotalMonths ?? ctx.workExpCurrentMonths;
    if (minMonths && months !== null && months < minMonths) {
      return `Minimum working experience required: ${minMonths} months (IDFC First Bank).`;
    }
    return null;
  },

  foirAndMultiplier(ctx) {
    return { foir: foirFromMatrix(ctx), multiplier: multiplierFromMatrix(ctx) };
  },

  interestRate(ctx, amount) {
    const sel = roiMatrixFor(ctx);
    if (!sel) return { rate: null, slab: '-' };
    const score = ctx.cibil > 0 ? ctx.cibil : ROI_CIBIL_WHEN_UNKNOWN;
    const bands = sel.m.map(r => ({ r, lo: parseScoreBand(r.scoreBand) })).filter(x => x.lo !== null).sort((a, b) => a.lo - b.lo);
    let pick = bands[0];
    for (const x of bands) if (score >= x.lo) pick = x;
    if (!pick) return { rate: null, slab: '-' };
    const [col, label] = amount < 500000 ? ['lt5L', '< ₹5L'] : amount <= 1000000 ? ['l5To10L', '₹5L–₹10L'] : amount <= 1500000 ? ['l10To15L', '₹10L–₹15L'] : ['gt15L', '> ₹15L'];
    return { rate: num(pick.r[col]), slab: `${sel.name} · CIBIL ${pick.r.scoreBand} · ${label}` };
  },

  maxLoan(ctx) {
    const cap = dashboardRules.maxLoan(ctx);
    const months = ctx.workExpTotalMonths ?? ctx.workExpCurrentMonths;
    if (months !== null && months <= LOW_EXPERIENCE_MONTHS) {
      return cap === null ? LOW_EXPERIENCE_MAX_LOAN : Math.min(cap, LOW_EXPERIENCE_MAX_LOAN);
    }
    return cap;
  }
};
