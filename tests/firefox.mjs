// Runs the finished Firefox build in a real Firefox on the computer. Firefox for Android shares the
// engine but not the menus, so the menu and touch still need a phone.
// Needs Firefox 140 or later: FIREFOX=/path/to/firefox node tests/firefox.mjs [1/2 or 2/2 for one half]
import puppeteer from 'puppeteer-core'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { execFileSync } from 'node:child_process'; import { serve } from './server.mjs'; import { PNG } from './png.mjs'; import { stats } from './lib.mjs';
const exe = process.env.FIREFOX || execFileSync('which', ['firefox']).toString().trim(), out = path.join(import.meta.dirname, 'out');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ff-'));
fs.cpSync(path.join(import.meta.dirname, '../dist/firefox'), dir, { recursive: true });
// Only the copy under test gets a door for the tests: page -> content script -> background.
const m = JSON.parse(fs.readFileSync(dir + '/manifest.json'));
m.host_permissions = ['<all_urls>']; m.background.scripts.push('door-b.js'); m.content_scripts.push({ matches: ['*://*/*'], js: ['door-c.js'], run_at: 'document_start' });
fs.writeFileSync(dir + '/manifest.json', JSON.stringify(m));
fs.writeFileSync(dir + '/door-b.js', `browser.runtime.onMessage.addListener((m, s) => { if (m?.door) return ({
  get: async () => (await browser.storage.local.get('settings')).settings, set: async (v) => { const o = (await browser.storage.local.get('settings')).settings || {}; await browser.storage.local.set({ settings: { ...o, ...v } }); },
  sheets: async () => (await browser.scripting.getRegisteredContentScripts()).map((r) => ({ css: r.css, not: r.excludeMatches })), menu: async () => { const t = await browser.tabs.create({ url: 'popup.html' }), w = (n) => new Promise((r) => setTimeout(r, n)); await w(900); const r = await browser.runtime.sendMessage({ poke: 1 }); await w(500); const shot = await browser.tabs.captureVisibleTab().catch(() => null); await browser.tabs.remove(t.id); return { ...r, shot }; },
  report: () => browser.tabs.sendMessage(s.tab.id, { type: 'emb:report' }, { frameId: 0 }) })[m.door](m.v); });`);
fs.writeFileSync(dir + '/door-c.js', `addEventListener('message', async (e) => { if (!e.data?.door) return; let r; try { r = await browser.runtime.sendMessage(e.data); } catch (x) { r = 'ERR ' + x; } window.postMessage({ answer: JSON.stringify(r ?? null), n: e.data.n }, '*'); });`);

// Firefox does not let test tools open extension pages, so the menu presses its own buttons.
fs.appendFileSync(dir + '/popup.js', `;browser.runtime.onMessage.addListener((m) => { if (!m?.poke) return; document.querySelector('summary').click(); const r = document.querySelector('input.red'); r.value = 40; r.dispatchEvent(new Event('input')); r.dispatchEvent(new Event('change')); return Promise.resolve({ pdf: !!document.querySelector('[aria-label="Darken PDFs"]'), wide: document.documentElement.scrollWidth > innerWidth }); });`);

const srv = await serve(), host = new URL(srv.a).host;
const b = await puppeteer.launch({ browser: 'firefox', executablePath: exe, headless: true, extraPrefsFirefox: { 'ui.useOverlayScrollbars': 1 },   // screenshots leave a white strip where the scroll bar would be
  args: ['--width=390', '--height=760'] });
console.log(await b.version());
let fail = 0; const ok = (x, t) => { if (!x) throw new Error(t); }, wait = (t) => new Promise((r) => setTimeout(r, t));
const [part, parts] = (process.argv[2] || '1/1').split('/').map(Number); let count = 0;
const test = async (n, f, always) => { if (!always && count++ % parts !== part - 1) return; try { console.log('PASS', n, (await f()) || ''); } catch (e) { fail++; console.log('FAIL', n, String(e.message).split('\n')[0]); } };
await b.installExtension(dir); await wait(1200);
const p = await b.newPage(); await p.setViewport({ width: 390, height: 760 }).catch(() => {});   // Firefox 140 sets the size, but knows only a part of this command
const errors = [], requests = []; p.on('pageerror', (e) => { const t = String(e.stack || e); if (!t.includes('Content-Security-Policy:')) errors.push(t.slice(0, 300)); });
// Firefox reports what a policy blocked as an error: that is the page's doing, not ours.
p.on('request', (r) => requests.push(r.url()));
const door = (name, v) => p.evaluate((name, v) => new Promise((r) => { const n = Math.random(), f = (e) => { if (e.data?.n === n && e.data.answer) { removeEventListener('message', f); r(JSON.parse(e.data.answer)); } }; addEventListener('message', f); postMessage({ door: name, v, n }, '*'); }), name, v);
const go = async (u, ms = 1800) => { await p.goto(srv.a + u); await wait(ms); }, shot = async (n, q = p) => { const s = Buffer.from(await q.screenshot()); if (n) fs.writeFileSync(path.join(out, 'ff-' + n + '.png'), s); return PNG(s); };
const light = (im) => stats(im, false).light;

await test('first paint sheet is registered', async () => { await go('/news.html'); const r = await door('sheets'); ok(r.length === 1 && r[0].css[0].endsWith('guard.css'), JSON.stringify(r)); });
await test('page is darkened, pictures stay', async () => { await go('/news.html'); const l = light(await shot('news')); ok(l < 0.2, 'light ' + l); const r = await door('report'); ok(r.engine === 'dynamic', JSON.stringify(r)); });
await test('site fixes arrive', async () => { await go('/shop.html'); const r = await door('report'); ok(r.engine && r.fix, JSON.stringify(r)); await shot('shop'); });
for (const [n, u] of [['strict security policy', 'csp'], ['policy with one-time code', 'nonce-csp'], ['page that fights back', 'fights'], ['page with very many colours', 'heavy']]) await test(n, async () => { await go(`/${u}.html`, 3000); const l = light(await shot(u)); ok(l < 0.2, 'light ' + l + ' ' + JSON.stringify(await door('report'))); await door('set', { engines: {} }); });
await test('sheets a page adds later are darkened too', async () => { await go('/news.html', 600); await door('set', { engines: {} }); for (const u of ['nonce-csp', 'news']) { await go(`/${u}.html`); ok((await door('report')).engine === 'dynamic', u + ': other method'); await p.evaluate(() => { const s = new CSSStyleSheet(); s.replaceSync('body p{background:#fffff0;color:#111}'); document.adoptedStyleSheets = [...document.adoptedStyleSheets, s]; }); await wait(700); const c = await p.evaluate(() => getComputedStyle(document.querySelector('p')).backgroundColor); ok(+/\d+/.exec(c)[0] < 80, u + ' ' + c); } });
await test('already dark site untouched', async () => { await go('/dark.html'); ok(await p.evaluate(() => !document.documentElement.dataset.darkreaderScheme && getComputedStyle(document.body).backgroundColor === 'rgb(13, 17, 23)'), JSON.stringify(await door('report'))); });
await test('no white frame while loading', async () => { await go('/dark.html', 300); const nav = p.goto(srv.a + '/slow'); let max = 0, n = 0, done = false; nav.then(() => { done = true; }); while (!done || n < 3) { const s = light(await shot()); if (p.url().endsWith('/slow')) { max = Math.max(max, s); n++; } } await nav; ok(max < 0.12, 'brightest ' + max.toFixed(2)); return n + ' frames'; });
await test('full red is pure: no green, no blue', async () => { for (const u of ['news', 'shop', 'dark', 'csp']) { await go(`/${u}.html`); await door('set', { red: 100 }); await wait(700); const s = stats(await shot('red-' + u), false), bar = await p.evaluate(() => getComputedStyle(document.documentElement).scrollbarColor); await door('set', { red: 0 }); ok(/^rgb\(\d+, 0, 0\) rgb\(\d+, 0, 0\)$/.test(bar), u + ' scroll bar ' + bar); ok(s.maxGB === 0 && s.maxR > 150, `${u}: green/blue ${s.maxGB}, red ${s.maxR}`); } });
await test('inverting method, alone and red', async () => { await door('set', { pins: { [host]: 'filter' } }); await go('/news.html'); const r = await door('report'); ok(r.engine === 'filter', JSON.stringify(r)); ok(light(await shot('filter')) < 0.2, 'light'); await door('set', { red: 100 }); await wait(700); const s = stats(await shot('filter-red'), false); await door('set', { red: 0, pins: {} }); ok(s.maxGB === 0, 'green/blue ' + s.maxGB); });
await test('switching off cleans up', async () => { await go('/news.html'); await door('set', { sites: { [host]: 'off' } }); await wait(700); ok(light(await shot('off')) > 0.5, 'still dark'); const r = await door('sheets'); ok(r[0].not?.length === 1, JSON.stringify(r)); ok(await p.evaluate(() => document.adoptedStyleSheets.length === 0), 'sheets left behind'); });
await test('frames from another server follow the page', async () => { await go('/news.html', 600); await door('set', { sites: { [host]: 'off' } }); const frame = async () => { await p.evaluate((u) => { document.body.innerHTML = `<iframe src="${u}" style="width:100%;height:700px;border:0"></iframe>`; scrollTo(0, 0); }, srv.b + '/news.html'); await wait(2200); return light(await shot('frame')); };
  await go('/news.html', 900); const off = await frame(); ok(off > 0.4, 'dark although the page is off: ' + off); await door('set', { sites: {} }); await go('/news.html', 900); const on = await frame(); ok(on < 0.2, 'light although the page is on: ' + on); });
await test('all off: page untouched, settings kept', async () => { await door('set', { paused: true, red: 50 }); await go('/news.html', 900); ok((await door('sheets')).length === 0, 'sheet still there'); ok(light(await shot('paused')) > 0.5, 'still dark'); const s = await door('get'); ok(s.red === 50 && s.paused, JSON.stringify(s)); await door('set', { paused: false, red: 0 }); });
await test('menu opens and saves', async () => { await go('/news.html', 600); const r = await door('menu'); ok('pdf' in r, JSON.stringify(r)); if (r.shot) fs.writeFileSync(path.join(out, 'ff-popup.png'), Buffer.from(r.shot.split(',')[1], 'base64')); ok(!r.pdf, 'PDF switch shown'); ok(!r.wide, 'menu is wider than the window'); const s = await door('get'); ok(s.red === 40, JSON.stringify(s)); await door('set', { red: 0 }); });
await test('nothing is sent anywhere', async () => { const own = [srv.a, srv.b, 'https://cdn.example', 'moz-extension:', 'data:', 'blob:', 'about:']; const other = requests.filter((u) => !own.some((o) => u.startsWith(o)) && !u.includes('__B__') && !u.includes('__A__')); ok(!other.length, other.slice(0, 3).join()); return requests.length + ' requests, all to the test pages'; }, true);
await test('no script errors', async () => ok(!errors.length, errors[0]), true);
await b.close(); srv.close(); fs.rmSync(dir, { recursive: true, force: true }); console.log(fail ? fail + ' failed' : 'all passed'); process.exit(fail ? 1 : 0);
