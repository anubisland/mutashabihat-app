// Writes docs/review/quran-text-review.md from the fix-rasm and regen reports.
const fs = require('fs');
const path = require('path');
const { ayah, normName, surahByName, parseRange } = require('./quran-text');

const root = path.join(__dirname, '..');
const regen = JSON.parse(fs.readFileSync(path.join(__dirname, 'regen-report.json'), 'utf8'));
const rasm = JSON.parse(fs.readFileSync(path.join(__dirname, 'fix-rasm-report.json'), 'utf8'));
const by = st => regen.filter(l => l.status === st);
const handFixed = new Set(require('./manual-verses').VERSES.map(([id, i]) => `${id}#${i}`));
const pending = [...by('needs-review'), ...by('unresolved')].filter(l => !handFixed.has(l.id));

function mushaf(ref) {
  const [name, a] = ref.split(/:(?=[^:]*$)/);
  const s = surahByName[normName(name)], r = parseRange(a);
  if (!s || !r) return '—';
  const out = [];
  for (let n = r.from; n <= r.to; n++) out.push(`${ayah(s, n)} (${n})`);
  return out.join(' ');
}

let md = `# مراجعة النص القرآني في التطبيق

**المصدر المعتمد:** المصحف العثماني برواية حفص عن عاصم، نص Tanzil «quran-uthmani»
(api.alquran.cloud)، المحفوظ في \`quran_cache.json\` — 114 سورة، 6236 آية.

## الملخص
| البند | العدد |
|---|---|
| آيات صُحِّح رسمها إلى العثماني آلياً (الحروف الأصلية لم تتغير) | ${rasm.changedVerses} |
| آيات صُحِّح رقمها (المقتطف يمتد لأكثر من الآية المذكورة) | ${rasm.relabelled.length} |
| آيات أُعيد بناؤها من المصحف بحدود المقتطف نفسه | ${by('rebuilt').length + by('spelling').length} |
| **أخطاء لفظية حقيقية صُحِّحت** (القائمة أدناه) | ${by('correction').length} |
| **آيات كانت تحت سورة/رقم خاطئ ونُقلت لموضعها الصحيح** | ${by('moved').length} |
| صُحِّحت يدوياً بعد مراجعة المالك (tools/manual-verses.js) | ${handFixed.size} |
| ⚠️ ما زالت تحتاج قراراً | ${pending.length} |

## أ. الأخطاء اللفظية التي صُحِّحت
| المجموعة | الموضع | كان في التطبيق | في المصحف |
|---|---|---|---|
${by('correction').map(l => `| \`${l.id}\` | ${l.after} | ${l.removed.join(' ')} | ${l.added.join(' ')} |`).join('\n')}

## ب. آيات نُقلت إلى موضعها الصحيح
| المجموعة | كانت تحت | الصواب |
|---|---|---|
${by('moved').map(l => `| \`${l.id}\` | ${l.before} | ${l.after} |`).join('\n')}

## ج. تحتاج قراراً
${pending.length ? '' : '\nلا شيء: كل المواضع صُحِّحت. انظر tools/manual-verses.js لكل موضع ونطاقه وسبب تصحيحه.\n'}`;
for (const l of pending) {
  md += `\n### \`${l.id}\` — ${l.before}\n- **في التطبيق:** ${(l.text || '').replace(/\s+/g, ' ').trim() || '(انظر التطبيق)'}\n`;
  if (l.removed && l.removed.length) md += `- **كلمات في التطبيق لا توجد في الموضع:** ${l.removed.join(' ')}\n`;
  md += `- **في المصحف (${l.before}):** ${mushaf(l.before)}\n`;
}
fs.writeFileSync(path.join(root, 'docs/review/quran-text-review.md'), md);
console.log('written');
