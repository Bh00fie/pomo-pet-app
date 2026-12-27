/* Five rows of objects to compare, and your tank with whichever set you choose. */
import * as T from 'three';
import { startTank } from './show.js';
import { DECOR, GLOW } from './tank.js';
import { STYLES } from './styles.js';
import { SPECIES } from '../../src/features/pet/model';

const $ = (id) => document.getElementById(id), still = matchMedia('(prefers-reduced-motion:reduce)').matches, { PI, min, max, abs, sin, cos, round, exp, tan } = Math;
const ROWS = [
  { s: 'reef', n: 'Real reef', lead: 'Shapes of real corals and plants, and an old jar from a shipwreck.', good: 'The calmest and the most natural.', bad: 'It has the most small detail, so little fish stand out less.' },
  { s: 'chubby', n: 'Soft and chubby', lead: 'As plump as your animals. A sea snail left its house, and that is the cave.', good: 'It matches the animals best.', bad: 'The star has a face, so it can look like one of your animals.' },
  { s: 'sand', n: 'Made of sand', lead: 'Built on the beach from the coloured sand of the app, with dune grass and a sandcastle.', good: 'It goes with the sand in the tabs and in the calendar.', bad: 'The strongest colours, so the tank looks busier.' },
  { s: 'glass', n: 'Blown glass', lead: 'Thin coloured glass with the light of a window in it. At night it shines from the inside.', good: 'The prettiest at night. Animals show through the cave.', bad: 'The hardest one for the phone to draw.' },
  { s: 'sunk', n: 'Things that sank', lead: 'Somebody’s living room fell off a boat long ago, and the reef moved in.', good: 'Every object has a story, and it is easy to think of more for the shop.', bad: 'The least natural. You have to like a boot in your tank.' },
];
const NOW = { ...DECOR }, ITEMS = [(d) => d.coral(), (d) => d.coral('#FFA53D'), (d) => d.weed(.9), (d) => d.weed(.66), (d) => d.star(), (d) => d.pot()];
let pick = 'reef', night = false;

$('rows').innerHTML = ROWS.map((r, i) => `<section class="f" id="set-${i + 1}"><header><h2>Version ${i + 1}: ${r.n}</h2><button class="go" data-s="${r.s}">Put in the tank</button><p>${r.lead}</p></header><div class="pool"><canvas tabindex="0" role="img" aria-label="${r.n}: ${STYLES[r.s].names.join(', ')}. Drag it, or use the arrow keys, to turn them."></canvas></div><dl><div><dt>Good</dt><dd>${r.good}</dd></div><div><dt>Not so good</dt><dd>${r.bad}</dd></div></dl></section>`).join('');
$('pick').innerHTML = '<em></em><button data-s="now" class="now">Now</button>' + ROWS.map((r, i) => `<button data-s="${r.s}" aria-label="Version ${i + 1}, ${r.n}">${i + 1}</button>`).join('');
function marks() {
  document.querySelectorAll('[data-s]').forEach((b) => { const on = b.dataset.s === pick; b.setAttribute('aria-pressed', on); if (b.classList.contains('go')) b.textContent = on ? 'In the tank' : 'Put in the tank'; });
  document.querySelectorAll('[data-n]').forEach((b) => b.setAttribute('aria-pressed', !!+b.dataset.n === night));
  const i = ROWS.findIndex((r) => r.s === pick); $('pick').querySelector('em').textContent = i < 0 ? 'As they are now' : `Version ${i + 1}: ${ROWS[i].n}`; document.body.classList.toggle('night', night);
}
marks();

/* ---------- the tank, as it is in the app ---------- */
const cells = [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [0, 3], [1, 3]];
const decor = { '0,0': 'amber', '1,0': 'pot', '2,0': 'coral', '0,1': 'tall', '1,1': 'star', '2,1': 'weed', '0,2': 'coral', '1,2': 'weed', '0,3': 'tall', '1,3': 'amber' };
const animals = [['reef-shark', 'juvenile'], ['clownfish', 'juvenile'], ['clownfish', 'fry'], ['coral-tetra', 'juvenile'], ['golden-koi', 'juvenile'], ['crab', 'juvenile'], ['turtle', 'juvenile'], ['seahorse', 'juvenile'], ['jellyfish', 'juvenile']].map(([kind, age], i) => ({ id: 'a' + i, kind, age, name: SPECIES[kind].name, sick: false }));
const show = startTank($('cv'), () => {});
function dress(s) { for (const k of ['coral', 'weed', 'star', 'pot', 'pad', 'off']) DECOR[k] = s === 'now' ? NOW[k] : STYLES[s][k]; }
const sync = () => { dress(pick); show.sync({ cells, decor, animals, night, motion: still ? .35 : 1, room: { top: .2, bottom: .82 }, style: pick, tour: true, paused: !seenTank }); if (still) show.draw(0); };

/* ---------- a row: six objects, each on a round cut of the tank's own sand ---------- */
const RP = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); RP.shadowMap.enabled = true; RP.shadowMap.type = T.PCFSoftShadowMap;
const SANDS = [['#74508C', .035], ['#E9573F', .05], ['#F2AE2E', .035], ['#2E9C92', .045], ['#FFF0D2', .05]], FOOT = .56, HIGH = SANDS.reduce((n, [, h]) => n + h, 0);
const cut = (() => { const pos = [], col = [], idx = [], N = 64; let y = -HIGH; const ring = (r, yy, c) => { for (let i = 0; i <= N; i++) { const a = i / N * PI * 2; pos.push(cos(a) * r, yy, sin(a) * r); col.push(c.r, c.g, c.b); } }, join = (o) => { for (let i = 0; i < N; i++) idx.push(o + i, o + N + 1 + i, o + i + 1, o + i + 1, o + N + 1 + i, o + N + 2 + i); };
  SANDS.forEach(([h, t], k) => { const c = new T.Color(h), last = k === SANDS.length - 1; const o = pos.length / 3; ring(FOOT, y, c); y += t; ring(FOOT, last ? y - .018 : y, c); join(o); if (last) { const p = pos.length / 3; ring(FOOT, y - .018, c); ring(FOOT - .018, y, c); join(p); const q = pos.length / 3; ring(FOOT - .018, y, c); ring(.001, y, c); join(q); } });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; })();
const rows = ROWS.map((r, i) => { const box = $('set-' + (i + 1)).querySelector('.pool'), cv = box.querySelector('canvas'); return { r, box, cv, g: cv.getContext('2d'), spin: { turn: -.35, push: 0, auto: !still }, seen: false }; });
function build(q) {
  const S = new T.Scene(), soft = new T.HemisphereLight('#ffffff', '#e8c9b0', 1.75), sun = new T.DirectionalLight('#fff5e4', 2.1); sun.position.set(3, 9, 5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .02; sun.shadow.radius = 4; S.add(soft, sun, sun.target);
  const things = ITEMS.map((make) => { const g = new T.Group(), foot = new T.Mesh(cut, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 })), thing = make(STYLES[q.r.s]); foot.receiveShadow = true; g.add(foot, thing); S.add(g); return g; });
  return { S, soft, sun, things, cam: new T.PerspectiveCamera(11, 1, 1, 200) };
}
const place = (n) => [n % 3 - 1, n < 3 ? .25 : -.25];
rows.forEach((q) => STYLES[q.r.s].names.forEach((name, n) => { const e = document.createElement('span'); e.textContent = name; e.style.left = (n % 3 + .5) / 3 * 100 + '%'; e.style.bottom = (n < 3 ? 51.4 : 1.4) + '%'; q.box.append(e); }));
function drawRow(q, dt) {
  const w = q.box.clientWidth, h = q.box.clientHeight, k = min(2, devicePixelRatio || 1), W = round(w * k), H = round(h * k); if (!W) return; const s = q.set || (q.set = build(q)); if (q.cv.width !== W || q.cv.height !== H) { q.cv.width = W; q.cv.height = H; } if (RP.domElement.width !== W || RP.domElement.height !== H) RP.setSize(W, H, false);
  const o = q.spin; if (o.auto) o.turn += dt * .3; o.turn += o.push * dt; o.push *= exp(-dt * 2.6);
  const step = 1.3, wide = 3 * step, tall = wide * h / w, el = .42, c = s.cam, D = tall / 2 / tan(c.fov * PI / 360); c.aspect = w / h; c.position.set(0, sin(el) * D, cos(el) * D); c.lookAt(0, 0, 0); c.updateProjectionMatrix();
  const half = 2.6, high = 2.6; Object.assign(s.sun.shadow.camera, { left: -half, right: half, top: high, bottom: -high, near: .1, far: 24 }); s.sun.shadow.camera.updateProjectionMatrix();
  s.things.forEach((g, n) => { const [x, y] = place(n), up = y * tall - .17; g.position.set(x * step, up * cos(el), -up * sin(el)); g.rotation.y = o.turn; });
  const n = GLOW.value; s.soft.color.set(n > .5 ? '#d9f3ff' : '#ffffff'); s.soft.groundColor.set(n > .5 ? '#6f63b8' : '#e8c9b0'); s.soft.intensity = 1.75 - .75 * n; s.sun.intensity = 2.1 - 1.15 * n; s.sun.color.set(n > .5 ? '#cfe2ff' : '#fff5e4');
  RP.render(s.S, c); q.g.globalCompositeOperation = 'copy'; q.g.drawImage(RP.domElement, 0, 0);
}

let seenTank = true;
const redraw = () => { if (!still) return; rows.forEach((q) => q.seen && drawRow(q, 0)); show.draw(0); };
function choose(s) { pick = s; marks(); sync(); redraw(); }
document.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.s) { choose(b.dataset.s); if (b.classList.contains('go') && innerWidth <= 940) $('phone').scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' }); } if (b.dataset.n) { night = b.dataset.n === '1'; marks(); sync(); redraw(); } });
function drag(q) {
  const { cv, spin: o } = q; let id = null, x = 0, far = 0, v = 0, when = 0; const start = () => { o.auto = false; o.push = 0; };
  cv.addEventListener('pointerdown', (e) => { if (id !== null) return; id = e.pointerId; x = e.clientX; far = v = 0; cv.setPointerCapture(id); });
  cv.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const dx = e.clientX - x; x = e.clientX; far += abs(dx); if (far < 6) return; start(); const a = dx * 1.25 * PI / min(420, q.box.clientWidth), now = performance.now(), dt = max(8, now - when) / 1000; when = now; v = v * .6 + a / dt * .4; o.turn += a; redraw(); });
  const end = (e) => { if (e.pointerId !== id) return; id = null; if (!still && far > 6 && performance.now() - when < 90) o.push = min(7, max(-7, v)); }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  cv.addEventListener('keydown', (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d) return; e.preventDefault(); start(); o.turn += d * PI / 8; redraw(); });
}
rows.forEach(drag);
const io = new IntersectionObserver((l) => l.forEach((e) => { const q = rows.find((r) => r.box === e.target); if (q) { q.seen = e.isIntersecting; if (still && q.seen) drawRow(q, 0); } else if (seenTank !== e.isIntersecting) { seenTank = e.isIntersecting; sync(); } }), { rootMargin: '60px' }); rows.forEach((q) => io.observe(q.box)); io.observe($('phone')); addEventListener('resize', redraw);
/* One row at a time, so the page stays light. */
let next = 0, turn = 0; function frame(now) { const on = rows.filter((q) => q.seen); if (on.length && !document.hidden && turn++ % (on.length > 1 ? 1 : 2) === 0) { const q = on[next++ % on.length]; drawRow(q, min(.12, (now - (q.at || now)) / 1000)); q.at = now; } if (!window.objects.hold) requestAnimationFrame(frame); }
window.objects = { rows, show, choose, drawRow, RP, hold: false, get pick() { return pick; }, night(v) { night = v; marks(); sync(); } };
sync(); if (still) redraw(); else requestAnimationFrame(frame);
