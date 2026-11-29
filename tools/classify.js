// Tags every cluster with the agreed classification (docs/research/
// mutashabihat-sources.md §2.2), computed from the verses themselves:
//   location: intra (one surah) | pair (two surahs) | multi (three or more)
//   types:    kinds of difference between each pair of verses — see TYPES.
//             A cluster can carry several.
// The comparison reads the Quran text (mushaf spelling keys), not the
// explanations. Writes c.location and c.types, and tools/classify-report.json
// with the evidence for every tag. Rules tuned after an independent audit of
// 62 hand-read clusters (2026-11-28).
const fs = require('fs');
const path = require('path');
const store = require('./data-store');
const { wordKey, normName, letters } = require('./quran-text');

const TYPES = {
  taqdim: 'تقديم وتأخير',
  ziyada: 'زيادة ونقص',
  harf: 'إبدال حرف',
  tarif: 'تعريف وتنكير',
  ifrad: 'اختلاف الصيغة (إفراد وجمع ونحوهما)',
  damir: 'الغيبة والخطاب',
  tadhkir: 'تذكير وتأنيث',
  idgham: 'إدغام وفك',
  fasila: 'اختلاف الفاصلة',
  kalima: 'إبدال كلمة',
  siyaq: 'تشابه في المعنى والسياق', // no small verbal difference between the verses
};
const LOCATIONS = { intra: 'داخل السورة', pair: 'بين سورتين', multi: 'بين عدة سور' };

// Comparison key: the mushaf spelling key, with the definite article marked
// as «#» so «ٱلصِّرَٰطَ / صِرَٰطٌ» reads as تعريف وتنكير, not as a stray لام.
// Up to two prefixes may precede it («وَبِٱلزُّبُرِ»).
// Only hamzat al-wasl marks the article in the Uthmani text, so «أَلَمْ» is not «ٱل».
const ck = w => (/^[وفبكل]{0,2}ٱل/.test(letters(w)) ? wordKey(w).replace(/^([وفبكل]{0,2})ل/, '$1#') : wordKey(w));
const base = k => k.replace('#', 'ل'); // article-blind key, for anchoring
const words = html => String(html || '').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(w => wordKey(w));

const sameMultiset = (a, b) => a.length === b.length && [...a].sort().join() === [...b].sort().join();
const PREFIX = /^(?:و|ف|ب|ك|ل)(?=.)/;
const SUFFIX = /(?:هما|كما|هم|كم|هن|كن|نا|ه|ك)$/;
const FUNCTION_WORDS = new Set(['من', 'في', 'لله', 'م', 'ل', 'ن', 'لن', 'ولن', 'لم', 'ولم', 'ثم', 'و', 'ف', 'هو', 'هي', 'لي', 'علي', 'عن', 'لئن', 'ئن']);
const STOP = new Set(['من', 'في', 'لله', 'م', 'ل', 'ن', 'و', 'علي', 'عن', 'لي', 'هو']);

const person = k => (/(?:كم|كما|كن|ك)$/.test(k) ? 2 : /(?:هم|هما|هن|ه)$/.test(k) ? 3 : /نا$/.test(k) ? 1 : 0);

// Kind of difference between two single words (comparison keys).
function wordPair(x, y) {
  if (x.replace('#', '') === y.replace('#', '')) return 'tarif';
  x = base(x); y = base(y);
  // «تَتَوَفَّىٰهُمُ / تَوَفَّىٰهُمُ»: a dropped letter, not إدغام
  if (x.replace(/^تت/, 'ت') === y.replace(/^تت/, 'ت')) return 'harf';
  if (x.replace(PREFIX, '') === y.replace(PREFIX, '') || x.replace(PREFIX, '') === y || x === y.replace(PREFIX, '')) return 'harf';
  // «يَعْمَلُونَ / تَعْمَلُونَ»: a plural verb switching ي/ت is غيبة وخطاب, a singular one تذكير وتأنيث
  if (x.replace(/^ت/, 'ي') === y || y.replace(/^ت/, 'ي') === x) return /(?:ون|ن)$/.test(x) ? 'damir' : 'tadhkir';
  // إدغام وفك first: «إِنَّا / إِنَّنَا»، «تَدْعُونَآ / تَدْعُونَنَآ» must not read as a pronoun
  if (x.replace(/([نم])\1/g, '$1') === y.replace(/([نم])\1/g, '$1')) return 'idgham';
  const particle = FUNCTION_WORDS.has(x) || FUNCTION_WORDS.has(y); // «وَلَن / وَلَا» is no pronoun
  // «قَبْلِكُمْ / قَبْلِهِمْ»، «بِهِمْ / بِكُمْ»: same stem, both with an attached pronoun
  const sx = x.replace(SUFFIX, ''), sy = y.replace(SUFFIX, '');
  if (!particle && sx === sy && sx.length >= 1 && SUFFIX.test(x) && SUFFIX.test(y)) return person(x) !== person(y) ? 'damir' : 'ifrad';
  // «تَحْتِهِمْ / تَحْتِ»: a pronoun added on one side only
  if (!particle && sx === sy && sx.length >= 2) return 'ziyada';
  // «رَبِّ / رَبَّنَا»: wordKey drops the alef of «نا», leaving a bare ن
  if (!particle && x.length >= 2 && y.length >= 2 && (y === x + 'ن' || x === y + 'ن')) return 'damir';
  if (x.length > 3 && y.length > 3 && x.replace(/ت$/, '') === y.replace(/ت$/, '')) return 'tadhkir';
  // إدغام وفك: a doubled ن or م written once («إِنَّا / إِنَّنَا»)، and «يَرْتَدَّ / يَرْتَدِدْ», «يُشَاقِّ / يُشَاقِقِ»
  if (x.replace(/([نم])\1/g, '$1') === y.replace(/([نم])\1/g, '$1')) return 'idgham';
  if (/^(?:يشقق|يشق|يرتد|يرتدد)$/.test(x) && /^(?:يشقق|يشق|يرتد|يرتدد)$/.test(y)) return 'idgham';
  const stem = k => k.replace(/(?:ون|ين|ت)$/, '');
  if (!FUNCTION_WORDS.has(x) && !FUNCTION_WORDS.has(y) && Math.min(x.length, y.length) >= 4
      && stem(x).length >= 3 && stem(x) === stem(y)) return 'ifrad';
  return 'kalima';
}

// Differences between two verses as "hunks": runs of unmatched words lying
// between shared words. Only small hunks (≤ MAX_HUNK words a side) next to a
// shared context are the point of a mutashabih; long ones are simply
// different passages around it.
const MAX_HUNK = 3;
const MIN_SHARED = 2;

// Shared runs (article-blind), found like difflib: the longest common run,
// then recurse on each side. At the top level a run needs ≥ 2 words; inside a
// gap already bounded by a run, one shared content word is enough
// («فَسَوْفَ تَعْلَمُونَ / فَسَوْفَ يَعْلَمُونَ»).
function blocks(a, b, a0 = 0, a1 = a.length, b0 = 0, b1 = b.length, out = [], inner = false) {
  let best = { i: 0, j: 0, n: 0 };
  for (let i = a0; i < a1; i++) for (let j = b0; j < b1; j++) {
    let n = 0;
    while (i + n < a1 && j + n < b1 && base(a[i + n]) === base(b[j + n])) n++;
    if (n > best.n) best = { i, j, n };
  }
  const single = best.n === 1 && inner && !STOP.has(base(a[best.i])) && base(a[best.i]).length >= 3;
  if (best.n < 2 && !single) return out;
  blocks(a, b, a0, best.i, b0, best.j, out, true);
  out.push(best);
  blocks(a, b, best.i + best.n, a1, best.j + best.n, b1, out, true);
  return out;
}

function hunks(a, b) {
  const bl = blocks(a, b);
  const out = [];
  if (!bl.length) return { shared: 0, hunks: out };
  // article differences inside shared runs: «ٱلصِّرَٰطَ ٱلْمُسْتَقِيمَ / صِرَٰطٌ مُّسْتَقِيمٌ»
  // every hunk records where it sits (ai/bi = [from, to)) so it can be checked
  // against the highlighted words
  const h = (ai0, ai1, bi0, bi1, extra = {}) => ({ a: a.slice(ai0, ai1), b: b.slice(bi0, bi1), ai: [ai0, ai1], bi: [bi0, bi1], ...extra });
  for (const x of bl) for (let k = 0; k < x.n; k++) {
    if (a[x.i + k] !== b[x.j + k]) out.push(h(x.i + k, x.i + k + 1, x.j + k, x.j + k + 1));
  }
  const first = bl[0], last = bl[bl.length - 1];
  // before the first run: only the word touching it (different openings are
  // just different passages); after the last run: the whole tail when both
  // are short, so a changed fasila is seen whole
  if (first.i > 0 && first.j > 0) out.push(h(first.i - 1, first.i, first.j - 1, first.j, { edge: 'start', clipped: true }));
  for (let k = 1; k < bl.length; k++) {
    const p = bl[k - 1], q = bl[k];
    out.push(h(p.i + p.n, q.i, p.j + p.n, q.j));
  }
  const ea = last.i + last.n, eb = last.j + last.n;
  if (ea < a.length && eb < b.length) {
    out.push(a.length - ea <= MAX_HUNK && b.length - eb <= MAX_HUNK
      ? h(ea, a.length, eb, b.length, { edge: 'end', atEnd: true })
      : h(ea, ea + 1, eb, eb + 1, { edge: 'end', clipped: true }));
  }
  return { shared: bl.reduce((s, x) => s + x.n, 0), hunks: out };
}

function classifyHunk(h) {
  const { a, b } = h;
  if (!a.length || !b.length) {
    const extra = a.length ? a : b;
    return [extra.length === 1 && /^(?:و|ف|ثم)$/.test(extra[0]) ? 'harf' : 'ziyada'];
  }
  if (a.length === b.length) {
    const kinds = a.map((x, k) => wordPair(x, b[k]));
    const close = kinds.filter(t => t !== 'kalima');
    return close.length ? [...new Set(close)] : ['kalima'];
  }
  return ['kalima'];
}

// the rhyme word itself differs, not just a prefix or an attached pronoun
const rhymeStem = k => base(k).replace(PREFIX, '').replace(/^س/, '').replace(/^[يتن]/, '').replace(SUFFIX, '').replace(/(?:ون|ين)$/, '');

// Which words of a verse are highlighted (or within NEAR words of a highlight).
// A verse with no highlight counts as fully relevant.
const NEAR = 2;
function relevance(html) {
  const marks = [];
  let hl = false;
  for (const part of String(html || '').split(/(<span[^>]*>|<\/span>)/)) {
    if (/^<span/.test(part)) { hl = true; continue; }
    if (part === '</span>') { hl = false; continue; }
    for (const w of part.split(/\s+/)) if (wordKey(w)) marks.push(hl);
  }
  if (!marks.some(Boolean)) return marks.map(() => true);
  return marks.map((_, i) => marks.slice(Math.max(0, i - NEAR), i + NEAR + 1).some(Boolean));
}
const touches = (rel, [from, to]) => (to > from ? rel.slice(from, to).some(Boolean) : rel[from] || rel[from - 1]);

function comparePair(va, vb) {
  const ha = va.html || va.textHtml, hb = vb.html || vb.textHtml;
  const a = words(ha).map(ck);
  const b = words(hb).map(ck);
  if (!a.length || !b.length) return { types: [], why: 'no text' };
  const { shared, hunks: hs } = hunks(a, b);
  if (shared < MIN_SHARED) return { types: [], why: 'no shared wording' };
  const types = new Set(), shown = [];
  const ra = relevance(ha), rb = relevance(hb);
  const cut = /\.\.\.|…/.test(ha) || /\.\.\.|…/.test(hb); // an excerpt: its last word need not end the ayah
  // keep small differences that sit at (or next to) the highlighted words
  const small = hs.filter(h => h.a.length <= MAX_HUNK && h.b.length <= MAX_HUNK
    && (touches(ra, h.ai) || touches(rb, h.bi)));
  if (cut) small.forEach(h => { h.atEnd = false; });
  // the same words in two different places = تقديم وتأخير (even with another change beside them)
  const moved = new Set();
  small.forEach((h, x) => small.forEach((g, y) => {
    if (x >= y) return;
    if ((h.a.length && sameMultiset(h.a, g.b)) || (h.b.length && sameMultiset(h.b, g.a))) {
      moved.add(x); moved.add(y); types.add('taqdim');
    }
  }));
  small.forEach((h, x) => {
    if (moved.has(x)) return;
    const kinds = classifyHunk(h);
    // a clipped edge word that is simply unrelated only marks where the shared run begins or ends
    if (h.clipped && kinds.length === 1 && kinds[0] === 'kalima') return;
    kinds.forEach(k => types.add(k));
    const la = h.a[h.a.length - 1], lb = h.b[h.b.length - 1];
    if (h.atEnd && la && lb && rhymeStem(la) !== rhymeStem(lb)) types.add('fasila');
    shown.push(h.a.join(' ') + '⟷' + h.b.join(' '));
  });
  return { types: [...types], why: shown.join(' ; ') || (moved.size ? 'order' : 'only long differences') };
}

function main() {
  const data = store.load();
  const report = [];
  const tally = {};
  for (const key in data) for (const c of data[key].clusters) {
    const vs = c.verses || [];
    const surahs = new Set(vs.map(v => normName(v.surahName || v.surah)));
    c.location = surahs.size <= 1 ? 'intra' : surahs.size === 2 ? 'pair' : 'multi';
    const types = new Set(), evidence = [];
    for (let i = 0; i < vs.length; i++) for (let j = i + 1; j < vs.length; j++) {
      const r = comparePair(vs[i], vs[j]);
      r.types.forEach(t => types.add(t));
      evidence.push(`${i}-${j}: ${r.types.join(',') || '—'} | ${r.why}`);
    }
    if (!types.size) types.add('siyaq');
    c.types = Object.keys(TYPES).filter(t => types.has(t));
    c.types.forEach(t => { tally[t] = (tally[t] || 0) + 1; });
    report.push({ id: c.id, location: c.location, types: c.types, evidence });
  }
  store.save(data);
  fs.writeFileSync(path.join(__dirname, 'classify-report.json'), JSON.stringify(report, null, 1));
  console.log(tally);
}

if (require.main === module) main();
module.exports = { TYPES, LOCATIONS, comparePair };
