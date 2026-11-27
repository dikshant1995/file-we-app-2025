/**
 * Aditya Birla Finance (ABFL) — reads only what the dashboard shows for ABFL.
 *
 * Dashboard fields used
 *   ROI tab          salaryMultiplierRoiMatrix.tier1or2 / tier3or4: category (A / B, C, D, Others) × incomeBand × roiBelow5L ·
 *                    roi5Lto25L · roiAbove25L;  additionalRoiRiskAddons: condition (bureau band / Paperless BT) · premium
 *   Capping tab      abflMaxLoanMatrix  cat (A / B / C / D / NC) × vlr · lr · mr · hr (in Lakhs → converted to ₹ here)
 *                    enhancedMaxLoanRule  maxAmount · minIncome · minCibil
 *   Tenure tab       abflTenureRules  minTenure · maxTenureTL · eligibilityFormula text ("Actual Tenure minus 12 Months",
 *                    "84 Months applied is eligible for 72 Months") for the tenureRange rows ("<= 60 Months" …)
 *   FOIR tab         abflFoirMatrix  label (Up to ₹25,000 … Above ₹1,00,000) · foirNoHl · foirEverHl  — no multiplier: FOIR only
 *   Demographics     abflDemographics  minAge · maxAge · minSalaryTier1–4 · minWorkExperienceMonths · minLoanAmount ·
 *                    ccObligationPercent · ccBtAllowedCount · maxCcBtSalaryMultiplier;
 *                    shared table: plBtAllowedCount · totalBtCaseCap · retirement ages · minCibilScore · incentivePercent
 *
 * When the saved policy has no abflMaxLoanMatrix / abflFoirMatrix the dashboard displays built-in values;
 * the same values are used here (DASHBOARD_SHOWN_* below).
 */
import { num, firstNum, sameCategory, catIs, hasHomeLoan, rowForIncome, dashboardRules } from '../shared/policyHelpers.js';

const LAKH = 100000;

// Shown on the dashboard when the policy has no table of its own (UnifiedBankPolicyManager.jsx).
const DASHBOARD_SHOWN_MAX_LOAN_LAKHS = [
  { cat: 'A', vlr: 50, lr: 50, mr: 40, hr: 40 },
  { cat: 'B', vlr: 40, lr: 40, mr: 40, hr: 40 },
  { cat: 'C', vlr: 40, lr: 40, mr: 35, hr: 30 },
  { cat: 'D', vlr: 30, lr: 25, mr: 15, hr: 10 },
  { cat: 'NC', vlr: 8, lr: 8, mr: 5, hr: 5 }
];
const DASHBOARD_SHOWN_FOIR_MATRIX = [
  { label: 'Up to ₹25,000', foirNoHl: 50, foirEverHl: 50 },
  { label: '₹25,001 to ₹50,000', foirNoHl: 60, foirEverHl: 60 },
  { label: '₹50,001 to ₹75,000', foirNoHl: 65, foirEverHl: 70 },
  { label: '₹75,001 to ₹1,00,000', foirNoHl: 65, foirEverHl: 70 },
  { label: 'Above ₹1,00,000', foirNoHl: 70, foirEverHl: 75 }
];

// not on dashboard: risk segment column of the max-loan matrix (no customer field gives it).
const DEFAULT_RISK_SEGMENT = 'lr';
// not on dashboard: max tenure (TL) by company category; other categories use the tenure table maximum.
const CATEGORY_MAX_TENURE_MONTHS = { C: 72, D: 60 };
// not on dashboard: KCC / Kisan loans are not counted as obligations.
const KCC_NOT_OBLIGATED = true;

const incomeOf = (ctx) => ctx.income ?? ctx.basicSalary;
const abflDemo = (ctx) => ctx.policy.abflDemographics || {};
const isTier1or2 = (ctx) => /METRO|TIER 1|TIER 2/.test(String(ctx.cityTier || '').toUpperCase());
const everHl = (ctx) => Boolean(ctx.hasEverHomeLoan) || hasHomeLoan(ctx);
const isCatA = (ctx) => ctx.isGovt || catIs(ctx, 'Super A', 'A', 'Govt');

/** 'A / B', 'C & D', 'NC / Others' → parts. */
const labelParts = (label) => String(label || '').split(/[/&]/).map(s => s.trim()).filter(Boolean);
const labelHas = (label, c) => labelParts(label).some(p => sameCategory(p, c) || p.toUpperCase() === String(c).toUpperCase());

/** Rows of an ABFL category table. Super A / Govt use the A row; unknown categories use 'Others' / 'NC'. */
const abflRows = (rows, ctx) => {
  if (!Array.isArray(rows)) return [];
  const labelOf = (r) => r.category ?? r.cat;
  const cat = isCatA(ctx) ? 'A' : (catIs(ctx, 'B') ? 'B' : catIs(ctx, 'C') ? 'C' : catIs(ctx, 'D') ? 'D' : null);
  const hit = cat ? rows.filter(r => labelHas(labelOf(r), cat)) : [];
  return hit.length ? hit : rows.filter(r => labelHas(labelOf(r), 'Others') || labelHas(labelOf(r), 'NC'));
};

/** Bureau band labels like '810+', '786 - 810', 'LT 700 / NTC'. */
const parseScore = (label) => {
  const s = String(label || '').trim();
  let m;
  if ((m = s.match(/^(?:LT|<)\s*(\d+)/i))) return { min: -Infinity, max: Number(m[1]) - 1 };
  if ((m = s.match(/^(\d+)\s*\+/))) return { min: Number(m[1]), max: Infinity };
  if ((m = s.match(/(\d+)\s*-\s*(\d+)/))) return { min: Number(m[1]), max: Number(m[2]) };
  return null;
};

const bureauPremium = (ctx) => {
  const bands = (ctx.policy.additionalRoiRiskAddons || []).filter(a => /bureau/i.test(a.type || ''));
  const ntcBand = bands.find(b => /NTC/i.test(b.condition || ''));
  if (ctx.isNtc || ctx.cibil === null) return ntcBand ? { premium: num(ntcBand.premium) ?? 0, band: ntcBand.condition } : null;
  const band = bands.find(b => { const r = parseScore(b.condition); return r && ctx.cibil >= r.min && ctx.cibil <= r.max; }) || ntcBand;
  return band ? { premium: num(band.premium) ?? 0, band: band.condition } : null;
};

const tenureRows = (ctx) => (Array.isArray(ctx.policy.abflTenureRules) ? ctx.policy.abflTenureRules : []);
/** Upper bound of a tenure range text: '<= 60 Months' → 60, '61 - 72 Months' → 72. */
const upTo = (r) => { const n = String(r?.tenureRange || '').match(/\d+/g); return n ? Number(n[n.length - 1]) : Infinity; };

export const rules = {
  ...dashboardRules,

  minSalary(ctx) {
    const d = abflDemo(ctx);
    const tier = String(ctx.cityTier || '').toUpperCase();
    if (tier.includes('METRO') || tier.includes('TIER 1')) return firstNum(d.minSalaryTier1);
    if (tier.includes('TIER 2')) return firstNum(d.minSalaryTier2);
    if (tier.includes('TIER 3')) return firstNum(d.minSalaryTier3);
    return firstNum(d.minSalaryTier4);
  },

  ageLimits(ctx) {
    const d = abflDemo(ctx);
    return { min: firstNum(d.minAge), max: firstNum(d.maxAge) };
  },

  ccObligationPercent(ctx) {
    return firstNum(abflDemo(ctx).ccObligationPercent) ?? 0;
  },

  btLimits(ctx) {
    const base = dashboardRules.btLimits(ctx);
    const d = abflDemo(ctx);
    return { ...base, maxCc: firstNum(d.ccBtAllowedCount) ?? 0, totalPosMultiple: firstNum(ctx.policy.demographics?.maxBtPosSalaryMultiple, d.maxCcBtSalaryMultiplier) };
  },

  checkEligibility(ctx) {
    const d = abflDemo(ctx);
    const minExp = firstNum(d.minWorkExperienceMonths);
    if (minExp && ctx.workExpTotalMonths !== null && ctx.workExpTotalMonths < minExp) {
      return `Aditya Birla Finance needs ${minExp} months total work experience (yours: ${ctx.workExpTotalMonths}).`;
    }
    const minLoan = firstNum(d.minLoanAmount);
    if (minLoan && ctx.desiredLoanAmount && ctx.desiredLoanAmount < minLoan) {
      return `Requested amount is below Aditya Birla Finance's minimum loan of ₹${minLoan.toLocaleString('en-IN')}.`;
    }
    return null;
  },


  foirAndMultiplier(ctx) {
    const matrix = Array.isArray(ctx.policy.abflFoirMatrix) ? ctx.policy.abflFoirMatrix : DASHBOARD_SHOWN_FOIR_MATRIX;
    const slab = rowForIncome(matrix, incomeOf(ctx), 'label') || {};
    const foir = everHl(ctx) ? firstNum(slab.foirEverHl) : firstNum(slab.foirNoHl);
    return { foir, multiplier: null };
  },

  loanObligations(ctx) {
    if (!KCC_NOT_OBLIGATED || !(ctx.existingLoans || []).length) return ctx.existingEMI;
    return ctx.existingLoans
      .filter(l => !/kcc|kisan/i.test(String(l.type || l.loanType || '')))
      .reduce((s, l) => s + (num(l.monthlyEMI ?? l.emi ?? l.monthlyPayment) ?? 0), 0);
  },

  interestRate(ctx, amount) {
    const grid = ctx.policy.salaryMultiplierRoiMatrix || {};
    const rows = abflRows(isTier1or2(ctx) ? grid.tier1or2 : grid.tier3or4, ctx);
    const row = rows.find(r => rowForIncome([r], incomeOf(ctx), 'incomeBand'));
    if (!row) return { rate: null, slab: 'Not set' };
    const [base, amtSlab] = amount > 2500000 ? [row.roiAbove25L, '> ₹25L']
      : amount > 500000 ? [row.roi5Lto25L, '₹5L–₹25L'] : [row.roiBelow5L, '≤ ₹5L'];
    let rate = num(base);
    if (rate === null) return { rate: null, slab: 'Not set' };
    const notes = [`${isTier1or2(ctx) ? 'Tier 1/2' : 'Tier 3/4'} ${row.category} ${row.incomeBand} ${amtSlab}`];
    const bp = bureauPremium(ctx);
    if (bp && bp.premium) { rate += bp.premium; notes.push(`CIBIL ${bp.band} +${bp.premium}%`); }
    // Booking add-ons (Paperless BT, Hybrid OD) not applied: we cannot know how the case is booked (owner 2026-11-26).
    return { rate: Math.round(rate * 100) / 100, slab: notes.join(' + ') };
  },

  maxLoan(ctx) {
    const matrix = Array.isArray(ctx.policy.abflMaxLoanMatrix) ? ctx.policy.abflMaxLoanMatrix : DASHBOARD_SHOWN_MAX_LOAN_LAKHS;
    const row = abflRows(matrix, ctx)[0] || {};
    const lakhs = num(row[DEFAULT_RISK_SEGMENT]);
    const base = lakhs === null ? null : lakhs * LAKH;
    const e = ctx.policy.enhancedMaxLoanRule || {};
    const enhanced = isCatA(ctx) && (DEFAULT_RISK_SEGMENT === 'vlr' || DEFAULT_RISK_SEGMENT === 'lr')
      && num(e.minCibil) !== null && ctx.cibil !== null && ctx.cibil >= num(e.minCibil)
      && everHl(ctx)
      && num(e.minIncome) !== null && incomeOf(ctx) >= num(e.minIncome);
    return enhanced ? firstNum(e.maxAmount, base) : base;
  },

  minLoan(ctx) {
    return firstNum(abflDemo(ctx).minLoanAmount) ?? 0;
  },

  maxTenureMonths(ctx) {
    const rows = tenureRows(ctx);
    // OD (dropline) limit is sized on the OD tenure column (96 months, Excel ABFL N29 — owner 2026-11-26); term loans on maxTenureTL (84).
    const isOd = ctx.productMode === 'od';
    const tl = Math.max(0, ...rows.map(r => num(isOd ? (r.maxTenureOD ?? r.maxTenureTL) : r.maxTenureTL) ?? 0)) || null;
    const catKey = Object.keys(CATEGORY_MAX_TENURE_MONTHS).find(k => catIs(ctx, k));
    // Excel ABFL L28: the "tenure minus 12" rule applies to the actual loan tenure, so the retirement cap comes first
    // (age 55, retirement 60 → loan tenure 60 → eligibility worked out on 48 months).
    const retire = num(ctx.monthsToRetire) !== null && ctx.monthsToRetire >= 12 ? ctx.monthsToRetire : null;
    const caps = [tl, catKey ? CATEGORY_MAX_TENURE_MONTHS[catKey] : null, retire].filter(v => v);
    if (!caps.length) return null;
    const cap = Math.min(...caps);
    const asked = ctx.requestedTenureMonths ? Math.min(ctx.requestedTenureMonths, cap) : cap;
    const row = [...rows].sort((a, b) => upTo(a) - upTo(b)).find(r => asked <= upTo(r));
    if (!row) return asked;
    const floor = num(row.minTenure) ?? 0;
    const formula = String(row.eligibilityFormula || '');
    const eligible = formula.match(/eligible\s+for\s+(\d+)/i);
    if (eligible) return Math.max(floor, Math.min(asked, Number(eligible[1])));
    const minus = formula.match(/minus\s+(\d+)/i);
    if (minus) return Math.max(floor, asked - Number(minus[1]));
    return asked;
  }
};
