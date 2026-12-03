// Builds the 60 book-verified Surah Al-Baqarah clusters from the 3 classical Sunni books:
// 1. البرهان في توجيه متشابه القرآن (الكرماني، ت ~505هـ)
// 2. ملاك التأويل (ابن الزبير الغرناطي، ت 708هـ)
// 3. فتح الرحمن بكشف ما يلتبس في القرآن (زكريا الأنصاري، ت 926هـ)
//
// Every verse is generated verbatim from quran_cache.json (Uthmani Mushaf, Hafs 'an 'Asim).

const fs = require('fs');
const path = require('path');

const REPO = 'C:/Users/melwa/OneDrive/Documents/GitHub/mutashabihat-app';
const SCRATCH = 'C:/Users/melwa/.gemini/antigravity/brain/4e7ffec0-6a41-4532-8faa-7fb28d8bccd1/scratch';

const part1 = require(path.join(SCRATCH, 'baqarah_verified_part1.js'));
const part2 = require(path.join(SCRATCH, 'baqarah_verified_part2.js'));
const ALL_SPECS = [...part1, ...part2];

const quran = JSON.parse(fs.readFileSync(path.join(REPO, 'quran_cache.json'), 'utf8'));

const BOOK_META = {
    kirmani: {
        bookKey: 'kirmani',
        shortName: 'البرهان للكرماني',
        bookName: 'البرهان في توجيه متشابه القرآن (أسرار التكرار في القرآن)',
        author: 'الإمام برهان الدين محمود بن حمزة الكرماني (ت ~505هـ)',
        edition: 'تحقيق عبد القادر أحمد عطا، دار الفضيلة'
    },
    ibn_zubayr: {
        bookKey: 'ibn_zubayr',
        shortName: 'ملاك التأويل لابن الزبير',
        bookName: 'ملاك التأويل القاطع بذوي الإلحاد والتعطيل',
        author: 'الإمام أبو جعفر أحمد بن إبراهيم بن الزبير الغرناطي (ت 708هـ)',
        edition: 'دار الكتب العلمية، بيروت (مجلدان)'
    },
    zakariya: {
        bookKey: 'zakariya',
        shortName: 'فتح الرحمن لزكريا الأنصاري',
        bookName: 'فتح الرحمن بكشف ما يلتبس في القرآن',
        author: 'شيخ الإسلام زكريا بن محمد الأنصاري (ت 926هـ)',
        edition: 'تحقيق محمد علي الصابوني، دار القرآن الكريم، بيروت'
    }
};

const TOKEN_CLASSES = ['token-cyan', 'token-amber', 'token-emerald', 'token-rose'];

function stripBasmala(surahNum, ayahNum, text) {
    if (surahNum !== 1 && surahNum !== 9 && ayahNum === 1) {
        return text.replace(/^بِسْمِ\s+ٱللَّهِ\s+ٱلرَّحْمَٰنِ\s+ٱلرَّحِيمِ\s+/, '').trim();
    }
    return text.trim();
}

function normWord(w) {
    return String(w || '')
        .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u06DF\u06E0\u06E1\u06E2\u06E5\u06E6\u06EA-\u06ED\u200C-\u200F]/g, '')
        .replace(/[إأآٱ]/g, 'ا')
        .replace(/ى/g, 'ي')
        .replace(/ة/g, 'ه')
        .replace(/ؤ/g, 'و')
        .replace(/ئ/g, 'ي')
        .replace(/ء/g, '')
        .replace(/[^ا-ي]/g, '')
        .trim();
}

// Highlight target phrases inside exact Uthmani verse text without altering a single Uthmani character
function highlightUthmani(uthmaniText, phrases, tokenClass) {
    const rawTokens = uthmaniText.split(/\s+/);
    // Track content-word indices (ignoring pure waqf signs like ۖ ۗ ۚ ۛ ۙ ۞)
    const contentMap = [];
    for (let i = 0; i < rawTokens.length; i++) {
        const nw = normWord(rawTokens[i]);
        if (nw.length > 0) contentMap.push({ rawIdx: i, norm: nw });
    }

    const mark = new Array(rawTokens.length).fill(false);
    const matchedSpans = [];
    const missed = [];

    for (const phrase of phrases) {
        const pWords = phrase.split(/\s+/).map(normWord).filter(Boolean);
        if (!pWords.length) continue;
        let found = false;
        for (let ci = 0; ci <= contentMap.length - pWords.length; ci++) {
            let ok = true;
            for (let k = 0; k < pWords.length; k++) {
                if (contentMap[ci + k].norm !== pWords[k]) { ok = false; break; }
            }
            if (ok) {
                const startRaw = contentMap[ci].rawIdx;
                const endRaw = contentMap[ci + pWords.length - 1].rawIdx;
                for (let r = startRaw; r <= endRaw; r++) mark[r] = true;
                matchedSpans.push(rawTokens.slice(startRaw, endRaw + 1).join(' '));
                found = true;
                break;
            }
        }
        if (!found) missed.push(phrase);
    }

    // Build HTML grouping consecutive marked tokens into a single span
    const out = [];
    let i = 0;
    while (i < rawTokens.length) {
        if (mark[i]) {
            const grp = [];
            while (i < rawTokens.length && mark[i]) { grp.push(rawTokens[i]); i++; }
            out.push(`<span class="diff-token ${tokenClass}">${grp.join(' ')}</span>`);
        } else {
            out.push(rawTokens[i]);
            i++;
        }
    }

    return { html: out.join(' '), matchedSpans, missed };
}

function cleanSurahName(rawName) {
    // quran_cache.json has e.g. "سُورَةُ آلِ عِمۡرَانَ" -> preserve "آل عمران" before stripping diacritics
    const clean = rawName
        .replace(/ا\u0653/g, 'آ')
        .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
        .replace(/ٱ/g, 'ا')
        .replace(/^سورة\s+/, '')
        .replace(/^ال عمران$/, 'آل عمران')
        .trim();
    return clean;
}

const quarterLabel = hq => `الحزب ${Math.ceil(hq / 4)} • الربع ${((hq - 1) % 4) + 1}`;

const builtClusters = [];
const allMissed = [];

for (const spec of ALL_SPECS) {
    const verses = [];
    const scale = [];

    spec.versesSpec.forEach((vs, idx) => {
        const sObj = quran[String(vs.s)];
        if (!sObj) throw new Error(`Missing surah ${vs.s} in quran_cache.json`);
        const aObj = sObj.ayahs[vs.a - 1];
        if (!aObj) throw new Error(`Missing ayah ${vs.s}:${vs.a}`);

        const rawText = stripBasmala(vs.s, vs.a, aObj.text);
        const hlList = vs.hlOverride || vs.hl || [];
        const tClass = TOKEN_CLASSES[idx % TOKEN_CLASSES.length];
        const { html, matchedSpans, missed } = highlightUthmani(rawText, hlList, tClass);

        if (missed.length) {
            allMissed.push({ id: spec.id, ref: `${vs.s}:${vs.a}`, missed, text: rawText });
        }

        const sShort = cleanSurahName(sObj.name);
        verses.push({
            ayah: vs.a,
            surah: sShort,
            surahName: `سورة ${sShort}`,
            page: aObj.page,
            juz: aObj.juz,
            quarter: quarterLabel(aObj.hizbQuarter),
            tokens: matchedSpans.length ? matchedSpans : hlList,
            html,
            contextNote: vs.note
        });

        scale.push({
            word: `${sShort} [${vs.a}]: (${(matchedSpans.length ? matchedSpans : hlList).join(' ... ')})`,
            note: vs.note,
            weight: vs.note
        });
    });

    const sources = spec.sources.map(src => ({
        ...BOOK_META[src.bookKey],
        vol: src.vol,
        page: src.page,
        num: src.num,
        excerpt: src.excerpt
    }));

    const tadabbur = [
        { h: 'الضابط الفارق السريع', d: spec.dabit },
        { h: 'التوجيه العلمي الموثّق من أمهات الكتب', d: spec.alBurhan }
    ];

    builtClusters.push({
        id: spec.id,
        tier: spec.location === 'intra' ? 'surah' : 'inter_surah',
        location: spec.location,
        types: spec.types,
        category: spec.category,
        title: spec.title,
        subtitle: spec.subtitle,
        dabit: spec.dabit,
        rhyme: '',
        rule: spec.rule,
        alBurhan: spec.alBurhan,
        sources,
        tawjihReview: 'books_verified',
        verifiedByBooks: true,
        auditStatus: spec.status,
        oldId: spec.oldId || null,
        anchorAyah: spec.anchorAyah,
        verses,
        scale,
        tadabbur,
        quiz: spec.quiz
    });
}

// Sort chronologically by anchorAyah
builtClusters.sort((a, b) => a.anchorAyah - b.anchorAyah);

console.log(`Built ${builtClusters.length} verified Surah Al-Baqarah clusters.`);
console.log(`Missed highlights: ${allMissed.length}`);
if (allMissed.length) {
    console.log(JSON.stringify(allMissed, null, 2));
    process.exit(1);
}

// Save spec & audit summary to tools/books/
fs.writeFileSync(
    path.join(REPO, 'tools/books/baqarah-verified-clusters.json'),
    JSON.stringify(builtClusters, null, 2),
    'utf8'
);

// Update data/surahs.json -> baqarah ONLY (pilot model)
const dataPath = path.join(REPO, 'data/surahs.json');
const surahsData = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

// Save old baqarah clusters ONCE for the audit comparison report (never overwrite after first run)
const backupPath = path.join(REPO, 'tools/books/baqarah-old-40-backup.json');
if (!fs.existsSync(backupPath)) {
    fs.writeFileSync(backupPath, JSON.stringify(surahsData.baqarah.clusters, null, 2), 'utf8');
}

surahsData.baqarah.clusters = builtClusters;
surahsData.baqarah.bookVerified = true;
surahsData.baqarah.verifiedBooks = ['البرهان (الكرماني)', 'ملاك التأويل (ابن الزبير)', 'فتح الرحمن (زكريا الأنصاري)'];
fs.writeFileSync(dataPath, JSON.stringify(surahsData), 'utf8');

// Count breakdown
const stats = {
    total: builtClusters.length,
    verified_updated: builtClusters.filter(c => c.auditStatus === 'verified_updated').length,
    added: builtClusters.filter(c => c.auditStatus === 'added').length,
    byBook: {
        kirmani: builtClusters.filter(c => c.sources.some(s => s.bookKey === 'kirmani')).length,
        ibn_zubayr: builtClusters.filter(c => c.sources.some(s => s.bookKey === 'ibn_zubayr')).length,
        zakariya: builtClusters.filter(c => c.sources.some(s => s.bookKey === 'zakariya')).length
    },
    byType: {}
};
for (const c of builtClusters) {
    for (const t of c.types) stats.byType[t] = (stats.byType[t] || 0) + 1;
}
console.log('=== VERIFIED SURAH AL-BAQARAH STATS ===');
console.log(JSON.stringify(stats, null, 2));
