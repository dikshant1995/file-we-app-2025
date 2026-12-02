// Exact Bank Policy Configuration for L&T FINANCE from Bank Policy Excel: BANKS POLICYS.xlsx (Sheet: LNT)
export const LNT_BANK_EXCEL_POLICY = {
  institutionName: 'L&T Finance',
  // ROI (owner 2026-11-26): by loan amount 1–10L '13–15%' → 14 · 10–20L 14 · 20–30L '11.5–12.5%' → 12;
  // at the ₹30L maximum the category rate: Super A / A 10.99, B / Govt 11.50, C 13.50. C keeps 13.5 from 20L (its minimum).
  // Cat D not in Excel ROI: C + 0.50% (assumed). Super A / A 10.99% at ₹30L needs an owned house (Excel); rented → the 20–30L rate.
  interestRates: [
    { category: 'Super A', roi30L: 10.99, roi20Lto30L: 12.00, roi10Lto20L: 14.00, roi1Lto10L: 14.00, minRoi: 10.99, maxRoi: 14.00 },
    { category: 'A', roi30L: 10.99, roi20Lto30L: 12.00, roi10Lto20L: 14.00, roi1Lto10L: 14.00, minRoi: 10.99, maxRoi: 14.00 },
    { category: 'B', roi30L: 11.50, roi20Lto30L: 12.00, roi10Lto20L: 14.00, roi1Lto10L: 14.00, minRoi: 11.50, maxRoi: 14.00 },
    { category: 'C', roi30L: 13.50, roi20Lto30L: 13.50, roi10Lto20L: 14.00, roi1Lto10L: 14.00, minRoi: 13.50, maxRoi: 14.00 },
    { category: 'D', roi30L: 14.00, roi20Lto30L: 14.00, roi10Lto20L: 14.50, roi1Lto10L: 14.50, minRoi: 14.00, maxRoi: 14.50 },
    { category: 'Govt', roi30L: 11.50, roi20Lto30L: 12.00, roi10Lto20L: 14.00, roi1Lto10L: 14.00, minRoi: 11.50, maxRoi: 14.00 }
  ],
  // ₹1L – ₹30L for every category; Cat D living in a rented house max ₹20L (Excel '30LAC / RENTED -20LAC').
  loanCapping: [
    { tier: 'Super A', minLoan: 100000, maxLoan: 3000000 },
    { tier: 'A', minLoan: 100000, maxLoan: 3000000 },
    { tier: 'B', minLoan: 100000, maxLoan: 3000000 },
    { tier: 'C', minLoan: 100000, maxLoan: 3000000 },
    { tier: 'D', minLoan: 100000, maxLoan: 3000000, rentedCap: 2000000 },
    { tier: 'Govt', minLoan: 100000, maxLoan: 3000000 }
  ],
  tenureRules: [
    { category: 'Super A', minMonths: 12, maxMonths: 72, description: 'Up to 6 Years (72 Months)' },
    { category: 'A', minMonths: 12, maxMonths: 72, description: 'Up to 6 Years (72 Months)' },
    { category: 'B', minMonths: 12, maxMonths: 72, description: 'Up to 6 Years (72 Months)' },
    { category: 'C', minMonths: 12, maxMonths: 72, description: 'Up to 6 Years (72 Months)' },
    { category: 'D', minMonths: 12, maxMonths: 72, description: 'Up to 6 Years (72 Months)' },
    { category: 'Govt', minMonths: 12, maxMonths: 72, description: 'Up to 6 Years (72 Months)' }
  ],
  foirMultiplier: [
    { 
      category: 'Super A', 
      slab1Foir: 55, slab2Foir: 70, slab3Foir: 75, maxFoir: 80, 
      // Excel LNT: multiplier (18x) only for the 25K-50K slab; 50K and above is FOIR only (owner 2026-11-27) -> null = no multiplier
      mult1: 18, mult2: null, mult3: null, mult4: null,
      multiplier: null, ccObligation: 5 
    },
    { 
      category: 'A', 
      slab1Foir: 55, slab2Foir: 70, slab3Foir: 75, maxFoir: 80, 
      // Excel LNT: multiplier (18x) only for the 25K-50K slab; 50K and above is FOIR only (owner 2026-11-27) -> null = no multiplier
      mult1: 18, mult2: null, mult3: null, mult4: null,
      multiplier: null, ccObligation: 5 
    },
    { 
      category: 'B', 
      slab1Foir: 55, slab2Foir: 70, slab3Foir: 75, maxFoir: 80, 
      // Excel LNT: multiplier (18x) only for the 25K-50K slab; 50K and above is FOIR only (owner 2026-11-27) -> null = no multiplier
      mult1: 18, mult2: null, mult3: null, mult4: null,
      multiplier: null, ccObligation: 5 
    },
    { 
      category: 'C', 
      slab1Foir: 50, slab2Foir: 60, slab3Foir: 70, maxFoir: 75, 
      mult1: 16, mult2: 18, mult3: 20, mult4: 20,
      multiplier: 20, ccObligation: 5 
    },
    { 
      category: 'D', 
      slab1Foir: 50, slab2Foir: 55, slab3Foir: 65, maxFoir: 70, 
      mult1: 14, mult2: 15, mult3: 16, mult4: 16,
      multiplier: 16, ccObligation: 5 
    },
    { 
      category: 'Govt', 
      slab1Foir: 55, slab2Foir: 70, slab3Foir: 75, maxFoir: 80, 
      // Excel LNT: multiplier (18x) only for the 25K-50K slab; 50K and above is FOIR only (owner 2026-11-27) -> null = no multiplier
      mult1: 18, mult2: null, mult3: null, mult4: null,
      multiplier: null, ccObligation: 5 
    }
  ],
  demographics: {
    incentivePercent: 100, // % of incentive counted as income — owner's sheet 2026-12-02
    incentiveBasis: 'average', // average of the last 3 months — owner's sheet 2026-12-02
    pfDeductionRequired: false, // works without PF deduction — owner's sheet 2026-12-02
    // Unlisted company (not in this bank's company list) — AKSHAY BOHRA sheet, owner 2026-11-26.
    unlistedAllowed: true, unlistedRoiPremium: 2, // ROI = Cat D rate + 2%
    unlistedMinSalary: 25000, unlistedMinSalaryUnder30: 30000, // age below 30 → 30K
    minAge: 21,
    maxAge: 60,
    retirementSalaried: 60,
    retirementGovt: 60,
    minSalary: 25000,
    minExperienceTotal: 6,
    minExperienceCurrent: 6,
    minCibilScore: 720,
    ccObligationPercent: 5,
    allowCcBt: false,
    ccBtAllowedCount: 0,
    allowPlBt: true,
    plBtAllowedCount: 6,
    totalBtCaseCap: 6
  }
};
