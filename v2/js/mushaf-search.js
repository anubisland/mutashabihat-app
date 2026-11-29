// البحث في المصحف كله أثناء الكتابة: اكتب ما تحفظه، فتظهر مواضعه مجمّعة على
// فروع بحسب لفظها («فَمَا كَانَ» / «وَمَا كَانَ»). يتسامح مع واو العطف وفائه
// وبائه في أول كل كلمة، فيجمع النظائر التي يختلف فيها حرف.

const MushafSearch = {
    ayahs: null, // [{ s, n, surah, words, keys }]
    loading: null,

    // مفتاح كلمة: حروف فقط، بلا تشكيل ولا ألف، ليتطابق الرسم العثماني والإملائي
    key(w) {
        return String(w || '')
            .replace(/[ً-ٰٟۖ-ۭـ]/g, '')
            .replace(/[ٱأإآا]/g, '').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^ء-ي]/g, '');
    },
    bare(k) { return k.replace(/^[وفب](?=..)/, ''); },

    load() {
        if (this.loading) return this.loading;
        this.loading = fetch('../quran_cache.json').then(r => r.json()).then(q => {
            this.ayahs = [];
            for (const [s, sura] of Object.entries(q)) {
                const surah = sura.name.replace(/^سُورَةُ\s*/, '');
                sura.ayahs.forEach((a, i) => {
                    let text = a.text.replace(/^﻿/, '');
                    if (i === 0 && +s !== 1 && +s !== 9) text = text.replace(/^بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ\s*/, '');
                    const words = text.split(/\s+/).filter(w => this.key(w));
                    this.ayahs.push({ s: +s, n: i + 1, surah, words, keys: words.map(w => this.key(w)) });
                });
            }
        });
        return this.loading;
    },

    // يعيد مجموعات: لكل لفظ مطابق، الآيات التي جاء فيها
    find(query, limit = 60) {
        const q = query.split(/\s+/).map(w => this.key(w)).filter(Boolean);
        if (!q.length || !this.ayahs) return [];
        const qb = q.map(k => this.bare(k));
        const groups = new Map();
        let hits = 0;
        for (const a of this.ayahs) {
            for (let i = 0; i + q.length <= a.keys.length; i++) {
                let ok = true;
                for (let k = 0; k < q.length && ok; k++) ok = this.bare(a.keys[i + k]) === qb[k];
                if (!ok) continue;
                const slice = a.words.slice(i, i + q.length);
                const gk = a.keys.slice(i, i + q.length).join(' ');
                if (!groups.has(gk)) groups.set(gk, { words: slice, refs: [] });
                groups.get(gk).refs.push(a);
                if (++hits >= limit) break;
            }
            if (hits >= limit) break;
        }
        return [...groups.values()].sort((x, y) => y.refs.length - x.refs.length);
    },

    render(groups, query) {
        if (!groups.length) return `<p class="search-empty">لم يُعثر على «${escapeHtml(query)}» في المصحف. جرّب كلمات أقل.</p>`;
        const total = groups.reduce((s, g) => s + g.refs.length, 0);
        const branches = groups.map((g, k) => `
            <div class="branch hue-${k % 4} static">
                <span class="branch-words">${g.words.join(' ')}</span>
                <span class="branch-refs">${g.refs.slice(0, 8).map(a => `${a.surah} ${a.n}`).join(' · ')}${g.refs.length > 8 ? ` · و${g.refs.length - 8} غيرها` : ''}${g.refs.length === 1 && groups.length > 1 ? '<em class="alone">وحدها</em>' : ''}</span>
            </div>`).join('');
        return `<p class="search-sum">${total} موضعاً في المصحف${groups.length > 1 ? `، على ${groups.length} ألفاظ` : ''}</p>
            <div class="fork search-fork"><div class="branches">${branches}</div></div>`;
    },
};
