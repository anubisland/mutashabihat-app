// Shared helpers for the book parsers: OpenITI text loading, page tracking,
// surah-name lookup and spelling-insensitive quote placement against the mushaf.
const fs = require('fs');
const path = require('path');
const { Q, skeleton, normName, surahByName, ayah } = require('../quran-text');

const CACHE = path.join(__dirname, 'cache');

// Older or alternative surah names used by the books.
const ALIASES = {
  1: ['أم القرآن', 'الفاتحة'], 9: ['براءة'], 17: ['بني إسرائيل', 'سبحان', 'الإسراء'], 40: ['المؤمن', 'غافر'], 41: ['حم السجدة', 'فصلت'],
  35: ['الملائكة'], 47: ['القتال'], 67: ['تبارك'], 76: ['هل أتى', 'الدهر'], 96: ['اقرأ'], 23: ['المؤمنين'],
  109: ['الكافرين'], 111: ['تبت'], 94: ['ألم نشرح', 'الانشراح'], 32: ['تنزيل السجدة', 'الم السجدة', 'السجدة'],
  42: ['حم عسق', 'الشورى'], 63: ['المنافقين'], 38: ['ص', 'صاد'], 50: ['ق'], 20: ['طه'], 36: ['يس'], 68: ['ن', 'القلم'],
  13: ['الرعد'], 26: ['الشعراء'], 27: ['النمل'], 28: ['القصص'], 2: ['البقرة'], 3: ['آل عمران'],
};
const names = [];
for (const k in surahByName) names.push([k, surahByName[k]]);
for (const s in ALIASES) for (const a of ALIASES[s]) names.push([normName(a), +s]);
names.sort((a, b) => b[0].length - a[0].length);
const PROPHETS = new Set([10, 11, 12, 14, 19, 31, 47, 71]);

// Surah id for a name as written in a book («الأعراف», «سورة ص», «حم السجدة»), or null.
function surahId(text) {
  const n = normName(String(text).replace(/^\s*(و?في|و)\s+/, '').replace(/^سورة\s+/, ''));
  for (const [k, s] of names) if (n === k) return s;
  return null;
}

// Every surah named in a stretch of text, in order of appearance: [{ s, at }].
function surahsNamedIn(text) {
  const words = text.split(/\s+/);
  const out = [];
  for (let i = 0; i < words.length; i++) {
    const prev = normName(words[i - 1] || '');
    for (const len of [2, 1]) {
      const raw = words.slice(i, i + len).join(' ').replace(/[^ء-يٱ\s]/g, '');
      const s = surahId(raw) || (raw.startsWith('و') ? surahId(raw.slice(1)) : null);
      // single-letter surahs (ص، ق، ن) only after «في / سورة»
      const introduced = prev.endsWith('في') || prev === 'سوره';
      // single-letter surahs (ص، ق، ن) and prophet names («قال نوح») only after «في / سورة»
      const needsIntro = normName(raw).length <= 2 || PROPHETS.has(s);
      if (s && (introduced || !needsIntro)) {
        out.push({ s, at: i }); i += len - 1; break;
      }
    }
  }
  return out;
}

// OpenITI text -> { text, pageAt(offset) }. Page markers sit at the END of each page.
function loadBook(file) {
  const raw = fs.readFileSync(path.join(CACHE, file), 'utf8');
  const body = raw.split('#META#Header#End#')[1] || raw;
  const marks = [...body.matchAll(/PageV(\d+)P(\d+)/g)].map(m => ({ at: m.index, vol: +m[1], page: +m[2] }));
  const pageAt = off => { const m = marks.find(x => x.at >= off); return m ? { vol: m.vol, page: m.page } : null; };
  return { body, pageAt };
}

// Readable passage: OpenITI markup removed, spacing collapsed.
const tidy = s => s.replace(/PageV\d+P\d+|ms\d+/g, ' ').replace(/~~/g, ' ').replace(/^#+\s*\|?\s*/gm, '')
  .replace(/\s+/g, ' ').trim();

// Word skeletons (consonants only) so imla'i book spelling meets Uthmani mushaf spelling.
const skelWords = s => String(s).replace(/<[^>]+>/g, '').split(/\s+/).map(skeleton).filter(Boolean);
const ayahSkel = {};
function skelOf(s, a) {
  const k = s + ':' + a;
  if (!ayahSkel[k]) ayahSkel[k] = ' ' + skelWords(ayah(s, a) || '').join(' ') + ' ';
  return ayahSkel[k];
}
const ayahCount = s => (Q[s] ? Q[s].ayahs.length : 0);

// True when the quote's words occur, whole and in order, in the ayah.
function quoteIn(quote, s, a) {
  const q = skelWords(quote).join(' ');
  return q.length >= 2 && skelOf(s, a).includes(' ' + q + ' ');
}

// Ayahs of surah `s` (or of the whole Quran when s is null) containing the quote.
function findQuote(quote, s = null, limit = 40) {
  const hits = [];
  const surahs = s ? [s] : Object.keys(Q).map(Number);
  for (const x of surahs) for (let a = 1; a <= ayahCount(x); a++) {
    if (quoteIn(quote, x, a)) { hits.push([x, a]); if (hits.length > limit) return hits; }
  }
  return hits;
}

// Places each quoted ayah in `statement` (quotes matched by `quoteRe`, group 1): it is looked
// up in the surah named most recently before it (else `blockSurah`) and kept only when its
// first words occur in exactly one ayah there. Returns [[surah, ayah], …] in order.
function placeQuotes(statement, blockSurah, quoteRe, minWords = 3) {
  const out = [];
  let surah = blockSurah, last = 0;
  for (const m of statement.matchAll(quoteRe)) {
    const named = surahsNamedIn(statement.slice(last, m.index));
    if (named.length) surah = named[named.length - 1].s;
    last = m.index + m[0].length;
    const words = (m[1] || m[2] || "").replace(/[ً-ٰٟـ]/g, '').replace(/\.{2,}|…|\(\d+\)|\d+/g, ' ').replace(/[^ء-ي\s]/g, ' ').trim().split(/\s+/);
    // a one- or two-word quote is placed only right after its surah is named («وفي طه "اتبع"»)
    const shortOk = words.length >= 3 || named.length > 0;
    const hits = words.length >= minWords && shortOk ? findQuote(words.slice(0, 8).join(' '), surah, 2) : [];
    if (hits.length === 1 && !out.some(o => o[0] === hits[0][0] && o[1] === hits[0][1])) out.push(hits[0]);
  }
  return out;
}

// The single ayah of surah `s` that holds most of the quote's words (at least 3/4 of them,
// in order), for quotes that differ from the mushaf by a word («لا يعلمون» for «لا يعقلون»).
function closestAyah(quote, s) {
  const q = skelWords(quote);
  if (q.length < 3) return null;
  let best = null, second = 0;
  for (let a = 1; a <= ayahCount(s); a++) {
    const w = skelOf(s, a).trim().split(' ');
    let n = 0, at = 0;
    for (const x of q) { const k = w.indexOf(x, at); if (k >= 0) { n++; at = k + 1; } }
    if (!best || n > best.n) { second = best ? best.n : 0; best = { a, n }; } else if (n > second) second = n;
  }
  return best && best.n >= Math.ceil(q.length * 0.75) && best.n > second ? [s, best.a] : null;
}

module.exports = { closestAyah, placeQuotes, CACHE, surahId, surahsNamedIn, loadBook, tidy, quoteIn, findQuote, ayahCount, skelWords };
