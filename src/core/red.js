// Red mode without anything on top of the page.
// The page itself gets a chain of CSS filters that turns grey into red. At 100 % the
// green and blue parts come out below zero, so they are cut off to exactly 0.
// (Blend layers over the page looked right in tests, but iPadOS paints them solid.)
import { Sheet, flipFor, isFirefox } from './engines.js';
import { redFilter, tone } from './redfilter.js';

const sheet = new Sheet('red'), marks = new Sheet('marks'), bar = new Sheet('bar');
const MARKS = 'mark,mark *{background-color:#2b2b2b!important;color:#fff!important}';
// Our own elements live in the browser's top layer, outside the page's filters.
export function onTop(d) {
  if (!d.isConnected) document.documentElement.append(d);
  if (typeof d.showPopover !== 'function') return;
  d.popover = 'manual';
  try { if (!d.matches(':popover-open')) d.showPopover(); } catch { /* page is going away */ }
}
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

// Safari colours its toolbar from the page's real background, which stays light when the
// page is only inverted or filtered. Two faint lines at the edges tell it the visible colour
// (WebKit accepts fixed elements over 10px high with an opacity of at least 0.1).
function edges(on, amount, color) {
  if (!on) { strips?.forEach((d) => d.remove()); strips = null; return; }
  strips ||= ['top', 'bottom'].map(() => { const d = document.createElement('div'); d.setAttribute('data-emb-ui', 'red'); d.setAttribute('aria-hidden', 'true'); return d; });
  strips.forEach((d, i) => {
    d.style.cssText = `all:initial;position:fixed;display:block;left:0;right:0;${i ? 'bottom' : 'top'}:0;height:12px;opacity:.12;pointer-events:none;z-index:2147483645;margin:0;border:0;padding:0;background:${tone(color, amount)}`;
    onTop(d);
  });
}

export function setRed(o) {
  const next = JSON.stringify(o);
  if (next === current) { keepRed(); return; }
  current = next;
  const r = o.amount / 100;
  if (o.amount >= 60 && o.darkPage) marks.set(MARKS); else if (marks.active) marks.clear();
  edges(o.strip && !isFirefox, o.amount, o.pageColor);
  // Firefox on a computer draws the page's scroll bar outside the page's filters. Boxes inside the page keep theirs.
  if (isFirefox) { if (o.strip) bar.set(`html:root{scrollbar-color:${tone([128, 122, 118], o.amount)} ${tone(o.pageColor, o.amount)}!important}:where(body){scrollbar-color:auto}`); else if (bar.active) bar.clear(); }
  if (!o.amount) { sheet.clear(); svg?.remove(); return; }
  const f = o.method === 'svg' ? matrix(r, o.darkPage, o.softText) : redFilter(o.amount, o.darkPage, o.softText);
  if (o.method !== 'svg') svg?.remove();
  const base = o.inverted ? flipFor(o.softText) + ' ' : '';
  // Dialogs, menus and full-screen elements are drawn outside the page's own filter.
  sheet.set(`@media screen{html:root{filter:${base}${f}!important}html:root :is(dialog:modal,[popover]:popover-open):not([data-emb-ui]){filter:${base}${f}!important}html:root :fullscreen{filter:${f}!important}html:root [data-emb-ui=panel]{--emb-ink:${tone([241, 235, 232], o.amount)};--emb-line:${tone([58, 50, 51], o.amount)};--emb-key:${tone([200, 64, 44], o.amount)};--emb-on:${o.amount > 60 ? '#000' : '#fff'};--emb-sun:${tone([239, 230, 225], o.amount)};--emb-bar:${tone([140, 131, 127], o.amount)}}}`);
}
export const keepRed = () => { sheet.keep(); bar.keep(); };
