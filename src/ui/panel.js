import { redFilter } from '../core/redfilter.js';
// The control panel. Used by the extension popup and by the test userscript.
const T = {
  en: { dark: 'Dark mode', always: 'Always', system: 'Like system', site: 'This site', auto: 'Auto', on: 'On', off: 'Off', red: 'Red', text: 'Text', normal: 'Normal', soft: 'Soft', amber: 'Amber', stSoft: 'Already dark, text softened', dim: 'Dim bright pictures', dimSub: 'The brighter, the more', more: 'More', engine: 'Method here', dynamic: 'Colours', filter: 'Invert', pdf: 'Darken PDFs',
    stDark: 'Darkened', stFilter: 'Darkened by inverting', stNative: 'Already dark, left alone', stOwn: 'Dark theme of the website', stOff: 'Not changed', stChosen: 'Light, as you chose on this website', noPage: 'Open a website to change it',
    'worked better here before': 'inverting worked better here', 'site blocks normal styles': 'this site blocks normal styles', 'text was unreadable': 'text was unreadable', 'large parts stayed white': 'large parts stayed white', 'page was too slow': 'page was too slow', 'chosen by you': 'chosen by you', 'PDF': 'PDF' },
  de: { dark: 'Dunkelmodus', always: 'Immer', system: 'Wie System', site: 'Diese Seite', auto: 'Auto', on: 'An', off: 'Aus', red: 'Rot', text: 'Text', normal: 'Normal', soft: 'Sanft', amber: 'Bernstein', stSoft: 'Schon dunkel, Text gedämpft', dim: 'Helle Bilder dimmen', dimSub: 'Je heller, desto stärker', more: 'Mehr', engine: 'Methode hier', dynamic: 'Farben', filter: 'Umkehren', pdf: 'PDFs abdunkeln',
    stDark: 'Abgedunkelt', stFilter: 'Durch Umkehren abgedunkelt', stNative: 'Schon dunkel, unverändert', stOwn: 'Dunkles Design der Website', stOff: 'Nicht verändert', stChosen: 'Hell, wie du es auf der Website gewählt hast', noPage: 'Öffne eine Website, um sie anzupassen',
    'worked better here before': 'Umkehren klappte hier besser', 'site blocks normal styles': 'Seite blockiert normale Stile', 'text was unreadable': 'Text war unlesbar', 'large parts stayed white': 'grosse Teile blieben weiss', 'page was too slow': 'Seite war zu langsam', 'chosen by you': 'von dir gewählt', 'PDF': 'PDF' },
};
const lang = /^de/i.test(navigator.language) ? 'de' : 'en';
export const t = (k) => T[lang][k] ?? k;

export const CSS = `
:host,.p{color-scheme:dark}
.p{box-sizing:border-box;width:100%;padding:8px 16px 4px;background:#000;color:#f1ebe8;font:400 16px/1.35 -apple-system,system-ui,sans-serif;-webkit-text-size-adjust:none;-webkit-user-select:none;user-select:none}
.p *{box-sizing:border-box}
.head{display:flex;align-items:center;gap:12px;min-height:44px}
.head b{font-weight:600;font-size:17px;flex:1}
.status{color:#aaa09c;font-size:14px;margin:0 0 4px;overflow-wrap:anywhere}
.status strong{color:#f1ebe8;font-weight:500}
.lab{display:flex;justify-content:space-between;align-items:baseline;margin:16px 0 8px;font-size:14px;color:#aaa09c}
.lab output{color:#f1ebe8;font-variant-numeric:tabular-nums;font-size:15px}
.line{display:flex;align-items:center;gap:12px;min-height:50px}.line .n{flex:none;min-width:38px}.line .seg{flex:1;max-width:172px;margin-left:auto}.line output{flex:none;min-width:46px;text-align:right;font-variant-numeric:tabular-nums;font-size:15px}.line .red{flex:1;min-width:0}
.seg{position:relative;display:grid;grid-auto-flow:column;grid-auto-columns:1fr;background:#1c1819;border-radius:12px;padding:3px}
.seg i{position:absolute;top:3px;bottom:3px;left:3px;border-radius:9px;background:#4a3f40;transition:transform .32s cubic-bezier(.3,1.2,.4,1),background .3s}
.seg button{position:relative;min-height:38px;border:0;background:none;color:#cfc6c2;font:inherit;font-size:15px;border-radius:9px;padding:0 4px;transition:color .25s}
.seg button[aria-checked=true]{color:#fff;font-weight:600}
button:focus-visible,input:focus-visible,summary:focus-visible{outline:2px solid #ff8d7a;outline-offset:2px}
.sw{appearance:none;-webkit-appearance:none;flex:none;margin:0;width:51px;height:31px;border-radius:16px;background:#3a3334;position:relative;transition:background .28s}
.sw::after{content:"";position:absolute;top:2px;left:2px;width:27px;height:27px;border-radius:50%;background:#fff;transition:transform .3s cubic-bezier(.3,1.2,.4,1)}
.sw:checked{background:#c8402c}.sw:checked::after{transform:translateX(20px)}
.row{display:flex;align-items:center;gap:12px;min-height:52px}
.row span{flex:1}.row small{display:block;color:#aaa09c;font-size:13px}
.red{appearance:none;-webkit-appearance:none;display:block;width:100%;height:44px;margin:0;background:none;touch-action:pan-y}
.red::-webkit-slider-runnable-track{height:14px;border-radius:7px;background:linear-gradient(90deg,#efe6e1,#ff9a80 35%,#ff3b20 70%,#f00)}
.red::-webkit-slider-thumb{-webkit-appearance:none;width:30px;height:30px;margin-top:-8px;border-radius:50%;background:#fff;border:0;box-shadow:0 1px 5px #0009}
details{margin-top:4px;border-top:1px solid #2b2526}
summary{min-height:44px;display:flex;align-items:center;color:#cfc6c2;font-size:15px;list-style:none}
summary::-webkit-details-marker{display:none}summary::after{content:"";width:8px;height:8px;border:solid #aaa09c;border-width:0 2px 2px 0;margin-left:auto;margin-right:6px;transform:rotate(45deg);transition:transform .25s}
details[open] summary::after{transform:rotate(225deg)}
.dead{opacity:.45;pointer-events:none}
@media (prefers-reduced-motion:reduce){.p *{transition:none!important}}`;

const h = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

// Constructed sheets also work where a site forbids <style> elements.
export function addCss(node, css) {
  const r = node.getRootNode(), s = new CSSStyleSheet(); s.replaceSync(css); r.adoptedStyleSheets = [...r.adoptedStyleSheets, s];
}

function seg(label, options, onPick) {
  const pill = h('i'); pill.style.width = `calc((100% - 6px)/${options.length})`;
  const el = h('div', { className: 'seg' }, pill); el.setAttribute('role', 'radiogroup'); el.setAttribute('aria-label', label);
  const bs = options.map(([v, text]) => { const b = h('button', { type: 'button', textContent: text }); b.setAttribute('role', 'radio'); b.onclick = () => { set(v); onPick(v); }; el.append(b); return b; });
  const set = (v) => options.forEach(([o], i) => { const on = o === v; bs[i].setAttribute('aria-checked', on); if (on) pill.style.transform = `translateX(${i * 100}%)`; });
  return { el, set };
}

// save(patch) stores a change; patch values may be functions of the current settings.
export function mount(root, { title, save, extra }) {
  let s = null, r = null;
  const status = h('p', { className: 'status' }); status.setAttribute('aria-live', 'polite');
  const main = h('input', { type: 'checkbox', className: 'sw' }); main.setAttribute('aria-label', t('dark')); main.setAttribute('role', 'switch');
  main.onchange = () => save({ on: main.checked });
  const when = seg(t('dark'), [['always', t('always')], ['system', t('system')]], (v) => save({ when: v }));
  const site = seg(t('site'), [['auto', t('auto')], ['on', t('on')], ['off', t('off')]], (v) => save({ sites: { [r.host]: v === 'auto' ? null : v } }));
  const text = seg(t('text'), [['normal', t('normal')], ['soft', t('soft')], ['amber', t('amber')]], (v) => save({ text: v }));
  const out = h('output', { textContent: '0 %' });
  const red = h('input', { type: 'range', min: 0, max: 100, step: 1, className: 'red' }); red.setAttribute('aria-label', t('red'));
  let raf = 0; red.oninput = () => { out.textContent = red.value + ' %'; cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { p.style.filter = redFilter(+red.value, true) || 'none'; save({ red: +red.value }, true); }); };
  red.onchange = () => save({ red: +red.value });
  const dim = h('input', { type: 'checkbox', className: 'sw' }); dim.setAttribute('role', 'switch'); dim.setAttribute('aria-label', t('dim')); dim.onchange = () => save({ dim: dim.checked });
  const pdf = h('input', { type: 'checkbox', className: 'sw' }); pdf.setAttribute('role', 'switch'); pdf.setAttribute('aria-label', t('pdf')); pdf.onchange = () => save({ pdf: pdf.checked });
  const eng = seg(t('engine'), [['auto', t('auto')], ['dynamic', t('dynamic')], ['filter', t('filter')]], (v) => save({ pins: { [r.host]: v === 'auto' ? null : v }, engines: { [r.host]: null } }));
  const siteBox = h('div', { className: 'line' }, h('span', { className: 'n', textContent: t('site') }), site.el), engBox = h('div', {}, h('div', { className: 'lab' }, h('span', { textContent: t('engine') })), eng.el);
  // Small by default: dark mode, this site and red. Everything else is one tap away.
  const more = h('details', {}, h('summary', { textContent: t('more') }), status,
    h('div', { className: 'lab' }, h('span', { textContent: t('text') })), text.el,
    h('div', { className: 'row' }, h('span', {}, t('dim'), h('small', { textContent: t('dimSub') })), dim),
    h('div', { className: 'lab' }, h('span', { textContent: t('dark') })), when.el,
    h('div', { className: 'row' }, h('span', { textContent: t('pdf') }), pdf), engBox);
  if (extra) more.append(extra);
  const p = h('div', { className: 'p' }, h('div', { className: 'head' }, h('b', { textContent: t('dark') }), main), siteBox,
    h('div', { className: 'line' }, h('span', { className: 'n', textContent: t('red') }), red, out), more);
  p.setAttribute('role', 'group'); p.setAttribute('aria-label', title);
  addCss(root, CSS);
  root.append(p);
  return (settings, report) => {
    s = settings; r = report; p.style.filter = redFilter(s.red, true) || 'none';
    main.checked = s.on; when.set(s.when); when.el.classList.toggle('dead', !s.on);
    if (document.activeElement !== red && root.activeElement !== red) red.value = s.red; out.textContent = red.value + ' %';
    text.set(s.text); dim.checked = s.dim; pdf.checked = s.pdf;
    siteBox.classList.toggle('dead', !r); engBox.classList.toggle('dead', !r);
    status.replaceChildren();
    if (!r) { status.textContent = t('noPage'); return; }
    site.set(s.sites[r.host] || 'auto'); eng.set(s.pins[r.host] || 'auto');
    const what = r.engine && r.native ? t('stSoft') : r.engine === 'filter' ? t('stFilter') : r.engine ? t('stDark') : r.native ? t(r.why === 'own theme' ? 'stOwn' : 'stNative') : r.why === 'you chose light' ? t('stChosen') : t('stOff');
    status.append(r.host ? r.host + ': ' : '', what); if (r.engine === 'filter' && T[lang][r.why]) status.append(': ' + t(r.why));
  };
}

// Merge a patch into settings; null removes a site entry.
export function merge(s, patch) {
  const n = { ...s, ...patch };
  for (const k of ['sites', 'pins', 'engines']) if (patch[k]) {
    n[k] = { ...s[k] };
    for (const [h2, v] of Object.entries(patch[k])) if (v === null) delete n[k][h2]; else n[k][h2] = v;
  }
  return n;
}
