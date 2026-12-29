// The hero: whoever the player makes. One skeleton, skinned smooth parts, a face drawn on canvas, and a whip of real rope physics.
// Inside, the model faces +z (the right hand is at -x); `rig` turns it round so that the hero faces -z.
// hero/: geo (bones, tools), look (look -> shape and colours), head (hair, hats, glasses), face (canvas), body (body, outfits, skirt), live (buffers).
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/jsm/utils/BufferGeometryUtils.js';
import { toon, glow, ink, mesh, canvasTex, PAL, FONT_BIG, clamp, lerp, damp, ease } from './shared/look.js';
import { BASE, cleanLook } from './shared/player.js';
import { sin, cos, exp, abs, max, min, PI, TAU, hypot, sign, V, sstep, col, HC, BONES, NB, BI, BP, grid, cat, blob, tube, skin, atRes } from './hero/geo.js';
import { shapeOf, warpOf, paletteOf } from './hero/look.js';
import { headOf, hairOf, gearOf } from './hero/head.js';
import { FACES, NF, paintBase, drawFace } from './hero/face.js';
import { buildBody, buildCloth, outfitTex, createSkirt, ARM_OUT } from './hero/body.js';
import { liveGeometry, paintHair } from './hero/live.js';

// ------------------------------------------------------------------ dough stuck on the hero
function buildDough() {
  const spots = [['chest', -.07, .95, -.1, .055], ['head', .13, 1.6, -.09, .06], ['thighL', .15, .5, -.09, .05], ['armL', .2, .95, -.03, .04], ['chest', .1, .87, .1, .045], ['hips', -.11, .7, -.11, .045], ['head', -.2, 1.52, .06, .045], ['shinR', -.1, .24, -.05, .038], ['chest', .06, 1.03, -.09, .045], ['thighR', -.17, .45, .05, .042]];
  const o = V(); return spots.map(([b, x, y, z, r], k) => { const c = V(x, y, z), ax = b === 'head' ? HC : V(b === 'chest' || b === 'hips' ? 0 : BP[b].x, y, 0), n = c.clone().sub(ax).normalize(); const g = blob(c, V(r, r, r), 14, 10, (p) => { o.copy(p).sub(c); const h = o.dot(n); o.addScaledVector(n, -h * .2); const a = Math.atan2(o.y, o.x + o.z); o.multiplyScalar(1 + .16 * sin(a * 3 + k)); if (o.y < 0) o.y *= 1 + 1.1 * max(0, cos(a * 5 + k)) ; p.copy(c).add(o); }); g.computeVertexNormals(); return skin(g, b, PAL.dough); });
}

// ------------------------------------------------------------------ power-up props
const paint = (g, c) => { const n = g.attributes.position.count, k = col(c), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const popGeo = () => mergeGeometries([[0, 0, 0, .06, 0xfff6dc], [.045, .02, .01, .045, 0xfffaf0], [-.035, .035, .01, .042, 0xfff1c4], [0, -.03, .04, .042, 0xfffaf0], [.005, .04, -.035, .04, 0xffe9a8]].map(([x, y, z, r, c]) => paint(new THREE.SphereGeometry(r, 9, 7).translate(x, y, z), c)));
function buildRocket() { // nose towards +z (model front); popcorn blows out of the open end
  const box = grid(160, 12, (u, v, p) => { const a = TAU * u, k = lerp(.2, .15, v), e = .5, s = sin(a), c = cos(a); p.set(sign(s) * abs(s) ** e * k, sign(c) * abs(c) ** e * k, lerp(-.42, .3, v)); }), P = [];
  const C = new Float32Array(box.attributes.position.count * 3), R = col(0xe8303a), W = col(0xfff6ea), Y = col(PAL.gold); for (let j = 0; j <= 12; j++) for (let i = 0; i <= 160; i++) { const q = j === 0 || j === 12 ? Y : (Math.floor(i / 160 * 16 + .01) % 2 ? R : W); C.set([q.r, q.g, q.b], (j * 161 + i) * 3); } box.setAttribute('color', new THREE.BufferAttribute(C, 3)); box.deleteAttribute('uv'); P.push(box);
  const plain = (g, c) => { g.deleteAttribute('uv'); P.push(paint(g, c)); };
  plain(grid(28, 12, (u, v, p) => { const a = TAU * u, r = .17 * (1 - v * v) ** .6; p.set(sin(a) * r, cos(a) * r, .29 + v * .34); }), 0xe8303a); plain(new THREE.SphereGeometry(.035, 12, 9).translate(0, 0, .63), PAL.gold); plain(new THREE.TorusGeometry(.17, .022, 8, 28).translate(0, 0, .3), PAL.gold);
  for (const a of [0, 1, 2]) plain(blob(V(0, .25, -.33), V(.018, .13, .12), 10, 8, (p) => { p.z -= (p.y - .2) * .5; }).rotateZ(PI / 3 + a * TAU / 3 + PI / 3), PAL.gold);
  plain(blob(V(0, 0, -.39), V(.185, .185, .05), 20, 10), 0xffedbd);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? .05 + (i % 3) * .035 : 0, g = popGeo().scale(1.15, 1.15, 1.15).rotateZ(i).translate(cos(a) * r, sin(a) * r, -.41 - .02 * (i % 2)); g.deleteAttribute('uv'); P.push(g); }
  return mergeGeometries(P);
}
function buildFlame() { // two cones, bright near the box and fading out
  return mergeGeometries([[.15, .75, 0xff7a1a, 1], [.09, .5, 0xffe08a, 1.5]].map(([R0, L, h, k]) => { const g = grid(16, 10, (u, v, p) => { const a = TAU * u, r = R0 * sin(PI * (.32 + .68 * v)) ** .8; p.set(sin(a) * r, cos(a) * r, -.4 - v * L); }), b = col(h), C = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < C.length / 3; i++) { const f = (1 - Math.floor(i / 17) / 10) ** 1.3 * k; C.set([b.r * f, b.g * f, b.b * f], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g; }));
}
function buildMagnet() { // horseshoe magnet dripping with tahini
  const P = [], arc = tube(Array.from({ length: 11 }, (_, i) => { const a = PI * i / 10; return V(cos(a) * .075, sin(a) * .075, 0); }), () => .029, 24, 12), leg = (s, y0, y1, c) => P.push(paint(tube([[s * .075, y0, 0], [s * .075, (y0 + y1) / 2, 0], [s * .075, y1, 0]], (t) => (t > .999 || t < .001 ? .0001 : .029), 12, 12), c));
  P.push(paint(arc, 0xe8303a)); leg(1, .003, -.045, 0xe8303a); leg(-1, .003, -.045, 0xe8303a); leg(1, -.04, -.085, 0xf4f1ea); leg(-1, -.04, -.085, 0xf4f1ea);
  P.push(paint(blob(V(0, .082, 0), V(.075, .034, .042), 18, 12, (p) => { if (p.y < .08) p.y -= .045 * max(0, sin(p.x * 80 + 1)); }), 0xf0d9a4)); return mergeGeometries(P);
}

function buildChoco() { // one square of a bar: soft edges, a raised middle
  const slab = (a, h, y, c) => { const g = grid(28, 12, (u, v, p) => { const t = TAU * u, b = PI * v, s = sin(b), e = (q, n) => sign(q) * abs(q) ** n; p.set(e(sin(t), .35) * e(s, .35) * a, y + e(cos(b), .5) * h, e(cos(t), .35) * e(s, .35) * a); }); g.deleteAttribute('uv'); return paint(g, c); };
  return mergeGeometries([slab(.07, .024, .008, 0x8f4f26), slab(.046, .014, .031, 0xb56d38), slab(.075, .007, -.012, 0xffc23c)]);
}

// ------------------------------------------------------------------ whip (long beans)
const NBEAN = 7, NODE = 13, ROW = 36, SIDE = 6;
const ROWT = Array.from({ length: ROW + 1 }, (_, r) => (r <= 10 ? [0, .004, .011, .0125, .0145, .018, .023, .03, .041, .056, .075][r] : r >= ROW - 3 ? [.965, .985, .996, 1][r - ROW + 3] : lerp(.075, .965, (r - 10) / (ROW - 13))));
const beanRad = (t) => (t < .0115 ? .3 + .1 * (1 - t / .0115) : t < .03 ? .36 + .5 * Math.sqrt(1 - (1 - (t - .0115) / .0185) ** 2) : .86 + .14 * sstep(.03, .075, t)) * (t > .94 ? Math.sqrt(max(.01, 1 - ((t - .94) / .06) ** 2)) : 1);
function createBeans() {
  const n = NBEAN * (ROW + 1) * SIDE, P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), idx = [], geo = new THREE.BufferGeometry(), k = col(0);
  for (let b = 0, o = 0; b < NBEAN; b++) for (let r = 0; r <= ROW; r++) for (let s = 0; s < SIDE; s++, o++) { const t = ROWT[r]; k.set([0x6cc644, 0x7fd552, 0x58b13c, 0x8add5e, 0x62bd40, 0x78cc4a, 0x4fa638][b]); k.offsetHSL(0, 0, -.05 * cos(t * 95 + b)); if (t < .0118) k.set(0x9a8a45); if (t > .975) k.lerp(col(0xe4e6a0), .6); C.set([k.r, k.g, k.b], o * 3); if (r < ROW) { const q = b * (ROW + 1) * SIDE + r * SIDE, s2 = (s + 1) % SIDE; idx.push(q + s, q + s2, q + s + SIDE, q + s2, q + s2 + SIDE, q + s + SIDE); } }
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); geo.setIndex(idx);
  const mat = toon(0xffffff, { own: true, vertexColors: true, rim: .3, rimColor: 0xe8ffb0 }), m = mesh(geo, mat); m.frustumCulled = false; ink(m, .0065, 0x173a1c).children.at(-1).frustumCulled = false;
  const p = new Float32Array(NBEAN * NODE * 3), q = new Float32Array(NBEAN * NODE * 3), LEN = [1.2, 1.08, 1.26, .98, 1.14, .9, 1.04], O = [0, 1, 2, 3, 4, 5, 6].map((i) => (i ? [cos(i * 1.047) * .0165, sin(i * 1.047) * .0165] : [0, 0]));
  const a = V(), c = V(), T = V(), U = V(), W = V(), D = V(), S = V(), tip = V(); let live = false;
  return { mesh: m, mat, tip, long: 1, thick: 1,
    /** hand = matrix of the hand in hero space, grip = point in it. shift = how far the hero moved. whip = null or {w, at(s, len, out)} */
    step(dt, time, hand, shift, wind, whip) {
      const L = this.long, sub = 3, h = dt / sub;
      for (let b = 0; b < NBEAN; b++) { const o = b * NODE * 3, seg = LEN[b] * L / (NODE - 2);
        a.set(GRIP.x + O[b][0] * 2.1 - .004, GRIP.y + O[b][1] * 1.7, GRIP.z + .13 + .02 * sin(b * 4)).applyMatrix4(hand); c.set(GRIP.x + O[b][0], GRIP.y + O[b][1], GRIP.z - .05).applyMatrix4(hand);
        if (!live) for (let i = 0; i < NODE; i++) { p[o + i * 3] = q[o + i * 3] = c.x + .01 * b; p[o + i * 3 + 1] = q[o + i * 3 + 1] = c.y - i * seg; p[o + i * 3 + 2] = q[o + i * 3 + 2] = c.z; }
        else for (let i = 0; i < NODE; i++) { p[o + i * 3] -= shift.x; q[o + i * 3] -= shift.x; p[o + i * 3 + 1] -= shift.y; q[o + i * 3 + 1] -= shift.y; p[o + i * 3 + 2] -= shift.z; q[o + i * 3 + 2] -= shift.z; }
        D.copy(c).sub(a).normalize(); const w0 = V0; if (live) w0.set(p[o + 3], p[o + 4], p[o + 5]); else w0.copy(c); S.copy(a);
        for (let z = 1; z <= sub; z++) { const f = z / sub, ax = lerp(w0.x, c.x, f), ay = lerp(w0.y, c.y, f), az = lerp(w0.z, c.z, f); p[o] = a.x; p[o + 1] = a.y; p[o + 2] = a.z; p[o + 3] = ax; p[o + 4] = ay; p[o + 5] = az;
          const drag = exp(-(2.2 + wind * .55) * h), wv = 1 + .2 * sin(time * 9 + b * 1.7);
          for (let i = 2; i < NODE; i++) { const j = o + i * 3, t = i / (NODE - 1); let vx = (p[j] - q[j]) * drag, vy = (p[j + 1] - q[j + 1]) * drag, vz = (p[j + 2] - q[j + 2]) * drag; const mx = .35 * h; vx = clamp(vx, -mx * 60, mx * 60); vy = clamp(vy, -mx * 60, mx * 60); vz = clamp(vz, -mx * 60, mx * 60);
            q[j] = p[j]; q[j + 1] = p[j + 1]; q[j + 2] = p[j + 2]; p[j] += vx + h * h * ((b - 3) * (.35 + wind * .12) + wind * .32 * sin(time * 9 - t * 5 + b * .5)); p[j + 1] += vy + h * h * (-15 + wind * .4 * sin(time * 11 - t * 6 + b * .7)); p[j + 2] += vz + h * h * wind * 3 * wv + h * h * sin(b * 2.4) * .8; }
          for (let it = 0; it < 10; it++) { // keep lengths, resist sharp kinks, start in the direction of the grip
            for (let i = 1; i < NODE - 1; i++) { const u = o + i * 3, v = u + 3; let x = p[v] - p[u], y = p[v + 1] - p[u + 1], zz = p[v + 2] - p[u + 2]; const l = Math.sqrt(x * x + y * y + zz * zz) || 1e-5, e = (l - seg) / l, k1 = i === 1 ? 0 : .5, k2 = 1 - k1; x *= e; y *= e; zz *= e; p[u] += x * k1; p[u + 1] += y * k1; p[u + 2] += zz * k1; p[v] -= x * k2; p[v + 1] -= y * k2; p[v + 2] -= zz * k2; }
            for (let i = 1; i < NODE - 2; i++) { const u = o + i * 3, v = u + 6; let x = p[v] - p[u], y = p[v + 1] - p[u + 1], zz = p[v + 2] - p[u + 2]; const l = Math.sqrt(x * x + y * y + zz * zz) || 1e-5, want = seg * 1.92; if (l < want) { const e = (l - want) / l * .3, k1 = i === 1 ? 0 : 1; x *= e; y *= e; zz *= e; p[u] += x * k1; p[u + 1] += y * k1; p[u + 2] += zz * k1; p[v] -= x; p[v + 1] -= y; p[v + 2] -= zz; } }
          }
          for (let i = 2; i < NODE; i++) { const j = o + i * 3; if (p[j + 1] < .02) { p[j + 1] = .02; q[j] = lerp(q[j], p[j], .3); q[j + 2] = lerp(q[j + 2], p[j + 2], .3); } if (p[j + 1] < 1.1 && !whip) { const r = hypot(p[j], p[j + 2]); if (r < .24) { const e = .24 / (r || 1e-4); p[j] = lerp(p[j], p[j] * e + 1e-4, .5); p[j + 2] = lerp(p[j + 2], p[j + 2] * e, .5); } } }
        }
        if (whip && whip.w > 0) for (let i = 2; i < NODE; i++) { const j = o + i * 3, t = (i - 1) / (NODE - 2); whip.at(t, LEN[b] * L, b, c, W); const x = lerp(p[j], W.x, whip.w), y = lerp(p[j + 1], W.y, whip.w), zz = lerp(p[j + 2], W.z, whip.w); q[j] = lerp(x, p[j], .3); q[j + 1] = lerp(y, p[j + 1], .3); q[j + 2] = lerp(zz, p[j + 2], .3); p[j] = x; p[j + 1] = y; p[j + 2] = zz; }
      }
      live = true; tip.set(p[(2 * NODE + NODE - 1) * 3], p[(2 * NODE + NODE - 1) * 3 + 1], p[(2 * NODE + NODE - 1) * 3 + 2]); this.skin(L);
    },
    skin(L) {
      const thick = .0128 * this.thick, g = (o, i, k) => p[o + clamp(i, 0, NODE - 1) * 3 + k];
      for (let b = 0, w = 0; b < NBEAN; b++) { const o = b * NODE * 3; U.set(.3, .1, 1);
        const at = (t, out) => { const f = t * (NODE - 1), i = min(NODE - 2, Math.floor(f)), r = f - i; out.set(cat(g(o, i - 1, 0), g(o, i, 0), g(o, i + 1, 0), g(o, i + 2, 0), r), cat(g(o, i - 1, 1), g(o, i, 1), g(o, i + 1, 1), g(o, i + 2, 1), r), cat(g(o, i - 1, 2), g(o, i, 2), g(o, i + 1, 2), g(o, i + 2, 2), r)); const e = sstep(.78, 1, t) * .045 * (b % 2 ? 1 : -1); out.x += e * sin(t * 8 + b); out.z += e * cos(t * 8 + b); return out; };
        for (let r = 0; r <= ROW; r++) { const t = ROWT[r]; at(max(0, t - .012), a); at(min(1, t + .012), c); T.copy(c).sub(a).normalize(); at(t, a); U.addScaledVector(T, -U.dot(T)).normalize(); W.crossVectors(T, U);
          const rad = thick * (1 + .13 * sin(t * 95 + b)) * beanRad(t) * (.8 + .2 * sin(PI * t));
          for (let s = 0; s < SIDE; s++, w += 3) { const x = COS[s], y = SIN[s], nx = U.x * x + W.x * y, ny = U.y * x + W.y * y, nz = U.z * x + W.z * y; P[w] = a.x + nx * rad; P[w + 1] = a.y + ny * rad; P[w + 2] = a.z + nz * rad; N[w] = nx; N[w + 1] = ny; N[w + 2] = nz; } } }
      geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
    }, reset() { live = false; } };
}
const COS = Array.from({ length: SIDE }, (_, i) => cos(TAU * i / SIDE)), SIN = Array.from({ length: SIDE }, (_, i) => sin(TAU * i / SIDE)), V0 = V();
const GRIP = V(.03, .548 - .605, 0); // in the right hand bone

// ------------------------------------------------------------------ poses
// A pose = one quaternion per bone, then hips offset xyz, then how much the feet are held on the ground.
const NP = NB * 4 + 4, _e = new THREE.Euler(0, 0, 0, 'YXZ'), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
const R = (P, b, x = 0, y = 0, z = 0) => { _e.set(x, y, z, 'YXZ'); _q.setFromEuler(_e); _q.toArray(P, BI[b] * 4); };
const rest = (P) => { P.fill(0); for (let i = 0; i < NB; i++) P[i * 4 + 3] = 1; P[NP - 1] = 1; };
const off = (P, x, y, z, ground = 1) => { P[NP - 4] = x; P[NP - 3] = y; P[NP - 2] = z; P[NP - 1] = ground; };
const mix = (A, B, w, out) => { for (let i = 0; i < NB * 4; i += 4) { _q.fromArray(A, i); _q2.fromArray(B, i); _q.slerp(_q2, w).toArray(out, i); } for (let i = NB * 4; i < NP; i++) out[i] = lerp(A[i], B[i], w); };
/** Mix only some bones of B into A. */
const mixB = (A, B, w, bones) => { for (const b of bones) { const i = BI[b] * 4; _q.fromArray(A, i); _q2.fromArray(B, i); _q.slerp(_q2, w).toArray(A, i); } };
const add = (P, b, x, y, z) => { const i = BI[b] * 4; _e.set(x, y, z, 'YXZ'); _q.setFromEuler(_e); _q2.fromArray(P, i).multiply(_q).toArray(P, i); };

function legRun(P, S, p, A, kick = 1.75) { const f = sin(p), sw = max(0, cos(p + .55)); R(P, 'thigh' + S, -(A * f + .26), 0, (S === 'R' ? -1 : 1) * .03); R(P, 'shin' + S, .22 + kick * sw ** 1.25 + .22 * max(0, -cos(p - .2))); R(P, 'foot' + S, .75 * max(0, -sin(p + .35)) ** 2 - .28 * max(0, sin(p - .6))); }
const POSES = {
  run(P, c) { const p = c.ph, k = c.k, s = sin(p), s2 = sin(2 * p), up = abs(cos(p - .55));
    const g = c.go; legRun(P, 'R', p, .84 + .16 * k + .14 * g, c.kick); legRun(P, 'L', p + PI, .84 + .16 * k + .14 * g, c.kick); const w = c.sway; off(P, (.022 + .02 * g) * cos(p) * w, (.085 + .05 * g) * (1 - up ** 1.4), 0, 1);
    R(P, 'hips', .1 + .05 * k, .26 * s * w, .1 * cos(p) * w); R(P, 'spine', .07, -.22 * s * w, -.09 * cos(p) * w); R(P, 'chest', .05 + .04 * s2, -.36 * s, -.06 * cos(p) * w); R(P, 'neck', -.1, .16 * s, .02 * cos(p)); R(P, 'head', -.1 - .06 * s2, .15 * s, (.05 + .12 * g) * cos(p));
    R(P, 'clavL', 0, 0, .06 + .12 * g); R(P, 'armL', .22 - (.95 + .2 * g) * s, -.06, .3 + .35 * g); R(P, 'foreL', -1.45 - .35 * s, .32, 0); R(P, 'handL', -.1, 0, .1);
    R(P, 'clavR', 0, 0, -.16); R(P, 'armR', -.22 + .55 * s, -.25, -.72); R(P, 'foreR', -1.85 + .22 * s, -.35, 0); R(P, 'handR', .32 + .2 * s, 0, 0); R(P, 'thumbR', 0, .6, 0); },
  boss(P, c) { POSES.run(P, c); R(P, 'neck', -.24, .16 * sin(c.ph), 0); R(P, 'head', -.32, .15 * sin(c.ph), 0); R(P, 'armR', -.75 + .4 * sin(c.ph), -.5, -.72); },
  jump(P, c) { const t = c.st, l = ease.out(clamp(t / .16, 0, 1)), h = sin(min(t, 1) * 5) * .1; off(P, 0, .02, 0, 0);
    R(P, 'hips', .04, .18 * l, -.05); R(P, 'spine', -.06, -.1, 0); R(P, 'chest', -.16 * l, -.16 * l, .06); R(P, 'neck', -.05, 0, 0); R(P, 'head', -.12 * l, .02, .1);
    R(P, 'thighR', -.95 * l + h, -.3, -.5 * l); R(P, 'shinR', 1.45 * l, 0, 0); R(P, 'footR', .6); R(P, 'thighL', .3 * l - h, 0, .5 * l); R(P, 'shinL', 1.15 * l + h, 0, 0); R(P, 'footL', .75);
    R(P, 'clavR', 0, 0, -.4); R(P, 'armR', -.35 - h, -.25, -2.3 * l); R(P, 'foreR', -.35, 1.2, 0); R(P, 'handR', .3, 0, 0); R(P, 'clavL', 0, 0, .4); R(P, 'armL', -.3 - h, .25, 2.15 * l); R(P, 'foreL', -.35, -1.2, 0); R(P, 'handL', 0, 0, .3); },
  roll(P) { off(P, 0, 0, 0, 0); R(P, 'hips', .1); R(P, 'spine', .62); R(P, 'chest', .68); R(P, 'neck', .5); R(P, 'head', .5);
    for (const [S, m] of [['R', -1], ['L', 1]]) { R(P, 'thigh' + S, -2.05, m * .12, 0); R(P, 'shin' + S, 2.25); R(P, 'foot' + S, .5); R(P, 'arm' + S, -.95, m * .25, m * .2); R(P, 'fore' + S, -1.0, -m * .55, 0); R(P, 'hand' + S, -.2); } },
  fly(P, c) { const w = c.t * 7, b = sin(w) * .06; off(P, 0, .125 + .02 * sin(w * .7), -.02, 0); R(P, 'hips', .22 + b); R(P, 'spine', .06 - b); R(P, 'chest', .02 - b, .1, 0); R(P, 'neck', -.1); R(P, 'head', -.18 + b, 0, .06 * sin(w * .5));
    for (const [S, m] of [['R', -1], ['L', 1]]) { R(P, 'thigh' + S, -.95 - b, m * .72, 0); R(P, 'shin' + S, 1.75 + b * 2, 0, 0); R(P, 'foot' + S, .5); }
    R(P, 'clavL', 0, 0, .05); R(P, 'armL', -.62, -.1, .06); R(P, 'foreL', -.55, -.3, 0); R(P, 'handL', -.3);
    const l = c.t * 8; R(P, 'clavR', 0, 0, -.4); R(P, 'armR', -.35 + .2 * sin(l), -.2, -2.25 + .16 * cos(l)); R(P, 'foreR', -.45 + .25 * cos(l), 1.2, 0); R(P, 'handR', .3 * sin(l), 0, .3 * cos(l)); },
  idle(P, c) { const t = c.t, b = sin(t * 2.1), sw = sin(t * 1.05), w = c.sway; off(P, .022 + .006 * sw, 0, 0, 1); // weight on the left leg, beans held up with pride
    R(P, 'hips', 0, .1, (.055 + .012 * sw) * w); R(P, 'spine', -.02 + .012 * b, -.03, -.05 * w); R(P, 'chest', -.05 - .018 * b, -.08, -.03 - .015 * sw); R(P, 'neck', .02, 0, .03); R(P, 'head', .015 + .02 * b, .04 + .04 * sin(t * .7), .1 + .02 * sw);
    R(P, 'thighL', -.02, -.1, -.03 - .012 * sw); R(P, 'shinL', .04); R(P, 'footL', -.02, .22, -.03); R(P, 'thighR', -.13, -.3, -.13); R(P, 'shinR', .24); R(P, 'footR', -.11, -.15, .07);
    const up = .05 * max(0, sin(t * 1.05 + .5)) ** 3; R(P, 'clavR', 0, 0, -.3 - .03 * b); R(P, 'armR', -1.62 - up, -1.02, 0); R(P, 'foreR', -.98 - up, 0, 0); R(P, 'handR', 1.0 + up, .1, 0); R(P, 'thumbR', 0, 0, 0);
    R(P, 'clavL', 0, 0, .1 + .03 * b); R(P, 'armL', .42, 0, .72 + .015 * b); R(P, 'foreL', -1.5, -1.15, 0); R(P, 'handL', -.1, .5, .35); },
  dance(P, c) { const bt = c.t * TAU * 1.05, s = sin(bt), h = sin(bt * .5), hop = abs(sin(bt)), side = c.t * 1.05 % 8 < 4 ? 1 : -1; // hips swing, arms wave, beans go round
    off(P, .06 * s, .06 * (1 - hop) * 0 + .035 * hop, 0, 1); const w = c.sway; R(P, 'hips', .06, .3 * h * w, .2 * s * w); R(P, 'spine', 0, -.2 * h * w, -.18 * s * w); R(P, 'chest', -.05, -.3 * h, -.16 * s); R(P, 'neck', 0, .1 * h, .08 * s); R(P, 'head', -.04 + .1 * cos(bt * 2), .1 * h, .2 * s);
    const kR = max(0, s), kL = max(0, -s); R(P, 'thighR', -.25 - .95 * kR, -.3, -.14 - .16 * s); R(P, 'shinR', .4 + 1.15 * kR); R(P, 'footR', -.12 + .5 * kR, 0, .08); R(P, 'thighL', -.25 - .95 * kL, .3, .14 - .16 * s); R(P, 'shinL', .4 + 1.15 * kL); R(P, 'footL', -.12 + .5 * kL, 0, -.08);
    const r = bt * 2; R(P, 'clavR', 0, 0, -.35); R(P, 'armR', -.35, -.2, -2.1 + .3 * s); R(P, 'foreR', -.75 + .35 * sin(r), 1.2 + .3 * cos(r), 0); R(P, 'handR', .4 * cos(r), 0, .4 * sin(r));
    R(P, 'clavL', 0, 0, .25); if (side > 0) { R(P, 'armL', -.35, .2, 1.95 + .45 * s); R(P, 'foreL', -.75 + .35 * s, -1.2, 0); R(P, 'handL', 0, 0, .5 * s); } else { R(P, 'armL', .42, 0, .8); R(P, 'foreL', -1.5, -1.15, 0); R(P, 'handL', -.1, .5, .35); } },
  sad(P, c) { const b = sin(c.t * 1.5), k = max(0, sin(c.t * 1.2)) ** 6; off(P, 0, 0, 0, 1); R(P, 'hips', .1); R(P, 'spine', .15 + .03 * b); R(P, 'chest', .17 + .04 * b); R(P, 'neck', .04); R(P, 'head', .02 - .03 * b, .12 * sin(c.t * .6), .1);
    R(P, 'thighR', -.2, .12, 0); R(P, 'shinR', .3); R(P, 'footR', -.2); R(P, 'thighL', -.16 - .3 * k, -.12, 0); R(P, 'shinL', .24 + .15 * k); R(P, 'footL', -.18 + .1 * k);
    R(P, 'clavR', 0, .15, .1); R(P, 'armR', -.38, 0, -.14); R(P, 'foreR', -.22); R(P, 'handR', -.1); R(P, 'clavL', 0, -.15, -.1); R(P, 'armL', -.38 + .04 * b, 0, .14); R(P, 'foreL', -.2); },
};
const ARM_R = ['clavR', 'armR', 'foreR', 'handR', 'thumbR'], BLEND = { run: .16, boss: .25, jump: .09, roll: .08, fly: .25, idle: .35, dance: .3, sad: .45 }, STATE_FACE = { run: 'smile', boss: 'focus', jump: 'laugh', roll: 'focus', fly: 'laugh', idle: 'smile', dance: 'laugh', sad: 'sad' };

const OUTFIT_IDS = ['beans', 'tiger', 'sail', 'overalls', 'corn'], skirted = (id, male) => id === 'corn' || (id === 'sail' && !male), HIS = { tiger: 1, sail: 1 }; // HIS: outfits with a print of their own for the male cut
let shared; // geometry and fixed materials, made once
function parts() {
  if (shared) return shared; const dough = buildDough(), bodies = {}, texs = {}, tex = (id, m) => { const k = m && HIS[id] ? id + 'M' : id; return (texs[k] ??= outfitTex(id, m)); }, low = (f) => [atRes(.72, () => mergeGeometries(f().ink)), atRes(.32, () => mergeGeometries(f().ink))], outfits = {};
  return (shared = { outfit: (id, m) => (outfits[id + m] ??= { cloth: buildCloth(id, m).geo, low: low(() => buildCloth(id, m)), tex: tex(id, m) }), body: (m) => (bodies[m] ??= { geo: buildBody(m).geo, low: low(() => buildBody(m)) }), dough: mergeGeometries(dough), doughN: dough[0].index.count, nDough: dough.length, haloTex: canvasTex(256, 256, (c) => { const q = c.createRadialGradient(128, 128, 0, 128, 128, 128); q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(.35, 'rgba(255,255,255,.5)'); q.addColorStop(.7, 'rgba(255,255,255,.12)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, 256, 256); }), rocket: buildRocket(), magnet: buildMagnet(), choco: buildChoco(), pop: popGeo(), flame: buildFlame() });
}
/** The shared outline material of a given width, borrowed from ink(). */
const inkMaterial = (w, c) => ink(new THREE.Mesh(new THREE.BufferGeometry()), w, c).children[0].material;

const BUN_BALL = ['bun', 0, .08, -.05, .125], BALL = [['head', 0, .25, .012, .275], BUN_BALL, ['chest', 0, .06, -.03, .13], ['hips', 0, -.03, -.02, .14], ['footR', 0, 0, 0, .06], ['footR', 0, -.03, .11, .025], ['shinR', 0, 0, 0, .06], ['handR', 0, -.04, 0, .05]];
const TIE = col(PAL.chair), TIE_M = col(0x2f4178), INK = col(PAL.ink), GOLD = col(0xffb52e).multiplyScalar(1.7);

export function createHero() {
  const G = parts(); G.body(true); /* ready before anybody asks */ const group = new THREE.Group(), lean = new THREE.Group(), rig = new THREE.Group(), tumble = new THREE.Group(), model = new THREE.Group(); group.name = 'hero'; rig.rotation.y = PI;
  group.add(lean); lean.add(rig); rig.add(tumble); tumble.add(model);
  const B = {}, list = BONES.map(([n, p, x, y, z]) => { const b = (B[n] = new THREE.Bone()); b.name = n; b.rotation.order = 'YXZ'; b.position.set(x, y, z); if (p) { b.position.sub(BP[p]); B[p].add(b); } else model.add(b); return b; });
  group.updateMatrixWorld(true); const skel = new THREE.Skeleton(list);
  const skinned = (g, m, sh = true) => { const s = new THREE.SkinnedMesh(g, m); s.castShadow = false; s.receiveShadow = sh; s.frustumCulled = false; model.add(s); s.updateMatrixWorld(true); s.bind(skel); return s; };

  // --- face canvas
  const fc = document.createElement('canvas'); fc.width = fc.height = 1024; const fx = fc.getContext('2d'), ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace; ft.anisotropy = 8;
  const face = { cur: Float32Array.from(FACES.smile), to: Float32Array.from(FACES.smile), name: 'smile', over: null, overT: 0, blink: 0, next: 1.6, blinkT: -1, look: V(), lookTo: V(), lookNext: 1, dirty: true, drawn: new Float32Array(NF + 1) };
  const base = document.createElement('canvas'); base.width = base.height = 1024; let look = { ...BASE }, male = false, S = shapeOf(look), C = paletteOf(look), outfit = 'beans', ballR = .275;
  /** the soft light on the edges depends on the skin and the hair, so each material keeps its own */
  const lit = (m) => { const f = m.onBeforeCompile, k = new THREE.Vector4(); let u = null; m.onBeforeCompile = (s) => { f(s); if (!u) k.copy(s.uniforms.uRim.value); u = s.uniforms.uRim; u.value.copy(k).setW(k.w * m.userData.rim); }; m.userData.rim = 1; m.userData.setRim = (v) => { m.userData.rim = v; if (u) u.value.w = k.w * v; }; return m; };
  const skinU = { value: col(look.skin) }, headMat = lit(toon(0xffffff, { map: ft, rim: .3, rimColor: 0xffd9b8 })), rimC = headMat.onBeforeCompile; headMat.customProgramCacheKey = () => 'rimface';
  headMat.onBeforeCompile = (s) => { rimC(s); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float wh = smoothstep(0.62, 0.86, diffuseColor.b); outgoingLight = mix(outgoingLight, max(outgoingLight, diffuseColor.rgb * 0.93), wh);\n#include <opaque_fragment>'); }; // eyes and teeth stay bright in shade
  const bodyMat = lit(toon(0xffffff, { own: true, vertexColors: true, rim: .38, rimColor: 0xffe0c4 })), hairMat = lit(toon(0xffffff, { own: true, vertexColors: true, rim: .4, rimColor: 0x9a6a70 })), gearMat = toon(0xffffff, { own: true, vertexColors: true, rim: .38, rimColor: 0xffe0c4 });
  const clothMat = toon(0xffffff, { own: true, map: G.outfit(outfit, male).tex, rim: .24, rimColor: 0xf6e6dc }), clothC = clothMat.onBeforeCompile; clothMat.customProgramCacheKey = () => 'rimcloth';
  clothMat.onBeforeCompile = (s) => { clothC(s); s.uniforms.uSkin = skinU; s.fragmentShader = 'uniform vec3 uSkin;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb += uSkin * (1.0 - diffuseColor.a); diffuseColor.a = 1.0;'); }; // holes in the cloth show the skin
  const FULL = ['position', 'normal', 'uv', 'skinIndex', 'skinWeight'], TINT = ['position', 'normal', 'color', 'skinIndex', 'skinWeight'], gHead = liveGeometry(FULL), gHair = liveGeometry(TINT), gGear = liveGeometry(TINT), gInk = liveGeometry(['position', 'normal', 'skinIndex', 'skinWeight']), gShade = liveGeometry(['position', 'skinIndex', 'skinWeight']);
  const headM = skinned(gHead.geo, headMat), bodyM = skinned(G.body(male).geo, bodyMat), hairM = skinned(gHair.geo, hairMat), gearM = skinned(gGear.geo, gearMat), clothM = skinned(G.outfit(outfit, male).cloth, clothMat);
  const outline = new THREE.MeshBasicMaterial({ side: THREE.BackSide }), im = inkMaterial(.0105, PAL.ink); outline.onBeforeCompile = im.onBeforeCompile; outline.customProgramCacheKey = im.customProgramCacheKey; outline.color.copy(INK); skinned(gInk.geo, outline, false); // own copy: it turns gold in the chocolate rush
  const sh = skinned(gShade.geo, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), false); sh.castShadow = true; sh.onBeforeShadow = () => sh.geometry.setDrawRange(0, sh.geometry.userData.n); sh.onBeforeRender = () => sh.geometry.setDrawRange(0, 0); // coarse body, drawn for the shadow only
  const gild = [headMat, bodyMat, hairMat, gearMat, clothMat];
  /** Put the parts of this look into the live buffers. what: all, or only the outline and the shadow */
  function rebuild(all = true) {
    const warp = warpOf(S), head = headOf(S), hair = hairOf(look, male), gear = gearOf(look, male), o = G.outfit(outfit, male), low = G.body(male).low, W = (g) => ({ g, warp });
    if (all) { gHead.fill([W(head[0])]); gHair.fill([{ g: hair?.[0], warp, paint: paintHair(C, male ? TIE_M : TIE) }]); hairM.visible = !!hair; gGear.fill(gear[0].map(W)); gearM.visible = gear[0].length > 0; }
    for (const [i, L] of [[1, gInk], [2, gShade]]) L.fill([{ g: low[i - 1] }, { g: o.low[i - 1] }, W(head[i]), W(hair?.[i]), ...gear[i].map(W)]);
    const k = 1 + S.wide; for (const [n, m] of [['hoopR', -1], ['hoopL', 1]]) B[n].position.x = m * .216 * k; 
    ballR = look.hair === 'afro' && look.hat !== 'hijab' ? (look.hat === 'none' || look.hat === 'kippah' ? .385 : .32) : look.hair === 'curly' && !male ? .32 : .275; bunOn = look.hair === 'bun' && look.hat !== 'hijab' && look.hat !== 'scarf';
  }
  function repaint() { paintBase(base, look, S, C); drawFace(fx, face.cur, 0, look, S, C, base); ft.needsUpdate = true; face.drawn.fill(9); }
  /** the colours of the materials */
  function tint() { bodyMat.color.copy(C.skinC); skinU.value.copy(C.skinC); headMat.userData.setRim(C.rim); bodyMat.userData.setRim(C.rim); hairMat.userData.setRim(C.hairRim); }
  function wear() { const o = G.outfit(outfit, male); clothM.geometry = o.cloth; clothMat.map = o.tex; skirt.reset(); c.kick = skirted(outfit, male) && outfit === 'sail' ? 1.1 : 1.75; } // under a dress the heels stay low
  let bunOn = true, todo = 0, gone = false; rebuild(); repaint(); tint();
  /** Changes made together are built once: at the next update, or at the end of this script. 1 = outline and shadow, 2 = all shapes, 4 = clothes, 8 = colours and face */
  const later = (n) => { if (!todo) queueMicrotask(flush); todo |= n; return hero; };
  function flush() { if (!todo || gone) return; const n = todo; todo = 0; if (n & 8) { S = shapeOf(look, male); C = paletteOf(look, male); } if (n & 4) wear(); if (n & 3) rebuild(!!(n & 2)); if (n & 8) { repaint(); tint(); } }
  const doughM = skinned(G.dough, toon(0xffffff, { vertexColors: true, rim: .4 }), false), doughInk = skinned(G.dough, inkMaterial(.0095, 0x6b3f1c), false); doughM.visible = doughInk.visible = false; const doughG = { v: 0, n: 0, pop: 0 };

  // --- beans
  const beans = createBeans(); group.add(beans.mesh); const whipTip = new THREE.Object3D(); group.add(whipTip);

  // --- props, made when first used
  let shield, magnet, rocket, choco, halo; const on = { mega: 0, shield: 0, magnet: 0, rocket: 0, choco: 0, blink: 0 }, k = { mega: 0, shield: 0, magnet: 0, rocket: 0, choco: 0 };
  const makeShield = () => { const g = new THREE.Group(), tex = canvasTex(2048, 160, (c, w, h) => { c.fillStyle = '#1f9d4c'; c.fillRect(0, 0, w, h); c.fillStyle = '#eafff0'; c.fillRect(0, 10, w, 7); c.fillRect(0, h - 17, w, 7); c.direction = 'rtl'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 128px ${FONT_BIG}, sans-serif`; for (let i = 0; i < 4; i++) c.fillText('ללא גלוטן ✓', w * (i + .5) / 4, h / 2 + 4); });
    const m = new THREE.MeshBasicMaterial({ map: tex, side: THREE.FrontSide }); m.color.setScalar(1); const back = new THREE.MeshBasicMaterial({ color: 0x147238, side: THREE.BackSide }), cyl = new THREE.CylinderGeometry(.74, .74, .17, 56, 1, true); g.add(new THREE.Mesh(cyl, m), new THREE.Mesh(cyl, back), new THREE.Mesh(mergeGeometries([new THREE.TorusGeometry(.74, .013, 6, 56).rotateX(PI / 2).translate(0, .085, 0), new THREE.TorusGeometry(.74, .013, 6, 56).rotateX(PI / 2).translate(0, -.085, 0)]), glow(0x7dff8a, 1.15))); return g; };
  const makeMagnet = () => { const g = new THREE.Group(), m = mesh(G.magnet, toon(0xffffff, { vertexColors: true, rim: .5 })); ink(m, .009); m.scale.setScalar(1.5); const r = new THREE.Mesh(new THREE.TorusGeometry(1, .016, 6, 48).rotateX(PI / 2), Object.assign(glow(0xffd98a, 1.5), { transparent: true, depthWrite: false })); g.add(m, r); g.userData = { m, r }; return g; };
  const makeChoco = () => { const m = new THREE.InstancedMesh(G.choco, toon(0xffffff, { vertexColors: true, rim: .7, rimColor: 0xffcf70 }), 10); m.frustumCulled = false; return m; };
  const makeRocket = () => { const g = new THREE.Group(), m = mesh(G.rocket, toon(0xffffff, { vertexColors: true, rim: .45 })); ink(m, .013); const fl = new THREE.Mesh(G.flame, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })), pops = new THREE.InstancedMesh(G.pop, toon(0xffffff, { vertexColors: true, rim: .5 }), 16); pops.frustumCulled = false; g.add(m, fl, pops); g.userData = { m, fl, pops }; return g; };

  // --- animation state
  const cur = new Float32Array(NP), from = new Float32Array(NP), tgt = new Float32Array(NP), out = new Float32Array(NP), tmp = new Float32Array(NP); [cur, from, tgt, out, tmp].forEach(rest);
  const c = { sway: 1, kick: 1.75, t: 0, st: 0, ph: 0, k: .5, go: 0 }, A = { whip: 9, hit: 9, land: 9, lane: 9, cheer: 9 }; let state = 'idle', blendT = 1, whipSide = -1, laneDir = 1, spin = 0, rollK = 0, sq = 0, sqV = 0, lz = 0, wrist = 1, first = true;
  const spring = () => ({ x: 0, y: 0, vx: 0, vy: 0 }), SP = { bun: spring(), hoopR: spring(), hoopL: spring(), wispR: spring(), wispL: spring(), wispB: spring(), locL: spring(), locR: spring(), locB: spring(), locB2: spring(), tail1: spring(), tail2: spring() }, KS = { bun: [230, 9, .42], hoopR: [150, 3.2, 1], hoopL: [140, 3.2, 1], wispR: [120, 5, .7], wispL: [105, 5, .7], wispB: [130, 5, .8], locL: [90, 8, .6, -.45, .35], locR: [90, 8, .6, -.45, .35], locB: [80, 7, .8, -.05, 1.1], locB2: [60, 5, .5, -.12, .9], tail1: [75, 5, 1, -.10, 1.5], tail2: [48, 4, .75, -.5, 1.1] }; // stiffness, damping, amount, least and most swing back
  const skirt = createSkirt(B), OUT = ['R', 'L'].flatMap((s, i) => ['arm', 'fore', 'hand', 'thumb'].filter((n) => BI[n + s] !== undefined).map((n) => ({ i: BI[n + s], x: (i ? 1 : -1) * ARM_OUT, inv: skel.boneInverses[BI[n + s]].clone() })));
  const hp = V(), hv = V(), acc = V(), pv = V(), grav = V(), gw = V(), gp = V(), gLast = V(), shift = V(), inv = new THREE.Matrix4(), hand = new THREE.Matrix4(), hq = new THREE.Quaternion(), lookQ = new THREE.Quaternion(), M = new THREE.Matrix4(), foot = [[-.097, 0, .13], [-.097, 0, -.05], [.097, 0, .13], [.097, 0, -.05]].map((a) => V(...a)), cen = V(0, .72, .1);
  const arm = { a: 0, a0: 0, w: 0, w0: 0 }, wa = new Float32Array(NODE), wr = new Float32Array(NODE), wa0 = new Float32Array(NODE), wr0 = new Float32Array(NODE);
  const whip = { w: 0, w0: 0, tau: 0, at(s, len, b, h, o) { // where each part of the bean is during the crack; the tip arrives last
    const i = Math.round(s * (NODE - 2)) + 1, a = (wa[i] = lerp(wa0[i], whipSide * -1.45, sstep(-.005, .135, whip.tau - s * .034))), r = s * len * 1.4 * (wr[i] = lerp(wr0[i], 1, sstep(0, .085, whip.tau))); o.set(h.x + sin(a) * r, lerp(h.y, .82 + (b - 3) * .035, sstep(0, .8, s)) + .09 * sin(s * 7 - whip.tau * 46) * s + .1 * sin(PI * s), h.z - cos(a) * r); if (o.y < .05) o.y = .05; } };

  const hero = { group, whipTip,
    get state() { return state; },
    set(s) { if (!POSES[s] || s === state) return hero; from.set(cur); blendT = 0; c.st = 0; if (s === 'jump') { sqV += 5.5; } if (s === 'idle' || s === 'dance') c.t = 0; if (s === 'roll') sqV -= 3; state = s; hero.face(STATE_FACE[s]); return hero; },
    act(n) { if (n === 'whip') { const again = A.whip < .4 ? 1 : 0; whipSide = -whipSide; arm.w0 = again * arm.w; whip.w0 = again * whip.w; arm.a0 = arm.w0 > .1 ? arm.a : whipSide * 1.9; for (let i = 0; i < NODE; i++) { wa0[i] = whip.w0 > .1 ? wa[i] : whipSide * (arm.w0 > .1 ? 1.45 : 2.35); wr0[i] = whip.w0 > .1 ? wr[i] : .55; } A.whip = 0; if (!on.choco) mood('smug', .4); } else if (n === 'hit') { A.hit = 0; sqV -= 6; mood('shock', .8); } else if (n === 'land') { A.land = 0; sqV -= 7.5; } else if (n === 'laneL' || n === 'laneR') { A.lane = 0; laneDir = n === 'laneL' ? 1 : -1; sqV += 1.5; } else if (n === 'cheer') { A.cheer = 0; sqV -= 4; mood('laugh', 1); } return hero; },
    get outfit() { return outfit; },
    /** 'beans' | 'tiger' | 'sail' | 'overalls' | 'corn' */
    setOutfit(id) { if (!OUTFIT_IDS.includes(id) || id === outfit) return hero; outfit = id; return later(5); },
    get body() { return male ? 'm' : 'f'; },
    /** 'f' | 'm', any time. Same bones and moves; the arms sit further out, and the hips are steadier. */
    setBody(g) {
      const m = g === 'm'; if (m === male) return hero; male = m; c.sway = m ? .4 : 1; bodyM.geometry = G.body(m).geo;
      for (const s of ['R', 'L']) B['arm' + s].position.x = BP['arm' + s].x - BP['clav' + s].x + (m ? (s === 'R' ? -1 : 1) * ARM_OUT : 0); for (const { i, x, inv } of OUT) { skel.boneInverses[i].copy(inv); if (m) skel.boneInverses[i].premultiply(M.makeTranslation(-x, 0, 0)); }
      return later(14);
    },
    get look() { return { ...look }; },
    /** Any time, any number of times. Keys: shared/player.js. */
    setLook(x) {
      const n = cleanLook(x), ch = (...a) => a.some((q) => n[q] !== look[q]), any = ch(...Object.keys(n)); if (!any) return hero;
      const form = ch('faceWidth', 'jaw', 'noseLength', 'noseWidth', 'mouthWidth', 'beard', 'hair', 'hairColor', 'wave', 'hat', 'glasses', 'glassesColor', 'ears', 'skin'); look = n; return later(form ? 10 : 8);
    },
    face(e) { if (FACES[e]) { face.name = e; if (!face.over) face.to.set(FACES[e]); } return hero; },
    setMega(v) { on.mega = v ? 1 : 0; return hero; }, setShield(v) { on.shield = v ? 1 : 0; if (v && !shield) group.add((shield = makeShield())); return hero; }, setMagnet(v) { on.magnet = v ? 1 : 0; if (v && !magnet) group.add((magnet = makeMagnet())); return hero; }, setRocket(v) { on.rocket = v ? 1 : 0; if (v && !rocket) rig.add((rocket = makeRocket())); return hero; },
    setChoco(v) { on.choco = v ? 1 : 0; if (v && !choco) { group.add((choco = makeChoco())); halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: G.haloTex, color: 0xffb43c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); group.add(halo); halo.onBeforeRender = (r, sc, cam) => { const e = halo.matrixWorld.elements; V0.set(e[12], e[13], e[14]).sub(cam.position).setLength(.7); e[12] += V0.x; e[13] += V0.y; e[14] += V0.z; }; } /* always behind the hero, from any side */ if (v) { sqV += 4; mood('delight', 1e9); } else if (face.over === 'delight') face.overT = 0; return hero; },
    setBlink(v) { on.blink = v ? 1 : 0; rig.visible = beans.mesh.visible = true; return hero; }, setDough(v) { const n = Math.round(clamp(v, 0, 1) * G.nDough); if (n > doughG.n) sqV -= 2; doughG.n = n; doughM.visible = doughInk.visible = n > 0; G.dough.setDrawRange(0, n * G.doughN); return hero; },
    reset() { for (const n in on) on[n] = k[n] = 0; hero.setBlink(false).setDough(0); for (const n in A) A[n] = 9; state = 'idle'; blendT = 1; spin = rollK = sq = sqV = lz = 0; c.t = c.st = c.ph = 0; face.over = null; hero.face('smile'); whipSide = -1; beans.reset(); skirt.reset(); first = true; return hero; },
    dispose() { gone = true; ft.dispose(); for (const m of [...gild, outline, sh.material]) m.dispose(); for (const g of [gHead, gHair, gGear, gInk, gShade]) g.dispose(); beans.mesh.geometry.dispose(); beans.mat.dispose(); skel.dispose(); group.removeFromParent(); },
    update(dt, t, { speed = 12 } = {}) {
      flush(); dt = min(dt, .05); if (dt <= 0) return; c.t += dt; c.st += dt; c.k = clamp((speed - 9) / 16, 0, 1); c.ph = (c.ph + dt * TAU * (1.5 + .055 * clamp(speed, 4, 32)) * (1 + .1 * k.choco)) % TAU; c.go = k.choco; for (const n in A) A[n] += dt;
      // 1. pose of the state, blended from the last one
      rest(tgt); POSES[state](tgt, c); blendT = min(1, blendT + dt / BLEND[state]); if (blendT < 1) mix(from, tgt, sstep(0, 1, blendT), cur); else cur.set(tgt); out.set(cur);
      // 2. one-shots on top
      if (A.whip < .46) { const u = A.whip, w = (arm.w = lerp(arm.w0, 1, sstep(0, .035, u)) * sstep(.46, .22, u)), a = (arm.a = lerp(arm.a0, whipSide * -1.15, sstep(0, .13, u))), sn = lerp(arm.w0, 1, sstep(.02, .12, u)); rest(tmp); R(tmp, 'clavR', 0, -a * .18, -.15); R(tmp, 'armR', -1.5 - .1 * sin(u * 20), -clamp(a, -.75, 1.75) - .1, 0); R(tmp, 'foreR', lerp(-1.1, -.12, sn)); R(tmp, 'handR', lerp(-.4, .35, sn)); R(tmp, 'thumbR', 0, .5, 0); mixB(out, tmp, w, ARM_R); add(out, 'chest', .16 * w * sn, -a * .34 * w, 0); add(out, 'spine', .06 * w, -a * .2 * w, 0); add(out, 'head', -.08 * w, a * .4 * w, 0); add(out, 'armL', .5 * w * sin(a), 0, .55 * w); }
      if (A.hit < .7) { const u = A.hit, w = sstep(0, .06, u) * sstep(.7, .3, u), j = sin(u * 34) * exp(-u * 4); add(out, 'chest', -.45 * w, .3 * j, .2 * j); add(out, 'head', .3 * w, -.35 * j, .35 * j); add(out, 'armL', -1.1 * w, 0, 1.2 * w); add(out, 'armR', -.7 * w, 0, -.9 * w); add(out, 'hips', -.15 * w, 0, .15 * j); }
      if (outfit === 'sail' && !male && state === 'sad') { add(out, 'armR', 0, 0, -.2 * blendT); add(out, 'armL', 0, 0, .2 * blendT); } // hands stay outside the skirt
      if (A.land < .34) { const w = sin(PI * clamp(A.land / .34, 0, 1)) ** .7; for (const s of ['R', 'L']) { add(out, 'thigh' + s, -.38 * w, 0, 0); add(out, 'shin' + s, .62 * w, 0, 0); add(out, 'foot' + s, -.24 * w, 0, 0); } add(out, 'chest', .24 * w, 0, 0); add(out, 'head', -.16 * w, 0, 0); add(out, 'armL', 0, 0, .7 * w); add(out, 'armR', 0, 0, -.4 * w); }
      let hop = 0; if (A.cheer < 1) { const u = A.cheer, w = sstep(0, .12, u) * sstep(1, .75, u), pump = .5 + .5 * cos(u * TAU * 3); hop = .2 * abs(sin(u * PI * 2)) * w; rest(tmp); R(tmp, 'clavR', 0, 0, -.4); R(tmp, 'armR', -.3, -.2, -2.45 + .65 * pump); R(tmp, 'foreR', -.25 - 1.1 * pump, 1.3, 0); R(tmp, 'handR', .2); R(tmp, 'clavL', 0, 0, .4); R(tmp, 'armL', -.3, .2, 2.45 - .65 * pump); R(tmp, 'foreL', -.25 - 1.1 * pump, -1.3, 0); mixB(out, tmp, w, ARM_R); mixB(out, tmp, w, ['clavL', 'armL', 'foreL']); add(out, 'chest', -.12 * w, 0, 0); add(out, 'head', -.14 * w, 0, 0); }
      for (let i = 0; i < 20; i++) list[i].quaternion.fromArray(out, i * 4);
      // 3. squash spring, lean, tumble
      sqV += (-sq * 420 - sqV * 17) * dt; sq = clamp(sq + sqV * dt, -.3, .24); const runSq = state === 'run' || state === 'boss' ? .022 * cos(2 * c.ph + 1.9) : 0, y = 1 + sq + runSq, x = 1 / Math.sqrt(y); lean.scale.set(x, y, x);
      const lk = A.lane < .4 ? sin(PI * clamp(A.lane / .34, 0, 1)) ** .8 : 0; lz = damp(lz, lk * laneDir, 26, dt); lean.rotation.set(0, lz * .34, lz * .3);
      rollK = damp(rollK, state === 'roll' ? 1 : 0, state === 'roll' ? 30 : 20, dt); if (state === 'roll') spin += dt * 13.5; else if (spin > 0) { const end = Math.ceil(spin / TAU - .02) * TAU; spin = damp(spin, end, 15, dt); if (end - spin < .02) spin = 0; }
      model.position.set(-cen.x, -cen.y, -cen.z); tumble.position.set(cen.x, lerp(cen.y, .385, rollK), lerp(cen.z, 0, rollK)); tumble.rotation.x = spin; tumble.scale.setScalar(lerp(1, .74, rollK));
      // 4. feet on the floor
      const hip = B.hips; hip.position.set(out[NP - 4], .68 + out[NP - 3], out[NP - 2]); const gnd = out[NP - 1];
      if (gnd > .001) { model.updateMatrixWorld(true); inv.copy(model.matrixWorld).invert(); let lo = 9; for (let i = 0; i < 4; i++) { const fb = i < 2 ? B.footR : B.footL; pv.copy(foot[i]).sub(i < 2 ? BP.footR : BP.footL).applyMatrix4(fb.matrixWorld).applyMatrix4(inv); lo = min(lo, pv.y - .009); } hip.position.y += (out[NP - 3] - lo) * gnd; }
      if (rollK > .01) { tumble.updateMatrixWorld(true); inv.copy(rig.matrixWorld).invert(); let lo = 9; for (const q of BALL) { if (q === BUN_BALL && !bunOn) continue; const [b, x, y, z] = q, r0 = q === BALL[0] ? ballR : q[4]; pv.set(x, y, z).applyMatrix4(B[b].matrixWorld).applyMatrix4(inv); lo = min(lo, pv.y - r0 * .74); } tumble.position.y -= (lo - .01) * rollK; } // the ball touches the floor all the way round
      hip.position.y += hop;
      // 5. things that hang and bounce: driven by what the head feels
      group.updateMatrixWorld(true); inv.copy(group.matrixWorld).invert(); gp.setFromMatrixPosition(group.matrixWorld); if (first) gLast.copy(gp); shift.copy(gp).sub(gLast); gLast.copy(gp); if (shift.lengthSq() > 4) shift.set(0, 0, 0); hq.setFromRotationMatrix(M.extractRotation(inv)); shift.applyQuaternion(hq).multiplyScalar(inv.getMaxScaleOnAxis());
      pv.set(0, .25, 0).applyMatrix4(B.head.matrixWorld).applyMatrix4(inv); if (first) { hp.copy(pv); hv.set(0, 0, 0); } acc.copy(pv).sub(hp).add(shift).divideScalar(dt); hp.copy(pv); grav.copy(acc).sub(hv).divideScalar(dt).clampLength(0, 45); hv.copy(acc);
      grav.multiplyScalar(-.32).add(V0.set(0, -9.8, (state === 'run' || state === 'boss' || state === 'fly' ? .16 * min(speed, 20) : 0))); gw.copy(grav); M.multiplyMatrices(inv, B.head.matrixWorld).extractRotation(M); hq.setFromRotationMatrix(M).invert(); grav.applyQuaternion(hq); // now in the head's own space
      const windy0 = state === 'run' || state === 'boss' || state === 'fly';
      for (const n in SP) { const s = SP[n], [st, da, am, lo, hi] = KS[n], tx = lo !== undefined ? clamp(Math.atan2(-grav.z, max(2, -grav.y)) * am + (windy0 ? .10 * am * sin(c.t * 10 + n.length + st) : 0), lo, hi) : n[0] === 'h' ? Math.atan2(-grav.z, -grav.y) : clamp(-grav.z * .045 + (grav.y + 9.8) * .03, -.8, .8) * am, ty = lo !== undefined ? clamp(Math.atan2(grav.x, max(2, -grav.y)) * am, n === 'locL' ? -.08 : -.5, n === 'locR' ? .08 : .5) : n[0] === 'h' ? clamp(Math.atan2(grav.x, max(2, -grav.y)), -.7, .7) : clamp(grav.x * .045, -.7, .7) * am, tX = clamp(tx, -1.1, 1.5); for (let z = 0; z < 2; z++) { s.vx += ((tX - s.x) * st - s.vx * da) * dt / 2; s.vy += ((ty - s.y) * st - s.vy * da) * dt / 2; s.x = clamp(s.x + s.vx * dt / 2, (lo ?? -1.25) - .05, 1.6); s.y = clamp(s.y + s.vy * dt / 2, -1, 1); } B[n].rotation.set(s.x, 0, s.y); }
      if (skirted(outfit, male)) { hq.setFromRotationMatrix(M.multiplyMatrices(inv, B.hips.matrixWorld).extractRotation(M)).invert(); skirt.step(dt, c.t, gw.applyQuaternion(hq), state === 'run' || state === 'boss' ? .5 + .5 * c.k : state === 'fly' ? .8 : 0, rollK, k.rocket); }
      const bs = 1 + clamp(SP.bun.vx * .008, -.08, .08); B.bun.scale.set(1 / bs, bs, 1 / bs);
      for (const n in k) k[n] = damp(k[n], on[n], 9, dt);
      wrist = damp(wrist, state === 'sad' || state === 'roll' ? 0 : 1, 14, dt); hq.setFromRotationMatrix(M.multiplyMatrices(inv, B.handR.matrixWorld).extractRotation(M)); pv.set(0, 0, -1).applyQuaternion(hq); V0.set(0, -1, state === 'idle' || state === 'dance' ? 0 : .75).normalize(); lookQ.setFromUnitVectors(pv, V0);
      { const an = 2 * Math.acos(clamp(abs(lookQ.w), 0, 1)), f = wrist * (1 - (A.whip < .46 ? arm.w : 0)) * min(1, 1.45 / (an + 1e-4)); _q.identity().slerp(lookQ, f); _q2.copy(hq).invert().multiply(_q).multiply(hq); B.handR.quaternion.multiply(_q2); }
      B.handR.updateMatrixWorld(); hand.multiplyMatrices(inv, B.handR.matrixWorld);
      beans.thick = 1 + k.mega * .8; beans.long = damp(beans.long, 1 + k.mega * (.55 + 1.45 * (A.whip < .2 ? 1 : 0)), A.whip < .2 ? 45 : 9, dt); whip.tau = A.whip; whip.w = A.whip < .22 ? lerp(whip.w0, 1, sstep(0, .035, A.whip)) * sstep(.22, .14, A.whip) : 0; const windy = state === 'run' || state === 'boss' || state === 'roll' ? min(speed, 22) * .62 : state === 'fly' ? 15 : state === 'jump' ? min(speed, 20) * .2 : 0;
      if (dt > 0) beans.step(dt, c.t, hand, shift, windy, whip.w > 0 ? whip : null); whipTip.position.copy(beans.tip); const gl = k.mega * (1 + .25 * sin(t * 14)); const ch = k.choco, cp = ch * (.8 + .2 * sin(t * 9)); beans.mat.emissive.setRGB(.28 * gl + .4 * cp, .72 * gl + .26 * cp, .06 * gl); outline.color.copy(INK).lerp(GOLD, cp); for (const m of gild) m.emissive.setRGB(.045 * cp, .02 * cp, .0);
      if (halo) { halo.visible = ch > .01; halo.material.opacity = .8 * cp; const z = 1.95 + .12 * sin(t * 9); halo.scale.set(z, z * 1.05, 1); halo.position.set(0, state === 'roll' ? .5 : 1.03, 0); }
      if (choco) { choco.visible = ch > .01; for (let i = 0; i < 10; i++) { const a = t * 2.6 + TAU * i / 10, r = .72 + .06 * sin(t * 3 + i * 2); M.makeRotationFromEuler(_e.set(t * 2.2 + i, t * 1.7 + i * 2, .4)); M.scale(V0.setScalar(max(.001, ch * (.85 + .25 * sin(i * 2.4))))); M.setPosition(sin(a) * r, (state === 'roll' ? .45 : .85) + .28 * sin(a + 1) + .06 * sin(t * 5 + i * 1.3), cos(a) * r); choco.setMatrixAt(i, M); } choco.instanceMatrix.needsUpdate = true; }
      // 6. face and props
      faceUpdate(dt); if (on.blink) rig.visible = beans.mesh.visible = (t * 11) % 1 < .62;
      if (shield) { shield.visible = k.shield > .01; shield.scale.setScalar(max(.001, on.shield ? ease.back(min(1, k.shield)) : k.shield)); shield.position.y = state === 'roll' ? .42 : .78; shield.rotation.set(.2 * sin(t * 1.7), 0, .16 * cos(t * 1.3)); shield.children.forEach((o) => (o.rotation.y = -t * 1.5)); }
      if (magnet) { const { m, r } = magnet.userData; magnet.visible = k.magnet > .01; m.position.set(-.52 + .04 * sin(t * 2), 1.5 + .06 * sin(t * 3.1), .05); m.rotation.set(PI - .5 + .2 * sin(t * 2.4), .3 * sin(t * 1.9), .15 * sin(t * 5)); m.scale.setScalar(1.5 * k.magnet + .001); const f = 1 - (t * .9) % 1; r.scale.set(.25 + f * 1.1, 1, .25 + f * 1.1); r.position.y = .05; r.material.opacity = k.magnet * sin(PI * f) * .9; }
      if (rocket) { const { m, fl, pops } = rocket.userData, z = max(.001, on.rocket ? ease.back(min(1, k.rocket)) : k.rocket); rocket.visible = k.rocket > .01; rocket.position.set(0, .5 + .02 * sin(t * 4.9), .06); rocket.rotation.set(-.08 + .04 * sin(t * 7), 0, .05 * sin(t * 5)); rocket.scale.setScalar(z * 1.12); const w = 1 + .16 * sin(t * 50) + .1 * sin(t * 83); fl.scale.set(w, w, 1 + .25 * sin(t * 61)); fl.position.z = .25 * sin(t * 61) * .4;
        for (let i = 0; i < 16; i++) { const f = (t * 2.1 + i / 16) % 1, a = i * 2.4, r = .06 + f * (.16 + .12 * sin(i * 5)); M.makeRotationFromEuler(_e.set(t * 6 + i, t * 5 + i * 2, 0)); const q = (.55 + .5 * abs(sin(i * 3))) * sin(PI * min(1, f * 1.4 + .25)) ** .5; M.scale(V0.setScalar(max(.001, f > .82 ? 0 : q))); M.setPosition(cos(a) * r, sin(a) * r - f * f * .25, -.42 - f * 1.5); pops.setMatrixAt(i, M); } pops.instanceMatrix.needsUpdate = true; }
      first = false;
    } };
  function mood(e, s) { face.over = e; face.overT = s; face.to.set(FACES[e]); }
  const jaws = { goatee: 1, short: 1, full: 1 }, jawY = B.jaw.position.y; let facing = true; headM.onBeforeRender = (r, sc, cam) => { V0.set(0, 0, 1).transformDirection(B.head.matrixWorld); pv.setFromMatrixPosition(B.head.matrixWorld).sub(cam.position); facing = V0.dot(pv) < .25; }; // no need to paint a face nobody sees
  function faceUpdate(dt) {
    if (face.over && (face.overT -= dt) <= 0) { if (on.choco) mood('delight', 1e9); else { face.over = null; face.to.set(FACES[face.name]); } }
    if (face.blinkT < 0 && (face.next -= dt) < 0 && face.over !== 'shock') { face.blinkT = 0; face.next = Math.random() < .2 ? .22 : 1.8 + Math.random() * 2.6; } if (face.blinkT >= 0) { face.blinkT += dt; const u = face.blinkT; face.blink = u < .06 ? u / .06 : u < .085 ? 1 : max(0, 1 - (u - .085) / .1); if (u > .19) { face.blinkT = -1; face.blink = 0; } }
    if ((face.lookNext -= dt) < 0) { face.lookNext = .7 + Math.random() * 1.8; Math.random() < .55 ? face.lookTo.set(0, 0, 0) : face.lookTo.set((Math.random() - .5) * 1.5, (Math.random() - .4) * .9, 0); } face.look.lerp(face.lookTo, 1 - exp(-26 * dt));
    let d = 0; const f = face.cur; for (let i = 0; i < NF; i++) f[i] = damp(f[i], face.to[i], 20, dt); if (!facing) return; const lx = f[2], ly = f[3]; f[2] += face.look.x * .7; f[3] += face.look.y * .7; const bl = face.blink * (1 - f[13]);
    for (let i = 0; i < NF; i++) d = max(d, abs(f[i] - face.drawn[i]) * (i >= 8 && i <= 11 ? 14 : 1)); d = max(d, abs(bl - face.drawn[NF])); if (d > .02) { drawFace(fx, f, bl, look, S, C, base); if (jaws[look.beard]) B.jaw.position.y = jawY - max(0, f[10] - .02) * .55; ft.needsUpdate = true; face.drawn.set(f); face.drawn[NF] = bl; } f[2] = lx; f[3] = ly;
  }
  return hero;
}
