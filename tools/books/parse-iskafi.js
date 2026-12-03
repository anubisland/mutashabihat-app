// «درة التنزيل وغرة التأويل» للخطيب الإسكافي (ت 420هـ)، تحقيق د. محمد مصطفى آيدين
// (جامعة أم القرى، الشاملة 1340). Each section «الآية الأولى / الثانية منها …» states the
// ayahs it compares, then «للسائل أن يسأل… والجواب…». The editor gives every ayah's place
// («[البقرة: 35]», «الأعراف [19]», «سورة الحجر 32-34», «يونس: 68»); only references in the
// statement before the question are taken, so ayahs cited in the answer as evidence are not
// mistaken for compared places.
// Doctrine note: al-Iskafi is reported to have had Mu'tazili leanings (docs/research/mutashabihat-sources.md §1.2).
const { loadBook, tidy, surahId, surahsNamedIn, ayahCount, findQuote, quoteIn } = require('./lib');

const SECTION = /^#\s*(?:\[?\d+\]?\s*)?\[?الآية\s+ال\S+[^\n]*$/gm;
const QUESTION = /للسائل أن يسأل|للسائل أن يقول|فالجواب|والجواب|الجواب/;

function parseIskafi() {
  const { body, pageAt } = loadBook('iskafi.txt');
  const entries = [], issues = [];
  const heads = [...body.matchAll(/^###\s*\|\s*سورة\s+([^\n]+)$/gm)];
  heads.forEach((h, i) => {
    const name = h[1].replace(/ms\d+|عليهم? السلام|-?\s*صلى الله عليه وسلم\s*-?|\s+إلى\s+.*$/g, '').trim();
    const s = surahId(name);
    if (!s) return issues.push({ kind: 'surah_heading', text: h[1] });
    const start = h.index + h[0].length;
    const end = i + 1 < heads.length ? heads[i + 1].index : body.length;
    const block = body.slice(start, end);
    const secs = [...block.matchAll(SECTION)];
    secs.forEach((m, j) => {
      const raw = block.slice(m.index, j + 1 < secs.length ? secs[j + 1].index : block.length);
      const text = tidy(raw);
      const q = text.search(QUESTION);
      const statement = q > 0 ? text.slice(0, q) : text.slice(0, 600);
      let refs = refsIn(statement.slice(20), s), rule = 'editor_reference';
      if (!refs.length) { refs = quotePlaces(statement, s); rule = 'quote_match'; }
      if (!refs.length) return issues.push({ kind: 'unplaced', surah: s, text: text.slice(0, 120) });
      const inSurah = refs.find(r => r[0] === s) || refs[0];
      entries.push({ book: 'iskafi', primary: inSurah, related: refs.filter(r => r !== inSurah),
        rule, text, page: pageAt(start + m.index) });
    });
  });
  return { entries, issues };
}

// Every [surah, ayah] the editor cites in a passage, in order, without duplicates.
const REFS = [
  /\[\s*([^\]\d:]{2,25}?)\s*:?\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?\s*\]/g,           // [البقرة: 35]
  /(?:سورة\s+)?([ء-ي]+(?:\s[ء-ي]+)?)\s*:\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?/g, // الأعراف: 12-13
  /سورة\s+([ء-ي]+(?:\s[ء-ي]+)?)\s*\[?\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?/g,     // سورة الحجر 32-34
  /([ء-ي]+(?:\s[ء-ي]+)?)\s*\[\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?\s*\]/g,         // الأعراف [19]
];
function refsIn(text, blockSurah) {
  const found = [];
  for (const re of REFS) for (const m of text.matchAll(re)) {
    const name = m[1].trim();
    const s = surahId(name) || surahId(name.split(/\s+/).pop()) || (/^(هنا|هاهنا|هامنا)$/.test(name) ? blockSurah : null);
    if (!s) continue;
    found.push({ at: m.index, s, from: +m[2], to: +(m[3] || m[2]) });
  }
  // bare «[19]»: the surah named last before it, else the section's own surah
  for (const m of text.matchAll(/(?<![ء-ي:]\s*)\[\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?\s*\]/g)) {
    if (found.some(f => Math.abs(f.at - m.index) < 30 && f.from === +m[1])) continue;
    const named = surahsNamedIn(text.slice(Math.max(0, m.index - 80), m.index));
    found.push({ at: m.index, s: named.length ? named[named.length - 1].s : blockSurah, from: +m[1], to: +(m[2] || m[1]) });
  }
  const out = [];
  for (const f of found.sort((a, b) => a.at - b.at)) {
    if (f.from < 1 || f.to > ayahCount(f.s) || f.to < f.from || f.to - f.from > 6) continue;
    for (let a = f.from; a <= f.to; a++) if (!out.some(o => o[0] === f.s && o[1] === a)) out.push([f.s, a]);
  }
  return out;
}

// Fallback when the editor gave no references: each quoted ayah «(…)» is looked up in the
// surah named just before it (else the section's surah); kept only when the quote's first
// words occur in exactly one ayah there.
function quotePlaces(statement, blockSurah) {
  const out = [];
  let last = 0;
  const add = p => { if (!out.some(o => o[0] === p[0] && o[1] === p[1])) out.push(p); };
  // The editor's number inside a quote: «… فإليه تجأرون (53) …» -> ayah 53 of the surah in force.
  let surah = blockSurah, from = 0;
  for (const m of statement.matchAll(/\((\d{1,3})\)/g)) {
    const named = surahsNamedIn(statement.slice(from, m.index));
    if (named.length) surah = named[named.length - 1].s;
    const tail = statement.slice(Math.max(0, m.index - 60), m.index).replace(/[^ء-ي\s]/g, ' ').trim().split(/\s+/).slice(-3).join(' ');
    if (tail && quoteIn(tail, surah, +m[1])) add([surah, +m[1]]);
    from = m.index;
  }
  if (out.length) return out;
  statement = statement.replace(/\(\d{1,3}\)/g, ' ');
  for (const m of statement.matchAll(/\(([^()]{8,400})\)/g)) {
    const named = surahsNamedIn(statement.slice(last, m.index));
    last = m.index + m[0].length;
    const s = named.length ? named[named.length - 1].s : blockSurah;
    const words = m[1].replace(/\.{2,}|…|\(\d+\)|\d+/g, ' ').replace(/[^ء-ي\s]/g, ' ').trim().split(/\s+/);
    const hits = words.length >= 3 ? findQuote(words.slice(0, 8).join(' '), s, 2) : [];
    if (hits.length === 1 && !out.some(o => o[0] === hits[0][0] && o[1] === hits[0][1])) out.push(hits[0]);
  }
  return out;
}

module.exports = { parseIskafi };

if (require.main === module) {
  const { entries, issues } = parseIskafi();
  console.log('iskafi entries', entries.length, 'with related', entries.filter(e => e.related.length).length, 'issues', issues.length);
  for (const e of entries.slice(0, 4)) console.log(JSON.stringify([e.primary, ...e.related]), e.page, e.text.slice(0, 160));
  for (const i of issues.slice(0, 6)) console.log(i);
}
