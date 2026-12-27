/* The plants and two small textures. Plain three.js: every shape is worked out from numbers, so there are no model or image files. */
import * as T from 'three';

  const { sin, cos, PI, min, max, hypot } = Math;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
  const ease = (t) => (t = clamp(t), t * t * (3 - 2 * t));

  const col = (c) => new T.Color(c);

  let grainTex;
  function grain() {
    if (grainTex) return grainTex;
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), d = x.createImageData(128, 128);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < d.data.length; i += 4) { const v = rnd(), g = v < .1 ? 196 : v > .92 ? 255 : 228 + rnd() * 20; d.data[i] = d.data[i + 1] = d.data[i + 2] = g; d.data[i + 3] = 255; }
    x.putImageData(d, 0, 0); grainTex = new T.CanvasTexture(c); grainTex.wrapS = grainTex.wrapT = T.RepeatWrapping; grainTex.colorSpace = T.SRGBColorSpace; grainTex.userData.shared = true; return grainTex;
  }

  /* ---------- plants ---------- */

  const sway = { value: 0 };
  function plantMaterial(color, height) {
    const m = new T.MeshStandardMaterial({ color, roughness: .7, side: T.DoubleSide }); m.userData.sways = true;
    m.onBeforeCompile = (s) => {
      s.uniforms.uT = sway;
      s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        { float t = clamp(position.y / ${height.toFixed(3)}, 0., 1.4); vec4 w = modelMatrix[3];
          transformed.x += sin(uT * .9 + position.y * 1.7 + w.x * 2.) * .13 * t * t; transformed.z += cos(uT * .7 + position.y * 1.4 + w.z * 2.) * .08 * t * t; }`);
    };
    return m;
  }

  /* ---------- one shape instead of many ---------- */

  /* Still things that shine the same way become one shape, because every separate shape costs the phone time in every
     picture. Each corner keeps its own colour. Plants also remember how much, and from where, they sway. */
  const BEND = .63;   // the height at which a plant sways by the full amount
  function fuse(meshes) {
    const lots = new Map(), v = new T.Vector3(), normal = new T.Matrix3();
    meshes.forEach((m) => {
      m.updateWorldMatrix(true, false); const a = m.material, k = [a.roughness, a.side, a.map ? a.map.uuid : '', a.userData.sways, m.castShadow, m.receiveShadow, m.renderOrder].join();
      if (!lots.has(k)) lots.set(k, []); lots.get(k).push(m);
    });
    return [...lots.values()].map((list) => {
      const like = list[0], { roughness, side, map, userData: { sways } } = like.material, size = (n) => list.reduce((sum, m) => sum + n(m.geometry), 0);
      const corners = size((g) => g.attributes.position.count), pos = new Float32Array(corners * 3), nor = new Float32Array(corners * 3), color = new Float32Array(corners * 3), uv = map && new Float32Array(corners * 2), from = sways && new Float32Array(corners * 4), idx = new (corners > 65535 ? Uint32Array : Uint16Array)(size((g) => (g.index || g.attributes.position).count));
      let at = 0, n = 0;
      list.forEach((m) => {
        const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, own = g.attributes.color, c = m.material.color, e = m.matrixWorld.elements; normal.getNormalMatrix(m.matrixWorld);
        for (let i = 0; i < P.count; i++) {
          const o = (at + i) * 3; v.fromBufferAttribute(P, i);
          if (from) from.set([min(1.4, max(0, v.y / BEND)) ** 2 * hypot(e[0], e[1], e[2]), v.y, e[12], e[14]], (at + i) * 4);
          v.applyMatrix4(m.matrixWorld).toArray(pos, o); v.fromBufferAttribute(N, i).applyNormalMatrix(normal).toArray(nor, o); color[o] = c.r * (own ? own.getX(i) : 1); color[o + 1] = c.g * (own ? own.getY(i) : 1); color[o + 2] = c.b * (own ? own.getZ(i) : 1);
          if (uv) { uv[(at + i) * 2] = g.attributes.uv.getX(i); uv[(at + i) * 2 + 1] = g.attributes.uv.getY(i); }
        }
        const count = (g.index || P).count; for (let i = 0; i < count; i++) idx[n++] = at + (g.index ? g.index.getX(i) : i);
        at += P.count;
      });
      const G = new T.BufferGeometry(), put = (name, a, w) => G.setAttribute(name, new T.BufferAttribute(a, w)); put('position', pos, 3); put('normal', nor, 3); put('color', color, 3); if (uv) put('uv', uv, 2); if (from) put('aFrom', from, 4); G.setIndex(new T.BufferAttribute(idx, 1));
      const look = new T.MeshStandardMaterial({ vertexColors: true, roughness, side, map });
      if (sways) look.onBeforeCompile = (s) => {
        s.uniforms.uT = sway;
        s.vertexShader = 'uniform float uT; attribute vec4 aFrom;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          transformed.x += sin(uT * .9 + aFrom.y * 1.7 + aFrom.z * 2.) * .13 * aFrom.x; transformed.z += cos(uT * .7 + aFrom.y * 1.4 + aFrom.w * 2.) * .08 * aFrom.x;`);
      };
      const out = new T.Mesh(G, look); out.castShadow = like.castShadow; out.receiveShadow = like.receiveShadow; out.renderOrder = like.renderOrder; return out;
    });
  }

/** What every other file in this folder builds on. shape.js, creatures.js and friends.js add to it. */
export const K = { plantMaterial, fuse, grain, sway, col, lerp, clamp, ease };
