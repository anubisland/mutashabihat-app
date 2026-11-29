// Finds Quranic quotes inside the explanation fields of every cluster
// (title, rule, dabit, alBurhan, scale, quiz, keyPhrase…) and checks each one
// against the whole mushaf. Writes tools/quotes-report.json.
//   found      — the quote's words occur, in order, in the mushaf
//   near       — not found, but one mushaf passage differs by 1–2 words
//   notFound   — no close passage (often not a quote at all: a gloss, a verse
//                of poetry, a grammatical term in brackets)
const fs = require('fs');
const path = require('path');
const { Q, ayah, wordKey } = require('./quran-text');

const HTML = path.join(__dirname, '..', 'index.html');
const START = 'const surahsData = ';
const QUOTE = /«([^»]+)»|﴿([^﴾]+)﴾|\{([^}]+)\}|\(([^()]+)\)/g;
const FIELDS = ['title', 'subtitle', 'rule', 'dabit', 'alBurhan', 'scope'];

// Quote keys are looser than verse keys: ي is dropped too, because Uthmani
// rasm often writes one ya where imla'i has two (ٱلنَّبِيِّۦنَ، يُحْىِ، مَلَإِي۟هِۦ).
// This module only reports; it never rewrites text, so leniency is safe here.
const looseKey = w => wordKey(w).replace(/ي/g, '');
// Strip the editor's own words inside a quote: «بقوله تعالى: …», «… (بالفاء)».
const clean = q => q.replace(/\([^)]*\)/g, ' ').replace(/^[^:«]*(قوله|تعالى|في [^:]{1,15}):/, '');

// Whole mushaf as one key sequence, with the ayah of each word.
const M = [];
for (const s in Q) Q[s].ayahs.forEach((_, i) => {
  for (const w of ayah(+s, i + 1).split(/\s+/)) if (wordKey(w)) M.push({ k: looseKey(w), w, s: +s, n: i + 1 });
});
const firstIndex = new Map();
M.forEach((m, i) => { if (!firstIndex.has(m.k)) firstIndex.set(m.k, []); firstIndex.get(m.k).push(i); });

const keysOf = q => clean(q).replace(/(^|\s)([وف]?[ً-ْ]*يَ?ا)\s+(?=[ء-ي])/g, '$1$2')
  .split(/\s+|\.\.\.|…|\*|۝/).filter(w => wordKey(w)).map(looseKey);

// Citations routinely drop a leading و/ف from the first quoted word
// («مَن كَانَ يُرِيدُ» for «وَمَن كَانَ يُرِيدُ»); that is not a misquote.
const startsAs = (mk, qk) => mk === qk || mk === 'و' + qk || mk === 'ف' + qk;
const startsOf = qk => [qk, 'و' + qk, 'ف' + qk].flatMap(k => firstIndex.get(k) || []).sort((x, y) => x - y);

// A quote with "..." is several segments that must appear in order nearby.
function occurs(segments) {
  const first = segments[0];
  for (const start of startsOf(first[0])) {
    let pos = start, ok = true;
    for (let g = 0; g < segments.length && ok; g++) {
      const seg = segments[g];
      if (g > 0) { // next segment within 60 words
        const cand = startsOf(seg[0]).find(i => i >= pos && i - pos < 60);
        if (cand === undefined) { ok = false; break; }
        pos = cand;
      }
      for (let k = 0; k < seg.length; k++) {
        const mk = M[pos + k] && M[pos + k].k;
        if (!mk || !(k === 0 ? startsAs(mk, seg[k]) : mk === seg[k])) { ok = false; break; }
      }
      pos += seg.length;
    }
    if (ok) return M[start];
  }
  return null;
}

// Best passage with the same length differing in at most 2 words.
function near(keys) {
  if (keys.length < 3) return null;
  let best = null;
  const anchors = new Set();
  keys.forEach((k, off) => (firstIndex.get(k) || []).forEach(i => anchors.add(i - off)));
  for (const s of anchors) {
    if (s < 0 || s + keys.length > M.length) continue;
    let diff = 0;
    for (let k = 0; k < keys.length && diff <= 2; k++) if (M[s + k].k !== keys[k]) diff++;
    if (diff && diff <= 2 && diff <= keys.length / 3 && (!best || diff < best.diff)) best = { diff, s };
  }
  if (!best) return null;
  const words = M.slice(best.s, best.s + keys.length);
  return { diff: best.diff, ref: `${words[0].s}:${words[0].n}`, text: words.map(m => m.w).join(' ') };
}

function quotesIn(text) {
  const out = [];
  for (const m of String(text || '').matchAll(QUOTE)) {
    // «X / Y» and «X + Y» list alternatives: check each part on its own
    for (const part of (m[1] || m[2] || m[3] || m[4]).split(/\s[/+]\s/)) {
      const q = part.trim();
      if (keysOf(q).length >= 2) out.push(q);
    }
  }
  return out;
}

// Wrap a bare phrase as one quote; text that already has quote marks is
// checked quote by quote instead.
const asQuote = t => (/[«﴿{(]/.test(t || '') ? t : `«${t || ''}»`);

function fieldsOf(c) {
  const f = [];
  for (const k of FIELDS) f.push([k, c[k]]);
  (Array.isArray(c.tadabbur) ? c.tadabbur : [c.tadabbur]).forEach((t, i) => f.push([`tadabbur.${i}`, t && t.d ? t.d : t]));
  (c.scale || []).forEach((s, i) => { f.push([`scale.${i}.word`, s.word]); f.push([`scale.${i}.note`, s.note]); });
  (c.verses || []).forEach((v, i) => { f.push([`verses.${i}.keyPhrase`, asQuote(v.keyPhrase)]); f.push([`verses.${i}.contextNote`, v.contextNote]); });
  if (c.quiz) {
    f.push(['quiz.correctOption', asQuote(c.quiz.correctOption)]);
    f.push(['quiz.explanation', c.quiz.explanation]);
    f.push(['quiz.feedbackExplanation', c.quiz.feedbackExplanation]);
    // wrongOption / other options are wrong on purpose — never "fix" them
  }
  return f;
}

function main() {
  const src = fs.readFileSync(HTML, 'utf8');
  const a = src.indexOf(START) + START.length;
  const data = JSON.parse(src.slice(a, src.indexOf('\n};', a) + 2));
  const res = { found: 0, near: [], notFound: [] };
  for (const key in data) for (const c of data[key].clusters) for (const [field, text] of fieldsOf(c)) {
    for (const q of quotesIn(text)) {
      const segs = q.split(/\.\.\.|…/).map(keysOf).filter(s => s.length);
      if (!segs.length) continue;
      if (occurs(segs)) { res.found++; continue; }
      const n = segs.length === 1 ? near(segs[0]) : null;
      (n ? res.near : res.notFound).push({ id: c.id, field, quote: q, ...(n ? { mushaf: n.text, ref: n.ref, diff: n.diff } : {}) });
    }
  }
  fs.writeFileSync(path.join(__dirname, 'quotes-report.json'), JSON.stringify(res, null, 1));
  console.log({ found: res.found, near: res.near.length, notFound: res.notFound.length });
}

if (require.main === module) main();
module.exports = { quotesIn, keysOf, occurs, near, fieldsOf };
