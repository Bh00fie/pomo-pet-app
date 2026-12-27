// Packs the app into a folder that the Expo Go app on an iPhone can open from any https address.
//
//   npm run expo-go -- https://example.com/some/folder ../some/folder
//
// The first word is the address the folder will have, the second is where to write it. The address to
// open (as a QR code, or typed into Expo Go) is printed at the end: it starts with exps://.
//
// Why this works without an Expo account: Expo Go only asks who you are for a project that comes from
// `expo start` or from Expo's own servers. This is neither. Two things must hold for it:
//   - the code is plain JavaScript (--no-bytecode), Expo Go refuses compiled code from other hosts;
//   - the server sends the header `expo-protocol-version: 0` with manifest.json. See the printed note.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const [address, folder] = process.argv.slice(2);
if (!address?.startsWith('https://') || !folder) {
  console.error('Use: npm run expo-go -- https://the/address/of/the/folder ./where/to/write/it');
  process.exit(1);
}
const base = address.replace(/\/+$/, '');
const out = resolve(folder);
const built = mkdtempSync(join(tmpdir(), 'expo-go-'));
const expo = (args, how) => execFileSync('npx', ['expo', ...args], { encoding: 'utf8', ...how });

expo(['export', '-p', 'ios', '--no-bytecode', '--output-dir', built], { stdio: 'inherit' });
const { bundle, assets } = JSON.parse(readFileSync(join(built, 'metadata.json'), 'utf8')).fileMetadata.ios;
const config = JSON.parse(expo(['config', '--type', 'public', '--json']));

const code = readFileSync(join(built, bundle));
const codeKey = createHash('md5').update(code).digest('hex');
const TYPES = { ttf: 'font/ttf', otf: 'font/otf', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg' };

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'assets'), { recursive: true });
writeFileSync(join(out, `app-${codeKey}.js`), code);

const listed = assets.map(({ path, ext }) => {
  // The key must be the hash in the file name: the app looks its pictures and fonts up by it.
  const key = path.split('/').pop();
  cpSync(join(built, path), join(out, 'assets', `${key}.${ext}`));
  return {
    key,
    contentType: TYPES[ext] ?? 'application/octet-stream',
    fileExtension: `.${ext}`,
    url: `${base}/assets/${key}.${ext}`,
  };
});

// The same app always gets the same id, so opening it again does not download it again.
const seed = createHash('sha256').update(codeKey + listed.map((a) => a.key).join()).digest('hex');
const id = [seed.slice(0, 8), seed.slice(8, 12), `4${seed.slice(13, 16)}`, `8${seed.slice(17, 20)}`, seed.slice(20, 32)].join('-');

const manifest = {
  id,
  createdAt: new Date().toISOString(),
  runtimeVersion: `exposdk:${config.sdkVersion}`,
  launchAsset: { key: codeKey, contentType: 'application/javascript', url: `${base}/app-${codeKey}.js` },
  assets: listed,
  metadata: {},
  extra: {
    eas: {},
    expoClient: config,
    // Empty on purpose. A `developer` entry here would make Expo Go ask for an account.
    expoGo: {},
    // Saved animals and points belong to this name. Never change it, or they are gone.
    scopeKey: `@anonymous/${config.slug}`,
  },
};
writeFileSync(join(out, 'manifest.json'), JSON.stringify(manifest));
rmSync(built, { recursive: true, force: true });

console.log(`\n${listed.length} pictures and fonts, ${(code.length / 1e6).toFixed(1)} MB of code, in ${out}`);
console.log('The server must send this with manifest.json:  expo-protocol-version: 0');
console.log(`Open in Expo Go:  ${base.replace('https://', 'exps://')}/manifest.json`);
