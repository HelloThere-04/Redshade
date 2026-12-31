import * as pw from 'playwright'; import fs from 'node:fs'; import path from 'node:path'; import { PNG } from './png.mjs'; import { serve } from './server.mjs';
export const code = fs.readFileSync(path.join(import.meta.dirname, 'out/under-test.js'), 'utf8');
export async function open() {
  const srv = await serve(), b = await pw[process.env.BROWSER || 'webkit'].launch({ executablePath: process.env.BROWSER_PATH });
  // pages need the two server addresses
  const fix = async (route) => { const r = await route.fetch(); let t = await r.text(); t = t.replaceAll('__A__', srv.a).replaceAll('__B__', 'https://cdn.example'); await route.fulfill({ response: r, body: t }); };
  async function page(url, { settings = {}, lab = null, system = 'light', delay = 15, inject = true, w = 390, h = 760, settle = 2300, raw = null } = {}) {
    const c = await b.newContext({ viewport: { width: w, height: h }, colorScheme: system, bypassCSP: false });
    await c.route(/\/(shop|frames)\.html/, fix);
    await c.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, async (r) => { const u = r.request().url(); if (u === 'https://de.wikipedia.org/wiki/Hund') return r.fulfill({ contentType: 'text/html', body: fs.readFileSync(path.join(import.meta.dirname, 'pages/wiki.html')) }); if (!u.startsWith('https://cdn.example') || (u.includes('blocked') && r.request().resourceType() !== 'stylesheet')) return r.abort(); const x = await fetch(u.replace('https://cdn.example', srv.b)); let body = Buffer.from(await x.arrayBuffer()); if (/html/.test(x.headers.get('content-type'))) body = body.toString().replaceAll('__B__', 'https://cdn.example'); await r.fulfill({ status: x.status, contentType: x.headers.get('content-type'), body }); });
    const store = { settings: raw ?? JSON.stringify(settings).replaceAll('@HOST', new URL(srv.a).host), lab: JSON.stringify({ ...lab }) };
    if (inject) {
      await c.exposeFunction('__xhr', async (u) => { if (u.includes('blocked')) throw new Error('403'); const r = await fetch(u.replace('https://cdn.example', srv.b)); return { status: r.status, type: r.headers.get('content-type'), b64: Buffer.from(await r.arrayBuffer()).toString('base64') }; });
      await c.addInitScript({ content: `(()=>{const S=${JSON.stringify(store)};const w=v=>new Promise(r=>setTimeout(r,${delay},v));const bg=async m=>{if(m.name==='get')return w(S[m.k]??null);if(m.name==='set'){S[m.k]=m.v;window.__saved=S;return true}if(m.name==='xhr')return window.__xhr(m.url)};
// Like the Userscripts app: its GM functions share the browser's message channel with the script.
window.browser=window.chrome={runtime:{sendMessage:bg,onMessage:{addListener(){}}}};
const send=async m=>{const r=await browser.runtime.sendMessage(m);if(r===undefined)throw new Error('no answer');return r};
window.GM={getValue:async(k,d)=>(await send({name:'get',k}))??d,setValue:(k,v)=>send({name:'set',k,v}),xmlHttpRequest:o=>{send({name:'xhr',url:o.url}).then(r=>{const by=Uint8Array.from(atob(r.b64),c=>c.charCodeAt(0));o.onload({status:r.status,response:o.responseType==='blob'?new Blob([by],{type:r.type}):new TextDecoder().decode(by)})}).catch(e=>o.onerror&&o.onerror(e))}};})();
${code}` });
    }
    const p = await c.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(String(e).slice(0, 200)));
    if (url) { await p.goto(url.startsWith('http') ? url : srv.a + url, { waitUntil: 'load', timeout: 45000 }); await p.waitForTimeout(settle); }
    return p;
  }
  return { srv, b, page, close: async () => { await b.close(); srv.close(); } };
}
export const shot = async (p, name) => { const buf = await p.screenshot(); if (name) fs.writeFileSync(path.join(import.meta.dirname, 'out', name + '.png'), buf); return PNG(buf); };
export function stats(im, skipBottomRight = true) {
  let g = 0, maxGB = 0, maxR = 0, light = 0, n = 0;
  for (let y = 0; y < im.h; y += 2) for (let x = 0; x < im.w; x += 2) { if (x + y === 0) continue; if (skipBottomRight && x > im.w - 62 && y > im.h - 64) continue; const [r, G, B] = im.at(x, y); n++; const L = 0.299 * r + 0.587 * G + 0.114 * B; g += L; if (L > 170) light++; if (G > maxGB) maxGB = G; if (B > maxGB) maxGB = B; if (r > maxR) maxR = r; }
  return { avg: g / n, light: light / n, maxGB, maxR };
}
export const state = (p) => p.evaluate(() => ({ dr: document.documentElement.getAttribute('data-darkreader-scheme'), filter: document.documentElement.hasAttribute('data-emb-filter'), bg: getComputedStyle(document.documentElement).backgroundColor, body: getComputedStyle(document.body).backgroundColor }));
