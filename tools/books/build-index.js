// Builds data/books/index.json: every mutashabih passage from the source books, placed on
// mushaf ayahs, with the book's page. One entry = one numbered issue (al-Kirmani), one
// «مسألة» (Ibn Jama'a), one section (al-Iskafi), one line or counted group (al-Kisa'i) or
// one key-word group (al-Sakhawi). Texts are verbatim; nothing is paraphrased.
//
// al-Kirmani and Ibn Jama'a come from data/books/kirmani-ibnjamaa.json, the placement
// already reviewed for the Noor app (Noor- repo, commit 5c8cdf0, scripts/sources/
// build_mutashabihat.py). Their page numbers are looked up here in the OpenITI text.
//
// Usage: node tools/books/build-index.js
const fs = require('fs');
const path = require('path');
const { loadBook, placeQuotes, quoteIn, closestAyah, findQuote } = require('./lib');
const { parseKisai } = require('./parse-kisai');
const { parseIskafi } = require('./parse-iskafi');
const { parseSakhawi } = require('./parse-sakhawi');
const { parsePages } = require('./parse-pages');
const { verifyPlaces } = require('./verify-places');

const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(ROOT, 'data', 'books', 'index.json');

const BOOKS = {
  kirmani: { title: 'البرهان في توجيه متشابه القرآن (أسرار التكرار)', author: 'الكرماني', died: 505, kind: 'توجيه',
    edition: 'تحقيق عبد القادر أحمد عطا، دار الفضيلة', shamela: 3580, file: 'kirmani.txt' },
  ibnjamaa: { title: 'كشف المعاني في المتشابه من المثاني', author: 'ابن جماعة', died: 733, kind: 'توجيه',
    edition: 'تحقيق د. عبد الجواد خلف، دار الوفاء', shamela: 1403, file: 'jamaa.txt' },
  iskafi: { title: 'درة التنزيل وغرة التأويل', author: 'الخطيب الإسكافي', died: 420, kind: 'توجيه',
    edition: 'تحقيق د. محمد مصطفى آيدين، جامعة أم القرى', shamela: 1340, file: 'iskafi.txt',
    caution: 'نُسب إلى الاعتزال؛ يُراجع ما يمسّ العقيدة' },
  ibnzubayr: { title: 'ملاك التأويل القاطع بذوي الإلحاد والتعطيل', author: 'ابن الزبير الغرناطي', died: 708, kind: 'توجيه',
    edition: 'دار الكتب العلمية، بيروت', shamela: 1419, file: 'ibnzubayr.json (fetch-shamela.js)' },
  zakariya: { title: 'فتح الرحمن بكشف ما يلتبس في القرآن', author: 'زكريا الأنصاري', died: 926, kind: 'توجيه',
    edition: 'تحقيق محمد علي الصابوني، دار القرآن الكريم', shamela: 9086, file: 'zakariya.txt' },
  kisai: { title: 'متشابه القرآن', author: 'الكسائي', died: 189, kind: 'ضبط',
    edition: 'تحقيق د. محمد محمد داود', shamela: 29986, file: 'kisai.txt' },
  sakhawi: { title: 'هداية المرتاب وغاية الحفاظ والطلاب', author: 'السخاوي', died: 643, kind: 'ضبط (منظومة)',
    edition: 'دار الغوثاني', shamela: 9831, file: 'sakhawi.txt' },
};

// Rules a human need not re-check: the book's/editor's own ayah number, or an exact quote.
const DIRECT = new Set(['noor_reviewed', 'book_ayah_number', 'editor_reference', 'counted_group', 'owner_fix']);

const plain = s => s.replace(/[ً-ْٰـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي')
  .replace(/[^ء-ي]+/g, ' ').trim();

// Page of a Noor passage: find its opening words in the normalised OpenITI text.
function pageFinder(file) {
  const { body, pageAt } = loadBook(file);
  const norm = [], map = [];
  for (let i = 0; i < body.length; i++) {
    const c = plain(body[i]);
    if (c === '' && norm.length && norm[norm.length - 1] === ' ') continue;
    norm.push(c === '' ? ' ' : c); map.push(i);
  }
  const text = norm.join('');
  return passage => {
    const words = plain(passage).split(' ');
    for (const n of [8, 6, 4]) {
      const at = text.indexOf(words.slice(0, n).join(' '));
      if (at >= 0 && n <= words.length) return pageAt(map[at]);
    }
    return null;
  };
}

// The passage's first quote must occur in its ayah; when it does not, the passage is placed
// again by its quotes. Entries Noor left without a compared ayah («وفي الأعراف ﴿فأرسلنا﴾»)
// get them by quote search. Both outcomes are marked for review.
const QUOTES = /[﴿(]([^﴾()]{2,200})[﴾)]/g;
function checkNoorPlace(text, primary, related) {
  let rule = 'noor_reviewed';
  const first = (text.match(/[﴿(]([^﴾()]{2,200})[﴾)]/) || [])[1];
  if (first && first.trim().split(/\s+/).length >= 2 && !quoteIn(first, ...primary)) {
    // the book files the passage under this surah, so its ayah must stay in this surah
    const again = placeQuotes(text, primary[0], new RegExp(QUOTES.source, 'g'), 2);
    const own = again.find(p => p[0] === primary[0] && quoteIn(first, ...p)) || closestAyah(first, primary[0]);
    if (own) {
      const same = (a, b) => a[0] === b[0] && a[1] === b[1];
      related = [...again.filter(p => !same(p, own)), ...related.filter(r => !again.some(a => same(a, r)))];
      primary = own;
      rule = 'noor_replaced_by_quote';
    } else rule = 'noor_quote_mismatch';
  }
  if (!related.length) {
    const extra = placeQuotes(text, primary[0], new RegExp(QUOTES.source, 'g'), 2)
      .filter(p => !(p[0] === primary[0] && p[1] === primary[1]));
    if (extra.length) { related = extra; rule += '+related_by_quote'; }
  }
  return { primary, related, rule };
}

function noorEntries() {
  const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'books', 'kirmani-ibnjamaa.json'), 'utf8'));
  const finders = { kirmani: pageFinder('kirmani.txt'), ibnjamaa: pageFinder('jamaa.txt') };
  const out = [];
  for (const s in data) for (const card of data[s]) for (const src of card.sources) {
    out.push({ book: src.book, ...checkNoorPlace(src.text, [+s, card.ayah], card.related),
      text: src.text, page: finders[src.book](src.text) });
  }
  return out;
}

// A note on a repeated phrase («مكرر عشر مرات», «أعاده ثلاث مرات», «في تكراره») is filed
// under one ayah; its places are every ayah of that surah holding the quoted phrase.
const REPEAT = /كرر|تكرار|تكرر|مكرر|أعاده|أعادها|إعادة/; // «خمس مرات» also counts addresses, not phrases
const NOT_REPEAT = /ليس بتكرار|ليس تكرار|لا تكرار|ليس هذا بتكرار/;
function addRepeats(e) {
  if (e.related.length || !REPEAT.test(e.text) || NOT_REPEAT.test(e.text)) return e;
  const q = (e.text.match(/[﴿("]([^﴾()"]{4,120})[﴾)"]/) || [])[1];
  if (!q || q.trim().split(/\s+/).length < 2) return e;
  const hits = findQuote(q, e.primary[0], 40);
  if (hits.length < 2 || hits.length > 40 || !hits.some(h => h[1] === e.primary[1])) return e;
  return { ...e, related: hits.filter(h => h[1] !== e.primary[1]), rule: e.rule + '+repeats' };
}

// Reviewed corrections (tools/books/place-fixes.json): an entry, found by book and the start
// of its text, gets the places a person read off the passage. A fix that matches no entry, or
// more than one, stops the build, so a correction is never silently lost.
function applyPlaceFixes(entries) {
  const fixes = JSON.parse(fs.readFileSync(path.join(__dirname, 'place-fixes.json'), 'utf8'));
  const start = s => s.replace(/[ً-ْٰـ]/g, '').replace(/\s+/g, ' ').trim();
  for (const f of fixes) {
    const hits = entries.filter(e => e.book === f.book && start(e.text).startsWith(start(f.starts)));
    if (hits.length !== 1) throw new Error(`place fix for ${f.book} «${f.starts}» matched ${hits.length} entries`);
    const [e] = hits;
    if (f.hide) e.hidden = f.reason; // the owner's decision: left out of the index and the app
    if (f.places) { e.primary = f.places[0]; e.related = f.places.slice(1); } // else «confirm»: places as found
    e.rule = 'owner_fix';
    e.fixReason = f.reason;
  }
}

function main() {
  const PARSED = ['kisai', 'iskafi', 'sakhawi', 'ibnzubayr', 'zakariya'];
  const parsed = [parseKisai(), parseIskafi(), parseSakhawi(), parsePages('ibnzubayr'), parsePages('zakariya')];
  const all = [...noorEntries(), ...parsed.flatMap(p => p.entries)].map(addRepeats);
  applyPlaceFixes(all);
  const hidden = all.filter(e => e.hidden).map(e => ({ kind: 'owner_hidden', book: e.book, reason: e.hidden, text: e.text.slice(0, 120) }));
  all.splice(0, all.length, ...all.filter(e => !e.hidden));
  const counters = {};
  const entries = all.map(e => {
    counters[e.book] = (counters[e.book] || 0) + 1;
    // found by searching for wording: confirmed when the passage quotes its own main ayah
    if (!DIRECT.has(e.rule.replace('+repeats', ''))) e = verifyPlaces(e);
    const direct = DIRECT.has(e.rule.replace(/\+repeats|\+main_quoted/g, '')) || e.rule.includes('+main_quoted');
    return { id: `${e.book}-${counters[e.book]}`, book: e.book, places: [e.primary, ...e.related],
      text: e.text, page: e.page, rule: e.rule, review: !direct, ...(e.key ? { key: e.key } : {}) };
  });
  const issues = [...hidden, ...parsed.flatMap((p, i) => p.issues.map(x => ({ book: PARSED[i], ...x })))];
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify({ books: BOOKS, entries, issues }, null, 0));
  const by = b => entries.filter(e => e.book === b);
  for (const b in BOOKS) console.log(b.padEnd(9), 'entries', String(by(b).length).padStart(4),
    ' to review', String(by(b).filter(e => e.review).length).padStart(4), ' no page', by(b).filter(e => !e.page).length);
  console.log('unplaced (in issues):', issues.length, ' wrote', path.relative(ROOT, OUT));
}

main();
