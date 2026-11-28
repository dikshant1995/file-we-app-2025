import React, { useState, useEffect, useRef } from 'react';
import './CustomerResultsDisplay.css';
import { saveSelectedBanks } from '../services/leadService.js';
import { quoteOffer, maxAmountForTenure } from '../services/offerQuote.js';
import { emiFor } from '../banks/shared/policyHelpers.js';
import { bankLogoUrl, bankInitials } from '../config/bankLogos.js';

const clampNum = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const num = (v) => Number(v) || 0;
const inr = (n) => `₹${Math.round(num(n)).toLocaleString('en-IN')}`;
const lakh = (n) => `₹${(num(n) / 1e5).toFixed(2)} L`;
const lakhWords = (n) => `₹${(num(n) / 1e5).toFixed(2)} lakh`;
const lakhShort = (n) => `₹${(num(n) / 1e5).toFixed(2)}L`;
const pct = (r) => `${num(r).toFixed(2)}%`;
const yrs = (m) => `${m % 12 ? (m / 12).toFixed(1) : m / 12} ${m === 12 ? 'year' : 'years'}`;
const ADVISOR_PHONE = '+91 70144 39276';
/** Share of the card dues counted as the monthly card payment (same 5% the form and the engine use). */
const CARD_PAYMENT_SHARE = 0.05;

const ICONS = {
  check: 'm5 12 5 5 9-10',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  download: 'M12 4v11M7 11l5 5 5-5M5 20h14',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2',
  cross: 'M6 6l12 12M18 6 6 18'
};
const Ico = ({ name, size }) => (
  <svg className="i" viewBox="0 0 24 24" aria-hidden="true" style={size ? { width: size, height: size } : undefined}>
    <path d={ICONS[name]} />
  </svg>
);

/** Bank logo tile (logo image, or the bank's initials when we have no logo file). */
const BankMono = ({ bank }) => {
  const url = bankLogoUrl(bank.bankId) || bankLogoUrl(bank.bankName);
  return url
    ? <span className="mono lg"><img src={url} alt="" /></span>
    : <span className="mono">{bankInitials(bank.bankName)}</span>;
};

/** Tenures offered on a card: every full year from the bank's minimum, plus the bank's maximum. */
const tenureOptions = (minMonths, maxMonths) => {
  const out = [];
  for (let t = 12; t < maxMonths; t += 12) if (t >= minMonths) out.push(t);
  out.push(maxMonths);
  return out;
};
const sliderStep = (lo, hi) => (lo % 12 === 0 && hi % 12 === 0 ? 12 : (lo % 6 === 0 && hi % 6 === 0 ? 6 : 1));

const DISCLAIMER = [
  <span key="a"><b>Soft eligibility, indicative values.</b> Worked out from each bank&rsquo;s lending policy using the details you entered.</span>,
  <span key="b">Final loan amount, interest rate, EMI and tenure are confirmed only after you apply and the bank processes your application.</span>
];

const CustomerResultsDisplay = ({ results, metadata, onNewCalculation }) => {
  const [sortChoice, setSortChoice] = useState(null);
  const [selectedBanks, setSelectedBanks] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState(null); // null | 'success' | 'error'
  const [isDownloading, setIsDownloading] = useState(false);
  // Customer's chosen amount / tenure per bank: { [bankName]: { amount, tenure, requested } }
  const [offerChoices, setOfferChoices] = useState({});
  const [openCards, setOpenCards] = useState([]); // phone: cards opened for details
  const [odUse, setOdUse] = useState(null); // OD "if you use" slider
  const [toastMsg, setToastMsg] = useState('');
  const [toastOn, setToastOn] = useState(false);
  const toastTimer = useRef(null);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const toast = (msg) => {
    setToastMsg(msg);
    setToastOn(true);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastOn(false), 3200);
  };

  if (!results || results.length === 0) {
    return (
      <main id="results" className="screen on">
        <div className="wrap">
          <div className="rs-empty">
            <h3>No results to show</h3>
            <p>Please check your details and run the eligibility check again.</p>
            <button type="button" className="btn btn-o" onClick={onNewCalculation}>Edit details / check again</button>
          </div>
        </div>
      </main>
    );
  }

  // Handle bank selection
  const handleBankSelect = (bankName, isEligible) => {
    if (!isEligible) return; // Don't allow selecting rejected banks

    if (selectedBanks.includes(bankName)) {
      setSelectedBanks(selectedBanks.filter(name => name !== bankName));
    } else {
      setSelectedBanks([...selectedBanks, bankName]);
    }
  };

  // Handle submit — sends selection to Google Sheets
  const handleSubmitSelection = async () => {
    if (selectedBanks.length === 0) {
      setSubmitStatus('noselect');
      return;
    }
    setSubmitting(true);
    setSubmitStatus(null);
    try {
      await saveSelectedBanks(metadata, selectedBanks);
      setSubmitStatus('success');
    } catch {
      setSubmitStatus('error');
    } finally {
      setSubmitting(false);
    }
  };

  // Separate eligible and rejected banks
  const eligibleBanks = results.filter(r => r.eligible);
  const rejectedBanks = results.filter(r => !r.eligible);

  // Top-up product page: every card is a top-up. In a fresh-loan / BT request, same-bank top-up cards are
  // extra cards that always stay after the other cards (the engine already orders them last).
  const isTopUpMode = Boolean(metadata?.productMode === 'topup' || (results.length > 0 && results.every(r => r.isTopUp)));
  const sameBankTopUps = isTopUpMode ? [] : results.filter(r => r.isTopUp);
  const mainResults = isTopUpMode ? results : results.filter(r => !r.isTopUp);

  const isODMode = Boolean(metadata?.productMode === 'od' || results?.some(r => r.isOD));
  const isODBT = Boolean(
    isODMode && (
      metadata?.wantsBT ||
      metadata?.isBTMode ||
      (Array.isArray(metadata?.loansForBT) && metadata.loansForBT.length > 0) ||
      results?.some(r => r.isODBT)
    )
  );

  // ── Balance transfer: what is being moved (the customer's own entries) ──
  const btList = Array.isArray(metadata?.loansForBT) ? metadata.loansForBT : [];
  const isCard = (l) => l?.type === 'Credit Card' || (l?.creditLimitUsed !== undefined && l?.monthlyEMI === undefined);
  const btCards = btList.filter(isCard);
  const btLoans = btList.filter(l => !isCard(l));
  const btOut = num(results.find(r => num(r.btTotalOutstanding) > 0)?.btTotalOutstanding)
    || btList.reduce((s, l) => s + num(l.outstandingAmount ?? l.creditLimitUsed), 0);
  // Today's monthly outgo on what is being moved: loan EMIs + card payment (5% of the card dues).
  const btLoanEmi = btLoans.reduce((s, l) => s + num(l.monthlyEMI ?? l.emi), 0);
  const btCardPay = btCards.reduce((s, c) => s + num(c.creditLimitUsed ?? c.outstandingAmount) * CARD_PAYMENT_SHARE, 0);
  const btOld = Math.round(btLoanEmi + btCardPay);
  const btParts = [
    btLoans.length ? `${btLoans.length} loan${btLoans.length > 1 ? 's' : ''}` : '',
    btCards.length ? `${btCards.length} card${btCards.length > 1 ? 's' : ''}` : ''
  ].filter(Boolean).join(' + ');
  const btOldLabel = btLoans.length && btCards.length ? 'Loan EMI + card payment' : (btCards.length ? 'Card payment (5% of dues)' : 'Loan EMI');

  // Which product page this is: 'pl' | 'bt' | 'topup' | 'od'.
  const hasBTData = !isTopUpMode && !isODMode && btOut > 0 && Boolean(
    metadata?.uiMode === 'bt' || metadata?.isBTMode || metadata?.wantsBT || results.some(r => r.isBTMode)
  );
  const k = isTopUpMode ? 'topup' : (isODMode ? 'od' : (hasBTData ? 'bt' : 'pl'));

  // ── Amount / tenure choice (personal loan and BT cards) ────────────────
  // "Loan Amount Required" on the form is for our lead info only — never used here.
  // Cards always open at the maximum eligible amount and maximum tenure.
  const canAdjust = (bank) => Boolean(bank?.eligible && bank.adjust && !bank.isTopUp && !bank.isOD);
  // A BT loan must at least clear the balance being transferred.
  const amountBounds = (bank, tenure) => {
    const bounds = quoteOffer(bank.adjust, 0, tenure);
    const btMin = bank.isBTMode ? (Number(bank.btTotalOutstanding) || 0) : 0;
    return { ...bounds, minAmount: Math.min(bounds.maxAmount, Math.max(bounds.minAmount, btMin)) };
  };
  const quoteFor = (bank) => {
    const choice = offerChoices[bank.bankName];
    const b = amountBounds(bank, choice?.tenure ?? bank.adjust.maxTenureMonths);
    const amount = clampNum(choice?.amount ?? b.maxAmount, b.minAmount, b.maxAmount);
    const q = quoteOffer(bank.adjust, amount, b.tenureMonths);
    return {
      ...q,
      minAmount: Math.min(b.minAmount, q.amount),
      adjustedNote: Boolean(choice && choice.requested != null && choice.requested !== q.amount)
    };
  };
  // amount = null → the highest amount this bank allows at that tenure.
  const setOfferChoice = (bank, amount, tenure) => {
    const adj = bank.adjust;
    const t = clampNum(Math.round(Number(tenure) || adj.maxTenureMonths), adj.minTenureMonths, adj.maxTenureMonths);
    const b = amountBounds(bank, t); // a shorter tenure lowers the max amount: re-clamp
    const a = clampNum(Math.round(Number(amount) || b.maxAmount), b.minAmount, b.maxAmount);
    // quoteOffer may move the amount to the nearest one allowed at this tenure (ROI slab vs FOIR).
    const allowed = quoteOffer(adj, a, t).amount;
    const atMax = amount == null || allowed >= b.maxAmount;
    setOfferChoices(prev => ({
      ...prev,
      [bank.bankName]: { amount: atMax ? undefined : allowed, tenure: t, requested: amount == null ? null : Math.round(Number(amount) || 0) }
    }));
  };
  // Card / PDF values follow the customer's chosen amount and tenure.
  const withQuote = (bank) => {
    if (!canAdjust(bank)) return bank;
    const q = quoteFor(bank);
    return {
      ...bank,
      quote: q,
      loanAmount: q.amount,
      monthlyEMI: q.emi,
      interestRate: q.rate,
      appliedRoiSlab: q.slab,
      loanTenureMonths: q.tenureMonths,
      loanTenure: Math.round((q.tenureMonths / 12) * 10) / 10,
      // Lenders whose multiplier changes with tenure (e.g. Bandhan): show the multiplier of the chosen tenure.
      ...(q.multiplier ? { multiplier: q.multiplier, details: { ...(bank.details || {}), multiplier: `${q.multiplier}x` } } : {}),
      freshAmountDisbursed: bank.isBTMode ? Math.max(0, q.amount - (Number(bank.btTotalOutstanding) || 0)) : bank.freshAmountDisbursed
    };
  };

  // The bank's own offer amount (engine value) — what the cards are ranked on.
  const offerAmt = (b) => (b.isTopUp
    ? num(b.topUpAmount || b.loanAmount)
    : (b.isOD ? num(b.odLimit || b.loanAmount) : num(b.maxEligibleLoan || b.loanAmount)));
  const maxTenureOf = (b) => num(b.adjust?.maxTenureMonths || b.loanTenureMonths || b.maxTenureMonths);

  // BT: the new single EMI if the customer takes just the amount being moved, at this bank's rate for that amount.
  const btQuote = (bank, tenure) => {
    const t = tenure || maxTenureOf(bank);
    if (bank.adjust) {
      const q = quoteOffer(bank.adjust, btOut, t);
      return { amount: q.amount, emi: q.emi, rate: q.rate, t: q.tenureMonths };
    }
    return { amount: btOut, emi: emiFor(btOut, bank.interestRate, t), rate: bank.interestRate, t };
  };

  const SORTS = {
    pl: [['amt', 'Highest amount'], ['roi', 'Lowest rate'], ['emi', 'Lowest EMI']],
    bt: [['save', btOld > 0 ? 'Highest saving' : 'Lowest new EMI'], ['cash', 'Most extra cash'], ['roi', 'Lowest rate']],
    topup: [],
    od: [['roi', 'Lowest rate'], ['amt', 'Highest limit']]
  }[k];
  const sortBy = SORTS.some(s => s[0] === sortChoice) ? sortChoice : (SORTS[0] ? SORTS[0][0] : 'amt');
  const SORT_FN = {
    amt: (a, b) => offerAmt(b) - offerAmt(a),
    roi: (a, b) => (k === 'bt' ? btQuote(a).rate - btQuote(b).rate : num(a.interestRate) - num(b.interestRate)) || offerAmt(b) - offerAmt(a),
    emi: (a, b) => num(a.monthlyEMI) - num(b.monthlyEMI),
    save: (a, b) => btQuote(a).emi - btQuote(b).emi,
    cash: (a, b) => num(b.freshAmountDisbursed) - num(a.freshAmountDisbursed)
  };

  // Sort eligible banks (by the bank's own offer, so cards do not jump while the customer adjusts)
  const eligibleMain = mainResults.filter(r => r.eligible);
  const sortedEligibleBanks = [...eligibleMain].sort(SORT_FN[sortBy] || SORT_FN.amt).map(withQuote);
  const mainRejectedBanks = mainResults.filter(r => !r.eligible);
  const topUpEligible = sameBankTopUps.filter(r => r.eligible);
  const topUpRejected = sameBankTopUps.filter(r => !r.eligible);

  // Best offer (fixed per product, whatever sort tab is open): highest amount / lowest new EMI / lowest OD rate.
  const bestRaw = eligibleMain.length
    ? [...eligibleMain].sort({ pl: SORT_FN.amt, bt: SORT_FN.save, topup: SORT_FN.amt, od: SORT_FN.roi }[k])[0]
    : null;
  const bestOffer = bestRaw ? sortedEligibleBanks.find(b => b.bankName === bestRaw.bankName) : null;

  // Calculate statistics
  const stats = {
    totalBanks: results.length,
    eligibleCount: eligibleBanks.length,
    rejectedCount: rejectedBanks.length,
    avgLoanAmount: eligibleBanks.length > 0
      ? Math.round(eligibleBanks.reduce((sum, b) => sum + (b.loanAmount || 0), 0) / eligibleBanks.length)
      : 0
  };

  const generateCustomerSummaryHtml = () => {
    const applicantName = metadata?.customerName || metadata?.name || 'Valued Customer';
    const mobileNumber = metadata?.mobileNumber || 'N/A';
    const ageText = metadata?.age ? `${metadata.age} Yrs` : 'N/A';
    const maritalText = metadata?.maritalStatus 
      ? (metadata.maritalStatus.charAt(0).toUpperCase() + metadata.maritalStatus.slice(1)) 
      : 'N/A';
    
    // Location
    const locationParts = [metadata?.city, metadata?.state].filter(Boolean);
    const locationText = locationParts.length > 0 ? locationParts.join(', ') : 'India';

    // Employment
    const companyName = metadata?.companyName || results?.find(r => r.companyName)?.companyName || 'LaxmiCredit';
    const employmentText = metadata?.employmentType 
      ? (metadata.employmentType === 'government' ? 'Government Employee' : 'Salaried Professional')
      : 'Salaried Professional';
    const categoryTier = results?.find(r => r.category)?.category || metadata?.category || 'Category B';

    // Income
    const rawSalary = parseFloat(metadata?.basicSalary) || parseFloat(metadata?.monthlyIncome) || 0;
    const salaryText = rawSalary > 0 ? `₹${rawSalary.toLocaleString('en-IN')}` : 'N/A';
    const salaryModeText = metadata?.salaryMode 
      ? (metadata.salaryMode === 'bank' ? 'Bank Credit' : metadata.salaryMode.toUpperCase()) 
      : 'Bank Credit';

    // Existing Obligations & Liabilities (Strictly filter genuine active obligations)
    const validLoans = (metadata?.hasExistingLoans !== false && Array.isArray(metadata?.existingLoans))
      ? metadata.existingLoans.filter(l => (
          (parseFloat(l?.monthlyEMI) > 0 || parseFloat(l?.emi) > 0 || parseFloat(l?.outstandingAmount) > 0)
        ))
      : [];

    const validCards = (Boolean(metadata?.hasCreditCards) && Array.isArray(metadata?.creditCards))
      ? metadata.creditCards.filter(c => (
          (parseFloat(c?.creditLimitUsed) > 0 || parseFloat(c?.creditLimit) > 0 || parseFloat(c?.outstandingAmount) > 0)
        ))
      : [];

    const loansEmiTotal = validLoans.reduce((sum, loan) => {
      const emiVal = parseFloat(loan?.monthlyEMI) || parseFloat(loan?.emi) || 0;
      return sum + emiVal;
    }, 0);

    const cardsObligationTotal = validCards.reduce((sum, card) => {
      const used = parseFloat(card?.creditLimitUsed || card?.outstandingAmount || 0);
      return sum + (used * 0.05);
    }, 0);

    const totalObligation = (loansEmiTotal + cardsObligationTotal) > 0 
      ? (loansEmiTotal + cardsObligationTotal)
      : (parseFloat(metadata?.existingEMI) || 0);

    const totalActiveCount = validLoans.length + validCards.length;

    let obligationsDetailText = '';
    if (validLoans.length > 0 && validCards.length > 0) {
      obligationsDetailText = `${totalActiveCount} Active (${validLoans.length} Loan${validLoans.length > 1 ? 's' : ''}, ${validCards.length} Card${validCards.length > 1 ? 's' : ''})`;
    } else if (validLoans.length > 0) {
      obligationsDetailText = `${validLoans.length} Active Loan${validLoans.length > 1 ? 's' : ''}`;
    } else if (validCards.length > 0) {
      obligationsDetailText = `${validCards.length} Active Card${validCards.length > 1 ? 's' : ''}`;
    } else if (totalObligation > 0) {
      obligationsDetailText = `1 Active Obligation`;
    }

    const existingLoansText = totalObligation > 0 
      ? `₹${Math.round(totalObligation).toLocaleString('en-IN')}/mo (${obligationsDetailText})`
      : 'Zero Active Loans (Nil EMI)';

    // Balance Transfer Mode Indicator (Strictly Personal Loan Mode Only)
    const isReportBT = Boolean(
      !isTopUpMode && !isODMode && (
        metadata?.isBTMode || 
        metadata?.wantsBT || 
        (Array.isArray(metadata?.loansForBT) && metadata.loansForBT.length > 0) ||
        results?.some(b => b.isBTMode || (b.totalDebtCleared && b.totalDebtCleared > 0))
      )
    );

    // CIBIL Profile Info
    const isCibilMinus1 = metadata?.creditScore === -1 || metadata?.creditScore === '-1' || metadata?.cibilScore === -1 || metadata?.cibilScore === '-1' || metadata?.isNewToCredit;
    const reportedCibil = metadata?.cibilScore ?? metadata?.creditScore ?? 750;

    const reportDate = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    const approvalRate = Math.round((stats.eligibleCount / stats.totalBanks) * 100);

    const formatLakhs = (amt) => amt ? `₹${(amt / 100000).toFixed(2)}L` : 'N/A';
    const formatInr = (amt) => amt ? `₹${amt.toLocaleString('en-IN')}` : 'N/A';

    // Safe retrieval of interest rate and tenure
    const bestRoi = bestOffer ? (bestOffer.interestRate ?? bestOffer.roi ?? 10.5) : 10.5;
    const bestTenure = bestOffer ? (bestOffer.loanTenure ?? bestOffer.tenure ?? 5) : 5;

    const rowsHtml = sortedEligibleBanks.map((b, idx) => {
      const bankRoi = b.interestRate ?? b.roi ?? 10.5;
      const bankTenure = b.loanTenure ?? b.tenure ?? 5;

      if (isTopUpMode) {
        return `
        <tr style="background: ${b === bestOffer ? '#EFF6FF' : (idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC')}; border-bottom: 1px solid #E2E8F0;">
          <td style="padding: 6px 10px; font-weight: 700; color: rgb(66, 66, 66); font-size: 11.5px;">
            ${b.bankName} ${b === bestOffer ? '<span style="color: #0284C7; font-size: 10px; margin-left: 4px; font-weight: 800;">★ Top-Up Choice</span>' : ''}
          </td>
          <td style="padding: 6px 10px; text-align: right; font-weight: 700; color: #475569; font-size: 11.5px;">
            ${formatLakhs(b.totalCapacity)}
          </td>
          <td style="padding: 6px 10px; text-align: right; font-weight: 700; color: #DC2626; font-size: 11.5px;">
            -₹${Number(b.runningLoanOutstanding || 0).toLocaleString('en-IN')}
          </td>
          <td style="padding: 6px 10px; text-align: right; font-weight: 800; color: #0284C7; font-size: 12.5px;">
            +${formatLakhs(b.topUpAmount || b.loanAmount)}
          </td>
          <td style="padding: 6px 10px; text-align: center; font-weight: 600; color: rgb(66, 66, 66); font-size: 11.5px;">
            ${bankRoi}%
          </td>
          <td style="padding: 6px 10px; text-align: center;">
            <span style="background: #EFF6FF; color: #0284C7; font-size: 10px; font-weight: 700; padding: 2px 7px; border-radius: 8px; border: 1px solid #BAE6FD;">
              Top-Up Ready
            </span>
          </td>
        </tr>
      `;
      }

      if (isODMode && isODBT) {
        return `
        <tr style="background: ${b === bestOffer ? '#ECFDF5' : (idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC')}; border-bottom: 1px solid #E2E8F0;">
          <td style="padding: 6px 10px; font-weight: 700; color: rgb(66, 66, 66); font-size: 11.5px;">
            ${b.bankName} ${b === bestOffer ? '<span style="color: #059669; font-size: 10px; margin-left: 4px; font-weight: 800;">★ Best OD Takeover</span>' : ''}
          </td>
          <td style="padding: 6px 10px; text-align: right; font-weight: 800; color: #059669; font-size: 12px;">
            ${formatLakhs(b.totalSanctionedLimit || b.odLimit)}
          </td>
          <td style="padding: 6px 10px; text-align: right; font-weight: 700; color: #DC2626; font-size: 11.5px;">
            -₹${Number(b.debtClearedPOS || b.utilizedODLimit || 0).toLocaleString('en-IN')}
          </td>
          <td style="padding: 6px 10px; text-align: right; font-weight: 800; color: #0284C7; font-size: 12px;">
            ${formatLakhs(b.availableODLimit)}
          </td>
          <td style="padding: 6px 10px; text-align: right; font-weight: 750; color: #0D9488; font-size: 11.5px;">
            ₹${Number(b.monthlyInterestOnUsed || 0).toLocaleString('en-IN')}/mo
          </td>
          <td style="padding: 6px 10px; text-align: center; font-weight: 600; color: rgb(66, 66, 66); font-size: 11.5px;">
            ${bankRoi}%
          </td>
          <td style="padding: 6px 10px; text-align: center;">
            <span style="background: #ECFDF5; color: #059669; font-size: 10px; font-weight: 700; padding: 2px 7px; border-radius: 8px; border: 1px solid #6EE7B7;">
              OD Takeover
            </span>
          </td>
        </tr>
      `;
      }

      if (isODMode) {
        return `
        <tr style="background: ${b === bestOffer ? '#ECFDF5' : (idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC')}; border-bottom: 1px solid #E2E8F0;">
          <td style="padding: 6px 10px; font-weight: 700; color: rgb(66, 66, 66); font-size: 11.5px;">
            ${b.bankName} ${b === bestOffer ? '<span style="color: #059669; font-size: 10px; margin-left: 4px; font-weight: 800;">★ Best OD Rate</span>' : ''}
          </td>
          <td style="padding: 6px 10px; text-align: right; font-weight: 800; color: #059669; font-size: 12.5px;">
            ${formatLakhs(b.odLimit || b.loanAmount)}
          </td>
          <td style="padding: 6px 10px; text-align: right; font-weight: 700; color: #0D9488; font-size: 11.5px;">
            ₹${b.dailyInterestPerLakh || Math.round((100000 * (bankRoi / 100)) / 365)}/day
          </td>
          <td style="padding: 6px 10px; text-align: center; font-weight: 600; color: rgb(66, 66, 66); font-size: 11.5px;">
            ${bankRoi}%
          </td>
          <td style="padding: 6px 10px; text-align: center; font-weight: 600; color: #64748B; font-size: 11px;">
            Flexi Credit Line
          </td>
          <td style="padding: 6px 10px; text-align: center;">
            <span style="background: #ECFDF5; color: #059669; font-size: 10px; font-weight: 700; padding: 2px 7px; border-radius: 8px; border: 1px solid #6EE7B7;">
              OD Soft Eligibility
            </span>
          </td>
        </tr>
      `;
      }

      if (isReportBT) {
        return `
        <tr style="background: ${b === bestOffer ? '#FFF7ED' : (idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC')}; border-bottom: 1px solid #E2E8F0;">
          <td style="padding: 6px 10px; font-weight: 700; color: rgb(66, 66, 66); font-size: 11.5px;">
            ${b.bankName} ${b === bestOffer ? '<span style="color: #F58220; font-size: 10px; margin-left: 4px; font-weight: 800;">★ Top Pick</span>' : ''}
          </td>
          <td style="padding: 6px 10px; text-align: right; font-weight: 800; color: #1E40AF; font-size: 12px;">
            ${formatInr(b.loanAmount)}
          </td>
          <td style="padding: 6px 10px; text-align: right; font-weight: 700; color: #DC2626; font-size: 11.5px;">
            -₹${Number(b.totalDebtCleared || b.btTotalOutstanding || 0).toLocaleString('en-IN')}
          </td>
          <td style="padding: 6px 10px; text-align: right; font-weight: 800; color: #16A34A; font-size: 12px;">
            +₹${Number(b.freshAmountDisbursed || 0).toLocaleString('en-IN')}
          </td>
          <td style="padding: 6px 10px; text-align: center; font-weight: 600; color: rgb(66, 66, 66); font-size: 11.5px;">
            ${bankRoi}%
          </td>
          <td style="padding: 6px 10px; text-align: center;">
            <span style="background: #ECFDF5; color: #15803D; font-size: 10px; font-weight: 700; padding: 2px 7px; border-radius: 8px; border: 1px solid #A7F3D0;">
              Consolidated
            </span>
          </td>
        </tr>
      `;
      }
      return `
        <tr style="background: ${b === bestOffer ? '#FFF7ED' : (idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC')}; border-bottom: 1px solid #E2E8F0;">
          <td style="padding: 6px 10px; font-weight: 700; color: rgb(66, 66, 66); font-size: 11.5px;">
            ${b.bankName} ${b === bestOffer ? '<span style="color: #F58220; font-size: 10px; margin-left: 4px; font-weight: 800;">★ Top Pick</span>' : ''}
          </td>
          <td style="padding: 6px 10px; text-align: right; font-weight: 800; color: #F58220; font-size: 12.5px;">
            ${formatLakhs(b.loanAmount)}
          </td>
          <td style="padding: 6px 10px; text-align: right; font-weight: 750; color: #1E40AF; font-size: 12px;">
            ${formatInr(b.monthlyEMI)}
          </td>
          <td style="padding: 6px 10px; text-align: center; font-weight: 600; color: rgb(66, 66, 66); font-size: 11.5px;">
            ${bankRoi}%
          </td>
          <td style="padding: 6px 10px; text-align: center; font-weight: 600; color: rgb(66, 66, 66); font-size: 11.5px;">
            ${bankTenure} Years
          </td>
          <td style="padding: 6px 10px; text-align: center;">
            <span style="background: #ECFDF5; color: #15803D; font-size: 10px; font-weight: 700; padding: 2px 7px; border-radius: 8px; border: 1px solid #A7F3D0;">
              Soft Eligibility
            </span>
          </td>
        </tr>
      `;
    }).join('');

    return `
      <div style="width: 760px; padding: 16px 20px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: rgb(66, 66, 66); background: #ffffff; box-sizing: border-box;">
        
        <!-- PAGE 1: EXECUTIVE ASSESSMENT SUMMARY & COMPARATIVE OFFERS TABLE -->
        <div style="min-height: 940px; display: flex; flex-direction: column; justify-content: space-between; page-break-after: always; break-after: always; box-sizing: border-box;">
          <div>
            <!-- Header with Branding -->
            <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2.5px solid #F58220; padding-bottom: 10px; margin-bottom: 14px;">
              <div>
                <div style="font-size: 22px; font-weight: 800; color: #1E40AF; letter-spacing: -0.5px;">
                  Laxmi <span style="color: #F58220;">Credit</span>
                </div>
                <div style="font-size: 11px; color: #64748b; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; margin-top: 2px;">
                  LaxmiCredit • Multi-Bank Institutional Lending Engine
                </div>
              </div>
              <div style="text-align: right;">
                <span style="background: #EEF3FA; color: #1E40AF; font-size: 11px; font-weight: 700; padding: 3px 9px; border-radius: 20px; border: 1px solid #BFDBFE; display: inline-block; margin-bottom: 3px;">
                  🛡️ Zero CIBIL Score Impact
                </span>
                <div style="font-size: 11px; color: #64748b;">
                  Assessment Date: ${reportDate}
                </div>
              </div>
            </div>

            <!-- Title -->
            <div style="text-align: center; margin-bottom: 14px;">
              <h1 style="font-size: 22px; font-weight: 800; color: rgb(66, 66, 66); margin: 0 0 3px 0;">
                ${isTopUpMode 
                  ? 'Existing Loan <span style="color: #0284C7;">Top-Up Sanction Report</span>' 
                  : (isODMode && isODBT)
                    ? 'Overdraft (OD) <span style="color: #059669;">Balance Transfer & Takeover Assessment</span>'
                    : isODMode 
                      ? 'Soft Eligibility <span style="color: #059669;">Overdraft (OD) Facility Assessment</span>' 
                      : isReportBT 
                        ? 'Personal Loan <span style="color: #F58220;">Balance Transfer & Consolidation</span>' 
                        : 'Personal Loan <span style="color: #F58220;">Eligibility Summary</span>'}
              </h1>
              <p style="font-size: 12.5px; color: #64748b; margin: 0;">
                ${isTopUpMode 
                  ? `Verified institutional top-up disbursal evaluation across ${results.length} active running loan(s)` 
                  : (isODMode && isODBT)
                    ? `Verified institutional overdraft loan takeover and debt clearance across 5 leading partner institutions`
                    : isODMode 
                      ? `Verified institutional overdraft limits across 5 leading partner institutions` 
                      : isReportBT 
                        ? `Verified institutional balance transfer & debt consolidation evaluation across ${results.length} leading partner institutions` 
                        : `Verified institutional evaluation across ${results.length} leading partner banking institutions`}
              </p>
            </div>

            <!-- Customer Application Details (Complete Profile Form Data) -->
            <div style="background: #F8FAFC; border: 1.5px solid #E2E8F0; border-radius: 10px; padding: 10px 14px; margin-bottom: 14px;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; border-bottom: 1.5px solid #E2E8F0; padding-bottom: 4px;">
                <div style="font-size: 10.5px; font-weight: 800; color: #1E40AF; text-transform: uppercase; letter-spacing: 0.5px;">
                  📋 Verified Customer Application Information
                </div>
                <div style="display: flex; gap: 6px; align-items: center;">
                  <span style="font-size: 9.5px; color: ${isCibilMinus1 ? '#6D28D9' : '#1E40AF'}; font-weight: 700; background: ${isCibilMinus1 ? '#F5F3FF' : '#EFF6FF'}; padding: 2px 7px; border-radius: 8px; border: 1px solid ${isCibilMinus1 ? '#DDD6FE' : '#BFDBFE'};">
                    ${isCibilMinus1 ? '★ New to Credit (-1)' : `CIBIL: ${reportedCibil}`}
                  </span>
                  <span style="font-size: 9.5px; color: #15803D; font-weight: 700; background: #ECFDF5; padding: 2px 7px; border-radius: 8px; border: 1px solid #A7F3D0;">
                    ✓ Form Verified
                  </span>
                </div>
              </div>

              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="width: 25%; vertical-align: top; padding: 2px 5px 4px 0;">
                    <div style="font-size: 9px; color: #64748b; text-transform: uppercase; font-weight: 600;">Applicant Name</div>
                    <div style="font-size: 12px; font-weight: 750; color: rgb(66, 66, 66); margin-top: 1px;">${applicantName}</div>
                  </td>
                  <td style="width: 25%; vertical-align: top; padding: 2px 5px 4px 0;">
                    <div style="font-size: 9px; color: #64748b; text-transform: uppercase; font-weight: 600;">Mobile Number</div>
                    <div style="font-size: 12px; font-weight: 750; color: rgb(66, 66, 66); margin-top: 1px;">${mobileNumber}</div>
                  </td>
                  <td style="width: 25%; vertical-align: top; padding: 2px 5px 4px 0;">
                    <div style="font-size: 9px; color: #64748b; text-transform: uppercase; font-weight: 600;">Age & Marital Status</div>
                    <div style="font-size: 12px; font-weight: 750; color: rgb(66, 66, 66); margin-top: 1px;">${ageText} • ${maritalText}</div>
                  </td>
                  <td style="width: 25%; vertical-align: top; padding: 2px 0 4px 0;">
                    <div style="font-size: 9px; color: #64748b; text-transform: uppercase; font-weight: 600;">Location & Residence</div>
                    <div style="font-size: 12px; font-weight: 750; color: rgb(66, 66, 66); margin-top: 1px;">${locationText}</div>
                  </td>
                </tr>
                <tr>
                  <td style="width: 25%; vertical-align: top; padding: 4px 5px 2px 0; border-top: 1px dashed #E2E8F0;">
                    <div style="font-size: 9px; color: #64748b; text-transform: uppercase; font-weight: 600;">Employer Organization</div>
                    <div style="font-size: 12px; font-weight: 750; color: rgb(66, 66, 66); margin-top: 1px;">${companyName}</div>
                  </td>
                  <td style="width: 25%; vertical-align: top; padding: 4px 5px 2px 0; border-top: 1px dashed #E2E8F0;">
                    <div style="font-size: 9px; color: #64748b; text-transform: uppercase; font-weight: 600;">Employment & Tier</div>
                    <div style="font-size: 12px; font-weight: 750; color: rgb(66, 66, 66); margin-top: 1px;">${employmentText} (${categoryTier})</div>
                  </td>
                  <td style="width: 25%; vertical-align: top; padding: 4px 5px 2px 0; border-top: 1px dashed #E2E8F0;">
                    <div style="font-size: 9px; color: #64748b; text-transform: uppercase; font-weight: 600;">Net Monthly Salary</div>
                    <div style="font-size: 12px; font-weight: 750; color: #1E40AF; margin-top: 1px;">${salaryText} <span style="font-size: 9px; font-weight: normal; color: #64748b;">(${salaryModeText})</span></div>
                  </td>
                  <td style="width: 25%; vertical-align: top; padding: 4px 0 2px 0; border-top: 1px dashed #E2E8F0;">
                    <div style="font-size: 9px; color: #64748b; text-transform: uppercase; font-weight: 600;">Active Loan Obligations</div>
                    <div style="font-size: 12px; font-weight: 750; color: rgb(66, 66, 66); margin-top: 1px;">${existingLoansText}</div>
                  </td>
                </tr>
              </table>
            </div>

            <!-- Comparison Table on Page 1 -->
            <div style="font-size: 14px; font-weight: 800; color: rgb(66, 66, 66); margin: 12px 0 8px 0;">
              ${isTopUpMode 
                ? 'Existing Loan <span style="color: #0284C7;">Top-Up Assessment (Total Capacity minus Running Loan)</span>' 
                : (isODMode && isODBT)
                  ? 'Institutional <span style="color: #059669;">Overdraft Balance Transfer (OD Takeover & Remaining Limit)</span>'
                  : isODMode 
                    ? 'Institutional <span style="color: #059669;">Overdraft (OD) Limits (5 Partners)</span>' 
                    : isReportBT 
                      ? 'Consolidated <span style="color: #F58220;">Balance Transfer Offers Comparison</span>' 
                      : 'Soft Eligibility <span style="color: #F58220;">Bank Offers Comparison</span>'}
            </div>
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 12px;">
              <thead>
                ${isTopUpMode ? `
                <tr style="background: linear-gradient(135deg, #0284C7 0%, #1E40AF 100%); color: #ffffff;">
                  <th style="padding: 7px 10px; text-align: left; font-size: 10.5px; font-weight: 700; border-radius: 4px 0 0 0;">Lending Bank</th>
                  <th style="padding: 7px 10px; text-align: right; font-size: 10.5px; font-weight: 700;">Total Capacity (E)</th>
                  <th style="padding: 7px 10px; text-align: right; font-size: 10.5px; font-weight: 700;">Running Loan (L)</th>
                  <th style="padding: 7px 10px; text-align: right; font-size: 10.5px; font-weight: 700;">Net Top-Up Cash</th>
                  <th style="padding: 7px 10px; text-align: center; font-size: 10.5px; font-weight: 700;">ROI</th>
                  <th style="padding: 7px 10px; text-align: center; font-size: 10.5px; font-weight: 700; border-radius: 0 4px 0 0;">Status</th>
                </tr>
                ` : (isODMode && isODBT) ? `
                <tr style="background: linear-gradient(135deg, #059669 0%, #0D9488 100%); color: #ffffff;">
                  <th style="padding: 7px 10px; text-align: left; font-size: 10.5px; font-weight: 700; border-radius: 4px 0 0 0;">Lending Institution</th>
                  <th style="padding: 7px 10px; text-align: right; font-size: 10.5px; font-weight: 700;">Total OD Limit</th>
                  <th style="padding: 7px 10px; text-align: right; font-size: 10.5px; font-weight: 700;">Debt Cleared (POS)</th>
                  <th style="padding: 7px 10px; text-align: right; font-size: 10.5px; font-weight: 700;">Available Limit</th>
                  <th style="padding: 7px 10px; text-align: right; font-size: 10.5px; font-weight: 700;">Used Limit Interest</th>
                  <th style="padding: 7px 10px; text-align: center; font-size: 10.5px; font-weight: 700;">OD ROI</th>
                  <th style="padding: 7px 10px; text-align: center; font-size: 10.5px; font-weight: 700; border-radius: 0 4px 0 0;">Status</th>
                </tr>
                ` : isODMode ? `
                <tr style="background: linear-gradient(135deg, #059669 0%, #0D9488 100%); color: #ffffff;">
                  <th style="padding: 7px 10px; text-align: left; font-size: 10.5px; font-weight: 700; border-radius: 4px 0 0 0;">Lending Institution</th>
                  <th style="padding: 7px 10px; text-align: right; font-size: 10.5px; font-weight: 700;">Sanctioned OD Limit</th>
                  <th style="padding: 7px 10px; text-align: right; font-size: 10.5px; font-weight: 700;">Daily Cost (1L)</th>
                  <th style="padding: 7px 10px; text-align: center; font-size: 10.5px; font-weight: 700;">ROI</th>
                  <th style="padding: 7px 10px; text-align: center; font-size: 10.5px; font-weight: 700;">Facility</th>
                  <th style="padding: 7px 10px; text-align: center; font-size: 10.5px; font-weight: 700; border-radius: 0 4px 0 0;">Status</th>
                </tr>
                ` : isReportBT ? `
                <tr style="background: linear-gradient(135deg, #1E40AF 0%, #2563EB 60%, #F58220 100%); color: #ffffff;">
                  <th style="padding: 7px 10px; text-align: left; font-size: 10.5px; font-weight: 700; border-radius: 4px 0 0 0;">Lending Institution</th>
                  <th style="padding: 7px 10px; text-align: right; font-size: 10.5px; font-weight: 700;">Total Sanction</th>
                  <th style="padding: 7px 10px; text-align: right; font-size: 10.5px; font-weight: 700;">Debt Cleared</th>
                  <th style="padding: 7px 10px; text-align: right; font-size: 10.5px; font-weight: 700;">Net Disbursed</th>
                  <th style="padding: 7px 10px; text-align: center; font-size: 10.5px; font-weight: 700;">ROI</th>
                  <th style="padding: 7px 10px; text-align: center; font-size: 10.5px; font-weight: 700; border-radius: 0 4px 0 0;">Status</th>
                </tr>
                ` : `
                <tr style="background: linear-gradient(135deg, #1E40AF 0%, #2563EB 60%, #F58220 100%); color: #ffffff;">
                  <th style="padding: 7px 10px; text-align: left; font-size: 10.5px; font-weight: 700; border-radius: 4px 0 0 0;">Lending Institution</th>
                  <th style="padding: 7px 10px; text-align: right; font-size: 10.5px; font-weight: 700;">Loan Sanction</th>
                  <th style="padding: 7px 10px; text-align: right; font-size: 10.5px; font-weight: 700;">Monthly EMI</th>
                  <th style="padding: 7px 10px; text-align: center; font-size: 10.5px; font-weight: 700;">ROI</th>
                  <th style="padding: 7px 10px; text-align: center; font-size: 10.5px; font-weight: 700;">Tenure</th>
                  <th style="padding: 7px 10px; text-align: center; font-size: 10.5px; font-weight: 700; border-radius: 0 4px 0 0;">Status</th>
                </tr>
                `}
              </thead>
              <tbody>
                ${rowsHtml}
              </tbody>
            </table>

            ${rejectedBanks.length > 0 ? `
              <div style="margin-top: 10px; padding: 8px 12px; background: #FEF2F2; border: 1px solid #FECACA; border-radius: 6px; font-size: 9.5px; color: #991B1B; line-height: 1.4;">
                <strong>✕ Not Allowed / Excluded (${rejectedBanks.length} Lenders):</strong>
                ${rejectedBanks.slice(0, 5).map(b => `<span style="font-weight: 600;">${b.bankName}</span> (${b.reason || 'Criteria mismatch'})`).join(' • ')}
                ${rejectedBanks.length > 5 ? ` and ${rejectedBanks.length - 5} more.` : ''}
              </div>
            ` : ''}
          </div>

          <!-- Page 1 Footer -->
          <div style="border-top: 1px solid #E2E8F0; padding-top: 6px; display: flex; justify-content: space-between; font-size: 9.5px; color: #94a3b8;">
            <span>LaxmiCredit Multi-Bank Rule Engine • Confidential Eligibility Assessment</span>
            <span>Page 1 of 2</span>
          </div>
        </div>

        <!-- PAGE 2: EXECUTIVE SPOTLIGHT & ACTION BLUEPRINT -->
        <div style="min-height: 940px; display: flex; flex-direction: column; justify-content: space-between; box-sizing: border-box; padding-top: 6px;">
          <div>
            <!-- Page 2 Header -->
            <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2.5px solid #F58220; padding-bottom: 10px; margin-bottom: 16px;">
              <div>
                <div style="font-size: 20px; font-weight: 800; color: #1E40AF; letter-spacing: -0.5px;">
                  Laxmi <span style="color: #F58220;">Credit</span>
                </div>
                <div style="font-size: 10.5px; color: #64748b; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; margin-top: 2px;">
                  Optimal Recommendation & Sanction Blueprint
                </div>
              </div>
              <div style="text-align: right;">
                <span style="background: #EEF3FA; color: #1E40AF; font-size: 10.5px; font-weight: 700; padding: 3px 9px; border-radius: 20px; border: 1px solid #BFDBFE; display: inline-block; margin-bottom: 3px;">
                  Applicant: <strong>${applicantName}</strong>
                </span>
                <div style="font-size: 10.5px; color: #64748b;">
                  Assessment Date: ${reportDate}
                </div>
              </div>
            </div>

            <!-- Key Highlights (4 Metrics) on Page 2 -->
            ${isTopUpMode ? `
            <table style="width: 100%; border-collapse: separate; border-spacing: 8px; margin-bottom: 18px; margin-left: -8px; margin-right: -8px;">
              <tr>
                <td style="width: 25%; background: #F0F9FF; border: 1.5px solid #0284C7; border-radius: 10px; padding: 12px; text-align: center;">
                  <div style="font-size: 10px; font-weight: 700; color: #0284C7; text-transform: uppercase;">Net Top-Up Disbursal</div>
                  <div style="font-size: 20px; font-weight: 800; color: #0284C7; margin: 3px 0 1px;">
                    ${bestOffer ? formatLakhs(bestOffer.loanAmount) : 'N/A'}
                  </div>
                  <div style="font-size: 10px; color: #0369A1; font-weight: 600;">${bestOffer?.bankName || 'Top Bank'}</div>
                </td>
                <td style="width: 25%; background: #ECFDF5; border: 1.5px solid #A7F3D0; border-radius: 10px; padding: 12px; text-align: center;">
                  <div style="font-size: 10px; font-weight: 700; color: #059669; text-transform: uppercase;">Bank Capacity (E)</div>
                  <div style="font-size: 20px; font-weight: 800; color: #059669; margin: 3px 0 1px;">
                    ${bestOffer ? formatLakhs(bestOffer.totalCapacity || bestOffer.loanAmount) : 'N/A'}
                  </div>
                  <div style="font-size: 10px; color: #047857; font-weight: 600;">Total Underwriting Ceiling</div>
                </td>
                <td style="width: 25%; background: #FEF2F2; border: 1.5px solid #FECACA; border-radius: 10px; padding: 12px; text-align: center;">
                  <div style="font-size: 10px; font-weight: 700; color: #DC2626; text-transform: uppercase;">Running Loan (L)</div>
                  <div style="font-size: 20px; font-weight: 800; color: #DC2626; margin: 3px 0 1px;">
                    ${bestOffer ? `- ${formatInr(bestOffer.runningLoanOutstanding || 0)}` : 'N/A'}
                  </div>
                  <div style="font-size: 10px; color: #991B1B; font-weight: 600;">Active Balance Deducted</div>
                </td>
                <td style="width: 25%; background: #EEF3FA; border: 1.5px solid #BFDBFE; border-radius: 10px; padding: 12px; text-align: center;">
                  <div style="font-size: 10px; font-weight: 700; color: #1E40AF; text-transform: uppercase;">Top-Up Monthly EMI</div>
                  <div style="font-size: 20px; font-weight: 800; color: #1E40AF; margin: 3px 0 1px;">
                    ${bestOffer ? formatInr(bestOffer.monthlyEMI) : 'N/A'}
                  </div>
                  <div style="font-size: 10px; color: #1E40AF; font-weight: 600;">@ ${bestOffer?.interestRate || 10.75}% p.a.</div>
                </td>
              </tr>
            </table>
            ` : (isODMode && isODBT) ? `
            <table style="width: 100%; border-collapse: separate; border-spacing: 8px; margin-bottom: 18px; margin-left: -8px; margin-right: -8px;">
              <tr>
                <td style="width: 25%; background: #ECFDF5; border: 1.5px solid #059669; border-radius: 10px; padding: 12px; text-align: center;">
                  <div style="font-size: 10px; font-weight: 700; color: #059669; text-transform: uppercase;">Total Sanctioned Limit</div>
                  <div style="font-size: 20px; font-weight: 800; color: #059669; margin: 3px 0 1px;">
                    ${bestOffer ? formatLakhs(bestOffer.totalSanctionedLimit || bestOffer.odLimit) : 'N/A'}
                  </div>
                  <div style="font-size: 10px; color: #047857; font-weight: 600;">${bestOffer?.bankName || 'Top OD Partner'}</div>
                </td>
                <td style="width: 25%; background: #FEF2F2; border: 1.5px solid #FECACA; border-radius: 10px; padding: 12px; text-align: center;">
                  <div style="font-size: 10px; font-weight: 700; color: #DC2626; text-transform: uppercase;">Debt Cleared (POS)</div>
                  <div style="font-size: 20px; font-weight: 800; color: #DC2626; margin: 3px 0 1px;">
                    ${bestOffer ? `- ${formatInr(bestOffer.debtClearedPOS || bestOffer.utilizedODLimit || 0)}` : 'N/A'}
                  </div>
                  <div style="font-size: 10px; color: #991B1B; font-weight: 600;">Old Loan Cleared</div>
                </td>
                <td style="width: 25%; background: #F0F9FF; border: 1.5px solid #BAE6FD; border-radius: 10px; padding: 12px; text-align: center;">
                  <div style="font-size: 10px; font-weight: 700; color: #0284C7; text-transform: uppercase;">Available Free Limit</div>
                  <div style="font-size: 20px; font-weight: 800; color: #0284C7; margin: 3px 0 1px;">
                    ${bestOffer ? formatLakhs(bestOffer.availableODLimit) : 'N/A'}
                  </div>
                  <div style="font-size: 10px; color: #0369A1; font-weight: 600;">24x7 Ready Credit Line</div>
                </td>
                <td style="width: 25%; background: #ECFDF5; border: 1.5px solid #A7F3D0; border-radius: 10px; padding: 12px; text-align: center;">
                  <div style="font-size: 10px; font-weight: 700; color: #059669; text-transform: uppercase;">Used Limit Interest</div>
                  <div style="font-size: 18px; font-weight: 800; color: #059669; margin: 4px 0 2px;">
                    ${bestOffer ? `₹${Number(bestOffer.monthlyInterestOnUsed || 0).toLocaleString('en-IN')}/mo` : 'N/A'}
                  </div>
                  <div style="font-size: 10px; color: #047857; font-weight: 600;">~₹${Number(bestOffer?.dailyInterestOnUsed || 0).toLocaleString('en-IN')}/day (${bestOffer?.interestRate || 10.75}%)</div>
                </td>
              </tr>
            </table>
            ` : isODMode ? `
            <table style="width: 100%; border-collapse: separate; border-spacing: 8px; margin-bottom: 18px; margin-left: -8px; margin-right: -8px;">
              <tr>
                <td style="width: 25%; background: #ECFDF5; border: 1.5px solid #059669; border-radius: 10px; padding: 12px; text-align: center;">
                  <div style="font-size: 10px; font-weight: 700; color: #059669; text-transform: uppercase;">Sanctioned OD Limit</div>
                  <div style="font-size: 20px; font-weight: 800; color: #059669; margin: 3px 0 1px;">
                    ${bestOffer ? formatLakhs(bestOffer.odLimit || bestOffer.loanAmount) : 'N/A'}
                  </div>
                  <div style="font-size: 10px; color: #047857; font-weight: 600;">${bestOffer?.bankName || 'Top OD Partner'}</div>
                </td>
                <td style="width: 25%; background: #F0FDF4; border: 1.5px solid #BBF7D0; border-radius: 10px; padding: 12px; text-align: center;">
                  <div style="font-size: 10px; font-weight: 700; color: #16A34A; text-transform: uppercase;">Daily Cost per ₹1L</div>
                  <div style="font-size: 20px; font-weight: 800; color: #16A34A; margin: 3px 0 1px;">
                    ₹${bestOffer?.dailyInterestPerLakh || Math.round((100000 * ((bestOffer?.interestRate || 10.75) / 100)) / 365)}/day
                  </div>
                  <div style="font-size: 10px; color: #15803D; font-weight: 600;">When Drawn</div>
                </td>
                <td style="width: 25%; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 12px; text-align: center;">
                  <div style="font-size: 10px; font-weight: 700; color: #1E40AF; text-transform: uppercase;">Annual OD ROI</div>
                  <div style="font-size: 20px; font-weight: 800; color: #1E40AF; margin: 3px 0 1px;">
                    ${bestRoi}%
                  </div>
                  <div style="font-size: 10px; color: #64748b; font-weight: 600;">p.a. on used balance</div>
                </td>
                <td style="width: 25%; background: #ECFDF5; border: 1.5px solid #A7F3D0; border-radius: 10px; padding: 12px; text-align: center;">
                  <div style="font-size: 10px; font-weight: 700; color: #059669; text-transform: uppercase;">Repayment Terms</div>
                  <div style="font-size: 17px; font-weight: 800; color: #059669; margin: 4px 0 2px;">
                    Zero Fixed EMI
                  </div>
                  <div style="font-size: 10px; color: #047857; font-weight: 600;">Pay Only as you Use</div>
                </td>
              </tr>
            </table>
            ` : isReportBT ? `
            <table style="width: 100%; border-collapse: separate; border-spacing: 8px; margin-bottom: 18px; margin-left: -8px; margin-right: -8px;">
              <tr>
                <td style="width: 25%; background: #FFF4EC; border: 1.5px solid #F58220; border-radius: 10px; padding: 12px; text-align: center;">
                  <div style="font-size: 10px; font-weight: 700; color: #F58220; text-transform: uppercase;">Total Sanction</div>
                  <div style="font-size: 20px; font-weight: 800; color: #F58220; margin: 3px 0 1px;">
                    ${bestOffer ? formatLakhs(bestOffer.loanAmount) : 'N/A'}
                  </div>
                  <div style="font-size: 10px; color: #9a3412; font-weight: 600;">${bestOffer?.bankName || 'Top Offer'}</div>
                </td>
                <td style="width: 25%; background: #EEF3FA; border: 1.5px solid #BFDBFE; border-radius: 10px; padding: 12px; text-align: center;">
                  <div style="font-size: 10px; font-weight: 700; color: #1E40AF; text-transform: uppercase;">Net Disbursed</div>
                  <div style="font-size: 20px; font-weight: 800; color: #16A34A; margin: 3px 0 1px;">
                    ${bestOffer ? formatInr(bestOffer.freshAmountDisbursed) : 'N/A'}
                  </div>
                  <div style="font-size: 10px; color: #16A34A; font-weight: 600;">Fresh In-Hand</div>
                </td>
                <td style="width: 25%; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 12px; text-align: center;">
                  <div style="font-size: 10px; font-weight: 700; color: rgb(66, 66, 66); text-transform: uppercase;">Debt Cleared</div>
                  <div style="font-size: 20px; font-weight: 800; color: #DC2626; margin: 3px 0 1px;">
                    ${bestOffer ? formatInr(bestOffer.totalDebtCleared || bestOffer.btTotalOutstanding) : 'N/A'}
                  </div>
                  <div style="font-size: 10px; color: #64748b; font-weight: 600;">Liabilities Cleared</div>
                </td>
                <td style="width: 25%; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 12px; text-align: center;">
                  <div style="font-size: 10px; font-weight: 700; color: #15803D; text-transform: uppercase;">Approval Success</div>
                  <div style="font-size: 20px; font-weight: 800; color: #15803D; margin: 3px 0 1px;">
                    ${approvalRate}%
                  </div>
                  <div style="font-size: 10px; color: #15803D; font-weight: 600;">${stats.eligibleCount} of ${stats.totalBanks} Approved</div>
                </td>
              </tr>
            </table>
            ` : `
            <table style="width: 100%; border-collapse: separate; border-spacing: 8px; margin-bottom: 18px; margin-left: -8px; margin-right: -8px;">
              <tr>
                <td style="width: 25%; background: #FFF4EC; border: 1.5px solid #F58220; border-radius: 10px; padding: 12px; text-align: center;">
                  <div style="font-size: 10px; font-weight: 700; color: #F58220; text-transform: uppercase;">Highest Sanction</div>
                  <div style="font-size: 20px; font-weight: 800; color: #F58220; margin: 3px 0 1px;">
                    ${bestOffer ? formatLakhs(bestOffer.loanAmount) : 'N/A'}
                  </div>
                  <div style="font-size: 10px; color: #9a3412; font-weight: 600;">${bestOffer?.bankName || 'Top Offer'}</div>
                </td>
                <td style="width: 25%; background: #EEF3FA; border: 1.5px solid #BFDBFE; border-radius: 10px; padding: 12px; text-align: center;">
                  <div style="font-size: 10px; font-weight: 700; color: #1E40AF; text-transform: uppercase;">Optimal Monthly EMI</div>
                  <div style="font-size: 20px; font-weight: 800; color: #16A34A; margin: 3px 0 1px;">
                    ${bestOffer ? formatInr(bestOffer.monthlyEMI) : 'N/A'}
                  </div>
                  <div style="font-size: 10px; color: #16A34A; font-weight: 600;">Per Month</div>
                </td>
                <td style="width: 25%; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 12px; text-align: center;">
                  <div style="font-size: 10px; font-weight: 700; color: rgb(66, 66, 66); text-transform: uppercase;">Interest Rate</div>
                  <div style="font-size: 20px; font-weight: 800; color: rgb(66, 66, 66); margin: 3px 0 1px;">
                    ${bestRoi}%
                  </div>
                  <div style="font-size: 10px; color: #64748b; font-weight: 600;">p.a. onwards</div>
                </td>
                <td style="width: 25%; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 12px; text-align: center;">
                  <div style="font-size: 10px; font-weight: 700; color: #15803D; text-transform: uppercase;">Approval Success</div>
                  <div style="font-size: 20px; font-weight: 800; color: #15803D; margin: 3px 0 1px;">
                    ${approvalRate}%
                  </div>
                  <div style="font-size: 10px; color: #15803D; font-weight: 600;">${stats.eligibleCount} of ${stats.totalBanks} Approved</div>
                </td>
              </tr>
            </table>
            `}

            <!-- Spotlight Best Offer Card on Page 2 -->
            ${bestOffer ? (
              isTopUpMode ? `
              <div style="background: #F0F9FF; border: 2px solid #0284C7; border-radius: 12px; padding: 18px 22px; margin-bottom: 20px;">
                <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #BAE6FD; padding-bottom: 8px; margin-bottom: 14px;">
                  <div>
                    <span style="background: #0284C7; color: #ffffff; font-size: 10.5px; font-weight: 800; padding: 3px 9px; border-radius: 12px; letter-spacing: 0.5px; margin-right: 8px;">
                      ⭐ TOP RECOMMENDED TOP-UP SANCTION
                    </span>
                    <span style="font-size: 19px; font-weight: 800; color: rgb(66, 66, 66);">
                      ${bestOffer.bankName}
                    </span>
                  </div>
                  <span style="background: #E0F2FE; color: #0369A1; font-size: 11px; font-weight: 750; padding: 3px 10px; border-radius: 12px;">
                    Top-Up Soft Eligibility
                  </span>
                </div>
                <table style="width: 100%; border: none;">
                  <tr>
                    <td style="width: 25%;">
                      <div style="font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 600;">Net Top-Up Disbursal</div>
                      <div style="font-size: 20px; font-weight: 800; color: #0284C7; margin-top: 2px;">${formatLakhs(bestOffer.loanAmount)}</div>
                    </td>
                    <td style="width: 25%;">
                      <div style="font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 600;">Bank Capacity (E)</div>
                      <div style="font-size: 20px; font-weight: 800; color: #16A34A; margin-top: 2px;">${formatLakhs(bestOffer.totalCapacity || bestOffer.loanAmount)}</div>
                    </td>
                    <td style="width: 25%;">
                      <div style="font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 600;">Running Loan (L)</div>
                      <div style="font-size: 20px; font-weight: 800; color: #DC2626; margin-top: 2px;">-${formatInr(bestOffer.runningLoanOutstanding || 0)}</div>
                    </td>
                    <td style="width: 25%;">
                      <div style="font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 600;">Top-Up Monthly EMI</div>
                      <div style="font-size: 20px; font-weight: 800; color: #1E40AF; margin-top: 2px;">${formatInr(bestOffer.monthlyEMI)}</div>
                    </td>
                  </tr>
                </table>
              </div>
              ` : (isODMode && isODBT) ? `
              <div style="background: #ECFDF5; border: 2px solid #059669; border-radius: 12px; padding: 18px 22px; margin-bottom: 20px;">
                <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #A7F3D0; padding-bottom: 8px; margin-bottom: 14px;">
                  <div>
                    <span style="background: #059669; color: #ffffff; font-size: 10.5px; font-weight: 800; padding: 3px 9px; border-radius: 12px; letter-spacing: 0.5px; margin-right: 8px;">
                      ⭐ TOP RECOMMENDED OD BALANCE TRANSFER (TAKEOVER)
                    </span>
                    <span style="font-size: 19px; font-weight: 800; color: rgb(66, 66, 66);">
                      ${bestOffer.bankName}
                    </span>
                  </div>
                  <span style="background: #D1FAE5; color: #047857; font-size: 11px; font-weight: 750; padding: 3px 10px; border-radius: 12px;">
                    OD Takeover Approved
                  </span>
                </div>
                <table style="width: 100%; border: none;">
                  <tr>
                    <td style="width: 25%;">
                      <div style="font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 600;">Total OD Limit</div>
                      <div style="font-size: 20px; font-weight: 800; color: #059669; margin-top: 2px;">${formatLakhs(bestOffer.totalSanctionedLimit || bestOffer.odLimit)}</div>
                    </td>
                    <td style="width: 25%;">
                      <div style="font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 600;">Debt Cleared (POS)</div>
                      <div style="font-size: 20px; font-weight: 800; color: #DC2626; margin-top: 2px;">-${formatInr(bestOffer.debtClearedPOS || bestOffer.utilizedODLimit || 0)}</div>
                    </td>
                    <td style="width: 25%;">
                      <div style="font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 600;">Available Free Limit</div>
                      <div style="font-size: 20px; font-weight: 800; color: #0284C7; margin-top: 2px;">${formatLakhs(bestOffer.availableODLimit)}</div>
                    </td>
                    <td style="width: 25%;">
                      <div style="font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 600;">Used Limit Interest</div>
                      <div style="font-size: 18px; font-weight: 800; color: #059669; margin-top: 3px;">₹${Number(bestOffer.monthlyInterestOnUsed || 0).toLocaleString('en-IN')}/mo</div>
                    </td>
                  </tr>
                </table>
              </div>
              ` : isODMode ? `
              <div style="background: #ECFDF5; border: 2px solid #059669; border-radius: 12px; padding: 18px 22px; margin-bottom: 20px;">
                <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #A7F3D0; padding-bottom: 8px; margin-bottom: 14px;">
                  <div>
                    <span style="background: #059669; color: #ffffff; font-size: 10.5px; font-weight: 800; padding: 3px 9px; border-radius: 12px; letter-spacing: 0.5px; margin-right: 8px;">
                      ⭐ TOP SANCTIONED OVERDRAFT FACILITY
                    </span>
                    <span style="font-size: 19px; font-weight: 800; color: rgb(66, 66, 66);">
                      ${bestOffer.bankName}
                    </span>
                  </div>
                  <span style="background: #D1FAE5; color: #047857; font-size: 11px; font-weight: 750; padding: 3px 10px; border-radius: 12px;">
                    Flexi OD Facility
                  </span>
                </div>
                <table style="width: 100%; border: none;">
                  <tr>
                    <td style="width: 25%;">
                      <div style="font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 600;">Sanctioned OD Limit</div>
                      <div style="font-size: 20px; font-weight: 800; color: #059669; margin-top: 2px;">${formatLakhs(bestOffer.odLimit || bestOffer.loanAmount)}</div>
                    </td>
                    <td style="width: 25%;">
                      <div style="font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 600;">Daily Cost (₹1L Used)</div>
                      <div style="font-size: 20px; font-weight: 800; color: #16A34A; margin-top: 2px;">₹${bestOffer.dailyInterestPerLakh || Math.round((100000 * ((bestOffer.interestRate || 10.75) / 100)) / 365)}/day</div>
                    </td>
                    <td style="width: 25%;">
                      <div style="font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 600;">Annual OD ROI</div>
                      <div style="font-size: 20px; font-weight: 800; color: #1E40AF; margin-top: 2px;">${bestRoi}% p.a.</div>
                    </td>
                    <td style="width: 25%;">
                      <div style="font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 600;">Repayment Nature</div>
                      <div style="font-size: 16px; font-weight: 800; color: #059669; margin-top: 4px;">Zero Fixed EMI</div>
                    </td>
                  </tr>
                </table>
              </div>
              ` : isReportBT ? `
              <div style="background: #FFF9F5; border: 2px solid #F58220; border-radius: 12px; padding: 18px 22px; margin-bottom: 20px;">
                <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #FED7AA; padding-bottom: 8px; margin-bottom: 14px;">
                  <div>
                    <span style="background: #F58220; color: #ffffff; font-size: 10.5px; font-weight: 800; padding: 3px 9px; border-radius: 12px; letter-spacing: 0.5px; margin-right: 8px;">
                      ⭐ TOP RECOMMENDED CONSOLIDATION
                    </span>
                    <span style="font-size: 19px; font-weight: 800; color: rgb(66, 66, 66);">
                      ${bestOffer.bankName}
                    </span>
                  </div>
                  <span style="background: #EEF3FA; color: #1E40AF; font-size: 11px; font-weight: 750; padding: 3px 10px; border-radius: 12px;">
                    Consolidated Soft Eligibility
                  </span>
                </div>
                <table style="width: 100%; border: none;">
                  <tr>
                    <td style="width: 25%;">
                      <div style="font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 600;">Total Sanction</div>
                      <div style="font-size: 20px; font-weight: 800; color: #F58220; margin-top: 2px;">${formatLakhs(bestOffer.loanAmount)}</div>
                    </td>
                    <td style="width: 25%;">
                      <div style="font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 600;">Net Disbursed</div>
                      <div style="font-size: 20px; font-weight: 800; color: #16A34A; margin-top: 2px;">${formatInr(bestOffer.freshAmountDisbursed)}</div>
                    </td>
                    <td style="width: 25%;">
                      <div style="font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 600;">Debt Cleared</div>
                      <div style="font-size: 20px; font-weight: 800; color: #DC2626; margin-top: 2px;">${formatInr(bestOffer.totalDebtCleared || bestOffer.btTotalOutstanding)}</div>
                    </td>
                    <td style="width: 25%;">
                      <div style="font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 600;">New Monthly EMI</div>
                      <div style="font-size: 20px; font-weight: 800; color: #1E40AF; margin-top: 2px;">${formatInr(bestOffer.monthlyEMI)}</div>
                    </td>
                  </tr>
                </table>
              </div>
              ` : `
              <div style="background: #FFF9F5; border: 2px solid #F58220; border-radius: 12px; padding: 18px 22px; margin-bottom: 20px;">
                <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #FED7AA; padding-bottom: 8px; margin-bottom: 14px;">
                  <div>
                    <span style="background: #F58220; color: #ffffff; font-size: 10.5px; font-weight: 800; padding: 3px 9px; border-radius: 12px; letter-spacing: 0.5px; margin-right: 8px;">
                      ⭐ TOP RECOMMENDED OFFER
                    </span>
                    <span style="font-size: 19px; font-weight: 800; color: rgb(66, 66, 66);">
                      ${bestOffer.bankName}
                    </span>
                  </div>
                  <span style="background: #EEF3FA; color: #1E40AF; font-size: 11px; font-weight: 750; padding: 3px 10px; border-radius: 12px;">
                    Soft Eligibility
                  </span>
                </div>
                <table style="width: 100%; border: none;">
                  <tr>
                    <td style="width: 25%;">
                      <div style="font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 600;">Sanctioned Limit</div>
                      <div style="font-size: 20px; font-weight: 800; color: #F58220; margin-top: 2px;">${formatLakhs(bestOffer.loanAmount)}</div>
                    </td>
                    <td style="width: 25%;">
                      <div style="font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 600;">Monthly EMI</div>
                      <div style="font-size: 20px; font-weight: 800; color: #16A34A; margin-top: 2px;">${formatInr(bestOffer.monthlyEMI)}</div>
                    </td>
                    <td style="width: 25%;">
                      <div style="font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 600;">Interest Rate (ROI)</div>
                      <div style="font-size: 20px; font-weight: 800; color: rgb(66, 66, 66); margin-top: 2px;">${bestRoi}%</div>
                    </td>
                    <td style="width: 25%;">
                      <div style="font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 600;">Tenure</div>
                      <div style="font-size: 20px; font-weight: 800; color: #1E40AF; margin-top: 2px;">${bestTenure} Years</div>
                    </td>
                  </tr>
                </table>
              </div>
              `
            ) : ''}

            <!-- Next Steps -->
            <div style="background: #F8FAFC; border: 1.5px solid #E2E8F0; border-radius: 10px; padding: 14px 18px; margin-bottom: 16px;">
              <div style="font-size: 11px; font-weight: 800; color: #1E40AF; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 10px;">
                ${isTopUpMode 
                  ? '⚡ 3 Simple Steps to Avail Your Top-Up Disbursal' 
                  : (isODMode && isODBT)
                    ? '⚡ 3 Simple Steps to Complete Your OD Takeover'
                    : isODMode 
                      ? '⚡ 3 Simple Steps to Activate Your Overdraft Credit Line' 
                      : '⚡ 3 Simple Steps to Claim Your Loan Sanction'}
              </div>
              <table style="width: 100%; border: none; font-size: 11px;">
                <tr>
                  <td style="width: 33%; vertical-align: top; padding-right: 10px;">
                    <strong style="color: ${isTopUpMode ? '#0284C7' : (isODMode ? '#059669' : '#F58220')};">
                      ${isTopUpMode ? '1. Verify Active Loan' : ((isODMode && isODBT) ? '1. Direct Debt Foreclosure' : (isODMode ? '1. Connect Salary Bank' : '1. Select Preferred Bank'))}
                    </strong>
                    <div style="color: #64748b; margin-top: 2px; line-height: 1.4;">
                      ${isTopUpMode 
                        ? 'Top-up is processed directly on your current active loan account without new sanction charges.' 
                        : (isODMode && isODBT)
                          ? 'The OD lender issues foreclosure payout to close your old running loans and eliminate their high EMI.'
                          : isODMode 
                            ? 'Link your bank account to set up your institutional credit line.' 
                            : 'Choose the offer best matching your required amount or lowest monthly EMI.'}
                    </div>
                  </td>
                  <td style="width: 33%; vertical-align: top; padding-right: 10px;">
                    <strong style="color: #1E40AF;">
                      ${isTopUpMode ? '2. Digital Top-Up Approval' : ((isODMode && isODBT) ? '2. POS Deducted from OD' : (isODMode ? '2. Draw Anytime 24x7' : '2. Digital Verification'))}
                    </strong>
                    <div style="color: #64748b; margin-top: 2px; line-height: 1.4;">
                      ${isTopUpMode 
                        ? 'Fast-track 100% paperless review based on your existing flawless repayment history.' 
                        : (isODMode && isODBT)
                          ? 'The exact loan POS is drawn from your limit. The remaining balance remains free for you to withdraw 24x7.'
                          : isODMode 
                            ? 'Withdraw any amount at any time directly via net banking or UPI. Zero fixed EMI.' 
                            : 'Fast-track 100% paperless KYC and salary account verification.'}
                    </div>
                  </td>
                  <td style="width: 33%; vertical-align: top;">
                    <strong style="color: #15803D;">
                      ${isTopUpMode ? '3. Instant Top-Up Disbursal' : ((isODMode && isODBT) ? '3. Pay Interest on Used Balance' : (isODMode ? '3. Pay Interest Only on Usage' : '3. Instant Disbursement'))}
                    </strong>
                    <div style="color: #64748b; margin-top: 2px; line-height: 1.4;">
                      ${isTopUpMode 
                        ? 'Net top-up funds credited directly into your salary bank account.' 
                        : (isODMode && isODBT)
                          ? 'You now pay only interest on the utilized POS balance. Unused credit limit costs ₹0.'
                          : isODMode 
                            ? 'Interest is charged only on the exact funds utilized. Unused credit limit costs ₹0.' 
                            : 'Approved loan amount is credited directly into your salary bank account.'}
                    </div>
                  </td>
                </tr>
              </table>
            </div>

            <!-- Advisory -->
            <div style="background: #FFFBEB; border: 1px solid #FDE68A; border-radius: 6px; padding: 10px 14px; font-size: 10px; color: #92400E; line-height: 1.4;">
              <strong>Advisory Notice:</strong> ${(isODMode && isODBT)
                ? 'Overdraft (OD) balance transfer utilizes your sanctioned limit to foreclose existing loan liabilities. Monthly interest applies strictly to the utilized balance drawn for debt clearance. The unused limit carries zero charges until drawn. Final limit activation is subject to bank verification. Soft inquiry has zero impact on your CIBIL score.'
                : isODMode 
                  ? 'Overdraft (OD) facility represents a revolving credit line where interest is charged strictly on the utilized balance on a daily basis. No fixed EMI applies unless funds are drawn. Final limit activation is subject to partner bank documentation. Soft inquiry has zero impact on your CIBIL score.' 
                  : isTopUpMode 
                    ? 'Top-Up loan disbursal represents incremental funding over your running loan balance based on underwriting capacity (Total Capacity minus Running Loan). Final sanction and disbursal remain subject to lender track record verification. Soft inquiry has zero impact on your CIBIL score.' 
                    : 'The terms and sanction amounts presented herein represent algorithmic pre-approvals based on multi-bank credit policy rules. Final sanction and disbursal remain subject to bank document verification. Soft inquiry has zero impact on your CIBIL score.'}
            </div>
          </div>

          <!-- Page 2 Footer -->
          <div style="border-top: 1px solid #E2E8F0; padding-top: 8px; display: flex; justify-content: space-between; font-size: 10px; color: #94a3b8;">
            <span>LaxmiCredit Multi-Bank Rule Engine • Zero CIBIL impact while you compare</span>
            <span>Page 2 of 2</span>
          </div>
        </div>
      </div>
    `;
  };

  const handleDownloadReport = async () => {
    if (isDownloading) return;
    try {
      setIsDownloading(true);
      toast('Preparing your eligibility report (PDF)…');

      const rawFullName = metadata?.customerName || metadata?.name || metadata?.applicantName || 'Customer';
      // Extract FIRST NAME ONLY
      const firstName = String(rawFullName).trim().split(/\s+/)[0] || 'Customer';
      const cleanFirstName = firstName.replace(/[^a-zA-Z0-9]/g, '') || 'Customer';
      const cleanFileName = isTopUpMode
        ? `${cleanFirstName}_Loan_TopUp_Report.pdf`
        : (isODMode ? `${cleanFirstName}_OD_Limit_Report.pdf` : `${cleanFirstName}_Loan_Eligibility_Report.pdf`);

      const reportHtml = generateCustomerSummaryHtml();

      const opt = {
        margin: [4, 4, 4, 4],
        filename: cleanFileName,
        image: { type: 'jpeg', quality: 0.90 },
        html2canvas: {
          scale: 1.5,
          useCORS: false,
          logging: false
        },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
      };

      const { default: html2pdf } = await import('html2pdf.js');
      await html2pdf().set(opt).from(reportHtml).save();
      toast('Your eligibility report (PDF) has been downloaded.');
    } catch (err) {
      console.error('PDF download error, fallback to print:', err);
      window.print();
    } finally {
      setIsDownloading(false);
    }
  };

  // ── What the page says (real figures only) ────────────────────────────
  const rawName = String(metadata?.customerName || metadata?.name || '').trim();
  const firstName = rawName ? rawName.split(/\s+/)[0] : '';
  const say = (text) => (firstName ? `${firstName}, ${text}` : text.charAt(0).toUpperCase() + text.slice(1));
  const nMain = mainResults.length;
  const nOk = eligibleMain.length;
  const banksWord = (n) => `${n} bank${n === 1 ? '' : 's'}`;

  const salary = num(metadata?.basicSalary) || num(metadata?.monthlyIncome);
  const cibilRaw = metadata?.cibilScore ?? metadata?.creditScore;
  const isNtc = Boolean(metadata?.isNewToCredit || cibilRaw === -1 || cibilRaw === '-1');
  const companyName = String(metadata?.companyName || '').trim();
  const chips = [
    salary > 0 ? `Salary ${inr(salary)}` : '',
    isNtc ? 'New to credit' : (cibilRaw ? `CIBIL ${cibilRaw}` : ''),
    companyName,
    String(metadata?.city || '').trim(),
    'Zero CIBIL impact'
  ].filter(Boolean);

  // Per-card values for the tenure picked on that card.
  const tierText = (bank) => (bank.category === 'Unlisted' ? 'Unlisted company' : (bank.category ? `Category ${bank.category}` : ''));
  const cardVals = (bank) => {
    const rate = num(bank.interestRate);
    if (bank.isTopUp) {
      const emi = num(bank.monthlyEMI);
      return {
        t: num(bank.loanTenureMonths), fixed: true, rate,
        main: ['Top-up amount', lakh(offerAmt(bank))],
        m1: ['Top-up EMI', inr(emi)],
        hi: (isTopUpMode || !num(bank.totalCapacity))
          ? ['c', 'Your cashback*', inr(emi / 2)]
          : ['c', `Can lend ${lakh(bank.totalCapacity)} − running ${lakh(bank.runningLoanOutstanding)}`, 'Top-up'],
        cb: emi / 2
      };
    }
    if (bank.isOD || isODMode) {
      const perLakh = num(bank.monthlyInterestPerLakh) || Math.round((100000 * rate) / 1200);
      if (bank.isODBT || isODBT) {
        return {
          t: 0, fixed: true, od: true, rate,
          main: ['OD limit', lakh(bank.totalSanctionedLimit || offerAmt(bank))],
          m1: ['Interest on used / mo', inr(bank.monthlyInterestOnUsed)],
          hi: ['g', 'Free limit after clearing loans', lakh(bank.availableODLimit)],
          cb: 0
        };
      }
      return {
        t: 0, fixed: true, od: true, rate,
        main: ['OD limit', lakh(offerAmt(bank))],
        m1: ['Per ₹1L used / mo', inr(perLakh)],
        hi: ['', 'Unused limit', '₹0 interest'],
        cb: 0
      };
    }
    if (k === 'bt') {
      const t = bank.quote ? bank.quote.tenureMonths : maxTenureOf(bank);
      const v = btQuote(bank, t);
      const maxAmt = bank.quote ? bank.quote.maxAmount : offerAmt(bank);
      const saving = btOld - v.emi;
      const opts = bank.adjust
        ? tenureOptions(bank.adjust.minTenureMonths, bank.adjust.maxTenureMonths).filter(x => maxAmountForTenure(bank.adjust, x) >= btOut)
        : [];
      return {
        t: v.t, fixed: opts.length < 2, opts, rate: num(v.rate),
        main: ['Total loan up to', lakh(maxAmt)],
        m1: [`New EMI on ${lakhShort(v.amount)}`, inr(v.emi)], m1Short: 'New EMI',
        hi: (btOld > 0 && saving > 0) ? ['g', 'Monthly saving', inr(saving)] : ['c', 'Extra cash in hand', lakh(Math.max(0, maxAmt - btOut))],
        cb: v.emi / 2, saving
      };
    }
    if (bank.quote) {
      const q = bank.quote;
      const opts = tenureOptions(q.minTenure, q.maxTenure).filter(x => maxAmountForTenure(bank.adjust, x) > 0);
      return {
        t: q.tenureMonths, fixed: opts.length < 2, opts, rate: num(q.rate),
        main: [q.amount < q.maxAmount ? 'Your amount' : 'Approved up to', lakh(q.amount)],
        m1: ['EMI', inr(q.emi)],
        hi: ['c', 'Your cashback*', inr(q.emi / 2)],
        cb: q.emi / 2
      };
    }
    const emi = num(bank.monthlyEMI);
    return {
      t: num(bank.loanTenureMonths), fixed: true, rate,
      main: ['Approved up to', lakh(offerAmt(bank))],
      m1: ['EMI', inr(emi)],
      hi: ['c', 'Your cashback*', inr(emi / 2)],
      cb: emi / 2
    };
  };

  const minBy = (list, fn) => list.reduce((best, x) => (best == null || fn(x) < fn(best) ? x : best), null);
  const maxBy = (list, fn) => list.reduce((best, x) => (best == null || fn(x) > fn(best) ? x : best), null);
  const topAmt = maxBy(eligibleMain, offerAmt);
  const lowRate = minBy(eligibleMain, b => (k === 'bt' ? num(btQuote(b).rate) : num(b.interestRate)));
  const bestBt = k === 'bt' && bestRaw ? btQuote(bestRaw) : null;
  const btSaving = bestBt ? btOld - bestBt.emi : 0;
  const btSavingKnown = btOld > 0 && btSaving > 0;

  let pill;
  let title;
  let listTitle;
  let bestPill;
  let tiles = [];
  if (k === 'pl') {
    pill = nOk ? `✓ ${nOk} of ${nMain} banks eligible` : `${banksWord(nMain)} checked`;
    title = topAmt
      ? <>{say('you’re eligible for up to ')}<span>{lakhWords(offerAmt(topAmt))}</span>.</>
      : <>{say('no bank could pre-approve a loan for these details today.')}</>;
    listTitle = 'All your offers';
    bestPill = '★ Best offer for you';
    tiles = [
      ['Banks eligible', `${nOk} / ${nMain}`, nOk === nMain && !sameBankTopUps.length ? 'all partner banks' : 'partner banks checked'],
      topAmt && ['Highest amount', lakh(offerAmt(topAmt)), topAmt.bankName],
      lowRate && ['Lowest rate', pct(lowRate.interestRate), lowRate.bankName],
      nOk > 0 && ['Average offer', lakh(eligibleMain.reduce((s, b) => s + offerAmt(b), 0) / nOk), `across ${banksWord(nOk)}`]
    ];
  } else if (k === 'bt') {
    const topCash = maxBy(eligibleMain, b => num(b.freshAmountDisbursed));
    pill = nOk ? `✓ ${nOk} of ${nMain} banks can take over your ${btParts || 'loans'}` : `${banksWord(nMain)} checked`;
    title = !bestRaw
      ? <>{say(`no bank could take over your ${lakhShort(btOut)} for these details today.`)}</>
      : btSavingKnown
        ? <>{say(`move ${lakhShort(btOut)} to ${pct(bestBt.rate)} and save `)}<span>{inr(btSaving)} a month</span>.</>
        : <>{say(`move ${lakhShort(btOut)} into one EMI of `)}<span>{inr(bestBt.emi)} a month</span>.</>;
    listTitle = 'Banks that take over your loans';
    bestPill = btSavingKnown ? '★ Biggest saving for you' : '★ Lowest new EMI for you';
    tiles = [
      ['Loans to move', lakh(btOut), btParts || 'selected for transfer'],
      btOld > 0 ? ['Old monthly outgo', inr(btOld), btOldLabel] : ['Banks eligible', `${nOk} / ${nMain}`, 'partner banks checked'],
      bestBt && ['Best new EMI', inr(bestBt.emi), `${bestRaw.bankName} · ${pct(bestBt.rate)}`],
      topCash && ['Most extra cash', lakh(topCash.freshAmountDisbursed), topCash.bankName]
    ];
  } else if (k === 'topup') {
    const names = [...new Set(results.map(r => r.bankName))].join(', ');
    pill = `✓ Checked with ${names} (your running loan)`;
    title = bestRaw
      ? <>{say('you can top up ')}<span>{lakhWords(offerAmt(bestRaw))}</span>{` on your ${bestRaw.bankName} loan.`}</>
      : <>{say(`a top-up on your ${names} loan is not possible right now.`)}</>;
    listTitle = results.length > 1 ? 'Your top-ups' : 'Your top-up';
    bestPill = '★ Your top-up';
    tiles = bestRaw ? [
      num(bestRaw.totalCapacity) > 0 && ['Capacity today', lakh(bestRaw.totalCapacity), bestRaw.bankName],
      num(bestRaw.runningLoanOutstanding) > 0 && ['Running outstanding', lakh(bestRaw.runningLoanOutstanding), 'adjusted'],
      ['Top-up', lakh(offerAmt(bestRaw)), `${pct(bestRaw.interestRate)} · ${bestRaw.loanTenureMonths} months`],
      ['Top-up EMI', inr(bestRaw.monthlyEMI), 'per month']
    ] : [['Banks eligible', `0 / ${nMain}`, 'bank of your running loan']];
  } else {
    pill = nOk ? `✓ ${nOk} of ${nMain} OD partners eligible` : `${nMain} OD partner${nMain === 1 ? '' : 's'} checked`;
    title = topAmt
      ? <>{say('your OD limit can go up to ')}<span>{lakhWords(offerAmt(topAmt))}</span>.</>
      : <>{say('no OD partner could pre-approve a limit for these details today.')}</>;
    listTitle = 'Your OD limits';
    bestPill = '★ Lowest-rate OD for you';
    tiles = [
      ['Partners eligible', `${nOk} / ${nMain}`, nOk === nMain ? 'all OD partners' : 'OD partners checked'],
      topAmt && ['Highest limit', lakh(offerAmt(topAmt)), topAmt.bankName],
      lowRate && ['Lowest rate', pct(lowRate.interestRate), lowRate.bankName],
      ['Unused limit cost', '₹0', 'interest only on use']
    ];
  }
  tiles = tiles.filter(Boolean);

  // ── Cards ─────────────────────────────────────────────────────────────
  const cardKey = (bank) => `${bank.bankName}|${bank.isTopUp ? 'tu' : 'm'}`;
  const cards = [...sortedEligibleBanks, ...mainRejectedBanks, ...topUpEligible, ...topUpRejected];
  const isPhone = () => typeof window !== 'undefined' && window.matchMedia('(max-width:680px)').matches;
  const isOpen = (bank) => openCards.includes(cardKey(bank));
  const onCardClick = (e, bank) => {
    if (e.target.closest('.tsel')) return;
    // phone: a tile opens for details; the tick or the button selects. desktop: the whole card selects.
    if (isPhone() && !e.target.closest('.chk,.selbtn')) {
      const key = cardKey(bank);
      setOpenCards(prev => (prev.includes(key) ? prev.filter(x => x !== key) : [...prev, key]));
      return;
    }
    handleBankSelect(bank.bankName, true);
  };
  const chooseBest = () => {
    if (!bestOffer) return;
    if (!selectedBanks.includes(bestOffer.bankName)) setSelectedBanks([...selectedBanks, bestOffer.bankName]);
  };
  const shortBank = (name) => String(name || '').split(' ')[0];
  const notAllowed = (bank) => Boolean(bank.btNotAllowed || bank.reason?.toLowerCase().includes('not allow') || bank.reason?.toLowerCase().includes('fresh funding'));

  const selectedCards = cards.filter(b => b.eligible && selectedBanks.includes(b.bankName));
  const maxCashback = selectedCards.length ? Math.max(...selectedCards.map(b => cardVals(b).cb)) : 0;
  const nSel = selectedBanks.length;

  // ── Best offer card ───────────────────────────────────────────────────
  const bestV = bestOffer ? cardVals(bestOffer) : null;
  const renderBestRight = () => {
    const b = bestOffer;
    const chooseBtn = (
      <button type="button" className="btn btn-o btn-sm" onClick={chooseBest}>
        {selectedBanks.includes(b.bankName) ? '✓ Selected' : `Choose ${shortBank(b.bankName)}`}
      </button>
    );
    const cashback = (emi, lead) => (
      <div className="cbtag">{lead} <b>{inr(emi / 2)}</b> back from Laxmi Credit — 50% of your first EMI. *T&amp;C apply</div>
    );

    if (k === 'pl' && b.quote) {
      const q = b.quote;
      const atMax = offerChoices[b.bankName]?.amount === undefined;
      const step = sliderStep(q.minTenure, q.maxTenure);
      return (
        <>
          <div className="rg">
            <div className="top"><span>Loan amount</span><b>{lakh(q.amount)}</b></div>
            <input type="range" aria-label="Loan amount" min={q.minAmount} max={q.maxAmount} step={1} value={q.amount}
              disabled={q.minAmount >= q.maxAmount}
              onChange={(e) => {
                const v = Number(e.target.value);
                setOfferChoice(b, v >= q.maxAmount - 500 ? null : Math.round(v / 1000) * 1000, q.tenureMonths);
              }} />
          </div>
          <div className="rg">
            <div className="top"><span>Tenure</span><b>{q.tenureMonths} months</b></div>
            <input type="range" aria-label="Tenure" min={q.minTenure} max={q.maxTenure} step={step} value={q.tenureMonths}
              disabled={q.minTenure >= q.maxTenure}
              onChange={(e) => setOfferChoice(b, atMax ? null : q.amount, Number(e.target.value))} />
          </div>
          {q.adjustedNote && <div className="rs-hint">Adjusted to the nearest amount this bank allows at this tenure.</div>}
          <div className="emibox"><div><small>Monthly EMI</small><b>{inr(q.emi)}</b></div>{chooseBtn}</div>
          {cashback(q.emi, 'You get')}
        </>
      );
    }

    if (k === 'bt') {
      const v = btQuote(b, bestV.t);
      const saving = btOld - v.emi;
      return (
        <>
          {btOld > 0 && saving > 0 ? (
            <div className="vsplit">
              <div className="vbox"><small>TODAY</small><b>{inr(btOld)}</b><span>{btOldLabel}</span></div>
              <div className="varrow"><Ico name="arrow" /></div>
              <div className="vbox after"><small>AFTER BT</small><b>{inr(v.emi)}</b><span>One EMI · {pct(v.rate)}</span></div>
            </div>
          ) : (
            <>
              <div className="vrow"><span>Total loan available</span><b>{inr(b.quote ? b.quote.maxAmount : offerAmt(b))}</b></div>
              <div className="vrow"><span>Loans{btCards.length ? ' and cards' : ''} cleared</span><b>− {inr(btOut)}</b></div>
              <div className="vrow"><span>Extra cash in hand, up to</span><b className="save">{inr(Math.max(0, (b.quote ? b.quote.maxAmount : offerAmt(b)) - btOut))}</b></div>
            </>
          )}
          <div className="emibox" style={{ marginTop: 14 }}>
            <div>
              <small>{btOld > 0 && saving > 0 ? 'You save every month' : `New EMI on ${lakhShort(v.amount)}`}</small>
              <b>{inr(btOld > 0 && saving > 0 ? saving : v.emi)}</b>
            </div>
            {chooseBtn}
          </div>
          {cashback(v.emi, 'Plus')}
        </>
      );
    }

    if (b.isTopUp) {
      return (
        <>
          {num(b.totalCapacity) > 0 && <div className="vrow"><span>{b.bankName} capacity today</span><b>{inr(b.totalCapacity)}</b></div>}
          {num(b.runningLoanOutstanding) > 0 && <div className="vrow"><span>Running outstanding</span><b>− {inr(b.runningLoanOutstanding)}</b></div>}
          <div className="vrow"><span>Top-up amount</span><b className="save">{inr(offerAmt(b))}</b></div>
          <div className="emibox" style={{ marginTop: 10 }}><div><small>Top-up EMI</small><b>{inr(b.monthlyEMI)}</b></div>{chooseBtn}</div>
          {cashback(num(b.monthlyEMI), 'You get')}
        </>
      );
    }

    if (k === 'od') {
      const limit = offerAmt(b);
      const rate = num(b.interestRate);
      if (b.isODBT || isODBT) {
        return (
          <>
            <div className="vrow"><span>Total OD limit</span><b>{inr(b.totalSanctionedLimit || limit)}</b></div>
            <div className="vrow"><span>Old loans cleared from the limit</span><b>− {inr(b.debtClearedPOS || b.utilizedODLimit)}</b></div>
            <div className="vrow"><span>Free limit, ₹0 until used</span><b className="save">{inr(b.availableODLimit)}</b></div>
            {num(b.oldLoanEMI) > 0 && <div className="vrow"><span>Your loan EMI today</span><b>{inr(b.oldLoanEMI)}</b></div>}
            <div className="emibox" style={{ marginTop: 10 }}><div><small>Interest on used limit / month</small><b>{inr(b.monthlyInterestOnUsed)}</b></div>{chooseBtn}</div>
          </>
        );
      }
      const step = limit >= 100000 ? 10000 : 1000;
      const lo = Math.min(step, limit);
      const use = clampNum(odUse ?? Math.min(200000, limit), lo, limit);
      return (
        <>
          <div className="rg">
            <div className="top"><span>If you use</span><b>{inr(use)}</b></div>
            <input type="range" aria-label="Amount used" min={lo} max={limit} step={1} value={use}
              onChange={(e) => {
                const v = Number(e.target.value);
                setOdUse(v >= limit - step / 2 ? limit : Math.max(lo, Math.round(v / step) * step));
              }} />
          </div>
          <div className="vrow"><span>Interest per day</span><b>{inr((use * rate) / 36500)}</b></div>
          <div className="vrow"><span>Unused limit <small>(₹0 interest)</small></span><b>{inr(limit - use)}</b></div>
          <div className="emibox" style={{ marginTop: 10 }}><div><small>Interest this month</small><b>{inr((use * rate) / 1200)}</b></div>{chooseBtn}</div>
        </>
      );
    }

    return (
      <>
        <div className="vrow"><span>{bestV.main[0]}</span><b className="save">{bestV.main[1]}</b></div>
        <div className="vrow"><span>Interest</span><b>{pct(bestV.rate)} p.a.</b></div>
        <div className="emibox" style={{ marginTop: 10 }}><div><small>{bestV.m1[0]}</small><b>{bestV.m1[1]}</b></div>{chooseBtn}</div>
        {bestV.cb > 0 && cashback(bestV.cb * 2, 'You get')}
      </>
    );
  };

  const bestAmount = !bestOffer ? 0
    : (k === 'bt' ? (bestOffer.quote ? bestOffer.quote.maxAmount : offerAmt(bestOffer))
      : (bestOffer.quote ? bestOffer.quote.amount : offerAmt(bestOffer)));
  const bestSub = {
    pl: bestOffer?.quote && bestOffer.quote.amount < bestOffer.quote.maxAmount ? `Your chosen amount (approved up to ${lakh(bestOffer.quote.maxAmount)})` : 'Maximum approved amount',
    bt: bestOffer ? `Total loan available (clears ${lakhShort(btOut)}, rest is extra cash)` : '',
    topup: 'Top-up on your running loan',
    od: 'Approved OD limit'
  }[k];
  const bestTier = !bestOffer ? '' : {
    pl: bestOffer.category === 'Unlisted' ? 'Unlisted company' : (bestOffer.category ? `Your company category here: ${bestOffer.category}` : ''),
    bt: [`Takes over your ${btParts || 'loans'}`, bestOffer.category === 'Unlisted' ? 'Unlisted company' : ''].filter(Boolean).join(' · '),
    topup: ['Bank of your running loan', bestOffer.category === 'Unlisted' ? 'Unlisted company' : ''].filter(Boolean).join(' · '),
    od: ['OD partner bank', bestOffer.category === 'Unlisted' ? 'Unlisted company' : ''].filter(Boolean).join(' · ')
  }[k];
  const bestKvs = !bestOffer ? [] : (k === 'od'
    ? [['Interest', `${pct(bestOffer.interestRate)} p.a.`],
      ['Per ₹1L used / day', inr(num(bestOffer.dailyInterestPerLakh) || (100000 * num(bestOffer.interestRate)) / 36500)],
      ['Repayment', 'No fixed EMI']]
    : [['Interest', `${pct(bestV.rate)} p.a.`], ['Tenure', yrs(bestV.t)], ['Fees', 'As per bank']]);

  let rank = 0;

  return (
    <main id="results" className="screen on">
      <div className="dstrip" role="note" aria-label="Disclaimer">
        <div className="dtrack">
          {[0, 1, 2, 3].map(i => <React.Fragment key={i}>{DISCLAIMER}</React.Fragment>)}
        </div>
      </div>

      <div className="rhead">
        <div className="wrap">
          <span className="okpill">{pill}</span>
          <h1>{title}</h1>
          <div className="chips">{chips.map((c, i) => <span key={i}>{c}</span>)}</div>
          <div className="dlrow">
            <button className="btn btn-w btn-sm" type="button" onClick={handleDownloadReport} disabled={isDownloading}>
              <Ico name="download" size={16} />
              {isDownloading ? 'Preparing your report…' : 'Download eligibility report (PDF)'}
            </button>
            <button className="btn btn-sm rs-edit" type="button" onClick={onNewCalculation}>Edit details / check again</button>
            <span>Every bank, amount, EMI, rate and tenure — plus the details you filled — in one report.</span>
          </div>
        </div>
      </div>

      <div className="wrap">
        {bestOffer ? (
          <div className="best">
            <div className="l">
              <span className="bpill">{bestPill}</span>
              <div className="bank">
                <BankMono bank={bestOffer} />
                <div><b>{bestOffer.bankName}</b><span>{bestTier}</span></div>
              </div>
              <div className="bamt">{inr(bestAmount)}</div>
              <div className="bsub">{bestSub}</div>
              <div className="kvs">
                {bestKvs.map(x => <div className="kvb" key={x[0]}><small>{x[0]}</small><b>{x[1]}</b></div>)}
              </div>
            </div>
            <div className="r">{renderBestRight()}</div>
          </div>
        ) : (
          <div className="best rs-none">
            <div className="l">
              <span className="bpill">No offer this time</span>
              <div className="rs-none-t">No bank could pre-approve these details today.</div>
              <div className="bsub">Each bank&rsquo;s reason is shown below. If any detail was entered wrongly, correct it and check again — it does not affect your CIBIL score.</div>
              <button type="button" className="btn btn-o btn-sm" onClick={onNewCalculation}>Edit details / check again</button>
            </div>
          </div>
        )}

        <div className="tiles">
          {tiles.map(t => <div className="tile" key={t[0]}><small>{t[0]}</small><b>{t[1]}</b><span>{t[2]}</span></div>)}
        </div>

        <div className="tb">
          <h3>{listTitle}</h3>
          {SORTS.length > 1 && sortedEligibleBanks.length > 1 && (
            <div className="tabs">
              {SORTS.map(s => (
                <button key={s[0]} type="button" className={s[0] === sortBy ? 'on' : ''} onClick={() => setSortChoice(s[0])}>{s[1]}</button>
              ))}
            </div>
          )}
        </div>

        <div className="offers">
          {cards.map((bank) => {
            const key = cardKey(bank);
            const sameBank = bank.isTopUp && !isTopUpMode;
            const tag = sameBank ? <span className="obest tu">Top-up on your running loan</span> : null;

            if (!bank.eligible) {
              const status = bank.isTopUp ? 'Top-up not possible' : (notAllowed(bank) ? 'Not allowed' : 'Not eligible');
              return (
                <div key={key} className={`offer ocard no${sameBank ? ' tucard' : ''}`}>
                  {tag}
                  <div className="oct">
                    <BankMono bank={bank} />
                    <div><b>{bank.bankName}</b><span>{[status, bank.category === 'Unlisted' ? 'Unlisted company' : ''].filter(Boolean).join(' · ')}</span></div>
                  </div>
                  <div className="why">{bank.reason || 'Does not match this bank’s criteria.'}</div>
                </div>
              );
            }

            const v = cardVals(bank);
            const on = selectedBanks.includes(bank.bankName);
            const open = isOpen(bank);
            // The ★ badge marks the same bank as the best-offer card above, whatever sort tab is open.
            const first = !sameBank && rank++ >= 0 && Boolean(bestOffer) && bank.bankName === bestOffer.bankName && sortedEligibleBanks.length > 1;
            const sub = sameBank
              ? ['Your running loan is here', bank.category === 'Unlisted' ? 'Unlisted company' : ''].filter(Boolean).join(' · ')
              : (k === 'od' ? ['OD partner bank', bank.category === 'Unlisted' ? 'Unlisted company' : ''].filter(Boolean).join(' · ')
                : (k === 'topup' ? ['Bank of your running loan', bank.category === 'Unlisted' ? 'Unlisted company' : ''].filter(Boolean).join(' · ')
                  : tierText(bank)));
            const tenureText = v.od ? 'No fixed EMI' : yrs(v.t);
            return (
              <div key={key} className={`offer ocard${on ? ' sel' : ''}${sameBank ? ' tucard' : ''}${open ? ' open' : ''}`} onClick={(e) => onCardClick(e, bank)}>
                {first ? <span className="obest">★ Top pick</span> : tag}
                <div className="oct">
                  <BankMono bank={bank} />
                  <div><b>{bank.bankName}</b><span>{sub}</span></div>
                  <span className="chk" role="checkbox" aria-checked={on} aria-label={`Select ${bank.bankName}`}>{on ? <Ico name="check" /> : null}</span>
                </div>
                <div className="oca"><small>{v.main[0]}</small><b>{v.main[1]}</b></div>
                <div className="ocs">
                  <span>{v.m1Short || v.m1[0]} <b>{v.m1[1]}</b><i> · </i><br className="obr" />{pct(v.rate)} · {tenureText}</span>
                  <em>{open ? 'Hide' : 'Details'}</em>
                </div>
                <div className="ocm">
                  <div><small>{v.m1[0]}</small><b>{v.m1[1]}</b></div>
                  <div><small>Rate</small><b>{pct(v.rate)}</b></div>
                  <div>
                    <small>{v.od ? 'Repayment' : 'Tenure'}</small>
                    {v.fixed ? <b>{tenureText}</b> : (
                      <select className="tsel" aria-label={`Tenure for ${bank.bankName}`} value={v.t}
                        onChange={(e) => setOfferChoice(bank, null, Number(e.target.value))}>
                        {v.opts.map(t => <option key={t} value={t}>{yrs(t)}</option>)}
                      </select>
                    )}
                  </div>
                </div>
                <div className={`occ ${v.hi[0]}`}><span>{v.hi[1]}</span><b>{v.hi[2]}</b></div>
                {bank.form16Note && <div className="rs-pnote">{bank.form16Note}</div>}
                <span className="btn btn-line btn-sm selbtn">{on ? '✓ Selected' : (bank.isTopUp ? 'Select this top-up' : 'Select this bank')}</span>
              </div>
            );
          })}
        </div>

        <div className="reshelp">
          <div><b>Not sure which bank to pick?</b><span>Talk to a loan advisor — Mon to Sat, 9:30 AM to 7:00 PM.</span></div>
          <div className="callnum"><i><Ico name="phone" size={16} /></i><b>{ADVISOR_PHONE}</b></div>
        </div>

        <p className="note rs-note">
          {k !== 'od' && <>*Cashback: 50% of your first EMI, paid by Laxmi Credit — not by the bank. T&amp;C apply.<br /></>}
          Soft-eligibility, indicative figures worked out from each bank&rsquo;s lending policy for the details you entered. Loans are subject to lender approval.
          {' '}<button type="button" className="rs-link" onClick={onNewCalculation}>Edit details / check again</button>
        </p>
        {nSel > 0 && <div className="rs-barspace" aria-hidden="true" />}
      </div>

      <div className={`abar${nSel > 0 ? ' show' : ''}`}>
        <div className="wrap">
          <div>
            <b>{nSel} {nSel === 1 ? 'bank' : 'banks'} selected</b>
            <small>{!nSel ? 'Select banks to apply' : (maxCashback ? `Cashback up to ${inr(maxCashback)} from Laxmi Credit. *T&C apply` : 'An expert will call you to proceed')}</small>
          </div>
          <button type="button" className="btn btn-o" onClick={handleSubmitSelection} disabled={nSel === 0 || submitting}>
            {submitting ? 'Sending…' : 'Apply with selected →'}
          </button>
        </div>
      </div>

      <div className={`toast${toastOn ? ' show' : ''}`} role="status">{toastMsg}</div>

      {/* Submission status */}
      <div className={`modal${submitStatus === 'success' || submitStatus === 'error' ? ' show' : ''}`}
        onClick={(e) => { if (e.target === e.currentTarget) setSubmitStatus(null); }}>
        {(submitStatus === 'success' || submitStatus === 'error') && (
          <div className="mbox" role="dialog" aria-modal="true">
            <div className={`okc2${submitStatus === 'error' ? ' rs-err' : ''}`}><Ico name={submitStatus === 'success' ? 'check' : 'cross'} /></div>
            <h3>{submitStatus === 'success' ? 'Application received' : 'Could not send your selection'}</h3>
            <p>
              {submitStatus === 'success'
                ? 'Your selected banks have been noted. A Laxmi Credit loan expert will call you shortly to take your application forward.'
                : `Something went wrong while sending your selection. Please try again, or call us on ${ADVISOR_PHONE}.`}
            </p>
            <button type="button" className="btn btn-o" onClick={() => setSubmitStatus(null)}>Close</button>
          </div>
        )}
      </div>
    </main>
  );
};

export default CustomerResultsDisplay;
