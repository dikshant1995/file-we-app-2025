// Vercel serverless function: POST /api/feedback
// The customer site's "Give us feedback" form posts here; the feedback goes to the owner's Telegram group
// (bot "Laxmi Credit Alerts"). Before this, the form only opened the visitor's mail app, so feedback was lost
// when the visitor did not press Send there (owner 2026-12-02).
//
// Environment (Vercel → Settings → Environment Variables): TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_IDS (same as lead alerts).
import { sendText, chatIds, esc } from './lib/telegram.js';

const ALLOWED_HOSTS = /^(?:www\.)?laxmicredit\.com$|^localhost$|^127\.0\.0\.1$/;
const TOPICS = ['Loan Process', 'EMI Calculator', 'Customer Support', 'Feature Request', 'General'];
const str = (v, max) => String(v ?? '').replace(/\s+\n/g, '\n').trim().slice(0, max);

// Light flood guard per running instance: at most 5 feedbacks per visitor IP in 10 minutes.
const hits = new Map();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const tooMany = (ip) => {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter(t => now - t < WINDOW_MS);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > MAX_PER_WINDOW;
};

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.status(405).json({ ok: false }); return; }
  if (!process.env.TELEGRAM_BOT_TOKEN || !chatIds().length) { res.status(503).json({ ok: false, error: 'not configured' }); return; }

  // Only our own site may call this (browsers always send Origin on a cross-site POST).
  const origin = req.headers.origin || '';
  try { if (origin && !ALLOWED_HOSTS.test(new URL(origin).hostname)) { res.status(403).json({ ok: false }); return; } } catch { res.status(403).json({ ok: false }); return; }

  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
  if (tooMany(ip)) { res.status(429).json({ ok: false, error: 'too many' }); return; }

  let body = {};
  try { body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {}); } catch { res.status(400).json({ ok: false }); return; }
  const text = str(body.text, 1500);
  if (text.length < 2) { res.status(400).json({ ok: false, error: 'empty' }); return; }
  const rating = Math.min(5, Math.max(1, Math.round(Number(body.rating) || 5)));
  const topic = TOPICS.includes(body.topic) ? body.topic : 'General';
  const page = str(body.page, 80).replace(/[^\w/.-]/g, '');

  const time = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });
  const lines = [
    `💬 <b>New feedback</b> · ${'⭐'.repeat(rating)} (${rating}/5)`,
    `📅 ${esc(time)} · Topic: ${esc(topic)}`,
    page ? `📄 Page: ${esc(page)}` : '',
    '',
    esc(text)
  ].filter((l, i) => l !== '' || i === 3);

  try {
    const results = await Promise.allSettled(chatIds().map(id => sendText(id, lines.join('\n'))));
    const sent = results.filter(r => r.status === 'fulfilled' && r.value).length;
    if (!sent) { res.status(502).json({ ok: false, error: 'telegram failed' }); return; }
    res.status(200).json({ ok: true });
  } catch (err) {
    console.error('feedback send failed', err);
    res.status(500).json({ ok: false });
  }
}
