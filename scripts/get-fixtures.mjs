// Downloads the saved real-world pages used by the stress tests (not part of this repo).
import { execFileSync as x } from 'node:child_process'; import fs from 'node:fs';
const get = (url, dir, sub, extra = []) => { if (fs.existsSync(dir)) return; x('git', ['clone', '-q', '--depth', '1', ...extra, '--filter=blob:none', '--sparse', url, dir]); x('git', ['-C', dir, 'sparse-checkout', 'set', sub]); };
fs.mkdirSync('tests/real', { recursive: true });
get('https://github.com/mozilla/readability', 'tests/real/readability', 'test/test-pages');
get('https://github.com/twbs/bootstrap', 'tests/real/bootstrap', 'site/content/docs/5.2/examples', ['-b', 'v5.2.3']);
