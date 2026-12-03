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
const { loadBook } = require('./lib');
const { parseKisai } = require('./parse-kisai');
const { parseIskafi } = require('./parse-iskafi');
const { parseSakhawi } = require('./parse-sakhawi');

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
  kisai: { title: 'متشابه القرآن', author: 'الكسائي', died: 189, kind: 'ضبط',
    edition: 'تحقيق د. محمد محمد داود', shamela: 29986, file: 'kisai.txt' },
  sakhawi: { title: 'هداية المرتاب وغاية الحفاظ والطلاب', author: 'السخاوي', died: 643, kind: 'ضبط (منظومة)',
    edition: 'دار الغوثاني', shamela: 9831, file: 'sakhawi.txt' },
};

// Rules a human need not re-check: the book's/editor's own ayah number, or an exact quote.
const DIRECT = new Set(['noor_reviewed', 'book_ayah_number', 'editor_reference', 'counted_group']);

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

function noorEntries() {
  const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'books', 'kirmani-ibnjamaa.json'), 'utf8'));
  const finders = { kirmani: pageFinder('kirmani.txt'), ibnjamaa: pageFinder('jamaa.txt') };
  const out = [];
  for (const s in data) for (const card of data[s]) for (const src of card.sources) {
    out.push({ book: src.book, primary: [+s, card.ayah], related: card.related, rule: 'noor_reviewed',
      text: src.text, page: finders[src.book](src.text) });
  }
  return out;
}

function main() {
  const parsed = [parseKisai(), parseIskafi(), parseSakhawi()];
  const all = [...noorEntries(), ...parsed.flatMap(p => p.entries)];
  const counters = {};
  const entries = all.map(e => {
    counters[e.book] = (counters[e.book] || 0) + 1;
    return { id: `${e.book}-${counters[e.book]}`, book: e.book, places: [e.primary, ...e.related],
      text: e.text, page: e.page, rule: e.rule, review: !DIRECT.has(e.rule), ...(e.key ? { key: e.key } : {}) };
  });
  const issues = parsed.flatMap((p, i) => p.issues.map(x => ({ book: ['kisai', 'iskafi', 'sakhawi'][i], ...x })));
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify({ books: BOOKS, entries, issues }, null, 0));
  const by = b => entries.filter(e => e.book === b);
  for (const b in BOOKS) console.log(b.padEnd(9), 'entries', String(by(b).length).padStart(4),
    ' to review', String(by(b).filter(e => e.review).length).padStart(4), ' no page', by(b).filter(e => !e.page).length);
  console.log('unplaced (in issues):', issues.length, ' wrote', path.relative(ROOT, OUT));
}

main();
