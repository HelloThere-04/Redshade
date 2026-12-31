import * as DR from 'darkreader';

import { parse, lightness } from './color.js';
import { BG, FG, TEXT, GUARD_CSS_TEXT } from './guard.js';
export const GUARD_CSS = GUARD_CSS_TEXT('html');

// Dark Reader hides its own sheets from the page. Keep the original accessor.
const native = Object.getOwnPropertyDescriptor(Document.prototype, 'adoptedStyleSheets')
  || Object.getOwnPropertyDescriptor(Object.getPrototypeOf(Document.prototype), 'adoptedStyleSheets');
const live = () => (native ? native.get.call(document) : document.adoptedStyleSheets);
// Firefox keeps extension scripts and the page apart: the page's list takes only sheets that
// were made in the page's own world, and it is changed in place instead of being replaced.
export const isFirefox = typeof XPCNativeWrapper === 'function';
const pageWorld = isFirefox ? window.wrappedJSObject : null;
const list = () => (pageWorld ? live().wrappedJSObject ?? live() : live());
const adopted = () => [...list()];
const newSheet = () => new (pageWorld || window).CSSStyleSheet();
const adopt = (s) => { if (pageWorld) list().push(s); else { const l = [...adopted(), s]; if (native) native.set.call(document, l); else document.adoptedStyleSheets = l; } };
const drop = (s) => {
  if (pageWorld) { const l = list(), i = l.indexOf(s); if (i >= 0) l.splice(i, 1); return; }
  const l = adopted().filter((x) => x !== s); if (native) native.set.call(document, l); else document.adoptedStyleSheets = l;
};

// In Firefox the engine takes our sheets for the page's own and recolours them. Its own mark keeps it away.
const MINE = '#__darkreader__emb', mark = isFirefox ? MINE + '{}' : '';

// A style that also works on sites whose security policy blocks <style> elements.
const ours = new Set();
export class Sheet {
  constructor(name) { this.name = name; ours.add(this); }
  set(css) {
    if (!this.s) {
      try { this.s = newSheet(); } catch { this.s = null; }
    }
    if (this.s) {
      this.s.replaceSync(mark + css);
      if (!adopted().includes(this.s)) adopt(this.s);
      this.s.disabled = false;
    } else {
      this.el ||= Object.assign(document.createElement('style'), { className: 'emb-' + this.name });
      this.el.textContent = css;
      if (!this.el.isConnected) (document.head || document.documentElement).append(this.el);
    }
    this.active = true;
  }
  keep() { if (this.active && this.s && !adopted().includes(this.s)) adopt(this.s); }
  toggle(on) { if (this.s) this.s.disabled = !on; else if (this.el?.sheet) this.el.sheet.disabled = !on; }
  clear() {
    if (this.s) drop(this.s);
    this.el?.remove(); this.active = false;
  }
}

export const guard = new Sheet('guard'), cover = new Sheet('cover');

const soft = new Sheet('soft');
const TITLES = 'h1,h2,h3,[role=heading]';
function softText(kind, titles) {
  if (kind === 'normal') { soft.clear(); return; }
  soft.set(`html{--emb-soft:.68}mark,mark *{background-color:#3a3416!important;color:${TEXT[kind].fg}!important}${titles ? `:is(${TITLES}),:is(${TITLES}) :not(img,video,svg,svg *,button,button *){color:${TEXT[kind].title}!important;-webkit-text-fill-color:currentcolor!important}` : ''}`);
}

/* ---------- 1. Dark Reader's dynamic engine ---------- */
let fetcher = null;
let open = 0, lastDone = 0;
const counted = (f) => async (u) => { open++; try { return await f(u); } finally { open--; lastDone = performance.now(); } };
export function setFetch(f) { fetcher = counted(f); DR.setFetchMethod(fetcher); }
// Still reading style sheets from other servers: too early to judge the result.
export const busy = () => open > 0 || (lastDone > 0 && performance.now() - lastDone < 1200);
export const dynamic = {
  name: 'dynamic',
  start(fix, { text = 'normal' } = {}) {
    if (!fetcher) DR.setFetchMethod((u) => fetch(u));
    // Red and dimming are already there. The engine would take them for the page's own sheets
    // and recolour them, so they step aside until it has started. Nothing is painted in between.
    const mine = [...ours].filter((x) => x.active && x.s && adopted().includes(x.s));
    mine.forEach((x) => drop(x.s));
    DR.enable({ brightness: 100, contrast: 100, sepia: 0, darkSchemeBackgroundColor: BG, darkSchemeTextColor: TEXT[text].fg }, fix);
    softText(text, true);
    mine.forEach((x) => x.keep());
  },
  stop() {
    soft.clear();
    if (DR.isEnabled()) DR.disable();
    for (const a of ['data-darkreader-mode', 'data-darkreader-scheme', 'data-darkreader-proxy-injected']) document.documentElement.removeAttribute(a);
  },
};

/* ---------- 2. Fallback: invert the page, turn pictures back ---------- */
export const FLIP = 'invert(1) hue-rotate(180deg)', FLIP_SOFT = FLIP + ' brightness(.72)';
// The whole page gets the tone here, because single text colours can not be told apart.
export const flipFor = (text) => (!text || text === 'normal' ? FLIP : text === 'amber' ? FLIP + ' brightness(.55) sepia(.8) hue-rotate(-8deg) saturate(2)' : FLIP_SOFT);
const sheet = new Sheet('filter');
const PICTURES = 'img,video,canvas,iframe,embed,object,svg image,[data-emb-bg],[style*="background-image: url"],[style*="background:url"],[style*="background: url"],[style*="background-image:url"]';
export const FILTER_CSS = `@media screen{
html{${window.top === window ? 'background-color:#fff!important;min-height:100%;' : ''}color-scheme:light!important;filter:${FLIP}!important}
:is(${PICTURES}){filter:${FLIP}!important}
:is([data-emb-bg],[style*="background-image: url"],[style*="background:url"],[style*="background: url"],[style*="background-image:url"]) :is(${PICTURES}){filter:none!important}
:is(img,picture)[data-emb-logo]{filter:none!important}
canvas[data-emb-canvas]{filter:none!important}
:is(dialog:modal,[popover]:popover-open):not([data-emb-ui]){filter:${FLIP}!important}
:fullscreen,:fullscreen *{filter:none!important}
[data-emb-ui]{filter:none!important}
}`;
// Some sites put a picture on a layer behind the page. Once the root has a colour of its own,
// the body's colour would cover that picture, so a light body colour is taken away.
const flat = new Sheet('flat'); let covered = null;
function uncover() {
  if (window.top !== window || !document.body || document.readyState === 'loading') return;
  const c = parse(getComputedStyle(document.body).backgroundColor);
  covered = c[3] > 0.9 && lightness(c) > 0.7;
  if (covered) flat.set('body{background-color:transparent!important}');
}
export const filter = {
  name: 'filter',
  start({ text = 'normal' } = {}) {
    sheet.set(text === 'normal' ? FILTER_CSS : FILTER_CSS.replace(`filter:${FLIP}!important}`, `filter:${flipFor(text)}!important}`)); document.documentElement.setAttribute('data-emb-filter', ''); uncover(); },
  stop() { sheet.clear(); flat.clear(); covered = null; document.documentElement.removeAttribute('data-emb-filter'); },
  keep() { sheet.keep(); if (covered) flat.keep(); else if (covered === null && document.documentElement.hasAttribute('data-emb-filter')) uncover(); },
};

// Strict sites (Content-Security-Policy) only accept style elements that carry the
// page's own one-time code. Reuse it for our colour styles. Scripts never get it.
let nonce = '';
const make = document.createElement;
document.createElement = function (tag, ...rest) {
  const e = make.call(this, tag, ...rest);
  if (nonce && String(tag).toLowerCase() === 'style') e.nonce = nonce;
  return e;
};
export function stylesAllowed() {
  const works = () => {
    const s = document.createElement('style');
    s.textContent = 'x-emb{color:red}';
    (document.head || document.documentElement).append(s);
    const ok = !!s.sheet && s.sheet.cssRules.length === 1;
    s.remove();
    return ok;
  };
  if (works()) return true;
  const codes = new Set([...document.querySelectorAll('style[nonce],link[nonce],script[nonce]')].map((e) => e.nonce).filter(Boolean));
  for (const c of [...codes].slice(0, 3)) { nonce = c; if (works()) return true; }
  nonce = '';
  return false;
}

// Look at the page as the site made it, without painting in between.
const still = new Sheet('still');
export function withoutTheme(fn) {
  const off = [];
  for (const e of document.querySelectorAll('style.darkreader')) if (e.sheet && !e.sheet.disabled) { e.sheet.disabled = true; off.push(e.sheet); }
  const mine = [];
  for (const s of adopted()) {
    let t = ''; try { t = s.cssRules[0]?.selectorText || ''; } catch { /* foreign */ }
    if (t.startsWith('#__darkreader') && !t.startsWith(MINE) && !s.disabled) { s.disabled = true; mine.push(s); }
  }
  const g = guard.active, f = sheet.active;
  if (g) guard.toggle(false);
  if (f) sheet.toggle(false);
  still.set('*,*::before,*::after{transition:none!important}');
  try { return fn(); } finally {
    off.forEach((s) => { s.disabled = false; }); mine.forEach((s) => { s.disabled = false; });
    if (g) guard.toggle(true);
    if (f) sheet.toggle(true);
    void document.documentElement.offsetWidth;
    still.clear();
  }
}
