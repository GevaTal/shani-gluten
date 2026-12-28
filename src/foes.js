// The enemies. createFoe(kind, opts) -> foe; FOES = what beats what. See DESIGN.md. Art is in foes/*.js, rig and death in foes/kit.js.
import * as THREE from 'three';
import { Build, Foe } from './foes/kit.js';
import * as breads from './foes/breads.js';
import * as fillings from './foes/fillings.js';
import * as guests from './foes/guests.js';

const DEFS = { ...breads, ...fillings, ...guests };
const ORDER = ['baguette', 'toast', 'pita', 'bagel', 'faker', 'flour', 'croissant', 'pretzel', 'pizza', 'beer', 'burekas', 'soy', 'spaghetti', 'waiter', 'cake'].filter((k) => DEFS[k]);
/** {kind: {whip, jump, roll, lanes, hp, moves?, fake?}} whip/jump/roll = what beats it (dodging always does, unless lanes is 3) */
export const FOES = Object.fromEntries(ORDER.map((k) => [k, DEFS[k].meta]));

const rigs = new Map();
/** Geometry is built once per kind (and per variant such as opts.long) and shared by every foe of that kind. */
function rig(kind, opts) { const d = DEFS[kind], key = kind + ':' + (d.key ? d.key(opts) : ''); if (!rigs.has(key)) { const b = new Build(); d.build(b, opts); rigs.set(key, b.done()); } return rigs.get(key); }

/** opts: long (baguette), lanes 1|2 (burekas), dir 1|-1 and range (croissant, beer: which way they stray), phase (fixed timing). Variant opts (long, lanes) may not change in reset(). */
export function createFoe(kind, opts = {}) { if (!DEFS[kind]) throw new Error('unknown foe ' + kind); return new Foe(kind, DEFS[kind], rig(kind, opts), opts); }

/** Builds every kind and draws it once off screen, so nothing stutters when a foe first appears. Call when the lights are in the scene. */
export function prewarm(renderer, scene, camera) {
  const g = new THREE.Group(), all = [...ORDER.map((k) => createFoe(k)), createFoe('baguette', { long: true })]; g.position.set(0, 0, -20); all.forEach((f, i) => { f.group.position.x = (i % 5 - 2) * 2; g.add(f.group); f.update(0.016, 1, { z: -20, heroX: 0 }); }); scene.add(g);
  const rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType }), old = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.compile(scene, camera); renderer.render(scene, camera); renderer.setRenderTarget(old); rt.dispose(); all.forEach((f) => f.dispose()); scene.remove(g);
}
