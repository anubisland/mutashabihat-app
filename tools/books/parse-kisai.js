// «متشابه القرآن» للكسائي (ت 189هـ)، تحقيق د. محمد محمد داود (الشاملة 29986).
// Lists, surah by surah, a wording («وفيها: … (ayah)») and how the rest of the Quran
// differs («وسائر القرآن: …»). No explanation, so it is a dabt source.
// Placement: the editor's ayah number after the quote, accepted only when the quote
// occurs in that ayah; otherwise a unique match in the surah. Footnote numbers after
// «وسائر القرآن» are ignored.
const { loadBook, tidy, surahId, surahsNamedIn, quoteIn, findQuote } = require('./lib');

const ENTRY = /(?:\[?فيها\]?|وفيها|وفي قصة[^:]{0,20}|وفيه)\s*:/g;

function parseKisai() {
  const { body, pageAt } = loadBook('kisai.txt');
  const entries = [], issues = [];
  const part2 = body.search(/^###\s*\|\s*باب: ما في القرآن من حرفين/m);
  const heads = [...body.slice(0, part2).matchAll(/^###\s*\|\s*(?:الواحد\s+)?(?:و?من\s+)?سورة\s+([^\n]+)$/gm)];
  heads.forEach((h, i) => {
    const alt = h[1].match(/[[(]([^\])]+)[\])]/);
    const s = (alt && surahId(alt[1])) || surahId(h[1].replace(/[[(].*$|عليه السلام/g, '').trim());
    if (!s) return issues.push({ kind: 'surah_heading', text: h[1] });
    const end = i + 1 < heads.length ? heads[i + 1].index : part2;
    const block = body.slice(h.index + h[0].length, end);
    const starts = [...block.matchAll(ENTRY)];
    starts.forEach((m, j) => {
      const off = h.index + h[0].length + m.index;
      const raw = block.slice(m.index, j + 1 < starts.length ? starts[j + 1].index : block.length);
      const text = tidy(raw);
      const e = placeEntry(s, text);
      if (!e) return issues.push({ kind: 'unplaced', surah: s, text: text.slice(0, 120) });
      entries.push({ book: 'kisai', ...e, text, page: pageAt(off) });
    });
  });
  parseCounted(body.slice(part2), part2, pageAt, entries, issues);
  return { entries, issues };
}

// Part two: «باب: ما في القرآن من حرفين / ثلاثة…». Each group is headed by the shared
// phrase, then its places «أحدهما في البقرة: … (196) والثاني في الأنفال: … (25)».
// An ayah number counts only when the words just before it occur in that ayah of the
// surah named last («فيها / كلاهما» keep the previous surah); footnote marks fail that test.
const COUNT_WORDS = /^(باب|حرفان|ثلاثة|أربعة|خمسة|ستة|سبعة|ثمانية|تسعة|عشرة|أحد عشر|اثنا عشر)/;
function parseCounted(text, base, pageAt, entries, issues) {
  const heads = [...text.matchAll(/^###[ \t]*\|[ \t]*([^\n]*)$/gm)].filter(h => h[1].trim() && !COUNT_WORDS.test(h[1].trim()));
  heads.forEach((h, i) => {
    const end = i + 1 < heads.length ? heads[i + 1].index : text.length;
    const raw = text.slice(h.index + h[0].length, end);
    const body = tidy(raw).replace(/<\/?span>/g, '');
    const phrase = tidy(h[1]);
    const places = placesOf(body, phrase);
    if (places.length < 2) return issues.push({ kind: 'counted_unplaced', text: (phrase + ' | ' + body).slice(0, 140) });
    const rule = places.every(p => p[2] === 'number') ? 'counted_group' : 'counted_group+search';
    const bare = places.map(p => p.slice(0, 2));
    entries.push({ book: 'kisai', primary: bare[0], related: bare.slice(1), rule,
      quote: phrase, text: phrase + ': ' + body, page: pageAt(base + h.index) });
  });
}

// One place per ordinal segment («أحدهما / الثاني / والآخر / الثالث …»). The segment's surah
// is the one it names, else the previous segment's («كلاهما / فيها»). Its ayah is the
// editor's number when the words before it occur there, else the single ayah of that surah
// holding the segment's quote (or the group's shared phrase).
const ORDINAL = /(?:^|\s)(?:و?(?:أحدهما|احداهما|إحداهما|فيها|أولها|حرف|الأخرى|في(?=\s)|الأول|الثاني|الآخر|الثالث|الرابع|الخامس|السادس|السابع|الثامن|التاسع|العاشر))\s*:?/g;
const arabicOnly = s => s.replace(/[^ء-ي\s]/g, ' ').replace(/\s+/g, ' ').trim();
function placesOf(body, phrase) {
  const cuts = [...body.matchAll(ORDINAL)].map(m => m.index);
  const segs = [body.slice(0, cuts[0] ?? body.length), ...cuts.map((c, i) => body.slice(c, cuts[i + 1] ?? body.length))];
  const places = [];
  let surah = null;
  for (const seg of segs) {
    const named = surahsNamedIn(seg.split(':')[0] + ' ' + seg.slice(0, 40));
    if (named.length) surah = named[0].s;
    if (!surah) continue;
    let hit = null;
    for (const m of seg.matchAll(/\((\d{1,3})\)/g)) {
      const tail = arabicOnly(seg.slice(0, m.index)).split(' ').slice(-4).join(' ');
      if (tail && quoteIn(tail, surah, +m[1])) { hit = [surah, +m[1], "number"]; break; }
    }
    if (!hit) {
      const quote = arabicOnly(seg.replace(/^[^:]*:/, '').split(/\(|؛/)[0]).split(' ').slice(0, 7).join(' ');
      for (const q of [quote, arabicOnly(phrase)]) {
        const hits = q.split(' ').length >= 2 ? findQuote(q, surah, 2) : [];
        if (hits.length === 1) { hit = [...hits[0], "search"]; break; }
      }
    }
    if (hit && !places.some(p => p[0] === hit[0] && p[1] === hit[1])) places.push(hit);
  }
  return places;
}

function placeEntry(s, text) {
  const m = text.match(/^[^:]*:\s*(.+?)\s*\((\d{1,3})\)/);
  const quote = (m ? m[1] : text.replace(/^[^:]*:\s*/, '').split(/وسائر|ليس|\(/)[0])
    .replace(/^(في قصة [^:]+|عند آخرها|رأس [^:]+):\s*/, '').replace(/[[\]]/g, '')
    .replace(/\s(رأس|بغير|بالواو|بالياء|بياء|ليس|وليس)(\s.*)?$/, '').replace(/[.،]+$/, '').trim();
  let primary = null, rule = null;
  if (m && quoteIn(quote, s, +m[2])) { primary = [s, +m[2]]; rule = 'book_ayah_number'; }
  if (!primary) {
    const hits = findQuote(quote, s, 3);
    if (hits.length === 1) { primary = hits[0]; rule = 'unique_in_surah'; }
    else if (m && hits.length > 1 && hits.some(h => h[1] === +m[2])) { primary = [s, +m[2]]; rule = 'book_ayah_number'; }
  }
  if (!primary) return null;
  const related = [];
  const rest = text.match(/وسائر القرآن\s*:?\s*([^(.]+)/);
  if (rest) {
    const alt = rest[1].replace(/\s(بغير|بياء|بالواو|ليس|وليس|بلا)\s.*$/, '').trim();
    const hits = alt.split(/\s+/).length >= 2 ? findQuote(alt, null, 12) : [];
    if (hits.length && hits.length <= 12) for (const h of hits) related.push(h);
  }
  return { primary, related, rule, quote };
}

module.exports = { parseKisai };

if (require.main === module) {
  const { entries, issues } = parseKisai();
  console.log('kisai entries', entries.length, 'with related', entries.filter(e => e.related.length).length, 'issues', issues.length);
  console.log(JSON.stringify(entries.slice(0, 3), null, 1));
  console.log(issues.slice(0, 8));
}
