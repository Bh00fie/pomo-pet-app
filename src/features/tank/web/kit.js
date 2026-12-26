/* The plants and two small textures. Plain three.js: every shape is worked out from numbers, so there are no model or image files. */
import * as T from 'three';

  const { sin, cos, PI, min, max, abs, sqrt, pow, exp } = Math;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
  const ease = (t) => (t = clamp(t), t * t * (3 - 2 * t));

  const col = (c) => new T.Color(c);

  let grainTex, spotTex;
  function grain() {
    if (grainTex) return grainTex;
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), d = x.createImageData(128, 128);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < d.data.length; i += 4) { const v = rnd(), g = v < .1 ? 196 : v > .92 ? 255 : 228 + rnd() * 20; d.data[i] = d.data[i + 1] = d.data[i + 2] = g; d.data[i + 3] = 255; }
    x.putImageData(d, 0, 0); grainTex = new T.CanvasTexture(c); grainTex.wrapS = grainTex.wrapT = T.RepeatWrapping; grainTex.colorSpace = T.SRGBColorSpace; grainTex.userData.shared = true; return grainTex;
  }
  function spots() {
    if (spotTex) return spotTex;
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
    x.fillStyle = '#FFF6E6'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#EE6A50';
    [[20, 40, 11], [62, 78, 15], [98, 30, 9], [134, 62, 14], [176, 34, 12], [206, 84, 10], [240, 52, 13], [150, 100, 8], [40, 104, 8]].forEach(([a, b, r]) => { x.beginPath(); x.ellipse(a, b, r, r * .85, 0, 0, 7); x.fill(); });
    spotTex = new T.CanvasTexture(c); spotTex.colorSpace = T.SRGBColorSpace; spotTex.userData.shared = true; return spotTex;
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

/** What every other file in this folder builds on. shape.js, creatures.js and friends.js add to it. */
export const K = { buildPlant, grain, spots, sway, col, lerp, clamp, ease };
