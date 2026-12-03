// Two books available as al-Shamela page dumps (tools/books/cache/pages/<surah>_<book>.json,
// arrays of { vol, page, text }, copied from the main checkout where another session fetched
// them; numbering matches the printed edition):
//   «ملاك التأويل» لابن الزبير الغرناطي (ت 708هـ)، دار الكتب العلمية — الشاملة 1419
//     sections «الآية الأولى / الثانية والعشرون …:», quotes in "…"
//   «فتح الرحمن بكشف ما يلتبس في القرآن» لزكريا الأنصاري (ت 926هـ)، ت الصابوني — الشاملة 9086
//     numbered «١ - قوله تعالى: (…)», quotes in (…), question «فإن قلت» then answer «قلتُ»
// Only a surah's own dump is used, so the section's surah is known. A section's places are
// the quotes before its answer, each placed in the surah named before it (lib.placeQuotes).
const fs = require('fs');
const path = require('path');
const { CACHE, placeQuotes, surahId } = require('./lib');

const DUMPS = { baqarah: 2, aal_imran: 3, nisa: 4, maidah: 5, anam: 6, araf: 7 };
const BOOK = {
  ibnzubayr: {
    file: key => (key === 'baqarah' ? 'ibn_zubayr_baqarah' : `${key}_ibn_zubayr`),
    start: /غ\s*-\s*قوله سبحانه|الآية (?:الموفية |ال)\S+(?: \S+)?(?: من (?:سورة )?\S+)?[ \t]*(?::|\n)/g,
    answer: /والجواب|فالجواب|الجواب\s*:/,
    quote: /"([^"]{3,300})"/g,
  },
  zakariya: {
    file: key => (key === 'baqarah' ? 'zakariya_baqarah' : `${key}_zakariya`),
    start: /(?:^|\n)[٠-٩0-9]+\s*-\s*/g,
    answer: /(?<!إن |فإن )قلتُ?\s*:/,
    quote: /\(([^()]{3,300})\)/g,
  },
};

function load(key, book) {
  const file = path.join(CACHE, 'pages', BOOK[book].file(key) + '.json');
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
}

// The dump as one string, and the printed page of any offset in it.
function joinPages(pages) {
  let text = '';
  const marks = [];
  for (const p of pages) {
    marks.push({ at: text.length, page: { vol: +p.vol || 1, page: +p.page } });
    text += p.text + '\n';
  }
  return { text, pageAt: off => marks.filter(m => m.at <= off).pop().page };
}

function parsePages(book) {
  const spec = BOOK[book];
  const entries = [], issues = [];
  for (const [key, surah] of Object.entries(DUMPS)) {
    const pages = load(key, book);
    if (!pages) continue;
    const { text, pageAt } = joinPages(pages);
    const starts = [...text.matchAll(spec.start)].map(m => m.index);
    starts.forEach((s, j) => {
      const body = text.slice(s, starts[j + 1] ?? text.length).replace(/\s+/g, ' ').trim();
      const cut = body.search(spec.answer);
      const statement = cut > 0 ? body.slice(0, cut) : body.slice(0, 500);
      const places = placeQuotes(statement, surah, new RegExp(spec.quote.source, 'g'), 2);
      // Zakariya also quotes single words in "…" («وفي آل عمران "معدودات"»); surah names
      // in quotes («وفي " طه "») are not ayah text, so they are blanked first.
      if (book === 'zakariya') {
        const words = statement.replace(/"\s*([^"]{1,20}?)\s*"/g, (m, q) => (surahId(q) ? ` ${q} ` : m));
        for (const p of placeQuotes(words, surah, /"([^"]{2,80})"/g, 1)) {
          if (!places.some(o => o[0] === p[0] && o[1] === p[1])) places.push(p);
        }
      }
      if (!places.length) return issues.push({ kind: 'unplaced', surah, text: body.slice(0, 120) });
      const own = places.find(p => p[0] === surah) || places[0];
      entries.push({ book, primary: own, related: places.filter(p => p !== own), rule: 'quote_match',
        text: body, page: pageAt(s) });
    });
  }
  return { entries, issues };
}

module.exports = { parsePages };

if (require.main === module) {
  for (const b of Object.keys(BOOK)) {
    const { entries, issues } = parsePages(b);
    const by = {};
    for (const e of entries) by[e.primary[0]] = (by[e.primary[0]] || 0) + 1;
    console.log(b, 'entries', entries.length, 'comparisons (2+ places)', entries.filter(e => e.related.length).length,
      'issues', issues.length, JSON.stringify(by));
  }
}
