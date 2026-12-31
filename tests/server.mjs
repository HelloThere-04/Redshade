import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
const root = import.meta.dirname, wait = (ms) => new Promise((r) => setTimeout(r, ms));
// tiny PNG writer for test pictures
function png(w, h, f) { const s = w * 4 + 1, b = Buffer.alloc(s * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) b.set(f(x, y), y * s + 1 + x * 4); const crcT = [...Array(256)].map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }); const ch = (t, d) => { const o = Buffer.alloc(12 + d.length); o.writeUInt32BE(d.length); o.write(t, 4, 'latin1'); d.copy(o, 8); let c = 0xffffffff; for (const v of o.subarray(4, 8 + d.length)) c = crcT[(c ^ v) & 255] ^ (c >>> 8); o.writeUInt32BE((c ^ 0xffffffff) >>> 0, 8 + d.length); return o; }; const i = Buffer.alloc(13); i.writeUInt32BE(w); i.writeUInt32BE(h, 4); i.set([8, 6, 0, 0, 0], 8); return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', i), ch('IDAT', zlib.deflateSync(b)), ch('IEND', Buffer.alloc(0))]); }
const IMG = {
  photo: png(160, 100, (x, y) => [90 + (x % 97), 60 + (y * 1.4 | 0), 150 - (x / 2 | 0), 255]),
  snow: png(160, 100, (x, y) => [215 + ((x * 7 + y * 3) % 38), 220 + ((x * 5 + y) % 33), 232 + ((x + y * 3) % 22), 255]),
  scan: png(200, 140, (x, y) => (y % 12 < 2 && x > 20 && x < 180 ? [20, 20, 20, 255] : [255, 255, 255, 255])),
  logo: png(160, 40, (x, y) => (x % 20 < 11 && y > 8 && y < 32 ? [17, 17, 17, 255] : [0, 0, 0, 0])),
  logolight: png(160, 40, (x, y) => (x % 20 < 11 && y > 8 && y < 32 ? [240, 240, 240, 255] : [0, 0, 0, 0])),
};
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.png': 'image/png', '.svg': 'image/svg+xml', '.pdf': 'application/pdf', '.webm': 'video/webm', '.map': 'application/json' };
async function handle(req, res) {
  const u = new URL(req.url, 'http://x'), p = decodeURIComponent(u.pathname);
  const send = (b, t, h = {}) => { res.writeHead(200, { 'content-type': t, ...h }); res.end(b); };
  if (p.startsWith('/img/')) { const n = p.slice(5).replace('.png', ''); return IMG[n] ? send(IMG[n], 'image/png') : (res.writeHead(404), res.end()); }
  if (p.startsWith('/nm/')) { const f = path.join(root, '../node_modules', p.slice(4)); return fs.existsSync(f) ? send(fs.readFileSync(f), MIME[path.extname(f)] || 'text/plain') : (res.writeHead(404), res.end()); }
  if (p.startsWith('/real/')) { const f = path.join(root, 'real/readability/test/test-pages', p.slice(6), 'source.html'); return fs.existsSync(f) ? send(fs.readFileSync(f), 'text/html; charset=utf-8') : (res.writeHead(404), res.end()); }
  if (p.startsWith('/bs/')) {
    const d = path.join(root, 'real/bootstrap/site/content/docs/5.2/examples'), rest = p.slice(4); const f = path.join(d, rest.endsWith('/') ? rest + 'index.html' : rest);
    if (!fs.existsSync(f)) return res.writeHead(404), res.end();
    if (!f.endsWith('index.html')) return send(fs.readFileSync(f), MIME[path.extname(f)] || 'text/plain');
    const src = fs.readFileSync(f, 'utf8').replace(/^---[\s\S]*?---\n/, '').replace(/\{\{<[^]*?>\}\}/g, '<svg width="100%" height="180"><rect width="100%" height="100%" fill="#868e96"/></svg>').replace(/\{\{[^]*?\}\}/g, '');
    const css = fs.readdirSync(path.dirname(f)).filter((x) => x.endsWith('.css')).map((x) => `<link rel=stylesheet href="${x}">`).join('');
    return send(`<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><link rel=stylesheet href="/nm/bootstrap/dist/css/bootstrap.css">${css}<body>${src}`, MIME['.html']);
  }
  if (p === '/slow.css') { await wait(500); return send('body{background:#fff;color:#111}h1{color:#224}', 'text/css'); }
  if (p === '/slow') { res.writeHead(200, { 'content-type': MIME['.html'] }); res.write('<!doctype html><html><head><title>slow</title><link rel=stylesheet href=/slow.css></head>'); await wait(250); res.write('<body><h1>Slow page</h1>' + '<p>Some text that arrives slowly over the network.</p>'.repeat(8)); await wait(300); return res.end('<p>Last part.</p></body></html>'); }
  // Text and script first, bright pictures later: one with the page, one long after it.
  if (p === '/late.png') { await wait(+u.searchParams.get('ms') || 0); return send(IMG.scan, 'image/png'); }
  if (p === '/pictures') { res.writeHead(200, { 'content-type': MIME['.html'] }); res.write('<!doctype html><html><head><title>pictures</title><style>body{margin:0;background:#fff}img{display:block;width:100%;height:240px}</style></head><body><img src="/img/scan.png"><img src="/late.png?ms=150">' + '<p>Text.</p>'.repeat(3) + `<!--${'x'.repeat(8000)}-->`); /* long enough that no browser waits for more */ await wait(+u.searchParams.get('rest') || 0); return res.end('<img src="/late.png?ms=900"><img src="/missing.png" alt="gone"><img src="/img/scan.png" style="width:20px;height:20px"></body></html>'); }
  if (p.startsWith('/x/')) { res.setHeader('access-control-allow-origin', '*'); }
  const f = path.join(root, 'pages', p.replace(/^\/x/, ''));
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return res.writeHead(404), res.end();
  const h = {}; if (p.includes('csp')) h['content-security-policy'] = p.includes('nonce') ? "default-src 'self'; style-src 'self' 'nonce-abc123'; script-src 'self'" : "default-src 'self'; style-src 'self'; script-src 'self'";
  send(fs.readFileSync(f, path.extname(f) === '.html' ? 'utf8' : null), MIME[path.extname(f)] || 'text/plain', h);
}
export async function serve() {
  const list = []; for (let i = 0; i < 2; i++) { const s = http.createServer((q, r) => handle(q, r).catch((e) => { try { r.writeHead(500); r.end(String(e)); } catch { /* sent */ } })); await new Promise((r) => s.listen(0, '127.0.0.1', r)); list.push(s); }
  return { a: `http://127.0.0.1:${list[0].address().port}`, b: `http://localhost:${list[1].address().port}`, close: () => list.forEach((s) => { s.closeAllConnections(); s.close(); }) };
}
