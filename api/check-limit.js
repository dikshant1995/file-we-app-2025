// Vercel serverless function: POST /api/check-limit
// The customer site asks before running an eligibility check. One mobile number may check each product
// (pl / bt / topup / od) at most MAX_CHECKS times in WINDOW_DAYS days (counted from the first check of the period);
// after that the count starts again. The owner's test number is exempt.
// Counts live in Firestore checkLimit/<mobile>_<product>. When a number is refused, the Telegram group hears about
// it (at most once a day per number and product) so the team can call that customer.
//
// If anything fails (Firebase down, not configured) the check is ALLOWED: a broken counter must never block a
// real customer.
import { firestoreReady, getDoc, updateDoc } from './lib/firestore.js';
import { sendText, chatIds, esc, MENU_BUTTON } from './lib/telegram.js';

const MAX_CHECKS = 3;
const WINDOW_DAYS = 30;
const UNLIMITED = new Set(['9981647511', '7014439276']); // owner's numbers (testing; 7014439276 = support number, owner 2026-12-04)
const PRODUCTS = { pl: 'Personal Loan', bt: 'Balance Transfer', topup: 'Loan Top-Up', od: 'OD Limit' };
const ALLOWED_HOSTS = /^(?:www\.)?laxmicredit\.com$|^localhost$|^127\.0\.0\.1$/;
const DAY_MS = 24 * 3600 * 1000;

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.status(405).json({ allowed: true }); return; }
  const origin = req.headers.origin || '';
  try { if (origin && !ALLOWED_HOSTS.test(new URL(origin).hostname)) { res.status(403).json({ allowed: false }); return; } } catch { res.status(403).json({ allowed: false }); return; }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const mobile = String(body.mobile || '').replace(/\D/g, '').slice(-10);
  const product = PRODUCTS[body.product] ? body.product : 'pl';
  const name = String(body.name || '').trim().slice(0, 100);
  if (!/^[6-9]\d{9}$/.test(mobile)) { res.status(200).json({ allowed: true }); return; } // the form validates the number
  if (UNLIMITED.has(mobile) || !firestoreReady()) { res.status(200).json({ allowed: true, unlimited: true }); return; }

  try {
    const id = `${mobile}_${product}`;
    const doc = await getDoc('checkLimit', id);
    const now = new Date().toISOString();
    // A new 30-day period starts once the last one is over.
    const periodOver = !doc?.firstAt || Date.now() - new Date(doc.firstAt).getTime() > WINDOW_DAYS * DAY_MS;
    const used = periodOver ? 0 : (Number(doc?.count) || 0);

    if (used >= MAX_CHECKS) {
      await updateDoc('checkLimit', id, { blockedTries: (Number(doc?.blockedTries) || 0) + 1, lastBlockedAt: now });
      const lastAlert = doc?.lastBlockAlertAt ? new Date(doc.lastBlockAlertAt).getTime() : 0;
      if (Date.now() - lastAlert > DAY_MS) {
        await updateDoc('checkLimit', id, { lastBlockAlertAt: now });
        for (const chat of chatIds()) {
          await sendText(chat, `🚫 <b>Limit reached</b>\n${esc(name || doc?.name || 'Customer')} (${mobile}) tried to check <b>${PRODUCTS[product]}</b> again after ${MAX_CHECKS} checks in ${WINDOW_DAYS} days.\nA keen customer: please call them.`, MENU_BUTTON).catch(() => null);
        }
      }
      const resetOn = new Date(new Date(doc.firstAt).getTime() + WINDOW_DAYS * DAY_MS).toISOString();
      res.status(200).json({ allowed: false, used, limit: MAX_CHECKS, product: PRODUCTS[product], resetOn });
      return;
    }

    await updateDoc('checkLimit', id, { mobile, product, name: name || doc?.name || '', count: used + 1, firstAt: periodOver ? now : doc.firstAt, lastAt: now });
    res.status(200).json({ allowed: true, used: used + 1, limit: MAX_CHECKS });
  } catch (err) {
    console.error('check-limit failed', err);
    res.status(200).json({ allowed: true });
  }
}
