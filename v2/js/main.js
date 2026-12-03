// التشغيل وربط الأحداث: التصفح، البحث أثناء الكتابة، الشجرة، والهاتف.

function setView(view) { document.body.dataset.view = view; }

function openCluster(id) {
    const c = Data.byId.get(id);
    if (!c) return;
    Stage.show(c);
    Browse.markItem(id);
    setView('stage');
    history.replaceState(null, '', '#' + encodeURIComponent(id));
}

// البحث: المصحف كله (مجمّعاً على فروع) + المواضع المشروحة التي فيها العبارة
let searchTimer = null;
function onSearch(q) {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(async () => {
        q = q.trim();
        if (q.length < 3) { if (Browse.selection) Browse.select(Browse.selection.axis, Browse.selection.value); return; }
        document.getElementById('listIntro').innerHTML = '<p class="search-sum">جارٍ البحث في المصحف…</p>';
        await MushafSearch.load();
        const fork = MushafSearch.render(MushafSearch.find(q), q);
        const curated = Data.search(q);
        Browse.renderList(`«${escapeHtml(q)}»`, curated,
            fork + (curated.length ? '<h3 class="list-sub">مواضع مشروحة فيها هذه العبارة</h3>' : ''));
        setView('list');
    }, 220);
}

document.addEventListener('click', e => {
    const t = e.target.closest('[data-axis],[data-select],[data-cluster],[data-branch],[data-action],[data-back]');
    if (!t) return;
    if (t.dataset.axis) Browse.renderAxis(t.dataset.axis);
    else if (t.dataset.select) { const [axis, value] = t.dataset.select.split(':'); Browse.select(axis, value); setView('list'); }
    else if (t.dataset.cluster) openCluster(t.dataset.cluster);
    else if (t.dataset.branch !== undefined && !t.classList.contains('static')) Stage.selectBranch(Number(t.dataset.branch));
    else if (t.dataset.action === 'quiz') Quiz.start();
    else if (t.dataset.action === 'full') Stage.toggleFull();
    else if (t.dataset.back) setView(t.dataset.back);
});

document.getElementById('search').addEventListener('input', e => onSearch(e.target.value));

(async function init() {
    setView('browse');
    try {
        await Data.load();
    } catch (err) {
        document.getElementById('loading').textContent = 'تعذّر تحميل المواضع. تحقّق من الاتصال ثم أعد تحميل الصفحة.';
        return;
    }
    document.getElementById('loading').hidden = true;
    Browse.renderAxis('surah');
    Browse.select('surah', 'baqarah');
    const id = decodeURIComponent(location.hash.slice(1));
    const defaultId = Data.byId.has('bq_v_16') ? 'bq_v_16' : Data.ofSurah('baqarah')[0].id;
    openCluster(Data.byId.has(id) ? id : defaultId);
    if (window.innerWidth <= 900) setView('stage');
})();

// The home address (../index.html) opens the interface used last.
try { localStorage.setItem('miraj-ui', 'modern'); } catch (e) { /* private mode: home opens v2 */ }

// The site-wide service worker (../sw.js) serves this page offline once it has been opened.
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('../sw.js', { scope: '../' }).catch(() => {});
}
