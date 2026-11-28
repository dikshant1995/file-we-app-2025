import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import './CustomerResultsDisplay.css';
import { saveSelectedBanks } from '../services/leadService.js';
import { quoteOffer, maxAmountForTenure } from '../services/offerQuote.js';
import { emiFor } from '../banks/shared/policyHelpers.js';
import { bankLogoUrl, bankInitials } from '../config/bankLogos.js';
import { downloadEligibilityReport } from '../services/eligibilityReport.js';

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

/**
 * Tenure picker on a bank card: the pill button opens our own list (the browser's native
 * list looked plain). The list floats above the page so the card never clips it.
 */
const TenurePicker = ({ value, options, onChange, label, fmt }) => {
  const short = (m) => { const y = m / 12; return `${Number.isInteger(y) ? y : y.toFixed(1)} yrs`; };
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const btn = useRef(null);
  const list = useRef(null);
  const place = () => {
    const r = btn.current?.getBoundingClientRect();
    if (!r) return;
    const width = Math.max(r.width, 224);
    const maxH = Math.min(options.length * 46 + 40, 320);
    // keep clear of the "banks selected" bar fixed at the bottom
    const bar = document.querySelector('.abar.show');
    const floor = window.innerHeight - (bar ? bar.getBoundingClientRect().height : 0);
    const below = floor - r.bottom;
    const up = below < maxH + 12 && r.top > below;
    setPos({
      left: Math.min(Math.max(8, r.left + r.width / 2 - width / 2), window.innerWidth - width - 8),
      width, maxH,
      ...(up ? { bottom: window.innerHeight - r.top + 6 } : { top: r.bottom + 6 })
    });
  };
  useEffect(() => {
    if (!open) return undefined;
    place();
    const inside = (t) => btn.current?.contains(t) || list.current?.contains(t);
    const onDown = (e) => { if (!inside(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); } };
    const onScroll = (e) => { if (!list.current?.contains(e.target)) setOpen(false); };
    // phones change the height when the address bar hides: only a width change closes the list
    const startW = window.innerWidth;
    const onResize = () => { if (window.innerWidth !== startW) setOpen(false); else place(); };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('touchstart', onDown, { passive: true });
    window.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('touchstart', onDown);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  // bring the chosen option into view inside the list (never scroll the page — that closes the list)
  // and focus it, so arrow keys work
  useEffect(() => {
    if (!open || !pos || !list.current) return;
    const el = list.current.querySelector('[aria-selected="true"]');
    if (!el) return;
    list.current.scrollTop = Math.max(0, el.offsetTop - list.current.clientHeight / 2 + el.offsetHeight / 2);
    el.focus({ preventScroll: true });
  }, [open, pos]);
  const pick = (t) => { setOpen(false); if (t !== value) onChange(t); btn.current?.focus(); };
  const onListKey = (e) => {
    const items = [...(list.current?.querySelectorAll('button') || [])];
    const i = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); items[Math.min(items.length - 1, i + 1)]?.focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); items[Math.max(0, i - 1)]?.focus(); }
    if (e.key === 'Tab') setOpen(false);
  };
  const host = btn.current?.closest('.lx') || (typeof document !== 'undefined' ? document.body : null);
  return (
    <>
      <button
        type="button" ref={btn} className={`tsel${open ? ' on' : ''}`} aria-label={label}
        aria-haspopup="listbox" aria-expanded={open}
        onClick={(e) => { e.stopPropagation(); setOpen(o => !o); }}
        onKeyDown={(e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setOpen(true); } }}
      >
        {short(value)}
      </button>
      {open && pos && host && createPortal(
        <div
          ref={list} className="tlist" role="listbox" aria-label={label} onKeyDown={onListKey}
          onClick={(e) => e.stopPropagation()}
          style={{ left: pos.left, width: pos.width, maxHeight: pos.maxH, top: pos.top, bottom: pos.bottom }}
        >
          <div className="tlh">Choose tenure</div>
          {options.map(t => (
            <button key={t} type="button" role="option" aria-selected={t === value}
              className={t === value ? 'on' : ''} onClick={() => pick(t)}>
              <span><b>{fmt(t)}</b><small>{t} months</small></span>
              <i aria-hidden="true">{t === value ? '✓' : ''}</i>
            </button>
          ))}
        </div>,
        host
      )}
    </>
  );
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

  const handleDownloadReport = async () => {
    if (isDownloading) return;
    try {
      setIsDownloading(true);
      toast('Preparing your eligibility report (PDF)…');
      // The report shows each card with the amount / tenure the customer picked on it.
      await downloadEligibilityReport({ form: metadata, results, choices: offerChoices });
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
    if (e.target.closest('.tsel,.tlist')) return;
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
                      <TenurePicker label={`Tenure for ${bank.bankName}`} value={v.t} options={v.opts} fmt={yrs}
                        onChange={(t) => setOfferChoice(bank, null, Number(t))} />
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
