// Shared by the hero's files: bones, and tools that build smooth skinned geometry.
// The model faces +z (the right hand is at -x).
import * as THREE from 'three';
import { clamp, lerp } from '../shared/look.js';

export const { sin, cos, exp, abs, max, min, PI, hypot, sign } = Math, TAU = PI * 2;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const col = (h) => new THREE.Color(h);

// ------------------------------------------------------------------ skeleton (bind pose: standing, arms down)
export const HC = V(0, 1.41, 0.012); // centre of the head ball
export const BONES = [
  ['hips', null, 0, .68, 0], ['spine', 'hips', 0, .78, 0], ['chest', 'spine', 0, .9, 0], ['neck', 'chest', 0, 1.08, -.005], ['head', 'neck', 0, 1.16, 0],
  ['clavR', 'chest', -.05, 1.02, 0], ['armR', 'clavR', -.158, 1.012, 0], ['foreR', 'armR', -.172, .8, 0], ['handR', 'foreR', -.18, .605, 0], ['thumbR', 'handR', -.165, .588, .03],
  ['clavL', 'chest', .05, 1.02, 0], ['armL', 'clavL', .158, 1.012, 0], ['foreL', 'armL', .172, .8, 0], ['handL', 'foreL', .18, .605, 0],
  ['thighR', 'hips', -.088, .62, 0], ['shinR', 'thighR', -.095, .335, 0], ['footR', 'shinR', -.097, .07, 0],
  ['thighL', 'hips', .088, .62, 0], ['shinL', 'thighL', .095, .335, 0], ['footL', 'shinL', .097, .07, 0],
  ['bun', 'head', 0, 1.615, -.115], ['hoopR', 'head', -.216, 1.332, 0], ['hoopL', 'head', .216, 1.332, 0],
  ['wispR', 'head', -.17, 1.55, .12], ['wispL', 'head', .17, 1.55, .12], ['wispB', 'head', 0, 1.25, -.18],
];
export const NB = BONES.length; // the bones that poses move. After them: the skirt of the `sail` outfit, 10 columns round the waist with a hinge half way down
export const NC = 10, SKA = Array.from({ length: NC }, (_, i) => TAU * i / NC), SKR = SKA.map((a) => 1 / hypot(sin(a) / .172, cos(a) / .122)), SK0 = .25, SKL = .24;
SKA.forEach((a, i) => { const q = SKR[i], e = q + SKL * sin(SK0); BONES.push(['sk' + i, 'hips', sin(a) * q, .742, cos(a) * q], ['sl' + i, 'sk' + i, sin(a) * e, .742 - SKL * cos(SK0), cos(a) * e]); });
// hair that hangs, and a chin that follows the mouth (beards)
BONES.push(['jaw', 'head', 0, 1.25, .1], ['locL', 'head', .19, 1.4, -.02], ['locR', 'head', -.19, 1.4, -.02], ['locB', 'head', 0, 1.36, -.19], ['locB2', 'locB', 0, 1.14, -.21], ['tail1', 'head', 0, 1.52, -.24], ['tail2', 'tail1', 0, 1.3, -.33]);
export const BI = Object.fromEntries(BONES.map((b, i) => [b[0], i])), BP = Object.fromEntries(BONES.map((b) => [b[0], V(b[2], b[3], b[4])]));

// ------------------------------------------------------------------ geometry tools
/** Smooth surface from fn(u,v,out). Normals come from the function itself, so seams never show. */
export const sidesAt = (n) => (RES < 1 ? max(RES < .5 ? 3 : 5, Math.round(n * RES)) : n);
let RES = 1; /* detail; outline and shadow are built with less */ export const atRes = (r, f) => { const o = RES; RES = r; try { return f(); } finally { RES = o; } }, res = () => RES;
export function grid(nu, nv, fn, o = {}) {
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
export const cat = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
export const rowAt = (rows, v, k) => { const f = v * (rows.length - 1), i = min(rows.length - 2, Math.floor(f)), g = (n) => rows[clamp(n, 0, rows.length - 1)][k] ?? 0; return cat(g(i - 1), g(i), g(i + 1), g(i + 2), f - i); };
/** Rings stacked from top to bottom: [y, rx, rz, cx, cz]. pw = squareness. */
export const loft = (rows, nu, nv, o = {}) => { const e = 2 / (o.pw ?? 2); return grid(nu, nv, (u, v, p) => {
  const a = TAU * (u - .5), s = sin(a), c = cos(a), y = rowAt(rows, v, 0), rx = rowAt(rows, v, 1), rz = rowAt(rows, v, 2);
  p.set(rowAt(rows, v, 3) + sign(s) * abs(s) ** e * rx, y, rowAt(rows, v, 4) + sign(c) * abs(c) ** e * rz); o.mod?.(p, u, v); }, o); };
export const blob = (c, r, nu = 14, nv = 10, mod) => grid(nu, nv, (u, v, p) => { const a = TAU * u, b = PI * v; p.set(c.x + sin(b) * sin(a) * r.x, c.y + cos(b) * r.y, c.z + sin(b) * cos(a) * r.z); mod?.(p); });
/** Tube along points, radius rad(t); closed ends when the radius goes to 0. */
export function tube(pts, rad, seg = 12, sides = 7) {
  if (RES < 1) { seg = max(2, Math.round(seg * RES)); sides = sidesAt(sides); }
  const crv = new THREE.CatmullRomCurve3(pts.map((p) => (p.isVector3 ? p : V(...p)))), P = [], N = [], B = [], T = crv.getTangent(0), t0 = V(); let n = V(0, 1, 0); if (abs(T.y) > .9) n.set(1, 0, 0); n.addScaledVector(T, -n.dot(T)).normalize();
  for (let i = 0; i <= seg; i++) { crv.getPoint(i / seg, t0); P.push(t0.clone()); const t = crv.getTangent(i / seg); n = n.clone().addScaledVector(t, -n.dot(t)).normalize(); N.push(n); B.push(V().crossVectors(t, n)); }
  const pos = [], nor = [], uv = [], idx = [], d = V();
  for (let i = 0; i <= seg; i++) for (let j = 0; j <= sides; j++) { const a = TAU * j / sides, r = rad(i / seg); d.copy(N[i]).multiplyScalar(cos(a)).addScaledVector(B[i], sin(a)); pos.push(P[i].x + d.x * r, P[i].y + d.y * r, P[i].z + d.z * r); nor.push(d.x, d.y, d.z); uv.push(.5, .5); if (i < seg && j < sides) { const q = i * (sides + 1) + j, s = q + sides + 1; idx.push(q, q + 1, s, q + 1, s + 1, s); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
/** Move the points of a finished part with f(p) in place; the normals follow. */
export function bend(g, f) {
  const P = g.attributes.position, N = g.attributes.normal, p = V(), a = V(), b = V(), c = V(), o = V(), n = V(), E = 1e-3, d = (q, x, y, z) => f(q.copy(o).add(p.set(x, y, z)));
  for (let i = 0; i < P.count; i++) { o.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i); const x0 = d(a, -E, 0, 0).x, x1 = a.y, x2 = a.z; d(a, E, 0, 0); a.set(a.x - x0, a.y - x1, a.z - x2); const y0 = d(b, 0, -E, 0).x, y1 = b.y, y2 = b.z; d(b, 0, E, 0); b.set(b.x - y0, b.y - y1, b.z - y2); const z0 = d(c, 0, 0, -E).x, z1 = c.y, z2 = c.z; d(c, 0, 0, E); c.set(c.x - z0, c.y - z1, c.z - z2);
    const X = n.x, Y = n.y, Z = n.z; n.copy(p.crossVectors(b, c)).multiplyScalar(X).addScaledVector(p.crossVectors(c, a), Y).addScaledVector(p.crossVectors(a, b), Z).normalize(); f(o); P.setXYZ(i, o.x, o.y, o.z); N.setXYZ(i, n.x, n.y, n.z); }
  return g;
}
/** Smooth value from a table [[at, value, value...]] that goes down */
export const table = (T, k = 1) => (y) => { let i = 0; while (i < T.length - 2 && T[i + 1][0] > y) i++; return lerp(T[i][k], T[i + 1][k], sstep(T[i][0], T[i + 1][0], y)); };
export const finger = (r) => (t) => r * (t < .12 ? Math.sqrt(1 - (1 - t / .12) ** 2) : t > .84 ? Math.sqrt(max(0, 1 - ((t - .84) / .16) ** 2)) : 1);
/** Paint a part and tie it to bones. w: bone name, or fn(p) -> [bone, weight, bone, weight...]. c: colour or fn(p) -> Color. */
export function skin(g, w, c = 0xffffff) {
  const P = g.attributes.position, n = P.count, C = new Float32Array(n * 3), I = new Uint16Array(n * 4), W = new Float32Array(n * 4), p = V(), k = typeof c === 'function' ? null : col(c);
  for (let i = 0; i < n; i++) { p.fromBufferAttribute(P, i); const q = k ?? c(p, i); C.set([q.r, q.g, q.b], i * 3); const b = typeof w === 'string' ? [w, 1] : w(p); let s = 0; for (let j = 0; j < b.length; j += 2) s += b[j + 1]; for (let j = 0; j < b.length; j += 2) { I[i * 4 + j / 2] = BI[b[j]]; W[i * 4 + j / 2] = b[j + 1] / s; } }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); return g;
}
