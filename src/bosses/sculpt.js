// Clay for the bosses: distance fields turned into smooth meshes, tubes, real three-strand braids,
// all collected into ONE skinned, vertex-coloured geometry per boss (plus a second index for the ink).
import * as THREE from 'three';
import { clamp, lerp } from '../shared/look.js';

export const C = (h) => new THREE.Color(h);
const V = THREE.Vector3;
export const mix = (a, b, t, out = new THREE.Color()) => out.copy(a).lerp(b, clamp(t, 0, 1));
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export function rng(seed) { let s = seed | 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// --- distance-field shapes. Common options: k blend radius, c colour (or fn), w bone (or fn -> [[bone,weight]]), sub carve away, cut keep only inside.
const shape = (f, bb, o) => ({ f, bb, k: 0.2, ...o });
export function ell(x, y, z, rx, ry, rz, o = {}) {
  let q = null; if (o.rot) q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...o.rot)).invert(); const v = new V();
  const m = q ? Math.max(rx, ry, rz) : 0;
  return shape((px, py, pz) => {
    let a = px - x, b = py - y, c = pz - z; if (q) { v.set(a, b, c).applyQuaternion(q); a = v.x; b = v.y; c = v.z; }
    const k0 = Math.hypot(a / rx, b / ry, c / rz), k1 = Math.hypot(a / (rx * rx), b / (ry * ry), c / (rz * rz)); return k1 < 1e-6 ? -Math.min(rx, ry, rz) : k0 * (k0 - 1) / k1;
  }, q ? [x - m, y - m, z - m, x + m, y + m, z + m] : [x - rx, y - ry, z - rz, x + rx, y + ry, z + rz], o);
}
/** path of [x,y,z,r] points joined by round cones */
export function cap(pts, o = {}) {
  const bb = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const p of pts) for (let i = 0; i < 3; i++) { bb[i] = Math.min(bb[i], p[i] - p[3]); bb[i + 3] = Math.max(bb[i + 3], p[i] + p[3]); }
  return shape((x, y, z) => { let d = 1e9;
    for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], ax = x - a[0], ay = y - a[1], az = z - a[2];
      const h = clamp((ax * bx + ay * by + az * bz) / (bx * bx + by * by + bz * bz || 1), 0, 1); d = Math.min(d, Math.hypot(ax - bx * h, ay - by * h, az - bz * h) - lerp(a[3], b[3], h)); }
    return d; }, bb, o);
}
export function box(x, y, z, hx, hy, hz, r, o = {}) {
  let q = null; if (o.rot) q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...o.rot)).invert(); const v = new V(), m = q ? Math.hypot(hx, hy, hz) : 0;
  return shape((px, py, pz) => { let a = px - x, b = py - y, c = pz - z; if (q) { v.set(a, b, c).applyQuaternion(q); a = v.x; b = v.y; c = v.z; }
    const X = Math.abs(a) - hx + r, Y = Math.abs(b) - hy + r, Z = Math.abs(c) - hz + r; return Math.hypot(Math.max(X, 0), Math.max(Y, 0), Math.max(Z, 0)) + Math.min(Math.max(X, Y, Z), 0) - r; },
  q ? [x - m, y - m, z - m, x + m, y + m, z + m] : [x - hx, y - hy, z - hz, x + hx, y + hy, z + hz], o);
}
export const both = (fn) => [...[].concat(fn(-1)), ...[].concat(fn(1))];
export function field(prims) {
  return (x, y, z) => { let d = 1e9;
    for (const p of prims) { let q = p.f(x, y, z); const k = p.k;
      if (p.sub || p.cut) { q = p.sub ? -q : q; const h = Math.max(k - Math.abs(d - q), 0) / k; d = Math.max(d, q) + h * h * k * 0.25; } else { const h = Math.max(k - Math.abs(d - q), 0) / k; d = Math.min(d, q) - h * h * k * 0.25; } }
    return d; };
}
/** Surface nets, then snapped to the true surface. -> {pos, nor, idx, prims, f} */
export function sculpt(prims, cell = 0.12) {
  const f = field(prims), bb = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  for (const p of prims) if (!p.sub && !p.cut) for (let i = 0; i < 3; i++) { bb[i] = Math.min(bb[i], p.bb[i]); bb[i + 3] = Math.max(bb[i + 3], p.bb[i + 3]); }
  const pad = cell * 2.5, ox = bb[0] - pad, oy = bb[1] - pad, oz = bb[2] - pad, B = 4;
  const n = [0, 1, 2].map((i) => Math.ceil((bb[i + 3] - bb[i] + 2 * pad) / cell / B) * B), [nx, ny, nz] = n, F = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k);
  const reach = cell * B * 0.9 * 1.6;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const m = (B - 1) / 2, d0 = f(ox + (i + m) * cell, oy + (j + m) * cell, oz + (k + m) * cell), far = Math.abs(d0) > reach;
    for (let c = k; c < k + B; c++) for (let b = j; b < j + B; b++) for (let a = i; a < i + B; a++) F[at(a, b, c)] = far ? d0 : f(ox + a * cell, oy + b * cell, oz + c * cell);
  }
  const id = new Int32Array(F.length).fill(-1), pos = [], idx = [], nor = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let s = 0; for (let c = 0; c < 8; c++) { v[c] = F[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]; if (v[c] < 0) s++; } if (s === 0 || s === 8) continue;
    let x = 0, y = 0, z = 0, m = 0; for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); x += lerp(a & 1, b & 1, t); y += lerp((a >> 1) & 1, (b >> 1) & 1, t); z += lerp(a >> 2, b >> 2, t); m++; }
    x = ox + (i + x / m) * cell; y = oy + (j + y / m) * cell; z = oz + (k + z / m) * cell; let gx, gy, gz; const e = cell * 0.3;
    for (let r = 0; r < 3; r++) { gx = f(x + e, y, z) - f(x - e, y, z); gy = f(x, y + e, z) - f(x, y - e, z); gz = f(x, y, z + e) - f(x, y, z - e); const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; if (r < 2) { const d = clamp(f(x, y, z), -cell * 0.6, cell * 0.6) * 0.9; x -= gx * d; y -= gy * d; z -= gz * d; } }
    id[at(i, j, k)] = pos.length / 3; pos.push(x, y, z); nor.push(gx, gy, gz);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = F[at(i, j, k)] < 0;
    if (a !== F[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !a);
    if (a !== F[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !a);
    if (a !== F[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !a); }
  return { pos, nor, idx, prims, f };
}
/** Weights along a jointed limb: joints [[x,y,z],...], one bone name per joint; soft = half width of the blend (rubber hose when large). */
export function limb(joints, names, soft = 0.4) {
  return (x, y, z) => { let best = 1e9, s = 0, acc = 0, L = [];
    for (let i = 0; i < joints.length - 1; i++) { const a = joints[i], b = joints[i + 1], bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], len = Math.hypot(bx, by, bz);
      const raw = ((x - a[0]) * bx + (y - a[1]) * by + (z - a[2]) * bz) / (len * len), h = clamp(raw, 0, 1), d = Math.hypot(x - a[0] - bx * h, y - a[1] - by * h, z - a[2] - bz * h);
      if (d < best) { best = d; s = acc + (i === joints.length - 2 ? Math.max(0, raw) : h) * len; } acc += len; L.push(acc); }
    const out = []; let rest = 1; for (let i = names.length - 1; i > 0; i--) { const w = rest * sstep(L[i - 1] - soft, L[i - 1] + (i === names.length - 1 ? soft * 0.4 : soft), s); if (w > 0.001) out.push([names[i], w]); rest -= w; } if (rest > 0.001) out.push([names[0], rest]); return out; };
}

// --- tubes and braids
/** pts: array of [x,y,z,r]. Round ends. squash flattens along `front`. -> {pos,nor,idx,u} */
export function tube(pts, rad = 6, { front = null, flat = 1, close = true } = {}) {
  const P = pts.map((p) => new V(p[0], p[1], p[2])), R = pts.map((p) => p[3]), n = P.length, T = P.map((_, i) => P[Math.min(n - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize());
  const N = new V(), Bn = new V(), pos = [], nor = [], idx = [], u = []; let ref = front ? new V(...front) : new V(0.13, 0.2, 1);
  if (Math.abs(ref.clone().normalize().dot(T[0])) > 0.95) ref = new V(1, 0.1, 0.1);
  N.copy(ref).addScaledVector(T[0], -ref.dot(T[0])).normalize();
  const ring = (c, r, bend, t) => { for (let j = 0; j < rad; j++) { const a = j / rad * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
    const vx = N.x * ca * flat + Bn.x * sa, vy = N.y * ca * flat + Bn.y * sa, vz = N.z * ca * flat + Bn.z * sa; pos.push(c.x + vx * r, c.y + vy * r, c.z + vz * r);
    const q = new V(N.x * ca / flat + Bn.x * sa, N.y * ca / flat + Bn.y * sa, N.z * ca / flat + Bn.z * sa).normalize().multiplyScalar(Math.cos(bend)).addScaledVector(T[ti], Math.sin(bend)); nor.push(q.x, q.y, q.z); u.push(t); } };
  let ti = 0, rows = 0; const c = new V();
  for (let i = 0; i < n; i++) { ti = i; N.addScaledVector(T[i], -N.dot(T[i])).normalize(); Bn.crossVectors(T[i], N);
    if (close && i === 0) { c.copy(P[0]).addScaledVector(T[0], -R[0] * 0.7); ring(c, R[0] * 0.55, -0.9, 0); rows++; }
    ring(P[i], R[i], 0, i / (n - 1)); rows++;
    if (close && i === n - 1) { c.copy(P[i]).addScaledVector(T[i], R[i] * 0.7); ring(c, R[i] * 0.55, 0.9, 1); rows++; } }
  for (let i = 0; i < rows - 1; i++) for (let j = 0; j < rad; j++) { const a = i * rad + j, b = i * rad + (j + 1) % rad; idx.push(a, b, a + rad, b, b + rad, a + rad); }
  if (close) for (const [row, s, k] of [[0, -1, 0], [rows - 1, 1, n - 1]]) { const m = pos.length / 3; pos.push(P[k].x + T[k].x * s * R[k], P[k].y + T[k].y * s * R[k], P[k].z + T[k].z * s * R[k]); nor.push(T[k].x * s, T[k].y * s, T[k].z * s); u.push(k ? 1 : 0);
    for (let j = 0; j < rad; j++) { const a = row * rad + j, b = row * rad + (j + 1) % rad; s > 0 ? idx.push(a, b, m) : idx.push(b, a, m); } }
  return { pos, nor, idx, u };
}
/** A real plait. path(t)->[x,y,z]; size(t) scales everything; A side swing, B depth swing, r strand radius. Adds seam[] (0 ridge .. 1 deep in the join). */
export function braid({ path, front = [0, 0, 1], turns = 2, segs = 40, rad = 8, A = 0.5, B = 0.26, r = 0.36, size = () => 1, phase = 0, flat = 0.9 }) {
  const f0 = typeof front === 'function' ? null : new V(...front), ctr = [[], [], []], P = [], S = [], F = [], e = 0.004;
  for (let i = 0; i <= segs; i++) { const t = i / segs, p = new V(...path(t)), T = new V(...path(Math.min(1, t + e))).sub(new V(...path(Math.max(0, t - e)))).normalize(), fr = (typeof front === 'function' ? new V(...front(t)) : f0.clone()); fr.addScaledVector(T, -fr.dot(T)).normalize(); P.push(p); F.push(fr); S.push(new V().crossVectors(T, fr)); }
  for (let k = 0; k < 3; k++) for (let i = 0; i <= segs; i++) { const t = i / segs, a = phase + (turns * t + k / 3) * Math.PI * 2, s = size(t); const c = P[i].clone().addScaledVector(S[i], A * s * Math.sin(a)).addScaledVector(F[i], B * s * Math.sin(2 * a)); ctr[k].push([c.x, c.y, c.z, Math.max(0.02, r * s)]); }
  const win = Math.ceil(segs / turns / 5), out = [];
  for (let k = 0; k < 3; k++) { const g = tube(ctr[k], rad, { flat, front: F[0].toArray() }); g.seam = g.u.map((u, i) => { const m = Math.round(u * segs), x = g.pos[i * 3], y = g.pos[i * 3 + 1], z = g.pos[i * 3 + 2]; let d = 1e9;
      for (let o = 1; o < 3; o++) for (let j = Math.max(0, m - win); j <= Math.min(segs, m + win); j++) { const q = ctr[(k + o) % 3][j]; d = Math.min(d, (Math.hypot(x - q[0], y - q[1], z - q[2]) - q[3]) / q[3]); } return 1 - sstep(-0.1, 0.75, d); }); out.push(g); }
  return out;
}
export function fromGeo(g, m) { g = g.clone(); if (m) g.applyMatrix4(m); const n = g.attributes.position.count; return { pos: Array.from(g.attributes.position.array), nor: Array.from(g.attributes.normal.array), idx: g.index ? Array.from(g.index.array) : Array.from({ length: n }, (_, i) => i) }; }
const withNormals = (pos, idx) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return Array.from(g.attributes.normal.array); };
/** curved sheet with thickness: fn(u,v)->[x,y,z] */
export function slab(fn, nu, nv, th = 0.06) { const N = (nu + 1) * (nv + 1), mid = [], face = [], pos = [], nor = [], idx = [], u = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) mid.push(...fn(i / nu, j / nv)); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, c = a + nu + 1; face.push(a, a + 1, c, a + 1, c + 1, c); }
  const n = withNormals(mid, face); for (const s of [1, -1]) for (let i = 0; i < N; i++) { const j = Math.floor(i / (nu + 1)), k = i % (nu + 1), t = j === 0 || j === nv || k === 0 || k === nu ? 0.25 : 1; for (let c = 0; c < 3; c++) { pos.push(mid[i * 3 + c] + n[i * 3 + c] * s * th * t * 0.5); nor.push(n[i * 3 + c] * s); } u.push(k / nu); }
  for (let i = 0; i < face.length; i += 3) { idx.push(face[i], face[i + 1], face[i + 2], face[i] + N, face[i + 2] + N, face[i + 1] + N); } const rim = []; for (let i = 0; i < nu; i++) rim.push([i + 1, i], [nv * (nu + 1) + i, nv * (nu + 1) + i + 1]); for (let j = 0; j < nv; j++) rim.push([j * (nu + 1), (j + 1) * (nu + 1)], [(j + 1) * (nu + 1) + nu, j * (nu + 1) + nu]); for (const [a, b] of rim) idx.push(a, b, a + N, b, b + N, a + N); return { pos, nor, idx, u }; }
/** plump heart, r = half height, d = half depth */
export function heartGeo(x, y, z, r, d = r * 0.5, nu = 24, nv = 10) { const pos = [], idx = []; for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) { const p = j / nv * Math.PI, a = i / nu * Math.PI * 2, s = Math.pow(Math.sin(p), 0.75), hx = Math.sin(a) ** 3, hy = (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16 + 0.12; pos.push(x + hx * s * r * 1.08, y + hy * s * r * 1.05, z + Math.cos(p) * d); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * nu + i, b = j * nu + (i + 1) % nu; idx.push(a, b, a + nu, b, b + nu, a + nu); } const nor = withNormals(pos, idx); for (let i = 0; i < nu; i++) { nor.splice(i * 3, 3, 0, 0, 1); nor.splice((nv * nu + i) * 3, 3, 0, 0, -1); } return { pos, nor, idx }; }
export const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), typeof s === 'number' ? new V(s, s, s) : new V(...s));

// --- bones: all axis-aligned at rest, so a rotation always means the same thing
export class Bones {
  constructor() { this.def = []; this.map = {}; }
  add(name, parent, x, y, z) { this.map[name] = this.def.length; this.def.push({ name, parent, p: [x, y, z] }); return this; }
  at(name) { return this.def[this.map[name]].p; }
}

/** Collects parts. part options: c colour|fn(x,y,z,i,nx,ny,nz), w bone|fn, gloss 0..1, seam number|fn|array (glows in rage), swell 0..1, ink bool, ao strength */
export class Clay {
  constructor(bones) { this.b = bones; this.pos = []; this.nor = []; this.col = []; this.si = []; this.sw = []; this.fx = []; this.idx = []; this.inkIdx = []; }
  get count() { return this.pos.length / 3; }
  add(g, { c = 0xffffff, w = null, gloss = 0.3, seam = 0, swell = 0, ink = true, ao = 0.55, sharp = 0.05 } = {}) {
    if (Array.isArray(g)) { for (const q of g) this.add(q, { c, w, gloss, seam: q.seam && seam === 0 ? q.seam : seam, swell, ink, ao, sharp }); return this; }
    const base = this.count, n = g.pos.length / 3, cc = typeof c === 'function' ? c : null, fix = cc ? null : c.isColor ? c : C(c), tmp = new THREE.Color(), acc = {};
    const prims = g.prims?.filter((p) => !p.sub && !p.cut); if (prims) for (const p of prims) if (p.c != null && typeof p.c !== 'function' && !p.c.isColor) p.c = C(p.c);
    for (let i = 0; i < n; i++) { const x = g.pos[i * 3], y = g.pos[i * 3 + 1], z = g.pos[i * 3 + 2], a = g.nor[i * 3], b = g.nor[i * 3 + 1], d = g.nor[i * 3 + 2]; for (const k in acc) delete acc[k];
      if (prims) { let min = 1e9; const ds = prims.map((p) => { const q = p.f(x, y, z); if (q < min) min = q; return q; }); let sc = 0; tmp.setRGB(0, 0, 0);
        prims.forEach((p, j) => { const e = Math.exp(-(ds[j] - min) / 0.12); if (e > 0.01) { const q = p.w ?? w, ws = typeof q === 'function' ? q(x, y, z) : [[q, 1]]; for (const [nm, v] of ws) acc[nm] = (acc[nm] || 0) + v * e; }
          const s = Math.exp(-(ds[j] - min) / sharp); if (s > 0.01 && (p.c != null)) { const q = typeof p.c === 'function' ? p.c(x, y, z, i, a, b, d) : p.c; tmp.r += q.r * s; tmp.g += q.g * s; tmp.b += q.b * s; sc += s; } });
        if (sc) tmp.multiplyScalar(1 / sc); else tmp.copy(cc ? cc(x, y, z, i, a, b, d) : fix);
        if (ao) { let o = 0; for (let h = 1; h < 5; h++) o += Math.max(0, h * 0.13 - g.f(x + a * h * 0.13, y + b * h * 0.13, z + d * h * 0.13)) / (h * 0.13) * 0.3; o = Math.min(1, o) * ao; tmp.r *= 1 - o * 0.7; tmp.g *= 1 - o; tmp.b *= 1 - o; }
      } else { tmp.copy(cc ? cc(x, y, z, i, a, b, d) : fix); for (const [nm, v] of typeof w === 'function' ? w(x, y, z, g.u?.[i], i) : [[w, 1]]) acc[nm] = (acc[nm] || 0) + v; }
      const top = Object.entries(acc).sort((p, q) => q[1] - p[1]).slice(0, 4), sum = top.reduce((p, q) => p + q[1], 0);
      for (let k = 0; k < 4; k++) { const e = top[k]; if (e && !(e[0] in this.b.map)) throw new Error('no bone ' + e[0]); this.si.push(e ? this.b.map[e[0]] : 0); this.sw.push(e ? e[1] / sum : 0); }
      this.pos.push(x, y, z); if (a * a + b * b + d * d > 1e-6) this.nor.push(a, b, d); else this.nor.push(0, 1, 0); /* a zero normal would turn the whole picture black through bloom */ this.col.push(tmp.r, tmp.g, tmp.b);
      this.fx.push(typeof gloss === 'function' ? gloss(x, y, z, i) : gloss, typeof seam === 'function' ? seam(x, y, z, i) : Array.isArray(seam) ? seam[i] : seam, typeof swell === 'function' ? swell(x, y, z) : swell);
    }
    for (let k = 0; k < g.idx.length; k += 3) { const t = [0, 1, 2].map((j) => g.idx[k + j]); for (const i of t) this.idx.push(i + base); if (typeof ink === 'function' ? t.every((i) => ink(g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2])) : ink) for (const i of t) this.inkIdx.push(i + base); } return this;
  }
  /** sprinkle seeds on vertices already added in [from,to); test(i) chooses */
  seeds(from, to, count, test, rand, { size = 0.09, c = [C(0xfff0c4), C(0xf6d68c)] } = {}) {
    const g = new THREE.SphereGeometry(1, 5, 3), b = fromGeo(g), q = new THREE.Quaternion(), up = new V(0, 0, 1), n = new V(), v = new V(), spin = new THREE.Quaternion(); let left = count, tries = 0;
    while (left > 0 && tries++ < count * 60) { const i = from + Math.floor(rand() * (to - from)); if (!test(this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2], i, this.nor[i * 3 + 2])) continue; left--;
      n.fromArray(this.nor, i * 3); q.setFromUnitVectors(up, n).multiply(spin.setFromAxisAngle(up, rand() * 6.3)); const base = this.count, s = size * (0.8 + rand() * 0.5), col = c[Math.floor(rand() * c.length)];
      for (let j = 0; j < b.pos.length / 3; j++) { v.set(b.pos[j * 3] * s * 0.55, b.pos[j * 3 + 1] * s, b.pos[j * 3 + 2] * s * 0.4).applyQuaternion(q); this.pos.push(this.pos[i * 3] + v.x + n.x * s * 0.15, this.pos[i * 3 + 1] + v.y + n.y * s * 0.15, this.pos[i * 3 + 2] + v.z + n.z * s * 0.15);
        v.set(b.nor[j * 3], b.nor[j * 3 + 1], b.nor[j * 3 + 2]).applyQuaternion(q); this.nor.push(v.x, v.y, v.z); this.col.push(col.r, col.g, col.b); this.fx.push(0.4, 0, this.fx[i * 3 + 2]); for (let k = 0; k < 4; k++) { this.si.push(this.si[i * 4 + k]); this.sw.push(this.sw[i * 4 + k]); } }
      for (const j of b.idx) this.idx.push(j + base); } return this;
  }
  build() {
    const g = new THREE.BufferGeometry(), at = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', at(this.pos, 3)); g.setAttribute('normal', at(this.nor, 3)); g.setAttribute('color', at(this.col, 3)); g.setAttribute('aFx', at(this.fx, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', at(this.sw, 4)); g.setIndex(this.idx);
    const o = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'aFx', 'skinIndex', 'skinWeight']) o.setAttribute(k, g.attributes[k]); o.setIndex(this.inkIdx); return { body: g, ink: o };
  }
}
