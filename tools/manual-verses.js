// Verses rebuilt by hand after the owner reviewed docs/review/quran-text-review.md
// (2026-11-28). Each entry names the exact mushaf range and the phrases to
// highlight; the text itself always comes from quran_cache.json. A phrase that
// is not found in that range stops the script, so nothing is guessed.
const fs = require('fs');
const path = require('path');
const { ayah, wordKey } = require('./quran-text');

const HTML = path.join(__dirname, '..', 'index.html');
const START = 'const surahsData = ';

// [cluster id, verse index, surah, from, to, highlights…]  — note says why.
const VERSES = [
  ['ns_v26', 1, 4, 109, 109, 'ها أنتم هؤلاء جادلتم عنهم في الحيوة الدنيا'],
  ['md_21', 0, 5, 41, 41, 'سمعون لقوم ءاخرين لم يأتوك'],
  ['an_10', 1, 10, 15, 16, 'إني أخاف إن عصيت ربي عذاب يوم عظيم'],
  ['araf_23', 1, 7, 69, 69, 'واذكروا إذ جعلكم خلفاء من بعد قوم نوح وزادكم في الخلق بصطة'], // بصطة بالصاد في الرسم
  ['araf_30', 0, 7, 92, 92, 'الذين كذبوا شعيبا'], // كانت العبارة مكررة خطأً
  ['yunus_13', 1, 11, 110, 110, 'ولولا كلمة سبقت من ربك لقضي بينهم'], // «إلى أجل مسمى» ليست في هود 110
  ['hud_19', 0, 11, 29, 29, 'لا أسألكم عليه مالا'],
  ['nahl_40', 1, 5, 3, 3, 'وما أهل لغير الله به'], // كان فيها الترتيب الآخر «به لغير الله» (البقرة 173)
  ['kahf_15', 0, 18, 22, 22, 'كلبهم'],
  ['kahf_15', 1, 58, 7, 7, 'نجوى', 'إلا هو'],
  ['maryam_27', 0, 19, 56, 57, 'ورفعنه مكانا عليا'],
  ['maryam_28', 0, 19, 58, 58, 'إذا تتلى عليهم ءايت الرحمن خروا سجدا وبكيا'],
  ['taha_05', 0, 20, 8, 10, 'وهل أتاك حديث موسى'],
  ['taha_06', 0, 20, 10, 11, 'لعلي ءاتيكم منها بقبس أو أجد على النار هدى'],
  ['taha_16', 1, 26, 10, 14, 'ويضيق صدري ولا ينطلق لساني'],
  ['taha_23', 0, 20, 49, 50, 'قال فمن ربكما يموسى', 'قال ربنا الذي أعطى كل شيء خلقه ثم هدى'],
  ['taha_26', 1, 79, 18, 21, 'فأراه الءاية الكبرى', 'فكذب وعصى'],
  ['taha_31', 1, 7, 120, 122, 'وألقي السحرة سجدين', 'قالوا ءامنا برب العلمين', 'رب موسى وهرون'],
  ['taha_38', 0, 20, 120, 121, 'فوسوس إليه الشيطن قال يأدم هل أدلك على شجرة الخلد وملك لا يبلى', 'فأكلا منها'],
  ['taha_38', 1, 7, 19, 20, 'فوسوس لهما الشيطن ليبدي لهما ما وُۥري عنهما من سوءتهما'],
  ['taha_40', 0, 20, 131, 132, 'زهرة الحيوة الدنيا لنفتنهم فيه ورزق ربك خير وأبقى', 'للتقوى'],
  ['hajj_26', 2, 30, 9, 9, 'كانوا أشد منهم قوة'], // لا «هم» في الروم 9 (هي في غافر 21)
  ['hajj_36', 0, 22, 78, 78, 'هو مولاكم فنعم المولى ونعم النصير'], // «فأقيموا» بالفاء لا بالواو
  ['furqan_25', 1, 20, 25, 32, 'واجعل لي وزيرا من أهلي', 'هرون أخي', 'اشدد به أزري'],
  ['shuara_09', 1, 20, 47, 47, 'فأرسل معنا بني إسرءيل ولا تعذبهم'], // كان ترتيب الجمل مقلوباً
  ['shuara_27', 1, 11, 27, 29, 'أراذلنا', 'وما أنا بطارد الذين ءامنوا'], // الجملة الثانية من هود 29
  ['naml_05', 1, 20, 10, 10, 'امكثوا إني ءانست نارا لعلي ءاتيكم منها بقبس أو أجد على النار هدى'],
  ['rum_06', 2, 29, 40, 40, 'وما كان الله ليظلمهم'], // العنكبوت 40 بالواو لا بالفاء
  ['saba_36', 2, 14, 9, 9, 'وإنا لفي شك مما تدعوننا إليه مريب'],
  ['zukhruf_17', 2, 6, 78, 79, 'إني بريء مما تشركون', 'إني وجهت وجهي للذي فطر'],
  ['zukhruf_29', 0, 43, 48, 50, 'يأيه الساحر', 'إننا لمهتدون', 'العذاب'],
  ['dukhan_11', 1, 43, 41, 41, 'فإما نذهبن بك فإنا منهم منتقمون'], // كانت الآية 43 مقدمة على 41
  ['fath_11', 3, 5, 18, 18, 'يغفر لمن يشاء', 'وإليه المصير'], // كان النص مركباً بترتيب وألفاظ غير ما في المصحف
  ['tur_13', 1, 37, 27, 27, 'وأقبل'], // الصافات 27 بالواو (والفاء في الصافات 50)
  ['najm_12', 1, 53, 37, 37, 'وإبرهيم'],
  ['waqiah_14', 0, 56, 47, 48, 'أوءاباؤنا الأولون'],
  ['waqiah_14', 1, 37, 16, 17, 'أوءاباؤنا الأولون'],
  ['mumtahanah_12', 2, 40, 8, 9, 'إنك أنت العزيز الحكيم'],
  ['mursalat_03', 1, 82, 17, 19, 'وما أدراك ما يوم الدين', 'ثم ما أدراك ما يوم الدين'], // كان الترتيب مقلوباً
  ['mursalat_04', 2, 83, 10, 11, 'ويل يومئذ للمكذبين'],
  ['mursalat_08', 1, 32, 20, 20, 'وقيل لهم ذوقوا عذاب النار الذي كنتم به تكذبون'],
  ['mursalat_08', 2, 83, 17, 17, 'ثم يقال هذا الذي كنتم به تكذبون'],
  ['naba_03', 2, 50, 20, 20, 'ونفخ في الصور ذلك يوم الوعيد'],
  ['naba_05', 1, 38, 55, 56, 'وإن للطغين لشر مءاب'],
  ['ala_05', 1, 21, 109, 110, 'إنه يعلم الجهر من القول ويعلم ما تكتمون'],
  ['ghashiyah_09', 0, 88, 14, 17, 'وأكواب موضوعة', 'ونمارق مصفوفة', 'وزرابي مبثوثة'],
  ['fajr_10', 1, 70, 19, 21, 'إذا مسه الشر جزوعا'],
  ['fajr_16', 1, 78, 40, 40, 'ويقول الكافر يليتني كنت تربا'],
  ['duha_04', 1, 20, 130, 130, 'لعلك ترضى'],
  ['sajdah_14', 2, 38, 85, 85, 'منك وممن تبعك منهم أجمعين'], // «مِنكَ» هي الكلمة المميِّزة لموضع ص
];

// Words of an ayah range, each with its ayah number; pause marks ride on `tail`.
function rangeWords(s, from, to) {
  const out = [];
  for (let n = from; n <= to; n++) {
    for (const w of ayah(s, n).replace(/^۞\s*/, '').split(/\s+/)) {
      if (wordKey(w)) out.push({ w, n, tail: '' });
      else if (out.length) out[out.length - 1].tail += ' ' + w;
    }
  }
  return out;
}

// Marks every run of words whose joined spelling key equals the phrase's
// (so «يا موسى» matches the single Uthmani word «يَٰمُوسَىٰ»).
function markPhrase(words, phrase) {
  const target = phrase.split(/\s+/).map(wordKey).join('');
  let hits = 0;
  for (let i = 0; i < words.length; i++) {
    let acc = '';
    for (let j = i; j < words.length && acc.length < target.length; j++) {
      acc += wordKey(words[j].w);
      if (acc === target) { for (let k = i; k <= j; k++) words[k].hl = true; hits++; break; }
    }
  }
  return hits;
}

function render(words, cls) {
  let html = '', open = false, lastN = null;
  for (const t of words) {
    if (open && !t.hl) { html += '</span>'; open = false; }
    if (lastN !== null) html += t.n !== lastN ? ' * ' : ' ';
    if (t.hl && !open) { html += `<span class="${cls}">`; open = true; }
    html += t.w + t.tail;
    lastN = t.n;
  }
  return open ? html + '</span>' : html;
}

function main() {
  const src = fs.readFileSync(HTML, 'utf8');
  const a = src.indexOf(START) + START.length;
  const b = src.indexOf('\n};', a) + 2;
  const data = JSON.parse(src.slice(a, b));
  const clusters = Object.values(data).flatMap(s => s.clusters);

  for (const [id, i, s, from, to, ...phrases] of VERSES) {
    const c = clusters.find(x => x.id === id);
    const v = c && c.verses[i];
    if (!v) throw new Error(`no verse ${id}#${i}`);
    const words = rangeWords(s, from, to);
    for (const p of phrases) if (!markPhrase(words, p)) throw new Error(`${id}#${i}: «${p}» not in ${s}:${from}-${to}`);
    const cls = ((v.html || v.textHtml || '').match(/class="([^"]*)"/) || [])[1] || 'diff-token';
    const html = render(words, cls);
    v.ayah = from === to ? from : `${from} - ${to}`;
    for (const k of ['html', 'textHtml']) if (k in v) v[k] = html;
    if (typeof v.text === 'string') v.text = html.replace(/<[^>]+>/g, '');
    if (Array.isArray(v.tokens)) v.tokens = [...html.matchAll(/<span[^>]*>(.*?)<\/span>/g)].map(m => m[1]);
  }

  fs.writeFileSync(HTML, src.slice(0, a) + JSON.stringify(data, null, 4).replace(/\n/g, '\r\n') + src.slice(b));
  console.log(`rebuilt ${VERSES.length} verses`);
}

if (require.main === module) main();
module.exports = { VERSES, rangeWords, markPhrase, render };
