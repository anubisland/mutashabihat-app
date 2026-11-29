// Hand-checked corrections that the automatic passes cannot make: Quranic
// quotes inside explanation fields (title, keyPhrase, scale, alBurhan…) that
// still carry a word the verse text was corrected away from, and two verses
// whose reference needed a human decision. Every entry was checked against
// quran_cache.json (Tanzil Uthmani, Hafs). Each `find` must match, or the
// script stops — so a stale entry can never silently do nothing.
const fs = require('fs');
const path = require('path');
const { ayah } = require('./quran-text');

const HTML = path.join(__dirname, '..', 'index.html');
const START = 'const surahsData = ';

const QUOTE_FIXES = [
  // الأعراف 88: «مِن قَرْيَتِنَآ» لا «قَرْيَتِكَ»
  { id: 'ibrahim_13', find: 'قَرْيَتِكَ', replace: 'قَرْيَتِنَا' },
  // الفرقان 21: «لَوْلَآ أُنزِلَ عَلَيْنَا ٱلْمَلَٰٓئِكَةُ» لا «إِلَيْنَا»
  { id: 'hijr_07', find: 'أُنزِلَ إِلَيْنَا', replace: 'أُنزِلَ عَلَيْنَا' },
  { id: 'hijr_07', find: 'وإلينا', replace: 'وعلينا' },
  // ص 85: «مِنكَ وَمِمَّن تَبِعَكَ»
  { id: 'sajdah_14', find: 'مِنسكَ', replace: 'مِنكَ' },
  // سبأ 42: «ٱلَّتِى كُنتُم بِهَا» (السجدة 20: «ٱلَّذِى كُنتُم بِهِۦ») — «الذي … بها» خطأ حيثما ورد
  { id: 'sajdah_21', fuzzy: 'الذي كنتم بها', replace: 'ٱلَّتِى كُنتُم بِهَا' },
  // إبراهيم 8: «فَإِنَّ ٱللَّهَ لَغَنِىٌّ حَمِيدٌ» (بلام التوكيد، بخلاف لقمان 12)
  { id: 'naml_16', fuzzy: 'جميعا فإن الله غني حميد', replace: 'جَمِيعًا فَإِنَّ اللَّهَ لَغَنِيٌّ حَمِيدٌ' },
  { id: 'naml_16', fuzzy: 'ومثله في إبراهيم: {فإن الله غني حميد}', replace: 'وفي إبراهيم بلام التوكيد: {فَإِنَّ اللَّهَ لَغَنِيٌّ حَمِيدٌ}' },
  // محمد 18: «فَهَلْ يَنظُرُونَ إِلَّا ٱلسَّاعَةَ أَن تَأْتِيَهُم بَغْتَةً»
  // (the order «إلا أن تأتيهم الساعة» occurs nowhere in the Quran)
  { id: 'muhammad_16', fuzzy: 'إلا أن تأتيهم الساعة بغتة', replace: 'إِلَّا ٱلسَّاعَةَ أَن تَأْتِيَهُم بَغْتَةً' },
];

// Single-verse fields, addressed exactly.
const VERSE_FIXES = [
  // التوبة 94 فيها «ثُمَّ تُرَدُّونَ» كالجمعة 8؛ أما «وَسَتُرَدُّونَ» فهي التوبة 105 (وهي في المجموعة نفسها)
  { id: 'jumuah_15', i: 1, set: {
    keyPhrase: 'ثُمَّ تُرَدُّونَ إِلَىٰ عَٰلِمِ ٱلْغَيْبِ وَٱلشَّهَٰدَةِ',
    contextNote: 'التوبة 94: (ثُمَّ تُرَدُّونَ) بثم كالجمعة 8، في سياق اعتذار المنافقين؛ والسين في التوبة 105 وحدها',
  } },
  { id: 'jumuah_15', i: 2, set: { contextNote: 'التوبة 105: الموضع الوحيد بالسين (وَسَتُرَدُّونَ) في سياق الأمر بالعمل وعرضه على الله ورسوله والمؤمنين' } },
  { id: 'naml_16', i: 2, set: { keyPhrase: 'فَإِنَّ ٱللَّهَ لَغَنِىٌّ حَمِيدٌ' } },
  { id: 'ibrahim_13', i: 1, set: { keyPhrase: 'لَنُخْرِجَنَّكَ يَٰشُعَيْبُ ... مِن قَرْيَتِنَآ' } },
  { id: 'hijr_07', i: 2, set: { keyPhrase: 'لَوْلَآ أُنزِلَ عَلَيْنَا ٱلْمَلَٰٓئِكَةُ' } },
  { id: 'sajdah_14', i: 2, set: { keyPhrase: 'مِنكَ وَمِمَّن تَبِعَكَ مِنْهُمْ أَجْمَعِينَ' } },
  // الأعراف 123: «قَالَ فِرْعَوْنُ ءَامَنتُم بِهِۦ» — the word «فِرْعَوْنُ» was dropped
  { id: 'shuara_17', i: 1, html: { find: 'قَالَ ءَامَنتُم', replace: 'قَالَ فِرْعَوْنُ ءَامَنتُم' } },
  // keyPhrases that still quoted the pre-correction wording
  { id: 'saba_36', i: 2, set: { keyPhrase: 'وَإِنَّا لَفِى شَكٍّۢ مِّمَّا تَدْعُونَنَآ إِلَيْهِ مُرِيبٍۢ' } },
  { id: 'hajj_26', i: 2, set: { keyPhrase: 'كَيْفَ كَانَ عَٰقِبَةُ ٱلَّذِينَ مِن قَبْلِهِمْ ۚ كَانُوٓا۟ أَشَدَّ مِنْهُمْ قُوَّةًۭ' } },
  { id: 'tur_13', i: 1, set: { keyPhrase: 'وَأَقْبَلَ بَعْضُهُمْ عَلَىٰ بَعْضٍۢ يَتَسَآءَلُونَ' } },
  { id: 'rum_06', i: 2, set: { keyPhrase: 'وَمَا كَانَ ٱللَّهُ لِيَظْلِمَهُمْ' } },
  { id: 'nahl_40', i: 1, set: { keyPhrase: 'وَمَآ أُهِلَّ لِغَيْرِ ٱللَّهِ بِهِۦ' } },
  { id: 'yunus_13', i: 1, set: { keyPhrase: 'وَلَوْلَا كَلِمَةٌۭ سَبَقَتْ مِن رَّبِّكَ لَقُضِىَ بَيْنَهُمْ' } },
  // editorial notes written inside the verse text move to contextNote
  { id: 'bq_05', i: 0, moveNote: true },
  { id: 'bq_05', i: 1, moveNote: true },
  // the excerpt runs into the next ayah
  { id: 'haqqah_04', i: 1, set: { ayah: '7 - 8' } },
  // keyPhrase/contextNote/title of araf_09 are about طه 55, which is the known
  // counterpart of الأعراف 25; the text had been طه 123 by mistake.
  { id: 'araf_09', i: 1, verse: { s: 20, n: 55, highlight: 'مِنْهَا خَلَقْنَٰكُمْ وَفِيهَا نُعِيدُكُمْ' } },
];

// The hamzat wasl was highlighted on its own: «<span>ٱ</span>ئْتُوا۟». The rasm
// pass replaced the rest of the word with the full word, doubling the alef.
const GLOBAL_FIXES = [{ find: 'ٱ</span>ٱئْتُوا۟', replace: 'ٱ</span>ئْتُوا۟' }];

// Bare letters → regex tolerant of any diacritics, alef forms and ى/ي, for
// quotes typed with inconsistent harakat order.
function fuzzy(letters) {
  const marks = '[\\u064B-\\u0655\\u0670\\u06DF-\\u06ED]*';
  const cls = ch => ({ 'ا': '[اٱأإآ]', 'ي': '[يى]', 'ى': '[يى]' }[ch] || ch.replace(/[{}()[\].*+?^$|\\]/g, '\\$&'));
  return new RegExp([...letters].map(ch => (ch === ' ' ? '\\s+' : cls(ch) + marks)).join(''), 'g');
}

function verseHtml(s, n, highlight, cls) {
  const t = ayah(s, n).replace(/^۞\s*/, '');
  if (!t.includes(highlight)) throw new Error(`highlight not in ${s}:${n}`);
  return t.replace(highlight, `<span class="${cls}">${highlight}</span>`);
}

function main() {
  let src = fs.readFileSync(HTML, 'utf8');
  for (const g of GLOBAL_FIXES) {
    if (!src.includes(g.find)) throw new Error(`global fix not found: ${g.find}`);
    src = src.split(g.find).join(g.replace);
  }
  const a = src.indexOf(START) + START.length;
  const b = src.indexOf('\n};', a) + 2;
  const data = JSON.parse(src.slice(a, b));
  const clusters = Object.values(data).flatMap(s => s.clusters);
  const find = id => clusters.find(c => c.id === id) || (() => { throw new Error(`no cluster ${id}`); })();

  for (const f of QUOTE_FIXES) {
    const c = find(f.id);
    const json = JSON.stringify(c);
    const pattern = f.fuzzy ? fuzzy(f.fuzzy) : null;
    if (pattern ? !pattern.test(json) : !json.includes(f.find)) throw new Error(`${f.id}: not found: ${f.find || f.fuzzy}`);
    const out = pattern ? json.replace(fuzzy(f.fuzzy), f.replace)
      : f.all ? json.split(f.find).join(f.replace) : json.replace(f.find, f.replace);
    Object.assign(c, JSON.parse(out));
  }
  for (const f of VERSE_FIXES) {
    const v = find(f.id).verses[f.i];
    Object.assign(v, f.set || {});
    if (f.moveNote) {
      const note = ((v.html || v.textHtml || '').match(/\s*\[([^\]]*)\]/) || [])[1];
      if (!note) throw new Error(`${f.id}#${f.i}: no bracket note`);
      for (const k of ['html', 'textHtml', 'text']) if (typeof v[k] === 'string') {
        v[k] = v[k].replace(/\s*\[[^\]]*\]/, '').replace(/<span[^>]*>\s*<\/span>/g, '').trimEnd();
      }
      v.contextNote = [v.contextNote, note.trim()].filter(Boolean).join(' — ');
    }
    if (f.html) for (const k of ['html', 'textHtml', 'text']) {
      if (typeof v[k] !== 'string') continue;
      if (!v[k].includes(f.html.find)) throw new Error(`${f.id}#${f.i}.${k}: not found: ${f.html.find}`);
      v[k] = v[k].replace(f.html.find, f.html.replace);
    }
    if (f.verse) {
      const cls = ((v.html || v.textHtml || '').match(/class="([^"]*)"/) || [])[1] || 'diff-token';
      const html = verseHtml(f.verse.s, f.verse.n, f.verse.highlight, cls);
      v.ayah = f.verse.n;
      for (const k of ['html', 'textHtml']) if (k in v) v[k] = html;
      if (Array.isArray(v.tokens)) v.tokens = [f.verse.highlight];
    }
  }
  fs.writeFileSync(HTML, src.slice(0, a) + JSON.stringify(data, null, 4).replace(/\n/g, '\r\n') + src.slice(b));
  console.log(`applied ${GLOBAL_FIXES.length + QUOTE_FIXES.length + VERSE_FIXES.length} fixes`);
}

main();
