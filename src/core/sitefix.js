// Finds the fix for an address with Dark Reader's own matching rules:
// the general fix plus the most specific matching site.
import { isURLInList } from '../../vendor/darkreader/url.ts';

const literal = (p) => {
  if (p.startsWith('/') && p.endsWith('/')) return null;
  const host = p.replace(/^\^/, '').replace(/^[a-z]+:\/\//, '').split(/[/:$]/)[0];
  return host.split('.').filter((x) => x && x !== '*').sort((a, b) => b.length - a.length)[0] || null;
};
let index = null, indexed = null;
function build(all) {
  index = new Map([['*', []]]); indexed = all;
  all.forEach((f, i) => { if (i) for (const p of f.url) { const k = literal(p) || '*'; if (!index.has(k)) index.set(k, []); index.get(k).push(i); } });
}
export function findFix(all, url) {
  if (indexed !== all) build(all);
  let labels = []; try { labels = new URL(url).hostname.split('.'); } catch { /* keep generic */ }
  const cand = new Set(index.get('*'));
  for (const l of labels) for (const i of index.get(l) || []) cand.add(i);
  let best = null, size = -1;
  for (const i of [...cand].sort((a, b) => a - b)) {
    const f = all[i];
    if (f.url[0].length > size && isURLInList(url, f.url)) { best = f; size = f.url[0].length; }
  }
  const list = best ? [all[0], best] : [all[0]], arr = (k) => list.flatMap((f) => f[k] || []);
  return {
    url: [], invert: arr('invert'), css: list.map((f) => f.css).filter(Boolean).join('\n'),
    ignoreInlineStyle: arr('ignoreInlineStyle'), ignoreImageAnalysis: arr('ignoreImageAnalysis'), ignoreCSSUrl: arr('ignoreCSSUrl'),
    disableStyleSheetsProxy: list.some((f) => f.disableStyleSheetsProxy), disableCustomElementRegistryProxy: list.some((f) => f.disableCustomElementRegistryProxy),
  };
}
