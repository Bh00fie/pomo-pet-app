/* A small sculpting kit. A shape is a function that says how far a point is from the surface, so parts melt into each
   other like clay instead of sticking through each other. `sculpt` turns that into a mesh and paints it. */
import * as T from 'three';
const { min, max, abs, sqrt, hypot, floor, ceil } = Math;
export const clamp = (v, a = 0, b = 1) => min(b, max(a, v)), lerp = (a, b, t) => a + (b - a) * t, step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const rgb = (h) => new T.Color(h).toArray(), mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const ramp = (list, t) => { const n = clamp(t) * (list.length - 1), i = min(list.length - 2, floor(n)); return mix(list[i], list[i + 1], n - i); };
export const melt = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; }, carve = (a, b, k) => -melt(-a, b, k);
export const ball = (x, y, z, c, r) => hypot(x - c[0], y - c[1], z - c[2]) - r;
export const egg = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k = hypot(a, b, d), g = hypot(a / r[0], b / r[1], d / r[2]); return g ? k * (k - 1) / g : -min(...r); };
/* A finger from a to b that is ra thick at one end and rb at the other. */
export const along = (x, y, z, a, b) => { const u = b[0] - a[0], v = b[1] - a[1], w = b[2] - a[2]; return clamp(((x - a[0]) * u + (y - a[1]) * v + (z - a[2]) * w) / (u * u + v * v + w * w)); };
export const finger = (x, y, z, a, b, ra, rb) => { const h = along(x, y, z, a, b); return hypot(x - lerp(a[0], b[0], h), y - lerp(a[1], b[1], h), z - lerp(a[2], b[2], h)) - lerp(ra, rb, h); };
export const luck = (seed) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const hash = (i, j, k) => { let h = (i * 374761393 + j * 668265263 + k * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
export function noise(x, y, z) {
  const i = floor(x), j = floor(y), k = floor(z), s = (t) => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), w = s(z - k), e = (a, b, c) => hash(i + a, j + b, k + c);
  return lerp(lerp(lerp(e(0, 0, 0), e(1, 0, 0), u), lerp(e(0, 1, 0), e(1, 1, 0), u), v), lerp(lerp(e(0, 0, 1), e(1, 0, 1), u), lerp(e(0, 1, 1), e(1, 1, 1), u), v), w);
}
export function sculpt(f, [x0, y0, z0, x1, y1, z1], s, paint) {
  const nx = ceil((x1 - x0) / s) + 1, ny = ceil((y1 - y0) / s) + 1, nz = ceil((z1 - z0) / s) + 1, v = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), pos = [], nor = [], col = [], idx = [], e = s * .2;
  /* Far from the surface neighbouring points are skipped: the distance says how far it is safe to jump. */
  for (let k = 0, at = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx;) { const d = f(x0 + i * s, y0 + j * s, z0 + k * s); let n = abs(d) > s * 5 ? max(1, floor(abs(d) * .55 / s)) : 1; while (n-- && i < nx) { v[at++] = d; i++; } }
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], c = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let mask = 0; const o = i + nx * (j + ny * k); for (let q = 0; q < 8; q++) { c[q] = v[o + (q & 1) + (q & 2 ? nx : 0) + (q & 4 ? nx * ny : 0)]; if (c[q] < 0) mask |= 1 << q; }
    if (!mask || mask === 255) continue;
    let a = 0, b = 0, d = 0, n = 0; for (const [p, q] of E) if ((c[p] < 0) !== (c[q] < 0)) { const t = c[p] / (c[p] - c[q]); a += lerp(p & 1, q & 1, t); b += lerp((p >> 1) & 1, (q >> 1) & 1, t); d += lerp((p >> 2) & 1, (q >> 2) & 1, t); n++; }
    let x = x0 + (i + a / n) * s, y = y0 + (j + b / n) * s, z = z0 + (k + d / n) * s, g;
    for (let r = 0; r < 2; r++) { const u = f(x, y, z); g = [(f(x + e, y, z) - f(x - e, y, z)) / e / 2, (f(x, y + e, z) - f(x, y - e, z)) / e / 2, (f(x, y, z + e) - f(x, y, z - e)) / e / 2]; const m = g[0] * g[0] + g[1] * g[1] + g[2] * g[2] || 1; if (!r) { const w = clamp(u / m, -s * .5, s * .5); x -= g[0] * w; y -= g[1] * w; z -= g[2] * w; } }
    const l = hypot(...g) || 1; id[o] = pos.length / 3; pos.push(x, y, z); nor.push(g[0] / l, g[1] / l, g[2] / l); col.push(...paint(x, y, z, g[0] / l, g[1] / l, g[2] / l));
  }
  const quad = (a, b, d, g, flip) => { if (a < 0 || b < 0 || d < 0 || g < 0) return; if (flip) idx.push(a, d, b, a, g, d); else idx.push(a, b, d, a, d, g); }, X = 1, Y = nx, Z = nx * ny;
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = i + nx * (j + ny * k), a = v[o] < 0;
    if (a !== v[o + X] < 0) quad(id[o - Y - Z], id[o - Z], id[o], id[o - Y], !a);
    if (a !== v[o + Y] < 0) quad(id[o - X - Z], id[o - X], id[o], id[o - Z], !a);
    if (a !== v[o + Z] < 0) quad(id[o - X - Y], id[o - Y], id[o], id[o - X], !a);
  }
  return shape(pos, nor, col, idx);
}
export function shape(pos, nor, col, idx) {
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); if (col) g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); if (nor) g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); else g.computeVertexNormals(); g.userData.shared = true; return g;
}
/* Paint a ready-made three.js shape corner by corner. */
export function painted(g, paint) { const p = g.attributes.position, n = g.attributes.normal, c = []; for (let i = 0; i < p.count; i++) c.push(...paint(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i))); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.userData.shared = true; return g; }
/* A tube along points, with its own thickness and colour at every place. */
export function hose(points, thick, paint, sides = 9, steps = 26) {
  const q = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))), fr = q.computeFrenetFrames(steps, false), pos = [], nor = [], col = [], idx = [], P = new T.Vector3();
  for (let i = 0; i <= steps; i++) { const t = i / steps, r = thick(t), c = paint(t); q.getPointAt(t, P); for (let j = 0; j < sides; j++) { const a = j / sides * Math.PI * 2, u = Math.cos(a), w = Math.sin(a), N = fr.normals[i], B = fr.binormals[i], n = [N.x * u + B.x * w, N.y * u + B.y * w, N.z * u + B.z * w]; pos.push(P.x + n[0] * r, P.y + n[1] * r, P.z + n[2] * r); nor.push(...n); col.push(...c); if (i < steps) { const a0 = i * sides + j, a1 = i * sides + (j + 1) % sides; idx.push(a0, a1, a0 + sides, a1, a1 + sides, a0 + sides); } } }
  const e = pos.length / 3; q.getPointAt(1, P); const t = q.getTangentAt(1); pos.push(P.x + t.x * thick(1), P.y + t.y * thick(1), P.z + t.z * thick(1)); nor.push(t.x, t.y, t.z); col.push(...paint(1)); for (let j = 0; j < sides; j++) idx.push(steps * sides + j, steps * sides + (j + 1) % sides, e);
  return shape(pos, nor, col, idx);
}
/* A leaf with a real thickness: `at(t)` gives its middle, `turn` the way it faces, and it is wide, thick and creased as told. */
export function blade(at, turn, wide, thick, paint, { steps = 20, sides = 12, crease = 0, wave = () => 0, twist = () => 0 } = {}) {
  const pos = [], col = [], idx = [], P = new T.Vector3(), Q = new T.Vector3(), t0 = new T.Vector3(), S = new T.Vector3(), U = new T.Vector3();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, e = .01; P.set(...at(t)); Q.set(...at(min(1, t + e))); t0.set(...at(max(0, t - e))); t0.subVectors(Q, t0).normalize(); S.set(-Math.sin(turn), 0, Math.cos(turn)); S.addScaledVector(t0, -S.dot(t0)).normalize(); U.crossVectors(S, t0).normalize(); const tw = twist(t); if (tw) { S.applyAxisAngle(t0, tw); U.applyAxisAngle(t0, tw); }
    for (let j = 0; j < sides; j++) { const a = j / sides * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), u = x * wide(t), v = y * thick(t) - crease * (1 - abs(x)) * wide(t) + wave(t, x); pos.push(P.x + S.x * u + U.x * v, P.y + S.y * u + U.y * v, P.z + S.z * u + U.z * v); col.push(...paint(t, x, y)); if (i < steps) { const o = i * sides + j, n = i * sides + (j + 1) % sides; idx.push(o, o + sides, n, n, o + sides, n + sides); } }
  }
  return shape(pos, null, col, idx);
}
/* Several shapes in one, so a whole plant is a single mesh. */
export function join(list) {
  const pos = [], nor = [], col = [], idx = []; for (const g of list) { const at = pos.length / 3, p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); col.push(c ? c.getX(i) : 1, c ? c.getY(i) : 1, c ? c.getZ(i) : 1); } const k = (g.index || p).count; for (let i = 0; i < k; i++) idx.push(at + (g.index ? g.index.getX(i) : i)); }
  return shape(pos, nor, col, idx);
}
export const placed = (g, x = 0, y = 0, z = 0, turn = 0, size = 1, lean = 0, roll = 0) => { const c = g.clone(); c.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(lean, turn, roll, 'YXZ')), new T.Vector3(size, size, size))); return c; };
