/**
 * Pure helpers shared by the browser (companyDatabaseService.js) and the
 * build script (scripts/build-company-index.mjs). No imports, no I/O.
 *
 * Any change here changes shard placement: re-run `node scripts/build-company-index.mjs`
 * and ask admins to re-upload cloud lists (or bump INDEX_FORMAT so stale data is ignored).
 */

export const INDEX_FORMAT = 2; // 2: shard key / duplicate key ignore spaces ("CITI BANK" = "CITIBANK")

/** Lenders that have their own company-category list. */
export const LENDER_LIST_KEYS = [
  'kotak', 'tata', 'poonawala', 'idfc', 'hdfc', 'icici', 'chola',
  'indusind', 'bandhan', 'lt', 'piramal', 'smfg', 'axis_fin', 'axis_bank', 'au'
];

/** Target rows per lookup shard for cloud uploads (~40-50 KB per shard doc). */
export const TARGET_ROWS_PER_SHARD = 1400;

/** Target uncompressed bytes per static file (lookup shard / packed autocomplete file). */
export const TARGET_FILE_BYTES = 45 * 1024;

/** Max names kept in one autocomplete node file before it is split by the next letter. */
export const SUGGEST_NODE_CAP = 800;

/** Names kept for a split (capped) autocomplete node: the best-ranked names of its whole subtree. */
export const SUGGEST_TOP_PER_SPLIT_NODE = 150;

const CIN_RE = /[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}/g;
const SUFFIX_RE = /\b(PVT|PVTLTD|PRIVATE|LTD|LIMITED|LLP|INC|CORP)\b/g;

/** Upper-case, drop CIN numbers glued to names, punctuation -> space, collapse spaces. */
export const normalizeCompanyName = (name) =>
  String(name || '')
    .toUpperCase()
    .replace(CIN_RE, ' ')
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim();

/** normalizeCompanyName + strip legal suffixes (PVT, LTD, PRIVATE, LIMITED, LLP, INC, CORP). */
export const stripCompanySuffixes = (normalized) =>
  String(normalized || '').replace(SUFFIX_RE, ' ').replace(/\s+/g, ' ').trim();

/** Key used to pick the shard: suffix-stripped name, or the full normalized name if stripping empties it. */
export const shardKeyFor = (name) => {
  const n = normalizeCompanyName(name);
  return (stripCompanySuffixes(n) || n).replace(/ /g, '');
};

/** FNV-1a 32-bit. */
export const hashString = (s) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
};

/** Shard count so that each shard holds about TARGET_ROWS_PER_SHARD rows. Any positive integer works. */
export const shardCountFor = (rowCount) => Math.max(1, Math.ceil(rowCount / TARGET_ROWS_PER_SHARD));

export const shardIndexFor = (name, shardCount) => hashString(shardKeyFor(name)) % shardCount;

/**
 * Exact lookup inside one shard: { n: [names], c: [categories] }, or the compact static form
 * { n: [names], k: [distinct categories], c: [index into k] }.
 * 1) normalized name equal, 2) suffix-stripped name equal. No substring/prefix guessing.
 * Returns the raw category string or null.
 */
export const findCategoryInShard = (shard, companyName) => {
  if (!shard || !Array.isArray(shard.n)) return null;
  const cat = (i) => (Array.isArray(shard.k) ? shard.k[shard.c[i]] : shard.c[i]) ?? null;
  const q = normalizeCompanyName(companyName);
  if (!q) return null;
  for (let i = 0; i < shard.n.length; i++) {
    if (normalizeCompanyName(shard.n[i]) === q) return cat(i);
  }
  const qs = stripCompanySuffixes(q);
  if (!qs) return null;
  for (let i = 0; i < shard.n.length; i++) {
    if (stripCompanySuffixes(normalizeCompanyName(shard.n[i])) === qs) return cat(i);
  }
  // Same name written with different spacing ('CITI BANK' / 'CITIBANK').
  const qk = shardKeyFor(companyName);
  for (let i = 0; i < shard.n.length; i++) {
    if (shardKeyFor(shard.n[i]) === qk) return cat(i);
  }
  return null;
};

/**
 * Build { shardCount, count, shards: [{n, c}] } from rows [{companyName|name, category}].
 * shardCount defaults to shardCountFor(row count).
 */
/**
 * How good a list label is, for choosing between duplicate rows of the same company (owner 2026-11-26):
 * a negative label always wins (0), otherwise the LOWER category wins. Higher number = better category.
 */
export const categoryRank = (raw) => {
  const u = String(raw || '').toUpperCase().trim();
  const sq = u.replace(/[^A-Z0-9+]/g, '');
  if (/CAUTION|NEGATIVE|NOTTOBE|^DNS|DONOTSOURCE|DELIST|REJECT/.test(sq)) return 0;
  if (sq === 'U') return 1;                                   // Axis Finance: unlisted
  if (sq === 'OPENMARKET') return 2;                          // ICICI tiers
  if (sq === 'ELITE') return 3;
  if (sq === 'PREFERRED') return 4;
  if (sq === 'SUPERPRIME') return 5;
  if (sq === 'OTHERS') return 1.5;
  const grade = u.match(/-\s*(AA|A|B|C|D)$/);                 // Axis Finance GOV-A, UPC-B …
  if (grade) return { AA: 5, A: 4, B: 3, C: 2, D: 1 }[grade[1]];
  if (/SUPER|SCATA|ACEPLUS|TATAGROUP|^CATSA$|^(CAT|CSC)AA$/.test(sq) || u === 'A+') return 5;
  if (/^(GOVT|GOVERNMENT|GOVERNMENTSECTOR|POL|STF|DEF|PMF|CATG)$/.test(sq)) return 4;
  if (sq === 'ACE') return 4;
  if (/^(CAT|CSC)[EFHJ]$/.test(sq) || sq === 'CATDU') return 1;
  if (/^CATG(EDU|MED|X)$/.test(sq) || sq === 'CATC1000') return 2;
  const letter = sq.match(/(?:CATEGORY|CATG|CAT|CSC)?([ABCD])$/);
  if (letter) return { A: 4, B: 3, C: 2, D: 1 }[letter[1]];
  return 3;
};

export const buildLookupShards = (rows, forcedShardCount) => {
  // One row per company: when a company is listed more than once with different categories,
  // keep the negative one if any, else the lowest category (owner 2026-11-26).
  const byKey = new Map();
  for (const r of rows || []) {
    const name = String(r?.companyName ?? r?.name ?? r?.Company ?? r?.['Company Name'] ?? '').trim();
    const key = name && normalizeCompanyName(name) && shardKeyFor(name);
    if (!key) continue;
    const cat = String(r?.category ?? r?.Category ?? r?.tier ?? r?.Tier ?? '').trim();
    const prev = byKey.get(key);
    if (!prev || categoryRank(cat) < categoryRank(prev[1])) byKey.set(key, [name, cat]);
  }
  const clean = Array.from(byKey.values());
  const shardCount = forcedShardCount || shardCountFor(clean.length);
  const shards = Array.from({ length: shardCount }, () => ({ n: [], c: [] }));
  for (const [name, cat] of clean) {
    const s = shards[shardIndexFor(name, shardCount)];
    s.n.push(name);
    s.c.push(cat);
  }
  return { shardCount, count: clean.length, shards };
};

// ---------------------------------------------------------------- autocomplete

/** Words never used to pick an autocomplete shard (too common to be useful). */
export const SUGGEST_STOPWORDS = new Set([
  'PVT', 'PVTLTD', 'PRIVATE', 'LTD', 'LIMITED', 'LLP', 'INC', 'CORP', 'AND', 'THE', 'OF', 'CO', 'P', 'L'
]);

export const nameWords = (name) => normalizeCompanyName(name).split(' ').filter(Boolean);

/** Indexable words of a name (length >= 2, not a stopword). */
export const indexableWords = (name) =>
  Array.from(new Set(nameWords(name).filter(w => w.length >= 2 && !SUGGEST_STOPWORDS.has(w))));

/** 3-char bucket used by cloud-added suggestions (company_suggest/<PFX>). */
export const cloudSuggestPrefix = (word) => word.slice(0, 3);

/**
 * Resolve which static autocomplete node file serves `token`, given the set of split nodes.
 * Returns { key, complete } — complete=false means the node is a capped "top N" of a larger subtree.
 */
export const resolveSuggestNode = (token, splitSet) => {
  let key = token.slice(0, Math.min(2, token.length));
  while (splitSet.has(key) && key.length < token.length) key = token.slice(0, key.length + 1);
  return { key, complete: !splitSet.has(key) };
};

/** Rank: names that start with the query first, then shorter, then alphabetical. */
export const rankSuggestions = (names, query, limit = 50) => {
  const qn = normalizeCompanyName(query);
  const tokens = qn.split(' ').filter(Boolean);
  if (!tokens.length) return [];
  const seen = new Set();
  const out = [];
  for (const name of names) {
    const key = normalizeCompanyName(name);
    if (seen.has(key)) continue;
    const words = key.split(' ');
    if (!tokens.every(t => words.some(w => w.startsWith(t)))) continue;
    seen.add(key);
    out.push({ name, key });
  }
  out.sort((a, b) => {
    const as = a.key.startsWith(qn) ? 0 : 1;
    const bs = b.key.startsWith(qn) ? 0 : 1;
    if (as !== bs) return as - bs;
    if (a.key.length !== b.key.length) return a.key.length - b.key.length;
    return a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
  });
  return out.slice(0, limit).map(o => o.name);
};

/**
 * Packed autocomplete files: node keys are sorted and packed contiguously, the manifest lists
 * each file's first key. Returns the file index holding `nodeKey` (largest start <= key).
 */
export const suggestFileIndexFor = (nodeKey, fileStarts) => {
  let lo = 0, hi = fileStarts.length - 1, ans = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (fileStarts[mid] <= nodeKey) { ans = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return ans;
};

/** Pick the query token whose node is most selective. */
export const pickSuggestToken = (query, splitSet) => {
  const tokens = normalizeCompanyName(query).split(' ').filter(Boolean);
  if (!tokens.length) return null;
  const candidates = tokens.filter(t => !SUGGEST_STOPWORDS.has(t));
  const pool = candidates.length ? candidates : tokens;
  let best = null;
  for (const t of pool) {
    const node = resolveSuggestNode(t, splitSet);
    const score = (node.complete ? 1000 : 0) + node.key.length * 10 + t.length;
    if (!best || score > best.score) best = { token: t, ...node, score };
  }
  return best;
};
