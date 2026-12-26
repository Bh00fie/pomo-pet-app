/* The page round the tank: a phone whose buttons work, and a grid for drawing the tank's shape. */
{
  const $ = (id) => document.getElementById(id), T = window.THREE, K = window.PomoTank, still = matchMedia('(prefers-reduced-motion:reduce)').matches, same = (a, b) => a[0] === b[0] && a[1] === b[1], { PI, min, max, abs, round, floor } = Math;
  const SHAPES = { s: ['S', ['.......', '..###..', '..#....', '..###..', '....#..', '..###..']], square: ['Square', ['.......', '.......', '..###..', '..###..', '..###..']], l: ['L', ['.......', '..#....', '..#....', '..#....', '..####.']], ring: ['Ring', ['.......', '.......', '..###..', '..#.#..', '..###..']] };
  const cellsOf = (rows) => rows.flatMap((r, j) => [...r].flatMap((c, i) => (c === '#' ? [[i - 2, j - 1]] : [])));
  const MODES = [['focus', 'Focusing'], ['done', 'Finished'], ['left', 'Left early'], ['edit', 'Add squares']], MAX = 20, LENGTH = 50;   // seconds a session takes on this page
  const SAY = { done: ['Session done!', 'A Coral Tetra Fry hatched.', 'Focus again'], left: ['You left early', 'One fish is unwell. Your next session clears the water.', 'Start again'], edit: ['Add squares', 'Tap a dashed square to add it.', 'Done'] };
  let cells = cellsOf(SHAPES.s[1]), shape = 's', mode = 'focus', p = .3, paused = false, sec = -1, tank = null, stale = true, last = 0, seen = true;
  const eye = { turn: 0, tilt: 0, zoom: 1, tour: still ? undefined : 0 };

  $('sw').innerHTML = MODES.map(([k, n]) => `<button id="m-${k}" data-m="${k}">${n}</button>`).join(''); $('sh').innerHTML = Object.entries(SHAPES).map(([k, [n]]) => `<button id="s-${k}" data-s="${k}">${n}</button>`).join('');
  $('grid').innerHTML = Array.from({ length: 49 }, (_, n) => { const i = n % 7, j = floor(n / 7); return `<button id="g-${i}-${j}" data-c="${i - 2},${j - 1}" aria-label="Row ${j + 1}, column ${i + 1}"></button>`; }).join('');
  const say = (t) => { $('msg').textContent = t; const e = document.querySelector('.editing .say span'); if (e) e.textContent = t; };
  function marks() { document.querySelectorAll('#grid button').forEach((b) => b.setAttribute('aria-pressed', cells.some((c) => c.join(',') === b.dataset.c))); Object.keys(SHAPES).forEach((k) => $('s-' + k).setAttribute('aria-pressed', k === shape)); MODES.forEach(([k]) => $('m-' + k).setAttribute('aria-pressed', k === mode)); document.body.classList.toggle('editing', mode === 'edit'); }
  function clock() { const e = document.querySelector('.clock'); if (!e) return; const s = round(1500 * (1 - p)); if (s === sec) return; sec = s; const t = String(floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); e.setAttribute('aria-label', t); e.innerHTML = [...t].map((c) => `<i${c === ':' ? ' class="c"' : ''}>${c}</i>`).join(''); }
  function paint() { sec = -1; const go = (n, t, q) => `<button data-go="${n}"${q ? ' class="quiet"' : ''}>${t}</button>`; $('ui').innerHTML = mode === 'focus' ? `<div class="clock" role="timer"></div><div class="act">${go('left', 'Give up', 1)}${go('pause', paused ? 'Resume' : 'Pause')}</div>` : `<div class="say"><b>${SAY[mode][0]}</b><span>${SAY[mode][1]}</span></div><div class="act">${go('focus', SAY[mode][2])}</div>`; clock(); }
  marks(); say(cells.length + ' squares'); paint();

  if (!T || !K || !K.Tank) say('The 3D library did not load. Check your connection and reload.');
  else {
    const cv = $('cv'), R = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, preserveDrawingBuffer: true }); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
    const drop = (w) => w.scene.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.isInstancedMesh || m.isLight) m.dispose(); if (m.material && m.material.map) m.material.map.dispose(); });
    function draw(dt) {
      if (stale) { const o = tank; tank = new K.Tank(cells, eye); if (o) { tank.t = o.t; tank.murk = o.murk; tank.edit = o.edit; drop(o); } tank.set(mode, !o || still); if (o && mode !== 'focus') tank.since -= 3; stale = false; }
      const w = $('phone').clientWidth, h = $('phone').clientHeight, k = min(2, devicePixelRatio || 1); if (!w || !h) return; if (cv.width !== round(w * k) || cv.height !== round(h * k)) R.setSize(round(w * k), round(h * k), false); tank.step(dt, p); if (still) delete eye.v; R.render(tank.scene, tank.camera(w, h)); clock();
    }
    const redraw = () => { if (still) draw(0); };
    function face() { const n = round(eye.turn / (2 * PI)) * 2 * PI; eye.tour = undefined; eye.push = 0; if (still) eye.turn = n; else eye.to = n; }
    function show(m, fresh) { if (m === 'focus' && (fresh || p > .97)) p = 0; mode = m; paused = false; marks(); if (tank) tank.set(m, still); if (m === 'edit') { eye.tilt = 0; face(); } paint(); redraw(); }
    function use(list, name) { cells = list; shape = name; stale = true; marks(); say(list.length + ' squares'); redraw(); }
    function flip(c) { const on = cells.some((q) => same(q, c)), list = on ? cells.filter((q) => !same(q, c)) : [...cells, c]; if (!K.fits(...c)) return say('That is past the edge of this 7 by 7 demo.'); if (on && list.length < 2) return say('A tank needs at least two squares.'); if (list.length > MAX) return say(`This demo stops at ${MAX} squares.`); if (!K.Plan.joined(list)) return say(on ? 'Taking that one out would split the tank in two.' : 'A new square has to touch the tank along one side.'); use(list, ''); }

    $('sw').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) show(b.dataset.m); }); $('sh').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) use(cellsOf(SHAPES[b.dataset.s][1]), b.dataset.s); }); $('grid').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) flip(b.dataset.c.split(',').map(Number)); });
    $('ui').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const g = b.dataset.go; if (g === 'pause') { paused = !paused; paint(); } else show(g, g === 'focus' && mode !== 'edit'); });
    $('tour').addEventListener('click', () => { eye.to = undefined; eye.push = 0; eye.tilt = 0; if (still) { eye.turn += PI / 4; redraw(); } else eye.tour = 0; });

    /* Drag to turn, two fingers to zoom, arrow keys too. */
    const pts = new Map(); let far = 0, speed = 0, when = 0, gap = 0; const stop = () => { eye.tour = eye.to = undefined; eye.push = 0; };
    cv.addEventListener('pointerdown', (e) => { pts.set(e.pointerId, [e.clientX, e.clientY]); cv.setPointerCapture(e.pointerId); if (pts.size === 1) far = speed = 0; gap = 0; });
    cv.addEventListener('pointermove', (e) => { const a = pts.get(e.pointerId); if (!a) return; const dx = e.clientX - a[0], dy = e.clientY - a[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size > 1) { const [m, n] = [...pts.values()], g = Math.hypot(m[0] - n[0], m[1] - n[1]); if (gap) eye.zoom = min(2.2, max(.8, eye.zoom * g / gap)); gap = g; far = 99; redraw(); return; } far += abs(dx) + abs(dy); if (far < 6) return; stop(); const k = 1.25 * PI / $('phone').clientWidth; eye.turn -= dx * k; eye.tilt = min(.66, max(-.5, eye.tilt + dy * .004)); const now = performance.now(), dt = max(8, now - when) / 1000; when = now; speed = speed * .6 - dx * k / dt * .4; redraw(); });
    const end = (e) => { if (!pts.delete(e.pointerId) || pts.size) return; if (e.type === 'pointerup' && far < 6 && mode === 'edit' && tank) { const r = cv.getBoundingClientRect(), c = tank.pick((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); if (c && !cells.some((q) => same(q, c))) flip(c); } else if (!still && far > 6 && performance.now() - when < 90) eye.push = min(7, max(-7, speed)); }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    cv.addEventListener('wheel', (e) => { if (!e.ctrlKey) return; e.preventDefault(); eye.zoom = min(2.2, max(.8, eye.zoom * Math.exp(-e.deltaY * .01))); redraw(); }, { passive: false }); cv.addEventListener('keydown', (e) => { const d = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (!d) return; e.preventDefault(); const t = (eye.to ?? eye.turn) + d * PI / 8; stop(); if (still) { eye.turn = t; redraw(); } else eye.to = t; });
    new IntersectionObserver((l) => { seen = l[l.length - 1].isIntersecting; }).observe($('phone')); addEventListener('resize', redraw);
    function frame(now) { const dt = min(.1, (now - last) / 1000 || 0); last = now; if (mode === 'focus' && !paused) { p = min(1, p + dt / LENGTH); if (p >= 1) show('done'); } if (seen) draw(dt); if (!window.ten.hold) requestAnimationFrame(frame); }
    window.ten = { eye, show, use, flip, draw, R, hold: false, at: (x) => { p = x; }, get cells() { return cells; }, get tank() { return tank; }, get mode() { return mode; }, get p() { return p; } };
    if (still) draw(0); else requestAnimationFrame(frame);
  }
}
