// Compares the app's clusters (index.html, surahsData) with the book index
// (data/books/index.json) and writes:
//   data/books/comparison.json            per cluster: the book entries that support it
//   docs/research/books-vs-app.md         the report for the owner
//
// A cluster is SUPPORTED by a book entry when they share at least two ayahs (or, for a
// one-ayah cluster or entry, that ayah; three ayahs for a broad list of seven places or more). A book entry with two or more places is MISSING
// from the app when no cluster shares two of its places.
// Usage: node tools/books/compare.js   (after build-index.js)
const fs = require('fs');
const path = require('path');
const { surahByName, normName, parseRange, Q } = require('../quran-text');
const { writeReport } = require('./report');

const ROOT = path.join(__dirname, '..', '..');
const START = 'const surahsData = ';

function loadClusters() {
  const json = path.join(ROOT, 'data', 'surahs.json');
  let data;
  if (fs.existsSync(json)) data = JSON.parse(fs.readFileSync(json, 'utf8'));
  else { // older layout: the data inline in index.html
    const src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const a = src.indexOf('{', src.indexOf(START));
    data = JSON.parse(src.slice(a, src.indexOf('\n};', a) + 2));
  }
  const out = [];
  for (const key in data) for (const c of data[key].clusters) {
    const places = [];
    for (const v of c.verses || []) {
      const s = surahByName[normName(v.surah || v.surahName || '')];
      const r = parseRange(v.ayah);
      if (!s || !r) continue;
      for (let n = r.from; n <= r.to; n++) if (!places.includes(`${s}:${n}`)) places.push(`${s}:${n}`);
    }
    out.push({ id: c.id, surahKey: key, surah: surahByName[normName(data[key].name || '')] || null,
      title: c.title, places, credits: scholarsNamed(c), rhyme: c.rhyme || '' });
  }
  return out;
}

const SCHOLARS = { 'الكرماني': 'kirmani', 'الإسكافي': 'iskafi', 'ابن الزبير': 'ibnzubayr', 'الغرناطي': 'ibnzubayr',
  'السخاوي': 'sakhawi', 'ابن جماعة': 'ibnjamaa', 'الكسائي': 'kisai' };
function scholarsNamed(c) {
  const text = JSON.stringify(c);
  return [...new Set(Object.keys(SCHOLARS).filter(n => text.includes(n)).map(n => SCHOLARS[n]))];
}

function overlap(a, b) { let n = 0; for (const x of a) if (b.has(x)) n++; return n; }

function main() {
  const index = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'books', 'index.json'), 'utf8'));
  const entries = index.entries.map(e => ({ ...e, set: new Set(e.places.map(p => p.join(':'))) }));
  const byAyah = new Map();
  for (const e of entries) for (const k of e.set) { if (!byAyah.has(k)) byAyah.set(k, []); byAyah.get(k).push(e); }

  const clusters = loadClusters();
  const coveredBy = new Map(entries.map(e => [e.id, []]));
  for (const c of clusters) {
    const cs = new Set(c.places);
    const cands = new Set(c.places.flatMap(k => byAyah.get(k) || []));
    c.support = [];
    for (const e of cands) {
      const n = overlap(cs, e.set);
      // a broad «وسائر القرآن» list (7+ places) supports a cluster only when they share 3 ayahs
      const need = e.set.size > 6 ? 3 : Math.min(2, cs.size, e.set.size);
      if (n >= need) { c.support.push({ id: e.id, book: e.book, shared: n }); coveredBy.get(e.id).push(c.id); }
    }
    c.books = [...new Set(c.support.map(s => s.book))];
  }
  const missing = entries.filter(e => e.set.size >= 2 && coveredBy.get(e.id).length === 0);
  const sakhawiText = fs.readFileSync(path.join(__dirname, 'cache', 'sakhawi.txt'), 'utf8');

  fs.writeFileSync(path.join(ROOT, 'data', 'books', 'comparison.json'), JSON.stringify({
    clusters: clusters.map(c => ({ id: c.id, places: c.places, books: c.books, support: c.support, credits: c.credits })),
    missing: missing.map(e => ({ id: e.id, book: e.book, places: e.places, page: e.page })),
  }));
  writeReport({ clusters, entries, missing, books: index.books, issues: index.issues, sakhawiText, Q });
}

main();
