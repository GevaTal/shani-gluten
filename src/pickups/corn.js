// The coin: a fat little cob with a green husk, spinning. One InstancedMesh for the cobs, one for their outline.
import * as THREE from 'three';
import { C, slab, Bones, Clay } from '../bosses/sculpt.js';
import { bossMat, inkMat } from '../bosses/rig.js';

const tmp = new THREE.Color();
function cobGeo() {
  const clay = new Clay(new Bones().add('b', null, 0, 0, 0)), nu = 12, nv = 6, pos = [], nor = [], idx = [], up = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const v = j / nv, a = i / nu * Math.PI * 2, r = 0.205 * Math.pow(Math.sin(Math.PI * (0.13 + v * 0.87)), 0.6) * (i % 2 ? 1.07 : 0.93); pos.push(Math.cos(a) * r, -0.27 + v * 0.62, Math.sin(a) * r); const ny = (v - 0.45) * 0.9, l = Math.hypot(1, ny); nor.push(Math.cos(a) / l, ny / l, Math.sin(a) / l); up.push((i + j) % 2 ? 1 : 0); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  clay.add({ pos, nor, idx }, { c: (x, y, z, i) => tmp.copy(C(0xe89400)).lerp(C(0xffee45), up[i] ? 1 : 0.1), w: 'b', gloss: 1 });
  for (let k = 0; k < 3; k++) { const a0 = k * 2.094 + 0.5; clay.add(slab((u, v) => { const w = (u - 0.5) * 1.5 * Math.sin(Math.PI * (0.25 + 0.75 * v)) , r = 0.1 + 0.135 * Math.sin(v * 1.9) + v * v * 0.05; return [Math.cos(a0 + w) * r, -0.4 + v * 0.5, Math.sin(a0 + w) * r]; }, 2, 3, 0.05), { c: (x, y) => tmp.copy(C(0x2c8c2e)).lerp(C(0x9be04a), (y + 0.4) * 2), w: 'b', gloss: 0.5, ink: false }); }
  const g = clay.build(); for (const k of ['body', 'ink']) { g[k].deleteAttribute('skinIndex'); g[k].deleteAttribute('skinWeight'); } return g;
}
export function createCornField(max) {
  const uni = { uRage: { value: 0 }, uSwell: { value: 0 }, uT: { value: 0 }, uFlash: { value: 0 }, uHot: { value: C(0) }, uTint: { value: C(0xffffff) } }, g = cobGeo(), group = new THREE.Group(); group.name = 'corn';
  const body = new THREE.InstancedMesh(g.body, bossMat(uni, { key: 's', emissive: 0xffd000, emissiveIntensity: 0.22 }), max), ink = new THREE.InstancedMesh(g.ink, inkMat(uni, 0.022), max); ink.instanceMatrix = body.instanceMatrix; body.castShadow = false;
  for (const m of [body, ink]) { m.frustumCulled = false; group.add(m); }
  const X = new Float32Array(max), Y = new Float32Array(max), Z = new Float32Array(max), on = new Uint8Array(max), A = body.instanceMatrix.array; body.instanceMatrix.setUsage(THREE.DynamicDrawUsage); body.count = ink.count = 0; group.visible = false;
  return Object.assign(group, { group, mesh: body, set(i, x, y, z) { X[i] = x; Y[i] = y; Z[i] = z; on[i] = 1; }, hide(i) { on[i] = 0; },
    /** call once a frame after the sets; t in seconds */
    commit(t) { let n = 0; for (let i = 0; i < max; i++) { if (!on[i]) continue; const a = t * 4.2 + Z[i] * 0.35, c = Math.cos(a), s = Math.sin(a), k = 1.12, tl = 0.28, ct = Math.cos(tl), st = Math.sin(tl), o = n++ * 16;
      // spin about y, then a constant lean so it never looks like a plain blob
      A[o] = ct * c * k; A[o + 1] = st * c * k; A[o + 2] = -s * k; A[o + 3] = 0; A[o + 4] = -st * k; A[o + 5] = ct * k; A[o + 6] = 0; A[o + 7] = 0; A[o + 8] = ct * s * k; A[o + 9] = st * s * k; A[o + 10] = c * k; A[o + 11] = 0; A[o + 12] = X[i]; A[o + 13] = Y[i] + 0.06 * Math.sin(t * 3 + Z[i] * 0.6); A[o + 14] = Z[i]; A[o + 15] = 1; }
      body.count = ink.count = n; group.visible = n > 0; body.instanceMatrix.needsUpdate = true; },
    dispose() { g.body.dispose(); g.ink.dispose(); body.material.dispose(); ink.material.dispose(); body.dispose(); } });
}
