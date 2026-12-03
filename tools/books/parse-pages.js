// Two more tawjih books, whole, split by surah heading then by section:
//   «ملاك التأويل» لابن الزبير الغرناطي (ت 708هـ)، دار الكتب العلمية — الشاملة 1419
//     cache/ibnzubayr.json (tools/books/fetch-shamela.js 1419 ibnzubayr): pages { vol, page, text }
//     headings «[سورة البقرة]», sections «الآية الأولى / الثانية والعشرون …:», quotes in "…"
//   «فتح الرحمن بكشف ما يلتبس في القرآن» لزكريا الأنصاري (ت 926هـ)، ت الصابوني — الشاملة 9086
//     cache/zakariya.txt (OpenITI): headings «### | سورة البقرة», sections «### | 12 -»,
//     quotes in (…) and single words in "…", question «فإن قلت» then answer «قلتُ»
// A section's places are the quotes before its answer, each placed in the surah named
// before it (lib.placeQuotes), else the section's own surah.
const fs = require('fs');
const path = require('path');
const { CACHE, loadBook, tidy, placeQuotes, surahId } = require('./lib');
const { refsIn } = require('./parse-iskafi');

const BOOK = {
  ibnzubayr: {
    load: ibnZubayrText,
    heading: /\[سورة ([^\]\n]+)\]/g, // the editor's bracketed headings only
    // «الآية الأولى منها …» at a line start (or after a full stop: the Baqara pages run
    // sections together); «الآية التي…» is a reference inside a section, not a start
    start: /(?:^|\n|\.\s)\s*(?:غ\s*-\s*قوله سبحانه|الآية (?:الموفية |ال)(?!تي\s|ذي\s)\S+(?: \S+)?(?: (?:منها|من (?:سورة )?\S+))?\s*:?)/g,
    answer: /للسائل أن|والجواب|فالجواب|الجواب\s*:/,
    quote: /"([^"]{3,300})"|\(([^()]{3,300})\)/g,
  },
  zakariya: {
    load: () => { const b = loadBook('zakariya.txt'); return { text: b.body, pageAt: b.pageAt }; },
    heading: /^###\s*\|\s*سورة\s+([^\n]+)$/gm,
    start: /^###\s*\|\s*\d+\s*-\s*$/gm,
    answer: /(?<!إن |فإن )قلتُ?\s*:/,
    quote: /\(([^()]{3,300})\)/g,
  },
};

// Shamela pages joined; pageAt(offset) gives the printed page.
function ibnZubayrText() {
  const pages = JSON.parse(fs.readFileSync(path.join(CACHE, 'ibnzubayr.json'), 'utf8'));
  let text = '';
  const marks = [];
  for (const p of pages) { marks.push({ at: text.length, page: { vol: p.vol, page: p.page } }); text += p.text + '\n'; }
  return { text, pageAt: off => marks.filter(m => m.at <= off).pop().page };
}

const arabicDigits = s => s.replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));

// A heading's surah: «يوسف (عليه السلام)», «بني إسرائيل (الإسراء)», «المزمل والمدثر» (the
// first), «ألم نشرح لك صدرك», «قل أعوذ برب الناس», «التساؤل» (النبأ).
const HEADING_ALIASES = { 'التساؤل': 78, 'عم يتساءلون': 78, 'قل أعوذ برب الناس': 114, 'ألم نشرح لك صدرك': 94 };
function headingSurah(raw) {
  const name = raw.replace(/عليهم?ا? السلام/g, '').trim();
  const inner = (name.match(/\(([^)]+)\)/) || [])[1];
  const outer = name.replace(/\([^)]*\)/g, '').trim();
  return HEADING_ALIASES[outer] || surahId(outer) || (inner && surahId(inner)) || surahId(outer.split(/\s+و/)[0]) || null;
}

// [{ surah, from, to }] in order; a heading that names no surah is skipped.
function surahBlocks(text, re) {
  const heads = [...text.matchAll(re)]
    .map(m => ({ at: m.index, end: m.index + m[0].length, s: headingSurah(m[1] || m[2] || '') }))
    .filter(h => h.s);
  // The real headings are the longest run of increasing surahs; a stray «[سورة هود]» cited
  // inside the Araf part must not hide the Anfal to Yunus headings that follow it.
  const len = heads.map(() => 1), prev = heads.map(() => -1);
  for (let i = 0; i < heads.length; i++) for (let j = 0; j < i; j++) {
    if (heads[j].s < heads[i].s && len[j] + 1 > len[i]) { len[i] = len[j] + 1; prev[i] = j; }
  }
  const out = [];
  for (let i = len.indexOf(Math.max(0, ...len)); i >= 0; i = prev[i]) out.unshift(heads[i]);
  return out.map((h, i) => ({ surah: h.s, from: h.end, to: i + 1 < out.length ? out[i + 1].at : text.length }));
}

function parsePages(book) {
  const spec = BOOK[book];
  const entries = [], issues = [];
  let src;
  try { src = spec.load(); } catch (e) { return { entries, issues: [{ kind: 'missing_cache', text: e.message }] }; }
  for (const { surah, from, to } of surahBlocks(src.text, spec.heading)) {
    const block = src.text.slice(from, to);
    // a start may begin with the full stop ending the previous section (and page): skip it
    const starts = [...block.matchAll(spec.start)].map(m => m.index + m[0].search(/[^.\s]/));
    starts.forEach((s, j) => {
      const body = tidy(block.slice(s, starts[j + 1] ?? block.length)).replace(/^\d+\s*-\s*/, '');
      const cut = body.search(spec.answer);
      const statement = cut > 0 ? body.slice(0, cut) : body.slice(0, 500);
      // the editor's references «(هود: ١٠)» when present, else the quotes
      const refs = book === 'ibnzubayr' ? refsIn(arabicDigits(statement), surah) : [];
      const places = refs.length ? refs
        : placeQuotes(statement.replace(/\(\s*[^()]{2,20}:\s*[\d٠-٩]+\s*\)/g, ' '), surah, new RegExp(spec.quote.source, 'g'), 2);
      // Zakariya also quotes single words in "…" («وفي آل عمران "معدودات"»); surah names
      // in quotes («وفي " طه "») are not ayah text, so they are blanked first.
      if (book === 'zakariya') {
        const words = statement.replace(/"\s*([^"]{1,20}?)\s*"/g, (m, q) => (surahId(q) ? ` ${q} ` : m));
        for (const p of placeQuotes(words, surah, /"([^"]{2,80})"/g, 1)) {
          if (!places.some(o => o[0] === p[0] && o[1] === p[1])) places.push(p);
        }
      }
      if (!places.length) return issues.push({ kind: 'unplaced', surah, text: body.slice(0, 120) });
      // the section is about an ayah of its own surah; without one, its place is unknown
      const own = places.find(p => p[0] === surah);
      if (!own) return issues.push({ kind: 'no_ayah_in_own_surah', surah, text: body.slice(0, 120) });
      entries.push({ book, primary: own, related: places.filter(p => p !== own), rule: refs.length ? 'editor_reference' : 'quote_match',
        text: body, page: src.pageAt(from + s) });
    });
  }
  return { entries, issues };
}

module.exports = { parsePages };

if (require.main === module) {
  for (const b of Object.keys(BOOK)) {
    const { entries, issues } = parsePages(b);
    const surahs = new Set(entries.map(e => e.primary[0]));
    console.log(b, 'entries', entries.length, 'comparisons', entries.filter(e => e.related.length).length,
      'surahs', surahs.size, 'issues', issues.length, issues[0] && issues[0].kind === 'missing_cache' ? '(cache missing)' : '');
  }
}
