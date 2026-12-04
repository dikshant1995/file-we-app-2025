import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import './CustomerLoanForm.css';
import { fetchCompanySuggestions, peekCompanySuggestions, preloadCompanySuggestions } from '../services/companyDatabaseService.js';
import { LOAN_LENDER_GROUPS, CARD_ISSUER_GROUPS, OTHER_LOAN_PURPOSES, PARTNER_LENDER_VALUES, lenderDisplayName, otherLoanLabel } from '../config/lenderLists.js';
import { indianStates, stateCityData } from '../data/locationData.js';

export const LENDER_OPTIONS = [
  { value: "kotak mahindra bank", label: "Kotak Mahindra Bank" },
  { value: "hdfc bank", label: "HDFC Bank" },
  { value: "icici bank", label: "ICICI Bank" },
  { value: "sbi cards / sbi bank", label: "State Bank of India (SBI)" },
  { value: "axis bank", label: "Axis Bank" },
  { value: "indusind bank", label: "IndusInd Bank" },
  { value: "idfc bank", label: "IDFC First Bank" },
  { value: "rbl bank", label: "RBL Bank" },
  { value: "standard chartered bank", label: "Standard Chartered Bank" },
  { value: "hsbc bank", label: "HSBC Bank" },
  { value: "bandhan bank", label: "Bandhan Bank" },
  { value: "cholamandalam finance", label: "Cholamandalam Finance" },
  { value: "tata capital", label: "Tata Capital" },
  { value: "poonawala finance", label: "Poonawala Finance" },
  { value: "axis finance", label: "Axis Finance" },
  { value: "piramal finance", label: "Piramal Finance" },
  { value: "l&t finance", label: "L&T Finance" },
  { value: "smfg india credit", label: "SMFG India Credit" },
  { value: "incred finance", label: "Incred Finance" },
  { value: "au small finance bank", label: "AU Small Finance Bank" },
  { value: "aditya birla finance", label: "Aditya Birla Finance" },
  { value: "other", label: "Other Bank / NBFC (Not Listed)" }
];

export const DASHBOARD_TOPUP_BANKS = [
  { value: "Kotak Mahindra Bank", label: "Kotak Mahindra Bank" },
  { value: "Tata Capital", label: "Tata Capital" },
  { value: "HDFC Bank", label: "HDFC Bank" },
  { value: "ICICI Bank", label: "ICICI Bank" },
  { value: "IDFC First Bank", label: "IDFC First Bank" },
  { value: "Cholamandalam Finance", label: "Cholamandalam Finance (Chola)" },
  { value: "Aditya Birla Finance", label: "Aditya Birla Finance (ABFL)" },
  { value: "Axis Bank", label: "Axis Bank" },
  { value: "Axis Finance", label: "Axis Finance" },
  { value: "Poonawala Finance", label: "Poonawalla Fincorp" },
  { value: "IndusInd Bank", label: "IndusInd Bank" },
  { value: "Piramal Finance", label: "Piramal Finance" },
  { value: "L&T Finance", label: "L&T Finance" },
  { value: "SMFG India Credit", label: "SMFG India Credit" },
  { value: "Incred Finance", label: "Incred Finance" },
  { value: "AU Small Finance Bank", label: "AU Small Finance Bank" },
  { value: "Bandhan Bank", label: "Bandhan Bank" }
];

/**
 * Experience choice → months used by the bank rules (lower end of each range, so a bank's
 * minimum is only passed when the customer surely meets it). Must match realLoanService.
 */
const experienceToMonths = (code) => ({
  below_3m: 2, '3m_to_6m': 3, '6m_to_12m': 6, '1y_to_2y': 12, '3m_to_24m': 12, above_24m: 25
}[code] ?? 25);

const STEP_COUNT = 4;

/** Consent the customer gives before checking (stored word-for-word with the lead, with date and time). */
export const CONSENT_VERSION = '2026-11-29.1';
// The WhatsApp part is the customer's permission for the summary message (Meta requires it before a business message).
export const CONSENT_TEXT = 'I consent to Laxmi Credit using the information I have entered to check my soft eligibility with its eligibility engine, and to send my eligibility summary to this mobile number on WhatsApp.';
const FORM_TITLES = { pl: 'Personal loan eligibility', bt: 'Balance transfer check', topup: 'Loan top-up check', od: 'OD limit check' };
const PRODUCT_NAMES = { pl: 'Personal Loan', bt: 'Balance Transfer', topup: 'Top-Up Loan', od: 'OD Limit' };
const SIDE_NEXT = {
  pl: ['We check your profile against 15+ bank policies', 'You see exact amount, EMI, rate & tenure per bank', 'You choose — nothing is sent until you do'],
  bt: ['We check which banks take over your loans', 'You see the new EMI and your monthly saving', 'You choose — nothing is sent until you do'],
  topup: ['We check today’s capacity at your loan’s bank', 'You see the top-up amount and its EMI', 'You choose — nothing is sent until you do'],
  od: ['We check the 5 OD partner banks', 'You see each limit, rate and interest per ₹1 lakh', 'You choose — nothing is sent until you do']
};

/** Digits-only stored value → Indian comma format for display (state keeps plain digits). */
const fmtNum = (v) => {
  if (v === '' || v === null || v === undefined) return '';
  const s = String(v);
  return /^\d+$/.test(s) ? Number(s).toLocaleString('en-IN') : s;
};
const inr = (n) => '₹' + (Number(n) || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 });
const lenderLabel = (value) => lenderDisplayName(value);
/** Personal loan running with one of our partner banks. Only personal loans are topped up or transferred (owner 2026-11-27). */
const isPartnerPL = (loan) => (loan.loanType || 'pl') === 'pl' && Boolean(loan.lender) && PARTNER_LENDER_VALUES.has(String(loan.lender).toLowerCase());
/** A loan row the customer left completely empty. */
const isBlankLoanRow = (l) => !l.lender && !l.otherPurpose && !(parseFloat(l.monthlyEMI) > 0) && !(parseFloat(l.outstandingAmount) > 0) && !l.hlLoanAmount;
/** Engine / report name of a loan: Personal Loan, Home Loan, or the other loan's purpose ("Car Loan", "Loan Against Property"...). */
const loanTypeName = (l) => (l.loanType === 'hl' ? 'Home Loan' : (l.loanType === 'other' ? otherLoanLabel(l.otherPurpose) : 'Personal Loan'));
/** <option>s in groups, for the lender / card issuer dropdowns. */
const groupedOptions = (groups) => groups.map(g => (
  <optgroup key={g.label} label={g.label}>
    {g.options.map(opt => <option key={g.label + opt.value} value={opt.value}>{opt.label}</option>)}
  </optgroup>
));
/** House answer is two choices only; older saved answers ("owned - with family" etc.) map onto them. */
const normalizeLiving = (v) => (v ? (/own/.test(String(v).toLowerCase()) ? 'owned' : 'rented') : '');

const CheckIcon = () => (
  <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10" /></svg>
);

const MoneyInput = ({ id, name, value, onChange, placeholder }) => (
  <div className="pre">
    <em>₹</em>
    <input
      type="text"
      id={id}
      name={name}
      value={fmtNum(value)}
      onChange={onChange}
      onWheel={(e) => e.target.blur()}
      placeholder={placeholder}
      inputMode="numeric"
      autoComplete="off"
    />
  </div>
);

const CustomerLoanForm = ({ onSubmit, loading, onBackToHome, initialData, mode = 'pl' }) => {
  const [formData, setFormData] = useState(() => {
    let saved = null;
    if (initialData && Object.keys(initialData).length > 0) {
      saved = initialData;
    } else {
      try {
        const cached = sessionStorage.getItem('laxmi_last_form_data');
        if (cached) saved = JSON.parse(cached);
      } catch (e) {}
    }

    // Support migrating any previous cached format
    const rawLoans = Array.isArray(saved?.existingLoans) ? saved.existingLoans : [];
    const initialLoans = rawLoans
      .filter(l => l.type !== 'Credit Card')
      .map(l => ({
        id: l.id || Date.now() + Math.random(),
        loanType: l.loanType || (l.type === 'Home Loan' ? 'hl' : (l.type === 'Other Loan' ? 'other' : 'pl')),
        outstandingAmount: l.outstandingAmount || '',
        hlLoanAmount: l.hlLoanAmount || '',
        monthlyEMI: l.monthlyEMI || '',
        lender: l.lender || '',
        otherPurpose: l.otherPurpose || '',
        ...(typeof l.emisPaidOk === 'boolean' ? { emisPaidOk: l.emisPaidOk } : {})
      }));

    const initialCards = Array.isArray(saved?.creditCards) && saved.creditCards.length > 0
      ? saved.creditCards
      : rawLoans
          .filter(l => l.type === 'Credit Card')
          .map(c => ({
            id: c.id || Date.now() + Math.random(),
            lender: c.lender || '',
            creditLimit: c.creditLimit || '',
            creditLimitUsed: c.creditLimitUsed || ''
          }));

    const isNewCreditSaved = saved?.isNewToCredit !== undefined
      ? saved.isNewToCredit
      : (saved?.creditScore === -1 || saved?.creditScore === '-1');

    return {
      customerName: saved?.customerName || '',
      mobileNumber: saved?.mobileNumber || '',
      basicSalary: saved?.basicSalary || '',
      askedLoanAmount: saved?.askedLoanAmount ? String(saved.askedLoanAmount) : '',
      incentiveMonth1: saved?.incentiveMonth1 || '',
      incentiveMonth2: saved?.incentiveMonth2 || '',
      incentiveMonth3: saved?.incentiveMonth3 || '',
      age: saved?.age || '',
      creditScore: isNewCreditSaved ? '-1' : (saved?.creditScore ? String(saved.creditScore) : ''),
      isNewToCredit: isNewCreditSaved,
      category: saved?.category || 'B',
      employmentType: saved?.employmentType || '',
      salaryMode: 'bank',
      // null = not answered yet: the customer must pick Yes or No (owner 2026-12-02, PF decides some banks)
      hasPpfDeduction: typeof saved?.hasPpfDeduction === 'boolean' ? saved.hasPpfDeduction : (typeof saved?.hasPfDeduction === 'boolean' ? saved.hasPfDeduction : null),
      hasPfDeduction: typeof saved?.hasPfDeduction === 'boolean' ? saved.hasPfDeduction : (typeof saved?.hasPpfDeduction === 'boolean' ? saved.hasPpfDeduction : null),
      companyName: saved?.companyName || '',
      hasExistingLoans: saved?.hasExistingLoans !== undefined ? saved.hasExistingLoans : (initialLoans.length > 0),
      existingLoans: initialLoans,
      hasCreditCards: saved?.hasCreditCards !== undefined ? saved.hasCreditCards : (initialCards.length > 0),
      creditCards: initialCards,
      wantsBT: saved?.wantsBT || false,
      selectedLoansForBT: saved?.selectedLoansForBT || [],
      topUpBank: saved?.topUpBank || '',
      topUpRunningAmount: saved?.topUpRunningAmount || '',
      topUpRunningEMI: saved?.topUpRunningEMI || '',
      topUpTenurePassed: saved?.topUpTenurePassed || '6_to_12m',
      topUpLoans: (saved?.topUpLoans && saved.topUpLoans.length > 0)
        ? saved.topUpLoans
        : [
            {
              id: '1',
              bank: saved?.topUpBank || '',
              runningAmount: saved?.topUpRunningAmount || '',
              runningEMI: saved?.topUpRunningEMI || '',
              tenurePassed: saved?.topUpTenurePassed || '6_to_12m'
            }
          ],
      state: saved?.state || '',
      city: saved?.city || '',
      maritalStatus: saved?.maritalStatus || '',
      livingStatus: normalizeLiving(saved?.livingStatus),
      workExperience: saved?.workExperience || ''
    };
  });

  useEffect(() => {
    if (initialData && Object.keys(initialData).length > 0) {
      const rawLoans = Array.isArray(initialData.existingLoans) ? initialData.existingLoans : [];
      const initialLoans = rawLoans
        .filter(l => l.type !== 'Credit Card')
        .map(l => ({
          id: l.id || Date.now() + Math.random(),
          loanType: l.loanType || (l.type === 'Home Loan' ? 'hl' : (l.type === 'Other Loan' ? 'other' : 'pl')),
          outstandingAmount: l.outstandingAmount || '',
          hlLoanAmount: l.hlLoanAmount || '',
          monthlyEMI: l.monthlyEMI || '',
          lender: l.lender || '',
          otherPurpose: l.otherPurpose || '',
          ...(typeof l.emisPaidOk === 'boolean' ? { emisPaidOk: l.emisPaidOk } : {})
        }));

      const initialCards = Array.isArray(initialData.creditCards) && initialData.creditCards.length > 0
        ? initialData.creditCards
        : rawLoans
            .filter(l => l.type === 'Credit Card')
            .map(c => ({
              id: c.id || Date.now() + Math.random(),
              lender: c.lender || '',
              creditLimit: c.creditLimit || '',
              creditLimitUsed: c.creditLimitUsed || ''
            }));

      const isNewInit = initialData.isNewToCredit !== undefined
        ? initialData.isNewToCredit
        : (initialData.creditScore === -1 || initialData.creditScore === '-1');

      setFormData(prev => ({
        ...prev,
        ...initialData,
        salaryMode: 'bank',
        livingStatus: normalizeLiving(initialData.livingStatus !== undefined ? initialData.livingStatus : prev.livingStatus),
        creditScore: isNewInit ? '-1' : (initialData.creditScore !== undefined && initialData.creditScore !== null ? String(initialData.creditScore) : (prev.creditScore || '')),
        isNewToCredit: isNewInit !== undefined ? isNewInit : (prev.isNewToCredit || false),
        hasExistingLoans: initialData.hasExistingLoans !== undefined ? initialData.hasExistingLoans : (initialLoans.length > 0 || prev.hasExistingLoans),
        existingLoans: initialLoans.length > 0 ? initialLoans : prev.existingLoans,
        hasCreditCards: initialData.hasCreditCards !== undefined ? initialData.hasCreditCards : (initialCards.length > 0 || prev.hasCreditCards),
        creditCards: initialCards.length > 0 ? initialCards : prev.creditCards,
        hasPpfDeduction: initialData.hasPpfDeduction !== undefined ? initialData.hasPpfDeduction : (initialData.hasPfDeduction !== undefined ? initialData.hasPfDeduction : (prev.hasPpfDeduction !== undefined ? prev.hasPpfDeduction : true)),
        hasPfDeduction: initialData.hasPfDeduction !== undefined ? initialData.hasPfDeduction : (initialData.hasPpfDeduction !== undefined ? initialData.hasPpfDeduction : (prev.hasPfDeduction !== undefined ? prev.hasPfDeduction : true))
      }));
    }
  }, [initialData]);

  // Sync input changes to sessionStorage (cleared when the tab closes) so going back keeps form data
  useEffect(() => {
    try {
      sessionStorage.setItem('laxmi_last_form_data', JSON.stringify(formData));
    } catch (e) {}
  }, [formData]);

  const [companySuggestions, setCompanySuggestions] = useState([]);
  // Text typed in the company field that still needs suggestions (null = nothing pending)
  const [companyQuery, setCompanyQuery] = useState(null);

  // Warm the company autocomplete index while the customer fills the first steps.
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    preloadCompanySuggestions();
  }, []);

  // Company autocomplete from the first letter, with no typing delay (owner 2026-12-02):
  // show matches from what is already loaded at once, then the exact list when its small file arrives.
  useEffect(() => {
    if (companyQuery === null) return undefined;
    if (!companyQuery.trim()) { setCompanySuggestions([]); return undefined; }
    let cancelled = false;
    const quick = peekCompanySuggestions(companyQuery);
    if (quick.length) setCompanySuggestions(quick);
    fetchCompanySuggestions(companyQuery)
      .then(list => { if (!cancelled && (list.length || !quick.length)) setCompanySuggestions(list); })
      .catch(() => { if (!cancelled && !quick.length) setCompanySuggestions([]); });
    return () => { cancelled = true; };
  }, [companyQuery]);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;

    // Pure typed numeric inputs: allow ONLY digits, prevent any stepper/range shifts
    const numericFields = ['basicSalary', 'askedLoanAmount', 'incentiveMonth1', 'incentiveMonth2', 'incentiveMonth3', 'age', 'creditScore', 'topUpRunningAmount', 'topUpRunningEMI'];
    let finalValue = value;
    if (numericFields.includes(name)) {
      finalValue = value.replace(/[^0-9]/g, '');
    }

    // Handle company name autocomplete
    if (name === 'companyName') {
      setCompanyQuery(finalValue);
    }

    // Auto-initialize first item if user checks the box and list is empty
    if (name === 'hasExistingLoans' && checked && formData.existingLoans.length === 0) {
      setFormData(prev => ({
        ...prev,
        hasExistingLoans: true,
        existingLoans: [{ id: Date.now(), lender: '', outstandingAmount: '', monthlyEMI: '' }]
      }));
      return;
    }

    if (name === 'hasCreditCards' && checked && (!formData.creditCards || formData.creditCards.length === 0)) {
      setFormData(prev => ({
        ...prev,
        hasCreditCards: true,
        creditCards: [{ id: Date.now(), lender: '', creditLimit: '', creditLimitUsed: '' }]
      }));
      return;
    }

    if (name === 'wantsBT') {
      setFormData(prev => ({
        ...prev,
        wantsBT: checked,
        selectedLoansForBT: []
      }));
      return;
    }

    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : finalValue
    }));
  };

  const handleToggleNewToCredit = (e) => {
    const checked = e.target.checked;
    setFormData(prev => ({
      ...prev,
      isNewToCredit: checked,
      creditScore: checked ? '-1' : (prev.creditScore === '-1' ? '' : prev.creditScore)
    }));
  };

  const setPfDeduction = (value) => {
    setFormData(prev => ({
      ...prev,
      hasPpfDeduction: value,
      hasPfDeduction: value
    }));
  };

  const handleAddLoan = () => {
    setFormData(prev => ({
      ...prev,
      hasExistingLoans: true,
      existingLoans: [
        ...prev.existingLoans,
        {
          id: Date.now() + Math.random(),
          loanType: 'pl',
          outstandingAmount: '',
          monthlyEMI: '',
          lender: ''
        }
      ]
    }));
  };

  const handleRemoveLoan = (id) => {
    setFormData(prev => ({
      ...prev,
      existingLoans: prev.existingLoans.filter(loan => loan.id !== id),
      selectedLoansForBT: prev.selectedLoansForBT.filter(loanId => loanId !== id)
    }));
  };

  const handleLoanChange = (id, field, value) => {
    const numericLoanFields = ['monthlyEMI', 'outstandingAmount', 'hlLoanAmount'];
    let finalValue = value;
    if (numericLoanFields.includes(field)) {
      finalValue = value.replace(/[^0-9]/g, '');
    }

    setFormData(prev => ({
      ...prev,
      existingLoans: prev.existingLoans.map(loan => {
        if (loan.id !== id) return loan;
        const next = { ...loan, [field]: finalValue };
        // Each loan type asks only its own fields (owner 2026-12-04): PL lender + POS + EMI, HL lender + amount taken + EMI,
        // other loan = what it is for + EMI. Switching type drops the answers the new type does not ask.
        if (field === 'loanType') {
          if (finalValue !== 'pl') { next.outstandingAmount = ''; delete next.emisPaidOk; }
          if (finalValue !== 'hl') next.hlLoanAmount = '';
          if (finalValue === 'other') next.lender = ''; else next.otherPurpose = '';
        }
        return next;
      }),
      // Only personal loans can be transferred
      ...(field === 'loanType' && finalValue !== 'pl' ? { selectedLoansForBT: (prev.selectedLoansForBT || []).filter(x => x !== id) } : {})
    }));
  };

  const handleAddCreditCard = () => {
    setFormData(prev => ({
      ...prev,
      hasCreditCards: true,
      creditCards: [
        ...(prev.creditCards || []),
        {
          id: Date.now() + Math.random(),
          lender: '',
          creditLimitUsed: ''
        }
      ]
    }));
  };

  const handleRemoveCreditCard = (id) => {
    setFormData(prev => ({
      ...prev,
      creditCards: (prev.creditCards || []).filter(card => card.id !== id),
      selectedLoansForBT: prev.selectedLoansForBT.filter(loanId => loanId !== id)
    }));
  };

  const handleCreditCardChange = (id, field, value) => {
    const numericCardFields = ['creditLimit', 'creditLimitUsed'];
    let finalValue = value;
    if (numericCardFields.includes(field)) {
      finalValue = value.replace(/[^0-9]/g, '');
    }

    setFormData(prev => ({
      ...prev,
      creditCards: (prev.creditCards || []).map(card => {
        if (card.id === id) {
          return { ...card, [field]: finalValue };
        }
        return card;
      })
    }));
  };

  const handleBTToggle = (id) => {
    setFormData(prev => {
      const isSelected = prev.selectedLoansForBT.includes(id);
      return {
        ...prev,
        selectedLoansForBT: isSelected
          ? prev.selectedLoansForBT.filter(item => item !== id)
          : [...prev.selectedLoansForBT, id]
      };
    });
  };

  // ── Product mode ────────────────────────────────────────────────────────
  // 'bt' is its own product page, but the engine runs it as a personal loan with wantsBT switched on.
  const isBT = mode === 'bt';
  const engineMode = isBT ? 'pl' : mode;
  // Fresh personal loan never does a balance transfer; balance transfer always does; OD / top-up keep the stored choice.
  const wantsBT = isBT ? true : (mode === 'pl' ? false : Boolean(formData.wantsBT));
  const selectedForBT = mode === 'pl' ? [] : (formData.selectedLoansForBT || []);
  const showBTPicker = isBT || mode === 'od';

  const hasBTObligations = (formData.hasExistingLoans && formData.existingLoans?.length > 0) ||
    (formData.hasCreditCards && formData.creditCards?.length > 0);
  const btItems = [
    ...(formData.hasExistingLoans ? (formData.existingLoans || []).map((l, i) => ((l.loanType || 'pl') === 'pl' ? {
      id: l.id, title: `Loan ${i + 1}`, bank: lenderLabel(l.lender),
      line: `Outstanding (POS): ₹${fmtNum(l.outstandingAmount) || '0'} · EMI: ₹${fmtNum(l.monthlyEMI) || '0'}`
    } : null)).filter(Boolean) : []),
    ...(formData.hasCreditCards ? (formData.creditCards || []).map((c, i) => ({
      id: c.id, title: `Credit Card ${i + 1}`, bank: lenderLabel(c.lender),
      line: `Limit used (outstanding): ₹${fmtNum(c.creditLimitUsed) || '0'}`
    })) : [])
  ];
  const btSelectedCount = btItems.filter(it => selectedForBT.includes(it.id)).length;
  const isBTSelectionPending = isBT
    ? btSelectedCount === 0
    : (mode === 'od' && hasBTObligations && wantsBT && selectedForBT.length === 0);

  const [validationError, setValidationError] = useState('');
  // Consent is asked fresh on every check (not restored from an earlier visit)
  const [consentChecked, setConsentChecked] = useState(false);
  const [step, setStep] = useState(0);

  // Any edit clears the last error message
  useEffect(() => { setValidationError(''); }, [formData]);

  // Balance transfer needs at least one loan or card: open the loan list with one empty row
  useEffect(() => {
    if (!isBT && mode !== 'topup') return;
    setFormData(prev => {
      const hasLoans = prev.hasExistingLoans && prev.existingLoans?.length > 0;
      const hasAny = hasLoans || (isBT && prev.hasCreditCards && prev.creditCards?.length > 0);
      // Top-up: loans entered on another form (e.g. personal loan) are reused; only a first-time visitor gets an empty row.
      if (hasAny) return mode === 'topup' && !prev.hasExistingLoans ? { ...prev, hasExistingLoans: true } : prev;
      return {
        ...prev,
        hasExistingLoans: true,
        existingLoans: [{ id: Date.now(), loanType: 'pl', lender: '', outstandingAmount: '', monthlyEMI: '' }]
      };
    });
  }, [isBT, mode]);

  // OD page: an OD takeover is chosen here. A balance-transfer pick saved from another product page is not carried over.
  useEffect(() => {
    if (mode !== 'od' || initialData?.uiMode === 'od') return;
    setFormData(prev => (prev.wantsBT || prev.selectedLoansForBT?.length ? { ...prev, wantsBT: false, selectedLoansForBT: [] } : prev));
  }, [mode, initialData]);

  // Balance-transfer page: loans and cards entered on another page arrive ticked for transfer (personal loans and
  // cards with dues only), so the customer does not have to pick them again. They can untick any of them.
  useEffect(() => {
    if (!isBT) return;
    setFormData(prev => {
      if ((prev.selectedLoansForBT || []).length) return prev;
      const ids = [
        ...(prev.hasExistingLoans ? (prev.existingLoans || []).filter(l => (l.loanType || 'pl') === 'pl' && !isBlankLoanRow(l)).map(l => l.id) : []),
        ...(prev.hasCreditCards ? (prev.creditCards || []).filter(c => parseFloat(c.creditLimitUsed) > 0).map(c => c.id) : [])
      ];
      return ids.length ? { ...prev, selectedLoansForBT: ids } : prev;
    });
  }, [isBT, initialData]);

  // Switching product (other than personal loan <-> balance transfer) starts again from step 1
  const [lastEngineMode, setLastEngineMode] = useState(engineMode);
  if (lastEngineMode !== engineMode) {
    setLastEngineMode(engineMode);
    setStep(0);
    // The OD takeover choice is made on the OD page itself: a balance-transfer pick from another page is not carried over.
    if (engineMode === 'od') setFormData(prev => ({ ...prev, wantsBT: false, selectedLoansForBT: [] }));
  }

  const goToStep = (i) => {
    setStep(i);
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  };

  const parsedAskedAmount = parseFloat(formData.askedLoanAmount) || 0;
  const parsedSalary = parseFloat(formData.basicSalary) || 0;
  const isNtc = Boolean(formData.isNewToCredit || formData.creditScore === '-1' || formData.creditScore === -1);

  /** Checks one step. Returns null when fine, or { msg, focus } for the first problem. */
  const validateStep = (i) => {
    if (i === 0) {
      const trimmedName = formData.customerName.trim();
      if (!trimmedName || trimmedName.length < 2) {
        return { msg: 'Please enter your full name to continue.', focus: 'customerName' };
      }
      const disallowedNames = ['test', 'tester', 'dummy', 'customer', 'anonymous', 'applicant', 'admin', 'user', 'asdf', 'qwerty'];
      if (disallowedNames.includes(trimmedName.toLowerCase())) {
        return { msg: 'Please enter your genuine legal name as per PAN card.', focus: 'customerName' };
      }
      const cleanMobile = formData.mobileNumber.replace(/\D/g, '');
      if (!/^[6-9][0-9]{9}$/.test(cleanMobile)) {
        return { msg: 'Please enter a valid 10-digit mobile number to continue.', focus: 'mobileNumber' };
      }
      if (/^(\d)\1{9}$/.test(cleanMobile) || cleanMobile === '9876543210' || cleanMobile === '1234567890' || cleanMobile === '9898989898') {
        return { msg: 'Please enter a genuine, active 10-digit mobile number.', focus: 'mobileNumber' };
      }
      if (!formData.state) return { msg: 'Please select your state.', focus: 'state' };
      if (!formData.city) return { msg: 'Please select your city.', focus: 'city' };
      return null;
    }

    if (i === 1) {
      if (parsedSalary < 25000) {
        return { msg: 'Basic salary must be at least ₹25,000 to process through the institutional banking engine.', focus: 'basicSalary' };
      }
      if (parsedSalary >= 10000000) {
        return { msg: 'Please enter your monthly salary (must be below ₹1 crore per month).', focus: 'basicSalary' };
      }
      if (engineMode === 'pl' && (parsedAskedAmount < 50000 || parsedAskedAmount > 10000000)) {
        return { msg: 'Loan amount required must be between ₹50,000 and ₹1 crore.', focus: 'askedLoanAmount' };
      }
      if (typeof formData.hasPpfDeduction !== 'boolean') {
        return { msg: 'Please tell us whether PF is deducted from your salary (Yes or No). Some banks lend only when PF is deducted.', focus: 'pfYes' };
      }
      // Security Hook: Prevent any negative numbers from breaking FOIR math
      const financialFields = [
        { name: 'Basic Salary', value: parsedSalary },
        { name: 'Current Month Incentive', value: parseFloat(formData.incentiveMonth1) || 0 },
        { name: 'Last Month Incentive', value: parseFloat(formData.incentiveMonth2) || 0 },
        { name: '2 Months Ago Incentive', value: parseFloat(formData.incentiveMonth3) || 0 }
      ];
      for (const field of financialFields) {
        if (field.value < 0) {
          return { msg: `Security Error: ${field.name} cannot be a negative mathematical value.` };
        }
      }
      return null;
    }

    if (i === 2) {
      if (!formData.employmentType) return { msg: 'Please choose your employment type: Private or Government Employee.' };
      if (formData.employmentType === 'salaried' && !String(formData.companyName || '').trim()) {
        return { msg: 'Please enter your company name.', focus: 'companyName' };
      }
      if (!formData.workExperience) return { msg: 'Please select your total work experience.', focus: 'workExperience' };
      const parsedAge = parseInt(formData.age);
      if (!parsedAge || parsedAge < 21 || parsedAge > 65) {
        return { msg: `Age must be between 21 and 65. You entered ${formData.age || 'nothing'}.`, focus: 'age' };
      }
      if (!isNtc && !formData.creditScore) {
        return { msg: 'Please enter your CIBIL score, or tick "New to Credit" if you have never taken a loan or card.', focus: 'creditScore' };
      }
      const parsedScore = parseInt(formData.creditScore, 10);
      if (!isNtc && formData.creditScore && (parsedScore < 300 || parsedScore > 900)) {
        return { msg: 'CIBIL score must be between 300 and 900.', focus: 'creditScore' };
      }
      if (!formData.maritalStatus) return { msg: 'Please select your marital status.' };
      if (!formData.livingStatus) return { msg: 'Please select whether your house is owned or rented.' };
      return null;
    }

    // ── Step 4: running loans, obligations, balance transfer ──────────────
    if (mode === 'topup') {
      const loans = formData.existingLoans || [];
      if (!loans.some(l => isPartnerPL(l) && !isBlankLoanRow(l))) {
        return { msg: 'Please add the loan you want a top-up on: loan type Personal Loan, and the partner bank it is running with.' };
      }
      for (let n = 0; n < loans.length; n++) {
        const l = loans[n];
        if (!isPartnerPL(l) || isBlankLoanRow(l)) continue;
        if (!(parseFloat(l.outstandingAmount) > 0)) return { msg: `Please enter the outstanding amount (POS) for Loan ${n + 1}.` };
        if (typeof l.emisPaidOk !== 'boolean') return { msg: `Please choose how many EMIs you have paid on Loan ${n + 1}.` };
      }
    }

    // A row left completely blank is ignored (it is dropped on submit) instead of blocking the customer —
    // except in balance transfer, where the listed loans are the whole point.
    const isBlankCard = (c) => !c.lender && !(parseFloat(c.creditLimitUsed) > 0);
    if (formData.hasExistingLoans || mode === 'topup') {
      for (let n = 0; n < formData.existingLoans.length; n++) {
        const loan = formData.existingLoans[n];
        if (!isBT && isBlankLoanRow(loan)) continue;
        const type = loan.loanType || 'pl';
        if (type === 'other') {
          if (!loan.otherPurpose) return { msg: `Please choose what Loan ${n + 1} is for (car, gold, education...).` };
        } else if (!loan.lender) {
          return { msg: `Please select the ${type === 'hl' ? 'home loan' : 'personal loan'} lender for Loan ${n + 1}.` };
        }
        if (type === 'pl' && !(parseFloat(loan.outstandingAmount) > 0)) {
          return { msg: `Please enter the outstanding amount (POS) for Loan ${n + 1}.` };
        }
        if (type === 'hl' && !loan.hlLoanAmount) {
          return { msg: `Please enter the home loan amount taken for Loan ${n + 1}.` };
        }
        if (!(parseFloat(loan.monthlyEMI) > 0)) {
          return { msg: `Please enter the monthly EMI for Loan ${n + 1}.` };
        }
        if ((parseFloat(loan.monthlyEMI) < 0) || (parseFloat(loan.outstandingAmount) < 0)) {
          return { msg: `Security Error: Loan parameters cannot be negative numbers (Review Loan ${n + 1}).` };
        }
      }
    }
    if (formData.hasCreditCards && formData.creditCards) {
      for (let n = 0; n < formData.creditCards.length; n++) {
        const card = formData.creditCards[n];
        if (!isBT && isBlankCard(card)) continue;
        if (!card.lender) {
          return { msg: `Please select which bank's card Credit Card ${n + 1} is.` };
        }
        if (card.creditLimitUsed === '' || card.creditLimitUsed === undefined) {
          return { msg: `Please enter how much of Credit Card ${n + 1}'s limit is used (₹0 if nothing).` };
        }
        if (parseFloat(card.creditLimitUsed) < 0) {
          return { msg: `Security Error: Credit card parameters cannot be negative numbers (Review Credit Card ${n + 1}).` };
        }
      }
    }

    // Guard: BT selection required
    if (isBTSelectionPending) {
      return {
        msg: isBT
          ? 'Please add and select at least one loan or credit card for Balance Transfer.'
          : 'Please select at least one loan or credit card for Balance Transfer, or uncheck "Yes, I want to transfer existing loans to OD Limit".'
      };
    }

    // Guard: EMIs paid is needed on every personal loan to transfer (BT), and on a personal loan with a partner bank on the
    // personal-loan page, because that bank then shows a top-up card that depends on it.
    if ((isBT || mode === 'pl') && formData.hasExistingLoans) {
      const idx = (formData.existingLoans || []).findIndex(l => (l.loanType || 'pl') === 'pl' && !isBlankLoanRow(l) && (isBT || isPartnerPL(l)) && typeof l.emisPaidOk !== 'boolean');
      if (idx !== -1) {
        return { msg: `Please choose how many EMIs you have paid on Loan ${idx + 1}.` };
      }
    }
    return null;
  };

  const showError = (err) => {
    setValidationError(err.msg);
    if (err.focus) setTimeout(() => document.getElementById(err.focus)?.focus(), 60);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (loading) return;
    setValidationError('');

    // Continue → next step
    if (step < STEP_COUNT - 1) {
      const err = validateStep(step);
      if (err) { showError(err); return; }
      goToStep(step + 1);
      return;
    }

    // Final step: every step is checked again before the report is generated
    for (let i = 0; i < STEP_COUNT; i++) {
      const err = validateStep(i);
      if (err) {
        if (i !== step) goToStep(i);
        showError(err);
        return;
      }
    }

    if (!consentChecked) {
      showError({ msg: 'Please tick the consent box at the end of the form to continue.', focus: 'consentBox' });
      return;
    }

    // Answers as the engine reads them (balance transfer page = wantsBT on; salary always by bank transfer)
    const fd = { ...formData, wantsBT, selectedLoansForBT: selectedForBT, salaryMode: 'bank' };
    // Consent proof, stored with the lead
    fd.consentGiven = true;
    fd.consentAt = new Date().toISOString();
    fd.consentVersion = CONSENT_VERSION;
    fd.consentText = CONSENT_TEXT;
    fd.whatsappOptIn = true; // part of the consent above
    // Top-up: one loan list. Personal loans with a partner bank are the loans to top up (same ids as in existingLoans,
    // so the top-up engine does not count them again as obligations); every other loan stays an obligation.
    if (mode === 'topup') fd.hasExistingLoans = true;
    fd.topUpLoans = mode === 'topup'
      ? (fd.existingLoans || []).filter(l => isPartnerPL(l) && !isBlankLoanRow(l)).map(l => ({
          id: l.id,
          bank: lenderLabel(l.lender),
          runningAmount: l.outstandingAmount,
          runningEMI: l.monthlyEMI,
          tenurePassed: l.emisPaidOk === false ? 'below_6m' : '6_to_12m'
        }))
      : [];
    fd.topUpBank = '';

    // Parse data EXACTLY as backend expects
    const basicSalary = parseFloat(fd.basicSalary) || 0;

    // Calculate average incentive from last 3 months
    const incentiveMonth1 = parseFloat(fd.incentiveMonth1) || 0;
    const incentiveMonth2 = parseFloat(fd.incentiveMonth2) || 0;
    const incentiveMonth3 = parseFloat(fd.incentiveMonth3) || 0;
    const averageIncentive = (incentiveMonth1 + incentiveMonth2 + incentiveMonth3) / 3;

    // Total monthly income = basic + incentive (frontend provides total, banks apply their %)
    const totalMonthlyIncome = basicSalary + averageIncentive;

    // Calculate total existing EMI (from active loans)
    const totalExistingEMI = fd.hasExistingLoans
      ? fd.existingLoans.reduce((sum, loan) => sum + (parseFloat(loan.monthlyEMI) || 0), 0)
      : 0;

    // Directly use credit card obligation internally (5% of credit limit used)
    const activeCreditCards = (fd.hasCreditCards && Array.isArray(fd.creditCards))
      ? fd.creditCards
      : [];
    const totalCreditCardObligation = activeCreditCards.reduce((sum, card) => {
      // If credit card is selected for BT, don't count it as active monthly obligation
      if (fd.wantsBT && fd.selectedLoansForBT.includes(card.id)) return sum;
      const creditLimitUsed = parseFloat(card.creditLimitUsed) || 0;
      return sum + (creditLimitUsed * 0.05);
    }, 0);

    // Extract existing loan bank names and loan types
    const activeLoans = fd.hasExistingLoans ? fd.existingLoans : [];
    const existingLoanBanks = activeLoans
      .filter(loan =>
        loan.lender &&
        loan.lender.trim() !== '' &&
        loan.lender !== 'other' // Exclude "Other Bank (Not Listed)"
      )
      .map(loan => loan.lender.trim().toLowerCase());

    const existingLoanTypes = activeLoans.map(loanTypeName);

    const hasHlOrLap = activeLoans.some(loan => loan.loanType === 'hl' || (loan.loanType === 'other' && loan.otherPurpose === 'lap'));

    // Prepare loans and credit cards selected for Balance Transfer
    const selectedLoans = activeLoans
      .filter(loan => fd.selectedLoansForBT.includes(loan.id))
      .map(loan => ({ ...loan, type: loanTypeName(loan) }));

    const selectedCards = activeCreditCards
      .filter(card => fd.selectedLoansForBT.includes(card.id))
      .map(card => ({
        ...card,
        type: 'Credit Card',
        outstandingAmount: parseFloat(card.creditLimitUsed || 0)
      }));

    const loansForBT = fd.wantsBT ? [...selectedLoans, ...selectedCards] : [];

    // Prepare data EXACTLY as realLoanService expects
    // Lead info only (admin can filter big / small customers). Not sent as desiredLoanAmount and not shown on results.
    const askedLoanAmount = engineMode === 'pl' ? parsedAskedAmount : null;

    const scoreValue = (fd.isNewToCredit || fd.creditScore === '-1' || fd.creditScore === -1)
      ? -1
      : (fd.creditScore ? parseInt(fd.creditScore, 10) : null);
    const ntcValue = Boolean(fd.isNewToCredit || fd.creditScore === '-1' || fd.creditScore === -1);
    const categoryValue = fd.employmentType === 'government' ? 'GOVT' : fd.category;

    const submissionData = {
      basicSalary: basicSalary,
      askedLoanAmount: askedLoanAmount,
      averageIncentive: averageIncentive,
      incentiveMonth1: incentiveMonth1,
      incentiveMonth2: incentiveMonth2,
      incentiveMonth3: incentiveMonth3,
      monthlyIncome: totalMonthlyIncome,
      age: parseInt(fd.age),
      category: categoryValue,
      employmentType: fd.employmentType,
      companyName: fd.companyName,
      hasExistingLoans: Boolean(fd.hasExistingLoans),
      hasCreditCards: Boolean(fd.hasCreditCards),
      existingEMI: totalExistingEMI,
      creditCardObligation: Math.round(totalCreditCardObligation), // Directly computed 5% internally
      creditCards: activeCreditCards.map(card => ({
        id: card.id,
        cardName: card.lender || 'Credit Card',
        lender: card.lender || 'Credit Card',
        outstandingAmount: parseFloat(card.creditLimitUsed || 0),
        creditLimitUsed: parseFloat(card.creditLimitUsed || 0),
        isBT: fd.wantsBT && fd.selectedLoansForBT.includes(card.id)
      })),
      existingLoanBanks: existingLoanBanks,
      existingLoanTypes: existingLoanTypes,
      hasHlOrLap: hasHlOrLap,
      existingLoans: activeLoans.map(loan => ({
        ...loan,
        loanType: loan.loanType || 'pl',
        type: loanTypeName(loan)
      })),
      wantsBT: fd.wantsBT,
      selectedLoansForBT: fd.wantsBT ? fd.selectedLoansForBT : [],
      loansForBT: loansForBT,
      creditScore: scoreValue,
      cibilScore: scoreValue,
      isNewToCredit: ntcValue,
      state: fd.state,
      city: fd.city,
      salaryMode: 'bank',
      hasPpfDeduction: Boolean(fd.hasPpfDeduction),
      hasPfDeduction: Boolean(fd.hasPpfDeduction),
      maritalStatus: fd.maritalStatus,
      livingStatus: fd.livingStatus,
      workExperience: fd.workExperience || 'above_24m',
      workExperienceMonths: experienceToMonths(fd.workExperience),
      totalWorkExperience: experienceToMonths(fd.workExperience),
      currentCompanyExperience: experienceToMonths(fd.workExperience),
      mode: engineMode,
      productMode: engineMode,
      // Which of the four product pages the customer used: 'pl' | 'bt' | 'topup' | 'od'
      uiMode: mode,
      topUpLoans: (fd.topUpLoans || []).map(l => ({
        id: l.id,
        bank: l.bank,
        runningAmount: parseFloat(l.runningAmount) || 0,
        runningEMI: parseFloat(l.runningEMI) || 0,
        tenurePassed: l.tenurePassed || '6_to_12m'
      })),
      topUpBank: fd.topUpLoans?.[0]?.bank || fd.topUpBank,
      topUpRunningAmount: parseFloat(fd.topUpLoans?.[0]?.runningAmount || fd.topUpRunningAmount || 0),
      topUpRunningEMI: parseFloat(fd.topUpLoans?.[0]?.runningEMI || fd.topUpRunningEMI || 0),
      topUpTenurePassed: fd.topUpLoans?.[0]?.tenurePassed || fd.topUpTenurePassed || '6_to_12m',

      // Additional data for display purposes
      _metadata: {
        mode: engineMode,
        productMode: engineMode,
        topUpLoans: fd.topUpLoans || [],
        topUpBank: fd.topUpLoans?.[0]?.bank || fd.topUpBank,
        topUpRunningAmount: parseFloat(fd.topUpLoans?.[0]?.runningAmount || fd.topUpRunningAmount || 0),
        topUpRunningEMI: parseFloat(fd.topUpLoans?.[0]?.runningEMI || fd.topUpRunningEMI || 0),
        topUpTenurePassed: fd.topUpLoans?.[0]?.tenurePassed || fd.topUpTenurePassed || '6_to_12m',
        customerName: fd.customerName,
        mobileNumber: fd.mobileNumber,
        companyName: fd.companyName,
        category: categoryValue,
        basicSalary: basicSalary,
        askedLoanAmount: askedLoanAmount,
        averageIncentive: averageIncentive,
        incentiveMonth1: incentiveMonth1,
        incentiveMonth2: incentiveMonth2,
        incentiveMonth3: incentiveMonth3,
        existingLoans: fd.existingLoans,
        creditCards: fd.creditCards,
        wantsBT: fd.wantsBT,
        selectedLoansForBT: fd.selectedLoansForBT,
        state: fd.state,
        city: fd.city,
        age: fd.age,
        creditScore: scoreValue,
        cibilScore: scoreValue,
        isNewToCredit: ntcValue,
        employmentType: fd.employmentType,
        salaryMode: 'bank',
        hasPpfDeduction: Boolean(fd.hasPpfDeduction),
        hasPfDeduction: Boolean(fd.hasPpfDeduction),
        maritalStatus: fd.maritalStatus,
        livingStatus: fd.livingStatus,
        workExperience: fd.workExperience || 'above_24m',
        workExperienceMonths: experienceToMonths(fd.workExperience)
      }
    };

    // Pass submissionData to loan engine AND raw formData to lead service
    onSubmit(submissionData, { ...fd, mode: engineMode, productMode: engineMode, uiMode: mode });
  };

  // ── Display values ──────────────────────────────────────────────────────
  const incentiveTotal = (parseFloat(formData.incentiveMonth1) || 0) +
    (parseFloat(formData.incentiveMonth2) || 0) +
    (parseFloat(formData.incentiveMonth3) || 0);
  const totalLoanEMI = (formData.existingLoans || []).reduce((sum, loan) => sum + (parseFloat(loan.monthlyEMI) || 0), 0);

  // Running personal loans with a partner bank: that bank shows a top-up instead of a fresh loan
  const partnerLoans = engineMode === 'pl' && formData.hasExistingLoans
    ? formData.existingLoans.filter(loan => loan.loanType === 'pl' && isPartnerPL(loan))
    : [];

  const btEmiToTransfer = (formData.hasExistingLoans ? formData.existingLoans : [])
    .filter(loan => selectedForBT.includes(loan.id))
    .reduce((sum, loan) => sum + (parseFloat(loan.monthlyEMI) || 0), 0);
  const btOutstandingToTransfer =
    (formData.hasExistingLoans ? formData.existingLoans : [])
      .filter(loan => selectedForBT.includes(loan.id))
      .reduce((sum, loan) => sum + (parseFloat(loan.outstandingAmount) || 0), 0) +
    (formData.hasCreditCards && formData.creditCards ? formData.creditCards : [])
      .filter(card => selectedForBT.includes(card.id))
      .reduce((sum, card) => sum + (parseFloat(card.creditLimitUsed) || 0), 0);

  const stepLabels = [
    'Personal identification',
    'Financial compensation',
    'Employment & profile',
    { pl: 'Financial commitments', bt: 'Loans to transfer', topup: 'Running loan', od: 'Financial commitments' }[mode] || 'Financial commitments'
  ];
  const isLastStep = step === STEP_COUNT - 1;
  const submitLabel = {
    pl: 'Generate Eligibility Report',
    bt: 'Check Balance Transfer Offers',
    topup: 'Check Top-Up Loan Eligibility',
    od: 'Check Overdraft (OD) Limit'
  }[mode] || 'Generate Eligibility Report';
  const mobileLen = formData.mobileNumber.length;

  return (
    <form onSubmit={handleSubmit} className="lxform" autoComplete="off" noValidate>
      <div className="ahead">
        <div className="wrap">
          <div className="crumbs">
            <a href="/" onClick={(e) => { e.preventDefault(); if (onBackToHome) onBackToHome(); }}>Home</a> / {PRODUCT_NAMES[mode] || PRODUCT_NAMES.pl} / Check eligibility
          </div>
          <h1>{FORM_TITLES[mode] || FORM_TITLES.pl}</h1>
          <p>About 60 seconds · Soft check only · Your CIBIL score is not affected</p>
        </div>
      </div>

      <div className="wrap agrid">
        <div className="fcard">
          <div className="mprog">
            <div className="mprogt"><b>Step {step + 1} of {STEP_COUNT}</b><span>{stepLabels[step]}</span></div>
            <div className="mprogb"><span style={{ width: `${((step + 1) / STEP_COUNT) * 100}%` }} /></div>
          </div>
          <div className="stepper">
            {stepLabels.map((label, i) => (
              <div key={label} className={i === step ? 'on' : (i < step ? 'done' : undefined)}>
                <i>{i < step ? '✓' : i + 1}</i><span>{label}</span>
              </div>
            ))}
          </div>

          <div className="fbody">
            {/* ── Step 1: Personal identification ── */}
            <div className={`fstep${step === 0 ? ' on' : ''}`}>
              <h3>Personal identification</h3>
              <p className="hint">We use this to find the banks that serve your city and to reach you with your offers.</p>
              <div className="g2">
                <div className="field full">
                  <label htmlFor="customerName">Full Name <u>*</u></label>
                  <input
                    type="text"
                    id="customerName"
                    name="customerName"
                    value={formData.customerName}
                    onChange={handleInputChange}
                    placeholder="e.g. Rohan Sharma"
                    autoComplete="off"
                  />
                </div>
                <div className="field full">
                  <label htmlFor="mobileNumber">Mobile Number <u>*</u></label>
                  <div className="pre ph">
                    <em>+91</em>
                    <input
                      type="tel"
                      id="mobileNumber"
                      name="mobileNumber"
                      value={formData.mobileNumber}
                      onChange={handleInputChange}
                      placeholder="e.g. 98765 43210"
                      maxLength={10}
                      autoComplete="off"
                      inputMode="numeric"
                      className={mobileLen > 0 && mobileLen < 10 ? 'bad' : undefined}
                    />
                  </div>
                  {mobileLen > 0 && mobileLen < 10 && (
                    <small className="warn">Mobile number must be exactly 10 digits ({10 - mobileLen} more needed)</small>
                  )}
                  {mobileLen === 10 && <small className="okc">✓ Valid mobile number</small>}
                </div>
                <div className="field">
                  <label htmlFor="state">State <u>*</u></label>
                  <select
                    id="state"
                    name="state"
                    value={formData.state}
                    onChange={(e) => {
                      const newState = e.target.value;
                      setFormData(prev => ({ ...prev, state: newState, city: '' }));
                    }}
                  >
                    <option value="">-- Select State --</option>
                    {indianStates.map(state => (
                      <option key={state} value={state}>{state}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="city">City <u>*</u></label>
                  <select
                    id="city"
                    name="city"
                    value={formData.city}
                    onChange={handleInputChange}
                    disabled={!formData.state}
                  >
                    <option value="">-- Select City --</option>
                    {formData.state && stateCityData[formData.state]?.map(city => (
                      <option key={city} value={city}>{city}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* ── Step 2: Financial compensation ── */}
            <div className={`fstep${step === 1 ? ' on' : ''}`}>
              <h3>Financial compensation</h3>
              <p className="hint">Banks size your loan on in-hand salary. Incentives count only where the bank allows.</p>
              <div className="g2">
                <div className={`field${engineMode === 'pl' ? '' : ' full'}`}>
                  <label htmlFor="basicSalary">Monthly Basic / In-Hand Salary <small>(Min: ₹25,000)</small> <u>*</u></label>
                  <MoneyInput id="basicSalary" name="basicSalary" value={formData.basicSalary} onChange={handleInputChange} placeholder="e.g. 60,000" />
                </div>
                {engineMode === 'pl' && (
                  <div className="field">
                    <label htmlFor="askedLoanAmount">Loan Amount Required (₹) <small>(₹50,000 – ₹1 crore)</small> <u>*</u></label>
                    <MoneyInput id="askedLoanAmount" name="askedLoanAmount" value={formData.askedLoanAmount} onChange={handleInputChange} placeholder="e.g. 5,00,000" />
                  </div>
                )}
                <div className="field full">
                  <div className={`pfask${typeof formData.hasPpfDeduction === 'boolean' ? ' done' : ''}`} role="group" aria-labelledby="pfAskQ">
                    <div className="pfq">
                      <span className="pfic" aria-hidden="true">PF</span>
                      <div>
                        <b id="pfAskQ">Is PF deducted from your salary? <u>*</u></b>
                        <small>Check your salary slip. Some banks lend only when PF is deducted, so this changes your offers.</small>
                      </div>
                    </div>
                    <div className="pfbtns">
                      {[[true, 'Yes, PF is deducted', 'pfYes'], [false, 'No PF deduction', 'pfNo']].map(([v, label, id]) => (
                        <button key={id} id={id} type="button" aria-pressed={formData.hasPpfDeduction === v}
                          className={formData.hasPpfDeduction === v ? 'on' : undefined} onClick={() => setPfDeduction(v)}>
                          <i aria-hidden="true">{formData.hasPpfDeduction === v ? '✓' : ''}</i>{label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="field full">
                  <label>Monthly Incentive Details <small>(optional)</small></label>
                  <small className="helpt">Enter your incentive / variable pay for the last 3 months. Different banks consider different percentages (25%, 50% or 100%).</small>
                  <div className="g3">
                    <div>
                      <label className="sub" htmlFor="incentiveMonth1">Current Month</label>
                      <MoneyInput id="incentiveMonth1" name="incentiveMonth1" value={formData.incentiveMonth1} onChange={handleInputChange} placeholder="e.g. 5,000" />
                    </div>
                    <div>
                      <label className="sub" htmlFor="incentiveMonth2">Last Month</label>
                      <MoneyInput id="incentiveMonth2" name="incentiveMonth2" value={formData.incentiveMonth2} onChange={handleInputChange} placeholder="e.g. 5,000" />
                    </div>
                    <div>
                      <label className="sub" htmlFor="incentiveMonth3">2 Months Ago</label>
                      <MoneyInput id="incentiveMonth3" name="incentiveMonth3" value={formData.incentiveMonth3} onChange={handleInputChange} placeholder="e.g. 5,000" />
                    </div>
                  </div>
                  {incentiveTotal > 0 && (
                    <div className="incsum">
                      <span>Incentive summary</span>
                      <span>Total (3 months): <b>{inr(incentiveTotal)}</b></span>
                      <span>Average per month: <b>{inr(incentiveTotal / 3)}</b></span>
                    </div>
                  )}
                </div>
              </div>
              {/* Salary and average incentive shown apart (owner 2026-12-02): each bank counts incentive its own way,
                  so a single "total income" would be wrong for most banks. */}
              <div className="total incsplit">
                <div className="iv"><small>Monthly salary</small><b>{inr(parsedSalary)}</b></div>
                <span className="op" aria-hidden="true">+</span>
                <div className="iv"><small>Avg. incentive / month</small><b>{incentiveTotal > 0 ? inr(incentiveTotal / 3) : '—'}</b></div>
                <p className="incnote">
                  {incentiveTotal > 0
                    ? 'Each bank counts incentive its own way (some 50%, some 100%, some only your lowest month). Every offer uses that bank’s own rule.'
                    : 'No incentive added. Your offers will be worked out on your salary.'}
                </p>
              </div>
            </div>

            {/* ── Step 3: Employment & personal profile ── */}
            <div className={`fstep${step === 2 ? ' on' : ''}`}>
              <h3>Employment &amp; personal profile</h3>
              <p className="hint">Your company's category differs bank to bank — we check every bank's list.</p>
              <div className="g2">
                <div className="field full">
                  <label>Employment Type <u>*</u></label>
                  <div className="seg" role="group" aria-label="Employment type">
                    {[['salaried', 'Private'], ['government', 'Government Employee']].map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        className={formData.employmentType === value ? 'on' : undefined}
                        aria-pressed={formData.employmentType === value}
                        onClick={() => setFormData(prev => ({ ...prev, employmentType: value }))}
                      >{label}</button>
                    ))}
                  </div>
                </div>
                {formData.employmentType === 'salaried' && (
                  <div className="field full acwrap">
                    <label htmlFor="companyName">Company Name <u>*</u></label>
                    <input
                      type="text"
                      id="companyName"
                      name="companyName"
                      value={formData.companyName}
                      onChange={handleInputChange}
                      onBlur={() => setTimeout(() => { setCompanyQuery(null); setCompanySuggestions([]); }, 200)}
                      placeholder="e.g. Tata Consultancy Services"
                      autoComplete="off"
                    />
                    {companySuggestions.length > 0 && (
                      <div className="acdrop">
                        {companySuggestions.map((company, idx) => (
                          <div
                            key={idx}
                            className="acitem"
                            onMouseDown={(e) => {
                              e.preventDefault(); // Prevent blur from firing before click
                              console.log('🏢 Company Selected:', company);
                              setFormData(prev => ({ ...prev, companyName: company }));
                              setCompanyQuery(null);
                              setCompanySuggestions([]);
                            }}
                          >
                            {company}
                          </div>
                        ))}
                      </div>
                    )}
                    <small>Type your company name. We'll check each bank's database for your category.</small>
                  </div>
                )}
                <div className="field">
                  <label htmlFor="workExperience">Total Work Experience (all jobs) <u>*</u></label>
                  <select
                    id="workExperience"
                    name="workExperience"
                    value={formData.workExperience || ''}
                    onChange={handleInputChange}
                  >
                    <option value="" disabled>-- Select experience --</option>
                    <option value="below_3m">Less than 3 Months</option>
                    <option value="3m_to_6m">3 to 6 Months</option>
                    <option value="6m_to_12m">6 to 12 Months</option>
                    <option value="1y_to_2y">1 to 2 Years</option>
                    <option value="above_24m">More than 2 Years</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="age">Current Age <u>*</u></label>
                  <input
                    type="text"
                    id="age"
                    name="age"
                    value={formData.age}
                    onChange={handleInputChange}
                    onWheel={(e) => e.target.blur()}
                    placeholder="e.g. 32"
                    maxLength={2}
                    inputMode="numeric"
                    autoComplete="off"
                  />
                </div>
                <div className="field full">
                  <label htmlFor="creditScore">CIBIL / Credit Score <u>*</u></label>
                  <div className="cibrow">
                    {isNtc ? (
                      <div className="ntcnote">🌟 First time borrower / New to credit</div>
                    ) : (
                      <input
                        type="text"
                        id="creditScore"
                        name="creditScore"
                        value={formData.creditScore}
                        onChange={handleInputChange}
                        onWheel={(e) => e.target.blur()}
                        placeholder="e.g. 750"
                        maxLength={3}
                        inputMode="numeric"
                        autoComplete="off"
                      />
                    )}
                    <label className="chk2 ntc">
                      <input
                        type="checkbox"
                        id="isNewToCreditToggle"
                        checked={isNtc}
                        onChange={handleToggleNewToCredit}
                      />
                      <span>New to Credit / No CIBIL (-1)</span>
                    </label>
                  </div>
                  <small>Don't know your score? Tick "New to Credit" only if you have never taken a loan or card.</small>
                </div>
                <div className="field">
                  <label>Marital Status <u>*</u></label>
                  <div className="seg" role="group" aria-label="Marital status">
                    {[['married', 'Married'], ['single', 'Unmarried (Single)']].map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        className={formData.maritalStatus === value ? 'on' : undefined}
                        aria-pressed={formData.maritalStatus === value}
                        onClick={() => setFormData(prev => ({ ...prev, maritalStatus: value }))}
                      >{label}</button>
                    ))}
                  </div>
                </div>
                <div className="field">
                  <label>House <u>*</u></label>
                  <div className="seg" role="group" aria-label="House">
                    {[['owned', 'Owned'], ['rented', 'Rented']].map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        className={formData.livingStatus === value ? 'on' : undefined}
                        aria-pressed={formData.livingStatus === value}
                        onClick={() => setFormData(prev => ({ ...prev, livingStatus: value }))}
                      >{label}</button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* ── Step 4: running loans, commitments, balance transfer ── */}
            <div className={`fstep${step === 3 ? ' on' : ''}`}>
              <div id="step4">

                <h3>{mode === 'topup' ? 'Your running loans' : 'Financial commitments'}</h3>
                <p className="hint">{mode === 'topup'
                  ? 'Add the personal loan you want a top-up on, and any other loan you pay EMI for. Loans you entered on another form are already here.'
                  : 'This tells us how much EMI room you have left.'}</p>

                {/* 1. Existing loans (always open on the top-up page) */}
                {mode !== 'topup' && <label className="bigchk">
                  <input type="checkbox" name="hasExistingLoans" checked={Boolean(formData.hasExistingLoans)} onChange={handleInputChange} />
                  <span>
                    <b>I have existing loans</b>
                    <small>Every loan you pay EMI for. Personal loan: bank + outstanding + EMI. Home loan: bank + amount taken + EMI. Car, bike, gold or any other loan: only its EMI.</small>
                  </span>
                </label>}

                {(formData.hasExistingLoans || mode === 'topup') && (
                  <>
                    {formData.existingLoans.map((loan, index) => (
                      <div className="lrow" key={loan.id}>
                        <div className="lt">
                          Loan {index + 1}
                          <button className="rm" type="button" aria-label={`Remove loan ${index + 1}`} onClick={() => handleRemoveLoan(loan.id)}>×</button>
                        </div>
                        <div className="g2">
                          <div className="field">
                            <label>Loan Type <u>*</u></label>
                            <select value={loan.loanType || 'pl'} onChange={(e) => handleLoanChange(loan.id, 'loanType', e.target.value)}>
                              <option value="pl">Personal Loan</option>
                              <option value="hl">Home Loan</option>
                              <option value="other">Other Loan (car, bike, gold, education…)</option>
                            </select>
                          </div>
                          {(loan.loanType || 'pl') === 'other' ? (
                            <div className="field">
                              <label>What is this loan for? <u>*</u></label>
                              <select value={loan.otherPurpose || ''} onChange={(e) => handleLoanChange(loan.id, 'otherPurpose', e.target.value)}>
                                <option value="">-- Select --</option>
                                {OTHER_LOAN_PURPOSES.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                              </select>
                            </div>
                          ) : (
                            <div className="field">
                              <label>{(loan.loanType || 'pl') === 'hl' ? 'Home Loan From' : 'Personal Loan From'} <u>*</u></label>
                              <select value={loan.lender} onChange={(e) => handleLoanChange(loan.id, 'lender', e.target.value)}>
                                <option value="">-- Select Bank / NBFC --</option>
                                {groupedOptions(LOAN_LENDER_GROUPS)}
                              </select>
                            </div>
                          )}
                          {(loan.loanType || 'pl') === 'pl' && (
                            <div className="field">
                              <label>Outstanding Amount / POS (₹) <u>*</u></label>
                              <MoneyInput value={loan.outstandingAmount} onChange={(e) => handleLoanChange(loan.id, 'outstandingAmount', e.target.value)} placeholder="e.g. 5,00,000" />
                            </div>
                          )}
                          {loan.loanType === 'hl' && (
                            <div className="field">
                              <label>Home Loan Amount Taken (₹) <u>*</u></label>
                              <MoneyInput value={loan.hlLoanAmount || ''} onChange={(e) => handleLoanChange(loan.id, 'hlLoanAmount', e.target.value)} placeholder="e.g. 25,00,000" />
                            </div>
                          )}
                          <div className="field">
                            <label>Monthly EMI (₹) <u>*</u></label>
                            <MoneyInput value={loan.monthlyEMI} onChange={(e) => handleLoanChange(loan.id, 'monthlyEMI', e.target.value)} placeholder="e.g. 15,000" />
                          </div>
                          {mode !== 'od' && (loan.loanType || 'pl') === 'pl' && (isBT || isPartnerPL(loan)) && (
                            <div className="field">
                              <label>EMIs Paid <u>*</u></label>
                              <select
                                value={loan.emisPaidOk === true ? 'yes' : (loan.emisPaidOk === false ? 'no' : '')}
                                onChange={(e) => handleLoanChange(loan.id, 'emisPaidOk', e.target.value === '' ? undefined : e.target.value === 'yes')}
                              >
                                <option value="">-- Select --</option>
                                <option value="yes">6–12 or more</option>
                                <option value="no">Less than 6–12</option>
                              </select>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                    <button className="addrow" type="button" onClick={handleAddLoan}>+ Add Another Loan</button>
                    {formData.existingLoans.length > 0 && (
                      <div className="emisum">Total Existing Loan EMI: <b>{inr(totalLoanEMI)}</b> / mo</div>
                    )}
                    {partnerLoans.length > 0 && (
                      <div className="tipbox s4tip">
                        <b>Top-up instead of a fresh loan</b>
                        {partnerLoans.map((loan, idx) => (
                          <div key={idx}>{lenderLabel(loan.lender)} — you already have a running loan with this partner bank.</div>
                        ))}
                        <div>Where you already have a running personal loan, that bank will show you a top-up offer (if eligible) instead of a fresh loan. All other banks show fresh offers.</div>
                      </div>
                    )}
                  </>
                )}

                {/* 2. Active credit cards */}
                <label className="bigchk">
                  <input type="checkbox" name="hasCreditCards" checked={Boolean(formData.hasCreditCards)} onChange={handleInputChange} />
                  <span>
                    <b>I have active credit cards</b>
                    <small>For each card: which bank, and how much of its limit you are using today</small>
                  </span>
                </label>

                {formData.hasCreditCards && (
                  <>
                    {(formData.creditCards || []).map((card, index) => (
                      <div className="lrow" key={card.id}>
                        <div className="lt">
                          Credit Card {index + 1}
                          <button className="rm" type="button" aria-label={`Remove credit card ${index + 1}`} onClick={() => handleRemoveCreditCard(card.id)}>×</button>
                        </div>
                        <div className="g2">
                          <div className="field">
                            <label>Card From (Bank) <u>*</u></label>
                            <select value={card.lender} onChange={(e) => handleCreditCardChange(card.id, 'lender', e.target.value)}>
                              <option value="">-- Select Bank / Card Issuer --</option>
                              {groupedOptions(CARD_ISSUER_GROUPS)}
                            </select>
                          </div>
                          <div className="field">
                            <label>Limit Used / Outstanding (₹) <u>*</u></label>
                            <MoneyInput value={card.creditLimitUsed} onChange={(e) => handleCreditCardChange(card.id, 'creditLimitUsed', e.target.value)} placeholder="e.g. 50,000 (0 if nothing)" />
                          </div>
                        </div>
                      </div>
                    ))}
                    <button className="addrow" type="button" onClick={handleAddCreditCard}>+ Add Another Credit Card</button>
                  </>
                )}

                {/* 3. Balance transfer (its own product page) / OD takeover (optional) */}
                {showBTPicker && (isBT || hasBTObligations) && (
                  <div className="btblock">
                    <h3>{mode === 'od' ? 'Overdraft balance transfer (OD takeover)' : 'Balance transfer'}</h3>
                    {mode === 'od' ? (
                      <label className="bigchk s4od">
                        <input type="checkbox" name="wantsBT" checked={Boolean(formData.wantsBT)} onChange={handleInputChange} />
                        <span>
                          <b>Yes, I want to transfer existing loans to OD Limit</b>
                          <small>Selected loans will be cleared using your OD limit. The POS amount is deducted from your limit and you only pay flexible daily / monthly interest on the utilized balance.</small>
                        </span>
                      </label>
                    ) : (
                      <p className="hint">Select which specific loans or credit cards you want to transfer to a new bank with better rates.</p>
                    )}

                    {wantsBT && (btItems.length > 0 ? (
                      <div className="btpick">
                        {btItems.map(item => {
                          const on = selectedForBT.includes(item.id);
                          return (
                            <button
                              type="button"
                              key={item.id}
                              className={`btitem${on ? ' on' : ''}`}
                              aria-pressed={on}
                              onClick={() => handleBTToggle(item.id)}
                            >
                              <span className="chk">{on && <CheckIcon />}</span>
                              <span className="bti">
                                <b>{item.title}</b>
                                <span>Bank: {item.bank || 'Not specified'}</span>
                                <span>{item.line}</span>
                              </span>
                              <em>{on ? (mode === 'od' ? '✓ Takeover to OD' : '✓ Selected for BT') : 'Click to select'}</em>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="tipbox">Add at least one loan or credit card above, then select it here.</div>
                    ))}

                    {wantsBT && btItems.length > 0 && (btSelectedCount > 0 ? (
                      <div className="emisum btsum">
                        <span>Selected for transfer: <b>{btSelectedCount}</b></span>
                        <span>Monthly loan EMI to transfer: <b>{inr(btEmiToTransfer)}</b></span>
                        <span>Outstanding balance to transfer: <b>{inr(btOutstandingToTransfer)}</b></span>
                      </div>
                    ) : (
                      <div className="tipbox">Tap the loan(s) or credit card(s) above that you want to transfer. At least one must be selected.</div>
                    ))}
                  </div>
                )}

                {mode === 'pl' && (
                  <div className="tipbox">Want to move a costly loan or card dues to a lower rate? Use <Link to="/balance-transfer">Balance Transfer</Link> instead.</div>
                )}

                <label className="consentbox" htmlFor="consentBox">
                  <input
                    type="checkbox"
                    id="consentBox"
                    checked={consentChecked}
                    onChange={(e) => { setConsentChecked(e.target.checked); if (e.target.checked) setValidationError(''); }}
                  />
                  <span className="consentmark" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="14" height="14"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </span>
                  <span className="consenttext">
                    <b>Your consent <u>*</u></b>
                    {CONSENT_TEXT}
                  </span>
                </label>
              </div>
            </div>

            {validationError && <div className="ferr" role="alert">{validationError}</div>}
          </div>

          <div className="ffoot">
            <button
              type="button"
              className="btn btn-line btn-sm"
              id="back"
              style={{ visibility: step === 0 ? 'hidden' : 'visible' }}
              onClick={() => { setValidationError(''); goToStep(Math.max(0, step - 1)); }}
            >← Back</button>
            <span className="safe">
              <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
              Encrypted · soft check only
            </span>
            <button type="submit" className="btn btn-o btn-sm" id="next" disabled={loading}>
              {isLastStep ? (loading ? 'Processing Analysis...' : <>{submitLabel}<span className="arr"> →</span></>) : 'Continue →'}
            </button>
          </div>
        </div>

        <aside className="side">
          {mode !== 'od' && (
            <div className="cbx">
              <h4>50% first-EMI cashback</h4>
              <p>Get your loan through Laxmi Credit and we pay back <b>half of your first EMI</b>. Paid by Laxmi Credit, not the bank. *T&amp;C apply</p>
            </div>
          )}
          <div>
            <h4>What happens next</h4>
            <ul>
              {(SIDE_NEXT[mode] || SIDE_NEXT.pl).map(text => (
                <li key={text}><span className="dot"><CheckIcon /></span>{text}</li>
              ))}
            </ul>
          </div>
          <div>
            <h4>Keep handy later</h4>
            <ul>
              <li>PAN &amp; Aadhaar</li>
              <li>Last 3 months' salary slips</li>
              <li>Last 3 months' bank statement</li>
            </ul>
          </div>
          <div className="sidehelp">
            <h4>Stuck on a field?</h4>
            <p>Talk to a loan advisor — Mon to Sat, 9:30 AM to 7:00 PM.</p>
            <div className="callnum">
              <i><svg className="i" viewBox="0 0 24 24" style={{ width: 16, height: 16 }} aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" /></svg></i>
              <b>+91 70144 39276</b>
            </div>
          </div>
        </aside>
      </div>
    </form>
  );
};

export default CustomerLoanForm;
