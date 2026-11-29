// Replaces each verse word in surahsData with its exact Uthmani spelling from the
// mushaf, keeping the highlight <span>s. A field is rewritten only if EVERY word
// aligns, in order, with a mushaf word of identical spelling key inside the cited
// ayah range; anything else is left untouched and reported for manual review.
const fs = require('fs');
const path = require('path');
const { wordKey, normName, surahByName, ayah, parseRange } = require('./quran-text');

const HTML = path.join(__dirname, '..', 'index.html');
const START = 'const surahsData = ';
const SEP = /(<[^>]+>|\s+|\.\.\.|…|\*|[()«»\[\]])/;
const MAX_GAP = 2; // mushaf words that may be skipped between two app words (marks are not words)

// Mushaf words around the cited range, each tagged with its ayah number, so an
// excerpt that runs past the cited ayah can still be aligned and re-labelled.
function mushafWords(surah, range) {
  const words = [];
  for (let n = Math.max(1, range.from - 1); n <= range.to + 5; n++) {
    const t = ayah(surah, n);
    if (t) for (const w of t.split(/\s+/)) if (wordKey(w)) words.push({ w, n });
  }
  return words;
}

// Uthmani writes the vocative joined: «يَا قَوْمِ» → «يَٰقَوْمِ».
const joinVocative = s => s.replace(/(^|[\s>(«*])(يَ?ا)\s+(?=[ء-ي])/g, '$1$2');

const isWord = p => p && !/^</.test(p) && wordKey(p);

// Try aligning from mushaf index `start`; gaps are only allowed after an ellipsis.
function alignFrom(parts, words, start) {
  const map = new Map();
  let j = start, afterEllipsis = false, inNote = false;
  for (let i = 0; i < parts.length; i++) {
    if (parts[i] === '[') inNote = true;
    if (parts[i] === ']') inNote = false;
    if (inNote) continue;
    if (/^(\.\.\.|…)$/.test(parts[i])) { afterEllipsis = true; continue; }
    if (!isWord(parts[i])) continue;
    const k = wordKey(parts[i]);
    const limit = afterEllipsis ? words.length : Math.min(words.length, j + MAX_GAP + 1);
    let hit = -1;
    for (let x = j; x < limit; x++) if (wordKey(words[x].w) === k) { hit = x; break; }
    if (hit < 0) return null;
    map.set(i, words[hit]);
    j = hit + 1; afterEllipsis = false;
  }
  return map;
}

// Returns { text, from, to } with Uthmani words substituted, or null when the
// alignment is missing or ambiguous.
function rewrite(html, words) {
  const parts = joinVocative(html).split(SEP);
  const first = parts.findIndex((p, i) => isWord(p) && !parts.slice(0, i).includes('['));
  if (first < 0) return { text: html };
  const maps = [];
  words.forEach((w, x) => {
    if (wordKey(w.w) !== wordKey(parts[first])) return;
    const m = alignFrom(parts, words, x);
    if (m) maps.push(m);
  });
  const sig = m => [...m.values()].map(v => v.n + v.w).join();
  if (!maps.length || maps.some(m => sig(m) !== sig(maps[0]))) return null;
  for (const [i, v] of maps[0]) parts[i] = v.w;
  const ns = [...maps[0].values()].map(v => v.n);
  return { text: parts.join(''), from: Math.min(...ns), to: Math.max(...ns) };
}

function main() {
  const src = fs.readFileSync(HTML, 'utf8');
  const a = src.indexOf(START) + START.length;
  const b = src.indexOf('\n};', a) + 2;
  const data = JSON.parse(src.slice(a, b));
  const stats = { changedVerses: 0, unchanged: 0, relabelled: [], failed: [] };

  for (const key in data) for (const c of data[key].clusters) (c.verses || []).forEach((v, i) => {
    const surah = surahByName[normName(v.surahName || v.surah)];
    const range = parseRange(v.ayah);
    const where = `${c.id}#${i} ${v.surahName || v.surah}:${v.ayah}`;
    if (!surah || !range) return stats.failed.push(where + ' (no ref)');
    const words = mushafWords(surah, range);
    let failed = false, changed = false, span = null;
    for (const f of ['textHtml', 'html', 'text']) {
      if (typeof v[f] !== 'string' || !wordKey(v[f])) continue;
      const out = rewrite(v[f], words);
      if (out === null) { failed = true; continue; }
      if (out.from) span = out;
      if (out.text !== v[f]) { v[f] = out.text; changed = true; }
    }
    if (Array.isArray(v.tokens)) v.tokens = v.tokens.map(t => (rewrite(t, words) || { text: t }).text);
    if (failed) return stats.failed.push(where);
    if (span && (span.from !== range.from || span.to !== range.to)) {
      const label = span.from === span.to ? span.from : `${span.from} - ${span.to}`;
      stats.relabelled.push(`${where} → ${label}`);
      v.ayah = typeof v.ayah === 'number' && span.from === span.to ? span.from : label;
    }
    changed ? stats.changedVerses++ : stats.unchanged++;
  });

  fs.writeFileSync(HTML, src.slice(0, a) + JSON.stringify(data, null, 4).replace(/\n/g, '\r\n') + src.slice(b));
  fs.writeFileSync(path.join(__dirname, 'fix-rasm-report.json'), JSON.stringify(stats, null, 1));
  console.log({ changedVerses: stats.changedVerses, unchanged: stats.unchanged, relabelled: stats.relabelled.length, failed: stats.failed.length });
}

if (require.main === module) main();
module.exports = { rewrite, mushafWords };
