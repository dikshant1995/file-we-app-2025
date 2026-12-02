// Exact Master Policy Configuration for CHOLA FINANCE from Excel (Sheet: CHOLA)
export const CHOLA_BANK_EXCEL_POLICY = {
  // ROI (owner 2026-11-25): Super A / A / Govt 7.5L+ & 50K+ → 14.50, 10L+ & 75K+ → 13.75; otherwise standard 15%.
  // B: Excel '5L+ → 15 / 14.50 to 15' → midpoint 14.75 for 5L+ (no salary condition); below 5L 15%. C / D 15%.
  interestRates: [
    { category: 'Super A', roiAbove10L75kSal: 13.75, roiAbove75L50kSal: 14.50, roiAbove5L: 15.00, minRoi: 13.75, maxRoi: 15.00, defaultRoi: 15.00 },
    { category: 'A', roiAbove10L75kSal: 13.75, roiAbove75L50kSal: 14.50, roiAbove5L: 15.00, minRoi: 13.75, maxRoi: 15.00, defaultRoi: 15.00 },
    { category: 'B', roiAbove10L75kSal: 14.75, roiAbove75L50kSal: 14.75, roiAbove5L: 14.75, minRoi: 14.75, maxRoi: 15.00, defaultRoi: 15.00 },
    { category: 'C', roiAbove10L75kSal: 15.00, roiAbove75L50kSal: 15.00, roiAbove5L: 15.00, minRoi: 15.00, maxRoi: 15.00, defaultRoi: 15.00 },
    { category: 'D', roiAbove10L75kSal: 15.00, roiAbove75L50kSal: 15.00, roiAbove5L: 15.00, minRoi: 15.00, maxRoi: 15.00, defaultRoi: 15.00 },
    { category: 'Govt', roiAbove10L75kSal: 13.75, roiAbove75L50kSal: 14.50, roiAbove5L: 15.00, minRoi: 13.75, maxRoi: 15.00, defaultRoi: 15.00 }
  ],
  loanCapping: [
    { tier: 'Super A', minLoan: 100000, maxLoan: 3000000, minSalary: 25000, notes: 'Max 30L' },
    { tier: 'A', minLoan: 100000, maxLoan: 3000000, minSalary: 25000, notes: 'Max 30L' },
    { tier: 'B', minLoan: 100000, maxLoan: 2000000, minSalary: 25000, notes: 'Max 20L' },
    { tier: 'C', minLoan: 100000, maxLoan: 2000000, minSalary: 25000, notes: 'Max 20L' },
    { tier: 'D', minLoan: 100000, maxLoan: 2000000, minSalary: 25000, notes: 'Max 20L' },
    { tier: 'Govt', minLoan: 100000, maxLoan: 3000000, minSalary: 25000, notes: 'Max 30L' }
  ],
  tenureRules: [
    { category: 'Super A', minMonths: 12, maxMonths: 84, description: 'Up to 7 Years (84 Months)' },
    { category: 'A', minMonths: 12, maxMonths: 84, description: 'Up to 7 Years (84 Months)' },
    { category: 'B', minMonths: 12, maxMonths: 84, description: 'Up to 7 Years (84 Months)' },
    { category: 'C', minMonths: 12, maxMonths: 60, description: 'Up to 5 Years (60 Months)' },
    { category: 'D', minMonths: 12, maxMonths: 60, description: 'Up to 5 Years (60 Months)' },
    { category: 'Govt', minMonths: 12, maxMonths: 84, description: 'Up to 7 Years (84 Months)' }
  ],
  // ₹25K–₹30K multiplier (multiplierSlab1) is not in Excel: assumed (owner 2026-11-25: assume missing values).
  foirMultiplier: [
    { category: 'Super A', slab1Foir: 65, slab2Foir: 70, maxFoir: 70, multiplierSlab1: 30, multiplier: 35, ccObligation: 5 },
    { category: 'A', slab1Foir: 65, slab2Foir: 70, maxFoir: 70, multiplierSlab1: 24, multiplier: 28, ccObligation: 5 },
    { category: 'B', slab1Foir: 65, slab2Foir: 70, maxFoir: 70, multiplierSlab1: 24, multiplier: 28, ccObligation: 5 },
    { category: 'C', slab1Foir: 55, slab2Foir: 65, maxFoir: 65, multiplierSlab1: 20, multiplier: 25, ccObligation: 5 },
    { category: 'D', slab1Foir: 55, slab2Foir: 65, maxFoir: 65, multiplierSlab1: 20, multiplier: 25, ccObligation: 5 },
    { category: 'Govt', slab1Foir: 65, slab2Foir: 70, maxFoir: 70, multiplierSlab1: 30, multiplier: 35, ccObligation: 5 }
  ],
  demographics: {
    incentivePercent: 60, // % of incentive counted as income — owner's sheet 2026-12-02
    incentiveBasis: 'average', // average of the last 3 months — owner's sheet 2026-12-02
    pfDeductionRequired: false, // works without PF deduction — owner's sheet 2026-12-02
    // Unlisted company (not in this bank's company list) — AKSHAY BOHRA sheet, owner 2026-11-26.
    unlistedAllowed: false,
    minAge: 21,
    maxAge: 60,
    retirementSalaried: 60,
    retirementGovt: 60,
    minSalary: 25000, // 25K WITHOUT INCENTIVE
    // Not applied (owner 2026-11-25): bank/NBFC employees 30K, RM/SM/SO/SFE designations, co-applicant (21–23 age, A above 20L).
    minExperienceGovt: 3, // GOVT 3 MONTHS
    minExperiencePvt: 12, // PVT 1 YEARS (12 MONTHS)
    minExperienceTotal: 12, // dashboard row: private Cat Super A / A (Govt minExperienceGovt 3, other categories minExperienceOther 24)
    minExperienceOther: 24, // owner 2026-11-26: private Cat B / C / D need 2 years total experience
    minCibilScore: 0,
    ccObligationPercent: 5, // 5% OBLIGATION
    allowCcBt: true,
    ccBtAllowedCount: 6, // 6 CCBT ALLOW
    maxBtPosSalaryMultiple: 5, // Excel: '6 TIME NOT ALLOW FOR BT' → total BT outstanding allowed up to 5 × salary (owner 2026-11-26)
    allowPlBt: true,
    plBtAllowedCount: 4,
    totalBtCaseCap: 6
  }
};
