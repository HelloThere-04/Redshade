// Writes the two files that addons.mozilla.org wants: the extension and its source. Run after a build, from a clean commit.
import { execFileSync as x } from 'node:child_process'; import fs from 'node:fs';
const v = JSON.parse(fs.readFileSync('package.json')).version, npx = process.platform === 'win32' ? 'npx.cmd' : 'npx', shell = process.platform === 'win32';
if (x('git', ['status', '--porcelain']).toString().trim()) throw new Error('Commit first: the source archive is made from the last commit and must match the extension.');
x(npx, ['--yes', 'web-ext@10.10.0', 'lint', '--warnings-as-errors', '--source-dir', 'dist/firefox'], { stdio: 'inherit', shell });
x(npx, ['--yes', 'web-ext@10.10.0', 'build', '--overwrite-dest', '--source-dir', 'dist/firefox', '--artifacts-dir', 'dist', '--filename', `redshade-firefox-${v}.zip`], { stdio: 'inherit', shell });
x('git', ['archive', '--format=zip', '-o', `dist/redshade-source-${v}.zip`, 'HEAD']);
console.log(`dist/redshade-firefox-${v}.zip and dist/redshade-source-${v}.zip`);
