/**
 * Shape of a bank policy exactly as the admin dashboard (Bank Policies) shows and saves it.
 * Moved unchanged from UnifiedBankPolicyManager.jsx so the eligibility engine uses the
 * very same function and therefore sees exactly what the dashboard shows.
 */
import { BANK_EXCEL_POLICIES } from './bankPolicyRegistry.js';

export const INITIAL_COMPANY_DATABASE = [
  { id: 'c1', name: 'Tata Consultancy Services', category: 'Super A', type: 'MNC / IT Leader', minSalary: 25000 },
  { id: 'c2', name: 'Infosys Limited', category: 'Super A', type: 'MNC / IT Leader', minSalary: 25000 },
  { id: 'c3', name: 'Reliance Industries Limited', category: 'Super A', type: 'Conglomerate', minSalary: 25000 },
  { id: 'c4', name: 'HDFC Bank Limited', category: 'Super A', type: 'Banking & Financial', minSalary: 25000 },
  { id: 'c5', name: 'Wipro Limited', category: 'A', type: 'Listed IT', minSalary: 30000 },
  { id: 'c6', name: 'Larsen & Toubro Limited', category: 'Super A', type: 'Infrastructure', minSalary: 25000 },
  { id: 'c7', name: 'Google India Pvt Ltd', category: 'Super A', type: 'Global Tech MNC', minSalary: 35000 },
  { id: 'c8', name: 'Microsoft India', category: 'Super A', type: 'Global Tech MNC', minSalary: 35000 },
  { id: 'c9', name: 'Amazon Development Centre', category: 'A', type: 'Global E-Commerce', minSalary: 30000 },
  { id: 'c10', name: 'ICICI Bank Limited', category: 'Super A', type: 'Banking & Financial', minSalary: 25000 },
  { id: 'c11', name: 'Central Government Employee', category: 'Govt', type: 'Public Sector / Defense', minSalary: 20000 },
  { id: 'c12', name: 'State Government Employee', category: 'Govt', type: 'State Public Sector', minSalary: 20000 },
  { id: 'c13', name: 'Tech Mahindra Limited', category: 'A', type: 'Listed Tech', minSalary: 30000 },
  { id: 'c14', name: 'HCL Technologies', category: 'A', type: 'Listed IT', minSalary: 30000 },
  { id: 'c15', name: 'Mahindra & Mahindra', category: 'A', type: 'Automobile Conglomerate', minSalary: 30000 },
  { id: 'c16', name: 'Bajaj Finserv Limited', category: 'A', type: 'Non-Banking Financial', minSalary: 30000 },
  { id: 'c17', name: 'Swiggy (Bundl Technologies)', category: 'B', type: 'Unlisted Growth Unicorn', minSalary: 40000 },
  { id: 'c18', name: 'Zomato Limited', category: 'B', type: 'Listed Consumer Tech', minSalary: 35000 },
  { id: 'c19', name: 'Local Private Enterprise', category: 'C', type: 'Unlisted Private Limited', minSalary: 45000 },
  { id: 'c20', name: 'Proprietorship / Small Firm', category: 'C', type: 'SME / Micro Business', minSalary: 50000 }
];

export const DEFAULT_DEMOGRAPHIC_RULES = {
  bachelorMaxLoan: 2000000, // owner 2026-11-26: bachelor (single) max ₹20L in every bank
  minAge: 21,
  maxAge: 60,
  retirementSalaried: 60,
  retirementGovt: 62,
  minSalary: 25000,
  minExperienceTotal: 12,
  minExperienceCurrent: 6,
  minCibilScore: 0, // Bypassed
  ccObligationPercent: 5,
  allowPlBt: true,
  plBtAllowedCount: 999,
  allowCcBt: true,
  ccBtAllowedCount: 999,
  totalBtCaseCap: 999
};

export const DEFAULT_UNIFIED_POLICY = {
  interestRates: [
    { category: 'Super A', roiAbove15L: 10.25, roi10Lto15L: 10.50, roiBelow10L: 11.00, minRoi: 10.25, maxRoi: 11.00, defaultRoi: 10.50, minSalary: 100000 },
    { category: 'A', roiAbove15L: 10.50, roi10Lto15L: 10.75, roiBelow10L: 11.25, minRoi: 10.50, maxRoi: 11.25, defaultRoi: 10.75, minSalary: 50000 },
    { category: 'B', roiAbove15L: 11.00, roi10Lto15L: 11.50, roiBelow10L: 12.00, minRoi: 11.00, maxRoi: 12.00, defaultRoi: 11.50, minSalary: 35000 },
    { category: 'C', roiAbove15L: 12.00, roi10Lto15L: 12.50, roiBelow10L: 13.50, minRoi: 12.00, maxRoi: 13.50, defaultRoi: 12.50, minSalary: 25000 },
    { category: 'Govt', roiAbove15L: 10.35, roi10Lto15L: 10.50, roiBelow10L: 10.75, minRoi: 10.35, maxRoi: 10.75, defaultRoi: 10.50, minSalary: 20000 }
  ],
  loanCapping: [
    { tier: 'Super A', minLoan: 100000, maxLoan: 7500000, minSalary: 100000 },
    { tier: 'A', minLoan: 100000, maxLoan: 5000000, minSalary: 50000 },
    { tier: 'B', minLoan: 100000, maxLoan: 3500000, minSalary: 35000 },
    { tier: 'C', minLoan: 100000, maxLoan: 2000000, minSalary: 25000 },
    { tier: 'Govt', minLoan: 100000, maxLoan: 5000000, minSalary: 20000 }
  ],
  tenureRules: [
    { category: 'Super A', minMonths: 12, maxMonths: 84, description: 'Up to 7 Years' },
    { category: 'A', minMonths: 12, maxMonths: 84, description: 'Up to 7 Years' },
    { category: 'B', minMonths: 12, maxMonths: 72, description: 'Up to 6 Years' },
    { category: 'C', minMonths: 12, maxMonths: 60, description: 'Up to 5 Years' },
    { category: 'Govt', minMonths: 12, maxMonths: 84, description: 'Up to 7 Years' }
  ],
  foirMultiplier: [
    { category: 'Super A', slab1Foir: 55, slab2Foir: 65, maxFoir: 70, multiplier: 28, ccObligation: 5 },
    { category: 'A', slab1Foir: 50, slab2Foir: 60, maxFoir: 65, multiplier: 24, ccObligation: 5 },
    { category: 'B', slab1Foir: 50, slab2Foir: 55, maxFoir: 60, multiplier: 20, ccObligation: 5 },
    { category: 'C', slab1Foir: 45, slab2Foir: 50, maxFoir: 55, multiplier: 18, ccObligation: 5 },
    { category: 'Govt', slab1Foir: 55, slab2Foir: 60, maxFoir: 65, multiplier: 25, ccObligation: 3 }
  ],
  demographics: DEFAULT_DEMOGRAPHIC_RULES,
  companies: INITIAL_COMPANY_DATABASE
};


export const sanitizePolicyData = (raw) => {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_UNIFIED_POLICY };
  return {
    ...DEFAULT_UNIFIED_POLICY,
    ...raw,
    interestRates: Array.isArray(raw.interestRates) && raw.interestRates.length > 0 
      ? raw.interestRates.map(row => ({
          ...row,
          category: String(row.category || row.tier || 'Standard').trim(),
          tier: String(row.tier || row.category || 'Standard').trim(),
          roiAbove15L: row.roiAbove15L ?? row.minRoi ?? 9.99,
          roi10Lto15L: row.roi10Lto15L ?? row.maxRoi ?? 10.35,
          roiBelow10L: row.roiBelow10L ?? row.defaultRoi ?? 10.75,
          minRoi: row.minRoi ?? row.roiAbove15L ?? 9.99,
          maxRoi: row.maxRoi ?? row.roi10Lto15L ?? 10.35,
          defaultRoi: row.defaultRoi ?? row.roiBelow10L ?? 10.75,
          minSalary: row.minSalary ?? 25000
        }))
      : DEFAULT_UNIFIED_POLICY.interestRates,
    loanCapping: Array.isArray(raw.loanCapping) && raw.loanCapping.length > 0 
      ? raw.loanCapping.map(row => ({
          ...row,
          tier: String(row.tier || row.category || 'Standard').trim(),
          category: String(row.category || row.tier || 'Standard').trim(),
          minLoan: row.minLoan ?? 100000,
          maxLoan: row.maxLoan ?? 5000000
        }))
      : DEFAULT_UNIFIED_POLICY.loanCapping,
    tenureRules: Array.isArray(raw.tenureRules) && raw.tenureRules.length > 0 
      ? raw.tenureRules.map(row => ({
          ...row,
          category: String(row.category || row.tier || 'Standard').trim(),
          tier: String(row.tier || row.category || 'Standard').trim(),
          minMonths: row.minMonths ?? 12,
          maxMonths: row.maxMonths ?? 84,
          description: row.description || `Up to ${((row.maxMonths ?? 84) / 12).toFixed(1)} Years`
        }))
      : DEFAULT_UNIFIED_POLICY.tenureRules,
    foirMultiplier: Array.isArray(raw.foirMultiplier) && raw.foirMultiplier.length > 0 
      ? raw.foirMultiplier.map(row => ({
          ...row,
          category: String(row.category || row.tier || 'Standard').trim(),
          tier: String(row.tier || row.category || 'Standard').trim(),
          slab1Foir: row.slab1Foir ?? (row.maxFoir ? Math.max(40, row.maxFoir - 20) : 55),
          slab2Foir: row.slab2Foir ?? (row.maxFoir ? Math.max(50, row.maxFoir - 10) : 65),
          maxFoir: row.maxFoir ?? 75,
          multiplierBelow75k: row.multiplierBelow75k ?? (row.category === 'C' ? 21 : 20),
          multiplier75kTo125k: row.multiplier75kTo125k ?? (row.category === 'C' ? 21 : 25),
          multiplierAbove125k: row.multiplierAbove125k ?? (row.category === 'C' ? 21 : 30),
          multiplier: row.multiplier ?? 30,
          ccObligation: row.ccObligation ?? 5
        }))
      : DEFAULT_UNIFIED_POLICY.foirMultiplier,
    demographics: {
      ...DEFAULT_DEMOGRAPHIC_RULES,
      ...(raw.demographics || {})
    },
    etcCustomerSlabs: Array.isArray(raw.etcCustomerSlabs) && raw.etcCustomerSlabs.length > 0
      ? raw.etcCustomerSlabs
      : (raw.etcCustomerSlabs || [
          { nmiSlab: 'INR 20K - <50K', minIncome: 20000, maxIncome: 49999, foirP1: 60, multP1: 18, capP1: 5.0, foirP0: 50, multP0: 11, capP0: 5.0 },
          { nmiSlab: 'INR 50K - <75K', minIncome: 50000, maxIncome: 74999, foirP1: 65, multP1: 20, capP1: 15.0, foirP0: 60, multP0: 15, capP0: 7.5 },
          { nmiSlab: 'INR 75K - <100K', minIncome: 75000, maxIncome: 99999, foirP1: 70, multP1: 22, capP1: 15.0, foirP0: 65, multP0: 18, capP0: 10.0 },
          { nmiSlab: '>= INR 100K', minIncome: 100000, maxIncome: Infinity, foirP1: 75, multP1: 24, capP1: 15.0, foirP0: 70, multP0: 20, capP0: 10.0 }
        ]),
    salaryFoirSlabs: Array.isArray(raw.salaryFoirSlabs) && raw.salaryFoirSlabs.length > 0
      ? raw.salaryFoirSlabs
      : (raw.salaryFoirSlabs || [
          { salarySlab: '15K - 20K', minSalary: 15000, maxSalary: 20000, baseFoir: 40, aaBonusFoir: 5, maxFoir: 45, ccObligation: 5 },
          { salarySlab: '20K - 30K', minSalary: 20001, maxSalary: 30000, baseFoir: 50, aaBonusFoir: 5, maxFoir: 55, ccObligation: 5 },
          { salarySlab: '30K - 40K', minSalary: 30001, maxSalary: 40000, baseFoir: 60, aaBonusFoir: 5, maxFoir: 65, ccObligation: 5 },
          { salarySlab: '> 40K', minSalary: 40001, maxSalary: Infinity, baseFoir: 65, aaBonusFoir: 5, maxFoir: 70, ccObligation: 5 }
        ]),
    salaryMultiplierSlabs: Array.isArray(raw.salaryMultiplierSlabs) && raw.salaryMultiplierSlabs.length > 0
      ? raw.salaryMultiplierSlabs
      : (raw.salaryMultiplierSlabs || [
          { label: '< 50K (30K - <50K)', minSalary: 30000, maxSalary: 49999, foir: 70, multiplier: 24, ccObligation: 5 },
          { label: '50K TO 75K', minSalary: 50000, maxSalary: 74999, foir: 70, multiplier: 26, ccObligation: 5 },
          { label: '75K TO 1 LAC', minSalary: 75000, maxSalary: 99999, foir: 65, multiplier: 28, ccObligation: 5 },
          { label: '1 LAC ABOVE', minSalary: 100000, maxSalary: Infinity, foir: 60, multiplier: 30, ccObligation: 5 }
        ]),
    companies: Array.isArray(raw.companies) && raw.companies.length > 0 
      ? raw.companies 
      : DEFAULT_UNIFIED_POLICY.companies,
    // Finnable Specific Editable Policy Objects
    finnableOverview: raw.finnableOverview || {
      minLoanAmount: 50000, maxLoanAmount: 1500000, minRoi: 22.0, maxRoi: 36.0,
      minPf: 2.0, maxPf: 6.0, minTenureMonths: 12, maxTenureMonths: 60, minAge: 21,
      maxAgeLogin: 55, maxAgeMaturity: 60, ccObligationPercent: 5, goldLoanObligationPercent: 5,
      kccObligationPercent: 5, minSalaryTier1: 20000, minSalaryTier2: 15000, minWorkExperienceMonths: 6
    },
    finnableRiskMatrix: raw.finnableRiskMatrix || {
      cibil700Plus: { minLoanAmount: 50000, maxLoanAmount: 1500000, minTenureMonths: 6, maxTenureMonths: 60, minAge: 21, maxAgeLogin: 55, maxAgeMaturity: 60, minSalaryTier1: 20000, minSalaryTier2: 15000, form16Threshold: 500000 },
      ntcMinusOne: { finnableScoreMin: 600, minLoanAmount: 50000, maxLoanAmount: 400000, minTenureMonths: 6, maxTenureMonths: 36, minAge: 21, maxAgeLogin: 55, maxAgeMaturity: 60, minSalaryTier1: 20000, minSalaryTier2: 15000, form16Threshold: 500000 }
    },
    finnableTenureMatrix: raw.finnableTenureMatrix || [
      { segment: 'CIBIL Score 700+', minTenure: 6, maxTenure: 60, notes: 'Standard maximum tenure window' },
      { segment: 'NTC (-1 or below 700)', minTenure: 6, maxTenure: 36, notes: 'Capped to 36 Months for new-to-credit' }
    ],
    finnableEmploymentRules: raw.finnableEmploymentRules || [
      { companyType: 'Pvt Ltd / Public Ltd / LLP', pfStatus: 'With PF', salaryRequirement: '3 salary credits from 2 different companies allowed (PF must be validated for both companies)', restrictions: 'No Zone restriction' },
      { companyType: 'Pvt Ltd / Public Ltd / LLP', pfStatus: 'Without PF', salaryRequirement: '3 salary credits from the same company mandatory', restrictions: 'No Zone restriction' },
      { companyType: 'Sole Proprietorship / Partnership / HUF', pfStatus: 'With PF', salaryRequirement: '3 salary credits from the same company mandatory', restrictions: 'Sole Proprietorship allowed in West and South zones only' },
      { companyType: 'Sole Proprietorship / Partnership', pfStatus: 'Without PF', salaryRequirement: '6 salary credits from the same company mandatory', restrictions: 'Sole Proprietorship allowed in West and South zones only' },
      { companyType: 'Schools, Colleges, Hospital, NGO', pfStatus: 'With PF', salaryRequirement: 'Standard 3 salary credits', restrictions: 'Allowed with PF deduction' }
    ],
    finnableNegativeProfiles: raw.finnableNegativeProfiles || [
      'Army', 'Bar Manager', 'Bishop', 'Border Security Force', 'Court Assistant', 'CRPF', 
      'Delivery Boy', 'Delivery Executive', 'Delivery Partner', 'Diamond Cutter', 'Fitness Coach', 
      'Fitness Manager', 'Fitness Trainee', 'Freelancer', 'Granthi', 'Gurudwara Manager', 'Gym Owner', 
      'Gym Trainer', 'Helper', 'Imam', 'Indian Navy', 'Jeweler', 'Jewelry Consultant', 'Labor', 
      'Lawyer', 'Lineman', 'Majdoor', 'Media', 'Missionary', 'Mufti', 'OWN BUSINESS', 'OWNER', 
      'Pandit', 'Pastor', 'Police', 'Political Parties', 'Porter', 'Priest', 'PROPRIETOR', 
      'Purohit', 'Self Employed', 'Trackman', 'Security Guard', 'Safai KaramChari', 'PEON & other 4th grade designations'
    ],
    finnableTier1Cities: raw.finnableTier1Cities || [
      'Delhi/NCR: Delhi, Delhi NCR, East Delhi, Gautam Buddh Nagar, Gurugram, New Delhi, Noida',
      'Mumbai Region: Dombivli, Kalyan, Karjat, Mira Bhayandar, Mumbai, Navi Mumbai, Panvel',
      'South/Others: Bangalore, Bangalore Rural, Bengaluru, Chennai, Hyderabad, Secunderabad'
    ],
    finnableNegativeIndustries: raw.finnableNegativeIndustries || [
      'Bars, Event management company, SPA & Saloon (except listed ones), Media Industry (except Digital marketing)'
    ],
    // ABFL Specific Editable Policy Objects
    abflTenureRules: raw.abflTenureRules || [
      { categorisation: 'EMERGING / ELITE', tenureRange: '<= 60 Months', eligibilityFormula: 'Actual Tenure minus 12 Months', minTenure: 12, maxTenureTL: 84, maxTenureOD: 96 },
      { categorisation: 'ELITE', tenureRange: '61 - 72 Months', eligibilityFormula: 'Policy eligibility rules apply', minTenure: 12, maxTenureTL: 84, maxTenureOD: 96 },
      { categorisation: 'ELITE', tenureRange: '73 - 84 Months', eligibilityFormula: '84 Months applied is eligible for 72 Months', minTenure: 12, maxTenureTL: 84, maxTenureOD: 96 }
    ],
    abflDemographics: raw.abflDemographics || {
      minAge: 21, maxAge: 60, retirementAge: 60, minSalaryTier1: 40000, minSalaryTier2: 35000,
      minSalaryTier3: 25000, minSalaryTier4: 20000, minWorkExperienceMonths: 12, ccObligationPercent: 5,
      ccBtAllowedCount: 5, maxCcBtSalaryMultiplier: 6, minLoanAmount: 100000
    },
    enhancedMaxLoanRule: raw.enhancedMaxLoanRule || {
      maxAmount: 6500000, minIncome: 250000, minCibil: 755
    },
    // SMFG Specific Editable FOIR & Multipliers Slabs
    salaryBandsFoirAndMultiplier: Array.isArray(raw.salaryBandsFoirAndMultiplier) && raw.salaryBandsFoirAndMultiplier.length > 0
      ? raw.salaryBandsFoirAndMultiplier
      : BANK_EXCEL_POLICIES['smfg']?.salaryBandsFoirAndMultiplier,
    // IDFC Specific Editable Tables 1 to 6
    idfcFoirMatrix: Array.isArray(raw.idfcFoirMatrix) && raw.idfcFoirMatrix.length > 0 ? raw.idfcFoirMatrix : BANK_EXCEL_POLICIES['idfc']?.idfcFoirMatrix,
    idfcMultiplierMatrix: Array.isArray(raw.idfcMultiplierMatrix) && raw.idfcMultiplierMatrix.length > 0 ? raw.idfcMultiplierMatrix : BANK_EXCEL_POLICIES['idfc']?.idfcMultiplierMatrix,
    idfcBaseRoiMatrix: Array.isArray(raw.idfcBaseRoiMatrix) && raw.idfcBaseRoiMatrix.length > 0 ? raw.idfcBaseRoiMatrix : BANK_EXCEL_POLICIES['idfc']?.idfcBaseRoiMatrix,
    idfcNonBtCatCdRoiMatrix: Array.isArray(raw.idfcNonBtCatCdRoiMatrix) && raw.idfcNonBtCatCdRoiMatrix.length > 0 ? raw.idfcNonBtCatCdRoiMatrix : BANK_EXCEL_POLICIES['idfc']?.idfcNonBtCatCdRoiMatrix,
    idfcNonBtCatAceRoiMatrix: Array.isArray(raw.idfcNonBtCatAceRoiMatrix) && raw.idfcNonBtCatAceRoiMatrix.length > 0 ? raw.idfcNonBtCatAceRoiMatrix : BANK_EXCEL_POLICIES['idfc']?.idfcNonBtCatAceRoiMatrix,
    idfcBtMinRoiMatrix: Array.isArray(raw.idfcBtMinRoiMatrix) && raw.idfcBtMinRoiMatrix.length > 0 ? raw.idfcBtMinRoiMatrix : BANK_EXCEL_POLICIES['idfc']?.idfcBtMinRoiMatrix
  };
};
