/**
 * Offline eligibility check: runs every lender against its built-in dashboard policy
 * for a few sample customers. No browser, no Firestore.
 *
 *   node scripts/check-eligibility.mjs            # all lenders, all profiles
 *   node scripts/check-eligibility.mjs kotak      # one lender
 *   node scripts/check-eligibility.mjs kotak --json
 */
import { LENDERS, getDefaultPolicy } from '../src/services/policyStore.js';
import { evaluateLender, standardRules, buildProfile } from '../src/services/realLoanService.js';
import { LENDER_RULES } from '../src/banks/index.js';
import { sanitizePolicyData } from '../src/config/dashboardPolicyShape.js';

export const PROFILES = {
  'A 60k':        { basicSalary: 60000, age: 30, category: 'A', cibilScore: 760, state: 'Maharashtra', city: 'Mumbai', workExperience: 'above_24m' },
  'A 60k+HL':     { basicSalary: 60000, age: 30, category: 'A', cibilScore: 760, state: 'Maharashtra', city: 'Mumbai', workExperience: 'above_24m', existingLoanTypes: ['Home Loan'], existingEMI: 15000 },
  'B 40k emi8k':  { basicSalary: 40000, age: 35, category: 'B', cibilScore: 740, state: 'Rajasthan', city: 'Jaipur', workExperience: 'above_24m', existingEMI: 8000 },
  'C 35k':        { basicSalary: 35000, age: 28, category: 'C', cibilScore: 720, state: 'Uttar Pradesh', city: 'Kanpur', workExperience: 'above_24m' },
  'D 50k':        { basicSalary: 50000, age: 40, category: 'D', cibilScore: 760, state: 'Delhi NCR', city: 'New Delhi', workExperience: 'above_24m' },
  'SuperA 150k':  { basicSalary: 150000, age: 38, category: 'Super A', cibilScore: 790, state: 'Karnataka', city: 'Bengaluru', workExperience: 'above_24m', averageIncentive: 20000 },
  'Govt 45k':     { basicSalary: 45000, age: 50, employmentType: 'government', cibilScore: 750, state: 'Gujarat', city: 'Ahmedabad', workExperience: 'above_24m' },
  'A 30k NTC':    { basicSalary: 30000, age: 24, category: 'A', cibilScore: -1, state: 'Maharashtra', city: 'Pune', workExperience: '3m_to_24m' },
  'A 80k BT':     { basicSalary: 80000, age: 33, category: 'A', cibilScore: 770, state: 'Telangana', city: 'Hyderabad', workExperience: 'above_24m', existingEMI: 20000,
                    wantsBT: true, loansForBT: [{ id: 'l1', type: 'Personal Loan', lender: 'Bajaj Finance', monthlyEMI: 12000, outstandingAmount: 400000 }],
                    existingLoans: [{ id: 'l1', type: 'Personal Loan', monthlyEMI: 12000 }, { id: 'l2', type: 'Car Loan', monthlyEMI: 8000 }] }
};

export const runLender = (id, userData, ctxExtra = {}) => {
  const lender = LENDERS.find(l => l.id === id);
  const profile = buildProfile(userData);
  const ctx = {
    ...profile, lenderId: id, lenderName: lender.name, policy: sanitizePolicyData(getDefaultPolicy(id)), policySource: 'default',
    category: profile.isGovt ? 'Govt' : (profile.userCategory || 'B'), rawCategory: profile.isGovt ? 'Govt' : profile.userCategory,
    ...ctxExtra
  };
  return evaluateLender({ ...standardRules, ...(LENDER_RULES[id] || {}) }, ctx);
};

const L = (n) => (n == null ? '-' : `${(n / 100000).toFixed(2)}L`);
if (process.argv[1] && process.argv[1].endsWith('check-eligibility.mjs')) {
  const only = process.argv[2] && !process.argv[2].startsWith('--') ? [process.argv[2]] : LENDERS.map(l => l.id);
  const asJson = process.argv.includes('--json');
  const out = {};
  for (const id of only) {
    out[id] = {};
    if (!asJson) console.log(`\n=== ${id}${LENDER_RULES[id] ? '' : '  (standard rules only)'}`);
    for (const [pname, p] of Object.entries(PROFILES)) {
      const r = runLender(id, p);
      out[id][pname] = r;
      if (asJson) continue;
      console.log(r.eligible
        ? `  ✓ ${pname.padEnd(12)} max ${L(r.maxEligibleLoan).padStart(7)}  ROI ${String(r.interestRate).padStart(5)}% (${r.appliedRoiSlab})  ${r.loanTenureMonths}m  FOIR ${r.details.foirPercentage} mult ${r.details.multiplier}  EMI ₹${r.monthlyEMI}  [${r.details.limitingFactor}]`
        : `  ✗ ${pname.padEnd(12)} ${r.reason}`);
    }
  }
  if (asJson) console.log(JSON.stringify(out, null, 2));
  process.exit(0);
}
