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
        const card = ([key, name, def]) => {
            const list = Data.ofType(key);
            const example = this.exampleOf(list);
            return `<button class="type-card" data-select="type:${key}">
                <span class="type-name">${name}</span><span class="type-count">${list.length}</span>
                <span class="type-def">${def}</span>
                ${example ? `<span class="type-example">${example}</span>` : ''}
            </button>`;
        };
        return `<p class="type-group">الفروق اللفظية</p>${TYPES.filter(([k]) => k !== 'siyaq').map(card).join('')}
            <p class="type-group">وتشابه المعنى</p>${card(TYPES.find(([k]) => k === 'siyaq'))}`;
    },

    // مثال حقيقي قصير: الكلمات الملوّنة في آيتين من موضع واحد
    exampleOf(list) {
        for (const c of list) {
            const [a, b] = (c.verses || []).map(v => highlights(v.html)[0]).filter(Boolean);
            if (a && b && normalize(a) !== normalize(b) && a.split(' ').length <= 3 && b.split(' ').length <= 3) return `${a} / ${b}`;
        }
        return '';
    },

    surahRows() {
        return Data.surahs.map((s, i) => `<button class="surah-row" data-select="surah:${s.key}">
            <span class="surah-num">${i + 1}</span><span class="surah-name">${s.name}</span>
            <span class="surah-count">${s.clusters.length}</span></button>`).join('');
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
        document.getElementById('listItems').innerHTML = list.slice(0, 400).map(c => `<li><button class="item" data-cluster="${c.id}">
            <span class="item-refs">${refsLine(c)}</span>
            <span class="item-title">${c.title}</span>
            <span class="chips">${(c.types || []).filter(t => t !== 'siyaq').map(t => `<span class="chip">${TYPE_NAME[t]}</span>`).join('')}</span>
        </button></li>`).join('');
        this.markItem(Stage.current && Stage.current.id);
    },

    markItem(id) {
        document.querySelectorAll('.item').forEach(el => el.setAttribute('aria-current', String(el.dataset.cluster === id)));
    },
};
