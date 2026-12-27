/* 5. Things that sank: a living room fell off a boat long ago, and the reef moved in. */
import * as T from 'three';
import { ball, blade, carve, clamp, egg, finger, hose, join, lerp, luck, melt, mix, noise, painted, placed, ramp, rgb, sculpt, shape, step } from './sculpt.js';
import { REEF, group, mesh, once, put, rosette, skin, staghorn, starfish, swaying, kelp } from './reef.js';
const { sin, cos, PI, min, max, abs, hypot, sqrt, pow, atan2, floor } = Math;
/* Everything turned on a wheel: a line that goes up on the outside and down on the inside, painted by how high and how far round. */
const turned = (line, paint, n = 56, wave = () => 1) => { const q = new T.SplineCurve(line.map(([r, y]) => new T.Vector2(r, y))), M = line.length * 5, pos = [], col = [], idx = []; for (let j = 0; j <= M; j++) { const p = q.getPoint(j / M), s = j / M; for (let i = 0; i <= n; i++) { const a = i / n * PI * 2, w = wave(a, s); pos.push(cos(a) * p.x * w, p.y, sin(a) * p.x * w); col.push(...paint(a, p.y, s, p.x)); if (i < n && j < M) { const o = j * (n + 1) + i; idx.push(o, o + n + 1, o + 1, o + 1, o + n + 1, o + n + 2); } } } const g = shape(pos, null, col, idx), N = g.attributes.normal; for (let j = 0; j <= M; j++) { const a = j * (n + 1), b = a + n; for (const k of ['X', 'Y', 'Z']) { const v = (N['get' + k](a) + N['get' + k](b)) / 2; N['set' + k](a, v); N['set' + k](b, v); } } return g; };
/* Where years of sand and water got to it. */
const old = (c, x, y, z, how = .5, moss = '#5E8F6A') => mix(c, rgb(moss), step(.6, .86, noise(x * 8 + 9, y * 8, z * 8) + .35 * (1 - clamp(y * 5))) * how);
const glaze = () => skin({ roughness: .32 }), WHITE = '#FBF3E4', BLUE = '#2F5FA8', NAVY = '#26386E';

/* A cup on its saucer, painted by hand, with a red coral for tea. */
function cup() {
  const paint = (a, y, s, r) => { let c = rgb(WHITE); if (s < .5) { if (y > .262 && y < .29) c = rgb(BLUE); const u = ((a / (PI * 2) * 7) % 1 + 1) % 1 - .5, v = (y - .165) / .1, l = hypot(u * 2.4, v), an = atan2(v, u * 2.4); if (l < .62 + .26 * cos(an * 5)) c = rgb(BLUE); if (l < .2) c = rgb('#F2AE2E'); if (y < .05) c = rgb(BLUE); } else if (y > .26) c = rgb(BLUE); return old(c, cos(a) * r, y, sin(a) * r, .35); };
  const body = turned([[.0, .0], [.1, .0], [.115, .012], [.1, .035], [.135, .06], [.195, .12], [.225, .2], [.238, .285], [.24, .302], [.228, .3], [.215, .2], [.185, .13], [.1, .085], [.0, .08]], paint, 84), ear = hose([[.205, .245, 0], [.28, .265, 0], [.335, .21, 0], [.31, .13, 0], [.24, .1, 0], [.19, .112, 0]], (t) => .017 + .006 * abs(t - .5), () => rgb(WHITE), 10, 26);
  const dish = turned([[0, .0], [.14, .0], [.22, .02], [.33, .062], [.342, .075], [.33, .078], [.22, .037], [.14, .02], [0, .02]], (a, y, s, r) => old(r > .305 || (r > .2 && r < .215) || (r > .235 && r < .29 && cos(a * 16) > .35) ? rgb(BLUE) : rgb(WHITE), cos(a) * r, .06, sin(a) * r, .3), 72);
  return join([placed(join([body, ear]), .02, .045, 0, 0, 1, .1, -.13), placed(dish, 0, .0, 0, 0, 1, .06, -.09)]);
}
/* The horn of an old record player, open like a flower, with sand up to its neck. */
function horn() {
  const c = ['#6E3B22', '#C9822B', '#F5BE4B', '#FFE08A'].map(rgb), n = 8, wave = (a, s) => 1 + .055 * pow(sin(PI * s), 1.5) * abs(sin(a * n / 2)) * 1.0 - .02;
  const g = turned([[.0, .0], [.035, .0], [.036, .1], [.045, .2], [.075, .31], [.15, .42], [.29, .5], [.375, .515], [.388, .528], [.372, .532], [.28, .522], [.135, .44], [.058, .32], [.026, .2], [.02, .1], [.0, .09]], (a, y, s, r) => { const rib = pow(abs(cos(a * n / 2)), 14); let k = ramp(c, clamp((s < .52 ? .28 : .1) + r * 1.75)); k = mix(k, rgb('#6E3B22'), rib * .55); if (r > .365) k = rgb('#8C4A22'); return old(k, cos(a) * r, y, sin(a) * r, .5, '#4FA08E'); }, 96, (a, s) => 1 + .07 * abs(sin(a * n / 2)) * pow(clamp(s < .5 ? s * 2 : 2 - s * 2), 3));
  const neck = hose([[0, .02, 0], [-.05, -.03, -.01], [-.13, -.05, -.02], [-.2, -.0, -.02], [-.22, .05, -.02]], () => .034, () => rgb('#8C4A22'), 10, 20);
  return join([placed(join([g, neck]), -.04, .08, -.04, .75, 1, .62, 0)]);
}
/* A green bottle, and kelp that found the way out. */
function bottle() { const paint = (a, y, s, r) => { let c = mix(rgb('#1E5E46'), rgb('#4C9A62'), clamp(y * 1.7)); const w = ((a / PI) % 2 + 2) % 2; if (y > .11 && y < .27 && s < .6 && w > .15 && w < 1.15) { c = rgb('#F6E3BC'); if (abs(y - .235) < .011 || abs(y - .135) < .008) c = rgb('#C4452F'); } if (y > .445 && y < .475) c = rgb('#2C7A55'); return old(c, cos(a) * r, y, sin(a) * r, .3, '#8FBF7A'); }; return turned([[0, 0], [.1, 0], [.12, .015], [.122, .1], [.122, .28], [.1, .35], [.052, .41], [.045, .45], [.058, .455], [.058, .478], [.046, .485], [.036, .47], [.034, .42], [.0, .38]], paint, 60); }
/* A rubber boot. Whoever lost it went home with one. */
function boot() {
  const c = ['#D98E1F', '#F7B92F', '#FFD766'].map(rgb), f = (x, y, z) => { let d = finger(x, y, z, [-.07, .1, 0], [-.075, .36, 0], .098, .115); d = melt(d, finger(x, y * 1.12, z, [-.06, .085, 0], [.14, .075, 0], .093, .088), .07); d = max(d, y - .37, -y + .02); d = min(d, max(abs(y - .345) - .024, hypot(x + .075, z) - .128)); const sole = max(min(finger(x, 0, z, [-.07, 0, 0], [.145, 0, 0], .108, .104)), abs(y - .012) - .03); d = min(d, max(sole, x > -.0 && x < .035 && y < .012 ? .02 : -9)); return max(d, -finger(x, y, z, [-.072, .15, 0], [-.076, .5, 0], .072, .097)); };
  return sculpt(f, [-.24, -.04, -.16, .28, .42, .16], .0135, (x, y, z, nx, ny) => { const inside = hypot(x + .075, z) < .1 && y > .15 && (x + .075) * nx + z * 0 < 0 && y < .366; if (y < .043) return rgb('#7A3B2A'); if (y > .322 || abs(y - .3) < .007) return rgb('#E9573F'); if (inside) return rgb('#A86A1C'); return old(ramp(c, clamp(.3 + ny * .4 + y)), x, y, z, .4); });
}
/* A record, half in the sand. Its song is for the star now. */
function record() {
  const N = 90, rr = [0, .012, .05, .098, .1, .104, .13, .16, .19, .22, .25, .28, .3, .306, .3], pos = [], col = [], idx = []; const y = (j) => (j === rr.length - 1 ? -.008 : j === rr.length - 2 ? .0 : .009); rr.forEach((r, j) => { for (let i = 0; i <= N; i++) { const a = i / N * PI * 2; pos.push(cos(a) * r, y(j), sin(a) * r); let c = rgb('#2B182B'); const shine = pow(abs(sin(a + .5)), 26) * .55 + pow(abs(cos(a + .5)), 60) * .25; if (r < .099) c = j < 2 ? rgb('#2B182B') : rgb(cos(a * 1) > 0 ? '#E9573F' : '#F2AE2E'); else c = mix(j % 2 ? rgb('#3A2440') : c, rgb('#E7B9D6'), shine); col.push(...c); if (i < N && j < rr.length - 1) { const o = j * (N + 1) + i; idx.push(o, o + 1, o + N + 1, o + 1, o + N + 2, o + N + 1); } } });
  return shape(pos, null, col, idx);
}
/* A teapot on its side. The lid is gone, and the hole is a door. */
function teapot() {
  const ax = [.52, .28, .81].map((v) => v / hypot(.52, .28, .81)), A = new T.Vector3(...ax), side = new T.Vector3(1, 0, 0).addScaledVector(A, -A.x).normalize(), up = new T.Vector3().crossVectors(A, side).normalize(), mid = [0, .275, -.02], P = (s, u, h) => [mid[0] + side.x * s + up.x * u + ax[0] * h, mid[1] + side.y * s + up.y * u + ax[1] * h, mid[2] + side.z * s + up.z * u + ax[2] * h];
  const loc = (x, y, z) => { const a = x - mid[0], b = y - mid[1], c = z - mid[2]; return [a * side.x + b * side.y + c * side.z, a * up.x + b * up.y + c * up.z, a * ax[0] + b * ax[1] + c * ax[2]]; };
  const sp = [P(-.27, 0, -.1), P(-.4, 0, -.02), P(-.45, 0, .12), P(-.52, 0, .2)], sr = [.075, .055, .038, .034], hd = [[.25, .14], [.36, .17], [.45, .1], [.45, -.03], [.38, -.13], [.27, -.16]].map(([s, h]) => P(s, 0, h));
  const f = (x, y, z) => { const [s, u, h] = loc(x, y, z), r = hypot(s, u); let d = egg(s, h, u, [0, 0, 0], [.335, .27, .335]); d = max(d, -(h + .245)); for (let i = 0; i < 3; i++) d = melt(d, finger(x, y, z, sp[i], sp[i + 1], sr[i], sr[i + 1]), .03); for (let i = 0; i < 5; i++) d = melt(d, finger(x, y, z, hd[i], hd[i + 1], .027, .027), .012); d = melt(d, max(hypot(r - .185, h - .228) - .026, -9), .02); d = max(d, -egg(s, h, u, [0, 0, 0], [.3, .235, .3])); d = max(d, -max(r - .165, -(h - .1))); return max(d, -finger(x, y, z, sp[2], P(-.6, 0, .32), .014, .024)); };
  return sculpt(f, [-.62, -.04, -.5, .6, .72, .5], .0155, (x, y, z) => { const [s, u, h] = loc(x, y, z), r = hypot(s, u), a = atan2(u, s), inn = hypot(r / .335, h / .27) < .93 && r < .3; if (inn && h < .205) return mix(rgb('#E8D6BE'), rgb('#8E6B7A'), .45); let c = rgb('#2E9C92'); if (r < .345) { if (h > .2) c = rgb(WHITE); else if (h > .165) c = rgb('#E9573F'); else if (h > -.02 && h < .13) { const v = (h - .055) / .075, q = ((a / (PI * 2) * 9) % 1 + 1) % 1 - .5; c = rgb(WHITE); const l = hypot(q * 2.1, v * .92), an = atan2(v, q * 2); if (l < .55 + .22 * cos(an * 6)) c = rgb('#E9573F'); if (l < .24) c = rgb('#F2AE2E'); } else if (h > -.05) c = rgb('#E9573F'); } else c = rgb('#23857D'); return old(c, x, y, z, .55, '#CFE3C4'); });
}
function lid() { return turned([[0, .0], [.16, .0], [.17, .012], [.15, .03], [.08, .06], [.03, .068], [.026, .085], [.044, .105], [.03, .13], [0, .135]], (a, y, s, r) => (y > .075 ? rgb('#E9573F') : r > .14 ? rgb('#E9573F') : r > .09 && r < .12 ? rgb(WHITE) : rgb('#2E9C92')), 48); }
const inCup = () => { const m = put(mesh(once('r-stag', () => staghorn(31, ['#8E1F3F', '#D93F55', '#FF7F6E', '#FFD0B8']))), -.0, .13, .015, .4); m.scale.set(.46, .74, .46); return m; };
const both = (o) => skin({ side: T.DoubleSide, ...o });
export const SUNK = {
  off: .1,
  coral: (c) => (c ? group(put(mesh(once('k-horn', horn), both({ roughness: .5 })), -.02, .0, -.04, 0, .84), put(mesh(once('k-gold', () => staghorn(12, ['#A6521C', '#E98A2B', '#FFBE55', '#FFE9B0']))), -.24, -.02, .2, .6, .42), put(mesh(once('k-gold', () => 0)), .27, -.02, .22, 2.4, .3))
    : group(mesh(once('k-cup', cup), both({ roughness: .35 })), inCup())),
  weed: (h) => (h > .75 ? group(put(mesh(once('k-bottle', bottle), both({ roughness: .22 })), 0, -.02, 0, .4), put(mesh(once('k-kelp', () => kelp(.56, 9, 7, ['#1C5443', '#2F8A55', '#8FC765'], .012)), swaying(.9, { side: T.DoubleSide })), 0, .42, 0))
    : group(put(mesh(once('k-boot', boot), skin({ roughness: .4 })), 0, 0, 0, -.5), put(mesh(once('k-leaf', () => rosette(9, .25, .07, .3, .014, ['#2E7F4C', '#58B05A', '#B5DB6B'], 8)), swaying(.9, { side: T.DoubleSide })), -.066, .32, -.036))),
  star: () => { const r = mesh(once('k-record', record), both({ roughness: .28 })); r.rotation.set(.08, 0, -.05); r.position.y = .03; const s = mesh(once('r-star', starfish)); put(s, .03, .042, 0, .5, .74); s.rotation.x = .08; s.rotation.z = -.05; return group(r, s); },
  pot: () => { const l = mesh(once('k-lid', lid), both({ roughness: .32 })); l.position.set(.36, .1, .34); l.rotation.set(1.15, 0, -.5); return put(group(mesh(once('k-pot', teapot), glaze()), l), 0, 0, 0, 0, .86); },
  pad: REEF.pad,
  names: ['Teacup coral', 'Gramophone', 'Kelp in a bottle', 'Plant in a boot', 'Star on a record', 'Teapot'],
};
