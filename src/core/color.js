let ctx;
const cache = new Map();
// Any CSS colour -> [r,g,b,a]. Computed styles are nearly always rgb()/rgba().
export function parse(c) {
  if (!c) return [0, 0, 0, 0];
  let v = cache.get(c);
  if (v) return v;
  const m = /^rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:\s*[,/]\s*([\d.]+)(%)?)?\s*\)$/.exec(c);
  if (m) v = [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : m[5] ? m[4] / 100 : +m[4]];
  else if (c === 'transparent') v = [0, 0, 0, 0];
  else {
    ctx ||= new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true });
    ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = '#000'; ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data; v = [d[0], d[1], d[2], d[3] / 255];
  }
  if (cache.size > 4000) cache.clear();
  cache.set(c, v);
  return v;
}
const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
export const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
export const lightness = ([r, g, b]) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;
export const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
export const over = (t, b) => [0, 1, 2].map((i) => t[i] * t[3] + b[i] * (1 - t[3])).concat(1);
