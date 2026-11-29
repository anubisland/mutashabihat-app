// Recomputes page, juz and quarter (الحزب • الربع) of every verse from the
// mushaf metadata in quran_cache.json, using the first ayah of the range.
const fs = require('fs');
const path = require('path');
const store = require('./data-store');
const { Q, normName, surahByName, parseRange } = require('./quran-text');


const quarterLabel = hq => `الحزب ${Math.ceil(hq / 4)} • الربع ${((hq - 1) % 4) + 1}`;

function main() {
  const data = store.load();
  const changed = { page: 0, juz: 0, quarter: 0 }, skipped = [];

  for (const key in data) for (const c of data[key].clusters) (c.verses || []).forEach((v, i) => {
    const s = surahByName[normName(v.surahName || v.surah)], r = parseRange(v.ayah);
    const meta = s && r && Q[s].ayahs[r.from - 1];
    if (!meta) return skipped.push(`${c.id}#${i}`);
    const want = { page: meta.page, juz: meta.juz, quarter: quarterLabel(meta.hizbQuarter) };
    for (const f in want) if (f in v && v[f] !== want[f]) { v[f] = want[f]; changed[f]++; }
  });

  store.save(data);
  console.log({ changed, skipped });
}

main();
