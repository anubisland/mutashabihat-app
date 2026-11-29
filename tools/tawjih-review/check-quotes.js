// فحص آلي للاقتباسات القرآنية داخل نصوص التوجيه قبل مراجعتها.
// يستخرج كل ما بين {…} أو (…) و﴿…﴾ ويبحث عنه في المصحف كله بعد إزالة التشكيل؛
// ما لا يوجد حرفياً يُكتب مع أقرب آية إليه، ليراجعه المراجِع أولاً.
// الاستعمال: node check-quotes.js batch-01.json > batch-01.quotes.json

const fs = require('fs');
const path = require('path');

const cache = require(path.join(__dirname, '..', '..', 'quran_cache.json'));

// مفتاح المقارنة: هيكل الكلمة بلا تشكيل ولا ألف ولا ياء (يختلف رسمها)، وة=ه
function key(t) {
    return String(t)
        .replace(/﻿/g, '')
        .replace(/[ؐ-ًؚ-ٰٟۖ-ۭـ]/g, '')
        .replace(/[إأآٱءؤئ]/g, 'ا')
        .replace(/[ىي]/g, '').replace(/ة/g, 'ه') // ya and alif maqsura vary with the rasm: drop both
        .replace(/[^ء-ي\s]/g, ' ')
        .replace(/ا/g, '') // the rasm drops many alifs; ignore them all
        .replace(/\s+/g, ' ').trim();
}

const ayahs = [];
for (const s of Object.values(cache)) {
    for (const a of s.ayahs) ayahs.push({ ref: `${s.number}:${a.numberInSurah}`, k: key(a.text) });
}
const whole = ayahs.map(a => a.k).join(' | ');

function nearest(q) {
    const words = q.split(' ');
    let best = null;
    for (const a of ayahs) {
        const hit = words.filter(w => a.k.includes(w)).length;
        if (!best || hit > best.hit) best = { ref: a.ref, hit };
    }
    return best && `${best.ref} (${best.hit}/${words.length} كلمة)`;
}

const items = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const out = [];
for (const it of items) {
    const quotes = [...String(it.tawjih).matchAll(/[{﴿(]([^{}﴿﴾()]{6,})[}﴾)]/g)].map(m => m[1]);
    const missing = [];
    for (const q of quotes) {
        const parts = q.split(/\s*[*…]+\s*|\.\.\./).map(key).filter(p => p.split(' ').length >= 2);
        for (const p of parts) if (!whole.includes(p)) missing.push({ quote: q, closest: nearest(p) });
    }
    if (missing.length) out.push({ id: it.id, missing });
}
process.stdout.write(JSON.stringify(out, null, 1));
