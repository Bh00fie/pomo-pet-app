/* The tank: rounded glass, layers of sand, plants, and animals that follow the shape. Drag it to go all the way round.
   Nothing in here counts down. The clock does that. */
{
  const T = window.THREE, K = window.PomoTank, { Plan, C, col, lerp, clamp, ease } = K, { sin, cos, PI, min, max, abs, round, hypot, exp, atan2 } = Math;
  const LAYERS = ['#74508C', '#E9573F', '#F2AE2E', '#2E9C92', '#FFF0D2'], THICK = [.12, .18, .1, .2, .14], SAND = .82, WATER = 2.02, BEND = .44;
  const CREW = [['reef-shark', 'elder'], ['clownfish', 'elder'], ['turtle', 'elder'], ['jellyfish', 'elder'], ['golden-koi', 'elder'], ['crab', 'elder'], ['seahorse', 'elder'], ['stingray', 'juvenile'], ['clownfish', 'fry'], ['octopus', 'juvenile'], ['coral-tetra', 'elder']];
  const M = new T.Matrix4(), V = new T.Vector3(), std = (color, o) => new T.MeshStandardMaterial({ color, roughness: .85, ...o }), cast = (g) => { g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; };

  /* ---------- things that stand on the sand ---------- */
  const DECOR = {
    /* A clay pot on its side, half in the sand. This is the fish's cave. */
    pot() {
      const g = new T.Group(), line = [[0, 0], [.2, 0], [.25, .05], [.33, .3], [.35, .5], [.3, .68], [.27, .74], [.34, .78], [.35, .84], [.3, .86], [.24, .8], [.235, .74], [.27, .66], [.31, .5], [.29, .3], [.21, .08], [0, .06]].map(([x, y]) => new T.Vector2(x, y));
      const body = new T.Mesh(new T.LatheGeometry(line, 40), std('#D2714E', { side: T.DoubleSide })); body.position.y = -.42; const band = new T.Mesh(new T.TorusGeometry(.352, .022, 8, 40), std('#FFE3C4')); band.rotation.x = PI / 2; band.position.y = .02;
      const lay = new T.Group(); lay.add(body, band); lay.rotation.set(1.42, 0, -.95); lay.position.y = .2; g.add(lay); return cast(g);
    },
    coral(c = '#FF6F7D') { const g = new T.Group(), m = std(c, { roughness: .7 }); for (let i = 0; i < 7; i++) { const a = i * 2.4, r = .1 + (i % 3) * .07, h = .3 + (i * .37 % 1) * .35, q = new T.CatmullRomCurve3([new T.Vector3(0, 0, 0), new T.Vector3(cos(a) * r * .5, h * .5, sin(a) * r * .5), new T.Vector3(cos(a) * r * 1.6, h, sin(a) * r * 1.6)]); g.add(new T.Mesh(new T.TubeGeometry(q, 8, .035, 6), m)); const b = new T.Mesh(new T.SphereGeometry(.058, 10, 8), m); b.position.copy(q.points[2]); g.add(b); } return cast(g); },
    weed(h) { const g = new T.Group(); g.add(K.buildPlant(h, max(5, round(h * 6)), '#1f7d4d', '#4db45a', 1)); const b = K.buildPlant(h * .7, max(4, round(h * 4)), '#1f7d4d', '#6cc46a', -1); b.position.set(.2, 0, .12); g.add(b); g.scale.set(.78, 1, .78); return g; },
    star() { const s = new T.Shape(); for (let i = 0; i <= 10; i++) { const a = i / 10 * PI * 2, r = i % 2 ? .085 : .2; s[i ? 'lineTo' : 'moveTo'](cos(a) * r, sin(a) * r); } const e = new T.ExtrudeGeometry(s, { depth: .02, bevelEnabled: true, bevelSize: .035, bevelThickness: .04, bevelSegments: 4 }), g = new T.Group(), m = new T.Mesh(e, std('#F2AE2E')); m.rotation.x = -PI / 2; m.position.y = .03; g.add(m); return cast(g); },
  };

  /* Which thing goes on a square depends only on that square, so nothing moves when the tank grows. */
  const kind = (i, j) => (((i * 5 + j * 3 + i * j) % 7) + 7) % 7;

  class Tank {
    constructor(cells, eye, crew = CREW) {
      this.crew = crew; this.plan = new Plan(cells); this.t = this.since = this.murk = this.edit = 0; this.state = 'focus'; this.eye = eye || { turn: 0, tilt: 0, zoom: 1 }; const S = this.scene = new T.Scene(), { plan } = this, b = plan.box, [mx, mz] = plan.mid;
      S.add(new T.HemisphereLight('#ffffff', '#e8c9b0', 1.75)); const R = max(b.x1 - b.x0, b.z1 - b.z0) / 2 + 2.2, d = new T.DirectionalLight('#fff5e4', 2.1); d.position.set(mx + 3, 9, mz + 4.4); d.target.position.set(mx, 0, mz); d.castShadow = true; d.shadow.mapSize.set(1024, 1024); d.shadow.radius = 4; d.shadow.bias = -.0006; d.shadow.normalBias = .03; Object.assign(d.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 22 }); S.add(d, d.target);
      this.face = new T.DirectionalLight('#ffffff', .35); this.face.target.position.set(mx, .8, mz); S.add(this.face, this.face.target);   // follows the camera, so the back is never dark
      this.sand(); this.glass(); this.decorate(); this.life();
    }
    add(...m) { this.scene.add(...m); return m[0]; }

    sand() {
      const { plan } = this, lines = plan.lines(0, BEND, .16), top = (i, x, z) => { let y = .06; for (let k = 0; k <= i; k++) y += THICK[k]; if (i < 0) return y; if (i === THICK.length - 1) return SAND; const a = min(.05, THICK[i] * .4, (THICK[i + 1] ?? 1) * .4); return y + a * (sin(x * 1.9 + i * 2.1) * .7 + sin(z * 2.2 - i * 1.3) * .7); };
      THICK.forEach((_, i) => { this.add(new T.Mesh(K.walls(lines, (x, z) => top(i - 1, x, z), (x, z) => top(i, x, z)), std(LAYERS[i], { map: K.grain(), roughness: 1 }))).receiveShadow = true; });
      this.add(new T.Mesh(K.sheet(plan.lines(-.01, BEND), SAND), std(LAYERS[4], { map: K.grain(), roughness: 1 }))).receiveShadow = true; this.add(K.shadow(plan, '#7a2c22', .45));
    }
    /* Far walls carry the colour of the water, near walls only tint what is behind them. */
    glass() {
      const { plan } = this, base = plan.lines(-.015, BEND), g = K.walls(base, 0, 1), basic = (o) => new T.MeshBasicMaterial({ transparent: true, depthWrite: false, ...o });
      this.add(new T.Mesh(K.band(plan, .1, -.08, -.02, .1, BEND), std('#2B182B'))); this.add(new T.Mesh(K.band(plan, .055, -.055, WATER, WATER + .09, BEND), std('#fff3ea', { roughness: .5 })));
      const far = this.far = this.add(new T.Mesh(g, basic({ color: '#1fa3a6', opacity: .82, side: T.BackSide }))), near = this.near = this.add(new T.Mesh(g, basic({ color: '#8cf0e6', opacity: .15 }))), skin = this.add(new T.Mesh(K.sheet(base, WATER), basic({ color: '#dffffa', opacity: .25 }))), shine = this.add(new T.Mesh(K.walls(plan.lines(.015, BEND), .1, WATER), basic({ color: '#ffffff', opacity: .1 })));
      far.position.y = near.position.y = .8; far.scale.y = near.scale.y = WATER - .8; far.renderOrder = -2; near.renderOrder = 6; skin.renderOrder = 5; shine.renderOrder = 8;
    }
    decorate() {
      const { plan } = this, first = [...plan.cells].sort((p, q) => hypot(p[0] - 1, p[1]) - hypot(q[0] - 1, q[1]))[0], pad = new T.Shape(); pad.moveTo(0, 0); pad.absarc(0, 0, 1, .28, PI * 2 - .12, false); const leaf = new T.ShapeGeometry(pad, 26); leaf.rotateX(-PI / 2);
      plan.cells.forEach(([i, j], n) => { const k = i === first[0] && j === first[1] ? 7 : kind(i, j), g = k === 7 ? DECOR.pot() : k === 1 || k === 5 ? DECOR.coral(k === 5 ? '#FFA53D' : undefined) : k === 0 || k === 3 ? DECOR.weed(min(1.15, (WATER - SAND) * (k ? .55 : .75))) : k === 2 ? DECOR.star() : null; if (g) { g.position.set(i * C - (k === 7 ? 0 : .3), SAND, j * C - (k === 7 ? .1 : .3)); this.add(g); }
        if (n % 3 === 1) [[-.34, .3, .17], [-.12, .42, .1]].forEach(([x, z, s], q) => { const m = this.add(new T.Mesh(leaf, std(q ? '#4f9a4c' : '#377f46', { side: T.DoubleSide }))); m.scale.setScalar(s); m.position.set(i * C + x, WATER + .02, j * C + z); m.rotation.y = n / 3 + q * 2; m.renderOrder = 9; m.castShadow = true; }); });
    }
    /* Animals, egg, bubbles, and the dashed squares you see while adding to the tank. */
    life() {
      const { plan } = this, room = WATER - SAND, make = (id, st, ill) => { const f = K.makePal(id, st, ill, .7); f.k = min(f.fit, (room - .06) / (f.high + f.low)); f.g.scale.setScalar(f.k); return f; }; this.way = plan.route(null, .25); const lanes = {}, lane = (a) => { const l = clamp(.6 - a.side * a.k, .06, .25).toFixed(2); return lanes[l] || (lanes[l] = plan.route(null, +l)); };   // wide animals keep closer to the middle
      /* Each kind lives at its own depth, so the whole tank is in use. */
      this.fish = this.crew.map(([id, st], i, all) => { const a = make(id, st), n = make(id, st, true), g = new T.Group(), up = a.high * a.k, low = a.low * a.k, fit = (y) => clamp(y, SAND + .05 + low, WATER - .06 - up); g.add(a.g, n.g); n.g.visible = false; this.add(g); return { id, g, a, n, up, low, way: lane(a), layer: a.layer, at: this.way.total * i / all.length, y: a.layer === 'top' ? WATER + .1 - up : a.layer === 'floor' ? SAND + low : fit(SAND + (a.layer === 'low' ? .42 : a.layer === 'drift' ? .6 : .56 + .2 * ((i * .618 + .15) % 1))) }; });
      /* The biggest keeps its depth. A smaller one that meets it goes over or under, whichever has room. */
      this.order = this.fish.filter((f) => f.layer !== 'floor').sort((p, q) => q.a.long - p.a.long); this.order.forEach((f, n) => { f.meets = this.order.slice(0, n).map((o) => { const under = o.y - o.low - f.up - .03, over = o.y + o.up + f.low + .03, down = under - f.low >= SAND + .04, up = over + f.up <= WATER; return { o, reach: (f.a.long + o.a.long) / 2 + .12, dir: down && (f.y <= o.y || !up) ? -1 : up ? 1 : -1 }; }); });
      this.beach = this.walk();
      const [ei, ej] = plan.cells[plan.cells.length - 1]; this.eggAt = new T.Vector3(ei * C + .3, SAND + .17, ej * C + .3); this.egg = this.add(new T.Mesh(new T.SphereGeometry(.15, 22, 16), new T.MeshStandardMaterial({ map: K.spots(), roughness: .5 }))); this.egg.castShadow = true; this.baby = make('coral-tetra', 'fry'); this.add(this.baby.g);
      this.bub = this.add(new T.InstancedMesh(new T.SphereGeometry(.5, 10, 8), new T.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: .65, roughness: .2 }), 26)); this.bub.frustumCulled = false; this.bub.renderOrder = 7;
      const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.strokeStyle = x.fillStyle = '#fff'; x.lineWidth = 7; x.globalAlpha = .28; x.fillRect(8, 8, 112, 112); x.globalAlpha = 1; x.setLineDash([15, 11]); x.strokeRect(9, 9, 110, 110); x.fillRect(58, 42, 12, 44); x.fillRect(42, 58, 44, 12); const pg = new T.PlaneGeometry(C * .94, C * .94); pg.rotateX(-PI / 2); const open = plan.open().filter((q) => K.fits(...q));
      const g = this.ghost = this.add(new T.InstancedMesh(pg, new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, opacity: 0, depthTest: false, depthWrite: false }), max(1, open.length))); g.count = open.length; open.forEach(([i, j], n) => g.setMatrixAt(n, M.makeTranslation(i * C, WATER + .02, j * C))); g.renderOrder = 20; g.frustumCulled = false;
    }

    /* Where a crab can walk: the longest straight stretch of sand, away from the pot and the egg. */
    walk() { const { plan } = this, first = [...plan.cells].sort((p, q) => hypot(p[0] - 1, p[1]) - hypot(q[0] - 1, q[1]))[0], egg = plan.cells[plan.cells.length - 1]; let best = null; plan.cells.forEach(([i, j]) => { if (plan.has(i - 1, j)) return; let n = 0; while (plan.has(i + n, j)) n++; const busy = [first, egg].filter((c) => c[1] === j && c[0] >= i && c[0] < i + n).length, score = n - busy * 1.6; if (!best || score > best.score) best = { score, x0: i * C - .1, x1: (i + n - 1) * C + .1, z: j * C + .26 }; }); return best; }

    set(state, still) { this.state = state; this.since = this.t - (still ? 3 : 0); if (still) { this.murk = state === 'left' ? 1 : 0; this.edit = state === 'edit' ? 1 : 0; } }
    step(dt, p) {
      this.t += dt; this.dt = dt; const t = this.t, st = this.state, z = t - this.since, q = 1 - exp(-dt * 3); K.sway.value = t; this.murk = lerp(this.murk, st === 'left' ? 1 : 0, dt ? q * .7 : 0); this.edit = lerp(this.edit, st === 'edit' ? 1 : 0, dt ? q * 1.4 : 0); const m = this.murk;
      this.far.material.color.set('#1fa3a6').lerp(col('#8f935a'), m); this.near.material.color.set('#8cf0e6').lerp(col('#a8a06a'), m); this.near.material.opacity = .15 + m * .36;
      this.fish.forEach((f, i) => {
        const ill = st === 'left' && i === 1, k = ill ? ease(z / 2) : 0, beat = t * (ill ? 2 : 5.4) + i * 2, w = ill ? f.n : f.a; f.a.g.visible = !ill; f.n.g.visible = ill; w.step(beat, t + i * 1.7);
        if (f.layer === 'floor') { const r = this.beach, half = max(.02, (r.x1 - r.x0) / 2), s = t * (ill ? 0 : .16) / half + i, u = abs(((s / 2) % 1) * 2 - 1); f.g.position.set(lerp(r.x0, r.x1, ease(u)), f.y, r.z); f.g.rotation.set(0, -PI / 2, 0); return; }
        let d = f.at + t * .36 + .45 * sin(t * .31 + i * 1.9); if (ill) { if (f.stop === undefined) f.stop = d; d = f.stop; } else f.stop = undefined;   // one speed for all, with a drift, so nobody swims through a slower one
        /* Nose, middle and tail all sit on the route, and the body bends between them. */
        const L = f.a.long * .42, s = d / this.way.total * f.way.total, o = f.way.at(s), a = f.way.at(s - L), b = f.way.at(s + L), yaw = atan2(-(b[1] - a[1]), b[0] - a[0]), sx = sin(yaw), cz = cos(yaw), off = ((a[0] + b[0]) / 2 - o[0]) * sx + ((a[1] + b[1]) / 2 - o[1]) * cz, half = hypot(b[0] - a[0], b[1] - a[1]) / 2, most = 1.2 / f.a.long;
        w.turn(f.layer === 'drift' ? 0 : clamp(off / max(.01, half * half), -most, most)); f.g.position.set(o[0], f.y + (f.layer === 'top' ? 0 : sin(t * .8 + i * 2) * .04), o[1]); f.g.rotation.set(f.layer === 'drift' ? 0 : k * .35, yaw, 0, 'YXZ'); f.sunk = k;
      });
      this.order.forEach((f) => { const p = f.g.position; f.meets.forEach(({ o, reach, dir }) => { const q = o.g.position, w = ease(clamp((reach - hypot(p.x - q.x, p.z - q.z)) / .3)); if (w) p.y = lerp(p.y, dir < 0 ? min(p.y, q.y - o.low - f.up - .03) : max(p.y, q.y + o.up + f.low + .03), w); }); p.y = lerp(clamp(p.y, SAND + .04 + f.low, max(f.y, WATER - .05 - f.up)), SAND + .05 + f.low, f.sunk); });
      // The egg rocks a little near the end, then hatches.
      const e = this.egg, gone = st === 'done' ? ease(z / .5) : 0, near = st === 'focus' ? ease((p - .85) / .15) : 0; e.visible = gone < 1; e.position.copy(this.eggAt); e.scale.set(1 - gone + .001, 1.25 * (1 - gone) + .001, 1 - gone + .001); e.rotation.z = .15 + sin(t * 14) * .16 * near;
      const b = this.baby /* drawn bigger while it is the news, then at its real size */, k = ease((z - .5) / 1.8), a = this.way.at(z * .4), n = this.way.at(z * .4 + .1); b.g.visible = st === 'done' && z > .3; b.g.scale.setScalar(b.k * lerp(1.9, 1, ease((z - 2.4) / 1.6)) * clamp((z - .3) / .4) + .001); b.g.position.set(lerp(this.eggAt.x, a[0], k), lerp(this.eggAt.y, SAND + (WATER - SAND) * .7, k), lerp(this.eggAt.z, a[1], k)); b.g.rotation.y = atan2(-(n[1] - a[1]), n[0] - a[0]); b.step(t * 7, t);
      for (let i = 0; i < 26; i++) { const h = (i * .618) % 1, g = (i * .7549) % 1, pop = i > 9, u = pop ? clamp((z - .15) / (1 + g)) : (h + t * (.1 + g * .06)) % 1, [ci, cj] = this.plan.cells[(i * 3) % this.plan.cells.length], r = pop ? (st === 'done' && u > 0 && u < 1 ? .06 + g * .08 : 0) : .045 + g * .04; M.makeScale(r, r, r).setPosition(pop ? this.eggAt.x + cos(i * 2.4) * u * .6 : ci * C + .42, pop ? min(WATER, this.eggAt.y + u * 1.5) : lerp(SAND, WATER - .06, u), pop ? this.eggAt.z + sin(i * 2.4) * u * .6 : cj * C - .42); this.bub.setMatrixAt(i, M); } this.bub.instanceMatrix.needsUpdate = true;
      this.ghost.visible = this.edit > .01; this.ghost.material.opacity = this.edit * (.72 + sin(t * 3) * .18);
    }

    /* The camera stays outside and can go all the way round. The tank keeps the same size on screen while it turns. */
    camera(w, h) {
      const o = this.eye, c = this.cam || (this.cam = new T.PerspectiveCamera(15, 1, 1, 160)), dt = this.dt || 0, q = 1 - exp(-dt * 5), b = this.plan.box, pad = .26 + this.edit * C * .72, X = b.x1 - b.x0 + pad * 2, Z = b.z1 - b.z0 + pad * 2, start = clamp(.62 - (Z - X) / max(X, Z) * .7, .3, 1.2);
      if (o.tour !== undefined) { o.tour += dt / 7; o.turn = -2 * PI * (1 - ease(o.tour)); if (o.tour >= 1) { o.turn = 0; o.tour = undefined; } } o.turn += (o.push || 0) * dt; o.push = (o.push || 0) * exp(-dt * 2.4); if (o.to !== undefined) { o.turn = lerp(o.turn, o.to, dt ? q : 1); if (abs(o.turn - o.to) < .002) o.to = undefined; }
      const az = start + o.turn, el = clamp(lerp(.66 + o.tilt, max(.82, .66 + o.tilt), this.edit), .16, 1.35), wide = (a) => X * abs(cos(a)) + Z * abs(sin(a)), W = lerp(wide(az), max(wide(start), max(X, Z)), .75), tall = (X * abs(sin(az)) + Z * abs(cos(az))) * sin(el) + 2.3 * cos(el), want = { x: this.plan.mid[0], z: this.plan.mid[1], px: min(w * .918 / W, h * .5375 / tall, w * .236) }, v = o.v || (o.v = { ...want }); for (const k in want) v[k] = lerp(v[k], want[k], q);
      const d = (h / 2) / (v.px * o.zoom) / Math.tan(c.fov * PI / 360), y = 1.1; c.position.set(v.x + sin(az) * cos(el) * d, y + sin(el) * d, v.z + cos(az) * cos(el) * d); c.lookAt(v.x, y, v.z); this.face.position.copy(c.position); c.aspect = w / h; c.near = max(1, d - 16); c.far = d + 26; c.setViewOffset(w, h, 0, -.075 * h, w, h); c.updateProjectionMatrix(); c.updateMatrixWorld(); return c;
    }
    /* Which square is under a tap. */
    pick(x, y) { const r = new T.Raycaster(); r.setFromCamera(new T.Vector2(x * 2 - 1, 1 - y * 2), this.cam); const hit = r.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -WATER), V); return hit ? [round(hit.x / C), round(hit.z / C)] : null; }
  }
  K.fits = (i, j) => i >= -2 && i <= 4 && j >= -1 && j <= 5;
  K.Tank = Tank;
}
