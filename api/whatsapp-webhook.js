// Vercel serverless function: /api/whatsapp-webhook — Meta (WhatsApp Cloud API) calls it with
//   - message statuses (sent / delivered / read / failed) of the reports we send → saved on whatsappSent/<mobile>_<product>;
//     a failed report is reported in the Telegram group
//   - customer messages → posted in the Telegram group ("Reply to this message to answer on WhatsApp"); the time is
//     saved on whatsappChat/<mobile> because free-form replies are allowed only within 24 hours of it
//
// Environment (Vercel):
//   WHATSAPP_WEBHOOK_VERIFY_TOKEN  the "Verify token" typed in Meta app → WhatsApp → Configuration → Webhook
//   WHATSAPP_APP_SECRET            Meta app → App settings → Basic → App secret (checks Meta's signature on each call)
//   + TELEGRAM_*, FIREBASE_SERVICE_ACCOUNT as for the other functions
import crypto from 'node:crypto';
import { sendText, chatIds, esc, MENU_BUTTON } from './lib/telegram.js';
import { firestoreReady, updateDoc, leadsByMobile, docsWhere } from './lib/firestore.js';

const last10 = (n) => String(n || '').replace(/\D/g, '').slice(-10);
const isoFrom = (ts) => new Date(Number(ts) * 1000 || Date.now()).toISOString();

/** Raw request body (needed for the signature check); falls back to the parsed body. */
async function rawBody(req) {
  if (typeof req.body === 'string') return req.body;
  const chunks = [];
  try { for await (const c of req) chunks.push(Buffer.from(c)); } catch { /* stream already read */ }
  if (chunks.length) return Buffer.concat(chunks).toString('utf8');
  return req.body ? JSON.stringify(req.body) : '';
}

function signatureOk(req, raw) {
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret) return true; // not set up yet: accept (the verify token still protects the subscription)
  const header = String(req.headers['x-hub-signature-256'] || '');
  const expected = 'sha256=' + crypto.createHmac('sha256', secret).update(raw).digest('hex');
  return header.length === expected.length && crypto.timingSafeEqual(Buffer.from(header), Buffer.from(expected));
}

/** Short text for any kind of incoming WhatsApp message. */
function messageText(m) {
  switch (m.type) {
    case 'text': return m.text?.body || '';
    case 'button': return `[button] ${m.button?.text || ''}`;
    case 'interactive': return `[choice] ${m.interactive?.button_reply?.title || m.interactive?.list_reply?.title || ''}`;
    case 'image': return '[photo]' + (m.image?.caption ? ' ' + m.image.caption : '');
    case 'document': return '[document] ' + (m.document?.filename || '') + (m.document?.caption ? ' ' + m.document.caption : '');
    case 'audio': return '[voice note]';
    case 'video': return '[video]' + (m.video?.caption ? ' ' + m.video.caption : '');
    case 'location': return `[location] ${m.location?.name || ''} ${m.location?.latitude},${m.location?.longitude}`;
    case 'contacts': return '[contact card]';
    case 'sticker': return '[sticker]';
    case 'reaction': return `[reaction ${m.reaction?.emoji || ''}]`;
    default: return `[${m.type || 'message'}]`;
  }
}

async function onStatus(s) {
  const mobile = last10(s.recipient_id);
  if (!mobile || !firestoreReady()) return;
  const sent = (await docsWhere('whatsappSent', 'messageId', s.id, 1))[0];
  if (!sent) return; // only report messages are tracked (team replies are not)
  const at = isoFrom(s.timestamp);
  const fields = { status: s.status, statusAt: at };
  if (s.status === 'delivered') fields.deliveredAt = at;
  if (s.status === 'read') fields.readAt = at;
  if (s.status === 'failed') {
    const e = (s.errors || [])[0] || {};
    fields.failedAt = at;
    fields.error = String(e.error_data?.details || e.title || e.message || e.code || 'failed').slice(0, 300);
  }
  // Statuses can arrive out of order: never move back from read to delivered/sent.
  const rank = { sent: 1, delivered: 2, read: 3, failed: 4 };
  if ((rank[sent.status] || 0) > (rank[s.status] || 0) && s.status !== 'failed') return;
  await updateDoc('whatsappSent', sent.docId, fields);

  if (s.status === 'failed') {
    const lead = (await leadsByMobile(mobile).catch(() => []))[0];
    for (const chat of chatIds()) {
      await sendText(chat, `❌ <b>WhatsApp report not delivered</b>\n${esc(lead?.name || '')} (${mobile})\nReason: ${esc(fields.error)}\nPlease call the customer.`, MENU_BUTTON);
    }
  }
}

async function onMessage(m, contacts) {
  const mobile = last10(m.from);
  if (!mobile) return;
  const profileName = (contacts || []).find(c => last10(c.wa_id) === mobile)?.profile?.name || '';
  let leadName = '';
  if (firestoreReady()) {
    const lead = (await leadsByMobile(mobile).catch(() => []))[0];
    leadName = lead?.name || '';
    await updateDoc('whatsappChat', mobile, { mobile, lastInboundAt: isoFrom(m.timestamp), name: leadName || profileName });
  }
  const who = esc(leadName || profileName || 'Customer');
  const text = esc(messageText(m)).slice(0, 3000);
  // "WA:<mobile>" lets api/telegram.js know whom a Telegram reply to this message is for.
  for (const chat of chatIds()) {
    await sendText(chat, `💬 <b>${who}</b> replied on WhatsApp\n\n${text}\n\n<i>Reply to this message to answer on WhatsApp.</i>\nWA:${mobile}`);
  }
}

export default async function handler(req, res) {
  // Meta's one-time check when the webhook URL is saved
  if (req.method === 'GET') {
    const q = req.query || Object.fromEntries(new URL(req.url, 'https://x').searchParams);
    if (q['hub.mode'] === 'subscribe' && q['hub.verify_token'] && q['hub.verify_token'] === process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN) {
      res.status(200).send(String(q['hub.challenge'] || ''));
    } else res.status(403).end();
    return;
  }
  if (req.method !== 'POST') { res.status(405).end(); return; }

  const raw = await rawBody(req);
  if (!signatureOk(req, raw)) { res.status(401).end(); return; }
  let payload = {};
  try { payload = JSON.parse(raw || '{}'); } catch { res.status(400).end(); return; }

  try {
    for (const entry of payload.entry || []) {
      for (const change of entry.changes || []) {
        const v = change.value || {};
        for (const s of v.statuses || []) await onStatus(s).catch(err => console.error('status failed', err));
        for (const m of v.messages || []) await onMessage(m, v.contacts).catch(err => console.error('message failed', err));
      }
    }
  } catch (err) {
    console.error('whatsapp webhook failed', err);
  }
  // Always 200, or Meta keeps retrying.
  res.status(200).json({ ok: true });
}
