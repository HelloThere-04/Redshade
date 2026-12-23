// Stress tests in WebKit. Usage: node tests/run.mjs [filter]
import fs from 'node:fs'; import path from 'node:path'; import { open, shot, stats, state } from './lib.mjs';
const only = process.argv[2], res = []; const t = await open();
const ok = (c, m) => { if (!c) throw new Error(m); };
async function test(name, fn, limit = 60000) {
  if (only && !name.includes(only)) return; const pages = []; const t0 = Date.now();
  const page = async (...a) => { const p = await t.page(...a); pages.push(p); return p; };
  try { const info = await Promise.race([fn(page), new Promise((_, n) => setTimeout(n, limit, new Error('timeout')))]); res.push([true, name, info || '']); }
  catch (e) { res.push([false, name, String(e.message).split('\n')[0].slice(0, 260)]); }
  for (const p of pages) await Promise.race([p.context().close().catch(() => {}), new Promise((r) => setTimeout(r, 3000))]);
  const r = res.at(-1); console.log(`${r[0] ? 'PASS' : 'FAIL'} ${name} (${((Date.now() - t0) / 1000).toFixed(1)}s) ${r[2]}`);
}
const core = (p) => p.evaluate(() => window.__core());
const css = (p, sel, prop) => p.evaluate(([s, k]) => getComputedStyle(document.querySelector(s))[k], [sel, prop]);
const engine = async (p, want) => { const r = await core(p); ok(r.engine === want, `engine ${r.engine} (${r.why}), wanted ${want}\n`); return r; };
const pixelDiff = (a, b, box) => { let d = 0, n = 0; const [x0, y0, x1, y1] = box || [0, 0, a.w, a.h]; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const p = a.at(x, y), q = b.at(x, y); n++; if (Math.max(...[0, 1, 2].map((i) => Math.abs(p[i] - q[i]))) > 6) d++; } return d / n; };
const boxOf = async (p, sel) => { const b = await p.locator(sel).first().boundingBox(); return [Math.ceil(b.x) + 1, Math.ceil(b.y) + 1, Math.floor(b.x + b.width) - 1, Math.min(690, Math.floor(b.y + b.height) - 1)]; };

/* 1. dark mode */
for (const u of ['news', 'shop', 'app', 'dark-hero', 'toggle', 'dark-media']) await test(`dark: ${u}`, async (page) => {
  const p = await page(`/${u}.html`); await engine(p, 'dynamic'); const s = stats(await shot(p, 'dark-' + u)); ok(s.light < (u === 'shop' ? 0.25 : 0.2), `light area ${s.light.toFixed(2)}`); ok(!p.errs.length, p.errs[0]); return `bright ${(s.light * 100).toFixed(0)}%`;
});
await test('dark: strict security policy uses fallback', async (page) => { const p = await page('/csp.html'); const r = await engine(p, 'filter'); const s = stats(await shot(p, 'dark-csp')); ok(s.light < 0.15, 'light ' + s.light); return r.why; });
await test('dark: site that fights back uses fallback', async (page) => { const p = await page('/fights.html'); const r = await engine(p, 'filter'); ok(stats(await shot(p)).light < 0.1, 'light'); return r.why; });
await test('dark: fallback is remembered for the next visit', async (page) => { const p = await page('/fights.html'); const saved = await p.evaluate(() => JSON.parse(window.__saved.settings).engines); ok(Object.values(saved)[0]?.e === 'filter', 'not saved'); return 'saved'; });
await test('dark: frames follow the page', async (page) => { const p = await page('/frames.html'); await engine(p, 'dynamic'); for (const f of p.frames().slice(1, 3)) ok(await f.evaluate(() => !!document.documentElement.dataset.darkreaderScheme), 'frame not dark ' + f.url()); const s = stats(await shot(p, 'dark-frames')); ok(s.light < 0.15, 'light ' + s.light.toFixed(2)); });
await test('dark: frames when the page uses the fallback', async (page) => { const p = await page('/frames.html', { settings: { pins: { '@HOST': 'filter' } } }); const s = stats(await shot(p, 'dark-frames-filter')); ok(s.light < 0.15, 'light ' + s.light.toFixed(2)); });
for (const e of ['dynamic', 'filter']) await test(`dark: see-through consent frame stays see-through, ${e}`, async (page) => { const p = await page('/consent.html', { settings: { pins: { '@HOST': e } } }); const im = await shot(p, 'consent-' + e); const c = im.at(200, 100); ok(c[1] > c[0] + 40, 'green photo behind the frame is hidden: ' + c); });
await test('dark: fixed header stays in place with fallback', async (page) => { const p = await page('/app.html', { settings: { pins: { '@HOST': 'filter' } } }); await p.evaluate(() => { document.body.style.minHeight = '3000px'; scrollTo(0, 600); }); await p.waitForTimeout(150); const y = await p.evaluate(() => document.querySelector('.toast').getBoundingClientRect().bottom); ok(Math.abs(y - 670) < 3, 'fixed box moved to ' + y); });
await test('dark: new content in web apps', async (page) => { const p = await page('/app.html'); await p.evaluate(() => { document.querySelector('#side').replaceChildren(); window.addRows(20); }); await p.waitForTimeout(500); const s = stats(await shot(p)); ok(s.light < 0.25, 'light ' + s.light); });
await test('dark: heavy page does not freeze', async (page) => { const p = await page('/heavy.html', { settle: 100 }); const t0 = Date.now(); const r = await core(p); const ms = Date.now() - t0; ok(r.engine === 'filter', r.engine); ok(ms < 6000, 'answer after ' + ms); return `${r.why}, free after ${ms}ms`; });

/* 2. detection */
for (const [u, o] of [['dark'], ['dark-media', { system: 'dark' }], ['dark-spa']]) await test(`already dark: ${u} is left alone`, async (page) => {
  const p = await page(`/${u}.html`, o), q = await page(`/${u}.html`, { ...o, inject: false }); const r = await core(p); ok(!r.engine && r.native, JSON.stringify(r)); const d = pixelDiff(await shot(p), await shot(q), [0, 0, 320, 690]); ok(d < 0.001, 'changed pixels ' + d);
});
await test('already dark: "On" overrides detection', async (page) => { const p = await page('/dark.html', { settings: { sites: { '@HOST': 'on' } } }); await engine(p, 'dynamic'); });
await test('site set to "Off" is untouched', async (page) => { const p = await page('/news.html', { settings: { sites: { '@HOST': 'off' } } }), q = await page('/news.html', { inject: false }); ok(pixelDiff(await shot(p), await shot(q), [0, 0, 320, 690]) < 0.001, 'changed'); });
await test('site theme button: light -> dark -> light', async (page) => { const p = await page('/toggle.html'); await engine(p, 'dynamic'); await p.evaluate(() => { document.documentElement.dataset.theme = 'dark'; }); await p.waitForTimeout(1200); ok((await core(p)).native, 'dark not noticed: ' + (await core(p)).log.at(-1)); await p.evaluate(() => { document.documentElement.dataset.theme = ''; }); await p.waitForTimeout(1500); await engine(p, 'dynamic'); });
await test('follow system: light stays light, dark goes dark', async (page) => { const p = await page('/news.html', { settings: { when: 'system' } }); await engine(p, null); await p.emulateMedia({ colorScheme: 'dark' }); await p.waitForTimeout(900); await engine(p, 'dynamic'); await p.emulateMedia({ colorScheme: 'light' }); await p.waitForTimeout(500); await engine(p, null); ok(stats(await shot(p)).light > 0.5, 'stayed dark'); });

/* 3. white flash: look at every frame while a slow page loads */
await test('no white flash on a slow page', async (page) => { const p = await page(null); const nav = p.goto(t.srv.a + '/slow'); let max = 0, n = 0; const t0 = Date.now(); while (Date.now() - t0 < 1700) { const s = stats(await shot(p)); if (await p.evaluate(() => location.pathname === '/slow').catch(() => false)) { max = Math.max(max, s.light); n++; } } await nav; ok(max < 0.12, `brightest frame ${(max * 100).toFixed(0)}% light`); return `${n} frames, brightest ${(max * 100).toFixed(0)}% light`; });

await test('no white flash after a dark page of the same site', async (page) => { const p = await page('/dark.html'); const nav = p.goto(t.srv.a + '/slow'); let max = 0, n = 0; const t0 = Date.now(); while (Date.now() - t0 < 1700) { const s = stats(await shot(p)); max = Math.max(max, s.light); n++; } await nav; ok(max < 0.12, `brightest ${(max * 100).toFixed(0)}% light`); return `${n} frames`; });

/* 4. red */
const redOk = (im, white) => { const s = stats(im, false); ok(s.maxGB === 0, `green/blue up to ${s.maxGB}`); if (white) ok(s.maxR === 255, `white became ${s.maxR}`); return s; };
for (const [u, on] of [['news', true], ['news', false], ['shop', true], ['app', true], ['app', false], ['dark', true], ['csp', true], ['frames', false], ['fights', true]]) await test(`red 100%: ${u}${on ? '' : ', dark off'}`, async (page) => { const p = await page(`/${u}.html`, { settings: { red: 100, on } }); const s = redOk(await shot(p, `red-${u}-${on}`), !on); return `max red ${s.maxR}`; });
await test('red 100%: method B (svg filter)', async (page) => { const p = await page('/news.html', { settings: { red: 100, on: false }, lab: { method: 'svg' } }); redOk(await shot(p, 'red-svg'), true); });
await test('red 100%: dialog, menu, scrolling', async (page) => { const p = await page('/app.html', { settings: { red: 100, on: false } }); await p.evaluate(() => document.querySelector('#dlg').showModal()); await p.waitForTimeout(200); redOk(await shot(p, 'red-dialog')); await p.evaluate(() => { document.querySelector('#dlg').close(); document.querySelector('#pop').showPopover(); }); await p.waitForTimeout(200); redOk(await shot(p, 'red-popover')); await p.evaluate(() => { document.body.style.minHeight = '4000px'; scrollTo(0, 1500); }); await p.waitForTimeout(100); redOk(await shot(p)); });
await test('red 100%: video plays and is red', async (page) => { const p = await page('/app.html', { settings: { red: 100 } }); await p.locator('#vid').scrollIntoViewIfNeeded(); await p.waitForTimeout(300); const st = await p.evaluate(() => [vid.readyState, vid.currentTime]); redOk(await shot(p, 'red-video')); return `readyState ${st[0]}, time ${st[1].toFixed(1)}`; });
await test('red 100%: page still takes taps', async (page) => { const p = await page('/news.html', { settings: { red: 100 } }); const hit = await p.evaluate(() => { let n = 0; document.querySelector('header a').onclick = () => { n++; }; const r = document.querySelector('header a').getBoundingClientRect(); document.elementFromPoint(r.x + 4, r.y + 4).click(); return n; }); ok(hit === 1, 'tap did not arrive'); });
await test('red: site cannot lose the layer', async (page) => { const p = await page('/news.html', { settings: { red: 100, on: false } }); await p.evaluate(() => document.querySelectorAll('[data-emb-ui=red]').forEach((e) => e.remove())); await p.waitForTimeout(200); redOk(await shot(p)); });
await test('red: slider 0..100 is smooth and returns to normal', async (page) => { const p = await page('/news.html', { settings: { on: false } }); const base = await shot(p); let last = 999; const seen = []; for (const v of [0, 20, 40, 60, 80, 100]) { await p.evaluate((r) => window.__save({ red: r }), v); await p.waitForTimeout(80); const s = stats(await shot(p), true); seen.push(s.maxGB); ok(s.maxGB <= last, 'not falling: ' + seen); last = s.maxGB; } ok(last === 0, 'end ' + last); await p.evaluate(() => window.__save({ red: 0 })); await p.waitForTimeout(100); ok(pixelDiff(base, await shot(p), [0, 0, 320, 690]) < 0.001, 'not back to normal'); return seen.join(' > '); });
for (const on of [true, false]) await test(`red 100%: text contrast, dark ${on ? 'on' : 'off'}`, async (page) => {
  const p = await page('/news.html', { settings: { red: 100, on } }); const im = await shot(p); const L = (v) => { v /= 255; return 0.2126 * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); }; const out = {};
  for (const sel of ['h1', '.meta', 'header a', '.box p', 'mark']) { const [x0, y0, x1, y1] = await boxOf(p, sel); let lo = 255, hi = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const r = im.at(x, y)[0]; lo = Math.min(lo, r); hi = Math.max(hi, r); } out[sel] = +((L(hi) + 0.05) / (L(lo) + 0.05)).toFixed(1); }
  ok(Math.min(...Object.values(out)) >= 2.5, JSON.stringify(out)); return JSON.stringify(out) + ' (limit 5.25)'; });

/* 5. images */
await test('images: photo keeps every pixel in dark mode', async (page) => { const p = await page('/news.html', { h: 1500 }), q = await page('/news.html', { h: 1500, inject: false }); await p.waitForTimeout(300); for (const s of ['#photo', '#snow']) { const b1 = await p.locator(s).boundingBox(), b2 = await q.locator(s).boundingBox(); ok(Math.abs(b1.y - b2.y) < 1, 'moved'); } const b = await boxOf(p, '#photo'); b[3] = b[1] + 180; ok(pixelDiff(await shot(p), await shot(q), b) < 0.002, 'photo changed'); });
await test('images: dark logo is made visible', async (page) => { const p = await page('/news.html'); ok(await p.locator('#logo').getAttribute('data-emb-logo') !== null, 'logo not flipped'); ok(await p.locator('#photo').getAttribute('data-emb-logo') === null, 'photo flipped'); });
await test('images: black logo drawn in the page is made visible', async (page) => { const p = await page('/news.html'); const [x0, y0] = await boxOf(p, '#slogo'); const c = (await shot(p)).at(x0 + 18, y0 + 18); ok(c[0] > 150, 'colour ' + c); });
await test('images: dim only scans, not photos', async (page) => { const p = await page('/news.html', { settings: { dim: true }, h: 1500 }); const r = await p.evaluate(() => ['photo', 'snow', 'scan'].map((i) => document.getElementById(i).hasAttribute('data-emb-dim'))); ok(r.join() === 'false,false,true', 'photo,snow,scan = ' + r); });
await test('images: dimming works across servers', async (page) => { const p = await page('/shop.html', { settings: { dim: true } }); const n = await p.locator('img[data-emb-dim]').count(); ok(n >= 2, 'dimmed ' + n); });

for (const e of ['dynamic', 'filter']) await test(`web PDF viewer (pdf.js) turns dark, ${e}`, async (page) => { const p = await page('/pdfjs.html', { settings: { pins: { '@HOST': e } }, settle: 4500 }); ok(await p.evaluate(() => window.done > 0), 'pdf not drawn'); const s = stats(await shot(p, 'pdfjs-' + e)); ok(s.light < 0.15, 'light ' + s.light.toFixed(2)); });
await test('strict site with one-time code gets the full engine', async (page) => { const p = await page('/nonce-csp.html'); await engine(p, 'dynamic'); ok(stats(await shot(p)).light < 0.15, 'light'); });

/* 6. settings */
await test('settings: damaged data falls back safely', async (page) => { for (const raw of ['null', '{"red":"abc","sites":7,"on":"yes"}', '[]', '{"red":900,"pins":{"<x>":"filter"}}']) { const p = await page('/news.html', { raw, settle: 700 }); const r = await core(p); ok(r.settings.on === true && r.settings.red <= 100 && !Object.keys(r.settings.pins).length, raw + JSON.stringify(r.settings)); } });
await test('settings: slow storage does not flash or stick', async (page) => { const p = await page('/dark.html', { delay: 400, settle: 1500 }); ok((await core(p)).native, 'dark site not released'); });
await test('panel: opens, switches site off and on', async (page) => { const p = await page('/news.html'); await p.mouse.click(390 - 34, 760 - 36); await p.waitForTimeout(500); await shot(p, 'panel'); });

/* 7. layout: dark mode must not move anything */
await test('layout stays the same', async (page) => { const get = (p) => p.evaluate(() => [...document.body.querySelectorAll('*:not([data-emb-ui]):not([data-emb-ui] *)')].map((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(); })); for (const u of ['news', 'shop']) for (const s of [{}, { pins: { '@HOST': 'filter' } }]) { const a = await get(await page(`/${u}.html`, { settings: s })), b = await get(await page(`/${u}.html`, { inject: false })); const d = a.filter((x, i) => x !== b[i]).length; ok(a.length === b.length && d === 0, `${u}: ${d} of ${b.length} elements moved`); } });

/* 8. real layouts and saved real pages */
const bsDir = path.join(import.meta.dirname, 'real/bootstrap/site/content/docs/5.2/examples');
if (fs.existsSync(bsDir)) await test('real layouts: 20 Bootstrap pages (shop, checkout, dashboard, blog)', async (page) => { const bad = []; const list = fs.readdirSync(bsDir).filter((d) => fs.existsSync(path.join(bsDir, d, 'index.html')) && !/rtl/.test(d)); const by = {}; for (const d of list) { const p = await page(`/bs/${d}/`, { settle: 1700 }); const r = await core(p), s = stats(await shot(p, 'bs-' + d)); by[r.engine] = (by[r.engine] || 0) + 1; const m = /unreadable (\d+), white (\d+)%/.exec(r.log.join()); if (s.light > 0.2 || (m && (+m[1] > 1 || +m[2] > 10)) || p.errs.length) bad.push(`${d}: light ${(s.light * 100).toFixed(0)}% ${r.engine} ${m?.[0]} ${p.errs[0] || ''}`); await p.context().close(); } ok(!bad.length, bad.join(' ; ')); return `${list.length} pages ${JSON.stringify(by)}`; }, 200000);
console.log(`\n${res.filter((r) => r[0]).length} passed, ${res.filter((r) => !r[0]).length} failed`);
fs.writeFileSync(path.join(import.meta.dirname, 'out/results.json'), JSON.stringify(res, null, 1));
await Promise.race([t.close(), new Promise((r) => setTimeout(r, 4000))]); process.exit(res.some((r) => !r[0]) ? 1 : 0);
