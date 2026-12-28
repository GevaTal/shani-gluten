// Shared look. Import this before making any material: it bends the world for every built-in material.
import * as THREE from 'three';

// --- curved world: view-space y and x shift grow with distance squared. curve.x = sideways, curve.y = down.
export const curve = { x: 0, y: 0.0016 };
const BEND = `
if (projectionMatrix[2][3] != 0.0) { float bz = min(0.0, mvPosition.z + 8.0); mvPosition.y -= uCurve.y * bz * bz; mvPosition.x += uCurve.x * bz * bz; }`;
if (!THREE.ShaderChunk.project_vertex.includes('uCurve')) {
  THREE.ShaderChunk.project_vertex = THREE.ShaderChunk.project_vertex.replace('gl_Position =', BEND + '\ngl_Position =');
  THREE.ShaderChunk.common = 'uniform vec2 uCurve;\n' + THREE.ShaderChunk.common;
  const sp = THREE.ShaderLib.sprite; sp.vertexShader = sp.vertexShader.replace('mvPosition.xy += rotatedPosition;', 'mvPosition.xy += rotatedPosition;' + BEND);
  // a plain object is copied by reference when three clones uniforms, so one write moves everything
  for (const k in THREE.ShaderLib) THREE.ShaderLib[k].uniforms.uCurve = { value: curve };
}
/** Same bend on the CPU, for HTML labels: world position -> {x,y} in 0..1 screen space, or null if behind. */
const _v = new THREE.Vector3();
export function toScreen(pos, camera) {
  _v.copy(pos).applyMatrix4(camera.matrixWorldInverse); if (_v.z > -0.1) return null;
  const bz = Math.min(0, _v.z + 8); _v.y -= curve.y * bz * bz; _v.x += curve.x * bz * bz;
  _v.applyMatrix4(camera.projectionMatrix); return { x: _v.x / 2 + 0.5, y: 0.5 - _v.y / 2 };
}

// --- palette
export const PAL = {
  bean: 0x6cc644, beanDark: 0x2f7d32, navy: 0x1d2a5e, denim: 0x5f8fc9, denimLight: 0x9dc1e8, skin: 0xf2b48c, hair: 0x2a1a17, gold: 0xffc93c,
  crust: 0xd98a3d, crustDark: 0x9c5220, dough: 0xf6dfb2, crumb: 0xfff1cf, sauce: 0xe23e2b, cheese: 0xffd25a, pink: 0xff5d8f, chair: 0xffc414, ink: 0x2b1631, corn: 0xffd93b,
};

// --- toon materials
const ramp = new THREE.DataTexture(new Uint8Array([120, 185, 240, 255]), 4, 1, THREE.RedFormat); ramp.minFilter = ramp.magFilter = THREE.LinearFilter; ramp.needsUpdate = true;
const cache = new Map();
/** Cached toon material. opts: any MeshToonMaterial option, plus rim (0..1, default .35) and rimColor. Do not mutate a cached one; pass {own:true} for a private copy. */
export function toon(color, opts = {}) {
  const { own, rim = 0.35, rimColor = 0xfff0d0, ...rest } = opts;
  const key = own || rest.map ? null : JSON.stringify([color, rim, rimColor, rest]); if (key && cache.has(key)) return cache.get(key);
  const m = new THREE.MeshToonMaterial({ color, gradientMap: ramp, ...rest });
  if (rim > 0) {
    const rc = new THREE.Color(rimColor);
    m.onBeforeCompile = (s) => {
      s.uniforms.uRim = { value: new THREE.Vector4(rc.r, rc.g, rc.b, rim) };
      s.fragmentShader = 'uniform vec4 uRim;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'float rimF = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 3.0);\noutgoingLight += uRim.rgb * uRim.a * smoothstep(0.25, 0.75, rimF);\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = () => 'rim';
  }
  if (key) cache.set(key, m); return m;
}
/** Glowing flat colour; intensity > 1 blooms. */
export const glow = (color, intensity = 1.6) => { const m = new THREE.MeshBasicMaterial({ color }); m.color.multiplyScalar(intensity); return m; };

// --- ink outline: a back-face hull. Works on Mesh; add once per finished mesh (heroes, foes, bosses, pickups; not scenery).
const inkMats = new Map();
const inkMat = (w, c) => { const k = w + '_' + c; if (!inkMats.has(k)) { const m = new THREE.MeshBasicMaterial({ color: c, side: THREE.BackSide }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed += normalize(normal) * ${w.toFixed(4)};`); }; m.customProgramCacheKey = () => 'ink' + w; inkMats.set(k, m); } return inkMats.get(k); };
export function ink(mesh, width = 0.025, color = PAL.ink) { const o = new THREE.Mesh(mesh.geometry, inkMat(width, color)); o.name = 'ink'; o.castShadow = false; mesh.add(o); return mesh; }
/** mesh(geometry, material, x,y,z) with shadows on. */
export function mesh(geo, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m; }

// --- text and drawings on surfaces
export const FONT_BIG = 'Karantina', FONT_TEXT = 'Rubik';
export const fontsReady = Promise.race([Promise.all([document.fonts.load(`700 40px ${FONT_BIG}`, 'שני'), document.fonts.load(`700 40px ${FONT_TEXT}`, 'שני')]), new Promise((r) => setTimeout(r, 3500))]).catch(() => {});
/** draw(ctx,w,h) -> texture. For Hebrew set ctx.direction='rtl', ctx.textAlign='center'. Call after fontsReady. */
export function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

// --- small maths
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const ease = { out: (t) => 1 - (1 - t) ** 3, in: (t) => t ** 3, inOut: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2), back: (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, elastic: (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 2 ** (-10 * t) * Math.sin((t * 10 - 0.75) * 2.094) + 1) };
export const LANE = 2.2, laneX = (i) => (i - 1) * LANE; // lanes 0,1,2 = left,middle,right
