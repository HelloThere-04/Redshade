// Looks at what is really on the page: used to recognise sites that are already
// dark, and to check that the result of an engine is readable.
import { parse, lightness, contrast, over } from './color.js';

const MEDIA = new Set(['IMG', 'VIDEO', 'CANVAS', 'IFRAME', 'OBJECT', 'EMBED', 'PICTURE', 'IMAGE']);
const OURS = '[data-emb-ui]';
const hasUrl = (s) => s.backgroundImage !== 'none' && /url\(|gradient\(/.test(s.backgroundImage);
const parentOf = (e) => e.parentElement || (e.getRootNode() instanceof ShadowRoot ? e.getRootNode().host : null);

export function canvasColor() {
  for (const e of [document.documentElement, document.body]) {
    if (!e) continue;
    const s = getComputedStyle(e);
    const c = parse(s.backgroundColor);
    if (c[3] > 0.5) return over(c, [255, 255, 255, 1]);
  }
  const cs = getComputedStyle(document.documentElement).colorScheme || '';
  const dark = /dark/.test(cs) && (!/light/.test(cs) || matchMedia('(prefers-color-scheme: dark)').matches);
  return dark ? [28, 28, 30, 1] : [255, 255, 255, 1];
}

// The site itself paints the page light (not just the browser's default white).
export const saysLight = () => [document.documentElement, document.body].some((e) => { const c = e && parse(getComputedStyle(e).backgroundColor); return c && c[3] > 0.9 && lightness(c) > 0.6; });
export const pageIsDark = () => lightness(canvasColor()) < 0.4;

// Colour behind an element, or null when a picture decides it.
export function backdrop(el, base) {
  const stack = [];
  let solid = null;
  for (let e = el; e; e = parentOf(e)) {
    if (MEDIA.has(e.tagName?.toUpperCase())) return null;
    const s = getComputedStyle(e);
    const c = parse(s.backgroundColor);
    if (hasUrl(s) && !(e === document.body || e === document.documentElement)) return null;
    if (c[3] >= 0.99) { solid = c; break; }
    if (c[3] > 0.02) stack.push(c);
  }
  let out = solid || base;
  while (stack.length) out = over(stack.pop(), out);
  return out;
}

export function sampleGrid(cols = 4, rows = 7) {
  const base = canvasColor();
  let light = 0, dark = 0, media = 0;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const el = document.elementFromPoint((x + 0.5) * innerWidth / cols, (y + 0.5) * innerHeight / rows);
    if (el && el.closest?.(OURS)) continue;
    const c = el ? backdrop(el, base) : base;
    if (!c) media++; else if (lightness(c) > 0.5) light++; else dark++;
  }
  const known = light + dark;
  return { light, dark, media, known, base, lightShare: known ? light / known : lightness(base) > 0.5 ? 1 : 0 };
}

// Share of the page covered by large light blocks, also below the fold.
export function lightArea() {
  const W = innerWidth, doc = document.documentElement;
  const total = Math.max(1, W * Math.max(doc.scrollHeight, innerHeight));
  let light = 0, seen = 0;
  const q = document.body ? [[document.body, 0]] : [];
  while (q.length && seen < 700) {
    const [el, depth] = q.shift();
    for (const ch of el.children) {
      if (++seen > 700) break;
      if (MEDIA.has(ch.tagName) || ch.matches?.(OURS)) continue;
      const r = ch.getBoundingClientRect();
      if (r.width < W * 0.5 || r.height < 60) continue;
      const s = getComputedStyle(ch);
      if (s.visibility === 'hidden' || s.opacity === '0') continue;
      const c = parse(s.backgroundColor);
      if (c[3] > 0.8 && lightness(c) > 0.6) { light += Math.min(r.width, W) * r.height; continue; }
      if (depth < 12) q.push([ch, depth + 1]);
    }
  }
  return light / total;
}

export function looksDark() {
  const g = sampleGrid();
  if (lightness(g.base) > 0.5) {
    // White page colour. Only dark if solid dark panels hide all of it, now and further down.
    if (g.known < 8 || g.light > 0) return false;
    const b = document.body && parse(getComputedStyle(document.body).backgroundColor);
    const wrap = [...(document.body?.children || [])].find((e) => {
      const r = e.getBoundingClientRect();
      return r.width >= innerWidth * 0.95 && r.height >= document.documentElement.scrollHeight * 0.9;
    });
    const inner = wrap && [wrap, ...wrap.children].some((e) => {
      const c = parse(getComputedStyle(e).backgroundColor), r = e.getBoundingClientRect();
      return c[3] > 0.9 && lightness(c) < 0.4 && r.height >= document.documentElement.scrollHeight * 0.85;
    });
    if (!inner || (b && b[3] > 0.5 && lightness(b) > 0.5)) return false;
  }
  return g.lightShare <= 0.15 && lightArea() < 0.15;
}

// Visible text with its contrast. `limit` keeps this to a few milliseconds.
export function sampleText(limit = 120) {
  const out = [];
  if (!document.body) return out;
  const base = canvasColor();
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n, seen = 0;
  const range = document.createRange();
  while ((n = w.nextNode()) && out.length < limit && seen < 4000) {
    seen++;
    if (n.data.trim().length < 2) continue;
    const el = n.parentElement;
    if (!el || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|TITLE)$/.test(el.tagName) || el.closest(OURS)) continue;
    range.selectNodeContents(n);
    const r = range.getBoundingClientRect();
    if (r.width < 4 || r.height < 6 || r.bottom < 0 || r.right < 0 || r.left > innerWidth || r.top > innerHeight * 2) continue;
    const s = getComputedStyle(el);
    if (s.visibility !== 'visible' || +s.opacity < 0.3) continue;
    const fill = parse(s.webkitTextFillColor || s.color);
    if (fill[3] < 0.2) continue;
    if (r.top >= 0 && r.bottom <= innerHeight) {
      const hit = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), r.top + r.height / 2);
      if (hit && hit !== el && !el.contains(hit) && !hit.contains(el)) continue; // covered
    }
    const bg = backdrop(el, base);
    if (!bg) continue;
    out.push({ el, ratio: contrast(over(fill, bg), bg) });
  }
  return out;
}
