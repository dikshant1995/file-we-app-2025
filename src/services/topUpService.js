/**
 * Top-Up Loan Calculation Service
 * 
 * Logic:
 * In top-up, customer provides existing running loan details (bank, running outstanding/POS, monthly EMI).
 * Multiple running loans from dashboard banks can be evaluated.
 * Total Top-Up Amount = Maximum Eligible Bank Capacity (E) - Current Running Loan Balance (L).
 * Example: If customer is eligible for ₹20 Lakhs and currently ₹5 Lakhs is running, Top-Up is ₹15 Lakhs.
 * ONLY the bank results matching the user's running loan(s) are returned. Absolutely NO other banks.
 */

import { calculateLoanEligibility } from './realLoanService.js';
import { canonicalLenderId } from './policyStore.js';
import { emiFor } from '../banks/shared/policyHelpers.js';


export const calculateTopUpEligibility = async (userData) => {

  // 1. Gather all running loans for top-up
  let loans = [];
  if (Array.isArray(userData.topUpLoans) && userData.topUpLoans.length > 0) {
    loans = userData.topUpLoans;
  } else if (userData.topUpBank || userData._metadata?.topUpBank) {
    loans = [{
      bank: userData.topUpBank || userData._metadata?.topUpBank,
      runningAmount: parseFloat(userData.topUpRunningAmount || userData._metadata?.topUpRunningAmount || 0),
      runningEMI: parseFloat(userData.topUpRunningEMI || userData._metadata?.topUpRunningEMI || 0),
      tenurePassed: userData.topUpTenurePassed || '6_to_12m'
    }];
  }

  // Filter out any entries where bank is empty
  const validLoans = loans.filter(l => l && String(l.bank || '').trim() !== '');

  if (validLoans.length === 0) {
    return [];
  }

  const topUpResults = [];

  // 2. Evaluate top-up for each bank the user specified
  for (const loan of validLoans) {
    const rawBankName = String(loan.bank || '').trim();
    const runningLoanOutstanding = parseFloat(loan.runningAmount || 0);
    const runningLoanEMI = parseFloat(loan.runningEMI || 0);
    // Banks give a top-up only after 6–12 EMIs are paid (same rule as the same-bank top-up in realLoanService).
    const tooEarly = loan.tenurePassed === 'below_6m';

    // Other running top-up loans (at other banks) AND every other loan / credit card the customer entered stay as
    // obligations — only the loan being topped up is closed (audit 2026-11-26: card dues and other EMIs were dropped).
    const outsideLoans = validLoans.filter(l => l !== loan);
    // The form sends one loan list: the loans being topped up are in it too (same id) — keep only the others here.
    const topUpIds = new Set(validLoans.map(l => l.id).filter(id => id !== undefined && id !== null));
    const otherObligationLoans = (userData.existingLoans || [])
      .filter(l => !topUpIds.has(l.id))
      .map((l, idx) => ({ ...l, id: l.id || `other_${idx}` }));
    const allOtherLoans = [
      ...otherObligationLoans,
      ...outsideLoans.map((l, idx) => ({
        id: `outside_${idx}`,
        lender: l.bank,
        monthlyEMI: parseFloat(l.runningEMI) || 0,
        outstandingAmount: parseFloat(l.runningAmount) || 0
      }))
    ];
    // No loans listed but an EMI total given → keep that total as one obligation.
    const otherEMI = (userData.existingLoans || []).length ? 0 : Math.max(0, parseFloat(userData.existingEMI) || 0);
    if (otherEMI > 0) allOtherLoans.push({ id: 'form_emi', monthlyEMI: otherEMI });
    const outsideLoansEMI = allOtherLoans.reduce((sum, l) => sum + (parseFloat(l.monthlyEMI ?? l.emi) || 0), 0);
    const cards = (userData.creditCards || []).map(c => ({ ...c, isBT: false }));

    const calcUserData = {
      ...userData,
      productMode: 'topup',
      hasExistingLoans: allOtherLoans.length > 0 || otherEMI > 0,
      existingEMI: outsideLoansEMI,
      existingLoans: allOtherLoans,
      hasCreditCards: cards.length > 0,
      creditCards: cards,
      wantsBT: false,
      isBTMode: false,
      loansForBT: [],
      selectedLoansForBT: []
    };

    // Run the institutional bank calculation
    const allResults = await calculateLoanEligibility(calcUserData);

    // Match strictly to this bank
    const lenderId = canonicalLenderId(rawBankName);
    const match = allResults.find(b => b.bankId === lenderId);

    if (!match) {
      continue;
    }

    if (tooEarly) {
      topUpResults.push({
        ...match,
        isTopUp: true,
        productType: 'Top-Up Loan',
        eligible: false,
        totalCapacity: 0,
        runningLoanOutstanding,
        runningLoanEMI,
        loanAmount: 0,
        monthlyEMI: 0,
        reason: `Less than 6 EMIs paid on your ${match.bankName} loan — ${match.bankName} gives a top-up only after 6–12 EMIs.`
      });
      continue;
    }

    if (!match.eligible) {
      topUpResults.push({
        ...match,
        isTopUp: true,
        productType: 'Top-Up Loan',
        eligible: false,
        totalCapacity: 0,
        runningLoanOutstanding,
        runningLoanEMI,
        loanAmount: 0,
        reason: match.reason || 'Underwriting criteria mismatch for top-up'
      });
      continue;
    }

    // Top-Up Amount = Bank Capacity (E) - Running Loan Balance (L)
    const totalEligibleCapacity = Math.round(match.maxEligibleLoan || 0);
    const netTopUpAmount = Math.max(0, totalEligibleCapacity - runningLoanOutstanding);
    const isTopUpEligible = netTopUpAmount > 0;

    const rate = match.interestRate;
    const tenureMonths = match.loanTenureMonths;
    const topUpEMI = isTopUpEligible ? emiFor(netTopUpAmount, rate, tenureMonths) : 0;


    topUpResults.push({
      ...match,
      isTopUp: true,
      eligible: isTopUpEligible,
      productType: 'Top-Up Loan',
      totalCapacity: totalEligibleCapacity,
      runningLoanOutstanding,
      runningLoanEMI,
      loanAmount: netTopUpAmount,
      monthlyEMI: topUpEMI,
      interestRate: rate,
      reason: isTopUpEligible
        ? null
        : `Current running loan balance (₹${runningLoanOutstanding.toLocaleString('en-IN')}) equals or exceeds your total bank capacity ceiling (₹${totalEligibleCapacity.toLocaleString('en-IN')}) with ${match.bankName}.`
    });
  }
  return topUpResults;
};
