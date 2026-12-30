import { redFilter } from '../core/redfilter.js';
import { wantsDark, effective } from '../core/settings.js';
// The control panel. Used by the extension popup and by the test userscript.
const T = {
  en: { allOn: 'All on', allOff: 'All off', kept: 'Your settings are kept', dark: 'Dark mode', system: 'System', site: 'This website', auto: 'Auto', on: 'On', off: 'Off', red: 'Red', text: 'Text', normal: 'Normal', soft: 'Soft', amber: 'Amber', stSoft: 'Already dark, text softened', dim: 'Dim bright pictures', dimSub: 'The brighter, the more', more: 'More', engine: 'Method on this website', dynamic: 'Colours', filter: 'Invert', pdf: 'Darken PDFs',
    stDark: 'Darkened', stFilter: 'Darkened by inverting', stNative: 'Already dark, left alone', stOwn: 'Dark theme of the website', stOff: 'Not changed', stChosen: 'Light, as you chose on this website', noPage: 'Open a website to change it', },
  de: { allOn: 'Alles an', allOff: 'Alles aus', kept: 'Deine Einstellungen bleiben gespeichert', dark: 'Dunkelmodus', system: 'System', site: 'Diese Website', auto: 'Auto', on: 'An', off: 'Aus', red: 'Rot', text: 'Text', normal: 'Normal', soft: 'Sanft', amber: 'Bernstein', stSoft: 'Schon dunkel, Text gedämpft', dim: 'Helle Bilder dimmen', dimSub: 'Je heller, desto stärker', more: 'Mehr', engine: 'Methode auf dieser Website', dynamic: 'Farben', filter: 'Umkehren', pdf: 'PDFs abdunkeln',
    stDark: 'Abgedunkelt', stFilter: 'Durch Umkehren abgedunkelt', stNative: 'Schon dunkel, unverändert', stOwn: 'Dunkles Design der Website', stOff: 'Nicht verändert', stChosen: 'Hell, wie du es auf der Website gewählt hast', noPage: 'Öffne eine Website, um sie anzupassen', },
};
const lang = /^de/i.test(navigator.language) ? 'de' : 'en';
export const t = (k) => T[lang][k] ?? k;

export const CSS = `
:host,.p{color-scheme:dark}
.p{box-sizing:border-box;width:100%;padding:8px 16px 4px;background:#000;color:#f1ebe8;font:400 16px/1.35 -apple-system,system-ui,sans-serif;-webkit-text-size-adjust:none;-webkit-user-select:none;user-select:none}
.p *{box-sizing:border-box}
.line b,.all b{font-weight:600;font-size:17px}.all{border-bottom:1px solid #2b2526;margin-bottom:4px}.all b{display:block}
.rest{transition:opacity .25s}
.lab{display:flex;justify-content:space-between;align-items:baseline;margin:16px 0 8px;font-size:14px;color:#aaa09c}
.lab output{color:#f1ebe8;font-variant-numeric:tabular-nums;font-size:15px}
.line{display:flex;align-items:center;gap:12px;min-height:50px}.line .n,.line b{flex:none;min-width:38px}.line .seg{flex:1;max-width:176px;margin-left:auto}.line .seg button{font-size:14px;padding:0}.line output{flex:none;min-width:46px;text-align:right;font-variant-numeric:tabular-nums;font-size:15px}.line .red{flex:1;min-width:0}
.seg{position:relative;display:grid;grid-auto-flow:column;grid-auto-columns:1fr;background:#1c1819;border-radius:12px;padding:3px}
.seg i{position:absolute;top:3px;bottom:3px;left:3px;border-radius:9px;background:#4a3f40;transition:transform .32s cubic-bezier(.3,1.2,.4,1),background .3s}
.seg button{position:relative;min-height:38px;border:0;background:none;color:#cfc6c2;font:inherit;font-size:15px;border-radius:9px;padding:0 4px;transition:color .25s}
.seg button[aria-checked=true]{color:#fff;font-weight:600}
button:focus-visible,input:focus-visible,summary:focus-visible{outline:2px solid #ff8d7a;outline-offset:2px}
.sw{appearance:none;-webkit-appearance:none;flex:none;margin:0;width:51px;height:31px;border-radius:16px;background:#3a3334;position:relative;transition:background .28s}
.sw::after{content:"";position:absolute;top:2px;left:2px;width:27px;height:27px;border-radius:50%;background:#fff;transition:transform .3s cubic-bezier(.3,1.2,.4,1)}
.sw:checked{background:#c8402c}.sw:checked::after{transform:translateX(20px)}
.row{display:flex;align-items:center;gap:12px;min-height:52px}
.row span{flex:1}.row small:not([hidden]){display:block;color:#aaa09c;font-size:13px}
.red{appearance:none;-webkit-appearance:none;display:block;width:100%;height:44px;margin:0;background:none;touch-action:pan-y}
.red::-webkit-slider-runnable-track{height:14px;border-radius:7px;background:linear-gradient(90deg,#efe6e1,#ff9a80 35%,#ff3b20 70%,#f00)}
.red::-webkit-slider-thumb{-webkit-appearance:none;width:30px;height:30px;margin-top:-8px;border-radius:50%;background:#fff;border:0;box-shadow:0 1px 5px #0009}
/* Firefox. Kept apart: an unknown name in a rule would switch off the whole rule. */
.red::-moz-range-track{height:14px;border-radius:7px;background:linear-gradient(90deg,#efe6e1,#ff9a80 35%,#ff3b20 70%,#f00)}
.red::-moz-range-thumb{width:30px;height:30px;border-radius:50%;background:#fff;border:0;box-shadow:0 1px 5px #0009}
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
export function mount(root, { title, save, extra, pdf: hasPdf = true }) {
  let s = null, r = null;
  const status = h('small', { className: 'status' }); status.setAttribute('aria-live', 'polite');
  // Pauses everything; the choices below stay as they are and come back with it.
  const all = h('input', { type: 'checkbox', className: 'sw' }); all.setAttribute('role', 'switch'); all.setAttribute('aria-label', t('allOn'));
  const allName = h('b'), kept = h('small', { textContent: t('kept') }); all.onchange = () => save({ paused: !all.checked });
  // One switch for all websites, one for this website.
  const main = seg(t('dark'), [['off', t('off')], ['on', t('on')], ['system', t('system')]], (v) => save(v === 'off' ? { on: false } : { on: true, when: v === 'system' ? 'system' : 'always' }));
  const systemDark = () => matchMedia('(prefers-color-scheme: dark)').matches;
  const site = h('input', { type: 'checkbox', className: 'sw' }); site.setAttribute('role', 'switch'); site.setAttribute('aria-label', t('site'));
  // Only store an exception when it differs from the general setting.
  site.onchange = () => { const usual = wantsDark({ ...s, sites: {} }, r.host, systemDark()); save({ sites: { [r.host]: site.checked === usual ? null : site.checked ? 'on' : 'off' } }); };
  const text = seg(t('text'), [['normal', t('normal')], ['soft', t('soft')], ['amber', t('amber')]], (v) => save({ text: v }));
  const out = h('output', { textContent: '0 %' });
  const red = h('input', { type: 'range', min: 0, max: 100, step: 1, className: 'red' }); red.setAttribute('aria-label', t('red'));
  let raf = 0; red.oninput = () => { out.textContent = red.value + ' %'; cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { p.style.filter = redFilter(+red.value, true) || 'none'; save({ red: +red.value }, true); }); };
  red.onchange = () => save({ red: +red.value });
  const dim = h('input', { type: 'checkbox', className: 'sw' }); dim.setAttribute('role', 'switch'); dim.setAttribute('aria-label', t('dim')); dim.onchange = () => save({ dim: dim.checked });
  const pdf = h('input', { type: 'checkbox', className: 'sw' }); pdf.setAttribute('role', 'switch'); pdf.setAttribute('aria-label', t('pdf')); pdf.onchange = () => save({ pdf: pdf.checked });
  const eng = seg(t('engine'), [['auto', t('auto')], ['dynamic', t('dynamic')], ['filter', t('filter')]], (v) => save({ pins: { [r.host]: v === 'auto' ? null : v }, engines: { [r.host]: null } }));
  const siteBox = h('div', { className: 'row' }, h('span', {}, t('site'), status), site), engBox = h('div', {}, h('div', { className: 'lab' }, h('span', { textContent: t('engine') })), eng.el);
  // Small by default: dark mode, this website and red. Everything else is one tap away.
  const more = h('details', {}, h('summary', { textContent: t('more') }),
    h('div', { className: 'lab' }, h('span', { textContent: t('text') })), text.el,
    h('div', { className: 'row' }, h('span', {}, t('dim'), h('small', { textContent: t('dimSub') })), dim),
    ...(hasPdf ? [h('div', { className: 'row' }, h('span', { textContent: t('pdf') }), pdf)] : []), engBox);
  if (extra) more.append(extra);
  const rest = h('div', { className: 'rest' }, h('div', { className: 'line' }, h('b', { textContent: t('dark') }), main.el), siteBox,
    h('div', { className: 'line' }, h('span', { className: 'n', textContent: t('red') }), red, out), more);
  const p = h('div', { className: 'p' }, h('div', { className: 'row all' }, h('span', {}, allName, kept), all), rest);
  p.setAttribute('role', 'group'); p.setAttribute('aria-label', title);
  addCss(root, CSS);
  root.append(p);
  return (settings, report) => {
    s = settings; r = report; p.style.filter = redFilter(effective(s).red, true) || 'none';
    all.checked = !s.paused; allName.textContent = t(s.paused ? 'allOff' : 'allOn'); kept.hidden = !s.paused;
    rest.classList.toggle('dead', s.paused); rest.inert = s.paused;
    main.set(!s.on ? 'off' : s.when === 'system' ? 'system' : 'on');
    if (document.activeElement !== red && root.activeElement !== red) red.value = s.red; out.textContent = red.value + ' %';
    text.set(s.text); dim.checked = s.dim; pdf.checked = s.pdf;
    siteBox.classList.toggle('dead', !r); engBox.classList.toggle('dead', !r);
    if (!r) { site.checked = false; status.textContent = t('noPage'); return; }
    site.checked = wantsDark(s, r.host, systemDark()); eng.set(s.pins[r.host] || 'auto');
    status.textContent = r.engine === 'filter' ? t('stFilter') : r.engine && r.native && !s.pins[r.host] ? t('stSoft') : r.engine ? t('stDark') : r.native ? t(r.why === 'own theme' ? 'stOwn' : 'stNative') : r.why === 'you chose light' ? t('stChosen') : t('stOff');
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
