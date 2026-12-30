import { clean } from '../core/settings.js';
import { mount, merge } from '../ui/panel.js';
const api = globalThis.browser ?? globalThis.chrome;
let s = clean(null), timer = 0, show;
async function report() {
  try { const [tab] = await api.tabs.query({ active: true, currentWindow: true }); return tab ? await api.tabs.sendMessage(tab.id, { type: 'emb:report' }, { frameId: 0 }) : null; } catch { return null; }
}
const refresh = async () => show(s, await report());
const store = () => api.storage.local.set({ settings: s });
function save(p, live) { s = clean(merge(s, p)); clearTimeout(timer); timer = setTimeout(async () => { await store(); if (!live) setTimeout(refresh, 250); }, live ? 40 : 0); if (!live) refresh(); }
show = mount(document.body, { title: api.runtime.getManifest().name, save, pdf: !api.runtime.getManifest().browser_specific_settings });   // extensions cannot reach Firefox's PDF viewer
api.storage.local.get('settings').then((r) => { s = clean(r.settings); refresh(); });
