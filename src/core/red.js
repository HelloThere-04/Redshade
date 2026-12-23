// Red mode without anything on top of the page.
// The page itself gets a chain of CSS filters that turns grey into red. At 100 % the
// green and blue parts come out below zero, so they are cut off to exactly 0.
// (Blend layers over the page looked right in tests, but iPadOS paints them solid.)
import { Sheet, FLIP, FLIP_SOFT } from './engines.js';

const mul = (m, v) => m.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
const sepia = (s, v) => { const t = 1 - s, k = [[0.393, 0.769, 0.189], [0.349, 0.686, 0.168], [0.272, 0.534, 0.131]]; return mul(k.map((r, i) => r.map((x, j) => x * s + (i === j ? t : 0))), v); };
const hue = (d, v) => { const a = (d * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return mul([[0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928], [0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.14, 0.072 - c * 0.072 - s * 0.283], [0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072]], v); };
const saturate = (k, v) => mul([[0.213 + 0.787 * k, 0.715 - 0.715 * k, 0.072 - 0.072 * k], [0.213 - 0.213 * k, 0.715 + 0.285 * k, 0.072 - 0.072 * k], [0.213 - 0.213 * k, 0.715 - 0.715 * k, 0.072 + 0.928 * k]], v);

// amount 0..100 -> filter text. White becomes (255, 255-x, 255-x).
export function redFilter(amount, darkPage, softText) {
  const r = Math.min(1, amount / 100);
  if (r <= 0) return '';
  const warm = Math.min(1, r / 0.3), turn = -49 * warm, want = r >= 1 ? -0.05 : 1 - r;
  const white = hue(turn, sepia(warm, [1, 1, 1]));
  let lo = 1, hi = 40;
  for (let i = 0; i < 40; i++) { const k = (lo + hi) / 2, o = saturate(k, white); if (Math.max(o[1], o[2]) / o[0] > want) lo = k; else hi = k; }
  const k = hi, level = 1 / saturate(k, white)[0];
  const grey = r >= 1 ? 1 : 1 - (1 - r) / k;          // leftover colour must not turn neon
  // Pure red has little contrast: brighten text on dark pages, darken it on light ones.
  const a = 1 + 0.25 * r;
  const boost = darkPage ? `brightness(${(1 + (softText ? 0.13 : 0.5) * r).toFixed(3)})` : `brightness(${(a / (2 * a - 1)).toFixed(4)}) contrast(${(2 * a - 1).toFixed(4)})`;
  // The chain works in 8-bit steps; a last bit of contrast removes the rounding crumbs.
  const tidy = r > 0.5 ? ` contrast(${(1 + 0.2 * ((r - 0.5) * 2) ** 2).toFixed(3)})` : '';
  return `grayscale(${grey.toFixed(4)}) ${boost} brightness(${level.toFixed(4)}) sepia(${warm.toFixed(3)}) hue-rotate(${turn.toFixed(2)}deg) saturate(${k.toFixed(3)})${tidy}`;
}

const sheet = new Sheet('red'), marks = new Sheet('marks');
const MARKS = 'mark,mark *{background-color:#2b2b2b!important;color:#fff!important}';
let svg = null, strips = null, current = null;

// Method B, for comparison only: the same as one exact colour matrix.
function matrix(r, dark, softText) {
  if (!svg) {
    svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('data-emb-ui', 'red'); svg.setAttribute('width', 0); svg.setAttribute('height', 0);
    svg.style.cssText = 'position:absolute!important;width:0;height:0;pointer-events:none';
    const f = document.createElementNS(svg.namespaceURI, 'filter');
    f.id = 'emb-red'; f.setAttribute('color-interpolation-filters', 'sRGB');
    f.append(document.createElementNS(svg.namespaceURI, 'feColorMatrix')); svg.append(f);
  }
  const g = 1 + (dark ? (softText ? 0.13 : 0.5) : 0.25) * r, o = dark ? 0 : 1 - g, L = [0.299, 0.587, 0.114];
  const row = (k, gain) => L.map((l, i) => ((l * r + (i === k ? 1 - r : 0)) * g * gain).toFixed(4)).join(' ') + ` 0 ${(o * gain).toFixed(4)}`;
  svg.querySelector('feColorMatrix').setAttribute('values', `${row(0, 1)} ${row(1, 1 - r)} ${row(2, 1 - r)} 0 0 0 1 0`);
  if (!svg.isConnected) document.documentElement.append(svg);
  return 'url(#emb-red)';
}

// Optional: two faint lines at the edges that give Safari's toolbar the page's red tone.
function edges(on, r, color) {
  if (!on) { strips?.forEach((d) => d.remove()); strips = null; return; }
  const v = 0.299 * color[0] + 0.587 * color[1] + 0.114 * color[2];
  const mix = color.slice(0, 3).map((x, i) => Math.round((x * (1 - r) + v * r) * (i ? 1 - r : 1)));
  strips ||= ['top', 'bottom'].map(() => { const d = document.createElement('div'); d.setAttribute('data-emb-ui', 'red'); d.setAttribute('aria-hidden', 'true'); return d; });
  strips.forEach((d, i) => {
    d.style.cssText = `all:initial;position:fixed;display:block;left:0;right:0;${i ? 'bottom' : 'top'}:0;height:12px;opacity:.12;pointer-events:none;z-index:2147483645;background:rgb(${mix})`;
    if (!d.isConnected) document.documentElement.append(d);
  });
}

export function setRed(o) {
  const next = JSON.stringify(o);
  if (next === current) { sheet.keep(); return; }
  current = next;
  const r = o.amount / 100;
  if (o.amount >= 60 && o.darkPage) marks.set(MARKS); else if (marks.active) marks.clear();
  if (!o.amount) { sheet.clear(); svg?.remove(); edges(false); return; }
  const f = o.method === 'svg' ? matrix(r, o.darkPage, o.softText) : redFilter(o.amount, o.darkPage, o.softText);
  if (o.method !== 'svg') svg?.remove();
  const base = o.inverted ? (o.softText ? FLIP_SOFT : FLIP) + ' ' : '';
  // Dialogs, menus and full-screen elements are drawn outside the page's own filter.
  sheet.set(`@media screen{html:root{filter:${base}${f}!important}html:root :is(dialog:modal,[popover]:popover-open):not([data-emb-ui]){filter:${base}${f}!important}html:root :fullscreen{filter:${f}!important}}`);
  edges(o.strip, r, o.pageColor);
}
export const keepRed = () => sheet.keep();
