import { build } from 'esbuild'; import fs from 'node:fs'; import path from 'node:path'; import { parseFixes } from './fixes.mjs';
const root = path.resolve(import.meta.dirname, '..'); process.chdir(root);
const cfg = JSON.parse(fs.readFileSync('config/app.json')), pkg = JSON.parse(fs.readFileSync('package.json'));
const { fixes } = parseFixes();
const POPULAR = /(^|[.*])(google|youtube|wikipedia|github|reddit|amazon|nytimes|bbc|cnn|theguardian|20min|blick|srf|nzz|tagesanzeiger|watson|digitec|galaxus|ricardo|zalando|ebay|aliexpress|ikea|microsoft|office|live|apple|x|twitter|facebook|instagram|linkedin|stackoverflow|stackexchange|notion|figma|trello|slack|discord|twitch|netflix|spotify|booking|airbnb|paypal|duckduckgo|bing|medium|substack|quora|pinterest|etsy|imdb|fandom|sbb|post|migros|coop|spiegel|zeit|heise|golem|w3schools|mozilla|openai|chatgpt|claude|cloudflare|netlify|whatsapp|telegram|tiktok|tutti|comparis|swisscom|ethz|epfl|archive|arxiv|steampowered|ycombinator|theverge|arstechnica|macrumors|9to5mac)\./;
const subset = [fixes[0], ...fixes.slice(1).filter((f) => f.url.some((u) => POPULAR.test(u)))];
const virtual = (data) => ({ name: 'fixes', setup(b) { b.onResolve({ filter: /^virtual:fixes$/ }, (a) => ({ path: a.path, namespace: 'v' })); b.onLoad({ filter: /.*/, namespace: 'v' }, () => ({ contents: JSON.stringify(data), loader: 'json' })); } });
// Dark Reader's library replaces chrome.runtime.sendMessage. In an extension, and in the
// Userscripts app, that breaks saving settings. Give the library an object of its own.
const quiet = { name: 'quiet', setup(b) { b.onLoad({ filter: /darkreader\.mjs$/ }, async (a) => {
  const src = fs.readFileSync(a.path, 'utf8').replace(/\r\n/g, '\n'), probe = 'if (!window.chrome) {\n    window.chrome = {};\n}\n';
  if (src.split(probe).length !== 2 || /(window|globalThis|self)\.chrome\b/.test(src.replace(probe, '')) || /\bbrowser\.runtime/.test(src)) throw new Error('Dark Reader changed how it talks to the browser, check scripts/build.mjs');
  // Firefox does not let the page's own array call a function of the extension: copy the array first.
  const list = /getAdoptedSheets\(node\)\.(filter|find)\(/g;
  if (src.match(list)?.length !== 2) throw new Error('Dark Reader changed how it watches style sheets, check scripts/build.mjs');
  return { contents: src.replace(probe, 'const chrome = {};\n').replace(list, '[...getAdoptedSheets(node)].$1('), loader: 'js' };
}); } };
const LICENSE = fs.readFileSync('vendor/darkreader/LICENSE', 'utf8').trim();
const NOTICE = `Dark mode engine and site fixes: Dark Reader, https://github.com/darkreader/darkreader\n\n${LICENSE}`;
const common = { bundle: true, format: 'iife', target: ['safari26'], legalComments: 'none', define: { __THUNDERBIRD__: 'false' }, logLevel: 'warning' };
fs.mkdirSync('dist', { recursive: true }); fs.mkdirSync('tests/out', { recursive: true });

const TEST = ['Dark and red mode (test)', 'Test version: dark mode for every site, plus a pure red mode'];
const head = (name, about, more = '', hello = '') => `// ==UserScript==
// @name         ${name}
// @description  ${about}
// @version      ${pkg.version}
// @match        *://*/*
// @run-at       document-start
// @inject-into  content
// @weight       999
// @grant        GM.getValue
// @grant        GM.setValue
// @grant        GM.xmlHttpRequest
${more}// ==/UserScript==
${hello}/*
${NOTICE}
*/`;
for (const [out, test] of [['dist/dark-red-test.user.js', 'false'], ['tests/out/under-test.js', 'true']]) await build({ ...common, define: { ...common.define, __TEST__: test }, entryPoints: ['src/userscript/main.js'], outfile: out, minify: true, charset: 'utf8', banner: { js: head(...TEST) }, plugins: [virtual(subset), quiet] });
await build({ ...common, entryPoints: ['tests/live-entry.js'], outfile: 'tests/out/darkreader-only.js', plugins: [virtual(fixes), quiet] });
// The website offers the same script as a preview, and shows the real red filter. Both are built, never committed.
const HOME = 'https://redshade.kindlab.app', built = fs.readFileSync('dist/dark-red-test.user.js', 'utf8');
// People land on this file in Safari and see code, so the first lines tell them that this is right.
const HELLO = `
/*
   You are in the right place. This page of code is Redshade.

   To install it:
   1. Tap </> next to the address. On iPhone, open the page menu there and choose Userscripts.
   2. Tap the prompt to install.
   3. Go to any website and reload it.

   Nothing to tap? Then Userscripts is not switched on yet:
   ${HOME}/#install
*/

`;
fs.writeFileSync('site/redshade.user.js', built.replace(head(...TEST), () => head('Redshade (preview)', 'Dark mode for every website, and pure red for the night', `// @updateURL    ${HOME}/redshade.user.js\n// @downloadURL  ${HOME}/redshade.user.js\n`, HELLO)));
fs.copyFileSync('src/core/redfilter.js', 'site/redfilter.js');
const { redFilter } = await import('../src/core/redfilter.js');
if (!fs.readFileSync('site/style.css', 'utf8').includes(redFilter(100, true, false))) throw new Error('site/style.css: the red layer needs filter:' + redFilter(100, true, false));
// Browsers keep style sheets and scripts for hours. On Cloudflare (it sets CF_PAGES) every reference gets
// a stamp of the file's content, so an update shows at once. Never done locally: these files are committed.
if (process.env.CF_PAGES) {
  const { createHash } = await import('node:crypto');
  const stamp = (page, files) => fs.writeFileSync(page, files.reduce((text, f) => text.replaceAll(`${f}"`, `${f}?v=${hash(f)}"`).replaceAll(`${f}'`, `${f}?v=${hash(f)}'`), fs.readFileSync(page, 'utf8')));
  const hash = (f) => createHash('sha256').update(fs.readFileSync('site/' + f)).digest('hex').slice(0, 10);
  const own = fs.readdirSync('site').filter((f) => /\.(css|js)$/.test(f) && !f.endsWith('.user.js'));
  for (const f of own) if (f.endsWith('.js') && f !== 'redfilter.js') stamp('site/' + f, ['redfilter.js']);
  for (const page of fs.readdirSync('site', { recursive: true }).filter((f) => f.endsWith('.html'))) stamp('site/' + page, own);
}
console.log('userscript', (fs.statSync('dist/dark-red-test.user.js').size / 1024).toFixed(0) + ' KB', 'fixes', subset.length);
if (fs.existsSync('src/extension/background.js')) (await import('./build-extension.mjs')).default({ build, common, virtual, quiet, fixes, cfg, pkg, NOTICE });
