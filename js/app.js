// === متغيرات المحرك المعرفي ثلاثي الأبعاد (Perspective Engine) ===
let currentMode = 'surah'; // 'surah' | 'juz' | 'quran'
let selectedJuz = 1;
let juzSubFilter = 'all'; // 'all' | 'intra' | 'cross'
let quranAtlasFamily = 'all';

// بيانات الأجزاء الثلاثين
const JUZ_METADATA = [
    { num: 1, name: "الجزء الأول", startAyah: "الم", surah: "البقرة", page: 1 },
    { num: 2, name: "الجزء الثاني", startAyah: "سَيَقُولُ", surah: "البقرة", page: 22 },
    { num: 3, name: "الجزء الثالث", startAyah: "تِلْكَ الرُّسُلُ", surah: "البقرة", page: 42 },
    { num: 4, name: "الجزء الرابع", startAyah: "لَنْ تَنَالُوا", surah: "آل عمران", page: 62 },
    { num: 5, name: "الجزء الخامس", startAyah: "وَالْمُحْصَنَاتُ", surah: "النساء", page: 82 },
    { num: 6, name: "الجزء السادس", startAyah: "لَا يُحِبُّ اللَّهُ", surah: "النساء", page: 102 },
    { num: 7, name: "الجزء السابع", startAyah: "وَإِذَا سَمِعُوا", surah: "المائدة", page: 122 },
    { num: 8, name: "الجزء الثامن", startAyah: "وَلَوْ أَنَّنَا", surah: "الأنعام", page: 142 },
    { num: 9, name: "الجزء التاسع", startAyah: "قَالَ الْمَلَأُ", surah: "الأعراف", page: 162 },
    { num: 10, name: "الجزء العاشر", startAyah: "وَاعْلَمُوا", surah: "الأنفال", page: 182 },
    { num: 11, name: "الجزء الحادي عشر", startAyah: "يَعْتَذِرُونَ", surah: "التوبة", page: 202 },
    { num: 12, name: "الجزء الثاني عشر", startAyah: "وَمَا مِنْ دَابَّةٍ", surah: "هود", page: 222 },
    { num: 13, name: "الجزء الثالث عشر", startAyah: "وَمَا أُبَرِّئُ", surah: "يوسف", page: 242 },
    { num: 14, name: "الجزء الرابع عشر", startAyah: "رُبَمَا", surah: "الحجر", page: 262 },
    { num: 15, name: "الجزء الخامس عشر", startAyah: "سُبْحَانَ الَّذِي", surah: "الإسراء", page: 282 },
    { num: 16, name: "الجزء السادس عشر", startAyah: "قَالَ أَلَمْ", surah: "الكهف", page: 302 },
    { num: 17, name: "الجزء السابع عشر", startAyah: "اقْتَرَبَ لِلنَّاسِ", surah: "الأنبياء", page: 322 },
    { num: 18, name: "الجزء الثامن عشر", startAyah: "قَدْ أَفْلَحَ", surah: "المؤمنون", page: 342 },
    { num: 19, name: "الجزء التاسع عشر", startAyah: "وَقَالَ الَّذِينَ", surah: "الفرقان", page: 362 },
    { num: 20, name: "الجزء العشرون", startAyah: "فَمَا كَانَ", surah: "النمل", page: 382 },
    { num: 21, name: "الجزء الحادي والعشرون", startAyah: "وَلَا تُجَادِلُوا", surah: "العنكبوت", page: 402 },
    { num: 22, name: "الجزء الثاني والعشرون", startAyah: "وَمَنْ يَقْنُتْ", surah: "الأحزاب", page: 422 },
    { num: 23, name: "الجزء الثالث والعشرون", startAyah: "وَمَا أَنْزَلْنَا", surah: "يس", page: 442 },
    { num: 24, name: "الجزء الرابع والعشرون", startAyah: "فَمَنْ أَظْلَمُ", surah: "الزمر", page: 462 },
    { num: 25, name: "الجزء الخامس والعشرون", startAyah: "إِلَيْهِ يُرَدُّ", surah: "فصلت", page: 482 },
    { num: 26, name: "الجزء السادس والعشرون", startAyah: "حـم", surah: "الأحقاف", page: 502 },
    { num: 27, name: "الجزء السابع والعشرون", startAyah: "قَالَ فَمَا خَطْبُكُمْ", surah: "الذاريات", page: 522 },
    { num: 28, name: "الجزء الثامن والعشرون", startAyah: "قَدْ سَمِعَ اللَّهُ", surah: "المجادلة", page: 542 },
    { num: 29, name: "الجزء التاسع والعشرون", startAyah: "تَبَارَكَ الَّذِي", surah: "الملك", page: 562 },
    { num: 30, name: "الجزء الثلاثون", startAyah: "عَمَّ يَتَسَاءَلُونَ", surah: "النبأ", page: 582 }
];

// عائلات أطلس المتشابهات الكبرى للقرآن كاملاً
const ATLAS_FAMILIES = [
    { id: 'all', name: 'الكل في القرآن (2,401)', icon: 'fa-globe', keywords: [] },
    { id: 'hamd', name: 'خماسية فواتح الحمد', icon: 'fa-hand-holding-heart', keywords: ['الحمد لله', 'فواتح الحمد'] },
    { id: 'musabbihat', name: 'سباعية المسبحات', icon: 'fa-star-and-crescent', keywords: ['سبح', 'يسبح', 'المسبحات'] },
    { id: 'subhanahu', name: 'عائلة التنزيه (سبحانه)', icon: 'fa-shield-halved', keywords: ['سبحانه', 'تعالى عما'] },
    { id: 'basir_khabir', name: 'عائلة (بصير / خبير)', icon: 'fa-scale-balanced', keywords: ['بصير', 'خبير', 'عليم خبير'] },
    { id: 'tajri_tahtaha', name: 'عائلة (تجري تحتها الأنهار)', icon: 'fa-water', keywords: ['تجري من تحتها', 'تجري تحتها'] },
    { id: 'yaqtulun', name: 'عائلة (يقتلون النبيين)', icon: 'fa-book-quran', keywords: ['يقتلون', 'النبيين', 'الأنبياء', 'بغير حق'] },
    { id: 'waman_adhlam', name: 'عائلة (ومن أظلم)', icon: 'fa-feather-pointed', keywords: ['ومن أظلم', 'افترى على الله'] }
];

// =========================================================================
// المنظومة المعيارية الصارمة لحدود الأجزاء وترتيب سور المصحف الشريف
// (The Canonical Quranic Structure Engine)
// =========================================================================

const JUZ_BOUNDARIES = [
    { juz: 1, startSurah: 1, startAyah: 1, endSurah: 2, endAyah: 141, startPage: 1, endPage: 21 },
    { juz: 2, startSurah: 2, startAyah: 142, endSurah: 2, endAyah: 252, startPage: 22, endPage: 41 },
    { juz: 3, startSurah: 2, startAyah: 253, endSurah: 3, endAyah: 92, startPage: 42, endPage: 61 },
    { juz: 4, startSurah: 3, startAyah: 93, endSurah: 4, endAyah: 23, startPage: 62, endPage: 81 },
    { juz: 5, startSurah: 4, startAyah: 24, endSurah: 4, endAyah: 147, startPage: 82, endPage: 101 },
    { juz: 6, startSurah: 4, startAyah: 148, endSurah: 5, endAyah: 81, startPage: 102, endPage: 121 },
    { juz: 7, startSurah: 5, startAyah: 82, endSurah: 6, endAyah: 110, startPage: 122, endPage: 141 },
    { juz: 8, startSurah: 6, startAyah: 111, endSurah: 7, endAyah: 87, startPage: 142, endPage: 161 },
    { juz: 9, startSurah: 7, startAyah: 88, endSurah: 8, endAyah: 40, startPage: 162, endPage: 181 },
    { juz: 10, startSurah: 8, startAyah: 41, endSurah: 9, endAyah: 92, startPage: 182, endPage: 201 },
    { juz: 11, startSurah: 9, startAyah: 93, endSurah: 11, endAyah: 5, startPage: 202, endPage: 221 },
    { juz: 12, startSurah: 11, startAyah: 6, endSurah: 12, endAyah: 52, startPage: 222, endPage: 241 },
    { juz: 13, startSurah: 12, startAyah: 53, endSurah: 14, endAyah: 52, startPage: 242, endPage: 261 },
    { juz: 14, startSurah: 15, startAyah: 1, endSurah: 16, endAyah: 128, startPage: 262, endPage: 281 },
    { juz: 15, startSurah: 17, startAyah: 1, endSurah: 18, endAyah: 74, startPage: 282, endPage: 301 },
    { juz: 16, startSurah: 18, startAyah: 75, endSurah: 20, endAyah: 135, startPage: 302, endPage: 321 },
    { juz: 17, startSurah: 21, startAyah: 1, endSurah: 22, endAyah: 78, startPage: 322, endPage: 341 },
    { juz: 18, startSurah: 23, startAyah: 1, endSurah: 25, endAyah: 20, startPage: 342, endPage: 361 },
    { juz: 19, startSurah: 25, startAyah: 21, endSurah: 27, endAyah: 55, startPage: 362, endPage: 381 },
    { juz: 20, startSurah: 27, startAyah: 56, endSurah: 29, endAyah: 45, startPage: 382, endPage: 401 },
    { juz: 21, startSurah: 29, startAyah: 46, endSurah: 33, endAyah: 30, startPage: 402, endPage: 421 },
    { juz: 22, startSurah: 33, startAyah: 31, endSurah: 36, endAyah: 27, startPage: 422, endPage: 441 },
    { juz: 23, startSurah: 36, startAyah: 28, endSurah: 39, endAyah: 31, startPage: 442, endPage: 461 },
    { juz: 24, startSurah: 39, startAyah: 32, endSurah: 41, endAyah: 46, startPage: 462, endPage: 481 },
    { juz: 25, startSurah: 41, startAyah: 47, endSurah: 45, endAyah: 37, startPage: 482, endPage: 501 },
    { juz: 26, startSurah: 46, startAyah: 1, endSurah: 51, endAyah: 30, startPage: 502, endPage: 521 },
    { juz: 27, startSurah: 51, startAyah: 31, endSurah: 57, endAyah: 29, startPage: 522, endPage: 541 },
    { juz: 28, startSurah: 58, startAyah: 1, endSurah: 66, endAyah: 12, startPage: 542, endPage: 561 },
    { juz: 29, startSurah: 67, startAyah: 1, endSurah: 77, endAyah: 50, startPage: 562, endPage: 581 },
    { juz: 30, startSurah: 78, startAyah: 1, endSurah: 114, endAyah: 6, startPage: 582, endPage: 604 }
];

const SURAH_ORDER = {
    "fatihah": 1, "الفاتحة": 1,
    "baqarah": 2, "البقرة": 2,
    "aal_imran": 3, "آل عمران": 3, "ال عمران": 3,
    "nisa": 4, "النساء": 4,
    "maidah": 5, "المائدة": 5,
    "anam": 6, "الأنعام": 6, "الانعام": 6,
    "araf": 7, "الأعراف": 7, "الاعراف": 7,
    "anfal": 8, "الأنفال": 8, "الانفال": 8,
    "tawbah": 9, "التوبة": 9,
    "yunus": 10, "يونس": 10,
    "hud": 11, "هود": 11,
    "yusuf": 12, "يوسف": 12,
    "rad": 13, "الرعد": 13,
    "ibrahim": 14, "إبراهيم": 14, "ابراهيم": 14,
    "hijr": 15, "الحجر": 15,
    "nahl": 16, "النحل": 16,
    "isra": 17, "الإسراء": 17, "الاسراء": 17,
    "kahf": 18, "الكهف": 18,
    "maryam": 19, "مريم": 19,
    "taha": 20, "طه": 20,
    "anbiya": 21, "الأنبياء": 21, "الانبياء": 21,
    "hajj": 22, "الحج": 22,
    "muminun": 23, "المؤمنون": 23,
    "nur": 24, "النور": 24,
    "furqan": 25, "الفرقان": 25,
    "shuara": 26, "الشعراء": 26,
    "naml": 27, "النمل": 27,
    "qasas": 28, "القصص": 28,
    "ankabut": 29, "العنكبوت": 29,
    "rum": 30, "الروم": 30,
    "luqman": 31, "لقمان": 31,
    "sajdah": 32, "السجدة": 32,
    "ahzab": 33, "الأحزاب": 33, "الاحزاب": 33,
    "saba": 34, "سبأ": 34, "سبا": 34,
    "fatir": 35, "فاطر": 35,
    "yasin": 36, "يس": 36,
    "saffat": 37, "الصافات": 37,
    "sad": 38, "ص": 38,
    "zumar": 39, "الزمر": 39,
    "ghafir": 40, "غافر": 40,
    "fussilat": 41, "فصلت": 41,
    "shura": 42, "الشورى": 42,
    "zukhruf": 43, "الزخرف": 43,
    "dukhan": 44, "الدخان": 44,
    "jathiyah": 45, "الجاثية": 45,
    "ahqaf": 46, "الأحقاف": 46, "الاحقاف": 46,
    "muhammad": 47, "محمد": 47,
    "fath": 48, "الفتح": 48,
    "hujurat": 49, "الحجرات": 49,
    "qaf": 50, "ق": 50,
    "dhariyat": 51, "الذاريات": 51,
    "tur": 52, "الطور": 52,
    "najm": 53, "النجم": 53,
    "qamar": 54, "القمر": 54,
    "rahman": 55, "الرحمن": 55,
    "waqiah": 56, "الواقعة": 56,
    "hadid": 57, "الحديد": 57,
    "mujadilah": 58, "المجادلة": 58,
    "hashr": 59, "الحشر": 59,
    "mumtahanah": 60, "الممتحنة": 60,
    "saff": 61, "الصف": 61,
    "jumuah": 62, "الجمعة": 62,
    "munafiqun": 63, "المنافقون": 63,
    "taghabun": 64, "التغابن": 64,
    "talaq": 65, "الطلاق": 65,
    "tahrim": 66, "التحريم": 66,
    "mulk": 67, "الملك": 67,
    "qalam": 68, "القلم": 68,
    "haqqah": 69, "الحاقة": 69,
    "maarij": 70, "المعارج": 70,
    "nuh": 71, "نوح": 71,
    "jinn": 72, "الجن": 72,
    "muzzammil": 73, "المزمل": 73,
    "muddaththir": 74, "المدثر": 74,
    "qiyamah": 75, "القيامة": 75,
    "insan": 76, "الإنسان": 76, "الانسان": 76,
    "mursalat": 77, "المرسلات": 77,
    "naba": 78, "النبأ": 78, "النبا": 78,
    "naziat": 79, "النازعات": 79,
    "abas": 80, "عبس": 80,
    "takwir": 81, "التكوير": 81,
    "infitar": 82, "الانفطار": 82,
    "mutaffifin": 83, "المطففين": 83,
    "inshiqaq": 84, "الانشقاق": 84,
    "burooj": 85, "البروج": 85,
    "tariq": 86, "الطارق": 86,
    "ala": 87, "الأعلى": 87, "الاعلى": 87,
    "ghashiyah": 88, "الغاشية": 88,
    "fajr": 89, "الفجر": 89,
    "balad": 90, "البلد": 90,
    "shams": 91, "الشمس": 91,
    "layl": 92, "الليل": 92,
    "duha": 93, "الضحى": 93,
    "sharh": 94, "الشرح": 94,
    "teen": 95, "التين": 95,
    "alaq": 96, "العلق": 96,
    "qadr": 97, "القدر": 97,
    "bayyinah": 98, "البينة": 98,
    "zalzalah": 99, "الزلزلة": 99,
    "adiyat": 100, "العاديات": 100,
    "qariah": 101, "القارعة": 101,
    "takathur": 102, "التكاثر": 102,
    "asr": 103, "العصر": 103,
    "humazah": 104, "الهمزة": 104,
    "fil": 105, "الفيل": 105,
    "quraysh": 106, "قريش": 106,
    "maaun": 107, "الماعون": 107,
    "kawthar": 108, "الكوثر": 108,
    "kafiroon": 109, "الكافرون": 109,
    "nasr": 110, "النصر": 110,
    "masad": 111, "المسد": 111,
    "ikhlas": 112, "الإخلاص": 112, "الاخلاص": 112,
    "falaq": 113, "الفلق": 113,
    "nas": 114, "الناس": 114
};

function getSurahCanonicalNum(surahIdentifier, fallbackKey) {
    if (typeof surahIdentifier === 'number') return surahIdentifier;
    if (typeof surahIdentifier === 'string') {
        const clean = surahIdentifier.replace(/^سورة\s+/, '').trim();
        if (SURAH_ORDER[clean]) return SURAH_ORDER[clean];
        if (SURAH_ORDER[surahIdentifier]) return SURAH_ORDER[surahIdentifier];
    }
    if (fallbackKey && SURAH_ORDER[fallbackKey]) return SURAH_ORDER[fallbackKey];
    return 1;
}

function getCanonicalAyahNum(ayahVal) {
    if (typeof ayahVal === 'number') return ayahVal;
    if (typeof ayahVal === 'string') {
        const m = ayahVal.match(/\d+/);
        if (m) return parseInt(m[0], 10);
    }
    return 1;
}

function getCanonicalJuz(surahIdentifier, ayahNum, pageNum) {
    const p = Number(pageNum);
    if (p && p >= 1 && p <= 604) {
        for (let i = 0; i < JUZ_BOUNDARIES.length; i++) {
            const b = JUZ_BOUNDARIES[i];
            if (p >= b.startPage && p <= b.endPage) return b.juz;
        }
    }
    const sNum = getSurahCanonicalNum(surahIdentifier, null);
    const aNum = getCanonicalAyahNum(ayahNum);

    for (let i = 0; i < JUZ_BOUNDARIES.length; i++) {
        const b = JUZ_BOUNDARIES[i];
        if (sNum > b.startSurah && sNum < b.endSurah) return b.juz;
        if (sNum === b.startSurah && sNum === b.endSurah) {
            if (aNum >= b.startAyah && aNum <= b.endAyah) return b.juz;
        } else if (sNum === b.startSurah) {
            if (aNum >= b.startAyah) return b.juz;
        } else if (sNum === b.endSurah) {
            if (aNum <= b.endAyah) return b.juz;
        }
    }
    return 1;
}

function getVerseJuz(v) {
    if (!v) return 1;
    const sName = v.surahName || v.surah;
    return getCanonicalJuz(sName, v.ayah, v.page);
}

// مفتاح الترتيب الزمني القرآني التصاعدي المسترسل
function getVerseSortOrder(v, parentSurahKey) {
    const sName = v.surahName || v.surah || parentSurahKey;
    const sNum = getSurahCanonicalNum(sName, parentSurahKey);
    const pNum = Number(v.page) || 0;
    const aNum = getCanonicalAyahNum(v.ayah);
    return sNum * 1000000 + pNum * 1000 + aNum;
}

// =========================================================================
// 1. محرك مصحف الأجزاء (Juz Engine): يبدأ دائماً بآية الجزء ويرتبها مصحفياً
// =========================================================================
function getJuzClusters(juzNum, filter = 'all') {
    const list = [];
    for (const sKey of Object.keys(surahsData)) {
        const surah = surahsData[sKey];
        for (const c of surah.clusters) {
            // الآيات التابعة لهذا الجزء فعلياً
            const juzVerses = c.verses.filter(v => {
                const sName = v.surahName || v.surah || surah.name;
                return getCanonicalJuz(sName, v.ayah, v.page) === juzNum;
            });

            if (juzVerses.length > 0) {
                // ترتيب آيات الموضع بحيث تبدأ العرض دائماً بآية هذا الجزء المحوري أولاً
                const sortedVerses = [...c.verses].sort((v1, v2) => {
                    const s1 = v1.surahName || v1.surah || surah.name;
                    const s2 = v2.surahName || v2.surah || surah.name;
                    const in1 = getCanonicalJuz(s1, v1.ayah, v1.page) === juzNum ? 0 : 1;
                    const in2 = getCanonicalJuz(s2, v2.ayah, v2.page) === juzNum ? 0 : 1;
                    if (in1 !== in2) return in1 - in2;
                    return getVerseSortOrder(v1, sKey) - getVerseSortOrder(v2, sKey);
                });

                const targetVerse = sortedVerses[0];
                const sortKey = getVerseSortOrder(targetVerse, sKey);

                const allVersesJuz = c.verses.map(v => {
                    const s = v.surahName || v.surah || surah.name;
                    return getCanonicalJuz(s, v.ayah, v.page);
                });
                const isIntra = allVersesJuz.every(j => j === juzNum);
                const otherJuz = [...new Set(allVersesJuz.filter(j => j !== juzNum))];

                const enriched = Object.assign({}, c, {
                    surahKey: sKey,
                    surahName: surah.name,
                    primaryJuz: juzNum,
                    isIntraJuz: isIntra,
                    isCrossJuz: !isIntra,
                    otherJuz: otherJuz,
                    targetVerse: targetVerse,
                    verses: sortedVerses,
                    juzAyah: getCanonicalAyahNum(targetVerse.ayah),
                    juzPage: Number(targetVerse.page) || 0,
                    sortKey: sortKey
                });

                if (filter === 'intra' && !isIntra) continue;
                if (filter === 'cross' && isIntra) continue;
                list.push(enriched);
            }
        }
    }

    // ترتيب مواضع الجزء ترتيباً مصحفياً دقيقاً حسب تسلسل التلاوة داخل الجزء (رقم الصفحة ثم رقم الآية)
    list.sort((a, b) => a.sortKey - b.sortKey);
    return list;
}

// =========================================================================
// 2. محرك أطلس القرآن كاملاً (Whole Quran Atlas Engine): تسلسل مصحفي متصل 100%
// =========================================================================
function getQuranAtlasClusters(familyId = 'all') {
    const list = [];
    const fam = ATLAS_FAMILIES.find(f => f.id === familyId) || ATLAS_FAMILIES[0];
    
    for (const sKey of Object.keys(surahsData)) {
        const surah = surahsData[sKey];
        for (const c of surah.clusters) {
            let matches = false;
            if (fam.id === 'all') {
                matches = true;
            } else {
                const fullText = (c.title + ' ' + c.category + ' ' + c.rule + ' ' + (c.dabit || '')).toLowerCase();
                matches = fam.keywords.some(kw => fullText.includes(kw));
            }
            if (matches) {
                // ترتيب آيات الموضع تسلسلياً بحيث تبدأ بأسبق آية وردت في المصحف الشريف
                const sortedVerses = [...c.verses].sort((v1, v2) => {
                    return getVerseSortOrder(v1, sKey) - getVerseSortOrder(v2, sKey);
                });
                const targetVerse = sortedVerses[0];
                const sortKey = getVerseSortOrder(targetVerse, sKey);
                const vJuz = getCanonicalJuz(targetVerse.surahName || targetVerse.surah || sKey, targetVerse.ayah, targetVerse.page);

                list.push(Object.assign({}, c, {
                    surahKey: sKey,
                    surahName: surah.name,
                    primaryJuz: vJuz,
                    targetVerse: targetVerse,
                    verses: sortedVerses,
                    juzAyah: getCanonicalAyahNum(targetVerse.ayah),
                    juzPage: Number(targetVerse.page) || 0,
                    sortKey: sortKey
                }));
            }
        }
    }

    // ترتيب أطلس القرآن كاملاً من الفاتحة إلى الناس تسلسلياً
    list.sort((a, b) => a.sortKey - b.sortKey);
    return list;
}

function buildJuzRibbon() {
    const track = document.getElementById('juzChipsTrack');
    if (!track) return;
    track.innerHTML = '';
    
    JUZ_METADATA.forEach(j => {
        const btn = document.createElement('button');
        btn.className = `juz-chip-btn ${j.num === selectedJuz ? 'active' : ''}`;
        btn.id = `juz-btn-${j.num}`;
        btn.onclick = () => switchJuz(j.num);
        btn.innerHTML = `<span>الجزء ${j.num}</span><span class="juz-chip-sub">${j.startAyah} (${j.surah})</span>`;
        track.appendChild(btn);
    });

    updateJuzCounts();
}

function updateJuzCounts() {
    const all = getJuzClusters(selectedJuz, 'all');
    const intra = getJuzClusters(selectedJuz, 'intra');
    const cross = getJuzClusters(selectedJuz, 'cross');
    
    const elAll = document.getElementById('juzCountAll');
    const elIntra = document.getElementById('juzCountIntra');
    const elCross = document.getElementById('juzCountCross');
    if (elAll) elAll.textContent = all.length;
    if (elIntra) elIntra.textContent = intra.length;
    if (elCross) elCross.textContent = cross.length;
}

function buildAtlasRibbon() {
    const track = document.getElementById('atlasFamiliesTrack');
    if (!track) return;
    track.innerHTML = '';

    ATLAS_FAMILIES.forEach(fam => {
        const btn = document.createElement('button');
        btn.className = `atlas-family-btn ${fam.id === quranAtlasFamily ? 'active' : ''}`;
        btn.id = `atlas-fam-${fam.id}`;
        btn.onclick = () => setAtlasFamily(fam.id, btn);
        btn.innerHTML = `<i class="fa-solid ${fam.icon}"></i> ${fam.name}`;
        track.appendChild(btn);
    });
}

let currentSurah = 'baqarah';
let activeIndex = 0;
let isDimmed = false;
let currentFontSize = 1.65;


// --- إدارة مظهر المنظومة (Dark / Light Theme) ---
let currentAppTheme = 'dark';
try {
    const savedTheme = localStorage.getItem('miraj_theme');
    if (savedTheme) currentAppTheme = savedTheme;
} catch(e) {}

function applyAppTheme(theme) {
    currentAppTheme = theme;
    if (document.body) {
        if (theme === 'light') {
            document.body.classList.add('light-theme');
        } else {
            document.body.classList.remove('light-theme');
        }
    }

    const btnQuick = document.getElementById('btnThemeQuick');
    if (btnQuick) {
        btnQuick.innerHTML = theme === 'light' ? '<i class="fa-solid fa-moon"></i>' : '<i class="fa-solid fa-sun"></i>';
        btnQuick.title = theme === 'light' ? 'التحويل للوضع الداكن (الليلي)' : 'التحويل للوضع الفاتح (النهاري)';
    }

    const btnD = document.getElementById('btnThemeDark');
    const btnL = document.getElementById('btnThemeLight');
    if (btnD && btnL) {
        btnD.classList.toggle('active', theme === 'dark');
        btnL.classList.toggle('active', theme === 'light');
    }

    try {
        localStorage.setItem('miraj_theme', theme);
    } catch(e) {}
}

function setAppTheme(theme) {
    applyAppTheme(theme);
}

function toggleThemeQuick() {
    applyAppTheme(currentAppTheme === 'light' ? 'dark' : 'light');
}

// --- التحكم بالشاشات الثانوية المنبثقة المنفصلة ---


// --- التحكم بالشاشات الثانوية المنبثقة المستقلة بدقة متناهية ---
function openUserGuideModal() {
    const s = document.getElementById('settingsModal');
    if (s) s.style.display = 'none';
    const m = document.getElementById('userGuideModal');
    if (m) {
        m.style.display = 'flex';
        m.style.zIndex = '1080';
    }
}

function closeUserGuideModal() {
    const m = document.getElementById('userGuideModal');
    if (m) m.style.display = 'none';
}

function backToSettingsFromGuide() {
    closeUserGuideModal();
    openSettingsModal();
}

function openAppImportanceModal() {
    const s = document.getElementById('settingsModal');
    if (s) s.style.display = 'none';
    const m = document.getElementById('appImportanceModal');
    if (m) {
        m.style.display = 'flex';
        m.style.zIndex = '1080';
    }
}

function closeAppImportanceModal() {
    const m = document.getElementById('appImportanceModal');
    if (m) m.style.display = 'none';
}

function backToSettingsFromImportance() {
    closeAppImportanceModal();
    openSettingsModal();
}

function openAppSourcesModal() {
    const s = document.getElementById('settingsModal');
    if (s) s.style.display = 'none';
    const m = document.getElementById('appSourcesModal');
    if (m) {
        m.style.display = 'flex';
        m.style.zIndex = '1080';
    }
}

function closeAppSourcesModal() {
    const m = document.getElementById('appSourcesModal');
    if (m) m.style.display = 'none';
}

function backToSettingsFromSources() {
    closeAppSourcesModal();
    openSettingsModal();
}


async function forceAppRefresh() {
    try {
        if ('serviceWorker' in navigator) {
            const registrations = await navigator.serviceWorker.getRegistrations();
            await Promise.all(registrations.map(reg => reg.unregister()));
        }
        if ('caches' in window) {
            const names = await caches.keys();
            await Promise.all(names.map(name => caches.delete(name)));
        }
    } catch (e) {
        console.error('Force refresh error:', e);
    }
    const cleanUrl = window.location.origin + window.location.pathname;
    window.location.replace(cleanUrl + '?v=' + Date.now());
}


// مزامنة تلقائية لجميع المسائل: تضمن التطابق التام 100% بين كفات الميزان وبطاقات الآيات
function synchronizeAllClustersWithScale() {
    if (typeof surahsData === 'undefined') return;
    for (const [sId, sData] of Object.entries(surahsData)) {
        if (!sData.clusters) continue;
        sData.clusters.forEach(c => {
            if (!c.scale || !c.verses || c.scale.length <= c.verses.length) return;
            
            c.scale.forEach((s, sIdx) => {
                const sText = s.word || s.text || '';
                const match = sText.match(/^([^s\[:]+(?:\s+[^s\[:]+)?)\s*\[(\d+)(?:-\d+)?\](?::\s*\(([^)]+)\))?/);
                if (match) {
                    const sName = match[1].replace(/^[«"'s]+|[»"'s]+$/g, '').trim();
                    const aNum = parseInt(match[2]);
                    const vText = match[3] ? match[3].trim() : (s.note || sText);

                    const exists = c.verses.some(v => {
                        const vA = parseInt(v.ayah || v.verseNum || 0);
                        const vS = (v.surah || v.surahName || '').replace(/^سورة\s+/, '').trim();
                        return vA === aNum && (vS === '' || isSameSurah(vS, sName));
                    });

                    if (!exists) {
                        const colorClass = sIdx === 0 ? 'token-cyan token-a' : (sIdx === 1 ? 'token-emerald token-b' : 'token-amber token-c');
                        const highlightedHtml = vText.includes('diff-token') ? vText : `<span class="diff-token ${colorClass}">${vText}</span>`;
                        c.verses.push({
                            surah: sName,
                            surahName: sName.startsWith('سورة') ? sName : 'سورة ' + sName,
                            ayah: aNum,
                            pos: `الآية ${aNum}`,
                            quarter: s.weight || s.note || '',
                            page: '—',
                            textHtml: highlightedHtml,
                            html: highlightedHtml,
                            keyPhrase: vText,
                            tokens: [vText],
                            contextNote: s.note || s.weight || `${sName} [${aNum}]`
                        });
                    }
                }
            });
        });
    }
}

function init() {
    synchronizeAllClustersWithScale();
    applyAppTheme(currentAppTheme);
    buildJuzRibbon();
    buildAtlasRibbon();
    renderHorizonChips();
    renderSidebarList(getCurrentClusters());
    loadCluster(0);
}

function getCurrentClusters() {
    if (currentMode === 'juz') {
        return getJuzClusters(selectedJuz, juzSubFilter);
    } else if (currentMode === 'quran') {
        return getQuranAtlasClusters(quranAtlasFamily);
    }
    return surahsData[currentSurah].clusters;
}

function switchSurah(surahKey) {
    currentSurah = surahKey;
    currentMode = 'surah';
    document.querySelectorAll('.tier-btn').forEach(b => b.classList.remove('active'));
    const btnSurah = document.getElementById('tierBtnSurah');
    if (btnSurah) btnSurah.classList.add('active');

    const juzRibbon = document.getElementById('juzNavigationRibbon');
    const juzSubfilters = document.getElementById('juzSubfiltersGroup');
    const atlasRibbon = document.getElementById('quranAtlasRibbon');
    if (juzRibbon) juzRibbon.style.display = 'none';
        if (juzSubfilters) juzSubfilters.style.display = 'none';
    if (atlasRibbon) atlasRibbon.style.display = 'none';

    activeIndex = 0;
    const meta = surahsData[currentSurah];

    const brandEl = document.getElementById('brandSurahTitle');
    if (brandEl) brandEl.textContent = `مِعْرَاجُ الإِتْقَان | مُتَشَابِهَاتُ ${meta.name}`;
    const horizonLabel = document.getElementById('horizonSurahLabel');
    if (horizonLabel) horizonLabel.innerHTML = `<i class="fa-solid fa-route"></i> مسار ${meta.name}:`;

    renderHorizonChips();
    renderSidebarList(getCurrentClusters());
    loadCluster(0);
}

function switchJuz(juzNum) {
    selectedJuz = juzNum;
    const juzSelect = document.getElementById('juzSelectDropdown');
    if (juzSelect) juzSelect.value = String(juzNum);

    document.querySelectorAll('.juz-chip-btn').forEach(b => {
        b.classList.toggle('active', b.id === `juz-btn-${juzNum}`);
    });
    
    const activeChip = document.getElementById(`juz-btn-${juzNum}`);
    if (activeChip) {
        activeChip.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }

    updateJuzCounts();

    const jMeta = JUZ_METADATA[selectedJuz - 1];
    const brandEl = document.getElementById('brandSurahTitle');
    const horizonLabel = document.getElementById('horizonSurahLabel');
    if (brandEl) brandEl.textContent = `مِعْرَاجُ الإِتْقَان | مُتَشَابِهَاتُ ${jMeta.name} • ${jMeta.startAyah} (${jMeta.surah})`;
    if (horizonLabel) horizonLabel.innerHTML = `<i class="fa-solid fa-layer-group"></i> مسار ${jMeta.name}:`;

    activeIndex = 0;
    renderHorizonChips();
    renderSidebarList(getCurrentClusters());
    loadCluster(0);
}

function setJuzSubFilter(filter, btn) {
    juzSubFilter = filter;
    document.querySelectorAll('.juz-top-tab, .juz-filter-tab, .juz-filter-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');

    activeIndex = 0;
    renderHorizonChips();
    renderSidebarList(getCurrentClusters());
    loadCluster(0);
}

function setAtlasFamily(familyId, btn) {
    quranAtlasFamily = familyId;
    document.querySelectorAll('.atlas-family-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');

    activeIndex = 0;
    renderHorizonChips();
    renderSidebarList(getCurrentClusters());
    loadCluster(0);
}

function setTier(tier, btn) {
    currentMode = tier;
    
    // تحديث التبويبات العلوية والسفلية
    document.querySelectorAll('.perspective-tab, .tier-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');

    const tabSurah = document.getElementById('tabModeSurah');
    const tabJuz = document.getElementById('tabModeJuz');
    const tabQuran = document.getElementById('tabModeQuran');
    const btnSurah = document.getElementById('tierBtnSurah');
    const btnJuz = document.getElementById('tierBtnJuz');
    const btnQuran = document.getElementById('tierBtnQuran');

    if (tier === 'surah') {
        if (tabSurah) tabSurah.classList.add('active');
        if (btnSurah) btnSurah.classList.add('active');
    } else if (tier === 'juz') {
        if (tabJuz) tabJuz.classList.add('active');
        if (btnJuz) btnJuz.classList.add('active');
    } else if (tier === 'quran') {
        if (tabQuran) tabQuran.classList.add('active');
        if (btnQuran) btnQuran.classList.add('active');
    }

    const surahSelector = document.getElementById('surahSelectDropdown');
    const surahWrap = surahSelector ? surahSelector.closest('.surah-selector-wrap') : null;
    const juzWrap = document.getElementById('juzSelectorWrap');
    const juzRibbon = document.getElementById('juzNavigationRibbon');
    const juzSubfilters = document.getElementById('juzSubfiltersGroup');
    const atlasRibbon = document.getElementById('quranAtlasRibbon');
    const brandEl = document.getElementById('brandSurahTitle');
    const horizonLabel = document.getElementById('horizonSurahLabel');

    if (tier === 'surah') {
        if (surahWrap) surahWrap.style.display = 'inline-flex';
        if (juzWrap) juzWrap.style.display = 'none';
        if (juzRibbon) juzRibbon.style.display = 'none';
        if (juzSubfilters) juzSubfilters.style.display = 'none';
        if (atlasRibbon) atlasRibbon.style.display = 'none';
        
        const meta = surahsData[currentSurah];
        if (brandEl) brandEl.textContent = `مِعْرَاجُ الإِتْقَان | مُتَشَابِهَاتُ ${meta.name}`;
        if (horizonLabel) horizonLabel.innerHTML = `<i class="fa-solid fa-route"></i> مسار ${meta.name}:`;
    } else if (tier === 'juz') {
        if (surahWrap) surahWrap.style.display = 'none';
        if (juzWrap) juzWrap.style.display = 'inline-flex';
        const juzSelect = document.getElementById('juzSelectDropdown');
        if (juzSelect) juzSelect.value = String(selectedJuz);
        if (juzRibbon) juzRibbon.style.display = 'flex';
        if (juzSubfilters) juzSubfilters.style.display = 'inline-flex';
        if (atlasRibbon) atlasRibbon.style.display = 'none';
        buildJuzRibbon();

        const jMeta = JUZ_METADATA[selectedJuz - 1];
        if (brandEl) brandEl.textContent = `مِعْرَاجُ الإِتْقَان | مُتَشَابِهَاتُ ${jMeta.name} • ${jMeta.startAyah} (${jMeta.surah})`;
        if (horizonLabel) horizonLabel.innerHTML = `<i class="fa-solid fa-layer-group"></i> مسار ${jMeta.name}:`;
        
        const juzSelectEl = document.getElementById('juzSelectDropdown');
        if (juzSelectEl) juzSelectEl.value = selectedJuz;
    } else if (tier === 'quran') {
        if (surahWrap) surahWrap.style.display = 'none';
        if (juzWrap) juzWrap.style.display = 'none';
        if (juzRibbon) juzRibbon.style.display = 'none';
        if (juzSubfilters) juzSubfilters.style.display = 'none';
        if (atlasRibbon) atlasRibbon.style.display = 'flex';
        buildAtlasRibbon();

        if (brandEl) brandEl.textContent = `مِعْرَاجُ الإِتْقَان | أطلس المتشابهات الكبرى للقرآن كاملاً`;
        if (horizonLabel) horizonLabel.innerHTML = `<i class="fa-solid fa-globe"></i> أطلس القرآن الكريم:`;
    }

    activeIndex = 0;
    renderHorizonChips();
    renderSidebarList(getCurrentClusters());
    loadCluster(0);
}

// مسار السورة / الجزء / القرآن الأفقي
function renderHorizonChips() {
    const track = document.getElementById('horizonTrack');
    if (!track) return;
    track.innerHTML = '';
    const clusters = getCurrentClusters();
    clusters.forEach((c, idx) => {
        const chip = document.createElement('div');
        chip.className = `timeline-pin-chip ${idx === activeIndex ? 'active' : ''}`;
        let chipText = '';
        if (currentMode === 'juz' || currentMode === 'quran') {
            const targetV = c.targetVerse || c.verses[0];
            const sName = targetV.surahName || (targetV.surah && typeof targetV.surah === 'string' ? targetV.surah : (c.surahName || ''));
            chipText = `${sName} [${targetV.ayah}]`;
        } else {
            chipText = `آية ${c.verses[0].ayah} • ${(c.title || '').split(':')[0]}`;
        }
        chip.innerHTML = `<span class="chip-num">#${idx + 1}</span> <span>${chipText}</span>`;
        chip.onclick = () => loadCluster(idx);
        track.appendChild(chip);
    });
}

// قائمة المواضع في العمود الأول
function renderSidebarList(dataset) {
    const container = document.getElementById('clustersListContainer');
    container.innerHTML = '';
    const unitLabel = 'موضعاً';
    document.getElementById('clustersCount').textContent = `${dataset.length} ${unitLabel}`;

    dataset.forEach((c, idx) => {
        const card = document.createElement('div');
        card.className = `cluster-entry-card ${idx === activeIndex ? 'active' : ''}`;
        card.id = `cluster-card-${idx}`;
        card.onclick = () => loadCluster(idx);

        let extraBadge = '';
        if (currentMode === 'juz') {
            if (c.isIntraJuz) {
                extraBadge = `<span class="badge-intra-juz"><i class="fa-solid fa-bullseye"></i> داخل الجزء نفسه</span>`;
            } else if (c.isCrossJuz) {
                extraBadge = `<span class="badge-cross-juz"><i class="fa-solid fa-link"></i> تشابه مع جـ ${(c.otherJuz || []).join(' و ')}</span>`;
            }
        } else if (currentMode === 'quran') {
            extraBadge = `<span class="badge-quran-surah">${c.surahName || ''} • جـ ${c.primaryJuz || ''}</span>`;
        }

        const pills = c.verses.map(v => {
            let sLabel = v.surahName || (v.surah ? (typeof v.surah === 'string' ? v.surah : '') : '');
            let curName = (currentMode === 'surah' && surahsData[currentSurah]) ? (surahsData[currentSurah].name || '').trim() : (c.surahName || '').trim();
            const isOther = sLabel ? !isSameSurah(sLabel, curName) : false;
            if (sLabel && isOther) {
                const cleanLabel = getCleanSurahTitle(sLabel);
                return `<span class="ayah-chip-tag" style="border-color: rgba(56, 189, 248, 0.4); color: #7dd3fc;" title="سورة ${cleanLabel}">${cleanLabel}: ${v.ayah}</span>`;
            }
            return `<span class="ayah-chip-tag">${sLabel ? getCleanSurahTitle(sLabel) + ': ' : ''}آية ${v.ayah}</span>`;
        }).join('');

        card.innerHTML = `
            <div class="entry-top-meta">
                <div style="display: flex; align-items: center; gap: 0.4rem; flex-wrap: wrap;">
                    <span class="entry-order-badge">#${idx + 1}</span>
                    <span class="entry-category-pill">${c.category || (c.category === 'cross_surah' ? 'متشابه بين السور' : (c.category === 'intra_surah' ? 'متشابه داخلي' : 'ضبط المتشابه'))}</span>
                    ${extraBadge}
                </div>
                <span class="entry-count-pill">${c.verses.length} آيات</span>
            </div>
            <div class="entry-title">${c.title}</div>
            <div class="entry-ayahs-chips">${pills}</div>
        `;
        container.appendChild(card);
    });

    const spacer = document.createElement('div');
    spacer.style.height = '5rem';
    spacer.style.flexShrink = '0';
    spacer.style.width = '100%';
    container.appendChild(spacer);
}

function normalizeSurahName(name) {
    return (name || '')
        .replace(/^سورة\s+/, '')
        .replace(/[\u064B-\u065F\u0670\u06E1\u06D6-\u06ED]/g, '')
        .replace(/[إأآٱ]/g, 'ا')
        .replace(/ة/g, 'ه')
        .replace(/[ىي]/g, 'ي')
        .replace(/ء/g, '')
        .trim();
}

function isSameSurah(s1, s2) {
    if (!s1 || !s2) return false;
    return normalizeSurahName(s1) === normalizeSurahName(s2);
}

function getCleanSurahTitle(name) {
    return (name || '').replace(/^سورة\s+/, '').replace(/[\u064B-\u065F\u0670\u06E1\u06D6-\u06ED]/g, '').trim();
}

function loadCluster(index) {
    activeIndex = index;
    const clusters = getCurrentClusters();
    const cluster = clusters[index];

    // تحديث البطاقة في القائمة والمسار
    document.querySelectorAll('.cluster-entry-card').forEach((el, i) => {
        el.classList.toggle('active', i === index);
    });
    document.querySelectorAll('.timeline-pin-chip').forEach((el, i) => {
        el.classList.toggle('active', i === index);
    });

    // ضمان ظهور العنصر النشط دائماً في شاشات التابلت والأجهزة اللوحية
    const activeCard = document.getElementById(`cluster-card-${index}`);
    if (activeCard && !activeCard.classList.contains('user-scrolling')) {
        activeCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    const activeChips = document.querySelectorAll('.timeline-pin-chip');
    if (activeChips[index]) {
        activeChips[index].scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }

    // العناوين وتحديث الترقيم التسلسلي للمسألة
    const totalCount = clusters.length;
    const badgeEl = document.getElementById('stageIndexBadge');
    if (badgeEl) {
        const label = 'الموضع';
        badgeEl.innerHTML = `<i class="fa-solid fa-list-ol"></i> ${label} #${index + 1} من ${totalCount}`;
    }
    const catEl = document.getElementById('stageCategoryPill');
    if (catEl) {
        catEl.textContent = cluster.category;
    }
    document.getElementById('stageTitle').textContent = cluster.title;
    document.getElementById('stageSub').textContent = cluster.subtitle;

    // إعادة ضبط تمرير العمود الثاني إلى الأعلى تلقائياً لمطالعة الشرح فوراً
    const centerCol = document.getElementById('workspaceCenter');
    centerCol.scrollTop = 0;

    // في وضع الموبايل: عند اختيار موضع ينتقل تلقائياً لشاشة الآيات والشرح
    if (window.innerWidth <= 900) {
        const centerBtn = document.querySelector('.mob-nav-btn[onclick*="center"]');
        if (centerBtn) mobileSwitchTab('center', centerBtn);
    }

    // تحديث الآيات في العمود الثاني
    const versesStack = document.getElementById('versesStack');
    versesStack.innerHTML = '';

    cluster.verses.forEach((v, vIndex) => {
        const card = document.createElement('div');
        card.className = `verse-stage-card ${isDimmed ? 'dim-mode' : ''}`;
        
        // تحديد اسم السورة بدقة للموضع
        let verseSurah = v.surahName || (v.surah ? (typeof v.surah === 'string' ? (v.surah.startsWith('سورة') ? v.surah : 'سورة ' + v.surah) : '') : '');
        if (!verseSurah) {
            verseSurah = surahsData[currentSurah].name;
        }
        verseSurah = verseSurah.replace(/^سورة\s+سورة/, 'سورة').trim();
        
        const curSurahName = ((currentMode === 'surah' && surahsData[currentSurah]) ? surahsData[currentSurah].name : (cluster.surahName || (cluster.verses[0] && cluster.verses[0].surah) || '')).replace(/^سورة\s+سورة/, 'سورة').trim();
        const isOtherSurah = !isSameSurah(verseSurah, curSurahName);
        const surahLabelShort = isOtherSurah ? getCleanSurahTitle(verseSurah) : getCleanSurahTitle(curSurahName);

        const vAyah = v.ayah || v.verseNum || '';
        const vQuarter = v.quarter || '';
        const vPage = v.page || '—';
        const vPos = v.pos || 'موضع الآية';
        let vHtml = v.html;
        if (!vHtml && v.text) {
            const colorClass = vIndex === 0 ? 'token-cyan token-a' : (vIndex === 1 ? 'token-emerald token-b' : 'token-amber token-c');
            vHtml = v.text.replace(/«([^»]+)»/g, `<span class="diff-token ${colorClass}">$1</span>`);
        }

        card.innerHTML = `
            <div class="card-meta-bar">
                <div style="display: flex; align-items: center; gap: 0.45rem; flex-wrap: wrap;">
                    <span class="pill-ayah-num">آية ${vAyah}</span>
                    <span class="pill-quarter-name">${vQuarter}</span>
                    <span class="pill-surah-tag ${isOtherSurah ? 'other-surah' : 'same-surah-gold'}" title="${isOtherSurah ? 'موضع مقارن من سورة أخرى: ' + verseSurah : 'موضع من نفس السورة: ' + curSurahName}">
                        <i class="fa-solid ${isOtherSurah ? 'fa-arrow-up-right-from-square' : 'fa-book-quran'}"></i>
                        (${surahLabelShort})
                    </span>
                </div>
                <div class="spatial-pill" onclick="openMushafModal(${activeIndex}, ${vIndex})" title="اضغط لرؤية صفحة المصحف وتحديد مكان الآية">
                    <i class="fa-solid fa-book-open"></i>
                    <span>صفحة ${vPage} (${vPos}) • عاين الصفحة 🔍</span>
                </div>
            </div>
            <div class="quran-script-body">
                <span class="quran-quote-mark">«</span>${vHtml || ''}<span class="quran-quote-mark">»</span>
            </div>
        `;
        versesStack.appendChild(card);
    });

    // تحديث الميزان الدلالي مع ضمان التوافق الكامل مع عدد الآيات
    const scaleDeck = document.getElementById('scaleDeck');
    scaleDeck.innerHTML = '';

    let activeScale = Array.isArray(cluster.scale) ? [...cluster.scale] : [];

    // إذا كان عدد الآيات المعروضة أكبر من كفات الميزان، نُكمل كفات الميزان تلقائياً لجميع الآيات المقارنة
    if (cluster.verses && cluster.verses.length > activeScale.length) {
        for (let vi = activeScale.length; vi < cluster.verses.length; vi++) {
            const extraV = cluster.verses[vi];
            const extraSurah = getCleanSurahTitle(extraV.surahName || extraV.surah || '');
            const extraAyah = extraV.ayah || extraV.verseNum || '';
            let extraToken = extraV.tokens ? extraV.tokens.join(' ') : '';
            activeScale.push({
                word: `${extraSurah} [آية ${extraAyah}]${extraToken ? ': ' + extraToken : ''}`,
                note: 'موضع الموازنة المقابل في النظم القرآني'
            });
        }
    }

    activeScale.forEach((s, sIdx) => {
        const plate = document.createElement('div');
        const isOddTotal = (activeScale.length % 2 !== 0);
        const isLastOfOdd = isOddTotal && (sIdx === activeScale.length - 1);
        plate.className = `scale-plate scale-plate-${sIdx}` + (isLastOfOdd ? ' scale-span-full' : '');
        const colorVar = sIdx === 0 ? 'var(--diff-1-text)' : (sIdx === 1 ? 'var(--diff-2-text)' : (sIdx === 2 ? 'var(--diff-3-text)' : 'var(--gold-light)'));
        plate.innerHTML = `
            <span class="plate-word" style="color: ${colorVar};">
                ${s.word}
            </span>
            <span class="plate-meaning">${s.note || s.weight || ''}</span>
        `;
        scaleDeck.appendChild(plate);

        if (sIdx < activeScale.length - 1) {
            const pivot = document.createElement('div');
            pivot.className = 'scale-pivot-icon';
            pivot.innerHTML = `<i class="fa-solid fa-arrows-left-right"></i>`;
            scaleDeck.appendChild(pivot);
        }
    });

    // تحديث التدبر في العمود الثالث
    const meta = surahsData[currentSurah] || { name: 'سورة البقرة' };
    const activeSurahName = ((currentMode === 'surah' && surahsData[currentSurah]) ? surahsData[currentSurah].name : (cluster.surahName || (cluster.verses[0] && cluster.verses[0].surah) || 'القرآن الكريم')).replace(/^سورة\s+سورة/, 'سورة').trim();
    const contextTitleEl = document.getElementById('contextDeckSurahTitle');
    if (contextTitleEl) {
        contextTitleEl.textContent = `سر التفرقة بالسياق في ${activeSurahName}`;
    }
    const quizBtnTextEl = document.getElementById('launchQuizBtnText');
    if (quizBtnTextEl) {
        quizBtnTextEl.textContent = `اختبر حفظك لهذا الموضع في ${activeSurahName}`;
    }

    const tadabburList = document.getElementById('tadabburList');
    if (tadabburList) {
        tadabburList.innerHTML = '';
        let tItems = [];
        if (cluster.alBurhan) {
            tItems.push({ h: "التوجيه البياني عند أئمة المتشابهات", d: cluster.alBurhan });
        }
        if (Array.isArray(cluster.tadabbur) && cluster.tadabbur.length > 0) {
            cluster.tadabbur.forEach(t => {
                tItems.push(typeof t === 'string' ? { h: "سر التفرقة واللطيفة التدبرية", d: t } : t);
            });
        } else if (typeof cluster.tadabbur === 'string' && cluster.tadabbur.trim()) {
            tItems.push({ h: "سر التفرقة واللطيفة التدبرية", d: cluster.tadabbur });
        } else if (cluster.subtitle && cluster.subtitle.trim()) {
            tItems.push({ h: "سر التفرقة والتوجيه السياقي", d: cluster.subtitle });
        }

        tItems.forEach(t => {
            const row = document.createElement('div');
            row.className = 'tadabbur-item-row';
            row.innerHTML = `
                <strong>${t.h}:</strong> <span class="tadabbur-desc">${t.d}</span>
            `;
            tadabburList.appendChild(row);
        });
    }

    // تحديث الضابط الشعري
    const rhymeEl = document.getElementById('rhymeLine');
    if (rhymeEl) {
        const rhymeText = cluster.rhyme || cluster.dabit || (cluster.subtitle ? cluster.subtitle : 'ضابط الحفظ المعتمد');
        rhymeEl.textContent = rhymeText ? `« ${rhymeText} »` : '« ضابط الحفظ المعتمد »';
    }
    const ruleSummaryEl = document.getElementById('ruleSummary');
    if (ruleSummaryEl) {
        const ruleText = cluster.rule || cluster.dabit || (cluster.alBurhan ? cluster.alBurhan : (cluster.subtitle || ''));
        ruleSummaryEl.innerHTML = `<strong>ضابط الحفظ:</strong> ${ruleText}`;
    }
}

// ضبط حجم الخط الحي A+ / A-
function adjustFontSize(delta) {
    // خطوة ملحوظة وواضحة (0.15rem) مع نطاق رحب بين 1.2rem و 2.6rem
    currentFontSize = +(currentFontSize + (delta * 0.15)).toFixed(2);
    if (currentFontSize < 1.20) currentFontSize = 1.20;
    if (currentFontSize > 2.60) currentFontSize = 2.60;
    
    // 1. تطبيق المتغير العام على مستوى المستند
    document.documentElement.style.setProperty('--quran-font-size', `${currentFontSize}rem`);
    
    // 2. تطبيق فوري ومباشر على عناصر نصوص الآيات في الصفحة الحالية
    document.querySelectorAll('.quran-script-body, .verse-stage-card .quran-script-body, .quran-ayah-body').forEach(el => {
        el.style.fontSize = `${currentFontSize}rem`;
    });

    // 3. تحديث مؤشرات العرض في الشريط العلوي ونافذة الإعدادات
    const lbl = document.getElementById('fontSizeLabel');
    if (lbl) lbl.textContent = currentFontSize.toFixed(2);
    
    const settingsVal = document.getElementById('settingsFontSizeVal');
    if (settingsVal) settingsVal.textContent = `${currentFontSize.toFixed(2)}rem`;
    
    const slider = document.getElementById('sliderFontSize');
    if (slider) slider.value = currentFontSize;

    try {
        localStorage.setItem('miraj_quran_font_size', currentFontSize.toString());
    } catch(e) {}
}

function setExactFontSize(val) {
    currentFontSize = Number(val);
    document.documentElement.style.setProperty('--quran-font-size', `${currentFontSize}rem`);
    document.querySelectorAll('.quran-script-body, .verse-stage-card .quran-script-body, .quran-ayah-body').forEach(el => {
        el.style.fontSize = `${currentFontSize}rem`;
    });
    const lbl = document.getElementById('fontSizeLabel');
    if (lbl) lbl.textContent = currentFontSize.toFixed(2);
    const settingsVal = document.getElementById('settingsFontSizeVal');
    if (settingsVal) settingsVal.textContent = `${currentFontSize.toFixed(2)}rem`;
    try {
        localStorage.setItem('miraj_quran_font_size', currentFontSize.toString());
    } catch(e) {}
}

// التمرير السريع للميزان البصري مع تفعيل التبويب وضمان ظهوره على الهاتف
function scrollToScale(btn) {
    if (btn) {
        document.querySelectorAll('.mob-nav-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
    }
    const center = document.getElementById('workspaceCenter');
    const sidebar = document.getElementById('clustersSidebar');
    const insights = document.getElementById('workspaceInsights');
    if (sidebar) sidebar.style.display = 'none';
    if (insights) insights.style.display = 'none';
    if (center) center.style.display = 'flex';

    const scale = document.getElementById('scaleDeck');
    if (scale) {
        scale.scrollIntoView({ behavior: 'smooth', block: 'start' });
        scale.style.boxShadow = '0 0 25px rgba(212, 175, 55, 0.6)';
        setTimeout(() => { scale.style.boxShadow = 'none'; }, 2000);
    }
}

// نمط تركيز الفروق
function toggleDimMode() {
    isDimmed = !isDimmed;
    const btn = document.getElementById('btnDimMode');
    if (btn) {
        if (isDimmed) {
            btn.classList.add('active');
            btn.style.color = 'var(--gold-light)';
            btn.style.borderColor = 'var(--gold)';
            btn.style.background = 'rgba(212, 175, 55, 0.25)';
            btn.style.boxShadow = '0 0 14px rgba(212, 175, 55, 0.45)';
        } else {
            btn.classList.remove('active');
            btn.style.color = 'var(--text-main)';
            btn.style.borderColor = 'rgba(255, 255, 255, 0.1)';
            btn.style.background = '';
            btn.style.boxShadow = '';
        }
    }
    document.querySelectorAll('.verse-stage-card').forEach(c => {
        c.classList.toggle('dim-mode', isDimmed);
    });
}

// نطق الفرق
function speakDifference() {
    const cluster = getCurrentClusters()[activeIndex];
    const text = cluster.scale.map(s => s.word).join(' . مقابل . ');
    if ('speechSynthesis' in window) {
        const utt = new SpeechSynthesisUtterance(text);
        utt.lang = 'ar-SA';
        window.speechSynthesis.speak(utt);
    } else {
        alert(text);
    }
}

// نافذة الاختبار التفاعلي الذكي المعالج لحالات التطابق التام والاختلاف اللفظي
function openTestModal() {
    const allClusters = getCurrentClusters();
    const cluster = allClusters[activeIndex];
    const surahName = (currentMode === 'surah' && surahsData[currentSurah]) ? surahsData[currentSurah].name : (cluster.surahName || (cluster.verses[0] && cluster.verses[0].surah) || 'القرآن الكريم');
    const target = (cluster.verses && cluster.verses.length > 0) ? cluster.verses[0] : null;

    if (!target) return;

    document.getElementById('quizBadgeAyah').textContent = `${surahName} • الموضع #${activeIndex + 1} • آية ${target.ayah}`;
    const quizPromptLabel = document.getElementById('quizInstructionPrompt');
    if (quizPromptLabel) {
        quizPromptLabel.textContent = `أكمل الفراغ باللفظ الصحيح الدقيق لهذا الموضع في ${surahName}:`;
    }
    const grid = document.getElementById('quizAnswersDeck');
    grid.innerHTML = '';
    const feedback = document.getElementById('quizFeedback');
    feedback.style.display = 'none';

    let promptHtml = "";
    let correctOption = "";
    let wrongOption = "";
    let explanation = cluster.rule || cluster.rhyme;

    // 1. فحص إذا كان للموضع اختبار محدد يدوياً وخياراه مختلفان
    if (cluster.quiz && cluster.quiz.correctOption && cluster.quiz.wrongOption && cluster.quiz.correctOption !== cluster.quiz.wrongOption) {
        promptHtml = cluster.quiz.promptDisplay;
        correctOption = cluster.quiz.correctOption;
        wrongOption = cluster.quiz.wrongOption;
        if (cluster.quiz.feedbackExplanation) explanation = cluster.quiz.feedbackExplanation;
    } else {
        // 2. التوليد التلقائي الذكي لاختبار المتشابهات
        let plainText = target.html.replace(/<[^>]*>/g, '').trim();
        const targetToken = (target.tokens && target.tokens.length > 0) ? target.tokens[0] : "";

        if (targetToken && plainText.includes(targetToken)) {
            promptHtml = plainText.replace(targetToken, ' [ ... ؟ ... ] ');
            correctOption = targetToken;
        } else {
            promptHtml = plainText;
            correctOption = targetToken || plainText;
        }

        // استخراج الخيار المشتت المقابل (المتشابه الحقيقي)
        // أ) إذا كان في نفس العنقود آية أخرى ذات لفظ مختلف
        if (cluster.verses.length > 1) {
            for (let i = 1; i < cluster.verses.length; i++) {
                const candidate = cluster.verses[i].tokens[0];
                if (candidate && candidate.trim() !== correctOption.trim()) {
                    wrongOption = candidate.trim();
                    break;
                }
            }
        }

        // ب) إذا كان موضعاً مفرداً، نبحث في العناقيد الأخرى في نفس السورة عن موضع يشترك في الموضوع أو الجذر
        if (!wrongOption || wrongOption === correctOption) {
            for (let c of allClusters) {
                if (c.id !== cluster.id && c.verses && c.verses[0] && c.verses[0].tokens) {
                    const candidate = c.verses[0].tokens[0];
                    if (candidate && candidate.trim() !== correctOption.trim()) {
                        // أولوية للمواضع التي تشترك في نفس الفئة (مثل ميثاق الطور)
                        if (c.category === cluster.category || c.title.split(' ')[0] === cluster.title.split(' ')[0]) {
                            wrongOption = candidate.trim();
                            break;
                        }
                    }
                }
            }
        }

        // ج) صمام الأمان الحاسم: إذا لم نجد، نأخذ من أي موضع آخر في السورة يختلف عنه حتماً
        if (!wrongOption || wrongOption === correctOption) {
            for (let c of allClusters) {
                if (c.id !== cluster.id && c.verses && c.verses[0] && c.verses[0].tokens) {
                    const candidate = c.verses[0].tokens[0];
                    if (candidate && candidate.trim() !== correctOption.trim()) {
                        wrongOption = candidate.trim();
                        break;
                    }
                }
            }
        }
    }

    // فحص قطعي نهائي: مستحيل تطابق الخيارين
    if (!wrongOption || wrongOption.trim() === correctOption.trim()) {
        // إذا لم نجد أي اختلاف، نصنع مشتتاً نحوياً متطابقاً مع قواعد المتشابهات
        if (correctOption.includes('وَاذْكُرُوا مَا فِيهِ')) {
            wrongOption = correctOption.replace('وَاذْكُرُوا مَا فِيهِ', 'وَاسْمَعُوا');
        } else if (correctOption.includes('بَصِيرٌ')) {
            wrongOption = correctOption.replace('بَصِيرٌ', 'خَبِيرٌ');
        } else if (correctOption.includes('خَبِيرٌ')) {
            wrongOption = correctOption.replace('خَبِيرٌ', 'بَصِيرٌ');
        } else {
            wrongOption = correctOption + ' (لفظ موضع آخر)';
        }
    }

    document.getElementById('quizPromptCard').innerHTML = promptHtml;

    // خلط الخيارين عشوائياً (Random Shuffle)
    const options = [correctOption, wrongOption].sort(() => Math.random() - 0.5);

    options.forEach(opt => {
        const btn = document.createElement('button');
        btn.className = 'quiz-option-button';
        btn.textContent = opt;
        btn.onclick = () => {
            const isRight = (opt === correctOption);
            feedback.style.display = 'block';
            feedback.classList.remove('is-correct', 'is-wrong');
            if (isRight) {
                btn.classList.add('is-correct');
                feedback.classList.add('is-correct');
                if (document.body.classList.contains('light-theme')) {
                    feedback.style.background = '#f0fdf4';
                    feedback.style.color = '#166534';
                    feedback.style.border = '1.5px solid #86efac';
                } else {
                    feedback.style.background = 'rgba(16, 185, 129, 0.25)';
                    feedback.style.color = '#6ee7b7';
                    feedback.style.border = '1px solid #10b981';
                }
                feedback.innerHTML = `
                    <strong><i class="fa-solid fa-circle-check"></i> فتح الله عليك! حفظ متقن لسياق ${surahName}.</strong><br>
                    ${explanation}
                `;
            } else {
                btn.classList.add('is-wrong');
                feedback.classList.add('is-wrong');
                if (document.body.classList.contains('light-theme')) {
                    feedback.style.background = '#fef2f2';
                    feedback.style.color = '#991b1b';
                    feedback.style.border = '1.5px solid #fca5a5';
                } else {
                    feedback.style.background = 'rgba(239, 68, 68, 0.25)';
                    feedback.style.color = '#fca5a5';
                    feedback.style.border = '1px solid #ef4444';
                }
                feedback.innerHTML = `
                    <strong><i class="fa-solid fa-circle-xmark"></i> لم توفق! تذكّر الضابط:</strong><br>
                    «${cluster.rhyme || explanation}»
                `;
            }
        };
        grid.appendChild(btn);
    });

    document.getElementById('quizModal').style.display = 'flex';
}

function closeTestModal() {
    document.getElementById('quizModal').style.display = 'none';
}

// فتح نافذة محاكاة صفحة المصحف عند النقر على الموضع
function openMushafModal(clusterIndex, verseIndex) {
    const cluster = getCurrentClusters()[clusterIndex];
    const verse = cluster.verses[verseIndex];
    let surahName = verse.surahName || (verse.surah ? (typeof verse.surah === 'string' ? (verse.surah.startsWith('سورة') ? verse.surah : 'سورة ' + verse.surah) : '') : '');
    if (!surahName) surahName = surahsData[currentSurah].name;
    surahName = surahName.replace(/^سورة\s+سورة/, 'سورة').trim();

    const mQuarter = verse.quarter || '';
    const mPos = verse.pos || 'موضع الآية';
    const mPage = verse.page || '—';
    document.getElementById('sheetSurahPart').textContent = `${surahName} (المسألة #${clusterIndex + 1}) • ${mQuarter}`;
    document.getElementById('sheetQuarterName').textContent = mPos;
    document.getElementById('sheetPageNumber').textContent = `صفحة ${mPage}`;
    document.getElementById('sheetPageSide').textContent = (verse.page % 2 === 0) ? "الصفحة اليسرى (شمال)" : "الصفحة اليمنى (يمين)";
    document.getElementById('sheetJuzIndicator').textContent = `آية ${verse.ayah}`;

    const container = document.getElementById('sheetLinesSkeleton');
    container.innerHTML = '';

    // بناء خطوط الصفحة الـ 15 مع تسليط الضوء على الآية حسب موقعها (أعلى / وسط / أسفل)
    const isTop = verse.pos.includes("أعلى");
    const isBottom = verse.pos.includes("أسفل");

    // أسطر تسبق الآية
    const topLinesCount = isTop ? 1 : (isBottom ? 8 : 4);
    for (let i = 0; i < topLinesCount; i++) {
        const line = document.createElement('div');
        line.className = 'sheet-text-line';
        line.style.width = (i === 0 ? '90%' : (i === 3 ? '85%' : '98%'));
        container.appendChild(line);
    }

    // الآية المضيئة المحددة داخل صفحة المصحف
    const spotlight = document.createElement('div');
    spotlight.className = 'target-ayah-spotlight';
    spotlight.innerHTML = `
        <div style="font-size: 0.75rem; color: #786548; font-weight: bold; margin-bottom: 0.2rem;">
            <i class="fa-solid fa-highlighter"></i> موضع الآية [${verse.ayah}] في صفحة ${verse.page}:
        </div>
        <div style="margin-top: 0.35rem;">
            <span class="quran-quote-mark" style="color: #b45309;">«</span>${verse.html}<span class="quran-quote-mark" style="color: #b45309;">»</span>
        </div>
    `;
    container.appendChild(spotlight);

    // أسطر تلي الآية
    const bottomLinesCount = isTop ? 8 : (isBottom ? 2 : 5);
    for (let i = 0; i < bottomLinesCount; i++) {
        const line = document.createElement('div');
        line.className = 'sheet-text-line';
        line.style.width = (i === bottomLinesCount - 1 ? '70%' : '98%');
        container.appendChild(line);
    }

    document.getElementById('mushafModal').style.display = 'flex';
}

function closeMushafModal() {
    document.getElementById('mushafModal').style.display = 'none';
}

// البحث اللحظي في المواضع
function filterLiveClusters() {
    const query = document.getElementById('liveSearchInput').value.trim().toLowerCase();
    const clusters = getCurrentClusters();
    const filtered = clusters.filter(c => {
        const titleMatch = c.title.toLowerCase().includes(query);
        const ayahMatch = c.verses.some(v => v.ayah.toString().includes(query));
        const catMatch = c.category.toLowerCase().includes(query);
        return titleMatch || ayahMatch || catMatch;
    });
    renderSidebarList(filtered);
}

// اختيار النطاق الهرمي (سورة / جزء / مصحف)
// Main setTier handles perspective switching

// تبديل الشاشات في وضع الموبايل
function mobileSwitchTab(tab, btn) {
    document.querySelectorAll('.mob-nav-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    const sidebar = document.getElementById('clustersSidebar');
    const center = document.getElementById('workspaceCenter');
    const insights = document.getElementById('workspaceInsights');

    sidebar.style.display = 'none';
    center.style.display = 'none';
    insights.style.display = 'none';

    if (tab === 'sidebar') {
        sidebar.style.display = 'flex';
    } else if (tab === 'center') {
        center.style.display = 'flex';
    } else if (tab === 'insights') {
        insights.style.display = 'flex';
    }
}

if (document.readyState === 'complete') init(); else window.addEventListener('load', init);
    
// دوال نافذة الإعدادات والتفضيلات
function openSettingsModal() {
    const m = document.getElementById('settingsModal');
    if (m) m.style.display = 'flex';
}

function closeSettingsModal() {
    const m = document.getElementById('settingsModal');
    if (m) m.style.display = 'none';
}

function setFontFamily(fontName, btn) {
    document.querySelectorAll('#btnFontAmiri, #btnFontCairo').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    if (fontName === 'Amiri') {
        document.documentElement.style.setProperty('--font-quran', "'Amiri', serif");
    } else {
        document.documentElement.style.setProperty('--font-quran', "'Cairo', sans-serif");
    }
}

function setExactFontSize(val) {
    currentFontSize = parseFloat(val);
    document.documentElement.style.setProperty('--quran-font-size', `${currentFontSize}rem`);
    const sVal = document.getElementById('settingsFontSizeVal');
    if (sVal) sVal.textContent = `${currentFontSize.toFixed(2)}rem`;
    const dVal = document.getElementById('currentFontSizeDisplay');
    if (dVal) dVal.textContent = currentFontSize.toFixed(2);
    const slider = document.getElementById('sliderFontSize');
    if (slider) slider.value = currentFontSize;
}

function toggleHighlightColors(isEnabled) {
    const span = document.getElementById('toggleSliderSpan');
    if (span) {
        span.style.backgroundColor = isEnabled ? 'var(--emerald)' : '#4b5563';
    }
    document.body.classList.toggle('disable-diff-colors', !isEnabled);
}

