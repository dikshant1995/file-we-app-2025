// Exact Master Policy Configuration for BANDHAN BANK from Excel (BANKS POLICYS.xlsx - Sheet: BANDHAN BANK)
export const BANDHAN_BANK_EXCEL_POLICY = {
  // Section 5: ROI STRUCTURES AND SLABS (By Category, Salary Tier & CIBIL/QC Score)
  interestRates: [
    {
      category: 'Super A',
      roiAbove50k_750: 12.15,
      roiAbove50k_700: 12.25,
      roiAbove50k_650: 13.49,
      roi25kTo50k_750: 13.25,
      roi25kTo50k_700: 13.99,
      roi25kTo50k_650: 14.99,
      roiBelow25k_750: 13.99,
      roiBelow25k_700: 14.99,
      roiBelow25k_650: 15.49,
      minRoi: 12.15,
      defaultRoi: 12.25,
      maxRoi: 15.49,
      minSalary: 25000
    },
    {
      category: 'A',
      roiAbove50k_750: 12.15,
      roiAbove50k_700: 12.25,
      roiAbove50k_650: 13.49,
      roi25kTo50k_750: 13.25,
      roi25kTo50k_700: 13.99,
      roi25kTo50k_650: 14.99,
      roiBelow25k_750: 13.99,
      roiBelow25k_700: 14.99,
      roiBelow25k_650: 15.49,
      minRoi: 12.15,
      defaultRoi: 12.25,
      maxRoi: 15.49,
      minSalary: 25000
    },
    {
      category: 'B',
      roiAbove50k_750: 12.25,
      roiAbove50k_700: 12.49,
      roiAbove50k_650: 14.49,
      roi25kTo50k_750: 13.49,
      roi25kTo50k_700: 14.49,
      roi25kTo50k_650: 15.99,
      roiBelow25k_750: 14.25,
      roiBelow25k_700: 14.99,
      roiBelow25k_650: 15.99,
      minRoi: 12.25,
      defaultRoi: 13.49,
      maxRoi: 15.99,
      minSalary: 25000
    },
    {
      category: 'C',
      roiAbove50k_750: 13.49,
      roiAbove50k_700: 14.49,
      roiAbove50k_650: 15.99,
      roi25kTo50k_750: 14.49,
      roi25kTo50k_700: 15.99,
      roi25kTo50k_650: 16.49,
      roiBelow25k_750: 15.99,
      roiBelow25k_700: 16.49,
      roiBelow25k_650: 16.90,
      minRoi: 13.49,
      defaultRoi: 14.49,
      maxRoi: 16.90,
      minSalary: 25000
    },
    {
      category: 'D',
      roiAbove50k_750: 13.69,
      roiAbove50k_700: 14.49,
      roiAbove50k_650: 16.00,
      roi25kTo50k_750: 15.49,
      roi25kTo50k_700: 15.99,
      roi25kTo50k_650: 16.90,
      roiBelow25k_750: 16.49,
      roiBelow25k_700: 16.90,
      roiBelow25k_650: 16.90,
      minRoi: 13.69,
      defaultRoi: 15.49,
      maxRoi: 16.90,
      minSalary: 40000
    },
    {
      category: 'Govt',
      roiAbove50k_750: 12.15,
      roiAbove50k_700: 12.25,
      roiAbove50k_650: 13.49,
      roi25kTo50k_750: 13.25,
      roi25kTo50k_700: 13.99,
      roi25kTo50k_650: 14.99,
      roiBelow25k_750: 13.99,
      roiBelow25k_700: 14.99,
      roiBelow25k_650: 15.49,
      minRoi: 12.15,
      defaultRoi: 12.25,
      maxRoi: 15.49,
      minSalary: 25000
    }
  ],

  // Section 5, Non Metro rows (owner 2026-11-25). The table above (interestRates) is the Metro table.
  // Super A and Govt use the CAT A row.
  interestRatesNonMetro: [
    { category: 'Super A', roiAbove50k_750: 12.15, roiAbove50k_700: 12.25, roiAbove50k_650: 13.59, roi25kTo50k_750: 13.50, roi25kTo50k_700: 13.99, roi25kTo50k_650: 14.99, roiBelow25k_750: 14.49, roiBelow25k_700: 15.49, roiBelow25k_650: 15.99 },
    { category: 'A', roiAbove50k_750: 12.15, roiAbove50k_700: 12.25, roiAbove50k_650: 13.59, roi25kTo50k_750: 13.50, roi25kTo50k_700: 13.99, roi25kTo50k_650: 14.99, roiBelow25k_750: 14.49, roiBelow25k_700: 15.49, roiBelow25k_650: 15.99 },
    { category: 'B', roiAbove50k_750: 12.49, roiAbove50k_700: 12.99, roiAbove50k_650: 13.99, roi25kTo50k_750: 13.60, roi25kTo50k_700: 14.99, roi25kTo50k_650: 15.49, roiBelow25k_750: 14.99, roiBelow25k_700: 15.49, roiBelow25k_650: 16.49 },
    { category: 'C', roiAbove50k_750: 13.99, roiAbove50k_700: 14.99, roiAbove50k_650: 16.49, roi25kTo50k_750: 14.49, roi25kTo50k_700: 15.99, roi25kTo50k_650: 16.90, roiBelow25k_750: 15.99, roiBelow25k_700: 16.49, roiBelow25k_650: 16.90 },
    { category: 'D', roiAbove50k_750: 13.99, roiAbove50k_700: 14.99, roiAbove50k_650: 16.49, roi25kTo50k_750: 15.49, roi25kTo50k_700: 16.49, roi25kTo50k_650: 16.90, roiBelow25k_750: 16.90, roiBelow25k_700: 16.90, roiBelow25k_650: 16.90 },
    { category: 'Govt', roiAbove50k_750: 12.15, roiAbove50k_700: 12.25, roiAbove50k_650: 13.59, roi25kTo50k_750: 13.50, roi25kTo50k_700: 13.99, roi25kTo50k_650: 14.99, roiBelow25k_750: 14.49, roiBelow25k_700: 15.49, roiBelow25k_650: 15.99 }
  ],
  // Customer city containing one of these → Metro table (interestRates); any other city → Non Metro table.
  metroCities: ['Mumbai', 'Delhi', 'Gurgaon', 'Gurugram', 'Noida', 'Bengaluru', 'Bangalore', 'Hyderabad', 'Chennai', 'Kolkata', 'Pune', 'Ahmedabad'],

  // Section 4: MINIMUM LOAN AMOUNT AND MAX LOAN AMOUNT (Flat ₹25 Lakhs sanction limit)
  loanCapping: [
    { tier: 'Super A', minLoan: 100000, maxLoan: 2500000, minSalary: 25000 },
    { tier: 'A', minLoan: 100000, maxLoan: 2500000, minSalary: 25000 },
    { tier: 'B', minLoan: 100000, maxLoan: 2500000, minSalary: 25000 },
    { tier: 'C', minLoan: 100000, maxLoan: 2500000, minSalary: 25000 },
    { tier: 'D', minLoan: 100000, maxLoan: 2500000, minSalary: 40000 },
    { tier: 'Govt', minLoan: 100000, maxLoan: 2500000, minSalary: 25000 }
  ],

  // Section 3: TENURE AND REPAYMENT WINDOWS (Rate waiver not allow, 12M to 60M; Cat D: max 48M)
  tenureRules: [
    { category: 'Super A', minMonths: 12, maxMonths: 60, description: '12 to 60 Months (Rate waiver not allow)' },
    { category: 'A', minMonths: 12, maxMonths: 60, description: '12 to 60 Months (Rate waiver not allow)' },
    { category: 'B', minMonths: 12, maxMonths: 60, description: '12 to 60 Months (Rate waiver not allow)' },
    { category: 'C', minMonths: 12, maxMonths: 60, description: '12 to 60 Months' },
    { category: 'D', minMonths: 12, maxMonths: 60, description: '12 to 60 Months' },
    { category: 'Govt', minMonths: 12, maxMonths: 60, description: '12 to 60 Months (Rate waiver not allow)' }
  ],

  // Section 2: FOIR by Monthly Net Income Range
  salaryFoirSlabs: [
    { incomeSlab: '<= 30000', foir: 50, note: '50% FOIR' },
    { incomeSlab: '30001 to 50000', foir: 60, note: '60% FOIR' },
    { incomeSlab: '50001 to 75000', foir: 65, note: '65% FOIR' },
    { incomeSlab: '>= 75001', foir: 70, note: '70% FOIR' }
  ],

  // Category Level FOIR Fallbacks (Tab 4 table compatibility)
  foirMultiplier: [
    { category: 'Super A', slab1Foir: 50, slab2Foir: 60, slab3Foir: 65, maxFoir: 70, multiplier: 25, ccObligation: 3 },
    { category: 'A', slab1Foir: 50, slab2Foir: 60, slab3Foir: 65, maxFoir: 70, multiplier: 25, ccObligation: 3 },
    { category: 'B', slab1Foir: 50, slab2Foir: 60, slab3Foir: 65, maxFoir: 70, multiplier: 24, ccObligation: 3 },
    { category: 'C', slab1Foir: 50, slab2Foir: 60, slab3Foir: 65, maxFoir: 70, multiplier: 22, ccObligation: 3 },
    { category: 'D', slab1Foir: 50, slab2Foir: 60, slab3Foir: 65, maxFoir: 60, multiplier: 18, ccObligation: 3 },
    { category: 'Govt', slab1Foir: 50, slab2Foir: 60, slab3Foir: 65, maxFoir: 70, multiplier: 25, ccObligation: 3 }
  ],

  // Section 6: Multiplier based Eligibility Matrix (Exact values from Excel)
  // Excel 'NA' cells (C ≤ ₹50K and D at 49–60m) filled with assumed values (owner 2026-11-25): C ≤30K 13, C 30–50K 15,
  // D 60m = C 60m (D equals C in every other column).
  multiplierMatrix: {
    'AB_GOVT': {
      '<=30000': { '12m': 6, '24m': 10, '36m': 14, '48m': 17, '60m': 20 },
      '30001-50000': { '12m': 7, '24m': 13, '36m': 15, '48m': 21, '60m': 22 },
      '50001-75000': { '12m': 8, '24m': 13, '36m': 16, '48m': 22, '60m': 24 },
      '>75000': { '12m': 9, '24m': 14, '36m': 18, '48m': 23, '60m': 25 }
    },
    'C': {
      '<=30000': { '12m': 5, '24m': 7, '36m': 10, '48m': 12, '60m': 13 },
      '30001-50000': { '12m': 7, '24m': 9, '36m': 12, '48m': 14, '60m': 15 },
      '50001-75000': { '12m': 7, '24m': 10, '36m': 16, '48m': 17, '60m': 18 },
      '>75000': { '12m': 9, '24m': 11, '36m': 17, '48m': 18, '60m': 22 }
    },
    'D': {
      '<=30000': { '12m': 5, '24m': 7, '36m': 10, '48m': 12, '60m': 13 },
      '30001-50000': { '12m': 7, '24m': 9, '36m': 12, '48m': 14, '60m': 15 },
      '50001-75000': { '12m': 7, '24m': 10, '36m': 16, '48m': 17, '60m': 18 },
      '>75000': { '12m': 9, '24m': 11, '36m': 17, '48m': 18, '60m': 22 }
    }
  },

  // Section 1: DEMOGRAPHIC AND AGE ELIGIBILITY CRITERIA
  demographics: {
    incentivePercent: 80, // % of incentive counted as income — owner's sheet 2026-12-02
    incentiveBasis: 'average', // average of the last 3 months — owner's sheet 2026-12-02
    pfDeductionRequired: false, // works without PF deduction — owner's sheet 2026-12-02
    // Unlisted company (not in this bank's company list) — AKSHAY BOHRA sheet, owner 2026-11-26.
    unlistedAllowed: false,
    minAge: 21,
    maxAge: 60,
    retirementSalaried: 60,
    retirementGovt: 60,
    minSalary: 25000,
    minSalaryCatD: 40000,
    minExperienceTotal: 12, // Excel "overall 1 year" = total work experience (owner 2026-11-26)
    minExperienceCurrent: 12, // dashboard row shows this; same total minimum
    minCibilScore: 650,
    ccObligationPercent: 3, // 3% OBLIGATE
    ccExemptionThresholdMultiplier: 3, // SALARY KA BELOW 3 TIME NO OBLIGATION
    exemptGlAndKcc: true, // GL AND KCC NOT OBLIGATE
    allowCcBt: false,
    ccBtAllowedCount: 0,
    allowPlBt: true,
    plBtAllowedCount: 3,
    totalBtCaseCap: 3
  }
};
