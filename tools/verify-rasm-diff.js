// Independent check of fix-rasm.js output against a previous index.html:
// every changed verse field must keep the same consonants and the same
// و/ف/ب/ك word prefixes, and no non-verse field may change.
// Usage: node tools/verify-rasm-diff.js <old-index.html>
const fs = require('fs');
const { letters } = require('./quran-text');

const load = f => {
  const h = fs.readFileSync(f, 'utf8');
  const a = h.indexOf('const surahsData = ') + 19;
  return JSON.parse(h.slice(a, h.indexOf('\n};', a) + 2));
};
const plain = s => s.replace(/<[^>]+>/g, ' ');
const cons = s => letters(plain(s).replace(/\u06E7/g, 'ي')).replace(/[اٱأإآءؤئىيوةه]/g, '').replace(/ل+/g, 'ل');
const prefixes = s => plain(s).split(/\s+/).map(w => letters(w)[0]).filter(c => c && 'وفبك'.includes(c)).join('');

const O = load(process.argv[2]), N = load('index.html');
const res = { verseFields: 0, labels: 0, otherFields: [], bad: [] };
(function walk(a, b, p) {
  if (a && typeof a === 'object') { for (const k in a) walk(a[k], b && b[k], `${p}.${k}`); return; }
  if (a === b) return;
  if (p.endsWith('.ayah')) { res.labels++; return; }
  if (!/\.(html|textHtml|text|tokens\.\d+)$/.test(p)) { res.otherFields.push(p); return; }
  res.verseFields++;
  if (cons(a) !== cons(b) || prefixes(a) !== prefixes(b)) res.bad.push(`${p}\n  - ${plain(a)}\n  + ${plain(b)}`);
})(O, N, '');
console.log({ verseFields: res.verseFields, labels: res.labels, otherFields: res.otherFields.length, bad: res.bad.length });
console.log(res.bad.slice(0, 8).join('\n'));
