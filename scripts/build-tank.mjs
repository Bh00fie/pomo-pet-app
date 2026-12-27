/**
 * Packs the 3D tank (src/features/tank/web) and the parts of three.js it uses into one page, saved
 * as a string in src/features/tank/page.generated.ts. The app shows that page in a web view, so it
 * needs no internet connection.
 *
 *   npm run tank          rebuild it
 *   npm run tank -- --check   fail if it is out of date (a test runs this)
 */
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = (p) => fileURLToPath(new URL(`../src/features/tank/${p}`, import.meta.url));
const colors = readFileSync(fileURLToPath(new URL('../src/theme/colors.ts', import.meta.url)), 'utf8');
/** The room behind the tank has to be the exact colour the screens use, so it is read from there. */
const room = (name) => {
  const found = colors.match(new RegExp(`const ${name}\\b[^{]*{[^}]*?room: '(#[0-9A-Fa-f]{6})'`));
  if (!found) throw new Error(`No room colour for ${name} in src/theme/colors.ts`);
  return found[1];
};

const { outputFiles } = await build({
  entryPoints: [at('web/main.js')],
  bundle: true,
  minify: true,
  write: false,
  format: 'iife',
  target: ['safari15'],
  legalComments: 'none',
});
const script = outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const fill = { '/*DAY*/': room('day'), '/*NIGHT*/': room('night'), '/*GLOW*/': '#3fd8cf40', '/*SCRIPT*/': script };
let page = readFileSync(at('web/page.html'), 'utf8');
for (const [k, v] of Object.entries(fill)) page = page.split(k).join(v);

const out = `// Made by scripts/build-tank.mjs from src/features/tank/web. Run \`npm run tank\` after a change there.
// It contains three.js (MIT licence, https://github.com/mrdoob/three.js/blob/r160/LICENSE).
export const TANK_PAGE: string = ${JSON.stringify(page)};
`;

if (process.argv.includes('--check')) {
  if (readFileSync(at('page.generated.ts'), 'utf8') !== out) {
    console.error('page.generated.ts is out of date. Run: npm run tank');
    process.exit(1);
  }
} else {
  writeFileSync(at('page.generated.ts'), out);
  console.log(`page.generated.ts, ${Math.round(out.length / 1024)} KB`);
}
