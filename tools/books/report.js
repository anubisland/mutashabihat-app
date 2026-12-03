// Writes docs/research/books-vs-app.md from the comparison computed in compare.js.
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, '..', '..', 'docs', 'research', 'books-vs-app.md');
const NAMES = { kirmani: 'الكرماني', ibnjamaa: 'ابن جماعة', iskafi: 'الإسكافي', kisai: 'الكسائي', sakhawi: 'السخاوي',
  ibnzubayr: 'ابن الزبير' };
const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0) + '%';
const plain = s => s.replace(/[ً-ْٰـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي')
  .replace(/[^ء-ي]+/g, ' ').trim();

// Missing entries from different books that share two places count as one topic.
function distinctTopics(list) {
  const groups = [];
  for (const e of list) {
    const g = groups.find(g => [...e.set].filter(k => g.has(k)).length >= 2);
    if (g) for (const k of e.set) g.add(k); else groups.push(new Set(e.set));
  }
  return groups.length;
}

function writeReport({ clusters, entries, missing, books, issues, sakhawiText, Q }) {
  const surahName = s => (Q[s] ? Q[s].name.replace(/^سُورَةُ\s*/, '').replace(/[ً-ْٰۖ-ۭـ]/g, '').replace(/ٱ/g, 'ا') : s);
  const ref = places => places.map(p => `${surahName(p[0])} ${p[1]}`).join('، ');
  const L = [];
  const n = clusters.length;
  const withBook = clusters.filter(c => c.books.length);
  const byCount = k => clusters.filter(c => (k === 3 ? c.books.length >= 3 : c.books.length === k)).length;

  L.push('# مقارنة محتوى البرنامج بكتب المتشابه اللفظي', '',
    '> تقرير مولَّد آليًّا بالأمر `node tools/books/build-index.js && node tools/books/compare.js`.',
    '> المرجع: `data/books/index.json` (نصوص الكتب كما هي، مع الصفحة)، و`data/books/comparison.json` (التفصيل لكل عنقود).', '');

  L.push('## الخلاصة', '',
    `- عدد العناقيد في البرنامج: **${n}**.`,
    `- عناقيد يشهد لها كتاب واحد على الأقل (تشترك معه في آيتين فأكثر): **${withBook.length}** (${pct(withBook.length, n)}).`,
    `- عناقيد **لا يشهد لها أي كتاب** من الكتب المفهرسة (${Object.keys(books).length}): **${n - withBook.length}** (${pct(n - withBook.length, n)}).`,
    `- مسائل في الكتب ذات موضعين فأكثر **ليست في البرنامج**: **${missing.length}**، وهي بعد دمج ما تكرّر منها بين الكتب **${distinctTopics(missing)}** موضعًا متشابهًا مستقلًّا.`, '',
    '| عدد الكتب الشاهدة | عدد العناقيد |', '|---|---|',
    `| لا كتاب | ${byCount(0)} |`, `| كتاب واحد | ${byCount(1)} |`, `| كتابان | ${byCount(2)} |`, `| ثلاثة فأكثر | ${byCount(3)} |`, '');

  L.push('## الكتب المفهرسة', '', '| الكتاب | المؤلف | النوع | المسائل المفهرسة | تحتاج مراجعة الموضع | لم تُحدَّد آيتها | مسائل غائبة عن البرنامج |',
    '|---|---|---|---|---|---|---|');
  for (const b in books) {
    const es = entries.filter(e => e.book === b);
    L.push(`| ${books[b].title} | ${books[b].author} (ت ${books[b].died}هـ) | ${books[b].kind} | ${es.length} | ${es.filter(e => e.review).length} | ${issues.filter(i => i.book === b).length} | ${missing.filter(e => e.book === b).length} |`);
  }
  L.push('', '«تحتاج مراجعة الموضع»: حُدِّدت آيتها بالبحث عن لفظ الاقتباس لا برقم المحقق، فيُنظر فيها قبل العرض.',
    'ابن الزبير «ملاك التأويل» لم يُفهرس: لا يوجد له نص مفتوح قابل للبحث.', '');

  L.push('## النسبة إلى العلماء في البرنامج مقابل الكتب', '',
    'كم عنقودًا يذكر العالمَ بالاسم، وفي كم منها يتناول كتابُه الموضعَ نفسه فعلًا (ولو بكلام غير المنسوب إليه):', '',
    '| العالم | عناقيد تذكره | كتابه يتناول الموضع | لا يتناوله |', '|---|---|---|---|');
  for (const b of ['kirmani', 'iskafi', 'ibnjamaa', 'sakhawi', 'ibnzubayr']) {
    const named = clusters.filter(c => c.credits.includes(b));
    const ok = named.filter(c => c.books.includes(b)).length;
    L.push(`| ${NAMES[b]} | ${named.length} | ${b === 'ibnzubayr' ? '—' : ok} | ${b === 'ibnzubayr' ? 'تعذّر التحقق' : named.length - ok} |`);
  }
  const poem = ' ' + plain(sakhawiText) + ' ';
  const rhymes = clusters.filter(c => c.rhyme.trim());
  const realRhymes = rhymes.filter(c => {
    const w = plain(c.rhyme.replace(/\(السخاوي\)|«|»/g, '')).split(' ').filter(x => x.length > 1);
    return w.length >= 4 && poem.includes(' ' + w.slice(0, 4).join(' ') + ' ');
  });
  L.push('', `**الأبيات في حقل «الضابط» (rhyme):** ${rhymes.length} عنقودًا تعرض بيتًا منظومًا لضبط الموضع (واحد منها فقط منسوب صراحةً إلى السخاوي). وُجدت أوائل ${realRhymes.length} منها في منظومة السخاوي «هداية المرتاب»؛ والباقي نظم مولَّد ليس من كلام أحد من الأئمة.`, '');

  L.push('## حسب السورة', '', '| السورة | عناقيد البرنامج | يشهد لها كتاب | لا يشهد لها كتاب | مسائل كتب غائبة (موضعها الأول في السورة) |', '|---|---|---|---|---|');
  for (let s = 1; s <= 114; s++) {
    const cs = clusters.filter(c => c.places.some(p => +p.split(':')[0] === s) && (c.surah === s || !c.surah));
    const own = clusters.filter(c => c.surah === s);
    const ms = missing.filter(e => e.places[0][0] === s);
    if (!own.length && !ms.length) continue;
    const sup = own.filter(c => c.books.length).length;
    L.push(`| ${s}. ${surahName(s)} | ${own.length} | ${sup} | ${own.length - sup} | ${ms.length} |`);
    void cs;
  }

  L.push('', '## أمثلة: مسائل في الكتب ليست في البرنامج (سورة البقرة)', '', '| الكتاب | المواضع | الصفحة | أول النص |', '|---|---|---|---|');
  for (const e of missing.filter(e => e.places[0][0] === 2).slice(0, 40)) {
    L.push(`| ${NAMES[e.book]} | ${ref(e.places)} | ${e.page ? `ج${e.page.vol} ص${e.page.page}` : '—'} | ${e.text.slice(0, 70).replace(/\|/g, '/')}… |`);
  }
  L.push('', '## أمثلة: عناقيد في البرنامج لا يشهد لها كتاب (سورة البقرة)', '', '| العنقود | العنوان | المواضع |', '|---|---|---|');
  for (const c of clusters.filter(c => c.surah === 2 && !c.books.length).slice(0, 30)) {
    L.push(`| ${c.id} | ${c.title.replace(/\|/g, '/')} | ${c.places.join('، ')} |`);
  }

  L.push('', '## طريقة المقارنة وحدودها', '',
    '- كل مسألة في الكتب رُبطت بآياتها في المصحف: برقم المحقق حيث وُجد، وإلا بالبحث عن لفظ الاقتباس (وتلك معلَّمة «تحتاج مراجعة»).',
    '- يُعدّ الكتاب شاهدًا للعنقود إذا اشتركا في آيتين فأكثر (أو في الآية الوحيدة إن كان أحدهما ذا آية واحدة؛ وثلاث آيات إن كانت مسألة الكتاب قائمة عامة بسبعة مواضع فأكثر، كقول الكسائي «وسائر القرآن…»). هذا يثبت أن **الموضع** مذكور في الكتاب، ولا يثبت أن **التوجيه** المكتوب في البرنامج هو كلام الكتاب (انظر `mutashabihat-sources.md` §3).',
    '- العنقود الذي لا يشهد له كتاب قد يكون متشابهًا صحيحًا لم تذكره هذه الكتب؛ فحذفه قرار تحريري، والتقرير يبيّن العدد فقط.',
    '- مسائل الكسائي ذات الموضع الواحد («ليس في القرآن مثله») لا تُعدّ «غائبة» لأنها تنبيه على تفرّد لا مقارنة.', '');

  fs.writeFileSync(OUT, L.join('\n') + '\n');
  console.log('clusters', n, 'with book', withBook.length, 'missing book topics', missing.length, 'rhymes', rhymes.length, 'real', realRhymes.length);
}

module.exports = { writeReport };
