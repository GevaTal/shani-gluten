// Start here: loads the modules, makes the game, runs the picture loop, watches the speed. Tests use window.__game.
import * as THREE from 'three';
import { S, setPlayer } from './shared/strings.js';
import { fontsReady } from './shared/look.js';
import { createRender } from './shared/render.js';
import { createInput } from './input.js';
import { createGame, load } from './game.js';
import { whoPlays } from './editor.js';

const q = new URLSearchParams(location.search), num = (k) => (q.has(k) ? Number(q.get(k)) : null), dev = ['127.0.0.1', 'localhost'].includes(location.hostname), stub = (q.get('stub') ?? '').split(',');
const PARTS = { hero: ['createHero'], foes: ['createFoe', 'FOES'], bosses: ['createBoss', 'createShot'], pickups: ['createPickup', 'createCornField'], worlds: ['createWorlds'], ui: ['createUI'], audio: ['createAudio'], fx: ['createFx'] };
/** The real module; in dev only, a simple stand-in when asked for (?stub=hero,foes or all) or when the real one does not load. */
async function part(name) {
  if (dev && (stub.includes(name) || stub.includes('all'))) return import('/dev/stubs.js');
  try { return await import(`./${name}.js`); } catch (e) { if (!dev) throw e; console.info(`stand-in for ${name}: ${e.message}`); (window.__stubbed ??= []).push(name); return import('/dev/stubs.js'); }
}
const weak = matchMedia('(pointer: coarse)').matches && ((navigator.deviceMemory ?? 8) <= 3 || (navigator.hardwareConcurrency ?? 8) <= 4);

async function boot() {
  const known = whoPlays(load(), q, location.hash).player; if (known) setPlayer(known); // the words first: the ui reads them while it is made
  const M = {}, names = Object.keys(PARTS), mods = await Promise.all(names.map(part)); names.forEach((n, i) => PARTS[n].forEach((f) => { M[f] = mods[i][f]; }));
  if (dev) for (const n of names) for (const f of PARTS[n]) if (!M[f]) { (window.__stubbed ??= []).push(f); M[f] = (await import('/dev/stubs.js'))[f]; } // a half-built module
  const canvas = document.getElementById('game'), ui = M.createUI(document.getElementById('ui'), S); ui.screen('loading', { p: 0.02 }); await fontsReady;
  let quality = q.get('q') ?? (weak ? 'low' : 'high'), R; try { R = createRender(canvas, quality); } catch (e) { document.getElementById('fail').style.display = 'grid'; throw e; }
  const audio = M.createAudio(), fx = M.createFx(R.scene, R.camera), worlds = M.createWorlds(R.scene, R), hero = M.createHero(); worlds.setQuality(quality);
  const G = createGame({ R, M, hero, worlds, ui, audio, fx, opts: { seed: num('seed'), query: q, hash: location.hash } }); addEventListener('hashchange', () => G.link(location.hash));

  // --- picture quality: when frames are slow, first draw fewer pixels, then drop the costly effects
  const SCALES = [1, 0.8, 0.62]; let scale = 0, slowFor = 0, avg = 16, warm = 0;
  function pixels() { const cap = quality === 'low' ? 1 : Math.min(devicePixelRatio, 1.75), pr = cap * SCALES[scale]; R.renderer.setPixelRatio(pr); R.composer.setPixelRatio(pr); R.bloom.setSize(canvas.clientWidth * pr / 2, canvas.clientHeight * pr / 2); }
  function setQuality(v) { quality = v; ui.setQuality?.(v); R.setQuality(v); worlds.setQuality(v); pixels(); slowFor = 0; warm = 0; }
  addEventListener('resize', () => scale && pixels());
  ui.on('quality', (v) => { audio.sfx('click'); scale = 0; setQuality(v); });
  function watch(ms) {
    if (document.hidden || !G.playing() || q.has('q')) { warm = 0; return; } if ((warm += ms) < 2000 || ms > 250) return;
    avg += (ms - avg) * 0.04; slowFor = avg > 22 ? slowFor + ms : 0; if (slowFor < 3000) return; slowFor = 0; avg = 16;
    if (scale < SCALES.length - 1) { scale++; pixels(); } else if (quality !== 'low') { scale = 0; setQuality('low'); }
  }

  // --- input, sound, tab
  let muted = q.has('mute'); if (muted) { audio.mute(true); ui.setMuted?.(true); } ui.setQuality?.(quality); ui.on('mute', (on) => { muted = typeof on === 'boolean' ? on : !muted; audio.mute(muted); });
  createInput(document.body, { onAct: G.act, playing: G.playing, onGesture: () => audio.unlock() });
  document.addEventListener('visibilitychange', () => { if (document.hidden) G.pause(); }); addEventListener('blur', () => { if (!dev) G.pause(); });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); G.pause(); });

  await G.prewarm((p) => ui.screen('loading', { p: 0.05 + p * 0.95 }));

  let manual = false, last = performance.now(), frames = 0, busy = 0; const { info } = R.renderer; info.autoReset = false;
  function frame(now) {
    requestAnimationFrame(frame); const ms = now - last; last = now; if (manual) return;
    const t0 = performance.now(); G.update(Math.min(0.05, ms / 1000)); info.reset(); R.render(Math.min(0.05, ms / 1000)); busy += performance.now() - t0; frames++; watch(ms);
  }
  const count = () => { let n = 0; R.scene.traverse(() => n++); return n; };
  window.__game = Object.defineProperties(G, Object.getOwnPropertyDescriptors({
    get boss() { return G.fight; }, R, ui, audio, fx, worlds, hero, THREE,
    start: (w = 0) => G.begin(w), endlessRun: () => G.begin('endless'), setGod(on = true) { G.god = on; },
    /** Runs the game forward without drawing. The picture loop stands still until live() is called. */
    step(dt = 1 / 60, n = 1) { manual = true; for (let i = 0; i < n; i++) G.update(dt); }, live() { manual = false; last = performance.now(); }, draw() { info.reset(); R.render(0.016); },
    stats: () => ({ frames, cpuMs: +(busy / Math.max(1, frames)).toFixed(2), calls: info.render.calls, tris: info.render.triangles, geometries: info.memory.geometries, textures: info.memory.textures, programs: info.programs.length, objects: count(), quality, scale: SCALES[scale], made: G.made, prewarmed: G.prewarmed }),
  }));
  window.__info = () => ({ state: G.state, world: G.world, lives: G.lives, ...window.__game.stats(), stubbed: window.__stubbed });
  G.god = q.get('god') === '1'; const world = num('world'), t = num('t'), boss = num('boss');
  if (boss !== null) G.startBoss(boss); else if (q.has('endless')) G.begin('endless'); else if (t !== null) G.seek(world ?? 0, t); else if (world !== null) G.begin(world); else G.title();
  G.update(0.001); requestAnimationFrame(frame);
}
window.__ready = boot();
