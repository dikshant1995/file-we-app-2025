// Vercel serverless function: POST /api/telegram — webhook of the "Laxmi Credit Alerts" Telegram bot.
// Commands (only from chats in TELEGRAM_CHAT_IDS):
//   /health  is the website up, how fast it answers, are the key pages and the sitemap fine
//   /help    list of commands
// /start from anyone just replies with that chat's id, so a new chat or group can be added to TELEGRAM_CHAT_IDS.
//
// Environment: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_IDS, TELEGRAM_WEBHOOK_SECRET (the secret_token given to setWebhook;
// Telegram sends it back in a header, so nobody else can post fake updates here).
import { sendText, chatIds, esc } from './lib/telegram.js';

const SITE = 'https://www.laxmicredit.com';
const CHECKS = [
  ['Home', '/'],
  ['Personal loan page', '/products/personal-loan'],
  ['Eligibility form', '/personal-loan'],
  ['Sitemap', '/sitemap.xml']
];

async function timed(url) {
  const start = Date.now();
  try {
    const res = await fetch(url, { redirect: 'follow', headers: { 'User-Agent': 'LaxmiCreditHealthCheck/1.0' }, signal: AbortSignal.timeout(10000) });
    return { ok: res.ok, status: res.status, ms: Date.now() - start };
  } catch (err) {
    return { ok: false, status: err?.name === 'TimeoutError' ? 'timeout' : 'error', ms: Date.now() - start };
  }
}

async function healthReport() {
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
  return lines.join('\n');
}

const HELP = [
  '<b>Laxmi Credit Alerts</b>',
  'New leads and their reports come here automatically.',
  '',
  '/health – is the website up and how fast it is',
  '/help – this list'
].join('\n');

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.status(405).end(); return; }
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret || req.headers['x-telegram-bot-api-secret-token'] !== secret) { res.status(401).end(); return; }

  const update = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const msg = update.message || update.channel_post;
  const chatId = msg?.chat?.id;
  const text = String(msg?.text || '').trim();
  // Always answer 200 quickly so Telegram does not retry the update.
  if (!chatId || !text.startsWith('/')) { res.status(200).json({ ok: true }); return; }

  const command = text.split(/[\s@]/)[0].toLowerCase();
  const allowed = chatIds().includes(String(chatId));
  try {
    if (command === '/start' || command === '/id') {
      await sendText(chatId, allowed ? HELP : `Hi! This chat's id is <code>${esc(chatId)}</code>. Ask the admin to add it to the alerts list.`);
    } else if (!allowed) {
      // ignore commands from chats that are not on the list
    } else if (command === '/health') {
      await sendText(chatId, '⏳ Checking the website…');
      await sendText(chatId, await healthReport());
    } else {
      await sendText(chatId, HELP);
    }
  } catch (err) {
    console.error('telegram webhook failed', err);
  }
  res.status(200).json({ ok: true });
}
