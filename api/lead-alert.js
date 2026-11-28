// Vercel serverless function: POST /api/lead-alert
// The customer site calls it after a new lead is saved. It posts a short summary of the lead to the owner's
// Telegram chat (bot "Laxmi Credit Alerts") and, when the browser sends it, the customer's eligibility report PDF.
//
// Environment (Vercel → Settings → Environment Variables):
//   TELEGRAM_BOT_TOKEN  token from @BotFather (never in the code or the browser)
//   TELEGRAM_CHAT_IDS   comma-separated chat ids that get the alerts (owner chat, team group)
import { sendText, sendDocument, chatIds, esc, MENU_BUTTON } from './lib/telegram.js';

const MAX_PDF_BYTES = 3 * 1024 * 1024;   // Vercel accepts request bodies up to 4.5 MB
const recent = new Map();                 // mobile → time of last alert (per running instance; best effort)
const REPEAT_WINDOW_MS = 10 * 60 * 1000;

const inr = (n) => (Number(n) > 0 ? '₹' + Math.round(Number(n)).toLocaleString('en-IN') : '–');
const str = (v, max = 80) => String(v ?? '').trim().slice(0, max);
const ALLOWED_HOSTS = /^(?:www\.)?laxmicredit\.com$|^localhost$|^127\.0\.0\.1$/;

function leadMessage(l) {
  const offers = Array.isArray(l.offers) ? l.offers.slice(0, 5) : [];
  const lines = [
    `🆕 <b>New lead: ${esc(str(l.name, 60) || 'Unknown')}</b>`,
    `📅 ${esc(str(l.time, 40))}`,
    `📱 ${esc(str(l.mobile, 15))}${l.city ? ' · ' + esc(str(l.city, 40)) : ''}${l.state ? ', ' + esc(str(l.state, 40)) : ''}`,
    `💼 ${esc(str(l.company, 80) || '–')} · Salary ${inr(l.salary)}${l.cibil ? ' · CIBIL ' + esc(str(l.cibil, 4)) : ''}`,
    `🏦 ${esc(str(l.product, 40) || 'Personal Loan')}${Number(l.asked) > 0 ? ' · Asked ' + inr(l.asked) : ''}${Number(l.existingEMI) > 0 ? ' · Current EMIs ' + inr(l.existingEMI) : ''}`,
    `✅ Eligible banks: <b>${Number(l.eligibleCount) || 0}</b>`
  ];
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
  const mobile = str(lead.mobile, 15).replace(/\D/g, '');
  if (!/^[6-9]\d{9}$/.test(mobile.slice(-10)) || !str(lead.name)) { res.status(400).json({ ok: false, error: 'bad lead' }); return; }

  // The same customer re-checking within a few minutes gets one alert, not many.
  const key = mobile.slice(-10) + ':' + (body.kind || 'lead');
  const last = recent.get(key);
  if (last && Date.now() - last < REPEAT_WINDOW_MS) { res.status(200).json({ ok: true, skipped: 'repeat' }); return; }
  recent.set(key, Date.now());

  try {
    const sent = [];
    for (const chat of chatIds()) {
      if (body.kind !== 'report') sent.push(await sendText(chat, leadMessage(lead), MENU_BUTTON));
      if (body.pdfBase64) {
        const pdf = Buffer.from(String(body.pdfBase64), 'base64');
        if (pdf.length > 0 && pdf.length <= MAX_PDF_BYTES && pdf.subarray(0, 4).toString() === '%PDF') {
          const fileName = str(body.fileName, 80).replace(/[^\w.-]/g, '_') || 'Eligibility_Report.pdf';
          sent.push(await sendDocument(chat, pdf, fileName, `📄 Report: ${esc(str(lead.name, 60))} (${esc(mobile.slice(-10))})`, MENU_BUTTON));
        }
      }
    }
    res.status(200).json({ ok: sent.every(Boolean) });
  } catch (err) {
    console.error('lead-alert failed', err);
    res.status(502).json({ ok: false });
  }
}
