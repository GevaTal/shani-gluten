// The boss puppet: skinned body + ink, two-bone IK limbs, eyes, talking mouth, pose-to-pose clips with inertial blending, springs, steam, stars.
import * as THREE from 'three';
import { toon, PAL, clamp, lerp, ease } from '../shared/look.js';
import { C, fromGeo, M } from './sculpt.js';

const V = THREE.Vector3, Q = THREE.Quaternion;
// --- materials: body and ink share the swell, so the outline stays on the skin
const swellGL = `transformed += normal * aFx.z * uSwell * (0.35 + 0.65 * max(0.0, sin(position.x * 4.3 + uT * 5.0) * sin(position.y * 3.7 - uT * 4.0) * sin(position.z * 4.9 + uT * 3.0) + 0.35));`;
// raw dough (parts with seam -1): lit a little from inside, air bubbles, and toasted patches that spread in rage
const doughGL = `
      float dg = clamp(-vFx.y, 0.0, 1.0); outgoingLight = mix(outgoingLight, diffuseColor.rgb * mix(vec3(1.04), vec3(1.0, 0.96, 0.9), dg), mix(0.32, 0.5, dg));
      if (dg > 0.5) { vec3 bp = vBind * 2.7; vec3 bi = floor(bp - 0.5); float best = 9.0, br = 0.1; vec3 bo = vec3(0.0);
        for (int i = 0; i < 8; i++) { vec3 c = bi + vec3(float(i & 1), float((i >> 1) & 1), float((i >> 2) & 1)); vec3 h = fract(sin(vec3(dot(c, vec3(127.1, 311.7, 74.7)), dot(c, vec3(269.5, 183.3, 246.1)), dot(c, vec3(113.5, 271.9, 124.6)))) * 43758.5453); vec3 q = bp - c - 0.3 - 0.4 * h; float r = (0.1 + 0.2 * h.x * h.y) * (1.0 + uRage * (0.7 + 0.5 * sin(uT * (3.0 + 4.0 * h.z) + h.x * 6.3))), d = length(q) / r; if (d < best) { best = d; bo = q / r; } }
        float tn = sin(vBind.x * 3.1 + 1.3) * sin(vBind.y * 2.7 + 0.4) + 0.6 * sin(vBind.x * 6.7 - vBind.y * 5.1 + vBind.z * 4.0) * sin(vBind.z * 5.3 + 1.0), ts = uRage * smoothstep(0.75 - uRage * 0.55, 1.0 - uRage * 0.55, tn);
        outgoingLight *= mix(vec3(1.0), vec3(0.72, 0.42, 0.17), ts); outgoingLight *= mix(vec3(1.0), vec3(0.6, 0.4, 0.3), uRage * smoothstep(0.55, 0.95, tn));
        float ed = smoothstep(1.0, 0.82, best), up = dot(bo, vec3(-0.45, 0.75, 0.45)); outgoingLight *= mix(vec3(1.0), mix(vec3(0.62, 0.45, 0.28), vec3(1.07, 1.05, 1.0), smoothstep(-0.55, 0.35, up)), ed); }`;
export function bossMat(uni, { key = '', dough = false, ...extra } = {}) {
  const m = toon(0xffffff, { own: true, vertexColors: true, rim: 0.42, ...extra }), prev = m.onBeforeCompile;
  m.onBeforeCompile = (s) => { prev(s); Object.assign(s.uniforms, uni);
    s.vertexShader = 'attribute vec3 aFx; varying vec3 vFx, vBind; uniform float uSwell, uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFx = aFx; vBind = position;\n' + swellGL);
    s.fragmentShader = 'varying vec3 vFx, vBind; uniform float uRage, uFlash, uT; uniform vec3 uHot, uTint;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 gN = normalize(normal), gV = normalize(vViewPosition); float hl = max(dot(gN, normalize(normalize(vec3(-0.45, 0.85, 0.5)) + gV)), 0.0);
${dough ? doughGL : ''}
      outgoingLight *= mix(vec3(1.0), uTint, uRage * min(1.0, vFx.z * 4.0));
      outgoingLight += vec3(1.0, 0.94, 0.8) * vFx.x * (smoothstep(0.35, 0.6, pow(hl, 42.0)) * 0.75 + pow(hl, 7.0) * 0.16);
      outgoingLight = mix(outgoingLight, uHot, clamp(vFx.y * uRage * (0.8 + 0.2 * sin(uT * 7.0 + gN.x * 6.0)), 0.0, 1.0));
      outgoingLight = mix(outgoingLight, vec3(1.0, 0.95, 0.85), uFlash);
      #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'boss' + key + (dough ? 'D' : ''); return m;
}
export function inkMat(uni, w) { const m = new THREE.MeshBasicMaterial({ color: PAL.ink, side: THREE.BackSide });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, uni); s.vertexShader = 'attribute vec3 aFx; uniform float uSwell, uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${swellGL}\ntransformed += normalize(normal) * ${w.toFixed(4)};`); }; m.customProgramCacheKey = () => 'bossink' + w; return m; }

// --- clips. keys: [time, pose, easing INTO that pose]. Channels left out of a pose rest at the default.
const E = { io: (t) => t * t * (3 - 2 * t), out: ease.out, in: ease.in, in2: (t) => t * t, back: (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, el: (t) => (t >= 1 ? 1 : 1 - Math.exp(-5.5 * t) * Math.cos(t * 15)), hold: (t) => (t >= 1 ? 1 : 0), lin: (t) => t };
export const clip = (dur, keys, o = {}) => ({ dur, keys, blend: 0.22, ...o });
function compile(c, names, def) { const dn = { ...def }; c.K = c.keys.map(([t, pose, e]) => { for (const k in pose) if (!(k in dn)) throw new Error('unknown channel ' + k); return { t, e: E[e || 'io'], v: Float32Array.from(names, (n) => pose[n] ?? def[n]) }; }); return c; }
function evalClip(c, t, out, lag) { const K = c.K, n = out.length;
  for (let i = 0; i < n; i++) { const tt = Math.max(0, t - lag[i]); let j = 0; while (j < K.length - 1 && K[j + 1].t <= tt) j++; const a = K[j], b = K[j + 1]; out[i] = b ? lerp(a.v[i], b.v[i], b.e((tt - a.t) / (b.t - a.t))) : a.v[i]; } }

export const BASE = { X: 0, Y: 0, Z: 0, RX: 0, RY: 0, RZ: 0, SQ: 1, SC: 1, hx: 0, hy: 0, hz: 0, hrx: 0, hry: 0, hrz: 0, cy: 0, cx: 0, crx: 0, cry: 0, crz: 0, csq: 1, nrx: 0, nry: 0, nrz: 0, ny: 0, nsq: 1,
  lx: 0, ly: 0, lz: 0, lw: 0, lrx: 0, lry: 0, lrz: 0, le: 0, lc: 0, rx: 0, ry: 0, rz: 0, rw: 0, rrx: 0, rry: 0, rrz: 0, re: 0, rc: 0, flx: 0, fly: 0, flz: 0, flr: 0, frx: 0, fry: 0, frz: 0, frr: 0,
  bY: 0, bA: 0, bD: 0, uL: 0.2, dL: 0.05, tl: 0, wk: 0, ex: 0, ey: 0, es: 1, pu: 1, mo: 0, ms: 0, mw: 1, mk: 0, mt: 1, mp: 0, talk: 0, prop: 0, stars: 0, look: 1 };

export class Spring3 { constructor(k = 90, d = 9) { this.k = k; this.d = d; this.p = new V(); this.v = new V(); this.o = new V(); this.on = false; }
  /** follow target; returns lag offset (spring - target) */
  step(tx, ty, tz, dt) { if (!this.on) { this.p.set(tx, ty, tz); this.on = true; } const n = 2, h = dt / n; for (let i = 0; i < n; i++) { this.v.x += ((tx - this.p.x) * this.k - this.v.x * this.d) * h; this.v.y += ((ty - this.p.y) * this.k - this.v.y * this.d) * h; this.v.z += ((tz - this.p.z) * this.k - this.v.z * this.d) * h; this.p.addScaledVector(this.v, h); } return this.o.set(clamp(this.p.x - tx, -1.5, 1.5), clamp(this.p.y - ty, -1.5, 1.5), clamp(this.p.z - tz, -1.5, 1.5)); } }

// --- eyes: ball, iris, lids as parts of the one body mesh
export function addEye(b, clay, name, head, [x, y, z], r, { iris = C(0x7a4a1a), lid, sclera = C(0xfffaf0), irisR = 0.62, pupilR = 0.34, glossy = 1, lidSwell = 0.3 } = {}) {
  b.add(name + 'S', head, x, y, z).add(name + 'B', name + 'S', x, y, z).add(name + 'U', name + 'S', x, y, z).add(name + 'D', name + 'S', x, y, z);
  clay.add(fromGeo(new THREE.SphereGeometry(r, 20, 14), M(x, y, z)), { c: sclera, w: name + 'S', gloss: 0.35 });
  const capG = (rr, a) => fromGeo(new THREE.SphereGeometry(r * rr, 18, 4, 0, Math.PI * 2, 0, a), M(x, y, z, Math.PI / 2, 0, 0)); const dark = iris.clone().multiplyScalar(0.35);
  clay.add(capG(1.012, irisR * 1.12), { c: dark, w: name + 'B', gloss: 0, ink: false }); clay.add(capG(1.024, irisR), { c: (px, py) => iris.clone().lerp(C(0xffffff), clamp((y - py) / r * 0.55 + 0.05, 0, 0.4)), w: name + 'B', gloss: 0, ink: false }); clay.add(capG(1.036, pupilR), { c: C(0x140a12), w: name + 'B', gloss: 0, ink: false });
  const hi = (ax, ay, a) => fromGeo(new THREE.SphereGeometry(r * 1.05, 10, 3, 0, Math.PI * 2, 0, a), new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(ax)).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2 - ay)));
  clay.add(hi(-0.3, 0.34, 0.2), { c: C(0xffffff).multiplyScalar(1.4), w: name + 'S', gloss: 0, ink: false }); clay.add(hi(0.26, -0.26, 0.1), { c: C(0xffffff), w: name + 'S', gloss: 0, ink: false });
  const shell = (up) => { const g = new THREE.SphereGeometry(r * 1.085, 20, 9, 0, Math.PI * 2, 0, Math.PI / 2 + 0.03); if (!up) g.rotateX(Math.PI); g.translate(x, y, z); return fromGeo(g); };
  clay.add(shell(true), { c: lid, w: name + 'U', gloss: glossy * 0.5, swell: lidSwell }); clay.add(shell(false), { c: lid, w: name + 'D', gloss: glossy * 0.3, swell: lidSwell });
}

/** Mouth with 3D lips, teeth and tongue; vertices are rewritten each frame from open/smile/skew/pucker, lying on the face surface. */
export class Mouth {
  constructor(uni, { at, w, lip = 0.09, f, zMax, head, lipC, teeth = C(0xfffaf0), tongue = C(0xe8506a), dark = C(0x3a0d1c), teethH = 0.24, jag = 0, gold = -1, goldW = 2.5, gaps = 0, dough = false, lift = 0.012 }) {
    Object.assign(this, { at, w, lip, teethH, jag, lift, head }); const n = this.n = 44, R = this.R = 7, N2 = n * 2; this.a = { o: 0, s: 0, w: 1, k: 0, t: 1, p: 0 };
    // face surface height map
    const G = this.G = 25, H = this.H = new Float32Array(G * G), hw = this.hw = w * 1.75; for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const x = at[0] + (i / (G - 1) * 2 - 1) * hw, y = at[1] + (j / (G - 1) * 2 - 1) * hw; let z = zMax, k = 0; while (k++ < 80 && z > head[2] - 0.6) { const d = f(x, y, z); if (d < 0.004) break; z -= Math.max(0.01, d * 0.7); } H[j * G + i] = z - head[2]; }
    const nv = (n + 1) * 8 + N2 * R, pos = this.pos = new Float32Array(nv * 3), nor = this.nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), fx = new Float32Array(nv * 3), idx = [];
    const put = (i, c, g = 0) => { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; fx[i * 3] = g; nor[i * 3 + 2] = 1; }, tdk = teeth.clone().multiplyScalar(0.72), deep = dark.clone().multiplyScalar(0.45), tdark = tongue.clone().multiplyScalar(0.55), gc = C(0xffb91f);
    for (let i = 0; i <= n; i++) { const b = i * 8, isG = gold >= 0 && Math.abs(i - gold) < goldW; const gap = gaps && i % gaps === 0 && i > 0 && i < n; put(b, isG ? gc : gap ? tdark : tdk, 0); put(b + 1, isG ? gc : gap ? tdk : teeth, isG ? 1 : 0.3); put(b + 2, deep); put(b + 3, dark); put(b + 4, tongue, 0.5); put(b + 5, tdark); put(b + 6, teeth); put(b + 7, tdk);
      if (i < n) for (const q of [0, 2, 4]) { const a = b + q, c = a + 8; idx.push(a, a + 1, c + 1, a, c + 1, c); } }
    const L0 = this.L0 = (n + 1) * 8, lipD = lipC.clone().multiplyScalar(0.62), ik = C(PAL.ink); for (let i = 0; i < N2; i++) for (let j = 0; j < R; j++) { put(L0 + i * R + j, j === 0 ? ik : j === R - 1 ? lipD : lipC, j > 1 && j < 5 ? 0.9 : 0); if (j < R - 1) { const a = L0 + i * R + j, b = L0 + ((i + 1) % N2) * R + j; idx.push(a, a + 1, b, a + 1, b + 1, b); } }
    const g = new THREE.BufferGeometry(); this.pA = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage); this.nA = new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.pA); g.setAttribute('normal', this.nA); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aFx', new THREE.BufferAttribute(fx, 3)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, bossMat(uni, { side: THREE.DoubleSide, key: 'm', dough, rim: 0.15 })); this.mesh.frustumCulled = false; this.cx = new Float32Array(N2); this.cy = new Float32Array(N2); this.cr = new Float32Array(N2); this.set({ mo: 0, ms: 0, mw: 1, mk: 0, mt: 1, mp: 0 });
  }
  z(x, y) { const G = this.G, u = clamp((x / this.hw + 1) / 2, 0, 0.9999) * (G - 1), v = clamp((y / this.hw + 1) / 2, 0, 0.9999) * (G - 1), i = u | 0, j = v | 0, a = u - i, b = v - j, H = this.H; return lerp(lerp(H[j * G + i], H[j * G + i + 1], a), lerp(H[(j + 1) * G + i], H[(j + 1) * G + i + 1], a), b); }
  set(P) {
    const { n, R, pos, nor, cx, cy, cr, L0 } = this, N2 = n * 2, pk = clamp(P.mp, 0, 1), W = this.w * P.mw * (1 - 0.62 * pk), open = Math.max(0, P.mo), X0 = this.at[0] - this.head[0], Y0 = this.at[1] - this.head[1];
    const put = (i, x, y, dz) => { pos[i * 3] = X0 + x; pos[i * 3 + 1] = Y0 + y; pos[i * 3 + 2] = this.z(x, y) + dz; };
    for (let i = 0; i <= n; i++) { const s = Math.sin((i / n - 0.5) * Math.PI), s2 = s * s, x = s * W, arch = P.ms * this.w * 0.5 * (s2 - 0.42) + P.mk * s * this.w * 0.26, gape = open * this.w * Math.pow(1 - s2 * s2 * (1 - 0.0001), 0.55) * (1 + pk * 0.2), up = gape * (0.42 - 0.3 * clamp(P.ms, -0.4, 1));
      const U = arch + up, L = arch + up - gape, hh = Math.sqrt(1 - s2 * 0.9), th = this.teethH * this.w * P.mt * hh * (1 - this.jag * Math.abs(Math.sin(s * 9.4))), tb = Math.max(L, U - th), tt = Math.min(tb, L + gape * 0.42 * (1 - s2)), b = i * 8, l = this.lift;
      put(b, x, U, l); put(b + 1, x, tb, l * 1.4); put(b + 2, x, tb, l * 0.6); put(b + 3, x, tt, l * 0.6); put(b + 4, x, tt, l * 1.8); put(b + 5, x, L, l * 1.2);
      const r = this.lip * (0.45 + 0.55 * hh) * (1 + pk * 1.1); cx[i] = x * 1.0; cy[i] = U + r * 0.5; cr[i] = r * 0.92; if (i > 0 && i < n) { const o = N2 - i; cx[o] = x; cy[o] = L - r * 0.55; cr[o] = r * 1.12; } else cy[i] = (U + L) / 2; }
    for (let i = 0; i < N2; i++) { const a = (i + N2 - 1) % N2, b = (i + 1) % N2; let tx = cx[b] - cx[a], ty = cy[b] - cy[a]; const l = Math.hypot(tx, ty) || 1; const ox = -ty / l, oy = tx / l, r = cr[i];
      for (let j = 0; j < R; j++) { const q = L0 + i * R + j, an = j === 0 ? -0.25 : lerp(-0.05, Math.PI, (j - 1) / (R - 2)), k = j === 0 ? 1.45 : 1, c = Math.cos(an) * k, sn = Math.sin(an); put(q, cx[i] + ox * r * c, cy[i] + oy * r * c, r * sn * 0.95 + 0.012); nor[q * 3] = ox * Math.cos(an); nor[q * 3 + 1] = oy * Math.cos(an); nor[q * 3 + 2] = Math.max(0.05, sn); } }
    this.pA.needsUpdate = true; this.nA.needsUpdate = true;
  }
}

// --- steam and dizzy stars
const O = new THREE.Object3D();
function steamMat(color, opacity) { const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }); m.onBeforeCompile = (s) => { s.vertexShader = 'varying vec3 vN, vP;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvN = normalMatrix * normal; vP = -mvPosition.xyz;'); s.fragmentShader = 'varying vec3 vN, vP;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'float sf = clamp(dot(normalize(vN), normalize(vP)), 0.0, 1.0); diffuseColor.a *= sf * sf * sf; outgoingLight *= 0.86 + 0.14 * smoothstep(-0.2, 0.7, normalize(vN).y);\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'steam'; return m; }
export class Puffs { constructor(n, color = 0xfff4e6, opacity = 0.6) { this.m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), steamMat(color, opacity), n); this.m.frustumCulled = false; this.q = Array.from({ length: n }, () => ({ l: 9, d: 1, p: new V(), v: new V(), s: 1 })); this.i = 0; this.step(0); }
  emit(x, y, z, vx, vy, vz, s, d) { const q = this.q[this.i = (this.i + 1) % this.q.length]; q.l = 0; q.d = d; q.s = s; q.p.set(x, y, z); q.v.set(vx, vy, vz); }
  step(dt) { let any = false; this.q.forEach((q, i) => { q.l += dt; const k = q.l / q.d; if (k < 1) { any = true; q.p.addScaledVector(q.v, dt); q.v.multiplyScalar(1 - dt * 1.2); O.position.copy(q.p); O.scale.setScalar(q.s * (0.3 + 0.9 * Math.sqrt(k)) * Math.min(1, (1 - k) * 2.4)); } else O.scale.setScalar(0); O.rotation.set(0, 0, 0); O.updateMatrix(); this.m.setMatrixAt(i, O.matrix); }); this.m.visible = any; this.m.instanceMatrix.needsUpdate = true; } }
function starGeo() { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.45 : 1, a = i / 10 * Math.PI * 2 + Math.PI / 2; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } const g = new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false }); g.translate(0, 0, -0.15); return g; }

const _a = new V(), _b = new V(), _c = new V(), _d = new V(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _q = new Q(), _q2 = new Q(), _e = new THREE.Euler();
const basis = (dir, pole, out) => { _c.crossVectors(dir, pole).normalize(); if (_c.lengthSq() < 0.5) _c.set(0, 0, 1); _d.crossVectors(_c, dir); return out.makeBasis(dir, _d, _c); };

/** spec: {bones, geo:{body,ink}, inkW, limbs:{l,r,fl,fr}, eyes:[names], brows:[l,r], mouth:{}, def, clips, hot, tint, handBone, release, setup, post} */
let blobT = null; const blobTex = () => { if (blobT) return blobT; const n = 64, d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const r = Math.hypot((i % n + 0.5) / n * 2 - 1, (Math.floor(i / n) + 0.5) / n * 2 - 1), a = clamp(1 - r, 0, 1); d.set([255, 255, 255, 190 * a * a * (3 - 2 * a) * 1], i * 4); } blobT = new THREE.DataTexture(d, n, n); blobT.minFilter = blobT.magFilter = THREE.LinearFilter; blobT.needsUpdate = true; return blobT; };
export class Boss {
  constructor(id, spec) {
    this.id = id; this.spec = spec; this.rage = 0; this.group = new THREE.Group(); this.group.name = 'boss-' + id; this.dead = false; this.release = spec.release; this.impact = spec.impact; this.t = 0;
    const u = this.uni = { uRage: { value: 0 }, uSwell: { value: 0 }, uT: { value: 0 }, uFlash: { value: 0 }, uHot: { value: C(spec.hot).multiplyScalar(1.7) }, uTint: { value: C(spec.tint) } };
    const bones = spec.bones.def.map((d) => { const b = new THREE.Bone(); b.name = d.name; return b; }); this.b = {}; this.rest = {};
    const inv = []; spec.bones.def.forEach((d, i) => { const b = bones[i], par = d.parent && spec.bones.at(d.parent); this.b[d.name] = b; b.position.set(d.p[0] - (par?.[0] || 0), d.p[1] - (par?.[1] || 0), d.p[2] - (par?.[2] || 0)); this.rest[d.name] = b.position.clone(); d.parent ? this.b[d.parent].add(b) : this.group.add(b); inv.push(new THREE.Matrix4().makeTranslation(-d.p[0], -d.p[1], -d.p[2])); });
    this.group.updateMatrixWorld(true); this.skel = new THREE.Skeleton(bones, inv);
    const body = this.body = new THREE.SkinnedMesh(spec.geo.body, bossMat(u, spec.look)); /* no real shadow: the blob below is enough and saves a whole second draw of the body */ const ink = this.ink = new THREE.SkinnedMesh(spec.geo.ink, inkMat(u, spec.inkW ?? 0.05)); for (const m of [body, ink]) { m.frustumCulled = false; m.bind(this.skel, new THREE.Matrix4()); this.group.add(m); }
    if (spec.mouth) { this.mouth = new Mouth(u, spec.mouth); this.b.head.add(this.mouth.mesh); }
    const [bw, bd] = spec.blob ?? [3, 2.2]; this.blob = new THREE.Mesh(new THREE.PlaneGeometry(bw * 2, bd * 2, 6, 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTex(), color: 0x12061c, transparent: true, depthWrite: false })); this.blob.renderOrder = -1; this.group.add(this.blob);
    this.puffs = new Puffs(spec.puffs ?? 14, spec.puffColor ?? 0xfff4e6, 0.55); this.group.add(this.puffs.m);
    this.stars = new THREE.InstancedMesh(starGeo(), new THREE.MeshBasicMaterial({ color: C(0xffd23c).multiplyScalar(1.5) }), 5); this.stars.frustumCulled = false; this.stars.visible = false; this.b.head.add(this.stars);
    this.hand = new THREE.Object3D(); this.b[spec.handBone].add(this.hand); if (spec.handAt) this.hand.position.fromArray(spec.handAt);
    const def = this.def = { ...BASE, ...spec.def }; this.names = Object.keys(def); this.n = this.names.length; this.P = { ...def }; this.cur = new Float32Array(this.n); this.off = new Float32Array(this.n); this.lag = Float32Array.from(this.names, (k) => (/^(n|ex|ey)/.test(k) && k !== 'n' ? 0.045 : /^(lr|rr|lc|rc)/.test(k) ? 0.03 : 0)); this.offT = 1; this.offD = 0.2;
    this.clips = {}; for (const k in spec.clips) this.clips[k] = compile({ ...spec.clips[k] }, this.names, def);
    this.lookX = 0; this.nextShot = null; this.shot = Object.keys(spec.props)[0]; this.blink = 2; this.sayT = 0; this.springs = {}; spec.setup?.call(this); this.play('idle'); this.offT = 9; this.update(0, 0, {}); this.ready = true;
  }
  spring(name, k, d) { return this.springs[name] ??= new Spring3(k, d); }
  /** throw takes {shot}: what he holds in the wind-up. Without it: boss.nextShot (used once), else his usual shot */
  play(name, { shot } = {}) { if (name === 'throw') { const p = this.spec.props, k = shot ?? this.nextShot; this.shot = k in p ? k : Object.keys(p)[0]; this.nextShot = null; }
    const c = this.clips[name] ?? this.clips.idle; this.anim = name; this.clip = c; this.at = 0; this.dead = false;
    if (c.cut) this.offT = 9; else { evalClip(c, 0, this.off, this.lag); this.toP(this.off); c.add?.(this.P, 0, this); this.names.forEach((k, i) => { this.off[i] = this.cur[i] - this.P[k]; }); this.offT = 0; this.offD = c.blend; }
    if (name === 'hurt') this.uni.uFlash.value = 0.75; this.spec.onPlay?.call(this, name); if (c.cut && this.ready) this.update(0, 0, {}); return c.dur; }
  /** ready for another fight */
  reset() { this.rage = 0; this.uni.uRage.value = this.uni.uFlash.value = 0; this.sayT = 0; for (const k in this.springs) this.springs[k].on = false; this.puffs.q.forEach((q) => { q.l = 9; }); this.play('idle'); this.offT = 9; this.update(0, 0, {}); }
  /** move the lips for this long, over any animation */
  say(sec) { this.sayT = sec; }
  /** size of the thing in the throwing hand; only the chosen one shows */
  props(v) { const p = this.spec.props; for (const k in p) this.b[p[k]].scale.setScalar(k === this.shot ? Math.max(0.0005, v) : 0.0005); }
  toP(arr) { for (let i = 0; i < this.n; i++) this.P[this.names[i]] = arr[i]; }
  limb(L, tx, ty, tz, world, poleSpin, hrx, hry, hrz) {
    const s = this.spec.limbs[L], A = this.b[s.b[0]], B = this.b[s.b[1]], H = this.b[s.b[2]], R = s.rt ??= this.limbRest(s); _a.set(tx, ty, tz);
    if (world > 0) { let o = A.parent; _m.identity(); while (o && o !== this.b.root) { o.updateMatrix(); _m.premultiply(o.matrix); o = o.parent; } _b.copy(_a).applyMatrix4(_m2.copy(_m).invert()).add(s.par); _a.lerp(_b, world); }
    _a.sub(R.A); let d = _a.length(); const st = Math.max(1, d / ((R.la + R.lb) * 0.995)), la = R.la * st, lb = R.lb * st; d = Math.max(d, Math.abs(la - lb) * 1.05 + 0.05); const dir = _a.normalize();
    const pole = _b.copy(R.pole); if (poleSpin) pole.applyAxisAngle(dir, poleSpin); pole.addScaledVector(dir, -pole.dot(dir)); if (pole.lengthSq() < 1e-4) pole.set(0, 0, 1); pole.normalize();
    const x = clamp((la * la - lb * lb + d * d) / (2 * d), -la, la), h = Math.sqrt(Math.max(0, la * la - x * x)); R.d1.copy(dir).multiplyScalar(x).addScaledVector(pole, h).divideScalar(la); R.d2.copy(dir).multiplyScalar(d).addScaledVector(R.d1, -la).divideScalar(lb); R.pl.copy(pole);
    A.quaternion.setFromRotationMatrix(basis(R.d1, R.pl, _m)).multiply(R.qa); _q.setFromRotationMatrix(basis(R.d2, R.pl, _m)).multiply(R.qb); B.quaternion.copy(A.quaternion).invert().multiply(_q); B.position.copy(this.rest[s.b[1]]).multiplyScalar(st); H.position.copy(this.rest[s.b[2]]).multiplyScalar(st); _e.set(hrx, hry, hrz, 'YXZ'); H.quaternion.setFromEuler(_e);
    if (s.flat) { _q2.copy(_q).invert(); H.quaternion.premultiply(_q2); }
  }
  limbRest(s) { const at = (n) => new V(...this.spec.bones.at(n)), A = at(s.b[0]), B = at(s.b[1]), H = at(s.b[2]), pole = new V(...s.pole).normalize(), ab = B.clone().sub(A), bh = H.clone().sub(B); s.par = at(this.spec.bones.def[this.spec.bones.map[s.b[0]]].parent); const r = { A, la: ab.length(), lb: bh.length(), pole, d1: new V(), d2: new V(), pl: new V() }; ab.normalize(); bh.normalize();
    r.qa = new Q().setFromRotationMatrix(basis(ab, pole, new THREE.Matrix4())).invert(); r.qb = new Q().setFromRotationMatrix(basis(bh, pole, new THREE.Matrix4())).invert(); return r; }
  update(dt, t, { heroX = 0 } = {}) {
    const P = this.P, b = this.b, u = this.uni, rest = this.rest; this.t += dt; this.at += dt; let c = this.clip;
    if (c.loop) { if (this.at > c.dur) this.at %= c.dur; } else if (this.at >= c.dur) { if (c.end) { this.at = c.dur; this.dead = true; } else { this.play('idle'); c = this.clip; } }
    evalClip(c, this.at, this.cur, this.lag); this.toP(this.cur); c.add?.(P, this.at, this);
    this.offT += dt; if (this.offT < this.offD) { const k = 1 - E.io(this.offT / this.offD); for (let i = 0; i < this.n; i++) P[this.names[i]] += this.off[i] * k; }
    for (let i = 0; i < this.n; i++) this.cur[i] = P[this.names[i]]; // before blink, talk, temper and springs: those are layered, not blended
    u.uT.value = this.t; u.uRage.value = lerp(u.uRage.value, this.rage, 1 - Math.exp(-4 * dt)); u.uFlash.value *= Math.exp(-14 * dt); const rage = u.uRage.value;
    const cross = c.end || this.anim === 'hurt' || this.anim === 'dizzy' ? 0 : rage, m = (this.temper = lerp(this.temper ?? 0, cross, 1 - Math.exp(-14 * dt))); P.bA += m * 0.26; P.bY -= m * 0.05; P.uL = Math.max(0, P.uL - m * 0.22); P.ms -= m * 0.55; P.mo += m * 0.14; P.crz += m * 0.018 * Math.sin(this.t * 41);
    // root and spine
    b.root.position.set(P.X, P.Y, P.Z); b.root.rotation.set(P.RX, P.RY, P.RZ, 'YXZ'); const sx = P.SC / Math.sqrt(Math.max(0.05, P.SQ)); b.root.scale.set(sx, P.SC * P.SQ, sx);
    b.hips.position.set(rest.hips.x + P.hx, rest.hips.y + P.hy, rest.hips.z + P.hz); b.hips.rotation.set(P.hrx, P.hry, P.hrz, 'YXZ');
    b.chest.position.set(rest.chest.x + P.cx, rest.chest.y + P.cy, rest.chest.z); b.chest.rotation.set(P.crx, P.cry, P.crz, 'YXZ'); const cq = 1 / Math.sqrt(P.csq); b.chest.scale.set(cq, P.csq, cq);
    b.head.position.set(rest.head.x, rest.head.y + P.ny, rest.head.z); this.lookX += (heroX - this.lookX) * (1 - Math.exp(-7 * dt)); const lk = this.lookX * P.look; b.head.rotation.set(P.nrx, P.nry + lk * 0.07, P.nrz, 'YXZ'); const nq = 1 / Math.sqrt(P.nsq); b.head.scale.set(nq / cq, P.nsq / P.csq, nq / cq);
    if (this.spec.limbs.l) { this.limb('l', P.lx, P.ly, P.lz, P.lw, P.le, P.lrx, P.lry, P.lrz); this.limb('r', P.rx, P.ry, P.rz, P.rw, P.re, P.rrx, P.rry, P.rrz); }
    if (this.spec.limbs.fl) { this.limb('fl', P.flx, P.fly, P.flz, 1, 0, P.flr, 0, 0); this.limb('fr', P.frx, P.fry, P.frz, 1, 0, P.frr, 0, 0); }
    // face
    this.blink -= dt; if (this.blink < -0.16) this.blink = 1.6 + Math.random() * 3; const bl = this.blink < 0 ? Math.sin((-this.blink / 0.16) * Math.PI) : 0;
    for (let i = 0; i < 2; i++) { const e = this.spec.eyes[i], s = i ? 1 : -1, up = clamp(Math.max(P.uL + (i ? P.wk : 0), bl), 0, 1), dn = clamp(Math.max(P.dL + (i ? P.wk * 0.5 : 0), bl * 0.5), 0, 1);
      b[e + 'S'].scale.setScalar(P.es); b[e + 'B'].rotation.set(clamp(0.1 - P.ey, -0.6, 0.6), clamp(P.ex + lk * 0.2, -0.75, 0.75), 0, 'YXZ'); b[e + 'U'].rotation.set(lerp(-1.25, 0.5, up), 0, -s * P.tl); b[e + 'D'].rotation.set(lerp(1.35, 0.46, dn), 0, s * P.tl * 0.4);
      const br = b[this.spec.brows[i]], r0 = rest[this.spec.brows[i]]; br.position.set(r0.x, r0.y + P.bY + s * P.bD, r0.z); br.rotation.z = s * P.bA + P.bD * 0.5; }
    if (this.sayT > 0) this.sayT -= dt; if (this.mouth) { const tk = this.sayT > 0 ? Math.max(0.8, P.talk) : P.talk; if (tk > 0) { const w = Math.abs(Math.sin(this.t * 13) * 0.6 + Math.sin(this.t * 21.7) * 0.4); P.mo = Math.max(P.mo * (0.35 + 0.65 * w), 0) + tk * w * 0.42; P.mw *= 1 - 0.16 * tk * Math.sin(this.t * 9.3); } this.mouth.set(P); }
    this.stars.visible = P.stars > 0.02; if (this.stars.visible) { const o = this.spec.starAt; for (let i = 0; i < 5; i++) { const a = this.t * 3.6 + i * 1.2566; O.position.set(o[0] + Math.sin(a) * o[3], o[1] + Math.sin(a * 2) * 0.12, o[2] + Math.cos(a) * o[3] * 0.8); O.rotation.set(0, a * 1.5, 0.2); O.scale.setScalar(0.27 * P.stars); O.updateMatrix(); this.stars.setMatrixAt(i, O.matrix); } this.stars.instanceMatrix.needsUpdate = true; }
    this.spec.post?.call(this, P, dt, rage); { const up = Math.max(0, P.Y), k = P.SC * clamp(1 + Math.min(0, P.Y) * 0.14, 0, 1) / (1 + up * 0.2); this.blob.position.set(P.X + P.hx * 0.6, 0.03, P.Z); this.blob.scale.set(k, 1, k); this.blob.material.opacity = 1 / (1 + up * 0.5); this.blob.visible = k > 0.03; } this.puffs.step(dt);
  }
  /** position of a bone in group space, valid after update() */
  where(bone, out, x = 0, y = 0, z = 0) { let o = this.b[bone]; out.set(x, y, z); while (o && o !== this.group) { o.updateMatrix(); out.applyMatrix4(o.matrix); o = o.parent; } return out; }
  dispose() { this.skel.dispose(); this.body.material.dispose(); this.ink.material.dispose(); this.mouth?.mesh.geometry.dispose(); this.mouth?.mesh.material.dispose(); this.blob.geometry.dispose(); this.blob.material.dispose(); this.puffs.m.dispose(); this.puffs.m.geometry.dispose(); this.puffs.m.material.dispose(); this.stars.dispose(); this.stars.geometry.dispose(); this.stars.material.dispose(); }
}
