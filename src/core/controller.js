import { clean, effective, DEFAULTS, pageHost, siteMode, wantsDark, today } from './settings.js';
import { COVER_CSS, COVER_MS } from './guard.js';
import { guard, cover, GUARD_CSS, dynamic, filter, busy, stylesAllowed, withoutTheme, setFetch } from './engines.js';
import { looksDark, pageIsDark, saysLight, sampleGrid, sampleText, lightArea } from './measure.js';
import { setRed, keepRed } from './red.js';
import { ownTheme } from './sitetheme.js';
import { setImages, keepImages, imagesBusy } from './images.js';

const HINT = '__emb';
const readHint = () => { try { return JSON.parse(sessionStorage.getItem(HINT)) || {}; } catch { return {}; } };
const writeHint = (h) => { try { sessionStorage.setItem(HINT, JSON.stringify(h)); } catch { /* storage blocked */ } };

// The script can start before <html> exists.
export function whenRoot(fn) {
  if (document.documentElement) return fn();
  const mo = new MutationObserver(() => { if (document.documentElement) { mo.disconnect(); fn(); } });
  mo.observe(document, { childList: true });
}

export function start(platform) {
  const top = window.top === window, host = platform.host || pageHost();
  const sys = matchMedia('(prefers-color-scheme: dark)');
  const t0 = performance.now();
  const st = { engine: null, native: false, why: 'starting', settings: clean(DEFAULTS), fix: null, fixLoaded: false, checks: 0, spent: 0, sig: '', log: [] };
  const note = (m) => { if (__TEST__) console.log('note ' + m); st.log.push(`${Math.round(performance.now() - t0)}ms ${m}`); if (st.log.length > 40) st.log.shift(); };
  const isPdf = document.contentType === 'application/pdf';
  const doc = document.documentElement;
  if (!doc || (document.contentType && !/html|xml|pdf|text\/plain|image\/svg/.test(document.contentType))) return null;
  if (/svg/.test(document.contentType)) return null;
  if (platform.fetch) setFetch(platform.fetch);

  const OURS = '[data-emb-ui]';
  const fixArg = () => { const f = st.fix || {}; return { invert: [], ignoreImageAnalysis: [], ignoreCSSUrl: [], disableStyleSheetsProxy: false, disableCustomElementRegistryProxy: false, ...f, css: (f.css || '') + (top ? ' html{background-color:#000!important}body{background-color:transparent!important}' : ''), ignoreInlineStyle: [...(f.ignoreInlineStyle || []), OURS] }; };
  const own = ownTheme(host);
  const wants = () => wantsDark(st.settings, host, sys.matches) && !(isPdf && !st.settings.pdf);

  function run(name, why) {
    if (st.engine !== name) {
      note(`${st.engine || 'none'} -> ${name || 'none'} (${why})`);
      if (st.engine === 'dynamic') dynamic.stop();
      if (st.engine === 'filter') filter.stop();
    }
    st.engine = name; st.why = why;
    const c0 = performance.now();
    // Remove our first paint sheet first, or the engine copies it into its theme.
    if (name === 'dynamic') { if (document.head) guard.clear(); dynamic.start(fixArg(), { text: st.settings.text }); guard.clear(); }
    else { guard.clear(); if (name === 'filter') filter.start({ text: st.settings.text }); }
    const c = performance.now() - c0; if (c > 40) note(`starting took ${Math.round(c)}ms`);
    extras();
  }

  function pageColor() {
    const g = sampleGrid(1, 1).base;
    return st.engine === 'filter' ? [255 - g[0], 255 - g[1], 255 - g[2]] : g;
  }
  function extras() {
    if (!document.documentElement) return;
    const dark = !!st.engine || st.native, inverted = st.engine === 'filter', strip = inverted || st.settings.red > 0;
    if (top) setRed({ amount: st.settings.red, darkPage: dark, softText: dark && st.settings.text !== 'normal' && st.settings.text, inverted, method: platform.redMethod?.() || 'css', strip, pageColor: strip ? pageColor() : [0, 0, 0] });
    if (!isPdf) setImages({ dim: st.settings.dim, logos: !!st.engine, canvas: !!st.engine }, platform.loadImage);
    platform.onState?.(report());
    if (top) writeHint({ e: st.engine, n: st.native, w: wants(), tap: readHint().tap });
  }

  // Red and dimming do not depend on the engine, so they do not wait for the first look.
  function early() {
    if (top) setRed({ amount: st.settings.red, darkPage: true, softText: false, inverted: false, method: platform.redMethod?.() || 'css', strip: st.settings.red > 0, pageColor: [0, 0, 0] });
    if (st.settings.dim) setImages({ dim: true, logos: false, canvas: false }, platform.loadImage);
  }

  function choose() {
    const pin = st.settings.pins[host];
    if (pin) return [pin, 'chosen by you'];
    if (isPdf) return ['filter', 'PDF'];
    if (st.settings.engines[host]) return ['filter', 'worked better here before'];
    if (tooHeavy()) return ['filter', 'page was too slow'];
    if (!stylesAllowed()) return ['filter', 'site blocks normal styles'];
    return ['dynamic', 'standard'];
  }

  function apply(reason) {
    if (!wants()) { own.off(); st.native = false; run(null, reason === 'boot' ? 'off' : reason); return; }
    if (st.settings.pins[host] || st.noOwn) own.off(); else if (own.on()) st.native = true;
    if ((siteMode(st.settings, host) === 'auto' || own.active()) && st.native && !st.settings.pins[host]) {
      // Dark sites stay as they are, unless softer text was asked for: then only the main
      // engine may help, because inverting would turn them light.
      if (st.settings.text !== 'normal' && !st.noSoft && !isPdf && !tooHeavy() && stylesAllowed()) run('dynamic', 'softer text');
      else run(null, own.active() ? 'own theme' : 'site is already dark');
      return;
    }
    if (!st.looked && !isPdf && !st.engine) { guard.set(GUARD_CSS); st.waiting = true; early(); return; }
    const [e, why] = choose();
    run(e, why);
  }
  // First look, once the page has its styles. Ends the waiting phase.
  function firstLook(when) {
    if (st.looked) return;
    st.looked = true; st.waiting = false;
    if (own.active()) { st.sig = signature(); apply('first look'); return; }
    if (wants() && document.body && siteMode(st.settings, host) === 'auto' && !isPdf) {
      const c0 = performance.now(); let light = false;
      st.native = withoutTheme(() => { light = saysLight() || (sampleGrid().lightShare > 0.6 && document.body.textContent.length > 5000); return looksDark(); });
      st.solid = !st.native && light;
      st.sig = signature(); note(`first look (${when}): already dark ${st.native}, ${Math.round(performance.now() - c0)}ms`);
    }
    if (st.wasDark && !st.native && st.looked && Date.now() - (hint.tap || 0) < 10000 && keepLight()) return;
    apply('first look');
  }

  /* --- is the site already dark? --- */
  // Showing the page without the theme for a moment means laying it out twice, so:
  // only look again when styles or the page frame changed, and stay within a time budget.
  function signature() {
    const d = document.documentElement, b = document.body;
    let styles = 0; for (const e of document.querySelectorAll('style:not(.darkreader),link[rel~=stylesheet]')) if (e.sheet) styles++;
    if (st.solid) styles = 0;   // full light page seen: only a theme switch can change that
    const theme = /dark|light|theme|night|day|mode|colou?r|black|white/i;
    const a = (e) => [...e.attributes].filter((x) => !/^data-(darkreader|emb)/.test(x.name)).map((x) => x.name + '=' + (st.solid ? x.value.split(/[\s;]+/).filter((w) => theme.test(w) || theme.test(x.name)).join(' ') : x.value)).join();
    return [styles, a(d), a(b), ...(st.solid ? [] : [Math.min(b.childElementCount, 3), b.firstElementChild?.className, b.scrollHeight > innerHeight * 0.8])].join('|');
  }
  function checkNative(when, must = false) {
    if (!wants() || siteMode(st.settings, host) !== 'auto' || !document.body || isPdf) return;
    const sig = signature();
    if (!must && sig === st.sig) return;
    if (!must && st.spent > 500) { if (!st.tired) { st.tired = true; note('page is large, dark check stopped'); } return; }
    st.sig = sig; st.checks++;
    const c0 = performance.now();
    const dark = st.engine || guard.active ? withoutTheme(looksDark) : looksDark();
    st.cost = performance.now() - c0; st.spent += st.cost; if (st.cost > 40) note(`dark check took ${Math.round(st.cost)}ms (${when})`);
    if (st.native && !dark && justSwitched() && keepLight()) return;
    if (dark !== st.native) {
      note(`already dark: ${dark} (${when})`);
      if (!dark && own.active()) { st.noOwn = true; own.off(); }
      st.native = dark; apply('site is already dark'); st.sig = signature();
    }
  }

  /* --- the person used the site's own light/dark switch: their choice wins --- */
  const LIGHT = /(?<!high|spot|flash|back|de)light(?!box|house|weight|ning|er\b)|(^|\W)hell(\W|$)|(^|\W)clair(\W|$)|(^|\W)chiaro(\W|$)/i;
  const THEME = new RegExp(LIGHT.source + '|theme|dark|dunkel|night|nacht|sombre|scuro|appearance|erscheinungsbild|colou?r-?(mode|scheme)', 'i');
  let tap = { t: -1e9 };
  function isThemeSwitch(e) {
    for (const el of e.composedPath().slice(0, 7)) {
      if (!(el instanceof Element) || el === document.body || el === document.documentElement) break;
      const text = el.textContent?.trim() || '';
      const words = [...el.attributes].filter((x) => /^(id|class|name|value|title|aria-|data-|for$)/.test(x.name) && !/darkreader|emb/.test(x.name)).map((x) => x.name + ' ' + x.value).join(' ') + ' ' + (text.length < 40 ? text : '');
      if (THEME.test(words)) return true;
      if (/^(BUTTON|A|LABEL|SELECT)$/.test(el.tagName) || el.hasAttribute('role')) break;
    }
    return false;
  }
  function onTap(e) {
    if (!e.isTrusted || e.composedPath().some((x) => x instanceof Element && x.hasAttribute('data-emb-ui'))) return;
    tap = { t: performance.now(), theme: isThemeSwitch(e), look: themeWords(), url: location.href };
    if (tap.theme) writeHint({ ...readHint(), tap: Date.now() });     // some sites reload to switch
  }
  const themeWords = () => [document.documentElement, document.body].flatMap((e) => (e ? [...e.attributes] : [])).filter((x) => !/^data-(darkreader|emb)/.test(x.name)).flatMap((x) => x.value.split(/[\s;]+/).filter((w) => THEME.test(w) || THEME.test(x.name))).join(' ');
  if (top) for (const n of ['click', 'change']) document.addEventListener(n, onTap, true);
  const justSwitched = () => performance.now() - tap.t < 4000 && tap.url === location.href && (tap.theme || tap.look !== themeWords());
  function keepLight() {
    if (!top || st.settings.paused || siteMode(st.settings, host) !== 'auto') return false;
    st.settings = clean({ ...st.settings, sites: { ...st.settings.sites, [host]: 'off' } });
    st.native = false; tap = { t: -1e9 };
    own.off(true);
    note('light mode chosen on the site itself');
    platform.setSite?.(host, 'off');
    run(null, 'you chose light');
    return true;
  }

  /* --- did the engine do a good job? --- */
  let strikes = 0;
  function checkQuality(when) {
    if (st.engine !== 'dynamic' || st.settings.pins[host] || document.hidden || !document.body) return;
    if (busy() && performance.now() - t0 < 15000) { clearTimeout(st.again); st.again = setTimeout(() => checkQuality(when + ', styles loaded'), 700); return; }
    const now = sampleText();
    const bad = now.filter((t) => t.ratio < 1.7);
    let broken = 0;
    if (bad.length) {
      const set = new Set(bad.map((b) => b.el));
      withoutTheme(() => { for (const t of sampleText()) if (set.has(t.el) && t.ratio >= 2.5) broken++; });
    }
    const g = sampleGrid();
    note(`check ${when}: text ${now.length}, unreadable ${broken}, white ${Math.round(g.lightShare * 100)}%`);
    let why = null;
    if (broken >= 4 && broken / now.length >= 0.2) why = 'text was unreadable';
    else if (g.known >= 8 && g.lightShare >= 0.45 || lightArea() >= 0.5) why = 'large parts stayed white';   // also behind a consent window
    if (!why) { strikes = 0; return; }
    // A page in the middle of an animation can look broken for a moment: look twice.
    if (++strikes < 2) { setTimeout(() => checkQuality('second look'), 700); return; }
    {
      strikes = 0;
      if (st.native) { st.noSoft = true; run(null, 'site is already dark'); return; }
      run('filter', why);
      if (top) platform.remember?.(host, { e: 'filter', t: today() });
    }
  }

  /* --- would the main engine freeze this page? --- */
  // Every new inline colour makes the engine edit its style sheet, and WebKit then
  // rebuilds all rules: cost = colours x rules. Must run before the engine's own observer.
  const inline = new Set();
  const COLOURED = '[style*="color" i],[style*="background" i],[bgcolor],[fill^="#"],[fill^="rgb"]';
  const add = (e) => { if (inline.size < 1e4) inline.add((e.getAttribute('style') || '') + (e.getAttribute('bgcolor') || '') + (e.getAttribute('fill') || '')); };
  function overload(ms) {
    if (inline.size > 1e4) return;
    for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.matches(COLOURED)) add(n); if (n.firstElementChild) n.querySelectorAll(COLOURED).forEach(add); }
    if (st.engine === 'dynamic' && !st.settings.pins[host] && tooHeavy()) {
      if (st.native) { run(null, 'site is already dark'); return; }
      run('filter', 'page was too slow');
      if (top) platform.remember?.(host, { e: 'filter', t: today() });
    }
  }
  function tooHeavy() {
    if (st.heavy) return true;
    if (!st.engine) document.querySelectorAll(COLOURED).forEach(add);   // rows that arrived before settings did
    if (inline.size < 250) return false;
    let rules = 0; for (const sh of document.styleSheets) { try { rules += sh.cssRules.length; } catch { rules += 1500; } }
    if (inline.size * rules < 1.5e6) return false;
    note(`too many inline colours: ${inline.size} x ${rules} rules`);
    return (st.heavy = true);
  }
  const loadWatch = new MutationObserver(overload);
  loadWatch.observe(document, { childList: true, subtree: true });

  /* --- life cycle --- */
  const hint = readHint();
  st.wasDark = !!hint.n;
  if (hint.w !== false) guard.set(GUARD_CSS);   // paint dark before anything else
  // Black cover while the page starts. Lifted as soon as everything is in place, at the latest after COVER_MS.
  if (top && !isPdf && hint.w !== false) {
    cover.set(COVER_CSS);
    const lift = () => { if (!cover.active) return; cover.clear(); clearInterval(iv); note('cover lifted'); };
    const iv = setInterval(() => { if (st.looked && !imagesBusy()) lift(); }, 40);
    setTimeout(lift, COVER_MS);
    st.lift = lift;
  }
  // The last page here was dark by itself: let go as soon as this one shows a dark background too.
  if (hint.n) (function peek() {
    if (st.looked || !st.waiting && st.engine) return;
    if (!document.body?.firstElementChild) { requestAnimationFrame(peek); return; }
    if (withoutTheme(pageIsDark)) { st.native = true; st.waiting = false; guard.clear(); note('dark again, first paint released'); }
  })();

  const ready = (async () => {
    let s = null;
    const fix = (async () => platform.getFix?.(location.href))().catch(() => null);
    try { s = await platform.load(); } catch (e) { note('settings not readable: ' + e); }
    st.settings = effective(clean(s));
    st.fix = await Promise.race([fix, new Promise((r) => setTimeout(r, 150, null))]);
    if (!wants()) st.lift?.();
    apply('boot');
    fix.then((f) => { if (f && !st.fix) { st.fix = f; if (st.engine === 'dynamic') run('dynamic', st.why); } });
  })();

  const at = (ms, f) => setTimeout(f, ms);
  // Slow pages: do not wait for the whole document once there is something to look at.
  if (document.readyState === 'loading') { const iv = setInterval(() => { if (st.looked || document.readyState !== 'loading') clearInterval(iv); else if (performance.now() - t0 > 800 && document.body?.scrollHeight > innerHeight / 2) { clearInterval(iv); ready.then(() => firstLook('slow page')); } }, 250); }
  function domReady() {
    ready.then(() => {
      firstLook('dom'); extras();
      at(600, () => checkNative('600ms'));
      at(1500, () => { checkNative('1.5s'); checkQuality('1.5s'); });
      at(4000, () => { checkNative('4s'); checkQuality('4s'); });
      watchTheme();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', domReady, { once: true }); else domReady();
  addEventListener('load', () => ready.then(() => { checkNative('load'); at(1200, () => checkQuality('after load')); }), { once: true });

  // A site may replace the page's sheet list at any time.
  setInterval(() => { if (!document.hidden) { filter.keep(); keepRed(); } }, 1500);

  // Sites with their own theme button, and single-page apps that swap everything.
  function watchTheme() {
    let timer = 0, url = location.href;
    const later = () => { clearTimeout(timer); timer = setTimeout(() => { if (location.href !== url) { st.spent = Math.min(st.spent, 200); st.solid = false; } checkNative('page changed'); if (location.href !== url) { url = location.href; checkQuality('new view'); } filter.keep(); keepRed(); keepImages(); guard.keep(); }, 350); };
    const mo = new MutationObserver((ms) => {
      if (!ms.some((m) => !/^data-(darkreader|emb)/.test(m.attributeName))) return;
      const now = themeWords();
      if (!st.native && st.engine && tap.theme && justSwitched() && tap.look !== now && LIGHT.test(now) && !/dark/i.test(now) && keepLight()) return;
      later();
    });
    const o = { attributes: true, attributeFilter: ['class', 'style', 'data-theme', 'data-color-mode', 'data-bs-theme', 'theme', 'dark', 'data-mode', 'data-color-scheme'] };
    mo.observe(document.documentElement, o); if (document.body) mo.observe(document.body, o);
    new MutationObserver(() => { if (location.href !== url) later(); }).observe(document.body, { childList: true, subtree: true });
  }

  sys.addEventListener('change', () => { st.native = false; apply('appearance changed'); setTimeout(() => checkNative('appearance changed'), 300); });
  addEventListener('pageshow', (e) => { if (e.persisted) platform.load().then((s) => update(s)).catch(() => {}); });

  function update(raw) {
    const before = st.settings;
    st.settings = effective(clean(raw));
    const a = before, b = st.settings;
    const same = a.on === b.on && a.when === b.when && a.pdf === b.pdf && a.text === b.text && a.sites[host] === b.sites[host] && a.pins[host] === b.pins[host];
    if (same) { extras(); return; }
    if (a.sites[host] !== b.sites[host] || a.on !== b.on || a.when !== b.when) st.native = false;
    if (document.body) st.looked = true;
    if (wants() && siteMode(b, host) === 'auto' && !st.native && document.body) st.native = st.engine ? withoutTheme(looksDark) : looksDark();
    apply('changed in settings');
    if (st.engine === 'dynamic') setTimeout(() => checkQuality('after change'), 1500);
  }
  function report() {
    return { host, engine: st.engine, native: st.native, why: st.why, fix: !!st.fix?.css, mode: siteMode(st.settings, host), log: st.log.slice() };
  }
  return { update, report, ready, extras, checkQuality, checkNative };
}
