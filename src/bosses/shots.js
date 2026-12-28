// Things the bosses throw. Every one has a face and flies face first. 'return' is the glowing one to whip back.
import * as THREE from 'three';
import { glow } from '../shared/look.js';
import { C, mix, sstep, ell, cap, both, sculpt, tube, heartGeo, fromGeo, M, Bones, Clay } from './sculpt.js';
import { bossMat, inkMat } from './rig.js';
import { rollGeo } from './challah.js';
import { meatGeo } from './spagthulhu.js';
import { roseGeo } from './ex.js';

const tmp = new THREE.Color(), uni = { uRage: { value: 0 }, uSwell: { value: 0 }, uT: { value: 0 }, uFlash: { value: 0 }, uHot: { value: C(0xff7a1a) }, uTint: { value: C(0xffffff) } };
let mat, ink; const geos = {};
/** draw(clay) -> group with body and ink; geometry and materials are shared by every copy of one kind */
export function solid(key, draw, inkW = 0.03) {
  let g = geos[key]; if (!g) { const clay = new Clay(new Bones().add('b', null, 0, 0, 0)); draw(clay); g = geos[key] = clay.build(); for (const k of ['body', 'ink']) { g[k].deleteAttribute('skinIndex'); g[k].deleteAttribute('skinWeight'); } }
  mat ??= bossMat(uni, { key: 's' }); const o = new THREE.Group(), m = new THREE.Mesh(g.body, mat); m.castShadow = true; o.add(m); if (inkW) { (ink ??= {})[inkW] ??= inkMat(uni, inkW); o.add(new THREE.Mesh(g.ink, ink[inkW])); } return o;
}
/** eyes with pupils looking a little inward; mood: angry | love | scared | happy */
export function face(clay, x, y, z, r, mood = 'angry', o = {}) {
  const w = o.w ?? 'b', gap = o.gap ?? 0.42; for (const s of [-1, 1]) { const ex = x + s * r * gap, R = r * (o.eye ?? 0.27);
    if (mood === 'love') clay.add(heartGeo(ex, y, z, R * 1.15, R * 0.5, 14, 5), { c: C(0xff1f4b), w, gloss: 1 }); else { clay.add(fromGeo(new THREE.SphereGeometry(R, 12, 9), M(ex, y, z, 0, 0, 0, [1, 1.12, 0.7])), { c: C(0xffffff), w, gloss: 0.4 }); clay.add(fromGeo(new THREE.SphereGeometry(R * 0.5, 9, 7), M(ex - s * R * 0.18, y - R * 0.05, z + R * 0.52, 0, 0, 0, [1, 1.15, 0.5])), { c: C(0x1a0c12), w, gloss: 1, ink: false }); }
    if (mood !== 'love' && mood !== 'happy') { const k = mood === 'angry' ? 1 : -0.8; clay.add(tube([[ex - s * R * 1.05, y + R * (1.35 - 0.45 * k), z + R * 0.45, R * 0.2], [ex, y + R * 1.45, z + R * 0.5, R * 0.28], [ex + s * R * 1.1, y + R * (1.4 + 0.45 * k), z + R * 0.2, R * 0.16]], 5), { c: C(0x4a1d0a), w }); } }
  const my = y - r * (o.my ?? 0.42); if (mood === 'love') clay.add([cap([[x - r * 0.1, my + r * 0.05, z + r * 0.1, r * 0.1], [x + r * 0.1, my + r * 0.05, z + r * 0.1, r * 0.1]], { k: 0.03 }), cap([[x - r * 0.09, my - r * 0.1, z + r * 0.1, r * 0.11], [x + r * 0.09, my - r * 0.1, z + r * 0.1, r * 0.11]], { k: 0.03 })].map((p) => sculpt([p], r * 0.07)), { c: C(0xc8102e), w, gloss: 1 });
  else { const up = mood === 'happy' ? 1 : -0.55; if (mood !== 'scared') clay.add(tube(Array.from({ length: 9 }, (_, i) => { const a = i / 4 - 1; return [x + a * r * 0.3, my + up * r * 0.16 * (a * a - 0.5), z + r * (0.1 - 0.05 * a * a), r * 0.055]; }), 5), { c: C(0x3a130c), w, ink: false }); if (mood === 'scared') clay.add(fromGeo(new THREE.SphereGeometry(r * 0.15, 10, 8), M(x, my, z + r * 0.06, 0, 0, 0, [1, 1.3, 0.5])), { c: C(0x3a130c), w, ink: false }); }
}
/** the glowing ball as a prop in a boss's hand */
export function goldProp(clay, x, y, z, bone, r = 0.55) { clay.add(fromGeo(new THREE.SphereGeometry(r, 14, 9), M(x, y, z)), { c: (px, py) => mix(C(0xff9500), C(0xffd21f), (py - y) / r * 0.5 + 0.6, tmp).multiplyScalar(1.35), w: bone, gloss: 0.6 }); clay.add(fromGeo(new THREE.TorusGeometry(r * 1.45, r * 0.09, 4, 22), M(x, y, z, 0.25)), { c: C(0x8dff5a).multiplyScalar(1.7), w: bone, gloss: 0, ink: false }); face(clay, x, y + r * 0.1, z + r * 0.86, r, 'scared', { w: bone, eye: 0.3 }); }
const DRAW = {
  roll: (c) => { c.add(rollGeo(0, 0, 0, 0.62), { c: (x, y) => mix(C(0xb4581a), C(0xf0a94f), 0.5 + 0.5 * Math.sin(y * 9), tmp), w: 'b', gloss: 1 }); const n = c.count; let q = 1; const rand = () => (q = (q * 16807) % 2147483647) / 2147483647; c.seeds(0, n, 26, (x, y, z) => y > 0.12, rand, { size: 0.06 }); face(c, 0, 0.06, 0.6, 0.62, 'angry'); },
  meatball: (c) => { c.add(meatGeo(0, 0, 0, 0.6, 0.12), { c: (x, y, z, i, nx, ny) => mix(C(0x5a2814), C(0x9a5230), 0.55 + 0.5 * ny, tmp), w: 'b', gloss: 0.7 }); c.add(sculpt([ell(0, 0.42, 0, 0.5, 0.22, 0.5, { k: 0.1 }), ...[0.6, 1.9, 3.1, 4.2, 5.5].map((a, i) => cap([[Math.sin(a) * 0.42, 0.42, Math.cos(a) * 0.42, 0.12], [Math.sin(a) * 0.6, 0.12 - 0.12 * (i % 2), Math.cos(a) * 0.6, 0.085]], { k: 0.08 }))], 0.095), { c: C(0xe2301a), w: 'b', gloss: 1 }); face(c, 0, 0.04, 0.54, 0.6, 'angry'); },
  heart: (c) => { c.add(heartGeo(0, 0, 0, 0.66, 0.42, 28, 12), { c: (x, y) => mix(C(0xf0506e), C(0xffb9a8), sstep(-0.5, 0.6, y), tmp), w: 'b', gloss: 1 }); face(c, 0, 0.14, 0.4, 0.62, 'love', { eye: 0.24, gap: 0.4, my: 0.46 }); },
  rose: (c) => { roseGeo(c, 0, 0.15, 0, 1.25, 'b'); },
};
/** 'roll' | 'meatball' | 'heart' | 'rose' | 'return' -> {group, box, update, reset} */
export function createShot(type) {
  const group = new THREE.Group(), inner = new THREE.Group(); group.name = 'shot-' + type; group.add(inner); let t = Math.random() * 9;
  if (type === 'return') {
    const core = new THREE.Mesh((geos.core ??= new THREE.IcosahedronGeometry(0.46, 4)), (geos.coreM ??= glow(0xff9a00, 1.5))), halo = new THREE.Mesh((geos.halo ??= new THREE.IcosahedronGeometry(1, 3)), (geos.haloM ??= haloMat(0xffb020, 0.8))), ring = new THREE.Mesh((geos.ring ??= new THREE.TorusGeometry(0.92, 0.06, 8, 40)), (geos.ringM ??= glow(0xffc021, 1.6))), ring2 = new THREE.Mesh(geos.ring, (geos.ring2M ??= glow(0x8dff5a, 1.3)));
    const eyes = solid('returnFace', (c) => face(c, 0, 0.06, 0.4, 0.5, 'scared', { eye: 0.3 }), 0.02); inner.add(core, eyes, ring, ring2, halo);
    return { group, box: { w: 1.1, h: 1.1, d: 1.1, y: 0 }, reset() { t = 0; }, update(dt) { t += dt; const p = 0.5 + 0.5 * Math.sin(t * 11), k = 1 + 0.13 * p; core.scale.set(k * (1 + 0.05 * Math.sin(t * 17)), k * (1 - 0.05 * Math.sin(t * 17)), k); eyes.scale.setScalar(k); halo.scale.setScalar(0.82 + 0.22 * p); const q = (t * 1.6) % 1; ring.scale.setScalar(1.25 - 0.6 * q); ring.rotation.z = t; ring2.scale.setScalar(0.92 + 0.08 * p); ring2.rotation.set(0.35 * Math.sin(t * 3), 0.35 * Math.cos(t * 3), 0); } };
  }
  const art = solid(type, DRAW[type], 0.035); inner.add(art); const s = { roll: 1, meatball: 1.02, heart: 1, rose: 1 }[type];
  return { group, box: { w: 1.0, h: 1.0, d: 1.0, y: 0 }, reset() { t = Math.random() * 6; }, update(dt) { t += dt; uni.uT.value = t;
    if (type === 'rose') { art.rotation.set(1.15, 0, 0); inner.rotation.z = t * 9; art.position.set(0, 0, 0.2); } else if (type === 'heart') { const b = Math.max(0, Math.sin(t * 11)) ** 2; inner.scale.set(s * (1 + 0.16 * b), s * (1 + 0.1 * b), s); inner.rotation.set(0, 0.3 * Math.sin(t * 5), 0.18 * Math.sin(t * 7)); } else { const w = Math.sin(t * 14); inner.scale.set(s * (1 + 0.09 * w), s * (1 - 0.09 * w), s * (1 + 0.05 * w)); inner.rotation.set(0.18 * Math.sin(t * 9), 0, 0.55 * Math.sin(t * 6.5)); } } };
}
/** soft shell of light, brightest at the rim (soft=false) or in the middle (soft=true) */
export function haloMat(color, power = 1, soft = false) {
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  m.onBeforeCompile = (s) => { s.vertexShader = 'varying vec3 vN, vP;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvN = normalMatrix * normal; vP = -mvPosition.xyz;'); s.fragmentShader = 'varying vec3 vN, vP;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `float f = clamp(dot(normalize(vN), normalize(vP)), 0.0, 1.0); diffuseColor.a = ${soft ? 'pow(f, 2.2)' : '(pow(1.0 - f, 2.6) + 0.05 + 0.55 * smoothstep(0.985, 0.995, dot(normalize(vN), normalize(vec3(-0.45, 0.6, 0.66)))))'} * ${power.toFixed(2)};\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'halo' + power + soft; return m;
}
