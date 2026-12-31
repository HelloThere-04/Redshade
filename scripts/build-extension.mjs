import fs from 'node:fs'; import path from 'node:path';
import { GUARD_CSS_TEXT, COVER_FIRST } from '../src/core/guard.js';
// Two builds from the same source: dist/extension for Safari, dist/firefox for Firefox on computers and Android.
export default async function (a) { await make(a, 'dist/extension', false); await make(a, 'dist/firefox', true); }
async function make({ build, common, virtual, quiet, fixes, cfg, pkg, NOTICE }, out, firefox) {
  fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out + '/icons', { recursive: true });
  const o = { ...common, ...(firefox && { target: ['firefox140'] }), define: { ...common.define, __TEST__: 'false' }, minify: true, banner: { js: `/*\n${NOTICE}\n*/` } };
  await build({ ...o, entryPoints: ['src/extension/content.js'], outfile: out + '/content.js', plugins: [quiet] });
  await build({ ...o, entryPoints: ['src/extension/background.js'], outfile: out + '/background.js', plugins: [virtual(fixes)] });
  await build({ ...o, entryPoints: ['src/extension/popup.js'], outfile: out + '/popup.js', banner: {} });
  const early = 'html:not([data-emb-js])', guard = GUARD_CSS_TEXT(early) + COVER_FIRST(early);
  fs.writeFileSync(out + '/guard.css', guard); fs.writeFileSync(out + '/guard-system.css', `@media (prefers-color-scheme:dark){${guard}}`);
  fs.writeFileSync(out + '/popup.html', '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><style>html,body{margin:0;background:#000;min-width:320px}</style></head><body><script src="popup.js"></script></body></html>');
  fs.writeFileSync(out + '/LICENSE-DarkReader.txt', NOTICE);
  const icons = {}; for (const s of [48, 96, 128, 256, 512]) { const f = `assets/icon-${s}.png`; if (fs.existsSync(f)) { fs.copyFileSync(f, `${out}/icons/icon-${s}.png`); icons[s] = `icons/icon-${s}.png`; } }
  const tool = {}; for (const s of [19, 38, 72]) if (fs.existsSync(`assets/tool-${s}.png`)) { fs.copyFileSync(`assets/tool-${s}.png`, `${out}/icons/tool-${s}.png`); tool[s] = `icons/tool-${s}.png`; }
  const msg = (o2) => JSON.stringify(Object.fromEntries(Object.entries(o2).map(([k, v]) => [k, { message: v }])), null, 1);
  const loc = { en: 'Dark mode for every website, plus a pure red mode for the night. No tracking.', de: 'Dunkelmodus für jede Website und ein reiner Rotmodus für die Nacht. Kein Tracking.' };
  for (const [l, d] of Object.entries(loc)) { fs.mkdirSync(`${out}/_locales/${l}`, { recursive: true }); fs.writeFileSync(`${out}/_locales/${l}/messages.json`, msg({ name: cfg.name, description: d })); }
  fs.writeFileSync(out + '/manifest.json', JSON.stringify({
    manifest_version: 3, default_locale: 'en', name: '__MSG_name__', description: '__MSG_description__', version: pkg.version, icons,
    background: { scripts: ['background.js'], ...(!firefox && { persistent: false }) },
    action: { default_popup: 'popup.html', default_icon: tool },
    content_scripts: [{ matches: ['*://*/*'], js: ['content.js'], run_at: 'document_start', all_frames: true, match_about_blank: true }],
    permissions: ['storage', 'scripting', ...(firefox ? [] : ['nativeMessaging']), 'activeTab'], host_permissions: ['*://*/*'],
    // 140 and 142 are the first versions with Firefox's own notice about data collection.
    ...(firefox && { browser_specific_settings: { gecko: { id: cfg.firefoxId, strict_min_version: '140.0', data_collection_permissions: { required: ['none'] } }, gecko_android: { strict_min_version: '142.0' } } }),
  }, null, 2));
  let kb = 0; for (const f of fs.readdirSync(out, { recursive: true })) { const st = fs.statSync(path.join(out, String(f))); if (st.isFile()) kb += st.size / 1024; }
  console.log(firefox ? 'firefox' : 'extension', kb.toFixed(0) + ' KB, content script', (fs.statSync(out + '/content.js').size / 1024).toFixed(0) + ' KB');
}
