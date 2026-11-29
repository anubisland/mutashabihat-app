// From tools/quotes-report.json, proposes replacing a misquoted Quranic
// passage with the exact mushaf words — only under strict conditions:
//   - not in dabit/rhyme (those are verse mnemonics, not quotes)
//   - the quote has ≥3 words and differs from the mushaf in at most 1 word
//     (2 for quotes of 6+ words), each differing word looking like a typo of
//     the mushaf word rather than a different word
//   - the mushaf passage lies in a surah this cluster actually cites
// Writes tools/quote-fixes.json for review; apply-quote-fixes.js applies it.
const fs = require('fs');
const path = require('path');
const { Q, wordKey, normName, surahByName } = require('./quran-text');

const report = JSON.parse(fs.readFileSync(path.join(__dirname, 'quotes-report.json'), 'utf8'));
const src = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const a = src.indexOf('const surahsData = ') + 19;
const data = JSON.parse(src.slice(a, src.indexOf('\n};', a) + 2));
const clusters = new Map(Object.values(data).flatMap(s => s.clusters).map(c => [c.id, c]));

function similarity(x, y) {
  const d = Array.from({ length: x.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= y.length; j++) d[0][j] = j;
  for (let i = 1; i <= x.length; i++) for (let j = 1; j <= y.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
  return 1 - d[x.length][y.length] / Math.max(x.length, y.length, 1);
}

const citedSurahs = c => new Set((c.verses || []).map(v => surahByName[normName(v.surahName || v.surah)]));

const fixes = [], rejected = [];
for (const n of report.near) {
  const c = clusters.get(n.id);
  const q = n.quote.split(/\s+/).filter(w => wordKey(w));
  const m = n.mushaf.split(/\s+/);
  const why = [];
  if (/^(dabit|rhyme)/.test(n.field)) why.push('mnemonic field');
  if (q.length < 3 || q.length !== m.length) why.push('length');
  const diffs = q.map((w, i) => [w, m[i]]).filter(([w, mw]) => wordKey(w).replace(/ي/g, '') !== wordKey(mw).replace(/ي/g, ''));
  if (diffs.length > (q.length >= 6 ? 2 : 1)) why.push('too many diffs');
  if (diffs.some(([w, mw]) => similarity(wordKey(w), wordKey(mw)) < 0.5)) why.push('different word');
  if (!citedSurahs(c).has(+n.ref.split(':')[0])) why.push('surah not cited');
  (why.length ? rejected : fixes).push({ ...n, diffs, why });
}

fs.writeFileSync(path.join(__dirname, 'quote-fixes.json'), JSON.stringify({ fixes, rejected }, null, 1));
console.log({ proposed: fixes.length, rejected: rejected.length });
