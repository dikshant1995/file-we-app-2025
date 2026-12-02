// Exact Master Policy Configuration for AXIS FINANCE LTD from Excel (Sheet: AXIS FINANCE)
export const AXIS_FINANCE_EXCEL_POLICY = {
  // Section 2: ROI (Excel gives 5L–25L only; the same rate is used for every amount — assumed, owner 2026-11-25)
  interestRates: [
    { category: 'Super A', roi5Lto25L: 13.50, minRoi: 13.50, maxRoi: 16.00, defaultRoi: 13.50, btRoi: 18.00, notes: 'ROI will change as per band score and program. CC BT / App BT: 18%' },
    { category: 'A', roi5Lto25L: 14.50, minRoi: 14.50, maxRoi: 16.50, defaultRoi: 14.50, btRoi: 18.00, notes: 'CC BT and App Loan BT ROI 18% applicable' },
    { category: 'B', roi5Lto25L: 15.00, minRoi: 15.00, maxRoi: 17.00, defaultRoi: 15.00, btRoi: 18.00 },
    { category: 'C', roi5Lto25L: 16.00, minRoi: 16.00, maxRoi: 18.00, defaultRoi: 16.00, btRoi: 18.00 },
    { category: 'D', roi5Lto25L: 16.00, minRoi: 16.00, maxRoi: 18.00, defaultRoi: 16.00, btRoi: 18.00 },
    { category: 'Govt', roi5Lto25L: 13.50, minRoi: 13.50, maxRoi: 16.00, defaultRoi: 13.50, btRoi: 18.00 }
  ],

  // Section 5: MINIMUM LOAN AMOUNT AND MAX LOAN AMOUNT (Excel Rows 44-51)
  loanCapping: [
    { tier: 'Super A', minLoan: 100000, maxLoan: 5000000, minSalary: 30000 },
    { tier: 'A', minLoan: 100000, maxLoan: 5000000, minSalary: 30000 },
    { tier: 'B', minLoan: 100000, maxLoan: 2500000, minSalary: 30000 },
    { tier: 'C', minLoan: 100000, maxLoan: 2000000, minSalary: 30000 },
    { tier: 'D', minLoan: 100000, maxLoan: 1000000, minSalary: 30000 },
    { tier: 'Govt', minLoan: 100000, maxLoan: 5000000, minSalary: 30000 }
  ],

  // Section 4: TENURE AND REPAYMENT WINDOWS (Excel Rows 34-41)
  tenureRules: [
    { category: 'Super A', minMonths: 12, maxMonths: 84, description: 'Up to 7 Years (84 Months)' },
    { category: 'A', minMonths: 12, maxMonths: 72, description: 'Up to 6 Years (72 Months)' },
    { category: 'B', minMonths: 12, maxMonths: 72, description: 'Up to 6 Years (72 Months)' },
    { category: 'C', minMonths: 12, maxMonths: 60, description: 'Up to 5 Years (60 Months)' },
    { category: 'D', minMonths: 12, maxMonths: 60, description: 'Up to 5 Years (60 Months)' },
    { category: 'Govt', minMonths: 12, maxMonths: 84, description: 'Up to 7 Years (84 Months)' }
  ],

  // Section 3 (owner 2026-11-25): FOIR by company category (foirMultiplier.maxFoir);
  // multiplier by net monthly salary only (salaryMultiplierSlabs). Cat D: FOIR only, no multiplier.
  salaryMultiplierSlabs: [
    { minSalary: 0, maxSalary: 49999, multiplier: 24, label: '< ₹50K' },
    { minSalary: 50000, maxSalary: 74999, multiplier: 26, label: '₹50K – ₹75K' },
    { minSalary: 75000, maxSalary: 99999, multiplier: 28, label: '₹75K – ₹1L' },
    { minSalary: 100000, maxSalary: null, multiplier: 30, label: '₹1L and above' }
  ],

  foirMultiplier: [
    { category: 'Super A', maxFoir: 70 },
    { category: 'A', maxFoir: 70 },
    { category: 'B', maxFoir: 65 },
    { category: 'C', maxFoir: 60 },
    { category: 'D', maxFoir: 50, noMultiplier: true },
    { category: 'Govt', maxFoir: 70 }
  ],

  // Section 1: DEMOGRAPHIC AND AGE ELIGIBILITY CRITERIA
  demographics: {
    incentivePercent: 100, // % of incentive counted as income — owner's sheet 2026-12-02
    incentiveBasis: 'average', // average of the last 3 months — owner's sheet 2026-12-02
    pfDeductionRequired: false, // works without PF deduction — owner's sheet 2026-12-02
    // Unlisted company (not in this bank's company list) — AKSHAY BOHRA sheet, owner 2026-11-26.
    unlistedAllowed: false,
    minAge: 21,
    maxAge: 60,
    retirementSalaried: 60,
    retirementGovt: 60,
    minSalary: 30000, // Excel urban 30K / rural 25K → owner 2026-11-25: flat ₹30,000
    minExperienceTotal: 6,
    minExperienceCurrent: 6,
    minLoanAmount: 100000,
    minTenureMonths: 12,
    minCibilScore: 0,
    ccObligationPercent: 5,
    allowCcBt: true,
    ccBtAllowedCount: 7,
    btRoi: 18.00,
    goldLoanObligationPercent: 1,
    goldLoanObligationText: 'GOLD LOAN OBLIGATION 1% COUNT',
    kccExemptionLimit: 1500000,
    kccObligationText: 'KCC OBLIGATION UPTO 15LAC = 0 OBLIGATE',
    allowPlBt: true,
    plBtAllowedCount: 7,
    totalBtCaseCap: 7
  }
};
