/* The animals. Chubby, with big eyes, and each one is a single shape for the phone to draw.
   Every species is a record of numbers, and it changes as it grows: Fry, Juvenile, Elder. */
import * as T from 'three';
import { AGE_LENGTH as AGE, FULL_LENGTH as LONG } from '../../src/features/pet/sizes';
import { K } from './kit.js';

  const { col, lerp, clamp, ease } = K, { sin, cos, PI, min, max, abs, sqrt, pow, floor, hypot, sign, exp } = Math;
  const STAGE = { fry: 0, juvenile: 1, elder: 2 }, SIZE = [.47, .72, 1], EYE = [1.5, 1.2, 1], V = new T.Vector3(), Q = new T.Quaternion(), U = new T.Euler();

  /* ---------- building blocks ---------- */
  /* Collects triangles. Each corner has a colour, and how far and when it moves: [x, y, z, delay]. */
  const STILL = [0, 0, 0, 0];
  class Clay {
    constructor(q = 1) { this.q = q; this.p = []; this.c = []; this.m = []; this.i = []; this.k = []; this.keep = false; }
    few(n, least = 6) { return max(min(n, least), Math.round(n * this.q)); }   // fewer triangles for small or far away animals
    dot(p, c, m = STILL, a = 1) { this.p.push(p[0], p[1], p[2]); this.c.push(c.r, c.g, c.b, a); this.m.push(m[0], m[1], m[2], m[3]); this.k.push(this.keep); return this.k.length - 1; }
    grid(a, n, w, flip) { for (let i = 0; i < n; i++) for (let j = 0; j < w; j++) { const q = i * (w + 1) + j, A = a[q], B = a[q + 1], C = a[q + w + 1], D = a[q + w + 2]; if (flip) this.i.push(A, C, B, B, C, D); else this.i.push(A, B, C, B, D, C); } }
    /* A ball or an egg. c is a colour, or a function of the direction [x, y, z]. */
    ball(o, r, c, { rot, m, n = 14, w = 18, cut = 1, a } = {}) { n = this.few(n); w = this.few(w); const at = [], R = typeof r === 'number' ? [r, r, r] : r; if (rot) Q.setFromEuler(U.set(...rot)); for (let i = 0; i <= n; i++) for (let j = 0; j <= w; j++) { const f = i / n * PI * cut, g = j / w * PI * 2, d = [sin(f) * cos(g), cos(f), sin(f) * sin(g)]; V.set(d[0] * R[0], d[1] * R[1], d[2] * R[2]); if (rot) V.applyQuaternion(Q); const p = [o[0] + V.x, o[1] + V.y, o[2] + V.z]; at.push(this.dot(p, typeof c === 'function' ? c(d, p) : c, m ? (typeof m === 'function' ? m(p, d) : m) : STILL, a)); } this.grid(at, n, w); }
    /* A soft tube along a path. r is its thickness along the way, c a colour or a function of (how far, direction). */
    tube(path, r, c, { m, n = 14, w = 9, a } = {}) { n = this.few(n, 3); w = this.few(w, 5); const at = [], P = typeof path === 'function' ? path : curve(path), N = n + 4, A = new T.Vector3(), B = new T.Vector3(), X = new T.Vector3(), Y = new T.Vector3(); let side = null; for (let i = 0; i <= N; i++) { const end = i < 2 ? i / 2 : i > N - 2 ? (N - i) / 2 : 1, t = clamp((i - 2) / (N - 4)), p = P(t), q0 = P(max(0, t - .02)), q1 = P(min(1, t + .02)); A.set(q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2]).normalize(); if (!side) side = abs(A.y) > .9 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0); X.crossVectors(A, side).normalize(); Y.crossVectors(X, A).normalize(); side.copy(Y); const R = (typeof r === 'function' ? r(t) : lerp(r[0], r[1], t)) * sqrt(max(0, 1 - (1 - end) ** 2)), push = (1 - end) * (typeof r === 'function' ? r(t) : lerp(r[0], r[1], t)) * (i < 2 ? -1 : 1) * .8; for (let j = 0; j <= w; j++) { const g = j / w * PI * 2; B.set(0, 0, 0).addScaledVector(X, cos(g)).addScaledVector(Y, sin(g)); const d = [B.x, B.y, B.z]; at.push(this.dot([p[0] + B.x * R + A.x * push, p[1] + B.y * R + A.y * push, p[2] + B.z * R + A.z * push], typeof c === 'function' ? c(t, d) : c, m ? m(t) : STILL, a)); } } this.grid(at, N, w, true); }
    /* A puffy fin: P(s, t) gives a point, from the root (t = 0) to the edge (t = 1). */
    fin(P, c, { th = .045, m, nS = 14, nT = 6 } = {}) { nS = this.few(nS); nT = this.few(nT, 4); [1, -1].forEach((d) => { const at = []; for (let i = 0; i <= nS; i++) for (let j = 0; j <= nT; j++) { const s = i / nS, t = j / nT, p = P(s, t), es = s > .98 ? -.01 : .01, et = t > .98 ? -.01 : .01, a = P(s + es, t), b = P(s, t + et), x = (a[1] - p[1]) * (b[2] - p[2]) - (a[2] - p[2]) * (b[1] - p[1]), y = (a[2] - p[2]) * (b[0] - p[0]) - (a[0] - p[0]) * (b[2] - p[2]), z = (a[0] - p[0]) * (b[1] - p[1]) - (a[1] - p[1]) * (b[0] - p[0]), L = (hypot(x, y, z) || 1) * sign(es) * sign(et), q = d * th * sqrt(max(0, 1 - t * t)) * pow(sin(clamp(s, .02, .98) * PI), .4); at.push(this.dot([p[0] + x / L * q, p[1] + y / L * q, p[2] + z / L * q], c(s, t), m ? m(s, t) : STILL)); } this.grid(at, nS, nT, d < 0); }); }
    /* A body shaped along its length. rec.body holds [how far, top, bottom, width]. */
    loft(rec, paint, { n = 64, w = 26, round = .86, m } = {}) { n = this.few(n); w = this.few(w); const at = []; for (let i = 0; i <= n; i++) { const t = i / n, u = t * .55 + .45 * (t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t)); for (let j = 0; j <= w; j++) { const a = j / w * PI * 2, p = skinAt(rec, u, a, round); at.push(this.dot(p, paint(u, cos(a), sin(a), p), m ? m(u, p) : STILL)); } } this.grid(at, n, w, true); }

    /* ---------- faces ---------- */
    /* d is where the eye looks. lid is the colour of a droopy eyelid, for a fish that is unwell. */
    eye(o, r, d, lid) { const was = this.keep, L = hypot(...d), e = d.map((v) => v / L), at = (k, up = 0) => [o[0] + e[0] * r * k, o[1] + e[1] * r * k + up * r, o[2] + e[2] * r * k]; this.keep = true; this.ball(o, r, WHITE); this.ball(at(.38, .02), r * .74, INK); const s = sign(d[2]) || 1; this.ball([o[0] + e[0] * r * .86 + .16 * r, o[1] + e[1] * r * .8 + r * .46, o[2] + e[2] * r * .86 + s * .04 * r], r * .21, WHITE, { n: 8, w: 8 }); if (lid) this.ball([o[0], o[1] + r * .02, o[2]], r * 1.13, lid, { cut: .47 }); this.keep = was; }
    bead(o, r) { const was = this.keep; this.keep = true; this.ball(o, r, INK); this.ball([o[0] + r * .5, o[1] + r * .5, o[2] + sign(o[2]) * r * .45], r * .34, WHITE, { n: 8, w: 8 }); this.keep = was; }
    /* A small smile on the front. bow bends it round the face. */
    smile(o, w, lift, bow, sad) { const f = sad ? -.7 : 1; this.tube((t) => { const z = (t * 2 - 1); return [o[0] - bow * z * z, o[1] + lift * f * (z * z - .4), o[2] + z * w]; }, () => .013, MOUTH, { n: 10, w: 6 }); }
    blush(o, r, d = [1, 0, 0]) { this.ball(o, [r * (1 - abs(d[0]) * .75), r * .72, r * (1 - abs(d[2]) * .75)], BLUSH, { n: 8, w: 12 }); }
  }
  const WHITE = col('#ffffff'), INK = col('#15101F'), MOUTH = col('#5B1E33'), BLUSH = col('#FF9AA8');
  /* A smooth line through points, by share of the way along. Extra numbers after x, y, z are smoothed too. */
  function curve(P) { return (t) => { const n = P.length - 1, f = clamp(t) * n, i = min(n - 1, floor(f)), u = f - i, a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(n, i + 2)]; return b.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u)); }; }
  const along = (P, u, k) => { let i = 0; while (i < P.length - 2 && u > P[i + 1][0]) i++; const a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(P.length - 1, i + 2)], t = clamp((u - b[0]) / (c[0] - b[0])), m1 = (c[k] - a[k]) / (c[0] - a[0] || 1) * (c[0] - b[0]), m2 = (d[k] - b[k]) / (d[0] - b[0] || 1) * (c[0] - b[0]), t2 = t * t, t3 = t2 * t; return max(0, (2 * t3 - 3 * t2 + 1) * b[k] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * c[k] + (t3 - t2) * m2); };
  const skinAt = (B, u, a, e = .86) => { const y = cos(a), z = sin(a), r = along(B.body, u, y >= 0 ? 1 : 2) * B.h, q = along(B.body, u, 3) * B.w; return [B.len / 2 - u * B.len, r * sign(y) * pow(abs(y), e), q * sign(z) * pow(abs(z), e)]; };
  const soft = (d, w, e = .009) => 1 - ease((d - w + e) / (2 * e));

  /* ---------- movement and colour ---------- */
  const MOVE = 'uniform float uPh, uSw, uLen, uUp, uR, uTurn; attribute vec4 aM; float bend(float x){ float b = clamp((uLen * .5 - x) / uLen, 0., 1.7); return uSw * uLen * (pow(b, 1.7) * sin(uPh + b * 2.6) + .1 * sin(uPh + 1.)); }\n';
  const moving = (m, u) => { m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = MOVE + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float b = bend(position.x); transformed += aM.xyz * sin(uPh * uR + aM.w); transformed.z += b * (1. - uUp); transformed.y += b * uUp; float x = position.x; transformed.z += uTurn * x * x; transformed.x -= .667 * uTurn * uTurn * x * x * x; }'); }; m.customProgramCacheKey = () => 'pal'; return m; };
  const pale = col('#A7A296'), ill = (c) => { const l = c.r * .3 + c.g * .59 + c.b * .11; c.r = lerp(c.r, lerp(l, pale.r, .4), .78); c.g = lerp(c.g, lerp(l, pale.g, .4), .78); c.b = lerp(c.b, lerp(l, pale.b, .4), .8); return c; };

  /* Registered animals. build() fills the clay; the rest says how it moves and where in the tank it lives. */
  const PALS = {};
  function add(id, rec) { PALS[id] = { layer: 'swim', sway: 0, up: 0, rate: 1, tempo: 1, ...rec }; }
  /* Working out a shape is the slow part, so each one is worked out once and shared by every animal that uses it. */
  const SHAPES = new Map();
  function shapeOf(id, stage, sick, q) {
    const key = [id, stage, sick, q].join();
    if (SHAPES.has(key)) return SHAPES.get(key);

    const R = PALS[id], st = STAGE[stage], k = SIZE[st], clay = new Clay(q), glass = new Clay(q), c = new T.Color();
    const lid = sick ? ill(col(R.lid || R.color)).multiplyScalar(.82) : null;
    const extra = R.build({ clay, glass, st, sick, lid, eye: EYE[st], grow: [.6, .82, 1][st] }) || {};
    const lo = [9, 9, 9], hi = [-9, -9, -9], layers = [];

    [clay, glass].forEach((q, n) => {
      if (!q.i.length) return;
      for (let i = 0; i < q.p.length; i++) q.p[i] *= k;
      for (let i = 0; i < q.m.length; i++) if (i % 4 < 3) q.m[i] *= k;
      for (let i = 0; i < q.k.length; i++) {
        for (let a = 0; a < 3; a++) { lo[a] = min(lo[a], q.p[i * 3 + a]); hi[a] = max(hi[a], q.p[i * 3 + a]); }
        if (sick && !q.k[i]) { ill(c.setRGB(q.c[i * 4], q.c[i * 4 + 1], q.c[i * 4 + 2])); q.c[i * 4] = c.r; q.c[i * 4 + 1] = c.g; q.c[i * 4 + 2] = c.b; }
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(q.p, 3));
      geo.setAttribute('color', new T.Float32BufferAttribute(q.c, 4));
      geo.setAttribute('aM', new T.Float32BufferAttribute(q.m, 4));
      geo.setIndex(q.i); geo.computeVertexNormals(); geo.userData.shared = true;
      layers.push({ geo, clear: !!n });
    });

    const long = LONG[id] * AGE[st], shape = {
      k, layers, parts: extra.parts || [], long,
      high: max(0, hi[1]), low: max(0, -lo[1]), side: max(hi[2], -lo[2]), mid: (lo[0] + hi[0]) / 2,
      fit: long / max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]),   // turns the model into its real size
    };
    SHAPES.set(key, shape);
    return shape;
  }

  function make(id, stage, sick = false, q = 1) {
    const R = PALS[id], { k, layers, parts, ...size } = shapeOf(id, stage, sick, q), g = new T.Group(), body = new T.Group();
    const u = { uPh: { value: 0 }, uSw: { value: 0 }, uLen: { value: (R.len || 1) * k }, uUp: { value: R.up }, uR: { value: R.rate }, uTurn: { value: 0 } };
    g.add(body);
    /* A see-through part is drawn twice, first its inside and then its outside. three.js can do that by itself, but then it prepares both looks again for every picture. */
    layers.forEach(({ geo, clear }) => (clear ? [T.BackSide, T.FrontSide] : [T.DoubleSide]).forEach((side) => {
      const m = new T.Mesh(geo, moving(new T.MeshStandardMaterial({ vertexColors: true, roughness: clear ? .15 : .32, side, transparent: clear, depthWrite: !clear }), u));
      m.castShadow = !clear; m.renderOrder = clear ? 3 : 0; m.userData.clear = clear; body.add(m);
    }));
    const move = parts.map((f) => f(body, k)).filter(Boolean);
    return {
      ...size, g, size: k, layer: R.layer,
      /* Bends the body sideways, so a long animal follows a corner. */
      turn(c) { this.bent = u.uTurn.value = R.turn === false ? 0 : c * size.fit; },
      step(b, t = b / 5.4) {
        const p = b * R.tempo; u.uPh.value = p; u.uSw.value = R.sway * (sick ? .35 : 1);
        if (R.live) R.live(body, t, p, sick);
        move.forEach((f) => f(t, sick));
      },
    };
  }

  /* ---------- the first five ---------- */
  const FISH = {
    'coral-tetra': { name: 'Coral Tetra', note: 'Its stripe gets longer', ink: ['#E2674A', '#B23F31', '#FFD9B8', '#7DF3E8', '#FF9A6B'], len: .857, h: .276, w: .248, body: [[0, 0, 0, 0], [.03, .34, .36, .44], [.1, .64, .64, .76], [.24, .96, .94, 1], [.4, 1, 1, .98], [.6, .8, .8, .78], [.8, .46, .44, .42], [.94, .28, .28, .22], [1, .3, .3, .12]], tail: [.95, .46, (a) => .5 + .5 * pow(abs(a), 1.3)], back: [.3, .62, .24, .16, (s) => pow(sin(pow(s, .7) * PI), .7)], under: [.58, .82, .16, .12], side: [.32, .28, .2, .5] },
    'golden-koi': { name: 'Golden Koi', note: 'Grows patches and whiskers', ink: ['#F6B93B', '#E39A1F', '#FFF3DC', '#E4572A', '#FFE9BE'], len: 1.126, h: .336, w: .365, body: [[0, 0, 0, 0], [.03, .38, .36, .52], [.1, .68, .62, .86], [.24, .97, .9, 1], [.42, 1, 1, .97], [.62, .78, .8, .76], [.82, .45, .44, .4], [.95, .3, .3, .2], [1, .32, .32, .12]], tail: [.98, .56, (a) => .66 + .34 * pow(abs(a), 1.4)], back: [.28, .72, .24, .1, (s) => pow(sin(pow(s, .55) * PI), .65)], under: [.64, .84, .16, .12], side: [.28, .38, .28, .5] },
    'indigo-betta': { name: 'Indigo Betta', note: 'Its tail becomes a huge fan', ink: ['#3B31B8', '#271E86', '#6C5BE0', '#36D6D0', '#D05BE8'], len: .84, h: .258, w: .241, body: [[0, 0, 0, 0], [.03, .3, .34, .44], [.1, .6, .62, .78], [.24, .92, .94, 1], [.42, 1, 1, .98], [.64, .86, .88, .8], [.84, .62, .62, .46], [.96, .46, .46, .24], [1, .46, .46, .12]], tail: [1.4, .92, (a) => .93 + .07 * cos(a * 15.7)], back: [.3, .86, .42, .34, (s) => .55 + .45 * sin(s * PI * .9)], under: [.4, .94, .44, .34], side: [.3, .4, .17, .9] },
    'reef-shark': { name: 'Reef Shark', note: 'Its fin sticks out of the water', ink: ['#66808F', '#4C6473', '#F6F7F3', '#24313B', '#38505E'], len: 1.361, h: .312, w: .365, layer: 'top', body: [[0, 0, 0, 0], [.03, .22, .18, .38], [.1, .5, .36, .7], [.24, .88, .66, .98], [.4, 1, .84, 1], [.6, .76, .7, .74], [.8, .38, .4, .36], [.94, .2, .22, .2], [1, .22, .24, .12]], tail: [1.18, .66, (a) => (a > 0 ? .3 + .8 * pow(a, 1.25) : .3 + .42 * pow(-a, 1.2))], back: [.32, .56, .5, .3, (s) => pow(max(0, sin(pow(s, 1.5) * PI * .92)), 1.1)], under: [.72, .84, .12, .12], side: [.34, .52, .26, .75] },
    clownfish: { name: 'Clownfish', note: 'Gets one, two, then three bands', ink: ['#F3344E', '#C91F3C', '#FF7A66', '#FFFFFF', '#2A1626'], len: .89, h: .372, w: .321, body: [[0, 0, 0, 0], [.03, .38, .36, .52], [.1, .7, .66, .84], [.24, .98, .95, 1], [.42, 1, 1, .98], [.62, .84, .84, .76], [.82, .52, .52, .4], [.95, .38, .38, .2], [1, .4, .4, .12]], tail: [.9, .44, (a) => .94 - .1 * a * a], back: [.24, .82, .2, .06, (s) => (s < .55 ? .62 + .3 * sin(s / .55 * PI) : .7 + .5 * sin((s - .55) / .45 * PI))], under: [.6, .84, .18, .08], side: [.32, .3, .28, .45] },
  };
  /* What a point on the body looks like. u runs from nose to tail, y from 1 (back) to -1 (belly), z is the side. */
  function skin(id, I, st, u, y, z) {
    const [main, back, belly, mark, dark] = I, c = main.clone().lerp(back, clamp((y - .45) * 1.6) * .75).lerp(belly, ease((-y - .18) / .4) * .92);
    if (id === 'coral-tetra') c.lerp(mark, soft(abs(y - .32), .21, .07) * soft(.17 - u, 0, .02) * soft(u - [.45, .72, 1.01][st], 0, .03));
    if (id === 'golden-koi') { const spot = (a, b, r, s) => hypot((u - a) * 2.5, (y - b) * .62, s ? (z * s < -.25 ? .8 : 0) : 0) - r; c.lerp(mark, soft(min(spot(.12, 1, .3), st > 0 ? spot(.47, .9, .42, 1) : 9, st > 1 ? spot(.8, 1, .34, -1) : 9), 0, .03)); }
    if (id === 'indigo-betta') { c.lerp(col('#7A3FD6'), ease((u - .35) / .6) * .8); if (st > 0 && u > .28 && y > -.5 && sin(u * 58) * sin(y * 9 + floor(u * 18) * PI) > .62) c.lerp(mark, .8); }
    if (id === 'reef-shark') { c.copy(main).lerp(back, clamp((y - .3) * 1.4)).lerp(belly, soft(y + .08 - .07 * sin(u * 9), 0, .05)); }
    if (id === 'clownfish') [[.27, .062], [.56, .07], [.87, .05]].slice(0, st + 1).forEach(([a, w]) => { const d = abs(u - a - .02 * (1 - y * y)); c.lerp(dark, soft(d, w + .02)).lerp(mark, soft(d, w)); });
    return c;
  }
  Object.entries(FISH).forEach(([id, B]) => add(id, { name: B.name, note: B.note, len: B.len, sway: .1, rate: .55, layer: B.layer || 'swim', color: B.ink[0], build({ clay, st, sick, lid, eye }) {
    const I = B.ink.map(col), [main, , , mark, tip] = I, h1 = [1.2, 1.08, 1][st], fat = { ...B, len: B.len * (st ? 1 : .92), h: B.h * h1, w: B.w * h1 }, X = (u) => fat.len / 2 - u * fat.len, top = (u) => skinAt(fat, u, 0)[1], low = (u) => skinAt(fat, u, PI)[1], f = [.52, .78, 1][st], q = .78 * f, tq = .82 * f;
    clay.loft(fat, (u, y, z) => skin(id, I, st, u, y, z));
    const edge = { 'golden-koi': tip, 'indigo-betta': mark }[id] || tip, root = { 'golden-koi': col('#F3A02C'), 'indigo-betta': col('#6B35CF') }[id] || main, tone = (s, t, n = 9) => { const c = root.clone().lerp(edge, ease(t * 1.1 - .1)); if (id === 'clownfish') c.copy(t > .74 || s < .04 || s > .96 ? tip : main); if (id === 'reef-shark') c.copy(t > .7 ? mark : main); return c.offsetHSL(0, 0, .03 * sin(s * n * PI * 2) * t); };
    clay.fin((s, t) => { const a = lerp(-1, 1, s), g = a * B.tail[0], r = B.tail[1] * tq * B.tail[2](a) * t; return [X(.965) - cos(g) * r, sin(g) * r + a * top(.97) * .8 * (1 - t), 0]; }, (s, t) => tone(s, t, id === 'indigo-betta' ? 14 : 9), { nS: 30, m: (s, t) => [0, 0, .02 * t * t * tq, 0] });
    clay.fin((s, t) => { const v = clamp(s, .001, .999), u = lerp(B.back[0], B.back[1], s); return [X(u) - B.back[3] * q * t * t - .02 * t, top(u) * .93 + B.back[2] * q * B.back[4](v) * min(1, sin(v * PI) * 5) * t, 0]; }, tone);
    clay.fin((s, t) => { const u = lerp(B.under[0], B.under[1], s); return [X(u) - B.under[3] * q * t * t, low(u) * .93 - B.under[2] * q * pow(sin(clamp(s, .001, .999) * PI), .55) * t, 0]; }, tone);
    [1, -1].forEach((d) => { const b = skinAt(fat, B.side[0], PI * .62); clay.fin((s, t) => { const L = B.side[1] * q, e = sqrt(max(0, 1 - pow(t, 2.4))), a = (s - .5) * B.side[2] * q * (id === 'reef-shark' ? 1 - t * .82 : .55 + .75 * t * e) * (t > .98 ? .35 : 1); return [b[0] - a - L * t * B.side[3], b[1] - L * t * .28, d * (b[2] * .82 + L * t * .86)]; }, tone, { th: .036, nS: 10, m: (s, t) => [0, .11 * t * q, 0, 0] }); });
    if (id === 'reef-shark') [1, -1].forEach((d) => [.262, .298, .334].forEach((u) => clay.tube((t) => { const p = skinAt(fat, u + .008 * sin(t * PI), lerp(PI * .4, PI * .6, t)); return [p[0], p[1], d * (p[2] - .002)]; }, () => .0085, mark, { n: 8, w: 5 })));
    if (id === 'golden-koi' && st) [1, -1].forEach((d) => { const b = skinAt(fat, .045, PI * .66); clay.tube((t) => [b[0] - .1 * t + .05 * sin(t * 3), b[1] - .16 * t * (st === 2 ? 1.25 : .8), d * (b[2] + .16 * t)], [.013, .008], col('#FFF3DC'), { w: 6 }); });
    const r = .104 * eye * (id === 'reef-shark' ? .84 : 1), b = skinAt(fat, .2 - (id === 'reef-shark' ? .02 : 0), PI * .3); [1, -1].forEach((d) => clay.eye([b[0], b[1] - r * .2, d * (b[2] - r * .42)], r, [.6, .12, d * .75], lid)); const m = skinAt(fat, .035, PI * .6); clay.ball([m[0] + .012, m[1] + .01, 0], [.03 * eye, .036 * eye * (sick ? .6 : 1), .052 * eye], col('#7A2438').lerp(I[1], .3), { n: 8, w: 12 });
  } }));

  Object.assign(K, { PALS, LONG, AGE, addPal: add, makePal: make, palKit: { Clay, curve, skinAt, soft, ill, WHITE, INK } });
