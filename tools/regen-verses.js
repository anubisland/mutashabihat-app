// Second pass after fix-rasm.js: for verses it could not fix word-for-word,
// rebuild the excerpt from the mushaf itself. The editor's excerpt boundaries
// (segments split by "...") and highlight colours are kept; the words are the
// mushaf's. Misfiled excerpts are moved to the ayah where the text really is.
// Every word that differs from what the app had is logged for human review.
const fs = require('fs');
const path = require('path');
const { Q, wordKey, normName, surahByName, parseRange } = require('./quran-text');
const { windowWords, alignSegments, locate } = require('./align');

const HTML = path.join(__dirname, '..', 'index.html');
const START = 'const surahsData = ';
const MIN_RATIO = 0.6;

// Splits highlighted HTML into words: { w, cls, seg } (seg = ellipsis segment).
function tokenize(html) {
  const out = [];
  let cls = null, seg = 0;
  const body = html.replace(/\[[^\]]*\]/g, ' ').replace(/(^|[\s>(«*])(يَ?ا)\s+(?=[ء-ي])/g, '$1$2');
  for (const p of body.split(/(<[^>]+>|\s+|\.\.\.|…|\*|[()«»])/)) {
    if (/^<span/.test(p)) cls = (p.match(/class="([^"]*)"/) || [])[1] || 'diff-token';
    else if (p === '</span>') cls = null;
    else if (p === '...' || p === '…') seg++;
    else if (wordKey(p)) out.push({ w: p, cls, seg });
  }
  return out;
}

function align(words, s, from, to) {
  const B = windowWords(s, from, to);
  const segCount = Math.max(...words.map(t => t.seg)) + 1;
  const offsets = [];
  const segKeys = Array.from({ length: segCount }, (_, k) => {
    offsets[k] = words.findIndex(t => t.seg === k);
    return words.filter(t => t.seg === k).map(t => wordKey(t.w));
  });
  const pairs = alignSegments(segKeys, B.map(b => wordKey(b.w)), 3)
    .flatMap((ps, k) => ps.map(([i, j]) => [i + offsets[k], j]));
  return { B, pairs, ratio: pairs.length / words.length };
}

// Mushaf slice covering one segment (first to last aligned word; unaligned
// words at the edges are dropped and logged), highlight classes carried over.
function segmentWords(words, B, pairs, seg) {
  const mine = pairs.filter(([i]) => words[i].seg === seg);
  if (!mine.length) return [];
  const j0 = mine[0][1], j1 = mine[mine.length - 1][1];
  const clsAt = new Map(mine.map(([i, j]) => [j, words[i].cls]));
  const out = [];
  for (let j = j0; j <= j1; j++) {
    let cls = clsAt.get(j);
    if (cls === undefined) { // substituted word: inherit if both neighbours agree
      const prev = out.length ? out[out.length - 1].cls : null;
      const next = [...clsAt].find(([k]) => k > j);
      cls = next && next[1] === prev ? prev : null;
    }
    out.push({ ...B[j], cls, j });
  }
  return out;
}

function render(segs) {
  return segs.map(seg => {
    let html = '', open = null, lastN = null;
    for (const t of seg) {
      if (t.cls !== open && open) { html += '</span>'; open = null; }
      if (lastN !== null) html += t.n !== lastN ? ' * ' : ' ';
      if (t.cls && t.cls !== open) { html += `<span class="${t.cls}">`; open = t.cls; }
      html += t.w + t.tail;
      lastN = t.n;
    }
    return open ? html + '</span>' : html;
  }).filter(Boolean).join(' ... ');
}

// Clean surah names («الأنعام») taken from the app's own surah headers.
let surahLabels = {};
const surahLabel = s => surahLabels[s];
function loadLabels(data) {
  for (const k in data) {
    const n = surahByName[normName(data[k].name)];
    if (n) surahLabels[n] = data[k].name.replace(/^سورة\s*/, '');
  }
}

function regen(v) {
  const raw = v.textHtml || v.html || v.text;
  const words = tokenize(raw);
  let s = surahByName[normName(v.surahName || v.surah)];
  const r = parseRange(v.ayah);
  let res = s && r ? align(words, s, r.from - 10, r.to + 8) : { ratio: 0 };
  let moved = false;
  if (res.ratio < MIN_RATIO) {
    const loc = locate(words.map(t => t.w));
    if (!loc) return { status: 'unresolved' };
    s = loc.s; moved = true;
    res = align(words, s, loc.n - 10, loc.n + 8);
    if (res.ratio < MIN_RATIO) return { status: 'unresolved' };
  }
  const segCount = Math.max(...words.map(t => t.seg)) + 1;
  const segs = Array.from({ length: segCount }, (_, k) => segmentWords(words, res.B, res.pairs, k));
  const flat = segs.flat();
  const matchedJ = new Set(res.pairs.map(p => p[1]));
  const matchedI = new Set(res.pairs.map(p => p[0]));
  return {
    status: moved ? 'moved' : 'rebuilt', s, html: render(segs),
    from: Math.min(...flat.map(t => t.n)), to: Math.max(...flat.map(t => t.n)),
    removed: words.filter((_, i) => !matchedI.has(i)).map(t => t.w),
    added: flat.filter(t => !matchedJ.has(t.j)).map(t => t.w),
    notes: (raw.match(/\[[^\]]*\]/g) || []).map(n => n.slice(1, -1).trim()),
  };
}

// Decides whether a rebuild is safe to apply automatically:
//  - spelling: same letters, only joined/split differently («فَـ أَسْرِ» → «فَأَسْرِ»)
//  - correction: a few app words replaced by the mushaf's (a real text error)
//  - needs-review: app words would be dropped with nothing in their place
function classify(r) {
  const k = ws => wordKey(ws.join(''));
  if (!r.removed.length) return r.status;
  if (k(r.removed) === k(r.added)) return r.status === 'moved' ? 'moved' : 'spelling';
  // A correction must look like the same word mistyped, not a different
  // phrase: «اتبع الهدى» → «كذب وتولى» is another ayah, not a typo.
  const close = similarity(k(r.removed), k(r.added)) >= 0.6;
  if (r.status !== 'moved' && close && r.removed.length <= 2 && r.added.length <= 2) return 'correction';
  return 'needs-review';
}

function similarity(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return 1 - d[a.length][b.length] / Math.max(a.length, b.length, 1);
}

function applyMeta(v, s, from) {
  const a = Q[s].ayahs[from - 1];
  if ('page' in v) v.page = a.page;
  if ('juz' in v) v.juz = a.juz;
  if ('quarter' in v) v.quarter = `الحزب ${Math.ceil(a.hizbQuarter / 4)} • الربع ${((a.hizbQuarter - 1) % 4) + 1}`;
}

function main() {
  const failed = new Set(JSON.parse(fs.readFileSync(path.join(__dirname, 'fix-rasm-report.json'), 'utf8')).failed
    .map(f => f.split(' ')[0]));
  const src = fs.readFileSync(HTML, 'utf8');
  const a = src.indexOf(START) + START.length;
  const b = src.indexOf('\n};', a) + 2;
  const data = JSON.parse(src.slice(a, b));
  loadLabels(data);
  const log = [];

  for (const key in data) for (const c of data[key].clusters) (c.verses || []).forEach((v, i) => {
    const id = `${c.id}#${i}`;
    if (!failed.has(id)) return;
    const before = `${v.surahName || v.surah}:${v.ayah}`;
    const r = regen(v);
    if (r.status !== 'unresolved') r.status = classify(r);
    if (r.status === 'unresolved' || r.status === 'needs-review') return log.push({ id, before, status: r.status, removed: r.removed, text: (v.textHtml || v.html || '').replace(/<[^>]+>/g, '') });
    const label = r.from === r.to ? r.from : `${r.from} - ${r.to}`;
    if (r.status === 'moved') { v.surah = surahLabel(r.s); v.surahName = 'سورة ' + surahLabel(r.s); }
    v.ayah = typeof v.ayah === 'number' && r.from === r.to ? r.from : label;
    applyMeta(v, r.s, r.from);
    for (const f of ['textHtml', 'html']) if (typeof v[f] === 'string') v[f] = r.html;
    if (typeof v.text === 'string') v.text = r.html.replace(/<[^>]+>/g, '');
    if (Array.isArray(v.tokens)) v.tokens = [...r.html.matchAll(/<span[^>]*>(.*?)<\/span>/g)].map(m => m[1]);
    if (r.notes.length) v.contextNote = [v.contextNote, ...r.notes].filter(Boolean).join(' — ');
    log.push({ id, before, after: `${v.surahName || v.surah}:${v.ayah}`, status: r.status, removed: r.removed, added: r.added, notes: r.notes });
  });

  fs.writeFileSync(HTML, src.slice(0, a) + JSON.stringify(data, null, 4).replace(/\n/g, '\r\n') + src.slice(b));
  fs.writeFileSync(path.join(__dirname, 'regen-report.json'), JSON.stringify(log, null, 1));
  const count = st => log.filter(l => l.status === st).length;
  console.log(Object.fromEntries(['rebuilt', 'spelling', 'correction', 'moved', 'needs-review', 'unresolved']
    .map(st => [st, count(st)])));
}

if (require.main === module) main();
module.exports = { tokenize, regen };
