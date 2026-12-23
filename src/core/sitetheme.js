// Websites with a good dark theme of their own that is off by default: switch that on
// instead of recolouring the page. Nothing is saved on the website.
import { Sheet } from './engines.js';

const WIKI = /(^|\.)(wikipedia|wikimedia|wiktionary|wikidata|wikivoyage|wikibooks|wikinews|wikiquote|wikisource|wikiversity|mediawiki)\.org$/;
const DAY = /(^|\s)skin-theme-clientpref-(day|os)(?=\s|$)/, NIGHT = 'skin-theme-clientpref-night';
const sheet = new Sheet('own');
// The page itself in true black; boxes keep the site's own greys.
const CSS = `@media screen{html.${NIGHT}{--background-color-base:#000!important;background-color:#000}}`;
let was = null, guardian = null;

export function ownTheme(host) {
  const root = document.documentElement;
  const put = () => { const m = DAY.exec(root.className); if (!m) return; was = m[2]; root.className = root.className.replace(DAY, `$1${NIGHT}`); };
  return {
    // The page's first script writes the class again, so hold on until the page is read in.
    on() {
      if (!WIKI.test(host)) return false;
      if (was) return true;
      put();
      if (!was) return false;
      sheet.set(CSS);
      if (document.readyState === 'loading') {
        guardian = new MutationObserver(put); guardian.observe(root, { attributeFilter: ['class'] });
        document.addEventListener('DOMContentLoaded', () => { guardian?.disconnect(); guardian = null; }, { once: true });
      }
      return true;
    },
    off(keep) {
      if (!was) return;
      guardian?.disconnect(); guardian = null;
      if (!keep) root.classList.replace(NIGHT, 'skin-theme-clientpref-' + was);
      was = null; sheet.clear();
    },
    active: () => !!was,
  };
}
