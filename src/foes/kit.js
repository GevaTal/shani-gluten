// Rig kit for the foes. One foe = one skinned geometry (vertex colours) drawn once solid and once as ink (plus once for see-through parts if any).
// Every moving part is a bone, so a foe may have 40 moving parts and still cost 2 draw calls. The body shell is cut into chunk bones, each with a
// lump of fluffy crumb hidden inside: whole while alive, and at death the same mesh simply flies apart.
import * as THREE from 'three';
import { toon, PAL, clamp } from '../shared/look.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const { sin, cos, PI, abs, max, min, floor, sqrt, hypot, atan2 } = Math, TAU = PI * 2;
export const sst = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const hash = (n) => { const s = sin(n * 127.1 + 11.7) * 43758.5453; return s - floor(s); };
const h3 = (x, y, z) => hash(x + y * 57.3 + z * 113.9);
export function noise(x, y, z) { const X = floor(x), Y = floor(y), Z = floor(z), f = (v) => v * v * (3 - 2 * v), u = f(x - X), v = f(y - Y), w = f(z - Z), L = (a, b, t) => a + (b - a) * t;
  return L(L(L(h3(X, Y, Z), h3(X + 1, Y, Z), u), L(h3(X, Y + 1, Z), h3(X + 1, Y + 1, Z), u), v), L(L(h3(X, Y, Z + 1), h3(X + 1, Y, Z + 1), u), L(h3(X, Y + 1, Z + 1), h3(X + 1, Y + 1, Z + 1), u), v), w); }

// --- colour
const cc = new Map();
export const col = (h) => { if (h.isColor) return h; if (!cc.has(h)) cc.set(h, new THREE.Color(h)); return cc.get(h); };
const tmpC = [0, 1, 2, 3, 4, 5].map(() => new THREE.Color()); let tci = 0;
export const mix = (a, b, t) => (tmpC[tci = (tci + 1) % 6]).copy(col(a)).lerp(col(b), clamp(t, 0, 1));
export const ramp = (t, ...s) => { t = clamp(t, 0, 1) * (s.length - 1); const i = min(floor(t), s.length - 2); return mix(s[i], s[i + 1], t - i); };
export const C = { burnt: 0x9a4a1a, deep: 0xc66c22, mid: 0xea9a3c, honey: 0xfdbc56, pale: 0xffe4a6, crumb: 0xfff0cc, white: 0xfffaf0, black: 0x1c1020, mouth: 0x5a1024, tongue: 0xff6f7d, red: 0xe5342b, choc: 0x4a2412 };
/** golden bread: toasted on top, honey on the shoulders, pale below */
export const crust = (p, n) => ramp(0.5 + n.y * 0.42 + (noise(p.x * 5, p.y * 5, p.z * 5) - 0.5) * 0.35, C.pale, C.honey, C.mid, C.deep);

// --- geometry. DET scales every tessellation below; a foe must stay near 12k triangles with ink.
const DET = 0.72, q = (n, lo = 3) => max(lo, Math.round(n * DET));
const weld = (g) => { const p = g.attributes.position, n = g.attributes.normal, m = new Map(); for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) * 2e3)},${Math.round(p.getY(i) * 2e3)},${Math.round(p.getZ(i) * 2e3)}`; (m.get(k) || m.set(k, []).get(k)).push(i); }
  const s = V(); for (const l of m.values()) if (l.length > 1) { s.set(0, 0, 0); for (const i of l) s.set(s.x + n.getX(i), s.y + n.getY(i), s.z + n.getZ(i)); s.normalize(); for (const i of l) n.setXYZ(i, s.x, s.y, s.z); } return g; };
export const smooth = (g) => { g.computeVertexNormals(); return weld(g); };
export const deform = (g, fn) => { const p = g.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v, i); p.setXYZ(i, v.x, v.y, v.z); } return smooth(g); };
export const lump = (g, amp, f = 3, seed = 0) => { const n = g.attributes.normal.clone(); return deform(g, (v, i) => { const d = (noise(v.x * f + seed, v.y * f, v.z * f) - 0.5) * 2 * amp; v.x += n.getX(i) * d; v.y += n.getY(i) * d; v.z += n.getZ(i) * d; }); };
export const ball = (rx, ry = rx, rz = rx, s = 16) => new THREE.SphereGeometry(1, q(s, 6), max(4, Math.round(q(s, 6) * 0.6))).scale(rx, ry, rz);
export const seed = (l = 0.05, w = 0.026) => new THREE.OctahedronGeometry(1, 0).scale(w, l, w * 0.7);
export const cyl = (a, b, h, s = 20, hs = 1) => new THREE.CylinderGeometry(a, b, h, q(s, 5), hs);
export const torus = (R, r, a = 28, b = 12, arc = TAU) => new THREE.TorusGeometry(R, r, q(b, 5), q(a, 8), arc);
export const lathe = (pts, s = 28) => smooth(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(max(x, 1e-4), y)), q(s, 8)));
/** box that swells: e .2 = crisp, 1 = ball */
export const pillow = (w, h, d, e = 0.35, s = 24) => { const g = new THREE.SphereGeometry(1, max(8, Math.round(s * DET)), max(6, Math.round(s * DET * 0.75))), q = (v) => Math.sign(v) * abs(v) ** e;
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = clamp(p.getY(i), -1, 1), r = sqrt(max(0, 1 - y * y)), a = atan2(p.getZ(i), p.getX(i)); const R = q(r); p.setXYZ(i, q(cos(a)) * R * w / 2, q(y) * h / 2, q(sin(a)) * R * d / 2); } return smooth(g); };
/** tube through points; rad number or (t, angle)=>r. uv.x = along, uv.y = around */
export const sweep = (pts, rad, { seg = 24, rs = 8, closed = false } = {}) => { seg = max(5, Math.round(seg * DET)); rs = max(5, Math.round(rs * DET)); const c = new THREE.CatmullRomCurve3(pts.map((p) => p.isVector3 ? p : V(...p)), closed), f = c.computeFrenetFrames(seg, closed), pos = [], uv = [], ix = [], R = typeof rad === 'function' ? rad : () => rad;
  const q = V(); for (let i = 0; i <= seg; i++) { c.getPointAt(i / seg, q); for (let j = 0; j <= rs; j++) { const a = j / rs * TAU, r = R(i / seg, a), n = f.normals[i], b = f.binormals[i]; pos.push(q.x + r * (cos(a) * n.x + sin(a) * b.x), q.y + r * (cos(a) * n.y + sin(a) * b.y), q.z + r * (cos(a) * n.z + sin(a) * b.z)); uv.push(i / seg, j / rs); } }
  const w = rs + 1; for (let i = 0; i < seg; i++) for (let j = 0; j < rs; j++) { const a = i * w + j; ix.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
  if (!closed) for (const [i, d] of [[0, 1], [seg, -1]]) { c.getPointAt(i / seg, q); const k = pos.length / 3; pos.push(q.x, q.y, q.z); uv.push(i / seg, 0.5); for (let j = 0; j < rs; j++) d > 0 ? ix.push(k, i * w + j + 1, i * w + j) : ix.push(k, i * w + j, i * w + j + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return smooth(g); };
/** radius profile with round ends */
export const cap = (r, k = 0.12) => (t) => r * sqrt(max(0.001, 1 - (1 - min(1, min(t, 1 - t) / k)) ** 2));
/** polygon -> n evenly spaced points with rounded corners */
export const outline = (pts, r = 0.1, n = 48) => { n = q(n, 14); const s = new THREE.Path(), P = pts.map(([x, y]) => new THREE.Vector2(x, y)), L = P.length; P.forEach((p, i) => { const a = P[(i + L - 1) % L], b = P[(i + 1) % L], rr = Array.isArray(r) ? r[i] : r; const u = a.clone().sub(p), v = b.clone().sub(p); const A = p.clone().add(u.setLength(min(rr, u.length() * 0.49))), B = p.clone().add(v.setLength(min(rr, v.length() * 0.49))); i ? s.lineTo(A.x, A.y) : s.moveTo(A.x, A.y); s.quadraticCurveTo(p.x, p.y, B.x, B.y); }); s.closePath(); return s.getSpacedPoints(n).slice(0, n).map((p) => [p.x, p.y]); };
export const oval = (rx, ry, n = 28, a0 = 0, a1 = TAU) => (n = q(n, 9), Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * i / (a1 - a0 > 6.28 ? n : n - 1); return [cos(a) * rx, sin(a) * ry]; }));
/** flat pastry from an outline (star shaped round c). uv.x = 0 centre .. 1 rim, uv.y = 1 front / 0 back. dome swells the middle */
export const slab = (o, d, { edge = 0.25, dome = 0, rings = 4, c = [0, 0], back = true } = {}) => { const n = o.length, pos = [], uv = [], ix = [], S = []; const E = rings > 2 ? 3 : 2; for (let i = 0; i <= E; i++) { const a = i / E * PI / 2; S.push([1 - edge * (1 - cos(a)), sin(a)]); } for (let i = 1; i < rings; i++) S.push([(1 - edge) * (1 - i / rings), 1]);
  const A = o.reduce((s, p, i) => s + p[0] * o[(i + 1) % n][1] - p[1] * o[(i + 1) % n][0], 0) > 0;
  for (const sg of back ? [1, -1] : [1]) { const base = pos.length / 3; for (const [s, z] of S) for (const [x, y] of o) { pos.push(c[0] + (x - c[0]) * s, c[1] + (y - c[1]) * s, sg * (z * d / 2 + dome * (1 - s * s))); uv.push(s, sg > 0 ? 1 : 0); } pos.push(c[0], c[1], sg * (d / 2 + dome)); uv.push(0, sg > 0 ? 1 : 0); const f = (a, b, c2) => ((sg > 0) === A ? ix.push(base + a, base + b, base + c2) : ix.push(base + a, base + c2, base + b));
    for (let k = 0; k < S.length - 1; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = k * n + i, b = k * n + j; f(a, b, a + n); f(b, b + n, a + n); } const l = (S.length - 1) * n; for (let i = 0; i < n; i++) f(l + i, l + (i + 1) % n, S.length * n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return smooth(g); };
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
export const place = (g, at = [0, 0, 0], rot, s = 1) => { Q.setFromEuler(E.set(...(rot || [0, 0, 0]))); g.applyMatrix4(M.compose(V(...at), Q, typeof s === 'number' ? V(s, s, s) : V(...s))); return g; };

// --- materials
const FXV = 'attribute vec4 aFx; varying vec4 vFx; varying vec3 vRest;\n', NOI = `varying vec4 vFx; varying vec3 vRest;
float fh(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);} float fn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(fh(i),fh(i+vec3(1,0,0)),f.x),mix(fh(i+vec3(0,1,0)),fh(i+vec3(1,1,0)),f.x),f.y),mix(mix(fh(i+vec3(0,0,1)),fh(i+vec3(1,0,1)),f.x),mix(fh(i+vec3(0,1,1)),fh(i+vec3(1,1,1)),f.x),f.y),f.z);}\n`;
function foeMat(extra) {
  const m = toon(0xffffff, { own: true, vertexColors: true, rim: 0.3, ...extra }), prev = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { prev.call(m, s, r); s.vertexShader = FXV + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFx = aFx; vRest = position;');
    s.fragmentShader = NOI + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
if (vFx.x > .01) { float k = fn(vRest * 8.) * .62 + fn(vRest * 26.) * .38; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.88, .68, .46), smoothstep(.52, .8, k) * vFx.x); diffuseColor.rgb *= 1. + (.42 - k) * .35 * vFx.x; }`)
      .replace('#include <opaque_fragment>', `vec3 fV = normalize(vViewPosition), fH = normalize(vec3(-.38, .72, .58) + fV); float sp = max(dot(normalize(normal), fH), 0.);
outgoingLight += vec3(1., .95, .84) * vFx.y * (smoothstep(.955, .985, sp) * .75 + pow(sp, 14.) * .22);
outgoingLight = mix(outgoingLight, diffuseColor.rgb, clamp(vFx.z, 0., 1.)) * (1. + max(0., vFx.z - 1.));
#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'foe' + (extra.transparent ? 'T' : ''); return m;
}
const MAT = foeMat({}), CLEAR = foeMat({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
const INK = new THREE.MeshBasicMaterial({ color: PAL.ink, side: THREE.BackSide }); INK.onBeforeCompile = (s) => { s.vertexShader = 'attribute vec4 aFx;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normalize(normal) * aFx.w;'); }; INK.customProgramCacheKey = () => 'foeink';
export const mats = [MAT, CLEAR, INK];

// --- builder
export class Build {
  constructor() { this.bones = []; this.map = {}; this.pos = []; this.nor = []; this.col = []; this.fx = []; this.si = []; this.sw = []; this.solid = []; this.inkI = []; this.clear = []; this.nv = 0; this.bone('root', null); this.bone('base', 'root'); }
  /** opts: s [x,y,z] / r [x,y,z] start pose, fly: becomes its own piece at death */
  bone(name, parent = 'base', at = [0, 0, 0], { s, r, fly = false } = {}) { const p = this.map[parent], w = p ? p.world.clone().add(V(...at)) : V(...at); const b = { name, parent, at, world: w, s: s || [1, 1, 1], r: r || [0, 0, 0], fly, i: this.bones.length }; this.bones.push(b); this.map[name] = b; return name; }
  /** geometry in bone space. o: at, rot, scale, bake (toasted mottling), gloss, emit (1 = unlit, >1 blooms), ink (width, 0 = none), alpha (<1 = see-through), wrap (radius: bends flat features round a body), weights(p)=>[[bone,w],..] with p in model space */
  add(bone, g, color, o = {}) {
    const { at, rot, scale, bake = 0, gloss = 0, emit = 0.12, ink = 0.028, alpha = 1, wrap = 0, weights } = o, B = this.map[bone]; if (!B) throw new Error('no bone ' + bone);
    const P = g.attributes.position, N0 = g.attributes.normal, U = g.attributes.uv, n = P.count, p = V(), nn = V(), uv = new THREE.Vector2(), cs = new Float32Array(n * 4), fnc = typeof color === 'function';
    for (let i = 0; i < n; i++) { p.fromBufferAttribute(P, i); nn.fromBufferAttribute(N0, i); if (U) uv.fromBufferAttribute(U, i); const c = fnc ? col(color(p, nn, uv)) : col(color); cs[i * 4] = c.r; cs[i * 4 + 1] = c.g; cs[i * 4 + 2] = c.b; cs[i * 4 + 3] = typeof alpha === 'function' ? alpha(p, uv) : alpha; }
    if (at || rot || scale) place(g, at, rot, scale); if (wrap) deform(g, (v) => { v.z -= v.x * v.x / (2 * wrap); });
    const N = g.attributes.normal, b0 = this.nv; for (let i = 0; i < n; i++) { p.fromBufferAttribute(P, i).add(B.world); this.pos.push(p.x, p.y, p.z); this.nor.push(N.getX(i), N.getY(i), N.getZ(i)); this.col.push(cs[i * 4], cs[i * 4 + 1], cs[i * 4 + 2], cs[i * 4 + 3]); this.fx.push(bake, gloss, emit, alpha === 1 ? ink : 0);
      const w = weights ? weights(p) : [[bone, 1]]; for (let k = 0; k < 4; k++) { this.si.push(w[k] ? this.map[w[k][0]].i : 0); this.sw.push(w[k] ? w[k][1] : 0); } }
    const I = g.index, m = I ? I.count : n, list = alpha === 1 ? this.solid : this.clear; for (let i = 0; i < m; i++) { const v = b0 + (I ? I.getX(i) : i); list.push(v); if (alpha === 1 && ink > 0) this.inkI.push(v); } this.nv += n; g.dispose(); return this;
  }
  /** Shell cut into n flying chunks under `parent`. cut(p)->index, in parent space. Returns {add} to put seeds etc. on whichever chunk they sit on. o.crumb: colour of the hidden lump, o.fill: its size */
  shell(name, parent, g, color, n, cut, o = {}) {
    const P = g.attributes.position, I = g.index ? [...g.index.array] : [...Array(P.count).keys()], own = I.reduce((a, _, i) => { if (i % 3 === 0) { const c = V(); for (let k = 0; k < 3; k++) c.add(V().fromBufferAttribute(P, I[i + k])); a.push(clamp(cut(c.divideScalar(3)), 0, n - 1)); } return a; }, []);
    const cen = [], N = g.attributes.normal, U = g.attributes.uv, { crumb = C.crumb, fill = 0.8, ...rest } = o;
    for (let c = 0; c < n; c++) { const re = new Map(), pos = [], nor = [], uv = [], ix = [], bb = new THREE.Box3(); own.forEach((w, t) => { if (w === c) for (let k = 0; k < 3; k++) { const v = I[t * 3 + k]; if (!re.has(v)) { re.set(v, pos.length / 3); const q = V().fromBufferAttribute(P, v); bb.expandByPoint(q); pos.push(q.x, q.y, q.z); nor.push(N.getX(v), N.getY(v), N.getZ(v)); U ? uv.push(U.getX(v), U.getY(v)) : uv.push(0, 0); } ix.push(re.get(v)); } });
      if (!ix.length) { this.bone(name + c, parent, [0, 0, 0], { fly: true }); cen.push(V()); continue; }
      const m = bb.getCenter(V()), s = bb.getSize(V()); cen.push(m); this.bone(name + c, parent, [m.x, m.y, m.z], { fly: true });
      const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); sg.setIndex(ix);
      this.add(name + c, sg, color, { ...rest, at: [-m.x, -m.y, -m.z] }); if (fill) this.add(name + c, lump(ball(s.x / 2 * fill, s.y / 2 * fill, s.z / 2 * fill, 9), 0.04, 6, c), crumb, { ink: 0, bake: 0.25 }); }
    return { cen, add: (g2, c2, o2 = {}) => { const at = o2.at || [0, 0, 0], k = clamp(cut(V(...at)), 0, n - 1), m = cen[k]; this.add(name + k, g2, c2, { ...o2, at: [at[0] - m.x, at[1] - m.y, at[2] - m.z] }); } };
  }
  /** Two eyes with pupils that roll on the ball, lids, brows. L is at -x. lid angle: -1.2 open, 0 half, 1.4 shut */
  eyes(parent, { x = 0, y = 0, z = 0, sep = 0.4, r = 0.16, r2 = r, iris = 0x4a2a18, pupil = 0.62, lid = C.mid, lidA = -0.9, zs = 0.62, white = 0xffffff, ink = 0.022, brow, spiral } = {}) {
    for (const [k, sg, R] of [['L', -1, r], ['R', 1, r2]]) { this.bone('eye' + k, parent, [x + sg * sep / 2, y, z], { s: [1, 1, zs], fly: true }); this.add('eye' + k, ball(R, R, R, 18), white, { emit: 0.55, gloss: 0, ink });
      this.bone('pup' + k, 'eye' + k); if (spiral) this.add('pup' + k, sweep(Array.from({ length: 26 }, (_, i) => { const a = i * 0.62, q = R * 0.86 * i / 25, zz = sqrt(max(0, R * R * 1.02 - q * q)); return V(cos(a) * q * sg, sin(a) * q, zz); }), R * 0.075, { seg: 60, rs: 4 }), C.black, { ink: 0 });
      else { this.add('pup' + k, place(new THREE.SphereGeometry(R * 1.03, 18, 6, 0, TAU, 0, pupil), [0, 0, 0], [PI / 2, 0, 0]), (p) => (hypot(p.x, p.y) > R * sin(pupil) * 0.72 ? iris : C.black), { ink: 0, emit: 0.4 }); this.add('pup' + k, place(new THREE.SphereGeometry(R * 1.06, 8, 3, 0, TAU, 0, 0.2), [0, 0, 0], [PI / 2 - 0.34, -0.26, 0]), 0xffffff, { ink: 0, emit: 1.1 }); }
      this.bone('lid' + k, 'eye' + k, [0, 0, 0], { r: [lidA, 0, 0] }); this.add('lid' + k, new THREE.SphereGeometry(R * 1.1, 18, 7, 0, TAU, 0, PI / 2), lid, { ink: ink * 0.8 });
      if (brow) { const { w = R * 2.2, h = R * 0.5, up = R * 1.5, a = 0.35, color = C.choc, out = R * 0.6, arch = 0.25 } = brow; this.bone('brow' + k, parent, [x + sg * (sep / 2 + (brow.dx || 0)), y + up, z + out], { r: [0, 0, -sg * a], fly: true }); this.add('brow' + k, sweep([[-w / 2, -w * arch * (sg < 0 ? 1 : 0.2), 0], [0, 0, h * 0.3], [w / 2, -w * arch * (sg < 0 ? 0.2 : 1), 0]], (t) => h * (0.35 + 0.65 * sin(PI * (0.12 + 0.76 * (sg < 0 ? t : 1 - t)))) * sqrt(min(1, min(t, 1 - t) * 12 + 0.02)), { seg: 12, rs: 7 }), color, { ink: 0.016 }); } }
  }
  /** mouths: grin, smirk, flat, frown, o. Adds the hidden shock mouth too. */
  mouth(parent, type, { at = [0, 0, 0], w = 0.5, h = 0.25, wrap = 0, teeth = true, lip = 0x7a2f16, shock = 0.17, d = 0.05 } = {}) {
    this.bone('mouth', parent, at, { fly: false }); const m = 'mouth', W = w / 2;
    if (type === 'grin') { const o = outline([[-W, h * 0.42], [W, h * 0.42], [W * 0.72, -h * 0.4], [0, -h * 0.62], [-W * 0.72, -h * 0.4]], [0.05, 0.05, w * 0.3, w * 0.3, w * 0.3], 36); this.add(m, slab(o, d, { rings: 2 }), C.mouth, { ink: 0.02, wrap });
      this.add(m, slab(oval(W * 0.5, h * 0.24, 16), d * 0.7, { rings: 1, edge: 0.5 }), C.tongue, { at: [0, -h * 0.3, d * 0.5], ink: 0, wrap }); if (teeth) this.add(m, slab(outline([[-W * 0.86, h * 0.4], [W * 0.86, h * 0.4], [W * 0.8, h * 0.14], [-W * 0.8, h * 0.14]], 0.03, 24), d * 0.7, { rings: 1, edge: 0.2 }), 0xffffff, { at: [0, 0, d * 0.5], ink: 0, emit: 0.5, wrap }); }
    else if (type === 'o') { this.add(m, slab(oval(W, h / 2, 24), d, { rings: 2 }), C.mouth, { ink: 0.022, wrap }); this.add(m, slab(oval(W * 0.6, h * 0.2, 14), d * 0.7, { rings: 1, edge: 0.5 }), C.tongue, { at: [0, -h * 0.24, d * 0.5], ink: 0, wrap }); }
    else { const c = { smirk: [[-W, h * 0.1, 0], [-W * 0.2, -h * 0.35, 0.01], [W * 0.6, 0, 0.01], [W, h * 0.6, 0]], flat: [[-W, 0, 0], [0, h * 0.06, 0.01], [W, 0, 0]], frown: [[-W, -h * 0.5, 0], [0, h * 0.3, 0.01], [W, -h * 0.5, 0]], smile: [[-W, h * 0.4, 0], [0, -h * 0.4, 0.01], [W, h * 0.4, 0]] }[type]; this.add(m, sweep(c, cap(max(0.024, h * 0.12), 0.08), { seg: 16, rs: 6 }), lip, { ink: 0.012, wrap }); }
    this.bone('mouthO', parent, [at[0], at[1], at[2] + 0.02], { s: [0.001, 0.001, 0.001] }); this.add('mouthO', slab(oval(shock * 0.8, shock * 1.15, 22), d, { rings: 2 }), C.mouth, { ink: 0.022 }); this.add('mouthO', slab(oval(shock * 0.5, shock * 0.4, 14), d * 0.7, { rings: 1, edge: 0.5 }), C.tongue, { at: [0, -shock * 0.6, d * 0.5], ink: 0 });
  }
  /** noodle limb hanging down from its bone, round glove at the end */
  limb(name, parent, at, { len = 0.5, r = 0.05, color = C.mid, hand = 0.1, handColor = 0xffffff, bendX = 0, bendZ = 0.05, thumb = 0, r0 = [0, 0, 0], shoe } = {}) {
    this.bone(name, parent, at, { fly: true, r: r0 }); this.add(name, sweep([[0, 0.03, 0], [bendX, -len * 0.5, bendZ], [0, -len, 0]], cap(r, 0.08), { seg: 10, rs: 7 }), color, { ink: 0.02 });
    if (shoe) { this.add(name, pillow(shoe[0], shoe[1], shoe[2], 0.7, 12), handColor, { at: [0, -len, shoe[2] * 0.2], ink: 0.022, gloss: 0.6 }); return; }
    this.add(name, ball(hand, hand * 0.95, hand * 0.8, 12), handColor, { at: [0, -len - hand * 0.5, 0], ink: 0.022, emit: 0.3 }); if (thumb) this.add(name, ball(hand * 0.35, hand * 0.62, hand * 0.35, 8), handColor, { at: [thumb * hand * 0.85, -len - hand * 0.3, hand * 0.2], rot: [0, 0, thumb * -0.7], ink: 0.018 });
  }
  /** curled moustache on bone 'stache' */
  stache(parent, at, { w = 0.7, r = 0.075, curl = 0.16, droop = 0.05, color = C.choc, wrap = 0 } = {}) { this.bone('stache', parent, at, { fly: true }); for (const s of [-1, 1]) this.add('stache', sweep([[0, 0, 0], [s * w * 0.18, droop * 0.2, 0.03], [s * w * 0.36, -droop, 0.02], [s * w * 0.5, curl * 0.35, 0], [s * w * 0.45, curl, 0], [s * w * 0.37, curl * 0.7, 0]], (t) => r * (t < 0.08 ? 0.6 + t * 5 : 1) * (1 - t) ** 0.75 + 0.012, { seg: 26, rs: 8 }), color, { ink: 0.018, wrap, gloss: 0.5 }); }
  steam(parent, list, h = 0.7) { list.forEach(([x, y, z], i) => { const n = 'steam' + i; this.bone(n, parent, [x, y, z]); this.add(n, sweep([[0, 0, 0], [0.07, h * 0.3, 0], [-0.07, h * 0.65, 0], [0.04, h, 0]], (t) => 0.06 * sin(PI * min(1, t * 1.02 + 0.02)) ** 0.7 + 0.002, { seg: 14, rs: 6 }), 0xffffff, { alpha: 0.32, emit: 0.6 }); }); this.steamN = list.length; }
  done() { const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n); g.setAttribute('position', F(this.pos, 3)); g.setAttribute('normal', F(this.nor, 3)); g.setAttribute('color', F(this.col, 4)); g.setAttribute('aFx', F(this.fx, 4)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', F(this.sw, 4));
    const sub = (ix) => { if (!ix.length) return null; const s = new THREE.BufferGeometry(); for (const k in g.attributes) s.setAttribute(k, g.attributes[k]); s.setIndex(ix); return s; };
    g.computeBoundingSphere(); const bs = g.boundingSphere.clone(); bs.radius += 1.5; return { solid: sub(this.solid), ink: sub(this.inkI), clear: sub(this.clear), bones: this.bones, inv: this.bones.map((b) => new THREE.Matrix4().makeTranslation(-b.world.x, -b.world.y, -b.world.z)), bs, steamN: this.steamN || 0 }; }
}

// --- runtime
const DIE = { shock: 0.09, squash: 0.15, end: 0.48 };
export class Foe {
  constructor(kind, def, rig, opts) {
    this.kind = kind; this.def = def; this.rig = rig; this.group = new THREE.Group(); this.group.name = 'foe-' + kind; this.b = {}; this.list = [];
    for (const d of rig.bones) { const b = new THREE.Bone(); b.name = d.name; b.rotation.order = 'YXZ'; b.userData.d = d; this.b[d.name] = b; this.list.push(b); (d.parent && this.b[d.parent] || this.group).add(b); }
    const sk = this.skeleton = new THREE.Skeleton(this.list, rig.inv), I4 = new THREE.Matrix4();
    for (const [g, m] of [[rig.solid, MAT], [rig.ink, INK], [rig.clear, CLEAR]]) if (g) { const s = new THREE.SkinnedMesh(g, m); s.bind(sk, I4); s.boundingSphere = rig.bs; s.castShadow = m === MAT; s.receiveShadow = m === MAT; if (m === CLEAR) s.renderOrder = 2; this.group.add(s); if (m === MAT) this.body = s; }
    this.pieces = this.list.filter((b) => b.userData.d.fly); this.vel = this.pieces.map(() => ({ x: 0, y: 0, z: 0, a: 0, b: 0, c: 0, s: V() }));
    this.box = { w: 1, h: 1, d: 1, y: 0.5 }; this.lk = { x: 0, y: 0 }; if (def.setup) def.setup(this); this.reset(opts);
  }
  reset(opts = {}) {
    this.opts = opts; for (const b of this.list) { const d = b.userData.d, p = d.parent ? this.b[d.parent] : this.group; if (b.parent !== p) p.add(b); b.position.set(...d.at); b.rotation.set(...d.r); b.scale.set(...d.s); }
    this.ph = opts.phase ?? Math.random() * 10; this.dead = false; this.dying = -1; this.burst = false; this.offX = 0; this.offY = 0; this.sneeze = false; this.hp = this.def.meta.hp || 1; this.flinch = 0; this.age = 0; this.s = {}; this.group.visible = true; Object.assign(this.box, typeof this.def.box === 'function' ? this.def.box(opts) : this.def.box); this.def.reset?.(this); return this;
  }
  // pose helpers: offsets from the rest pose
  mv(n, x = 0, y = 0, z = 0) { const b = this.b[n], a = b.userData.d.at; b.position.set(a[0] + x, a[1] + y, a[2] + z); }
  rot(n, x = 0, y = 0, z = 0) { const b = this.b[n], a = b.userData.d.r; b.rotation.set(a[0] + x, a[1] + y, a[2] + z); }
  scl(n, x = 1, y = x, z = x) { const b = this.b[n], a = b.userData.d.s; b.scale.set(a[0] * x, a[1] * y, a[2] * z); }
  sq(n, s) { const k = 1 / sqrt(s); this.scl(n, k, s, k); }
  /** eyes follow heroX, blink. lid: added to the rest lid angle */
  look(dt, t, c, { lid = 0, lidL = 0, lidR = 0, blink = true, gx = 1, x = 0, y = 0 } = {}) {
    const dx = c.heroX - this.group.position.x, near = max(1.2, -c.z * 0.16 + 1.2), tx = clamp(dx / near, -1, 1) * 0.62 * gx + x, ty = clamp(0.1 + (c.z + 26) * 0.014, -0.05, 0.4) + y, k = 1 - Math.exp(-12 * dt); this.lk.x += (tx - this.lk.x) * k; this.lk.y += (ty - this.lk.y) * k;
    const bt = (t * 1 + this.ph * 1.7) % 3.3, bl = blink && bt < 0.16 ? sin(bt / 0.16 * PI) : 0;
    for (const s of 'LR') { const p = this.b['pup' + s]; if (!p) return; p.rotation.set(this.lk.y, this.lk.x, 0); const a = this.b['lid' + s].userData.d.r[0] + lid + (s === 'L' ? lidL : lidR); this.b['lid' + s].rotation.x = a + (1.5 - a) * bl; }
  }
  steam(t) { for (let i = 0; i < this.rig.steamN; i++) { const k = (t * 0.55 + i * 0.37 + this.ph) % 1, n = 'steam' + i; this.mv(n, sin(t * 2 + i * 2) * 0.05, k * 0.55, 0); const s = sin(k * PI); this.scl(n, max(0.01, s), max(0.01, 0.6 + k * 0.6), max(0.01, s)); } }
  update(dt, t, c) {
    if (this.dead) return; this.sneeze = false; this.age += dt;
    if (this.dying < 0) { this.scl('base'); this.mv('base'); this.rot('base'); this.def.anim(this, dt, t, c); if (this.flinch > 0) { this.flinch = max(0, this.flinch - dt * 2.4); const f = this.flinch; this.b.base.rotation.z += sin(f * 22) * 0.16 * f; this.b.base.scale.x *= 1 + 0.18 * sin(f * 26) * f; this.shock(f > 0.45 ? 1 : f / 0.45); } return; }
    const e = (this.dying += dt), B = this.b.base, S = this.box.y > 1.2 ? this.box.y : 0;
    if (e < DIE.shock) { const k = e / DIE.shock; this.shock(1); this.scl('base', 1 - 0.12 * k, 1 + 0.2 * k, 1 - 0.12 * k); return; }
    if (e < DIE.squash) { const k = (e - DIE.shock) / (DIE.squash - DIE.shock); this.scl('base', 0.88 + 0.62 * k, 1.2 - 0.75 * k, 0.88 + 0.5 * k); B.position.y = S * 0.75 * k; return; }
    if (!this.burst) { this.burst = true; this.group.updateMatrixWorld(true); const R = this.b.root, cy = this.box.y; this.pieces.forEach((b, i) => { R.attach(b); const v = this.vel[i], h = (n) => hash(i * 3.7 + n + this.ph) - 0.5, p = b.position; v.x = p.x * 3.4 + this.dir * 5.5 + h(1) * 6; v.y = 4.2 + (p.y - cy) * 3 + h(2) * 5; v.z = -2.5 + h(3) * 9 + p.z * 2; v.a = h(4) * 26; v.b = h(5) * 22; v.c = -this.dir * 6 + h(6) * 26; v.s.copy(b.scale); });
      B.scale.setScalar(0.0001); /* loose glue parts (mouths, steam) vanish */ }
    const u = (e - DIE.squash) / (DIE.end - DIE.squash), sh = u > 0.62 ? max(0.0001, 1 - ((u - 0.62) / 0.38) ** 2) : 1;
    this.pieces.forEach((b, i) => { const v = this.vel[i], d = b.userData.d; v.y -= 17 * dt; b.position.x += v.x * dt; b.position.y += v.y * dt; b.position.z += v.z * dt; b.rotation.x += v.a * dt; b.rotation.y += v.b * dt; b.rotation.z += v.c * dt; if (v.s.x < 0.02) return; /* already gone, like the ninja's leaf */ const k = min(1, u * 3); b.scale.set((v.s.x + (d.s[0] - v.s.x) * k) * sh, (v.s.y + (d.s[1] - v.s.y) * k) * sh, (v.s.z + (d.s[2] - v.s.z) * k) * sh); });
    if (e >= DIE.end) { this.dead = true; this.group.visible = false; }
  }
  /** shocked face, k 0..1 */
  shock(k) { const B = this.b; for (const s of 'LR') { if (!B['eye' + s]) continue; const q = 1 + 0.42 * k; this.scl('eye' + s, q, q * (1 + 0.12 * k), 1 + 0.2 * k); const l = B['lid' + s]; l.rotation.x += (-1.5 - l.rotation.x) * k; const p = B['pup' + s]; p.rotation.x *= 1 - k; p.rotation.y *= 1 - k; const z = 1 - 0.45 * k; p.scale.set(z, z, 1); if (B['brow' + s]) { const d = B['brow' + s].userData.d; B['brow' + s].position.y = d.at[1] + k * 0.16; B['brow' + s].rotation.z = d.r[2] * (1 - k) + (s === 'L' ? 0.4 : -0.4) * k; } }
    if (B.mouth) { this.scl('mouth', max(0.001, 1 - k)); const m = max(0.001, k); B.mouthO.scale.set(m, m, m); } }
  /** whip hit. dir: number (or vector) whose sign says which way the bits fly. Not lethal while hp > 1. Returns true if it died. */
  hit(dir = 1) { this.hp--; if (this.hp <= 0) { this.splat(dir); return true; } this.flinch = 1; this.def.hurt?.(this); return false; }
  splat(dir = 1) { if (this.dying >= 0) return; const d = typeof dir === 'object' && dir ? dir.x : dir; this.dir = Math.sign(d || 0) || (hash(this.ph) > 0.5 ? 1 : -1); this.dying = 0; this.flinch = 0; }
  dispose() { this.skeleton.dispose(); this.group.removeFromParent(); }
}
