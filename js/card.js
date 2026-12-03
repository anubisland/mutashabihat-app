// بطاقة الموضع: الضابط أولاً، ثم الآيات متجاورة، ثم أقسام تُطوى.
// وضعان: «مراجعة سريعة» (موضع الفرق فقط، والأقسام مطويّة) و«دراسة»
// (الآية كاملة، والأقسام مفتوحة). يعتمد على دوال app.js: getCleanSurahTitle،
// isSameSurah، openMushafModal، والمتغيرات currentMode/currentSurah/isDimmed.

const CARD_MODE_KEY = 'mutashabihat.cardMode';
const EXCERPT_CONTEXT = 3; // كلمات قبل الكلمات الملوّنة وبعدها في المراجعة السريعة

// حقل category يحمل أحياناً رمزاً تقنياً (inter_surah…) وأحياناً موضوعاً عربياً.
const CATEGORY_LABELS = {
    inter: 'بين السور', inter_surah: 'بين السور', 'inter-surah': 'بين السور', cross_surah: 'بين السور',
    intra: 'داخل السورة', intra_surah: 'داخل السورة', intra_inter: 'داخل السورة وخارجها',
};
function categoryLabel(cat) {
    return CATEGORY_LABELS[cat] || cat || 'ضبط المتشابه';
}

function getCardMode() {
    try { return localStorage.getItem(CARD_MODE_KEY) === 'study' ? 'study' : 'quick'; }
    catch (e) { return 'quick'; }
}

function setCardMode(mode) {
    try { localStorage.setItem(CARD_MODE_KEY, mode); } catch (e) { /* وضع خاص: يبقى للجلسة فقط */ }
    document.querySelectorAll('.card-mode-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
    document.querySelectorAll('.verse-row').forEach(row => showVerseFull(row, mode === 'study'));
    document.querySelectorAll('#cardSections details').forEach(d => { d.open = mode === 'study'; });
}

// يقطع نص الآية إلى ما حول الكلمات الملوّنة، ويضع «…» مكان المحذوف.
function verseExcerpt(html) {
    const parts = String(html || '').split(/(<span[^>]*>.*?<\/span>)/);
    const words = [];
    for (const p of parts) {
        if (/^<span/.test(p)) { words.push({ html: p, hl: true }); continue; }
        for (const w of p.split(/\s+/).filter(Boolean)) words.push({ html: w, hl: false });
    }
    if (!words.some(w => w.hl)) return html;
    const keep = words.map((_, i) =>
        words.slice(Math.max(0, i - EXCERPT_CONTEXT), i + EXCERPT_CONTEXT + 1).some(w => w.hl));
    const out = [];
    words.forEach((w, i) => {
        if (keep[i]) out.push(w.html);
        else if (out[out.length - 1] !== '…') out.push('…');
    });
    return out.join(' ');
}

function showVerseFull(row, full) {
    const body = row.querySelector('.quran-script-body');
    const btn = row.querySelector('.verse-toggle');
    if (!body) return;
    body.innerHTML = full ? row.dataset.full : row.dataset.excerpt;
    row.classList.toggle('is-full', full);
    if (btn) btn.innerHTML = full
        ? '<i class="fa-solid fa-compress"></i> موضع الفرق'
        : '<i class="fa-solid fa-expand"></i> الآية كاملة';
}

function verseSurahName(v, cluster) {
    let name = v.surahName || (v.surah ? (String(v.surah).startsWith('سورة') ? v.surah : 'سورة ' + v.surah) : '');
    if (!name && currentMode === 'surah' && surahsData[currentSurah]) name = surahsData[currentSurah].name;
    return String(name || '').replace(/^سورة\s+سورة/, 'سورة').trim();
}

function renderVerseRows(cluster, clusterIndex) {
    const stack = document.getElementById('versesStack');
    stack.innerHTML = '';
    const homeName = currentMode === 'surah' && surahsData[currentSurah] ? surahsData[currentSurah].name : '';
    const full = getCardMode() === 'study';
    cluster.verses.forEach((v, vIndex) => {
        const surah = verseSurahName(v, cluster);
        const other = homeName && !isSameSurah(surah, homeName);
        const html = v.html || v.textHtml || v.text || '';
        const row = document.createElement('div');
        row.className = `verse-row ${isDimmed ? 'dim-mode' : ''}`;
        row.dataset.full = html;
        row.dataset.excerpt = verseExcerpt(html);
        row.innerHTML = `
            <div class="verse-row-ref ${other ? 'other-surah' : ''}">
                <span class="verse-row-surah">${getCleanSurahTitle(surah)}</span>
                <span class="verse-row-ayah">${v.ayah || v.verseNum || ''}</span>
                <button class="verse-row-page" type="button" onclick="openMushafModal(${clusterIndex}, ${vIndex})"
                        title="عرض موضع الآية في صفحة المصحف">
                    <i class="fa-solid fa-book-open"></i> ص ${v.page || '—'}
                </button>
            </div>
            <div class="verse-row-text">
                <div class="quran-script-body"></div>
                <button class="verse-toggle" type="button"></button>
            </div>`;
        row.querySelector('.verse-toggle').addEventListener('click', () => showVerseFull(row, !row.classList.contains('is-full')));
        showVerseFull(row, full);
        stack.appendChild(row);
    });
}

function renderDabit(cluster) {
    const box = document.getElementById('cardDabit');
    if (!box) return;
    // الضابط النثري أولاً، والبيت (إن وُجد واختلف عنه) سطراً ثانياً
    const dabit = cluster.dabit || cluster.rhyme || '';
    const rhyme = cluster.rhyme && cluster.rhyme !== dabit ? cluster.rhyme : '';
    box.hidden = !dabit;
    // a dabit taken from a book (al-Sakhawi's verse) is plain text with its source
    const shown = cluster.dabitSource ? `${esc(dabit)} <small>— ${esc(cluster.dabitSource)}</small>` : dabit;
    box.innerHTML = dabit
        ? `<i class="fa-solid fa-lightbulb"></i> <strong>الضابط:</strong> ${shown}` +
          (rhyme ? `<div class="card-dabit-rhyme">${rhyme}</div>` : '')
        : '';
}

// «قال الكرماني…» وأمثالها لم تُطابَق بالكتب بعد، فيُعرض التوجيه بوصفه مقترحاً،
// أما ما وُثّق بالكتب الثلاثة المعتمدة فيُعرض بشارة التوثيق ورقم الجزء والصفحة.
const UNVERIFIED_NOTE = '<span class="card-badge-unverified">قيد المطابقة على الكتب المعتمدة</span>';
const VERIFIED_NOTE = '<span class="card-badge-verified"><i class="fa-solid fa-check-double"></i> موثّق من أمهات الكتب</span>';

function section(title, body, extraTitle = '') {
    if (!body) return '';
    return `<details><summary><span>${title} ${extraTitle}</span><i class="fa-solid fa-chevron-down"></i></summary>
        <div class="card-section-body">${body}</div></details>`;
}

const esc = s => String(s || '').replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

// Same labels as v2 (v2/js/stage.js sourcesBlock): verbatim or summary, the al-Iskafi
// caution, and the places the book names that the card does not show.
function sourcesHtml(cluster) {
    const srcs = cluster.sources || [];
    if (!srcs.length) return '';
    return `<div class="card-sources-list">${srcs.map(s => `
        <div class="card-source-item">
            <div class="card-source-head">
                <strong>${esc(s.shortName || s.bookName)}</strong>
                <span class="card-source-ref">ج${esc(s.vol || '1')} • ص ${esc(s.page || '—')}${s.num ? ` • مسألة ${esc(s.num)}` : ''}</span>
            </div>
            <div class="card-source-author">${esc(s.author)}${s.edition ? ` — ${esc(s.edition)}` : ''}</div>
            ${s.verbatim ? '<span class="card-badge-verified">نص الكتاب بحروفه</span>' : '<span class="card-badge-unverified">تلخيص، ليس نص الكتاب</span>'}
            ${s.caution ? `<span class="card-badge-unverified">${esc(s.caution)}</span>` : ''}
            ${s.notShown ? `<span class="card-badge-unverified">${esc(s.notShown)}</span>` : ''}
            <div class="card-source-excerpt">${esc(s.excerpt)}</div>
        </div>`).join('')}</div>`;
}

function scaleHtml(cluster) {
    const rows = (cluster.scale || []).filter(s => s && s.word);
    if (!rows.length) return '';
    return `<ul class="card-scale">${rows.map(s =>
        `<li><span class="card-scale-word">${s.word}</span><span class="card-scale-note">${s.note || s.weight || ''}</span></li>`).join('')}</ul>`;
}

function renderCardSections(cluster) {
    const box = document.getElementById('cardSections');
    if (!box) return;
    const badge = cluster.verifiedByBooks ? VERIFIED_NOTE : UNVERIFIED_NOTE;
    box.innerHTML = [
        section('القاعدة والربط', cluster.rule),
        section('الموازنة بين المواضع', scaleHtml(cluster)),
        section('التوجيه العلمي', cluster.alBurhan, badge),
        section('التوثيق بالجزء والصفحة من أمهات الكتب', sourcesHtml(cluster), cluster.sources && cluster.sources.length ? `<span class="card-badge-verified">${cluster.sources.length} مصادر</span>` : ''),
    ].join('');
    const open = getCardMode() === 'study';
    box.querySelectorAll('details').forEach(d => { d.open = open; });
}

function renderClusterCard(cluster, clusterIndex) {
    renderDabit(cluster);
    renderVerseRows(cluster, clusterIndex);
    renderCardSections(cluster);
    document.querySelectorAll('.card-mode-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === getCardMode()));
}

// ── تصنيف المتشابه (متطابق مع v2 وكتب المتشابهات المعتمدة) ──
const TYPE_LABELS = {
    taqdim: 'تقديم وتأخير', ziyada: 'زيادة ونقص', harf: 'إبدال حرف أو أداة', kalima: 'إبدال كلمة',
    tarif: 'تعريف وتنكير', ifrad: 'اختلاف الصيغة', fasila: 'اختلاف الفاصلة',
    tamathul: 'التكرار والتماثل التام', sadr_ajuz: 'تشابه الصدر واختلاف الخاتمة',
    tarakumi: 'متشابه تراكمي ومنظومي', damir: 'الغيبة والخطاب', tadhkir: 'تذكير وتأنيث',
    idgham: 'إدغام وفك', siyaq: 'قيد التنقية (معنوي)', tafarrud: 'لفظ لا نظير له',
};
const LOCATION_LABELS = { intra: 'داخل السورة', pair: 'بين سورتين', multi: 'بين عدة سور' };

function typeTagsHtml(c) {
    const ver = c.verifiedByBooks ? `<span class="type-tag type-verified"><i class="fa-solid fa-check-double"></i> موثّق (${(c.sources || []).length} كتب)</span>` : '';
    const types = (c.types || []).map(t => `<span class="type-tag type-${t}">${TYPE_LABELS[t] || t}</span>`).join('');
    const loc = c.location ? `<span class="type-tag type-location">${LOCATION_LABELS[c.location]}</span>` : '';
    return ver + types + loc;
}

function populateTypeFilter() {
    const sel = document.getElementById('typeFilter');
    if (!sel || sel.options.length > 1) return;
    for (const [code, label] of Object.entries(TYPE_LABELS)) sel.add(new Option(label, code));
}

// يخفي في القائمة المواضع التي ليست من النوع المختار، دون تغيير ترقيمها.
function applyTypeFilter() {
    const sel = document.getElementById('typeFilter');
    const type = sel ? sel.value : '';
    const clusters = getCurrentClusters();
    let shown = 0;
    clusters.forEach((c, i) => {
        const match = !type || (c.types || []).includes(type);
        const card = document.getElementById(`cluster-card-${i}`);
        if (card) card.hidden = !match;
        if (match) shown++;
    });
    const count = document.getElementById('clustersCount');
    if (count) count.textContent = type ? `${shown} من ${clusters.length} موضعاً` : `${clusters.length} موضعاً`;
}

populateTypeFilter();
