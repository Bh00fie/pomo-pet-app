/**
 * Draws the icons, the pictures of the bottom bar (from the SVG below) and the things in the shop (with the
 * same code as the 3D tank). React Native has no SVG here, so they are saved as pictures.
 *
 *   npm run pictures      needs Google Chrome; set CHROME to its path if it is not found
 */
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const chrome = [process.env.CHROME, '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find((p) => p && existsSync(p));
if (!chrome) throw new Error('Chrome was not found. Set CHROME to its path.');

const EGG = '<svg viewBox="0 0 40 40"><path d="M20 3.5C27.5 3.5 33 14 33 22.6C33 31 27.6 36.5 20 36.5S7 31 7 22.6C7 14 12.5 3.5 20 3.5Z" fill="#fff" stroke="#2B182B" stroke-width="2.4"/><g><circle cx="16" cy="14" r="2.4" fill="#E9573F"/><circle cx="24" cy="18.5" r="2.9" fill="#2E9C92"/><circle cx="14" cy="24" r="2.9" fill="#F2AE2E"/><circle cx="23" cy="29" r="2.4" fill="#74508C"/><circle cx="28" cy="25.5" r="1.7" fill="#F58FB0"/><circle cx="22" cy="9.6" r="1.6" fill="#74508C"/></g></svg>';
/* The same egg with bigger dots and a thicker line, or it is a grey spot in a browser's tab. */
const TAB = '<svg viewBox="0 0 32 32"><path d="M16 1.5C22.8 1.5 28.2 11.4 28.2 19.2C28.2 26.4 23.3 30.5 16 30.5S3.8 26.4 3.8 19.2C3.8 11.4 9.2 1.5 16 1.5Z" fill="#fff" stroke="#2B182B" stroke-width="2.8"/><circle cx="13" cy="9.8" r="3" fill="#E9573F"/><circle cx="20.4" cy="15.4" r="3.6" fill="#2E9C92"/><circle cx="11.2" cy="18.8" r="3.7" fill="#F2AE2E"/><circle cx="18.6" cy="24.4" r="3" fill="#74508C"/></svg>';
/* For the web page on a phone's Home Screen: the egg in the sand. A phone rounds the corners by itself. */
const HOME = `<svg viewBox="0 0 180 180"><rect width="180" height="180" fill="#F7B7A3"/><path d="M0 128Q45 118 90 126T180 122V180H0Z" fill="#FFF0D2"/><path d="M0 150Q45 144 90 150T180 147V180H0Z" fill="#2E9C92"/><path d="M0 161Q45 165 90 160T180 160V180H0Z" fill="#F2AE2E"/><path d="M0 171Q45 168 90 172T180 170V180H0Z" fill="#E9573F"/>${TAB.replace('<svg ', '<svg x="40" y="24" width="100" height="112" ')}</svg>`;
/* The app's icon: the egg you get, standing in the app's own layers of sand. iOS wants one for a light Home Screen, one for a dark one,
   and a grey one that it colours itself. */
const icon = ({ room, glow = room, layers, egg = (s) => s }) => `<svg viewBox="0 0 1024 1024"><defs><radialGradient id="g" cx=".5" cy=".42" r=".62"><stop offset="0" stop-color="${glow}"/><stop offset="1" stop-color="${room}"/></radialGradient></defs><rect width="1024" height="1024" fill="url(#g)"/>${egg(TAB).replace('stroke-width="2.8"', 'stroke-width="1.9"').replace('<svg ', '<svg x="132" y="64" width="760" height="760" ')}<path d="M0 676Q150 640 300 668T560 690T800 664T1024 672V1024H0Z" fill="${layers[0]}"/>${[[790, 776, 796, 780], [868, 882, 862, 876], [942, 930, 948, 938], [996, 1004, 992, 1000]].map(([a, b, c, d], i) => `<path d="M0 ${a}Q256 ${b} 512 ${c}T1024 ${d}V1024H0Z" fill="${layers[i + 1]}"/>`).join('')}</svg>`;
const DAY_ICON = icon({ room: '#F7B7A3', glow: '#FBCDBD', layers: ['#FFF0D2', '#2E9C92', '#F2AE2E', '#E9573F', '#74508C'] });
const NIGHT_ICON = icon({ room: '#2A1D45', glow: '#2F6C8F', layers: ['#E9DCC0', '#2A8C84', '#D99C29', '#CF4D38', '#66467B'] });
const GREY_ICON = icon({ room: '#0E0E0E', glow: '#2C2C2C', layers: ['#D6D6D6', '#6E6E6E', '#A2A2A2', '#585858', '#3A3A3A'], egg: (s) => s.replace(/#E9573F/g, '#7A7A7A').replace(/#2E9C92/g, '#8C8C8C').replace(/#F2AE2E/g, '#B4B4B4').replace(/#74508C/g, '#666666').replace(/#F58FB0/g, '#BDBDBD').replace(/#2B182B/g, '#1A1A1A') });
const JAR = '<svg viewBox="0 0 40 40"><clipPath id="jc"><rect x="8.2" y="10.2" width="23.6" height="25.6" rx="6"/></clipPath><g clip-path="url(#jc)"><rect x="8" y="10" width="24" height="27" fill="#C9F0EA"/><path d="M8 31Q14 29 20 31T32 31V37H8Z" fill="#74508C"/><path d="M8 26Q14 28 20 26T32 26V31Q26 33 20 31T8 31Z" fill="#E9573F"/><path d="M8 21Q14 19 20 21T32 21V26Q26 28 20 26T8 26Z" fill="#F2AE2E"/></g><rect x="8.2" y="10.2" width="23.6" height="25.6" rx="6" fill="none" stroke="#2B182B" stroke-width="2.4"/><rect x="10.4" y="4.2" width="19.2" height="6" rx="2.4" fill="#fff" stroke="#2B182B" stroke-width="2.4"/></svg>';
const TANK = '<svg viewBox="0 0 40 40"><path d="M4 14L20 6L36 14V27L20 35L4 27Z" fill="#6CC9C6"/><path d="M4 22.5L20 30.5L36 22.5V27L20 35L4 27Z" fill="#F2AE2E"/><path d="M4 22.5L20 30.5L36 22.5L20 15Z" fill="#FFF0D2"/><path d="M4 14L20 22L36 14L20 6Z" fill="#fff" fill-opacity=".35"/><path d="M4 14L20 6L36 14V27L20 35L4 27ZM4 14L20 22L36 14M20 22V35" fill="none" stroke="#2B182B" stroke-width="2.4" stroke-linejoin="round"/><path d="M27 17.5C25 15.6 21.6 15.6 20 17.4L17 15.6V20.6L20 18.8C21.6 20.6 25 20.4 27 17.5Z" fill="#E9573F"/></svg>';
const SAND = '<svg viewBox="0 0 390 96" preserveAspectRatio="none"><path d="M0 26Q60 18 130 25T270 24T390 26V96H0Z" fill="#FFF0D2"/><path d="M0 74Q70 68 140 74T280 73T390 75V96H0Z" fill="#2E9C92"/><path d="M0 80Q80 84 160 79T300 81T390 79V96H0Z" fill="#F2AE2E"/><path d="M0 86Q60 83 130 87T270 85T390 88V96H0Z" fill="#E9573F"/><path d="M0 92Q80 90 160 92T390 91V96H0Z" fill="#74508C"/></svg>';
const HILL = '<svg viewBox="0 0 130 40" preserveAspectRatio="none"><path d="M0 40C22 40 26 3 65 3S108 40 130 40Z" fill="#FFF0D2"/></svg>';

/* Icons on a 24 by 24 grid, drawn in white and tinted in the app. */
const stroke = (d, width, opacity = 1) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="${width}" stroke-linecap="round" stroke-opacity="${opacity}"/>`;
const dot = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/>`;
const rays = Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4, at = (r) => `${12 + Math.cos(a) * r} ${12 + Math.sin(a) * r}`; return `M${at(7.9)}L${at(10)}`; }).join('');
const ICONS = {
  settings: stroke('M3 7.5H21M3 16.5H21', 2.6, 0.45) + dot(15.5, 7.5, 3.6) + dot(8.5, 16.5, 3.6),
  sun: dot(12, 12, 4.9) + stroke(rays, 2.4),
  moon: '<path d="M20.6 14.6A9 9 0 0 1 9.4 3.4A9 9 0 1 0 20.6 14.6Z" fill="#fff"/>',
  close: stroke('M6 6L18 18M18 6L6 18', 3),
  minus: stroke('M5 12H19', 3.2),
  plus: stroke('M5 12H19M12 5V19', 3.2),
  // Four corners: outwards to fill the whole screen, inwards to go back.
  grow: stroke('M9.2 4.2H6.2Q4.2 4.2 4.2 6.2V9.2M14.8 4.2H17.8Q19.8 4.2 19.8 6.2V9.2M4.2 14.8V17.8Q4.2 19.8 6.2 19.8H9.2M19.8 14.8V17.8Q19.8 19.8 17.8 19.8H14.8', 2.9),
  shrink: stroke('M4.2 9.2H7.2Q9.2 9.2 9.2 7.2V4.2M19.8 9.2H16.8Q14.8 9.2 14.8 7.2V4.2M4.2 14.8H7.2Q9.2 14.8 9.2 16.8V19.8M19.8 14.8H16.8Q14.8 14.8 14.8 16.8V19.8', 2.9),
};

const NIGHT = 'brightness(.88) saturate(.9)';
// The soft edge above the sand, in pixels of the finished picture.
const SHADOW = 'drop-shadow(0 -6px 8px #2b182b26)';
const FLAT = [
  ['favicon', TAB, 96, 96],
  ['home-screen', HOME, 180, 180],
  ['icon', DAY_ICON, 1024, 1024],
  ['icon-dark', NIGHT_ICON, 1024, 1024],
  ['icon-tinted', GREY_ICON, 1024, 1024],
  ['splash-icon', EGG, 600, 600],
  ['adaptive-icon', EGG.replace('viewBox="0 0 40 40"', 'viewBox="-12 -12 64 64"'), 1024, 1024],
  ['bar/egg', EGG, 192, 192],
  ['bar/jar', JAR, 192, 192],
  ['bar/tank', TANK, 192, 192],
  ['bar/sand-day', SAND, 1290, 318, SHADOW],
  ['bar/sand-night', SAND, 1290, 318, `${SHADOW} ${NIGHT}`],
  ['bar/hill-day', HILL, 430, 132],
  ['bar/hill-night', HILL, 430, 132, NIGHT],
  ...Object.entries(ICONS).map(([name, paths]) => [`icons/${name}`, `<svg viewBox="0 0 24 24">${paths}</svg>`, 96, 96]),
];

const { outputFiles } = await build({
  stdin: {
    resolveDir: root,
    contents: `
      import * as T from 'three';
      import { makeThing } from './src/features/tank/web/things.js';
      import { THINGS } from './src/features/tank/things';

      const flat = ${JSON.stringify(FLAT)};
      // How much of its cell each one fills, where that is not nearly all of it.
      const FILL = { weed: .8, star: .8, boot: .84 };

      function things() {
        const cell = 240, canvas = document.createElement('canvas');
        canvas.width = cell * THINGS.length; canvas.height = cell;
        const R = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
        R.setSize(canvas.width, canvas.height, false); R.setScissorTest(true);
        THINGS.forEach(({ id }, i) => {
          const S = new T.Scene(), sun = new T.DirectionalLight('#fff5e4', 2), g = makeThing(id);
          S.add(new T.HemisphereLight('#ffffff', '#cfe6d8', 1.8), sun, g); sun.position.set(3, 8, 6); g.updateMatrixWorld(true);
          const cam = new T.OrthographicCamera(-1, 1, 1, -1, -20, 20);
          cam.position.set(2, 2.2, 3); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(true);
          // Fit what the camera sees, point by point: a box round the thing would leave wide margins.
          const seen = new T.Box2(), v = new T.Vector3();
          g.traverse((m) => {
            const p = m.geometry?.attributes.position;
            for (let k = 0; p && k < p.count; k++) { v.fromBufferAttribute(p, k).applyMatrix4(m.matrixWorld).applyMatrix4(cam.matrixWorldInverse); seen.expandByPoint(v); }
          });
          const c = seen.getCenter(new T.Vector2()), size = seen.getSize(new T.Vector2()), r = Math.max(size.x, size.y) / 2 / (FILL[id] ?? .92);
          cam.left = c.x - r; cam.right = c.x + r; cam.top = c.y + r; cam.bottom = c.y - r; cam.updateProjectionMatrix();
          R.setViewport(i * cell, 0, cell, cell); R.setScissor(i * cell, 0, cell, cell); R.render(S, cam);
        });
        return canvas.toDataURL('image/webp', .92);
      }

      async function draw() {
        const out = { things: things() };
        for (const [name, svg, width, height, filter] of flat) {
          const image = new Image();
          image.src = 'data:image/svg+xml,' + encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '" '));
          await image.decode();
          const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
          const x = canvas.getContext('2d'); if (filter) x.filter = filter; x.drawImage(image, 0, 0);
          out[name] = canvas.toDataURL('image/png');
        }
        document.body.textContent = '@@' + JSON.stringify(out) + '@@';
      }
      draw();
    `,
  },
  tsconfigRaw: { compilerOptions: { paths: { '@/*': ['./src/*'] }, baseUrl: root } },
  alias: { '@': join(root, 'src') },
  bundle: true, write: false, format: 'iife',
});

const dir = mkdtempSync(join(tmpdir(), 'parts-'));
writeFileSync(join(dir, 'index.html'), `<meta charset="utf-8"><body><script>${outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script></body>`);
const dom = execFileSync(chrome, ['--headless=new', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--virtual-time-budget=60000', '--dump-dom', `file://${dir}/index.html`], { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }).toString();
const found = dom.match(/<body>@@(\{[^@]+\})@@<\/body>/);
if (!found) throw new Error('Chrome drew nothing.');

mkdirSync(join(root, 'assets/bar'), { recursive: true }); mkdirSync(join(root, 'assets/icons'), { recursive: true });
for (const [name, url] of Object.entries(JSON.parse(found[1]))) {
  const file = `assets/${name}.${name === 'things' ? 'webp' : 'png'}`;
  const picture = Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
  writeFileSync(join(root, file), picture);
  console.log(`${file}, ${Math.round(picture.length / 1024)} KB`);
}
