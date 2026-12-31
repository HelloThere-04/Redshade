// Pictures stay as they are. Two exceptions:
//  - dark transparent logos would vanish on a dark page, so they are flipped
//  - white drawing areas (PDF viewers, editors) that fill the screen are inverted
//  - optional: bright pictures are dimmed, each only as much as it needs
import { Sheet } from './engines.js';
import { parse, lightness } from './color.js';
import { backdrop, canvasColor as pageColor } from './measure.js';
const sheet = new Sheet('images');
// On an inverted page a picture is turned back by its own filter, so dimming must keep that part.
const DIM = [4, 5, 6, 7, 8, 9].map((n) => `img[data-emb-dim="${n}"]{--emb-dim:.${n}}`).join('');
const CSS = DIM + 'img[data-emb-dim]{filter:brightness(var(--emb-dim))!important}html[data-emb-filter] img[data-emb-dim]{filter:brightness(var(--emb-dim)) invert(1) hue-rotate(180deg)!important}html[data-emb-filter] :is([style*="background"][style*="url("],[data-emb-bg]) img[data-emb-dim]{filter:brightness(var(--emb-dim))!important}html:not([data-emb-filter]) :is(img,svg)[data-emb-logo],html:not([data-emb-filter]) canvas[data-emb-canvas]{filter:invert(1) hue-rotate(180deg) brightness(var(--emb-soft,1))!important}';
const N = 32, seen = new WeakMap(), results = new Map();
let judging = 0;
export const imagesBusy = () => judging > 0;
let io = null, mo = null, opts = { dim: false, logos: false, canvas: false }, load = null, canvasTimer = 0;

// Glare 0..255 (average, but the brightest third counts double) -> tenths of brightness
// to keep. 0: dark enough already.
const level = (mean) => { const n = Math.round(Math.max(4, 1050 / mean)); return n > 9 ? 0 : n; };

const top = (l) => { l.sort((a, b) => b - a); const n = Math.max(1, Math.floor(l.length / 3)); let t = 0; for (let i = 0; i < n; i++) t += l[i]; return t / n; };

export function classify(d) {
  const lights = []; let clear = 0, sum = 0, solid = 0, dark = 0, white = 0, grey = 0;
  const n = d.length / 4;
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3];
    if (a < 40) { clear++; continue; }
    const r = d[i], g = d[i + 1], b = d[i + 2];
    solid++;
    const L = (0.299 * r + 0.587 * g + 0.114 * b), sat = Math.max(r, g, b) - Math.min(r, g, b);
    sum += L; lights.push(L);
    if (L < 90) dark++;
    if (sat < 40) grey++;
    if (Math.min(r, g, b) >= 244) white++;
  }
  return {
    logo: clear / n > 0.15 && solid / n > 0.01 && dark / solid > 0.75 && grey / solid > 0.6,
    bright: clear / n < 0.1 && white / n > 0.45,
    dim: clear / n > 0.5 ? 0 : level((sum / solid + top(lights)) / 2),
  };
}

async function pixels(img) {
  const c = new OffscreenCanvas(N, N).getContext('2d', { willReadFrequently: true });
  try { c.drawImage(img, 0, 0, N, N); return c.getImageData(0, 0, N, N).data; } catch { /* other origin */ }
  if (!load) return null;
  const c2 = new OffscreenCanvas(N, N).getContext('2d', { willReadFrequently: true });
  const blob = await load(img.currentSrc || img.src);
  if (!blob) return null;
  const url = URL.createObjectURL(blob);
  try {
    const i = new Image(); i.src = url; await i.decode();
    c2.drawImage(i, 0, 0, N, N); return c2.getImageData(0, 0, N, N).data;
  } finally { URL.revokeObjectURL(url); }
}

// Canvases are painted late and repainted often, so look a few times and after scrolling.
function checkCanvases() {
  for (const c of document.querySelectorAll('canvas')) {
    const r = c.getBoundingClientRect();
    if (r.width < innerWidth * 0.6 || r.height < 250 || r.bottom < -200 || r.top > innerHeight * 2) continue;
    try {
      const x = new OffscreenCanvas(N, N).getContext('2d', { willReadFrequently: true });
      x.drawImage(c, 0, 0, N, N);
      const k = classify(x.getImageData(0, 0, N, N).data);
      c.toggleAttribute('data-emb-canvas', k.bright);
    } catch { /* protected drawing */ }
  }
}
// Logos drawn directly in the page with a fixed black colour.
function checkSvgs() {
  if (!opts.logos) return;
  let n = 0;
  for (const s of document.querySelectorAll('svg')) {
    if (n > 60) break;
    const r = s.getBoundingClientRect();
    if (r.width < 14 || r.height < 14 || r.width > 420 || r.height > 140 || r.bottom < 0 || r.top > innerHeight * 1.5) continue;
    if (s.hasAttribute('data-darkreader-inline-invert') || s.hasAttribute('data-emb-logo') || s.closest('[data-emb-ui]') || s.parentElement?.closest('svg')) continue;
    n++;
    const inks = [...s.querySelectorAll('path,rect,circle,polygon,ellipse,text')].slice(0, 12).flatMap((e) => { const c = getComputedStyle(e); return [c.fill, c.stroke].filter((x) => x && x !== 'none' && !x.startsWith('url')).map(parse).filter((x) => x[3] > 0.3); });
    if (!inks.length || !inks.every((c) => lightness(c) < 0.25)) continue;
    const bg = backdrop(s.parentElement, pageColor());
    if (bg && lightness(bg) < 0.3) s.setAttribute('data-emb-logo', '');
  }
}
// Inverted pages only: pictures set as a background in the site's style sheet.
function checkBackgrounds() {
  if (!document.documentElement.hasAttribute('data-emb-filter')) return;
  const t0 = performance.now();
  for (const e of document.querySelectorAll('div,a,span,figure,section,li,i,button')) {
    if (performance.now() - t0 > 25) break;
    if (looked.has(e)) continue;
    const r = e.getBoundingClientRect();
    if (r.bottom < -200 || r.top > innerHeight * 2 || r.width < 60 || r.height < 40) continue;
    looked.add(e);
    if (!e.style.backgroundImage && getComputedStyle(e).backgroundImage.includes('url(') && !e.textContent.trim()) e.setAttribute('data-emb-bg', '');
  }
}
let looked = new WeakSet();
const laterCanvas = () => { if (!canvasTimer) canvasTimer = setTimeout(() => { canvasTimer = 0; if (opts.canvas) { checkCanvases(); checkSvgs(); checkBackgrounds(); } }, 400); };

const logoSized = (r, src) => r.height <= 140 && r.width <= 420 && /\.(svg|png|webp|gif)([?#]|$)|^data:image\/(svg|png|webp)|^blob:/i.test(src);
async function check(img) {
  const src = img.currentSrc || img.src;
  if (!src || seen.get(img) === src || !img.complete) return;
  if (!img.naturalWidth) { img.removeAttribute('data-emb-dim'); return; }   // broken: its text stays readable
  const r = img.getBoundingClientRect();
  if (r.width < 12 || r.height < 12) return;
  const maybeLogo = opts.logos && logoSized(r, src), maybeDim = opts.dim && r.width >= 40 && r.height >= 40;
  if (!maybeLogo && !maybeDim) { img.removeAttribute('data-emb-dim'); return; }
  seen.set(img, src);
  let k = results.get(src);
  if (!k) {
    judging++;
    try { const d = await Promise.race([pixels(img), new Promise((r) => setTimeout(r, 4000, null))]); k = d ? classify(d) : { dim: 7 }; } catch { k = { dim: 7 }; }   // not readable: a little
    judging--;
    if (results.size > 500) results.clear();
    results.set(src, k);
  }
  img.toggleAttribute('data-emb-logo', !!(k.logo && opts.logos && maybeLogo));
  if (k.dim && maybeDim) img.setAttribute('data-emb-dim', k.dim); else img.removeAttribute('data-emb-dim');
}

// A picture can only be judged once it is loaded, and by then it is on the screen. So it starts
// at the darkest level, or at its own one if that is known, and check() sets the right one.
function hold(img) {
  if (!opts.dim) return;
  const k = results.get(img.srcset ? img.currentSrc : img.src);
  if (!k) img.setAttribute('data-emb-dim', 4); else if (k.dim) img.setAttribute('data-emb-dim', k.dim);
}
const meet = (img) => { if (!img.hasAttribute('data-emb-dim')) hold(img); io.observe(img); };
function add(root) {
  if (root.nodeName === 'IMG') meet(root);
  root.querySelectorAll?.('img').forEach(meet);
}
export function setImages(o, loader) {
  load = loader;
  const changed = o.dim !== opts.dim || o.logos !== opts.logos;
  if (o.canvas && !opts.canvas) { sheet.set(CSS); [0, 1000, 2500, 5000].forEach((t) => setTimeout(laterCanvas, t)); addEventListener('scroll', laterCanvas, { passive: true, capture: true }); }
  if (!o.canvas && opts.canvas) { removeEventListener('scroll', laterCanvas, { capture: true }); document.querySelectorAll('[data-emb-canvas]').forEach((e) => e.removeAttribute('data-emb-canvas')); }
  opts = o;
  if (!o.dim && !o.logos) { stopImages(); if (!o.canvas) sheet.clear(); return; }
  sheet.set(CSS);
  if (changed) { stopWatching(); document.querySelectorAll('img').forEach((e) => { if (!o.dim) e.removeAttribute('data-emb-dim'); e.removeAttribute('data-emb-logo'); seen.delete(e); }); }
  if (io) return;
  io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { if (e.target.complete) check(e.target); } }, { rootMargin: '300px' });
  mo = new MutationObserver((ms) => { for (const m of ms) { if (m.type === 'attributes') { if (m.target.nodeName !== 'IMG') continue; seen.delete(m.target); hold(m.target); check(m.target); } else m.addedNodes.forEach((n) => n.nodeType === 1 && add(n)); } });
  mo.observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'srcset'] });
  for (const n of ['load', 'error']) document.addEventListener(n, onLoad, true);
  add(document);
}
const onLoad = (e) => { if (e.target?.nodeName === 'IMG') check(e.target); };
function stopWatching() { io?.disconnect(); mo?.disconnect(); io = mo = null; for (const n of ['load', 'error']) document.removeEventListener(n, onLoad, true); }
function stopImages() {
  stopWatching();
  document.querySelectorAll('[data-emb-dim],[data-emb-logo]').forEach((e) => { e.removeAttribute('data-emb-dim'); e.removeAttribute('data-emb-logo'); seen.delete(e); });
}
export const keepImages = () => sheet.keep();
