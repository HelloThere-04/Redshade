// Settings shared by the extension, the userscript and the popup.
export const DEFAULTS = Object.freeze({
  paused: false,       // main switch: everything off, all choices below are kept
  on: true,            // dark mode for all websites
  when: 'always',      // 'always' | 'system' (follow iOS/macOS appearance)
  red: 0,              // 0..100
  text: 'normal',      // 'normal' | 'soft' | 'amber'  (less glaring text)
  dim: false,          // dim bright, mostly white images
  pdf: true,           // darken PDFs
  sites: {},           // host -> 'on' | 'off'   (missing = auto)
  engines: {},         // host -> {e:'filter', t:epochDays}   learned automatically
  pins: {},            // host -> 'dynamic' | 'filter'        chosen by hand
});

const REMEMBER_DAYS = 30;
export const today = () => Math.floor(Date.now() / 864e5);
const HOST = /^[a-z0-9.\-:[\]_]{1,255}$/i;

// Never trust stored data: a damaged or old value falls back to its default.
export function clean(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const red = Number(r.red);
  const out = {
    paused: r.paused === true,
    on: typeof r.on === 'boolean' ? r.on : DEFAULTS.on,
    when: r.when === 'system' ? 'system' : 'always',
    red: Number.isFinite(red) ? Math.min(100, Math.max(0, Math.round(red))) : 0,
    text: r.text === 'soft' || r.text === 'amber' ? r.text : 'normal',
    dim: r.dim === true,
    pdf: r.pdf !== false,
    sites: {}, engines: {}, pins: {},
  };
  for (const [h, v] of Object.entries(r.sites || {})) if (HOST.test(h) && (v === 'on' || v === 'off')) out.sites[h] = v;
  for (const [h, v] of Object.entries(r.pins || {})) if (HOST.test(h) && (v === 'dynamic' || v === 'filter')) out.pins[h] = v;
  for (const [h, v] of Object.entries(r.engines || {})) {
    if (HOST.test(h) && v && v.e === 'filter' && today() - v.t < REMEMBER_DAYS) out.engines[h] = { e: 'filter', t: v.t };
  }
  return out;
}

// What a page should do right now. While paused nothing applies, but nothing is forgotten.
export const effective = (s) => (s.paused ? { ...s, on: false, red: 0, text: 'normal', dim: false, sites: {}, pins: {} } : s);

export const normHost = (h) => String(h || '').toLowerCase().replace(/^www\./, '');

// A frame follows the page the person actually opened, not the ad or widget host.
export function pageHost(win = window) {
  try {
    if (win.top === win) return normHost(win.location.host);
    const a = win.location.ancestorOrigins;
    if (a && a.length) return normHost(new URL(a[a.length - 1]).host);
    return normHost(win.top.location.host);
  } catch { return normHost(win.location.host); }
}

export const siteMode = (s, host) => s.sites[host] || 'auto';
export function wantsDark(s, host, systemDark) {
  const m = siteMode(s, host);
  if (m === 'on') return true;
  if (m === 'off' || !s.on) return false;
  return s.when === 'always' || systemDark;
}
