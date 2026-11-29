// Applies the AI review of the تَوجيه (alBurhan) texts from tools/tawjih-review/*.output.json
// (and sample-output.json). Each cluster gets tawjihReview:
//   'auto' — reviewed by AI, sound or corrected (shown as «روجع آلياً»)
//   'flag' — needs a human scholar (tawjihIssues says why)
// A corrected text replaces alBurhan. Stops if a reviewed id is missing from the data.
const fs = require('fs');
const path = require('path');
const store = require('./data-store');

const DIR = path.join(__dirname, 'tawjih-review');

function loadReviews() {
  const files = fs.readdirSync(DIR).filter(f => /^(batch-\d+\.output|sample-output)\.json$/.test(f));
  const byId = new Map();
  for (const f of files) {
    for (const r of JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'))) byId.set(r.id, r);
  }
  return { byId, files };
}

function main() {
  const data = store.load();
  const { byId, files } = loadReviews();
  const count = { ok: 0, fixed: 0, flag: 0 }, seen = new Set();

  for (const key in data) for (const c of data[key].clusters) {
    const r = byId.get(c.id);
    if (!r || !c.alBurhan) continue;
    seen.add(c.id);
    if (r.verdict === 'fixed') {
      if (!r.fixed || !r.fixed.trim()) throw new Error(`${c.id}: verdict fixed without text`);
      c.alBurhan = r.fixed;
    }
    // the generator left its own «not reviewed» note inside some texts; it
    // would contradict the review label, so drop it once the text is reviewed
    c.alBurhan = c.alBurhan.replace(/^\s*توجيه مقترح\s*\(لم يُراجَع[^)]*\)\s*[:：.،-]?\s*/, '');
    c.tawjihReview = r.verdict === 'flag' ? 'flag' : 'auto';
    if (r.verdict === 'flag') c.tawjihIssues = r.issues || [];
    count[r.verdict]++;
  }

  const missing = [...byId.keys()].filter(id => !seen.has(id));
  if (missing.length) throw new Error(`reviewed ids not in data: ${missing.slice(0, 10).join(', ')}`);
  store.save(data);
  console.log({ files: files.length, ...count });
}

main();
