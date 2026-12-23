// Turns Dark Reader's list of site fixes (MIT) into a compact lookup table.
import fs from 'node:fs';
const KEYS = { 'INVERT': 'invert', 'CSS': 'css', 'IGNORE INLINE STYLE': 'ignoreInlineStyle', 'IGNORE IMAGE ANALYSIS': 'ignoreImageAnalysis', 'IGNORE CSS URL': 'ignoreCSSUrl', 'DISABLE STYLE SHEETS PROXY': 'disableStyleSheetsProxy', 'DISABLE CUSTOM ELEMENT REGISTRY PROXY': 'disableCustomElementRegistryProxy' };
export function parseFixes(file = new URL('../vendor/darkreader/dynamic-theme-fixes.config', import.meta.url)) {
  const out = [], unknown = new Set();
  for (const block of fs.readFileSync(file, 'utf8').replace(/\r/g, '').split(/^={8,}$/m)) {
    const lines = block.split('\n'); const fix = { url: [] }; let key = null;
    for (const raw of lines) {
      const l = raw.trim();
      if (KEYS[l]) { key = KEYS[l]; if (key.startsWith('disable')) { fix[key] = true; key = null; } else if (key === 'css') fix.css = ''; else fix[key] = []; continue; }
      if (!l) continue;
      if (/^[A-Z][A-Z ]{3,}$/.test(l) && key !== 'css') { unknown.add(l); key = '?'; continue; }
      if (key === null) fix.url.push(l); else if (key === 'css') fix.css += raw + '\n'; else if (key !== '?') fix[key].push(l);
    }
    if (fix.css) fix.css = fix.css.replace(/^\s+/gm, '').trim();
    if (fix.url.length) out.push(fix);
  }
  if (out[0].url[0] !== '*') throw new Error('generic fix missing');
  return { fixes: out, unknown: [...unknown] };
}
