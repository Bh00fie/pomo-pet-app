/* The things on the sand. Half of them grew there: corals, plants, a starfish and an old jar. The other half sank: a living
   room fell off a boat long ago, and the reef moved in. The user picked this mix from five designs on 27 December 2026.
   Each shape is made the first time a tank needs it, and kept. */
import * as T from 'three';
import { K } from './kit.js';
import { along, ball, carve, clamp, egg, finger, hose, join, lerp, luck, melt, mix, noise, placed, ramp, rgb, sculpt, shape, step } from './sculpt.js';

const { sin, cos, PI, min, max, abs, hypot, sqrt, pow, atan2 } = Math;
const kept = {}, once = (name, make) => kept[name] || (kept[name] = make());
/* As few materials as possible, because everything that shares one is drawn in one go. The colours are in the shapes. */
const matte = (side = T.FrontSide) => new T.MeshStandardMaterial({ color: '#fff', roughness: .85, side }), shiny = () => new T.MeshStandardMaterial({ color: '#fff', roughness: .34, side: T.DoubleSide });
const green = () => { const m = K.plantMaterial('#fff', .9); m.roughness = .75; return m; };
const mesh = (name, make, m = matte()) => { const q = new T.Mesh(once(name, make), m); m.vertexColors = true; q.castShadow = q.receiveShadow = true; return q; };
const put = (o, x, y, z, turn = 0, size = 1) => { o.position.set(x, y, z); o.rotation.y = turn; o.scale.multiplyScalar(size); return o; };
const group = (...m) => { const g = new T.Group(); g.add(...m); return g; };

/* ---------- what grew there ---------- */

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
function staghorn(seed, colors, s = .0195) {
  const list = forks(seed, 5, 2, .21, .05), c = colors.map(rgb);
  return sculpt((x, y, z) => { let d = egg(x, y, z, [0, -.03, 0], [.17, .1, .17]); for (const s of list) d = melt(d, finger(x, y, z, s.a, s.b, s.ra, s.rb), .035); return d; }, [-.56, -.08, -.56, .56, .72, .56], s,
    (x, y, z) => { const t = near(list, x, y, z), g = .92 + .16 * noise(x * 26, y * 26, z * 26); return ramp(c, clamp(t * .8 + y * .28)).map((v) => v * g); });
}
/* The winding ridges of a brain coral come from many waves of one length crossing each other. */
function brain(r, seed) {
  const q = luck(seed), waves = Array.from({ length: 12 }, () => { const a = q() * PI * 2, h = q() * 2 - 1, s = sqrt(1 - h * h), k = 2 * PI / .082; return [cos(a) * s * k, h * k, sin(a) * s * k, q() * PI * 2]; });
  const wave = (x, y, z) => { let v = 0; for (const [a, b, c, p] of waves) v += cos(a * x + b * y + c * z + p); return v * .41; };
  const c = ['#8E4A2A', '#D98B2F', '#FFC45E', '#FFE0A0'].map(rgb);
  return sculpt((x, y, z) => { const d = egg(x, y, z, [0, .02, 0], r); return abs(d) > .04 ? d : d - .013 * Math.tanh(wave(x, y, z) * 2.2) + .006; }, [-r[0] - .03, -.05, -r[2] - .03, r[0] + .03, r[1] + .06, r[2] + .03], .0155,
    (x, y, z) => ramp(c, clamp(.12 + .55 * step(-.55, .6, wave(x, y, z)) + .4 * y / r[1])));
}
const tubes = () => sculpt((x, y, z) => { let d = 9; for (const [a, b, h, r] of [[.0, .0, .33, .062], [.1, .05, .22, .052], [-.03, .11, .16, .046]]) { const t = [a * 1.25, h, b * 1.25], o = finger(x, y, z, [a, -.05, b], t, r * .75, r); d = melt(d, max(o, y - h), .03); d = carve(d, finger(x, y, z, [a * 1.2, h * .45, b * 1.2], [a * 1.26, h + .05, b * 1.26], r * .5, r * .72), .012); } return d; }, [-.12, -.07, -.1, .22, .37, .22], .0155,
  (x, y, z, nx, ny) => mix(rgb('#7A3E6B'), rgb('#E9A0C4'), clamp(y * 2.6 + ny * .15)));

/* A ribbon of kelp with a wavy edge. */
function kelp(h, seed, count, c, foot = .06) {
  const r = luck(seed), pos = [], col = [], idx = [], N = 22, colors = c.map(rgb);
  for (let b = 0; b < count; b++) {
    const a = b / count * PI * 2 + r() * .8, H = h * (.62 + r() * .4), lean = .05 + r() * .13, w = .032 + r() * .02, tw = (r() - .5) * 2.2, ph = r() * 6, x0 = cos(a) * foot, z0 = sin(a) * foot, base = pos.length / 3;
    for (let i = 0; i <= N; i++) {
      const t = i / N, W = w * pow(sin(PI * min(1, t * .93 + .07)), .55), A = a + PI / 2 + tw * t, cx = x0 + cos(a) * lean * t * t + sin(t * 6 + ph) * .035 * t, cz = z0 + sin(a) * lean * t * t + cos(t * 5 + ph) * .035 * t, y = H * (t - .07 * t * t * t) - .03;
      for (const s of [-1, 0, 1]) { const f = s ? sin(t * 26 + s * 1.7 + ph) * .012 * (t > .06) : -.006; pos.push(cx + cos(A) * s * W - sin(A) * f, y, cz + sin(A) * s * W + cos(A) * f); col.push(...mix(ramp(colors, t * .85 + (s ? .15 : 0)), colors[0], s ? 0 : .35)); }
      if (i < N) for (const s of [0, 1]) { const o = base + i * 3 + s; idx.push(o, o + 1, o + 3, o + 1, o + 4, o + 3); }
    }
  }
  return shape(pos, null, col, idx);
}
/* Broad leaves that fall outwards, with a wavy edge and a rib. */
function rosette(count, long, wide, lift, wave, c, seed = 5) {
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
function starfish() {
  const arms = Array.from({ length: 5 }, (_, i) => { const a = i / 5 * PI * 2 + .3, b = a + [.35, -.2, .3, .42, -.3][i], up = i === 1 ? .07 : 0; return [[0, .035, 0], [cos(a) * .15, .032, sin(a) * .15], [cos(a) * .15 + cos(b) * .13, .012 + up, sin(a) * .15 + sin(b) * .13]]; }), c = ['#C8432E', '#F0733A', '#FFA24F'].map(rgb), dots = [];
  arms.forEach(([p, q, e]) => { for (let i = 1; i < 10; i++) { const t = i / 10, u = t < .5 ? t * 2 : t * 2 - 1, [m, n] = t < .5 ? [p, q] : [q, e], w = atan2(n[2] - m[2], n[0] - m[0]) + PI / 2, off = .034 * (1 - t * .75), x = lerp(m[0], n[0], u), z = lerp(m[2], n[2], u), y = lerp(m[1], n[1], u); dots.push([x, y, z, 1]); if (i < 8) dots.push([x + cos(w) * off, y, z + sin(w) * off, .8], [x - cos(w) * off, y, z - sin(w) * off, .8]); } });
  const dot = (x, z) => { let d = 9; for (const p of dots) d = min(d, hypot(x - p[0], z - p[2]) / p[3]); return d; };
  return sculpt((x, y, z) => { let d = 9; for (const [p, q, e] of arms) d = melt(d, min(finger(x, y * 1.25, z, p, q, .085, .055), finger(x, y * 1.25, z, q, e, .055, .021)), .05); return abs(d) < .03 && y > .02 ? d - .007 * step(.014, .003, dot(x, z)) : d; }, [-.33, -.05, -.33, .33, .16, .33], .0118,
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
    const [t, r] = at(x, y, z), o = out(x, y, z); let d = max(o, -(max((r - R(t)) * .8 + .042, -(t + .44))));
    for (const e of ears) for (let i = 0; i < 3; i++) d = melt(d, finger(x, y, z, e[i], e[i + 1], .024, .024), .02);
    const j = .05 * noise(x * 9, y * 9, z * 9) + .022 * noise(x * 23 + 5, y * 23, z * 23); return max(d, -min(ball(x, y, z, hole2, .185 + j), 9));
  }, [-.6, -.04, -.5, .62, .62, .5], .0195, (x, y, z, nx, ny) => {
    const [t, r] = at(x, y, z), inside = r < R(t) - .034, n = noise(x * 7, y * 7, z * 7), f = noise(x * 30, y * 30, z * 30); let c = mix(rgb('#A9512F'), rgb('#D9804E'), clamp(n * .9 + f * .25));
    if (inside) return mix(c, rgb('#5E2B22'), .55);
    const band = (a, b) => t > a && t < b; if (r > .1 && (band(.03, .07) || band(-.02, .005) || band(-.33, -.29))) c = rgb('#54282A');
    return mix(c, rgb('#F2DCC2'), step(.55, .8, noise(x * 5 + 3, y * 5, z * 5) * .75 + ny * .28) * .75);
  });
}
/* A water lily pad: a notch, veins, and an edge that turns up. */
function lily(c = ['#2F7D4A', '#6FB65A', '#C9D77A']) {
  const pos = [], col = [], idx = [], N = 46, S = 7, gap = .34, [a0, a1, a2] = c.map(rgb);
  for (let i = 0; i <= N; i++) for (let j = 0; j <= S; j++) { const u = i / N, s = j / S, a = gap / 2 + u * (PI * 2 - gap), r = s * (1 + .035 * sin(a * 7)), v = abs(((u * 13) % 1) - .5) * 2; pos.push(cos(a) * r, .13 * pow(s, 7) + .02 * (1 - v) * s, sin(a) * r); col.push(...mix(mix(a0, a1, s * .75 + .1 * v), a2, max(step(.75, 1, v) * .6 * (s > .06), step(.93, 1, s) * .8))); if (i < N && j < S) { const o = i * (S + 1) + j; idx.push(o, o + S + 1, o + 1, o + 1, o + S + 1, o + S + 2); } }
  return shape(pos, null, col, idx);
}
function flower(c = ['#F48FB4', '#FFE3EE']) { const g = rosette(9, .42, .13, .34, 0, c, 3); return g; }
/* ---------- what sank ---------- */

/* Everything turned on a wheel: a line that goes up on the outside and down on the inside, painted by how high and how far round. */
const turned = (line, paint, n = 56, wave = () => 1) => { const q = new T.SplineCurve(line.map(([r, y]) => new T.Vector2(r, y))), M = line.length * 4, pos = [], col = [], idx = []; for (let j = 0; j <= M; j++) { const p = q.getPoint(j / M), s = j / M; for (let i = 0; i <= n; i++) { const a = i / n * PI * 2, w = wave(a, s); pos.push(cos(a) * p.x * w, p.y, sin(a) * p.x * w); col.push(...paint(a, p.y, s, p.x)); if (i < n && j < M) { const o = j * (n + 1) + i; idx.push(o, o + n + 1, o + 1, o + 1, o + n + 1, o + n + 2); } } } const g = shape(pos, null, col, idx), N = g.attributes.normal; for (let j = 0; j <= M; j++) { const a = j * (n + 1), b = a + n; for (const k of ['X', 'Y', 'Z']) { const v = (N['get' + k](a) + N['get' + k](b)) / 2; N['set' + k](a, v); N['set' + k](b, v); } } return g; };
/* Where years of sand and water got to it. */
const old = (c, x, y, z, how = .5, moss = '#5E8F6A') => mix(c, rgb(moss), step(.6, .86, noise(x * 8 + 9, y * 8, z * 8) + .35 * (1 - clamp(y * 5))) * how);
const WHITE = '#FBF3E4', BLUE = '#2F5FA8';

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
  const g = turned([[.0, .0], [.035, .0], [.036, .1], [.045, .2], [.075, .31], [.15, .42], [.29, .5], [.375, .515], [.388, .528], [.372, .532], [.28, .522], [.135, .44], [.058, .32], [.026, .2], [.02, .1], [.0, .09]], (a, y, s, r) => { const rib = pow(abs(cos(a * n / 2)), 14); let k = ramp(c, clamp((s < .52 ? .28 : .1) + r * 1.75)); k = mix(k, rgb('#6E3B22'), rib * .55); if (r > .365) k = rgb('#8C4A22'); return old(k, cos(a) * r, y, sin(a) * r, .5, '#4FA08E'); }, 80, (a, s) => 1 + .07 * abs(sin(a * n / 2)) * pow(clamp(s < .5 ? s * 2 : 2 - s * 2), 3));
  const neck = hose([[0, .02, 0], [-.05, -.03, -.01], [-.13, -.05, -.02], [-.2, -.0, -.02], [-.22, .05, -.02]], () => .034, () => rgb('#8C4A22'), 10, 20);
  return join([placed(join([g, neck]), -.04, .08, -.04, .75, 1, .62, 0)]);
}
/* A green bottle, and kelp that found the way out. */
function bottle() { const paint = (a, y, s, r) => { let c = mix(rgb('#1E5E46'), rgb('#4C9A62'), clamp(y * 1.7)); const w = ((a / PI) % 2 + 2) % 2; if (y > .11 && y < .27 && s < .6 && w > .15 && w < 1.15) { c = rgb('#F6E3BC'); if (abs(y - .235) < .011 || abs(y - .135) < .008) c = rgb('#C4452F'); } if (y > .445 && y < .475) c = rgb('#2C7A55'); return old(c, cos(a) * r, y, sin(a) * r, .3, '#8FBF7A'); }; return turned([[0, 0], [.1, 0], [.12, .015], [.122, .1], [.122, .28], [.1, .35], [.052, .41], [.045, .45], [.058, .455], [.058, .478], [.046, .485], [.036, .47], [.034, .42], [.0, .38]], paint, 60); }
/* A rubber boot. Whoever lost it went home with one. */
function boot() {
  const c = ['#D98E1F', '#F7B92F', '#FFD766'].map(rgb), f = (x, y, z) => { let d = finger(x, y, z, [-.07, .1, 0], [-.075, .36, 0], .098, .115); d = melt(d, finger(x, y * 1.12, z, [-.06, .085, 0], [.14, .075, 0], .093, .088), .07); d = max(d, y - .37, -y + .02); d = min(d, max(abs(y - .345) - .024, hypot(x + .075, z) - .128)); const sole = max(min(finger(x, 0, z, [-.07, 0, 0], [.145, 0, 0], .108, .104)), abs(y - .012) - .03); d = min(d, max(sole, x > -.0 && x < .035 && y < .012 ? .02 : -9)); return max(d, -finger(x, y, z, [-.072, .15, 0], [-.076, .5, 0], .064, .087)); };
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
  const f = (x, y, z) => { const [s, u, h] = loc(x, y, z), r = hypot(s, u); let d = egg(s, h, u, [0, 0, 0], [.335, .27, .335]); d = max(d, -(h + .245)); for (let i = 0; i < 3; i++) d = melt(d, finger(x, y, z, sp[i], sp[i + 1], sr[i], sr[i + 1]), .03); for (let i = 0; i < 5; i++) d = melt(d, finger(x, y, z, hd[i], hd[i + 1], .027, .027), .012); d = melt(d, max(hypot(r - .185, h - .228) - .026, -9), .02); d = max(d, -egg(s, h, u, [0, 0, 0], [.282, .218, .282])); d = max(d, -max(r - .165, -(h - .1))); return max(d, -finger(x, y, z, sp[2], P(-.6, 0, .32), .014, .024)); };
  return sculpt(f, [-.62, -.04, -.5, .6, .72, .5], .0172, (x, y, z) => { const [s, u, h] = loc(x, y, z), r = hypot(s, u), a = atan2(u, s), inn = hypot(r / .335, h / .27) < .93 && r < .3; if (inn && h < .205) return mix(rgb('#E8D6BE'), rgb('#8E6B7A'), .45); let c = rgb('#2E9C92'); if (r < .345) { if (h > .2) c = rgb(WHITE); else if (h > .165) c = rgb('#E9573F'); else if (h > -.02 && h < .13) { const v = (h - .055) / .075, q = ((a / (PI * 2) * 9) % 1 + 1) % 1 - .5; c = rgb(WHITE); const l = hypot(q * 2.1, v * .92), an = atan2(v, q * 2); if (l < .55 + .22 * cos(an * 6)) c = rgb('#E9573F'); if (l < .24) c = rgb('#F2AE2E'); } else if (h > -.05) c = rgb('#E9573F'); } else c = rgb('#23857D'); return old(c, x, y, z, .55, '#CFE3C4'); });
}
function lid() { return turned([[0, .0], [.16, .0], [.17, .012], [.15, .03], [.08, .06], [.03, .068], [.026, .085], [.044, .105], [.03, .13], [0, .135]], (a, y, s, r) => (y > .075 ? rgb('#E9573F') : r > .14 ? rgb('#E9573F') : r > .09 && r < .12 ? rgb(WHITE) : rgb('#2E9C92')), 48); }

/* ---------- all of them, by their name in the shop (things.ts) ---------- */

const REDS = ['#8E1F3F', '#D93F55', '#FF7F6E', '#FFD0B8'], GOLDS = ['#A6521C', '#E98A2B', '#FFBE55', '#FFE9B0'];
const MAKE = {
  coral: () => mesh('coral', () => staghorn(31, REDS)),
  amber: () => group(mesh('brain', () => brain([.3, .24, .28], 11)), put(mesh('brain2', () => brain([.17, .14, .16], 23)), .3, 0, .2), put(mesh('tubes', tubes), -.3, 0, .22)),
  tall: () => mesh('kelp', () => kelp(.98, 9, 9, ['#1C5443', '#2F8A55', '#8FC765']), green()),
  weed: () => mesh('leaves', () => rosette(9, .36, .1, .34, .02, ['#2E7F4C', '#58B05A', '#E07F95'], 8), green()),
  star: () => mesh('star', starfish),
  pot: () => mesh('jar', amphora),
  cup() { const tea = put(mesh('tea', () => staghorn(31, REDS, .027)), 0, .13, .015, .4); tea.scale.set(.46, .74, .46); return group(mesh('cup', cup, shiny()), tea); },
  horn: () => group(put(mesh('horn', horn, shiny()), -.02, 0, -.04, 0, .84), put(mesh('gold', () => staghorn(12, GOLDS, .027)), -.24, -.02, .2, .6, .42), put(mesh('gold'), .27, -.02, .22, 2.4, .3)),
  bottle: () => group(put(mesh('bottle', bottle, shiny()), 0, -.02, 0, .4), put(mesh('kelp2', () => kelp(.56, 9, 7, ['#1C5443', '#2F8A55', '#8FC765'], .012), green()), 0, .42, 0)),
  boot: () => group(put(mesh('boot', boot, shiny()), 0, 0, 0, -.5), put(mesh('leaves2', () => rosette(9, .25, .07, .3, .014, ['#2E7F4C', '#58B05A', '#B5DB6B'], 8), green()), -.066, .32, -.036)),
  record() { const r = mesh('record', record, shiny()), s = put(mesh('star', starfish), .03, .042, 0, .5, .74); r.rotation.set(.08, 0, -.05); r.position.y = .03; s.rotation.x = .08; s.rotation.z = -.05; return group(r, s); },
  teapot() { const l = mesh('lid', lid, shiny()); l.position.set(.36, .1, .34); l.rotation.set(1.15, 0, -.5); return put(group(mesh('teapot', teapot, shiny()), l), 0, 0, 0, 0, .86); },
};
export const makeThing = (id) => MAKE[id]();
/* A lily pad on the water, with or without a flower. */
export const makePad = (flowers) => { const g = group(mesh('pad', lily, matte(T.DoubleSide))); if (flowers) g.add(put(mesh('flower', flower, matte(T.DoubleSide)), 0, .05, 0, 0, 1.25)); return g; };
/* How far from the middle of its square each one stands. The animals swim through the middle, so as far as fits inside the
   glass. A cave stands in the middle, and they swim over it. */
export const ASIDE = { coral: .12, amber: .1, tall: .2, weed: .18, star: .28, cup: .22, horn: .1, bottle: .26, boot: .24, record: .27 };
