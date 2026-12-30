import { api, ask } from './api.js';
import { start, whenRoot } from '../core/controller.js';
import { clean, today, normHost } from '../core/settings.js';
import { merge } from '../ui/panel.js';

const load = async () => clean((await api.storage.local.get('settings')).settings);
const patch = async (p) => { const s = await load(); await api.storage.local.set({ settings: clean(merge(s, p)) }); };
let core = null, counted = false;

// A frame from another server follows the page around it. Safari says which one that is, Firefox may not.
async function outerHost() {
  if (window.top === window || location.ancestorOrigins) return null;
  try { void window.top.location.host; return null; } catch { /* another server */ }
  try { return normHost(new URL(await ask({ type: 'emb:top' })).host); } catch { return null; }
}
const begin = (host) => {
  document.documentElement.setAttribute('data-emb-js', '');   // the script takes over from guard.css
  core = start({
    host,
    load,
    getFix: (url) => ask({ type: 'emb:fix', url }),
    fetch: async (url) => {
      if (new URL(url, location.href).origin === location.origin) return fetch(url);
      const css = await ask({ type: 'emb:read', url, kind: 'css' });
      if (css) return new Response(css.text, { headers: { 'content-type': css.type } });
      const img = await ask({ type: 'emb:read', url, kind: 'image' });
      if (!img) return fetch(url);
      return new Response(Uint8Array.from(atob(img.data), (c) => c.charCodeAt(0)), { headers: { 'content-type': img.type } });
    },
    loadImage: async (url) => { const r = await ask({ type: 'emb:read', url, kind: 'image' }); return r && new Blob([Uint8Array.from(atob(r.data), (c) => c.charCodeAt(0))], { type: r.type }); },
    setSite: (host, v) => patch({ sites: { [host]: v } }),
    remember: (host, e) => patch({ engines: { [host]: { e: e.e, t: today() } } }),
    onState: (r) => { if (!counted && r.engine && window.top === window) { counted = true; ask({ type: 'emb:darkened' })?.catch(() => {}); } },
  });
  api.storage.onChanged.addListener((c, area) => { if (area === 'local' && c.settings) core?.update(c.settings.newValue); });
  if (window.top === window) api.runtime.onMessage.addListener((m, _s, reply) => { if (m?.type === 'emb:report') { reply(core?.report() ?? null); } return false; });
};
whenRoot(() => { if (window.top === window) begin(null); else outerHost().then(begin); });
