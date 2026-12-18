// =========================================================================
// محرك البحث القرآني الذكي الموحد (Smart Quran Search Engine)
// =========================================================================
let currentSearchScope = 'surah'; // 'surah', 'juz', 'quran'
let fullQuranVersesIndex = null;

// تهيئة فهرس القرآن الكامل من quran_cache.json
function initQuranSearchIndex() {
    if (fullQuranVersesIndex) return Promise.resolve(fullQuranVersesIndex);
    return fetch('./quran_cache.json')
        .then(r => r.json())
        .then(data => {
            fullQuranVersesIndex = [];
            for (const [sId, sData] of Object.entries(data)) {
                const sNum = parseInt(sId);
                const cleanName = sData.name.replace('سُورَةُ ', '').replace('سورة ', '').trim();
                for (const a of sData.ayahs) {
                    fullQuranVersesIndex.push({
                        surahNum: sNum,
                        surahName: cleanName,
                        ayah: a.numberInSurah,
                        juz: a.juz,
                        page: a.page,
                        rawText: a.text,
                        normText: normalizeQuranSearchText(a.text)
                    });
                }
            }
            return fullQuranVersesIndex;
        })
        .catch(err => {
            console.warn('Could not load full quran_cache.json for offline index:', err);
            return null;
        });
}

// تطبيع النص القرآني للبحث مع دعم الألف الخنجرية وتجريد التشكيل
function normalizeQuranSearchText(str) {
    if (!str) return '';
    return str
        .replace(/\u0670/g, 'ا') // الألف الخنجرية -> ألف صريحة
        .replace(/[\u064B-\u065F\u06D6-\u06ED]/g, '') // إزالة التشكيل وعلامات الوقف
        .replace(/[إأآٱا]/g, 'ا')
        .replace(/[ىي]/g, 'ي')
        .replace(/ة/g, 'ه')
        .replace(/ؤ/g, 'و')
        .replace(/ئ/g, 'ي')
        .replace(/ء/g, '')
        .replace(/[^\u0621-\u064A0-9\s:]/g, '')
        .trim();
}

function openSmartSearchModal() {
    const m = document.getElementById('smartSearchModal');
    if (m) {
        m.style.display = 'flex';
        // تحديث اسم السورة الحالية والجزء في الكبسولات
        const meta = surahsData[currentSurah] || { name: 'السورة' };
        const scopeSurahNameEl = document.getElementById('scopeSurahName');
        if (scopeSurahNameEl) scopeSurahNameEl.textContent = meta.name.replace('سورة ', '');
        
        const SURAH_JUZ_MAP = {
            fatihah: 1, baqarah: 1, aal_imran: 3, nisa: 4, maidah: 6, anam: 7, araf: 8, anfal: 9, tawbah: 10,
            yunus: 11, hud: 11, yusuf: 12, rad: 13, ibrahim: 13, hijr: 14, nahl: 14, isra: 15,
            kahf: 15, maryam: 16, taha: 16, anbiya: 17, hajj: 17, muminun: 18, nur: 18, furqan: 18,
            shuara: 19, naml: 19, qasas: 20, ankabut: 20, rum: 21, luqman: 21, sajdah: 21, ahzab: 21,
            saba: 22, fatir: 22, yasin: 22, saffat: 23, sad: 23, zumar: 23, ghafir: 24, fussilat: 24,
            shura: 25, zukhruf: 25, dukhan: 25, jathiyah: 25, ahqaf: 26, muhammad: 26, fath: 26, hujurat: 26,
            qaf: 26, dhariyat: 26, tur: 27, najm: 27, qamar: 27, rahman: 27, waqiah: 27, hadid: 27,
            mujadilah: 28, hashr: 28, mumtahanah: 28, saff: 28, jumuah: 28, munafiqun: 28, taghabun: 28,
            talaq: 28, tahrim: 28, mulk: 29, qalam: 29, haqqah: 29, maarij: 29, nuh: 29, jinn: 29,
            muzzammil: 29, muddaththir: 29, qiyamah: 29, insan: 29, mursalat: 29, naba: 30, naziat: 30, abas: 30, takwir: 30, infitar: 30, mutaffifin: 30, inshiqaq: 30, burooj: 30, tariq: 30, ala: 30, ghashiyah: 30, fajr: 30, balad: 30, shams: 30, layl: 30, duha: 30, sharh: 30, teen: 30, alaq: 30, qadr: 30, bayyinah: 30, zalzalah: 30, adiyat: 30, qariah: 30, takathur: 30, asr: 30, humazah: 30, fil: 30, quraysh: 30, maaun: 30, kawthar: 30, kafiroon: 30, nasr: 30, masad: 30, ikhlas: 30, falaq: 30, nas: 30
        };
        let curJuz = SURAH_JUZ_MAP[currentSurah] || 1;
        const clusters = getCurrentClusters();
        if (clusters && clusters[0] && clusters[0].verses && clusters[0].verses[0]) {
            const v0 = clusters[0].verses[0];
            if (v0.juz && !isNaN(parseInt(v0.juz))) {
                curJuz = parseInt(v0.juz);
            } else if (v0.quarter) {
                const m = v0.quarter.match(/الحزب\s*(\d+)/);
                if (m) curJuz = Math.ceil(parseInt(m[1]) / 2);
            }
        }
        if (!curJuz || isNaN(curJuz)) curJuz = 1;
        const scopeJuzNumEl = document.getElementById('scopeJuzNum');
        if (scopeJuzNumEl) scopeJuzNumEl.textContent = curJuz;

        // بدء تحميل الفهرس الكامل إن لم يكن محملاً
        initQuranSearchIndex();

        const inp = document.getElementById('smartSearchInput');
        if (inp) {
            inp.focus();
            if (inp.value.trim()) handleSmartSearch();
            else renderSearchInitialState();
        }
    }
}

function closeSmartSearchModal() {
    const m = document.getElementById('smartSearchModal');
    if (m) m.style.display = 'none';
}

function setSearchScope(scope, btn) {
    currentSearchScope = scope;
    document.querySelectorAll('.search-scope-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    handleSmartSearch();
}

function clearSmartSearch() {
    const inp = document.getElementById('smartSearchInput');
    if (inp) {
        inp.value = '';
        const clearBtn = document.getElementById('btnClearSearch');
        if (clearBtn) clearBtn.style.display = 'none';
        renderSearchInitialState();
        inp.focus();
    }
}

function renderSearchInitialState() {
    const container = document.getElementById('smartSearchResultsContainer');
    if (!container) return;
    const meta = surahsData[currentSurah] || { name: 'سورة البقرة' };
    container.innerHTML = `
        <div style="text-align: center; padding: 2.5rem 1rem; color: var(--text-muted);">
            <i class="fa-solid fa-feather-pointed" style="font-size: 2.2rem; color: var(--gold); opacity: 0.6; margin-bottom: 0.8rem;"></i>
            <div style="font-size: 0.95rem; color: #fff; font-weight: 700; margin-bottom: 0.4rem;">
                ابدأ بالبحث في متشابهات القرآن الكريم
            </div>
            <p style="font-size: 0.78rem; line-height: 1.6; max-width: 440px; margin: 0 auto;">
                اكتب رقماً (مثلاً <span style="color:var(--gold); font-weight:800;">25</span>) للانتقال المباشر لآية، أو اكتب كلمات (مثلاً <span style="color:var(--gold); font-weight:800;">جنات وعيون</span> أو <span style="color:var(--gold); font-weight:800;">سحر مستمر</span>) لإظهار المجمع القرآني المقارن والفوارق الجراحية.
            </p>
        </div>
    `;
}

function handleSmartSearch() {
    const inp = document.getElementById('smartSearchInput');
    const clearBtn = document.getElementById('btnClearSearch');
    const container = document.getElementById('smartSearchResultsContainer');
    if (!inp || !container) return;

    const rawQuery = inp.value.trim();
    if (clearBtn) clearBtn.style.display = rawQuery ? 'block' : 'none';

    if (!rawQuery) {
        renderSearchInitialState();
        return;
    }

    const isNumeric = /^[0-9]+$/.test(rawQuery);
    const normQuery = normalizeQuranSearchText(rawQuery);

    const activeClusters = getCurrentClusters();
    const curJuz = (activeClusters && activeClusters[0] && activeClusters[0].verses && activeClusters[0].verses[0]) ? activeClusters[0].verses[0].juz : 1;

    let matchingClusters = [];

    // 1. البحث في مجمعات المتشابهات
    for (const [sKey, sData] of Object.entries(surahsData)) {
        // تصفية حسب النطاق
        if (currentSearchScope === 'surah' && sKey !== currentSurah) continue;

        sData.clusters.forEach((c, cIdx) => {
            const matchByJuz = (currentSearchScope === 'juz') ? c.verses.some(v => v.juz === curJuz) : true;
            if (!matchByJuz) return;

            let isMatch = false;
            let matchedVerse = null;

            if (isNumeric) {
                const targetAyah = parseInt(rawQuery);
                matchedVerse = c.verses.find(v => v.ayah === targetAyah);
                if (matchedVerse) isMatch = true;
            } else {
                // مطابقة العنوان أو الوصف
                const normTitle = normalizeQuranSearchText(c.title);
                const normSub = normalizeQuranSearchText(c.subtitle);
                if (normTitle.includes(normQuery) || normSub.includes(normQuery)) {
                    isMatch = true;
                    matchedVerse = c.verses[0];
                } else {
                    // مطابقة نص الآيات أو الفوارق
                    for (const v of c.verses) {
                        const normV = normalizeQuranSearchText(v.rawText || v.textHtml || v.html);
                        if (normV.includes(normQuery)) {
                            isMatch = true;
                            matchedVerse = v;
                            break;
                        }
                    }
                }
            }

            if (isMatch) {
                matchingClusters.push({
                    surahKey: sKey,
                    surahName: sData.name,
                    clusterIndex: cIdx,
                    cluster: c,
                    matchedVerse: matchedVerse || c.verses[0]
                });
            }
        });
    }

    // إذا وُجدت مجمعات متشابهات مطابقة
    if (matchingClusters.length > 0) {
        container.innerHTML = `
            <div style="font-size: 0.76rem; color: var(--gold-light); font-weight: 700; margin-bottom: 0.6rem;">
                <i class="fa-solid fa-list-check"></i> تم العثور على ${matchingClusters.length} مجمع متشابهات محقق:
            </div>
        `;
        matchingClusters.slice(0, 30).forEach(item => {
            const c = item.cluster;
            const v = item.matchedVerse;
            const card = document.createElement('div');
            card.className = 'search-result-card';
            card.innerHTML = `
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.35rem;">
                    <div style="display: flex; align-items: center; gap: 0.45rem;">
                        <span class="entry-order-badge">${item.surahName}</span>
                        <span class="ayah-chip-tag">الآية ${v.ayah}</span>
                        <span style="font-size: 0.68rem; color: var(--text-muted);">${v.quarter || ''}</span>
                    </div>
                    <span class="entry-count-pill">${c.verses.length} مواضع مقارنة</span>
                </div>
                <div style="font-size: 0.86rem; color: #fff; font-weight: 700; margin-bottom: 0.3rem;">
                    ${c.title}
                </div>
                <div style="font-size: 0.74rem; color: var(--text-muted); line-height: 1.4;">
                    ${c.subtitle || ''}
                </div>
            `;
            card.onclick = () => {
                closeSmartSearchModal();
                if (currentSurah !== item.surahKey) {
                    switchSurah(item.surahKey);
                }
                loadCluster(item.clusterIndex);
            };
            container.appendChild(card);
        });
        return;
    }

    // 2. إذا لم توجد مجمعات متشابهات مطابقة -> نفحص القرآن الكريم لمعرفة هل هو انفراد أم غير موجود!
    if (fullQuranVersesIndex && fullQuranVersesIndex.length > 0) {
        let quranMatches = [];
        if (isNumeric) {
            const targetAyah = parseInt(rawQuery);
            quranMatches = fullQuranVersesIndex.filter(v => {
                if (currentSearchScope === 'surah') {
                    return isSameSurah(v.surahName, surahsData[currentSurah]?.name) && v.ayah === targetAyah;
                } else if (currentSearchScope === 'juz') {
                    return v.juz === curJuz && v.ayah === targetAyah;
                }
                return v.ayah === targetAyah;
            });
        } else {
            quranMatches = fullQuranVersesIndex.filter(v => {
                if (currentSearchScope === 'surah') {
                    return isSameSurah(v.surahName, surahsData[currentSurah]?.name) && v.normText.includes(normQuery);
                } else if (currentSearchScope === 'juz') {
                    return v.juz === curJuz && v.normText.includes(normQuery);
                }
                return v.normText.includes(normQuery);
            });
        }

        if (quranMatches.length > 0) {
            container.innerHTML = '';
            quranMatches.slice(0, 15).forEach(qm => {
                const isIntegrated = qm.surahNum <= 75; // متاح حالياً حتى سورة القيامة (75)
                const card = document.createElement('div');
                card.className = 'search-result-card';
                card.style.cursor = 'default';

                if (isIntegrated) {
                    // موضع فريد لا متشابه له في كتاب الله!
                    card.style.borderColor = 'rgba(16, 185, 129, 0.4)';
                    card.style.background = 'rgba(16, 185, 129, 0.05)';
                    card.innerHTML = `
                        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.4rem;">
                            <span style="background: rgba(16, 185, 129, 0.2); color: #34d399; font-size: 0.72rem; font-weight: 800; padding: 0.2rem 0.55rem; border-radius: 4px; display: inline-flex; align-items: center; gap: 0.35rem;">
                                <i class="fa-solid fa-certificate"></i> موضع فريد (انفراد قرآني لا تشابه فيه)
                            </span>
                            <span class="ayah-chip-tag">سورة ${qm.surahName}: الآية ${qm.ayah} • الجزء ${qm.juz}</span>
                        </div>
                        <div style="font-family: var(--font-quran); font-size: 1.05rem; color: #fff; line-height: 1.8; margin-bottom: 0.5rem;">
                            « ${qm.rawText} »
                        </div>
                        <div style="font-size: 0.74rem; color: #a7f3d0; line-height: 1.5; background: rgba(0,0,0,0.25); padding: 0.45rem 0.7rem; border-radius: 6px;">
                            <i class="fa-solid fa-circle-check" style="color: #34d399;"></i> <strong>اطمئنان للحافظ:</strong> هذا الموضع منفرد في كتاب الله الكريم بنظمه ولفظه، لا يشاركه موضع آخر في هذا السياق، ولا يوجد له شبيه ملبس يخشى الخطأ فيه.
                        </div>
                    `;
                } else {
                    // في السور قيد التدشين
                    card.style.borderColor = 'rgba(245, 158, 11, 0.4)';
                    card.style.background = 'rgba(245, 158, 11, 0.05)';
                    card.innerHTML = `
                        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.4rem;">
                            <span style="background: rgba(245, 158, 11, 0.2); color: #fbbf24; font-size: 0.72rem; font-weight: 800; padding: 0.2rem 0.55rem; border-radius: 4px; display: inline-flex; align-items: center; gap: 0.35rem;">
                                <i class="fa-solid fa-hourglass-half"></i> موضع في سورة قيد التدشين والتحقيق
                            </span>
                            <span class="ayah-chip-tag">سورة ${qm.surahName}: الآية ${qm.ayah}</span>
                        </div>
                        <div style="font-family: var(--font-quran); font-size: 1.05rem; color: #fff; line-height: 1.8; margin-bottom: 0.5rem;">
                            « ${qm.rawText} »
                        </div>
                        <div style="font-size: 0.74rem; color: var(--gold-light); line-height: 1.5; background: rgba(0,0,0,0.25); padding: 0.45rem 0.7rem; border-radius: 6px;">
                            <i class="fa-solid fa-clock"></i> يقع هذا الموضع في سورة ${qm.surahName}، وهي ضمن المحطات العلمية الجاري إدماجها تباعاً في التطبيق حتى سورة الناس.
                        </div>
                    `;
                }
                container.appendChild(card);
            });
            return;
        }
    }

    // 3. لم يتم العثور على الكلمة في القرآن إطلاقاً
    container.innerHTML = `
        <div style="text-align: center; padding: 2.5rem 1rem; color: var(--text-muted);">
            <i class="fa-solid fa-circle-question" style="font-size: 2.2rem; color: var(--text-muted); opacity: 0.5; margin-bottom: 0.8rem;"></i>
            <div style="font-size: 0.95rem; color: #fff; font-weight: 700; margin-bottom: 0.4rem;">
                لم يتم العثور على نتائج مطابقة لـ "${rawQuery.replace(/[&<>"']/g, ch => `&#${ch.charCodeAt(0)};`)}"
            </div>
            <p style="font-size: 0.78rem; line-height: 1.6; max-width: 440px; margin: 0 auto;">
                تأكد من صحة الكلمة، أو جرب توسيع النطاق إلى <button onclick="setSearchScope('quran', document.getElementById('scopeQuran'))" style="background:none; border:none; color:var(--gold); font-weight:700; text-decoration:underline; cursor:pointer;">القرآن كاملاً</button>، أو كتابة جزء أوضح من الآية.
            </p>
        </div>
    `;
}

// دعم اختصار لوحة المفاتيح Ctrl+K و / لفتح البحث
window.addEventListener('keydown', (e) => {
    if (typeof init !== 'function') return; // js/app.js not loaded yet (see js/boot.js)
    if ((e.ctrlKey && e.key.toLowerCase() === 'k') || (e.key === '/' && document.activeElement.tagName !== 'INPUT')) {
        e.preventDefault();
        openSmartSearchModal();
    }
    if (e.key === 'Escape') {
        closeSmartSearchModal();
    }
});

