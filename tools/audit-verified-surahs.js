// Exhaustive 10-point scholarly & structural integrity audit across all 6 verified Long Surahs (233 clusters)
const fs = require('fs');
const path = require('path');

const REPO = 'C:/Users/melwa/OneDrive/Documents/GitHub/mutashabihat-app';
const data = JSON.parse(fs.readFileSync(path.join(REPO, 'data/surahs.json'), 'utf8'));
const quran = JSON.parse(fs.readFileSync(path.join(REPO, 'quran_cache.json'), 'utf8'));

const SIX = [
  { key: 'baqarah', num: 2, ar: 'البقرة' },
  { key: 'aal_imran', num: 3, ar: 'آل عمران' },
  { key: 'nisa', num: 4, ar: 'النساء' },
  { key: 'maidah', num: 5, ar: 'المائدة' },
  { key: 'anam', num: 6, ar: 'الأنعام' },
  { key: 'araf', num: 7, ar: 'الأعراف' },
];

// Build surah name -> surah num lookup
const surahMap = new Map();
function cleanSurah(s) {
  return String(s || '')
    .replace(/ا\u0653/g, 'آ')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/ٱ/g, 'ا')
    .replace(/^سورة\s+/, '')
    .replace(/^ال عمران$/, 'آل عمران')
    .replace(/^سبإ$/, 'سبأ')
    .trim();
}
for (let i = 1; i <= 114; i++) {
  const n = cleanSurah(quran[String(i)].name);
  surahMap.set(n, i);
  if (n === 'التوبة') surahMap.set('براءة', 9);
  if (n === 'سبأ') surahMap.set('سبإ', 34);
  if (n === 'إبراهيم') surahMap.set('ابراهيم', 14);
  if (n === 'الإسراء') surahMap.set('الاسراء', 17);
  if (n === 'الأنبياء') surahMap.set('الانبياء', 21);
  if (n === 'الأعراف') surahMap.set('الاعراف', 7);
  if (n === 'الأنعام') surahMap.set('الانعام', 6);
  if (n === 'الأنفال') surahMap.set('الانفال', 8);
  if (n === 'الأحزاب') surahMap.set('الاحزاب', 33);
  if (n === 'الأحقاف') surahMap.set('الاحقاف', 46);
  if (n === 'آل عمران') surahMap.set('ال عمران', 3);
}

const allSurahNames = [...surahMap.keys()].sort((a, b) => b.length - a.length);
const surahRegex = new RegExp(`(?:^|[\\s(\\[،و«])(${allSurahNames.map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?:\\s*[:\\[\\(]\\s*([\\d،و\\-\\s]+))`, 'g');

const findings = {
  singleVerse: [],
  dupVerseInCluster: [],
  locationMismatch: [],
  anchorMissing: [],
  dabitMissingSurahAyah: [],
  subtitleMissingSurahAyah: [],
  countWordMismatch: [],
  dupClusterPair: [],
  quizIssues: [],
  emptyHighlight: [],
};

for (const s of SIX) {
  const clusters = data[s.key].clusters;
  const pairSigs = new Map();

  for (const c of clusters) {
    const vList = c.verses || [];
    const vKeys = vList.map(v => `${cleanSurah(v.surah)}:${v.ayah}`);
    const vSet = new Set(vKeys);
    const vSurahs = new Set(vList.map(v => cleanSurah(v.surah)));

    // 1. Single verse check
    if (vList.length < 2) {
      findings.singleVerse.push({ surah: s.key, id: c.id, title: c.title, verses: vKeys });
    }

    // 2. Duplicate verse inside same cluster
    if (vSet.size !== vKeys.length) {
      findings.dupVerseInCluster.push({ surah: s.key, id: c.id, verses: vKeys });
    }

    // 3. Location check
    const expectedLoc = vSurahs.size <= 1 ? 'intra' : vSurahs.size === 2 ? 'pair' : 'multi';
    if (c.location !== expectedLoc) {
      findings.locationMismatch.push({ surah: s.key, id: c.id, has: c.location, expected: expectedLoc, surahs: [...vSurahs] });
    }

    // 4. Anchor ayah present in verses?
    if (!vSet.has(`${s.ar}:${c.anchorAyah}`)) {
      findings.anchorMissing.push({ surah: s.key, id: c.id, anchorAyah: c.anchorAyah, verses: vKeys });
    }

    // 5. Surah:Ayah references in title / subtitle / dabit missing from verses
    for (const [fieldName, bucket] of [['subtitle', findings.subtitleMissingSurahAyah], ['dabit', findings.dabitMissingSurahAyah]]) {
      const txt = c[fieldName] || '';
      const missing = [];
      let m;
      surahRegex.lastIndex = 0;
      while ((m = surahRegex.exec(txt)) !== null) {
        const sName = cleanSurah(m[1]);
        const sNum = surahMap.get(sName);
        if (!sNum) continue;
        const canonicalName = cleanSurah(quran[String(sNum)].name);
        // Extract numbers from m[2] (stop at first non-digit-range punctuation)
        const nums = [...m[2].matchAll(/\d+/g)].map(x => Number(x[0]));
        for (const num of nums) {
          if (num >= 1 && num <= quran[String(sNum)].ayahs.length) {
            if (!vSet.has(`${canonicalName}:${num}`)) {
              missing.push(`${canonicalName}:${num}`);
            }
          }
        }
      }
      if (missing.length) {
        bucket.push({ surah: s.key, id: c.id, title: c.title, missing: [...new Set(missing)], has: vKeys });
      }
    }

    // 6. Arabic count words in title/subtitle/dabit mentioning "سور" or "مواضع"
    const countPats = [
      [/(\bالست\b|ستّ سور|ست سور|ستة مواضع|المواضع الست|السور الست)/, 6],
      [/(\bالسبع\b|سبع سور|سبعة مواضع|المواضع السبع|السور السبع)/, 7],
      [/(\bالخمس\b|خمس سور|خمسة مواضع|المواضع الخمس|السور الخمس)/, 5],
      [/(\bالأربع\b|أربع سور|أربعة مواضع|المواضع الأربع|السور الأربع)/, 4],
      [/(\bالثلاث\b|ثلاث سور|ثلاثة مواضع|المواضع الثلاث|السور الثلاث|ثلاثية)/, 3],
      [/(\bالثمان\b|ثماني سور|ثمانية مواضع|المواضع الثمان)/, 8],
    ];
    for (const [re, n] of countPats) {
      const hitField = re.test(c.title) ? 'title' : re.test(c.subtitle || '') ? 'subtitle' : re.test(c.dabit || '') ? 'dabit' : null;
      if (hitField && vList.length < n) {
        findings.countWordMismatch.push({ surah: s.key, id: c.id, field: hitField, expectedAtLeast: n, actual: vList.length, title: c.title, verses: vKeys });
        break;
      }
    }

    // 7. Duplicate verse-set within same surah
    const sig = [...vSet].sort().join('|');
    if (pairSigs.has(sig)) {
      findings.dupClusterPair.push({ surah: s.key, ids: [pairSigs.get(sig), c.id], sig });
    } else {
      pairSigs.set(sig, c.id);
    }

    // 8. Quiz integrity
    if (!c.quiz || !c.quiz.promptDisplay || !c.quiz.correctOption || !c.quiz.wrongOption || c.quiz.correctOption === c.quiz.wrongOption) {
      findings.quizIssues.push({ surah: s.key, id: c.id });
    }

    // 9. Empty highlight check
    for (const v of vList) {
      if (!String(v.html || '').includes('diff-token')) {
        findings.emptyHighlight.push({ surah: s.key, id: c.id, ref: `${v.surah}:${v.ayah}` });
      }
    }
  }
}

console.log('=== DEEP 10-POINT INTEGRITY AUDIT SUMMARY ===');
for (const [k, arr] of Object.entries(findings)) {
  console.log(`\n[${k}]: ${arr.length}`);
  for (const item of arr) console.log('  ', JSON.stringify(item));
}
