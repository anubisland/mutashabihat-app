// Owner decision #1 (2026-11-28): remove attributions of explanations to
// named scholars («قال الكرماني في البرهان: …»). They were written by an AI;
// a check of 16 of them against the books' full texts found none verbatim
// (docs/research/mutashabihat-sources.md). The reasoning stays and the app
// labels it a proposed, unreviewed tawjih. Not touched: verse texts, «قال
// تعالى», speakers inside the Quran, and readings («قرأ ابن كثير…»), which
// state a qira'a rather than quote a scholar. Every change is logged in
// tools/attributions-report.json.
const fs = require('fs');
const path = require('path');
const store = require('./data-store');
const { keysOf, occurs } = require('./check-quotes');

const isQuran = text => {
  const segs = text.split(/\.\.\.|…/).map(keysOf).filter(s => s.length);
  return segs.length > 0 && !!occurs(segs);
};

const SCHOLARS = [
  '(?:برهان الدين |تاج القراء )?الكرماني', '(?:الخطيب )?الإسكافي', 'ابن الزبير(?: الغرناطي)?',
  'أبو جعفر ابن الزبير', 'الغرناطي', '(?:علم الدين )?السخاوي', '(?:بدر الدين )?(?:ابن|بن) جماعة(?: الكناني)?', 'ابن العربي', 'الفيروزآبادي',
  '(?:زكريا )?الأنصاري', 'الزركشي', 'السيوطي', 'الحريري',
  // others the AI quoted the same way, none verified either
  '(?:شيخ الإسلام )?ابن تيمية', 'ابن القيم', 'ابن كثير', 'الزمخشري', 'ابن عطية', 'ابن الجزري(?: في [^:،]{2,25})?',
  'ابن عاشور', '(?:الفخر )?الرازي', 'الطبري', 'القرطبي', 'أبو حيان', 'البقاعي', 'السكاكي',
  '(?:أبو البقاء )?العكبري', 'ابن جني', 'الألوسي', 'ابن عباس(?: رضي الله عنهما)?', 'الشعراوي',
  'سيبويه', 'الفراء', 'الزجاج', 'المفسرون', 'العلماء',
  // «أئمة التوجيه وعلماء المتشابهات (الكرماني في البرهان، …)»، «الأئمة (…)»
  '(?:ال)?أئمة(?:\\s+(?:و|وعلماء\\s+)?(?:المتشابهات|المتشابه|التوجيه|التفسير|البيان|اللغة|القرآني|والبيان|والمتشابهات|والتوجيه))*(?:\\s+قاطبة)?(?:\\s*\\([^)]*\\))?',
];
const NAME = SCHOLARS.join('|');
const TITLE = '(?:(?:الإمام|الخطيب|العلامة|الحافظ|الشيخ|القاضي|الأئمة)\\s+)*';
const BOOK = 'البرهان(?: في (?:توجيه )?متشابه القرآن)?|درة التنزيل(?: وغرة التأويل)?|ملاك التأويل|هداية المرتاب|كشف المعاني|فتح الرحمن|أسرار التكرار|طيبة النشر';
const IN_BOOK = `(?:\\s+(?:في|ب)\\s*(?:كتابه\\s+)?[«(]?(?:${BOOK})[»)]?)?`;
// «كالسخاوي والكرماني»: the ك of comparison sticks to the first name
const ONE = `${TITLE}ك?(?:${NAME})${IN_BOOK}`;
// names joined by «،» / «و» / «ومعه», or «أئمة المتشابه كالسخاوي» (space then ك)
const MANY = `${ONE}(?:(?:\\s*(?:،|و|ومعه)\\s*|\\s+(?=ك))${ONE})*`;
const VERB = '(?:و?(?:أبرز|حرّر|حرر|استنبط|قال|يقول|زاد|بيّن|بيَّن|بين|ذكر|نصّ|نص|أوضح|فصّل|فصل|أفاد|قرّر|قرر|حقّق|حقق|أفرد|نبّه|نبه|أشار|يرى|رأى|علّل|علل|وجّه|وجه))';
const RECAP = '(?:بيّنه|بينه|حقّقه|حققه|قرّره|قرره|أوضحه|ذكره|ذكر|بيّن|بين|نصّ عليه|نص عليه|فصّله|فصله|أفاده|نبّه عليه|نبه عليه|أشار إليه|وضّحه|وضحه|أجمع عليه|حرّره|حرره|ضبطه|قاله|أبرزه|نصّ|نص|قرّر|قرر|حقّق|حقق|أوضح|فصّل|فصل)';

const RULES = [
  // «السخاوي: (بيت منظوم…).» — a verse credited to a scholar who did not write it.
  // If the bracket is actually Quran («قال ابن عباس: (وَقَرَّبْنَاهُ نَجِيًّا)…»), keep it.
  [new RegExp(`(?:^|(?<=[.؛]\\s))(?:${VERB}\\s+)?${ONE}\\s*:\\s*((?:\\([^)]*\\)|«[^»]*»|'[^']*'|"[^"]*"))\\.?\\s*`, 'g'),
    (m, quoted) => (isQuran(quoted.slice(1, -1)) ? `${quoted} ` : '')],
  // «قال الإمام الكرماني في البرهان وابن الزبير في ملاك التأويل: …» → «…»
  [new RegExp(`${VERB}\\s+${MANY}\\s*(?:رحمه الله|رحمهم الله)?\\s*:\\s*`, 'g'), ''],
  // «بيّن الإمام الكرماني أن …» → «…»
  [new RegExp(`${VERB}\\s+${MANY}\\s+(?:(?:إلى|على)\\s+)?أنّ?\\s+`, 'g'), ''],
  // «…، كقول ابن الزبير» → «…»
  [new RegExp(`\\s*[،,]?\\s*كقول\\s+${MANY}`, 'g'), ''],
  // «وجّه أئمة المتشابهات كالإسكافي … تنكير X بأنه …» → «وُجِّه تنكير X بأنه …»
  [new RegExp(`(?:وجّه|وجه)\\s+${MANY}\\s+`, 'g'), 'وُجِّه '],
  // «…، كما بيّنه الخطيب الإسكافي في درة التنزيل» / «… والإسكافي في درة التنزيل.» → «…»
  [new RegExp(`\\s*[،,]?\\s*(?:كما|على ما|وهو ما)\\s+${RECAP}\\s+${MANY}`, 'g'), ''],
  [new RegExp(`\\s+و${ONE}(?=\\s*[.؛]|$)`, 'g'), ''],
  // «(البرهان للكرماني)»، «(ملاك التأويل لابن الزبير، البرهان للكرماني)»
  // any bracket citing a book, «(درة التنزيل للإسكافي، البرهان للكرماني)», with no Quranic text inside
  [new RegExp(`\\s*\\((?=[^()]*(?:${BOOK}))[^()\\u064B-\\u0652{}]*\\)`, 'g'), ''],
  // «ضابط السخاوي الشهير» → «الضابط»
  [new RegExp(`(?:ال)?ضابط\\s+${ONE}(?:\\s+الشهير)?`, 'g'), 'الضابط'],
  // «عند الكرماني»، «عند أئمة المتشابهات (…)»
  [new RegExp(`\\s*عند\\s+${MANY}`, 'g'), ''],
  // names set off by dashes: «أئمة المتشابهات - كالكرماني في البرهان والسخاوي - …»
  [new RegExp(`\\s*[-–—]\\s*${MANY}\\s*[-–—]\\s*`, 'g'), ' '],
  // trailing «(السخاوي)» or «(ابن جني والإسكافي)»
  [new RegExp(`\\s*\\(${MANY}\\)`, 'g'), ''],
];

const NAME_RE = new RegExp(`(?:^|[\\s(«،])(?:${NAME})|${BOOK}`);

function clean(text) {
  let out = text;
  for (const [re, rep] of RULES) out = out.replace(re, rep);
  if (out === text) return text; // tidy spacing only where something was removed
  // «بيّن الإمام …: أن في إبراهيم …» leaves a dangling «أن» at the start
  out = out.replace(/(^|[.؛]\s*)أنّ?\s+/, '$1');
  return out.replace(/\s{2,}/g, ' ').replace(/^\s*[،,]\s*/, '').replace(/\s+([.،؛:])/g, '$1').trim();
}

// A heading such as «ضابط السخاوي في هداية المرتاب» keeps only its kind.
function heading(h) {
  if (!NAME_RE.test(h)) return clean(h);
  // keep a heading whose content survives without the name: «براعة النظم (ابن الزبير)» → «براعة النظم»
  const kept = clean(h);
  if (kept.split(/\s+/).length >= 2 && !NAME_RE.test(kept)) return kept;
  const first = h.trim().split(/\s+/)[0];
  return /^(ضابط|قاعدة|لطيفة|فائدة)$/.test(first) ? first : 'توجيه مقترح';
}

function walk(node, where, log, id) {
  if (!node || typeof node !== 'object') return;
  for (const k of Object.keys(node)) {
    if (k === 'verses') continue; // Quran text is out of scope
    const v = node[k];
    if (typeof v === 'string') {
      const out = k === 'h' ? heading(v) : clean(v);
      if (out !== v) { node[k] = out; log.push({ id, field: `${where}.${k}`, before: v, after: out }); }
    } else walk(v, `${where}.${k}`, log, id);
  }
}

function main() {
  const data = store.load();
  const log = [];
  for (const key in data) for (const c of data[key].clusters) walk(c, '', log, c.id);
  store.save(data);
  fs.writeFileSync(path.join(__dirname, 'attributions-report.json'), JSON.stringify(log, null, 1));
  console.log({ changedFields: log.length, clusters: new Set(log.map(l => l.id)).size });
}

if (require.main === module) main();
module.exports = { clean, NAME, NAME_RE };
