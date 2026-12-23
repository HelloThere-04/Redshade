// Test version for the Userscripts app. Same core as the real extension.
import { start, whenRoot } from '../core/controller.js';
import { clean } from '../core/settings.js';
import { findFix } from '../core/sitefix.js';
import { mount, merge, addCss } from '../ui/panel.js';
import FIXES from 'virtual:fixes';

const KEY = 'settings', LAB = 'lab';
let settings = clean(null), lab = { method: 'css', strip: false, corner: 'right' };
const isTop = window.top === window;
const gm = typeof GM === 'undefined' ? null : GM;

const request = (url, type) => new Promise((ok, no) => {
  if (!gm?.xmlHttpRequest) return no(new Error('no request'));
  gm.xmlHttpRequest({ url, method: 'GET', responseType: type, onload: (r) => (r.status >= 200 && r.status < 400 ? ok(r.response ?? r.responseText) : no(new Error(r.status))), onerror: no, ontimeout: no, timeout: 8000 });
});
async function load() {
  const [s, l] = await Promise.all([gm.getValue(KEY, null), gm.getValue(LAB, null)]);
  settings = clean(typeof s === 'string' ? JSON.parse(s) : s);
  if (l) lab = { ...lab, ...(typeof l === 'string' ? JSON.parse(l) : l) };
  if (lab.method !== 'svg') lab.method = 'css';
  if (!lab.redOk) settings.red = 0;      // red only stays once it was confirmed on this device
  return settings;
}
let show = null, core = null, timer = 0;
const store = () => gm.setValue(KEY, JSON.stringify(lab.redOk ? settings : { ...settings, red: 0 })).catch(() => {});
function save(patch, live) {
  settings = clean(merge(settings, patch));
  core?.update(settings); refresh();
  if (patch.red && !lab.redOk) ask();
  clearTimeout(timer); timer = setTimeout(store, live ? 250 : 0);
}
const refresh = () => show?.(settings, core?.report());

const boot = () => { core = start({
  load,
  getFix: async (url) => findFix(FIXES, url),
  fetch: async (url) => { const same = new URL(url, location.href).origin === location.origin; if (same) return fetch(url); return new Response(await request(url, 'blob').catch(() => request(url, 'text'))); },
  loadImage: async (url) => { try { const r = await request(url, 'blob'); return r instanceof Blob ? r : null; } catch { return null; } },
  setSite: (host, v) => { settings = clean(merge(settings, { sites: { [host]: v } })); store(); },
  remember: (host, e) => { settings = clean(merge(settings, { engines: { [host]: e } })); store(); },
  onState: () => refresh(),
  redMethod: () => lab.method, strip: () => lab.strip,
});
core?.ready.then(() => { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ui, { once: true }); else ui(); }); };

let ask = () => {};
function ui() {
  if (!isTop || !document.body || document.querySelector('[data-emb-ui=panel]')) return;
  const host = document.createElement('div');
  host.setAttribute('data-emb-ui', 'panel');
  const place = () => { host.style.cssText = `all:initial;position:fixed;display:block;z-index:2147483646;width:auto;height:auto;margin:0;padding:0;border:0;background:none;overflow:visible;inset:auto;bottom:calc(env(safe-area-inset-bottom) + 14px);${lab.corner}:12px`; };
  place();
  const root = host.attachShadow({ mode: 'closed' });
  addCss(root, `button.dot{display:flex;align-items:center;justify-content:flex-end;gap:10px;height:48px;min-width:48px;border-radius:24px;color:#f1ebe8;font:600 16px -apple-system,system-ui,sans-serif;white-space:nowrap;border:1px solid #fff3;padding:0 8px;background:#1b1718;box-shadow:0 2px 12px #000a;margin:0}button.dot i{width:30px;height:30px;border-radius:50%;background:linear-gradient(135deg,#efe6e1 50%,#f03a22 50%)}button.dot span{padding-left:10px}button.dot.known span{display:none}button.dot.known{opacity:.8}
.box{position:absolute;bottom:54px;${lab.corner}:0;width:min(340px,calc(100vw - 24px));max-height:calc(100vh - 160px);overflow:auto;border-radius:20px;box-shadow:0 8px 40px #000a;opacity:0;transform:translateY(12px) scale(.97);transform-origin:bottom;transition:opacity .28s,transform .28s;pointer-events:none;visibility:hidden}
.box.open{opacity:1;transform:none;pointer-events:auto;visibility:visible}

.ask{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom) + 76px);transform:translate(-50%,16px);display:flex;gap:14px;align-items:center;width:max-content;max-width:calc(100vw - 32px);box-sizing:border-box;padding:12px 12px 12px 18px;border-radius:20px;background:#1b1718;color:#f1ebe8;font:16px/1.3 -apple-system,system-ui,sans-serif;box-shadow:0 8px 40px #000c;opacity:0;visibility:hidden;transition:opacity .3s,transform .3s}.ask.open{opacity:1;visibility:visible;transform:translate(-50%,0)}.ask button{min-height:44px;border:0;border-radius:14px;padding:0 16px;background:#c8402c;color:#fff;font:inherit;font-weight:600;white-space:nowrap}
.lab2{padding:12px 0 4px;font-size:14px;color:#aaa09c}.lab2 label{display:flex;justify-content:space-between;align-items:center;min-height:44px;color:#f1ebe8}
.lab2 select,.lab2 button{font:inherit;min-height:40px;border-radius:10px;border:0;background:#262122;color:#f1ebe8;padding:0 10px}.lab2 button{width:100%;margin-top:8px}`);
  const box = document.createElement('div'); box.className = 'box';
  const dot = document.createElement('button'); dot.className = 'dot'; const word = document.createElement('span'); word.textContent = 'Dark & red'; dot.append(word, document.createElement('i')); dot.classList.toggle('known', !!lab.known); dot.setAttribute('aria-label', 'Dark and red mode');
  const x = document.createElement('div'); x.className = 'lab2';
  x.innerHTML = `<div>Test options (not in the final app)</div>
<label>Red method<select id=m><option value=css>A: fast</option><option value=svg>B: exact</option></select></label>
<label>Toolbar colour strip<input id=s type=checkbox class=sw></label>
<button id=c>Copy test report</button>`;
  const q = (id) => x.querySelector('#' + id), keep = () => { gm.setValue(LAB, JSON.stringify(lab)); core.extras(); };
  q('m').value = lab.method; q('s').checked = lab.strip;
  q('m').onchange = () => { lab.method = q('m').value; lab.redOk = false; keep(); if (settings.red) ask(); };
  q('s').onchange = () => { lab.strip = q('s').checked; keep(); };
  q('c').onclick = async () => {
    const r = core.report();
    const txt = [`site: ${location.origin}`, `engine: ${r.engine} (${r.why}) already dark: ${r.native}`, `mode: ${r.mode} red: ${settings.red} method: ${lab.method} strip: ${lab.strip}`, `iOS: ${navigator.userAgent}`, `system dark: ${matchMedia('(prefers-color-scheme: dark)').matches}`, ...r.log].join('\n');
    try { await navigator.clipboard.writeText(txt); q('c').textContent = 'Copied'; } catch { prompt('Copy:', txt); }
    setTimeout(() => { q('c').textContent = 'Copy test report'; }, 1500);
  };
  const toggle = (o = !box.classList.contains('open')) => { box.classList.toggle('open', o); if (o) refresh(); };
  root.append(box, dot);
  show = mount(box, { title: 'Dark & red (test)', save, extra: x, onClose: () => toggle(false) });
  dot.onclick = () => { toggle(); if (!lab.known) { lab.known = true; dot.classList.add('known'); gm.setValue(LAB, JSON.stringify(lab)).catch(() => {}); } };
  document.documentElement.append(host);
  // Safety net: red goes off by itself unless the person can see and confirm it.
  const bar = document.createElement('div'); bar.className = 'ask'; const say = document.createElement('span'), yes = document.createElement('button'); yes.textContent = 'Yes, keep it'; bar.append(say, yes); root.append(bar);
  let left = 0, iv = 0;
  const done = (ok) => { clearInterval(iv); iv = 0; bar.classList.remove('open'); lab.redOk = ok; if (!ok) { lab.method = 'css'; q('m').value = 'css'; } gm.setValue(LAB, JSON.stringify(lab)).catch(() => {}); if (ok) store(); else save({ red: 0 }); };
  const tick = () => { say.textContent = `Can you still read the page? Red turns off in ${left}`; if (left-- <= 0) done(false); };
  ask = () => { left = 12; bar.classList.add('open'); clearInterval(iv); tick(); iv = setInterval(tick, 1000); };
  yes.onclick = () => done(true);
  new MutationObserver(() => { if (!host.isConnected) document.documentElement.append(host); }).observe(document.documentElement, { childList: true });
  refresh();
}
whenRoot(boot);
if (__TEST__) window.__core = () => ({ ...core.report(), settings }), window.__save = save, window.__confirm = () => { lab.redOk = true; };
