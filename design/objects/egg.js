/* The egg after a session: a white shell with small coloured dots, on a round cut of the tank's own sand.
   You hold it to warm it. It glows, the animal inside shows through, and when it is warm enough it breaks open.
   It borrows the tank's renderer and canvas, because a second one would double the drawing memory. */
import * as T from 'three';
import { K } from './kit.js';
const { sin, cos, PI, min, max, abs, exp } = Math, { lerp, clamp, ease } = K;
const SAND = ['#74508C', '#E9573F', '#F2AE2E', '#2E9C92'];

const V = new T.Vector3(), BLUE = new T.Color('#bfe9ff'), PLUM = new T.Color('#7a5fc0');
const profile = (a) => [sin(a) * (.64 + .075 * cos(a) * -1.4), cos(a) * .86 + .04];   // round at the bottom, slimmer at the top
const edge = (p) => 1.2 + .13 * (abs(((p / (PI * 2) * 9) % 1) - .5) * 4 - 1) + .06 * sin(p * 3 + 1);   // the zigzag where it breaks

function dots() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, 1024, 512);
  const put = []; let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 2600 && put.length < 74; n++) { const a = Math.acos(1 - 2 * rnd()), p = rnd() * PI * 2, r = .05 + rnd() * .055, v = [sin(a) * cos(p), cos(a), sin(a) * sin(p)]; if (put.some((q) => Math.hypot(q[0] - v[0], q[1] - v[1], q[2] - v[2]) < q[3] + r + .1)) continue; put.push([...v, r]); const s = max(.18, sin(a)); x.fillStyle = [...SAND, '#F58FB0'][put.length % 5]; for (const o of [-1024, 0, 1024]) { x.beginPath(); x.ellipse(p / (PI * 2) * 1024 + o, a / PI * 512, r / s / (PI * 2) * 1024, r / PI * 512, 0, 0, 7); x.fill(); } }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
function shell(top) {
  const N = 108, M = 26, pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) { const p = i / N * PI * 2, e = edge(p); for (let j = 0; j <= M; j++) { const a = top ? j / M * e : lerp(e, PI, j / M), [r, y] = profile(a); pos.push(cos(p) * r, y, sin(p) * r); uv.push(i / N, 1 - a / PI); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const q = i * (M + 1) + j; idx.push(q, q + M + 1, q + 1, q + 1, q + M + 1, q + M + 2); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/* The whole egg as one object: the shell in two halves and the crack that runs along the zigzag between them. */
let skin = null; const halves = [];
class Way extends T.Curve { getPoint(t, v = new T.Vector3()) { const p = t * PI * 2 + PI * .28, a = edge(p % (PI * 2)), [r, y] = profile(a); return v.set(cos(p) * r * 1.004, y, sin(p) * r * 1.004); } }
const paint = () => { if (!skin) { skin = dots(); skin.userData.shared = true; } return skin; };
/* The egg that lies in the tank. It is small and never opens there, so it is one simple shell. */
export function smallEgg() {
  const N = 44, M = 26, pos = [], nor = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) { const p = i / N * PI * 2; for (let j = 0; j <= M; j++) { const a = j / M * PI, [r, y] = profile(a), [r0, y0] = profile(a - .01), [r1, y1] = profile(a + .01), L = Math.hypot(r1 - r0, y1 - y0); pos.push(cos(p) * r, y, sin(p) * r); nor.push(cos(p) * (y0 - y1) / L, (r1 - r0) / L, sin(p) * (y0 - y1) / L); uv.push(i / N, 1 - j / M); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const q = i * (M + 1) + j; idx.push(q, q + M + 1, q + 1, q + 1, q + M + 1, q + M + 2); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new T.Mesh(g, new T.MeshStandardMaterial({ map: paint(), roughness: .42 })); m.castShadow = m.receiveShadow = true; return m;
}
export function eggShape() {
  paint(); if (!halves.length) { halves.push(shell(true), shell(false)); halves.forEach((G) => { G.userData.shared = true; }); }
  const out = new T.MeshStandardMaterial({ map: skin, roughness: .42, emissive: '#ff8a3a', emissiveIntensity: 0 }), inn = new T.MeshStandardMaterial({ color: '#FFE9D6', roughness: .9, side: T.BackSide }), g = new T.Group(), cap = new T.Group(), low = [];
  [[halves[0], cap], [halves[1], g]].forEach(([G, to]) => { const a = new T.Mesh(G, out), b = new T.Mesh(G, inn); a.castShadow = a.receiveShadow = true; to.add(a, b); if (to === g) low.push(a, b); }); g.add(cap);
  const crack = new T.Mesh(new T.TubeGeometry(new Way(), 420, .009, 5, false), new T.MeshBasicMaterial({ color: '#7d5a58' })), all = crack.geometry.index.count; crack.geometry.setDrawRange(0, 0); g.add(crack);
  return { g, cap, low, crack, out, split(k) { crack.geometry.setDrawRange(0, Math.floor(all * k / 30) * 30); },
    /* z: seconds since it broke, below 0 while it is whole */
    part(z, sink = 1.25) { const u = clamp(z / .9); crack.visible = z < 0; if (z < 0) { cap.position.set(0, 0, 0); cap.rotation.set(0, 0, 0); cap.scale.setScalar(1); low.forEach((m) => { m.position.y = 0; }); return; } cap.position.set(-.9 * u * 1.5, 2.1 * u - 1.1 * u * u + .4 * u, .2 * u); cap.rotation.set(.4 * u, 0, 2.7 * u); cap.scale.setScalar(max(.001, 1 - ease((z - .45) / .5))); low.forEach((m) => { m.position.y = -ease((z - .5) / .7) * sink; }); } };
}

/* say({ type: 'warm', step }) goes out four times on the way, and { type: 'hatched' } when it breaks. */
export function startEgg(R, say) {
  const S = new T.Scene(), cam = new T.PerspectiveCamera(17, 1, 1, 60), root = new T.Group();
  const soft = new T.HemisphereLight('#ffffff', '#f0c9b4', 1.9), sun = new T.DirectionalLight('#fff5e4', 2.3); sun.position.set(-2.4, 5, 4); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 5; sun.shadow.normalBias = .03; Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 3, bottom: -2 }); S.add(soft, sun, root);
  const E = eggShape(), egg = E.g, crack = E.crack, cap = E.cap; root.add(egg);
  /* a round cut of the tank's sand to stand on */
  let y = -1.86; [...SAND, '#FFF0D2'].forEach((c, i) => { const h = [.12, .17, .11, .18, .2][i], m = new T.Mesh(new T.CylinderGeometry(.86, .86, h, 72), new T.MeshStandardMaterial({ color: c, map: K.grain(), roughness: 1 })); m.position.y = y + h / 2; y += h; m.receiveShadow = true; root.add(m); }); const heap = new T.Mesh(new T.SphereGeometry(.66, 40, 20), new T.MeshStandardMaterial({ color: '#FFF0D2', map: K.grain(), roughness: 1 })); heap.scale.y = .28; heap.position.y = y - .02; heap.receiveShadow = true; root.add(heap);
  const bits = new T.InstancedMesh(new T.SphereGeometry(.05, 10, 8), new T.MeshStandardMaterial({ roughness: .5 }), 46), M = new T.Matrix4(); for (let i = 0; i < 46; i++) bits.setColorAt(i, new T.Color([...SAND, '#F58FB0', '#ffffff'][i % 6])); bits.frustumCulled = false; root.add(bits);
  const glow = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), r = x.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(.35, 'rgba(255,244,210,.5)'); r.addColorStop(1, 'rgba(255,240,200,0)'); x.fillStyle = r; x.fillRect(0, 0, 128, 128); const s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false })); s.position.set(0, .1, -.2); return s; })(); root.add(glow);
  /* what the animal looks like through the shell when the egg is warm */
  const mask = new T.WebGLRenderTarget(320, 320, { samples: 4 }), shade = new T.Sprite(new T.SpriteMaterial({ map: mask.texture, color: '#a63c22', transparent: true, depthTest: false, depthWrite: false })); shade.renderOrder = 5; shade.scale.setScalar(1.5); root.add(shade);
  function outline(kind, age) { const p = K.makePal(kind, age, false, 1.7), Q = new T.Scene(), f = new T.MeshBasicMaterial({ color: '#fff' }); p.step(1, 1); p.g.rotation.y = -.12; Q.add(p.g); Q.overrideMaterial = f; p.g.updateMatrixWorld(true); const box = new T.Box3().setFromObject(p.g), c = box.getCenter(new T.Vector3()), r = box.getSize(new T.Vector3()).length() * .5, o = new T.OrthographicCamera(-r, r, r, -r, -9, 9); o.position.set(c.x, c.y, c.z + 1); o.lookAt(c); R.setRenderTarget(mask); R.setClearColor('#fff', 0); R.clear(); R.render(Q, o); R.setRenderTarget(null); }
  const WARM = .42, COOL = .05, NUDGE = .2;   // a finger warms it in under three seconds, and it cools slowly
  let heat = 0, step = 0, held = false, pal = null, t = 0, open = -1, night = 0, wantNight = 0;
  function lay(kind, age) { if (pal) { root.remove(pal.g); pal.g.traverse((m) => m.geometry && m.geometry.dispose()); } pal = K.makePal(kind, age, false, 1.7); pal.mid = pal.mid || 0; root.add(pal.g); open = -1; heat = step = 0; held = false; egg.visible = true; outline(kind, age); }
  function crackOpen() { if (open >= 0) return; open = t; heat = 1; say({ type: 'hatched' }); }
  /* A single tap warms it a little too, so nobody has to be able to hold. */
  function hold(on) { if (on && !held && open < 0) heat = min(1, heat + NUDGE); held = on; }
  /* move is 1, or less for people who asked for less motion. room: the free part of the window, from 0 to 1. The words end at its top. */
  function draw(dt, w, h, move, { top, left = 0, right = 1 }) {
    if (!pal) return; t += dt; night = lerp(night, wantNight, dt ? 1 - exp(-dt * 3) : 1);
    soft.intensity = lerp(1.9, 1.35, night); soft.color.set('#ffffff').lerp(BLUE, night); soft.groundColor.set('#f0c9b4').lerp(PLUM, night); sun.intensity = lerp(2.3, 1.5, night);
    if (open < 0) { heat = heat >= 1 ? 1 : clamp(heat + dt * (held ? WARM : -COOL)); const s = Math.floor(heat * 5); if (s > step) say({ type: 'warm', step: s }); step = s; if (heat >= 1) crackOpen(); }
    const warm = open < 0 ? heat : clamp(1 - (t - open) * 2), beat = .5 + .5 * sin(t * (3 + warm * 9) * move); E.out.emissiveIntensity = warm * (.5 + .22 * beat);
    shade.material.opacity = ease((warm - .12) / .5) * .62; shade.position.set(.02 * sin(t * 3) * move, -.1 + .03 * sin(t * 4.3) * move, .1); shade.material.rotation = .12 * sin(t * 2.6) * (1 + warm) * move;
    const shake = sin(t * 34) * .045 * warm * warm * (move < 1 ? 0 : 1), idle = open < 0 && move === 1 ? sin(t * 2.1) * .018 + (sin(t * .9) > .93 ? sin(t * 40) * .02 : 0) : 0; egg.rotation.set(0, -.5 + .06 * sin(t * .7) * move, shake + idle); egg.position.y = -.14 + abs(shake) * .3; E.split(ease((heat - .55) / .45));
    const z = open < 0 ? -1 : t - open, rise = ease((z - .25) / 1.1), out2 = ease((z - .5) / .7); E.part(z);
    const long = pal.long / pal.fit, s = 1.3 / long; pal.g.visible = z > .12; egg.visible = z < 1.15; pal.step(t * 5.4, t); pal.g.scale.setScalar(max(.001, s * ease((z - .1) / .7) * (1 + .12 * exp(-max(0, z - .8) * 5) * sin((z - .8) * 14) * move))); const ang = -.55 + (1 - rise) * -4.4 * (move < 1 ? 0 : 1) + sin(t * .5) * .35 * out2 * move; pal.g.rotation.y = ang; pal.g.position.set(-pal.mid * s * cos(ang) * rise, lerp(-.3, .12 + (pal.low - pal.high) * s / 2, rise) + .05 * sin(t * 1.6) * move, pal.mid * s * sin(ang) * rise);
    glow.material.opacity = z < 0 ? warm * .8 : clamp(z / .12) * lerp(1, .25 + night * .25, ease(z / 1.6)); glow.scale.setScalar(z < 0 ? 1.4 + warm * 1.9 + beat * .1 * warm : lerp(1.2, 4, ease(z / .5)));
    for (let i = 0; i < 46; i++) { const a = i * 2.4, v = .8 + (i * .618 % 1) * 1.1, up = 1.7 + (i * .7549 % 1) * 1.6, r = z < .05 || z > 2.2 || move < 1 ? 0 : (1 - ease((z - 1.2) / 1)) * (.7 + (i % 3) * .4); M.makeScale(r, r, r).setPosition(cos(a) * v * z * .8, .2 + up * z - 2 * z * z, sin(a) * v * z * .5 + .3); bits.setMatrixAt(i, M); } bits.instanceMatrix.needsUpdate = true;
    cam.aspect = w / h; const d = max(9.8, 13.1 * .42 / (cam.aspect * (right - left)) + .6), side = (left + right) / 2 - .5; cam.position.set(0, 1.5, d); cam.lookAt(0, -.38, 0); cam.clearViewOffset(); cam.updateMatrixWorld();
    const tip = (1 - V.set(0, .84, 0).project(cam).y) / 2, down = max(0, top - tip); if (down || side) cam.setViewOffset(w, h, -side * w, -down * h, w, h);   // on a short screen the egg would cover the words
    R.render(S, cam);
  }
  return { lay, hold, crackOpen, draw, night(v) { wantNight = +v; }, get heat() { return heat; }, get open() { return open >= 0; } };
}
