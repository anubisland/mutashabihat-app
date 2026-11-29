// المسبار: تُخفى ألفاظ الفروع، وعلى الحافظ أن يضع كل سورة على فرعها.

const Quiz = {
    order: [], step: 0, score: 0,

    start() {
        const c = Stage.current;
        if (Stage.fork.branches.length < 2) { alert('هذا الموضع لفظه واحد في كل سوره، فلا فروع للاختبار.'); return; }
        this.order = c.verses.map((_, i) => i).sort(() => Math.random() - 0.5);
        this.step = 0; this.score = 0;
        this.ask();
    },

    ask() {
        const c = Stage.current, fork = Stage.fork;
        const host = document.getElementById('forkHost');
        if (this.step >= this.order.length) {
            host.innerHTML = renderFork(c, fork, { active: -1 }) +
                `<p class="quiz-result">أصبت ${this.score} من ${this.order.length}.</p>
                 <button type="button" class="pill" data-action="quiz">أعد الاختبار</button>`;
            return;
        }
        const i = this.order[this.step];
        const v = c.verses[i];
        host.innerHTML = renderFork(c, fork, { hideRefs: true, active: -1 }) +
            `<p class="quiz-ask">في <b>${verseSurah(v, c)} ${v.ayah}</b>: أيّ الفروع؟</p>`;
        host.querySelectorAll('.branch').forEach(btn => btn.addEventListener('click', e => {
            e.stopPropagation();
            this.answer(Number(btn.dataset.branch), i, btn);
        }, { once: true }));
    },

    answer(k, verseIndex, btn) {
        const right = Stage.fork.branches[k].verses.includes(verseIndex);
        if (right) this.score++;
        btn.classList.add(right ? 'right' : 'wrong');
        setTimeout(() => { this.step++; this.ask(); }, right ? 500 : 1200);
    },
};
