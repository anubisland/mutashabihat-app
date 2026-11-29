// Applies tools/quote-fixes.json (made by propose-quote-fixes.js): each
// misquoted passage in an explanation field is replaced by the exact mushaf
// words. Every proposal was read by hand on 2026-11-28; the ones in REJECT
// are not misquotes and are skipped. A quote that is no longer found in its
// field stops the script.
const fs = require('fs');
const path = require('path');

const HTML = path.join(__dirname, '..', 'index.html');
const START = 'const surahsData = ';
const REJECT = new Set([
  'mumtahanah_09|rule',   // «تُشْرِكُونَ/تَعْمَلُونَ» lists two readings on purpose
  'naziat_16|scale.0.note', // «ضحوة» is a gloss, not a quote
  'yusuf_10|tadabbur.0',   // «لم يقل (أن يلقوه)»: the non-Quranic wording is the point
]);

function getField(c, field) {
  return field.split('.').reduce((o, k) => (o == null ? o : o[k]), c);
}
function setField(c, field, value) {
  const ks = field.split('.');
  const last = ks.pop();
  ks.reduce((o, k) => o[k], c)[last] = value;
}
// tadabbur.N may be a plain string or { h, d }
function target(c, field) {
  const v = getField(c, field);
  return v && typeof v === 'object' && 'd' in v ? `${field}.d` : field;
}

function main() {
  const { fixes } = JSON.parse(fs.readFileSync(path.join(__dirname, 'quote-fixes.json'), 'utf8'));
  const src = fs.readFileSync(HTML, 'utf8');
  const a = src.indexOf(START) + START.length;
  const b = src.indexOf('\n};', a) + 2;
  const data = JSON.parse(src.slice(a, b));
  const clusters = new Map(Object.values(data).flatMap(s => s.clusters).map(c => [c.id, c]));
  let applied = 0;
  for (const f of fixes) {
    if (REJECT.has(`${f.id}|${f.field}`)) continue;
    const c = clusters.get(f.id);
    const field = target(c, f.field.replace(/^tadabbur\.(\d+)$/, 'tadabbur.$1'));
    const text = field === 'tadabbur.0' && typeof c.tadabbur === 'string' ? c.tadabbur : getField(c, field);
    if (typeof text === 'string' && !text.includes(f.quote) && text.includes(f.mushaf)) continue; // already corrected upstream
    if (typeof text !== 'string' || !text.includes(f.quote)) throw new Error(`${f.id}.${f.field}: quote not found`);
    const out = text.replace(f.quote, f.mushaf);
    if (field === 'tadabbur.0' && typeof c.tadabbur === 'string') c.tadabbur = out; else setField(c, field, out);
    applied++;
    // a corrected quiz answer must stay identical to its entry in options
    if (f.field === 'quiz.correctOption' && Array.isArray(c.quiz.options) && Number.isInteger(c.quiz.correctIndex))
      c.quiz.options[c.quiz.correctIndex] = c.quiz.correctOption;
  }
  fs.writeFileSync(HTML, src.slice(0, a) + JSON.stringify(data, null, 4).replace(/\n/g, '\r\n') + src.slice(b));
  console.log(`applied ${applied} quote fixes`);
}

main();
