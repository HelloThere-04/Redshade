// Test version for the Userscripts app. Same core as the real extension.
import { start, whenRoot } from '../core/controller.js';
import { clean } from '../core/settings.js';
import { findFix } from '../core/sitefix.js';
import { onTop } from '../core/red.js';
import { mount, merge, addCss } from '../ui/panel.js';
import FIXES from 'virtual:fixes';

const KEY = 'settings', LAB = 'lab';
let settings = clean(null), lab = { method: 'css', corner: 'right' };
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
  return settings;
}
let show = null, core = null, timer = 0;
// Several tabs share one store: only what was changed here is written, on top of what is saved now.
let pending = null;
const note = (patch) => { const p = pending || {}; pending = { ...p, ...patch }; for (const k of ['sites', 'engines', 'pins']) if (p[k] || patch[k]) pending[k] = { ...p[k], ...patch[k] }; settings = clean(merge(settings, patch)); };
async function store() {
  const patch = pending; if (!patch) return;
  pending = null;
  try { const s = await gm.getValue(KEY, null); await gm.setValue(KEY, JSON.stringify(clean(merge(clean(typeof s === 'string' ? JSON.parse(s) : s), patch)))); } catch { /* not saved, still active on this page */ }
}
function save(patch, live) {
  note(patch);
  core?.update(settings); refresh();
  clearTimeout(timer); timer = setTimeout(store, live ? 250 : 0);
}
const refresh = () => show?.(settings, core?.report());

const boot = () => { core = start({
  load,
  getFix: async (url) => findFix(FIXES, url),
  fetch: async (url) => { const same = new URL(url, location.href).origin === location.origin; if (same) return fetch(url); return new Response(await request(url, 'blob').catch(() => request(url, 'text')).catch(() => fetch(url).then((r) => r.blob()))); },
  loadImage: async (url) => { try { const r = await request(url, 'blob'); return r instanceof Blob ? r : null; } catch { return null; } },
  setSite: (host, v) => { note({ sites: { [host]: v } }); store(); },
  remember: (host, e) => { note({ engines: { [host]: e } }); store(); },
  onState: () => refresh(),
  redMethod: () => lab.method,
});
core?.ready.then(() => { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ui, { once: true }); else ui(); }); };

// Coming back to this tab: take over what was changed in another one, such as "all off".
let moved = () => {};
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && core && !pending) load().then((s) => { core.update(s); refresh(); moved(); }).catch(() => {}); });

function ui() {
  if (!isTop || !document.body || document.querySelector('[data-emb-ui=panel]')) return;
  const host = document.createElement('div');
  host.setAttribute('data-emb-ui', 'panel');
  // The button sits on the left or right edge; lab.up is its height, 0 = bottom, 1 = top.
  // Pushed over the edge it hides, and only a slim bar stays (lab.hid).
  const place = () => {
    if (lab.hid) toggle?.(false);
    dot.hidden = !!lab.hid; bar.hidden = !lab.hid;
    const side = lab.corner === 'left' ? 'left' : 'right', up = Math.min(1, Math.max(0, +lab.up || 0)), low = 'env(safe-area-inset-bottom, 0px)', gap = lab.hid ? 2 : 14;
    host.style.cssText = `all:initial;position:fixed;display:block;z-index:2147483646;width:auto;height:auto;margin:0;padding:0;border:0;background:none;overflow:visible;inset:auto;bottom:calc(${low} + ${gap}px + ${up} * (100vh - 76px - ${low}));bottom:calc(${low} + ${gap}px + ${up} * (100dvh - 76px - ${low}));${side}:${lab.hid ? '0px' : `calc(env(safe-area-inset-${side}, 0px) + 12px)`}`;
    bar.className = 'bar ' + side;
  };
  let toggle = null;
  const dot = document.createElement('button'), bar = document.createElement('button'); bar.setAttribute('aria-label', 'Show the dark and red button');
  place();
  moved = place;
  const root = host.attachShadow({ mode: 'closed' });
  addCss(root, `button[hidden]{display:none!important}
button.bar{display:block;position:relative;width:34px;height:72px;margin:0;padding:0;border:0;background:none;touch-action:none;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;animation:in .35s}button.bar::before{content:'';position:absolute;top:12px;height:48px;width:5px;border-radius:3px;background:var(--emb-bar,#8c837f);opacity:.8}button.bar.right::before{right:3px}button.bar.left::before{left:3px}@keyframes in{from{opacity:0}}
button.dot.idle i{filter:grayscale(1);opacity:.45}
button.dot{display:flex;align-items:center;justify-content:flex-end;gap:10px;height:48px;min-width:48px;border-radius:24px;color:var(--emb-ink,#f1ebe8);font:600 16px -apple-system,system-ui,sans-serif;white-space:nowrap;border:1px solid var(--emb-line,#3a3233);padding:0 8px;background:#000;box-shadow:0 2px 12px #000a;margin:0;touch-action:none;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}button.dot i{width:30px;height:30px;border-radius:50%;background:linear-gradient(135deg,var(--emb-sun,#efe6e1) 50%,var(--emb-key,#f03a22) 50%)}button.dot span{padding-left:10px}button.dot.known span{display:none}button.dot.known{opacity:.8}
.box{position:absolute;width:min(320px,calc(100vw - 24px));overflow:auto;border-radius:20px;border:1px solid var(--emb-line,#332c2d);box-shadow:0 8px 40px #000a;opacity:0;transform:translateY(12px) scale(.97);transform-origin:bottom;transition:opacity .28s,transform .28s;pointer-events:none;visibility:hidden}
.box.open{opacity:1;transform:none;pointer-events:auto;visibility:visible}

.lab2{padding:12px 0 4px;font-size:14px;color:#aaa09c}.lab2 label{display:flex;justify-content:space-between;align-items:center;min-height:44px;color:#f1ebe8}
.lab2 select,.lab2 button{font:inherit;min-height:40px;border-radius:10px;border:0;background:#1c1819;color:#f1ebe8;padding:0 10px}.lab2 button{width:100%;margin-top:8px}`);
  const box = document.createElement('div'); box.className = 'box';
  dot.className = 'dot'; const word = document.createElement('span'); word.textContent = 'Dark & red'; dot.append(word, document.createElement('i')); dot.classList.toggle('known', !!lab.known); dot.setAttribute('aria-label', 'Dark and red mode');
  const x = document.createElement('div'); x.className = 'lab2';
  x.innerHTML = `<div>Push the round button over the edge to hide it. Tap the slim bar to bring it back.</div><div style="padding-top:12px">Test options (not in the final app)</div>
<label>Red method<select id=m><option value=css>A: fast</option><option value=svg>B: exact</option></select></label>
<button id=c>Copy test report</button>`;
  const q = (id) => x.querySelector('#' + id), keep = () => { gm.setValue(LAB, JSON.stringify(lab)); core.extras(); };
  q('m').value = lab.method;
  q('m').onchange = () => { lab.method = q('m').value; keep(); };
  q('c').onclick = async () => {
    const r = core.report();
    const txt = [`site: ${location.origin}`, `engine: ${r.engine} (${r.why}) already dark: ${r.native}`, `mode: ${r.mode} red: ${settings.red} method: ${lab.method}`, `iOS: ${navigator.userAgent}`, `system dark: ${matchMedia('(prefers-color-scheme: dark)').matches}`, `pictures: ${['dim', 'logo', 'canvas', 'bg'].map((k) => k + ' ' + document.querySelectorAll(`[data-emb-${k}]`).length).join(', ')} text: ${settings.text}`, ...r.log].join('\n');
    try { await navigator.clipboard.writeText(txt); q('c').textContent = 'Copied'; } catch { prompt('Copy:', txt); }
    setTimeout(() => { q('c').textContent = 'Copy test report'; }, 1500);
  };
  // Open where there is room: above or below the button, or beside it.
  const arrange = () => {
    const d = dot.getBoundingClientRect(), side = lab.corner === 'left' ? 'left' : 'right', above = d.top - 21, below = innerHeight - d.bottom - 21;
    if (Math.max(above, below) < 560 && innerWidth >= 420) { box.style.cssText = `position:fixed;top:15px;bottom:15px;height:fit-content;margin:auto 0;max-height:calc(100% - 30px);${side}:${(side === 'left' ? d.right : innerWidth - d.left) + 8}px;transform-origin:${side}`; return; }
    const up = above >= 560 || above >= below;
    box.style.cssText = `${up ? 'bottom' : 'top'}:54px;${side}:0;max-height:${Math.max(above, below)}px;transform-origin:${up ? 'bottom' : 'top'} ${side}`;
  };
  addEventListener('resize', () => { if (box.classList.contains('open')) arrange(); });
  toggle = (o = !box.classList.contains('open')) => { if (o) arrange(); box.classList.toggle('open', o); if (o) refresh(); };
  root.append(box, dot, bar);
  const paint = mount(box, { title: 'Dark & red (test)', save, extra: x });
  show = (s, r) => { paint(s, r); dot.classList.toggle('idle', s.paused); };
  document.addEventListener('pointerdown', (e) => { if (!e.composedPath().includes(host)) toggle(false); }, true);
  // Drag the button out of the way; it snaps to the nearer edge and stays there on every website.
  const keepLab = () => gm.setValue(LAB, JSON.stringify(lab)).catch(() => {});
  let from = null, dragged = false;
  dot.onpointerdown = (e) => { if (e.button) return; dragged = false; from = { x: e.clientX, y: e.clientY, r: dot.getBoundingClientRect() }; dot.setPointerCapture(e.pointerId); };
  dot.onpointermove = (e) => {
    if (!from) return;
    const dx = e.clientX - from.x, dy = e.clientY - from.y;
    if (!dragged && Math.hypot(dx, dy) < 8) return;
    if (!dragged) { dragged = true; toggle(false); }
    host.style.transform = `translate(${Math.min(innerWidth - from.r.right + 44, Math.max(-from.r.left - 44, dx))}px,${Math.min(innerHeight - from.r.bottom, Math.max(-from.r.top, dy))}px)`;
  };
  dot.onpointerup = dot.onpointercancel = () => {
    if (!from) return;
    const from0 = from.r; from = null; if (!dragged) return;
    const a = dot.getBoundingClientRect(), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, out = Math.max(a.right - innerWidth, -a.left) > 10;
    lab.corner = a.left + a.width / 2 < innerWidth / 2 ? 'left' : 'right';
    lab.up = Math.min(1, Math.max(0, (innerHeight - 14 - a.bottom) / Math.max(1, innerHeight - 76)));
    if (out) {
      const end = () => { lab.hid = true; place(); keepLab(); };
      if (calm) { end(); return; }
      host.animate([{ transform: host.style.transform }, { transform: `translate(${(lab.corner === 'left' ? -a.right - 4 : innerWidth - a.left + 4) + (a.left - from0.left)}px,${a.top - from0.top}px)` }], { duration: 180, easing: 'ease-in' }).finished.then(end, end);
      return;
    }
    place(); keepLab();
    const b = dot.getBoundingClientRect();
    if (!calm) host.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px)` }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.9,.3,1)' });
  };
  dot.onclick = () => { if (dragged) { dragged = false; return; } toggle(); if (!lab.known) { lab.known = true; dot.classList.add('known'); gm.setValue(LAB, JSON.stringify(lab)).catch(() => {}); } };
  // The slim bar: a tap or a short pull towards the page brings the button back.
  const back = () => {
    if (!lab.hid) return;
    lab.hid = false; place(); keepLab();
    if (!matchMedia('(prefers-reduced-motion:reduce)').matches) host.animate([{ transform: `translateX(${lab.corner === 'left' ? -70 : 70}px)` }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.9,.3,1)' });
  };
  let pull = null;
  bar.onpointerdown = (e) => { pull = e.clientX; bar.setPointerCapture(e.pointerId); };
  bar.onpointermove = (e) => { if (pull === null) return; const d = (e.clientX - pull) * (lab.corner === 'left' ? 1 : -1); if (d > 14) { pull = null; back(); } else if (d > 0) host.style.transform = `translateX(${lab.corner === 'left' ? d : -d}px)`; };
  bar.onpointerup = bar.onpointercancel = () => { if (pull === null) return; pull = null; host.style.transform = ''; };
  bar.onclick = back;
  onTop(host);
  new MutationObserver(() => { if (!host.isConnected) onTop(host); }).observe(document.documentElement, { childList: true });
  refresh();
}
whenRoot(boot);
if (__TEST__) window.__core = () => ({ ...core.report(), settings }), window.__save = save;
