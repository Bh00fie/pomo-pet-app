/* The tank: rounded glass, layers of sand, plants, and animals that follow the shape.
   Nothing in here counts down. The clock does that. */
import * as T from 'three';
import { K } from './kit.js';
import './shape.js';
import './creatures.js';
import './friends.js';
import { smallEgg } from './egg.js';
import { insideGrid } from '../../src/features/tank/plan';

const { Plan, C, col, lerp, clamp, ease } = K;
const { sin, cos, PI, min, max, abs, round, hypot, exp, atan2, sqrt } = Math;

/* 0 by day and 1 at night, for objects that glow. */
export const GLOW = { value: 0 };
const LAYERS = ['#74508C', '#E9573F', '#F2AE2E', '#2E9C92', '#FFF0D2'], THICK = [.12, .18, .1, .2, .14];
const SAND = .82, WATER = 2.02, BEND = .44;
const TOUR = 10, FROM = PI * .55;   // when it first appears it drifts to its place: a good quarter turn in ten seconds, slow enough to be calm
const SPEED = .36;   // one speed for every swimmer, so nobody swims through a slower one
const M = new T.Matrix4(), V = new T.Vector3(), O = [0, 0], P = [0, 0], N = [0, 0];

/* Everything that changes between day and night. At night the room is dark and the tank is the lamp. */
const DAY = { sky: '#ffffff', ground: '#e8c9b0', soft: 1.75, sun: '#fff5e4', bright: 2.1, front: .35, far: '#1fa3a6', near: '#8cf0e6', nearA: .15, top: '#dffffa', shade: '#7a2c22', shadeA: .45, rim: '#fff3ea', foot: '#2B182B' };
const NIGHT = { sky: '#e6fbff', ground: '#8f7bd0', soft: 1.5, sun: '#cfe2ff', bright: 1.15, front: .3, far: '#1b86b4', near: '#4fd6e6', nearA: .1, top: '#8ff3f0', shade: '#38c9d0', shadeA: .5, rim: '#ffffff', foot: '#150c26' };

const std = (color, o) => new T.MeshStandardMaterial({ color, roughness: .85, ...o });
const cast = (g) => { g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; };
/* A steady number from 0 to 1 for a name, so an animal keeps its own depth. */
const luck = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 9973; return h / 9973; };
const picture = (size, draw) => { const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };

/* ---------- things that stand on the sand ---------- */
export const DECOR = {
  /* A clay pot on its side, half in the sand. This is the cave. */
  pot() {
    const line = [[0, 0], [.2, 0], [.25, .05], [.33, .3], [.35, .5], [.3, .68], [.27, .74], [.34, .78], [.35, .84], [.3, .86], [.24, .8], [.235, .74], [.27, .66], [.31, .5], [.29, .3], [.21, .08], [0, .06]].map(([x, y]) => new T.Vector2(x, y));
    const g = new T.Group(), lay = new T.Group(), body = new T.Mesh(new T.LatheGeometry(line, 40), std('#D2714E', { side: T.DoubleSide })), band = new T.Mesh(new T.TorusGeometry(.352, .022, 8, 40), std('#FFE3C4'));
    body.position.y = -.42; band.rotation.x = PI / 2; band.position.y = .02;
    lay.add(body, band); lay.rotation.set(1.42, 0, -.95); lay.position.y = .2; g.add(lay);
    return cast(g);
  },
  coral(c = '#FF6F7D') {
    const g = new T.Group(), m = std(c, { roughness: .7 });
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4, r = .1 + (i % 3) * .07, h = .3 + (i * .37 % 1) * .35, q = new T.CatmullRomCurve3([new T.Vector3(0, 0, 0), new T.Vector3(cos(a) * r * .5, h * .5, sin(a) * r * .5), new T.Vector3(cos(a) * r * 1.6, h, sin(a) * r * 1.6)]), tip = new T.Mesh(new T.SphereGeometry(.058, 10, 8), m);
      tip.position.copy(q.points[2]); g.add(new T.Mesh(new T.TubeGeometry(q, 8, .035, 6), m), tip);
    }
    return cast(g);
  },
  weed(h) {
    const g = new T.Group(), b = K.buildPlant(h * .7, max(4, round(h * 4)), '#1f7d4d', '#6cc46a', -1);
    b.position.set(.2, 0, .12); g.add(K.buildPlant(h, max(5, round(h * 6)), '#1f7d4d', '#4db45a', 1), b); g.scale.set(.78, 1, .78);
    return g;
  },
  star() {
    const s = new T.Shape(), g = new T.Group();
    for (let i = 0; i <= 10; i++) { const a = i / 10 * PI * 2, r = i % 2 ? .085 : .2; s[i ? 'lineTo' : 'moveTo'](cos(a) * r, sin(a) * r); }
    const m = new T.Mesh(new T.ExtrudeGeometry(s, { depth: .02, bevelEnabled: true, bevelSize: .035, bevelThickness: .04, bevelSegments: 4 }), std('#F2AE2E'));
    m.rotation.x = -PI / 2; m.position.y = .03; g.add(m);
    return cast(g);
  },
};

/* Which thing goes on a square depends only on that square, so nothing moves when the tank grows. */
const kind = (i, j) => (((i * 5 + j * 3 + i * j) % 7) + 7) % 7;
/* The things in the shop (things.ts), as kinds of square. */
const OWN = { tall: 0, coral: 1, star: 2, weed: 3, amber: 5, pot: -1 };
/* The pot goes on the square nearest to (1, 0). */
const potAt = (cells) => [...cells].sort((p, q) => hypot(p[0] - 1, p[1]) - hypot(q[0] - 1, q[1]))[0];

export class Tank {
  /* decor: what the owner bought and where it stands. place: show a mark on every square of the tank, to choose one. */
  constructor(cells, eye, decor = {}, place = false) {
    this.decor = decor; this.placing = place;
    this.plan = new Plan(cells); this.eye = eye || { turn: 0, tilt: 0, zoom: 1 };
    this.t = this.murk = this.edit = this.dark = this.boil = 0; this.popT = -9;
    this.want = { edit: false, night: false, egg: false, rock: false };
    this.animals = new Map(); this.leaving = []; this.order = []; this.murky = false;
    this.scene = new T.Scene();
    this.lamps(); this.sand(); this.glass(); this.decorate(); this.extras(); this.route();
    this.tint(0);
  }
  add(...m) { this.scene.add(...m); return m[0]; }

  /* ---------- building it ---------- */

  lamps() {
    const b = this.plan.box, [mx, mz] = this.plan.mid, R = max(b.x1 - b.x0, b.z1 - b.z0) / 2 + 2.2;
    this.soft = this.add(new T.HemisphereLight('#fff', '#fff', 1));
    const d = this.sun = new T.DirectionalLight('#fff', 1);
    d.position.set(mx + 3, 9, mz + 4.4); d.target.position.set(mx, 0, mz); d.castShadow = true;
    d.shadow.mapSize.set(1024, 1024); d.shadow.radius = 4; d.shadow.bias = -.0006; d.shadow.normalBias = .03;
    Object.assign(d.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 22 });
    this.add(d, d.target);
    this.face = new T.DirectionalLight('#ffffff', .35); this.face.target.position.set(mx, .8, mz);
    this.add(this.face, this.face.target);   // follows the camera, so the back is never dark
  }

  sand() {
    const { plan } = this, lines = plan.lines(0, BEND, .16);
    const top = (i, x, z) => {
      let y = .06; for (let k = 0; k <= i; k++) y += THICK[k];
      if (i < 0) return y;
      if (i === THICK.length - 1) return SAND;
      const a = min(.05, THICK[i] * .4, (THICK[i + 1] ?? 1) * .4);
      return y + a * (sin(x * 1.9 + i * 2.1) * .7 + sin(z * 2.2 - i * 1.3) * .7);
    };
    const layers = THICK.map((_, i) => new T.Mesh(K.walls(lines, (x, z) => top(i - 1, x, z), (x, z) => top(i, x, z)), std(LAYERS[i], { map: K.grain(), roughness: 1 })));
    layers.push(new T.Mesh(K.sheet(plan.lines(-.01, BEND), SAND), std(LAYERS[4], { map: K.grain(), roughness: 1 }))); layers.forEach((m) => { m.receiveShadow = true; });
    this.add(...K.fuse(layers));
    this.shade = this.add(K.shadow(plan, DAY.shade, DAY.shadeA));
  }

  /* Far walls carry the colour of the water, near walls only tint what is behind them. */
  glass() {
    const { plan } = this, base = plan.lines(-.015, BEND), g = K.walls(base, 0, 1), basic = (o) => new T.MeshBasicMaterial({ transparent: true, depthWrite: false, ...o });
    this.foot = this.add(new T.Mesh(K.band(plan, .1, -.08, -.02, .1, BEND), std(DAY.foot)));
    this.rim = this.add(new T.Mesh(K.band(plan, .055, -.055, WATER, WATER + .09, BEND), std(DAY.rim, { roughness: .5 })));
    this.far = this.add(new T.Mesh(g, basic({ opacity: .82, side: T.BackSide })));
    this.near = this.add(new T.Mesh(g, basic({ opacity: .15 })));
    this.top = this.add(new T.Mesh(K.sheet(base, WATER), basic({ opacity: .25 })));
    const shine = this.add(new T.Mesh(K.walls(plan.lines(.015, BEND), .1, WATER), basic({ color: '#ffffff', opacity: .1 })));
    this.far.position.y = this.near.position.y = .8; this.far.scale.y = this.near.scale.y = WATER - .8;
    this.far.renderOrder = -2; this.near.renderOrder = 6; this.top.renderOrder = 5; shine.renderOrder = 8;
  }

  decorate() {
    const { cells } = this.plan, pot = potAt(cells), pad = new T.Shape(), still = [], single = [];
    pad.moveTo(0, 0); pad.absarc(0, 0, 1, .28, PI * 2 - .12, false);
    const leaf = new T.ShapeGeometry(pad, 26); leaf.rotateX(-PI / 2);
    cells.forEach(([i, j]) => {
      const own = this.decor[i + ',' + j], cave = own ? own === 'pot' : i === pot[0] && j === pot[1], k = own ? OWN[own] : kind(i, j);
      const g = cave ? DECOR.pot() : k === 1 || k === 5 ? DECOR.coral(k === 5 ? '#FFA53D' : undefined) : k === 0 || k === 3 ? DECOR.weed(min(1.15, (WATER - SAND) * (k ? .55 : .75))) : k === 2 ? DECOR.star() : null;
      if (g) { const off = DECOR.off ?? .3; g.position.x += i * C - (cave ? 0 : off); g.position.y += SAND; g.position.z += j * C - (cave ? min(.1, off) : off); g.traverse((m) => { if (m.isMesh) (m.userData.own ? single : still).push(m); }); }
      if ((((i * 2 + j) % 3) + 3) % 3 === 1) [[-.34, .3, .17], [-.12, .42, .1]].forEach(([x, z, s], q) => {
        if (DECOR.pad) { const f = DECOR.pad(q, i * 3 + j); f.scale.multiplyScalar(s); f.position.set(i * C + x, WATER + .02, j * C + z); f.rotation.y = i + q * 2; f.traverse((m) => { if (m.isMesh) { m.renderOrder = 9; (m.userData.own ? single : still).push(m); } }); return; }
        const m = new T.Mesh(leaf, std(q ? '#4f9a4c' : '#377f46', { side: T.DoubleSide })); still.push(m);
        m.scale.setScalar(s); m.position.set(i * C + x, WATER + .02, j * C + z); m.rotation.y = i + q * 2; m.renderOrder = 9; m.castShadow = true;
      });
    });
    if (still.length) this.add(...K.fuse(still));
    single.forEach((m) => { m.updateWorldMatrix(true, false); const c = new T.Mesh(m.geometry, m.material); c.applyMatrix4(m.matrixWorld); c.castShadow = m.castShadow; c.renderOrder = m.renderOrder; c.onBeforeRender = m.onBeforeRender; this.add(c); });
  }

  /* The egg, bubbles, glowing specks at night, rings round picked animals, and the squares you can add. */
  extras() {
    const { plan } = this, [ei, ej] = plan.cells[plan.cells.length - 1], many = (geo, mat, n, order) => { const m = this.add(new T.InstancedMesh(geo, mat, n)); m.frustumCulled = false; m.renderOrder = order; return m; };
    this.eggAt = new T.Vector3(ei * C + .3, SAND + .18, ej * C + .3); this.popAt = this.eggAt.clone();
    this.egg = this.add(smallEgg()); this.egg.scale.setScalar(.001); this.eggSize = 0;
    this.bub = many(new T.SphereGeometry(.5, 10, 8), new T.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: .65, roughness: .2 }), 26, 7);
    this.specks = many(new T.SphereGeometry(.5, 6, 5), new T.MeshBasicMaterial({ color: '#c9fff2', transparent: true, opacity: .9, depthWrite: false }), 44, 7); this.specks.visible = false;

    const ring = picture(128, (x) => { x.lineWidth = 9; x.strokeStyle = '#fff'; x.setLineDash([25, 15.3]); x.beginPath(); x.arc(64, 64, 54, 0, 7); x.stroke(); });
    this.rings = [0, 1, 2].map(() => { const s = this.add(new T.Sprite(new T.SpriteMaterial({ map: ring, transparent: true, depthTest: false }))); s.renderOrder = 30; s.visible = false; return s; });

    const dash = picture(128, (x) => { x.strokeStyle = x.fillStyle = '#fff'; x.lineWidth = 7; x.globalAlpha = .28; x.fillRect(8, 8, 112, 112); x.globalAlpha = 1; x.setLineDash([15, 11]); x.strokeRect(9, 9, 110, 110); x.fillRect(58, 42, 12, 44); x.fillRect(42, 58, 44, 12); });
    const flat = new T.PlaneGeometry(C * .94, C * .94); flat.rotateX(-PI / 2);
    const open = this.placing ? plan.cells : plan.open().filter((q) => K.fits(...q)), g = this.ghost = many(flat, new T.MeshBasicMaterial({ map: dash, transparent: true, opacity: 0, depthTest: false, depthWrite: false }), max(1, open.length), 20);
    g.count = open.length; g.visible = false; open.forEach(([i, j], n) => g.setMatrixAt(n, M.makeTranslation(i * C, WATER + .02, j * C)));
  }

  /* Wide animals keep closer to the middle, so each width has its own route. */
  route() { this.way = this.plan.route(null, .25); this.ways = { '0.25': this.way }; this.beach = this.walk(); }
  lane(a) { const l = clamp(.6 - a.side * a.k, .06, .25).toFixed(2); return this.ways[l] || (this.ways[l] = this.plan.route(null, +l)); }
  /* Where a crab can walk: the longest straight stretch of sand, away from the pot and the egg. */
  walk() {
    const { plan } = this, pot = potAt(plan.cells), egg = plan.cells[plan.cells.length - 1]; let best = null;
    plan.cells.forEach(([i, j]) => {
      if (plan.has(i - 1, j)) return;
      let n = 0; while (plan.has(i + n, j)) n++;
      const busy = [pot, egg].filter((c) => c[1] === j && c[0] >= i && c[0] < i + n).length, score = n - busy * 1.6;
      if (!best || score > best.score) best = { score, x0: i * C - .1, x1: (i + n - 1) * C + .1, z: j * C + .26 };
    });
    return best;
  }

  /* ---------- who lives in it ---------- */

  model(kind, age, ill) { const a = K.makePal(kind, age, ill, this.crowded ? .5 : .7); a.k = min(a.fit, (WATER - SAND - .06) / (a.high + a.low)); a.g.scale.setScalar(a.k); if (a.layer !== 'floor') a.g.position.x = -a.mid * a.k; return a; }   // it turns round its middle, not round its head

  /* list: [{ id, kind, age, sick }]. fresh: the id that hatches now. merged: { id, from } when three became one. */
  stock(list, { fresh = null, merged = null, still = false } = {}) {
    const first = !this.animals.size && !fresh && !merged, ids = new Set(list.map((a) => a.id));
    this.crowded = list.length > 14;

    if (merged && !still) {
      const gone = merged.from.map((id) => this.animals.get(id)).filter(Boolean);
      if (gone.length) { this.popAt.set(0, 0, 0); gone.forEach((f) => this.popAt.addScaledVector(f.g.position, 1 / gone.length)); this.popT = this.t + .7; gone.forEach((f) => { this.animals.delete(f.id); this.leaving.push({ f, from: f.g.position.clone(), at: this.t }); }); }
    }
    for (const [id, f] of this.animals) if (!ids.has(id)) { this.drop(f.g); this.animals.delete(id); }

    const swimmers = list.filter((a) => K.PALS[a.kind] && K.PALS[a.kind].layer !== 'floor').length; let n = 0, walkers = 0;
    list.forEach(({ id, kind, age, sick }) => {
      if (!K.PALS[kind]) return;
      let f = this.animals.get(id);
      if (!f) { f = { id, kind, g: new T.Group(), ill: sick && first ? 1 : 0, lag: 0, born: -9 }; this.add(f.g); this.animals.set(id, f); f.fresh = true; }
      if (f.age !== age) { f.age = age; if (f.body) this.drop(f.body.g, f.g); f.body = null; }
      if (f.sick !== sick || !f.body) { if (f.body) this.drop(f.body.g, f.g); f.sick = sick; f.body = this.model(kind, age, sick); f.body.g.traverse((m) => { m.userData.glow = m.userData.clear; }); f.g.add(f.body.g); this.place(f); }
      if (f.body.layer === 'floor') f.spot = walkers++;
      else { const at = this.way.total * n++ / swimmers; if (!f.fresh) f.lag += at - f.at; f.at = at; }
      const isNew = f.fresh; f.fresh = false;
      if (still || !isNew) return;
      if (id === fresh) { f.born = this.t; f.start = this.eggAt.clone(); this.popAt.copy(this.eggAt); this.popT = this.t + .15; this.eggSize = 1; }
      if (merged && id === merged.id) { f.born = this.t + .45; f.start = this.popAt.clone(); }
    });
    this.murky = list.some((a) => a.sick); if (first || still) this.murk = +this.murky;
    this.meet(); this.shine();
  }
  /* Each kind lives at its own depth, so the whole tank is in use. The ones that bob up and down get a little more room below. */
  place(f) {
    const a = f.body, up = f.up = a.high * a.k, low = f.low = a.low * a.k + (a.layer === 'drift' ? .08 : 0), fit = (y) => clamp(y, SAND + .05 + low, WATER - .06 - up); f.long = a.long; f.way = a.layer === 'floor' ? null : this.lane(a);
    f.y = a.layer === 'top' ? WATER + .1 - up : a.layer === 'floor' ? SAND + low : fit(SAND + (a.layer === 'low' ? .42 : a.layer === 'drift' ? .6 : .56 + .2 * luck(f.id)));
  }
  /* The biggest keeps its depth. A smaller one that meets it goes over or under, whichever has room. */
  meet() {
    this.order = [...this.animals.values()].filter((f) => f.way).sort((p, q) => q.long - p.long);
    this.order.forEach((f, n) => { f.meets = this.order.slice(0, n).map((o) => { const under = o.y - o.low - f.up - .03, over = o.y + o.up + f.low + .03, down = under - f.low >= SAND + .04, up = over + f.up <= WATER; return { o, reach: (f.long + o.long) / 2 + .12, dir: down && (f.y <= o.y || !up) ? -1 : up ? 1 : -1 }; }); });
  }
  drop(g, from = this.scene) { from.remove(g); g.traverse((m) => { if (m.geometry && !m.geometry.userData.shared) m.geometry.dispose(); if (m.material) { if (m.material.map && !m.material.map.userData.shared) m.material.map.dispose(); m.material.dispose(); } if (m.isInstancedMesh) m.dispose(); }); }
  /* Give the memory back before a new tank takes over. Shared pictures and shapes stay. */
  close() { this.scene.traverse((m) => { if (m.geometry && !m.geometry.userData.shared) m.geometry.dispose(); if (m.isInstancedMesh || m.isLight) m.dispose(); if (m.material) { if (m.material.map && !m.material.map.userData.shared) m.material.map.dispose(); m.material.dispose(); } }); }

  /* ---------- moving it ---------- */

  tint(n) {
    GLOW.value = n;
    const c = (k, m = 0, to = '#fff') => col(DAY[k]).lerp(col(NIGHT[k]), n).lerp(col(to), m), v = (k) => lerp(DAY[k], NIGHT[k], n), m = this.murk;
    this.soft.color.copy(c('sky')); this.soft.groundColor.copy(c('ground')); this.soft.intensity = v('soft');
    this.sun.color.copy(c('sun')); this.sun.intensity = v('bright'); this.face.intensity = v('front');
    this.far.material.color.copy(c('far', m, '#8f935a')); this.near.material.color.copy(c('near', m, '#a8a06a')); this.near.material.opacity = v('nearA') + m * .36;
    this.top.material.color.copy(c('top')); this.shade.material.color.copy(c('shade')); this.shade.material.opacity = v('shadeA'); this.shade.scale.setScalar(1 + n * .16);
    this.rim.material.color.copy(c('rim')); this.rim.material.emissive.set('#9ff5ee'); this.rim.material.emissiveIntensity = n * .75;   // a strip of light round the top
     this.foot.material.color.copy(c('foot'));
  }
  /* See-through animals glow in the dark. */
  shine() { this.animals.forEach((f) => f.body.g.traverse((m) => { if (m.userData.glow) { m.material.emissive.set('#ff8fd8'); m.material.emissiveIntensity = this.dark * .55; } })); }

  /* dt is the time since the last picture. calm slows the animals down for people who asked for less motion. */
  step(dt, calm = 1) {
    this.t += dt; this.dt = dt; const t = this.t, w = this.want, to = (k, v, s) => { this[k] = abs(this[k] - v) < .002 || calm < 1 ? v : lerp(this[k], v, 1 - exp(-dt * s)); };
    this.swim = (this.swim || 0) + dt * calm; const T0 = this.swim, was = this.dark + this.murk;
    K.sway.value = T0; to('murk', +this.murky, 2.1); to('edit', +w.edit, 4.2); to('dark', +w.night, 2.4);
    if (was !== this.dark + this.murk || !this.tinted) { this.tint(this.dark); this.shine(); this.tinted = true; }

    this.animals.forEach((f) => this.swimmer(f, T0, dt, calm));
    this.order.forEach((f) => {
      const p = f.g.position; if (f.flying) return;
      for (const { o, reach, dir } of f.meets) { const q = o.g.position, x = p.x - q.x, z = p.z - q.z; if (x * x + z * z >= reach * reach) continue; const k = ease(clamp((reach - sqrt(x * x + z * z)) / .3)); p.y = lerp(p.y, dir < 0 ? min(p.y, q.y - o.low - f.up - .03) : max(p.y, q.y + o.up + f.low + .03), k); }
      p.y = lerp(clamp(p.y, SAND + .04 + f.low, max(f.y, WATER - .05 - f.up)), SAND + .05 + f.low, f.sunk);
    });
    this.leaving = this.leaving.filter(({ f, from, at }) => { const k = ease((t - at) / .7); f.g.position.lerpVectors(from, this.popAt, k); f.g.scale.setScalar(max(.001, 1 - k * .75)); f.g.rotation.y += dt * 9 * k; f.body.step(t * 9, t); if (k < 1) return true; this.drop(f.g); return false; });

    // The egg grows in, rocks a little near the end, and is gone once its animal is out.
    this.eggSize = calm < 1 ? +w.egg : lerp(this.eggSize, +w.egg, 1 - exp(-dt * (w.egg ? 4 : 9))); const e = this.egg, s = max(.001, this.eggSize); e.visible = s > .02; e.position.copy(this.eggAt); e.scale.setScalar(s * .235); e.rotation.y = .3; e.rotation.z = .1 + (w.rock ? sin(T0 * 14) * .16 : 0);

    for (let i = 0; i < 26; i++) {
      const h = (i * .618) % 1, g = (i * .7549) % 1, pop = i > 9, z = t - this.popT, u = pop ? clamp(z / (1 + g)) : (h + T0 * (.1 + g * .06)) % 1, [ci, cj] = this.plan.cells[(i * 3) % this.plan.cells.length], r = pop ? (z > 0 && u < 1 ? .06 + g * .08 : 0) : .045 + g * .04;
      M.makeScale(r, r, r).setPosition(pop ? this.popAt.x + cos(i * 2.4) * u * .6 : ci * C + .42, pop ? min(WATER, this.popAt.y + u * 1.5) : lerp(SAND, WATER - .06, u), pop ? this.popAt.z + sin(i * 2.4) * u * .6 : cj * C - .42); this.bub.setMatrixAt(i, M);
    }
    this.bub.instanceMatrix.needsUpdate = true;
    this.specks.visible = this.dark > .02;
    if (this.specks.visible) { for (let i = 0; i < 44; i++) { const [ci, cj] = this.plan.cells[i % this.plan.cells.length], a = (i * .618) % 1, b = (i * .7549) % 1, c = (i * .5698) % 1, r = this.dark * (.012 + .022 * max(0, sin(T0 * (.6 + b) + i * 2)) ** 2); M.makeScale(r, r, r).setPosition((ci + (a - .5) * .8) * C + .1 * sin(T0 * .3 + i), lerp(SAND + .1, WATER - .1, c) + .07 * sin(T0 * .5 + i * 1.7), (cj + (b - .5) * .8) * C + .1 * cos(T0 * .27 + i)); this.specks.setMatrixAt(i, M); } this.specks.instanceMatrix.needsUpdate = true; }

    this.ghost.visible = this.edit > .01; if (this.ghost.visible) { this.ghost.material.opacity = this.edit * (.72 + sin(t * 3) * .18); this.ghost.material.color.set(this.dark > .5 ? '#9ffcf0' : '#ffffff'); }
    this.rings.forEach((s, i) => { const f = this.picked && this.animals.get(this.picked[i]); s.visible = !!f; if (f) { s.position.copy(f.g.position); s.position.y += (f.up - f.low) / 2; s.scale.setScalar(f.long * 1.12 + .22 + .03 * sin(t * 4)); s.material.rotation = t * .5; s.material.color.set('#FFD84D'); } });
  }

  swimmer(f, t, dt, calm) {
    const a = f.body, seed = luck(f.id) * 9; f.ill = f.sick ? min(1, f.ill + dt / 2) : max(0, f.ill - dt / 1.4); const k = f.sunk = ease(f.ill);
    a.step((t + seed) * (f.sick ? 2 : 5.4), t + seed);
    if (!f.way) {   // the crab
      const r = this.beach, half = max(.02, (r.x1 - r.x0) / 2); f.walked = (f.walked || seed) + dt * calm * (1 - k) * .16 / half;
      const u = abs(((f.walked / 2) % 1) * 2 - 1); f.g.position.set(lerp(r.x0, r.x1, ease(u)), f.y, r.z - (f.spot % 3) * .24); f.g.rotation.set(0, -PI / 2, 0);
    } else {
      /* A sick one waits on the sand. Afterwards it catches up without ever swimming backwards. */
      const T1 = this.way.total; f.lag += k * SPEED * dt * calm; if (f.lag > T1 / 2) f.lag -= T1; if (f.lag < -T1 / 2) f.lag += T1; if (k < 1) f.lag -= clamp(f.lag * .5, -.28, .4) * dt * calm * (1 - k);
      const d = f.at + t * SPEED - f.lag + .45 * sin(t * .31 + seed) * (1 - k), L = f.long * .42, s = d / T1 * f.way.total, o = f.way.at(s, O), p = f.way.at(s - L, P), n = f.way.at(s + L, N);
      /* Nose, middle and tail all sit on the route, and the body bends between them. */
      const yaw = atan2(-(n[1] - p[1]), n[0] - p[0]), off = ((p[0] + n[0]) / 2 - o[0]) * sin(yaw) + ((p[1] + n[1]) / 2 - o[1]) * cos(yaw), half = hypot(n[0] - p[0], n[1] - p[1]) / 2, most = .7 / f.long, drift = a.layer === 'drift';
      a.turn(drift ? 0 : clamp(off / max(.01, half * half), -most, most));
      f.g.position.set(o[0], f.y + (a.layer === 'top' ? 0 : sin(t * .8 + seed) * .04), o[1]); f.g.rotation.set(drift ? 0 : k * .35, yaw, 0, 'YXZ');
    }
    /* Just hatched: pops out, bigger than life for a moment, then swims to its place. */
    const z = this.t - f.born; f.flying = z < 3.4 && f.start;
    if (f.flying) { const go = ease((z - .5) / 1.8), big = clamp(.62 / f.long, 1, 1.9), y = f.g.position.y; f.g.scale.setScalar(max(.001, clamp(z / .4) * lerp(big, 1, ease((z - 2.2) / 1.2)))); f.g.position.lerpVectors(f.start, V.set(f.g.position.x, y, f.g.position.z), go); f.g.position.y = max(f.g.position.y + sin(go * PI) * .15, SAND + .05 + f.low); } else if (f.start) { f.start = null; f.g.scale.setScalar(1); }
  }

  /* ---------- looking at it ---------- */

  /* The camera stays outside and can go all the way round. The tank keeps the same size on screen while it turns.
     eye.side and eye.span say which part of the window it stands in: how far from the middle, and how wide. */
  camera(w, h) {
    const o = this.eye, room = w * (o.span || 1), zoom = lerp(o.zoom, min(o.zoom, 1), this.edit),   // while you change the shape, all of it has to be in view
      c = this.cam || (this.cam = new T.PerspectiveCamera(15, 1, 1, 160)), dt = this.dt || 0, q = 1 - exp(-dt * 5), b = this.plan.box, pad = .26 + this.edit * C * .72, X = b.x1 - b.x0 + pad * 2, Z = b.z1 - b.z0 + pad * 2, start = clamp(.62 - (Z - X) / max(X, Z) * .7, .3, 1.2);
    if (o.tour !== undefined) { o.tour += dt / TOUR; o.turn = -FROM * (1 - ease(o.tour)); if (o.tour >= 1) { o.turn = 0; o.tour = undefined; } }
    if (o.to !== undefined) { o.turn = lerp(o.turn, o.to, dt ? q : 1); if (abs(o.turn - o.to) < .002) o.to = undefined; }
    const az = start + o.turn, el = clamp(lerp(.66 + o.tilt, max(.82, .66 + o.tilt), this.edit), .16, 1.35), wide = (a) => X * abs(cos(a)) + Z * abs(sin(a)), W = lerp(wide(az), max(wide(start), max(X, Z)), .75), tall = (X * abs(sin(az)) + Z * abs(cos(az))) * sin(el) + 2.3 * cos(el);
    const want = { x: this.plan.mid[0], z: this.plan.mid[1], px: min(room * .918 / W, h * (o.fit || .5375) / tall, room * .236) }, v = o.v || (o.v = { ...want }); for (const k in want) v[k] = lerp(v[k], want[k], q);
    const d = (h / 2) / (v.px * zoom) / Math.tan(c.fov * PI / 360), y = 1.1;
    c.position.set(v.x + sin(az) * cos(el) * d, y + sin(el) * d, v.z + cos(az) * cos(el) * d); c.lookAt(v.x, y, v.z); this.face.position.copy(c.position);
    c.aspect = w / h; c.near = max(1, d - 16); c.far = d + 26; c.setViewOffset(w, h, -(o.side || 0) * w, -(o.drop ?? .075) * h, w, h); c.updateProjectionMatrix(); c.updateMatrixWorld();
    this.scale = v.px * zoom; return c;
  }
  /* Which square is under a tap. x and y run from 0 to 1. */
  square(x, y) { const r = new T.Raycaster(); r.setFromCamera(new T.Vector2(x * 2 - 1, 1 - y * 2), this.cam); const hit = r.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -WATER), V); return hit ? [round(hit.x / C), round(hit.z / C)] : null; }
  /* Which animal is under a tap. A small one still has a finger-sized target. */
  animal(x, y, w, h) {
    let best = null;
    this.animals.forEach((f) => { V.copy(f.g.position); V.y += (f.up - f.low) / 2; V.project(this.cam); const d = hypot((V.x + 1) / 2 * w - x * w, (1 - V.y) / 2 * h - y * h), r = max(24, f.long * this.scale * .55); if (d < r && (!best || d / r < best.d)) best = { id: f.id, d: d / r }; });
    return best && best.id;
  }
}

K.fits = insideGrid;
K.Tank = Tank;
