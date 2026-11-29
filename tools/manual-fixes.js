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
  { id: 'ibrahim_13', find: 'قَرْيَتِكَ', replace: 'قَرْيَتِنَا', all: true },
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
  // ── Misquotes found by tools/check-quotes.js and read in context (2026-11-28) ──
  { id: 'shuara_11', fuzzy: '(اهتزت كأنها جان)', replace: '(تَهْتَزُّ كَأَنَّهَا جَآنٌّۭ)' }, // النمل 10، القصص 31
  { id: 'sajdah_02', fuzzy: '{بعشر سور مفتريات}', replace: '{بِعَشْرِ سُوَرٍۢ مِّثْلِهِۦ مُفْتَرَيَٰتٍۢ}' }, // هود 13
  { id: 'sajdah_11', fuzzy: 'وكل بهم', replace: 'وُكِّلَ بِكُمْ' }, // السجدة 11
  { id: 'saffat_30', fuzzy: '{قالوا لا توجل / لا تخف إنا نبشرك بغلم عليم}',
    replace: '{قَالُوا۟ لَا تَوْجَلْ إِنَّا نُبَشِّرُكَ بِغُلَٰمٍ عَلِيمٍۢ} [الحجر 53]، و{قَالُوا۟ لَا تَخَفْ ۖ وَبَشَّرُوهُ بِغُلَٰمٍ عَلِيمٍۢ} [الذاريات 28]' },
  { id: 'ghafir_04', fuzzy: '{ثم أخذت الذين كفروا  فكيف كان عقاب}', replace: '{ثُمَّ أَخَذْتُهُمْ ۖ فَكَيْفَ كَانَ عِقَابِ}' }, // الرعد 32
  // محمد 18 والزخرف 66 كلاهما «إِلَّا ٱلسَّاعَةَ أَن تَأْتِيَهُم»: الفرق الفاء و«فَقَدْ جَآءَ أَشْرَاطُهَا» فقط
  { id: 'muhammad_16', fuzzy: 'وبتقديم المصدر المؤول (أن تأتيهم الساعة) وبذكر (فقد جآء أشراطها).',
    replace: 'وبذكر (فَقَدْ جَآءَ أَشْرَاطُهَا)، أما الزخرف [66] فبلا فاء (هَلْ يَنظُرُونَ) وختامها (وَهُمْ لَا يَشْعُرُونَ)، وكلتاهما (إِلَّا ٱلسَّاعَةَ أَن تَأْتِيَهُم بَغْتَةًۭ).' },
  { id: 'ahzab_27', fuzzy: '(دعواهم سبحانك اللهم)', replace: '(دَعْوَىٰهُمْ فِيهَا سُبْحَٰنَكَ ٱللَّهُمَّ)' }, // يونس 10
  { id: 'yunus_10', fuzzy: '«جعلناكم خلائف في الأرض لننظر»', replace: '«جَعَلْنَٰكُمْ خَلَٰٓئِفَ فِى ٱلْأَرْضِ مِنۢ بَعْدِهِمْ لِنَنظُرَ»' },
  { id: 'yunus_36', fuzzy: '(وإن يمسسك بضر)', replace: '(وَإِن يَمْسَسْكَ ٱللَّهُ بِضُرٍّۢ)' }, // يونس 107
  { id: 'hud_06', fuzzy: '«تسؤهم فإن الإنسان كفور»', replace: '«وَإِن تُصِبْهُمْ سَيِّئَةٌۢ بِمَا قَدَّمَتْ أَيْدِيهِمْ فَإِنَّ ٱلْإِنسَٰنَ كَفُورٌۭ»' }, // الشورى 48
  { id: 'hajj_09', fuzzy: '(ونهدى بعد إذ هدانا الله)', replace: '(وَنُرَدُّ عَلَىٰٓ أَعْقَابِنَا بَعْدَ إِذْ هَدَىٰنَا ٱللَّهُ)' }, // الأنعام 71
  { id: 'shuara_17', fuzzy: '(قال آمنتم به...', replace: '(قَالَ فِرْعَوْنُ ءَامَنتُم بِهِۦ...' }, // الأعراف 123
  { id: 'mulk_06', fuzzy: '(فكيف كان نذير،', replace: '(فَسَتَعْلَمُونَ كَيْفَ نَذِيرِ،' }, // الملك 17 («فكيف كان نكير» هي 18)
  { id: 'fath_11', fuzzy: '... وإلى الله المصير', replace: '... وَإِلَيْهِ ٱلْمَصِيرُ' }, // المائدة 18: «وَإِلَيْهِ ٱلْمَصِيرُ»
  { id: 'muhammad_16', fuzzy: '(فهل ينظرون إلا أن تأتيهم ...', replace: '(فَهَلْ يَنظُرُونَ إِلَّا ٱلسَّاعَةَ أَن تَأْتِيَهُم بَغْتَةًۭ ...' },
  { id: 'isra_04', fuzzy: '(وإن تستفتحوا فقد جاءكم الفتح... وإن تعودوا نعد)', replace: '(إِن تَسْتَفْتِحُوا۟ فَقَدْ جَآءَكُمُ ٱلْفَتْحُ ۖ ... وَإِن تَعُودُوا۟ نَعُدْ)' }, // الأنفال 19 بلا واو
  { id: 'saff_19', fuzzy: 'تؤمنون بالله وتجاهدون', replace: 'تُؤْمِنُونَ بِٱللَّهِ وَرَسُولِهِۦ وَتُجَٰهِدُونَ' }, // الصف 11
  { id: 'qasas_19', fuzzy: '{وتلك إلى فرعون وملئه}', replace: '{فَذَٰنِكَ بُرْهَٰنَانِ مِن رَّبِّكَ إِلَىٰ فِرْعَوْنَ وَمَلَإِي۟هِۦٓ}' }, // القصص 32
  { id: 'ahqaf_12', fuzzy: '(أولئك يؤمنون به ومن يكفر به فالنار موعده)', replace: '(أُو۟لَٰٓئِكَ يُؤْمِنُونَ بِهِۦ ۚ وَمَن يَكْفُرْ بِهِۦ مِنَ ٱلْأَحْزَابِ فَٱلنَّارُ مَوْعِدُهُۥ)' }, // هود 17
  { id: 'falaq_01', fuzzy: 'والنوى * فالق الإصباح', replace: 'وَٱلنَّوَىٰ ... فَالِقُ ٱلْإِصْبَاحِ' }, // الأنعام 95–96 (بينهما بقية 95)
  { id: 'mutaffifin_04', fuzzy: '«عليين * يشهده المقربون»', replace: '«لَفِى عِلِّيِّينَ ... يَشْهَدُهُ ٱلْمُقَرَّبُونَ»' }, // المطففين 18 و21
  { id: 'burooj_15', fuzzy: '«قرءان كريم * في كتب مكنون»', replace: '«لَقُرْءَانٌۭ كَرِيمٌۭ * فِى كِتَٰبٍۢ مَّكْنُونٍۢ»' }, // الواقعة 77–78
  { id: 'fil_03', fuzzy: '«وأمطرنا حجارة من سجيل»', replace: '«وَأَمْطَرْنَا عَلَيْهَا حِجَارَةًۭ مِّن سِجِّيلٍۢ» (هود 82) و«عَلَيْهِمْ» (الحجر 74)' },
  // mnemonics (dabit/rhyme) that taught a wrong word — correctness over metre
  { id: 'maryam_13', fuzzy: '(غلام ولم أك بغيا)', replace: '(غُلَٰمٌۭ وَلَمْ يَمْسَسْنِى بَشَرٌۭ وَلَمْ أَكُ بَغِيًّۭا)' },
  { id: 'luqman_12', fuzzy: '(إن الشرك ظلم)', replace: '(إِنَّ ٱلشِّرْكَ لَظُلْمٌ عَظِيمٌۭ)' },
  { id: 'luqman_13', fuzzy: '(وهن فوق وهن)', replace: '(وَهْنًا عَلَىٰ وَهْنٍۢ)' },
  { id: 'fussilat_21', fuzzy: '(أسوأ ما كانوا يعملونا)', replace: '(أَسْوَأَ ٱلَّذِى كَانُوا۟ يَعْمَلُونَ)' },
  { id: 'fussilat_17', fuzzy: '(وهو الذي خلقكم)', replace: '(وَهُوَ خَلَقَكُمْ أَوَّلَ مَرَّةٍۢ)' }, // فصلت 21
  { id: 'ikhlas_02', fuzzy: '«ما اتخذ الرحمن ولدا»', replace: '«وَمَا يَنۢبَغِى لِلرَّحْمَٰنِ أَن يَتَّخِذَ وَلَدًا»' }, // مريم 92
  { id: 'maryam_35', fuzzy: '(لقد جئتم بإد)', replace: '(لَّقَدْ جِئْتُمْ شَيْـًٔا إِدًّۭا)' },
  { id: 'kahf_39', fuzzy: '(قل لو كان بحر مدادا)', replace: '(قُل لَّوْ كَانَ ٱلْبَحْرُ مِدَادًۭا)' },
  { id: 'naml_08', fuzzy: '(لا يخاف لدي الرسل)', replace: '(لَا يَخَافُ لَدَىَّ ٱلْمُرْسَلُونَ)' },
  { id: 'luqman_10', fuzzy: '(فأروني ما خلق)', replace: '(فَأَرُونِى مَاذَا خَلَقَ)' },
  { id: 'saff_08', fuzzy: '«وقد تعلمون أنني»', replace: '«وَقَد تَّعْلَمُونَ أَنِّى»' },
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
  { id: 'taha_37', i: 0, set: { keyPhrase: 'يَبْنَؤُمَّ لَا تَأْخُذْ بِلِحْيَتِى وَلَا بِرَأْسِىٓ' } }, // طه 94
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
  const marks = '[\\u064B-\\u0655\\u0670\\u06DF-\\u06ED\\u0640]*';
  const alef = '[اٱأإآ]';
  const cls = ch => ({ 'ا': alef, 'آ': alef, 'أ': alef, 'إ': alef, 'ي': '[يى]', 'ى': '[يى]' }[ch] || ch.replace(/[{}()[\].*+?^$|\\]/g, '\\$&'));
  // a space also absorbs pause marks (ۖ ۚ ۗ …) standing between words
  return new RegExp([...letters.replace(/\s+/g, ' ')].map(ch => (ch === ' ' ? '[\\s\\u06D6-\\u06DC]+' : cls(ch) + marks)).join(''), 'g');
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
