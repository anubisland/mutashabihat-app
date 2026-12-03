// شجرة التفرّع: يُكتب الجذع المشترك مرة واحدة، ثم يتفرّع عند موضع الاختلاف،
// وتُجمع السور التي لها اللفظ نفسه على فرع واحد. مبنية على الكلمات الملوّنة
// في آيات الموضع (وهي من نص المصحف).

const TRUNK_BEFORE = 6; // أقصى ما يُعرض من الجذع قبل التفرّع
const TRUNK_AFTER = 8;  // وبعده

// الآية إلى كلمات: { h: html, n: مفتاح للمقارنة, hl: ملوّنة؟ }
function tokens(html) {
    const out = [];
    let hl = false;
    for (const part of String(html || '').split(/(<span[^>]*>|<\/span>)/)) {
        if (/^<span/.test(part)) { hl = true; continue; }
        if (part === '</span>') { hl = false; continue; }
        for (const w of part.split(/\s+/)) if (normalize(w)) out.push({ h: w, n: normalize(w), hl });
    }
    return out;
}

// كل آية: ما قبل الفرق، والفرق، وما بعده
function splitVerse(v) {
    const t = tokens(v.html || v.textHtml);
    const first = t.findIndex(x => x.hl);
    if (first < 0) return { before: [], diff: t, after: [] };
    let last = t.length - 1;
    while (!t[last].hl) last--;
    return { before: t.slice(0, first), diff: t.slice(first, last + 1), after: t.slice(last + 1) };
}

function commonSuffix(lists) {
    const out = [];
    for (let k = 1; ; k++) {
        const w = lists[0][lists[0].length - k];
        if (!w || !lists.every(l => l[l.length - k] && l[l.length - k].n === w.n)) break;
        out.unshift(w);
    }
    return out;
}
function commonPrefix(lists) {
    const out = [];
    for (let k = 0; ; k++) {
        const w = lists[0][k];
        if (!w || !lists.every(l => l[k] && l[k].n === w.n)) break;
        out.push(w);
    }
    return out;
}

// The highlights do not always cover the same span in every verse («فَمَا»
// in one, «وَمَا كَانَ ٱللَّهُ لِيَظْلِمَهُمْ» in another). Re-cut each diff at
// the longest run of words shared by all verses that starts inside the diffs,
// so the shared words go back to the trunk and only the real difference stays.
function realign(parts) {
    const seqs = parts.map(p => p.diff.concat(p.after));
    let best = null;
    for (let s0 = 0; s0 <= parts[0].diff.length && s0 < seqs[0].length; s0++) {
        const starts = [s0];
        for (let v = 1; v < parts.length; v++) {
            const s = seqs[v].findIndex((w, i) => i < parts[v].diff.length + 1 && w.n === seqs[0][s0].n);
            if (s < 0 || s > parts[v].diff.length) { starts.length = 0; break; }
            starts.push(s);
        }
        // a cut at the edge of every diff changes nothing; skip a start of 0
        // everywhere, which would leave a branch with no words
        if (!starts.length || starts.every(s => s === 0)) continue;
        let run = 0;
        while (seqs.every((q, v) => q[starts[v] + run] && q[starts[v] + run].n === seqs[0][s0 + run].n)) run++;
        // Never slice off highlighted differing words that appear AFTER the shared run
        if (parts.some((p, v) => starts[v] + run < p.diff.length)) continue;
        if (run && (!best || run > best.run)) best = { starts, run };
    }
    if (!best) return parts;
    return parts.map((p, v) => ({
        before: p.before,
        diff: p.diff.slice(0, best.starts[v]),
        after: seqs[v].slice(best.starts[v]),
    }));
}

function buildFork(c) {
    const verses = c.verses || [];
    let parts = verses.map(splitVerse);
    if (parts.length > 1) parts = realign(parts);
    const before = commonSuffix(parts.map(p => p.before)).slice(-TRUNK_BEFORE);
    const after = commonPrefix(parts.map(p => p.after)).slice(0, TRUNK_AFTER);
    const groups = new Map();
    parts.forEach((p, i) => {
        const key = p.diff.map(w => w.n).join(' ');
        if (!groups.has(key)) groups.set(key, { words: p.diff, verses: [] });
        groups.get(key).verses.push(i);
    });
    const branches = [...groups.values()];
    // words that every branch starts or ends with belong to the trunk, not to
    // each branch («…أُهِلَّ» before «بِهِۦ لِغَيْرِ ٱللَّهِ / لِغَيْرِ ٱللَّهِ بِهِۦ»)
    if (branches.length > 1) {
        const diffs = branches.map(b => b.words);
        const minLen = Math.min(...diffs.map(d => d.length));
        const pre = commonPrefix(diffs).slice(0, Math.max(0, minLen - 1));
        const rest = diffs.map(d => d.slice(pre.length));
        const suf = commonSuffix(rest).slice(-Math.max(0, Math.min(...rest.map(d => d.length)) - 1));
        branches.forEach((b, k) => { b.words = rest[k].slice(0, rest[k].length - suf.length); });
        before.push(...pre);
        after.unshift(...suf);
    }
    return { before, after, branches, total: verses.length };
}

const html = ws => ws.map(w => w.h).join(' ');

function renderFork(c, fork, opts = {}) {
    const refs = b => b.verses.map(i => {
        const v = c.verses[i];
        return `<span class="ayah-pill">${verseSurah(v, c)} <b class="ayah-num">﴿${v.ayah}﴾</b>${v.page ? `<small class="ayah-pg">ص ${v.page}</small>` : ''}</span>`;
    }).join('');
    const alone = b => (b.verses.length === 1 && fork.total > 2 ? '<em class="alone">وحدها</em>' : '');
    const branch = (b, k) => `
        <button class="branch hue-${k % 4}" type="button" data-branch="${k}" aria-pressed="${opts.active === k}">
            <span class="branch-words">${opts.hideWords ? '<span class="blank">؟</span>' : b.words.length ? html(b.words) : '<span class="absent">بدون زيادة</span>'}</span>
            <span class="branch-refs">${opts.hideRefs ? '' : refs(b) + alone(b)}</span>
        </button>`;
    return `<div class="fork ${fork.branches.length > 1 ? '' : 'single'}">
        ${fork.before.length ? `<div class="trunk before">${html(fork.before)}</div>` : ''}
        <div class="branches">${fork.branches.map(branch).join('')}</div>
        ${fork.after.length ? `<div class="trunk after">${html(fork.after)}</div>` : ''}
    </div>`;
}
