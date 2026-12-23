// Red layer. Three full-screen layers above everything else:
//   1. colour -> grey (keeps brightness, so blue text does not turn black)
//   2. a contrast boost, because pure red on black has little headroom
//   3. multiply with red: green and blue become exactly 0 at 100 %
// They are taller than the screen and ignore taps. Safari therefore does not
// use them to colour its toolbar (WebKit, LocalFrameView::fixedContainerEdges).
const BASE = 'all:initial;position:fixed;display:block;left:0;right:0;top:-15vh;bottom:-15vh;width:auto;height:auto;max-width:none;max-height:none;margin:0;border:0;padding:0;overflow:hidden;pointer-events:none;z-index:2147483647;';
import { Sheet } from './engines.js';
// Highlighted text would be red on red.
const marks = new Sheet('marks');
const MARKS = 'mark,mark *,::highlight(search){background-color:#2b2b2b!important;color:#fff!important}';
let layers = null, strips = null, current = null, watching = false, svg = null;

function make(css, ui = 'red') {
  const d = document.createElement('div');
  d.setAttribute('data-emb-ui', ui);
  d.setAttribute('aria-hidden', 'true');
  d.style.cssText = css;
  d.append(document.createElement('i'));
  return d;
}
function raise(list) {
  for (const d of list) {
    if (!d.isConnected) document.documentElement.append(d);
    if (typeof d.showPopover !== 'function') continue;
    d.popover = 'manual';
    try { if (d.matches(':popover-open')) d.hidePopover(); d.showPopover(); } catch { /* page is going away */ }
  }
}
export function raiseAll() { onRaise.forEach((f) => f()); if (layers) raise([...layers, ...(strips || [])]); }
export const onRaise = new Set();

const grey = (v) => `rgb(${v},${v},${v})`;
function paint({ amount, darkPage, softText, method, strip, pageColor }) {
  const r = amount / 100, rest = Math.round(255 * (1 - r));
  if (method === 'svg') { paintSvg(r, darkPage); return; }
  dropSvg();
  if (!layers) layers = [make(BASE), make(BASE), make(BASE)];
  const [a, b, c] = layers;
  a.style.cssText = `${BASE}background:#808080;mix-blend-mode:color;opacity:${r}`;
  // dark page: brighten text (v / (1-k)); light page: darken text (1 - (1-v)/k)
  b.style.cssText = darkPage
    ? `${BASE}background:${grey(Math.round((softText ? 30 : 85) * r))};mix-blend-mode:color-dodge`
    : `${BASE}background:${grey(Math.round(255 - 52 * r))};mix-blend-mode:color-burn`;
  c.style.cssText = `${BASE}background:rgb(255,${rest},${rest});mix-blend-mode:multiply`;
  if (strip) {
    const v = Math.round(0.299 * pageColor[0] + 0.587 * pageColor[1] + 0.114 * pageColor[2]);
    const mix = pageColor.slice(0, 3).map((x, i) => Math.round((x * (1 - r) + v * r) * (i ? 1 - r : 1)));
    strips ||= [make(''), make('')];
    strips.forEach((d, i) => { d.style.cssText = `${BASE}${i ? 'top:auto;bottom:0' : 'top:0;bottom:auto'};height:12px;opacity:.12;background:rgb(${mix})`; });
  } else if (strips) { strips.forEach((d) => d.remove()); strips = null; }
}

function paintSvg(r, dark) {
  layers?.forEach((d) => d.remove()); layers = null;
  if (!svg) {
    svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('data-emb-ui', 'red'); svg.setAttribute('width', 0); svg.setAttribute('height', 0);
    svg.style.cssText = 'position:absolute!important;width:0;height:0;pointer-events:none';
    const f = document.createElementNS(svg.namespaceURI, 'filter');
    f.id = 'emb-red'; f.setAttribute('color-interpolation-filters', 'sRGB');
    f.append(document.createElementNS(svg.namespaceURI, 'feColorMatrix')); svg.append(f);
  }
  const g = 1 + (dark ? 0.5 : 0.25) * r, o = dark ? 0 : 1 - g, L = [0.299, 0.587, 0.114];
  const row = (k, gain) => L.map((l, i) => ((l * r + (i === k ? 1 - r : 0)) * g * gain).toFixed(4)).join(' ') + ` 0 ${(o * gain).toFixed(4)}`;
  svg.querySelector('feColorMatrix').setAttribute('values', `${row(0, 1)} ${row(1, 1 - r)} ${row(2, 1 - r)} 0 0 0 1 0`);
  if (!svg.isConnected) document.documentElement.append(svg);
  document.documentElement.style.setProperty('filter', 'url(#emb-red)', 'important');
}
function dropSvg() { if (svg) { svg.remove(); svg = null; document.documentElement.style.removeProperty('filter'); } }

// Dialogs, menus and full-screen elements open above earlier layers: go back on top.
function watch() {
  if (watching) return; watching = true;
  let queued = false;
  const again = () => {
    if (!layers || queued) return;
    queued = true; queueMicrotask(() => { queued = false; raiseAll(); });
  };
  const foreign = (e) => !(e.target instanceof Element && e.target.closest('[data-emb-ui]'));
  document.addEventListener('beforetoggle', (e) => { if (foreign(e) && e.newState === 'open') setTimeout(again); }, true);
  document.addEventListener('toggle', (e) => { if (foreign(e) && e.newState === 'open') again(); }, true);
  document.addEventListener('fullscreenchange', again, true);
  new MutationObserver((ms) => {
    if (!layers) return;
    if (layers.some((d) => !d.isConnected)) return again();
    if (ms.some((m) => m.type === 'attributes' && m.target.tagName === 'DIALOG' && m.target.open)) again();
  }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['open'] });
}

export function setRed(o) {
  const next = JSON.stringify(o);
  if (next === current) return;
  const first = !layers;
  current = next;
  if (o.amount >= 60 && o.darkPage) marks.set(MARKS); else if (marks.active) marks.clear();
  if (!o.amount) {
    layers?.forEach((d) => d.remove()); strips?.forEach((d) => d.remove()); layers = strips = null; dropSvg();
    return;
  }
  const hadStrips = !!strips;
  paint(o);
  if (layers && (first || !!strips !== hadStrips)) raiseAll();
  watch();
}
