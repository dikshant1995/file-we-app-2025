// Tells the owner's Telegram (bot "Laxmi Credit Alerts", see api/lead-alert.js) about a lead: first a short summary
// right away, then the customer's eligibility report PDF once it is built in the background (the server also sends
// that report to the customer on WhatsApp). Each product of a mobile number is tracked separately; a re-check with
// exactly the same details sends nothing. Never throws and never slows the customer's results screen.
import { parseLeadForm, parseLeadResults } from './leadParse.js';

const ENDPOINT = '/api/lead-alert';
const SENT_KEY = 'lx_alerted_';

const post = (payload) => fetch(ENDPOINT, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(payload),
  keepalive: payload.pdfBase64 ? false : true // keepalive bodies are capped at 64 KB
}).catch(() => null);

const blobToBase64 = (blob) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
  reader.onerror = reject;
  reader.readAsDataURL(blob);
});

/** Short text fingerprint of the details that matter (same details → same fingerprint). */
const fingerprint = (o) => {
  const text = JSON.stringify([o.name, o.company, o.salary, o.cibil, o.asked, o.existingEMI, o.city, o.state, o.eligibleCount, (o.offers || []).map(x => [x.bank, x.amount, x.rate])]);
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
};

const whenIdle = (fn, delay) => setTimeout(() => (window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 4000 }) : fn()), delay);

/** lead: the object saveLead() returned (null when the lead was not saved, e.g. a test entry). */
export function sendLeadAlert(lead) {
  try {
    if (!lead || !lead.mobile || typeof window === 'undefined') return;
    // Local development: no alerts unless asked for with localStorage lx_test_alerts = '1'.
    const host = window.location.hostname;
    if ((host === 'localhost' || host === '127.0.0.1') && localStorage.getItem('lx_test_alerts') !== '1') return;

    const form = parseLeadForm(lead);
    const results = parseLeadResults(lead);
    // Offer amount as the results page shows it: OD limit for OD, otherwise the maximum eligible loan.
    const amountOf = (r) => Number(r.isOD ? (r.odLimit ?? r.maxEligibleLoan) : r.maxEligibleLoan) || 0;
    const eligible = results.filter(r => r && r.eligible && amountOf(r) > 0)
      .sort((a, b) => amountOf(b) - amountOf(a));
    const summary = {
      mode: lead.uiMode || lead.mode || 'pl', // product: pl / bt / topup / od (each tracked separately)
      name: lead.name, mobile: lead.mobile, city: lead.city, state: lead.state,
      time: lead.timestamp, company: lead.company, salary: lead.totalIncome || lead.basicSalary,
      cibil: form.isNewToCredit || String(form.creditScore ?? form.cibilScore) === '-1' ? 'New to credit' : (form.creditScore ?? form.cibilScore ?? ''), product: lead.productType, asked: lead.askedLoanAmount, existingEMI: lead.existingEMI,
      eligibleCount: eligible.length,
      whatsappOptIn: form.whatsappOptIn === true, // customer ticked "WhatsApp updates" on the form
      offers: eligible.slice(0, 5).map(r => ({ bank: r.bankName, amount: amountOf(r), rate: r.interestRate }))
    };
    // The same check shown again in this tab (page refresh, back button): nothing new to tell.
    const sentKey = SENT_KEY + String(lead.mobile).slice(-10) + '_' + summary.mode + '_' + fingerprint(summary);
    try { if (sessionStorage.getItem(sentKey)) return; sessionStorage.setItem(sentKey, '1'); } catch { /* private mode */ }

    const leadReply = post({ kind: 'lead', lead: summary }).then(r => (r && r.ok ? r.json() : null)).catch(() => null);

    // The PDF takes a moment to draw, so build it after the results screen has settled.
    whenIdle(async () => {
      // The server saw these exact details before for this product: no new report needed.
      const reply = await leadReply;
      if (reply && (reply.skipped === 'same' || reply.skipped === 'repeat')) return;
      // html2pdf lays an invisible full-screen layer over the page while it draws; let taps go through it so the
      // customer can keep using the results screen meanwhile.
      const passThrough = document.createElement('style');
      passThrough.textContent = '.html2pdf__overlay{pointer-events:none!important}';
      document.head.appendChild(passThrough);
      try {
        const { downloadEligibilityReport } = await import('./eligibilityReport.js');
        // The customer's WhatsApp message goes only with the PDF, so try building it up to 3 times.
        let built = null;
        for (let attempt = 1; attempt <= 3 && !built; attempt++) {
          try {
            const out = await downloadEligibilityReport({ form, results, save: false });
            if (out?.blob && out.blob.size > 0 && out.blob.size <= 3 * 1024 * 1024) built = out;
          } catch (err) {
            console.warn(`Lead report attempt ${attempt} failed:`, err);
          }
          if (!built && attempt < 3) await new Promise(r => setTimeout(r, 1500));
        }
        // Still no PDF: tell the server anyway, so the owner's Telegram says the report needs sending by hand.
        if (!built) { post({ kind: 'report', lead: summary }); return; }
        post({ kind: 'report', lead: summary, fileName: built.fileName, pdfBase64: await blobToBase64(built.blob) });
      } catch (err) {
        console.warn('Lead report alert notice:', err);
        post({ kind: 'report', lead: summary });
      } finally {
        passThrough.remove();
      }
    }, 2500);
  } catch (err) {
    console.warn('Lead alert notice:', err);
  }
}
