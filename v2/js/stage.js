// مسرح الموضع: الشجرة في الأعلى، وبجانبها التدبر — «لماذا جاء هنا بهذا اللفظ؟».
// الضغط على فرع يعرض سياقه في سورته؛ و«المسبار» يُخفي الفروع للاختبار.

const Stage = {
    current: null,
    fork: null,
    active: 0,

    show(c) {
        this.current = c;
        this.fork = buildFork(c);
        this.active = 0;
        const tags = (c.types || []).map(t => `<span class="chip"${c.typesComputed ? ' title="نوع الفرق محسوب آليًّا من نص المصحف"' : ''}>${TYPE_NAME[t] || t}</span>`).join('');
        const verifiedBadge = c.verifiedByBooks
            ? `<span class="chip verified-chip">✓ موثّق في ${(c.sources || []).length} من أمهات الكتب</span>`
            : '';
        const posChip = c.surahIndex
            ? `<span class="chip num-chip">موضع ${c.surahIndex} من ${c.surahTotal}</span>`
            : '';
        const ayahsStrip = (c.verses || []).map(v =>
            `<span class="stage-ayah-tag">${verseSurah(v, c)} <b>﴿${v.ayah}﴾</b>${v.page ? `<small>ص ${v.page}</small>` : ''}</span>`
        ).join('');
        document.getElementById('stage').innerHTML = `
            <button class="back-btn" type="button" data-back="list">→ المواضع</button>
            <header class="stage-head">
                <div class="chips">${posChip}${verifiedBadge}${tags}<span class="chip muted">${LOCATION_NAME[c.location] || ''}</span></div>
                <h1 class="stage-title">${c.title}</h1>
                <div class="stage-ayahs-strip" aria-label="أرقام الآيات المقارنة"><span class="strip-label">الآيات:</span>${ayahsStrip}</div>
            </header>
            <div class="stage-grid">
                <section class="tree-pane" aria-label="شجرة التفرّع">
                    <div id="forkHost">${renderFork(c, this.fork, { active: 0 })}</div>
                    ${c.dabit || c.rhyme ? `<p class="dabit"><b>الضابط</b> ${c.dabitSource ? `${escapeHtml(c.dabit)} <small>— ${escapeHtml(c.dabitSource)}</small>` : c.dabit || c.rhyme}</p>` : ''}
                    <div class="tree-actions">
                        <button type="button" class="pill" data-action="quiz">المسبار: اختبر نفسك</button>
                        <button type="button" class="pill ghost" data-action="full">الآيات كاملة</button>
                    </div>
                    <div id="fullVerses" hidden></div>
                </section>
                <aside class="why-pane" id="whyPane" aria-live="polite"></aside>
            </div>`;
        this.renderWhy();
        document.getElementById('stage').scrollTop = 0;
    },

    selectBranch(k) {
        this.active = k;
        document.querySelectorAll('#forkHost .branch').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.branch) === k)));
        this.renderWhy();
    },

    // التدبر: سياق الفرع المختار أولاً، ثم ما يربط المواضع كلها
    renderWhy() {
        const c = this.current, b = this.fork.branches[this.active];
        const branchNotes = b.verses.map(i => {
            const v = c.verses[i];
            const scale = (c.scale || [])[i];
            const note = v.contextNote || (scale && (scale.note || scale.weight)) || '';
            return `<div class="why-verse hue-${this.active % 4}">
                <div class="why-ref"><span class="ayah-badge-inline">${verseSurah(v, c)} • آية <b>﴿${v.ayah}﴾</b>${v.page ? ` • ص ${v.page}` : ''}</span></div>
                <p class="why-text">${v.html} <span class="mushaf-ayah-end">﴿${v.ayah}﴾</span></p>
                ${note ? `<p class="why-note">${note}</p>` : ''}
            </div>`;
        }).join('');
        const tadabbur = (Array.isArray(c.tadabbur) ? c.tadabbur : c.tadabbur ? [c.tadabbur] : [])
            .map(t => (typeof t === 'string' ? { h: 'تدبّر', d: t } : t));
        document.getElementById('whyPane').innerHTML = `
            <h2 class="why-title">لماذا جاء هنا بهذا اللفظ؟</h2>
            ${branchNotes}
            ${c.rule ? `<section class="why-block"><h3>الربط بين المواضع</h3><p>${c.rule}</p></section>` : ''}
            ${c.alBurhan ? this.tawjihBlock(c) : ''}
            ${this.sourcesBlock(c)}
            ${!c.verifiedByBooks ? tadabbur.map(t => `<section class="why-block"><h3>${t.h || 'تدبّر'}</h3><p>${t.d}</p></section>`).join('') : ''}`;
    },

    // التوجيه وحالة مراجعته: «موثّق بالكتب» و«روجع آلياً» يظهران دائماً، وما لم يُراجَع
    // أو يحتاج عالماً يحمل class="unreviewed" فيخفيه الإعداد عند طلب ذلك
    tawjihBlock(c) {
        const state = {
            books_verified: ['', 'badge verified', '✓ موثّق بالكتب المعتمدة'],
            auto: ['', 'badge ok', 'روجع آلياً'],
            flag: ['unreviewed', 'badge warn', 'يحتاج مراجعة عالم'],
        }[c.tawjihReview] || ['unreviewed', 'badge', 'مقترح، لم يُراجَع على الكتب'];
        return `<section class="why-block ${state[0]}"><h3>التوجيه العلمي <span class="${state[1]}">${state[2]}</span></h3><p>${c.alBurhan}</p></section>`;
    },

    sourcesBlock(c) {
        const srcs = c.sources || [];
        if (!srcs.length) return '';
        return `<section class="why-block sources-block">
            <h3>التوثيق من أمهات كتب المتشابهات <span class="badge verified">${srcs.length} ${srcs.length === 1 ? 'مصدر' : srcs.length === 2 ? 'مصدران' : 'مصادر'}</span></h3>
            <div class="source-cards">${srcs.map(s => `
                <div class="source-cite-card">
                    <div class="source-cite-head">
                        <strong class="source-book-name">${escapeHtml(s.shortName || s.bookName)}</strong>
                        <span class="source-ref-pill">ج${escapeHtml(s.vol || '1')} • ص ${escapeHtml(s.page || '—')}${s.num ? ` • مسألة ${escapeHtml(s.num)}` : ''}</span>
                    </div>
                    <div class="source-author">${escapeHtml(s.author || '')}${s.edition ? ` — ${escapeHtml(s.edition)}` : ''}</div>
                    ${s.verbatim ? '<span class="badge verified">نص الكتاب بحروفه</span>' : '<span class="badge warn">تلخيص، ليس نص الكتاب</span>'}
                    ${s.placementReview ? `<span class="badge warn">${escapeHtml(s.placementReview)}</span>` : ''}
                    ${s.caution ? `<span class="badge warn">${escapeHtml(s.caution)}</span>` : ''}
                    ${s.notShown ? `<span class="badge">${escapeHtml(s.notShown)}</span>` : ''}
                    <p class="source-excerpt${s.verbatim ? ' verbatim' : ''}">${escapeHtml(s.excerpt || '')}</p>
                </div>`).join('')}
            </div>
        </section>`;
    },

    toggleFull() {
        const box = document.getElementById('fullVerses');
        box.hidden = !box.hidden;
        if (!box.hidden && !box.innerHTML) {
            const c = this.current;
            box.innerHTML = c.verses.map(v => `<div class="full-verse"><span class="full-ref"><span class="ayah-badge-inline">${verseSurah(v, c)} • آية <b>﴿${v.ayah}﴾</b> • صفحة ${v.page || '—'}</span></span>
                <p>${v.html} <span class="mushaf-ayah-end">﴿${v.ayah}﴾</span></p></div>`).join('');
        }
    },
};
