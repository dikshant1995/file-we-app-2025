// WhatsApp Cloud API (Meta, direct): sends the customer's eligibility summary from +91 95091 88340.
//
// Template eligibility_report_pdf_v2 (WhatsApp Manager → Message templates), Utility, English: Document header (the
// report PDF) and body {{1}} first name, {{2}} product (Personal Loan / Balance Transfer / Loan Top-Up / OD Limit),
// {{3}} number of banks with an offer. The message always goes WITH the PDF, never without it.
//
// Environment (Vercel): WHATSAPP_TOKEN (permanent System User token), WHATSAPP_PHONE_NUMBER_ID (1502759049584046),
//   WHATSAPP_TEMPLATE_LANG (default en).
//
// Safety: a message goes only to a number that has a lead saved in the last 30 minutes, at most once per number and
// product per 24 hours (record in Firestore whatsappSent/<mobile>_<product>), so the endpoint cannot be used to
// message strangers. A customer who checks two products (e.g. personal loan, then OD limit) gets both reports.
import { firestoreReady, leadsByMobile, getDoc, setDoc } from './firestore.js';

const GRAPH = 'https://graph.facebook.com/v23.0';
const DAY_MS = 24 * 3600 * 1000;
const LEAD_FRESH_MS = 30 * 60 * 1000;
const TEMPLATE = 'eligibility_report_pdf_v2';
const PRODUCT_NAMES = { pl: 'Personal Loan', bt: 'Balance Transfer', topup: 'Loan Top-Up', od: 'OD Limit' };

export const whatsappReady = () => Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);

const auth = () => ({ Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}` });
const phoneUrl = (path) => `${GRAPH}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/${path}`;

const firstName = (name) => {
  const first = String(name || '').trim().split(/\s+/)[0] || 'there';
  return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
};

/** Uploads the PDF to WhatsApp (one retry); resolves with its media id. */
async function uploadPdf(buffer, fileName) {
  try { return await uploadOnce(buffer, fileName); } catch { return uploadOnce(buffer, fileName); }
}
async function uploadOnce(buffer, fileName) {
  const form = new FormData();
  form.append('messaging_product', 'whatsapp');
  form.append('type', 'application/pdf');
  form.append('file', new Blob([buffer], { type: 'application/pdf' }), fileName);
  const res = await fetch(phoneUrl('media'), { method: 'POST', headers: auth(), body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.id) throw new Error('PDF upload failed: ' + (data.error?.message || res.status));
  return data.id;
}

/**
 * Sends the eligibility summary with the report PDF.
 * Resolves with 'sent' | 'off' | 'no-pdf' | 'no-offers' | 'repeat' | 'no-lead' | 'failed: <reason>'.
 */
export async function sendEligibilitySummary({ mobile, product = 'pl', name, eligibleCount, pdf, fileName }) {
  if (!whatsappReady()) return 'off';
  if (!firestoreReady()) return 'failed: Firebase not connected';
  const count = Number(eligibleCount) || 0;
  if (count < 1) return 'no-offers'; // the template says "N partner banks have shown offers"
  if (!pdf) return 'no-pdf';

  try {
    const leads = await leadsByMobile(mobile);
    const fresh = leads.find(l => l.createdAt && Date.now() - new Date(l.createdAt).getTime() < LEAD_FRESH_MS);
    if (!fresh) return 'no-lead';
    const sentId = `${mobile}_${product}`;
    const last = await getDoc('whatsappSent', sentId);
    if (last?.at && Date.now() - new Date(last.at).getTime() < DAY_MS) return 'repeat';

    const file = fileName || 'Laxmi_Credit_Eligibility_Report.pdf';
    const mediaId = await uploadPdf(pdf, file);
    const components = [
      { type: 'header', parameters: [{ type: 'document', document: { id: mediaId, filename: file } }] },
      { type: 'body', parameters: [firstName(name || fresh.name), PRODUCT_NAMES[product] || PRODUCT_NAMES.pl, String(count)].map(text => ({ type: 'text', text })) }
    ];

    const res = await fetch(phoneUrl('messages'), {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: '91' + mobile,
        type: 'template',
        template: {
          name: TEMPLATE,
          language: { code: process.env.WHATSAPP_TEMPLATE_LANG || 'en' },
          components
        }
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      console.error('whatsapp send failed', res.status, JSON.stringify(data.error || data).slice(0, 300));
      return 'failed: ' + (data.error?.error_user_msg || data.error?.message || res.status);
    }
    await setDoc('whatsappSent', sentId, { mobile, product, at: new Date().toISOString(), messageId: data.messages?.[0]?.id || '', leadId: fresh.docId || '' })
      .catch(err => console.error('saving whatsappSent failed', err));
    return 'sent';
  } catch (err) {
    console.error('whatsapp send error', err);
    return 'failed: ' + (err?.message || 'error');
  }
}

/** 24-hour customer service window: free-form messages are allowed only this long after the customer's last message. */
export const SERVICE_WINDOW_MS = DAY_MS;

/**
 * Sends a plain text reply (only works inside the 24-hour window that opens when the customer messages us).
 * Resolves with { ok, id, error }.
 */
export async function sendWhatsAppText(mobile, text) {
  if (!whatsappReady()) return { ok: false, error: 'WhatsApp not configured' };
  const res = await fetch(phoneUrl('messages'), {
    method: 'POST',
    headers: { ...auth(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', to: '91' + String(mobile).slice(-10), type: 'text', text: { body: String(text).slice(0, 4000), preview_url: false } })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return { ok: false, error: data.error?.error_user_msg || data.error?.message || String(res.status) };
  return { ok: true, id: data.messages?.[0]?.id || '' };
}
