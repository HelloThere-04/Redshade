// The filter chain that turns grey into red, shared by the page and our own menu.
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

// One plain colour as it looks in red mode.
export function tone(c, amount) {
  const r = Math.min(1, amount / 100), v = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
  return `rgb(${c.slice(0, 3).map((x, i) => Math.round((x * (1 - r) + v * r) * (i ? 1 - r : 1)))})`;
}
