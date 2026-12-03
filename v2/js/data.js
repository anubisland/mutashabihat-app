// البيانات: تحميل ../data/surahs.json وتجهيز فهارس التصفح.
// كل الآيات فيها مطابقة للمصحف (انظر tools/README.md).

const TYPES = [
    // [الرمز، الاسم، التعريف، المجموعة] — التصنيف العلمي الدقيق من كتب المتشابهات المعتمدة
    ['taqdim', 'تقديم وتأخير', 'تقديم لفظ أو جملة في موضع وتأخيرها في نظيره.', 'lafzi'],
    ['ziyada', 'زيادة ونقص', 'زيادة كلمة أو حرف في موضع وتجرد نظيره منه.', 'lafzi'],
    ['harf', 'إبدال حرف أو أداة', 'تغاير حرف واحد: الواو والفاء، إلى وعلى، لن ولا، ونحوها.', 'lafzi'],
    ['kalima', 'إبدال كلمة', 'كلمة مكان كلمة مقاربة لها في السياق نفسه.', 'lafzi'],
    ['tarif', 'تعريف وتنكير', 'الكلمة معرّفة بـ «أل» في موضع ومنكّرة في نظيره.', 'lafzi'],
    ['ifrad', 'اختلاف الصيغة', 'إفراد وجمع، أو صيغة فعلية كـ «تبع / اتبع»، أو جمع كثرة وقلة.', 'lafzi'],
    ['fasila', 'اختلاف الفاصلة', 'اتفاق السياق وافتراق خاتمة الآية وفاصلتها.', 'lafzi'],
    ['tamathul', 'التكرار والتماثل التام', 'تطابق الآية أو الجملة بحروفها في موضعين أو أكثر لحكمة سياقية.', 'lafzi'],
    ['sadr_ajuz', 'تشابه الصدر واختلاف الخاتمة', 'اتفاق مطلع الآيتين وافتراق العجز أو الجواب.', 'lafzi'],
    ['damir', 'الغيبة والخطاب', 'تغاير الضمير بين الغائب والمخاطَب أو الإظهار والإضمار.', 'lafzi'],
    ['tadhkir', 'تذكير وتأنيث', 'الفعل أو الوصف مذكّر في موضع ومؤنث في آخر.', 'lafzi'],
    ['idgham', 'إدغام وفك', 'حرف مدغم في موضع ومفكوك في آخر.', 'lafzi'],
    ['tafarrud', 'لفظ لا نظير له', 'لفظ نبّه الكتاب على أنه لم يأتِ في القرآن غير هذا الموضع («ليس في القرآن غيره»).', 'lafzi'],
    ['tarakumi', 'المتشابه التراكمي والمنظومي', 'سلاسل ومنظومات متكررة تتدرج عبر السورة أو القرآن (كفواتح الم، يسألونك، إبليس، القبلة).', 'tarakumi'],
    ['siyaq', 'قيد التنقية (تشابه معنوي)', 'مواضع في سائر السور قيد المراجعة والمطابقة على الكتب الثلاثة.', 'pending'],
];
const TYPE_NAME = Object.fromEntries(TYPES.map(([k, n]) => [k, n]));
const LOCATION_NAME = { intra: 'داخل السورة', same: 'داخل السورة', pair: 'بين سورتين', multi: 'بين عدة سور' };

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
            const rawList = s.clusters || [];
            const list = rawList.map((c, idx) => Object.assign(c, {
                surahKey: key,
                surahName: name,
                surahIndex: idx + 1,
                surahTotal: rawList.length
            }));
            this.surahs.push({ key, name, clusters: list });
            for (const c of list) { this.clusters.push(c); this.byId.set(c.id, c); }
        }
    },

    ofType(type) { return this.clusters.filter(c => (c.types || []).includes(type)); },
    // A topic is stored once, under the surah where it first occurs; a surah also lists the
    // topics stored elsewhere that include one of its ayahs.
    ofSurah(key) {
        const s = this.surahs.find(x => x.key === key);
        if (!s) return [];
        const shared = this.clusters.filter(c => c.surahKey !== key
            && (c.verses || []).some(v => normalize(verseSurah(v, c)).replace(/^ال/, '') === normalize(s.name).replace(/^ال/, '')));
        return s.clusters.concat(shared);
    },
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
    return (c.verses || []).map(v => `${verseSurah(v, c)} ﴿${v.ayah}﴾`).join(' · ');
}

// الكلمات الملوّنة في آية (من نص المصحف نفسه)
function highlights(html) {
    return [...String(html || '').matchAll(/<span[^>]*>(.*?)<\/span>/g)].map(m => m[1].trim()).filter(Boolean);
}

function escapeHtml(s) {
    return String(s || '').replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
}
