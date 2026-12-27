/* A tank is a list of squares. Everything else is worked out from that list:
   where the glass goes, which way the fish swim, and where the next square can be added. */
import * as T from 'three';
import { K } from './kit.js';

  const C = (K.C = 1.3), { min, max, abs, round, sin, cos, PI, floor } = Math;
  const key = (i, j) => i + ',' + j, SIDES = [[1, 0], [0, 1], [-1, 0], [0, -1]];

  class Plan {
    constructor(cells) {
      this.cells = cells.map((c) => [...c]); this.set = new Set(cells.map((c) => key(...c))); const I = cells.map((c) => c[0]), J = cells.map((c) => c[1]);
      this.box = { x0: (min(...I) - .5) * C, x1: (max(...I) + .5) * C, z0: (min(...J) - .5) * C, z1: (max(...J) + .5) * C }; this.mid = [(this.box.x0 + this.box.x1) / 2, (this.box.z0 + this.box.z1) / 2]; this.loops = this.trace();
    }
    has(i, j) { return this.set.has(key(i, j)); }
    near(i, j) { return SIDES.filter(([a, b]) => this.has(i + a, j + b)).length; }
    /* Squares you could add next: they must share a side with the tank. */
    open() { const out = new Map(); this.cells.forEach(([i, j]) => SIDES.forEach(([a, b]) => { if (!this.has(i + a, j + b)) out.set(key(i + a, j + b), [i + a, j + b]); })); return [...out.values()]; }
    static joined(cells) { if (!cells.length) return false; const s = new Set(cells.map((c) => key(...c))), q = [cells[0]], seen = new Set([key(...cells[0])]); while (q.length) { const [i, j] = q.pop(); SIDES.forEach(([a, b]) => { const k = key(i + a, j + b); if (s.has(k) && !seen.has(k)) { seen.add(k); q.push([i + a, j + b]); } }); } return seen.size === s.size; }
    /* Walk round the outside. A side shared by two squares gets no glass. */
    trace() {
      const start = new Map(); this.cells.forEach(([i, j]) => { const a = [i - .5, j - .5], b = [i + .5, j - .5], c = [i + .5, j + .5], d = [i - .5, j + .5]; [[a, b, 0, -1], [b, c, 1, 0], [c, d, 0, 1], [d, a, -1, 0]].forEach(([p, q, x, y]) => { if (!this.has(i + x, j + y)) { const k = key(...p); if (!start.has(k)) start.set(k, []); start.get(k).push({ p, q, u: [q[0] - p[0], q[1] - p[1]] }); } }); });
      const loops = []; for (const list of start.values()) while (list.length) { const first = list.pop(), run = [first]; let e = first; for (;;) { const next = start.get(key(...e.q)); if (!next || !next.length) break; const r = [-e.u[1], e.u[0]]; let n = next.findIndex((f) => f.u[0] === r[0] && f.u[1] === r[1]); if (n < 0) n = 0; e = next.splice(n, 1)[0]; run.push(e); }
        const pts = []; run.forEach((e2, n) => { const b = run[(n + run.length - 1) % run.length]; if (b.u[0] !== e2.u[0] || b.u[1] !== e2.u[1]) pts.push({ x: e2.p[0] * C, z: e2.p[1] * C, u: b.u, v: e2.u, out: -b.u[1] === e2.u[0] && b.u[0] === e2.u[1] }); }); let area = 0; pts.forEach((p, n) => { const q = pts[(n + 1) % pts.length]; area += p.x * q.z - q.x * p.z; }); loops.push(Object.assign(pts, { hole: area < 0 })); }
      return loops;
    }
    /* The outline moved outwards by d, with rounded corners. fine > 0 also splits the straight parts. */
    line(loop, d = 0, r = 0, fine = 0) {
      const out = []; loop.forEach((p) => { const nu = [p.u[1], -p.u[0]], nv = [p.v[1], -p.v[0]], s = p.out ? 1 : -1, rr = max(0, r + d * s), x = p.x + d * (nu[0] + nv[0]), z = p.z + d * (nu[1] + nv[1]), cx = x - s * rr * (nu[0] + nv[0]), cz = z - s * rr * (nu[1] + nv[1]), n = r > 0 ? 7 : 1; for (let i = 0; i <= n; i++) { const a = i / n * PI / 2, nx = nu[0] * cos(a) + nv[0] * sin(a), nz = nu[1] * cos(a) + nv[1] * sin(a); out.push({ x: cx + s * rr * nx, z: cz + s * rr * nz, nx, nz }); } });
      if (!fine) return out; const o2 = []; out.forEach((p, i) => { const q = out[(i + 1) % out.length], L = Math.hypot(q.x - p.x, q.z - p.z), n = max(1, round(L / fine)); o2.push(p); for (let k = 1; k < n; k++) o2.push({ x: p.x + (q.x - p.x) * k / n, z: p.z + (q.z - p.z) * k / n, nx: q.nx, nz: q.nz }); }); return o2;
    }
    lines(d, r, fine) { return this.loops.map((l) => Object.assign(this.line(l, d, r, fine), { hole: l.hole })); }
    /* A closed route through the middle of the squares. Fish keep to one side of it, so they pass each other and never touch glass. */
    route(skip, lane = .2) {
      const list = skip ? this.cells.filter((c) => key(...c) !== key(...skip)) : this.cells, S = new Set(list.map((c) => key(...c))), seen = new Set(), walk = []; const go = ([i, j]) => { seen.add(key(i, j)); walk.push([i, j]); const o = (abs(i * 3 + j * 5)) % 4; for (let k = 0; k < 4; k++) { const [a, b] = SIDES[(k + o) % 4], n = [i + a, j + b]; if (S.has(key(...n)) && !seen.has(key(...n))) { go(n); walk.push([i, j]); } } }; go(list[0]); if (walk.length > 1) walk.pop();
      if (walk.length < 2) { const [i, j] = list[0], r = .3; return this.curve([[r, 0], [0, r], [-r, 0], [0, -r]].map(([a, b]) => [i * C + a, j * C + b])); }
      const pts = []; walk.forEach((c, n) => { const a = walk[(n + walk.length - 1) % walk.length], b = walk[(n + 1) % walk.length], u = [c[0] - a[0], c[1] - a[1]], v = [b[0] - c[0], b[1] - c[1]], x = c[0] * C, z = c[1] * C, pu = [-u[1] * lane, u[0] * lane], pv = [-v[1] * lane, v[0] * lane]; if (u[0] === -v[0] && u[1] === -v[1]) pts.push([x + pu[0], z + pu[1]], [x + u[0] * .3, z + u[1] * .3], [x + pv[0], z + pv[1]]); else pts.push(u[0] === v[0] && u[1] === v[1] ? [x + pu[0], z + pu[1]] : [x + pu[0] + pv[0], z + pu[1] + pv[1]]); }); return this.curve(pts);
    }
    curve(P) { const S = [], n = P.length, N = 14; for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n], c = P[(k + 2) % n], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], e = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2]; for (let i = 0; i < N; i++) { const t = i / N, q = 1 - t; S.push([q * q * m[0] + 2 * q * t * b[0] + t * t * e[0], q * q * m[1] + 2 * q * t * b[1] + t * t * e[1]]); } } const L = [0]; for (let i = 1; i <= S.length; i++) { const a = S[i - 1], b = S[i % S.length]; L.push(L[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); } const total = L[S.length]; return { total, at(s, out = [0, 0]) { s = ((s % total) + total) % total; let lo = 0, hi = S.length; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (L[m] <= s) lo = m; else hi = m; } const a = S[lo], b = S[(lo + 1) % S.length], f = (s - L[lo]) / (L[lo + 1] - L[lo] || 1); out[0] = a[0] + (b[0] - a[0]) * f; out[1] = a[1] + (b[1] - a[1]) * f; return out; } }; }
  }

  /* ---------- meshes from outlines ---------- */
  const build = (pos, nor, uv, idx) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; };
  /* Upright walls. low and high are heights, or functions of x and z. flip turns the wall to face inwards. */
  function walls(lines, low, high, flip) {
    const pos = [], nor = [], uv = [], idx = [], f = (h, p) => (typeof h === 'function' ? h(p.x, p.z) : h), s = flip ? -1 : 1; lines.forEach((l) => { let u = 0; l.forEach((p, i) => { const q = l[(i + 1) % l.length], L = Math.hypot(q.x - p.x, q.z - p.z); if (L < 1e-5) return; const k = pos.length / 3, a = f(low, p), b = f(high, p), c = f(low, q), d = f(high, q); pos.push(p.x, a, p.z, p.x, b, p.z, q.x, c, q.z, q.x, d, q.z); nor.push(p.nx * s, 0, p.nz * s, p.nx * s, 0, p.nz * s, q.nx * s, 0, q.nz * s, q.nx * s, 0, q.nz * s); uv.push(u, a, u, b, u + L, c, u + L, d); u += L; if (flip) idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); else idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }); }); return build(pos, nor, uv, idx);
  }
  /* A flat sheet with holes, at height y. */
  function sheet(lines, y, holes = []) {
    const outer = lines.filter((l) => !l.hole), inner = [...lines.filter((l) => l.hole), ...holes], clean = (l) => { const r = []; l.forEach((p) => { const q = r[r.length - 1]; if (!q || Math.hypot(q.x - p.x, q.y - p.z) > 1e-4) r.push(new T.Vector2(p.x, p.z)); }); if (r.length > 1 && r[0].distanceTo(r[r.length - 1]) < 1e-4) r.pop(); return r; }, pos = [], nor = [], uv = [], idx = [];
    outer.forEach((o, n) => { const A = clean(o), H = n ? [] : inner.map(clean), tri = T.ShapeUtils.triangulateShape(A, H), all = A.concat(...H), k = pos.length / 3; all.forEach((p) => { pos.push(p.x, y, p.y); nor.push(0, 1, 0); uv.push(p.x, p.y); }); tri.forEach(([a, b, c]) => { const P = all[a], Q = all[b], R = all[c], s = (Q.x - P.x) * (R.y - P.y) - (R.x - P.x) * (Q.y - P.y); if (s > 0) idx.push(k + a, k + c, k + b); else idx.push(k + a, k + b, k + c); }); }); return build(pos, nor, uv, idx);
  }
  function merge(list) { const pos = [], nor = [], uv = [], idx = []; list.forEach((g) => { const k = pos.length / 3; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array); for (const i of g.index.array) idx.push(i + k); }); return build(pos, nor, uv, idx); }
  /* A bar that follows the outline, from offset a (outside) to b (inside). */
  function band(plan, a, b, y0, y1, r = 0) { const g = []; plan.loops.forEach((l) => { const A = plan.line(l, a, r), B = plan.line(l, b, r); g.push(walls([A], y0, y1), walls([B], y0, y1, true)); const pos = [], nor = [], uv = [], idx = []; A.forEach((p, i) => { const q = B[i]; pos.push(p.x, y1, p.z, q.x, y1, q.z); nor.push(0, 1, 0, 0, 1, 0); uv.push(p.x, p.z, q.x, q.z); const k = i * 2, n = ((i + 1) % A.length) * 2; idx.push(k, k + 1, n, k + 1, n + 1, n); }); g.push(build(pos, nor, uv, idx)); }); return merge(g); }

  /* Averages every point with its neighbours, three times over, which is close to a real blur. Done by hand because
     Safari has no blur for canvases, so on an iPhone the shadow and the glow would have hard edges. */
  function blur(a, n, r) {
    let from = a, to = new Float32Array(n * n);
    for (let pass = 0; pass < 6; pass++) {
      const step = pass % 2 ? n : 1, across = pass % 2 ? 1 : n;
      for (let i = 0; i < n; i++) {
        let sum = 0; for (let j = 0; j <= r; j++) sum += from[i * across + j * step];
        for (let j = 0; j < n; j++) { to[i * across + j * step] = sum / (r * 2 + 1); if (j + r + 1 < n) sum += from[i * across + (j + r + 1) * step]; if (j - r >= 0) sum -= from[i * across + (j - r) * step]; }
      }
      [from, to] = [to, from];
    }
    return from;
  }

  /* A soft shadow in the shape of the tank. At night it is the light that falls on the table. */
  function shadow(plan, color, opacity, grow = .1, low = 0) {
    const n = 192, b = plan.box, W = max(b.x1 - b.x0, b.z1 - b.z0) + 3.4, k = n / W, dark = new Float32Array(n * n), pixels = new Uint8Array(n * n * 4);
    plan.cells.forEach(([i, j]) => {
      const x0 = round(((i - .5) * C - plan.mid[0] - grow) * k + n / 2), z0 = round(((j - .5) * C - plan.mid[1] - grow) * k + n / 2), size = round((C + grow * 2) * k);
      for (let z = z0; z < z0 + size; z++) dark.fill(1, z * n + x0, z * n + x0 + size);
    });
    const soft = blur(dark, n, max(1, round(.22 * k)));
    for (let i = 0; i < n * n; i++) { pixels.fill(255, i * 4, i * 4 + 3); pixels[((n - 1 - floor(i / n)) * n + i % n) * 4 + 3] = soft[i] * 255; }
    const map = new T.DataTexture(pixels, n, n); map.magFilter = map.minFilter = T.LinearFilter; map.needsUpdate = true;
    /* Only the part with a shadow on it. The empty rest would still cost time in every picture. */
    const over = grow + .95, wide = min(W, b.x1 - b.x0 + over * 2), deep = min(W, b.z1 - b.z0 + over * 2), flat = new T.PlaneGeometry(wide, deep), uv = flat.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, .5 + (uv.getX(i) - .5) * wide / W, .5 + (uv.getY(i) - .5) * deep / W);
    const m = new T.Mesh(flat, new T.MeshBasicMaterial({ map, color, transparent: true, opacity, depthWrite: false }));
    m.rotation.x = -PI / 2; m.position.set(plan.mid[0] - .14, low + .004, plan.mid[1] - .16); m.renderOrder = -5;
    return m;
  }
  Object.assign(K, { Plan, walls, sheet, band, shadow, key });
