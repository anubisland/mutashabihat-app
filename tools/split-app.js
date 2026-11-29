// One-time migration (2026-11-28): splits the 23 MB index.html into
//   css/app.css        — the stylesheet
//   js/app.js          — the application code
//   js/search.js       — the smart Quran search engine
//   data/surahs.json   — the clusters (was `const surahsData = {...}` inline)
// and leaves index.html as a small shell that loads the data, then the app.
// Line numbers are those of commit 4a4a052 and are checked before use.
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const lines = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').split(/\r?\n/);
const L = n => lines[n - 1];
const range = (a, b) => lines.slice(a - 1, b);

function expect(n, text) {
  if (!L(n).includes(text)) throw new Error(`line ${n}: expected «${text}», got «${L(n).slice(0, 60)}»`);
}
expect(31, '<style>');
expect(919, '<!DOCTYPE html>');   // start of a stray copy of <head> pasted inside the stylesheet
expect(942, '<style>');
expect(943, ':root {');
expect(966, '}');
expect(4805, '</style>');
expect(5893, '<script>');
expect(5894, 'const surahsData = {');

const dataEnd = lines.findIndex((l, i) => i > 5894 && l === '};') + 1;      // 1-based line of "};"
const appEnd = lines.findIndex((l, i) => i > dataEnd && l.trim() === '</script>') + 1;
const swStart = appEnd + 2;
expect(swStart, '<script>');
const searchStart = lines.findIndex((l, i) => i > swStart && l.includes('محرك البحث القرآني الذكي')) ; // 0-based, comment line
const scriptEnd = lines.findIndex((l, i) => i > swStart && l.trim() === '</script>') + 1;

// ── CSS ── The stray <head> copy (919–942) made the browser drop the :root
// rule right after it, so that rule is kept commented out: removing the junk
// must not change how the page looks.
const css = [
  '/* معراج الإتقان — التنسيق العام */',
  ...range(32, 918),
  '/* The rule below never applied in the original page (it followed a stray',
  '   copy of <head> pasted into the stylesheet). Kept for reference only.',
  ...range(943, 966).map(l => l.replace(/\*\//g, '* /')),
  '*/',
  ...range(967, 4804),
].join('\n');

// ── data ──
const data = JSON.parse(range(5894, dataEnd).join('\n').replace(/^\s*const surahsData = /, '').replace(/;\s*$/, ''));

// ── app code ── (after the data, up to the end of that <script>)
let app = range(dataEnd + 1, appEnd - 1).join('\n');
const ONLOAD = 'window.onload = init;';
if (!app.includes(ONLOAD)) throw new Error('init hook not found');
// app.js now loads after the page's load event, so run init directly then.
app = app.replace(ONLOAD, "if (document.readyState === 'complete') init(); else window.addEventListener('load', init);");

// ── search engine ── (second <script>, after the service-worker block)
const search = lines.slice(searchStart - 1, scriptEnd - 1).join('\n');

const shell = [
  ...range(1, 30),
  '    <link rel="stylesheet" href="css/app.css">',
  ...range(4806, 5892),
  '    <div id="dataLoadError" hidden style="margin:2rem auto;max-width:32rem;padding:1rem;border-radius:12px;background:#7f1d1d;color:#fff;font-family:Cairo,sans-serif;text-align:center">تعذّر تحميل بيانات المتشابهات. تحقّق من الاتصال ثم أعد تحميل الصفحة.</div>',
  '    <script src="js/search.js"></script>',
  '    <script src="js/boot.js"></script>',
  '</body>',
  '</html>',
  '',
].join('\n').replace(/manifest\.json\?v=139/g, 'manifest.json');

fs.mkdirSync(path.join(ROOT, 'css'), { recursive: true });
fs.mkdirSync(path.join(ROOT, 'js'), { recursive: true });
fs.mkdirSync(path.join(ROOT, 'data'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'css/app.css'), css + '\n');
fs.writeFileSync(path.join(ROOT, 'js/app.js'), app.replace(/^ {8}/gm, '') + '\n');
fs.writeFileSync(path.join(ROOT, 'js/search.js'), search.replace(/^ {8}/gm, '') + '\n');
fs.writeFileSync(path.join(ROOT, 'data/surahs.json'), JSON.stringify(data));
fs.writeFileSync(path.join(ROOT, 'index.html'), shell);
console.log({ surahs: Object.keys(data).length, cssLines: css.split('\n').length, appLines: app.split('\n').length,
  searchLines: search.split('\n').length, shellLines: shell.split('\n').length });
