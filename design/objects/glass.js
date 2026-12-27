/* 4. Blown glass: thin and coloured, with the light of a window in it. At night it shines from inside. */
import * as T from 'three';
import { GLOW } from './tank.js';
import { along, ball, blade, carve, clamp, egg, finger, hose, join, lerp, luck, melt, mix, noise, painted, ramp, rgb, sculpt, shape, step } from './sculpt.js';
import { group, once, put } from './reef.js';
import { K } from './kit.js';
const { sin, cos, PI, min, max, abs, hypot, sqrt, pow, atan2, floor } = Math;
/* Glass is clearest where you look straight through it and strongest at its edge. The bright window on it is a picture in the
   mirror: no lamp is needed. `sways` moves it like the plants. */
const glass = ({ clear = .55, side = T.FrontSide, sways = 0, glow = 1 } = {}) => once(`glass-${clear}-${side}-${sways}-${glow}`, () => {
  const m = new T.MeshStandardMaterial({ color: '#fff', vertexColors: true, roughness: .16, transparent: true, side });
  m.onBeforeCompile = (s) => {
    s.uniforms.uGlow = GLOW; s.uniforms.uT = K.sway;
    if (sways) s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 at = modelMatrix * vec4(0., 0., 0., 1.); float b = pow(clamp(transformed.y / ${sways.toFixed(2)}, 0., 1.4), 2.); transformed.x += sin(uT * .9 + transformed.y * 1.7 + at.x * 2.) * .06 * b; transformed.z += cos(uT * .7 + transformed.y * 1.4 + at.z * 2.) * .04 * b;`);
    s.fragmentShader = 'uniform float uGlow;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 look = normalize(vViewPosition), n = normalize(normal); float edge = pow(1. - abs(dot(look, n)), 2.2); vec3 mir = reflect(-look, n);
      vec2 w = mir.xy / (1.02 + mir.z); vec2 q = (w - vec2(-.34, .42)) * mat2(.96, .28, -.28, .96); float pane = smoothstep(.19, .15, abs(q.x)) * smoothstep(.24, .2, abs(q.y)) * smoothstep(.008, .022, abs(q.x)) * smoothstep(.008, .022, abs(q.y));
      float low = smoothstep(.5, .95, length(w)) * smoothstep(1.2, .95, length(w)) * smoothstep(-.1, -.7, w.y);
      outgoingLight = mix(outgoingLight, vColor.rgb * (1.12 + .25 * edge), .45) + vColor.rgb * edge * .35 + vec3(1.) * (pane * .8 + low * .22);
      outgoingLight += vColor.rgb * uGlow * ${glow.toFixed(2)} * (.75 + .5 * (1. - edge));
      diffuseColor.a = clamp(mix(${clear.toFixed(2)}, 1., edge) + pane * .6 + uGlow * .12, 0., 1.);
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `glass-${clear}-${sways}-${glow}`; return m;
});
export const blown = (g, o, shade = true) => { const q = new T.Mesh(g, glass(o)); q.castShadow = shade; q.userData.own = true; q.renderOrder = 3; return q; };

/* Many curled horns pulled from one hot lump, each ending in a tail as thin as a thread. */
function curls(seed, n, c, tall) {
  const r = luck(seed), cs = c.map(rgb), out = [];
  for (let i = 0; i < n; i++) {
    const k = i / n, a = i * 2.4 + r() * .3, lift = lerp(1.5, .62, pow(k, .8)), L = tall * lerp(1, .78, k) * (.85 + r() * .25), p = [], w = .05 * (.8 + r() * .35), curl = (r() < .5 ? -1 : 1) * (2.2 + r() * 1.6); let d = [cos(lift), sin(lift)], x = .03 + k * .09, y = .02, tw = 0; p.push([cos(a) * .02, -.03, sin(a) * .02]);
    for (let j = 1; j <= 16; j++) { const t = j / 16, bend = t < .5 ? (1.25 - lift) * .1 : -.05 - pow((t - .5) * 2, 2) * .62; const an = atan2(d[1], d[0]) + bend; d = [cos(an), sin(an)]; x += d[0] * L / 16; y += d[1] * L / 16; tw += t * t * curl * .05; p.push([cos(a + tw) * x, max(.03, y), sin(a + tw) * x]); }
    const tone = r(); out.push(hose(p, (t) => max(.003, w * pow(sin(PI * lerp(.32, 1, pow(t, .8))), .9)), (t) => mix(ramp(cs, clamp(t * 1.05 + tone * .12)), [1, 1, 1], .12 * step(.4, .9, sin(t * 60))), 9, 34));
  }
  return join(out);
}
/* Bowls inside bowls. The rim was let loose while the glass was soft, so it fell into waves. */
function bowls() {
  const out = [], make = (R, H, waves, amp, ph, c, x, z, tilt) => { const N = 72, S = 16, pos = [], col = [], idx = [], cs = c.map(rgb); for (let j = 0; j <= S; j++) for (let i = 0; i <= N; i++) { const s = j / S, a = i / N * PI * 2, f = amp * pow(s, 2.2) * sin(a * waves + ph), rr = R * pow(s, .62) * (1 + f * .8), y = H * pow(s, 2.0) * (1 + f * 1.8) + .015; pos.push(x + cos(a) * rr + y * tilt, y, z + sin(a) * rr); const thread = step(.55, .9, sin(a * 36)) * .45, lip = step(.955, .985, s); col.push(...mix(mix(ramp(cs, s), rgb('#FFF6DC'), thread * s), rgb('#C4452F'), lip * .9)); if (i < N && j < S) { const o = j * (N + 1) + i; idx.push(o, o + N + 1, o + 1, o + 1, o + N + 1, o + N + 2); } } out.push(shape(pos, null, col, idx)); };
  make(.4, .27, 6, .12, 0, ['#F06A2C', '#FFA53D', '#FFD27A'], 0, 0, .1); make(.25, .3, 5, .13, 1.2, ['#E9573F', '#FF8F4A', '#FFC76B'], .02, -.01, -.1); make(.13, .31, 4, .13, 2, ['#B93A3F', '#F2643F', '#FFA953'], .02, .0, .12); return join(out);
}
/* Reeds with a thread of another colour turned round them. The tip was still soft and bent over. */
const reeds = () => join([[.03, .02, .98, .3, .5], [.13, .09, .74, .6, 1], [-.13, .07, .82, 2.5, 1], [.03, -.14, .66, 4.6, 1.1], [-.1, -.1, .5, 3.7, 1.4], [.15, -.07, .46, 5.7, 1.5], [-.02, .17, .4, 1.5, 1.5]].map(([x, z, h, a, lean], i) => {
  const p = []; for (let j = 0; j <= 13; j++) { const t = j / 13, o = lean * .14 * t * t; p.push([x + cos(a) * o + sin(t * 5 + i) * .012, h * t - .03, z + sin(a) * o]); } const e = p[p.length - 1], R = .045 + .02 * (i % 3); for (let j = 1; j <= 9; j++) { const w = j / 9 * PI * 1.45, k = R * (1 - j / 9 * .45); p.push([e[0] + cos(a) * (R - k * cos(w)), e[1] + k * sin(w), e[2] + sin(a) * (R - k * cos(w))]); }
  const cs = [['#0B5F57', '#1F9F88', '#9BE8B4'], ['#174F80', '#2A8FB4', '#A9E6E6']][i % 2].map(rgb), S = 12, g = hose(p, (t) => lerp(.03, .0075, pow(t, .8)) + .006 * step(.97, 1, t), (t) => ramp(cs, t), S, 110), n = g.attributes.position.count, C = g.attributes.color; for (let q = 0; q < n - 1; q++) if ((q % S + floor(q / S) * .5) % S < 1.6) C.setXYZ(q, lerp(C.getX(q), 1, .55), lerp(C.getY(q), .95, .55), lerp(C.getZ(q), .78, .55)); return g; }));
const drops = () => { const cs = ['#1E8F6E', '#5CCB8A', '#E9F7A6'].map(rgb), cs2 = ['#2B8FA8', '#66D0C9', '#D9FBEA'].map(rgb); return join(Array.from({ length: 13 }, (_, i) => { const a = i * 2.4, k = i / 13, o = lerp(.04, .3, k), h = lerp(.42, .15, k); return blade((t) => [cos(a) * (.02 + o * pow(t, 1.3)), h * sin(t * PI * .55) - .02, sin(a) * (.02 + o * pow(t, 1.3))], a, (t) => max(.002, .066 * pow(sin(PI * lerp(.06, .99, pow(t, 1.5))), .8)), (t) => max(.002, .03 * pow(sin(PI * lerp(.06, .99, pow(t, 1.5))), .8)), (t, x) => mix(ramp(i % 3 ? cs : cs2, t), [1, 1, .9], step(.12, .04, abs(x)) * .5), { steps: 22, sides: 14, crease: -.1 }); })); };
function star() {
  const tips = Array.from({ length: 5 }, (_, i) => { const a = i / 5 * PI * 2 + .25, b = a + .5; return [[cos(a) * .17, .06, sin(a) * .17], [cos(a) * .2 + cos(b) * .13, .07 + (i % 2) * .05, sin(a) * .2 + sin(b) * .13]]; }), c = ['#FFD9A0', '#FF8A5C', '#E0406B', '#8E2F7A'].map(rgb);
  return sculpt((x, y, z) => { let d = egg(x, y, z, [0, .075, 0], [.12, .07, .12]); for (const [p, q] of tips) d = melt(d, min(finger(x, y, z, [0, .07, 0], p, .075, .05), finger(x, y, z, p, q, .05, .008)), .035); return d; }, [-.36, -.03, -.36, .36, .18, .36], .0125, (x, y, z) => { const r = hypot(x, z), s = atan2(z, x) + r * 9; return mix(ramp(c, clamp(r * 3)), [1, .96, .85], step(.72, .95, sin(s * 5)) * .75 * step(.03, .08, r)); });
}
/* A fisherman's float: a glass ball with an open side to swim into, and the rope that held it. */
function float() {
  const R = .4, S = 40, N = 64, d = new T.Vector3(.38, .16, .91).normalize(), up = new T.Vector3(0, 1, 0), q = new T.Quaternion().setFromUnitVectors(up, d), pos = [], col = [], idx = [], v = new T.Vector3(), open = .62, c = ['#8BE3D2', '#3FB6B0', '#1D7F97'].map(rgb);
  for (let j = 0; j <= S; j++) for (let i = 0; i <= N; i++) { const t = open + (PI - open) * j / S, a = i / N * PI * 2, lip = pow(1 - min(1, (t - open) / .16), 2) * .055; v.set(sin(t) * cos(a) * (R + lip), cos(t) * R + lip * .5, sin(t) * sin(a) * (R + lip)).applyQuaternion(q); pos.push(v.x, v.y + R - .05, v.z); const sw = sin(a * 3 + t * 5 + 2 * noise(v.x * 5, v.y * 5, v.z * 5)); col.push(...mix(ramp(c, clamp(.35 + .3 * sw + .4 * (t - open) / PI)), rgb('#F2FFF4'), lip > .03 ? .6 : 0)); if (i < N && j < S) { const o = j * (N + 1) + i; idx.push(o, o + N + 1, o + 1, o + 1, o + N + 1, o + N + 2); } }
  const g = shape(pos, null, col, idx); return g;
}
function rope() {
  const R = .412, q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(.38, .16, .91).normalize()), v = new T.Vector3(), P = (t, a, r = R) => { v.set(sin(t) * cos(a) * r, cos(t) * r, sin(t) * sin(a) * r).applyQuaternion(q); return [v.x, v.y + .35, v.z]; }, c = [rgb('#A97445'), rgb('#E2B77E')], tw = (n) => (t) => mix(c[0], c[1], .5 + .5 * sin(t * n)), out = [], n = 7;
  const ring = Array.from({ length: 41 }, (_, i) => P(.78, i / 40 * PI * 2, R + .004)); out.push(hose(ring, () => .013, tw(230), 7, 90));
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const a = i / n * PI * 2; out.push(hose(Array.from({ length: 9 }, (_, j) => { const t = j / 8; return P(lerp(.78, 2.95, t), a + s * t * PI * 2 / n * 1.5, R + .002); }), () => .0085, tw(120), 6, 34)); }
  return join(out);
}
const plate = () => { const N = 60, S = 10, pos = [], col = [], idx = [], c = ['#D8F7C9', '#7FD6A0', '#2F9E8A'].map(rgb), gap = .3; for (let i = 0; i <= N; i++) for (let j = 0; j <= S; j++) { const u = i / N, s = j / S, a = gap / 2 + u * (PI * 2 - gap), w = 1 + .05 * sin(a * 6); pos.push(cos(a) * s * w, .16 * pow(s, 4) + .03 * s * sin(a * 6), sin(a) * s * w); col.push(...mix(mix(ramp(c, s), [1, 1, .92], step(.7, .95, sin(a * 18 + s * 5)) * .5 * s), rgb('#1D7F97'), step(.94, .98, s) * .8)); if (i < N && j < S) { const o = i * (S + 1) + j; idx.push(o, o + S + 1, o + 1, o + 1, o + S + 1, o + S + 2); } } return shape(pos, null, col, idx); };
const twoSides = (g, o) => group(blown(g, { ...o, side: T.BackSide }, false), Object.assign(blown(g, { ...o, side: T.FrontSide }), { renderOrder: 4 }));
export const GLASS = {
  off: .1,
  coral: (c) => (c ? twoSides(once('g-bowl', bowls), { clear: .5, glow: .75 }) : blown(once('g-curl', () => curls(5, 21, ['#7C1E4B', '#E0335A', '#FF7C66', '#FFD79A'], .62)), { clear: .82, glow: .7 })),
  weed: (h) => (h > .75 ? blown(once('g-reed', reeds), { clear: .72, sways: .95, glow: .7 }) : blown(once('g-drop', drops), { clear: .66, sways: .6, glow: .7 })),
  star: () => blown(once('g-star', star), { clear: .8, glow: .7 }),
  pot: () => { const g = twoSides(once('g-float', float), { clear: .34, glow: .4 }), r = new T.Mesh(once('g-rope', rope), new T.MeshStandardMaterial({ color: '#fff', vertexColors: true, roughness: .95 })); r.castShadow = true; g.add(r); return g; },
  pad: (q) => { const g = twoSides(once('g-plate', plate), { clear: .5, glow: .35 }); g.children.forEach((m) => { m.renderOrder = 9; }); if (q) { const f = blown(once('g-bloom', () => curls(8, 13, ['#FFE3EE', '#FF8FB5', '#D94B86'], .6)), { clear: .8, glow: .6 }); f.renderOrder = 10; f.scale.setScalar(1.1); f.position.y = .03; g.add(f); } return g; },
  names: ['Curled glass', 'Glass bowls', 'Twisted reeds', 'Glass drops', 'Swirl star', 'Glass float'],
};
