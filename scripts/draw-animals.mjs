/**
 * Draws every animal at every age into one picture, assets/animals.webp, using the same code as the
 * 3D tank. The shop and the welcome screens show pieces of it, so they never disagree with the tank.
 *
 *   npm run pictures      needs Google Chrome; set CHROME to its path if it is not found
 */
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const chrome = [process.env.CHROME, '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find((p) => p && existsSync(p));
if (!chrome) throw new Error('Chrome was not found. Set CHROME to its path.');

const { outputFiles } = await build({
  stdin: {
    resolveDir: root,
    contents: `
      import * as T from 'three';
      import { K } from './src/features/tank/web/kit.js';
      import './src/features/tank/web/friends.js';
      import { SPECIES_ORDER } from './src/features/pet/model';
      import { PICTURE } from './src/features/tank/picture';

      const { cell, ages } = PICTURE, canvas = document.createElement('canvas');
      canvas.width = cell * SPECIES_ORDER.length; canvas.height = cell * ages.length;
      const R = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
      R.setSize(canvas.width, canvas.height, false); R.setScissorTest(true);
      SPECIES_ORDER.forEach((id, i) => ages.forEach((age, j) => {
        const S = new T.Scene(), sun = new T.DirectionalLight('#fff5e4', 2), f = K.makePal(id, age, false, 1), g = new T.Group();
        S.add(new T.HemisphereLight('#ffffff', '#cfe6d8', 1.8), sun, g); sun.position.set(3, 8, 6);
        f.step(1.2, 1.2); g.add(f.g); g.rotation.set(.3, -.5, 0, 'XYZ'); g.updateMatrixWorld(true);
        const b = new T.Box3().setFromObject(g, true), c = b.getCenter(new T.Vector3()), r = Math.max(b.max.x - b.min.x, b.max.y - b.min.y) / 2 * 1.04;
        const cam = new T.OrthographicCamera(c.x - r, c.x + r, c.y + r, c.y - r, -50, 50);
        const y = canvas.height - (j + 1) * cell; R.setViewport(i * cell, y, cell, cell); R.setScissor(i * cell, y, cell, cell); R.render(S, cam);
      }));
      document.body.textContent = '#' + canvas.toDataURL('image/webp', .92) + '#';
    `,
  },
  tsconfigRaw: { compilerOptions: { paths: { '@/*': ['./src/*'] }, baseUrl: root } },
  alias: { '@': join(root, 'src') },
  bundle: true, write: false, format: 'iife',
});

const dir = mkdtempSync(join(tmpdir(), 'animals-'));
writeFileSync(join(dir, 'index.html'), `<body><script>${outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script></body>`);
const dom = execFileSync(chrome, ['--headless=new', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--virtual-time-budget=60000', '--dump-dom', `file://${dir}/index.html`], { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }).toString();
const found = dom.match(/#data:image\/webp;base64,([^#]+)#/);
if (!found) throw new Error('Chrome drew nothing.');
const picture = Buffer.from(found[1], 'base64');
writeFileSync(join(root, 'assets/animals.webp'), picture);
console.log(`assets/animals.webp, ${Math.round(picture.length / 1024)} KB`);
