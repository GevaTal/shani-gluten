// The three worlds. `dist` is the total distance run (not a step): the same distance always shows the same place.
import * as THREE from 'three';
import { curve, damp, clamp, lerp } from './shared/look.js';
import { U, LEN, skyMesh, airMat, Kit } from './worlds/kit.js';
import { buildKitchen } from './worlds/kitchen.js';
import { buildBakery } from './worlds/bakery.js';
import { buildWedding } from './worlds/wedding.js';

const BUILD = [buildKitchen, buildBakery, buildWedding];
const colors = (d) => ({ sky: d.sky.map((c) => new THREE.Color(c)), hemi: new THREE.Color(d.hemi[0]), hemiG: new THREE.Color(d.hemi[1]), hemiI: d.hemi[2], sun: new THREE.Color(d.sun[0]), sunI: d.sun[1], lamp: new THREE.Color(d.lamp[0]), lampI: d.lamp[1], glow: new THREE.Color(d.glow[0]), glowI: d.glow[1], fog: d.fog, mood: d.mood ?? [1, 1, 1], arena: new THREE.Color(d.arena ?? d.lamp[0]) });

export function createWorlds(scene, render) {
  const root = new THREE.Group(); root.name = 'worlds'; scene.add(root);
  const sky = skyMesh(); root.add(sky); const su = sky.material.uniforms;
  const fog = new THREE.Fog(0x000000, 20, 112); scene.fog = fog; scene.background = null;

  // lights: one shadow sun, one sky light, two lamps that hop from lamp to lamp along the track
  const hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 1), sun = new THREE.DirectionalLight(0xffffff, 1), lamps = [0, 1].map(() => new THREE.PointLight(0xffffff, 0, 26, 1.6));
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04; sun.target.position.set(0, 0, -12); root.add(hemi, sun, sun.target, ...lamps);
  function aimSun(dir) { // fit the shadow box around x +-8, y 0..7, z -30..6
    sun.position.set(...dir).normalize().multiplyScalar(40).add(sun.target.position); sun.updateMatrixWorld(); sun.target.updateMatrixWorld();
    const c = sun.shadow.camera, m = new THREE.Matrix4().lookAt(sun.position, sun.target.position, c.up).setPosition(sun.position).invert(), b = new THREE.Box3(), v = new THREE.Vector3();
    for (let i = 0; i < 8; i++) b.expandByPoint(v.set(i & 1 ? 8 : -8, i & 2 ? 7 : 0, i & 4 ? 6 : -30).applyMatrix4(m));
    c.left = b.min.x; c.right = b.max.x; c.bottom = b.min.y; c.top = b.max.y; c.near = Math.max(0.5, -b.max.z - 6); c.far = -b.min.z + 2; c.updateProjectionMatrix();
  }

  // boss arena: a ring of light on the floor and crossed beams behind him
  const ak = new Kit(); ak.card(0, 0.05, -17, 20, 20, 0xffffff, 0.34, { floor: true }).card(0, 7, -30, 46, 26, 0xffffff, 0.2);
  for (const [x, r] of [[-13, -0.5], [-7, -0.24], [7, 0.24], [13, 0.5]]) ak.card(x, 10, -27, 9, 26, 0xffffff, 0.42, { cell: 'beam', rz: r, sway: 0.13, piv: 23, ph: x, b: 0.8 });
  for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283; ak.card(Math.cos(a) * 8.4, 0.5, -17 + Math.sin(a) * 6.5, 1.5, 1.5, 0xffffff, 1.2, { b: 1, ph: i }); }
  const arena = new THREE.Mesh(ak.done().air, airMat()); arena.frustumCulled = false; arena.renderOrder = -4; arena.visible = false; arena.material.opacity = 0; root.add(arena);

  const built = [null, null, null], at = [0, 0, 0]; let cur = null, id = -1, boss = false, m = 0, quality = render?.quality ?? 'high';
  function ready(i) { if (!built[i]) { const w = built[i] = BUILD[i](); w.a = colors(w.def); w.b = colors({ ...w.def, ...w.def.boss }); w.group.visible = false; root.add(w.group); w.quality?.(quality); } return built[i]; }
  const mixTo = (c, a, b) => c.copy(a).lerp(b, m);
  function mood() { const { a, b } = cur;
    for (let i = 0; i < 4; i++) mixTo(U.uS.value[i], a.sky[i], b.sky[i]);
    fog.color.copy(U.uS.value[0]).lerp(U.uS.value[1], 0.5); fog.near = lerp(a.fog[0], b.fog[0], m); fog.far = lerp(a.fog[1], b.fog[1], m);
    mixTo(hemi.color, a.hemi, b.hemi); mixTo(hemi.groundColor, a.hemiG, b.hemiG); hemi.intensity = lerp(a.hemiI, b.hemiI, m); mixTo(sun.color, a.sun, b.sun); sun.intensity = lerp(a.sunI, b.sunI, m);
    for (const l of lamps) mixTo(l.color, a.lamp, b.lamp); mixTo(su.uGlowC.value, a.glow, b.glow); su.uGlow.value.w = lerp(a.glowI, b.glowI, m);
    U.uMood.value.set(lerp(a.mood[0], b.mood[0], m), lerp(a.mood[1], b.mood[1], m), lerp(a.mood[2], b.mood[2], m));
    if (cur.lift) cur.lift.value = m * 4.2; arena.visible = m > 0.01; arena.material.opacity = m; arena.material.color.copy(b.arena).multiplyScalar(m); }

  const worlds = {
    root, sun, hemi, lamps, get index() { return id; },
    set(i) { const w = ready(i); if (cur && cur !== w) cur.group.visible = false; cur = w; id = i; w.group.visible = true; boss = false; m = 0;
      const d = w.def; su.uStars.value = d.stars ?? 0; su.uCloud.value.set(...new THREE.Color(d.cloud?.[0] ?? 0).toArray(), d.cloud?.[1] ?? 0); su.uGlow.value.set(d.glow[2], d.glow[3], d.glow[4], 0); aimSun(d.sunDir); mood(); worlds.update(0, U.uT.value, 0, 0); },
    /** Build all three and draw each a few times, so nothing stutters later. Call behind the loading screen. */
    prewarm() { const keep = id; for (let i = 0; i < 3; i++) { worlds.set(i); if (render) for (const d of [0, 130, 260, 390]) { worlds.update(0, 0, d, 0); render.render(0); } } if (keep >= 0) worlds.set(keep); },
    update(dt, t, dist, speed = 0) {
      if (!cur) return; U.uT.value = t % 3600; U.uDist.value = dist % 7392; // 7392 divides by every floor tile in use
      if ((boss ? 1 : 0) !== m) { m = damp(m, boss ? 1 : 0, 2.2, dt); if (Math.abs(m - (boss ? 1 : 0)) < 0.004) m = boss ? 1 : 0; mood(); }
      const c = cur.def.bend ?? 0.0009, want = (Math.sin(dist * 0.0105) * 0.75 + Math.sin(dist * 0.0043 + 1) * 0.45) * c * (1 - m) * clamp(dist / 60, 0, 1); curve.x = dt ? damp(curve.x, want, 2, dt) : want; su.uYaw.value = -curve.x * 130;
      cur.update(dt, t, dist, speed);
      // the two lamps nearest to her light her as she runs under them; with a boss they stand still, one on each side of him
      const la = cur.def.lampAt, n0 = Math.floor((dist + 12 - la[2]) / LEN); for (let k = 0; k < 2; k++) { const n = n0 + ((n0 + k) % 2 ? 1 : 0), z = dist - n * LEN - 12 + la[2], l = lamps[k]; l.position.set(lerp(la[0], k ? 6.5 : -6.5, m), la[1], lerp(z, -8, m)); l.intensity = lerp(cur.a.lampI, cur.b.lampI, m) * lerp(clamp((22 - Math.abs(z + 1)) / 8, 0, 1), 1, m); }
    },
    boss(on) { boss = !!on; }, pulse(v) { U.uPulse.value = v; },
    setQuality(q) { quality = q; for (const w of built) w?.quality?.(q); },
    dispose() { scene.remove(root); scene.fog = null; root.traverse((o) => { o.geometry?.dispose(); if (o.material) for (const x of [].concat(o.material)) { x.map?.dispose(); x.dispose(); } }); },
  };
  return worlds;
}
