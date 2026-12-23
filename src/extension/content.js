import { api, ask } from './api.js';
import { start, whenRoot } from '../core/controller.js';
import { clean, today } from '../core/settings.js';
import { merge } from '../ui/panel.js';

const load = async () => clean((await api.storage.local.get('settings')).settings);
const patch = async (p) => { const s = await load(); await api.storage.local.set({ settings: clean(merge(s, p)) }); };
let core = null, counted = false;

whenRoot(() => {
  document.documentElement.setAttribute('data-emb-js', '');   // the script takes over from guard.css
  core = start({
    load,
    getFix: (url) => ask({ type: 'emb:fix', url }),
    fetch: async (url) => {
      if (new URL(url, location.href).origin === location.origin) return fetch(url);
      const css = await ask({ type: 'emb:read', url, kind: 'css' });
      if (css) return new Response(css.text, { headers: { 'content-type': css.type } });
      const img = await ask({ type: 'emb:read', url, kind: 'image' });
      if (!img) throw new Error('not readable');
      return new Response(Uint8Array.from(atob(img.data), (c) => c.charCodeAt(0)), { headers: { 'content-type': img.type } });
    },
    loadImage: async (url) => { const r = await ask({ type: 'emb:read', url, kind: 'image' }); return r && new Blob([Uint8Array.from(atob(r.data), (c) => c.charCodeAt(0))], { type: r.type }); },
    setSite: (host, v) => patch({ sites: { [host]: v } }),
    remember: (host, e) => patch({ engines: { [host]: { e: e.e, t: today() } } }),
    onState: (r) => { if (!counted && r.engine && window.top === window) { counted = true; ask({ type: 'emb:darkened' })?.catch(() => {}); } },
  });
  api.storage.onChanged.addListener((c, area) => { if (area === 'local' && c.settings) core?.update(c.settings.newValue); });
  if (window.top === window) api.runtime.onMessage.addListener((m, _s, reply) => { if (m?.type === 'emb:report') { reply(core?.report() ?? null); } return false; });
});
