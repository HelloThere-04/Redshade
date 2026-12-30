// Tells Bing and the other IndexNow search engines about the pages in the sitemap.
// Run by hand after a merge is live, and only when pages were added or changed:
//   node scripts/indexnow.mjs          shows what would be sent
//   node scripts/indexnow.mjs --send   sends it
// The key is public by design: the file in site/ only proves that the website is ours.
import fs from 'node:fs'; import path from 'node:path';
const site = path.resolve(import.meta.dirname, '../site');
const key = fs.readdirSync(site).find((f) => /^[0-9a-f]{32}\.txt$/.test(f)).slice(0, -4);
const urlList = [...fs.readFileSync(path.join(site, 'sitemap.xml'), 'utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
const { host, origin } = new URL(urlList[0]);
console.log(urlList.join('\n'));
if (process.argv.includes('--send')) {
  for (const u of [`${origin}/${key}.txt`, ...urlList]) { const r = await fetch(u); if (!r.ok) throw new Error(`${u} is not live yet: ${r.status}`); }
  const r = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify({ host, key, urlList }) });
  console.log(r.status, r.status === 200 || r.status === 202 ? 'received' : await r.text());
}
