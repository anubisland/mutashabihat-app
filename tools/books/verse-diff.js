// Marks where similar ayahs differ, from the mushaf text alone (no human input), and names
// the kind of difference. Used to colour the fork in v2; nothing here is attributed to a book.
//
// Each verse is compared with the topic's first verse: find their longest shared run of
// words (the anchor), take a window around it, and mark the words inside the window that
// a word-level LCS leaves unmatched. Words outside the window are context, never marked,
// so a long ayah compared with a short one for one phrase still forks at that phrase.
const { ayah, wordKey } = require('../quran-text');

const WINDOW = 7;

function words(s, a) {
  const out = [];
  for (const w of (ayah(s, a) || '').split(/\s+/)) {
    if (wordKey(w)) out.push({ w, k: wordKey(w), tail: '' });
    else if (out.length) out[out.length - 1].tail += ' ' + w; // pause marks ride on the word
  }
  return out;
}

function longestRun(a, b) {
  let best = { i: 0, j: 0, n: 0 };
  for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) {
    let n = 0;
    while (i + n < a.length && j + n < b.length && a[i + n].k === b[j + n].k) n++;
    if (n > best.n) best = { i, j, n };
  }
  return best;
}

// LCS over keys; returns matched index sets for both sides.
function lcs(a, b) {
  const t = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) {
    t[i][j] = a[i].k === b[j].k ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  }
  const ma = new Set(), mb = new Set(), pairs = [];
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i].k === b[j].k) { ma.add(i); mb.add(j); pairs.push([i, j]); i++; j++; } else if (t[i + 1][j] >= t[i][j + 1]) i++; else j++;
  }
  return { ma, mb, pairs };
}

const win = (len, at, n) => [Math.max(0, at - WINDOW), Math.min(len, at + n + WINDOW)];

// places: [[s, a], …] -> { html: [...], kinds: Set, changed: Set(index) }
function diffVerses(places) {
  const ws = places.map(([s, a]) => words(s, a));
  const marks = ws.map(() => new Set());
  const kinds = new Set();
  for (let v = 1; v < ws.length; v++) {
    const a = ws[0], b = ws[v];
    const run = longestRun(a, b);
    if (run.n === 0) continue;
    const [a0, a1] = win(a.length, run.i, run.n), [b0, b1] = win(b.length, run.j, run.n);
    const A = a.slice(a0, a1), B = b.slice(b0, b1);
    const { pairs } = lcs(A, B);
    if (!pairs.length) continue;
    // Unmatched words before the first shared word or after the last one are the two ayahs'
    // own context, not a difference, unless both ayahs start (or end) there.
    const [fi, fj] = pairs[0], [li, lj] = pairs[pairs.length - 1];
    const lead = a0 === 0 && b0 === 0, trail = a1 === a.length && b1 === b.length;
    const inA = i => (i > fi || lead) && (i < li || trail), inB = j => (j > fj || lead) && (j < lj || trail);
    const matchedA = new Set(pairs.map(p => p[0])), matchedB = new Set(pairs.map(p => p[1]));
    A.forEach((_, i) => { if (!matchedA.has(i) && inA(i)) marks[0].add(a0 + i); });
    B.forEach((_, j) => { if (!matchedB.has(j) && inB(j)) marks[v].add(b0 + j); });
    // ...but the one word right next to the shared stretch, when it differs on both sides,
    // is a substitution («أَيَّامًا مَّعْدُودَةً / مَّعْدُودَٰتٍ», «وَقَالُوا / قَالُوا»).
    const edge = [];
    const near = (x, y) => x.k !== y.k && (x.k.includes(y.k) || y.k.includes(x.k) || x.k.slice(0, 3) === y.k.slice(0, 3));
    if (!trail && A[li + 1] && B[lj + 1] && near(A[li + 1], B[lj + 1])) edge.push([li + 1, lj + 1]);
    if (!lead && fi > 0 && fj > 0 && near(A[fi - 1], B[fj - 1])) edge.push([fi - 1, fj - 1]);
    for (const [i, j] of edge) { marks[0].add(a0 + i); marks[v].add(b0 + j); kinds.add(kindOf(A, B, [i], [j], false)); }
    for (const k of gapKinds(A, B, pairs, trail, lead)) kinds.add(k);
  }
  const html = ws.map((w, v) => w.map((x, i) => {
    const t = x.w + x.tail;
    return marks[v].has(i) ? `<span class="diff-token token-cyan">${t}</span>` : t;
  }).join(' ').replace(/<\/span> <span class="diff-token token-cyan">/g, ' '));
  kinds.delete(null);
  return { html, kinds: [...kinds] };
}

// Every gap between consecutive LCS matches is one difference; words missing on one side
// that occur in the other side's gaps are a reordering (تقديم وتأخير).
function gapKinds(A, B, pairs, bothEnd, bothStart) {
  const gaps = [];
  const bounds = [[-1, -1], ...pairs, [A.length, B.length]];
  for (let p = 1; p < bounds.length; p++) {
    if ((p === 1 && !bothStart) || (p === bounds.length - 1 && !bothEnd)) continue; // context edges
    const ga = [], gb = [];
    for (let i = bounds[p - 1][0] + 1; i < bounds[p][0]; i++) ga.push(i);
    for (let j = bounds[p - 1][1] + 1; j < bounds[p][1]; j++) gb.push(j);
    if (ga.length || gb.length) gaps.push({ ga, gb, last: p === bounds.length - 1 });
  }
  if (!gaps.length) return ['tamathul'];
  const allA = gaps.flatMap(g => g.ga.map(i => A[i].k)).sort().join(), allB = gaps.flatMap(g => g.gb.map(j => B[j].k)).sort().join();
  if (gaps.length > 1 && allA && allA === allB) return ['taqdim'];
  return gaps.map(g => kindOf(A, B, g.ga, g.gb, g.last && bothEnd));
}

// The kind of one pairwise difference, in the type keys v2 uses (v2/js/data.js TYPES).
function kindOf(A, B, onlyA, onlyB, atEnd) {
  if (!onlyA.length && !onlyB.length) return 'tamathul';
  const ka = onlyA.map(i => A[i].k), kb = onlyB.map(j => B[j].k);
  if (!ka.length || !kb.length) return 'ziyada';
  if (ka.slice().sort().join() === kb.slice().sort().join()) return 'taqdim';
  if (ka.length === 1 && kb.length === 1) {
    const x = ka[0], y = kb[0];
    const strip = s => s.replace(/^[وف]/, '');
    if (strip(x) === strip(y)) return 'harf';
    if (x.replace(/^ال/, '') === y.replace(/^ال/, '')) return 'tarif';
    if (x.length <= 3 && y.length <= 3) return 'harf';
  }
  if (atEnd && ka.length <= 3 && kb.length <= 3) return 'fasila';
  return 'kalima';
}

// Longest run of identical words two ayahs share (0 when they share no phrase).
const sharedRun = (p, q) => longestRun(words(...p), words(...q)).n;

// The words two ayahs share longest, as written in the first (for a cluster's title).
function sharedPhrase(p, q) {
  const a = words(...p), r = longestRun(a, words(...q));
  return a.slice(r.i, r.i + r.n).map(x => x.w).join(' ');
}

module.exports = { diffVerses, sharedRun, sharedPhrase };
