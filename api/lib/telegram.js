// Small Telegram Bot API client for the serverless functions (no dependencies; Node 18+ fetch/FormData/Blob).
const API = () => `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}`;

/** Chat ids that receive alerts and may use the bot (TELEGRAM_CHAT_IDS, comma-separated). */
export const chatIds = () => String(process.env.TELEGRAM_CHAT_IDS || '').split(',').map(s => s.trim()).filter(Boolean);

/** Escapes text for Telegram's HTML parse mode. */
export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The "📋 Menu" button the bot puts under its messages. */
export const MENU_BUTTON = { inline_keyboard: [[{ text: '📋 Menu', callback_data: 'menu' }]] };

/** Inline keyboard from rows of [label, callback_data]. */
export const keyboard = (rows) => ({ inline_keyboard: rows.map(row => row.map(([text, data]) => ({ text, callback_data: data }))) });

/** Calls a Bot API method; resolves with the result (null on failure). */
async function call(method, init) {
  const res = await fetch(`${API()}/${method}`, init);
  const data = await res.json().catch(() => ({}));
  if (!data.ok) { console.error(`telegram ${method} failed`, res.status, data.description); return null; }
  return data.result ?? true;
}
const json = (method, body) => call(method, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

export const sendText = (chatId, html, replyMarkup, replyToMessageId) => json('sendMessage', {
  chat_id: chatId, text: html, parse_mode: 'HTML', disable_web_page_preview: true,
  ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
  ...(replyToMessageId ? { reply_parameters: { message_id: replyToMessageId, allow_sending_without_reply: true } } : {})
});

export const editText = (chatId, messageId, html, replyMarkup) => json('editMessageText', {
  chat_id: chatId, message_id: messageId, text: html, parse_mode: 'HTML', disable_web_page_preview: true, ...(replyMarkup ? { reply_markup: replyMarkup } : {})
});

export const answerCallback = (id, text) => json('answerCallbackQuery', { callback_query_id: id, ...(text ? { text } : {}) });

/** Uploads a file; resolves with the sent message (its document.file_id can re-send the file later). */
export function sendFile(chatId, buffer, fileName, mime, captionHtml, replyMarkup) {
  const form = new FormData();
  form.append('chat_id', String(chatId));
  form.append('document', new Blob([buffer], { type: mime }), fileName);
  if (captionHtml) { form.append('caption', captionHtml); form.append('parse_mode', 'HTML'); }
  if (replyMarkup) form.append('reply_markup', JSON.stringify(replyMarkup));
  return call('sendDocument', { method: 'POST', body: form });
}

export const sendDocument = (chatId, buffer, fileName, captionHtml, replyMarkup) => sendFile(chatId, buffer, fileName, 'application/pdf', captionHtml, replyMarkup);

