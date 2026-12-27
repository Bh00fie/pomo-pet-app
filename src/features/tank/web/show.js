/* Runs a tank on a canvas: drawing, turning it with a finger, and telling the app what was tapped.
   The app always sends the whole picture of what it wants (see protocol.ts), so a lost or repeated message does no harm. */
import * as T from 'three';
import { K } from './kit.js';
import { startEgg } from './egg.js';
import { gear, MOST, pace, SHARP, SLOW, SLOW_SWIM } from './sharp.js';
import { Tank } from './tank.js';

const { PI, min, max, abs, round, hypot, exp, log, sqrt } = Math;
/* Puts the tank in the middle of the free part of the window. drop and side: how far below and beside the window's middle.
   fit: how much of its height the tank may take. span: how much of its width is free. */
const placeIn = ({ top, bottom, left = 0, right = 1 }) => ({ drop: (top + bottom) / 2 - .5, fit: max(.12, (bottom - top) * .94), side: (left + right) / 2 - .5, span: max(.1, right - left) });

/* A little closer than the whole tank, because the small animals are small. You can go back to all of it, or closer still. */
const ZOOM = 1.15, FAR = .8, NEAR = 2.4;
/* How long the view takes to catch up with a finger, in seconds. Too short to feel, and long enough to hide an uneven picture. */
const CATCH_UP = .045;

export function startTank(canvas, send) {
  const R = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'default' });
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
  const eye = { turn: 0, tilt: 0, zoom: ZOOM, near: 1, drop: .08, fit: .45, side: 0, span: 1 };
  /* What the finger asked for and the view still has to do. zoom counts in powers, so in and out feel the same. */
  const ahead = { turn: 0, tilt: 0, zoom: 0 };
  /* While the squares show you can come closer too, and afterwards it stands as close as it did before. */
  const lens = () => (want && want.edit ? 'near' : 'zoom');
  let egg = null, hatching = null, move = 0, tank = null, want = null, squares = '', last = 0, drawn = 0, busyUntil = 0, held = false, movedUntil = 0, wasMoving = false, shadowAge = 9;
  const turning = gear(3), resting = gear(1);   // a tank that turns may be a lot less sharp, one you look at only a little
  const busy = (s) => { busyUntil = max(busyUntil, performance.now() + s * 1000); };

  const fingers = new Map();

  /* How far the tank still is from its place in the window. */
  const off = (to) => { let d = 0; for (const k in to) d += abs(to[k] - eye[k]); return d; };
  const cursor = () => { canvas.classList.toggle('held', held && !hatching); canvas.classList.toggle('egg', !!hatching); };

  function sync(next) {
    const key = JSON.stringify([next.cells, next.decor, !!next.place]), first = !tank, still = next.motion < 1, was = want; want = next;
    if (key !== squares) {
      const old = tank; tank = new Tank(next.cells, eye, next.decor, next.place); squares = key;
      if (old) { for (const k of ['t', 'swim', 'murk', 'edit', 'aim', 'dark', 'eggSize']) tank[k] = old[k]; old.close(); }
      else { tank.dark = +!!next.night; tank.eggSize = +!!next.egg; }
      tank.stock(next.animals, {}); if (old) tank.animals.forEach((f) => { const o = old.animals.get(f.id); if (o) f.ill = o.ill; });
    } else if (!was || was.animals !== next.animals) {
      const same = was && JSON.stringify(was.animals) === JSON.stringify(next.animals);
      if (!same) tank.stock(next.animals, { fresh: next.fresh, merged: next.merged, still });
    }
    Object.assign(tank.want, { edit: !!next.edit, aim: !!next.place, night: !!next.night, egg: !!next.egg, rock: !!next.rock }); tank.picked = next.picked || [];
    const goal = placeIn(next.room);
    if (first && next.tour && !still) eye.tour = 0;
    if (first || still) Object.assign(eye, goal); else if (off(goal) > .001) move = 1;
    shadowAge = 9;
    if (next.hatch) {
      if (!egg) egg = startEgg(R, (m) => send(m.type === 'hatched' ? { ...m, id: hatching } : m));
      if (hatching !== next.hatch.id) { hatching = next.hatch.id; egg.lay(next.hatch.kind, next.hatch.age); }
      if (next.hatch.open) egg.crackOpen();   // opened with a button, or before this page started again
      egg.night(next.night); fingers.clear(); held = false;
    } else hatching = null;
    cursor();
    /* The squares show, or they are gone again: turn it to where you can tap them, and afterwards back to its front. */
    const step = (n) => (n && n.place ? 2 : n && n.edit ? 1 : 0), now = step(next);
    if (now !== step(was) && (now || step(was) === 2)) {
      ahead.turn = 0; ahead.tilt = -eye.tilt; eye.push = 0; eye.tour = undefined; if (now) { ahead.zoom = 0; eye.near = 1; eye.over = [0, 0]; grip = null; }
      eye.to = now === 2 ? tank.best(canvas.clientWidth || 390, canvas.clientHeight || 844) : round(eye.turn / (2 * PI)) * 2 * PI;
      if (still) { eye.turn = eye.to; eye.to = undefined; }
    }
    busy(3.6);
  }

  /* While the squares show, what is under two fingers (or under the pointer, with a wheel) stays there. So you come closer to
     what you point at, and you can move the tank. */
  let grip = null;
  function grab(px, py, again) {
    const r = canvas.getBoundingClientRect(), x = (px - r.left) / r.width, y = (py - r.top) / r.height;
    if (!want.edit || !tank.cam) { grip = null; return; }
    if (!grip || again) grip = { at: tank.spot(x, y) }; grip.x = x; grip.y = y;
  }
  function hold() {
    const now = grip && grip.at && tank.spot(grip.x, grip.y); if (!now) return;
    eye.over[0] += grip.at[0] - now[0]; eye.over[1] += grip.at[1] - now[1];
    if (!held && !ahead.zoom) grip = null;
  }

  /* Brings the view closer to where the finger put it. After a quick swipe it keeps gliding. */
  function follow(dt) {
    if (eye.push) { ahead.turn += eye.push * dt; eye.push *= exp(-dt * 2.4); if (abs(eye.push) < .01) eye.push = 0; }
    if (!ahead.turn && !ahead.tilt && !ahead.zoom) return;
    const share = (want.motion ?? 1) < 1 ? 1 : 1 - exp(-dt / CATCH_UP), part = (k, small) => { const d = abs(ahead[k]) < small ? ahead[k] : ahead[k] * share; ahead[k] -= d; return d; };
    eye.turn += part('turn', .0004); eye.tilt += part('tilt', .0004); eye[lens()] *= exp(part('zoom', .0004));
  }

  function draw(dt, moving = false) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!tank || !w || !h) return;
    const full = min(2, devicePixelRatio || 1), step = resting.step + (moving ? turning.step : 0), k = max(moving && turning.step ? .85 : min(1, full), min(full, sqrt(MOST / (w * h))) * SHARP[min(3, step)]);
    if (canvas.width !== round(w * k) || canvas.height !== round(h * k)) R.setSize(round(w * k), round(h * k), false);
    if (hatching) { R.shadowMap.needsUpdate = true; shadowAge = 9; egg.draw(dt, w, h, want.motion ?? 1, want.room); return; }
    if (move) { const to = placeIn(want.room), q = 1 - exp(-dt * 7); for (const i in to) eye[i] += (to[i] - eye[i]) * q; if (off(to) < .001) { Object.assign(eye, to); move = 0; } }
    follow(dt); hold(); tank.step(dt, want.motion ?? 1);
    /* The lamp never moves, so the shadows only change because the animals swim. 20 times a second is plenty for that. */
    shadowAge += dt; if (shadowAge > .045) { shadowAge = 0; R.shadowMap.needsUpdate = true; }
    R.render(tank.scene, tank.camera(w, h));
  }

  /* Smooth while something is happening, 30 pictures a second while the animals only swim. This saves battery in a long session. */
  let wide = 0, high = 0;
  function frame(now) {
    if (!api.stop) requestAnimationFrame(frame);
    if (!want || document.hidden) { last = now; return; }
    const resized = canvas.clientWidth !== wide || canvas.clientHeight !== high;
    if (want.paused) { last = now; if (resized) { wide = canvas.clientWidth; high = canvas.clientHeight; draw(0); } return; }
    const mine = (held && far >= 8) || eye.push || ahead.turn || ahead.tilt || ahead.zoom; if (mine || eye.tour !== undefined || eye.to !== undefined) movedUntil = now + 220;
    const moving = now < movedUntil, lively = held || move || hatching || moving || now < busyUntil || resized;
    if (!lively && now - drawn < 31) return;
    if (mine && wasMoving) pace(turning, now - drawn, SLOW); else if (!lively && !wasMoving) { const { step } = resting; pace(resting, now - drawn, SLOW_SWIM); if (step !== resting.step) { turning.times = []; turning.slow = 0; } }
    wasMoving = moving || lively; wide = canvas.clientWidth; high = canvas.clientHeight;
    drawn = now; const dt = min(.1, (now - last) / 1000 || 0); last = now; draw(dt, moving);
  }

  /* One finger turns it, two fingers zoom, a tap picks. On a computer the wheel zooms. While there is an egg to open, a finger warms that instead. */
  let far = 0, speed = 0, when = 0, gap = 0;
  const stop = () => { eye.tour = eye.to = undefined; eye.push = 0; };
  /* by: how many times bigger it should look. */
  const closer = (by) => { const at = log(eye[lens()]), to = at + ahead.zoom + log(by); ahead.zoom = min(log(NEAR), max(log(FAR), to)) - at; };
  canvas.addEventListener('pointerdown', (e) => { if (hatching) { egg.hold(true); return; } fingers.set(e.pointerId, [e.clientX, e.clientY]); try { canvas.setPointerCapture(e.pointerId); } catch { /* the finger is already gone */ } if (fingers.size === 1) far = speed = 0; gap = 0; eye.push = 0; held = true; cursor(); });
  canvas.addEventListener('pointermove', (e) => {
    const a = fingers.get(e.pointerId); if (!a) return;
    const dx = e.clientX - a[0], dy = e.clientY - a[1]; a[0] = e.clientX; a[1] = e.clientY;
    if (fingers.size > 1) { const [m, n] = [...fingers.values()], g = hypot(m[0] - n[0], m[1] - n[1]); grab((m[0] + n[0]) / 2, (m[1] + n[1]) / 2, !gap); if (gap && g) closer(g / gap); gap = g; far = 99; return; }
    far += abs(dx) + abs(dy); if (far < 8) return;
    stop(); const k = 1.25 * PI / (canvas.clientWidth * eye.span), dt = max(8, e.timeStamp - when) / 1000; when = e.timeStamp;
    ahead.turn -= dx * k; ahead.tilt = min(.66, max(-.5, eye.tilt + ahead.tilt + dy * .004)) - eye.tilt; speed = speed * .6 - dx * k / dt * .4;
  });
  const lift = (e) => {
    if (hatching) { egg.hold(false); return; }
    if (!fingers.delete(e.pointerId)) return; gap = 0; if (fingers.size) return;
    held = false; cursor(); busy(.4);
    if (e.type !== 'pointerup' || !tank) return;
    if (far >= 8) { if (e.timeStamp - when < 90 && (want.motion ?? 1) === 1) eye.push = min(7, max(-7, speed)); return; }
    const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    if (want.edit) { const cell = tank.square(x, y); if (cell) send({ type: 'square', cell }); }
    else send({ type: 'animal', id: tank.animal(x, y, r.width, r.height) });
  };
  canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
  /* The wheel, or two fingers on a trackpad. A pinch on a trackpad arrives as a wheel with Ctrl held, and in Safari as a gesture. */
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (hatching || !want) return; const lines = e.deltaMode ? 16 : 1, d = min(120, max(-120, e.deltaY * lines)); grab(e.clientX, e.clientY, true); closer(exp(-d * (e.ctrlKey ? .01 : .0014))); }, { passive: false });
  let pinch = 1;
  canvas.addEventListener('gesturestart', (e) => { e.preventDefault(); pinch = 1; });
  canvas.addEventListener('gesturechange', (e) => { e.preventDefault(); if (fingers.size || hatching || !want) return; grab(e.clientX, e.clientY, true); closer(e.scale / pinch); pinch = e.scale; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('keydown', (e) => { if (hatching) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) egg.hold(true); } return; } const z = { '+': 1.2, '=': 1.2, '-': 1 / 1.2, _: 1 / 1.2 }[e.key]; if (z && !e.ctrlKey && !e.metaKey) { e.preventDefault(); closer(z); return; } const d = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (!d) return; e.preventDefault(); const t = (eye.to ?? eye.turn) + d * PI / 8; stop(); eye.to = t; });
  canvas.addEventListener('keyup', () => { if (hatching) egg.hold(false); });

  const api = { sync, draw, eye, R, stop: false, K, sharp: { turning, resting }, fresh() { shadowAge = 9; }, tour() { stop(); eye.tilt = 0; eye.tour = 0; }, get tank() { return tank; }, get egg() { return egg; }, get want() { return want; } };
  requestAnimationFrame(frame);
  return api;
}
