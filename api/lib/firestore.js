// Minimal server-side Firestore client (REST API + service-account login), so the bot can read leads
// without pulling in firebase-admin. Node 18+ only (fetch, crypto).
//
// Environment: FIREBASE_SERVICE_ACCOUNT = the whole JSON key file from Firebase console →
//   Project settings → Service accounts → Generate new private key.
import crypto from 'node:crypto';

let cached = null; // { token, exp }

const account = () => {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
};

export const firestoreReady = () => Boolean(account()?.private_key);

const b64url = (v) => Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url');

async function accessToken() {
  if (cached && cached.exp > Date.now() + 60000) return cached.token;
  const sa = account();
  if (!sa) throw new Error('FIREBASE_SERVICE_ACCOUNT is not set');
  const now = Math.floor(Date.now() / 1000);
  const unsigned = b64url({ alg: 'RS256', typ: 'JWT' }) + '.' + b64url({
    iss: sa.client_email, scope: 'https://www.googleapis.com/auth/datastore',
    aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600
  });
  const signature = crypto.sign('RSA-SHA256', Buffer.from(unsigned), sa.private_key).toString('base64url');
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${unsigned}.${signature}` })
  });
  const data = await res.json();
  if (!data.access_token) throw new Error('Firebase login failed: ' + (data.error_description || res.status));
  cached = { token: data.access_token, exp: Date.now() + (data.expires_in || 3600) * 1000 };
  return cached.token;
}

const base = () => `https://firestore.googleapis.com/v1/projects/${account().project_id}/databases/(default)/documents`;

/** Firestore REST value → plain JS. */
function fromValue(v) {
  if (!v) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('nullValue' in v) return null;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(fromValue);
  if ('mapValue' in v) return fromFields(v.mapValue.fields || {});
  return null;
}
const fromFields = (fields) => Object.fromEntries(Object.entries(fields || {}).map(([k, v]) => [k, fromValue(v)]));


/** Leads whose createdAt (ISO text) is >= sinceIso and < untilIso, newest first. */
export async function leadsBetween(sinceIso, untilIso) {
  const token = await accessToken();
  const filters = [{ fieldFilter: { field: { fieldPath: 'createdAt' }, op: 'GREATER_THAN_OR_EQUAL', value: { stringValue: sinceIso } } }];
  if (untilIso) filters.push({ fieldFilter: { field: { fieldPath: 'createdAt' }, op: 'LESS_THAN', value: { stringValue: untilIso } } });
  const res = await fetch(`${base()}:runQuery`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ structuredQuery: {
      from: [{ collectionId: 'leads' }],
      where: filters.length > 1 ? { compositeFilter: { op: 'AND', filters } } : filters[0],
      orderBy: [{ field: { fieldPath: 'createdAt' }, direction: 'DESCENDING' }],
      limit: 5000
    } })
  });
  const rows = await res.json();
  if (!Array.isArray(rows)) throw new Error('Firestore query failed: ' + JSON.stringify(rows).slice(0, 200));
  return rows.filter(r => r.document).map(r => ({ docId: r.document.name.split('/').pop(), ...fromFields(r.document.fields) }));
}

function toValue(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  return { stringValue: String(v) };
}

/** Leads saved with this mobile number (exact match on the stored `mobile` text), newest first. */
export async function leadsByMobile(mobile) {
  const token = await accessToken();
  const res = await fetch(`${base()}:runQuery`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ structuredQuery: {
      from: [{ collectionId: 'leads' }],
      where: { fieldFilter: { field: { fieldPath: 'mobile' }, op: 'EQUAL', value: { stringValue: String(mobile) } } },
      limit: 20
    } })
  });
  const rows = await res.json();
  if (!Array.isArray(rows)) throw new Error('Firestore query failed: ' + JSON.stringify(rows).slice(0, 200));
  return rows.filter(r => r.document).map(r => ({ docId: r.document.name.split('/').pop(), ...fromFields(r.document.fields) }))
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
}

export async function getDoc(collection, id) {
  const token = await accessToken();
  const res = await fetch(`${base()}/${collection}/${encodeURIComponent(id)}`, { headers: { Authorization: `Bearer ${token}` } });
  if (res.status === 404) return null;
  const data = await res.json();
  return data.fields ? fromFields(data.fields) : null;
}

/** Sets only the given flat fields of a document (creates it if missing); other fields stay as they are. */
export async function updateDoc(collection, id, obj) {
  const token = await accessToken();
  const mask = Object.keys(obj).map(k => 'updateMask.fieldPaths=' + encodeURIComponent(k)).join('&');
  const res = await fetch(`${base()}/${collection}/${encodeURIComponent(id)}?${mask}`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, toValue(v)])) })
  });
  return res.ok;
}

/** Documents of a collection whose text field `field` equals `value` (at most `limit`). */
export async function docsWhere(collection, field, value, limit = 20) {
  const token = await accessToken();
  const res = await fetch(`${base()}:runQuery`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ structuredQuery: {
      from: [{ collectionId: collection }],
      where: { fieldFilter: { field: { fieldPath: field }, op: 'EQUAL', value: { stringValue: String(value) } } },
      limit
    } })
  });
  const rows = await res.json();
  if (!Array.isArray(rows)) throw new Error('Firestore query failed: ' + JSON.stringify(rows).slice(0, 200));
  return rows.filter(r => r.document).map(r => ({ docId: r.document.name.split('/').pop(), ...fromFields(r.document.fields) }));
}

/** Documents of a collection whose text field `field` (ISO time) is >= sinceIso. */
export async function docsSince(collection, field, sinceIso) {
  const token = await accessToken();
  const res = await fetch(`${base()}:runQuery`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ structuredQuery: {
      from: [{ collectionId: collection }],
      where: { fieldFilter: { field: { fieldPath: field }, op: 'GREATER_THAN_OR_EQUAL', value: { stringValue: sinceIso } } },
      limit: 5000
    } })
  });
  const rows = await res.json();
  if (!Array.isArray(rows)) throw new Error('Firestore query failed: ' + JSON.stringify(rows).slice(0, 200));
  return rows.filter(r => r.document).map(r => ({ docId: r.document.name.split('/').pop(), ...fromFields(r.document.fields) }));
}

/** Creates or replaces a document with flat fields (text, numbers, booleans). */
export async function setDoc(collection, id, obj) {
  const token = await accessToken();
  const res = await fetch(`${base()}/${collection}/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, toValue(v)])) })
  });
  return res.ok;
}

