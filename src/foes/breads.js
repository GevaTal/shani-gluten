// baguette, toast, bagel, croissant, pretzel
import { V, sin, cos, PI, TAU, abs, max, min, floor, sqrt, sst, hash, noise, mix, ramp, C, crust, ball, seed, cyl, torus, sweep, cap, pillow, slab, outline, oval, lathe, lump, deform, place } from './kit.js';
import * as THREE from 'three';
const THREEBox = THREE.BoxGeometry, THREEDisc = THREE.CircleGeometry;

// ---------------------------------------------------------------- baguette: furious French rolling pin
export const baguette = {
  meta: { whip: false, jump: true, roll: false, lanes: 1, hp: 1 },
  key: (o) => (o.long ? 'long' : 'short'),
  box: (o) => ({ w: o.long ? 6.5 : 1.95, h: 0.72, d: 0.62, y: 0.36 }),
  build(b, o) {
    const L = o.long ? 6.7 : 2.1, r = 0.31, n = o.long ? 8 : 6, turns = o.long ? 13 : 4.4; b.bone('roll', 'base', [0, r, 0]);
    // slanted scores run round the crust so the roll is readable
    const cutAt = (x, a) => { const u = x / L * turns + a / TAU * 1; const f = u - floor(u); return max(0, 1 - abs(f - 0.5) / 0.26) * sst(1, 0.86, abs(x) / (L / 2)); };
    const prof = cap(r, o.long ? 0.05 : 0.15), g = sweep([[-L / 2, 0, 0], [-L / 4, 0, 0], [L / 4, 0, 0], [L / 2, 0, 0]], (t, a) => { const c = cutAt((t - 0.5) * L, a); return prof(t) * (1 + 0.03 * sin(a * 2 + t * 9) - 0.10 * sst(0.1, 0.5, c) + 0.10 * sst(0.45, 0.02, abs(c - 0.12))); }, { seg: o.long ? 150 : 84, rs: 26 });
    const S = b.shell('c', 'roll', g, (p, nn, uv) => { const c = cutAt(p.x, uv.y * TAU), e = abs(p.x) / (L / 2); const base = ramp(0.45 + 0.4 * noise(p.x * 3, p.y * 6, p.z * 6) + sst(0.75, 1, e) * 0.5, 0xffc766, 0xf3a443, 0xd98030, C.deep); return c > 0.3 ? mix(0xffdf9c, 0xfff6de, sst(0.3, 0.9, c)) : c > 0.03 ? mix(C.deep, base, 0.4) : base; }, n, (p) => floor((p.x / L + 0.5) * n), { bake: 0.6, gloss: 0.5, fill: 0.85 });
    b.bone('face', 'base', [0, r, r * 0.86]); const k = o.long ? 1.15 : 1;
    b.eyes('face', { y: 0.15 * k, z: 0.02, sep: 0.42 * k, r: 0.19 * k, lid: 0xf0a040, lidA: -0.6, iris: 0x2f6fd0, pupil: 0.5, brow: { w: 0.42 * k, h: 0.062 * k, up: 0.2 * k, a: -0.5, out: 0.12, arch: 0.12, dx: 0.0, color: 0x3a1a10 } });
    b.stache('face', [0, -0.075 * k, 0.14], { w: 0.94 * k, r: 0.066 * k, curl: 0.19 * k, droop: 0.03, color: 0x3a1a10 });
    b.mouth('face', 'frown', { at: [0, -0.18 * k, 0.09], w: 0.24, h: 0.1, shock: 0.13 });
    b.bone('beret', 'base', [-0.2, r * 1.9, -0.1], { r: [0.1, 0, 0.26], fly: true }); b.add('beret', lathe([[0, 0], [0.2, 0], [0.31, 0.035], [0.33, 0.085], [0.24, 0.13], [0, 0.145]], 22), (p) => mix(0xb3142a, 0xff4a4a, p.y * 6), { ink: 0.022 }); b.add('beret', cyl(0.014, 0.02, 0.08, 6), 0xb3142a, { at: [0, 0.17, 0], ink: 0.012 });
    b.add('beret', torus(0.215, 0.026, 20, 6), 0x7c0c1c, { rot: [PI / 2, 0, 0], ink: 0.01 });
  },
  anim(f, dt, t, c) {
    const T = t * 1 + f.ph, h = abs(sin(T * 7.5)), long = f.opts.long; f.roll = (f.roll || 0) + dt * 9; f.b.roll.rotation.x = f.roll % TAU; const y = h * (long ? 0.05 : 0.07);
    f.mv('base', 0, y, 0); f.scl('base', 1 + (1 - h) * 0.03, 1 - (1 - h) * 0.09 + h * 0.03, 1); f.rot('base', 0, long ? 0 : sin(T * 3) * 0.1, long ? 0 : sin(T * 3.75) * 0.05);
    f.mv('beret', 0, sin(T * 7.5 - 0.9) ** 2 * 0.045, 0); f.rot('beret', 0, 0, sin(T * 7.5 - 0.6) * 0.1); f.rot('stache', 0, 0, sin(T * 15) * 0.05); f.scl('stache', 1 + 0.06 * sin(T * 15 + 1), 1, 1); f.mv('face', 0, sin(T * 15 - 0.7) * 0.012, 0);
    const g = max(0, sin(T * 2.1)) * 0.03; f.mv('browL', 0, -g, 0); f.mv('browR', 0, -g, 0); f.look(dt, t, c);
  },
};

// ---------------------------------------------------------------- toast: maniac on a trampoline
const breadShape = (w, h) => outline([[-w * 0.44, -h / 2], [w * 0.44, -h / 2], [w * 0.44, h * 0.12], [w * 0.56, h * 0.26], [w * 0.5, h * 0.47], [w * 0.2, h * 0.53], [-w * 0.2, h * 0.53], [-w * 0.5, h * 0.47], [-w * 0.56, h * 0.26], [-w * 0.44, h * 0.12]], [0.12, 0.12, 0.08, 0.16, 0.2, 0.2, 0.2, 0.2, 0.16, 0.08], 64);
const chrome = (p, n) => { const y = n.y; return y > 0.35 ? mix(0xbfe0ff, 0xffffff, (y - 0.35) * 2) : y > 0.02 ? mix(0xf4fbff, 0xa9c4e6, 1 - y * 3) : y > -0.25 ? mix(0x3b4d7a, 0x7d93c4, abs(y) * 4) : mix(0xe8b98a, 0x9d7fb0, -y); };
export const toast = {
  meta: { whip: true, jump: false, roll: false, lanes: 1, hp: 1 }, box: { w: 1.5, h: 1.9, d: 0.9, y: 0.95 },
  build(b) {
    b.bone('toaster', 'base', [0, 0.53, 0]); const T = b.shell('t', 'toaster', pillow(1.62, 0.86, 0.92, 0.42, 34), (p, n) => (p.y > 0.4 && abs(p.x) < 0.62 && abs(p.z) < 0.13 ? 0x1a1024 : chrome(p, deformN(p, n))), 4, (p) => (p.x > 0 ? 1 : 0) + (p.z > 0 ? 2 : 0), { at: [0, 0, 0], gloss: 1, crumb: 0x55607e, fill: 0.7 });
    for (const x of [-1, 1]) for (const z of [-1, 1]) T.add(pillow(0.26, 0.16, 0.26, 0.6, 10), 0x2a2440, { at: [x * 0.52, -0.43, z * 0.26] });
    T.add(torus(0.45, 0.035, 24, 6), 0xff4d5e, { at: [0.01, -0.02, 0.455], scale: [1.35, 0.52, 0.6], ink: 0.012, gloss: 0.6 }); T.add(ball(0.075, 0.075, 0.05, 12), 0xffb020, { at: [0.35, -0.02, 0.475], emit: 1.7, ink: 0.014 }); T.add(cyl(0.1, 0.1, 0.07, 16), 0x2a2440, { at: [-0.35, -0.02, 0.475], rot: [PI / 2, 0, 0], ink: 0.014 }); T.add(cyl(0.015, 0.015, 0.09, 6), 0xffffff, { at: [-0.35, 0.03, 0.52], ink: 0 });
    b.bone('lever', 'toaster', [0.83, 0.1, 0], { fly: true }); b.add('lever', pillow(0.2, 0.12, 0.24, 0.6, 12), 0xff4d5e, { gloss: 0.7 });
    b.bone('slice', 'base', [0, 1.34, 0]); const w = 1.3, h = 1.18;
    const S = b.shell('s', 'slice', slab(breadShape(w, h), 0.24, { edge: 0.12, dome: 0.03, rings: 9 }), (p, n, uv) => { const s = uv.x + (noise(p.x * 5, p.y * 5, 2) - 0.5) * 0.12; return s > 0.9 ? mix(0xc8691f, 0x9a4a1a, (s - 0.9) * 8) : s > 0.8 ? mix(0xffe0a0, 0xc8691f, (s - 0.8) * 10) : mix(mix(0xf0a848, 0xffd27c, sst(0.0, 0.8, s)), 0xffe2a4, sst(0.6, 0.8, s)); }, 6, (p) => (p.y > 0 ? 3 : 0) + (p.x < -0.22 ? 0 : p.x < 0.22 ? 1 : 2), { bake: 0.75, fill: 0.62 });
    b.bone('butter', 'slice', [-0.18, 0.63, 0.02], { r: [0, 0.25, 0.16], fly: true }); b.add('butter', pillow(0.36, 0.17, 0.3, 0.4, 14), (p) => mix(0xffd21f, 0xfff39a, p.y * 5 + 0.5), { gloss: 1 }); for (const [x, l] of [[-0.1, 0.26], [0.06, 0.4], [0.19, 0.18]]) b.add('butter', sweep([[x, -0.04, 0.09], [x + 0.01, -0.09 - l * 0.4, 0.15], [x, -0.1 - l, 0.13]], (t) => 0.04 + 0.03 * t ** 2 - (t > 0.97 ? 0.05 : 0), { seg: 10, rs: 7 }), 0xffdf45, { ink: 0.014, gloss: 1 });
    b.eyes('slice', { y: 0.12, z: 0.14, sep: 0.5, r: 0.2, r2: 0.17, lid: 0xe39a3c, iris: 0x2b7f9e, pupil: 0.42, brow: { w: 0.4, h: 0.07, up: 0.27, a: -0.15, out: 0.06, color: 0x6b2c0e } });
    b.mouth('slice', 'grin', { at: [0, -0.24, 0.17], w: 0.68, h: 0.34 });
    for (const s of [-1, 1]) { b.add('slice', ball(0.09, 0.055, 0.02, 10), 0xff7a5c, { at: [s * 0.45, -0.1, 0.155], ink: 0 }); b.limb(s < 0 ? 'armL' : 'armR', 'slice', [s * 0.56, -0.05, 0], { len: 0.42, r: 0.045, color: C.deep, hand: 0.11, thumb: -s, r0: [0, 0, s * 2.3] }); }
    b.steam('slice', [[-0.35, 0.65, -0.05], [0.35, 0.68, -0.05]], 0.5);
  },
  anim(f, dt, t, c) {
    const k = ((t + f.ph) * 0.95) % 1; // 0-.18 load, .18-.8 air, .8-1 land and shake
    let y, sq = 1, spin = 0; if (k < 0.18) { const u = k / 0.18; y = -0.52 - 0.06 * sin(u * PI); sq = 1 - 0.2 * sin(u * PI * 0.5); } else if (k < 0.8) { const u = (k - 0.18) / 0.62; y = -0.55 + 4 * u * (1 - u) * 1.42; sq = 1 + 0.16 * (1 - u * 2) * (u < 0.5 ? 1 : 0.4); spin = floor(t * 0.95 + f.ph * 0.95) % 2 ? sst(0.32, 0.68, u) * TAU : 0; } else { const u = (k - 0.8) / 0.2; y = -0.55; sq = 1 - 0.16 * sin(u * PI); }
    f.mv('slice', 0, y, 0); f.sq('slice', sq); f.rot('slice', 0, spin, sin(t * 3 + f.ph) * 0.07);
    const load = k < 0.18 ? sin(k / 0.18 * PI / 2) : k < 0.3 ? -0.8 * (1 - (k - 0.18) / 0.12) : k > 0.8 ? 0.7 * sin((k - 0.8) / 0.2 * PI) : 0; f.sq('toaster', 1 - load * 0.17); f.mv('toaster', 0, -load * 0.08, 0); f.rot('toaster', 0, 0, (k > 0.3 && k < 0.8 ? 0 : 0.03) * sin(t * 45)); f.mv('lever', 0, k < 0.18 ? -0.26 : k < 0.24 ? 0.12 : k > 0.8 ? -0.26 * (k - 0.8) / 0.2 : 0.08, 0);
    const up = k > 0.18 && k < 0.8 ? sin((k - 0.18) / 0.62 * PI) : 0, fl = sin(t * 24) * 0.25 * up; f.rot('armL', 0, 0, 0.9 - up * 1.1 + fl); f.rot('armR', 0, 0, -0.9 + up * 1.1 - fl); f.mv('butter', 0, k > 0.5 && k < 0.8 ? 0.12 * sin((k - 0.5) / 0.3 * PI) : 0, 0); f.scl('mouth', 1 + 0.12 * up, 0.75 + 0.55 * up, 1);
    f.look(dt, t, c, { lid: -0.2 }); f.steam(t);
  },
};
const _n = V(); function deformN(p, n) { return _n.set(n.x, n.y + p.y * 0.35 + 0.02, n.z); }

// ---------------------------------------------------------------- bagel: seasick wheel
export const bagel = {
  meta: { whip: true, jump: false, roll: false, lanes: 1, hp: 1 }, box: { w: 1.5, h: 1.75, d: 0.8, y: 0.88 },
  build(b) {
    b.bone('yaw', 'base', [0, 0.92, 0]); b.bone('spin', 'yaw'); const R = 0.56, r = 0.345, cut = (p) => floor(((Math.atan2(p.y, p.x) / TAU + 1) % 1) * 7);
    const S = b.shell('c', 'spin', deform(torus(R, r, 56, 22), (v) => { v.z *= 0.86; const a = Math.atan2(v.y, v.x); const k = 1 + 0.02 * sin(a * 3 + 1); v.x *= k; v.y *= k; }), (p, n) => { const q = n.z * 0.5 + 0.5; return p.z < -0.02 && p.z > -0.09 ? 0xfff6e0 : ramp(q + (noise(p.x * 4, p.y * 4, p.z * 4) - 0.5) * 0.3, 0xffcf78, 0xf7ac48, 0xe08a30, 0xc96c20); }, 7, cut, { bake: 0.5, gloss: 1, fill: 0.72 });
    // cream cheese and lox oozing from the cut
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + hash(i) * 0.2, q = R + r * 0.95; S.add(ball(0.15, 0.1 + hash(i + 4) * 0.04, 0.075, 9), 0xfffdf4, { at: [cos(a) * q, sin(a) * q, -0.055], rot: [0, 0, a + PI / 2], ink: 0.02, gloss: 0.5 }); }
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.5, q = R + r + 0.03; S.add(sweep([[-0.17, 0, 0], [-0.06, 0.05, 0.02], [0.06, 0, 0], [0.17, 0.04, 0.02]], 0.05, { seg: 10, rs: 6 }), (p) => (sin(p.x * 60) > 0.3 ? 0xffb59a : 0xff7f5e), { at: [cos(a) * q, sin(a) * q, -0.03], rot: [0, 0, a + PI / 2], ink: 0.014, gloss: 0.6 }); }
    for (let i = 0; i < 80; i++) { const a = hash(i) * TAU, q = (hash(i + 90) - 0.5) * 2.1, rr = R + r * sin(q) * 0.97, z = r * 0.86 * cos(q) * 0.985; if (z < 0.05) continue; S.add(seed(0.055, 0.031), i % 3 ? C.crumb : 0x2a1a22, { at: [cos(a) * rr, sin(a) * rr, z], rot: [-sin(a) * sin(q) * 0, cos(a) * sin(q) * 0.9, hash(i + 7) * 6], ink: 0 }); }
    b.bone('face', 'yaw', [0, 0, 0.24]); b.eyes('face', { y: 0.45, z: 0.06, sep: 0.5, r: 0.235, r2: 0.2, spiral: true, lid: 0xe08a30, lidA: -0.75, brow: { w: 0.36, h: 0.06, up: 0.29, a: 0.4, out: 0.02 } });
    b.bone('tongue', 'face', [0.03, -0.14, 0.02]); b.add('tongue', sweep([[0, 0.12, -0.2], [0, 0.03, 0.05], [0.02, -0.16, 0.12], [0.03, -0.42, 0.1]], (t, a) => (0.07 + 0.055 * sin(t * PI * 0.8)) * (1 + 0.55 * cos(a) ** 2) * (t > 0.9 ? sqrt(max(0.01, 1 - ((t - 0.9) * 10) ** 2)) : 1), { seg: 18, rs: 10 }), (p) => (abs(p.x - 0.02) < 0.022 ? 0xe04f63 : C.tongue), { ink: 0.022, gloss: 0.5 });
    b.bone('orbit', 'yaw', [0, 0.86, 0], { r: [0.25, 0, 0] }); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; b.bone('st' + i, 'orbit', [cos(a) * 0.55, 0, sin(a) * 0.4], { fly: true }); b.add('st' + i, slab(outline(Array.from({ length: 10 }, (_, j) => { const q = j / 10 * TAU + PI / 2, s = j % 2 ? 0.05 : 0.115; return [cos(q) * s, sin(q) * s]; }), 0.02, 30), 0.05, { rings: 1, edge: 0.4 }), 0xffe14a, { emit: 1.15, ink: 0.016 }); }
  },
  anim(f, dt, t, c) {
    const T = t + f.ph, h = abs(sin(T * 5)); f.roll = (f.roll || 0) + dt * 5.2; f.rot('spin', 0, 0, -f.roll % TAU); f.rot('yaw', 0.05 * sin(T * 4), 0.55 * sin(T * 2.1), 0.17 * sin(T * 2.9)); f.mv('yaw', 0.12 * sin(T * 2.9), h * 0.13, 0); f.sq('yaw', 1 - (1 - h) ** 3 * 0.14 + h * 0.03);
    f.rot('face', 0, 0, 0.32 * sin(T * 2.1 + 1)); f.look(dt, t, c, { gx: 0.4, lidL: 0.35 + 0.3 * sin(T * 2), lidR: 0.1 - 0.4 * sin(T * 2) }); f.b.pupL.rotation.z = -T * 9; f.b.pupR.rotation.z = T * 7; f.rot('tongue', 0.12 * sin(T * 10), 0, 0.4 * sin(T * 5 - 0.8)); f.scl('tongue', 1, 1 + 0.14 * sin(T * 10 - 1), 1);
    f.rot('orbit', 0, T * 4, 0.1 * sin(T * 3)); for (let i = 0; i < 4; i++) f.rot('st' + i, 0, -T * 4 + 0.3 * sin(T * 6 + i), sin(T * 5 + i) * 0.4);
  },
};

// ---------------------------------------------------------------- croissant crab
const crescent = (k, W, th, segs, bendZ, ridge = 0.16) => { const pts = Array.from({ length: 15 }, (_, i) => { const a = (i / 14 - 0.5) * 2, s = a * 1.25; return V(sin(s) * W, (cos(s) - 1) * W * k, (1 - cos(s)) * bendZ); });
  return { g: sweep(pts, (t) => { const u = abs(t - 0.5) * 2, q = t * segs, fr = t < 0.5 ? q - floor(q) : 1 - (q - floor(q)); return th * (1 - u ** 1.7 * 0.8) * (1 - ridge * 0.6 + ridge * 1.5 * (fr ** 0.6)) * (u > 0.97 ? 0.55 : 1); }, { seg: segs * 9, rs: 20 }), segs }; };
const flake = (segs, dark = 1) => (p, n, uv) => { const t = uv.x, q = t * segs, fr = t < 0.5 ? q - floor(q) : 1 - (q - floor(q)); const layer = 0.5 + 0.5 * sin(fr * 26); const c = ramp(fr * 0.8 + (n.y * 0.5 + 0.2) * 0.4 * dark, 0xffe19a, 0xfcbc58, 0xea9638, 0xc56a20); return fr < 0.22 ? mix(0xffe6ad, 0xe09a3c, layer * 0.75) : c; };
export const croissant = {
  meta: { whip: true, jump: false, roll: false, lanes: 1, hp: 1, moves: 'side' }, box: { w: 1.7, h: 1.3, d: 0.9, y: 0.7 },
  build(b) {
    const y0 = 0.86; b.bone('bod', 'base', [0, y0, 0]); const { g, segs } = crescent(0.62, 0.82, 0.46, 7, 0.55);
    b.shell('c', 'bod', g, flake(segs), 7, (p) => floor((Math.asin(max(-1, min(1, p.x / 0.86))) / 2.5 + 0.5) * 7), { gloss: 0.9, bake: 0.35, fill: 0.75 });
    // stalk eyes
    for (const s of [-1, 1]) { b.bone(s < 0 ? 'stL' : 'stR', 'bod', [s * 0.2, 0.33, 0.18]); b.add(s < 0 ? 'stL' : 'stR', sweep([[0, -0.1, 0], [s * 0.03, 0.12, 0.02], [s * 0.06, 0.32, 0.03]], 0.055, { seg: 8, rs: 8 }), C.mid, { ink: 0.022 }); }
    b.bone('eyes', 'bod', [0, 0.72, 0.23]); b.eyes('eyes', { sep: 0.52, r: 0.215, lid: 0xd97f28, lidA: -0.55, iris: 0x2c8a3f, brow: { w: 0.4, h: 0.06, up: 0.26, a: -0.35, out: 0.02 } });
    b.mouth('bod', 'grin', { at: [0, -0.06, 0.5], w: 0.52, h: 0.22, shock: 0.17 });
    // claws: pincers made of baby croissants
    for (const s of [-1, 1]) { const n = s < 0 ? 'L' : 'R'; b.bone('arm' + n, 'bod', [s * 0.72, -0.05, 0.2], { r: [0, 0, 0], fly: true }); b.add('arm' + n, sweep([[0, 0, 0], [s * 0.2, 0.02, 0.05], [s * 0.26, 0.24, 0.08]], 0.075, { seg: 10, rs: 8 }), C.mid, { ink: 0.022, gloss: 0.5 });
      for (const [k, m] of [['a', 1], ['b', -1]]) { b.bone('claw' + n + k, 'arm' + n, [s * 0.26, 0.28, 0.08]); b.add('claw' + n + k, sweep([[0, -0.04, 0], [m * 0.17, 0.12, 0], [m * 0.17, 0.36, 0.02], [m * 0.02, 0.52, 0.03]], (t) => { const q = t * 4, fr = 1 - (q - floor(q)); return (m === s ? 0.13 : 0.105) * (1 - t ** 2.2 * 0.82) * (0.86 + 0.24 * fr); }, { seg: 32, rs: 12 }), (p, nn, uv) => { const q = uv.x * 4, fr = 1 - (q - floor(q)); return fr < 0.25 ? 0xffe0a0 : ramp(fr, 0xfcbc58, 0xea9638, 0xc56a20); }, { ink: 0.024, gloss: 0.9 }); } }
    for (let i = 0; i < 6; i++) { const s = i < 3 ? -1 : 1, j = i % 3; b.bone('leg' + i, 'bod', [s * (0.3 + j * 0.17), -0.28 - j * 0.06, 0.12 - j * 0.1]); b.add('leg' + i, sweep([[0, 0, 0], [s * 0.2, 0.06, 0.02], [s * 0.3, -0.18, 0.03], [s * 0.3, -0.5 + j * 0.06, 0.04]], (t) => 0.06 * (1.1 - t * 0.7), { seg: 12, rs: 7 }), (p) => mix(C.deep, C.honey, p.y * 2 + 1), { ink: 0.02 }); }
  },
  reset(f) { f.s.dir = f.opts.dir ?? 1; },
  anim(f, dt, t, c) {
    const R = f.opts.range ?? 2.2, w = 1.5, T = (t + (f.opts.phase === undefined ? f.ph : f.ph)) * w, k = 0.5 - 0.5 * cos(T), v = sin(T); f.offX = f.s.dir * R * k; const go = abs(v), g = (t + f.ph) * 22, tap = abs(sin(g * 0.5)) * go;
    f.mv('bod', 0, tap * 0.09, 0); f.rot('bod', 0.05 * sin(t * 4), 0, -v * f.s.dir * 0.2 + 0.05 * sin(g)); f.sq('bod', 1 + 0.05 * sin(t * 5 + f.ph) - 0.05 * go * sin(g));
    for (let i = 0; i < 6; i++) { const a = g + i * 2.1; f.rot('leg' + i, 0, 0, sin(a) * 0.5 * go); f.mv('leg' + i, 0, max(0, cos(a)) * 0.09 * go, 0); }
    const lag = v * f.s.dir; f.rot('eyes', 0, 0, lag * 0.22); f.mv('eyes', lag * -0.13, 0.03 * sin(t * 9), 0); f.rot('stL', 0, 0, lag * 0.3); f.rot('stR', 0, 0, lag * 0.3);
    const sn = (o) => { const q = ((t + f.ph) * 1.9 + o) % 1; return q < 0.2 ? 1 - q / 0.2 : min(1, (q - 0.2) / 0.5); }; for (const [n, s, o] of [['L', -1, 0], ['R', 1, 0.5]]) { const q = sn(o) * 0.34; f.rot('claw' + n + 'a', 0, 0, -q); f.rot('claw' + n + 'b', 0, 0, q); f.rot('arm' + n, 0, 0, s * (0.1 + 0.16 * sin(t * 3.8 + o * 6))); f.mv('arm' + n, 0, 0.05 * sin(t * 7.6 + o * 6), 0); }
    f.look(dt, t, c); f.scl('mouth', 1, 0.85 + 0.25 * sin(t * 9), 1);
  },
};

// ---------------------------------------------------------------- pretzel guru: eyes in the loops, legs in lotus, better than you
export const pretzel = {
  meta: { whip: true, jump: true, roll: false, lanes: 1, hp: 1 }, box: { w: 1.6, h: 0.8, d: 0.5, y: 0.5 },
  build(b) {
    b.bone('bod', 'base', [0, 0.5, 0]);
    const half = [[0.34, -0.29, 0.1], [0.25, -0.18, 0.1], [0.06, -0.05, 0.065], [-0.055, 0.04, -0.03], [0.05, 0.14, -0.06], [0.2, 0.25, -0.02], [0.42, 0.29, 0], [0.64, 0.19, 0], [0.71, -0.02, 0], [0.6, -0.21, 0], [0.32, -0.3, -0.01]];
    const path = [...half, [0, -0.3, -0.01], ...half.map(([x, y, z], i) => [-x, y, i === 2 || i === 3 || i === 4 ? -z : z]).reverse()], cut = (p) => (abs(p.x) < 0.2 ? 4 : p.x < 0 ? (p.y > 0 ? 0 : 1) : p.y > 0 ? 2 : 3);
    const S = b.shell('c', 'bod', sweep(path, (t) => 0.094 * (0.8 + 0.36 * sin(PI * t)) * min(1, 0.45 + min(t, 1 - t) * 26), { seg: 140, rs: 14 }), (p, n) => ramp(0.55 + n.y * 0.35 + n.z * 0.15 + (noise(p.x * 6, p.y * 6, p.z * 6) - 0.5) * 0.4, 0xf0a24a, 0xd77a2a, 0xbb5a1a, 0x9c4412), 5, cut, { gloss: 1.1, fill: 0.4 });
    const salt = [[0.5, 0.31, 0.08], [0.33, 0.3, 0.09], [0.63, 0.22, 0.09], [0.72, 0.06, 0.09], [0.7, -0.1, 0.09], [0.54, -0.24, 0.1], [0.42, -0.29, 0.1], [0.17, 0.24, 0.07], [0.1, -0.29, 0.1], [0.22, -0.31, 0.1], [0.58, 0.29, 0.05], [0.72, -0.02, 0.09]];
    salt.forEach(([x, y, z], i) => { for (const s of [-1, 1]) S.add(new THREEBox(0.055, 0.045, 0.045), 0xffffff, { at: [s * x * (1 + 0.02 * hash(i + s)), y, z], rot: [hash(i) * 3, hash(i + s) * 3, hash(i * 2) * 3], ink: 0.009, emit: 0.35 }); });
    b.eyes('bod', { y: 0.03, z: -0.02, sep: 0.76, r: 0.2, zs: 0.7, lid: 0xeda04a, lidA: 0.12, iris: 0x7b3fb0, pupil: 0.55, brow: { w: 0.4, h: 0.055, up: 0.235, a: 0.18, out: 0.12, arch: 0.4, color: 0x3a1a10 } });
    b.mouth('bod', 'smirk', { at: [0, -0.165, 0.13], w: 0.24, h: 0.1, shock: 0.11, lip: 0x3a1208 });
    b.add('bod', ball(0.04, 0.04, 0.03, 10), 0xff3d7f, { at: [0, 0.16, 0.12], emit: 1.2, ink: 0.01 });
    for (const s of [-1, 1]) { const n = s < 0 ? 'L' : 'R'; b.bone('leg' + n, 'bod', [s * 0.34, -0.3, 0.02], { fly: true }); b.add('leg' + n, sweep([[0, 0, 0], [s * 0.17, -0.055, 0.1], [0, -0.1, 0.17], [-s * 0.42, -0.07, 0.17 + s * 0.05]], 0.042, { seg: 18, rs: 7 }), 0xb85c1c, { ink: 0.018 }); b.add('leg' + n, pillow(0.17, 0.085, 0.1, 0.8, 10), 0xffffff, { at: [-s * 0.47, -0.06, 0.18 + s * 0.05], ink: 0.018 });
      b.bone('arm' + n, 'bod', [s * 0.72, -0.04, 0.05], { fly: true }); b.add('arm' + n, sweep([[0, 0, 0], [s * 0.1, -0.1, 0.05], [s * 0.03, -0.13, 0.19]], 0.032, { seg: 10, rs: 7 }), 0xb85c1c, { ink: 0.016 }); b.add('arm' + n, ball(0.065, 0.055, 0.06, 10), 0xffffff, { at: [s * 0.03, -0.12, 0.23], ink: 0.016 }); b.add('arm' + n, torus(0.034, 0.014, 12, 6), 0xffffff, { at: [s * 0.03, -0.05, 0.23], ink: 0.01 }); }
    b.bone('aura', 'base', [0, 0.05, 0.05]); b.add('aura', torus(0.6, 0.035, 36, 6), 0xffb84a, { rot: [PI / 2, 0, 0], scale: [1, 1, 0.6], emit: 1.5, ink: 0 }); b.add('aura', new THREEDisc(0.58, 28), 0xff7ad0, { rot: [-PI / 2, 0, 0], scale: [1, 1, 0.6], alpha: (p) => 0.55 * (1 - Math.hypot(p.x, p.y)), emit: 1 });
  },
  anim(f, dt, t, c) {
    const T = t + f.ph, y = 0.035 * sin(T * 2.2); f.mv('bod', 0.05 * sin(T * 1.1), y, 0); f.rot('bod', -0.04, 0, 0.06 * sin(T * 1.1 + 1)); f.sq('bod', 1 + 0.035 * sin(T * 2.2 + 1)); const k = 1 - y * 3; f.scl('aura', k + 0.06 * sin(T * 6), 1, k);
    const peek = sst(-0.2, 0.5, sin(T * 1.3)); f.look(dt, t, c, { lidL: 0.75, lidR: 0.75 - 1.05 * peek }); f.mv('browR', 0, 0.045 * peek, 0); f.rot('browR', 0, 0, 0.15 * peek); f.rot('armL', 0, 0, 0.1 * sin(T * 2.2 - 0.7)); f.rot('armR', 0, 0, -0.1 * sin(T * 2.2 - 0.7)); f.rot('mouth', 0, 0, 0.08 * peek);
  },
};
