/**
 * Overdraft (OD) Limit Calculation Service
 * 
 * Logic:
 * Standard eligibility calculation engine, filtered strictly to 5 institutional partners:
 * 1. Tata Capital ('tata')
 * 2. Aditya Birla Finance / ABFL ('abfl')
 * 3. Kotak Mahindra Bank ('kotak')
 * 4. Cholamandalam Finance ('chola')
 * 5. IDFC FIRST Bank ('idfc')
 * 
 * BT Logic in OD:
 * When a user opts for Balance Transfer (Takeover) into an Overdraft facility:
 * - Selected running loans / credit card balances are cleared by the OD bank.
 * - The existing loan POS (Principal Outstanding) is deducted from the sanctioned OD limit.
 * - Remaining limit = Sanctioned Limit - Existing POS Cleared (available as 24x7 flexible credit line).
 * - Interest on used limit starts immediately on the utilized POS drawn to clear the debt:
 *     Monthly Interest = (utilizedODLimit * ROI) / 12
 *     Daily Interest   = (utilizedODLimit * ROI) / 365
 * - The customer's previous heavy monthly loan EMI is eliminated, resulting in massive monthly cash flow savings!
 * - Unused limit has ₹0 charges until drawn.
 */

import { calculateLoanEligibility } from './realLoanService.js';

/** Lenders that offer an OD (dropline) limit. */
export const OD_ALLOWED_BANKS = ['tata', 'abfl', 'kotak', 'chola', 'idfc'];

export const calculateODLimitEligibility = async (userData) => {

  // Extract selected BT loans / cards if any
  const btLoansList = (userData.loansForBT && userData.loansForBT.length > 0)
    ? userData.loansForBT
    : (userData.selectedLoansForBT && userData.selectedLoansForBT.length > 0)
      ? userData.selectedLoansForBT
      : [];

  const isODBT = Boolean(userData.wantsBT && btLoansList.length > 0);

  let btTotalOutstanding = 0;
  let btTotalEMI = 0;

  if (isODBT) {
    btTotalOutstanding = btLoansList.reduce((sum, loan) => {
      const pos = parseFloat(loan.outstandingAmount || loan.pos || loan.creditLimitUsed || loan.balance || loan.amount || 0);
      return sum + pos;
    }, 0);
    btTotalEMI = btLoansList.reduce((sum, loan) => {
      const emi = parseFloat(loan.monthlyEMI || loan.emi || loan.monthlyPayment || 0);
      return sum + emi;
    }, 0);
  }

  // Underwriting calculation:
  // When isODBT is true, selected loans are excluded from external EMI obligations
  const calcUserData = {
    ...userData,
    productMode: 'od',
    wantsBT: isODBT,
    isBTMode: isODBT,
    selectedLoansForBT: isODBT ? btLoansList : [],
    loansForBT: isODBT ? btLoansList : [],
    btTotalOutstanding: isODBT ? btTotalOutstanding : 0,
    btTotalEMI: isODBT ? btTotalEMI : 0
  };

  const allResults = await calculateLoanEligibility(calcUserData);

  // Extract strictly the 5 partner banks in specified order
  const odResults = [];

  for (const lenderId of OD_ALLOWED_BANKS) {
    const bank = allResults.find(r => r.bankId === lenderId);
    if (!bank) continue;

    const rate = bank.interestRate;
    const totalSanctionedLimit = bank.eligible ? Math.round(bank.maxEligibleLoan || 0) : 0;
    const dailyPerLakh = Math.round((100000 * (rate / 100)) / 365);
    const monthlyPerLakh = Math.round((100000 * (rate / 100)) / 12);

    let eligible = bank.eligible;
    let reason = bank.reason;
    let utilizedODLimit = 0;
    let availableODLimit = totalSanctionedLimit;
    let monthlyInterestOnUsed = 0;
    let dailyInterestOnUsed = 0;
    let monthlyCashflowSavings = 0;

    if (isODBT) {
      if (!bank.eligible) {
        eligible = false;
        // The engine checks an OD takeover with its balance-transfer rules; say it in OD words for the customer.
        reason = String(bank.reason || 'Underwriting criteria mismatch for OD limit.')
          .replace(/Your total BT outstanding of all selected loans and cards/g, 'The loans and cards you want to clear from the OD limit total')
          .replace(/credit-card balance transfer/g, 'clearing a credit card from an OD limit')
          .replace(/personal-loan balance transfer/g, 'clearing a personal loan from an OD limit')
          .replace(/allows balance transfer up to/g, 'allows loans cleared from an OD limit up to')
          .replace(/same-bank balance transfer/g, 'same-bank takeover')
          .replace(/does not offer balance transfer/g, 'does not offer loan takeover');
      } else if (totalSanctionedLimit < btTotalOutstanding) {
        eligible = false;
        reason = `Sanctioned OD limit (₹${(totalSanctionedLimit / 100000).toFixed(2)}L) is less than existing loan POS to clear (₹${(btTotalOutstanding / 100000).toFixed(2)}L).`;
      } else {
        utilizedODLimit = btTotalOutstanding;
        availableODLimit = Math.max(0, totalSanctionedLimit - utilizedODLimit);

        // Interest charged strictly on the utilized POS drawn to clear old loan
        monthlyInterestOnUsed = Math.round((utilizedODLimit * (rate / 100)) / 12);
        dailyInterestOnUsed = Math.round((utilizedODLimit * (rate / 100)) / 365);

        // Old loan EMI is cleared, replaced with monthly OD interest on used POS
        monthlyCashflowSavings = Math.max(0, btTotalEMI - monthlyInterestOnUsed);
      }
    }

    odResults.push({
      ...bank,
      eligible,
      reason,
      bankId: lenderId,
      isOD: true,
      isODBT: isODBT,
      isBTMode: false, // keep separate from term loan BT blueprint
      btNotAllowed: !eligible,
      productType: isODBT ? 'Overdraft with Balance Transfer' : 'Overdraft Limit',
      loanAmount: isODBT ? availableODLimit : totalSanctionedLimit,
      odLimit: totalSanctionedLimit,
      totalSanctionedLimit: totalSanctionedLimit,
      debtClearedPOS: isODBT ? btTotalOutstanding : 0,
      totalDebtCleared: isODBT ? btTotalOutstanding : 0,
      utilizedODLimit: isODBT ? utilizedODLimit : 0,
      availableODLimit: isODBT ? availableODLimit : totalSanctionedLimit,
      monthlyInterestOnUsed: isODBT ? monthlyInterestOnUsed : 0,
      dailyInterestOnUsed: isODBT ? dailyInterestOnUsed : 0,
      monthlyEMI: isODBT ? monthlyInterestOnUsed : 0, // In OD BT, monthly obligation is the interest on used POS
      oldLoanEMI: isODBT ? btTotalEMI : 0,
      monthlyCashflowSavings: isODBT ? monthlyCashflowSavings : 0,
      dailyInterestPerLakh: dailyPerLakh,
      monthlyInterestPerLakh: monthlyPerLakh,
      loansTransferredCount: isODBT ? btLoansList.length : 0
    });
  }
  return odResults;
};
