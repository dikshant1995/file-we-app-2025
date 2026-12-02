// Exact Master Policy Configuration for AXIS BANK from Excel
export const AXIS_BANK_EXCEL_POLICY = {
  // ROI: 15L+ / 10L+ from Excel. Below 10L not in Excel (assumed). Cat D not in Excel ROI: C + 0.50% (assumed, owner 2026-11-26).
  interestRates: [
    { category: 'Super A', roiAbove15L: 9.99, roi10Lto15L: 10.35, roiBelow10L: 10.49, minRoi: 9.99, maxRoi: 10.49, defaultRoi: 9.99 },
    { category: 'A', roiAbove15L: 9.99, roi10Lto15L: 10.35, roiBelow10L: 10.49, minRoi: 9.99, maxRoi: 10.49, defaultRoi: 9.99 },
    { category: 'B', roiAbove15L: 10.39, roi10Lto15L: 10.45, roiBelow10L: 10.75, minRoi: 10.39, maxRoi: 10.75, defaultRoi: 10.39 },
    { category: 'C', roiAbove15L: 10.59, roi10Lto15L: 10.75, roiBelow10L: 11.25, minRoi: 10.59, maxRoi: 11.25, defaultRoi: 10.59 },
    { category: 'D', roiAbove15L: 11.09, roi10Lto15L: 11.25, roiBelow10L: 11.75, minRoi: 11.09, maxRoi: 11.75, defaultRoi: 11.09 },
    { category: 'Govt', roiAbove15L: 10.39, roi10Lto15L: 10.45, roiBelow10L: 10.75, minRoi: 10.39, maxRoi: 10.75, defaultRoi: 10.39 }
  ],
  // Flat cap ₹50K – ₹50L for every category (Excel '1.75L salary req' not applied, owner 2026-11-26).
  loanCapping: [
    { tier: 'Super A', minLoan: 50000, maxLoan: 5000000 },
    { tier: 'A', minLoan: 50000, maxLoan: 5000000 },
    { tier: 'B', minLoan: 50000, maxLoan: 5000000 },
    { tier: 'C', minLoan: 50000, maxLoan: 5000000 },
    { tier: 'D', minLoan: 50000, maxLoan: 5000000 },
    { tier: 'Govt', minLoan: 50000, maxLoan: 5000000 }
  ],
  tenureRules: [
    { category: 'Super A', minMonths: 12, maxMonths: 84, description: 'Up to 7 Years' },
    { category: 'A', minMonths: 12, maxMonths: 84, description: 'Up to 7 Years' },
    { category: 'B', minMonths: 12, maxMonths: 84, description: 'Up to 7 Years' },
    { category: 'C', minMonths: 12, maxMonths: 84, description: 'Up to 7 Years' },
    { category: 'D', minMonths: 12, maxMonths: 84, description: 'Up to 7 Years' },
    { category: 'Govt', minMonths: 12, maxMonths: 84, description: 'Up to 7 Years' }
  ],
  // Same for every category (Excel). 25–35K FOIR 50–55% → 52.5 · 35–40K 55–65% → 60 (midpoints) · 40K+ 75% / 36×.
  // Multiplier below 40K not in Excel: 24× / 30× (assumed).
  foirMultiplier: [
    { category: 'Super A', slab1Foir: 52.5, mult1: 24, slab2Foir: 60, mult2: 30, maxFoir: 75, mult3: 36, multiplier: 36, ccObligation: 4 },
    { category: 'A', slab1Foir: 52.5, mult1: 24, slab2Foir: 60, mult2: 30, maxFoir: 75, mult3: 36, multiplier: 36, ccObligation: 4 },
    { category: 'B', slab1Foir: 52.5, mult1: 24, slab2Foir: 60, mult2: 30, maxFoir: 75, mult3: 36, multiplier: 36, ccObligation: 4 },
    { category: 'C', slab1Foir: 52.5, mult1: 24, slab2Foir: 60, mult2: 30, maxFoir: 75, mult3: 36, multiplier: 36, ccObligation: 4 },
    { category: 'D', slab1Foir: 52.5, mult1: 24, slab2Foir: 60, mult2: 30, maxFoir: 75, mult3: 36, multiplier: 36, ccObligation: 4 },
    { category: 'Govt', slab1Foir: 52.5, mult1: 24, slab2Foir: 60, mult2: 30, maxFoir: 75, mult3: 36, multiplier: 36, ccObligation: 4 }
  ],
  demographics: {
    incentivePercent: 100, // % of incentive counted as income — owner's sheet 2026-12-02
    incentiveBasis: 'minimum', // lowest of the last 3 months — owner's sheet 2026-12-02
    pfDeductionRequired: true, // salary without PF deduction → rejected — owner's sheet 2026-12-02
    // Unlisted company (not in this bank's company list) — AKSHAY BOHRA sheet, owner 2026-11-26.
    unlistedAllowed: true, unlistedRoiPremium: 2, // ROI = Cat D rate + 2%
    unlistedMinSalary: 40000, unlistedMaxLoan: 1500000,
    minAge: 21,
    maxAge: 60,
    retirementSalaried: 60,
    retirementGovt: 60,
    minSalary: 25000,
    minExperienceTotal: 12,
    minExperienceCurrent: 0, // Excel: overall 1 year only
    minCibilScore: 0,
    ccObligationPercent: 4,
    ccBtAllowedCount: 5,
    allowPlBt: true,
    plBtAllowedCount: 5,
    allowCcBt: true,
    totalBtCaseCap: 5
  }
};
