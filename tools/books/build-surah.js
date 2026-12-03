// Rebuilds one surah's clusters in data/surahs.json from the book index alone.
//
// A topic belongs to the surah of its first place in mushaf order, so a comparison is shown
// once, where the hafiz meets it first. Book entries are merged into one topic when they
// share two places and at least half of the smaller entry's places. Every source card holds
// the book's text verbatim with its page; titles name the ayahs only; nothing is written in
// anyone's voice. Difference marks and types come from the mushaf text (verse-diff.js) and
// are labelled as computed. Entries placed by quote search carry `placementReview`.
//
// Usage: node tools/books/build-surah.js 2        (writes data/surahs.json and a summary)
const fs = require('fs');
const path = require('path');
const { Q, ayah, surahByName, normName } = require('../quran-text');
const { diffVerses, sharedRun, sharedPhrase } = require('./verse-diff');

const ROOT = path.join(__dirname, '..', '..');
const SURAHS = path.join(ROOT, 'data', 'surahs.json');
const INDEX = path.join(ROOT, 'data', 'books', 'index.json');
// Books whose one-place entries are dabt notes worth showing («ليس في القرآن غيره»).
// Other one-place entries (Ibn Jama'a's and Zakariya's questions on meaning) are not
// verbal mutashabih and are left out.
const SINGLE_OK = new Set(['kirmani', 'kisai']);
const UNIQUE_NOTE = /ليس في القرآن|سائر القرآن|ليس مثله|غيره|جميع القرآن/;
const REPEAT_NOTE = /كرر|تكرار|تكرر|مكرر|أعاده|أعادها|إعادة/;
// A compared ayah must share at least this many consecutive words with the book's main
// ayah; otherwise the placement is wrong or the comparison is of meaning, not wording.
const MIN_SHARED = 2;
const dropped = [];
const broadOnly = [];
const ORDER = ['kirmani', 'ibnjamaa', 'iskafi', 'ibnzubayr', 'zakariya', 'kisai', 'sakhawi'];

const key = ([s, a]) => s * 1000 + a;
const surahLabel = s => Q[s].name.replace(/^سُورَةُ\s*/, '').replace(/[ً-ْٰۖ-ۭـ]/g, '').replace(/ٱ/g, 'ا');

function topicsFor(surah, entries) {
  const mine = entries
    .map(e => { const places = keepComparable(e); return { ...e, places }; })
    .filter(e => e.places[0][0] === surah
      && (e.places.length > 1 || (e.originalSize === 1 && SINGLE_OK.has(e.book) && UNIQUE_NOTE.test(e.text))));
  // The tawjih books shape the topics first; a broad list («وسائر القرآن…», 7+ places) that
  // matches a topic adds its text there but not its places.
  const broad = e => e.places.length > 6 && !e.rule.includes('+repeats'); // a repetition note is not a list
  mine.sort((x, y) => broad(x) - broad(y) || ORDER.indexOf(x.book) - ORDER.indexOf(y.book));
  const topics = [];
  for (const e of mine) {
    const set = new Set(e.places.map(key));
    // compared with the topic's seed (its first entry's places), so a topic cannot grow by
    // chaining through places only a later entry brought in
    const t = topics.find(t => {
      const shared = [...set].filter(k => t.seed.has(k)).length;
      if (set.size === 1) return t.seed.size === 1 && shared === 1;
      return shared >= 2 && (broad(e) || shared * 2 >= Math.min(set.size, t.seed.size));
    });
    if (t) { t.entries.push(e); if (!broad(e)) for (const k of set) t.set.add(k); }
    else topics.push({ set, seed: new Set(set), entries: [e] });
  }
  // A topic made only of broad lists has no shared trunk to fork; it goes to the review file.
  for (const t of topics.filter(t => t.entries.every(broad))) broadOnly.push(...t.entries);
  topics.splice(0, topics.length, ...topics.filter(t => !t.entries.every(broad)));
  return topics.map(t => ({ places: [...t.set].sort((x, y) => x - y).map(k => [Math.floor(k / 1000), k % 1000]), entries: t.entries }));
}

// The entry's places without duplicates, minus those sharing no phrase with its main ayah,
// in mushaf order. Dropped places are listed in the build summary.
function keepComparable(e) {
  const uniq = [...new Map(e.places.map(p => [key(p), p])).values()];
  const [main, ...rest] = uniq;
  const kept = [main, ...rest.filter(p => {
    // a repetition note compares ayahs of one surah that need not share a phrase («لا أعبد ما تعبدون»)
    const ok = e.rule === 'owner_fix' || sharedRun(main, p) >= MIN_SHARED || (p[0] === main[0] && REPEAT_NOTE.test(e.text) && !/ليس بتكرار|ليس تكرار|لا تكرار/.test(e.text));
    if (!ok) dropped.push({ id: e.id, main, place: p });
    return ok;
  })];
  e.originalSize = uniq.length;
  e.allPlaces = uniq;
  return kept.sort((x, y) => key(x) - key(y));
}

function verseOf([s, a], html) {
  const meta = Q[s].ayahs[a - 1];
  return { surah: surahLabel(s), surahName: 'سورة ' + surahLabel(s), ayah: a, page: meta.page, juz: meta.juz, html };
}

function sourceCard(e, books, shown) {
  const b = books[e.book];
  if (!e.page || !e.page.page) throw new Error(`no page for ${e.id}`);
  const hidden = e.allPlaces.filter(p => !shown.has(key(p)));
  return {
    ...(hidden.length ? { notShown: `ذكر الكتاب مواضع لم تُعرض هنا: ${hidden.map(p => `${surahLabel(p[0])} ${p[1]}`).join('، ')}` } : {}),
    bookKey: e.book, shortName: `${b.title} — ${b.author}`,
    bookName: b.title, author: `${b.author} (ت ${b.died}هـ)`, edition: b.edition,
    vol: String(e.page ? e.page.vol : ''), page: String(e.page ? e.page.page : ''),
    excerpt: e.text, verbatim: true, ...(b.caution ? { caution: b.caution } : {}),
    ...(e.review ? { placementReview: 'حُدّد موضع هذا النص بالبحث عن لفظ الآية؛ يُراجَع' } : {}),
  };
}

// Title: the words the first two ayahs share (mushaf text), then where they are.
function titleOf(places) {
  const refs = places.map(p => `${surahLabel(p[0])} ${p[1]}`).join(' · ');
  const phrase = places.length > 1 ? sharedPhrase(places[0], places[1]).split(' ').slice(0, 9).join(' ') : '';
  return phrase ? `﴿${phrase}﴾ — ${refs}` : refs;
}

function buildCluster(surah, t, i, books) {
  const places = t.places.slice(0, 12); // a broad «سائر القرآن» list is capped for display
  const { html, kinds } = diffVerses(places);
  const surahs = new Set(places.map(p => p[0]));
  const entries = t.entries.slice().sort((x, y) => ORDER.indexOf(x.book) - ORDER.indexOf(y.book));
  const sakhawi = entries.find(e => e.book === 'sakhawi');
  return {
    id: `s${surah}_b${String(i + 1).padStart(3, '0')}`,
    tier: 'surah',
    location: surahs.size === 1 ? 'intra' : surahs.size === 2 ? 'pair' : 'multi',
    types: places.length === 1 ? ['tafarrud'] : kinds.length ? kinds : ['tamathul'],
    typesComputed: true,
    title: titleOf(places),
    subtitle: `${entries.length} ${entries.length === 1 ? 'نص' : 'نصوص'} من ${new Set(entries.map(e => e.book)).size} ${new Set(entries.map(e => e.book)).size === 1 ? 'كتاب' : 'كتب'}`,
    ...(sakhawi ? { dabit: sakhawi.text, dabitSource: `السخاوي، هداية المرتاب، ص ${sakhawi.page.page}` } : {}),
    verses: places.map((p, k) => verseOf(p, html[k])),
    ...(t.places.length > places.length ? { morePlaces: t.places.slice(places.length) } : {}),
    sources: entries.map(e => sourceCard(e, books, new Set(places.map(key)))),
    verifiedByBooks: entries.some(e => !e.review),
    bookIds: entries.map(e => e.id),
  };
}

// Usage: build-surah.js 2  |  build-surah.js 2-10  |  build-surah.js all
function main() {
  const arg = process.argv[2] || '';
  const [a, b] = arg === 'all' ? [1, 114] : arg.split('-').map(Number);
  if (!Q[a] || (b && !Q[b])) throw new Error('usage: node tools/books/build-surah.js <n | n-m | all>');
  const index = JSON.parse(fs.readFileSync(INDEX, 'utf8'));
  const data = JSON.parse(fs.readFileSync(SURAHS, 'utf8'));
  for (let s = a; s <= (b || a); s++) buildOne(s, index, data);
  writeWithRetry(SURAHS, JSON.stringify(data)); // the file is kept on one line
}

function buildOne(surah, index, data) {
  broadOnly.length = 0;
  const keyName = Object.keys(data).find(k => surahByName[normName(data[k].name)] === surah);
  if (!keyName) throw new Error('surah ' + surah + ' not in data/surahs.json');
  const topics = topicsFor(surah, index.entries)
    .sort((x, y) => key(x.places.find(p => p[0] === surah)) - key(y.places.find(p => p[0] === surah)));
  const clusters = topics.map((t, i) => buildCluster(surah, t, i, index.books));
  for (const c of clusters) for (const v of c.verses) if (!ayah(surahNum(v.surah), v.ayah)) throw new Error(`bad verse ${v.surah} ${v.ayah}`);
  const before = (data[keyName].clusters || []).length;
  Object.assign(data[keyName], { clusters, totalClusters: clusters.length, bookVerified: true,
    verifiedBooks: [...new Set(clusters.flatMap(c => c.sources.map(x => x.bookKey)))], builtFromBooks: true });
  const by = {};
  for (const c of clusters) for (const t of c.types) by[t] = (by[t] || 0) + 1;
  console.log(`${keyName}: ${before} clusters -> ${clusters.length} (from books); comparisons ${clusters.filter(c => c.verses.length > 1).length},`
    + ` single-ayah notes ${clusters.filter(c => c.verses.length === 1).length}; placement to review ${clusters.filter(c => !c.verifiedByBooks).length}`);
  console.log('  types', JSON.stringify(by));
  writeReview(surah, keyName, clusters, before);
}

// docs/review/books/<NNN>-<key>.md: what the owner checks, cluster by cluster.
function writeReview(surah, keyName, clusters, before) {
  const ref = p => `${surahLabel(p[0])} ${p[1]}`;
  const L = [`# ${surahLabel(surah)}: المواضع المبنية من الكتب`, '',
    `> مولَّد بالأمر \`node tools/books/build-surah.js ${surah}\`. كان في السورة ${before} موضعًا، وصار ${clusters.length} موضعًا كلها من الكتب.`,
    '> كل نص في بطاقات المصادر منقول من الكتاب بحروفه مع الجزء والصفحة. نوع الفرق وتلوين الكلمات محسوبان من نص المصحف آليًّا.', '',
    '| # | المواضع | الأنواع (آلي) | الكتب والصفحات | يحتاج مراجعة الموضع |', '|---|---|---|---|---|'];
  clusters.forEach((c, i) => {
    const books = c.sources.map(s => `${s.shortName.split(' — ')[1]} ص${s.page}`).join('، ');
    const review = c.sources.filter(s => s.placementReview).length;
    L.push(`| ${i + 1} | ${c.title} | ${c.types.join('، ')} | ${books} | ${review ? `${review} من ${c.sources.length}` : '—'} |`);
  });
  const mine = dropped.filter(d => d.main[0] === surah);
  L.push('', `## مواضع ذكرها الكتاب وحُذفت من العرض (${mine.length})`, '',
    'لا تشترك مع الآية الأصلية في كلمتين متتاليتين؛ فإما أن تحديدها خطأ آلي، وإما أن المقارنة في المعنى لا في اللفظ. تُراجع، ونص الكتاب باقٍ في بطاقته.', '',
    '| النص | الآية الأصلية | الموضع المحذوف |', '|---|---|---|');
  for (const d of mine) L.push(`| ${d.id} | ${ref(d.main)} | ${ref(d.place)} |`);
  L.push('', `## قوائم عامة لم تُعرض (${broadOnly.length})`, '',
    'مسائل تعدّ مواضع لفظ واحد في سبعة مواضع فأكثر (غالبها للكسائي) ولم توافق موضعًا من كتب التوجيه؛ لا جذع مشترك لها يُرسم. تُراجع لتقرير عرضها.', '',
    '| النص | المواضع | أوله |', '|---|---|---|');
  for (const e of broadOnly) L.push(`| ${e.id} | ${e.places.map(ref).join('، ')} | ${e.text.slice(0, 60).replace(/\|/g, '/')}… |`);
  const dir = path.join(ROOT, 'docs', 'review', 'books');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${String(surah).padStart(3, '0')}-${keyName}.md`), L.join('\n') + '\n');
}

// OneDrive sometimes holds the file for a moment after it changes; try again briefly.
function writeWithRetry(file, text) {
  for (let i = 0; ; i++) {
    try { return fs.writeFileSync(file, text); } catch (e) {
      if (i >= 10 || e.code !== 'UNKNOWN' && e.code !== 'EBUSY' && e.code !== 'EPERM') throw e;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 500);
    }
  }
}

const surahNum = label => Object.keys(Q).map(Number).find(s => surahLabel(s) === label);

main();
