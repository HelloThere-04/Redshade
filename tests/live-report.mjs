// Turns the live results into numbers. node tests/live-report.mjs [folder] [-v]
import fs from 'node:fs'; import path from 'node:path';
const dir = path.join(import.meta.dirname, 'out', process.argv[2] || 'live'), v = process.argv.includes('-v');
const rows = fs.readdirSync(dir).filter((f) => f.endsWith('.jsonl')).flatMap((f) => fs.readFileSync(path.join(dir, f), 'utf8').trim().split('\n').map(JSON.parse));
const M = ['ours', 'darkreader', 'invert'], T = Object.fromEntries(M.map((m) => [m, { n: 0, bright: 0, unread: 0, img: 0, hang: 0, clean: 0, over: [] }])); let used = 0; const skipped = [], detail = [];
const med = (a) => a.sort((x, y) => x - y)[a.length >> 1];
for (const r of rows) {
  const p = r.plain; if (p.fail || p.hang || p.len < 150 || /captcha|just a moment|access denied|are you a robot|attention required|blocked|verif/i.test(p.title)) { skipped.push(r.url + ' ' + (p.fail || p.title)); continue; }
  used++; const base = new Map(p.text.map((t) => [t[0], t[2]])), im0 = new Map(p.imgs.map((i) => [i[0], i.slice(1)])), d = [r.url];
  for (const m of M) {
    const x = r[m], t = T[m]; if (!x) continue; if (x.fail || x.hang) { t.hang++; d.push(`${m}: ${x.fail || 'HANG'}`); continue; } t.n++;
    const both = x.text.filter((q) => base.has(q[0]) && base.get(q[0]) >= 3), bad = both.filter((q) => q[2] < 2);
    const ims = x.imgs.filter((q) => im0.has(q[0])), alt = ims.filter((q) => q.slice(1).some((c, i) => Math.abs(c - im0.get(q[0])[i]) > 30));
    const f = { bright: x.light > 0.25, unread: bad.length >= 3 && bad.length / both.length > 0.05, img: alt.length > 0 && alt.length / ims.length > 0.3 };
    for (const k in f) if (f[k]) t[k]++; if (!Object.values(f).some(Boolean)) t.clean++; t.over.push(x.block - p.block);
    d.push(`${m}: ${Object.keys(f).filter((k) => f[k]).join('+') || 'ok'} light ${x.light} bad ${bad.length}/${both.length} img ${alt.length}/${ims.length}${m === 'ours' ? ` [${x.core?.e || (x.core?.n ? 'already dark' : 'none')}${x.core?.why && x.core.e === 'filter' ? ': ' + x.core.why : ''}]` : ''}${v && bad.length ? ' ' + JSON.stringify(bad.slice(0, 3)) : ''}`);
  } detail.push(d);
}
console.log(`${rows.length} sites, ${used} comparable, skipped: ${skipped.join(' | ')}`);
for (const m of M) { const t = T[m]; console.log(m.padEnd(11), `clean ${t.clean}/${used}`, `still bright ${t.bright}`, `unreadable text ${t.unread}`, `pictures changed ${t.img}`, `failed ${t.hang}`, `extra blocking: median ${med(t.over)} ms, worst ${Math.max(...t.over)} ms`); }
for (const d of detail) if (v || d.slice(1).some((x) => !x.includes(': ok'))) console.log(d.join('\n    '));
