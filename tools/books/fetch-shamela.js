// Downloads a whole al-Shamela book, page by page, into tools/books/cache/<name>.json as
// [{ id, vol, page, text }] (page = the printed page, from data-page-num). One request per
// second; pages already in the cache are skipped, so an interrupted run can resume.
// Usage: node tools/books/fetch-shamela.js 1419 ibnzubayr
const fs = require('fs');
const path = require('path');

const [bookId, name] = process.argv.slice(2);
if (!bookId || !name) throw new Error('usage: node tools/books/fetch-shamela.js <shamela book id> <cache name>');
const OUT = path.join(__dirname, 'cache', `${name}.json`);
const sleep = ms => new Promise(r => setTimeout(r, ms));

const decode = s => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');

function parse(html, id) {
  const nass = html.match(/<div class="nass"[^>]*data-page-num="(\d+)"[^>]*>([\s\S]*?)<\/div>/);
  if (!nass) return null;
  const vol = (html.match(/الجزء (\d+)، اختر جزءًا/) || [])[1];
  const text = decode(nass[2].replace(/<\/p>|<br\s*\/?>/g, '\n').replace(/<[^>]+>/g, '')).replace(/[ \t]+/g, ' ').trim();
  return { id, vol: Number(vol || 1), page: Number(nass[1]), text };
}

async function main() {
  const first = await (await fetch(`https://shamela.ws/book/${bookId}/1`)).text();
  const last = Number((first.match(new RegExp(`book/${bookId}/(\\d+)#p1"[^>]*title="الصفحة الأخيرة"`)) || [])[1]);
  if (!last) throw new Error('could not read the page count');
  const pages = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : [];
  const have = new Set(pages.map(p => p.id));
  for (let id = 1; id <= last; id++) {
    if (have.has(id)) continue;
    const res = await fetch(`https://shamela.ws/book/${bookId}/${id}`);
    if (!res.ok) { console.error('page', id, 'HTTP', res.status); await sleep(5000); id--; continue; }
    const p = parse(await res.text(), id);
    if (p) pages.push(p);
    if (id % 25 === 0) { fs.writeFileSync(OUT, JSON.stringify(pages)); console.log(id, '/', last); }
    await sleep(1000);
  }
  pages.sort((a, b) => a.id - b.id);
  fs.writeFileSync(OUT, JSON.stringify(pages));
  console.log('done', pages.length, 'pages ->', OUT);
}

main();
