/* The fish, the plants and two small textures. Plain three.js: every shape is worked out from numbers, so there are no model or image files. */
(function () {
  'use strict';
  const T = window.THREE;
  const { sin, cos, PI, min, max, abs, sqrt, pow, exp } = Math;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
  const ease = (t) => (t = clamp(t), t * t * (3 - 2 * t));

  /* The species records, copied from the app: src/features/pet/model.ts. Nothing has been added. */
  const SPECIES = {
    'coral-tetra': { name: 'Coral Tetra', hsl: [12, 62, 56], fry: [30, 18, .72, .7, .7], juvenile: [46, 27, .92, .9, .9], elder: [64, 36, 1.15, 1.1, 1.1] },
    'golden-koi': { name: 'Golden Koi', hsl: [40, 82, 58], fry: [32, 20, .8, .76, .76], juvenile: [50, 30, 1.02, .96, .96], elder: [70, 41, 1.28, 1.16, 1.16] },
    'indigo-betta': { name: 'Indigo Betta', hsl: [248, 68, 46], fry: [26, 15, .98, .95, .95], juvenile: [40, 22, 1.4, 1.3, 1.3], elder: [56, 31, 1.85, 1.7, 1.7] },
    'reef-shark': { name: 'Reef Shark', hsl: [205, 14, 46], crescent: true, fry: [34, 14, .85, 1.6, .55], juvenile: [54, 21, 1, 1.9, .65], elder: [76, 28, 1.2, 2.3, .75] },
    clownfish: { name: 'Clownfish', hsl: [350, 90, 58], stripes: true, fry: [28, 19, .65, .6, .6], juvenile: [42, 29, .8, .75, .75], elder: [58, 40, .95, .9, .9] },
  };
  const PX = 0.0185;   // one unit of the app's fish numbers, in tank units

  const col = (c) => new T.Color(c);
  const hsl = (h, s, l) => new T.Color().setStyle(`hsl(${h}, ${s}%, ${l}%)`);

  /* ---------- fish ---------- */

  /* Same curves as the app's src/features/pet/geometry.ts, with y pointing up. */
  function finShape(points, kx, ky, span) {
    const p = (x, y) => [x * kx * span * PX, -y * ky * span * PX];
    const s = new T.Shape(); s.moveTo(0, 0);
    points.forEach(([cx, cy, x, y]) => s.quadraticCurveTo(...p(cx, cy), ...p(x, y)));
    return s;
  }
  const ROUND_TAIL = [[-15, -15, -25, -4], [-17, 0, -25, 4], [-15, 15, 0, 0]];
  const CRESCENT_TAIL = [[-20, -22, -34, -7], [-13, -1, -30, 9], [-19, 15, 0, 0]];
  const DORSAL = [[4, -13, 13, -5], [5, -1, 0, 0]];
  const PECTORAL = [[6, 9, 13, 7], [6, 3, 0, 0]];

  function slab(shape, depth) {
    const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: depth * .4, bevelThickness: depth * .4, bevelSegments: 2, curveSegments: 14 });
    g.translate(0, 0, -depth / 2); return g;
  }

  function buildFish(id, stage, sick) {
    const sp = SPECIES[id], [len, hei, tailSpan, dorsalScale, pecScale] = sp[stage];
    const [h, s0, l] = sp.hsl, s = sick ? s0 * .3 : s0;
    const main = hsl(h, s, l), shade = hsl(h, s, max(l - 20, 8)), belly = hsl(h, max(s - 32, 8), min(l + 30, 92));
    const rx = len / 2 * PX, ry = hei / 2 * PX, rz = ry * .62;
    const kx = len / 56, ky = hei / 32;

    // Body: a rounded form along x. Colour is painted on the vertices: dark back, pale belly, stripes.
    const NU = 84, NV = 26, pos = [], colr = [], idx = [], c = new T.Color(), white = col('#ffffff'), dark = col('#1b2230');
    for (let i = 0; i <= NU; i++) {
      const u = -1 + 2 * i / NU, f = pow(max(0, 1 - pow(abs(u), 2.15)), .56) * (1 - .1 * max(0, -u));
      for (let j = 0; j <= NV; j++) {
        const a = j / NV * PI * 2, y = cos(a), z = sin(a);
        pos.push(rx * u, ry * f * y, rz * f * z);
        c.copy(main).lerp(shade, clamp((y - .55) * 1.5) * .55).lerp(belly, ease((-y - .12) / .5) * .85);
        if (sp.stripes) for (const at of [-.5, .02, .56]) {
          const d = abs(u - at); if (d < .13) c.copy(white); else if (d < .175) c.copy(dark);
        }
        colr.push(c.r, c.g, c.b);
        if (i < NU && j < NV) { const n = NV + 1, k = i * n + j; idx.push(k, k + 1, k + n, k + 1, k + n + 1, k + n); }
      }
    }
    const bg = new T.BufferGeometry();
    bg.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    bg.setAttribute('color', new T.Float32BufferAttribute(colr, 3));
    bg.setIndex(idx); bg.computeVertexNormals();
    const skin = new T.MeshStandardMaterial({ vertexColors: true, roughness: .55, side: T.DoubleSide });
    const finMat = new T.MeshStandardMaterial({ color: shade, roughness: .6, side: T.DoubleSide });
    const pecMat = new T.MeshStandardMaterial({ color: main.clone().lerp(shade, .6), roughness: .6, side: T.DoubleSide });

    const g = new T.Group(), th = max(.018, ry * .1);
    const body = new T.Mesh(bg, skin); g.add(body);
    const tail = new T.Group(); tail.position.x = -rx * .97;
    tail.add(new T.Mesh(slab(finShape(sp.crescent ? CRESCENT_TAIL : ROUND_TAIL, kx, ky, tailSpan), th), finMat)); g.add(tail);
    const dorsal = new T.Mesh(slab(finShape(DORSAL, kx, ky, dorsalScale), th), finMat);
    dorsal.position.set(-6 * kx * PX, 12.4 * ky * PX, 0); g.add(dorsal);
    const pecs = [1, -1].map((side) => {
      const m = new T.Mesh(slab(finShape(PECTORAL, kx, ky, pecScale * 1.15), th * .8), pecMat);
      m.position.set(-1 * kx * PX, -3 * ky * PX, side * rz * .86); m.rotation.set(side * -.7, 0, .15); g.add(m); return m;
    });
    const er = 3.4 * min(kx, ky) * PX, ex = 17.5 * kx * PX, ey = 3 * ky * PX;
    const u = ex / rx, f = pow(1 - pow(u, 2.15), .56), ez = rz * f * sqrt(max(0, 1 - pow(ey / (ry * f), 2)));
    const eyeW = new T.MeshStandardMaterial({ color: sick ? '#d9d5cc' : '#ffffff', roughness: .3 }), eyeB = new T.MeshStandardMaterial({ color: '#14121c', roughness: .25 });
    for (const side of [1, -1]) {
      const w = new T.Mesh(new T.SphereGeometry(er * 1.35, 18, 14), eyeW); w.position.set(ex, ey, side * (ez - er * .55)); g.add(w);
      const b = new T.Mesh(new T.SphereGeometry(er * .92, 16, 12), eyeB); b.position.set(ex + er * .3, ey, side * (ez + er * .05)); g.add(b);
    }
    g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
    return { g, tail, pecs, len: rx * 2 };
  }

  /* ---------- small textures, drawn in code ---------- */

  let grainTex, spotTex;
  function grain() {
    if (grainTex) return grainTex;
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), d = x.createImageData(128, 128);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < d.data.length; i += 4) { const v = rnd(), g = v < .1 ? 196 : v > .92 ? 255 : 228 + rnd() * 20; d.data[i] = d.data[i + 1] = d.data[i + 2] = g; d.data[i + 3] = 255; }
    x.putImageData(d, 0, 0); grainTex = new T.CanvasTexture(c); grainTex.wrapS = grainTex.wrapT = T.RepeatWrapping; grainTex.colorSpace = T.SRGBColorSpace; return grainTex;
  }
  function spots() {
    if (spotTex) return spotTex;
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
    x.fillStyle = '#FFF6E6'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#EE6A50';
    [[20, 40, 11], [62, 78, 15], [98, 30, 9], [134, 62, 14], [176, 34, 12], [206, 84, 10], [240, 52, 13], [150, 100, 8], [40, 104, 8]].forEach(([a, b, r]) => { x.beginPath(); x.ellipse(a, b, r, r * .85, 0, 0, 7); x.fill(); });
    spotTex = new T.CanvasTexture(c); spotTex.colorSpace = T.SRGBColorSpace; return spotTex;
  }

  /* ---------- plants ---------- */

  const sway = { value: 0 };
  function plantMaterial(color, height) {
    const m = new T.MeshStandardMaterial({ color, roughness: .7, side: T.DoubleSide });
    m.onBeforeCompile = (s) => {
      s.uniforms.uT = sway;
      s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        { float t = clamp(position.y / ${height.toFixed(3)}, 0., 1.4); vec4 w = modelMatrix[3];
          transformed.x += sin(uT * .9 + position.y * 1.7 + w.x * 2.) * .13 * t * t; transformed.z += cos(uT * .7 + position.y * 1.4 + w.z * 2.) * .08 * t * t; }`);
    };
    return m;
  }
  /* A stem with an S-bend and pairs of leaves, like the two in the sketch. */
  function buildPlant(height, leaves, color, leafColor, lean) {
    const g = new T.Group(), at = (t) => new T.Vector3(sin(t * 4.4) * .15 * lean + t * t * .12 * lean, t * height, cos(t * 3.1) * .07 - .07);
    const pts = []; for (let i = 0; i <= 10; i++) pts.push(at(i / 10));
    const stem = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 28, .034, 7), plantMaterial(color, height)); g.add(stem);
    const pos = [], idx = [], nor = [], L = .4;
    const leaf = new T.Shape(); leaf.moveTo(0, 0); leaf.quadraticCurveTo(L * .35, L * .3, L, L * .1); leaf.quadraticCurveTo(L * .45, -L * .16, 0, 0);
    const lg = new T.ExtrudeGeometry(leaf, { depth: .012, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 1, curveSegments: 9 }), lp = lg.attributes.position, ln = lg.attributes.normal, v = new T.Vector3(), q = new T.Matrix4(), e = new T.Euler();
    for (let i = 0; i < leaves; i++) {
      const t = .16 + .84 * i / (leaves - 1), s = (1.15 - .55 * t), c = at(t);
      e.set(0, i * 2.4 + (i % 2) * .3, .55 + t * .35); q.compose(c, new T.Quaternion().setFromEuler(e), new T.Vector3(s, s, s));
      for (let k = 0; k < lp.count; k++) { v.fromBufferAttribute(lp, k).applyMatrix4(q); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(ln, k).applyEuler(e); nor.push(v.x, v.y, v.z); idx.push(pos.length / 3 - 1); }
    }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); G.setIndex(idx);
    g.add(new T.Mesh(G, plantMaterial(leafColor, height))); g.children.forEach((m) => { m.castShadow = true; }); return g;
  }

  window.PomoTank = { SPECIES, buildFish, buildPlant, grain, spots, sway, col, lerp, clamp, ease };
})();
