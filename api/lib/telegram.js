// Small Telegram Bot API client for the serverless functions (no dependencies; Node 18+ fetch/FormData/Blob).
const API = () => `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}`;

/** Chat ids that receive alerts and may use the bot's commands (TELEGRAM_CHAT_IDS, comma-separated). */
export const chatIds = () => String(process.env.TELEGRAM_CHAT_IDS || '').split(',').map(s => s.trim()).filter(Boolean);

/** Escapes text for Telegram's HTML parse mode. */
export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function call(method, init) {
  const res = await fetch(`${API()}/${method}`, init);
  const data = await res.json().catch(() => ({}));
  if (!data.ok) console.error(`telegram ${method} failed`, res.status, data.description);
  return Boolean(data.ok);
}

export const sendText = (chatId, html) => call('sendMessage', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ chat_id: chatId, text: html, parse_mode: 'HTML', disable_web_page_preview: true })
});

export function sendDocument(chatId, buffer, fileName, captionHtml) {
  const form = new FormData();
  form.append('chat_id', String(chatId));
  form.append('document', new Blob([buffer], { type: 'application/pdf' }), fileName);
  if (captionHtml) { form.append('caption', captionHtml); form.append('parse_mode', 'HTML'); }
  return call('sendDocument', { method: 'POST', body: form });
}
