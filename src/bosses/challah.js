// Challah Kong: a gorilla plaited out of glossy challah, with a velvet challah cover for a cape.
import * as THREE from 'three';
import { clamp, lerp } from '../shared/look.js';
import { C, mix, sstep, rng, ell, cap, both, sculpt, limb, tube, braid, fromGeo, M, Bones, Clay } from './sculpt.js';
import { addEye, clip } from './rig.js';
import { goldProp } from './shots.js';

const DEEP = C(0x6e2a0a), CRUST = C(0xb4581a), HONEY = C(0xe08d33), PALE = C(0xffdf9e), SEAM = C(0x5a1f08), VELVET = C(0x4a35c8), GOLD = C(0xffc23a), tmp = new THREE.Color();

function build() {
  const b = new Bones(), clay = new Clay(b), rand = rng(7);
  b.add('root', null, 0, 0, 0).add('hips', 'root', 0, 1.6, 0).add('chest', 'hips', 0, 3.1, 0).add('head', 'chest', 0, 4.55, 0.7).add('belly', 'hips', 0, 2.3, 0.4);
  for (const [n, s] of [['l', -1], ['r', 1]]) {
    b.add(n + 'Arm', 'chest', 2.0 * s, 4.25, 0).add(n + 'Fore', n + 'Arm', 2.85 * s, 2.65, 0).add(n + 'Hand', n + 'Fore', 2.95 * s, 1.0, 0.3);
    b.add('f' + n + '1', 'hips', 0.95 * s, 1.5, 0.1).add('f' + n + '2', 'f' + n + '1', 1.35 * s, 0.95, 0.45).add('f' + n + '3', 'f' + n + '2', 1.25 * s, 0.35, 0.5);
    b.add(n + 'Pig1', 'head', 1.12 * s, 5.2, 0.75).add(n + 'Pig2', n + 'Pig1', 1.42 * s, 4.7, 0.8).add(n + 'Pig3', n + 'Pig2', 1.5 * s, 4.15, 0.85);
    b.add(n + 'Brow', 'head', 0.52 * s, 5.62, 1.8);
  }
  b.add('cape1', 'chest', 0, 4.3, -1.0).add('cape2', 'cape1', 0, 2.8, -1.3).add('cape3', 'cape2', 0, 1.5, -1.5).add('prop', 'lHand', -2.95, 0.55, 0.75).add('gold', 'lHand', -2.95, 0.55, 0.75);

  // body
  const crust = (x, y) => mix(HONEY, DEEP, sstep(0.8, 1.9, Math.abs(x)) * 0.55 + sstep(2, 4.6, y) * 0.35, tmp);
  clay.add(sculpt([
    ell(0, 2.35, 0.15, 1.7, 1.45, 1.4, { k: 0.6, w: 'belly', c: crust }), ell(0, 3.65, -0.05, 2.0, 1.3, 1.3, { k: 0.7, w: 'chest', c: crust }), ell(0, 1.6, 0, 1.3, 0.8, 1.05, { k: 0.5, w: 'hips', c: crust }),
    ...both((s) => { const n = s < 0 ? 'l' : 'r', J = [[0.95 * s, 1.5, 0.1], [1.35 * s, 0.95, 0.45], [1.25 * s, 0.35, 0.5]]; return [cap([[0.9 * s, 1.55, 0.1, 0.62], [1.35 * s, 0.95, 0.45, 0.55], [1.25 * s, 0.4, 0.5, 0.46]], { k: 0.25, w: limb(J, ['f' + n + '1', 'f' + n + '2', 'f' + n + '3'], 0.3), c: CRUST }),
      ell(1.3 * s, 0.32, 0.85, 0.55, 0.34, 0.75, { k: 0.2, w: 'f' + n + '3', c: HONEY }), ...[-1, 0, 1].map((i) => ell((1.3 + i * 0.36) * s, 0.24, 1.45 - Math.abs(i) * 0.12, 0.22, 0.24, 0.26, { k: 0.05, w: 'f' + n + '3', c: HONEY }))]; }),
  ], 0.2), { gloss: 0.7, swell: 0.6 });
  // chest rolls: two shiny buns and a belly scored like a loaf
  clay.add(sculpt([...both((s) => ell(0.86 * s, 3.62, 1.02, 0.98, 0.74, 0.55, { k: 0.12, rot: [0, 0.35 * s, 0.12 * s] })), ell(0, 2.45, 1.12, 1.12, 0.95, 0.6, { k: 0.12, w: 'belly' }), ...[-1, 0, 1].map((i) => cap([[-0.7, 2.62 + i * 0.42, 1.95, 0.075], [0.7, 2.38 + i * 0.42, 1.95, 0.075]], { sub: 1, k: 0.14 }))], 0.16),
    { w: 'chest', c: (x, y, z) => mix(PALE, HONEY, sstep(0.9, 1.65, z) * 0.75, tmp), gloss: 0.9, swell: 0.8 });

  // plaits: ridges brown and glossy, joins pale, the deepest part dark (and glowing in rage)
  const plait = (o) => { const from = clay.count; clay.add(braid(o), { w: o.w, gloss: 1, swell: 0.25 });
    for (let i = from; i < clay.count; i++) { const s = clay.fx[i * 3 + 1], up = clay.nor[i * 3 + 1] * 0.5 + 0.5; mix(CRUST, DEEP, up * 0.75, tmp); tmp.lerp(HONEY, sstep(0.0, 0.3, s) * 0.8); tmp.lerp(PALE, sstep(0.25, 0.6, s) * 0.8); tmp.lerp(SEAM, sstep(0.62, 0.95, s) * 0.9); clay.col[i * 3] = tmp.r; clay.col[i * 3 + 1] = tmp.g; clay.col[i * 3 + 2] = tmp.b; clay.fx[i * 3 + 1] = sstep(0.4, 0.8, s) * 0.95; clay.fx[i * 3] = 1 - s * 0.8; }
    if (o.seeds) { const to = clay.count, sm = clay.fx; clay.seeds(from, to, o.seeds, (x, y, z, i, nz) => sm[i * 3 + 1] < 0.02 && nz > -0.25, rand, { size: 0.085 }); } };
  for (const [n, s] of [['l', -1], ['r', 1]]) { const J = [[2.0 * s, 4.25, 0], [2.85 * s, 2.65, 0], [2.95 * s, 1.0, 0.3]];
    plait({ path: (k) => (k < 0.52 ? [lerp(1.75, 2.85, k / 0.52) * s, lerp(4.62, 2.65, k / 0.52), 0] : [lerp(2.85, 2.95, (k - 0.52) / 0.48) * s, lerp(2.65, 1.05, (k - 0.52) / 0.48), 0.3 * (k - 0.52) / 0.48]), turns: 1.5, segs: 36, rad: 8, A: 0.5, B: 0.3, r: 0.44, phase: s < 0 ? 0.4 : Math.PI - 0.4, size: (t) => (0.72 + 0.42 * Math.sin(Math.min(1, t * 1.25 + 0.12) * Math.PI * 0.72)) * (t > 0.85 ? lerp(1, 0.78, (t - 0.85) / 0.15) : 1), w: limb(J, [n + 'Arm', n + 'Fore', n + 'Hand'], 0.5), seeds: 46 });
    // hand of rolls
    clay.add(sculpt([ell(2.97 * s, 0.72, 0.42, 0.62, 0.56, 0.56, { k: 0.15 }), ...[-1.5, -0.5, 0.5, 1.5].map((i) => cap([[(2.97 + i * 0.32) * s, 0.72, 0.8, 0.21], [(2.97 + i * 0.34) * s, 0.42, 1.08, 0.21], [(2.97 + i * 0.32) * s, 0.2, 0.88, 0.17]], { k: 0.05 })), cap([[2.42 * s, 0.8, 0.5, 0.2], [2.28 * s, 0.5, 0.85, 0.2]], { k: 0.1 })], 0.135), { c: (x, y) => mix(HONEY, CRUST, sstep(0.2, 1.1, y), tmp), w: n + 'Hand', gloss: 0.9, swell: 0.3 });
    // pigtail plaits with bows
    plait({ path: (t) => [(1.05 + 0.45 * Math.sin(t * 1.7)) * s, 5.3 - t * 1.55, 0.72 + 0.15 * t], turns: 1.5, segs: 20, rad: 5, A: 0.16, B: 0.1, r: 0.155, size: (t) => (t > 0.8 ? lerp(1, 0.55, (t - 0.8) / 0.2) : 1), w: limb([[1.12 * s, 5.2, 0.75], [1.42 * s, 4.7, 0.8], [1.5 * s, 4.15, 0.85]], [n + 'Pig1', n + 'Pig2', n + 'Pig3'], 0.25) });
    clay.add(sculpt([ell((1.5 - 0.24) * s, 3.93, 0.95, 0.24, 0.17, 0.11, { k: 0.03, rot: [0, 0, 0.35 * s] }), ell((1.5 + 0.24) * s, 3.93, 0.95, 0.24, 0.17, 0.11, { k: 0.03, rot: [0, 0, -0.35 * s] }), ell(1.5 * s, 3.92, 1.0, 0.1, 0.12, 0.12, { k: 0.03 })], 0.09), { c: C(0xff4f86), w: n + 'Pig3', gloss: 0.6 });
    // brows: thick little twists
    clay.add([0, 1].map((k) => tube(Array.from({ length: 15 }, (_, i) => { const t = i / 14, a = t * Math.PI * 4 + k * Math.PI; return [(0.12 + t * 0.92) * s, 5.6 + 0.16 * Math.sin(t * 2.6) + Math.sin(a) * 0.075, 1.86 - t * t * 0.42 + Math.cos(a) * 0.075, 0.125 * (1 - 0.45 * t)]; }), 6)), { c: C(0x5a240c), w: n + 'Brow', gloss: 0.8 });
    // ears are bagels
    clay.add(fromGeo(new THREE.TorusGeometry(0.24, 0.13, 8, 16), M(1.22 * s, 5.35, 0.85, 0, 0.5 * s, 0)), { c: CRUST, w: 'head', gloss: 0.9 }); clay.add(fromGeo(new THREE.SphereGeometry(0.2, 10, 8), M(1.2 * s, 5.35, 0.83)), { c: DEEP, w: 'head', ink: false });
  }
  // mane across the shoulders, crest over the skull
  plait({ path: (t) => { const a = t * 2 - 1; return [a * 2.35, 4.35 + 0.75 * (1 - a * a), -0.55 + 0.35 * a * a]; }, front: [0, 0.75, 0.65], turns: 2.5, segs: 44, rad: 7, A: 0.42, B: 0.24, r: 0.36, size: (t) => 0.62 + 0.42 * Math.sin(t * Math.PI), w: (x) => { const k = 0.45 * sstep(1.7, 2.4, Math.abs(x)); return [['chest', 1 - k], [(x < 0 ? 'l' : 'r') + 'Arm', k]]; }, seeds: 34 });
  const gs = sculpt([ell(0, 5.05, 0.85, 1.2, 1.08, 1.05, { k: 0.3, c: (x, y) => mix(HONEY, CRUST, sstep(4.8, 6, y), tmp) }), ell(0, 4.5, 1.45, 1.12, 0.72, 0.82, { k: 0.28, c: PALE }), cap([[-0.62, 5.5, 1.5, 0.3], [0, 5.42, 1.62, 0.26], [0.62, 5.5, 1.5, 0.3]], { k: 0.25, c: CRUST }), ell(0, 4.98, 2.02, 0.36, 0.23, 0.26, { k: 0.12, c: C(0x9a4a1a) }), ...both((s) => ell(0.15 * s, 4.93, 2.27, 0.085, 0.075, 0.1, { sub: 1, k: 0.05 })), ...both((s) => ell(0.82 * s, 4.72, 1.72, 0.3, 0.26, 0.25, { k: 0.2, c: C(0xf2a05a) }))], 0.15);
  const hs = clay.count; clay.add(gs, { w: 'head', gloss: 0.75, swell: 0.35 }); clay.seeds(hs, clay.count, 26, (x, y, z) => y > 5.55 && z > 0.2 && Math.abs(x) > 0.42, rand, { size: 0.08 });
  plait({ path: (t) => { const a = lerp(0.5, 3.0, t); return [0, 4.98 + Math.sin(a) * 1.32, 0.72 + Math.cos(a) * 1.18]; }, front: (t) => { const a = lerp(0.5, 3.0, t); return [0, Math.sin(a), Math.cos(a)]; }, turns: 1.8, segs: 28, rad: 7, A: 0.27, B: 0.17, r: 0.25, size: (t) => 0.75 + 0.6 * Math.sin(t * 2.6), w: 'head', seeds: 24 });
  addEye(b, clay, 'eL', 'head', [-0.49, 5.13, 1.7], 0.42, { iris: C(0xe39a12), lid: C(0xb8641f) }); addEye(b, clay, 'eR', 'head', [0.49, 5.13, 1.7], 0.42, { iris: C(0xe39a12), lid: C(0xb8641f) });

  // cape: velvet slab with a gold fringe
  { const W = 18, H = 14, th = 0.05, pos = [], nor = [], idx = [], gold = []; const P = (u, v, side) => { const a = (u - 0.5) * 2, w = lerp(1.9, 3.9, Math.sqrt(v)), y = lerp(4.9, 0.4, v); return [a * w, y + (v > 0.99 ? Math.cos(u * Math.PI * 18) * 0.06 : 0), -0.75 - 0.75 * v + 0.35 * a * a * (1 - v) + Math.sin(u * Math.PI * 7) * 0.13 * v + side * th]; };
    for (const side of [1, -1]) { const o = pos.length / 3; for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) { const u = i / W, v = j / H, sl = Math.cos(u * Math.PI * 7) * 0.9 * v, l = Math.hypot(sl, 1, 0.2); pos.push(...P(u, v, side)); nor.push(-sl * side / l, 0.2 * side / l, side / l); gold.push(v > 0.9 || u < 0.03 || u > 0.97 ? 1 : 0); }
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const a = o + j * (W + 1) + i, c = a + W + 1; side > 0 ? idx.push(a, c, a + 1, a + 1, c, c + 1) : idx.push(a, a + 1, c, a + 1, c + 1, c); } }
    clay.add({ pos, nor, idx }, { c: (x, y, z, i) => (gold[i] ? GOLD : mix(VELVET, C(0x1c1258), sstep(4, 1, y) * 0.5, tmp)), gloss: 0.25, w: limb([[0, 4.3, -1.0], [0, 2.8, -1.3], [0, 1.5, -1.5]], ['cape1', 'cape2', 'cape3'], 0.7) }); }
  // velvet knot with a gold button under the chin
  clay.add(sculpt([...both((s) => ell(0.5 * s, 3.5, 1.72, 0.46, 0.27, 0.15, { k: 0.04, rot: [0, 0.35 * s, -0.25 * s] })), ell(0, 3.5, 1.84, 0.19, 0.2, 0.15, { k: 0.03, c: GOLD })], 0.12), { c: C(0x4a35c8), w: 'chest', gloss: 0.6 });
  // roll held before a throw
  clay.add(rollGeo(-2.95, 0.3, 1.25, 0.62), { c: (x, y) => mix(CRUST, HONEY, 0.5 + 0.5 * Math.sin(y * 9), tmp), w: 'prop', gloss: 0.9 }); goldProp(clay, -2.95, 0.3, 1.25, 'gold', 0.6);
  return { bones: b, geo: clay.build(), mouthF: gs.f };
}
export const rollGeo = (x, y, z, r) => sculpt([ell(x, y, z, r, r * 0.72, r * 0.8, { k: 0.1 }), cap([[x - r * 0.65, y + r * 0.2, z + r * 0.5, r * 0.3], [x, y + r * 0.62, z + r * 0.35, r * 0.34], [x + r * 0.65, y + r * 0.1, z + r * 0.5, r * 0.3]], { k: 0.06 }), ell(x, y + r * 0.72, z, r * 0.36, r * 0.3, r * 0.36, { k: 0.04 })], r * 0.17);

// --- poses. l = left side of the picture, r = right side. Hands are places in the body's own space.
const both2 = (x, y, z, o = {}) => ({ lx: -x, ly: y, lz: z, rx: x, ry: y, rz: z, ...o }), UP = { lw: 0, rw: 0 };
const DEF = { ...both2(2.95, 1.0, 0.35, { lw: 1, rw: 1 }), flx: -1.25, fly: 0.35, flz: 0.5, frx: 1.25, fry: 0.35, frz: 0.5, uL: 0.28, bA: 0.28, bY: -0.05, ms: -0.3, mo: 0.26 };
const slamUp = both2(1.5, 7.4, 0.6, { ...UP, crx: -0.35, hrx: -0.1, nrx: -0.3, hy: 0.35, SQ: 1.1, mo: 0.75, ms: -0.4, uL: 0, bY: 0.15, bA: 0.4 });
const clips = {
  idle: clip(1.1, [[0, {}]], { loop: true, blend: 0.3, add(P, t, B) { // knuckle-gallop backwards: hands and feet take turns
    const w = B.t * 5.7, s = Math.sin(w), c = Math.cos(w); P.hy += 0.17 * Math.abs(s); P.SQ *= 1 + 0.035 * Math.sin(w * 2 + 0.6); P.hrx += 0.05 * c; P.hrz += 0.05 * s; P.crz -= 0.035 * s; P.nrz += 0.05 * s; P.nrx += 0.05 * Math.sin(w * 2 + 1);
    P.ly += Math.max(0, s) * 0.55; P.lz += c * 0.45; P.ry += Math.max(0, -s) * 0.55; P.rz -= c * 0.45; P.fly += Math.max(0, -s) * 0.3; P.flz -= c * 0.3; P.fry += Math.max(0, s) * 0.3; P.frz += c * 0.3; } }),
  enter: clip(3.4, [[0, { Y: 17, SQ: 1.25, ...both2(3.2, 6.0, 0.3, UP), mo: 0.9, uL: 0, bY: 0.2, look: 0 }], [0.55, { Y: 0, SQ: 1.2, ...both2(3.2, 6.2, 0.3, UP), mo: 0.9, uL: 0, bY: 0.2, look: 0 }, 'in2'], [0.64, { SQ: 0.55, SC: 1.05, ...both2(3.6, 0.9, 0.9), uL: 0.95, mo: 0.0, mw: 1.15, bY: -0.2, nrx: 0.3, look: 0 }, 'out'], [1.0, { SQ: 1.12, uL: 0.6, hy: 0.2, bA: 0.35, look: 0 }, 'back'], [1.2, { uL: 0.45, bA: 0.4, ms: -0.4, look: 0 }],
    [1.55, { ...both2(2.6, 4.4, 1.4, UP), hy: 0.3, crx: -0.25, nrx: -0.25, mo: 0.2, uL: 0.2, SQ: 1.06 }], [1.75, { ...both2(3.4, 5.2, 0.8, UP), hy: 0.35, crx: -0.16, nrx: -0.16, mo: 0.95, ms: 0.1, uL: 0.05, bY: 0.18, bA: 0.2, SQ: 1.08 }, 'back'], [3.0, { ...both2(3.4, 5.0, 0.8, UP), hy: 0.3, crx: -0.14, nrx: -0.14, mo: 0.8, ms: 0.1, uL: 0.1, bY: 0.15, bA: 0.2 }], [3.4, {}]],
  { cut: true, add(P, t) { if (t > 1.7 && t < 3.0) { P.talk = 0.9; beat(P, t * 24, Math.min(1, (t - 1.7) * 6, (3 - t) * 6)); P.nrz += Math.sin(t * 26) * 0.04; } } }),
  throw: clip(1.35, [[0, {}], [0.38, { lx: -2.9, ly: 5.4, lz: -1.6, lw: 0, le: 0.5, hry: 0.5, cry: 0.45, crx: -0.18, nry: -0.75, hy: 0.1, hx: 0.25, uL: 0.35, wk: 0.25, bA: 0.42, bD: 0.08, ms: 0.3, mk: 0.5, prop: 1, rx: 3.2, ry: 1.2, rz: 1.2 }, 'out'], [0.5, { lx: -3.0, ly: 5.7, lz: -1.8, lw: 0, le: 0.5, hry: 0.58, cry: 0.5, crx: -0.24, nry: -0.85, hy: 0.15, hx: 0.3, uL: 0.35, wk: 0.25, bA: 0.45, ms: 0.35, mk: 0.5, prop: 1, rx: 3.2, ry: 1.2, rz: 1.2 }, 'lin'],
    [0.62, { lx: -1.6, ly: 4.6, lz: 3.0, lw: 0, hry: -0.35, cry: -0.4, crx: 0.35, nry: 0.5, nrx: -0.15, mo: 0.8, uL: 0.05, bA: 0.5, SQ: 0.95, prop: 1 }, 'in2'], [0.8, { lx: -0.4, ly: 2.4, lz: 2.8, lw: 0, hry: -0.55, cry: -0.5, crx: 0.5, nry: 0.7, nrx: -0.3, mo: 0.6, uL: 0.1, bA: 0.4, SQ: 0.92 }, 'out'], [1.35, {}]], { blend: 0.12, add(P, t) { if (t >= 0.62) P.prop = 0; } }),
  slam: clip(1.7, [[0, {}], [0.2, { SQ: 0.82, ...both2(3.0, 1.0, 0.9), nrx: 0.2, uL: 0.4, bA: 0.5 }, 'out'], [0.55, { ...slamUp, Y: 1.3 }, 'out'], [0.72, { ...slamUp, Y: 1.5, crx: -0.45, ly: 7.6, ry: 7.6 }, 'lin'], [0.84, { ...both2(0.75, 0.6, 3.1), SQ: 0.68, crx: 0.6, hrx: 0.15, nrx: -0.5, uL: 0.9, mo: 0.1, mw: 1.15, bA: 0.6, bY: -0.15 }, 'in'], [1.1, { ...both2(0.8, 0.6, 3.0), SQ: 0.97, crx: 0.5, hrx: 0.12, nrx: -0.45, uL: 0.3, mo: 0.35, ms: 0.35, bA: 0.45 }, 'back'], [1.32, { ...both2(0.8, 0.6, 3.0), SQ: 0.95, crx: 0.5, hrx: 0.12, nrx: -0.4, uL: 0.3, mo: 0.3, ms: 0.35, bA: 0.45 }], [1.7, {}]], { blend: 0.1, add(P, t, B) { if (t > 0.74 && t < 1.4) { const x = clamp(B.lookX, -2.5, 2.5) * 0.7 * Math.min(1, (t - 0.74) * 10, (1.4 - t) * 8); P.lx += x; P.rx += x; } } }),
  taunt: clip(2.6, [[0, {}], [0.3, { SQ: 0.86, ...both2(2.6, 1.6, 1.0, UP), nrx: 0.25, uL: 0.5 }, 'out'], [0.55, { ...both2(2.2, 4.0, 1.6, UP), hy: 0.45, SQ: 1.08, crx: -0.14, nrx: -0.14, mo: 0.9, ms: 0.3, uL: 0.1, bY: 0.12, bA: 0.15 }, 'back'], [1.9, { ...both2(2.2, 4.0, 1.6, UP), hy: 0.45, SQ: 1.05, crx: -0.14, nrx: -0.14, mo: 0.8, ms: 0.5, uL: 0.1, bY: 0.12, bA: 0.15 }], [2.15, { ...both2(2.4, 2.4, 1.4, UP), nrx: 0.05, nrz: 0.12, ms: 0.9, mo: 0.25, uL: 0.35, wk: 0.65, bD: 0.12, bA: 0.1 }, 'back'], [2.35, { ...both2(2.6, 2.0, 1.2, UP), nrz: 0.12, ms: 0.9, mo: 0.2, uL: 0.35, wk: 0.65, bD: 0.12, bA: 0.1 }], [2.6, {}]], { add(P, t) { if (t > 0.5 && t < 1.95) { beat(P, t * 21, Math.min(1, (t - 0.5) * 8, (1.95 - t) * 6)); P.talk = 0.8; } } }),
  hurt: clip(0.95, [[0, { SQ: 0.8, crx: -0.4, nrx: -0.55, nrz: 0.3, Z: -0.5, ...both2(3.7, 4.2, 0.8, UP), uL: 0.95, dL: 0.9, mo: 0.8, ms: -0.6, bA: -0.45, bY: 0.15 }], [0.2, { SQ: 1.1, crx: -0.3, nrx: -0.4, nrz: -0.3, Z: -0.7, ...both2(3.7, 4.8, 0.6, UP), uL: 0.95, dL: 0.9, mo: 0.95, ms: -0.7, bA: -0.45, bY: 0.2, talk: 0.6 }, 'out'], [0.55, { SQ: 0.95, crx: 0.2, nrx: 0.15, nrz: 0.18, Z: -0.3, lx: -1.0, ly: 4.6, lz: 2.2, lw: 0, rx: 2.9, ry: 1.2, rz: 0.6, uL: 0.35, mo: 0.35, ms: -0.7, bA: -0.4, bY: 0.1, talk: 0.6 }], [0.95, {}]], { blend: 0.06, add(P, t) { P.nrz += Math.sin(t * 38) * 0.14 * Math.exp(-t * 6); } }),
  dizzy: clip(2.4, [[0, { hy: -0.35, SQ: 0.94, ...both2(2.6, 0.9, 1.0), uL: 0.62, dL: 0.25, tl: 0.15, mo: 0.35, ms: -0.35, mw: 0.8, bA: -0.35, bY: 0.12, bD: 0.06, stars: 1, look: 0, nrx: 0.12 }]], { loop: true, blend: 0.4, add(P, t, B) { const w = B.t * 2.62; P.nrz += Math.sin(w) * 0.32; P.nrx += Math.cos(w) * 0.18; P.crz += Math.sin(w - 0.6) * 0.14; P.hx += Math.sin(w - 0.9) * 0.35; P.ex = Math.sin(w * 3.1) * 0.5; P.ey = Math.cos(w * 3.1) * 0.4; P.mk += Math.sin(w * 1.4) * 0.5; P.ly += Math.max(0, Math.sin(w)) * 0.3; } }),
  die: clip(3.6, [[0, { SQ: 0.8, crx: -0.3, nrx: -0.5, ...both2(3.6, 4.4, 0.8, UP), uL: 0.1, mo: 0.9, ms: -0.6, bA: -0.5, bY: 0.2, look: 0 }], [0.5, { hy: 0.1, lx: -0.7, ly: 3.7, lz: 2.1, lw: 0, rw: 0, rx: 3.4, ry: 5.2, rz: 0.4, nrx: -0.35, nrz: 0.25, crz: 0.1, uL: 0.55, mo: 0.6, ms: -0.6, bA: -0.55, bY: 0.2, stars: 1, look: 0 }], [1.5, { hy: 0.1, lx: -0.7, ly: 3.7, lz: 2.1, lw: 0, rw: 0, rx: 1.0, ry: 6.2, rz: 1.2, nrx: -0.45, nrz: -0.3, crz: -0.14, RZ: -0.06, uL: 0.7, mo: 0.55, ms: -0.6, bA: -0.55, bY: 0.2, stars: 1, look: 0 }], [1.8, { RX: -0.2, Y: 0.1, ...both2(3.2, 5.6, 0.4, UP), nrx: -0.5, uL: 1, mo: 0.7, bA: -0.55, look: 0 }, 'in'], [2.2, { RX: -1.35, Y: 0.6, Z: 0.3, ...both2(3.4, 5.6, 0.2, UP), nrx: -0.3, uL: 1, mo: 0.4, bA: -0.4, look: 0, flz: 0.9, frz: 0.9 }, 'in2'], [2.4, { RX: -1.25, Y: 1.0, SQ: 0.9, ...both2(3.5, 5.2, 0.6, UP), uL: 1, mo: 0.2, ms: -0.5, bA: -0.4, look: 0, flz: 1.1, fly: 0.7 }, 'out'], [2.6, { RX: -1.4, Y: 0.5, ...both2(3.4, 5.4, 0.2, UP), uL: 1, ms: -0.5, bA: -0.4, look: 0 }, 'in2'], [3.05, { RX: -1.4, Y: 0.5, SC: 1.05, ...both2(3.4, 5.4, 0.2, UP), uL: 1, ms: 0.5, bA: -0.4, look: 0 }], [3.3, { RX: -1.4, Y: 0.4, SC: 1.22, ...both2(3.4, 5.4, 0.2, UP), uL: 1, ms: 0.6, look: 0 }, 'out'], [3.6, { RX: -1.4, Y: 0.2, SC: 0.001, ...both2(3.4, 5.4, 0.2, UP), uL: 1, look: 0 }, 'in2']], { blend: 0.08, end: true, add(P, t) { if (t < 1.7) P.talk = 0.6; if (t > 0.4 && t < 1.8) P.nrz += Math.sin(t * 7) * 0.08; } }),
};
function beat(P, w, k) { const a = Math.sin(w), l = Math.max(0, a), r = Math.max(0, -a); P.lx = lerp(P.lx, lerp(-2.7, -0.95, l), k); P.ly = lerp(P.ly, 3.9, k); P.lz = lerp(P.lz, lerp(2.3, 1.75, l), k); P.rx = lerp(P.rx, lerp(2.7, 0.95, r), k); P.ry = lerp(P.ry, 3.9, k); P.rz = lerp(P.rz, lerp(2.3, 1.75, r), k); P.csq *= 1 + 0.05 * Math.abs(a) * k; P.crz += a * 0.05 * k; }

const _q = new THREE.Quaternion(), _m = new THREE.Matrix4(); let cached = null;
export function challah() { const G = cached ??= build(); return {
  bones: G.bones, geo: G.geo, inkW: 0.055, hot: 0xff7a1a, tint: 0xe08a68, def: DEF, clips, handBone: 'lHand', handAt: [0, -0.7, 0.9], release: 0.62, impact: 0.84, starAt: [0, 1.95, 0, 1.45], eyes: ['eL', 'eR'], brows: ['lBrow', 'rBrow'], puffs: 16, props: { roll: 'prop', return: 'gold' }, blob: [4.6, 3.2],
  limbs: { l: { b: ['lArm', 'lFore', 'lHand'], pole: [-0.8, 0.1, -0.5] }, r: { b: ['rArm', 'rFore', 'rHand'], pole: [0.8, 0.1, -0.5] }, fl: { b: ['fl1', 'fl2', 'fl3'], pole: [-0.6, 0, 1], flat: 1 }, fr: { b: ['fr1', 'fr2', 'fr3'], pole: [0.6, 0, 1], flat: 1 } },
  mouth: { at: [0, 4.4, 2], w: 0.72, lip: 0.085, f: G.mouthF, zMax: 2.6, head: [0, 4.55, 0.7], lipC: C(0xa85a24), jag: 0.35, teethH: 0.3 },
  setup() { this.v = new THREE.Vector3(); this.ps = 0; },
  post(P, dt, rage) { const b = this.b, v = this.v; this.props(P.prop); if (P.prop > 0.01) { let o = b.lHand; _q.identity(); _m.identity(); while (o && o !== this.group) { o.updateMatrix(); _m.premultiply(o.matrix); _q.premultiply(o.quaternion); o = o.parent; } _q.invert(); v.setFromMatrixPosition(_m); v.y += 0.75; v.z += 1.15; v.applyMatrix4(_m.invert()); for (const n of ['prop', 'gold']) { b[n].position.copy(v); b[n].quaternion.copy(_q); } } // held up in front of the fist, facing us b.belly.position.copy(this.rest.belly);
    this.where('chest', v); const j = this.spring('belly', 130, 7).step(v.x, v.y, v.z, dt); b.belly.position.y += clamp(j.y * 0.5, -0.4, 0.4); b.belly.position.x += clamp(j.x * 0.5, -0.3, 0.3); const s = 1 + 0.03 * Math.sin(this.t * 2.6) + rage * 0.04; b.belly.scale.set(s, 1 - clamp(j.y * 0.2, -0.15, 0.15), s);
    this.where('head', v, 0, 1, 0); const h = this.spring('pig', 60, 5).step(v.x, v.y, v.z, dt); for (const [n, sg] of SIDES) for (let i = 1; i < 4; i++) b[n + 'Pig' + i].rotation.set(clamp(-h.z * 0.5, -0.5, 0.5) + 0.06 * Math.sin(this.t * 5 + i), 0, clamp(h.x * 0.45 + sg * Math.max(-0.1, h.y * 0.75), -0.9, 0.9) - P.nrz * 0.4 + sg * 0.05 * Math.sin(this.t * 5.7 - i * 0.7));
    this.where('chest', v, 0, 1, 0); const c = this.spring('cape', 40, 6).step(v.x, v.y, v.z, dt); for (let i = 1; i < 4; i++) b['cape' + i].rotation.set(0.1 + clamp(-c.z * 0.3 + Math.max(0, c.y) * 0.45, -0.3, 0.8) + 0.05 * Math.sin(this.t * 6 - i), 0, clamp(c.x * 0.25, -0.4, 0.4) + 0.03 * Math.sin(this.t * 4.3 - i));
    this.ps -= dt; if (this.ps < 0 && P.SC > 0.5) { this.ps = lerp(0.9, 0.1, rage); const sg = Math.random() < 0.5 ? -1 : 1; this.where('head', v, 1.25 * sg, 0.8, 0.2); this.puffs.emit(v.x, v.y, v.z, sg * (0.8 + rage * 1.6), 1.2, 0, 0.18 + rage * 0.2, 0.9); }
  },
}; }
const SIDES = [['l', -1], ['r', 1]];
