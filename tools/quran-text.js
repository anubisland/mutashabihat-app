// Canonical Quran text helpers. Source: quran_cache.json, fetched by tools/fetch_quran.py
// from api.alquran.cloud edition "quran-uthmani" (Tanzil Uthmani text, Hafs 'an 'Asim).
const fs = require('fs');
const path = require('path');

const Q = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'quran_cache.json'), 'utf8').replace(/^\uFEFF/, ''));
const BASMALA = /^\uFEFF?بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ\s*/;

const letters = s => (s || '').replace(/<[^>]+>/g, '').replace(/[^\u0621-\u063A\u0641-\u064A\u0671]/g, '');
// Spelling key for one word: drops vowels, alef/hamza forms and Uthmani-only
// spellings (صلوٰة, ى) but KEEPS و ف ي ب ل ك prefixes, so a real lexical
// difference such as «وقلنا» vs «قلنا» never compares equal.
const wordKey = s => letters((s || '')
    .replace(/ۧ/g, 'ي')                 // small high ya: ٱلنَّبِيِّـۧنَ (not ۦ, the silah sign)
    .replace(/ىٰ(?=[ء-ي])/g, '')) // ىٰ inside a word is a long alef: مَأْوَىٰهُمْ
  .replace(/^([وفبك]?)[اٱ]لل(?!ه)/, '$1ال') // imla'i «الليل» = Uthmani «ٱلَّيْل»
  .replace(/[اٱأإآءؤئ]/g, '').replace(/ى/g, 'ي').replace(/وة/g, 'ة')
  .replace(/وا$/, 'و');
const skeleton = s => letters(s).replace(/[اٱأإآءؤئوىيةه]/g, '');
const normName = s => letters(s).replace(/ٱ/g, 'ا').replace(/[أإآ]/g, 'ا')
  .replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/^سوره/, '');

const surahByName = {};
for (const k in Q) surahByName[normName(Q[k].name)] = +k;

function ayah(surah, n) {
  const a = Q[surah] && Q[surah].ayahs[n - 1];
  if (!a) return null;
  return n === 1 && surah !== 1 ? a.text.replace(BASMALA, '') : a.text.replace(/^\uFEFF/, '');
}

function parseRange(ayahField) {
  const m = String(ayahField).match(/(\d+)(?:\s*[-–]\s*(\d+))?/);
  return m ? { from: +m[1], to: +(m[2] || m[1]) } : null;
}

module.exports = { Q, letters, wordKey, skeleton, normName, surahByName, ayah, parseRange };
