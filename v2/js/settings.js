// الإعدادات: الوضع الليلي، وحجم خط الآيات، ووضع العرض، وإظهار ما لم يُراجَع.
// كل إعداد يُحفظ في الجهاز ويُطبَّق سمةً على <html> تقرؤها التنسيقات.

const SETTINGS_KEY = 'mutashabihat.v2.settings';
const SETTING_DEFAULTS = { theme: 'light', size: 'md', mode: 'study', unreviewed: 'show' };

const Settings = {
    values: { ...SETTING_DEFAULTS },

    load() {
        try {
            const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
            const oldTheme = localStorage.getItem('mutashabihat.v2.theme'); // before settings existed
            this.values = { ...SETTING_DEFAULTS, ...(oldTheme ? { theme: oldTheme } : {}), ...saved };
        } catch (e) { /* private mode: defaults */ }
        this.apply();
    },

    set(name, value) {
        this.values[name] = value;
        try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.values)); } catch (e) { /* private mode */ }
        this.apply();
    },

    apply() {
        const root = document.documentElement;
        for (const [name, value] of Object.entries(this.values)) root.dataset[name] = value;
        document.querySelectorAll('[data-setting]').forEach(btn =>
            btn.setAttribute('aria-pressed', String(this.values[btn.dataset.setting] === btn.dataset.value)));
    },
};

const settingsBtn = document.getElementById('settingsBtn');
const settingsMenu = document.getElementById('settingsMenu');
function toggleSettings(open) {
    settingsMenu.hidden = !open;
    settingsBtn.setAttribute('aria-expanded', String(open));
}
settingsBtn.addEventListener('click', e => { e.stopPropagation(); toggleSettings(settingsMenu.hidden); });
document.addEventListener('click', e => { if (!e.target.closest('.settings')) toggleSettings(false); });
settingsMenu.addEventListener('click', e => {
    const btn = e.target.closest('[data-setting]');
    if (btn) Settings.set(btn.dataset.setting, btn.dataset.value);
});

const sourcesModal = document.getElementById('sourcesModal');
const openSourcesBtn = document.getElementById('openSourcesBtn');
const closeSourcesBtn = document.getElementById('closeSourcesBtn');
if (openSourcesBtn && sourcesModal) {
    openSourcesBtn.addEventListener('click', () => {
        toggleSettings(false);
        sourcesModal.hidden = false;
    });
}
if (closeSourcesBtn && sourcesModal) {
    closeSourcesBtn.addEventListener('click', () => { sourcesModal.hidden = true; });
    sourcesModal.addEventListener('click', e => { if (e.target === sourcesModal) sourcesModal.hidden = true; });
}

Settings.load();
