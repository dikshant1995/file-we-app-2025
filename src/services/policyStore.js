/**
 * Single source of truth for lender policies.
 *
 * The admin dashboard (laxmicredit.in → Bank Policies) edits these policies and the
 * eligibility engine reads them. Nothing else may hold policy numbers.
 *
 * Effective policy for a lender =
 *   1. policy saved from the dashboard for the customer's location (State-City), else
 *   2. policy saved from the dashboard for All India, else
 *   3. the built-in default policy file for that lender (src/config/*Policy.js).
 *
 * Firestore layout: collection `bank_policies`, one doc per lender id:
 *   { national?: Policy, locations?: { 'State-City': Policy }, enabled?: boolean, updatedAt }
 */
import { db } from '../config/firebase.js';
import { collection, getDocs, doc, setDoc, updateDoc, deleteField, FieldPath } from 'firebase/firestore';
import { getExcelPolicyForBank } from '../config/bankPolicyRegistry.js';
import { sanitizePolicyData } from '../config/dashboardPolicyShape.js';

const COLLECTION = 'bank_policies';

/** Lenders shown on the dashboard and used by the engine, in display order. */
export const LENDERS = [
  { id: 'kotak', name: 'Kotak Mahindra Bank' },
  { id: 'tata', name: 'Tata Capital' },
  { id: 'poonawala', name: 'Poonawala Finance' },
  { id: 'idfc', name: 'IDFC First Bank' },
  { id: 'hdfc', name: 'HDFC Bank' },
  { id: 'icici', name: 'ICICI Bank' },
  { id: 'bandhan', name: 'Bandhan Bank' },
  { id: 'chola', name: 'Cholamandalam Finance' },
  { id: 'axis-fin', name: 'Axis Finance' },
  { id: 'indusind', name: 'IndusInd Bank' },
  { id: 'piramal', name: 'Piramal Finance' },
  { id: 'axis-bank', name: 'Axis Bank' },
  { id: 'lnt', name: 'L&T Finance' },
  { id: 'smfg', name: 'SMFG India Credit' },
  { id: 'incred', name: 'Incred Finance' },
  { id: 'au-bank', name: 'AU Small Finance Bank' },
  { id: 'abfl', name: 'Aditya Birla Finance' }
];

const ALIASES = {
  axis: 'axis-fin', axis_fin: 'axis-fin', 'axis-finance': 'axis-fin',
  axis_bank: 'axis-bank', axisbank: 'axis-bank',
  cholamandalam: 'chola',
  au: 'au-bank', au_bank: 'au-bank',
  'l&t': 'lnt', lt: 'lnt',
  poonawalla: 'poonawala'
};

/** Map any id/name used around the codebase to the canonical lender id above. */
export const canonicalLenderId = (idOrName) => {
  const raw = String(idOrName || '').toLowerCase().trim();
  if (LENDERS.some(l => l.id === raw)) return raw;
  if (ALIASES[raw]) return ALIASES[raw];
  const byName = LENDERS.find(l => l.name.toLowerCase() === raw);
  if (byName) return byName.id;
  if (raw.includes('axis') && raw.includes('fin')) return 'axis-fin';
  if (raw.includes('axis')) return 'axis-bank';
  if (raw.includes('chola')) return 'chola';
  if (raw.includes('aditya') || raw.includes('abfl')) return 'abfl';
  if (raw.includes('l&t') || raw.includes('lnt')) return 'lnt';
  if (raw.startsWith('au ') || raw.includes('au small')) return 'au-bank';
  const partial = LENDERS.find(l => raw.includes(l.id));
  return partial ? partial.id : raw;
};

const clone = (v) => (v == null ? v : JSON.parse(JSON.stringify(v)));

const isNational = (loc) => !loc || String(loc).toLowerCase().startsWith('all india');

/** 'State-City' key used by the dashboard location picker; null = All India. */
export const toLocationKey = (state, city) => {
  if (!state || !city) return null;
  const key = `${state}-${city}`;
  return isNational(key) ? null : key;
};

let saved = null;      // { [lenderId]: firestoreDoc }
let inFlight = null;

/** Load all dashboard-saved policies once per page (call again with force after a save elsewhere). */
export const loadBankPolicies = (force = false) => {
  if (saved && !force) return Promise.resolve(saved);
  if (inFlight && !force) return inFlight;
  inFlight = getDocs(collection(db, COLLECTION))
    .then(snap => {
      const next = {};
      snap.forEach(d => { next[d.id] = d.data(); });
      saved = next;
      return saved;
    })
    .catch(err => {
      console.warn('Bank policies could not be loaded from Firestore; using built-in defaults.', err?.message);
      saved = saved || {};
      return saved;
    })
    .finally(() => { inFlight = null; });
  return inFlight;
};

/** Built-in default policy for a lender (what the dashboard shows before any save). */
export const getDefaultPolicy = (lenderId) => {
  const id = canonicalLenderId(lenderId);
  const name = LENDERS.find(l => l.id === id)?.name || '';
  return clone(getExcelPolicyForBank(id, name));
};

/** Where the effective policy comes from: 'location' | 'national' | 'default'. */
export const getPolicySource = (lenderId, { state, city } = {}) => {
  const docData = saved?.[canonicalLenderId(lenderId)];
  const loc = toLocationKey(state, city);
  if (loc && docData?.locations?.[loc]) return 'location';
  if (docData?.national) return 'national';
  return 'default';
};

/** Saved policy for this location → All India → built-in policy file (raw, as stored). */
export const getSavedOrDefaultPolicy = (lenderId, { state, city } = {}) => {
  const id = canonicalLenderId(lenderId);
  const docData = saved?.[id];
  const loc = toLocationKey(state, city);
  if (loc && docData?.locations?.[loc]) return clone(docData.locations[loc]);
  if (docData?.national) return clone(docData.national);
  return getDefaultPolicy(id);
};

/**
 * The one policy the engine must use: exactly what the dashboard editor shows
 * (same raw policy, passed through the dashboard's own sanitizePolicyData).
 */
export const getEffectivePolicy = (lenderId, location = {}) => {
  const raw = getSavedOrDefaultPolicy(lenderId, location);
  return raw ? sanitizePolicyData(raw) : null;
};

/** Dashboard on/off switch. Defaults to enabled. */
export const isLenderEnabled = (lenderId) => saved?.[canonicalLenderId(lenderId)]?.enabled !== false;

/** Save a policy from the dashboard (All India when state/city is national or empty). */
export const saveBankPolicy = async (lenderId, policy, { state, city } = {}) => {
  const id = canonicalLenderId(lenderId);
  const loc = toLocationKey(state, city);
  const ref = doc(db, COLLECTION, id);
  const data = clone(policy);
  const now = new Date().toISOString();
  if (loc) {
    await setDoc(ref, { locations: { [loc]: data }, updatedAt: now }, { merge: true });
  } else {
    await setDoc(ref, { national: data, updatedAt: now }, { merge: true });
  }
  saved = saved || {};
  const current = saved[id] || {};
  saved[id] = loc
    ? { ...current, locations: { ...(current.locations || {}), [loc]: data }, updatedAt: now }
    : { ...current, national: data, updatedAt: now };
};

/** Remove a saved policy so the lender falls back to All India / built-in default. */
export const resetBankPolicy = async (lenderId, { state, city } = {}) => {
  const id = canonicalLenderId(lenderId);
  const loc = toLocationKey(state, city);
  const ref = doc(db, COLLECTION, id);
  if (!saved?.[id]) return;
  if (loc) {
    await updateDoc(ref, new FieldPath('locations', loc), deleteField());
    if (saved[id].locations) delete saved[id].locations[loc];
  } else {
    await updateDoc(ref, { national: deleteField() });
    delete saved[id].national;
  }
};

/** Dashboard on/off switch for a lender (shared by every customer). */
export const setLenderEnabled = async (lenderId, enabled) => {
  const id = canonicalLenderId(lenderId);
  await setDoc(doc(db, COLLECTION, id), { enabled: Boolean(enabled), updatedAt: new Date().toISOString() }, { merge: true });
  saved = saved || {};
  saved[id] = { ...(saved[id] || {}), enabled: Boolean(enabled) };
};
