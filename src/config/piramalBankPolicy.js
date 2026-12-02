// Exact Master Policy Configuration for PIRAMAL FINANCE from Excel (BANKS POLICYS.xlsx - Sheet: PIRAMAL)
export const PIRAMAL_BANK_EXCEL_POLICY = {
  // Category ROI rows are not used: ROI comes from cibilVentileBands[].roi (owner 2026-11-26).
  interestRates: [
    { category: 'Super A', minRoi: 11.99, maxRoi: 28.00, defaultRoi: 11.99, note: 'AS PER VENTILE SCORE' },
    { category: 'A', minRoi: 11.99, maxRoi: 28.00, defaultRoi: 11.99, note: 'AS PER VENTILE SCORE' },
    { category: 'B', minRoi: 11.99, maxRoi: 28.00, defaultRoi: 12.99, note: 'AS PER VENTILE SCORE' },
    { category: 'C', minRoi: 11.99, maxRoi: 28.00, defaultRoi: 13.99, note: 'AS PER VENTILE SCORE' },
    { category: 'D', minRoi: 11.99, maxRoi: 28.00, defaultRoi: 14.99, note: 'AS PER VENTILE SCORE' },
    { category: 'Govt', minRoi: 11.99, maxRoi: 28.00, defaultRoi: 11.99, note: 'AS PER VENTILE SCORE' }
  ],
  loanCapping: [
    { tier: 'Super A', minLoan: 100000, maxLoan: 5000000, minSalary: 22000 },
    { tier: 'A', minLoan: 100000, maxLoan: 5000000, minSalary: 22000 },
    { tier: 'B', minLoan: 100000, maxLoan: 4000000, minSalary: 22000, condition: 'Excel: case to case (assumed)' },
    { tier: 'C', minLoan: 100000, maxLoan: 3000000, minSalary: 22000, condition: 'Excel: case to case (assumed)' },
    { tier: 'D', minLoan: 100000, maxLoan: 2000000, minSalary: 22000, condition: 'Excel: case to case (assumed)' },
    { tier: 'Govt', minLoan: 100000, maxLoan: 3000000, minSalary: 22000 }
  ],
  tenureRules: [
    { category: 'Super A', minMonths: 12, maxMonths: 72, maxMonthsOd: 84, maxMonthsHighIncomeOd: 96, description: '12 to 72M | OD: 84M | OD + >1L Salary: 96M' },
    { category: 'A', minMonths: 12, maxMonths: 72, maxMonthsOd: 84, maxMonthsHighIncomeOd: 96, description: '12 to 72M | OD: 84M | OD + >1L Salary: 96M' },
    { category: 'B', minMonths: 12, maxMonths: 72, maxMonthsOd: 84, maxMonthsHighIncomeOd: 84, description: '12 to 72M | OD: 84M' },
    { category: 'C', minMonths: 12, maxMonths: 72, maxMonthsOd: 84, maxMonthsHighIncomeOd: 84, description: '12 to 72M | OD: 84M' },
    { category: 'D', minMonths: 12, maxMonths: 72, maxMonthsOd: 84, maxMonthsHighIncomeOd: 84, description: '12 to 72M | OD: 84M' },
    { category: 'Govt', minMonths: 12, maxMonths: 72, maxMonthsOd: 84, maxMonthsHighIncomeOd: 84, description: '12 to 72M | OD: 84M' }
  ],
  foirMultiplier: [
    { category: 'Super A', slab1Foir: 50, slab2Foir: 65, maxFoir: 70, multiplier: 30, ccObligation: 5 },
    { category: 'A', slab1Foir: 50, slab2Foir: 65, maxFoir: 70, multiplier: 24, ccObligation: 5 },
    { category: 'B', slab1Foir: 45, slab2Foir: 55, maxFoir: 65, multiplier: 22, ccObligation: 5 },
    { category: 'C', slab1Foir: 40, slab2Foir: 50, maxFoir: 60, multiplier: 18, ccObligation: 5 },
    { category: 'D', slab1Foir: 40, slab2Foir: 50, maxFoir: 55, multiplier: 15, ccObligation: 5 },
    { category: 'Govt', slab1Foir: 50, slab2Foir: 65, maxFoir: 70, multiplier: 24, ccObligation: 5 }
  ],
  // Ventile bands (CIBIL → ventile mapping assumed). ROI by ventile, same for every category (Excel: 11.99%–28% 'as per ventile score';
  // band rates assumed, owner 2026-11-26). FOIR Low / Medium / High = salary < ₹35K / ₹35K–₹40K / ≥ ₹40K (assumed).
  cibilVentileBands: [
    { cibilRange: 'NTC (no CIBIL)', ventileBand: 'NTC', roi: 21.99, lowFoir: 40, medFoir: 50, highFoir: 50, eliteMult: 7.5, catBCMult: 6, govtHighNmiMult: 5, govtLowNmiMult: 5, btGovtHighNmiMult: 5, othersMult: 5 },
    { cibilRange: '< 700', ventileBand: 'V4-V5', roi: 21.99, minCibil: 0, maxCibil: 699, lowFoir: 40, medFoir: 50, highFoir: 55, eliteMult: 7.5, catBCMult: 6, govtHighNmiMult: 5, govtLowNmiMult: 5, btGovtHighNmiMult: 5, othersMult: 5 },
    { cibilRange: '700 – 729', ventileBand: 'V6-V7', roi: 18.99, minCibil: 700, maxCibil: 729, lowFoir: 40, medFoir: 55, highFoir: 60, eliteMult: 9, catBCMult: 7.5, govtHighNmiMult: 6, govtLowNmiMult: 6, btGovtHighNmiMult: 7, othersMult: 6 },
    { cibilRange: '730 – 749', ventileBand: 'V8-V9', roi: 15.99, minCibil: 730, maxCibil: 749, lowFoir: 50, medFoir: 65, highFoir: 70, eliteMult: 15, catBCMult: 10, govtHighNmiMult: 8, govtLowNmiMult: 8, btGovtHighNmiMult: 10, othersMult: 8 },
    { cibilRange: '750 – 774', ventileBand: 'V10-V12', roi: 13.99, minCibil: 750, maxCibil: 774, lowFoir: 50, medFoir: 65, highFoir: 70, eliteMult: 24, catBCMult: 15, govtHighNmiMult: 15, govtLowNmiMult: 12, btGovtHighNmiMult: 18, othersMult: 12 },
    { cibilRange: '775 – 800+', ventileBand: 'V13-V20', roi: 11.99, minCibil: 775, maxCibil: 900, lowFoir: 50, medFoir: 65, highFoir: 70, eliteMult: 30, catBCMult: 22, govtHighNmiMult: 20, govtLowNmiMult: 15, btGovtHighNmiMult: 24, othersMult: 18 }
  ],
  demographics: {
    incentivePercent: 100, // % of incentive counted as income — owner's sheet 2026-12-02
    incentiveBasis: 'average', // average of the last 3 months — owner's sheet 2026-12-02
    pfDeductionRequired: true, // salary without PF deduction → rejected — owner 2026-12-02
    // Unlisted company (not in this bank's company list) — AKSHAY BOHRA sheet, owner 2026-11-26.
    unlistedAllowed: true, unlistedRoiPremium: 2, // ROI = Cat D rate + 2%
    unlistedMaxLoan: 1500000,
    minAge: 21,
    maxAge: 63,
    retirementSalaried: 60,
    retirementGovt: 63,
    minSalary: 22000,
    pfMandatory: true,
    minExperienceTotal: 12,
    minExperienceCurrent: 12,
    minCibilScore: 0,
    ccObligationPercent: 5,
    allowCcBt: true,
    maxPlBtAllowed: 1,
    ccBtAllowedCount: 2,
    requirePlBtWithCcBt: true,
    btPolicyDescription: '2 CC BT ALLOW WITH 1 PL BT (1 PL BT + 2 CC BT Allowed)',
    allowPlBt: true,
    plBtAllowedCount: 3,
    totalBtCaseCap: 3
  }
};
