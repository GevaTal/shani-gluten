// Shani. One skeleton, skinned smooth parts, a face drawn on canvas, and a whip of real rope physics.
// Inside, the model faces +z (her right hand is at -x); `rig` turns it round so that the hero faces -z.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/jsm/utils/BufferGeometryUtils.js';
import { toon, glow, ink, mesh, canvasTex, PAL, FONT_BIG, clamp, lerp, damp, ease } from './shared/look.js';

const { sin, cos, exp, abs, max, min, PI, hypot, sign } = Math, TAU = PI * 2;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const col = (h) => new THREE.Color(h);

// ------------------------------------------------------------------ skeleton (bind pose: standing, arms down)
const HC = V(0, 1.41, 0.012); // centre of the head ball
const BONES = [
  ['hips', null, 0, .68, 0], ['spine', 'hips', 0, .78, 0], ['chest', 'spine', 0, .9, 0], ['neck', 'chest', 0, 1.08, -.005], ['head', 'neck', 0, 1.16, 0],
  ['clavR', 'chest', -.05, 1.02, 0], ['armR', 'clavR', -.158, 1.012, 0], ['foreR', 'armR', -.172, .8, 0], ['handR', 'foreR', -.18, .605, 0], ['thumbR', 'handR', -.165, .588, .03],
  ['clavL', 'chest', .05, 1.02, 0], ['armL', 'clavL', .158, 1.012, 0], ['foreL', 'armL', .172, .8, 0], ['handL', 'foreL', .18, .605, 0],
  ['thighR', 'hips', -.088, .62, 0], ['shinR', 'thighR', -.095, .335, 0], ['footR', 'shinR', -.097, .07, 0],
  ['thighL', 'hips', .088, .62, 0], ['shinL', 'thighL', .095, .335, 0], ['footL', 'shinL', .097, .07, 0],
  ['bun', 'head', 0, 1.615, -.115], ['hoopR', 'head', -.216, 1.332, 0], ['hoopL', 'head', .216, 1.332, 0],
  ['wispR', 'head', -.17, 1.55, .12], ['wispL', 'head', .17, 1.55, .12], ['wispB', 'head', 0, 1.25, -.18],
];
const NB = BONES.length; // the bones that poses move. After them: the skirt of the `sail` outfit, 10 columns round the waist with a hinge half way down
const NC = 10, SKA = Array.from({ length: NC }, (_, i) => TAU * i / NC), SKR = SKA.map((a) => 1 / hypot(sin(a) / .172, cos(a) / .122)), SK0 = .25, SKL = .24;
SKA.forEach((a, i) => { const q = SKR[i], e = q + SKL * sin(SK0); BONES.push(['sk' + i, 'hips', sin(a) * q, .742, cos(a) * q], ['sl' + i, 'sk' + i, sin(a) * e, .742 - SKL * cos(SK0), cos(a) * e]); });
const BI = Object.fromEntries(BONES.map((b, i) => [b[0], i])), BP = Object.fromEntries(BONES.map((b) => [b[0], V(b[2], b[3], b[4])]));

// ------------------------------------------------------------------ geometry tools
/** Smooth surface from fn(u,v,out). Normals come from the function itself, so seams never show. */
const sidesAt = (n) => (RES < 1 ? max(RES < .5 ? 3 : 5, Math.round(n * RES)) : n);
let RES = 1; // detail; the shadow body is built with less
function grid(nu, nv, fn, o = {}) {
  nu = max(5, Math.round(nu * RES)); nv = max(3, Math.round(nv * RES));
  const pos = [], nor = [], uv = [], idx = [], p = V(), a = V(), b = V(), c = V(), d = V(), n = V(), E = 1e-3;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, vn = clamp(v, 4e-3, 1 - 4e-3);
    fn(u, v, p); fn(u - E, vn, a); fn(u + E, vn, b); fn(u, max(0, vn - E), c); fn(u, min(1, vn + E), d);
    n.crossVectors(d.sub(c), b.sub(a)); if (o.flip) n.negate(); if (n.lengthSq() < 1e-20) n.set(0, 1, 0); n.normalize();
    pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push(...(o.uv ? o.uv(u, v, p) : [0.5, 0.5]));
    if (i < nu && j < nv) { const q = j * (nu + 1) + i, r = q + nu + 1; o.flip ? idx.push(q, q + 1, r, q + 1, r + 1, r) : idx.push(q, r, q + 1, q + 1, r, r + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
const cat = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
const rowAt = (rows, v, k) => { const f = v * (rows.length - 1), i = min(rows.length - 2, Math.floor(f)), g = (n) => rows[clamp(n, 0, rows.length - 1)][k] ?? 0; return cat(g(i - 1), g(i), g(i + 1), g(i + 2), f - i); };
/** Rings stacked from top to bottom: [y, rx, rz, cx, cz]. pw = squareness. */
const loft = (rows, nu, nv, o = {}) => { const e = 2 / (o.pw ?? 2); return grid(nu, nv, (u, v, p) => {
  const a = TAU * (u - .5), s = sin(a), c = cos(a), y = rowAt(rows, v, 0), rx = rowAt(rows, v, 1), rz = rowAt(rows, v, 2);
  p.set(rowAt(rows, v, 3) + sign(s) * abs(s) ** e * rx, y, rowAt(rows, v, 4) + sign(c) * abs(c) ** e * rz); o.mod?.(p, u, v); }, o); };
const blob = (c, r, nu = 14, nv = 10, mod) => grid(nu, nv, (u, v, p) => { const a = TAU * u, b = PI * v; p.set(c.x + sin(b) * sin(a) * r.x, c.y + cos(b) * r.y, c.z + sin(b) * cos(a) * r.z); mod?.(p); });
/** Tube along points, radius rad(t); closed ends when the radius goes to 0. */
function tube(pts, rad, seg = 12, sides = 7) {
  if (RES < 1) { seg = max(2, Math.round(seg * RES)); sides = sidesAt(sides); }
  const crv = new THREE.CatmullRomCurve3(pts.map((p) => (p.isVector3 ? p : V(...p)))), P = [], N = [], B = [], T = crv.getTangent(0), t0 = V(); let n = V(0, 1, 0); if (abs(T.y) > .9) n.set(1, 0, 0); n.addScaledVector(T, -n.dot(T)).normalize();
  for (let i = 0; i <= seg; i++) { crv.getPoint(i / seg, t0); P.push(t0.clone()); const t = crv.getTangent(i / seg); n = n.clone().addScaledVector(t, -n.dot(t)).normalize(); N.push(n); B.push(V().crossVectors(t, n)); }
  const pos = [], nor = [], uv = [], idx = [], d = V();
  for (let i = 0; i <= seg; i++) for (let j = 0; j <= sides; j++) { const a = TAU * j / sides, r = rad(i / seg); d.copy(N[i]).multiplyScalar(cos(a)).addScaledVector(B[i], sin(a)); pos.push(P[i].x + d.x * r, P[i].y + d.y * r, P[i].z + d.z * r); nor.push(d.x, d.y, d.z); uv.push(.5, .5); if (i < seg && j < sides) { const q = i * (sides + 1) + j, s = q + sides + 1; idx.push(q, q + 1, s, q + 1, s + 1, s); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
const finger = (r) => (t) => r * (t < .12 ? Math.sqrt(1 - (1 - t / .12) ** 2) : t > .84 ? Math.sqrt(max(0, 1 - ((t - .84) / .16) ** 2)) : 1);
/** Paint a part and tie it to bones. w: bone name, or fn(p) -> [bone, weight, bone, weight...]. c: colour or fn(p) -> Color. */
function skin(g, w, c = 0xffffff) {
  const P = g.attributes.position, n = P.count, C = new Float32Array(n * 3), I = new Uint16Array(n * 4), W = new Float32Array(n * 4), p = V(), k = typeof c === 'function' ? null : col(c);
  for (let i = 0; i < n; i++) { p.fromBufferAttribute(P, i); const q = k ?? c(p, i); C.set([q.r, q.g, q.b], i * 3); const b = typeof w === 'string' ? [w, 1] : w(p); let s = 0; for (let j = 0; j < b.length; j += 2) s += b[j + 1]; for (let j = 0; j < b.length; j += 2) { I[i * 4 + j / 2] = BI[b[j]]; W[i * 4 + j / 2] = b[j + 1] / s; } }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); return g;
}

// ------------------------------------------------------------------ head
/** Head surface for a direction (unit vector), relative to the head centre. */
function headP(dx, dy, dz, p) {
  let x = dx * .199, y = dy * (dy < 0 ? .284 : .262), z = dz * .222; const lo = max(0, -dy), f = sstep(.08, .5, dz), ax = abs(x);
  x *= 1 - .19 * lo ** 2.1; if (dz < 0) { z *= 1 + .07 * max(0, dy); y += lo * .05 * -dz; } else z *= .96 - .06 * lo ** 3;
  if (f > 0) {
    const g = (cx, cy, sx, sy) => exp(-(((ax - cx) / sx) ** 2) - ((y - cy) / sy) ** 2) * f;
    const ch = g(.108, -.088, .055, .055); x += sign(dx) * .010 * ch; z += .017 * ch; // full soft cheeks
    z += .027 * g(0, -.242, .06, .04) - .010 * g(.080, -.012, .045, .030) + .008 * g(.075, .045, .07, .025) + .010 * g(0, -.170, .075, .035);
    // nose: a straight bridge that grows from between the brows to a round tip
    const t = clamp((.028 - y) / .122, 0, 1), sx = lerp(.0145, .029, t * t), h = (.006 * sstep(.05, .02, y) + .048 * t ** 1.15) * sstep(-.133, -.110, y);
    z += (h * exp(-((ax / sx) ** 2)) + .019 * exp(-(((ax - .031) / .0135) ** 2) - ((y + .108) / .0145) ** 2)) * f;
  }
  return p.set(x, y, z);
}
const FACE = .3; // the face canvas covers +-FACE around the head centre
const buildHead = () => grid(62, 44, (u, v, p) => { const s = 2 * u - 1, a = PI * (.36 * s + .64 * s * s * s), b = PI * (v + .08 * (sin(TAU * (v - .07)) + sin(TAU * .07))); headP(sin(b) * sin(a), cos(b), sin(b) * cos(a), p); p.add(HC); }, { uv: (u, v, p) => [.5 + lerp(p.x, sign(p.x) * .285, sstep(HC.z + .02, HC.z - .05, p.z)) / FACE / 2, .5 + (p.y - HC.y) / FACE / 2] });

const POLE = V(0, .84, -.54).normalize(), PX = V(1, 0, 0), PY = V().crossVectors(PX, POLE).normalize(); // hair is combed towards POLE
const PART = .13; // the parting: a little to her left
const HAIRLINE = (() => { // one line for each side of her face
  const back = [[69, -9], [74, -10], [80, 1], [87, 8], [97, 9], [106, -3], [112, -24], [124, -44], [148, -60], [180, -68]];
  const side = (pts) => { const tab = [], P = [...pts, ...back].map(([az, el]) => { az *= PI / 180; el *= PI / 180; const d = V(cos(el) * sin(az), sin(el), cos(el) * cos(az)); return [Math.atan2(d.dot(PX), d.dot(PY)), Math.acos(clamp(d.dot(POLE), -1, 1))]; }).sort((a, b) => a[0] - b[0]);
    for (let i = 0; i <= 120; i++) { const a = PI * i / 120; let k = 0; while (k < P.length - 2 && P[k + 1][0] < a) k++; const m = clamp((a - P[k][0]) / (P[k + 1][0] - P[k][0] || 1), 0, 1); tab.push(lerp(P[k][1], P[k + 1][1], m)); } return tab.map((v, i) => (tab[max(0, i - 1)] + 2 * v + tab[min(120, i + 1)]) / 4); };
  const tl = side([[0, 36.5], [9, 38], [20, 35], [34, 28], [46, 18], [56, 7], [64, -4]]), tr = side([[0, 36.5], [12, 34], [26, 30], [38, 23], [49, 14], [57, 5], [64, -4]]);
  return (a) => { a = ((a + PI) % TAU + TAU) % TAU - PI; const tab = a > 0 ? tl : tr; a = abs(a) / PI * 120; const i = min(119, Math.floor(a)); return lerp(tab[i], tab[i + 1], a - i); };
})();
const hairDir = (a, th, d) => d.copy(POLE).multiplyScalar(cos(th)).addScaledVector(PX, sin(th) * sin(a)).addScaledVector(PY, sin(th) * cos(a));
const HAIR = [col(0x0c0809), col(0x1f1516), col(0x7d5c56)], hc = col(0);
const ridge = (a) => sin(a * 19 + 2.2 * sin(a * 3)) * .6 + sin(a * 29 + 3 * cos(a * 5)) * .4;

function buildHair() {
  const parts = [], d = V(), inkParts = [];
  const capA = (u) => { const w = 2 * u - 1; return PI * (.68 * w + .32 * w * w * w); }, wave = (a, v) => a + .075 * sin(v * 8 + a * 4) * sstep(.1, .6, v), part = (a, v) => exp(-(((a - PART) / .055) ** 2)) * sstep(.42, .7, v);
  const cap = grid(100 * RES, 16, (u, v, p) => { const a = capA(u), th = v * HAIRLINE(a); hairDir(a, max(th, 1e-4), d); headP(d.x, d.y, d.z, p); const e = 1 - v ** 7, side = exp(-(((abs(a - PART) - .42) / .3) ** 2)); p.addScaledVector(d, -.007 + .034 * e + .012 * sin(PI * v) + .010 * side * sin(PI * v) - .019 * part(a, v) * e + .0065 * ridge(wave(a, v)) * sin(PI * min(1, v * 1.02)) ** .6).add(HC); });
  const tone = (rk, ring) => hc.copy(HAIR[0]).lerp(HAIR[1], clamp(rk * .5 + .4, 0, 1)).lerp(HAIR[2], ring);
  skin(cap, 'head', (p, i) => { const n = Math.round(100 * RES), a = capA((i % (n + 1)) / n), v = Math.floor(i / (n + 1)) / Math.round(16 * RES), rk = ridge(wave(a, v)), pt = part(a, v); if (pt > .8 && v < .99) return hc.set(0x5a3d36).lerp(HAIR[1], sstep(.95, .6, v)); return tone(rk, clamp(exp(-(((v - .6 - .05 * sin(a * 5)) / .17) ** 2)) * (.15 + .85 * rk), 0, .8)); }); parts.push(cap); inkParts.push(cap);
  // the bun: a ball of thick wound locks
  const bc = headP(POLE.x, POLE.y, POLE.z, V()).add(HC).addScaledVector(POLE, .095), q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), POLE);
  const lock = (pts, r, seg, sides, bone, rk, inked = false) => { const g = skin(tube(pts, inked ? r : (t) => r(t) * min(1, t * 7), seg, sides), bone, (p, i) => { const j = i % (sidesAt(sides) + 1); return tone(rk + .5 * cos(TAU * j / sides), .5 * max(0, cos(TAU * j / sides - 1)) ** 2); }); parts.push(g); if (inked) inkParts.push(g); };
  const core = skin(blob(bc, V(.1, .1, .095), 16, 12), 'bun', HAIR[0]); parts.push(core); inkParts.push(core);
  const wind = [[.2, .1, .078, .034], [1.0, .5, .074, .033], [-.9, .7, .072, .034], [.45, -1.0, .07, .031], [-.35, 1.35, .074, .03], [1.35, -.3, .066, .032], [0, 0, .092, .03]];
  wind.forEach(([rx, ry, R, r], k) => { const e = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, k)), pts = []; for (let i = 0; i <= 9; i++) { const a = TAU * 1.06 * i / 9; pts.push(V(cos(a) * R * 1.1, sin(a) * R, (i / 9 - .5) * .05 + .01 * sin(a * 3 + k)).multiplyScalar(1.22).applyQuaternion(e).applyQuaternion(q).add(bc)); } lock(pts, (t) => 1.22 * r * (.35 + .65 * sin(PI * clamp(t, .02, .98)) ** .5), 26, 8, 'bun', sin(k * 2.1) * .7 + .35, true); });
  // loose ends sticking out of the bun
  [[.3, 1.35, .05], [1.35, 1.0, .035], [2.3, 1.45, .06], [3.3, 1.35, .04], [4.2, 1.1, .05], [5.3, 1.4, .045], [.9, .6, .03]].forEach(([a, b, L], k) => { const o = V(cos(a) * sin(b), sin(a) * sin(b), cos(b)), s = V(-sin(a), cos(a), 0).multiplyScalar(k % 2 ? .03 : -.03); const at = (r, m, n) => o.clone().multiplyScalar(r).addScaledVector(s, m).add(V(0, 0, n)).multiplyScalar(1.2).applyQuaternion(q).add(bc); lock([at(.07, 0, 0), at(.105 + L * .3, .3, .01), at(.1 + L * .75, 1, .0), at(.1 + L, 2.1, -.02)], (t) => .0115 * (1 - t) ** .7, 9, 5, 'bun', .3); });
  // hair tie
  parts.push(skin(tube(Array.from({ length: 13 }, (_, i) => V(cos(TAU * i / 12) * .104, sin(TAU * i / 12) * .104, -.054).applyQuaternion(q).add(bc)), () => .024, 24, 7), 'bun', PAL.chair));
  // flyaway strands. [bone, start direction(az, el), offsets...]
  const at = (az, el, out) => { az *= PI / 180; el *= PI / 180; const c = cos(el); return headP(c * sin(az), sin(el), c * cos(az), V()).add(V(c * sin(az), sin(el), c * cos(az)).multiplyScalar(out)).add(HC); };
  for (const s of [1, -1]) { const b = s > 0 ? 'wispL' : 'wispR';
    lock([at(s * 48, 20, .0), at(s * 57, 12, .022), at(s * 64, 0, .012), at(s * 62, -12, .026), at(s * 68, -22, .014), at(s * 64, -33, .034), at(s * 70, -42, .04)], (t) => .0062 * (1 - t) ** .6 + .0007, 18, 5, b, .4);
    lock([at(s * 44, 26, .002), at(s * 58, 24, .04), at(s * 70, 12, .036), at(s * 72, 1, .056), at(s * 79, -8, .046), at(s * 77, -18, .064)], (t) => .0036 * (1 - t) ** .6 + .0006, 14, 5, b, .8);
    lock([at(s * 100, 40, .018), at(s * 112, 48, .06), at(s * 120, 40, .085)], (t) => .0036 * (1 - t) ** .6 + .0005, 8, 5, b, .8);
    lock([at(s * 122, -40, .0), at(s * 118, -50, .024), at(s * 126, -58, .034), at(s * 118, -65, .066), at(s * 124, -70, .09)], (t) => .005 * (1 - t) ** .6 + .0008, 12, 5, 'wispB', .2);
    lock([at(s * 160, -60, .004), at(s * 158, -66, .025), at(s * 150, -68, .045)], (t) => .003 * (1 - t) ** .6 + .0008, 8, 5, 'wispB', .5);
    lock([at(s * 12, 52, .018), at(s * 20, 64, .04), at(s * 36, 68, .052)], (t) => .0034 * (1 - t) ** .6 + .0005, 8, 5, b, .9); }
  return { geo: mergeGeometries(parts), ink: inkParts };
}

// ------------------------------------------------------------------ body
const SKIN = col(0xf5caa8), SKIN_D = col(0xe5ab86), SKIN_P = col(0xeca384);
const two = (a, b, y, h) => (p) => { const w = sstep(y + h, y - h, p.y); return [a, 1 - w, b, w]; }; // a above y, b below
function buildBody() {
  const parts = [], inked = [], add = (g, w, c, i = true) => { skin(g, w, c); parts.push(g); if (i) inked.push(g); return g; }, tc = col(0);
  // neck
  add(loft([[1.2, .05, .05, 0, -.01], [1.13, .05, .05, 0, -.008], [1.07, .058, .055], [1.03, .075, .06]], 18, 6), two('head', 'chest', 1.12, .05), (p) => tc.copy(SKIN).lerp(SKIN_D, sstep(1.1, 1.16, p.y) * .75));
  for (const s of [-1, 1]) { const S = s < 0 ? 'R' : 'L', arm = 'arm' + S, fore = 'fore' + S, hand = 'hand' + S;
    // arm, wrist to shoulder in one piece
    add(loft([[1.0, .04, .04, s * .16], [.92, .0465, .0475, s * .166], [.86, .043, .044, s * .17], [.8, .039, .041, s * .173, -.002], [.75, .0405, .042, s * .175], [.68, .034, .036, s * .178], [.62, .0275, .03, s * .18], [.585, .026, .032, s * .18]], 14, 18), two(arm, fore, .8, .05), (p) => tc.copy(SKIN).lerp(SKIN_P, .25 * exp(-(((p.y - .8) / .03) ** 2))));
    // hand
    const hx = s * .18; add(blob(V(hx, .56, 0), V(.029, .05, .046), 14, 10), (p) => { const w = sstep(.62, .59, p.y); return [fore, 1 - w, hand, w]; }, SKIN);
    if (s < 0) { // fist, round a grip that runs along z
      const gx = hx + .03, gy = .548; for (let k = 0; k < 4; k++) { const z = .0375 - k * .0245, R = .0375 - (k === 3 ? .004 : 0), pts = []; for (let i = 0; i <= 7; i++) { const a = PI * (.86 + 1.36 * i / 7); pts.push(V(gx + cos(a) * R * 1.02, gy + sin(a) * R, z)); } add(tube(pts, finger(.0158 - (k === 3 ? .002 : 0)), 14, 8), hand, SKIN); }
      add(tube([[gx - .032, gy + .04, .005], [gx - .018, gy + .058, .045], [gx - .008, gy + .062, .09], [gx - .008, gy + .078, .132]], (t) => finger(.0198)(t) * (1 + .12 * sin(t * 9 - 3)), 14, 9), 'thumbR', (p) => tc.copy(SKIN).lerp(SKIN_P, .4 * sstep(.09, .115, p.z)));
    } else { // relaxed open hand
      for (let k = 0; k < 4; k++) { const z = .033 - k * .0225, L = [.06, .068, .064, .05][k]; add(tube([[hx, .535, z * .9], [hx - .001, .515, z], [hx - .008, .515 - L * .6, z * 1.06], [hx - .024, .515 - L, z * 1.04]], finger(.0142 - (k === 3 ? .0015 : 0)), 12, 8), hand, SKIN); }
      add(tube([[hx - .004, .59, .025], [hx - .008, .57, .05], [hx - .012, .545, .066], [hx - .016, .52, .069]], finger(.0155), 12, 8), hand, SKIN);
    }
    // leg
    const lx = s * .095, thigh = 'thigh' + S, shin = 'shin' + S, foot = 'foot' + S;
    add(loft([[.52, .064, .066, lx], [.42, .06, .062, lx], [.35, .053, .056, lx, .003], [.31, .05, .053, lx, .003], [.25, .0515, .056, lx, -.008], [.19, .045, .05, lx, -.007], [.12, .0345, .038, lx, -.004], [.07, .033, .038, lx, -.004], [.035, .034, .042, lx]], 16, 20), (p) => { const k = sstep(.38, .29, p.y), f = sstep(.11, .06, p.y); return [thigh, 1 - k, shin, k * (1 - f), foot, k * f]; }, (p) => tc.copy(SKIN).lerp(SKIN_P, .35 * exp(-(((p.y - .335) / .03) ** 2)) * sstep(0, .05, p.z)));
    add(blob(V(lx, .036, .028), V(.043, .04, .098), 18, 14, (p) => { const f = (p.z + .06) / .19; p.x = lx + (p.x - lx) * (.8 + .32 * sstep(.2, .8, f)) - s * .006 * sstep(.4, 1, f); if (p.y > .036) p.y -= .02 * sstep(.4, 1, f) * (p.y - .036) / .04; p.y = max(p.y, .004 + .012 * sstep(.006, .0, p.y) * 0); }), foot, SKIN);
    for (let k = 0; k < 5; k++) { const r = [.0195, .0145, .0138, .0128, .0118][k], x = lx - s * (.03 - [0, .024, .043, .06, .0745][k]), z = [.122, .125, .119, .11, .098][k]; add(blob(V(x, r * .95, z), V(r * .95, r * .95, r * 1.25), 9, 7), foot, k ? SKIN : tc.copy(SKIN).lerp(SKIN_P, .15).getHex()); }
    // ear and hoop
    add(blob(V(s * .207, 1.38, -.008), V(.018, .05, .035), 14, 10, (p) => { const o = hypot((p.y - 1.38) / .032, (p.z + .004) / .02); if (s * p.x > .207) p.x -= s * .012 * exp(-o * o * 1.6); if (p.y < 1.36) p.z += .25 * (1.36 - p.y); }), 'head', (p) => tc.copy(SKIN).lerp(SKIN_P, .75 * exp(-(((p.y - 1.38) / .025) ** 2) - ((p.z + .006) / .015) ** 2)));
    add(new THREE.TorusGeometry(.028, .0056, 8, 24).rotateY(PI / 2 - s * .35).translate(s * .219, 1.306, .004), 'hoop' + S, 0xffc23c, false);
  }
  return { geo: mergeGeometries(parts), ink: inked };
}

// ------------------------------------------------------------------ denim shorts
function paintDenim(c, w) {
    c.fillStyle = '#5b8ac6'; c.fillRect(0, 0, w, w); let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 5200; i++) { c.strokeStyle = R() > .5 ? 'rgba(190,215,245,.13)' : 'rgba(35,60,120,.13)'; c.lineWidth = 1 + R() * 1.5; const x = R() * w, y = R() * w, l = 6 + R() * 18; c.beginPath(); c.moveTo(x, y); c.lineTo(x + l * .35, y + l); c.stroke(); }
    const fade = (x, y, rx, ry, a) => { c.save(); c.translate(x, y); c.scale(rx, ry); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(178,208,242,${a})`); g.addColorStop(1, 'rgba(178,208,242,0)'); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); };
    const seam = (f) => { c.setLineDash([]); c.strokeStyle = 'rgba(38,62,118,.75)'; c.lineWidth = 6; c.beginPath(); f(0); c.stroke(); c.strokeStyle = '#f0c47e'; c.lineWidth = 4.5; c.setLineDash([13, 8]); c.beginPath(); f(9); c.stroke(); c.setLineDash([]); };
    // upper half: hips. x: 0 = middle of the back, 512 = front, 1024 = back again
    c.fillStyle = '#4d7ab5'; c.fillRect(0, 0, w, 74); seam((o) => { c.moveTo(0, 74 + o); c.lineTo(w, 74 + o); }); c.strokeStyle = '#f0c47e'; c.lineWidth = 4; c.setLineDash([13, 8]); c.beginPath(); c.moveTo(0, 16); c.lineTo(w, 16); c.stroke(); c.setLineDash([]);
    for (const x of [60, 330, 694, 964]) { c.fillStyle = '#6f9ed8'; c.fillRect(x - 11, 4, 22, 82); c.strokeStyle = '#2d4a86'; c.lineWidth = 3; c.strokeRect(x - 11, 4, 22, 82); }
    seam((o) => { c.moveTo(512 + o, 80); c.lineTo(512 + o, 512); }); seam((o) => { c.moveTo(556 + o, 80); c.lineTo(556 + o, 170); c.quadraticCurveTo(552 + o, 222, 512, 236); }); seam((o) => { c.moveTo(o, 80); c.lineTo(o, 512); });
    for (const m of [1, -1]) { const X = (x) => 512 + m * x; seam((o) => { c.moveTo(X(128 - o), 80); c.bezierCurveTo(X(135 - o), 190 + o, X(180), 232 + o, X(262), 236 + o); }); seam((o) => { c.moveTo(X(262 + o), 80); c.lineTo(X(262 + o), 512); });
      const px = X(382); c.save(); c.translate(px, 98); c.fillStyle = '#6897d2'; c.beginPath(); c.moveTo(-66, 0); c.lineTo(66, 0); c.lineTo(63, 112); c.lineTo(0, 138); c.lineTo(-63, 112); c.closePath(); c.fill(); c.strokeStyle = 'rgba(38,62,118,.8)'; c.lineWidth = 6; c.stroke(); c.scale(.87, .9); c.translate(0, 9); c.strokeStyle = '#f0c47e'; c.lineWidth = 5; c.setLineDash([13, 8]); c.stroke(); c.setLineDash([]); c.beginPath(); c.moveTo(-68, 26); c.lineTo(68, 26); c.stroke(); c.restore(); }
    c.fillStyle = '#d98f45'; c.beginPath(); c.arc(530, 42, 17, 0, 7); c.fill(); c.strokeStyle = '#8c4f1c'; c.lineWidth = 4; c.stroke();
    // lower half: a leg
    fade(512, 800, 170, 150, .4); fade(0, 810, 170, 140, .3); fade(1024, 810, 170, 140, .3); seam((o) => { c.moveTo(256 + o, 512); c.lineTo(256 + o, 1024); }); seam((o) => { c.moveTo(768 + o, 512); c.lineTo(768 + o, 1024); });
    c.fillStyle = '#9dc1e8'; c.fillRect(0, 878, w, 62); c.fillStyle = '#e8f1fb'; for (let x = 0; x < w; x += 7) c.fillRect(x, 916 - R() * 22, 5, 40); c.strokeStyle = '#3f67a8'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 876); c.lineTo(w, 876); c.stroke(); c.fillStyle = '#2f4c85'; c.fillRect(0, 942, w, 82);
}
// ------------------------------------------------------------------ outfits. One mapped mesh each: top, sleeves, shorts or skirt
// Canvas 1024x2048. y 0-512: the top, once round her (x 512 = front). Below it: left a sleeve, right plain colours and the collar. y 1024-2048: shorts, or skirt.
const OUTFITS = ['beans', 'tiger', 'sail'];
const TEE = [[1.088, .07, .062], [1.076, .084, .07], [1.055, .118, .078], [1.028, .152, .088], [.985, .168, .1], [.93, .168, .108, 0, .004], [.87, .163, .112, 0, .005], [.82, .164, .114, 0, .004], [.785, .172, .12, 0, .002], [.757, .172, .12], [.742, .158, .108], [.75, .14, .09]];
const teeAt = (y, k) => { let i = 0; while (i < 9 && TEE[i + 1][0] > y) i++; const a = TEE[i], b = TEE[i + 1]; return lerp(a[k] ?? 0, b[k] ?? 0, clamp((a[0] - y) / (a[0] - b[0]), 0, 1)); };
const topY = (y) => clamp((1.09 - y) / .35, .004, .996) * 512, slY = (y) => 516 + clamp((1.07 - y) / .19, 0, 1) * 248, skY = (y) => 1028 + clamp((.76 - y) / .42, 0, 1) * 504;
const swatch = (k) => () => [(544 + 64 * k) / 1024, 1 - 640 / 2048];
const SKIRT = [[.757, .166, .116], [.742, .174, .124], [.68, .196, .15], [.6, .217, .176], [.5, .239, .199], [.42, .255, .215], [.354, .268, .228], [.343, .266, .226], [.35, .257, .217], [.5, .228, .188], [.68, .185, .14], [.742, .162, .112]];

function buildCloth(id) {
  const parts = [], inked = [], add = (g, w, i = true) => { skin(g, w); parts.push(g); if (i) inked.push(g); return g; };
  const teeW = (p) => { const h = sstep(.86, .75, p.y), c = sstep(.84, .95, p.y), sh = sstep(.08, .16, abs(p.x)) * sstep(.93, 1.02, p.y) * .75; return [p.x < 0 ? 'clavR' : 'clavL', c * sh, 'chest', c * (1 - sh), 'spine', max(0, 1 - c - h), 'hips', h]; };
  add(loft(TEE, 38, 26, { pw: 2.1, uv: (u, v, p) => [u, 1 - topY(p.y) / 2048], mod: (p, u) => { const k = sstep(.95, .8, p.y) * sstep(.735, .77, p.y), a = TAU * u, r = 1 + k * (.018 * sin(a * 9 + p.y * 30) + .012 * sin(a * 5 - p.y * 22)); p.x *= r; p.z *= r; } }), teeW);
  const uvAll = (g, f) => { const t = g.attributes.uv, q = f(); for (let i = 0; i < t.count; i++) t.setXY(i, q[0], q[1]); return g; };
  if (id !== 'sail') add(uvAll(tube(Array.from({ length: 17 }, (_, i) => V(-sin(TAU * i / 16) * .073, 1.086 + .008 * cos(TAU * i / 16), -cos(TAU * i / 16) * .066)), () => .0085, 32, 6), swatch(0)), 'chest', false);
  for (const s of [-1, 1]) { const S = s < 0 ? 'R' : 'L', sw = (p) => { const w = sstep(1.06, .99, p.y) * .85 + .15; return ['clav' + S, 1 - w, 'arm' + S, w]; };
    if (id === 'tiger') add(loft([[1.05, .004, .004, s * .13], [1.044, .024, .030, s * .134], [1.02, .043, .05, s * .143], [.98, .052, .056, s * .155], [.93, .051, .053, s * .164], [.89, .046, .048, s * .168], [.87, .038, .04, s * .17]], 18, 11, { uv: swatch(1) }), sw); // bare shoulder
    else add(loft([[1.066, .004, .004, s * .13], [1.06, .03, .036, s * .135], [1.03, .054, .06, s * .146], [.98, .061, .066, s * .158], [.92, .066, .069, s * .168], [.893, .067, .07, s * .171], [.885, .061, .064, s * .171], [.9, .05, .05, s * .17]], 20, 14, { uv: (u, v, p) => [.004 + u * .49, 1 - slY(p.y) / 2048] }), sw); }
  id === 'sail' ? skirtParts(add, uvAll) : shorts(add, uvAll, 1);
  return { geo: mergeGeometries(parts), ink: inked };
}
/** Knee-length shorts. full = denim with seams and threads; else plain, a little slimmer, to go under the dress. */
function shorts(add, uvAll, full) {
  const f = full ? 1 : .8, thin = (rows, g = f) => rows.map(([y, a, b, x = 0]) => [y, a * g, b * g, x * lerp(1, .93, full ? 0 : 1)]), d = full ? 1 : .62;
  add(loft(thin([[.75, .148, .098], [.756, .164, .113], [.73, .167, .117], [.69, .175, .123], [.66, .179, .125], [.64, .165, .108], [.615, .12, .07], [.6, .06, .03], [.597, .003, .003]], full ? 1 : .92), 40 * d, 22 * d, { pw: 2.2, uv: full ? (u, v) => [u, .5 - .25 * clamp((v - .11) / .8, 0, .99)] : swatch(2) }), (p) => { const k = sstep(.64, .54, p.y) * .5 * sstep(.02, .1, abs(p.x)); return ['hips', 1 - k, p.x < 0 ? 'thighR' : 'thighL', k]; });
  for (const s of [-1, 1]) { const S = s < 0 ? 'R' : 'L';
    add(loft(thin([[.72, .004, .004, s * .085], [.7, .065, .09, s * .086], [.655, .0885, .1195, s * .09], [.6, .0955, .1285, s * .093], [.5, .101, .126, s * .1], [.425, .105, .121, s * .106], [.368, .109, .12, s * .11], [.357, .106, .116, s * .11], [.362, .098, .106, s * .108], [.42, .06, .064, s * .098]]), 30 * d, 26 * d, { pw: 2.9, uv: full ? (u, v) => [u, .25 - .25 * clamp(v / .95, .02, .98)] : swatch(2),
      mod: (p, u) => { const k = sstep(.55, .38, p.y), r = 1 + k * .022 * sin(TAU * u * 5 + s); p.x = s * .1 + (p.x - s * .1) * r; p.z *= r; if (s * p.x < .003) p.x = s * .003; } }), (p) => { const k = sstep(.67, .56, p.y); return ['hips', 1 - k, 'thigh' + S, k]; });
    if (full) for (let i = 0; i < 26; i++) { const a = TAU * (i + .3 * sin(i * 7)) / 26, l = .014 + .012 * abs(sin(i * 12.9)), px = max(.006, .11 + sin(a) * .106), pz = cos(a) * .116; add(uvAll(tube([[s * px, .364, pz], [s * (px + .003 * sin(i * 3)), .364 - l * .5, pz * 1.02], [s * (px + .008 * sin(i * 5)), .364 - l, pz * 1.03]], (q) => .0036 * (1 - q * .6), 2, 3), () => [.5, .045]), 'thigh' + S, false); } } // frayed threads
}
function skirtParts(add, uvAll) {
  shorts(add, uvAll, 0);
  const col2 = (p) => { const a = (Math.atan2(p.x, p.z) + TAU) % TAU / TAU * NC, i = Math.floor(a) % NC, f = a - Math.floor(a), j = (i + 1) % NC, h = sstep(.725, .752, p.y), l = sstep(.57, .46, p.y), w = []; if (h > 0) w.push('hips', h); for (const [n, q] of [[i, 1 - f], [j, f]]) { if (q * (1 - h) * (1 - l) > 0) w.push('sk' + n, q * (1 - h) * (1 - l)); if (q * l > 0) w.push('sl' + n, q * l); } return w; };
  const inner = swatch(3)(); add(loft(SKIRT, 60, 24, { uv: (u, v, p) => (v < 7.2 / 11 ? [u, 1 - skY(p.y) / 2048] : inner), mod: (p, u) => { const k = sstep(.74, .42, p.y), a = TAU * u, r = 1 + k * (.045 * cos(a * 9) + .016 * sin(a * 5 + 1)); p.x *= r; p.z *= r; } }), col2);
  // shirt collar: folded down, open in front, with two points
  add(grid(34, 5, (u, v, p) => { const a = lerp(.3, TAU - .3, u), e = min(a, TAU - a) - .3, drop = .034 + .03 * exp(-((e / .4) ** 2)), y = 1.098 - drop * v ** 1.2, rx = max(.071, teeAt(y - .004, 1)) + .008 + .01 * sin(PI * v), rz = max(.063, teeAt(y - .004, 2)) + .010 + .01 * sin(PI * v); p.set(sin(a) * rx, y, cos(a) * rz); }, { uv: (u, v) => [.51 + .48 * u, 1 - lerp(784, 1008, v) / 2048] }), 'chest');
  // waist tie, bow at the back
  add(loft([[.778, .166, .116], [.773, .179, .128], [.755, .182, .131], [.737, .181, .13], [.731, .168, .118]], 34, 6, { pw: 2.1, uv: swatch(4) }), 'hips');
  const z = -.142, flat = (g, k, o) => { const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, o + (P.getZ(i) - o) * k); return g; };
  add(uvAll(blob(V(0, .756, z), V(.02, .021, .017), 10, 8), swatch(4)), 'hips');
  for (const s of [-1, 1]) { add(uvAll(flat(tube([[0, .757, z], [s * .042, .786, z - .008], [s * .084, .79, z - .004], [s * .09, .757, z], [s * .046, .748, z - .006], [0, .755, z]], () => .0125, 16, 7), .75, z), swatch(4)), 'hips');
    add(uvAll(flat(tube([[s * .004, .75, z], [s * .022, .69, z - .034], [s * .034, .62, z - .062], [s * .04, .555, z - .086]], (t) => .008 + .007 * t, 9, 7), .9, z), swatch(4)), (p) => { const k = sstep(.75, .69, p.y), l = sstep(.57, .46, p.y); return l > 0 ? ['sk5', 1 - l, 'sl5', l] : ['hips', 1 - k, 'sk5', k]; }); }
}

/** Prints. (units: drawn in the size of the real thing, wrapped round the back) */
const BOAT = (c) => { c.beginPath(); c.moveTo(.03, -.02); c.lineTo(.03, -.80); c.quadraticCurveTo(.36, -.42, .46, -.02); c.closePath(); c.fill(); c.beginPath(); c.moveTo(-.04, -.02); c.lineTo(-.04, -.66); c.quadraticCurveTo(-.22, -.34, -.34, -.02); c.closePath(); c.fill(); c.beginPath(); c.moveTo(-.44, .06); c.lineTo(.54, .06); c.quadraticCurveTo(.44, .25, .30, .25); c.lineTo(-.24, .25); c.quadraticCurveTo(-.38, .22, -.44, .06); c.fill(); };
const PALM = (c) => { c.lineWidth = .085; c.beginPath(); c.moveTo(.06, .24); c.quadraticCurveTo(-.06, -.1, .02, -.42); c.stroke(); c.lineWidth = .075; for (const [x, y, k] of [[-.40, -.22, -.55], [-.34, -.52, -.68], [.02, -.78, -.7], [.40, -.54, -.70], [.44, -.22, -.55]]) { c.beginPath(); c.moveTo(.02, -.42); c.quadraticCurveTo(x * .6, k, x, y); c.stroke(); } c.beginPath(); c.ellipse(.05, .26, .32, .065, 0, 0, 7); c.fill(); };
const GULL = (c) => { c.lineWidth = .1; c.beginPath(); c.moveTo(-.42, -.02); c.quadraticCurveTo(-.2, -.3, 0, .04); c.quadraticCurveTo(.2, -.3, .42, -.02); c.stroke(); };
function outfitTex(id) {
  return canvasTex(1024, 2048, (c, w) => {
    const rnd = (() => { let s = 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(), sw = (...h) => h.forEach((x, k) => { c.fillStyle = x; c.fillRect(512 + 64 * k, 512, 64, 256); });
    c.lineCap = c.lineJoin = 'round';
    /** draw at (x, y in units) in a band that starts at canvas y0; sx, sy = pixels in a unit */
    const at = (x, y, y0, sx, sy, size, turn, f) => { for (const o of [-1024, 0, 1024]) { c.save(); c.translate(x * sx + o, y0 + y * sy); c.scale(sx, sy); c.rotate(turn); c.scale(size, size); f(c); c.restore(); } };
    const clip = (x, y, a, b, f) => { c.save(); c.beginPath(); c.rect(x, y, a, b); c.clip(); f(); c.restore(); };
    /** the part of the top outside of |x| = half(y) is skin: her shoulders */
    const angle = (y, x) => Math.asin(min(1, (x / teeAt(y, 1)) ** 1.05)) / TAU * 1024;
    if (id === 'beans') { let g = c.createLinearGradient(0, topY(.8), 0, topY(.745)); g.addColorStop(0, '#28386f'); g.addColorStop(1, '#1f2d5f'); c.fillStyle = g; c.fillRect(0, 0, w, 512); c.fillStyle = '#28386f'; c.fillRect(0, 512, 512, 512); c.fillStyle = '#1c2958'; c.fillRect(0, slY(.910), 512, 300); sw('#172350'); }
    if (id === 'tiger') {
      const OR = '#f0761f', BK = '#17100f'; c.fillStyle = OR; c.fillRect(0, 0, w, 512); sw(BK, SKIN_CSS);
      const stripe = (L, T) => { const n = 9, top = [], bot = []; for (let i = 0; i <= n; i++) { const t = i / n, q = T * sin(PI * t) ** .6, m = .010 * sin(t * 7 + L * 90); top.push([(t - .5) * L, m - q * (.55 + .5 * rnd())]); bot.unshift([(t - .5) * L, m + q * (.55 + .5 * rnd())]); } return (c) => { c.beginPath(); [...top, ...bot].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); }; };
      c.fillStyle = BK; clip(0, 0, w, 512, () => { for (let r = 0; r < 6; r++) for (let k = 0; k < 4; k++) { const x = (k + (r % 2) * .5 + (rnd() - .5) * .2) * .225, y = .02 + r * .063, d = rnd(); at(x, y + (rnd() - .5) * .012, 0, 1138, 1463, 1, (x % .9 < .45 ? .26 : -.26) + (rnd() - .5) * .16, stripe(.21 + .06 * d, .0185 + .005 * d)); } });
      const half = (y) => (y < .95 ? 1 : y < .99 ? lerp(.168, .118, ((y - .95) / .04) ** .6) : lerp(.118, .078, ((y - .99) / .1) ** .8)); c.strokeStyle = BK; c.lineWidth = 13;
      for (const m of [1, -1]) { const X = (u) => 512 + m * u, ys = Array.from({ length: 29 }, (_, i) => .948 + i * .0052), F = ys.map((y) => [X(angle(y, half(y))), topY(y)]), Bk = ys.map((y) => [X(512 - angle(y, half(y))), topY(y)]);
        c.fillStyle = SKIN_CSS; c.beginPath(); [...F, ...Bk.slice().reverse()].forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.closePath(); c.fill(); for (const L of [F, Bk]) { c.beginPath(); L.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.stroke(); }
        c.fillStyle = BK; c.fillRect(m > 0 ? X(90) : X(422), topY(1.072), 332, topY(1.054) - topY(1.072)); } // the strap over the shoulder
      c.fillStyle = BK; c.fillRect(0, 0, w, topY(1.076)); c.fillRect(0, topY(.752), w, 40);
    }
    if (id === 'sail') {
      const BL = '#1f50d8', DK = '#173fb4', WH = '#ffffff'; c.fillStyle = BL; c.fillRect(0, 0, w, 2048); sw(DK, SKIN_CSS, '#1a2450', '#163791', '#14318f');
      c.fillStyle = DK; c.fillRect(0, slY(.910), 512, 768 - slY(.910)); c.fillStyle = BL; c.fillRect(512, 768, 512, 256); c.fillStyle = '#e9f0ff'; c.fillRect(512, 990, 512, 34);
      const kinds = [BOAT, PALM, BOAT, GULL]; c.fillStyle = c.strokeStyle = WH;
      const print = (x0, y0, W, HH, sx, sy, cell, n) => clip(x0, y0, W, HH, () => { const rows = Math.ceil(HH / sy / cell); for (let r = 0; r <= rows; r++) for (let k = 0; k < n; k++) { const f = kinds[(k + r * 2) % 4], x = (k + (r % 2) * .5) * (W / sx / n), y = (r + .55) * cell; at(x, y, y0, sx, sy, cell * (f === GULL ? .62 : 1), (f === BOAT ? .14 : .05) * (r % 2 ? 1 : -1), f); } });
      // folds first, then the print on them
      for (let k = 0; k < 9; k++) { const x = (k + .5) / 9 * 1024; const g = c.createLinearGradient(x - 40, 0, x + 40, 0); g.addColorStop(0, 'rgba(14,38,130,0)'); g.addColorStop(.5, 'rgba(14,38,130,.5)'); g.addColorStop(1, 'rgba(14,38,130,0)'); c.fillStyle = g; c.fillRect(x - 40, 1060, 80, 480); } c.fillStyle = WH;
      print(0, 0, 1024, 512, 1138, 1463, .082, 12); print(0, 512, 512, slY(.912) - 512, 1220, 1305, .078, 6); print(0, 1024, 1024, skY(.366) - 1024, 760, 1200, .108, 12);
      c.fillStyle = DK; c.fillRect(0, skY(.363), w, 60); c.strokeStyle = 'rgba(233,240,255,.75)'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, skY(.366)); c.lineTo(w, skY(.366)); c.stroke();
      // open neck, button row
      c.fillStyle = BL; c.fillRect(490, 0, 44, 512); c.fillRect(492, 1024, 40, skY(.366) - 1024); c.strokeStyle = 'rgba(14,34,110,.8)'; c.lineWidth = 4; for (const x of [490, 534]) { c.beginPath(); c.moveTo(x, topY(1.04)); c.lineTo(x, 512); c.moveTo(x, 1024); c.lineTo(x, skY(.366)); c.stroke(); }
      c.fillStyle = WH; for (let y = 1.015; y > .79; y -= .05) { c.beginPath(); c.ellipse(512, topY(y), 9, 11, 0, 0, 7); c.fill(); } for (let y = .7; y > .4; y -= .07) { c.beginPath(); c.ellipse(512, skY(y), 8, 11, 0, 0, 7); c.fill(); }
      c.fillStyle = SKIN_CSS; c.beginPath(); c.moveTo(512 - angle(1.086, .04), 0); c.lineTo(512, topY(1.036)); c.lineTo(512 + angle(1.086, .04), 0); c.fill();
    } else { c.save(); c.translate(0, 1024); paintDenim(c, w); if (id === 'tiger') { c.fillStyle = 'rgba(226,238,250,.42)'; c.fillRect(0, 0, w, 1024); } c.restore(); }
  });
}

/** The skirt: each column is pushed out by the legs, pulled by gravity, wind and her own moves, and hangs from the hinge below. */
function createSkirt(B) {
  const a = new Float32Array(NC).fill(SK0), va = new Float32Array(NC), b = new Float32Array(NC).fill(SK0), vb = new Float32Array(NC), show = new Float32Array(NC), D = SKA.map((q) => [sin(q), cos(q)]), AX = SKA.map((q) => V(-cos(q), 0, sin(q))), P = Array.from({ length: 12 }, () => V()), RAD = [.112, .116, .112, .08, .07, .066], W = .742 - .68;
  /** least angle that lets a column at (o, y) clear a ball */
  const clear = (p, rad, i, o, y) => { const [dx, dz] = D[i], u = p.x * dx + p.z * dz - o, lat = p.x * dz - p.z * dx, h = y - p.y, r2 = rad * rad - lat * lat * .22; if (r2 <= 0) return -9; const L = hypot(u, h); return L < .03 ? -9 : Math.atan2(u, h) + Math.asin(min(1, Math.sqrt(r2) / L)); };
  return {
    reset() { a.fill(SK0); b.fill(SK0); va.fill(0); vb.fill(0); },
    /** g = pull on the cloth in the space of the hips */
    step(dt, t, g, wind, roll, rocket) {
      let n = 0; for (const S of ['R', 'L']) { const th = B['thigh' + S], sh = B['shin' + S], ft = B['foot' + S]; for (const k of [.5, .78, 1.02]) P[n++].copy(sh.position).multiplyScalar(k).applyQuaternion(th.quaternion).add(th.position); const knee = P[n - 1]; for (const k of [.28, .6, 1.1]) P[n++].copy(ft.position).multiplyScalar(k).applyQuaternion(sh.quaternion).applyQuaternion(th.quaternion).add(knee); }
      const down = max(3, -g.y);
      for (let i = 0; i < NC; i++) { const [dx, dz] = D[i], pull = clamp(Math.atan2(g.x * dx + g.z * dz, down), -.6, .75) * (1 - roll), fl = wind * .07 * sin(t * 11 + i * 2.2), air = clamp((g.y + 9.8) * .03, -.15, .5) * (1 - roll);
        let lo = -.05; for (let j = 0; j < 12; j++) if (j % 6 < 3) lo = max(lo, clear(P[j], RAD[j % 6], i, SKR[i], W)); if (rocket > .3) lo = max(lo, .55 + .5 * abs(dz)); lo = min(lo, 1.75);
        const ta = max(lo, SK0 + pull * .8 + air + fl); for (let z = 0; z < 2; z++) { va[i] += ((ta - a[i]) * 190 - va[i] * 13) * dt / 2; a[i] += va[i] * dt / 2; } if (a[i] < lo) { a[i] = lo; va[i] = max(va[i], 0); } if (a[i] > 1.8) { a[i] = 1.8; va[i] = 0; }
      }
      for (let i = 0; i < NC; i++) show[i] = max(a[i], .5 * a[i] + .25 * (a[(i + 1) % NC] + a[(i + NC - 1) % NC]));
      for (let i = 0; i < NC; i++) { const [dx, dz] = D[i], pull = clamp(Math.atan2(g.x * dx + g.z * dz, down), -.8, .9), fl = wind * .13 * sin(t * 11 - 1.1 + i * 2.2), air = clamp((g.y + 9.8) * .04, -.15, .6), o = SKR[i] + SKL * sin(show[i]), y = W - SKL * cos(show[i]);
        let lo = -.4; for (let j = 0; j < 12; j++) if (j % 6 > 1 && P[j].y < y + .03) lo = max(lo, clear(P[j], RAD[j % 6], i, o, y)); lo = min(lo, 1.4); lo = lerp(lo, show[i] - 1.9, roll);
        const tb = max(lo, lerp(SK0 + pull + air + fl, show[i] - 1.8, roll)); for (let z = 0; z < 2; z++) { vb[i] += ((tb - b[i]) * 130 - vb[i] * 8) * dt / 2; b[i] += vb[i] * dt / 2; } if (b[i] < lo) { b[i] = lo; vb[i] = max(vb[i], 0); } b[i] = clamp(b[i], show[i] - 2, show[i] + .7);
        B['sk' + i].quaternion.setFromAxisAngle(AX[i], show[i] - SK0); B['sl' + i].quaternion.setFromAxisAngle(AX[i], b[i] - show[i]); }
    } };
}

// ------------------------------------------------------------------ dough stuck on her
function buildDough() {
  const spots = [['chest', -.07, .95, -.1, .055], ['head', .13, 1.6, -.09, .06], ['thighL', .15, .5, -.09, .05], ['armL', .2, .95, -.03, .04], ['chest', .1, .87, .1, .045], ['hips', -.11, .7, -.11, .045], ['head', -.2, 1.52, .06, .045], ['shinR', -.1, .24, -.05, .038], ['chest', .06, 1.03, -.09, .045], ['thighR', -.17, .45, .05, .042]];
  const o = V(); return spots.map(([b, x, y, z, r], k) => { const c = V(x, y, z), ax = b === 'head' ? HC : V(b === 'chest' || b === 'hips' ? 0 : BP[b].x, y, 0), n = c.clone().sub(ax).normalize(); const g = blob(c, V(r, r, r), 14, 10, (p) => { o.copy(p).sub(c); const h = o.dot(n); o.addScaledVector(n, -h * .2); const a = Math.atan2(o.y, o.x + o.z); o.multiplyScalar(1 + .16 * sin(a * 3 + k)); if (o.y < 0) o.y *= 1 + 1.1 * max(0, cos(a * 5 + k)) ; p.copy(c).add(o); }); g.computeVertexNormals(); return skin(g, b, PAL.dough); });
}

// ------------------------------------------------------------------ face
// Face proportions.
//            open squint lookX lookY | brow height, tilt (+ = worried), arch, right brow extra | mouth half width, corner lift, open, shift, teeth, happy-closed
const FACES = {
  smile: [.9, .95, 0, 0, .1, .05, .5, 0, .082, .027, .033, 0, 1, 0], focus: [.92, .4, 0, 0, -.3, -.5, .35, 0, .06, .011, .011, .005, 1, 0], shock: [1.4, -.3, 0, 0, 1.3, .5, .8, 0, .034, -.010, .062, 0, .45, 0],
  delight: [1.16, .55, 0, 0, .7, .1, .8, 0, .092, .033, .062, 0, .8, 0],
  smug: [.76, .5, .25, 0, 0, -.2, .45, .9, .06, .017, .0, .016, 0, 0], sad: [.9, .1, 0, -.35, .3, 1.1, .1, 0, .044, -.020, 0, 0, 0, 0], laugh: [1, .5, 0, 0, .65, .15, .7, 0, .09, .031, .070, 0, .75, 1],
};
const NF = 14, PX1 = 1024 / (2 * FACE), EX = .083, EY = -.012, MARK = [.137, -.058], SKIN_CSS = '#f5caa8';
let faceBase; // everything that never moves, painted once
const softOn = (c) => (x, y, rx, ry, rgb, a) => { c.save(); c.translate(512 + x * PX1, 512 - y * PX1); c.scale(rx * PX1, ry * PX1); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(.5, `rgba(${rgb},${a * .45})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); };
function paintBase() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const c = cv.getContext('2d'), X = (x) => 512 + x * PX1, Y = (y) => 512 - y * PX1, soft = softOn(c), d = V(), p = V();
  c.fillStyle = SKIN_CSS; c.fillRect(0, 0, 1024, 1024); c.lineCap = 'round';
  for (const s of [1, -1]) { soft(s * .122, -.085, .07, .055, '240,124,104', .34); soft(s * EX, .012, .07, .038, '186,112,78', .3); soft(s * (EX - .038), -.004, .022, .03, '176,100,70', .3); }
  soft(0, .1, .12, .055, '255,230,200', .4); soft(0, -.247, .05, .026, '255,226,198', .4);
  // nose: long and straight, round at the tip
  for (const s of [1, -1]) { soft(s * .022, -.045, .013, .07, '196,116,82', .36); soft(s * .040, -.106, .012, .020, '186,98,70', .5); }
  soft(0, -.13, .045, .016, '176,86,62', .6); soft(0, -.094, .017, .019, '255,244,228', .85); soft(0, -.035, .0085, .07, '255,238,214', .75);
  for (const s of [1, -1]) { c.strokeStyle = 'rgba(134,62,44,.7)'; c.lineWidth = 6; c.beginPath(); c.moveTo(X(s * .010), Y(-.1235)); c.quadraticCurveTo(X(s * .018), Y(-.1165), X(s * .027), Y(-.1215)); c.stroke(); c.strokeStyle = 'rgba(160,80,56,.26)'; c.lineWidth = 5; c.beginPath(); c.moveTo(X(s * .037), Y(-.092)); c.quadraticCurveTo(X(s * .0465), Y(-.106), X(s * .0375), Y(-.1195)); c.stroke(); }
  // beauty mark, her left cheek
  c.fillStyle = 'rgba(92,48,34,.9)'; c.beginPath(); c.ellipse(X(MARK[0]), Y(MARK[1]), 7.2, 7.8, 0, 0, 7); c.fill();
  // the hair starts softly: a shadow along the hairline and a few baby hairs combed sideways
  const at = (a, o) => { hairDir(a, HAIRLINE(a) + o, d); headP(d.x, d.y, d.z, p); return [X(p.x), Y(p.y)]; };
  for (let k = 0; k <= 70; k++) { const q = at(lerp(-1.25, 1.25, k / 70), -.02); soft((q[0] - 512) / PX1, (512 - q[1]) / PX1, .036, .036, '66,34,24', .15); }
  c.strokeStyle = 'rgba(36,20,17,.24)'; c.lineWidth = 1.8; for (let k = 0; k < 18; k++) { const m = k % 2 ? 1 : -1, a = PART + m * (.10 + .95 * k / 18), h = .5 + .5 * sin(k * 12.9898); c.beginPath(); c.moveTo(...at(a, -.02)); c.quadraticCurveTo(...at(a + m * .015, .02 + .02 * h), ...at(a + m * (.05 + .05 * h), .035 + .03 * h)); c.stroke(); }
  return cv;
}
function drawFace(c, f, blink) {
  const [open, squint, lx, ly, bh, bt, ba, br, mw, mc, mo, ms, teeth, happy] = f, X = (x) => 512 + x * PX1, Y = (y) => 512 - y * PX1, U = PX1, soft = softOn(c);
  c.setTransform(1, 0, 0, 1, 0, 0); c.lineCap = c.lineJoin = 'round'; c.drawImage((faceBase ??= paintBase()), 0, 0);
  // mouth numbers first: the cheeks follow the smile
  const my = -.166, M = (x) => X(x + ms), L = -mw, R = mw, cl = my + mc, cr = my + mc + ms * .7, top = my + (mc < 0 ? .010 : 0), bot = top - mo, up = clamp(mc / .027, 0, 1.2);
  if (up > .02) for (const s of [1, -1]) { soft(s * .112, -.079, .040, .025, '255,232,206', .55 * up); const x0 = s * .047, y0 = -.108, x1 = s * (mw + .019) + ms, y1 = my + mc - .006;
    for (const [w, a] of [[18, .05], [11, .07], [5, .09]]) { c.strokeStyle = `rgba(160,82,58,${a * up})`; c.lineWidth = w; c.beginPath(); c.moveTo(X(x0), Y(y0)); c.quadraticCurveTo(X(lerp(x0, x1, .72)), Y(lerp(y0, y1, .28)), X(x1), Y(y1)); c.stroke(); } }
  for (const s of [1, -1]) {
    const E = (x) => X(s * EX) + s * x * U, T = (y) => Y(EY + y), w = .0475, o = open * (1 - blink) * (1 - happy);
    const iy = -.011, oy = .001, lid = lerp(-.013, .033, clamp(o, 0, 1.5)), dn = lerp(-.017, -.034 + squint * .014, clamp(o * 1.5, 0, 1));
    const upper = () => c.bezierCurveTo(E(-w + .017), T(lid * 1.06), E(w - .022), T(lid * 1.2), E(w), T(oy)), lower = () => c.bezierCurveTo(E(w - .015), T(dn), E(-w + .03), T(dn * 1.04), E(-w), T(iy));
    if (happy > .5) { c.strokeStyle = '#1e100d'; c.lineWidth = 13; c.beginPath(); c.moveTo(E(-w), T(-.018)); c.bezierCurveTo(E(-w * .55), T(.026), E(w * .5), T(.032), E(w + .003), T(-.012)); c.stroke(); c.lineWidth = 5; for (const [a, b, d, e] of [[w, -.010, w + .012, -.007], [w * .86, .003, w + .006, .010]]) { c.beginPath(); c.moveTo(E(a), T(b)); c.lineTo(E(d), T(e)); c.stroke(); } }
    else {
      c.save(); c.beginPath(); c.moveTo(E(-w), T(iy)); upper(); lower(); c.closePath(); c.fillStyle = '#fdf6ee'; c.fill(); c.clip();
      const cx = E(-.001) + lx * .014 * U, cy = T(-.001 + ly * .011), r = .0305 * U;
      let g = c.createRadialGradient(cx, cy + r * .4, r * .1, cx, cy, r); g.addColorStop(0, '#80492a'); g.addColorStop(.5, '#57301b'); g.addColorStop(.85, '#321a10'); g.addColorStop(1, '#1c0e09'); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill();
      c.fillStyle = '#0e0605'; c.beginPath(); c.arc(cx, cy, r * .46, 0, 7); c.fill();
      g = c.createLinearGradient(0, T(lid * .9), 0, T(lid * .9 - .024)); g.addColorStop(0, 'rgba(60,26,30,.6)'); g.addColorStop(1, 'rgba(60,26,30,0)'); c.fillStyle = g; c.fillRect(E(0) - 120, T(.08), 240, 260);
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(cx - r * .32, cy - r * .3, r * .24, r * .26, -.4, 0, 7); c.fill(); c.globalAlpha = .75; c.beginPath(); c.arc(cx + r * .4, cy + r * .36, r * .1, 0, 7); c.fill(); c.globalAlpha = 1; c.restore();
      c.strokeStyle = 'rgba(112,58,42,.6)'; c.lineWidth = 4; c.beginPath(); c.moveTo(E(w), T(oy)); lower(); c.stroke();
      // lid fold
      c.strokeStyle = 'rgba(140,74,50,.5)'; c.lineWidth = 4.5; c.beginPath(); c.moveTo(E(-w + .010), T(lid * .62 + .010)); c.bezierCurveTo(E(-w + .028), T(lid * 1.02 + .013), E(w - .02), T(lid * 1.12 + .013), E(w + .006), T(oy + .012)); c.stroke();
      // lash line, thicker outside, with a few short natural lashes
      c.fillStyle = '#1d100d'; c.beginPath(); c.moveTo(E(-w - .001), T(iy - .001)); upper(); c.quadraticCurveTo(E(w + .005), T(oy + .001), E(w + .009), T(oy + .005)); c.bezierCurveTo(E(w - .013), T(lid * 1.2 + .008), E(-w + .017), T(lid * 1.06 + .006), E(-w - .001), T(iy - .001)); c.fill();
      c.strokeStyle = '#1d100d'; c.lineWidth = 3; const q0 = (t, a, b, d, e) => (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * d + t ** 3 * e; for (let k = 0; k < 4; k++) { const t = .70 + k * .08, x = q0(t, -w, -w + .017, w - .022, w), y = q0(t, iy, lid * 1.06, lid * 1.2, oy) + .003, l = .0062 + .0012 * k; c.beginPath(); c.moveTo(E(x), T(y)); c.quadraticCurveTo(E(x + l * .55), T(y + l * .35), E(x + l * (.6 + .08 * k)), T(y + l * (1.05 - .07 * k))); c.stroke(); }
    }
    // brow: thick and nearly straight, soft arch in the outer third
    const by = EY + .0455 + bh * .016 + (s < 0 ? br * .017 : 0), ti = .0065 + bt * .013, ar = ba * .007 - .001, brow = '#24130f', B = (x) => E(x + .004), bg = c.createLinearGradient(B(-.052), 0, B(-.012), 0); bg.addColorStop(0, 'rgba(36,19,15,.25)'); bg.addColorStop(.45, 'rgba(36,19,15,.85)'); bg.addColorStop(1, brow); c.fillStyle = bg; c.beginPath(); c.moveTo(B(-.044), Y(by - .0085 + ti)); c.bezierCurveTo(B(-.018), Y(by - .001 + ti * .5), B(.006), Y(by + .006 + ar), B(.026), Y(by + .0075 + ar)); c.quadraticCurveTo(B(.045), Y(by + .005 + ar * .5), B(.064), Y(by - .013 - ti * .4));
    c.bezierCurveTo(B(.049), Y(by + .0115 + ar), B(.034), Y(by + .0222 + ar), B(.022), Y(by + .0222 + ar)); c.bezierCurveTo(B(.0), Y(by + .0195 + ar * .7 + ti * .3), B(-.026), Y(by + .0135 + ti * .8), B(-.043), Y(by + .0065 + ti)); c.quadraticCurveTo(B(-.050), Y(by - .002 + ti), B(-.044), Y(by - .0085 + ti)); c.fill();
    c.strokeStyle = 'rgba(36,19,15,.3)'; c.lineWidth = 2; for (let k = 0; k < 9; k++) { const q = .18 + .82 * k / 8, x = lerp(-.049, .028, q), y = by + ti * (1 - q) + lerp(.002, .016 + ar, q); c.beginPath(); c.moveTo(B(x), Y(y - .006)); c.lineTo(B(x + .003 + .006 * q), Y(y + .0045 - .001 * q)); c.stroke(); }
  }
  // mouth
  const topL = () => c.bezierCurveTo(M(L * .6), Y(lerp(cl, top, .78)), M(L * .28), Y(top), M(0), Y(top)), topR = () => c.bezierCurveTo(M(R * .28), Y(top), M(R * .6), Y(lerp(cr, top, .78)), M(R), Y(cr));
  const botC = (e) => c.bezierCurveTo(M(R * .84), Y(lerp(cr, bot, .74) - e), M(R * .52), Y(bot - e * 1.1), M(0), Y(bot - e * 1.1)), botD = (e) => c.bezierCurveTo(M(L * .5), Y(bot - e * 1.1), M(L * .84), Y(lerp(cl, bot, .74) - e), M(L), Y(cl));
  soft(ms, bot - .027, .045, .012, '188,104,76', .5);
  if (mo > .004) {
    c.fillStyle = '#db8a80'; c.beginPath(); c.moveTo(M(L - .002), Y(cl)); c.bezierCurveTo(M(L * .6), Y(lerp(cl, top, .8) + .006), M(-.03), Y(top + .0105), M(-.010), Y(top + .0105)); c.quadraticCurveTo(M(0), Y(top + .007), M(.010), Y(top + .0105)); c.bezierCurveTo(M(.03), Y(top + .0105), M(R * .6), Y(lerp(cr, top, .8) + .006), M(R + .002), Y(cr)); botC(.0115); botD(.0115); c.fill();
    c.save(); c.beginPath(); c.moveTo(M(L), Y(cl)); topL(); topR(); botC(0); botD(0); c.closePath(); c.fillStyle = '#5c1820'; c.fill(); c.clip();
    if (mo > .045) { c.fillStyle = '#df7074'; c.beginPath(); c.ellipse(M(0), Y(bot - .003), mw * .55 * U, mo * .34 * U, 0, 0, 7); c.fill(); }
    if (teeth > .05) { const h = min(.034, mo * .93) * teeth, tw = .86; c.fillStyle = '#fffaf0'; c.beginPath(); c.moveTo(M(L * tw), Y(cl + .02)); c.lineTo(M(R * tw), Y(cr + .02)); c.lineTo(M(R * tw), Y(lerp(cr, top, .45) - h * .25)); c.bezierCurveTo(M(R * .72), Y(lerp(cr, top, .82) - h * .8), M(R * .35), Y(top - h), M(0), Y(top - h)); c.bezierCurveTo(M(L * .35), Y(top - h), M(L * .72), Y(lerp(cl, top, .82) - h * .8), M(L * tw), Y(lerp(cl, top, .45) - h * .25)); c.fill();
      c.strokeStyle = 'rgba(190,158,144,.24)'; c.lineWidth = 2; for (const q of [-.43, -.21, 0, .21, .43]) { c.beginPath(); c.moveTo(M(mw * q), Y(top + .02)); c.lineTo(M(mw * q * .985), Y(top - h + .002)); c.stroke(); } }
    c.restore(); soft(ms, bot - .0075, .024, .004, '255,214,200', .7);
  } else { c.fillStyle = '#cc786d'; c.beginPath(); c.ellipse(M(0), Y(top - .0085), mw * .5 * U, .0085 * U, 0, 0, 7); c.fill(); c.strokeStyle = '#7e3630'; c.lineWidth = 8; c.beginPath(); c.moveTo(M(L), Y(cl)); topL(); topR(); c.stroke(); }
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
    const g = c.go; legRun(P, 'R', p, .84 + .16 * k + .14 * g, c.kick); legRun(P, 'L', p + PI, .84 + .16 * k + .14 * g, c.kick); off(P, (.022 + .02 * g) * cos(p), (.085 + .05 * g) * (1 - up ** 1.4), 0, 1);
    R(P, 'hips', .1 + .05 * k, .26 * s, .1 * cos(p)); R(P, 'spine', .07, -.22 * s, -.09 * cos(p)); R(P, 'chest', .05 + .04 * s2, -.36 * s, -.06 * cos(p)); R(P, 'neck', -.1, .16 * s, .02 * cos(p)); R(P, 'head', -.1 - .06 * s2, .15 * s, (.05 + .12 * g) * cos(p));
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
  idle(P, c) { const t = c.t, b = sin(t * 2.1), sw = sin(t * 1.05); off(P, .022 + .006 * sw, 0, 0, 1); // weight on her left leg, beans held up with pride
    R(P, 'hips', 0, .1, .055 + .012 * sw); R(P, 'spine', -.02 + .012 * b, -.03, -.05); R(P, 'chest', -.05 - .018 * b, -.08, -.03 - .015 * sw); R(P, 'neck', .02, 0, .03); R(P, 'head', .015 + .02 * b, .04 + .04 * sin(t * .7), .1 + .02 * sw);
    R(P, 'thighL', -.02, -.1, -.03 - .012 * sw); R(P, 'shinL', .04); R(P, 'footL', -.02, .22, -.03); R(P, 'thighR', -.13, -.3, -.13); R(P, 'shinR', .24); R(P, 'footR', -.11, -.15, .07);
    const up = .05 * max(0, sin(t * 1.05 + .5)) ** 3; R(P, 'clavR', 0, 0, -.3 - .03 * b); R(P, 'armR', -1.62 - up, -1.02, 0); R(P, 'foreR', -.98 - up, 0, 0); R(P, 'handR', 1.0 + up, .1, 0); R(P, 'thumbR', 0, 0, 0);
    R(P, 'clavL', 0, 0, .1 + .03 * b); R(P, 'armL', .42, 0, .72 + .015 * b); R(P, 'foreL', -1.5, -1.15, 0); R(P, 'handL', -.1, .5, .35); },
  dance(P, c) { const bt = c.t * TAU * 1.05, s = sin(bt), h = sin(bt * .5), hop = abs(sin(bt)), side = c.t * 1.05 % 8 < 4 ? 1 : -1; // hips swing, arms wave, beans go round
    off(P, .06 * s, .06 * (1 - hop) * 0 + .035 * hop, 0, 1); R(P, 'hips', .06, .3 * h, .2 * s); R(P, 'spine', 0, -.2 * h, -.18 * s); R(P, 'chest', -.05, -.3 * h, -.16 * s); R(P, 'neck', 0, .1 * h, .08 * s); R(P, 'head', -.04 + .1 * cos(bt * 2), .1 * h, .2 * s);
    const kR = max(0, s), kL = max(0, -s); R(P, 'thighR', -.25 - .95 * kR, -.3, -.14 - .16 * s); R(P, 'shinR', .4 + 1.15 * kR); R(P, 'footR', -.12 + .5 * kR, 0, .08); R(P, 'thighL', -.25 - .95 * kL, .3, .14 - .16 * s); R(P, 'shinL', .4 + 1.15 * kL); R(P, 'footL', -.12 + .5 * kL, 0, -.08);
    const r = bt * 2; R(P, 'clavR', 0, 0, -.35); R(P, 'armR', -.35, -.2, -2.1 + .3 * s); R(P, 'foreR', -.75 + .35 * sin(r), 1.2 + .3 * cos(r), 0); R(P, 'handR', .4 * cos(r), 0, .4 * sin(r));
    R(P, 'clavL', 0, 0, .25); if (side > 0) { R(P, 'armL', -.35, .2, 1.95 + .45 * s); R(P, 'foreL', -.75 + .35 * s, -1.2, 0); R(P, 'handL', 0, 0, .5 * s); } else { R(P, 'armL', .42, 0, .8); R(P, 'foreL', -1.5, -1.15, 0); R(P, 'handL', -.1, .5, .35); } },
  sad(P, c) { const b = sin(c.t * 1.5), k = max(0, sin(c.t * 1.2)) ** 6; off(P, 0, 0, 0, 1); R(P, 'hips', .1); R(P, 'spine', .15 + .03 * b); R(P, 'chest', .17 + .04 * b); R(P, 'neck', .04); R(P, 'head', .02 - .03 * b, .12 * sin(c.t * .6), .1);
    R(P, 'thighR', -.2, .12, 0); R(P, 'shinR', .3); R(P, 'footR', -.2); R(P, 'thighL', -.16 - .3 * k, -.12, 0); R(P, 'shinL', .24 + .15 * k); R(P, 'footL', -.18 + .1 * k);
    R(P, 'clavR', 0, .15, .1); R(P, 'armR', -.38, 0, -.14); R(P, 'foreR', -.22); R(P, 'handR', -.1); R(P, 'clavL', 0, -.15, -.1); R(P, 'armL', -.38 + .04 * b, 0, .14); R(P, 'foreL', -.2); },
};
const ARM_R = ['clavR', 'armR', 'foreR', 'handR', 'thumbR'], BLEND = { run: .16, boss: .25, jump: .09, roll: .08, fly: .25, idle: .35, dance: .3, sad: .45 }, STATE_FACE = { run: 'smile', boss: 'focus', jump: 'laugh', roll: 'focus', fly: 'laugh', idle: 'smile', dance: 'laugh', sad: 'sad' };

let shared; // geometry and fixed materials, made once
function parts() {
  if (shared) return shared; const head = skin(buildHead(), 'head'), hair = buildHair(), body = buildBody(), dough = buildDough();
  const hulls = (res, drop) => { RES = res; const core = [skin(buildHead(), 'head'), ...buildHair().ink, ...buildBody().ink], g = OUTFITS.map((id) => { const q = mergeGeometries([...core, ...buildCloth(id).ink]); for (const a of drop) q.deleteAttribute(a); return q; }); RES = 1; return g; };
  const inks = hulls(.72, ['uv', 'color']), shades = hulls(.32, ['normal', 'uv', 'color']), outfits = Object.fromEntries(OUTFITS.map((id, i) => [id, { cloth: buildCloth(id).geo, ink: inks[i], shade: shades[i], tex: outfitTex(id) }]));
  return (shared = { outfits, head, hair: hair.geo, body: body.geo, dough: mergeGeometries(dough), doughN: dough[0].index.count, nDough: dough.length, haloTex: canvasTex(256, 256, (c) => { const q = c.createRadialGradient(128, 128, 0, 128, 128, 128); q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(.35, 'rgba(255,255,255,.5)'); q.addColorStop(.7, 'rgba(255,255,255,.12)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, 256, 256); }), rocket: buildRocket(), magnet: buildMagnet(), choco: buildChoco(), pop: popGeo(), flame: buildFlame() });
}
/** The shared outline material of a given width, borrowed from ink(). */
const inkMaterial = (w, c) => ink(new THREE.Mesh(new THREE.BufferGeometry()), w, c).children[0].material;

const BALL = [['head', 0, .25, .012, .275], ['bun', 0, .08, -.05, .125], ['chest', 0, .06, -.03, .13], ['hips', 0, -.03, -.02, .14], ['footR', 0, 0, 0, .06], ['footR', 0, -.03, .11, .025], ['shinR', 0, 0, 0, .06], ['handR', 0, -.04, 0, .05]];
const INK = col(PAL.ink), GOLD = col(0xffb52e).multiplyScalar(1.7);

export function createHero() {
  const G = parts(), group = new THREE.Group(), lean = new THREE.Group(), rig = new THREE.Group(), tumble = new THREE.Group(), model = new THREE.Group(); group.name = 'hero'; rig.rotation.y = PI;
  group.add(lean); lean.add(rig); rig.add(tumble); tumble.add(model);
  const B = {}, list = BONES.map(([n, p, x, y, z]) => { const b = (B[n] = new THREE.Bone()); b.name = n; b.rotation.order = 'YXZ'; b.position.set(x, y, z); if (p) { b.position.sub(BP[p]); B[p].add(b); } else model.add(b); return b; });
  group.updateMatrixWorld(true); const skel = new THREE.Skeleton(list);
  const skinned = (g, m, sh = true) => { const s = new THREE.SkinnedMesh(g, m); s.castShadow = false; s.receiveShadow = sh; s.frustumCulled = false; model.add(s); s.updateMatrixWorld(true); s.bind(skel); return s; };

  // --- face canvas
  const fc = document.createElement('canvas'); fc.width = fc.height = 1024; const fx = fc.getContext('2d'), ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace; ft.anisotropy = 8;
  const face = { cur: Float32Array.from(FACES.smile), to: Float32Array.from(FACES.smile), name: 'smile', over: null, overT: 0, blink: 0, next: 1.6, blinkT: -1, look: V(), lookTo: V(), lookNext: 1, dirty: true, drawn: new Float32Array(NF + 1) };
  drawFace(fx, face.cur, 0); ft.needsUpdate = true;
  const headMat = toon(0xffffff, { map: ft, rim: .3, rimColor: 0xffd9b8 }), rimC = headMat.onBeforeCompile; headMat.customProgramCacheKey = () => 'rimface';
  headMat.onBeforeCompile = (s) => { rimC(s); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float wh = smoothstep(0.62, 0.86, diffuseColor.b); outgoingLight = mix(outgoingLight, max(outgoingLight, diffuseColor.rgb * 0.93), wh);\n#include <opaque_fragment>'); }; // eyes and teeth stay bright in shade
  const headM = skinned(G.head, headMat);
  const bodyM = skinned(G.body, toon(0xffffff, { own: true, vertexColors: true, rim: .38, rimColor: 0xffe0c4 })), hairM = skinned(G.hair, toon(0xffffff, { own: true, vertexColors: true, rim: .4, rimColor: 0x9a6a70 })), clothM = skinned(G.outfits.beans.cloth, toon(0xffffff, { map: G.outfits.beans.tex, rim: .24, rimColor: 0xf6e6dc }));
  const outline = new THREE.MeshBasicMaterial({ side: THREE.BackSide }), im = inkMaterial(.0105, PAL.ink); outline.onBeforeCompile = im.onBeforeCompile; outline.customProgramCacheKey = im.customProgramCacheKey; outline.color.copy(INK); const inkM = skinned(G.outfits.beans.ink, outline, false); // own copy: it turns gold in the chocolate rush
  const sh = skinned(G.outfits.beans.shade, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), false); sh.castShadow = true; sh.onBeforeShadow = () => sh.geometry.setDrawRange(0, Infinity); sh.onBeforeRender = () => sh.geometry.setDrawRange(0, 0); // coarse body, drawn for the shadow only
  clothM.onBeforeRender = (r) => { if (G.warm) return; G.warm = true; for (const id of OUTFITS) r.initTexture(G.outfits[id].tex); }; // all outfits are on the card from the first picture, so a change costs nothing
  const gild = [headMat, bodyM.material, hairM.material, clothM.material];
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
  const c = { kick: 1.75, t: 0, st: 0, ph: 0, k: .5, go: 0 }, A = { whip: 9, hit: 9, land: 9, lane: 9, cheer: 9 }; let state = 'idle', blendT = 1, whipSide = -1, laneDir = 1, spin = 0, rollK = 0, sq = 0, sqV = 0, lz = 0, wrist = 1, first = true;
  const spring = () => ({ x: 0, y: 0, vx: 0, vy: 0 }), S = { bun: spring(), hoopR: spring(), hoopL: spring(), wispR: spring(), wispL: spring(), wispB: spring() }, KS = { bun: [230, 9, .42], hoopR: [150, 3.2, 1], hoopL: [140, 3.2, 1], wispR: [120, 5, .7], wispL: [105, 5, .7], wispB: [130, 5, .8] };
  let outfit = 'beans'; const skirt = createSkirt(B);
  const hp = V(), hv = V(), acc = V(), pv = V(), grav = V(), gw = V(), gp = V(), gLast = V(), shift = V(), inv = new THREE.Matrix4(), hand = new THREE.Matrix4(), hq = new THREE.Quaternion(), lookQ = new THREE.Quaternion(), M = new THREE.Matrix4(), foot = [[-.097, 0, .13], [-.097, 0, -.05], [.097, 0, .13], [.097, 0, -.05]].map((a) => V(...a)), cen = V(0, .72, .1);
  const arm = { a: 0, a0: 0, w: 0, w0: 0 }, wa = new Float32Array(NODE), wr = new Float32Array(NODE), wa0 = new Float32Array(NODE), wr0 = new Float32Array(NODE);
  const whip = { w: 0, w0: 0, tau: 0, at(s, len, b, h, o) { // where each part of the bean is during the crack; the tip arrives last
    const i = Math.round(s * (NODE - 2)) + 1, a = (wa[i] = lerp(wa0[i], whipSide * -1.45, sstep(-.005, .135, whip.tau - s * .034))), r = s * len * 1.4 * (wr[i] = lerp(wr0[i], 1, sstep(0, .085, whip.tau))); o.set(h.x + sin(a) * r, lerp(h.y, .82 + (b - 3) * .035, sstep(0, .8, s)) + .09 * sin(s * 7 - whip.tau * 46) * s + .1 * sin(PI * s), h.z - cos(a) * r); if (o.y < .05) o.y = .05; } };

  const hero = { group, whipTip,
    get state() { return state; },
    set(s) { if (!POSES[s] || s === state) return hero; from.set(cur); blendT = 0; c.st = 0; if (s === 'jump') { sqV += 5.5; } if (s === 'idle' || s === 'dance') c.t = 0; if (s === 'roll') sqV -= 3; state = s; hero.face(STATE_FACE[s]); return hero; },
    act(n) { if (n === 'whip') { const again = A.whip < .4 ? 1 : 0; whipSide = -whipSide; arm.w0 = again * arm.w; whip.w0 = again * whip.w; arm.a0 = arm.w0 > .1 ? arm.a : whipSide * 1.9; for (let i = 0; i < NODE; i++) { wa0[i] = whip.w0 > .1 ? wa[i] : whipSide * (arm.w0 > .1 ? 1.45 : 2.35); wr0[i] = whip.w0 > .1 ? wr[i] : .55; } A.whip = 0; if (!on.choco) mood('smug', .4); } else if (n === 'hit') { A.hit = 0; sqV -= 6; mood('shock', .8); } else if (n === 'land') { A.land = 0; sqV -= 7.5; } else if (n === 'laneL' || n === 'laneR') { A.lane = 0; laneDir = n === 'laneL' ? 1 : -1; sqV += 1.5; } else if (n === 'cheer') { A.cheer = 0; sqV -= 4; mood('laugh', 1); } return hero; },
    get outfit() { return outfit; },
    /** 'beans' | 'tiger' | 'sail' */
    setOutfit(id) { const o = G.outfits[id]; if (!o || id === outfit) return hero; outfit = id; clothM.geometry = o.cloth; clothM.material.map = o.tex; inkM.geometry = o.ink; sh.geometry = o.shade; skirt.reset(); c.kick = id === 'sail' ? 1.1 : 1.75; /* heels stay under the hem */ return hero; },
    face(e) { if (FACES[e]) { face.name = e; if (!face.over) face.to.set(FACES[e]); } return hero; },
    setMega(v) { on.mega = v ? 1 : 0; return hero; }, setShield(v) { on.shield = v ? 1 : 0; if (v && !shield) group.add((shield = makeShield())); return hero; }, setMagnet(v) { on.magnet = v ? 1 : 0; if (v && !magnet) group.add((magnet = makeMagnet())); return hero; }, setRocket(v) { on.rocket = v ? 1 : 0; if (v && !rocket) rig.add((rocket = makeRocket())); return hero; },
    setChoco(v) { on.choco = v ? 1 : 0; if (v && !choco) { group.add((choco = makeChoco())); halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: G.haloTex, color: 0xffb43c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); group.add(halo); halo.onBeforeRender = (r, sc, cam) => { const e = halo.matrixWorld.elements; V0.set(e[12], e[13], e[14]).sub(cam.position).setLength(.7); e[12] += V0.x; e[13] += V0.y; e[14] += V0.z; }; } /* always behind her, from any side */ if (v) { sqV += 4; mood('delight', 1e9); } else if (face.over === 'delight') face.overT = 0; return hero; },
    setBlink(v) { on.blink = v ? 1 : 0; rig.visible = beans.mesh.visible = true; return hero; }, setDough(v) { const n = Math.round(clamp(v, 0, 1) * G.nDough); if (n > doughG.n) sqV -= 2; doughG.n = n; doughM.visible = doughInk.visible = n > 0; G.dough.setDrawRange(0, n * G.doughN); return hero; },
    reset() { for (const n in on) on[n] = k[n] = 0; hero.setBlink(false).setDough(0); for (const n in A) A[n] = 9; state = 'idle'; blendT = 1; spin = rollK = sq = sqV = lz = 0; c.t = c.st = c.ph = 0; face.over = null; hero.face('smile'); whipSide = -1; beans.reset(); skirt.reset(); first = true; return hero; },
    dispose() { ft.dispose(); headM.material.dispose(); bodyM.material.dispose(); hairM.material.dispose(); clothM.material.dispose(); beans.mesh.geometry.dispose(); beans.mat.dispose(); skel.dispose(); group.removeFromParent(); },
    update(dt, t, { speed = 12 } = {}) {
      dt = min(dt, .05); if (dt <= 0) return; c.t += dt; c.st += dt; c.k = clamp((speed - 9) / 16, 0, 1); c.ph = (c.ph + dt * TAU * (1.5 + .055 * clamp(speed, 4, 32)) * (1 + .1 * k.choco)) % TAU; c.go = k.choco; for (const n in A) A[n] += dt;
      // 1. pose of the state, blended from where she was
      rest(tgt); POSES[state](tgt, c); blendT = min(1, blendT + dt / BLEND[state]); if (blendT < 1) mix(from, tgt, sstep(0, 1, blendT), cur); else cur.set(tgt); out.set(cur);
      // 2. one-shots on top
      if (A.whip < .46) { const u = A.whip, w = (arm.w = lerp(arm.w0, 1, sstep(0, .035, u)) * sstep(.46, .22, u)), a = (arm.a = lerp(arm.a0, whipSide * -1.15, sstep(0, .13, u))), sn = lerp(arm.w0, 1, sstep(.02, .12, u)); rest(tmp); R(tmp, 'clavR', 0, -a * .18, -.15); R(tmp, 'armR', -1.5 - .1 * sin(u * 20), -clamp(a, -.75, 1.75) - .1, 0); R(tmp, 'foreR', lerp(-1.1, -.12, sn)); R(tmp, 'handR', lerp(-.4, .35, sn)); R(tmp, 'thumbR', 0, .5, 0); mixB(out, tmp, w, ARM_R); add(out, 'chest', .16 * w * sn, -a * .34 * w, 0); add(out, 'spine', .06 * w, -a * .2 * w, 0); add(out, 'head', -.08 * w, a * .4 * w, 0); add(out, 'armL', .5 * w * sin(a), 0, .55 * w); }
      if (A.hit < .7) { const u = A.hit, w = sstep(0, .06, u) * sstep(.7, .3, u), j = sin(u * 34) * exp(-u * 4); add(out, 'chest', -.45 * w, .3 * j, .2 * j); add(out, 'head', .3 * w, -.35 * j, .35 * j); add(out, 'armL', -1.1 * w, 0, 1.2 * w); add(out, 'armR', -.7 * w, 0, -.9 * w); add(out, 'hips', -.15 * w, 0, .15 * j); }
      if (outfit === 'sail' && state === 'sad') { add(out, 'armR', 0, 0, -.2 * blendT); add(out, 'armL', 0, 0, .2 * blendT); } // hands stay outside the skirt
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
      if (rollK > .01) { tumble.updateMatrixWorld(true); inv.copy(rig.matrixWorld).invert(); let lo = 9; for (const [b, x, y, z, r0] of BALL) { pv.set(x, y, z).applyMatrix4(B[b].matrixWorld).applyMatrix4(inv); lo = min(lo, pv.y - r0 * .74); } tumble.position.y -= (lo - .01) * rollK; } // the ball touches the floor all the way round
      hip.position.y += hop;
      // 5. things that hang and bounce: driven by what the head feels
      group.updateMatrixWorld(true); inv.copy(group.matrixWorld).invert(); gp.setFromMatrixPosition(group.matrixWorld); if (first) gLast.copy(gp); shift.copy(gp).sub(gLast); gLast.copy(gp); if (shift.lengthSq() > 4) shift.set(0, 0, 0); hq.setFromRotationMatrix(M.extractRotation(inv)); shift.applyQuaternion(hq).multiplyScalar(inv.getMaxScaleOnAxis());
      pv.set(0, .25, 0).applyMatrix4(B.head.matrixWorld).applyMatrix4(inv); if (first) { hp.copy(pv); hv.set(0, 0, 0); } acc.copy(pv).sub(hp).add(shift).divideScalar(dt); hp.copy(pv); grav.copy(acc).sub(hv).divideScalar(dt).clampLength(0, 45); hv.copy(acc);
      grav.multiplyScalar(-.32).add(V0.set(0, -9.8, (state === 'run' || state === 'boss' || state === 'fly' ? .16 * min(speed, 20) : 0))); gw.copy(grav); M.multiplyMatrices(inv, B.head.matrixWorld).extractRotation(M); hq.setFromRotationMatrix(M).invert(); grav.applyQuaternion(hq); // now in the head's own space
      for (const n in S) { const s = S[n], [st, da, am] = KS[n], tx = n[0] === 'h' ? Math.atan2(-grav.z, -grav.y) : clamp(-grav.z * .045 + (grav.y + 9.8) * .03, -.8, .8) * am, ty = n[0] === 'h' ? clamp(Math.atan2(grav.x, max(2, -grav.y)), -.7, .7) : clamp(grav.x * .045, -.7, .7) * am, tX = clamp(tx, -1.1, 1.1); for (let z = 0; z < 2; z++) { s.vx += ((tX - s.x) * st - s.vx * da) * dt / 2; s.vy += ((ty - s.y) * st - s.vy * da) * dt / 2; s.x = clamp(s.x + s.vx * dt / 2, -1.3, 1.3); s.y = clamp(s.y + s.vy * dt / 2, -1, 1); } B[n].rotation.set(s.x, 0, s.y); }
      if (outfit === 'sail') { hq.setFromRotationMatrix(M.multiplyMatrices(inv, B.hips.matrixWorld).extractRotation(M)).invert(); skirt.step(dt, c.t, gw.applyQuaternion(hq), state === 'run' || state === 'boss' ? .5 + .5 * c.k : state === 'fly' ? .8 : 0, rollK, k.rocket); }
      const bs = 1 + clamp(S.bun.vx * .008, -.08, .08); B.bun.scale.set(1 / bs, bs, 1 / bs);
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
  let facing = true; headM.onBeforeRender = (r, sc, cam) => { V0.set(0, 0, 1).transformDirection(B.head.matrixWorld); pv.setFromMatrixPosition(B.head.matrixWorld).sub(cam.position); facing = V0.dot(pv) < .25; }; // no need to paint a face nobody sees
  function faceUpdate(dt) {
    if (face.over && (face.overT -= dt) <= 0) { if (on.choco) mood('delight', 1e9); else { face.over = null; face.to.set(FACES[face.name]); } }
    if (face.blinkT < 0 && (face.next -= dt) < 0 && face.over !== 'shock') { face.blinkT = 0; face.next = Math.random() < .2 ? .22 : 1.8 + Math.random() * 2.6; } if (face.blinkT >= 0) { face.blinkT += dt; const u = face.blinkT; face.blink = u < .06 ? u / .06 : u < .085 ? 1 : max(0, 1 - (u - .085) / .1); if (u > .19) { face.blinkT = -1; face.blink = 0; } }
    if ((face.lookNext -= dt) < 0) { face.lookNext = .7 + Math.random() * 1.8; Math.random() < .55 ? face.lookTo.set(0, 0, 0) : face.lookTo.set((Math.random() - .5) * 1.5, (Math.random() - .4) * .9, 0); } face.look.lerp(face.lookTo, 1 - exp(-26 * dt));
    let d = 0; const f = face.cur; for (let i = 0; i < NF; i++) f[i] = damp(f[i], face.to[i], 20, dt); if (!facing) return; const lx = f[2], ly = f[3]; f[2] += face.look.x * .7; f[3] += face.look.y * .7; const bl = face.blink * (1 - f[13]);
    for (let i = 0; i < NF; i++) d = max(d, abs(f[i] - face.drawn[i]) * (i >= 8 && i <= 11 ? 14 : 1)); d = max(d, abs(bl - face.drawn[NF])); if (d > .02) { drawFace(fx, f, bl); ft.needsUpdate = true; face.drawn.set(f); face.drawn[NF] = bl; } f[2] = lx; f[3] = ly;
  }
  return hero;
}
