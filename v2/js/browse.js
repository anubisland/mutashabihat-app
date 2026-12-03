// مداخل التصفح (نوع الفرق / السورة / الجزء) وقائمة المواضع.

const Browse = {
    selection: null, // { axis, value }

    renderAxis(axis) {
        document.querySelectorAll('.axis-tab').forEach(t => t.setAttribute('aria-selected', String(t.dataset.axis === axis)));
        const body = document.getElementById('axisBody');
        body.innerHTML = axis === 'type' ? this.typeCards() : axis === 'surah' ? this.surahRows() : this.juzGrid();
        this.markCurrent();
    },

    typeCards() {
        const used = new Set(); // لا يتكرر مثال واحد على بطاقتين
        const card = ([key, name, def]) => {
            const list = Data.ofType(key);
            const example = this.exampleOf(list, key, used);
            return `<button class="type-card" data-select="type:${key}">
                <span class="type-name">${name}</span><span class="type-count">${list.length}</span>
                <span class="type-def">${def}</span>
                ${example ? `<span class="type-example">${example}</span>` : ''}
            </button>`;
        };
        return `<p class="type-group">أولاً: المتشابه اللفظي (بأنواعه الدقيقة)</p>${TYPES.filter(t => t[3] === 'lafzi').map(card).join('')}
            <p class="type-group">ثانياً: المتشابه التراكمي والمنظومي</p>${TYPES.filter(t => t[3] === 'tarakumi').map(card).join('')}
            <p class="type-group">مواضع قيد المطابقة على الكتب (السور الأخرى)</p>${TYPES.filter(t => t[3] === 'pending').map(card).join('')}`;
    },

    // مثال حقيقي قصير من فرعَي شجرة موضع واحد، يطابق النوع نفسه:
    // التقديم = الكلمات نفسها بترتيب آخر، والزيادة = فرع يحوي الآخر وزيادة
    exampleOf(list, type, used = new Set()) {
        const keys = ws => ws.map(w => w.n);
        const fits = (a, b) => {
            const ka = keys(a), kb = keys(b);
            if (type === 'taqdim') return ka.length > 1 && ka.join(' ') !== kb.join(' ') && [...ka].sort().join(' ') === [...kb].sort().join(' ');
            if (type === 'ziyada') { const [s, l] = ka.length < kb.length ? [ka, kb] : [kb, ka]; return s.every(k => l.includes(k)) && l.length > s.length; }
            if (type === 'kalima') return ka.length === 1 && kb.length === 1 && ka[0].replace(/^[وف]/, '') !== kb[0].replace(/^[وف]/, '');
            return ka.join(' ') !== kb.join(' ');
        };
        for (const c of list) {
            const [a, b] = buildFork(c).branches.map(br => br.words);
            if (!a || !b || a.length > 3 || b.length > 3 || !fits(a, b)) continue;
            const show = ws => ws.length ? ws.map(w => w.h).join(' ') : '—';
            const ex = `${show(a)} / ${show(b)}`;
            if (used.has(ex)) continue;
            used.add(ex);
            return ex;
        }
        return '';
    },

    surahRows() {
        return Data.surahs.map((s, i) => {
            // every source card in the surah quotes its book verbatim
            const isVerified = s.clusters.length > 0 && s.clusters.every(c => (c.sources || []).length && c.sources.every(x => x.verbatim));
            return `<button class="surah-row" data-select="surah:${s.key}">
                <span class="surah-num">${i + 1}</span>
                <span class="surah-name">${s.name}${isVerified ? ' <span class="badge verified" style="font-size:0.68rem;">✓ من الكتب بنصوصها</span>' : ''}</span>
                <span class="surah-count">${Data.ofSurah(s.key).length}</span></button>`;
        }).join('');
    },

    juzGrid() {
        return `<div class="juz-grid">${Array.from({ length: 30 }, (_, i) =>
            `<button class="juz-chip" data-select="juz:${i + 1}">${i + 1}</button>`).join('')}</div>`;
    },

    markCurrent() {
        const cur = this.selection ? `${this.selection.axis}:${this.selection.value}` : '';
        document.querySelectorAll('[data-select]').forEach(el => el.setAttribute('aria-current', String(el.dataset.select === cur)));
    },

    select(axis, value) {
        this.selection = { axis, value };
        this.markCurrent();
        let list, title;
        if (axis === 'type') { list = Data.ofType(value); title = TYPE_NAME[value]; }
        else if (axis === 'surah') { list = Data.ofSurah(value); title = 'سورة ' + Data.surahs.find(s => s.key === value).name; }
        else { list = Data.ofJuz(Number(value)); title = `الجزء ${value}`; }
        this.renderList(title, list);
    },

    renderList(title, list, intro = '') {
        document.getElementById('listTitle').innerHTML = title;
        document.getElementById('listMeta').textContent = list.length ? `${list.length} موضعاً` : (intro ? '' : 'لا مواضع هنا');
        document.getElementById('listIntro').innerHTML = intro;
        document.getElementById('listItems').innerHTML = list.slice(0, 400).map((c, idx) => `<li><button class="item" data-cluster="${c.id}">
            <div class="item-top-row">
                <span class="item-num">${idx + 1}</span>
                <span class="item-refs">${refsLine(c)}${c.verifiedByBooks ? ' <span class="badge verified" style="font-size:0.65rem;">✓ موثّق</span>' : ''}</span>
            </div>
            <span class="item-title">${c.title}</span>
            <span class="chips">${(c.types || []).filter(t => t !== 'siyaq').map(t => `<span class="chip">${TYPE_NAME[t] || t}</span>`).join('')}</span>
        </button></li>`).join('');
        this.markItem(Stage.current && Stage.current.id);
    },

    markItem(id) {
        document.querySelectorAll('.item').forEach(el => el.setAttribute('aria-current', String(el.dataset.cluster === id)));
    },
};
