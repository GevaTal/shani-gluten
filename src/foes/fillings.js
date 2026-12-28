// pita, faker, pizza, burekas, spaghetti
import * as THREE from 'three';
import { canvasTex, FONT_BIG, toon } from '../shared/look.js';
import { V, sin, cos, PI, TAU, abs, max, min, floor, sqrt, hypot, atan2, sst, hash, noise, mix, ramp, C, ball, seed, cyl, torus, sweep, cap, pillow, slab, outline, oval, lathe, lump, deform, place } from './kit.js';

const sesame = (S, pts) => pts.forEach(([x, y, z, rx = 0, ry = 0], i) => S.add(seed(0.05, 0.028), C.crumb, { at: [x, y, z], rot: [rx, ry, hash(i + x) * 6], ink: 0, emit: 0.12 }));

// ---------------------------------------------------------------- pita: flying saucer, hummus alien
export const pita = {
  meta: { whip: true, jump: false, roll: true, lanes: 1, hp: 1 }, box: { w: 1.9, h: 1.2, d: 1.2, y: 1.72 },
  build(b) {
    b.bone('ship', 'base', [0, 1.5, 0]); const R = 1.0, disc = deform(lathe([[0, -0.2], [0.3, -0.2], [0.62, -0.165], [0.88, -0.09], [0.985, -0.02], [1.0, 0.02], [0.96, 0.065], [0.8, 0.12], [0.6, 0.15], [0.3, 0.16], [0, 0.16]], 48), (v) => { const a = atan2(v.z, v.x); v.y += 0.03 * sin(a * 3 + 1) * hypot(v.x, v.z) + (noise(v.x * 3, 1, v.z * 3) - 0.5) * 0.05; });
    const S = b.shell('c', 'ship', disc, (p, n) => { const s = noise(p.x * 3.2 + 4, 2, p.z * 3.2), e = hypot(p.x, p.z); const base = ramp(e * 0.55 + (n.y > 0 ? 0 : 0.25), 0xffe2a6, 0xfcc873, 0xe9a044); return s > 0.58 ? mix(base, 0xb5692c, (s - 0.58) * 3.4) : e > 0.93 ? mix(base, 0xe09a45, 0.6) : base; }, 7, (p) => (hypot(p.x, p.z) < 0.35 ? 6 : floor(((atan2(p.z, p.x) / TAU + 1) % 1) * 6)), { bake: 0.5, fill: 0.62 });
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + 0.31; b.bone('lamp' + i, 'ship', [cos(a) * 0.86, -0.13, sin(a) * 0.86]); b.add('lamp' + i, ball(0.085, 0.085, 0.085, 10), i % 2 ? 0xff5a36 : 0x9dff4a, { emit: 1.5, ink: 0.014 }); }
    // hummus dome with the well of oil on top
    b.bone('dome', 'ship', [0, 0.14, 0], { fly: true }); b.add('dome', deform(lathe([[0.68, 0], [0.7, 0.06], [0.66, 0.2], [0.58, 0.36], [0.44, 0.5], [0.3, 0.56], [0.16, 0.54], [0, 0.52]].flatMap((q0, i, a) => (i < a.length - 1 ? [q0, [(q0[0] + a[i + 1][0]) / 2, (q0[1] + a[i + 1][1]) / 2]] : [q0])), 44), (v) => { const a = atan2(v.z, v.x), h = v.y / 0.56, k = 1 + 0.075 * sin(a + h * 19) * (h < 0.95 ? 1 : 0); v.x *= k; v.z *= k; }), (p, n) => mix(0xf0cf90, 0xfffbec, 0.45 + n.y * 0.45 + 0.4 * sin(atan2(p.z, p.x) + p.y / 0.56 * 19)), { ink: 0.026, gloss: 0.55 });
    b.add('dome', lathe([[0, 0.565], [0.2, 0.575], [0.3, 0.565], [0.3, 0.54], [0, 0.52]], 24), 0xf0c81e, { ink: 0, gloss: 1.4 }); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 1.9; b.add('dome', lump(ball(0.085, 0.08, 0.085, 10), 0.02, 9, i), 0xffd584, { at: [cos(a) * 0.12, 0.61, sin(a) * 0.12], ink: 0.014, gloss: 0.4 }); }
    for (let i = 0; i < 26; i++) { const a = hash(i) * TAU, r = 0.32 + hash(i + 9) * 0.16; b.add('dome', ball(0.018, 0.012, 0.018, 5), i % 4 ? 0xd8321c : 0x4f9e2a, { at: [cos(a) * r, 0.575 - (r - 0.3) * 0.62, sin(a) * r], ink: 0 }); }
    b.eyes('dome', { y: 0.29, z: 0.63, sep: 0.5, r: 0.205, zs: 0.6, lid: 0xf5dca8, lidA: -0.75, iris: 0x35d06a, pupil: 0.8 }); b.mouth('dome', 'o', { at: [0, 0.03, 0.76], w: 0.17, h: 0.15, shock: 0.13 });
    for (const s of [-1, 1]) { const n = s < 0 ? 'L' : 'R'; b.bone('ant' + n, 'dome', [s * 0.26, 0.5, 0], { r: [0, 0, -s * 0.35], fly: true }); b.add('ant' + n, cyl(0.016, 0.02, 0.42, 6), 0xe8c48a, { at: [0, 0.2, 0], ink: 0.012 }); b.add('ant' + n, ball(0.11, 0.135, 0.11, 14), 0x8fae2b, { at: [0, 0.45, 0], ink: 0.022, gloss: 1.3 }); b.add('ant' + n, ball(0.045, 0.03, 0.045, 8), 0xff3a22, { at: [0, 0.575, 0], ink: 0.008, emit: 1.1 }); }
    b.bone('beam', 'ship', [0, -0.18, 0]); b.add('beam', new THREE.CylinderGeometry(0.42, 0.98, 1.3, 28, 6, true), 0x8dffb0, { at: [0, -0.65, 0], alpha: (p) => 0.42 * sst(-0.68, 0.7, p.y), emit: 1.2 }); b.add('beam', new THREE.CircleGeometry(0.98, 28), 0x8dffb0, { at: [0, -1.29, 0], rot: [-PI / 2, 0, 0], alpha: (p) => 0.3 + 0.3 * hypot(p.x, p.y) ** 4, emit: 1.2 });
  },
  anim(f, dt, t, c) {
    const T = t + f.ph; f.mv('ship', 0.1 * sin(T * 1.7), 0.05 * sin(T * 3.1), 0); f.rot('ship', 0.2 + 0.05 * sin(T * 2.3), 0, 0.15 * sin(T * 1.7 + 1.1)); f.rot('dome', -0.12, 0, -0.1 * sin(T * 1.7 + 0.5)); f.sq('dome', 1 + 0.07 * sin(T * 6.2));
    f.rot('antL', 0.1 * sin(T * 6), 0, 0.22 * sin(T * 3.4 - 0.9)); f.rot('antR', 0.1 * sin(T * 6 + 1), 0, 0.22 * sin(T * 3.4 - 1.5)); f.rot('beam', -0.2 - 0.05 * sin(T * 2.3), 0, -0.15 * sin(T * 1.7 + 1.1)); f.scl('beam', 1 + 0.05 * sin(T * 13), 1, 1 + 0.05 * sin(T * 13));
    for (let i = 0; i < 10; i++) f.scl('lamp' + i, 0.75 + 0.45 * max(0, sin(T * 8 - i * PI / 5 * 2))); f.look(dt, t, c); f.scl('mouth', 1, 0.8 + 0.6 * max(0, sin(T * 11) * sin(T * 2)), 1);
  },
};

// ---------------------------------------------------------------- faker: rice cake in a very bad disguise
let fakeTex;
const label = () => (fakeTex ??= toon(0xffffff, { own: true, rim: 0, transparent: true, map: canvasTex(512, 160, (c, w, h) => { c.fillStyle = '#2b1631'; c.beginPath(); c.roundRect(2, 2, w - 4, h - 4, 70); c.fill(); c.fillStyle = '#ffb02e'; c.beginPath(); c.roundRect(10, 10, w - 20, h - 20, 62); c.fill(); c.strokeStyle = '#fff3d0'; c.lineWidth = 6; c.setLineDash([16, 12]); c.beginPath(); c.roundRect(22, 22, w - 44, h - 44, 50); c.stroke(); c.fillStyle = '#4a1408'; c.direction = 'rtl'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 112px ${FONT_BIG}`; c.fillText('~ כמעט ללא', w / 2, h / 2 + 6); }) }));
export const faker = {
  meta: { whip: true, jump: true, roll: false, lanes: 1, hp: 1, fake: true }, box: { w: 1.2, h: 1.2, d: 0.6, y: 0.95 },
  build(b) {
    b.bone('bod', 'base', [0, 1.0, 0]); const R = 0.6, cut = (p) => (hypot(p.x, p.y) < 0.2 ? 6 : floor(((atan2(p.y, p.x) / TAU + 1) % 1) * 6));
    const S = b.shell('c', 'bod', slab(oval(R * 0.93, R * 0.93, 40), 0.24, { edge: 0.12, rings: 3 }), 0xf0e2c2, 7, cut, { fill: 0.7, crumb: 0xe0a24c, ink: 0.05 });
    for (let i = 0; i < 96; i++) { const q = i < 34 ? 1 : sqrt((i - 34) / 62) * 0.86, a = i < 34 ? i / 34 * TAU : i * 2.39996, r = q * R * 0.97, z = i < 34 ? (i % 2 ? 0.055 : -0.055) : 0.1, s = 0.075 + hash(i) * 0.028; S.add(ball(s * (1 + hash(i + 3) * 0.35), s, s * 0.85, 7), mix(0xffffff, 0xffeccb, hash(i + 5) * 0.9), { at: [cos(a) * r, sin(a) * r, z], rot: [0, 0, hash(i) * 6], ink: 0, emit: 0.25 }); }
    b.eyes('bod', { y: 0.2, z: 0.2, sep: 0.36, r: 0.135, lid: 0xf3dfb4, lidA: -0.35, iris: 0x7a4a18, pupil: 0.5 }); b.mouth('bod', 'flat', { at: [0, -0.13, 0.22], w: 0.2, h: 0.14, shock: 0.1 });
    // joke-shop glasses, nose, brows and moustache, all one piece that slips
    b.bone('mask', 'bod', [0, 0.2, 0.33], { fly: true }); for (const s of [-1, 1]) { b.add('mask', torus(0.165, 0.032, 26, 8), 0x1c1020, { at: [s * 0.185, 0, 0], gloss: 1.2, ink: 0.01 }); b.add('mask', sweep([[s * 0.34, 0.02, 0], [s * 0.52, 0.05, -0.08], [s * 0.6, 0.04, -0.3]], 0.022, { seg: 8, rs: 6 }), 0x1c1020, { ink: 0.008 });
      b.add('mask', sweep([[s * 0.05, 0.2, 0], [s * 0.2, 0.27, 0.03], [s * 0.36, 0.19, 0]], (t) => 0.062 * sin(PI * min(0.98, 0.1 + t * 0.85)), { seg: 12, rs: 7 }), 0x33180e, { ink: 0.012 }); }
    b.add('mask', ball(0.105, 0.14, 0.13, 14), 0xffa98a, { at: [0, -0.1, 0.07], ink: 0.018, gloss: 0.7 }); b.stache('mask', [0, -0.21, 0.05], { w: 0.68, r: 0.07, curl: 0.13, droop: 0.03, color: 0x33180e });
    b.bone('tag', 'bod', [0, -0.42, 0.3], { fly: true });
    for (let i = 0; i < 5; i++) { b.bone('sw' + i, 'bod', [0, 0, 0], { s: [0.001, 0.001, 0.001] }); b.add('sw' + i, lathe([[0, -0.06], [0.045, -0.045], [0.055, -0.01], [0.03, 0.045], [0, 0.1]], 10), 0x6fd4ff, { ink: 0.012, gloss: 1, emit: 0.3 }); }
  },
  setup(f) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.28, 0.4), label()); m.position.z = 0.02; f.b.tag.add(m); },
  reset(f) { f.s.panic = 0; },
  anim(f, dt, t, c) {
    const T = t + f.ph, s = f.s; s.panic += ((c.z > -18 ? 1 : 0) - s.panic) * (1 - Math.exp(-5 * dt)); const p = s.panic; f.mv('bod', sin(t * 41) * 0.012 * p, 0.09 * sin(T * 2.4) - 0.02, 0); f.rot('bod', 0, 0.42 * sin(T * 1.5) * (1 - p * 0.7), 0.05 * sin(T * 1.9) + sin(t * 37) * 0.02 * p); f.sq('bod', 1 + 0.025 * sin(T * 4.8));
    f.look(dt, t, c, { gx: 1 - p, x: p * 0.55 * Math.sign(sin(T * 5.5)), lid: -0.75 * p }); f.rot('mask', 0, 0, p * (0.2 + 0.03 * sin(t * 30))); f.mv('mask', 0.015 * p, -0.07 * p, 0); f.rot('stache', 0, 0, p * (-0.55 + 0.1 * sin(t * 17))); f.mv('stache', 0.03 * p, -0.03 * p, 0); f.scl('mouth', 1 - 0.2 * p, 1 + 2 * p, 1); f.rot('tag', 0, 0, 0.05 * sin(T * 3) - 0.05);
    for (let i = 0; i < 5; i++) { const k = (t * 1.5 + i * 0.41) % 1, a = -0.9 + i * 0.45, n = 'sw' + i, z = p * (k < 0.15 ? k / 0.15 : 1 - sst(0.75, 1, k)); f.mv(n, sin(a) * (0.6 + 0.4 * k), cos(a) * 0.6 + 0.35 * k - 1.1 * k * k, 0.18); f.rot(n, 0, 0, -a * (1 - k)); f.b[n].scale.setScalar(max(0.001, z * 1.25)); }
  },
};

// ---------------------------------------------------------------- pizza bat
export const pizza = {
  meta: { whip: true, jump: false, roll: true, lanes: 1, hp: 1 }, box: { w: 1.9, h: 1.15, d: 0.8, y: 1.72 },
  build(b) {
    b.bone('bod', 'base', [0, 1.72, 0]); const tri = outline([[-0.62, 0.42], [0.62, 0.42], [0.08, -0.62], [-0.08, -0.62]], [0.1, 0.1, 0.05, 0.05], 54), cut = (p) => (p.y > 0.12 ? (p.x < -0.2 ? 0 : p.x < 0.2 ? 1 : 2) : p.y > -0.25 ? (p.x < 0 ? 3 : 4) : 5);
    const S = b.shell('c', 'bod', slab(tri, 0.15, { edge: 0.1, rings: 7, dome: 0.03 }), (p, n, uv) => { if (uv.y < 0.5) return ramp(noise(p.x * 5, p.y * 5, 1), 0xf0b45c, 0xc97a2c); const k = noise(p.x * 5 + 3, p.y * 5, 0); return uv.x > 0.9 ? 0xd8361f : k > 0.6 ? mix(0xffc02e, 0xff8a1f, (k - 0.6) * 3) : mix(0xfff0a0, 0xffc62e, k * 1.5); }, 6, cut, { gloss: 0.8, fill: 0.6 });
    // puffy crust for a hairline, with ears
    const cr = (x) => 0.47 + 0.05 * cos(x * 2.2); const crustG = sweep(Array.from({ length: 9 }, (_, i) => { const x = (i / 8 - 0.5) * 1.36; return [x, cr(x), 0.01]; }), (t, a) => 0.155 * (0.94 + 0.12 * noise(t * 9, a, 3)) * sqrt(max(0.02, 1 - abs(t * 2 - 1) ** 7)), { seg: 34, rs: 14 });
    b.shell('k', 'bod', crustG, (p, n) => { const s = noise(p.x * 6, p.y * 6, p.z * 6); return ramp(0.2 + n.y * 0.4 + s * 0.6, 0xffe3a0, 0xfcc060, 0xec9a3c, 0xc0641f); }, 3, (p) => floor((p.x / 1.4 + 0.5) * 3), { bake: 0.5, gloss: 0.5, fill: 0.7 });
    for (const s of [-1, 1]) { b.bone(s < 0 ? 'earL' : 'earR', 'bod', [s * 0.36, 0.56, 0.02], { r: [0, 0, -s * 0.25], fly: true }); b.add(s < 0 ? 'earL' : 'earR', deform(new THREE.ConeGeometry(0.15, 0.36, 14, 5), (v) => { v.z *= 0.6; v.x += s * 0.1 * (v.y + 0.18) ** 2 * 2; }), (p) => mix(0xf0a545, 0xb0601f, p.y * 3 + 0.3), { at: [0, 0.12, 0], ink: 0.024, bake: 0.4 }); b.add(s < 0 ? 'earL' : 'earR', deform(new THREE.ConeGeometry(0.085, 0.24, 10, 3), (v) => { v.z *= 0.4; }), 0xff7a68, { at: [0, 0.1, 0.075], ink: 0 }); }
    [[-0.4, 0.27, 0.13], [0.42, 0.25, 0.12], [0.02, -0.36, 0.115]].forEach(([x, y, r]) => { S.add(slab(oval(r, r, 20), 0.06, { edge: 0.3, rings: 1, dome: -0.0 }), (p) => (hypot(p.x, p.y) > r * 0.8 ? 0xb01c1c : hash(floor(p.x * 40) + floor(p.y * 40) * 7) > 0.8 ? 0xffa08a : 0xe63a2a), { at: [x, y, 0.105], ink: 0.014, gloss: 1 }); }); for (const [x, y, r] of [[-0.12, -0.2, 0.4], [0.22, -0.14, 2]]) S.add(torus(0.05, 0.024, 14, 7), 0x3a2b4a, { at: [x, y, 0.115], ink: 0.01, gloss: 1 }); for (const [x, y, r] of [[0.0, 0.32, 0.5], [0.12, -0.3, 2.2]]) S.add(slab(oval(0.035, 0.09, 12), 0.03, { rings: 1, edge: 0.5 }), 0x4fae35, { at: [x, y, 0.125], rot: [0, 0, r], ink: 0.01 });
    b.eyes('bod', { y: 0.13, z: 0.13, sep: 0.39, r: 0.18, lid: 0xf2a22c, lidA: -0.5, iris: 0xd8261a, pupil: 0.45, brow: { w: 0.38, h: 0.065, up: 0.215, a: -0.45, out: 0.12, color: 0x5a1f0c } }); b.mouth('bod', 'grin', { at: [0, -0.15, 0.14], w: 0.4, h: 0.17, teeth: false, shock: 0.13 });
    for (const s of [-1, 1]) b.add('mouth', new THREE.ConeGeometry(0.04, 0.13, 8), 0xffffff, { at: [s * 0.11, 0.0, 0.06], rot: [PI, 0, 0], ink: 0.01, emit: 0.4 });
    // cheese drips
    [[-0.36, -0.12, 0.2], [-0.2, -0.4, 0.27], [0.03, -0.6, 0.2], [0.24, -0.33, 0.3], [0.42, -0.02, 0.17]].forEach(([x, y, l], i) => { b.bone('dr' + i, 'bod', [x, y, 0.05]); b.add('dr' + i, sweep([[0, 0.06, 0], [0, -l * 0.5, 0.01], [0, -l, 0]], (t) => (0.05 - 0.026 * sin(PI * min(1, t * 1.15)) + 0.022 * sst(0.6, 0.9, t)) * (t > 0.93 ? sqrt(max(0.02, 1 - ((t - 0.93) / 0.07) ** 2)) : 1), { seg: 14, rs: 8 }), 0xffcf3a, { ink: 0.016, gloss: 1 }); });
    // wings: thin dough stretched over crust fingers, two segments each so they fold
    for (const s of [-1, 1]) { const n = s < 0 ? 'L' : 'R'; b.bone('wa' + n, 'bod', [s * 0.42, 0.22, -0.05], { fly: true }); b.bone('wb' + n, 'wa' + n, [s * 0.4, 0.14, 0]);
      const mem = (pts, r) => slab(outline(pts.map(([x, y]) => [x * s, y]), r, 40), 0.045, { edge: 0.12, rings: 2 }), cf = (p, nn, uv) => mix(0xffe3a6, 0xf0a545, sst(0.75, 1, uv.x));
      b.add('wa' + n, mem([[-0.08, 0.12], [0.42, 0.2], [0.42, -0.34], [0.2, -0.22], [-0.02, -0.42]], [0.03, 0.02, 0.03, 0.12, 0.05]), cf, { ink: 0.022, bake: 0.5 }); b.add('wb' + n, mem([[-0.02, 0.06], [0.52, 0.12], [0.6, -0.36], [0.38, -0.2], [0.26, -0.5], [0.1, -0.28], [-0.02, -0.48]], [0.02, 0.05, 0.04, 0.1, 0.04, 0.1, 0.03]), cf, { ink: 0.022, bake: 0.5 });
      b.add('wa' + n, sweep([[-0.06 * s, 0.1, 0], [0.2 * s, 0.17, 0.01], [0.42 * s, 0.17, 0]], 0.055, { seg: 10, rs: 8 }), 0xd98a33, { ink: 0.02, bake: 0.4, gloss: 0.4 }); b.add('wb' + n, sweep([[0, 0.05, 0], [0.28 * s, 0.13, 0.01], [0.54 * s, 0.08, 0], [0.6 * s, -0.1, 0]], (t) => 0.055 * (1.05 - t * 0.7), { seg: 14, rs: 8 }), 0xd98a33, { ink: 0.02, bake: 0.4, gloss: 0.4 }); for (const [x, y] of [[0.26, -0.42], [0.56, -0.28]]) b.add('wb' + n, sweep([[0, 0.05, 0.02], [x * 0.6 * s, y * 0.35, 0.035], [x * s, y, 0.02]], (t) => 0.026 * (1.1 - t * 0.7), { seg: 8, rs: 6 }), 0xe09a45, { ink: 0 }); }
  },
  anim(f, dt, t, c) {
    const T = t + f.ph, w = T * 11, fl = sin(w), sw = sin(T * 1.6); f.offY = 0.2 * max(0, sw) + 0.12; const y = -0.1 * cos(w - 0.5) + 0.1; f.mv('bod', 0.14 * sin(T * 2.3), y, 0); f.rot('bod', -0.16 - 0.1 * cos(T * 1.6), 0, 0.13 * sin(T * 2.3 + 1)); f.sq('bod', 1 + 0.05 * sin(w + 1));
    for (const [n, s] of [['L', -1], ['R', 1]]) { f.rot('wa' + n, 0, -s * 0.2 * cos(w), s * (0.12 + 0.6 * fl)); f.rot('wb' + n, 0, s * 0.35 * cos(w), s * (-0.1 + 0.65 * sin(w - 1.0))); f.rot('ear' + n, 0, 0, s * 0.16 * sin(w - 0.8)); }
    for (let i = 0; i < 5; i++) { f.scl('dr' + i, 1, 1 + 0.35 * sin(w * 0.5 + i * 1.3) * 0.6, 1); f.rot('dr' + i, 0.1 * sin(w - 1), 0, -0.3 * sin(T * 2.3 + 0.4 + i * 0.2)); } f.look(dt, t, c); f.scl('mouth', 1, 0.8 + 0.45 * max(0, sin(T * 3.3)), 1);
  },
};

// ---------------------------------------------------------------- burekas: the wall of aunt
const puff = (w, h, d, up = 1, big = false) => { const o = outline([[-w / 2, -h / 2 * up], [w / 2, -h / 2 * up], [0, h / 2 * up]], w * 0.09, big ? 60 : 28); return slab(o, d * 0.62, { edge: 0.22, rings: big ? 5 : 2, back: big, dome: d * 0.2, c: [0, -h * 0.13 * up] }); };
const puffC = (w, h) => (p, n, uv) => { const z = abs(p.z), rim = uv.x; if (rim > 0.93 && n.z < 0.75) return sin(p.z * 95) > 0 ? 0xffe7b0 : 0xd98a35; const k = noise(p.x * 4 + w, p.y * 4 + h, 2); return ramp(0.12 + (1 - rim) * 0.62 + (k - 0.5) * 0.5 + n.y * 0.12, 0xffe3a0, 0xffc45e, 0xf2a03c, 0xd07a28); };
export const burekas = {
  meta: { whip: false, jump: false, roll: false, lanes: 2, hp: 1 }, key: (o) => 'l' + (o.lanes || 2), box: (o) => ({ w: (o.lanes || 2) * 2.2 - 0.3, h: 2.9, d: 1.0, y: 1.45 }),
  build(b, o) {
    const n = o.lanes || 2, W = n * 2.2 - 0.25, tw = 1.12, th = 0.84, rows = 3; b.add('base', pillow(W + 0.25, 0.14, 1.25, 0.25, 24), (p, nn) => (nn.y > 0.5 ? 0x55608a : 0x39406a), { at: [0, 0.1, 0.05], ink: 0.026, gloss: 0.9 }); for (const s of [-1, 1]) b.add('base', torus(0.17, 0.035, 16, 7, PI), 0x8d9ac4, { at: [s * (W / 2 + 0.1), 0.12, 0.05], rot: [PI / 2, 0, -s * PI / 2], ink: 0.014 });
    let i = 0; b.nT = 0; const cols = Math.round((W - tw) / (tw / 2)) + 1; for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) { const up = (k + r) % 2 ? -1 : 1, x = (k - (cols - 1) / 2) * tw * 0.52; if (r === 2 && (abs(x) > W * 0.4 || up < 0)) continue; if (r < 2 && abs(x) < 0.32 && n > 1) continue; const y = 0.2 + th / 2 + r * th * 0.98, id = 'p' + i; b.bone(id, 'base', [x, y, -0.12 + 0.1 * hash(i)], { r: [0, (hash(i + 5) - 0.5) * 0.16, (hash(i + 9) - 0.5) * 0.07], fly: true }); b.add(id, puff(tw, th, 0.62, up), puffC(x, y), { ink: 0.026, gloss: 0.7, bake: 0.35 });
      for (let j = 0; j < 9; j++) { const sx = (hash(i * 9 + j) - 0.5) * 0.52, sy = (hash(i * 7 + j + 3) - 0.62) * 0.38 * up; if (abs(sx) > 0.36 - sy * up * 0.6) continue; b.add(id, seed(0.045, 0.026), 0xfff3d6, { at: [sx, sy, 0.31 - (sx * sx + sy * sy) * 0.35], rot: [0, 0, hash(i + j) * 6], ink: 0 }); } i++; }
    // the aunt
    b.bone('aunt', 'base', [0, 1.36, 0.34]); const aw = n > 1 ? 2.45 : 1.75, ah = n > 1 ? 2.25 : 1.9, k = aw / 2.45; const cut = (p) => (p.y > 0.25 * k ? 4 : p.y > -0.4 * k ? (p.x < 0 ? 2 : 3) : p.x < 0 ? 0 : 1), S = b.shell('a', 'aunt', puff(aw, ah, 0.8, 1, true), puffC(0, 0), 5, cut, { gloss: 0.8, bake: 0.4, fill: 0.6, ink: 0.034 });
    for (let j = 0; j < 46; j++) { const y = (hash(j) - 0.5) * ah * 0.8, hw = (0.5 - (y + ah / 2) / ah) * aw * 0.5 + aw * 0.2, x = (hash(j + 50) - 0.5) * 2 * hw * 0.8; if (abs(x) < 0.62 * k && y > -0.8 * k) continue; S.add(seed(0.06, 0.034), 0xfff3d6, { at: [x, y, 0.4 - (x * x / (aw * aw) + y * y / (ah * ah)) * 0.55], rot: [0, 0, hash(j * 3) * 6], ink: 0 }); }
    b.eyes('aunt', { y: -0.08 * k, z: 0.38, sep: 0.66 * k, r: 0.215 * k, zs: 0.55, lid: 0x6fc3e8, lidA: -0.22, iris: 0x3a2412, pupil: 0.48, brow: { w: 0.5 * k, h: 0.05, up: 0.37 * k, a: -0.32, out: 0.12, arch: 0.45, color: 0x3a1a10 } });
    // cat-eye glasses with a chain
    b.bone('specs', 'aunt', [0, -0.08 * k, 0.56], { fly: true }); for (const s of [-1, 1]) { const sh = [[-0.29, 0.1], [-0.05, 0.26], [0.36, 0.36], [0.31, -0.08], [0.1, -0.27], [-0.18, -0.24]].map(([x, y]) => [s * x * k, y * k]), P = outline(sh, 0.13 * k, 26).map(([x, y]) => V(x + s * 0.335 * k, y, 0)); b.add('specs', sweep(P, 0.042 * k, { seg: 44, rs: 8, closed: true }), 0xe8175d, { ink: 0.014, gloss: 1.2 }); b.add('specs', ball(0.035 * k, 0.035 * k, 0.03, 8), 0xffffff, { at: [s * 0.64 * k, 0.29 * k, 0.03], emit: 1.3, ink: 0 });
      for (let j = 0; j < 9; j++) { const u = j / 8; b.add('specs', ball(0.03 * k, 0.03 * k, 0.03, 6), 0xffd54a, { at: [s * (0.7 + 0.13 * sin(u * PI) + 0.02) * k, (0.12 - u * 0.75) * k, -0.03 - u * 0.08], ink: 0.008, gloss: 1 }); } }
    b.add('specs', sweep([[-0.07 * k, 0.04, 0], [0, 0.09 * k, 0.02], [0.07 * k, 0.04, 0]], 0.035 * k, { seg: 8, rs: 7 }), 0xe8175d, { ink: 0.012 });
    b.add('aunt', ball(0.12 * k, 0.15 * k, 0.12, 12), 0xf2a13c, { at: [0, -0.3 * k, 0.45], ink: 0.018, gloss: 0.6 }); b.mouth('aunt', 'frown', { at: [0, -0.62 * k, 0.4], w: 0.36 * k, h: 0.13, shock: 0.17, lip: 0xd3123f }); b.add('mouth', slab(outline([[-0.2, -0.05], [-0.08, 0.075], [0, 0.04], [0.08, 0.075], [0.2, -0.05], [0, -0.1]].map(([x, y]) => [x * k, y * k]), 0.04, 30), 0.07, { edge: 0.5, rings: 2 }), 0xe3123f, { at: [0, 0, 0.01], ink: 0.018, gloss: 1.2 }); b.add('aunt', ball(0.03, 0.03, 0.03, 8), 0x4a1c10, { at: [0.3 * k, -0.5 * k, 0.4], ink: 0 }); for (const s of [-1, 1]) b.add('aunt', ball(0.14 * k, 0.09 * k, 0.03, 12), 0xff6f5a, { at: [s * 0.52 * k, -0.48 * k, 0.375], ink: 0 });
    // headscarf on the tip, knotted, with curlers
    b.bone('scarf', 'aunt', [0, 0.62 * k, 0.02], { fly: true }); b.add('scarf', deform(ball(0.58 * k, 0.52 * k, 0.5 * k, 26), (v) => { if (v.y < -0.1 * k) v.y = -0.1 * k + (v.y + 0.1 * k) * 0.2; }), (p) => { return 0x8a4fe0; }, { at: [0, 0.1 * k, 0], ink: 0.028 }); for (const s of [-1, 1]) b.add('scarf', ball(0.2 * k, 0.1 * k, 0.09, 10), 0x7a3fc4, { at: [s * 0.2 * k, 0.6 * k, 0.05], rot: [0, 0, s * 0.6], ink: 0.022 }); b.add('scarf', ball(0.09 * k, 0.09 * k, 0.09, 10), 0x9a5fe0, { at: [0, 0.57 * k, 0.09], ink: 0.018 });
    for (let j = 0; j < 22; j++) { const a = j * 2.4, y = 0.12 + 0.8 * ((j + 0.5) / 22), q = sqrt(1 - y * y), z = sin(a) * q; if (z > -0.2) b.add('scarf', ball(0.055 * k, 0.055 * k, 0.02, 8), 0xfff6e0, { at: [cos(a) * q * 0.585 * k, (0.1 + y * 0.525) * k, z * 0.505 * k], rot: [-y * 1.3, atan2(cos(a), z) , 0], ink: 0 }); } for (const x of [-0.36, -0.12, 0.12, 0.36]) b.add('scarf', cyl(0.085 * k, 0.085 * k, 0.2 * k, 12), (p) => (abs(sin(p.y * 45)) > 0.6 ? 0xff9ac0 : 0xff5d8f), { at: [x * k, (0.13 - x * x * 0.5) * k, 0.43 * k], rot: [0, 0, PI / 2], ink: 0.016 });
    // the finger
    b.bone('arm', 'aunt', [0.95 * k, -0.62 * k, 0.4], { fly: true, r: [0, 0, 0] }); b.add('arm', sweep([[-0.1, 0, 0], [0.14 * k, 0.1, 0.1], [0.1 * k, 0.42 * k, 0.12]], 0.095 * k, { seg: 12, rs: 9 }), 0xe28a2a, { ink: 0.024, bake: 0.4 }); b.bone('hand', 'arm', [0.1 * k, 0.5 * k, 0.12]); b.add('hand', ball(0.17 * k, 0.16 * k, 0.13, 14), 0xf6b45a, { ink: 0.024, gloss: 0.5 }); b.add('hand', sweep([[-0.05 * k, 0.08 * k, 0], [-0.055 * k, 0.24 * k, 0.01], [-0.05 * k, 0.4 * k, 0.02]], cap(0.06 * k, 0.2), { seg: 10, rs: 9 }), 0xf6b45a, { ink: 0.022, gloss: 0.5 }); b.add('hand', ball(0.034 * k, 0.05 * k, 0.03, 8), 0xe3123f, { at: [-0.05 * k, 0.37 * k, 0.05], ink: 0.008, gloss: 1.2 }); for (const y of [0.05, -0.05]) b.add('hand', ball(0.075 * k, 0.05 * k, 0.07, 8), 0xf6b45a, { at: [0.05 * k, y * k, 0.1], ink: 0.016 }); b.add('hand', torus(0.1 * k, 0.026, 16, 6), 0xffd54a, { at: [0, -0.15 * k, 0], rot: [PI / 2, 0, 0], ink: 0.012, gloss: 1.2 });
    b.steam('base', [[-W * 0.38, 2.1, 0], [W * 0.38, 2.1, 0], [-W * 0.2, 2.5, -0.1]], 0.7);
  },
  anim(f, dt, t, c) {
    const T = t + f.ph, st = abs(sin(T * 3.2)); for (let i = 0; f.b['p' + i]; i++) { const h = max(0, sin(T * 6.4 + i * 0.9)); f.mv('p' + i, 0, 0.035 * h, 0); f.rot('p' + i, 0, 0, 0.035 * sin(T * 6.4 + i * 1.7)); }
    f.mv('aunt', 0.05 * sin(T * 3.2), 0.05 * st, 0); f.rot('aunt', 0.03, 0, 0.045 * sin(T * 3.2)); f.sq('aunt', 1 - 0.035 * (1 - st)); f.rot('scarf', 0, 0, 0.05 * sin(T * 3.2 - 0.8)); f.mv('scarf', 0, 0.03 * sin(T * 6.4 - 0.8), 0); f.mv('specs', 0, -0.035 + 0.02 * sin(T * 6.4 - 1), 0);
    const wag = (T % 2.6) / 2.6, a = wag < 0.7 ? sin(wag * TAU * 5) : 0; f.rot('hand', 0, 0, 0.42 * a); f.rot('arm', 0, 0, -0.12 * a - 0.12); f.mv('mouth', wag < 0.7 ? 0.03 * sin(T * 19) : 0, 0, 0); f.scl('mouth', 1, wag < 0.7 ? 1 + 0.35 * sin(T * 23) : 1, 1); f.mv('browL', 0, wag > 0.7 ? 0.07 : 0, 0); f.look(dt, t, c, { y: 0.08 }); f.steam(t);
  },
};

// ---------------------------------------------------------------- spaghetti curtain
export const spaghetti = {
  meta: { whip: false, jump: false, roll: true, lanes: 3, hp: 1 }, box: { w: 6.8, h: 3.4, d: 0.8, y: 2.78 },
  build(b) {
    const W = 6.9, top = 5.1, bot = 1.12; b.add('base', sweep([[-4.1, top, 0], [-1.4, top, 0], [1.4, top, 0], [4.1, top, 0]], 0.11, { seg: 16, rs: 12 }), 0xb06a35, { ink: 0.03, bake: 0.5, gloss: 0.4 }); for (const s of [-1, 1]) b.add('base', ball(0.24, 0.24, 0.24, 14), 0xe5342b, { at: [s * 4.15, top, 0], ink: 0.03, gloss: 1 });
    const xs = [-3, -1.5, 0, 1.5, 3]; xs.forEach((x, i) => { b.bone('m' + i, 'base', [x, 3.1, 0]); b.bone('l' + i, 'm' + i, [0, -1.0, 0]); });
    const wt = (p) => { const u = max(0, min(3.999, (p.x + 3) / 1.5)), i = floor(u), k = u - i, y = p.y, g = sst(4.9, 3.1, y), l = sst(2.9, 1.5, y); const a = [[g * (1 - l)], [g * l]]; void a; return y > 4.88 ? [['base', 1]] : l < 0.02 || l > 0.98 ? (l > 0.5 ? [['l' + i, 1 - k], ['l' + (i + 1), k]] : [['m' + i, g * (1 - k)], ['m' + (i + 1), g * k], ['base', 1 - g]]) : [['m' + i, (1 - l) * (1 - k)], ['m' + (i + 1), (1 - l) * k], ['l' + i, l * (1 - k)], ['l' + (i + 1), l * k]]; };
    const N = 48; for (let i = 0; i < N; i++) { const lay = i % 2, x = (i / (N - 1) - 0.5) * W + (hash(i) - 0.5) * 0.09, z = lay ? 0.1 : -0.07, e = bot + hash(i + 7) * 0.5 * (i % 5 === 0 ? 1.5 : 1), pts = []; for (let j = 0; j <= 7; j++) { const u = j / 7; pts.push(V(x + (hash(i * 3 + j) - 0.5) * 0.14 * u + 0.035 * sin(j * 2 + i), top + 0.12 - (top + 0.12 - e) * u, z + (j === 0 ? -z * 0.4 : 0) + 0.05 * sin(j * 1.7 + i * 2))); } if (i % 4 === 1) pts.push(V(x + 0.1, e - 0.01, z + 0.06), V(x + 0.13, e + 0.13, z + 0.04));
      const c0 = [0xffe28a, 0xffd467, 0xffe9a6, 0xf8c550][i % 4]; b.add('base', sweep(pts, 0.052, { seg: 11, rs: 5 }), (p) => (p.y > 3.2 && noise(p.x * 1.1, p.y * 1.2, 5) > 0.63 - (p.y - 3.2) * 0.18 ? 0xe5402a : mix(c0, 0xd99a35, lay ? 0 : 0.35)), { weights: wt, ink: lay ? 0.02 : 0, gloss: 0.7 }); }
    // sauce poured over the top, running down
    const red = (p, n) => mix(0xc4200f, 0xff5a34, 0.45 + n.y * 0.5); for (const [x, y, rx, ry] of [[-1.7, 4.62, 0.62, 0.3], [-0.95, 4.5, 0.66, 0.4], [-0.1, 4.58, 0.7, 0.36], [0.75, 4.5, 0.66, 0.42], [1.55, 4.62, 0.62, 0.3]]) b.add('base', ball(rx, ry, 0.2, 18), red, { at: [x, y, 0.16], weights: wt, ink: 0.026, gloss: 1.3 });
    for (const [x, y, l] of [[-1.95, 4.5, 0.55], [-1.45, 4.45, 0.95], [-0.85, 4.3, 0.55], [-0.35, 4.4, 1.0], [0.2, 4.35, 0.5], [0.6, 4.3, 0.85], [1.15, 4.35, 0.5], [1.7, 4.5, 1.05]]) b.add('base', sweep([[x, y, 0.2], [x + 0.03, y - l * 0.5, 0.25], [x, y - l, 0.22]], (t) => (0.16 - 0.08 * sin(PI * min(1, t * 1.2)) - 0.02 * t) * (t > 0.88 ? sqrt(max(0.02, 1 - ((t - 0.88) / 0.12) ** 2)) : 1), { seg: 12, rs: 9 }), red, { weights: wt, ink: 0.022, gloss: 1.3 });
    for (const [x, y, r] of [[-1.5, 4.45, 0.9], [0.1, 4.55, 0.1], [1.35, 4.5, 2.4]]) b.add('m' + Math.round((x + 3) / 1.5), slab(oval(0.12, 0.28, 18), 0.05, { rings: 2, edge: 0.5, dome: 0.03 }), (p) => (abs(p.x) < 0.012 ? 0x2f7d32 : 0x58b83a), { at: [x - (Math.round((x + 3) / 1.5) * 1.5 - 3), y - 3.1, 0.34], rot: [0, 0, r], ink: 0.018 });
    // meatball eyes
    b.bone('fc', 'm2', [0, -0.1, 0.35]); for (const s of [-1, 1]) { const n = s < 0 ? 'A' : 'B'; b.bone('mb' + n, 'fc', [s * 0.72, 0.1, 0], { fly: true }); b.add('mb' + n, lump(ball(0.56, 0.54, 0.46, 26), 0.05, 6, s), (p) => ramp(noise(p.x * 9, p.y * 9, p.z * 9), 0xb5622e, 0x8d4220, 0x5f2812), { ink: 0.034, bake: 0.7, gloss: 0.7 }); b.add('mb' + n, deform(ball(0.5, 0.3, 0.42, 20), (v) => { if (v.y < 0) v.y *= 0.3 + 0.9 * abs(sin(v.x * 11)); }), 0xe23a22, { at: [0, 0.27, 0], ink: 0.016, gloss: 1.3 }); for (let j = 0; j < 7; j++) b.add('mb' + n, ball(0.018, 0.035, 0.018, 5), 0x6cc644, { at: [(hash(j + s) - 0.5) * 0.6, 0.38 + hash(j) * 0.14, 0.2 + hash(j + 3) * 0.12], ink: 0 }); }
    b.eyes('fc', { y: 0.05, z: 0.36, sep: 1.44, r: 0.36, r2: 0.36, zs: 0.6, lid: 0x9a4a22, lidA: -0.55, iris: 0xd98a1f, pupil: 0.5, ink: 0.026, brow: { w: 0.8, h: 0.12, up: 0.52, a: -0.4, out: 0.08, color: 0x2f7d32 } });
    b.mouth('fc', 'grin', { at: [0, -0.72, 0.02], w: 1.35, h: 0.5, shock: 0.36, d: 0.08 });
  },
  anim(f, dt, t, c) {
    const T = t + f.ph; for (let i = 0; i < 5; i++) { const w = sin(T * 2.1 - i * 0.7); f.mv('m' + i, 0.09 * w, 0, 0.14 * sin(T * 2.6 - i * 0.9)); f.rot('m' + i, 0, 0, 0.04 * w); f.mv('l' + i, 0.17 * sin(T * 2.1 - i * 0.7 - 0.9), 0.03 * abs(sin(T * 4.2 - i)), 0.26 * sin(T * 2.6 - i * 0.9 - 0.9)); f.rot('l' + i, 0, 0, 0.09 * sin(T * 2.1 - i * 0.7 - 0.9)); }
    f.rot('fc', 0, 0, 0.05 * sin(T * 1.7)); f.mv('fc', 0, 0.06 * sin(T * 2.4), 0); f.mv('mbA', 0, 0.05 * sin(T * 4), 0); f.mv('mbB', 0, 0.05 * sin(T * 4 + 1.5), 0); f.mv('eyeL', 0, 0.05 * sin(T * 4), 0); f.mv('eyeR', 0, 0.05 * sin(T * 4 + 1.5), 0); f.mv('browL', 0, 0.05 * sin(T * 4), 0); f.mv('browR', 0, 0.05 * sin(T * 4 + 1.5) + 0.05, 0); f.scl('mouth', 1 + 0.05 * sin(T * 5), 0.85 + 0.25 * sin(T * 5 + 1), 1); f.look(dt, t, c, { y: 0.12 });
  },
};
