// Vercel serverless function: POST /api/lead-alert
// The customer site calls it after a lead is saved (kind "lead") and again once the report PDF is built
// (kind "report"). It posts the lead to the owner's Telegram group (bot "Laxmi Credit Alerts") and sends the
// customer their report on WhatsApp.
//
// Each product (pl / bt / topup / od) of a mobile number is tracked separately (Firestore alertedLeads/<mobile>_<product>):
//   - first check of that product            → "🆕 New lead"
//   - checked again with different details   → "🔁 Updated lead" listing what changed
//   - checked again with the same details     → nothing (response says skipped: 'same', so the site sends no report)
//
// Environment (Vercel → Settings → Environment Variables):
//   TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_IDS, FIREBASE_SERVICE_ACCOUNT
//   WHATSAPP_* (see lib/whatsapp.js)  the customer gets the summary WITH the report PDF on WhatsApp, once per product
//                                      per 24 hours (sent when the report arrives; never without the PDF).
import crypto from 'node:crypto';
import { sendText, sendDocument, chatIds, esc, MENU_BUTTON } from './lib/telegram.js';
import { sendEligibilitySummary, whatsappReady } from './lib/whatsapp.js';
import { firestoreReady, getDoc, updateDoc } from './lib/firestore.js';

const MAX_PDF_BYTES = 3 * 1024 * 1024;   // Vercel accepts request bodies up to 4.5 MB
const recent = new Map();                 // guards against a double submit within seconds (per running instance)
const REPEAT_WINDOW_MS = 2 * 60 * 1000;

const inr = (n) => (Number(n) > 0 ? '₹' + Math.round(Number(n)).toLocaleString('en-IN') : '–');
const str = (v, max = 80) => String(v ?? '').trim().slice(0, max);
const ALLOWED_HOSTS = /^(?:www\.)?laxmicredit\.com$|^localhost$|^127\.0\.0\.1$/;
const PRODUCTS = { pl: 'Personal Loan', bt: 'Balance Transfer', topup: 'Loan Top-Up', od: 'OD Limit' };
const productOf = (lead) => (PRODUCTS[lead.mode] ? lead.mode : 'pl');

const WA_STATUS = {
  sent: '✅ sent with the report PDF', pending: '⏳ goes with the report PDF in a few seconds', off: '',
  'no-pdf': '⚠️ not sent: the report PDF could not be built, please send it by hand',
  'no-offers': '⏭ not sent (no bank offers)', repeat: '⏭ not sent again (this product\'s report already went in the last 24 hours)',
  'no-lead': '⚠️ not sent (lead not found)'
};
const waLine = (l, wa) => {
  if (!l.whatsappOptIn || wa === 'off' || wa === undefined) return '';
  return `💬 WhatsApp to customer: ${WA_STATUS[wa] ?? '❌ ' + esc(String(wa))}`;
};

/** The details that matter to the team; a change in any of them makes an "Updated lead". */
const snapshot = (l) => {
  const best = Array.isArray(l.offers) && l.offers[0] ? l.offers[0] : {};
  return {
    name: str(l.name, 60), company: str(l.company, 80), salary: Math.round(Number(l.salary) || 0), cibil: str(l.cibil, 20),
    asked: Math.round(Number(l.asked) || 0), existingEMI: Math.round(Number(l.existingEMI) || 0),
    city: str(l.city, 40), state: str(l.state, 40), eligibleCount: Number(l.eligibleCount) || 0,
    bestBank: str(best.bank, 40), bestAmount: Math.round(Number(best.amount) || 0)
  };
};
const LABELS = {
  name: ['Name'], company: ['Company'], salary: ['Salary', inr], cibil: ['CIBIL'], asked: ['Loan asked', inr],
  existingEMI: ['Current EMIs', inr], city: ['City'], state: ['State'], eligibleCount: ['Eligible banks'],
  bestBank: ['Best offer bank'], bestAmount: ['Best offer', inr]
};
const changesBetween = (before, after) => Object.keys(LABELS)
  .filter(k => String(before[k] ?? '') !== String(after[k] ?? ''))
  .map(k => { const [label, fmt] = LABELS[k]; const f = fmt || ((v) => esc(String(v || '–'))); return `• ${label}: ${f(before[k])} → ${f(after[k])}`; });

function leadMessage(l, wa, changes) {
  const offers = Array.isArray(l.offers) ? l.offers.slice(0, 5) : [];
  const head = changes ? `🔁 <b>Updated lead: ${esc(str(l.name, 60) || 'Unknown')}</b>` : `🆕 <b>New lead: ${esc(str(l.name, 60) || 'Unknown')}</b>`;
  const lines = [
    head,
    `📅 ${esc(str(l.time, 40))}`,
    `📱 ${esc(str(l.mobile, 15))}${l.city ? ' · ' + esc(str(l.city, 40)) : ''}${l.state ? ', ' + esc(str(l.state, 40)) : ''}`,
    `💼 ${esc(str(l.company, 80) || '–')} · Salary ${inr(l.salary)}${l.cibil ? ' · CIBIL ' + esc(str(l.cibil, 20)) : ''}`,
    `🏦 ${esc(str(l.product, 40) || PRODUCTS[productOf(l)])}${Number(l.asked) > 0 ? ' · Asked ' + inr(l.asked) : ''}${Number(l.existingEMI) > 0 ? ' · Current EMIs ' + inr(l.existingEMI) : ''}`,
    `✅ Eligible banks: <b>${Number(l.eligibleCount) || 0}</b>`
  ];
  if (changes && changes.length) lines.push('', '<b>What changed</b>', ...changes);
  if (waLine(l, wa)) lines.push(waLine(l, wa));
  if (offers.length) {
    lines.push('', '<b>Top offers</b>');
    offers.forEach((o, i) => lines.push(`${i + 1}. ${esc(str(o.bank, 40))}: ${inr(o.amount)}${o.rate ? ' @ ' + esc(str(o.rate, 6)) + '%' : ''}`));
  }
  return lines.join('\n');
}

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.status(405).json({ ok: false }); return; }
  if (!process.env.TELEGRAM_BOT_TOKEN || !chatIds().length) { res.status(503).json({ ok: false, error: 'not configured' }); return; }

  // Only our own site may call this (browsers always send Origin on a cross-site POST).
  const origin = req.headers.origin || '';
  try { if (origin && !ALLOWED_HOSTS.test(new URL(origin).hostname)) { res.status(403).json({ ok: false }); return; } } catch { res.status(403).json({ ok: false }); return; }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const lead = body.lead || {};
  const mobile = str(lead.mobile, 15).replace(/\D/g, '').slice(-10);
  if (!/^[6-9]\d{9}$/.test(mobile) || !str(lead.name)) { res.status(400).json({ ok: false, error: 'bad lead' }); return; }

  const product = productOf(lead);
  const isReport = body.kind === 'report';
  const snap = snapshot(lead);
  const hash = crypto.createHash('sha1').update(JSON.stringify(snap)).digest('hex').slice(0, 16);

  // A double submit of the very same check within seconds gets one alert.
  const key = `${mobile}:${product}:${hash}:${isReport ? 'report' : 'lead'}`;
  const last = recent.get(key);
  if (last && Date.now() - last < REPEAT_WINDOW_MS) { res.status(200).json({ ok: true, skipped: 'repeat' }); return; }
  recent.set(key, Date.now());

  try {
    // New, updated or unchanged? (per mobile number and product)
    let changes = null;
    if (!isReport && firestoreReady()) {
      const id = `${mobile}_${product}`;
      const prev = await getDoc('alertedLeads', id).catch(() => null);
      if (prev && prev.hash === hash) { res.status(200).json({ ok: true, skipped: 'same' }); return; }
      if (prev) changes = changesBetween(prev, snap);
      await updateDoc('alertedLeads', id, { ...snap, hash, mobile, product, at: new Date().toISOString() }).catch(err => console.error('alertedLeads save failed', err));
    }

    const sent = [];
    let pdf = null;
    if (isReport && body.pdfBase64) {
      const buf = Buffer.from(String(body.pdfBase64), 'base64');
      if (buf.length > 0 && buf.length <= MAX_PDF_BYTES && buf.subarray(0, 4).toString() === '%PDF') pdf = buf;
    }
    const fileName = str(body.fileName, 80).replace(/[^\w.-]/g, '_') || 'Laxmi_Credit_Eligibility_Report.pdf';
    const customer = { mobile, product, name: str(lead.name, 60), eligibleCount: lead.eligibleCount };

    // The customer's WhatsApp goes with the report (second call), so the Telegram report caption can say whether it went.
    let wa = 'off';
    if (lead.whatsappOptIn === true && whatsappReady()) {
      wa = isReport ? await sendEligibilitySummary({ ...customer, pdf, fileName }) : 'pending';
      // This product's report already went in the last 24 hours: say so now instead of "goes with the report".
      if (!isReport && firestoreReady()) {
        const prevSent = await getDoc('whatsappSent', `${mobile}_${product}`).catch(() => null);
        if (prevSent?.at && Date.now() - new Date(prevSent.at).getTime() < 24 * 3600 * 1000) wa = 'repeat';
      }
    }

    for (const chat of chatIds()) {
      if (!isReport) sent.push(await sendText(chat, leadMessage(lead, wa, changes), MENU_BUTTON));
      else if (pdf) {
        const caption = [`📄 ${PRODUCTS[product]} report: ${esc(str(lead.name, 60))} (${mobile})`, waLine(lead, wa)].filter(Boolean).join('\n');
        sent.push(await sendDocument(chat, pdf, fileName, caption, MENU_BUTTON));
      } else if (waLine(lead, wa)) {
        sent.push(await sendText(chat, `${esc(str(lead.name, 60))} (${mobile}): ${PRODUCTS[product]} report PDF could not be built.\n${waLine(lead, wa)}`, MENU_BUTTON));
      }
    }
    res.status(200).json({ ok: sent.every(Boolean), kind: changes ? 'update' : 'new' });
  } catch (err) {
    console.error('lead-alert failed', err);
    res.status(502).json({ ok: false });
  }
}
