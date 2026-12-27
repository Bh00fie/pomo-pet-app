/* 2. Soft and chubby: the same plump body as the animals, pressed out of one piece of clay. */
import * as T from 'three';
import { along, ball, blade, carve, clamp, egg, finger, hose, join, lerp, luck, melt, mix, noise, painted, ramp, rgb, sculpt, shape, step } from './sculpt.js';
import { group, mesh, once, put, skin, swaying } from './reef.js';
const { sin, cos, PI, min, max, abs, hypot, sqrt, pow, atan2, floor } = Math;
const soft = () => skin({ roughness: .62 });

/* A handful of fat fingers. Each tip is dimpled, like a thumb pressed into dough. */
function mitten() {
  const F = [[0, 0, .54, .125], [.2, .05, .36, .108], [-.19, .08, .42, .112], [.06, .2, .27, .1], [-.05, -.2, .38, .108], [.2, -.17, .23, .092], [-.24, -.14, .21, .09], [-.16, .24, .15, .08], [.26, .22, .13, .075]].map(([x, z, h, r]) => ({ a: [x * .55, 0, z * .55], b: [x * 1.28, h - r, z * 1.28], r })), c = ['#C93A5B', '#F0647A', '#FF9C9A', '#FFD9CC'].map(rgb);
  F.forEach((f) => { const d = [f.b[0] - f.a[0], f.b[1] - f.a[1], f.b[2] - f.a[2]], l = hypot(...d); f.tip = f.b.map((v, i) => v + d[i] / l * f.r * 1.02); });
  return sculpt((x, y, z) => { let d = egg(x, y, z, [0, .0, 0], [.27, .11, .25]); for (const f of F) d = melt(d, finger(x, y, z, f.a, f.b, f.r * .86, f.r), .055); for (const f of F) d = carve(d, ball(x, y, z, f.tip, f.r * .34), .05); return d; }, [-.46, -.06, -.42, .5, .58, .44], .0175,
    (x, y, z, nx, ny) => { let t = 9, k = 1; for (const f of F) { const d = ball(x, y, z, f.tip, 0) / f.r; if (d < t) { t = d; } } return mix(ramp(c, clamp(y * 1.35 + ny * .16)), rgb('#A92A4E'), step(.42, .2, t) * .75); });
}
/* Cushion corals: fat stalks, each with a frilled pillow on top. */
function cushions() {
  const C = [[-.04, .0, .4, .27, .1, .12], [.25, .12, .23, .18, .075, -.25], [-.2, .24, .15, .15, .065, .3]], c = ['#D9702B', '#FF9F3C', '#FFC766', '#FFE9B8'].map(rgb);
  const cap = (x, y, z, [px, pz, h, R, , tilt]) => { const u = x - px, w = z - pz, v = y - h - u * tilt * .35, a = atan2(w, u), r = R * (1 + .085 * sin(a * 7 + px * 20)); return [u, v, w, r]; };
  return sculpt((x, y, z) => { let d = 9; for (const q of C) { const [u, v, w, r] = cap(x, y, z, q), l = hypot(u, w); let e = egg(u, v + .16 * l * l / r, w, [0, 0, 0], [r, r * .4, r]) * .8; e = carve(e, ball(u, v - r * .52, w, [0, 0, 0], r * .3), .07); d = melt(d, melt(e, finger(x, y, z, [q[0] * .85, -.04, q[1] * .85], [q[0], q[2], q[1]], q[4] * 1.35, q[4] * .8), .05), .025); } return d; }, [-.4, -.05, -.36, .48, .58, .44], .0165,
    (x, y, z, nx, ny) => { let k = 0, best = 9; for (const q of C) { const [u, v, w, r] = cap(x, y, z, q), l = hypot(u, w) / r, e = abs(v) + max(0, l - 1.05); if (e < best && v > -r * .45) { best = e; k = ny > -.15 ? clamp(.62 + l * .4) + .12 * step(.35, .6, sin(atan2(w, u) * 14)) * step(.35, .8, l) : .12; } } return ramp(c, best > 8 ? clamp(y * .9 + .05) : k); });
}
/* Thick leaves like tongues, each with one soft fold and pale stripes. */
function tongues(list, c, stripe, bars) {
  const cs = c.map(rgb), pale = rgb(stripe);
  return join([sculpt((x, y, z) => egg(x, y, z, [0, -.02, 0], [.13, .07, .13]), [-.16, -.1, -.16, .16, .08, .16], .02, () => cs[0]), ...list.map(([a, out, h, w, curl]) => blade((t) => { const r = .03 + out * pow(t, 1.7) + curl * pow(max(0, t - .6) / .4, 2) * .09; return [cos(a) * r, h * (t - .1 * t * t * t) - .02 - curl * pow(max(0, t - .75) / .25, 2) * .02, sin(a) * r]; }, a,
    (t) => max(.002, w * pow(sin(PI * lerp(.2, 1, pow(t, .85))), .62)), (t) => max(.002, w * .5 * pow(sin(PI * lerp(.25, 1, pow(t, .9))), .6)),
    (t, x, y) => mix(mix(ramp(cs, t), pale, step(.3, .75, sin((t + abs(x) * .035) * bars)) * .62 * step(.08, .2, t) * step(1, .86, t)), cs[0], (1 - abs(x)) * .25 * (y > 0)), { crease: .28, steps: 34, sides: 14 }))]);
}
/* A pillow with five corners, asleep. */
function sleeper() {
  const tips = Array.from({ length: 5 }, (_, i) => { const a = i / 5 * PI * 2 - PI / 2; return [cos(a) * .235, .055 + (i === 0 ? .02 : 0), sin(a) * .235]; }), c = ['#E8892B', '#FFB23F', '#FFD37A'].map(rgb), ink = rgb('#5B2436');
  const body = (x, y, z) => { let d = egg(x, y, z, [0, .08, 0], [.15, .095, .15]); for (const t of tips) d = melt(d, finger(x, y, z, [0, .08, 0], t, .1, .056), .055); return d; };
  const g = sculpt(body, [-.33, -.03, -.33, .33, .22, .33], .0125, (x, y, z, nx, ny) => { let c0 = ramp(c, clamp(.2 + ny * .5 + hypot(x, z))); for (const s of [-1, 1]) { const u = x - s * .098, v = z - .03; c0 = mix(c0, rgb('#FF7D6B'), step(.045, .018, hypot(u, v)) * .75 * step(.2, .6, ny)); } for (const t of tips) { const l = hypot(...t), h = (x * t[0] + z * t[2]) / l / l * l; for (const q of [.16, .2, .235]) c0 = mix(c0, rgb('#FFEBC2'), step(.017, .009, hypot(x - t[0] / .235 * q, z - t[2] / .235 * q)) * step(.1, .5, ny)); } return c0; });
  const top = (x, z) => { let y = .25; for (let i = 0; i < 60; i++) y -= body(x, y, z) * .8; return y; }, line = (pts, r) => mesh(hose(pts.map(([x, z]) => [x, top(x, z) + r * .35, z]), () => r, () => ink, 7, 12), soft());
  const eye = (s) => line([-1, -.5, 0, .5, 1].map((t) => [s * .052 + t * .021, -.005 + (1 - t * t) * .016]), .0062), mouth = line([-1, 0, 1].map((t) => [t * .013, .043 + (1 - t * t) * .009]), .0052);
  return [mesh(g, soft()), eye(-1), eye(1), mouth];
}
/* A sea snail's empty house. The spiral grows by the same step every turn, as it does in a real one. */
function shell() {
  const turns = 3.1, M = 96, S = []; for (let i = 0; i <= M; i++) { const t = i / M, a = t * turns * PI * 2, k = pow(1.0, 1) * Math.exp((t - 1) * 2.55); S.push([cos(a) * .27 * k, .52 * (1 - k), sin(a) * .27 * k, .225 * k, t]); }
  const at = (x, y, z) => { let d = 9, t = 0; for (let i = 0; i < M; i++) { const p = S[i], s = S[i + 1], h = along(x, y, z, p, s), q = hypot(x - lerp(p[0], s[0], h), y - lerp(p[1], s[1], h), z - lerp(p[2], s[2], h)) - lerp(p[3], s[3], h); if (q < d) { d = q; t = lerp(p[4], s[4], h); } } return [d, t]; }, last = S[M], dir = [-sin(turns * PI * 2), 0, cos(turns * PI * 2)], mouth = [last[0] + dir[0] * .05, last[1], last[2] + dir[2] * .05], c = ['#B4576B', '#F2A08A', '#FFD9B0', '#FFF3DC'].map(rgb);
  const f = (x, y, z) => { let d = 9; for (const s of S) d = melt(d, hypot(x - s[0], y - s[1], z - s[2]) - s[3], .016); const u = x - mouth[0], v = y - mouth[1], w = z - mouth[2], h = u * dir[0] + w * dir[2], r = hypot(u - dir[0] * h, v, w - dir[2] * h); d = melt(d, hypot(r - .2, h - .06) - .036, .04); return carve(d, max(finger(x, y, z, [mouth[0] - dir[0] * .16 - .02, mouth[1], mouth[2] - dir[2] * .16], [mouth[0] + dir[0] * .3, mouth[1], mouth[2] + dir[2] * .3], .14, .19), -9), .02); };
  const g = sculpt(f, [-.36, -.25, -.4, .56, .62, .42], .0165, (x, y, z, nx, ny, nz) => { const [d, t] = at(x, y, z), u = x - mouth[0], v = y - mouth[1], w = z - mouth[2], h = u * dir[0] + w * dir[2], r = hypot(u - dir[0] * h, v, w - dir[2] * h); if (d < -.03) return mix(rgb('#E9849A'), rgb('#7E3352'), step(.05, -.18, h)); if (abs(r - .2) < .06 && h > .02) return rgb('#FFF1DC'); const s = sin(t * turns * PI * 2 * 4.5); return mix(ramp(c, clamp(1.1 - t * .3 + ny * .15)), rgb('#EE8C80'), step(-.1, .55, s) * .85); });
  return g;
}
function pillowPad() { const c = [rgb('#3E9A5B'), rgb('#7CC96B'), rgb('#C9EC9A')]; return sculpt((x, y, z) => { const r = hypot(x, z), a = atan2(z, x); const d = max(hypot(max(0, r - .9), y) - .1, -9); return carve(max(d, -9), max((abs(a) - .19) * r, .16 - r), .06) + .035 * step(.75, .1, r) * (y > 0 ? 1 : 0); }, [-1.06, -.16, -1.06, 1.06, .16, 1.06], .05, (x, y, z, nx, ny) => ramp(c, clamp(hypot(x, z) * .75 + (ny > .4 ? .18 * step(.5, .9, sin(atan2(z, x) * 9)) : -.2)))); }
function bud() { const c = ['#E8608E', '#FF9DBB', '#FFE6E6'].map(rgb); return join([[5, .1, .34, 0], [6, .2, .3, .5], [7, .33, .2, .2]].flatMap(([n, out, h, o], k) => Array.from({ length: n }, (_, i) => { const a = (i + o) / n * PI * 2; return blade((t) => { const r = .02 + out * sin(PI * .62 * t) * 1.05; return [cos(a) * r, h * t, sin(a) * r]; }, a, (t) => max(.002, .1 * pow(sin(PI * lerp(.12, 1, t)), .6)), (t) => max(.002, .04 * pow(sin(PI * lerp(.12, 1, t)), .6)), (t) => ramp(c, t * .8 + k * .1), { steps: 10, sides: 10, crease: .2 }); }))); }
const tall = [[.2, .1, .95, .088, .4], [1.7, .2, .74, .082, 1], [2.9, .16, .85, .085, -.6], [4.1, .26, .6, .078, 1.1], [5.2, .2, .78, .08, .8], [.95, .3, .42, .07, 1.3], [3.5, .3, .36, .066, 1]], low = Array.from({ length: 11 }, (_, i) => { const k = i / 11; return [i * 2.4, lerp(.06, .3, k), lerp(.38, .1, k), lerp(.085, .1, k), .5]; });
export const CHUBBY = {
  off: .1,
  coral: (c) => (c ? mesh(once('c-cush', cushions), soft()) : mesh(once('c-mitten', mitten), soft())),
  weed: (h) => (h > .75 ? mesh(once('c-tall', () => tongues(tall, ['#1F6F62', '#37A07C', '#86D08C'], '#C6EFA8', 34)), swaying(.9, { roughness: .62 })) : mesh(once('c-low', () => tongues(low, ['#3E8E5A', '#7CC47A', '#FF9FA8'], '#7CC47A', 0)), swaying(.9, { roughness: .62 }))),
  star: () => group(...once('c-star', sleeper).map((m) => m.clone())),
  pot: () => put(mesh(once('c-shell', shell), soft()), 0, .19, -.03, .3, 1.02),
  pad: (q) => { const g = group(put(mesh(once('c-pad', pillowPad), soft()), 0, 0, 0)); if (q) g.add(put(mesh(once('c-bud', bud), soft()), 0, .05, 0, 0, 1.15)); return g; },
  names: ['Mitten coral', 'Cushion coral', 'Tongue leaf', 'Fat leaf', 'Sleepy star', 'Snail shell'],
};
