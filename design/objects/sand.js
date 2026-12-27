/* 3. Made of sand: everything is packed from the coloured sand of the app, layer on layer. */
import * as T from 'three';
import { ball, blade, carve, clamp, egg, finger, join, lerp, luck, melt, mix, noise, placed, ramp, rgb, sculpt, step } from './sculpt.js';
import { flower, group, lily, mesh, once, put, skin, swaying } from './reef.js';
const { sin, cos, PI, min, max, abs, hypot, sqrt, pow, atan2, floor } = Math;
const dry = (o) => skin({ roughness: 1, ...o }), PLUM = '#74508C', RED = '#E9573F', GOLD = '#F2AE2E', TEAL = '#2E9C92', CREAM = '#FFE9C4', PINK = '#F58E78';
/* Sand poured in layers: each has its own thickness and never lies quite flat. */
const poured = (list, wob = .02) => { let top = 0; const L = list.map(([c, h]) => ({ c: rgb(c), top: (top += h) })); return (h, x, y, z) => { const v = h + (noise(x * 7 + 3, y * 2, z * 7) - .5) * wob * 2, g = .9 + .2 * noise(x * 71, y * 71, z * 71); let i = 0; while (i < L.length - 1 && v > L[i].top) i++; let c = L[i].c; if (i < L.length - 1) c = mix(c, L[i + 1].c, step(L[i].top - .009, L[i].top + .001, v)); return c.map((q) => q * g); }; };

/* Wet sand that runs through your fingers and stands: that is how you make coral on a beach. */
function dripped(seed, towers, sand) {
  const r = luck(seed), D = []; for (const [x, z, h, w] of towers) { let y = 0, cx = x, cz = z; while (y < h) { const t = y / h, R = w * (1 - t * .78) * (.84 + r() * .34); D.push([cx, y, cz, R, R * (.62 + r() * .3)]); y += R * .72; cx += (r() - .5) * R * .5; cz += (r() - .5) * R * .5; } D.push([cx, y, cz, w * .17, w * .3]); }
  return sculpt((x, y, z) => { let d = egg(x, y, z, [0, -.03, 0], [.29, .075, .27]); for (const b of D) { if (abs(x - b[0]) - b[3] > .1 || abs(z - b[2]) - b[3] > .1) { d = min(d, max(abs(x - b[0]), abs(z - b[2])) - b[3]); continue; } d = melt(d, egg(x, y, z, b, [b[3], b[4], b[3]]), .016); } return d; }, [-.44, -.06, -.42, .44, .72, .42], .0145, (x, y, z) => sand(y, x, y, z));
}
/* A shell pressed in a beach mould and stood on its edge. */
function fan(R, sand) {
  const n = 9, open = 1.12;
  return sculpt((x, y, z) => { const Y = y - .02, a = atan2(x, Y), r = hypot(x, Y), k = clamp(r / R), edge = abs(a) - open, rib = cos(a / open * PI * (n - .5)), rim = R * (1 + .035 * rib) , th = (.034 + .016 * rib * step(.12, .4, k)) * (1.15 - .4 * k), bow = .13 * R * sin(PI * clamp(k)) ; let d = max(abs(z - bow) - th, r - rim, edge * r); d = melt(d * .75, egg(x, y, z, [0, .02, .0], [.13 * R / .4, .055, .07]), .03); return d; }, [-R * 1.05, -.05, -.1, R * 1.05, R * 1.1, .17], R * .027, (x, y, z) => sand(hypot(x, y - .02) / R, x, y, z));
}
/* Dune grass: long thin leaves the wind has combed. */
const grass = (seed, n, tall, out, c) => { const r = luck(seed), cs = c.map(rgb); return Array.from({ length: n }, (_, i) => { const a = i * 2.4 + r(), h = tall * (.55 + r() * .5), o = out * (.45 + r() * .75), w = .011 + r() * .007, x0 = cos(a) * .05 * r(), z0 = sin(a) * .05 * r(), g = .88 + r() * .24; return blade((t) => { const q = o * pow(t, 1.9); return [x0 + cos(a) * q, h * (t - .3 * pow(t, 3) * o / .3) - .03, z0 + sin(a) * q]; }, a, (t) => max(.001, w * pow(1 - t, .5) * 1.5), (t) => .0045 * (1.1 - t), (t) => ramp(cs, t).map((v) => v * g), { steps: 9, sides: 5 }); }); };
const stalk = (a, o, h) => (t) => { const q = o * pow(t, 2.1); return [cos(a) * q, h * (t - .12 * t * t * t) - .03, sin(a) * q]; };
/* A feathered head is many small husks around the last part of the stalk. */
const head = (at, from, n, long, wide, c, seed) => { const r = luck(seed), cs = c.map(rgb), out = []; for (let i = 0; i < n; i++) { const k = i / n, t = lerp(from, .985, k), p = at(t), q = at(min(1, t + .01)), d = new T.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize(), a = i * 2.4, s = new T.Vector3(cos(a), 0, sin(a)), L = long * (.55 + .6 * sin(PI * lerp(.18, .97, k))), e = d.clone().multiplyScalar(.8).addScaledVector(s, wide * (1.1 - k * .55)).normalize(), g = .86 + r() * .28; out.push(blade((u) => [p[0] + e.x * L * u, p[1] + e.y * L * u - u * u * L * .16, p[2] + e.z * L * u], a, (u) => max(.001, .017 * sin(PI * lerp(.18, 1, u))), (u) => max(.001, .01 * sin(PI * lerp(.2, 1, u))), (u) => ramp(cs, k * .5 + u * .5).map((v) => v * g), { steps: 4, sides: 5 })); } return out; };
const stem = (at, c) => blade(at, 0, () => .0075, () => .0075, () => rgb(c), { steps: 10, sides: 5 });
const pampas = () => { const S = [[.4, .13, .98], [2.3, .24, .8], [4.4, .2, .88], [5.6, .3, .66]]; return join([...grass(7, 30, .62, .34, ['#1F6F66', '#3A9C82', '#C9C46A']), ...S.flatMap(([a, o, h], i) => { const at = stalk(a, o, h); return [stem(at, '#8FA65C'), ...head(at, .6, 62, .085, .75, ['#D98B4A', '#F7C987', '#FFF0D2'], 5 + i)]; })]); };
const hares = () => { const S = [[.2, .1, .5], [1.9, .22, .36], [3.4, .18, .43], [4.7, .26, .3], [5.7, .2, .4]]; return join([...grass(19, 34, .34, .3, ['#247468', '#4BA583', '#D6CB74']), ...S.flatMap(([a, o, h], i) => { const at = stalk(a, o, h); return [stem(at, '#9DB067'), ...head(at, .73, 46, .05, 1.15, ['#F5B08A', '#FFDDB5', '#FFF6E2'], 11 + i)]; })]); };
/* A star out of a mould: crisp edges, a ridge along each arm, and a crumbled foot. */
function star() {
  const sand = poured([[PLUM, .036], [RED, .046], [GOLD, .03], [CREAM, .022], [GOLD, .1]], .005), q = PI / 5;
  const f = (x, y, z) => { const r = hypot(x, z); let a = (atan2(z, x) + PI * 2 + .3) % (2 * q); a = abs(a - q); a = q - a; const u = r * cos(a), v = r * sin(a), O = .315, I = .15, ix = I * cos(q), iz = I * sin(q), nx = iz, nz = O - ix, l = hypot(nx, nz), e = ((u - O) * nx + v * nz) / l, top = .062 + clamp(-e / .13) * .105; return melt(max(e, y - top) - .012, max(hypot(x, y * 3.5, z) - .2, -.05), .02) * .85; };
  return sculpt((x, y, z) => max(f(x, y, z), -.03 - y), [-.36, -.05, -.36, .36, .21, .36], .0105, (x, y, z) => sand(y, x, y, z));
}
/* A sandcastle with a gate wide enough to swim through. */
function castle() {
  const sand = poured([[PLUM, .1], [RED, .11], [GOLD, .1], [TEAL, .085], [CREAM, .06], [PINK, .5]], .014), B = [[0, -.04, .27, .235, .44], [-.33, .1, .15, .125, .32], [.33, .08, .155, .125, .26], [.04, -.12, .125, .1, .66]];
  const bucket = (x, y, z, [px, pz, R0, R1, h], n) => { const u = x - px, w = z - pz, r = hypot(u, w), t = clamp(y / h); let d = max(r - lerp(R0, R1, t) - .014 * step(h - .115, h - .1, y), y - h); const a = atan2(w, u), notch = max(abs(((a / (PI * 2) * n) % 1 + 1) % 1 - .5) * (PI * 2 / n) * r - .021 * R1 / .2 - .008, h - .045 - y); d = max(d, -notch); return max(d, -max(r - R1 + .034, h - .075 - y)); };
  const gate = (x, y, z) => { const w = .125, v = max(0, y - .13); return max(hypot(x, v) - w, -.75 + z * 0); }, slit = (x, y, z, cx, cy, cz) => max(hypot(x - cx, max(0, abs(y - cy) - .028)) - .02, cz - z);
  const f = (x, y, z) => { let d = min(...B.map((b, i) => bucket(x, y, z, b, [9, 6, 6, 6][i]))); const wall = max(abs(z - .05) - .055, abs(x) - .33, y - .19); d = min(d, max(wall, -max(abs(((x * 8.5) % 1 + 1) % 1 - .5) / 8.5 - .024, .155 - y))); d = melt(d, egg(x, y, z, [0, -.03, 0], [.5, .06, .36]), .025); d = max(d, -gate(x, y, z)); d = max(d, -slit(x, y, z, .04, .53, -.1), -slit(x, y, z, -.33, .2, .1), -slit(x, y, z, .33, .16, .1)); return d * .85; };
  return sculpt(f, [-.54, -.05, -.4, .54, .72, .4], .0135, (x, y, z) => sand(y, x, y, z));
}
const flag = () => { const g = new T.Group(), p = mesh(new T.CylinderGeometry(.008, .008, .26, 6), dry({ color: '#8A5A3C', vertexColors: false })); p.position.set(.04, .73, -.12); const f = mesh(blade((t) => [t * .17, .8 - t * .035 + .014 * sin(t * 7), .02 * sin(t * 6)], PI / 2, () => .001, () => .001, () => rgb(RED)), dry({ side: T.DoubleSide })); const s = [], c = [], id = []; for (let i = 0; i <= 8; i++) { const t = i / 8, w = .05 * (1 - t); for (const k of [-1, 1]) { s.push(.04 + t * .19, .8 + k * w, -.12 + .016 * sin(t * 7)); c.push(...rgb('#E9573F')); } if (i < 8) id.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(s, 3)); G.setAttribute('color', new T.Float32BufferAttribute(c, 3)); G.setIndex(id); G.computeVertexNormals(); f.geometry = G; g.add(p, f); return g; };
export const SAND = {
  off: .1,
  coral: (c) => (c ? group(put(mesh(once('s-fan', () => fan(.46, poured([[RED, .22], [PINK, .12], [GOLD, .3], [CREAM, .05], [GOLD, .17], [CREAM, .4]], .012))), dry()), -.06, 0, -.06, .25), put(mesh(once('s-fan2', () => fan(.27, poured([[PLUM, .26], [RED, .28], [CREAM, .06], [PINK, .22], [CREAM, .4]], .012))), dry()), .24, 0, .17, -.35))
    : mesh(once('s-drip', () => dripped(77, [[0, 0, .6, .115], [.17, .06, .42, .095], [-.17, .05, .47, .1], [.05, .19, .3, .085], [-.06, -.18, .38, .095], [.2, -.14, .27, .08], [-.25, -.12, .22, .075], [-.17, .22, .19, .07], [.28, .19, .15, .06]], poured([[PLUM, .07], [RED, .15], [PINK, .09], [GOLD, .06], [CREAM, .06], [RED, .09], [CREAM, .5]], .014))), dry())),
  weed: (h) => (h > .75 ? mesh(once('s-pampas', pampas), swaying(.9, { roughness: .9 })) : mesh(once('s-hares', hares), swaying(.7, { roughness: .9 }))),
  star: () => mesh(once('s-star', star), dry()),
  pot: () => group(mesh(once('s-castle', castle), dry()), flag()),
  pad: (q) => { const g = group(mesh(once('s-lily', () => lily(['#1F7F78', '#4DB39A', '#F6CF6B'])), skin({ side: T.DoubleSide }))); if (q) g.add(put(mesh(once('s-flower', () => flower(['#F2AE2E', '#FFF3D6'])), skin({ side: T.DoubleSide })), 0, .05, 0, 0, 1.25)); return g; },
  names: ['Dripped sand', 'Pressed shells', 'Dune plume', 'Hare’s tail', 'Moulded star', 'Sandcastle'],
};
