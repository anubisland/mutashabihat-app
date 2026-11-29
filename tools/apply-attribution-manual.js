// Applies tools/attributions-manual.json: hand-worded removals of the
// attributions that strip-attributions.js cannot cut by rule (the sentence
// has to be reworded). Each `find` must be present, and no Quranic quote that
// matched the mushaf before an edit may stop matching after it.
const fs = require('fs');
const path = require('path');
const store = require('./data-store');
const { quotesIn, keysOf, occurs } = require('./check-quotes');

const matching = text => quotesIn(text).filter(q => {
  const segs = q.split(/\.\.\.|…/).map(keysOf).filter(s => s.length);
  return segs.length && occurs(segs);
});

function getRef(c, field) {
  const ks = field.split('.');
  const last = ks.pop();
  const parent = ks.reduce((o, k) => o[k], c);
  return { get: () => parent[last], set: v => { parent[last] = v; } };
}

function main() {
  const edits = JSON.parse(fs.readFileSync(path.join(__dirname, 'attributions-manual.json'), 'utf8'));
  const data = store.load();
  const clusters = new Map(Object.values(data).flatMap(s => s.clusters).map(c => [c.id, c]));
  for (const e of edits) {
    const c = clusters.get(e.id);
    if (!c) throw new Error(`no cluster ${e.id}`);
    const ref = getRef(c, e.field);
    const before = ref.get();
    if (typeof before !== 'string' || !before.includes(e.find)) throw new Error(`${e.id}.${e.field}: find not present`);
    const after = before.replace(e.find, e.replace).replace(/\s{2,}/g, ' ').trim();
    const lost = matching(before).filter(q => !matching(after).includes(q));
    if (lost.length) throw new Error(`${e.id}.${e.field}: edit would break Quranic quote(s): ${lost.join(' | ')}`);
    ref.set(after);
  }
  // A tadabbur item whose whole text was an attributed verse is now empty:
  // drop it rather than show a heading with nothing under it.
  let dropped = 0;
  for (const c of clusters.values()) if (Array.isArray(c.tadabbur)) {
    const kept = c.tadabbur.filter(t => typeof t !== 'object' || (t.d && t.d.trim()));
    dropped += c.tadabbur.length - kept.length;
    c.tadabbur = kept;
  }
  store.save(data);
  console.log(`applied ${edits.length} hand-worded removals; dropped ${dropped} empty tadabbur items`);
}

main();
