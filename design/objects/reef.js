/* 1. Real reef: shapes taken from real corals, plants and an old jar. */
import * as T from 'three';
import { K } from './kit.js';
import { along, ball, carve, clamp, egg, finger, hose, lerp, luck, melt, mix, noise, painted, ramp, rgb, sculpt, shape, step } from './sculpt.js';
const { sin, cos, PI, min, max, abs, hypot, sqrt, pow, atan2, floor } = Math;
export const skin = (o) => new T.MeshStandardMaterial({ color: '#fff', vertexColors: true, roughness: .82, ...o });
export const mesh = (g, m = skin()) => { const q = new T.Mesh(g, m); q.castShadow = q.receiveShadow = true; return q; };
const kept = {}; export const once = (name, make) => kept[name] || (kept[name] = make());
export const put = (o, x, y, z, turn = 0, size = 1) => { o.position.set(x, y, z); o.rotation.y = turn; o.scale.multiplyScalar(size); return o; };
export const group = (...m) => { const g = new T.Group(); g.add(...m); return g; };
/* Green things sway with the water. */
export const swaying = (height, o = {}) => { const m = K.plantMaterial('#fff', height); m.vertexColors = true; m.roughness = .75; Object.assign(m, o); return m; };

/* A branch that keeps forking, thinner every time and always reaching for the light. */
function forks(seed, roots, deep, len, thick) {
  const r = luck(seed), out = [], up = new T.Vector3(0, 1, 0);
  const grow = (p, d, l, t, n, from) => {
    const q = p.clone().addScaledVector(d, l), to = from + 1 / (deep + 1); out.push({ a: p.toArray(), b: q.toArray(), ra: t, rb: t * .8, from, to });
    if (!n) return; const kids = n > 1 && r() < .35 ? 3 : 2, side = new T.Vector3(r() - .5, (r() - .5) * .4, r() - .5).cross(d).normalize();
    for (let i = 0; i < kids; i++) { const a = side.clone().applyAxisAngle(d, i / kids * PI * 2 + r() * .7), e = d.clone().multiplyScalar(1).addScaledVector(a, .62 + r() * .3).addScaledVector(up, .34).normalize(); grow(q, e, l * (.72 + r() * .22), t * .8, n - 1, to); }
  };
  for (let i = 0; i < roots; i++) { const a = i / roots * PI * 2 + r() * .5, s = .55 + r() * .35; grow(new T.Vector3(cos(a) * .05, -.05, sin(a) * .05), new T.Vector3(cos(a) * s, 1, sin(a) * s).normalize(), len * (.85 + r() * .3), thick, deep, 0); }
  return out;
}
const near = (list, x, y, z) => { let best = 9, at = 0; for (const s of list) { const h = along(x, y, z, s.a, s.b), d = hypot(x - lerp(s.a[0], s.b[0], h), y - lerp(s.a[1], s.b[1], h), z - lerp(s.a[2], s.b[2], h)) - lerp(s.ra, s.rb, h); if (d < best) { best = d; at = lerp(s.from, s.to, h); } } return at; };
export function staghorn(seed, colors) {
  const list = forks(seed, 5, 2, .21, .05), c = colors.map(rgb);
  return sculpt((x, y, z) => { let d = egg(x, y, z, [0, -.03, 0], [.17, .1, .17]); for (const s of list) d = melt(d, finger(x, y, z, s.a, s.b, s.ra, s.rb), .035); return d; }, [-.56, -.08, -.56, .56, .72, .56], .0165,
    (x, y, z) => { const t = near(list, x, y, z), g = .92 + .16 * noise(x * 26, y * 26, z * 26); return ramp(c, clamp(t * .8 + y * .28)).map((v) => v * g); });
}
/* The winding ridges of a brain coral come from many waves of one length crossing each other. */
function brain(r, seed) {
  const q = luck(seed), waves = Array.from({ length: 12 }, () => { const a = q() * PI * 2, h = q() * 2 - 1, s = sqrt(1 - h * h), k = 2 * PI / .082; return [cos(a) * s * k, h * k, sin(a) * s * k, q() * PI * 2]; });
  const wave = (x, y, z) => { let v = 0; for (const [a, b, c, p] of waves) v += cos(a * x + b * y + c * z + p); return v * .41; };
  const c = ['#8E4A2A', '#D98B2F', '#FFC45E', '#FFE0A0'].map(rgb);
  return sculpt((x, y, z) => { const d = egg(x, y, z, [0, .02, 0], r); return abs(d) > .04 ? d : d - .013 * Math.tanh(wave(x, y, z) * 2.2) + .006; }, [-r[0] - .03, -.05, -r[2] - .03, r[0] + .03, r[1] + .06, r[2] + .03], .0125,
    (x, y, z) => ramp(c, clamp(.12 + .55 * step(-.55, .6, wave(x, y, z)) + .4 * y / r[1])));
}
const tubes = () => sculpt((x, y, z) => { let d = 9; for (const [a, b, h, r] of [[.0, .0, .33, .062], [.1, .05, .22, .052], [-.03, .11, .16, .046]]) { const t = [a * 1.25, h, b * 1.25], o = finger(x, y, z, [a, -.05, b], t, r * .75, r); d = melt(d, max(o, y - h), .03); d = carve(d, finger(x, y, z, [a * 1.2, h * .45, b * 1.2], [a * 1.26, h + .05, b * 1.26], r * .5, r * .72), .012); } return d; }, [-.12, -.07, -.1, .22, .37, .22], .012,
  (x, y, z, nx, ny) => mix(rgb('#7A3E6B'), rgb('#E9A0C4'), clamp(y * 2.6 + ny * .15)));

/* A ribbon of kelp with a wavy edge. */
export function kelp(h, seed, count, c, foot = .06) {
  const r = luck(seed), pos = [], col = [], idx = [], N = 22, colors = c.map(rgb);
  for (let b = 0; b < count; b++) {
    const a = b / count * PI * 2 + r() * .8, H = h * (.62 + r() * .4), lean = .12 + r() * .2, w = .032 + r() * .02, tw = (r() - .5) * 2.2, ph = r() * 6, x0 = cos(a) * foot, z0 = sin(a) * foot, base = pos.length / 3;
    for (let i = 0; i <= N; i++) {
      const t = i / N, W = w * pow(sin(PI * min(1, t * .93 + .07)), .55), A = a + PI / 2 + tw * t, cx = x0 + cos(a) * lean * t * t + sin(t * 6 + ph) * .035 * t, cz = z0 + sin(a) * lean * t * t + cos(t * 5 + ph) * .035 * t, y = H * (t - .07 * t * t * t) - .03;
      for (const s of [-1, 0, 1]) { const f = s ? sin(t * 26 + s * 1.7 + ph) * .012 * (t > .06) : -.006; pos.push(cx + cos(A) * s * W - sin(A) * f, y, cz + sin(A) * s * W + cos(A) * f); col.push(...mix(ramp(colors, t * .85 + (s ? .15 : 0)), colors[0], s ? 0 : .35)); }
      if (i < N) for (const s of [0, 1]) { const o = base + i * 3 + s; idx.push(o, o + 1, o + 3, o + 1, o + 4, o + 3); }
    }
  }
  return shape(pos, null, col, idx);
}
/* Broad leaves that fall outwards, with a wavy edge and a rib. */
export function rosette(count, long, wide, lift, wave, c, seed = 5) {
  const r = luck(seed), pos = [], col = [], idx = [], N = 12, S = 6, colors = c.map(rgb);
  for (let b = 0; b < count; b++) {
    const a = b * 2.4 + r() * .4, L = long * (.72 + r() * .38), rise = lift * (1 - b / count * .55), base = pos.length / 3, ca = cos(a), sa = sin(a), ph = r() * 6;
    for (let i = 0; i <= N; i++) for (let j = 0; j <= S; j++) {
      const t = i / N, s = j / S * 2 - 1, W = wide * pow(sin(PI * pow(t, .8) * .97 + .03), .8) + .008, out = L * (t * .95), y = rise * sin(t * PI * .62) * 1.05 - .02 + abs(s) * W * .35 + sin(t * 17 + s * 3 + ph) * wave * abs(s) * t, x = out, z = s * W;
      pos.push(x * ca - z * sa, y, x * sa + z * ca); col.push(...mix(ramp(colors, abs(s) * .75 + t * .25), rgb('#E8F3B0'), abs(s) < .1 ? .3 : 0));
      if (i < N && j < S) { const o = base + i * (S + 1) + j; idx.push(o, o + 1, o + S + 1, o + 1, o + S + 2, o + S + 1); }
    }
  }
  return shape(pos, null, col, idx);
}
export function starfish() {
  const arms = Array.from({ length: 5 }, (_, i) => { const a = i / 5 * PI * 2 + .3, b = a + [.35, -.2, .3, .42, -.3][i], up = i === 1 ? .07 : 0; return [[0, .035, 0], [cos(a) * .15, .032, sin(a) * .15], [cos(a) * .15 + cos(b) * .13, .012 + up, sin(a) * .15 + sin(b) * .13]]; }), c = ['#C8432E', '#F0733A', '#FFA24F'].map(rgb), dots = [];
  arms.forEach(([p, q, e]) => { for (let i = 1; i < 10; i++) { const t = i / 10, u = t < .5 ? t * 2 : t * 2 - 1, [m, n] = t < .5 ? [p, q] : [q, e], w = atan2(n[2] - m[2], n[0] - m[0]) + PI / 2, off = .034 * (1 - t * .75), x = lerp(m[0], n[0], u), z = lerp(m[2], n[2], u), y = lerp(m[1], n[1], u); dots.push([x, y, z, 1]); if (i < 8) dots.push([x + cos(w) * off, y, z + sin(w) * off, .8], [x - cos(w) * off, y, z - sin(w) * off, .8]); } });
  const dot = (x, z) => { let d = 9; for (const p of dots) d = min(d, hypot(x - p[0], z - p[2]) / p[3]); return d; };
  return sculpt((x, y, z) => { let d = 9; for (const [p, q, e] of arms) d = melt(d, min(finger(x, y * 1.25, z, p, q, .085, .055), finger(x, y * 1.25, z, q, e, .055, .021)), .05); return abs(d) < .03 && y > .02 ? d - .007 * step(.014, .003, dot(x, z)) : d; }, [-.33, -.05, -.33, .33, .16, .33], .0098,
    (x, y, z, nx, ny) => mix(ramp(c, clamp(.25 + ny * .55 + hypot(x, z) * .6)), rgb('#FFF1D6'), ny > .1 ? step(.0125, .008, dot(x, z)) : 0));
}
/* An old jar for oil, lying where it sank. Its shoulder is broken open, and that is the way in. */
function amphora() {
  const line = [[-.5, .03], [-.46, .05], [-.36, .16], [-.2, .265], [-.02, .3], [.13, .27], [.22, .17], [.27, .095], [.4, .085], [.43, .115], [.47, .12]], R = (t) => { for (let i = 1; i < line.length; i++) if (t <= line[i][0]) { const [a, p] = line[i - 1], [b, q] = line[i], u = clamp((t - a) / (b - a)), s = u * u * (3 - 2 * u); return lerp(p, q, lerp(u, s, .5)); } return line[line.length - 1][1]; };
  const ax = [.93, .1, .35].map((v) => v / hypot(.93, .1, .35)), mid = [.02, .2, .0], at = (x, y, z) => { const a = x - mid[0], b = y - mid[1], c = z - mid[2], t = a * ax[0] + b * ax[1] + c * ax[2]; return [t, sqrt(max(0, a * a + b * b + c * c - t * t))]; };
  const side = new T.Vector3(...ax).cross(new T.Vector3(0, 1, 0)).normalize(), up = side.clone().cross(new T.Vector3(...ax)).normalize(), P = (t, r, a) => [0, 1, 2].map((i) => mid[i] + ax[i] * t + (side.getComponent(i) * cos(a) + up.getComponent(i) * sin(a)) * r), ears = [.5, .5 + PI].map((a) => [P(.12, .26, a), P(.2, .3, a), P(.33, .24, a), P(.385, .09, a)]);
  const hole = P(-.08, .33, .1 - PI * 0), hole2 = P(-.1, .3, 1.02);
  const out = (x, y, z) => { const [t, r] = at(x, y, z), d = (r - R(t)) * .8; return max(d, abs(t + .015) - .485); };
  return sculpt((x, y, z) => {
    const [t, r] = at(x, y, z), o = out(x, y, z); let d = max(o, -(max((r - R(t)) * .8 + .026, -(t + .44))));
    for (const e of ears) for (let i = 0; i < 3; i++) d = melt(d, finger(x, y, z, e[i], e[i + 1], .024, .024), .02);
    const j = .05 * noise(x * 9, y * 9, z * 9) + .022 * noise(x * 23 + 5, y * 23, z * 23); return max(d, -min(ball(x, y, z, hole2, .185 + j), 9));
  }, [-.6, -.04, -.5, .62, .62, .5], .0165, (x, y, z, nx, ny) => {
    const [t, r] = at(x, y, z), inside = r < R(t) - .016, n = noise(x * 7, y * 7, z * 7), f = noise(x * 30, y * 30, z * 30); let c = mix(rgb('#A9512F'), rgb('#D9804E'), clamp(n * .9 + f * .25));
    if (inside) return mix(c, rgb('#5E2B22'), .55);
    const band = (a, b) => t > a && t < b; if (r > .1 && (band(.03, .07) || band(-.02, .005) || band(-.33, -.29))) c = rgb('#54282A');
    return mix(c, rgb('#F2DCC2'), step(.55, .8, noise(x * 5 + 3, y * 5, z * 5) * .75 + ny * .28) * .75);
  });
}
/* A water lily pad: a notch, veins, and an edge that turns up. */
export function lily(c = ['#2F7D4A', '#6FB65A', '#C9D77A']) {
  const pos = [], col = [], idx = [], N = 46, S = 7, gap = .34, [a0, a1, a2] = c.map(rgb);
  for (let i = 0; i <= N; i++) for (let j = 0; j <= S; j++) { const u = i / N, s = j / S, a = gap / 2 + u * (PI * 2 - gap), r = s * (1 + .035 * sin(a * 7)), v = abs(((u * 13) % 1) - .5) * 2; pos.push(cos(a) * r, .13 * pow(s, 7) + .02 * (1 - v) * s, sin(a) * r); col.push(...mix(mix(a0, a1, s * .75 + .1 * v), a2, max(step(.75, 1, v) * .6 * (s > .06), step(.93, 1, s) * .8))); if (i < N && j < S) { const o = i * (S + 1) + j; idx.push(o, o + S + 1, o + 1, o + 1, o + S + 1, o + S + 2); } }
  return shape(pos, null, col, idx);
}
export function flower(c = ['#F48FB4', '#FFE3EE']) { const g = rosette(9, .42, .13, .34, 0, c, 3); return g; }
export const REEF = {
  off: .1,
  coral: (c) => (c ? group(mesh(once('r-brain', () => brain([.3, .24, .28], 11))), put(mesh(once('r-brain2', () => brain([.17, .14, .16], 23))), .3, 0, .2), put(mesh(once('r-tubes', tubes)), -.3, 0, .22)) : mesh(once('r-stag', () => staghorn(31, ['#8E1F3F', '#D93F55', '#FF7F6E', '#FFD0B8'])))),
  weed: (h) => (h > .75 ? mesh(once('r-kelp', () => kelp(.98, 9, 9, ['#1C5443', '#2F8A55', '#8FC765'])), swaying(.9, { side: T.DoubleSide })) : group(mesh(once('r-leaf', () => rosette(9, .36, .1, .34, .02, ['#2E7F4C', '#58B05A', '#E07F95'], 8)), swaying(.9, { side: T.DoubleSide })))),
  star: () => mesh(once('r-star', starfish)),
  pot: () => mesh(once('r-jar', amphora), skin({ roughness: .9 })),
  pad: (q) => { const g = group(mesh(once('r-lily', () => lily()), skin({ side: T.DoubleSide }))); if (q) { const f = mesh(once('r-flower', () => flower()), skin({ side: T.DoubleSide })); f.scale.setScalar(1.25); f.position.y = .05; g.add(f); } return g; },
  names: ['Staghorn coral', 'Brain coral', 'Kelp', 'Broad leaf', 'Starfish', 'Sunken jar'],
};
