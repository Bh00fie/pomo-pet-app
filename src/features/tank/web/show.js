/* Runs a tank on a canvas: drawing, turning it with a finger, and telling the app what was tapped.
   The app always sends the whole picture of what it wants (see protocol.ts), so a lost or repeated message does no harm. */
import * as T from 'three';
import { K } from './kit.js';
import { Tank } from './tank.js';

const { PI, min, max, abs, round, hypot } = Math;

export function startTank(canvas, send) {
  const R = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  const eye = { turn: 0, tilt: 0, zoom: 1 };
  let tank = null, want = null, squares = '', last = 0, drawn = 0, busyUntil = 0, held = false;
  const busy = (s) => { busyUntil = max(busyUntil, performance.now() + s * 1000); };

  function sync(next) {
    const key = JSON.stringify(next.cells), first = !tank, still = next.motion < 1, was = want; want = next;
    if (key !== squares) {
      const old = tank; tank = new Tank(next.cells, eye); squares = key;
      if (old) { for (const k of ['t', 'swim', 'murk', 'edit', 'dark', 'eggSize']) tank[k] = old[k]; old.close(); }
      else { tank.dark = +!!next.night; tank.eggSize = +!!next.egg; }
      tank.stock(next.animals, {}); if (old) tank.animals.forEach((f) => { const o = old.animals.get(f.id); if (o) f.ill = o.ill; });
    } else if (!was || was.animals !== next.animals) {
      const same = was && JSON.stringify(was.animals) === JSON.stringify(next.animals);
      if (!same) tank.stock(next.animals, { fresh: next.fresh, merged: next.merged, still });
    }
    Object.assign(tank.want, { edit: !!next.edit, night: !!next.night, egg: !!next.egg, rock: !!next.rock }); tank.picked = next.picked || [];
    if (first && next.tour && !still) eye.tour = 0;
    if (next.edit && !(was && was.edit)) { eye.tilt = 0; eye.push = 0; eye.tour = undefined; eye.to = round(eye.turn / (2 * PI)) * 2 * PI; if (still) { eye.turn = eye.to; eye.to = undefined; } }
    busy(3.6);
  }

  function draw(dt) {
    const w = canvas.clientWidth, h = canvas.clientHeight, k = min(2, devicePixelRatio || 1);
    if (!tank || !w || !h) return;
    if (canvas.width !== round(w * k) || canvas.height !== round(h * k)) R.setSize(round(w * k), round(h * k), false);
    tank.step(dt, want.motion ?? 1); R.render(tank.scene, tank.camera(w, h));
  }

  /* Smooth while something is happening, 30 pictures a second while the animals only swim. This saves battery in a long session. */
  function frame(now) {
    if (!api.stop) requestAnimationFrame(frame);
    if (!want || want.paused || document.hidden) { last = now; return; }
    const lively = held || eye.push || eye.tour !== undefined || eye.to !== undefined || now < busyUntil;
    if (!lively && now - drawn < 31) return;
    drawn = now; const dt = min(.1, (now - last) / 1000 || 0); last = now; draw(dt);
  }

  /* One finger turns it, two fingers zoom, a tap picks. */
  const fingers = new Map(); let far = 0, speed = 0, when = 0, gap = 0;
  const stop = () => { eye.tour = eye.to = undefined; eye.push = 0; };
  canvas.addEventListener('pointerdown', (e) => { fingers.set(e.pointerId, [e.clientX, e.clientY]); try { canvas.setPointerCapture(e.pointerId); } catch { /* the finger is already gone */ } if (fingers.size === 1) far = speed = 0; gap = 0; held = true; });
  canvas.addEventListener('pointermove', (e) => {
    const a = fingers.get(e.pointerId); if (!a) return;
    const dx = e.clientX - a[0], dy = e.clientY - a[1]; fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size > 1) { const [m, n] = [...fingers.values()], g = hypot(m[0] - n[0], m[1] - n[1]); if (gap) eye.zoom = min(2.2, max(.8, eye.zoom * g / gap)); gap = g; far = 99; return; }
    far += abs(dx) + abs(dy); if (far < 8) return;
    stop(); const k = 1.25 * PI / canvas.clientWidth, now = performance.now(), dt = max(8, now - when) / 1000; when = now;
    eye.turn -= dx * k; eye.tilt = min(.66, max(-.5, eye.tilt + dy * .004)); speed = speed * .6 - dx * k / dt * .4;
  });
  const lift = (e) => {
    if (!fingers.delete(e.pointerId) || fingers.size) return;
    held = false; busy(.4);
    if (e.type !== 'pointerup' || !tank) return;
    if (far >= 8) { if (performance.now() - when < 90 && (want.motion ?? 1) === 1) eye.push = min(7, max(-7, speed)); return; }
    const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    if (want.edit) { const cell = tank.square(x, y); if (cell) send({ type: 'square', cell }); }
    else send({ type: 'animal', id: tank.animal(x, y, r.width, r.height) });
  };
  canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
  canvas.addEventListener('keydown', (e) => { const d = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (!d) return; e.preventDefault(); const t = (eye.to ?? eye.turn) + d * PI / 8; stop(); eye.to = t; });

  const api = { sync, draw, eye, R, stop: false, K, tour() { stop(); eye.tilt = 0; eye.tour = 0; }, get tank() { return tank; }, get want() { return want; } };
  requestAnimationFrame(frame);
  return api;
}
