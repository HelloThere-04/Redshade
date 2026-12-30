// Background script. No analytics and no servers of ours. The only requests it makes
// re-read style sheets and pictures that the open page already uses.
import { clean, effective } from '../core/settings.js';
import { findFix } from '../core/sitefix.js';
import FIXES from 'virtual:fixes';

const api = globalThis.browser ?? globalThis.chrome;
const NATIVE = 'application.id';           // Safari always talks to our own app here
const GUARD = 'guard';
// Only Safari has an app to talk to. Firefox has no such function here.
const native = async (m) => api.runtime.sendNativeMessage?.(NATIVE, m).catch(() => null) ?? null;

async function settings() {
  const { settings: s } = await api.storage.local.get('settings');
  if (s) return clean(s);
  const back = await native({ type: 'restore' });      // e.g. after iOS cleared extension data
  const v = clean(back?.settings ? JSON.parse(back.settings) : null);
  await api.storage.local.set({ settings: v });
  return v;
}

// The dark first paint is a plain style sheet that Safari applies by itself, so it
// does not have to wait for any script. It is only registered where it is wanted.
async function registerGuard(s) {
  const old = await api.scripting.getRegisteredContentScripts({ ids: [GUARD] }).catch(() => []);
  const off = Object.entries(s.sites).filter(([, v]) => v === 'off').map(([h]) => h.replace(/:\d+$/, '')).filter((h) => /^[a-z0-9.-]+$/i.test(h));
  const on = Object.entries(s.sites).filter(([, v]) => v === 'on').map(([h]) => h.replace(/:\d+$/, '')).filter((h) => /^[a-z0-9.-]+$/i.test(h));
  const pat = (h) => (/^[\d.]+$|^[^.]+$/.test(h) ? [`*://${h}/*`] : [`*://${h}/*`, `*://www.${h}/*`]);
  const matches = s.on ? ['*://*/*'] : on.flatMap(pat);
  if (!matches.length) { if (old.length) await api.scripting.unregisterContentScripts({ ids: [GUARD] }); return; }
  const rule = { id: GUARD, matches, excludeMatches: s.on ? off.flatMap(pat) : [], css: [s.on && s.when === 'system' ? 'guard-system.css' : 'guard.css'], runAt: 'document_start', allFrames: true, persistAcrossSessions: true };
  if (old.length) await api.scripting.updateContentScripts([rule]); else await api.scripting.registerContentScripts([rule]);
}
const sync = async () => { const s = await settings(); await registerGuard(effective(s)).catch(() => {}); native({ type: 'backup', settings: JSON.stringify(s) }); };
api.runtime.onInstalled.addListener(sync);
api.runtime.onStartup?.addListener(sync);
api.storage.onChanged.addListener((c, area) => { if (area === 'local' && c.settings) sync(); });

const TYPES = { css: /^text\/css/i, image: /^image\//i };
async function read({ url, kind }) {
  const u = new URL(url);
  if (!/^https?:$/.test(u.protocol) || !TYPES[kind]) return null;
  const r = await fetch(u, { cache: 'force-cache', credentials: 'omit', referrerPolicy: 'no-referrer' });
  const type = r.headers.get('content-type') || '';
  if (!r.ok || !TYPES[kind].test(type)) return null;
  if (kind === 'css') return { type, text: await r.text() };
  const b = await r.blob();
  if (b.size > 3e6) return null;
  const bytes = new Uint8Array(await b.arrayBuffer()); let s = '';
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return { type, data: btoa(s) };
}

let pages = 0, timer = 0;
const handlers = {
  'emb:fix': (m) => findFix(FIXES, m.url),
  'emb:read': (m) => read(m).catch(() => null),
  // The address of the opened page, for frames that cannot see it themselves (Firefox).
  'emb:top': (m, sender) => sender.tab?.url || null,
  // A bare number for the app's "pages darkened" line. No addresses are kept.
  'emb:darkened': () => { pages++; clearTimeout(timer); timer = setTimeout(() => { native({ type: 'count', add: pages }); pages = 0; }, 1500); },
};
api.runtime.onMessage.addListener((m, sender, reply) => {
  const f = handlers[m?.type];
  if (!f || sender.id !== api.runtime.id) return false;    // the engine sends messages of its own
  Promise.resolve(f(m, sender)).then((v) => reply(v ?? null), () => reply(null));
  return true;
});
