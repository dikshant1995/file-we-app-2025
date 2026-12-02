// Exact Master Policy Configuration for HDFC BANK from Excel
export const HDFC_BANK_EXCEL_POLICY = {
  // ROI: banker Excel. Where the Excel gives a range, the midpoint is used (owner 2026-11-25):
  // 10–15L "10.5%–11.5%" → 11.00 · 5–10L "11.5%–13%" → 12.25 · Cat C 15L+ "10.5%–11%" → 10.75 · Cat C 10–15L "11%–12%" → 11.50.
  // Below ₹5L the Excel gives no rate → the 5–10L rate is used (roiBelow10L).
  interestRates: [
    { category: 'Super A', roiAbove20L: 9.99, roi15Lto20L: 10.15, roi10Lto15L: 11.00, roi5Lto10L: 12.25, roiAbove15L: 10.15, roiBelow10L: 12.25, minRoi: 9.99, maxRoi: 12.25, defaultRoi: 9.99 },
    { category: 'A', roiAbove20L: 9.99, roi15Lto20L: 10.15, roi10Lto15L: 11.00, roi5Lto10L: 12.25, roiAbove15L: 10.15, roiBelow10L: 12.25, minRoi: 9.99, maxRoi: 12.25, defaultRoi: 9.99 },
    { category: 'B', roiAbove20L: 9.99, roi15Lto20L: 10.15, roi10Lto15L: 11.00, roi5Lto10L: 12.25, roiAbove15L: 10.15, roiBelow10L: 12.25, minRoi: 9.99, maxRoi: 12.25, defaultRoi: 9.99 },
    { category: 'C', roiAbove20L: 10.25, roi15Lto20L: 10.75, roi10Lto15L: 11.50, roi5Lto10L: 12.25, roiAbove15L: 10.75, roiBelow10L: 12.25, minRoi: 10.25, maxRoi: 12.25, defaultRoi: 10.25 },
    { category: 'D', roiAbove20L: 10.75, roi15Lto20L: 11.25, roi10Lto15L: 12.00, roi5Lto10L: 12.75, roiAbove15L: 11.25, roiBelow10L: 12.75, minRoi: 10.75, maxRoi: 12.75, defaultRoi: 10.75 }, // not in Excel: Cat C + 0.50% (owner 2026-11-25)
    { category: 'Govt', roiAbove20L: 9.99, roi15Lto20L: 10.15, roi10Lto15L: 11.00, roi5Lto10L: 12.25, roiAbove15L: 10.15, roiBelow10L: 12.25, minRoi: 9.99, maxRoi: 12.25, defaultRoi: 9.99 }
  ],
  loanCapping: [
    { tier: 'Super A', minLoan: 100000, maxLoan: 7500000, minSalary: 25000 },
    { tier: 'A', minLoan: 100000, maxLoan: 7500000, minSalary: 25000 },
    { tier: 'B', minLoan: 100000, maxLoan: 7500000, minSalary: 25000 },
    { tier: 'C', minLoan: 100000, maxLoan: 7500000, minSalary: 25000 },
    { tier: 'D', minLoan: 100000, maxLoan: 7500000, minSalary: 25000 },
    { tier: 'Govt', minLoan: 100000, maxLoan: 7500000, minSalary: 25000 }
  ],
  tenureRules: [
    { category: 'Super A', minMonths: 12, maxMonths: 84, description: 'Up to 7 Years (84 Months)' },
    { category: 'A', minMonths: 12, maxMonths: 84, description: 'Up to 7 Years (84 Months)' },
    { category: 'B', minMonths: 12, maxMonths: 84, description: 'Up to 7 Years (84 Months)' },
    { category: 'C', minMonths: 12, maxMonths: 72, description: 'Up to 6 Years (72 Months)' },
    { category: 'D', minMonths: 12, maxMonths: 60, description: 'Up to 5 Years (60 Months)' },
    { category: 'Govt', minMonths: 12, maxMonths: 84, description: 'Up to 7 Years (84 Months)' }
  ],
  // FOIR / multiplier by salary slab. Banker Excel gives only ₹75K+ (maxFoir / mult3; Cat B "24–25×" → 24.5).
  // Slabs below ₹75K are assumptions approved by the owner (2026-11-25):
  //   < ₹35K slab1Foir / mult1 · ₹35K–₹50K slab35kFoir / mult1_35k · ₹50K–₹75K slab2Foir / mult2 · ₹75K+ maxFoir / mult3
  foirMultiplier: [
    { category: 'Super A', slab1Foir: 50, mult1: 19, slab35kFoir: 50, mult1_35k: 22, slab2Foir: 60, mult2: 25, maxFoir: 70, mult3: 27, multiplier: 27, ccObligation: 5 },
    { category: 'A', slab1Foir: 50, mult1: 19, slab35kFoir: 50, mult1_35k: 22, slab2Foir: 60, mult2: 25, maxFoir: 70, mult3: 27, multiplier: 27, ccObligation: 5 },
    { category: 'B', slab1Foir: 50, mult1: 15, slab35kFoir: 50, mult1_35k: 18, slab2Foir: 55, mult2: 22, maxFoir: 65, mult3: 24.5, multiplier: 24.5, ccObligation: 5 },
    { category: 'C', slab1Foir: 40, mult1: 12, slab35kFoir: 40, mult1_35k: 15, slab2Foir: 45, mult2: 18, maxFoir: 50, mult3: 20, multiplier: 20, ccObligation: 5 },
    { category: 'D', slab1Foir: 40, mult1: 12, slab35kFoir: 40, mult1_35k: 15, slab2Foir: 45, mult2: 18, maxFoir: 50, mult3: 20, multiplier: 20, ccObligation: 5 },
    { category: 'Govt', slab1Foir: 50, mult1: 19, slab35kFoir: 50, mult1_35k: 22, slab2Foir: 60, mult2: 25, maxFoir: 70, mult3: 27, multiplier: 27, ccObligation: 5 }
  ],
  demographics: {
    incentivePercent: 50, // % of incentive counted as income — owner's sheet 2026-12-02
    incentiveBasis: 'average', // average of the last 3 months — owner's sheet 2026-12-02
    pfDeductionRequired: true, // salary without PF deduction → rejected — owner's sheet 2026-12-02
    // Unlisted company (not in this bank's company list) — AKSHAY BOHRA sheet, owner 2026-11-26.
    unlistedAllowed: false,
    minAge: 21,
    maxAge: 60,
    retirementSalaried: 60,
    retirementGovt: 60,
    minSalary: 25000,
    minExperienceTotal: 12,
    minExperienceCurrent: 0,
    minCibilScore: 0,
    ccObligationPercent: 5,
    ccBtAllowedCount: 0,
    allowCcBt: false,
    allowPlBt: true,
    plBtAllowedCount: 3,
    totalBtCaseCap: 3
  }
};
