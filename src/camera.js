// The camera: where it wants to be in each part of the game, soft following, and a clean swing between them.
import * as THREE from 'three';
import { damp, lerp, clamp, ease } from './shared/look.js';

export function createRig(R, fx) {
  const { camera } = R, pos = new THREE.Vector3(), look = new THREE.Vector3(), fromP = new THREE.Vector3(), fromL = new THREE.Vector3(), outP = new THREE.Vector3(0, 2, 5), outL = new THREE.Vector3(0, 1, 0);
  let mode = 'title', t = 0, span = 0, fov = 0, x = 0, dip = 0, lift = 0, wide = 0, fromF = 0, clock = 0, foe = null, zoom = 0, near = 1, nearTo = 1;
  const aim = new THREE.Vector3();
  const tall = () => camera.aspect < 1;
  return {
    get mode() { return mode; },
    /** sec: length of the swing; 0 cuts. */
    go(next, sec = 1.2) { if (next === mode && sec) return; mode = next; t = 0; span = sec; fromP.copy(outP); fromL.copy(outL); fromF = fov; },
    /** The editor: 1 = close on the face, 0 = the whole body. */
    frame(k) { nearTo = k; if (mode !== 'editor') near = k; },
    /** Zooms in on a foe, over her shoulder. f: {x, y, z, foe: {box}} or null; k 0..1. */
    focus(f, k = 0) { foe = f; zoom = f ? k : 0; },
    /** s: {x, y, roll, speed, fly} of the hero */
    update(dt, s) {
      clock += dt; t += dt; const p = tall(), base = p ? 74 : 62;
      x = damp(x, s.x, 9, dt); dip = damp(dip, s.roll ? 1 : 0, 10, dt); lift = damp(lift, s.fly ? 1.5 : Math.min(s.y, 2) * 0.14, s.fly ? 3 : 9, dt); wide = damp(wide, clamp((s.speed - 12) * 0.75, 0, 8) + (s.fly ? 9 : 0), 3, dt);
      let want = base + wide;
      const drift = Math.sin(clock * 0.35);
      if (mode === 'title' || mode === 'win') { // from her front; to the side of the menu on wide windows
        const d = p ? 5.6 : mode === 'win' ? 4 : 3.35, side = p ? 0 : 0.21 * d * camera.aspect; want = p ? 50 : 44; // side: she stands in the left third, the menu is on the right
        pos.set(side + drift * 0.3 + s.x, (p ? 1.55 : 1.3) + Math.sin(clock * 0.27) * 0.12, d + (mode === 'win' ? 0.5 : 0)); look.set(side * 0.94 + s.x, p ? 1.15 : 0.92, 0);
      } else if (mode === 'editor') { // wide windows: she stands left of the panel. Upright phones: in the top 45 %
        near = damp(near, nearTo, 5, dt); want = 36; const mid = lerp(0.93, 1.44, near), size = lerp(1.12, p ? 0.53 : 0.48, near), half = p ? size / 0.44 : size * 1.06, d = half / Math.tan((want * Math.PI) / 360), side = p ? 0 : lerp(0.36, 0.45, near) * half * camera.aspect;
        pos.set(s.x + side, mid + 0.06, d); look.set(s.x + side, mid - (p ? 0.5 : lerp(0.04, 0.2, near)) * half, 0);
      } else if (mode === 'over') { const side = p ? 0 : Math.min(1.5, 0.8 * camera.aspect); want = 48; pos.set(s.x + side + drift * 0.3, 1.9, p ? 5.8 : 4.8); look.set(s.x + side * 0.9, p ? 0.55 : 0.9, 0); }
      else {
        // close behind her, so she is big in the picture. Upright phones: back until all three lanes fit at her feet. Bosses: back and up, so all of him fits.
        const boss = mode === 'boss' ? 1 : 0, half = Math.tan((base * Math.PI) / 360) * camera.aspect, follow = p ? 0.16 : 0.62;
        const back = p ? Math.max(4.9, 2.95 / half) : 4.9, high = 2.9 + (back - 4.9) * 0.42;
        pos.set(x * follow, high - dip * 0.4 + lift + boss * 0.1, back + boss * (p ? 0.6 : 0.8)); look.set(x * follow * 0.75, 1.35 + (p ? 1.35 : 0) - dip * 0.25 + lift * 0.75 + boss * (p ? 0.9 : 1.5), -8);
      }
      const k = span > 0 ? ease.inOut(clamp(t / span, 0, 1)) : 1;
      outP.lerpVectors(fromP, pos, k); outL.lerpVectors(fromL, look, k); fov = lerp(fromF, want, k);
      if (foe) { // he fills the free part of the picture: left of the card on wide windows, under it on upright phones
        const b = foe.foe.box, far = outP.z - foe.z, half = Math.max(b.h * (p ? 1.7 : 1.05), (b.w * (p ? 0.72 : 0.95)) / camera.aspect, 1.6);
        aim.set(foe.x + (p ? 0 : 0.36 * half * camera.aspect), foe.y + b.y + (p ? 0.3 * half : 0.1 * half), foe.z); look.lerpVectors(outL, aim, zoom); fov = lerp(fov, Math.min(base, (Math.atan(half / far) * 360) / Math.PI), zoom); outP.y += zoom * 0.5;
      }
      camera.position.copy(outP).add(fx.cameraOffset); camera.lookAt(foe ? look : outL); camera.rotateZ((fx.roll || 0) + (mode === 'play' || mode === 'boss' ? (s.x - x) * -0.012 : 0));
      if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); } camera.updateMatrixWorld();
    },
  };
}
