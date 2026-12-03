// Second check for entries whose ayahs were found by searching for their wording (review: true):
// does one of the passage's own quotes (in ﴿…﴾, (…) or "…") occur in its main ayah? If so the
// review flag is cleared; if not, the entry stays flagged for a person to read.
const { quoteIn, skelWords } = require('./lib');

const QUOTES = /﴿([^﴾]{2,300})﴾|\(([^()]{2,300})\)|"([^"]{2,300})"/g;

// Also the words after every opening mark up to the next mark or «وفي / وقال / ؟»: the
// editor often leaves a bracket unclosed («(ويقتلون النبيين بغير الحق. وقد قال…»).
const OPEN = /[﴿("]([^﴿﴾()"؟]{2,200}?)(?=[﴿﴾()"؟]|\s(?:وفى|وفي|وقال|ثم قال)\s|$)/g;

// al-Kisa'i quotes without brackets («أولها في البقرة: آمنا بالله وباليوم الآخر (8)»), so
// for him the stretches between punctuation and ayah numbers count as quotes too.
// al-Sakhawi's verse quotes single words «(يذبحون)»; for him one word (3+ letters) is enough.
function quotesOf(text, book) {
  const bracketed = [...text.matchAll(QUOTES), ...text.matchAll(OPEN)].map(m => m[1] || m[2] || m[3]);
  const loose = book === 'kisai' ? text.split(/[:؛.،()[\]]|\d+|[٠-٩]+/) : [];
  const min = book === 'sakhawi' ? 1 : 2;
  return [...bracketed, ...loose]
    .map(q => q.replace(/[ً-ٰٟـ]/g, '').replace(/\.{2,}|…|\d+|[٠-٩]+/g, ' ').trim())
    .flatMap(q => q.split(/\s*[.،:]\s*/)) // a quote running into the next sentence
    .filter(q => skelWords(q).length >= min && (min > 1 || q.length >= 3));
}

// A quote matches an ayah when it, or its first or last four words, occurs there.
function quoted(quotes, [s, a]) {
  return quotes.some(q => {
    const w = q.split(/\s+/);
    return quoteIn(q, s, a) || (w.length > 4 && (quoteIn(w.slice(0, 4).join(' '), s, a) || quoteIn(w.slice(-4).join(' '), s, a)));
  });
}

// The flag is about where the passage is attached: when its main ayah is quoted in it, the
// flag is cleared. Compared ayahs are kept either way (al-Iskafi quotes whole runs of ayahs;
// some compared places come from the editor's numbers, not a quote).
function verifyPlaces(e) {
  if (!quoted(quotesOf(e.text, e.book), e.primary)) return e;
  return { ...e, rule: e.rule + '+main_quoted' };
}

module.exports = { verifyPlaces };
