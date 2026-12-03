// «هداية المرتاب وغاية الحفاظ والطلاب» للسخاوي (ت 643هـ)، الشاملة 9831 (دار الغوثاني).
// A rajaz poem for dabt, ordered by the key word under the letters of the alphabet
// («باب الألف» > «أنزلنا» > numbered lines). Each key-word group is one entry: its lines
// verbatim, and the places its quotes «(…)» point to. A quote is placed only when it occurs
// in exactly one ayah of a surah named in the same line (else the surah named last in
// the group). Unplaced quotes stay in the verse text; they are counted for review.
const { loadBook, tidy, surahsNamedIn, findQuote } = require('./lib');

function parseSakhawi() {
  const { body, pageAt } = loadBook('sakhawi.txt');
  const entries = [], issues = [];
  const start = body.search(/باب الألف/);
  // key-word headings are «### | word»; line numbers are «### | 26 -»
  const heads = [...body.matchAll(/^###[ \t]*\|[ \t]*([^\n]+)$/gm)]
    .filter(h => h.index > start && !/^\d+\s*-?\s*$/.test(h[1].trim()) && !/^باب/.test(h[1].trim()));
  let letter = '';
  heads.forEach((h, i) => {
    const end = i + 1 < heads.length ? heads[i + 1].index : body.length;
    const raw = body.slice(h.index + h[0].length, end);
    const back = body.slice(0, h.index).match(/باب ([^\n]+)\n(?![\s\S]*باب )/);
    if (back) letter = back[1].trim();
    const lines = [...raw.matchAll(/^#\s+([^\n]+)$/gm)].map(m => tidy(m[1])).filter(l => l.includes('...'));
    if (!lines.length) return;
    const { places, unplaced } = placeLines(lines);
    const text = lines.join(' ◊ ');
    if (!places.length) return issues.push({ kind: 'unplaced', key: h[1].trim(), text: text.slice(0, 120) });
    entries.push({ book: 'sakhawi', key: tidy(h[1]), letter, primary: places[0], related: places.slice(1),
      rule: unplaced ? 'quote_unique_in_named_surah+partial' : 'quote_unique_in_named_surah', unplaced, text,
      page: pageAt(h.index) });
  });
  return { entries, issues };
}

function placeLines(lines) {
  const places = [];
  let lastSurahs = [], unplaced = 0;
  for (const line of lines) {
    const named = surahsNamedIn(line.replace(/\([^)]*\)/g, ' ')).map(n => n.s);
    const surahs = named.length ? named : lastSurahs;
    if (named.length) lastSurahs = named;
    for (const m of line.matchAll(/\(([^()]{3,80})\)/g)) {
      const q = m[1].replace(/[^ء-ي\s]/g, ' ').trim();
      let hit = null;
      for (const s of surahs) {
        const hits = q.split(/\s+/).length >= 1 ? findQuote(q, s, 2) : [];
        if (hits.length === 1) { hit = hits[0]; break; }
      }
      if (hit && !places.some(p => p[0] === hit[0] && p[1] === hit[1])) places.push(hit);
      else if (!hit) unplaced++;
    }
  }
  return { places, unplaced };
}

module.exports = { parseSakhawi };

if (require.main === module) {
  const { entries, issues } = parseSakhawi();
  console.log('sakhawi entries', entries.length, 'with 2+ places', entries.filter(e => e.related.length).length,
    'partial', entries.filter(e => e.unplaced).length, 'issues', issues.length);
  for (const e of entries.slice(0, 5)) console.log(e.key, JSON.stringify([e.primary, ...e.related]), e.page, e.text.slice(0, 120));
}
