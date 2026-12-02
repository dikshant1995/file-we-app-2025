// Vercel serverless function: POST /api/telegram — webhook of the "Laxmi Credit Alerts" Telegram bot.
//
// Every bot message ends with a "📋 Menu" button. The menu offers:
//   📊 Excel report  → pick period → product → loan amount (buttons), then the bot sends the filtered lead Excel
//   📈 Today summary → today's leads: count, products, names
//   🩺 Website health → key pages up? how fast?
// Typed commands do the same: /menu, /excel, /summary, /health. /start or /id from any chat shows that chat's id.
// Only chats in TELEGRAM_CHAT_IDS can use the menu.
//
// Environment: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_IDS, TELEGRAM_WEBHOOK_SECRET (Telegram sends it back in a header,
// so nobody else can post fake updates here), FIREBASE_SERVICE_ACCOUNT (to read leads for Excel / summary).
import * as XLSX from 'xlsx';
import { sendText, editText, answerCallback, sendFile, chatIds, esc, keyboard, MENU_BUTTON } from './lib/telegram.js';
import { firestoreReady, leadsBetween, docsSince, getDoc } from './lib/firestore.js';
import { sendWhatsAppText, SERVICE_WINDOW_MS } from './lib/whatsapp.js';
import { buildLeadsWorkbook, leadAskedAmount, leadResults } from '../src/components/admin/leadExport.js';

const SITE = 'https://www.laxmicredit.com';

/* ---------------- menu ---------------- */

const MENU_TEXT = '<b>Laxmi Credit Alerts</b>\nNew leads and their reports come here automatically.\nWhat do you need?';
const MENU = keyboard([
  [['📊 Excel report', 'x'], ['📈 Today summary', 'sum']],
  [['🩺 Website health', 'hl']]
]);

/* ---------------- dates (India time) ---------------- */

const IST_MS = 5.5 * 3600 * 1000;
/** UTC ISO of midnight India time, `y`-`m`-`d` given as India calendar values (month 0-based; overflow allowed). */
const istMidnight = (y, m, d) => new Date(Date.UTC(y, m, d) - IST_MS).toISOString();

function periodRange(code) {
  const now = new Date(Date.now() + IST_MS); // India wall-clock in UTC fields
  const y = now.getUTCFullYear(), m = now.getUTCMonth(), d = now.getUTCDate();
  const dow = (now.getUTCDay() + 6) % 7; // Monday = 0
  switch (code) {
    case 'yd': return { since: istMidnight(y, m, d - 1), until: istMidnight(y, m, d), label: 'Yesterday' };
    case 'tw': return { since: istMidnight(y, m, d - dow), until: null, label: 'This week' };
    case 'tm': return { since: istMidnight(y, m, 1), until: null, label: 'This month' };
    case 'lm': return { since: istMidnight(y, m - 1, 1), until: istMidnight(y, m, 1), label: 'Last month' };
    default: return { since: istMidnight(y, m, d), until: null, label: 'Today' };
  }
}

/* ---------------- lead filters ---------------- */

const PERIODS = [['Today', 'td'], ['Yesterday', 'yd'], ['This week', 'tw'], ['This month', 'tm'], ['Last month', 'lm']];
const PRODUCTS = [['All products', 'all'], ['Personal loan', 'pl'], ['Balance transfer', 'bt'], ['Top-up', 'tu'], ['OD limit', 'od']];
const AMOUNTS = [['Any amount', 'all'], ['Below ₹5 L', 'lt5'], ['₹5–10 L', '5to10'], ['₹10–25 L', '10to25'], ['Above ₹25 L', 'gt25']];
const labelOf = (list, code) => (list.find(([, c]) => c === code) || list[0])[0];

/** 'pl' | 'bt' | 'tu' | 'od' for a lead. */
function productOf(lead) {
  const mode = String(lead.uiMode || lead.mode || '').toLowerCase();
  const code = String(lead.productCode || '').toUpperCase();
  if (mode === 'topup' || code === 'TOPUP') return 'tu';
  if (mode === 'od' || code.startsWith('OD')) return 'od';
  if (mode === 'bt' || code === 'PL_BT') return 'bt';
  return 'pl';
}

const offerAmount = (r) => Number(r?.isOD ? (r.odLimit ?? r.maxEligibleLoan) : r?.maxEligibleLoan) || 0;
const bestOffer = (lead) => leadResults(lead).filter(r => r && r.eligible).reduce((m, r) => Math.max(m, offerAmount(r)), 0);
/** Loan amount used for the amount filter: what the customer asked for, or (no amount asked, e.g. OD) the best offer. */
const amountOf = (lead) => leadAskedAmount(lead) || bestOffer(lead);

function amountMatches(code, amt) {
  const L = 100000;
  if (code === 'lt5') return amt > 0 && amt < 5 * L;
  if (code === '5to10') return amt >= 5 * L && amt < 10 * L;
  if (code === '10to25') return amt >= 10 * L && amt < 25 * L;
  if (code === 'gt25') return amt >= 25 * L;
  return true;
}

/* ---------------- actions ---------------- */

const inr = (n) => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');
const lakh = (n) => (Number(n) > 0 ? '₹' + (Number(n) / 100000).toFixed(Number(n) % 100000 ? 2 : 0) + ' L' : '–');
const NAMES = { pl: 'Personal loan', bt: 'Balance transfer', tu: 'Top-up', od: 'OD limit' };
const NEEDS_FIREBASE = '⚠️ Lead data is not connected yet (FIREBASE_SERVICE_ACCOUNT is missing in Vercel).';

async function sendExcel(chatId, period, product, amount) {
  if (!firestoreReady()) return sendText(chatId, NEEDS_FIREBASE, MENU_BUTTON);
  const range = periodRange(period);
  const all = await leadsBetween(range.since, range.until);
  const leads = all.filter(l => (product === 'all' || productOf(l) === product) && amountMatches(amount, amountOf(l)));
  const filters = `${range.label} · ${labelOf(PRODUCTS, product)} · ${labelOf(AMOUNTS, amount)}`;
  if (!leads.length) return sendText(chatId, `📊 <b>No leads</b> for ${esc(filters)}.`, MENU_BUTTON);

  const wb = buildLeadsWorkbook(leads);
  // Extra sheet: what happened to each customer's WhatsApp report (from whatsappSent, filled by the Meta webhook).
  const sentByKey = new Map((await docsSince('whatsappSent', 'at', range.since).catch(() => [])).map(d => [`${d.mobile}_${d.product || 'pl'}`, d]));
  const productKey = (l) => { const m = String(l.uiMode || l.mode || '').toLowerCase(); return ['pl', 'bt', 'topup', 'od'].includes(m) ? m : 'pl'; };
  const fmt = (iso) => (iso ? new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) : '');
  const waRows = leads.map(l => {
    const w = sentByKey.get(`${String(l.mobile || '').replace(/\D/g, '').slice(-10)}_${productKey(l)}`);
    return {
      'Customer name': l.name || '', 'Mobile': l.mobile || '',
      'WhatsApp report': w ? (w.status || 'sent') : 'not sent',
      'Sent at': fmt(w?.at), 'Delivered at': fmt(w?.deliveredAt), 'Read at': fmt(w?.readAt), 'Error': w?.error || ''
    };
  });
  const ws = XLSX.utils.json_to_sheet(waRows);
  ws['!cols'] = [{ wch: 24 }, { wch: 14 }, { wch: 16 }, { wch: 22 }, { wch: 22 }, { wch: 22 }, { wch: 40 }];
  XLSX.utils.book_append_sheet(wb, ws, 'WhatsApp status');
  const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  const day = new Date(Date.now() + IST_MS).toISOString().slice(0, 10);
  const fileName = `LaxmiCredit_Leads_${range.label.replace(/\s+/g, '')}_${product}_${amount}_${day}.xlsx`;
  const total = leads.reduce((s, l) => s + leadAskedAmount(l), 0);
  return sendFile(chatId, buffer, fileName, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    `📊 <b>${leads.length} lead${leads.length === 1 ? '' : 's'}</b> · ${esc(filters)}\nTotal loan asked: ${inr(total)}`, MENU_BUTTON);
}

async function todaySummary(chatId) {
  if (!firestoreReady()) return sendText(chatId, NEEDS_FIREBASE, MENU_BUTTON);
  const range = periodRange('td');
  const leads = await leadsBetween(range.since, null);
  const time = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });
  if (!leads.length) return sendText(chatId, `📈 <b>Today so far</b> · ${esc(time)}\nNo leads yet today.`, MENU_BUTTON);
  const byProduct = {};
  leads.forEach(l => { const p = productOf(l); byProduct[p] = (byProduct[p] || 0) + 1; });
  const withOffer = leads.filter(l => bestOffer(l) > 0).length;
  const total = leads.reduce((s, l) => s + leadAskedAmount(l), 0);
  const wa = await docsSince('whatsappSent', 'at', range.since).catch(() => []);
  const waCount = (st) => wa.filter(w => st.includes(w.status || 'sent')).length;
  const lines = [
    `📈 <b>Today so far</b> · ${esc(time)}`,
    '',
    `Leads: <b>${leads.length}</b> · with at least one bank offer: <b>${withOffer}</b>`,
    `Total loan asked: <b>${inr(total)}</b>`,
    `💬 WhatsApp reports: <b>${wa.length}</b> sent · ${waCount(['delivered', 'read'])} delivered · ${waCount(['read'])} read${waCount(['failed']) ? ' · ❌ ' + waCount(['failed']) + ' failed' : ''}`,
    Object.entries(byProduct).map(([p, n]) => `${NAMES[p]}: ${n}`).join(' · '),
    '',
    ...leads.slice(0, 15).map((l, i) => {
      const t = l.createdAt ? new Date(l.createdAt).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' }) : '';
      return `${i + 1}. ${esc(l.name || '?')} · ${NAMES[productOf(l)]} · asked ${lakh(leadAskedAmount(l))} · best ${lakh(bestOffer(l))} · ${esc(t)}`;
    }),
    leads.length > 15 ? `…and ${leads.length - 15} more (use 📊 Excel report → Today).` : ''
  ];
  return sendText(chatId, lines.filter(x => x !== undefined).join('\n').trim(), MENU_BUTTON);
}

const CHECKS = [['Home', '/'], ['Personal loan page', '/products/personal-loan'], ['Eligibility form', '/personal-loan'], ['Sitemap', '/sitemap.xml']];

async function timed(url) {
  const start = Date.now();
  try {
    const res = await fetch(url, { redirect: 'follow', headers: { 'User-Agent': 'LaxmiCreditHealthCheck/1.0' }, signal: AbortSignal.timeout(10000) });
    return { ok: res.ok, status: res.status, ms: Date.now() - start };
  } catch (err) {
    return { ok: false, status: err?.name === 'TimeoutError' ? 'timeout' : 'error', ms: Date.now() - start };
  }
}

async function health(chatId) {
  const results = await Promise.all(CHECKS.map(([, path]) => timed(SITE + path)));
  const allOk = results.every(r => r.ok);
  const slow = results.some(r => r.ok && r.ms > 3000);
  const time = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });
  const lines = [
    `${allOk ? (slow ? '🟡' : '🟢') : '🔴'} <b>Website health</b> · ${esc(time)}`,
    '',
    ...CHECKS.map(([name], i) => `${results[i].ok ? '✅' : '❌'} ${esc(name)}: ${results[i].status} · ${results[i].ms} ms`),
    '',
    allOk ? (slow ? 'Site is up but slow right now.' : 'All good. Site is up and fast.') : '⚠️ Something is down. Check Vercel → Deployments.'
  ];
  return sendText(chatId, lines.join('\n'), MENU_BUTTON);
}

/* ---------------- WhatsApp replies from Telegram ---------------- */

async function replyOnWhatsApp(chatId, replyToId, mobile, text, from) {
  const reply = (html) => sendText(chatId, html, undefined, replyToId);
  if (!firestoreReady()) return reply(NEEDS_FIREBASE);
  const chat = await getDoc('whatsappChat', mobile);
  const lastIn = chat?.lastInboundAt ? new Date(chat.lastInboundAt).getTime() : 0;
  if (!lastIn || Date.now() - lastIn > SERVICE_WINDOW_MS) {
    return reply(`⏰ Not sent: ${esc(chat?.name || mobile)} last messaged more than 24 hours ago, so WhatsApp allows only an approved template now. Please call ${mobile}.`);
  }
  const out = await sendWhatsAppText(mobile, text);
  const by = esc([from?.first_name, from?.last_name].filter(Boolean).join(' ') || 'team');
  return reply(out.ok ? `✅ Sent to ${esc(chat?.name || mobile)} on WhatsApp (by ${by}).` : `❌ Not sent: ${esc(out.error)}`);
}

/* ---------------- Excel picker (edits one message step by step) ---------------- */

const twoPerRow = (items, prefix) => {
  const rows = [];
  for (let i = 0; i < items.length; i += 2) rows.push(items.slice(i, i + 2).map(([label, code]) => [label, prefix + code]));
  return rows;
};

function excelStep(data) {
  const [, period, product] = data.split(':');
  if (!period) return { text: '📊 <b>Excel report</b>\nStep 1 of 3 · Which period?', markup: keyboard([...twoPerRow(PERIODS, 'x:'), [['⬅️ Menu', 'menu']]]) };
  if (!product) return { text: `📊 <b>Excel report</b> · ${labelOf(PERIODS, period)}\nStep 2 of 3 · Which product?`, markup: keyboard([...twoPerRow(PRODUCTS, `x:${period}:`), [['⬅️ Back', 'x']]]) };
  return {
    text: `📊 <b>Excel report</b> · ${labelOf(PERIODS, period)} · ${labelOf(PRODUCTS, product)}\nStep 3 of 3 · Loan amount asked?`,
    markup: keyboard([...twoPerRow(AMOUNTS, `x:${period}:${product}:`), [['⬅️ Back', `x:${period}`]]])
  };
}

/* ---------------- webhook ---------------- */

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.status(405).end(); return; }
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret || req.headers['x-telegram-bot-api-secret-token'] !== secret) { res.status(401).end(); return; }

  const update = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  try {
    const cb = update.callback_query;
    if (cb) {
      const chatId = cb.message?.chat?.id;
      const messageId = cb.message?.message_id;
      const data = String(cb.data || '');
      if (!chatIds().includes(String(chatId))) { await answerCallback(cb.id, 'Not allowed in this chat'); res.status(200).json({ ok: true }); return; }

      if (data === 'menu') { await answerCallback(cb.id); await sendText(chatId, MENU_TEXT, MENU); }
      else if (data === 'sum') { await answerCallback(cb.id, 'Counting today’s leads…'); await todaySummary(chatId); }
      else if (data === 'hl') { await answerCallback(cb.id, 'Checking the website…'); await health(chatId); }
      else if (data.startsWith('x')) {
        const parts = data.split(':');
        if (parts.length === 4) {
          await answerCallback(cb.id, 'Preparing Excel…');
          await editText(chatId, messageId, `📊 Excel: ${labelOf(PERIODS, parts[1])} · ${labelOf(PRODUCTS, parts[2])} · ${labelOf(AMOUNTS, parts[3])} ⏳`);
          await sendExcel(chatId, parts[1], parts[2], parts[3]);
        } else {
          await answerCallback(cb.id);
          const step = excelStep(data);
          await editText(chatId, messageId, step.text, step.markup);
        }
      } else await answerCallback(cb.id);
      res.status(200).json({ ok: true });
      return;
    }

    const msg = update.message || update.channel_post;
    const chatId = msg?.chat?.id;
    const text = String(msg?.text || '').trim();

    // A reply to the bot's "replied on WhatsApp" message is sent to that customer on WhatsApp.
    const waTarget = String(msg?.reply_to_message?.text || '').match(/WA:(\d{10})\s*$/);
    if (chatId && waTarget && text && !text.startsWith('/') && chatIds().includes(String(chatId))) {
      await replyOnWhatsApp(chatId, msg.message_id, waTarget[1], text, msg.from);
      res.status(200).json({ ok: true });
      return;
    }

    if (!chatId || !text.startsWith('/')) { res.status(200).json({ ok: true }); return; }
    const command = text.split(/[\s@]/)[0].toLowerCase();
    const allowed = chatIds().includes(String(chatId));

    if (!allowed) {
      if (command === '/start' || command === '/id') await sendText(chatId, `Hi! This chat's id is <code>${esc(chatId)}</code>. Ask the admin to add it to the alerts list.`);
    } else if (command === '/health') await health(chatId);
    else if (command === '/summary' || command === '/today') await todaySummary(chatId);
    else if (command === '/excel') { const step = excelStep('x'); await sendText(chatId, step.text, step.markup); }
    else await sendText(chatId, MENU_TEXT, MENU);
  } catch (err) {
    console.error('telegram webhook failed', err);
  }
  // Always 200 so Telegram does not retry the update.
  res.status(200).json({ ok: true });
}
