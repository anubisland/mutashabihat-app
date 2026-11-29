// Owner decision (2026-11-28): a mnemonic (dabit / rhyme) that quotes the
// Quran inexactly is replaced by a short prose dabit whose quotes are exact.
// The quotes are taken from the highlighted words of the cluster's own
// verses — and verse text is generated from the mushaf — so the new dabit
// cannot misquote.
const fs = require('fs');
const path = require('path');
const { quotesIn, keysOf, occurs } = require('./check-quotes');

const HTML = path.join(__dirname, '..', 'index.html');
const START = 'const surahsData = ';

const exact = text => quotesIn(text).every(q => {
  const segs = q.split(/\.\.\.|…/).map(keysOf).filter(s => s.length);
  return !segs.length || occurs(segs);
});

const spans = html => [...String(html || '').matchAll(/<span[^>]*>(.*?)<\/span>/g)].map(m => m[1].trim()).filter(Boolean);

// When the highlight is only a word or two («فَمَا», «بِهَٰدِى») it means
// nothing on its own: widen each highlighted run by two words either side.
const CONTEXT = 2;
function widened(html) {
  const toks = String(html || '').split(/(<span[^>]*>|<\/span>)/);
  const words = []; let hl = false;
  for (const t of toks) {
    if (/^<span/.test(t)) { hl = true; continue; }
    if (t === '</span>') { hl = false; continue; }
    for (const w of t.split(/\s+/).filter(Boolean)) words.push({ w, hl });
  }
  const keep = words.map((x, i) => words.slice(Math.max(0, i - CONTEXT), i + CONTEXT + 1).some(y => y.hl));
  const runs = []; let cur = [];
  words.forEach((x, i) => { if (keep[i] && x.w !== '*') cur.push(x.w); else if (cur.length) { runs.push(cur.join(' ')); cur = []; } });
  if (cur.length) runs.push(cur.join(' '));
  return runs;
}

const surahLabel = v => String(v.surah || v.surahName || '').replace(/^سورة\s*/, '').replace(/^ال عمران$/, 'آل عمران');

function proseDabit(c) {
  const parts = [];
  for (const v of c.verses || []) {
    let words = spans(v.html || v.textHtml);
    // one-word fragments («وَهُوَ») add noise when a longer phrase exists
    const multi = w => w.split(/\s+/).length > 1;
    if (words.some(multi)) words = words.filter(multi);
    if (!words.length) continue;
    if (words.join(' ').split(/\s+/).length < 4) words = widened(v.html || v.textHtml);
    const surah = surahLabel(v);
    parts.push(`${surah} [${v.ayah}]: «${words.join(' … ')}»`);
  }
  return parts.join(' • ');
}

function main() {
  const src = fs.readFileSync(HTML, 'utf8');
  const a = src.indexOf(START) + START.length;
  const b = src.indexOf('\n};', a) + 2;
  const data = JSON.parse(src.slice(a, b));
  const log = [];
  for (const key in data) for (const c of data[key].clusters) {
    const badDabit = c.dabit && !exact(c.dabit);
    const badRhyme = c.rhyme && !exact(c.rhyme);
    if (!badDabit && !badRhyme) continue;
    const prose = proseDabit(c);
    if (!prose) { log.push({ id: c.id, skipped: 'no highlighted words' }); continue; }
    const before = { dabit: c.dabit, rhyme: c.rhyme };
    // The card shows rhyme before dabit, so the old line is cleared and the
    // exact prose dabit is what the learner sees.
    c.dabit = prose;
    c.rhyme = '';
    log.push({ id: c.id, before, after: { dabit: c.dabit, rhyme: c.rhyme } });
  }
  fs.writeFileSync(HTML, src.slice(0, a) + JSON.stringify(data, null, 4).replace(/\n/g, '\r\n') + src.slice(b));
  fs.writeFileSync(path.join(__dirname, 'mnemonics-report.json'), JSON.stringify(log, null, 1));
  console.log({ rebuilt: log.filter(l => l.after).length, skipped: log.filter(l => l.skipped).length });
}

main();
