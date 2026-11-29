// Single place that reads and writes the clusters (data/surahs.json).
// The file is kept pretty-printed so every content change shows up as a
// readable git diff; gzip makes the size difference negligible (≈3%).
// `load(file)` also accepts an old index.html that still had the data inline
// (`const surahsData = {...};`), so the historical pipeline can be replayed:
//   git show 207058a:index.html > old.html
//   node tools/data-store.js --from-html old.html   # writes data/surahs.json
const fs = require('fs');
const path = require('path');

const DATA = path.join(__dirname, '..', 'data', 'surahs.json');
const INLINE = 'const surahsData = ';

function load(file = DATA) {
  const text = fs.readFileSync(file, 'utf8');
  if (!file.endsWith('.html')) return JSON.parse(text);
  const a = text.indexOf(INLINE);
  if (a < 0) throw new Error(`${file}: no inline surahsData`);
  return JSON.parse(text.slice(a + INLINE.length, text.indexOf('\n};', a) + 2));
}

function save(data, file = DATA) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
}

if (require.main === module) {
  const i = process.argv.indexOf('--from-html');
  if (i < 0) { console.log('usage: node tools/data-store.js --from-html <index.html>'); process.exit(1); }
  save(load(process.argv[i + 1]));
  console.log(`wrote ${DATA}`);
}

module.exports = { load, save, DATA };
