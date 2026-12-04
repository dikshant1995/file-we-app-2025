/**
 * Lead Management helpers: turn a stored lead into the full customer form + bank results,
 * build the Excel export, and re-create the customer's eligibility report.
 *
 * Leads saved from 28 Nov 2026 carry `form` (everything the customer entered) and `results`
 * (the bank results shown to them) as JSON text. Older leads only have the summary fields, so
 * the form is rebuilt from those and the report is calculated again from them.
 */
import * as XLSX from 'xlsx';
import { parseLeadForm, parseLeadResults } from '../../services/leadParse.js';
import { lenderDisplayName, otherLoanLabel } from '../../config/lenderLists.js';

const num = (v) => { const n = Number(String(v ?? '').replace(/[^0-9.-]/g, '')); return Number.isFinite(n) ? n : 0; };
const yesNo = (v) => (v === true || v === 'Yes' || v === 'yes' ? 'Yes' : v === false || v === 'No' || v === 'no' ? 'No' : '');
const lakh = (n) => (num(n) ? `₹${(num(n) / 100000).toFixed(2)}L` : '');

const EXPERIENCE = { below_3m: 'Less than 3 months', '3m_to_6m': '3–6 months', '6m_to_12m': '6–12 months', '1y_to_2y': '1–2 years', above_24m: 'More than 2 years', '3m_to_24m': '3–24 months' };
const LOAN_TYPE = { pl: 'Personal loan', hl: 'Home loan', other: 'Other loan' };
const PRODUCT = { pl: 'Personal loan (fresh)', bt: 'Balance transfer', topup: 'Loan top-up', od: 'OD limit' };

/** Amount the customer asked for (0 when the product has no amount question). */
export const leadAskedAmount = (lead) => num(lead?.askedLoanAmount) || num(parseLeadForm(lead).askedLoanAmount);

/** Everything the customer entered, from the stored form or (older leads) the summary fields. */
export const leadForm = (lead) => {
  const f = parseLeadForm(lead);
  return {
    ...f,
    customerName: f.customerName || lead?.name || '',
    mobileNumber: f.mobileNumber || lead?.mobile || '',
    companyName: f.companyName || lead?.company || '',
    category: f.category || lead?.category || '',
    employmentType: f.employmentType || lead?.employment || '',
    basicSalary: f.basicSalary || lead?.basicSalary || '',
    askedLoanAmount: f.askedLoanAmount || lead?.askedLoanAmount || '',
    incentiveMonth1: f.incentiveMonth1 ?? lead?.incentive1 ?? '',
    incentiveMonth2: f.incentiveMonth2 ?? lead?.incentive2 ?? '',
    incentiveMonth3: f.incentiveMonth3 ?? lead?.incentive3 ?? '',
    existingEMI: f.existingEMI ?? lead?.existingEMI ?? '',
    state: f.state || lead?.state || '',
    city: f.city || lead?.city || '',
    age: f.age || lead?.age || '',
    maritalStatus: f.maritalStatus || lead?.maritalStatus || '',
    livingStatus: f.livingStatus || lead?.livingStatus || '',
    uiMode: f.uiMode || lead?.uiMode || '',
    mode: f.mode || lead?.mode || 'pl'
  };
};

export const leadResults = (lead) => parseLeadResults(lead);

const productOf = (lead, f) => {
  const ui = f.uiMode || lead?.uiMode;
  if (PRODUCT[ui]) return PRODUCT[ui];
  return lead?.productType || PRODUCT[f.mode] || 'Personal loan';
};

const bankLine = (r) => {
  const amt = r.isOD ? (r.odLimit ?? r.maxEligibleLoan) : r.maxEligibleLoan;
  const parts = [lakh(amt), r.interestRate ? `${r.interestRate}%` : '', r.loanTenureMonths ? `${Math.round(r.loanTenureMonths / 12 * 10) / 10}y` : ''];
  return `${r.bankName}${r.isTopUp ? ' (top-up)' : ''}: ${parts.filter(Boolean).join(' · ')}`;
};

/** One row per lead with every detail the customer gave and the full result. */
const leadRow = (lead, i) => {
  const f = leadForm(lead);
  const results = leadResults(lead);
  const ok = results.filter(r => r && r.eligible);
  const no = results.filter(r => r && !r.eligible);
  const loans = (f.hasExistingLoans !== false ? f.existingLoans || [] : []).filter(l => l && (l.lender || num(l.monthlyEMI) || num(l.outstandingAmount)));
  const cards = (f.hasCreditCards !== false ? f.creditCards || [] : []).filter(c => c && (c.lender || num(c.creditLimit) || num(c.creditLimitUsed)));
  const incentives = num(f.incentiveMonth1) + num(f.incentiveMonth2) + num(f.incentiveMonth3);
  const cibil = f.isNewToCredit || String(f.creditScore ?? f.cibilScore) === '-1' ? 'New to credit' : (f.creditScore ?? f.cibilScore ?? '');
  const best = ok.slice().sort((a, b) => num(b.maxEligibleLoan) - num(a.maxEligibleLoan))[0];
  return {
    'S.No': i + 1,
    'Date & time': lead.timestamp || (lead.createdAt ? new Date(lead.createdAt).toLocaleString('en-IN') : ''),
    'Product': productOf(lead, f),
    'Customer name': f.customerName,
    'Mobile': f.mobileNumber,
    'State': f.state,
    'City': f.city,
    'Monthly in-hand salary (₹)': num(f.basicSalary) || '',
    'PF / PPF deducted': yesNo(f.hasPpfDeduction ?? f.hasPfDeduction),
    'Incentive month 1 (₹)': num(f.incentiveMonth1) || '',
    'Incentive month 2 (₹)': num(f.incentiveMonth2) || '',
    'Incentive month 3 (₹)': num(f.incentiveMonth3) || '',
    'Average incentive (₹)': incentives ? Math.round(incentives / 3) : '',
    'Loan amount asked (₹)': num(f.askedLoanAmount) || '',
    'Employment': f.employmentType === 'government' ? 'Government' : f.employmentType === 'salaried' ? 'Private' : (f.employmentType || ''),
    'Company': f.companyName,
    'Total work experience': EXPERIENCE[f.workExperience] || f.workExperience || '',
    'Age': f.age,
    'CIBIL score': cibil,
    'Marital status': f.maritalStatus === 'single' ? 'Unmarried' : f.maritalStatus === 'married' ? 'Married' : f.maritalStatus,
    'House': f.livingStatus ? f.livingStatus.charAt(0).toUpperCase() + f.livingStatus.slice(1) : '',
    'Existing loans': loans.length
      ? loans.map((l, k) => l.loanType === 'other'
        ? `${k + 1}) ${otherLoanLabel(l.otherPurpose)} – EMI ₹${num(l.monthlyEMI).toLocaleString('en-IN')}`
        : `${k + 1}) ${LOAN_TYPE[l.loanType] || l.type || 'Loan'} – ${lenderDisplayName(l.lender) || '?'}${num(l.outstandingAmount) ? ` – outstanding ₹${num(l.outstandingAmount).toLocaleString('en-IN')}` : ''} – EMI ₹${num(l.monthlyEMI).toLocaleString('en-IN')}${l.hlLoanAmount ? ` – HL taken ₹${num(l.hlLoanAmount).toLocaleString('en-IN')}` : ''}${typeof l.emisPaidOk === 'boolean' ? ` – EMIs paid ${l.emisPaidOk ? '6–12+' : '<6–12'}` : ''}`).join('\n')
      : (lead.personalLoans && lead.personalLoans !== 'None' ? lead.personalLoans : 'None'),
    'Total existing EMI (₹)': num(f.existingEMI) || loans.reduce((s, l) => s + num(l.monthlyEMI), 0) || '',
    'Credit cards': cards.length
      ? cards.map((c, k) => `${k + 1}) ${lenderDisplayName(c.lender) || '?'}${num(c.creditLimit) ? ` – limit ₹${num(c.creditLimit).toLocaleString('en-IN')}` : ''} – used ₹${num(c.creditLimitUsed).toLocaleString('en-IN')}`).join('\n')
      : (lead.creditCards && lead.creditCards !== 'None' ? lead.creditCards : 'None'),
    'Loans / cards chosen to transfer': (f.loansForBT || []).map(l => `${l.lender || l.cardName || '?'} ₹${num(l.outstandingAmount || l.creditLimitUsed).toLocaleString('en-IN')}`).join(', '),
    'Banks checked': results.length || '',
    'Eligible banks (count)': results.length ? ok.length : '',
    'Highest offer': best ? bankLine(best) : '',
    'Eligible banks – amount · rate · tenure': results.length ? ok.map(bankLine).join('\n') : (lead.eligibleBanks || ''),
    'Not available – reason': no.map(r => `${r.bankName}: ${r.reason || 'Not eligible'}`).join('\n'),
    'Banks chosen by customer': lead.status === 'Selected' ? (lead.selectedBanks || '') : '',
    'Consent given': f.consentGiven ? `Yes – ${f.consentAt ? new Date(f.consentAt).toLocaleString('en-IN') : ''} (text v${f.consentVersion || '?'})` : '',
    'Consent text': f.consentGiven ? (f.consentText || '') : '',
    'Lead status': lead.status || 'New'
  };
};

/** One row per lead × bank, for sorting and filtering in Excel. */
const bankRows = (lead) => {
  const f = leadForm(lead);
  const chosen = String(lead.status === 'Selected' ? lead.selectedBanks || '' : '').toLowerCase();
  return leadResults(lead).map(r => ({
    'Date & time': lead.timestamp || '',
    'Customer name': f.customerName,
    'Mobile': f.mobileNumber,
    'Product': productOf(lead, f),
    'Bank': r.bankName,
    'Result': r.eligible ? (r.isTopUp ? 'Eligible (top-up)' : 'Eligible') : 'Not available',
    'Amount (₹)': r.eligible ? num(r.isOD ? (r.odLimit ?? r.maxEligibleLoan) : r.maxEligibleLoan) || '' : '',
    'Interest rate (%)': r.eligible ? r.interestRate ?? '' : '',
    'Monthly EMI (₹)': r.eligible ? num(r.monthlyEMI ?? r.emi) || '' : '',
    'Tenure (months)': r.eligible ? r.loanTenureMonths ?? '' : '',
    'Company category at bank': r.category || '',
    'Reason (if not available)': r.eligible ? '' : (r.reason || ''),
    'Chosen by customer': chosen && chosen.includes(String(r.bankName || '').toLowerCase().split(' ')[0]) ? 'Yes' : ''
  }));
};

const widths = (rows) => Object.keys(rows[0] || {}).map(k => ({
  wch: Math.min(60, Math.max(k.length + 2, ...rows.map(r => Math.min(60, String(r[k] ?? '').split('\n').reduce((m, line) => Math.max(m, line.length), 0) + 2))))
}));

/** Workbook with every detail of the given leads: sheet 1 one row per lead, sheet 2 one row per bank result.
 *  Also used by the Telegram bot (api/telegram.js) to send filtered lead Excels. */
export const buildLeadsWorkbook = (leads) => {
  const rows = leads.map(leadRow);
  const banks = leads.flatMap(bankRows);
  const wb = XLSX.utils.book_new();
  const s1 = XLSX.utils.json_to_sheet(rows); s1['!cols'] = widths(rows);
  XLSX.utils.book_append_sheet(wb, s1, 'Leads – full details');
  if (banks.length) {
    const s2 = XLSX.utils.json_to_sheet(banks); s2['!cols'] = widths(banks);
    XLSX.utils.book_append_sheet(wb, s2, 'Bank results');
  }
  return wb;
};

/** Excel file with every detail of the given leads, saved to the admin's computer. */
export const downloadLeadsExcel = (leads, fileSuffix) => {
  XLSX.writeFile(buildLeadsWorkbook(leads), `LaxmiCredit_Leads_${fileSuffix}_${new Date().toISOString().slice(0, 10)}.xlsx`);
};

/** Results for the report: the stored ones, or (older leads) calculated again from the lead's details. */
export const resultsForReport = async (lead) => {
  const stored = leadResults(lead);
  if (stored.length) return { results: stored, recalculated: false };
  const f = leadForm(lead);
  const userData = {
    ...f,
    basicSalary: num(f.basicSalary),
    monthlyIncome: num(lead.totalIncome) || num(f.basicSalary),
    existingEMI: num(f.existingEMI),
    cibilScore: f.cibilScore ?? f.creditScore ?? null,
    workExperience: f.workExperience || 'above_24m'
  };
  const mode = f.mode || 'pl';
  let results;
  if (mode === 'topup') results = await (await import('../../services/topUpService.js')).calculateTopUpEligibility(userData);
  else if (mode === 'od') results = await (await import('../../services/odLimitService.js')).calculateODLimitEligibility(userData);
  else results = await (await import('../../services/realLoanService.js')).calculateLoanEligibility(userData);
  return { results: results || [], recalculated: true };
};
