/**
 * Company-category lookup — single source of truth per lender.
 *
 * Per lender the active list is EITHER
 *   - an admin upload in Firestore: meta doc  company_databases/<key>  { source:'cloud', version, shards, count, updatedAt }
 *                                   shards    company_index/<key>__<version>__<n>  { bank, version, shard, n:[names], c:[categories] }
 *   - or the static baseline built by scripts/build-company-index.mjs into /company-index/<key>/<n>.json
 *     (full lists for the admin view stay in /data/<key>_companies.json).
 *
 * A customer lookup reads one meta doc per lender (cached per session) + one small shard per lender.
 * Matching is exact (normalized) then exact after stripping legal suffixes — never substring.
 */
import { db } from '../config/firebase.js';
import {
  doc, getDoc, setDoc, collection, query, where, getDocs, writeBatch, arrayUnion
} from 'firebase/firestore';
import {
  INDEX_FORMAT, LENDER_LIST_KEYS, buildLookupShards, shardIndexFor, findCategoryInShard,
  normalizeCompanyName, indexableWords, cloudSuggestPrefix, pickSuggestToken, rankSuggestions,
  suggestFileIndexFor, stripCompanySuffixes
} from './companyNameIndex.js';

const META_COLLECTION = 'company_databases';
const SHARD_COLLECTION = 'company_index';
const SUGGEST_COLLECTION = 'company_suggest';
const SUGGEST_META_ID = '_meta';
const FIRESTORE_TIMEOUT_MS = 4000;
const BATCH_SIZE = 50; // docs per write batch (each shard doc is ~40-60 KB; keeps requests well under 10 MB)
const SUGGEST_BATCH_SIZE = 20; // suggest docs can hold up to 5000 names (~200 KB)
const MAX_CLOUD_SUGGEST_NAMES_PER_DOC = 5000;

export { LENDER_LIST_KEYS, normalizeCompanyName };

/** Health info (kept for debugging / dashboards). */
export const dbHealth = { universal: { status: 'idle', count: 0, error: null }, banks: {} };

/**
 * Resolve bank alias / dashboard id to canonical list key.
 * Lenders without a list resolve to their own (cleaned) id and simply have no list.
 */
export const resolveBankDbKey = (bankName) => {
  if (!bankName) return 'universal';
  const clean = String(bankName).toLowerCase().replace(/[-_ &.]/g, '');
  if (clean.includes('axisbank')) return 'axis_bank';
  if (clean.includes('axisfin') || clean === 'axis') return 'axis_fin';
  if (clean.includes('indusind')) return 'indusind';
  if (clean.includes('bandhan')) return 'bandhan';
  if (clean.includes('kotak')) return 'kotak';
  if (clean.includes('tata')) return 'tata';
  if (clean.includes('poonawala')) return 'poonawala';
  if (clean.includes('idfc')) return 'idfc';
  if (clean.includes('hdfc')) return 'hdfc';
  if (clean.includes('icici')) return 'icici';
  if (clean.includes('chola')) return 'chola';
  if (clean === 'lt' || clean === 'lnt' || clean.includes('landt') || clean.includes('larsen')) return 'lt';
  if (clean.includes('piramal')) return 'piramal';
  if (clean.includes('smfg') || clean.includes('fullerton')) return 'smfg';
  if (clean === 'aubank' || clean === 'au' || clean.startsWith('ausmall')) return 'au';
  return bankName;
};

// ------------------------------------------------------------------ small utils

const withTimeout = (p, ms = FIRESTORE_TIMEOUT_MS) =>
  Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);

const fetchJson = async (url, retries = 2) => {
  for (let i = 0; ; i++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const type = res.headers.get('content-type') || '';
      if (type.includes('text/html')) throw new Error('not found (SPA fallback)');
      return await res.json();
    } catch (err) {
      if (i >= retries) throw err;
      await new Promise(r => setTimeout(r, 300 * (i + 1)));
    }
  }
};

/** Memoize an async loader by key; failed loads are evicted so they can be retried. */
const memo = (map, key, loader) => {
  if (!map.has(key)) {
    const p = loader().catch(err => { map.delete(key); throw err; });
    map.set(key, p);
  }
  return map.get(key);
};

const cleanRows = (data) => (data || [])
  .map(item => ({
    companyName: String(item?.companyName ?? item?.name ?? item?.Company ?? item?.['Company Name'] ?? '').trim(),
    category: String(item?.category ?? item?.Category ?? item?.tier ?? item?.Tier ?? '').trim()
  }))
  .filter(r => r.companyName);

// ------------------------------------------------------------------ static index

let staticManifestPromise = null;
const getStaticManifest = () => {
  if (!staticManifestPromise) {
    staticManifestPromise = fetchJson(`/company-index/manifest.json?t=${Math.floor(Date.now() / 60000)}`)
      .catch(err => { staticManifestPromise = null; throw err; });
  }
  return staticManifestPromise;
};

const staticShardCache = new Map();
const getStaticShard = async (key, idx) => {
  const m = await getStaticManifest();
  return memo(staticShardCache, `${key}/${idx}`, () => fetchJson(`/company-index/${key}/${idx}.json?v=${m.version}`));
};

// ------------------------------------------------------------------ cloud meta / shards

const metaCache = new Map(); // key -> Promise<meta|null>
/** Returns { source:'cloud', version, shards, count } | { source:'legacy', data } | null (use static). */
const getCloudMeta = (key) => memo(metaCache, key, async () => {
  try {
    const snap = await withTimeout(getDoc(doc(db, META_COLLECTION, key)));
    if (!snap.exists()) return null;
    const d = snap.data();
    if (d.source === 'cloud' && d.version && d.shards > 0 && (d.format ?? 1) === INDEX_FORMAT) return d;
    // Legacy single-doc upload (pre-sharding, capped at 15k rows). Honoured until re-uploaded.
    if (Array.isArray(d.data) && d.data.length > 0) return { source: 'legacy', data: d.data };
    return null;
  } catch (err) {
    console.warn(`company meta for ${key} unavailable (${err.message}); using static list`);
    return null; // treated as "no cloud upload" for this session
  }
});

const cloudShardCache = new Map();
const getCloudShard = (key, meta, idx) =>
  memo(cloudShardCache, `${key}__${meta.version}__${idx}`, async () => {
    const snap = await withTimeout(getDoc(doc(db, SHARD_COLLECTION, `${key}__${meta.version}__${idx}`)));
    const d = snap.exists() ? snap.data() : null;
    return { n: d?.n || [], c: d?.c || [] };
  });

// ------------------------------------------------------------------ in-memory overrides (admin edits)

const memoryLists = {};          // key -> rows (set by admin dashboard)
const memoryIndexCache = new Map(); // key -> { rows, index: Map }
const legacyIndexCache = new Map();

const buildExactIndex = (rows) => {
  const { shardCount, shards } = buildLookupShards(rows);
  return { shardCount, shards };
};
const lookupInBuilt = (built, companyName) =>
  findCategoryInShard(built.shards[shardIndexFor(companyName, built.shardCount)], companyName);

export const setBankDatabaseInMemory = (bankName, data) => {
  const key = resolveBankDbKey(bankName);
  memoryLists[key] = Array.isArray(data) ? data : [];
  memoryIndexCache.delete(key);
  clearResultCache(key);
  dbHealth.banks[key] = { status: 'ok', count: memoryLists[key].length };
};

export const getLoadedBankDatabase = (bankName) => memoryLists[resolveBankDbKey(bankName)] || [];

// ------------------------------------------------------------------ customer / engine lookup

const resultCache = new Map(); // `${key}|${normalizedName}` -> Promise<{raw, category}|null>
const settledResults = new Map(); // same keys -> resolved value (for the sync shim)
const clearResultCache = (key) => {
  for (const m of [resultCache, settledResults]) {
    for (const k of Array.from(m.keys())) if (k.startsWith(`${key}|`)) m.delete(k);
  }
};

const lookupRawCategory = async (key, companyName) => {
  if (memoryLists[key]) {
    if (!memoryIndexCache.has(key)) memoryIndexCache.set(key, buildExactIndex(memoryLists[key]));
    return lookupInBuilt(memoryIndexCache.get(key), companyName);
  }
  const meta = await getCloudMeta(key);
  if (meta?.source === 'cloud') {
    return findCategoryInShard(await getCloudShard(key, meta, shardIndexFor(companyName, meta.shards)), companyName);
  }
  if (meta?.source === 'legacy') {
    if (!legacyIndexCache.has(key)) legacyIndexCache.set(key, buildExactIndex(meta.data));
    return lookupInBuilt(legacyIndexCache.get(key), companyName);
  }
  const manifest = await getStaticManifest();
  const info = manifest.banks?.[key];
  if (!info) return undefined; // lender has no list
  return findCategoryInShard(await getStaticShard(key, shardIndexFor(companyName, info.shards)), companyName);
};

/**
 * Look up a company in each lender's own category list.
 *
 * @param {string} companyName  as typed / selected by the customer
 * @param {string[]} bankKeys   list keys (kotak, axis_bank, lt …) or dashboard ids (axis-bank, lnt, cholamandalam, au-bank …)
 * @returns {Promise<Object<string, {raw: string, category: string} | null>>}
 *          keyed by exactly the strings passed in. `raw` = category as stored in that lender's list (trimmed),
 *          `category` = mapCategoryToConfigKey(raw). null = not in that lender's list, lender has no list,
 *          or the list could not be loaded.
 */
/**
 * A company name the customer typed without picking it from the list (or a shortened name, e.g.
 * "Tata consultancy"): find the full name in the company lists. Only a safe match is accepted —
 * the list name must be the typed name itself (ignoring Ltd / Pvt / spaces / case) or start with
 * all the typed words. Very short names (e.g. "Tata") are not guessed. Returns the list name or null.
 */
export async function resolveTypedCompanyName(typed) {
  const t = stripCompanySuffixes(normalizeCompanyName(typed));
  const tight = t.replace(/ /g, '');
  if (tight.length < 6 || (t.split(' ').length < 2 && tight.length < 8)) return null;
  let names = [];
  try { names = await fetchCompanySuggestions(typed, 200); } catch { return null; }
  const cands = names
    .map(n => ({ n, s: stripCompanySuffixes(normalizeCompanyName(n)) }))
    .filter(c => c.s && (c.s === t || c.s.replace(/ /g, '') === tight || c.s.startsWith(`${t} `)));
  if (!cands.length) return null;
  cands.sort((a, b) => a.s.length - b.s.length || a.n.length - b.n.length);
  return cands[0].n;
}

/** True when the lender has its own company-category list. */
export const lenderHasCompanyList = (bank) => LENDER_LIST_KEYS.includes(resolveBankDbKey(bank));

export async function getCompanyCategoriesForBanks(companyName, bankKeys = LENDER_LIST_KEYS) {
  const norm = normalizeCompanyName(companyName);
  const out = {};
  await Promise.all((bankKeys || []).map(async (passed) => {
    const key = resolveBankDbKey(passed);
    if (!norm) { out[passed] = null; return; }
    const cacheKey = `${key}|${norm}`;
    try {
      out[passed] = await memo(resultCache, cacheKey, async () => {
        const raw = await lookupRawCategory(key, companyName);
        const value = raw == null ? null : { raw: String(raw).trim(), category: mapCategoryToConfigKey(raw, key) };
        settledResults.set(cacheKey, value);
        return value;
      });
    } catch (err) {
      console.warn(`company lookup failed for ${passed}: ${err.message}`);
      out[passed] = undefined; // lookup failed (not the same as 'not in the list')
    }
  }));
  return out;
}

/**
 * @deprecated sync shim — returns a result only if getCompanyCategoriesForBanks already resolved it this session.
 */
export const getCompanyCategoryForBank = (companyName, bankName, fallbackCategory = 'B') => {
  const v = settledResults.get(`${resolveBankDbKey(bankName)}|${normalizeCompanyName(companyName)}`);
  return v ? v.category : fallbackCategory;
};

/** @deprecated no longer downloads anything; lookups are on demand. */
export const initializeBankDatabases = async () => {};

// ------------------------------------------------------------------ admin: full list

/**
 * Full list for the admin "Company Category List" tab: [{ companyName, category }].
 * Memory edits > cloud upload (all shards) > legacy cloud doc > static /data JSON. [] if the lender has no list.
 */
export const loadBankDatabase = async (bankName) => {
  const key = resolveBankDbKey(bankName);
  if (memoryLists[key]?.length) return memoryLists[key];
  dbHealth.banks[key] = { status: 'loading', count: 0 };
  let rows = [];
  const meta = await getCloudMeta(key);
  if (meta?.source === 'cloud') {
    const snap = await getDocs(query(collection(db, SHARD_COLLECTION),
      where('bank', '==', key), where('version', '==', meta.version)));
    snap.forEach(d => {
      const { n = [], c = [] } = d.data();
      for (let i = 0; i < n.length; i++) rows.push({ companyName: n[i], category: c[i] });
    });
  } else if (meta?.source === 'legacy') {
    rows = cleanRows(meta.data);
  } else if (LENDER_LIST_KEYS.includes(key)) {
    try {
      rows = cleanRows(await fetchJson(`/data/${key}_companies.json`));
    } catch (err) {
      console.warn(`static list for ${key} failed: ${err.message}`);
    }
  }
  if (rows.length) memoryLists[key] = rows;
  dbHealth.banks[key] = { status: 'ok', count: rows.length };
  return rows;
};

// ------------------------------------------------------------------ admin: upload

const deleteDocsInBatches = async (refs) => {
  for (let i = 0; i < refs.length; i += BATCH_SIZE) {
    const b = writeBatch(db);
    refs.slice(i, i + BATCH_SIZE).forEach(r => b.delete(r));
    await b.commit();
  }
};

/**
 * Replace a lender's list in Firestore. Keeps every row (sharded), then flips the meta doc to the
 * new version and deletes the previous version's shards.
 */
export const saveBankDatabaseToCloud = async (bankId, data) => {
  const key = resolveBankDbKey(bankId);
  const rows = cleanRows(data);
  const { shardCount, count, shards } = buildLookupShards(rows);
  const version = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  try {
    for (let i = 0; i < shardCount; i += BATCH_SIZE) {
      const b = writeBatch(db);
      for (let j = i; j < Math.min(i + BATCH_SIZE, shardCount); j++) {
        b.set(doc(db, SHARD_COLLECTION, `${key}__${version}__${j}`),
          { bank: key, version, shard: j, n: shards[j].n, c: shards[j].c });
      }
      await b.commit();
    }
    await setDoc(doc(db, META_COLLECTION, key), {
      source: 'cloud', format: INDEX_FORMAT, version, shards: shardCount, count,
      updatedAt: new Date().toISOString()
    });
    // Clean up every older version (including half-written ones from failed uploads).
    const old = await getDocs(query(collection(db, SHARD_COLLECTION), where('bank', '==', key)));
    await deleteDocsInBatches(old.docs.filter(d => d.data().version !== version).map(d => d.ref));

    metaCache.set(key, Promise.resolve({ source: 'cloud', format: INDEX_FORMAT, version, shards: shardCount, count }));
    clearResultCache(key);
    lastSavedBankKey = key;
    console.log(`✅ ${key}: ${count} companies saved to cloud in ${shardCount} shards (v ${version}).`);
    return true;
  } catch (error) {
    console.error(`❌ Failed to save ${key} to cloud:`, error);
    throw error;
  }
};

// ------------------------------------------------------------------ autocomplete

let suggestManifestPromise = null;
const getSuggestManifest = () => {
  if (!suggestManifestPromise) {
    suggestManifestPromise = getStaticManifest()
      .then(m => fetchJson(`/company-index/suggest/_manifest.json?v=${m.version}`))
      .then(s => ({ ...s, splitSet: new Set(s.split || []) }))
      .catch(err => { suggestManifestPromise = null; throw err; });
  }
  return suggestManifestPromise;
};

// One small file with the top names for every 1- and 2-letter prefix (built by scripts/build-company-index.mjs).
// Downloaded as soon as the site opens, so the first letters typed get suggestions instantly.
let topBundle = null;
let topBundlePromise = null;
const getTopBundle = () => {
  if (!topBundlePromise) {
    topBundlePromise = getStaticManifest()
      .then(m => fetchJson(`/company-index/suggest/top.json?v=${m.version}`))
      .then(t => { topBundle = t || {}; return topBundle; })
      .catch(err => { topBundlePromise = null; throw err; });
  }
  return topBundlePromise;
};
const topNamesFor = (searchTerm) => {
  if (!topBundle) return [];
  const words = normalizeCompanyName(searchTerm).split(' ').filter(Boolean);
  const out = [];
  for (const w of words) for (const k of [w.slice(0, 2), w.slice(0, 1)]) if (topBundle[k]) out.push(...topBundle[k]);
  return out;
};

const suggestFileCache = new Map(); // file index -> Promise<{ nodeKey: [names] }>
const suggestNodeValues = new Map(); // resolved nodes for the sync API
const getSuggestNode = async (nodeKey, sm) => {
  const fileIdx = suggestFileIndexFor(nodeKey, sm.files || []);
  const file = await memo(suggestFileCache, fileIdx,
    () => fetchJson(`/company-index/suggest/${fileIdx}.json?v=${sm.version}`));
  const names = file?.[nodeKey] || [];
  suggestNodeValues.set(nodeKey, names);
  return names;
};

let cloudSuggestMetaPromise = null;
const getCloudSuggestMeta = () => {
  if (!cloudSuggestMetaPromise) {
    cloudSuggestMetaPromise = withTimeout(getDoc(doc(db, SUGGEST_COLLECTION, SUGGEST_META_ID)))
      .then(s => new Set(s.exists() ? s.data().prefixes || [] : []))
      .catch(() => new Set());
  }
  return cloudSuggestMetaPromise;
};
const cloudSuggestCache = new Map();
const getCloudSuggestNames = (pfx) => memo(cloudSuggestCache, pfx, async () => {
  try {
    const s = await withTimeout(getDoc(doc(db, SUGGEST_COLLECTION, pfx)));
    return s.exists() ? s.data().names || [] : [];
  } catch { return []; }
});

/**
 * Async autocomplete (customer form): loads one small word-prefix node (+ one cloud doc if admins
 * added names under that prefix). Matches names where every typed word starts a word of the name.
 */
export const fetchCompanySuggestions = async (searchTerm, limit = 50) => {
  if (!searchTerm || !searchTerm.trim()) return [];
  const sm = await getSuggestManifest();
  const pick = pickSuggestToken(searchTerm, sm.splitSet);
  if (!pick) return [];
  // Names admins added in the cloud are extra; never make the customer wait for Firestore (its first
  // connection can take seconds on a phone). If the cloud list is not ready within 150 ms it is skipped
  // for this keystroke and used from the next one.
  const cloudPrefixesSoon = Promise.race([getCloudSuggestMeta(), new Promise(r => setTimeout(() => r(null), 150))]);
  const [staticNames, cloudPrefixes] = await Promise.all([getSuggestNode(pick.key, sm).catch(() => []), cloudPrefixesSoon]);
  const pfx = cloudSuggestPrefix(pick.token);
  const cloudNames = cloudPrefixes && pfx.length === 3 && cloudPrefixes.has(pfx)
    ? await Promise.race([getCloudSuggestNames(pfx), new Promise(r => setTimeout(() => r([]), 300))])
    : [];
  return rankSuggestions([...cloudNames, ...staticNames], searchTerm, limit);
};

/**
 * Sync autocomplete (kept for the admin dashboard, which calls it synchronously).
 * Returns matches from nodes already loaded and starts loading the node for this term,
 * so results appear from the next keystroke on.
 */
export const getCompanySuggestions = (searchTerm) => {
  if (!searchTerm || searchTerm.trim().length < 3) return [];
  fetchCompanySuggestions(searchTerm).catch(() => {});
  const pool = [];
  for (const names of suggestNodeValues.values()) pool.push(...names);
  return rankSuggestions(pool, searchTerm, 50);
};

/**
 * Instant suggestions from the word-prefix nodes already loaded in this tab (no network). Used to
 * show a list at once on every keystroke while the exact node for the new text is still loading.
 */
export const peekCompanySuggestions = (searchTerm, limit = 50) => {
  if (!searchTerm || !searchTerm.trim()) return [];
  const pool = topNamesFor(searchTerm);
  for (const names of suggestNodeValues.values()) pool.push(...names);
  return rankSuggestions(pool, searchTerm, limit);
};

/** Warm the autocomplete index (two small files + the cloud check) so the first suggestions appear at once. */
export const preloadCompanySuggestions = () => {
  getSuggestManifest().catch(() => {});
  getTopBundle().catch(() => {});
  getCloudSuggestMeta();
};

/** @deprecated nothing to preload anymore; warms the tiny autocomplete manifest. */
export const loadUniversalCompanies = async () => {
  try {
    await getSuggestManifest();
    dbHealth.universal.status = 'ok';
  } catch (err) {
    dbHealth.universal = { status: 'error', count: 0, error: err.message };
  }
  return [];
};

let lastSavedBankKey = null;
let staticNameSetPromise = null;
/** Names already in the static autocomplete index for a lender (universal list + that lender's static list). */
const getStaticNameSet = async (key) => {
  if (!staticNameSetPromise) {
    staticNameSetPromise = fetchJson('/data/universal_companies.json')
      .then(list => new Set(list.map(c => normalizeCompanyName(c.companyName ?? c.name))))
      .catch(() => new Set());
  }
  const set = new Set(await staticNameSetPromise);
  if (key && LENDER_LIST_KEYS.includes(key)) {
    try {
      (await fetchJson(`/data/${key}_companies.json`)).forEach(c => set.add(normalizeCompanyName(c.companyName ?? c.name)));
    } catch { /* ignore */ }
  }
  return set;
};

/**
 * Make names from an admin upload searchable in the customer autocomplete.
 * Only names missing from the static index are written, grouped by 3-letter word prefix into
 * company_suggest/<PFX> { names: [...] } with a meta doc company_suggest/_meta { prefixes: [...] }.
 * @param {Array} newCompanies rows [{companyName, category}]
 * @param {string} [bankId] lender the rows belong to (defaults to the last saveBankDatabaseToCloud key)
 */
export const syncToUniversalDatabase = async (newCompanies, bankId) => {
  try {
    const key = bankId ? resolveBankDbKey(bankId) : lastSavedBankKey;
    const known = await getStaticNameSet(key);
    const byPrefix = new Map();
    let added = 0;
    for (const { companyName } of cleanRows(newCompanies)) {
      if (known.has(normalizeCompanyName(companyName))) continue;
      known.add(normalizeCompanyName(companyName));
      added++;
      for (const w of indexableWords(companyName)) {
        if (w.length < 3) continue;
        const pfx = cloudSuggestPrefix(w);
        if (!byPrefix.has(pfx)) byPrefix.set(pfx, new Set());
        byPrefix.get(pfx).add(companyName);
      }
    }
    if (!added) { console.log('ℹ️ No new companies for autocomplete.'); return 0; }

    const entries = Array.from(byPrefix.entries());
    for (let i = 0; i < entries.length; i += SUGGEST_BATCH_SIZE) {
      const b = writeBatch(db);
      for (const [pfx, names] of entries.slice(i, i + SUGGEST_BATCH_SIZE)) {
        const list = Array.from(names).slice(0, MAX_CLOUD_SUGGEST_NAMES_PER_DOC);
        b.set(doc(db, SUGGEST_COLLECTION, pfx), { names: arrayUnion(...list) }, { merge: true });
      }
      await b.commit();
    }
    await setDoc(doc(db, SUGGEST_COLLECTION, SUGGEST_META_ID), {
      prefixes: arrayUnion(...entries.map(([p]) => p)), updatedAt: new Date().toISOString()
    }, { merge: true });
    cloudSuggestMetaPromise = null;
    cloudSuggestCache.clear();
    console.log(`✅ AUTO-SYNC: ${added} new companies added to autocomplete (${entries.length} prefixes).`);
    return added;
  } catch (error) {
    console.error('❌ Failed to sync autocomplete names:', error);
    return 0; // never break the lender upload
  }
};

// ------------------------------------------------------------------ category normalization

// ICICI's own tiers, best to worst: Super Prime > Preferred > Elite > Open Market (owner 2026-11-26).
// Only ICICI uses this order — Piramal also has an 'ELITE' label, but there it is the TOP tier.
const ICICI_TIER_TO_CATEGORY = { SUPERPRIME: 'Super A', PREFERRED: 'A', ELITE: 'B', OPENMARKET: 'C' };

export const mapCategoryToConfigKey = (rawCat, lenderKey) => {
  if (!rawCat) return 'B';
  const c = String(rawCat).toUpperCase().trim();
  if (lenderKey === 'icici') {
    const tier = ICICI_TIER_TO_CATEGORY[c.replace(/[^A-Z]/g, '')];
    if (tier) return tier;
  }

  // Plain CAT A/B/C/D in any spelling: CATC, CAT-C, CAT G C, CATEGORY C
  const plain = c.replace(/[^A-Z]/g, '').match(/^(?:CAT|CATG|CATEGORY)([ABCD])$/);
  if (plain) return plain[1];

  // 1. Caution / Negative / Delisted / DNS
  if (c.includes('CAUTION') || c.includes('NEGATIVE') || c.includes('NOT TO BE') || c === 'DNS' || /^DNS/.test(c) || c.includes('DO NOT SOURCE') || c === 'DELIST' || c === 'REJECT') {
    return 'Caution';
  }

  // Labels with no meaning given by the banks — mapped conservatively (owner 2026-11-26: decide sensibly):
  //   IndusInd 'CAT G' = Government · Kotak 'CAT/CSC E, F, H, J' = D · Axis Bank 'CATGEDU / CATGMED / CATGX' = C
  //   (the newer Axis list moves these companies mostly to CATGC).
  const squashed = c.replace(/[^A-Z]/g, '');
  if (squashed === 'CATG') return 'Govt';
  if (/^(CAT|CSC)[EFHJ]$/.test(squashed)) return 'D';
  if (squashed === 'CATGEDU' || squashed === 'CATGMED' || squashed === 'CATGX') return 'C';

  // 2. Super A / AA / Elite / Superprime / Tata Group / Scata
  if (
    c.includes('SUPER') ||
    c.includes('AA') ||
    c === 'A+' ||
    c === 'ACE PLUS' ||
    c === 'ELITE' ||
    c === 'SUPERPRIME' ||
    c === 'SCATA' ||
    c.includes('TATA GROUP') ||
    c === 'CAT SA'
  ) {
    return 'Super A';
  }

  // 3. Category A
  if (
    c === 'A' || c === 'CAT A' || c === 'CSC A' || c === 'CATEGORY A' || c === 'CATGA' ||
    c === 'CAT-A' || c === 'CAT-GA' || c === 'ACE' || c.endsWith('-A')
  ) {
    return 'A';
  }

  // 4. Category B
  if (
    c === 'B' || c === 'CAT B' || c === 'CSC B' || c === 'CATEGORY B' || c === 'CATGB' ||
    c === 'CAT-B' || c === 'CAT-GB' || c === 'PREFERRED' || c.endsWith('-B')
  ) {
    return 'B';
  }

  // 5. Category C
  if (
    c === 'C' || c === 'CAT C' || c === 'CSC C' || c === 'CATEGORY C' || c === 'CATGC' ||
    c === 'CAT-C' || c === 'CAT-GC' || c === 'CAT C1000' || c === 'OPEN MARKET' ||
    c === 'SILVER' || c === 'OTHERS' || c.endsWith('-C')
  ) {
    return 'C';
  }

  // 6. Category D / Unlisted
  if (
    c === 'D' || c === 'CAT D' || c === 'CSC D' || c === 'CATEGORY D' || c === 'CATGD' ||
    c === 'CAT-D' || c === 'CAT-GD' || c === 'CATDU' || c === 'E' || c === 'F' ||
    c === 'H' || c === 'J' || c === 'U' || c === 'UNLISTED' || c.endsWith('-D')
  ) {
    return 'D';
  }

  // 7. Government & Public Sector (ONLY explicit govt keywords, never generic CATG!)
  if (
    c.includes('GOVT') || c.includes('GOVERNMENT') || c === 'GOV' ||
    c === 'POL' || c === 'DEF' || c === 'STF' || c === 'PMF'
  ) {
    return 'Govt';
  }

  return 'B'; // Default fallback
};
