// Lists the customer form shows for running loans and credit cards (owner 2026-12-04: every lender / card issuer
// in the list, so nobody has to pick "Other"). Values are lowercase keys stored with the lead; keep old values
// unchanged (old leads and the engine's same-lender checks use them).

const o = (value, label) => ({ value, label });

/** Our 17 partner lenders (the only ones that can top up / take over a personal loan). Values as stored. */
export const PARTNER_LENDERS = [
  o('hdfc bank', 'HDFC Bank'), o('icici bank', 'ICICI Bank'), o('axis bank', 'Axis Bank'), o('kotak mahindra bank', 'Kotak Mahindra Bank'),
  o('idfc bank', 'IDFC First Bank'), o('indusind bank', 'IndusInd Bank'), o('bandhan bank', 'Bandhan Bank'),
  o('au small finance bank', 'AU Small Finance Bank'), o('tata capital', 'Tata Capital'), o('aditya birla finance', 'Aditya Birla Finance'),
  o('axis finance', 'Axis Finance'), o('poonawala finance', 'Poonawalla Fincorp'), o('cholamandalam finance', 'Cholamandalam Finance'),
  o('l&t finance', 'L&T Finance'), o('smfg india credit', 'SMFG India Credit (Fullerton)'), o('incred finance', 'InCred Finance'),
  o('piramal finance', 'Piramal Finance')
];
export const PARTNER_LENDER_VALUES = new Set(PARTNER_LENDERS.map(x => x.value));

const OTHER_BANKS = [
  o('sbi cards / sbi bank', 'State Bank of India (SBI)'), o('bank of baroda', 'Bank of Baroda'), o('punjab national bank', 'Punjab National Bank (PNB)'),
  o('canara bank', 'Canara Bank'), o('union bank of india', 'Union Bank of India'), o('bank of india', 'Bank of India'),
  o('indian bank', 'Indian Bank'), o('central bank of india', 'Central Bank of India'), o('indian overseas bank', 'Indian Overseas Bank'),
  o('uco bank', 'UCO Bank'), o('bank of maharashtra', 'Bank of Maharashtra'), o('punjab & sind bank', 'Punjab & Sind Bank'),
  o('idbi bank', 'IDBI Bank'), o('yes bank', 'YES Bank'), o('rbl bank', 'RBL Bank'), o('federal bank', 'Federal Bank'),
  o('south indian bank', 'South Indian Bank'), o('karur vysya bank', 'Karur Vysya Bank'), o('city union bank', 'City Union Bank'),
  o('dcb bank', 'DCB Bank'), o('csb bank', 'CSB Bank'), o('karnataka bank', 'Karnataka Bank'), o('j&k bank', 'J&K Bank'),
  o('tamilnad mercantile bank', 'Tamilnad Mercantile Bank'), o('dhanlaxmi bank', 'Dhanlaxmi Bank'),
  o('standard chartered bank', 'Standard Chartered Bank'), o('hsbc bank', 'HSBC Bank'), o('citibank', 'Citibank'), o('dbs bank', 'DBS Bank'),
  o('deutsche bank', 'Deutsche Bank'), o('equitas small finance bank', 'Equitas Small Finance Bank'),
  o('ujjivan small finance bank', 'Ujjivan Small Finance Bank'), o('jana small finance bank', 'Jana Small Finance Bank'),
  o('esaf small finance bank', 'ESAF Small Finance Bank'), o('utkarsh small finance bank', 'Utkarsh Small Finance Bank'),
  o('suryoday small finance bank', 'Suryoday Small Finance Bank'), o('saraswat bank', 'Saraswat Co-operative Bank'),
  o('co-operative bank', 'Other co-operative bank')
];

const NBFCS_AND_APPS = [
  o('bajaj finance', 'Bajaj Finance'), o('hero fincorp', 'Hero FinCorp'), o('hdb financial services', 'HDB Financial Services'),
  o('iifl finance', 'IIFL Finance'), o('shriram finance', 'Shriram Finance'), o('mahindra finance', 'Mahindra Finance'),
  o('muthoot finance', 'Muthoot Finance'), o('manappuram finance', 'Manappuram Finance'), o('dmi finance', 'DMI Finance'),
  o('clix capital', 'Clix Capital'), o('home credit', 'Home Credit'), o('navi', 'Navi'), o('moneyview', 'MoneyView'),
  o('kreditbee', 'KreditBee'), o('fibe', 'Fibe (EarlySalary)'), o('kissht', 'Kissht'), o('paysense', 'PaySense'), o('cashe', 'CASHe'),
  o('cred', 'CRED (CRED Cash)'), o('prefr', 'Prefr'), o('moneytap', 'MoneyTap'), o('stashfin', 'Stashfin'), o('moneywide', 'MoneyWide'),
  o('upwards', 'Upwards'), o('lendingkart', 'Lendingkart'), o('zype', 'Zype'), o('smartcoin', 'SmartCoin'), o('mpokket', 'mPokket'),
  o('branch', 'Branch'), o('truebalance', 'TrueBalance'), o('nira', 'NIRA'), o('lazypay', 'LazyPay'), o('paytm', 'Paytm (partner lender)'),
  o('google pay', 'Google Pay (partner lender)'), o('other app loan', 'Other loan app')
];

const HOUSING_FINANCE = [
  o('lic housing finance', 'LIC Housing Finance'), o('pnb housing finance', 'PNB Housing Finance'), o('bajaj housing finance', 'Bajaj Housing Finance'),
  o('icici home finance', 'ICICI Home Finance'), o('tata capital housing', 'Tata Capital Housing Finance'), o('aadhar housing finance', 'Aadhar Housing Finance'),
  o('aavas financiers', 'Aavas Financiers'), o('can fin homes', 'Can Fin Homes'), o('gic housing finance', 'GIC Housing Finance'),
  o('home first finance', 'Home First Finance'), o('sammaan capital', 'Sammaan Capital (Indiabulls)'), o('godrej housing finance', 'Godrej Housing Finance'),
  o('shriram housing finance', 'Shriram Housing Finance'), o('repco home finance', 'Repco Home Finance'), o('l&t housing', 'L&T Housing Finance')
];

/** Lender list for personal loans and home loans, in groups (shown as <optgroup>). */
export const LOAN_LENDER_GROUPS = [
  { label: 'Our partner banks & NBFCs', options: PARTNER_LENDERS },
  { label: 'Other banks', options: OTHER_BANKS },
  { label: 'NBFCs & loan apps', options: NBFCS_AND_APPS },
  { label: 'Housing finance companies', options: HOUSING_FINANCE },
  { label: 'Not in this list', options: [o('other', 'Other bank / NBFC')] }
];

/** Credit card issuers (co-brand cards are listed under the bank that issues them). */
export const CARD_ISSUER_GROUPS = [
  { label: 'Most used', options: [
    o('hdfc bank', 'HDFC Bank (incl. Tata Neu, Swiggy, IndianOil)'), o('sbi cards / sbi bank', 'SBI Card (incl. SimplyCLICK, Cashback, BPCL)'),
    o('icici bank', 'ICICI Bank (incl. Amazon Pay)'), o('axis bank', 'Axis Bank (incl. Flipkart, Airtel, ex-Citi cards)'),
    o('kotak mahindra bank', 'Kotak Mahindra Bank'), o('american express', 'American Express'), o('idfc bank', 'IDFC First Bank'),
    o('indusind bank', 'IndusInd Bank'), o('rbl bank', 'RBL Bank (incl. Bajaj Finserv RBL)'), o('yes bank', 'YES Bank'),
    o('au small finance bank', 'AU Small Finance Bank'), o('federal bank', 'Federal Bank (incl. Scapia, OneCard)'),
    o('standard chartered bank', 'Standard Chartered Bank'), o('hsbc bank', 'HSBC Bank'), o('bobcard', 'BOBCARD (Bank of Baroda)')
  ] },
  { label: 'Other banks', options: [
    o('punjab national bank', 'Punjab National Bank (PNB)'), o('canara bank', 'Canara Bank'), o('union bank of india', 'Union Bank of India'),
    o('bank of india', 'Bank of India'), o('indian bank', 'Indian Bank'), o('central bank of india', 'Central Bank of India'),
    o('indian overseas bank', 'Indian Overseas Bank'), o('uco bank', 'UCO Bank'), o('bank of maharashtra', 'Bank of Maharashtra'),
    o('punjab & sind bank', 'Punjab & Sind Bank'), o('idbi bank', 'IDBI Bank'), o('south indian bank', 'South Indian Bank (incl. OneCard)'),
    o('karur vysya bank', 'Karur Vysya Bank'), o('city union bank', 'City Union Bank'), o('dcb bank', 'DCB Bank'),
    o('csb bank', 'CSB Bank (incl. Jupiter Edge, OneCard)'), o('sbm bank', 'SBM Bank (incl. OneCard, Kiwi)'), o('karnataka bank', 'Karnataka Bank'),
    o('j&k bank', 'J&K Bank'), o('tamilnad mercantile bank', 'Tamilnad Mercantile Bank'), o('dbs bank', 'DBS Bank'), o('citibank', 'Citibank'),
    o('bandhan bank', 'Bandhan Bank'), o('equitas small finance bank', 'Equitas Small Finance Bank'),
    o('utkarsh small finance bank', 'Utkarsh Small Finance Bank'), o('ujjivan small finance bank', 'Ujjivan Small Finance Bank'),
    o('saraswat bank', 'Saraswat Co-operative Bank'), o('co-operative bank', 'Other co-operative bank')
  ] },
  { label: 'Not in this list', options: [o('other', 'Other card issuer')] }
];

/** What an "other" loan is for (no lender / amount asked: only its EMI counts). */
export const OTHER_LOAN_PURPOSES = [
  o('car', 'Car Loan'), o('two_wheeler', 'Two-wheeler Loan'), o('gold', 'Gold Loan'), o('education', 'Education Loan'),
  o('business', 'Business Loan'), o('lap', 'Loan Against Property'), o('consumer', 'Consumer Durable / EMI Loan') /* no word "card": the engine treats "card" loans as credit cards */,
  o('app', 'Instant / App Loan'), o('agri', 'Agriculture / Kisan Loan'), o('other', 'Other Loan')
];
export const otherLoanLabel = (purpose) => OTHER_LOAN_PURPOSES.find(x => x.value === purpose)?.label || 'Other Loan';

const ALL = new Map();
[...LOAN_LENDER_GROUPS, ...CARD_ISSUER_GROUPS].forEach(g => g.options.forEach(x => { if (!ALL.has(x.value)) ALL.set(x.value, x.label); }));
ALL.set('other', 'Other bank / NBFC');
/** Display name for a stored lender / issuer value (old leads keep working). Card-only extras are trimmed. */
export const lenderDisplayName = (value) => {
  if (!value) return '';
  const label = ALL.get(String(value).trim().toLowerCase());
  return label ? label.replace(/\s*\(incl\.[^)]*\)/, '') : String(value);
};
