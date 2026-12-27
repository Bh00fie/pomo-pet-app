// Packs the web version into a folder for a website.
//
//   npm run web:pack -- /pomo ../mainportfolio/previews/pomo
//
// The first word is where the folder will be on the website, the second is where to write it.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const [base, folder] = process.argv.slice(2);
if (!/^\/[\w-]+$/.test(base ?? '') || !folder) {
  console.error('Use: npm run web:pack -- /name ./where/to/write/it');
  process.exit(1);
}
const out = resolve(folder);
const built = mkdtempSync(join(tmpdir(), 'web-'));
// --clear: the settings in app.json, such as the version, are kept in a cache that does not notice a change.
execFileSync('npx', ['expo', 'export', '--clear', '-p', 'web', '--output-dir', built], { stdio: 'inherit', env: { ...process.env, CI: '1', WEB_BASE: base } });

// Websites and git leave out every folder called node_modules, and the fonts are in one.
const clean = (text) => text.replaceAll('/assets/node_modules/', '/assets/packages/');
const scripts = '_expo/static/js/web';
const tags = readFileSync(join(built, 'index.html'), 'utf8').match(/<script src="[^"]+"[^>]*><\/script>/g);
if (!tags) throw new Error('Expo made no page with a script in it.');

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, scripts), { recursive: true });
let size = 0;
for (const name of readdirSync(join(built, scripts)).filter((n) => n.endsWith('.js'))) {
  const code = clean(readFileSync(join(built, scripts, name), 'utf8'));
  writeFileSync(join(out, scripts, name), code);
  size += code.length;
}
cpSync(join(built, 'assets'), join(out, 'assets'), { recursive: true });
renameSync(join(out, 'assets/node_modules'), join(out, 'assets/packages'));
writeFileSync(join(out, 'index.html'), readFileSync('scripts/web-page.html', 'utf8').replace('<!-- SCRIPTS -->', tags.join('\n')));
cpSync('assets/favicon.png', join(out, 'tab.png'));
cpSync('assets/home-screen.png', join(out, 'home-screen.png'));
rmSync(built, { recursive: true, force: true });
console.log(`\n${(size / 1e6).toFixed(1)} MB of code, in ${out}`);
