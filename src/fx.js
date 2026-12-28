// Particles, whip ribbon, speed lines, screen shake. Fixed pools, 6 draw calls at most, nothing allocated while running.
import * as THREE from 'three';
import { toon, curve, canvasTex, PAL, clamp } from './shared/look.js';

const R = Math.random, rr = (a, b) => a + R() * (b - a), G = 15, TAU = Math.PI * 2;
const lin = (list) => list.map((c) => new THREE.Color(c)); // working colour space
const COL = {
  crumbs: lin([0xe09a4c, 0xf0b768, PAL.crumb, PAL.dough, 0xb8692c]), crumbDust: lin([0xf3cf95, 0xffe9c4]), flour: lin([0xffffff, 0xfff4e2, 0xf4e6d8]), sauce: lin([PAL.sauce, 0xc92a1c, 0xff5a38]), corn: lin([PAL.corn, 0xffb81f, 0xfff0a0]),
  dough: lin([PAL.dough, 0xffeccb, 0xe9c98f]), bean: lin([PAL.bean, PAL.beanDark, 0x93dd63]), confetti: lin([PAL.pink, PAL.gold, PAL.bean, 0x4fc3ff, 0xb07bff, 0xffffff, 0xff7a3d]), stars: lin([PAL.gold, 0xfff07a]), spark: lin([0xfff3b8, 0xffd35c, 0xffffff]), ring: lin([0xffe9b0]), choco: lin([0x7a4020, 0x8f5029, 0x5f2f17]), foil: lin([0xffc83a, 0xffe07a, 0xe23a35]),
};
const PUFF = 0, SPARK = 1, STAR = 2, RING = 3;

/** solid bits: gravity, bounce, spin, stretch along the flight */
class Bits {
  constructor(scene, geo, mat, max) {
    this.m = new THREE.InstancedMesh(geo, mat, max); this.m.frustumCulled = false; this.m.castShadow = false; this.m.receiveShadow = false; this.m.visible = false; this.m.name = 'fx'; this.max = max; this.next = 0; this.live = 0;
    this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); this.m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    const f = () => new Float32Array(max); for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz', 'ax', 'ay', 'az', 'an', 'w', 'sx', 'sy', 'sz', 'age', 'life', 'mode', 'hit', 'drag', 'cr', 'cg', 'cb']) this[k] = f();
    scene.add(this.m);
  }
  add(x, y, z, vx, vy, vz, sx, sy, sz, life, col, mode = 0, drag = 0.4) {
    const i = this.next; this.next = (i + 1) % this.max; this.x[i] = x; this.y[i] = y; this.z[i] = z; this.vx[i] = vx; this.vy[i] = vy; this.vz[i] = vz; this.sx[i] = sx; this.sy[i] = sy; this.sz[i] = sz; this.age[i] = 0; this.life[i] = life; this.mode[i] = mode; this.hit[i] = 0; this.drag[i] = drag;
    const a = R() * TAU, b = R() * 2 - 1, c = Math.sqrt(1 - b * b); this.ax[i] = Math.cos(a) * c; this.ay[i] = b; this.az[i] = Math.sin(a) * c; this.an[i] = R() * TAU; this.w[i] = rr(6, 17) * (R() < 0.5 ? -1 : 1); const v = rr(0.9, 1.1); this.cr[i] = col.r * v; this.cg[i] = col.g * v; this.cb[i] = col.b * v;
  }
  clear() { this.life.fill(0); this.m.visible = false; }
  update(dt, scroll, camZ) {
    const M = this.m.instanceMatrix.array, C = this.m.instanceColor.array; let n = 0;
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) continue; const t = (this.age[i] += dt); if (t >= this.life[i] || this.z[i] > camZ + 1) { this.life[i] = 0; continue; }
      const mode = this.mode[i], down = this.hit[i] > 0, flat = Math.min(this.sx[i], this.sy[i], this.sz[i]); let sx = this.sx[i], sy = this.sy[i], sz = this.sz[i];
      if (mode === 2) { this.vy[i] -= G * 0.32 * dt; const k = Math.exp(-1.9 * dt); this.vx[i] = this.vx[i] * k + Math.sin(t * 5 + i) * 2.4 * dt; this.vy[i] = Math.max(this.vy[i] * Math.exp(-1.2 * dt), -2.1); this.vz[i] *= k; } else if (!(down && mode === 1)) this.vy[i] -= G * dt;
      const dr = Math.exp(-this.drag[i] * dt); this.vx[i] *= dr; this.vz[i] *= dr; this.x[i] += this.vx[i] * dt; this.y[i] += this.vy[i] * dt; this.z[i] += (this.vz[i] + scroll * (down ? 1 : 0.4)) * dt; this.an[i] += this.w[i] * dt;
      const floor = mode === 1 ? 0.03 : flat * 0.8;
      if (this.y[i] < floor && this.vy[i] < 0 && Math.abs(this.x[i]) < 4.2) { this.y[i] = floor;
        if (mode === 1) { if (!down) { this.hit[i] = t; this.life[i] = t + rr(0.7, 1.1); } this.vx[i] = this.vy[i] = this.vz[i] = 0; } // wet: splat and stay
        else { this.hit[i] ||= t; const b = mode === 2 ? 0 : Math.abs(this.vy[i]) > 1.6 ? 0.42 : 0; this.vy[i] *= -b; this.vx[i] *= 0.62; this.vz[i] *= 0.62; this.w[i] *= b ? -0.6 : 0; } }
      const near = clamp((camZ - this.z[i] - 0.6) / 2.2, 0, 1), k = Math.min(1, t / 0.05 + 0.35) * Math.min(1, (this.life[i] - t) / 0.22) * near; let qx, qy, qz, qw;
      if (mode === 1) { // blobs: long in the air, pancakes on the ground
        if (this.hit[i] > 0) { const u = Math.min(1, (t - this.hit[i]) / 0.12), s = 1 + 0.9 * u + 0.35 * Math.sin(u * Math.PI); sx *= s; sz *= s; sy *= 1 - 0.78 * u; qx = qz = 0; qy = Math.sin(this.an[i] * 0.02); qw = Math.sqrt(1 - qy * qy); }
        else { const vx = this.vx[i], vy = this.vy[i], vz = this.vz[i], v = Math.hypot(vx, vy, vz) + 1e-5, s = 1 + Math.min(1.5, v * 0.14) + 0.12 * Math.sin(t * 26 + i); sy *= s; sx /= Math.sqrt(s); sz /= Math.sqrt(s); qw = 1 + vy / v; qx = vz / v; qy = 0; qz = -vx / v; if (qw < 1e-3) { qw = 0; qx = 1; qz = 0; } const l = 1 / Math.hypot(qx, qz, qw); qx *= l; qz *= l; qw *= l; }
      } else { const h = this.an[i] / 2, s = Math.sin(h); qx = this.ax[i] * s; qy = this.ay[i] * s; qz = this.az[i] * s; qw = Math.cos(h); }
      sx *= k; sy *= k; sz *= k; const o = n * 16, x2 = qx + qx, y2 = qy + qy, z2 = qz + qz, xx = qx * x2, xy = qx * y2, xz = qx * z2, yy = qy * y2, yz = qy * z2, zz = qz * z2, wx = qw * x2, wy = qw * y2, wz = qw * z2;
      M[o] = (1 - yy - zz) * sx; M[o + 1] = (xy + wz) * sx; M[o + 2] = (xz - wy) * sx; M[o + 3] = 0; M[o + 4] = (xy - wz) * sy; M[o + 5] = (1 - xx - zz) * sy; M[o + 6] = (yz + wx) * sy; M[o + 7] = 0; M[o + 8] = (xz + wy) * sz; M[o + 9] = (yz - wx) * sz; M[o + 10] = (1 - xx - yy) * sz; M[o + 11] = 0; M[o + 12] = this.x[i]; M[o + 13] = this.y[i]; M[o + 14] = this.z[i]; M[o + 15] = 1;
      C[n * 3] = this.cr[i]; C[n * 3 + 1] = this.cg[i]; C[n * 3 + 2] = this.cb[i]; n++;
    }
    this.live = n; this.m.count = n; this.m.visible = n > 0; if (n) { this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true; }
  }
}

/** soft things on camera-facing squares: puffs, sparkles, stars, shock rings. One draw call; glow and cover are mixed by premultiplied alpha. */
class Sprites {
  constructor(scene, max) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const at = (n, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }; this.P = at('iPos', 4); this.C = at('iCol', 4); this.K = at('iKind', 4); g.instanceCount = 0; this.g = g; this.max = max; this.next = 0;
    const atlas = canvasTex(768, 256, (c) => {
      // puff: a cloud of balls, red = light, alpha = shape
      const balls = [[128, 140, 72], [76, 140, 50], [180, 146, 50], [100, 92, 52], [160, 96, 54], [128, 186, 48]]; for (const [x, y, r] of balls) { const k = c.createRadialGradient(x, y, r * 0.55, x, y, r); k.addColorStop(0, 'rgba(205,205,205,1)'); k.addColorStop(1, 'rgba(205,205,205,0)'); c.fillStyle = k; c.fillRect(0, 0, 256, 256); }
      c.globalCompositeOperation = 'source-atop'; for (const [x, y, r] of balls) { const k = c.createRadialGradient(x - r * 0.25, y - r * 0.4, 0, x - r * 0.1, y - r * 0.2, r * 0.85); k.addColorStop(0, 'rgba(255,255,255,1)'); k.addColorStop(0.65, 'rgba(255,255,255,.75)'); k.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = k; c.fillRect(0, 0, 256, 256); } c.globalCompositeOperation = 'source-over';
      // sparkle: four thin points
      const g2 = c.createRadialGradient(384, 128, 0, 384, 128, 90); g2.addColorStop(0, 'rgba(255,255,255,.75)'); g2.addColorStop(0.35, 'rgba(255,255,255,.16)'); g2.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g2; c.fillRect(256, 0, 256, 256); c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 15 : 118; c[i ? 'lineTo' : 'moveTo'](384 + Math.cos(a) * r, 128 + Math.sin(a) * r); } c.fill();
      // star: round corners, ink edge, a shine
      const star = (r) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.52 : r; c[i ? 'lineTo' : 'moveTo'](640 + Math.cos(a) * q, 134 + Math.sin(a) * q); } c.closePath(); }; c.lineJoin = 'round'; star(84); c.strokeStyle = c.fillStyle = '#2a2a2a'; c.lineWidth = 52; c.stroke(); c.fill(); star(84); c.strokeStyle = c.fillStyle = '#d8d8d8'; c.lineWidth = 24; c.stroke(); c.fill(); star(50); c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = 14; c.stroke(); c.fill();
    });
    atlas.colorSpace = THREE.NoColorSpace;
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide, uniforms: { tA: { value: atlas }, uCurve: { value: curve } },
      vertexShader: `#include <common>
attribute vec4 iPos, iCol, iKind; varying vec2 vP; varying vec4 vC, vK;
void main(){ float c = cos(iKind.y), s = sin(iKind.y); vec2 q = mat2(c, s, -s, c) * position.xy * iPos.w; vP = position.xy; vC = iCol; vK = iKind;
 vec3 rt = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
 vec3 transformed = iPos.xyz + (iKind.w > .5 ? vec3(q.x, 0., q.y) : rt * q.x + up * q.y);
 #include <project_vertex>
 vC.a *= smoothstep(2.5, 6.3, -mvPosition.z); }`,
      fragmentShader: `uniform sampler2D tA; varying vec2 vP; varying vec4 vC, vK;
void main(){ vec3 c = vC.rgb; float a;
 if (vK.x > 2.5) { float r = length(vP), w = vK.z, aa = fwidth(r) * 1.5; float o = 1. - smoothstep(.96 - aa, .96, r), i = smoothstep(.96 - w - aa, .96 - w, r); a = o * i * mix(.35, 1., smoothstep(.96 - w, .96, r)); gl_FragColor = vec4(c * a * vC.a, a * vC.a * .35); return; }
 vec4 t = texture2D(tA, vec2((clamp(vP.x, -.99, .99) * .5 + .5 + vK.x) / 3., vP.y * .5 + .5));
 if (vK.x < .5) { a = smoothstep(vK.z, min(1., vK.z + .3), t.a) * vC.a; gl_FragColor = vec4(mix(c * vec3(.72, .66, .8), c, smoothstep(.8, .97, t.r)) * a, a); }
 else if (vK.x < 1.5) { a = t.a * vC.a; gl_FragColor = vec4(c * a, 0.); }
 else { a = t.a * vC.a; gl_FragColor = vec4(c * t.r * t.r * a, a); } }` });
    this.m = new THREE.Mesh(g, mat); this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 5; this.m.name = 'fx'; scene.add(this.m);
    for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz', 'r0', 'r1', 'rot', 'w', 'age', 'life', 'kind', 'flat', 'al', 'drag', 'grav', 'cr', 'cg', 'cb', 'wait']) this[k] = new Float32Array(max);
  }
  add(kind, x, y, z, vx, vy, vz, r0, r1, life, col, { lum = 1, al = 1, drag = 2, grav = 0, w = 0, flat = 0, rot = R() * TAU, wait = 0 } = NONE) { const i = this.next; this.next = (i + 1) % this.max; this.kind[i] = kind; this.x[i] = x; this.y[i] = y; this.z[i] = z; this.vx[i] = vx; this.vy[i] = vy; this.vz[i] = vz; this.r0[i] = r0; this.r1[i] = r1; this.life[i] = life; this.age[i] = -wait; this.rot[i] = rot; this.w[i] = w; this.flat[i] = flat; this.al[i] = al; this.drag[i] = drag; this.grav[i] = grav; this.cr[i] = col.r * lum; this.cg[i] = col.g * lum; this.cb[i] = col.b * lum; }
  clear() { this.life.fill(0); this.m.visible = false; this.g.instanceCount = 0; }
  update(dt, scroll) {
    const P = this.P.array, C = this.C.array, K = this.K.array; let n = 0;
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) continue; const t = (this.age[i] += dt), u = t / this.life[i]; if (u >= 1) { this.life[i] = 0; continue; } this.z[i] += scroll * (this.flat[i] ? 1 : 0.4) * dt; if (t < 0) continue;
      const k = Math.exp(-this.drag[i] * dt); this.vx[i] *= k; this.vy[i] = this.vy[i] * k - this.grav[i] * dt; this.vz[i] *= k; this.x[i] += this.vx[i] * dt; this.y[i] += this.vy[i] * dt; this.z[i] += this.vz[i] * dt; this.rot[i] += this.w[i] * dt;
      const kd = this.kind[i], e = 1 - (1 - u) ** 3; let r = this.r0[i] + (this.r1[i] - this.r0[i]) * e, a = this.al[i], x = 0;
      if (kd === PUFF) { x = u < 0.45 ? 0.05 : 0.05 + (u - 0.45) / 0.55 * 0.72; a *= Math.min(1, u * 12); } // puffs break up from the edges instead of just fading
      else if (kd === SPARK) { r *= Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.08)) ** 0.7 * (0.8 + 0.2 * Math.sin(t * 40 + i)); r = Math.max(0, r); } else if (kd === STAR) r *= u < 0.12 ? 0.4 + u / 0.12 * 0.75 : u > 0.75 ? (1 - u) / 0.25 : 1.15 - Math.min(0.15, (u - 0.12) * 1.5); else { x = 0.5 * (1 - e) + 0.02; a *= 1 - u * u; }
      const o = n * 4; P[o] = this.x[i]; P[o + 1] = this.y[i]; P[o + 2] = this.z[i]; P[o + 3] = r; C[o] = this.cr[i]; C[o + 1] = this.cg[i]; C[o + 2] = this.cb[i]; C[o + 3] = a; K[o] = kd; K[o + 1] = this.rot[i]; K[o + 2] = x; K[o + 3] = this.flat[i]; n++;
    }
    this.g.instanceCount = n; this.m.visible = n > 0; if (n) this.P.needsUpdate = this.C.needsUpdate = this.K.needsUpdate = true;
  }
}
const NONE = {};

/** glowing ribbons that follow objects. Smooth curve through the last points; width and heat fall with age. */
const TR = 4, KEEP = 22, SUB = 4, SEG = (KEEP - 1) * SUB + 1, LIFE = 0.2;
class Trails {
  constructor(scene, camera) {
    this.cam = camera; const nv = TR * SEG * 2, g = new THREE.BufferGeometry(), ix = []; this.pos = new THREE.BufferAttribute(new Float32Array(nv * 3), 3); this.col = new THREE.BufferAttribute(new Float32Array(nv * 4), 4); this.pos.setUsage(THREE.DynamicDrawUsage); this.col.setUsage(THREE.DynamicDrawUsage);
    const side = new Float32Array(nv); for (let i = 0; i < nv; i++) side[i] = i % 2 ? 1 : -1; for (let t = 0; t < TR; t++) for (let i = 0; i < SEG - 1; i++) { const a = (t * SEG + i) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setAttribute('position', this.pos); g.setAttribute('aCol', this.col); g.setAttribute('aSide', new THREE.BufferAttribute(side, 1)); g.setIndex(ix);
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, premultipliedAlpha: true, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uCurve: { value: curve } },
      vertexShader: '#include <common>\nattribute vec4 aCol; attribute float aSide; varying vec4 vC; varying float vS;\nvoid main(){ vC = aCol; vS = aSide; vec3 transformed = position;\n#include <project_vertex>\n}',
      fragmentShader: 'varying vec4 vC; varying float vS; void main(){ float e = 1. - abs(vS), core = smoothstep(.45, .95, e), a = smoothstep(0., .3, e) * vC.a; gl_FragColor = vec4((vC.rgb * 1.7 + core * vC.a * vC.a * .8) * a, a * .3); }' });
    this.m = new THREE.Mesh(g, mat); this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 6; this.m.name = 'fx'; scene.add(this.m);
    this.t = Array.from({ length: TR }, () => ({ obj: null, on: false, n: 0, head: 0, p: new Float32Array(KEEP * 4), c: new THREE.Color(), w: 0.14 })); this.v = new THREE.Vector3(); this.clock = 0;
  }
  set(obj, on, color, width) { let t = this.t.find((x) => x.obj === obj); if (!t) { if (!on) return; t = this.t.find((x) => !x.obj) ?? this.t[0]; t.obj = obj; t.n = 0; } if (on && !t.on && t.n) t.n = 0; t.on = on; if (color !== undefined) t.c.set(color); if (width) t.w = width; else if (on) t.w = 0.14; }
  clear() { for (const t of this.t) { t.obj = null; t.on = false; t.n = 0; } this.m.visible = false; }
  update(dt, scroll) {
    this.clock += dt; const P = this.pos.array, C = this.col.array, cam = this.cam.position; let any = false;
    for (let k = 0; k < TR; k++) {
      const t = this.t[k], p = t.p; if (!t.obj) { if (t.dirty) { P.fill(0, k * SEG * 6, (k + 1) * SEG * 6); t.dirty = false; } continue; } any = t.dirty = true;
      for (let i = 0; i < t.n; i++) p[((t.head - i + KEEP) % KEEP) * 4 + 2] += scroll * 0.25 * dt;
      if (t.on) { t.obj.getWorldPosition(this.v); t.head = (t.head + 1) % KEEP; const o = t.head * 4; p[o] = this.v.x; p[o + 1] = this.v.y; p[o + 2] = this.v.z; p[o + 3] = this.clock; t.n = Math.min(KEEP, t.n + 1); }
      while (t.n && this.clock - p[((t.head - t.n + 1 + KEEP) % KEEP) * 4 + 3] > LIFE) t.n--;
      if (t.n < 2) { P.fill(0, k * SEG * 6, (k + 1) * SEG * 6); if (!t.on && !t.n) t.obj = null; continue; }
      const last = t.n - 1, at = (i, c) => p[((t.head - clamp(i, 0, last) + KEEP) % KEEP) * 4 + c]; let lx = 0, ly = 0, lz = 0;
      for (let s = 0; s < SEG; s++) {
        const f = s / (SEG - 1) * last, i = Math.min(last - 1, Math.floor(f)), u = f - i, u2 = u * u, u3 = u2 * u, a = -0.5 * u3 + u2 - 0.5 * u, b = 1.5 * u3 - 2.5 * u2 + 1, c = -1.5 * u3 + 2 * u2 + 0.5 * u, d = 0.5 * u3 - 0.5 * u2, a1 = -1.5 * u2 + 2 * u - 0.5, b1 = 4.5 * u2 - 5 * u, c1 = -4.5 * u2 + 4 * u + 0.5, d1 = 1.5 * u2 - u;
        const x = at(i - 1, 0) * a + at(i, 0) * b + at(i + 1, 0) * c + at(i + 2, 0) * d, y = at(i - 1, 1) * a + at(i, 1) * b + at(i + 1, 1) * c + at(i + 2, 1) * d, z = at(i - 1, 2) * a + at(i, 2) * b + at(i + 1, 2) * c + at(i + 2, 2) * d;
        const tx = at(i - 1, 0) * a1 + at(i, 0) * b1 + at(i + 1, 0) * c1 + at(i + 2, 0) * d1, ty = at(i - 1, 1) * a1 + at(i, 1) * b1 + at(i + 1, 1) * c1 + at(i + 2, 1) * d1, tz = at(i - 1, 2) * a1 + at(i, 2) * b1 + at(i + 1, 2) * c1 + at(i + 2, 2) * d1;
        const cx = cam.x - x, cy = cam.y - y, cz = cam.z - z; let nx = ty * cz - tz * cy, ny = tz * cx - tx * cz, nz = tx * cy - ty * cx; const l = Math.hypot(nx, ny, nz); if (l > 1e-5) { nx /= l; ny /= l; nz /= l; if (nx * lx + ny * ly + nz * lz < 0) { nx = -nx; ny = -ny; nz = -nz; } lx = nx; ly = ny; lz = nz; } else { nx = lx; ny = ly; nz = lz; }
        const age = clamp((this.clock - (at(i, 3) + (at(i + 1, 3) - at(i, 3)) * u)) / LIFE, 0, 1), w = t.w * (1 - age) ** 0.7 * Math.min(1, s / 9 + 0.08), o = (k * SEG + s) * 6, q = (k * SEG + s) * 8, al = (1 - age) ** 1.4;
        P[o] = x - nx * w; P[o + 1] = y - ny * w; P[o + 2] = z - nz * w; P[o + 3] = x + nx * w; P[o + 4] = y + ny * w; P[o + 5] = z + nz * w; for (let j = 0; j < 8; j += 4) { C[q + j] = t.c.r; C[q + j + 1] = t.c.g; C[q + j + 2] = t.c.b; C[q + j + 3] = al; }
      }
    }
    this.m.visible = any; if (any) this.pos.needsUpdate = this.col.needsUpdate = true;
  }
}

/** thin wedges from the screen edge towards the middle, drawn straight on the screen */
function speedMesh(scene) {
  const N = 110, p = [], s = []; for (let i = 0; i < N; i++) { const a = (i + R() * 0.8) / N, b = R(), c = R(); for (const k of [-1, 1, 0]) { p.push(k, 0, 0); s.push(a, b, c); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(s, 3));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, uniforms: { uA: { value: 0 }, uT: { value: 0 }, uR: { value: 1 } },
    vertexShader: `attribute vec3 aS; uniform float uA, uT, uR; varying float vA;
void main(){ float ph = uT * (2.2 + aS.y * 2.) + aS.z, cyc = floor(ph), f = fract(ph); float an = (aS.x + fract(sin(cyc * 12.98 + aS.y * 78.2) * 43758.5) * .05) * 6.28318;
 vec2 d = vec2(cos(an), sin(an)); float len = (.3 + .5 * aS.z) * (.45 + .55 * uA) * sin(f * 3.14159); bool tip = abs(position.x) < .5;
 vec2 q = vec2(d.x * uR, d.y) * (tip ? 1.42 - len : 1.5), u = normalize(vec2(d.x * uR, d.y)); q += vec2(-u.y, u.x) * position.x * (.003 + .009 * aS.y) * (.5 + uA) * min(1.4, uR);
 vA = tip ? 0. : uA * step(aS.y, .25 + uA); gl_Position = vec4(q.x / uR, q.y, 0., 1.); }`,
    fragmentShader: 'uniform float uA; varying float vA; void main(){ gl_FragColor = vec4(1.25, 1.2, 1.1, vA * .7); }' }));
  m.frustumCulled = false; m.visible = false; m.renderOrder = 20; m.name = 'fx'; scene.add(m); return m;
}

export function createFx(scene, camera) {
  // chunky, uneven bread bit: golden crust on top, pale crumb below
  const cg = new THREE.IcosahedronGeometry(1, 1), cp = cg.attributes.position, cc = new Float32Array(cp.count * 3); for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i), h = 0.9 + 0.2 * Math.sin(x * 7.1 + y * 3.3) * Math.cos(z * 5.7 - y * 4.1); cp.setXYZ(i, x * h * 1.15, y * h * 0.8, z * h); }
  cg.computeVertexNormals(); for (let i = 0; i < cp.count; i += 3) { const top = (cp.getY(i) + cp.getY(i + 1) + cp.getY(i + 2)) / 3 > 0.12, c = new THREE.Color(top ? 0xf2c890 : 0xffffff); for (let k = 0; k < 3; k++) c.toArray(cc, (i + k) * 3); } cg.setAttribute('color', new THREE.BufferAttribute(cc, 3));
  const crumbs = new Bits(scene, cg, toon(0xffffff, { own: true, vertexColors: true, rim: 0.25 }), 300);
  const blobs = new Bits(scene, new THREE.SphereGeometry(1, 12, 9), toon(0xffffff, { own: true, rim: 0.7, rimColor: 0xffffff }), 220);
  const paper = new Bits(scene, new THREE.BoxGeometry(2, 2, 2), toon(0xffffff, { own: true, rim: 0.6, rimColor: 0xffffff, emissive: 0x2a2018 }), 260);
  const sprites = new Sprites(scene, 220), trails = new Trails(scene, camera), lines = speedMesh(scene), LU = lines.material.uniforms, calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0.3 : 1;
  const pal = (a) => a[Math.floor(R() * a.length)]; let trauma = 0, clock = 0, want = 0, speed = 0; const D = new THREE.Vector3();
  const so = { lum: 1, al: 1, drag: 2, grav: 0, w: 0, flat: 0, rot: 0, wait: 0 }, opt = (lum, al, drag, grav, w, flat = 0, wait = 0) => { so.lum = lum; so.al = al; so.drag = drag; so.grav = grav; so.w = w; so.flat = flat; so.rot = R() * TAU; so.wait = wait; return so; };
  /** throw a solid bit out of p: dome of directions plus the push of D */
  const fling = (pool, p, s, v, up, size, long, thin, life, col, mode, drag) => { const a = R() * TAU, e = rr(0.25, 1), q = rr(0.35, 1) * v; pool.add(p.x + Math.cos(a) * 0.2 * s, p.y + rr(-0.2, 0.3) * s, p.z + Math.sin(a) * 0.2 * s, Math.cos(a) * q * e + D.x * v * 0.75, up * rr(0.35, 1) + D.y * v * 0.5, Math.sin(a) * q * e * 0.75 + D.z * v * 0.75, size, size * long, size * thin, life, col, mode, drag); };
  const puff = (p, s, r, v, life, col, al = 0.95) => { const a = R() * TAU, q = rr(0.2, 1) * v; sprites.add(PUFF, p.x + Math.cos(a) * 0.15 * s, Math.max(r * 0.55, p.y + rr(-0.2, 0.25) * s), p.z + Math.sin(a) * 0.15 * s, Math.cos(a) * q + D.x * v * 0.5, rr(0, 0.6) * v + D.y * v * 0.4, Math.sin(a) * q * 0.6 + D.z * v * 0.5, r * 0.35, r, life, col, opt(1, al, 3.2, -0.5, rr(-0.8, 0.8))); };
  const spark = (p, s, r, v, life, lum, wait = 0) => { const a = R() * TAU, b = rr(-0.4, 1), q = rr(0.3, 1) * v; sprites.add(SPARK, p.x + Math.cos(a) * 0.25 * s, p.y + b * 0.3 * s, p.z + Math.sin(a) * 0.25 * s, Math.cos(a) * q + D.x * v * 0.4, b * q + v * 0.25, Math.sin(a) * q * 0.6 + D.z * v * 0.4, r, r, life, pal(COL.spark), opt(lum, 1, 2.6, 1, rr(-1, 1), 0, wait)); };
  const ring = (p, r, life, lum, flat, wait = 0) => sprites.add(RING, p.x, flat ? Math.max(0.06, p.y) : p.y, p.z, 0, 0, 0, r * 0.12, r, life, COL.ring[0], opt(lum, 1, 0, 0, 0, flat, wait));
  const KINDS = {
    crumbs(p, s, n = 26) { for (let i = 0; i < n; i++) { const big = i < n * 0.35; fling(crumbs, p, s, 4.6 * s, 6.2, (big ? rr(0.13, 0.21) : rr(0.05, 0.11)) * s, rr(0.8, 1.2), 1, rr(0.9, 1.5), pal(COL.crumbs), 0, 0.5); } for (let i = 0; i < 5; i++) puff(p, s, rr(0.45, 0.8) * s, 2.6 * s, rr(0.35, 0.55), pal(COL.crumbDust), 0.8); },
    flour(p, s, n = 16) { for (let i = 0; i < n; i++) puff(p, s, rr(0.6, 1.25) * s, 4.4 * s, rr(0.45, 0.8), pal(COL.flour)); for (let i = 0; i < 10; i++) fling(blobs, p, s, 4 * s, 4.5, rr(0.03, 0.055) * s, 1, 1, rr(0.5, 0.9), COL.flour[0], 1, 0.8); },
    sauce(p, s, n = 22) { for (let i = 0; i < n; i++) fling(blobs, p, s, 4.6 * s, 5.8, rr(0.06, 0.17) * s, 1, 1, 1.4, pal(COL.sauce), 1, 0.3); },
    corn(p, s, n = 7) { for (let i = 0; i < n; i++) fling(blobs, p, s, 2.6 * s, 5, rr(0.05, 0.08) * s, 1.25, 0.8, rr(0.4, 0.65), pal(COL.corn), 0, 0.4); for (let i = 0; i < n; i++) spark(p, s, rr(0.16, 0.34) * s, 3 * s, rr(0.28, 0.5), 1.5); ring(p, 0.75 * s, 0.24, 1.1, 0); },
    sparkle(p, s, n = 16) { for (let i = 0; i < n; i++) spark(p, s * 1.6, rr(0.18, 0.5) * s, 3.4 * s, rr(0.4, 0.85), 1.7, R() * 0.2); },
    ring(p, s) { const flat = p.y < 0.9 ? 1 : 0; ring(p, 4.2 * s, 0.5, 1.5, flat); ring(p, 2.9 * s, 0.45, 1.1, flat, 0.09); if (flat) { D.set(0, 0, 0); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; sprites.add(PUFF, p.x + Math.cos(a) * 0.8 * s, 0.35, p.z + Math.sin(a) * 0.8 * s, Math.cos(a) * 7 * s, 0.5, Math.sin(a) * 7 * s, 0.25 * s, rr(0.55, 0.85) * s, rr(0.4, 0.6), pal(COL.crumbDust), opt(1, 0.85, 3, 0, rr(-1, 1))); } } },
    dough(p, s, n = 15) { for (let i = 0; i < n; i++) fling(blobs, p, s, 3.9 * s, 5.4, (i < 5 ? rr(0.16, 0.25) : rr(0.07, 0.13)) * s, 1, 1, 1.5, pal(COL.dough), 1, 0.3); },
    confetti(p, s, n = 90) { for (let i = 0; i < n; i++) { const w = rr(0.055, 0.095) * s; fling(paper, p, s, 5.5 * s, 9.5, w, rr(0.6, 1.5), 0.1, rr(1.8, 3), pal(COL.confetti), 2, 0.2); } },
    stars(p, s, n = 9) { for (let i = 0; i < n; i++) { const a = (i + R() * 0.5) / n * TAU, v = rr(3.4, 5.4) * s; sprites.add(STAR, p.x, p.y, p.z, Math.cos(a) * v + D.x * 2, Math.sin(a) * v + 1.5, rr(-0.5, 1.2), 0.2 * s, rr(0.24, 0.42) * s, rr(0.5, 0.8), pal(COL.stars), opt(1.15, 1, 2.4, 4, rr(-5, 5))); } ring(p, 1.5 * s, 0.26, 1.3, 0); },
    bean(p, s, n = 14) { for (let i = 0; i < n; i++) fling(blobs, p, s, 4.4 * s, 6, rr(0.045, 0.065) * s, rr(2.6, 4.6), 1, rr(0.7, 1.1), pal(COL.bean), 0, 0.4); for (let i = 0; i < 8; i++) fling(blobs, p, s, 3.6 * s, 4.6, rr(0.04, 0.08) * s, 1, 1, 0.9, COL.bean[2], 1, 0.4); },
    choco(p, s, n = 14) { for (let i = 0; i < n; i++) fling(paper, p, s, 3.9 * s, 7, rr(0.11, 0.16) * s, 1, 0.42, rr(1, 1.5), pal(COL.choco), 0, 0.4); for (let i = 0; i < 30; i++) fling(paper, p, s, 5 * s, 8, rr(0.04, 0.085) * s, rr(0.6, 1.4), 0.08, rr(1.3, 2.2), pal(COL.foil), 2, 0.2); for (let i = 0; i < 10; i++) spark(p, s * 1.4, rr(0.18, 0.42) * s, 3.4 * s, rr(0.4, 0.8), 1.6, R() * 0.15); ring(p, 2 * s, 0.34, 1.2, 0); },
  };
  const fx = {
    cameraOffset: new THREE.Vector3(), roll: 0,
    /** dir: Vector3, or a number for a push to the side (-1 left, 1 right) */
    burst(kind, pos, { dir, n, scale = 1 } = NONE) { const f = KINDS[kind]; if (!f || !pos) return; if (typeof dir === 'number') D.set(dir, 0.15, -0.35); else if (dir) { D.copy(dir); if (D.lengthSq() > 1) D.normalize(); } else D.set(0, 0, 0); f(pos, scale, n); },
    trail(obj, on, color = 0x9dff5a, width) { if (obj) trails.set(obj, !!on, color, width); },
    speedLines(v) { want = clamp(+v || 0, 0, 1); },
    /** 0.2 = tap, 0.5 = hit, 1 = giant slam */
    shake(a = 0.4) { trauma = Math.min(1, Math.max(trauma, a * 0.7) + a * 0.3); },
    /** scroll = distance the world moved in this frame (same as `dist` in worlds.update) */
    update(dt, { scroll = 0 } = NONE) {
      if (dt <= 0) return; clock += dt; const cz = camera.position.z; scroll = Math.min(60, scroll / dt); crumbs.update(dt, scroll, cz); blobs.update(dt, scroll, cz); paper.update(dt, scroll, cz); sprites.update(dt, scroll); trails.update(dt, scroll);
      speed += (want - speed) * (1 - Math.exp(-6 * dt)); lines.visible = speed > 0.02; if (lines.visible) { LU.uA.value = speed; LU.uT.value = clock; LU.uR.value = camera.aspect; }
      // slow smooth waves, eased fall-off, hardly any roll: strong but never nauseating
      trauma = Math.max(0, trauma - dt * 1.7); const k = trauma ** 1.5 * calm, t = clock * 1.0; fx.cameraOffset.set((Math.sin(t * 47) + 0.5 * Math.sin(t * 71 + 1.3)) * 0.16 * k, (Math.sin(t * 53 + 2) + 0.5 * Math.sin(t * 83)) * 0.2 * k, Math.sin(t * 41 + 4) * 0.1 * k); fx.roll = Math.sin(t * 37 + 0.7) * 0.012 * k;
    },
    clear() { crumbs.clear(); blobs.clear(); paper.clear(); sprites.clear(); trails.clear(); trauma = want = speed = 0; lines.visible = false; fx.cameraOffset.set(0, 0, 0); fx.roll = 0; },
    kinds: Object.keys(KINDS),
  };
  return fx;
}
