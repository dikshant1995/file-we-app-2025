#!/usr/bin/env node
/**
 * Builds the static company index served from /company-index/ (generated, git-ignored).
 *
 *   node scripts/build-company-index.mjs
 *
 * Input : public/data/<lender>_companies.json  (lender category lists)
 *         public/data/universal_companies.json (extra names for autocomplete)
 * Output: public/company-index/manifest.json            { format, version, banks: { key: { count, shards } } }
 *         public/company-index/<lender>/<n>.json        { n: [names], k: [distinct raw categories], c: [index into k] }
 *         public/company-index/suggest/_manifest.json   { version, split: [node keys], files: [first node key per file] }
 *         public/company-index/suggest/<i>.json         { <nodeKey>: [names] }  (word-prefix nodes packed ~45 KB/file)
 *
 * File count is kept low (~2-3k total) for hosting limits; each file stays ~45 KB uncompressed.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  INDEX_FORMAT, LENDER_LIST_KEYS, SUGGEST_NODE_CAP, SUGGEST_TOP_PER_SPLIT_NODE, TARGET_FILE_BYTES,
  buildLookupShards, normalizeCompanyName, indexableWords
} from '../src/services/companyNameIndex.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = path.join(root, 'public', 'data');
const outDir = path.join(root, 'public', 'company-index');

const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const t0 = Date.now();

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

const hash = crypto.createHash('sha1');
const manifest = { format: INDEX_FORMAT, version: '', builtAt: new Date().toISOString(), banks: {} };

// Autocomplete name pool: display name by normalized key (first spelling wins).
const suggestNames = new Map();
// How many lenders list each company: a big, well-known employer (TCS, Air India, ...) is on most lists, so this is
// the best "popularity" signal we have for ordering suggestions (owner 2026-12-04).
const listCount = new Map();
let currentList = null;
const seenInList = new Set();
const addSuggestName = (raw) => {
  const name = String(raw || '').trim();
  const key = normalizeCompanyName(name);
  if (!key) return;
  if (!suggestNames.has(key)) suggestNames.set(key, name);
  if (currentList && !seenInList.has(key)) { seenInList.add(key); listCount.set(key, (listCount.get(key) || 0) + 1); }
};

let fileCount = 0;
const lookupSizes = [];
for (const key of LENDER_LIST_KEYS) {
  const src = path.join(dataDir, `${key}_companies.json`);
  if (!fs.existsSync(src)) { console.warn(`! no list for ${key}`); continue; }
  const rows = readJson(src);
  // Size shards by bytes: estimate the compact encoding size, then pick a shard count.
  const approxBytes = rows.reduce((a, r) => a + String(r.companyName ?? r.name ?? '').length + 6, 0);
  const { shardCount, count, shards } = buildLookupShards(rows, Math.max(1, Math.ceil(approxBytes / TARGET_FILE_BYTES)));
  const dir = path.join(outDir, key);
  fs.mkdirSync(dir, { recursive: true });
  shards.forEach((s, i) => {
    const k = Array.from(new Set(s.c));
    const ki = new Map(k.map((c, j) => [c, j]));
    const body = JSON.stringify({ n: s.n, k, c: s.c.map(c => ki.get(c)) });
    lookupSizes.push(body.length);
    hash.update(key + i + body);
    fs.writeFileSync(path.join(dir, `${i}.json`), body);
    fileCount++;
  });
  manifest.banks[key] = { count, shards: shardCount };
  currentList = key; seenInList.clear();
  for (const r of rows) addSuggestName(r.companyName ?? r.name);
  currentList = null;
  console.log(`  ${key.padEnd(10)} ${String(count).padStart(7)} rows -> ${shardCount} shards`);
}

const universalSrc = path.join(dataDir, 'universal_companies.json');
if (fs.existsSync(universalSrc)) for (const r of readJson(universalSrc)) addSuggestName(r.companyName ?? r.name);

// ---- autocomplete word-prefix tree ------------------------------------------------
const names = Array.from(suggestNames.values());
// Global rank used when a node must be capped: companies on more lenders' lists first (well-known employers),
// then shorter names, then alphabetical.
const popularity = names.map(n => listCount.get(normalizeCompanyName(n)) || 0);
const order = names.map((n, i) => i).sort((a, b) =>
  popularity[b] - popularity[a] || names[a].length - names[b].length || (names[a] < names[b] ? -1 : names[a] > names[b] ? 1 : 0));
const rankOf = new Int32Array(names.length);
order.forEach((id, r) => { rankOf[id] = r; });

// items: [word, nameId]
const items = [];
names.forEach((n, id) => { for (const w of indexableWords(n)) items.push([w, id]); });

const suggestDir = path.join(outDir, 'suggest');
fs.mkdirSync(suggestDir, { recursive: true });
const split = [];
const nodes = []; // [key, names[]]
const groupBy = (list, depth) => {
  const g = new Map();
  for (const it of list) {
    if (it[0].length <= depth) continue;
    const k = it[0].slice(0, depth + 1);
    if (!g.has(k)) g.set(k, []);
    g.get(k).push(it);
  }
  return g;
};
const writeNode = (prefix, list) => {
  const ids = Array.from(new Set(list.map(it => it[1]))).sort((a, b) => rankOf[a] - rankOf[b]);
  const capped = ids.length > SUGGEST_NODE_CAP;
  nodes.push([prefix, (capped ? ids.slice(0, SUGGEST_TOP_PER_SPLIT_NODE) : ids).map(id => names[id])]);
  if (capped) {
    split.push(prefix);
    for (const [k, sub] of groupBy(list, prefix.length)) writeNode(k, sub);
  }
};
// One-letter nodes (owner 2026-12-02: suggestions start from the first letter typed): the top names
// whose word starts with that letter. Always marked split, so longer words go on to the 2-letter nodes.
for (const [k, list] of groupBy(items, 0)) {
  const ids = Array.from(new Set(list.map(it => it[1]))).sort((a, b) => rankOf[a] - rankOf[b]);
  nodes.push([k, ids.slice(0, SUGGEST_TOP_PER_SPLIT_NODE).map(id => names[id])]);
  split.push(k);
}
for (const [k, list] of groupBy(items, 1)) writeNode(k, list);

// "Top" bundle: the best names for every 1- and 2-letter word prefix in ONE small file. The site downloads it as soon
// as any page opens, so the first letters typed show suggestions at once while the exact prefix file loads.
const TOP_PER_PREFIX = { 1: 12, 2: 8 };
const topBundle = {};
for (const depth of [0, 1]) {
  for (const [k, list] of groupBy(items, depth)) {
    const ids = Array.from(new Set(list.map(it => it[1]))).sort((a, b) => rankOf[a] - rankOf[b]);
    topBundle[k] = ids.slice(0, TOP_PER_PREFIX[depth + 1]).map(id => names[id]);
  }
}

// Pack nodes (sorted by key, same comparison the browser uses) into ~TARGET_FILE_BYTES files.
nodes.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
const fileStarts = [];
const suggestSizes = [];
let cur = null, curBytes = 0;
const flush = () => {
  if (!cur) return;
  const body = JSON.stringify(cur);
  hash.update(body);
  fs.writeFileSync(path.join(suggestDir, `${fileStarts.length - 1}.json`), body);
  suggestSizes.push(body.length);
  fileCount++;
  cur = null; curBytes = 0;
};
for (const [key, list] of nodes) {
  const bytes = JSON.stringify(list).length + key.length + 4;
  if (cur && curBytes + bytes > TARGET_FILE_BYTES) flush();
  if (!cur) { cur = {}; fileStarts.push(key); }
  cur[key] = list;
  curBytes += bytes;
}
flush();

const topBody = JSON.stringify(topBundle);
hash.update(topBody);
fs.writeFileSync(path.join(suggestDir, 'top.json'), topBody);
fileCount++;
console.log(`  autocomplete top bundle: ${Object.keys(topBundle).length} prefixes, ${(topBody.length / 1024).toFixed(1)} KB`);

manifest.version = hash.digest('hex').slice(0, 12);
fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest));
fs.writeFileSync(path.join(suggestDir, '_manifest.json'),
  JSON.stringify({ version: manifest.version, split: split.sort(), files: fileStarts }));
fileCount += 2;

const kb = (b) => (b / 1024).toFixed(1);
const stats = (a) => `max ${kb(Math.max(...a))} KB, avg ${kb(a.reduce((x, y) => x + y, 0) / a.length)} KB`;
console.log(`  lookup: ${lookupSizes.length} files, ${stats(lookupSizes)}`);
console.log(`  autocomplete: ${names.length} names, ${nodes.length} nodes (${split.length} split) in ` +
  `${suggestSizes.length} files, ${stats(suggestSizes)}`);
console.log(`✔ company index v${manifest.version}: ${fileCount} files in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
