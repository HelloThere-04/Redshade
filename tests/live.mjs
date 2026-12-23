// Live comparison. node tests/live.mjs <worker> <workers>
import fs from 'node:fs'; import path from 'node:path'; import { webkit, devices } from 'playwright'; import { PNG } from './png.mjs';
const [w, n, outName = 'live'] = [+(process.argv[2] || 0), +(process.argv[3] || 1), process.argv[4]]; const only = process.argv[5];
const dir = path.join(import.meta.dirname, 'out', outName); fs.mkdirSync(dir, { recursive: true });
const read = (f) => fs.readFileSync(path.join(import.meta.dirname, 'out', f), 'utf8');
const GMSHIM = `(()=>{const S={};window.GM={getValue:async(k,d)=>S[k]??d,setValue:async(k,v)=>{S[k]=v},xmlHttpRequest:o=>{window.__xhr(o.url).then(r=>{const by=Uint8Array.from(atob(r.b64),c=>c.charCodeAt(0));o.onload({status:r.status,response:o.responseType==='blob'?new Blob([by],{type:r.type}):new TextDecoder().decode(by)})},o.onerror)}}})();`;
const INVERT = `document.addEventListener('DOMContentLoaded',()=>{const s=new CSSStyleSheet();s.replaceSync('html{filter:invert(1) hue-rotate(180deg)!important;background:#fff}img,video,picture img,iframe{filter:invert(1) hue-rotate(180deg)!important}');document.adoptedStyleSheets=[...document.adoptedStyleSheets,s]})`;
const MODES = { plain: null, ours: GMSHIM + '\n' + read('under-test.js'), darkreader: read('darkreader-only.js'), invert: INVERT };
const sites = read('../sites.txt').split('\n').filter((x) => x && (!only || x.includes(only)));
const iphone = devices['iPhone 15'];
const lum = (r, g, b) => { const f = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const deadline = (p, ms, v) => Promise.race([p, new Promise((r) => setTimeout(r, ms, v))]);
let b = await webkit.launch();
async function visit(url, mode) {
  const c = await b.newContext({ ...iphone, deviceScaleFactor: 1, locale: 'de-CH' });
  try {
    await c.addInitScript({ content: "window.__b=0;(()=>{let l=performance.now();setInterval(()=>{const n=performance.now();if(n-l>120)window.__b+=n-l-50;l=n},50)})();" });
    if (MODES[mode]) { await c.exposeFunction('__xhr', async (u) => { const r = await c.request.get(u, { timeout: 8000 }); return { status: r.status(), type: r.headers()['content-type'], b64: (await r.body()).toString('base64') }; }); await c.addInitScript({ content: MODES[mode] }); }
    const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
    const r = await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 }).catch((e) => ({ fail: String(e).slice(0, 80) }));
    if (r?.fail) return { fail: r.fail };
    await p.waitForTimeout(6500);
    const info = await deadline(p.evaluate(() => {
      const text = [], imgs = []; const W = innerWidth, H = innerHeight;
      const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let x, k = 0; const rg = document.createRange();
      while ((x = tw.nextNode()) && text.length < 250 && k++ < 6000) { if (x.data.trim().length < 3 || x.parentElement.closest('[data-emb-ui],script,style,noscript')) continue; rg.selectNodeContents(x); const q = rg.getClientRects()[0]; if (!q || q.width < 14 || q.height < 9 || q.left < 0 || q.right > W || q.top < 0 || q.bottom > H) continue; const h = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); if (h && !(h === x.parentElement || h.contains(x) || x.parentElement.contains(h))) continue; text.push([x.data.trim().slice(0, 40), Math.floor(q.left), Math.floor(q.top), Math.ceil(q.width), Math.ceil(q.height)]); }
      for (const i of document.images) { const q = i.getBoundingClientRect(); if (i.complete && i.naturalWidth > 60 && q.width > 70 && q.height > 60 && q.top >= 0 && q.bottom <= H && q.left >= 0 && q.right <= W) imgs.push([i.currentSrc || i.src, Math.ceil(q.left), Math.ceil(q.top), Math.floor(q.width), Math.floor(q.height)]); }
      return { text, imgs, block: Math.round(window.__b), core: window.__core?.(), title: document.title, len: document.body.innerText.length };
    }), 15000, null);
    if (!info) return { hang: true };
    const im = PNG(await p.screenshot({ timeout: 15000 })); fs.writeFileSync(path.join(dir, `${url.replace(/^https?:\/\/(www\.)?/, '').replace(/\W+/g, '_').slice(0, 40)}.${mode}.png`), await p.screenshot());
    const inImg = new Uint8Array(im.w * im.h); for (const [, x, y, ww, h] of info.imgs) for (let j = y; j < Math.min(im.h, y + h); j++) inImg.fill(1, j * im.w + x, j * im.w + Math.min(im.w, x + ww));
    let light = 0, cnt = 0; for (let y = 0; y < im.h; y += 3) for (let x = 0; x < im.w; x += 3) { if (inImg[y * im.w + x] || (x > im.w - 62 && y > im.h - 64)) continue; const [R, G, B] = im.at(x, y); cnt++; if (0.299 * R + 0.587 * G + 0.114 * B > 190) light++; }
    const text = info.text.map(([t, x, y, ww, h]) => { let lo = 9, hi = -1; for (let j = y; j < Math.min(im.h, y + h); j++) for (let i = x; i < Math.min(im.w, x + ww); i++) { const c = im.at(i, j), L = lum(c[0], c[1], c[2]); if (L < lo) lo = L; if (L > hi) hi = L; } return [t, y, +((hi + 0.05) / (lo + 0.05)).toFixed(2)]; });
    const imgs = info.imgs.map(([s, x, y, ww, h]) => { let r = 0, g = 0, bl = 0, m = 0; for (let j = y + 3; j < y + h - 3; j += 4) for (let i = x + 3; i < x + ww - 3; i += 4) { const c = im.at(i, j); r += c[0]; g += c[1]; bl += c[2]; m++; } return [s, Math.round(r / m), Math.round(g / m), Math.round(bl / m)]; });
    return { light: +(light / Math.max(1, cnt)).toFixed(3), text, imgs, block: info.block, errs: errs.length, title: info.title, len: info.len, core: info.core && { e: info.core.engine, n: info.core.native, why: info.core.why, log: info.core.log } };
  } catch (e) { return { fail: String(e).slice(0, 120) }; } finally { await deadline(c.close().catch(() => {}), 4000); }
}
for (let i = w; i < sites.length; i += n) {
  const out = {}; for (const m of process.env.ONLY?.split(',') || Object.keys(MODES)) { out[m] = await deadline(visit(sites[i], m), 75000, { hang: true }); if (out[m].hang) { await deadline(b.close().catch(() => {}), 3000); b = await webkit.launch(); } if (m === 'plain' && out.plain.fail) break; }
  fs.appendFileSync(path.join(dir, `r${w}.jsonl`), JSON.stringify({ url: sites[i], ...out }) + '\n');
  const o = out.ours || {}; console.log(sites[i], ['plain', 'ours', 'darkreader', 'invert'].map((m) => `${m}:${out[m]?.fail || (out[m]?.hang ? 'HANG' : out[m]?.light + '/' + out[m]?.block + 'ms')}`).join(' '), o.core?.e, o.core?.n, o.core?.why);
}
process.exit(0);
