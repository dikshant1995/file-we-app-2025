// Exact Master Policy Configuration for ICICI BANK from BANKS POLICYS.xlsx
export const ICICI_BANK_EXCEL_POLICY = {
  interestRates: [
    { 
      category: 'Super Prime', 
      criteria: 'CIBIL 725 TO 775 + SALARY 30K+ TO MAX',
      roiCibil775: 9.99, 
      roiCibil750: 10.30, 
      minRoi: 9.99, 
      maxRoi: 12.00, 
      defaultRoi: 9.99,
      roiAbove20L: 9.99,
      roi15Lto20L: 10.30,
      roi10Lto15L: 10.75,
      roiBelow10L: 11.50,
      minSalary: 30000,
      note: 'CIBIL 775+ & Sal 75k+ (≥20L): 9.99% | CIBIL 750-774 & Sal 75k+ (≥20L): 10.30%'
    },
    { 
      category: 'Preferred', 
      criteria: 'CIBIL 725 TO 775 + SALARY 30K+ TO MAX',
      roiCibil775: 9.99, 
      roiCibil750: 10.30, 
      minRoi: 9.99, 
      maxRoi: 12.00, 
      defaultRoi: 9.99,
      roiAbove20L: 9.99,
      roi15Lto20L: 10.30,
      roi10Lto15L: 10.75,
      roiBelow10L: 11.50,
      minSalary: 30000,
      note: 'CIBIL 775+ & Sal 75k+ (≥20L): 9.99% | CIBIL 750-774 & Sal 75k+ (≥20L): 10.30%'
    },
    { 
      category: 'Elite', 
      criteria: 'CIBIL 725 TO 775 + SALARY 30K+ TO MAX',
      roiCibil775: 9.99, 
      roiCibil750: 10.30, 
      minRoi: 9.99, 
      maxRoi: 12.00, 
      defaultRoi: 10.50,
      roiAbove20L: 9.99,
      roi15Lto20L: 10.50,
      roi10Lto15L: 11.00,
      roiBelow10L: 12.00,
      minSalary: 30000,
      note: 'Normal band 6L to 9L | Up to 1 CR max sanction'
    },
    { 
      category: 'Open Market', 
      criteria: 'CIBIL 750 + SALARY 50K+',
      roiCibil775: 11.00, 
      roiCibil750: 11.50, 
      minRoi: 11.00, 
      maxRoi: 12.80, 
      defaultRoi: 11.50,
      roiAbove20L: 11.00,
      roi15Lto20L: 11.50,
      roi10Lto15L: 12.00,
      roiBelow10L: 12.80,
      minSalary: 75000,
      note: 'Loan amount 6L to 15L | ROI 11% to 12.80%'
    },
    { 
      category: 'Govt', 
      criteria: 'CIBIL 725 TO 775 + SALARY 25K+ TO MAX',
      roiCibil775: 9.99, 
      roiCibil750: 10.30, 
      minRoi: 9.99, 
      maxRoi: 12.00, 
      defaultRoi: 9.99,
      roiAbove20L: 9.99,
      roi15Lto20L: 10.30,
      roi10Lto15L: 10.75,
      roiBelow10L: 11.50,
      minSalary: 25000,
      note: 'Govt employees min salary 25k | Max loan 1 CR'
    },
    { 
      category: 'Army Profile', 
      criteria: 'CIBIL 725+ + SALARY 25K+ (DEFENSE)',
      roiCibil775: 9.99, 
      roiCibil750: 10.30, 
      minRoi: 9.99, 
      maxRoi: 12.00, 
      defaultRoi: 10.50,
      roiAbove20L: 9.99,
      roi15Lto20L: 10.30,
      roi10Lto15L: 10.75,
      roiBelow10L: 11.50,
      minSalary: 25000,
      note: 'Defense profile | Max loan 10 Lakhs'
    }
  ],
  loanCapping: [
    { tier: 'Super Prime', minLoan: 610000, minLoanOther: 100000, maxLoan: 10000000, minSalary: 30000, note: 'Min 6.10 Lac (pan-India) | Max 1 CR' },
    { tier: 'Preferred', minLoan: 610000, minLoanOther: 100000, maxLoan: 10000000, minSalary: 30000, note: 'Min 6.10 Lac (pan-India) | Max 1 CR' },
    { tier: 'Elite', minLoan: 610000, minLoanOther: 100000, maxLoan: 10000000, minSalary: 30000, note: 'Min 6.10 Lac (pan-India) | Max 1 CR (Excel ROI band 6L-9L)' },
    { tier: 'Open Market', minLoan: 610000, minLoanOther: 100000, maxLoan: 1500000, minSalary: 75000, note: 'Min 6.10 Lac (pan-India) | Max 15 Lac' },
    { tier: 'Govt', minLoan: 610000, minLoanOther: 100000, maxLoan: 10000000, minSalary: 25000, note: 'Min 6.10 Lac (pan-India) | Max 1 CR' },
    { tier: 'Army Profile', minLoan: 610000, minLoanOther: 100000, maxLoan: 1000000, minSalary: 25000, note: 'Min 6.10 Lac (pan-India) | Max 10 Lac' }
  ],
  tenureRules: [
    { category: 'Super Prime', minMonths: 12, maxMonths: 72, description: 'Up to 6 Years (72 Months)' },
    { category: 'Preferred', minMonths: 12, maxMonths: 72, description: 'Up to 6 Years (72 Months)' },
    { category: 'Elite', minMonths: 12, maxMonths: 72, description: 'Up to 6 Years (72 Months)' },
    { category: 'Open Market', minMonths: 12, maxMonths: 72, description: 'Up to 6 Years (72 Months)' },
    { category: 'Govt', minMonths: 12, maxMonths: 72, description: 'Up to 6 Years (72 Months)' },
    { category: 'Army Profile', minMonths: 12, maxMonths: 72, description: 'Up to 6 Years (72 Months)' }
  ],
  foirMultiplier: [
    { category: 'Super Prime', criteria: 'CIBIL 725-775 + 30K+ Sal', slab1Foir: 45, maxFoir: 65, hlFoir: 70, ccObligation: 5, note: 'Base 45%, Max 65%, HL Running Bonus: 70% (+5% bonus)' },
    { category: 'Preferred', criteria: 'CIBIL 725-775 + 30K+ Sal', slab1Foir: 45, maxFoir: 65, hlFoir: 70, ccObligation: 5, note: 'Base 45%, Max 65%, HL Running Bonus: 70% (+5% bonus)' },
    { category: 'Elite', criteria: 'CIBIL 725-775 + 30K+ Sal', slab1Foir: 45, maxFoir: 65, hlFoir: 70, ccObligation: 5, note: 'Base 45%, Max 65%, HL Running Bonus: 70% (+5% bonus)' },
    { category: 'Govt', criteria: 'CIBIL 725-775 + 25K+ Sal', slab1Foir: 45, maxFoir: 65, hlFoir: 70, ccObligation: 5, note: 'Base 45%, Max 65%, HL Running Bonus: 70% (+5% bonus)' },
    { category: 'Army Profile', criteria: 'CIBIL 725+ + 25K+ Sal', slab1Foir: 45, maxFoir: 65, hlFoir: 70, ccObligation: 5, note: 'Base 45%, Max 65%, HL Running Bonus: 70% (+5% bonus)' },
    { category: 'Open Market', criteria: 'CIBIL 750+ + 50K+ Sal', slab1Foir: 45, maxFoir: 55, hlFoir: null, ccObligation: 5, note: 'Base 45%, Max 55% (HL Running Bonus Excluded)' }
  ],
  // ROI (owner 2026-11-25). Excel: "CIBIL based and loan amount based basis pricing".
  // 1) Special rules from the Excel notes (applied first, Super Prime / Preferred / Elite / Govt):
  iciciRoiNotes: { minSalary: 75000, minLoan: 2000000, roiCibil775: 9.99, roiCibil750: 10.30 },
  // 2) Everyone else: CIBIL × loan amount, inside the Excel ranges (main 9.99%–12%, Open Market 11%–12.80%).
  //    CIBIL -1 (new to credit) uses the 725 – 749 row.
  iciciRoiGrid: {
    // Salary condition of the Excel ROI table (NOT the minimum salary): main table from ₹30K, Open Market from ₹50K.
    // Salary below ₹30K (Govt / Army ₹25K–₹30K) → mainBelow table (owner 2026-11-25; rough values = main + 0.50%).
    mainMinSalary: 30000,
    openMarketMinSalary: 50000,
    main: [
      { scoreBand: '775+', lt5L: 11.25, l5To10L: 10.75, l10To20L: 10.50, gte20L: 10.25 },
      { scoreBand: '750 - 774', lt5L: 11.50, l5To10L: 11.00, l10To20L: 10.75, gte20L: 10.50 },
      { scoreBand: '725 - 749', lt5L: 12.00, l5To10L: 11.75, l10To20L: 11.50, gte20L: 11.25 }
    ],
    mainBelow: [ // not in Excel: main table + 0.50% (owner 2026-11-25: rough values are fine)
      { scoreBand: '775+', lt5L: 11.75, l5To10L: 11.25, l10To20L: 11.00, gte20L: 10.75 },
      { scoreBand: '750 - 774', lt5L: 12.00, l5To10L: 11.50, l10To20L: 11.25, gte20L: 11.00 },
      { scoreBand: '725 - 749', lt5L: 12.50, l5To10L: 12.25, l10To20L: 12.00, gte20L: 11.75 }
    ],
    openMarket: [
      { scoreBand: '775+', lt5L: 11.80, l5To10L: 11.40, l10To15L: 11.00 },
      { scoreBand: '750 - 774', lt5L: 12.80, l5To10L: 12.40, l10To15L: 12.00 }
    ]
  },

  demographics: {
    minCibilOpenMarket: 750, // Excel: Open Market needs CIBIL 750+
    incentivePercent: 50, // % of incentive counted as income — owner's sheet 2026-12-02
    incentiveBasis: 'average', // average of the last 3 months — owner's sheet 2026-12-02
    pfDeductionRequired: true, // salary without PF deduction → rejected — owner's sheet 2026-12-02
    // Unlisted company (not in this bank's company list) — AKSHAY BOHRA sheet, owner 2026-11-26.
    unlistedAllowed: true, unlistedRoiPremium: 2, // ROI = Cat D rate + 2%
    unlistedMinSalary: 50000, unlistedMaxLoan: 1000000,
    minAge: 21,
    maxAge: 60,
    maxAgePensioner: 65,
    retirementSalaried: 60,
    retirementGovt: 60,
    minSalary: 25000,
    minSalaryGovt: 25000,
    minSalaryPvt: 30000,
    minSalaryOpenMarket: 75000,
    minExperienceTotal: 12,
    minExperienceCurrent: 12,
    minCibilScore: 725,
    ccObligationPercent: 5,
    allowNtc: true,
    rajasthanMinLoan: 610000,
    allowPlBt: true,
    plBtAllowedCount: 3,
    allowCcBt: false,
    ccBtAllowedCount: 0,
    totalBtCaseCap: 3
  }
};
