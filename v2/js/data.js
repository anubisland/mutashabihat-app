// البيانات: تحميل ../data/surahs.json وتجهيز فهارس التصفح.
// كل الآيات فيها مطابقة للمصحف (انظر tools/README.md).

const TYPES = [
    // [الرمز، الاسم، التعريف] — التصنيف المتفق عليه من كتب المتشابه (docs/research)
    ['taqdim', 'تقديم وتأخير', 'كلمة تتقدّم في موضع وتتأخر في نظيره.'],
    ['ziyada', 'زيادة ونقص', 'كلمة أو أكثر في موضع ليست في نظيره.'],
    ['harf', 'إبدال حرف', 'يختلف حرف واحد: الواو والفاء، أو حرف جر أو عطف.'],
    ['tarif', 'تعريف وتنكير', 'الكلمة معرّفة في موضع ومنكّرة في آخر.'],
    ['ifrad', 'اختلاف الصيغة', 'الكلمة نفسها بصيغة أخرى: إفراد وجمع ونحوهما.'],
    ['damir', 'الغيبة والخطاب', 'يتغير الضمير بين الغائب والمخاطَب.'],
    ['tadhkir', 'تذكير وتأنيث', 'الفعل أو الوصف مذكّر في موضع ومؤنث في آخر.'],
    ['idgham', 'إدغام وفك', 'حرف مدغم في موضع ومفكوك في آخر.'],
    ['fasila', 'اختلاف الفاصلة', 'تختلف خاتمة الآية بين الموضعين.'],
    ['kalima', 'إبدال كلمة', 'كلمة مكان كلمة في السياق نفسه.'],
    ['siyaq', 'تشابه في المعنى', 'تتقارب الآيات معنىً وسياقاً دون فرق لفظي قصير.'],
];
const TYPE_NAME = Object.fromEntries(TYPES.map(([k, n]) => [k, n]));
const LOCATION_NAME = { intra: 'داخل السورة', pair: 'بين سورتين', multi: 'بين عدة سور' };

const Data = {
    surahs: [],   // [{ key, name, clusters }]
    clusters: [], // all clusters, each with .surahKey and .surahName
    byId: new Map(),

    async load() {
        const res = await fetch('../data/surahs.json', { cache: 'no-cache' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const raw = await res.json();
        for (const [key, s] of Object.entries(raw)) {
            const name = s.name.replace(/^سورة\s*/, '');
            const list = (s.clusters || []).map(c => Object.assign(c, { surahKey: key, surahName: name }));
            this.surahs.push({ key, name, clusters: list });
            for (const c of list) { this.clusters.push(c); this.byId.set(c.id, c); }
        }
    },

    ofType(type) { return this.clusters.filter(c => (c.types || []).includes(type)); },
    ofSurah(key) { return (this.surahs.find(s => s.key === key) || { clusters: [] }).clusters; },
    ofJuz(n) { return this.clusters.filter(c => (c.verses || []).some(v => Number(v.juz) === n)); },
    search(q) {
        const t = normalize(q);
        if (!t) return [];
        return this.clusters.filter(c => normalize([c.title, c.dabit, ...(c.verses || []).map(v => v.html)].join(' ')).includes(t));
    },
};

// للبحث: حروف فقط، دون تشكيل ولا اختلاف رسم الألف والياء
function normalize(s) {
    return String(s || '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/[ً-ٰٟۖ-ۭـ]/g, '')
        .replace(/[ٱأإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
        .replace(/\s+/g, ' ').trim();
}

function verseSurah(v, c) {
    return String(v.surahName || v.surah || c.surahName || '').replace(/^سورة\s*/, '').replace(/^ال عمران$/, 'آل عمران');
}

function refsLine(c) {
    return (c.verses || []).map(v => `${verseSurah(v, c)} ${v.ayah}`).join('، ');
}

// الكلمات الملوّنة في آية (من نص المصحف نفسه)
function highlights(html) {
    return [...String(html || '').matchAll(/<span[^>]*>(.*?)<\/span>/g)].map(m => m[1].trim()).filter(Boolean);
}

function escapeHtml(s) {
    return String(s || '').replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
}
