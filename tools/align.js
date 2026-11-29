// Word-level alignment between an excerpt typed in the app and the mushaf,
// plus a whole-Quran lookup for excerpts filed under the wrong ayah.
const { Q, wordKey, ayah } = require('./quran-text');

// Mushaf words of surah `s`, ayahs [from, to], each tagged with its ayah number.
// Pause marks (ۚ ۖ ۗ …) carry no letters; they ride along in `tail`.
function windowWords(s, from, to) {
  const out = [];
  for (let n = Math.max(1, from); n <= to; n++) {
    const t = ayah(s, n);
    if (!t) continue;
    for (const w of t.split(/\s+/)) {
      if (wordKey(w)) out.push({ w, n, tail: '' });
      else if (out.length && out[out.length - 1].n === n) out[out.length - 1].tail += ' ' + w;
    }
  }
  return out;
}

// Aligns each ellipsis segment as one tight, contiguous run of mushaf words
// (gaps of at most `gap`), segments in order. LCS alone would scatter a
// segment's common words («قل», «لا») across neighbouring ayahs.
// segKeys: array of key arrays, one per segment. Returns per-segment pairs
// [i, j] with i local to the segment.
function alignSegments(segKeys, keysB, gap = 3) {
  let floor = 0;
  return segKeys.map(keys => {
    let best = null;
    for (let start = floor; start < keysB.length; start++) {
      const first = keys.indexOf(keysB[start]);
      if (first < 0 || first > 2) continue;
      const pairs = [[first, start]];
      let j = start + 1;
      for (let i = first + 1; i < keys.length; i++) {
        for (let x = j; x < Math.min(keysB.length, j + gap + 1); x++)
          if (keysB[x] === keys[i]) { pairs.push([i, x]); j = x + 1; break; }
      }
      const span = pairs[pairs.length - 1][1] - start + 1;
      const score = pairs.length - 0.01 * span;
      if (!best || score > best.score) best = { pairs, score };
    }
    if (best) floor = best.pairs[best.pairs.length - 1][1] + 1;
    return best ? best.pairs : [];
  });
}

// Finds the ayah whose text contains the longest run of excerpt words.
function locate(words) {
  const keys = words.map(wordKey);
  let best = null;
  for (let len = Math.min(6, keys.length); len >= 3 && !best; len--) {
    for (let i = 0; i + len <= keys.length && !best; i++) {
      const needle = ' ' + keys.slice(i, i + len).join(' ') + ' ';
      const hits = [];
      for (const s in Q) Q[s].ayahs.forEach((_, k) => {
        const hay = ' ' + ayah(+s, k + 1).split(/\s+/).map(wordKey).filter(Boolean).join(' ') + ' ';
        if (hay.includes(needle)) hits.push({ s: +s, n: k + 1 });
      });
      if (hits.length === 1) best = hits[0];
    }
  }
  return best;
}

module.exports = { windowWords, alignSegments, locate };
