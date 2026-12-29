// One boss fight. The fight is written as a script (a generator): each `yield n` waits n seconds of game time.
import * as THREE from 'three';
import { toon, ink, mesh, canvasTex, PAL, clamp, ease, laneX } from './shared/look.js';
import { touches, volleyPlan } from './rules.js';

const SHOT_OF = { challah: 'roll', spagthulhu: 'meatball', ex: 'heart' }, BOSS_Z = -12, BOSS_SIZE = 1.38, REACH = 0.95, GONE_Z = 2.4;
export const BOSS_HP = { challah: 4, spagthulhu: 4, ex: 5 }, HARD = { hp: 1, volleys: [0, 1, 1], travel: 0.86, gap: 0.78 }, BOSS_IDS = ['challah', 'spagthulhu', 'ex'];
const HEAD_Y = { challah: 5.3, spagthulhu: 5.9, ex: 6.3 }, WAVE_V = 11, WAVE_FROM = 3, CARD_SEC = 2.4, WAVE = { w: 9, h: 0.6, d: 0.6, y: 0.3 };

/** Things all fights share: shots, lane markers, the slam wave. Made once while loading. */
export function createArena(scene, M) {
  const shots = [], markers = [];
  for (const type of ['roll', 'meatball', 'heart', 'rose', 'return']) for (let i = 0; i < (type === 'return' ? 2 : 7); i++) { const s = M.createShot(type); s.group.visible = false; scene.add(s.group); shots.push({ s, type, on: false }); }
  // chevrons that run towards her along the lane in danger
  const tex = canvasTex(128, 128, (c) => { c.fillStyle = 'rgba(255,255,255,.34)'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#fff'; c.fillRect(0, 0, 7, 128); c.fillRect(121, 0, 7, 128); c.strokeStyle = '#fff'; c.lineWidth = 24; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(28, 40); c.lineTo(64, 82); c.lineTo(100, 40); c.stroke(); });
  tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1, 6);
  const plane = new THREE.PlaneGeometry(1.85, 12.6, 1, 8); plane.rotateX(-Math.PI / 2);
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, blending: THREE.NormalBlending, depthWrite: false, fog: false })); m.position.set(0, 0.05, -4.4); m.visible = false; m.renderOrder = 2; scene.add(m); markers.push({ m, on: false, t: 0, dur: 1, shot: null }); }
  const geo = new THREE.CylinderGeometry(0.42, 0.62, 8.2, 14, 36, false); geo.rotateZ(Math.PI / 2); const p = geo.attributes.position; // a rolling ridge of dough
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), k = 1 + 0.16 * Math.sin(x * 4.1) + 0.1 * Math.sin(x * 9.7 + 1); p.setXYZ(i, x, p.getY(i) * k, p.getZ(i) * k); } geo.computeVertexNormals();
  const wave = ink(mesh(geo, toon(0xf2b765)), 0.07); wave.visible = false; scene.add(wave);
  const hideAll = () => { for (const s of shots) { s.on = false; s.s.group.visible = false; } for (const m of markers) { m.on = false; m.m.visible = false; } wave.visible = false; };
  return { shots, markers, wave, tex, hideAll, showAll() { shots.forEach((s, i) => { s.s.group.visible = true; s.s.group.position.set((i % 7) - 3, 1, -12); }); markers.forEach((m) => { m.m.visible = true; }); wave.visible = true; wave.position.set(0, 0.2, -10); } };
}

/** g: the hands the game gives the fight: {S, ui, audio, fx, boss, id, arena, runner, hurt(kind), score(what,pos), pop, screen(pos), slowmo(scale,sec), shake, done(), mega(), rand, hard, line(key, list): the next thing to say from a list} */
export function createFight(g) {
  const { S, ui, audio, fx, boss, id, arena } = g, text = S.bosses[id], max = BOSS_HP[id] + (g.hard ? HARD.hp : 0), pos = boss.group.position, tmp = new THREE.Vector3(), head = new THREE.Vector3();
  let hp = max, wait = 0, time = 0, wave = null, speechLeft = 0, returnShot = null, dying = false, over = false, hits = 0, proud = false, texT = 0, lunge = 0;
  arena.hideAll(); pos.set(0, 0, BOSS_Z); boss.rage = 0; boss.group.visible = true; boss.group.scale.setScalar(BOSS_SIZE);
  /** Where the bubble's tail points: beside his cheek on wide windows, so it never hides the face; above the head on upright phones. */
  const headAt = () => { const tall = innerHeight > innerWidth, h = g.screen(head.set(pos.x + (tall ? 0 : 4.6), HEAD_Y[id] * BOSS_SIZE * (tall ? 1.16 : 0.84), pos.z)); return h ?? { x: 0.6, y: 0.3 }; };
  const say = (line, sec = 2.8) => { const h = headAt(); ui.speech(line, h.x, h.y); speechLeft = sec; boss.say?.(sec); audio.sfx('voiceBoss', { pitch: { challah: 0.7, spagthulhu: 0.55, ex: 1 }[id] }); };
  const line = (what) => g.line(`${id}.${what}`, text[what]), airClear = () => !wave && !arena.shots.some((s) => s.on);
  const mark = (lane, dur, good, shot) => { const m = arena.markers.find((k) => !k.on) ?? arena.markers[0]; m.on = true; m.t = 0; m.dur = dur; m.shot = shot; m.m.visible = true; m.m.position.x = laneX(lane); m.m.material.color.set(good ? 0x7dff4a : 0xff3a2a); return m; };
  function launch(type, lane, travel) {
    const k = arena.shots.find((s) => s.type === type && !s.on); if (!k) return null;
    boss.group.updateMatrixWorld(true); boss.hand.getWorldPosition(tmp);
    k.on = true; k.back = false; k.t = 0; k.travel = travel; k.lane = lane; k.x0 = tmp.x; k.y0 = Math.max(1, tmp.y); k.z0 = tmp.z; k.v = -tmp.z / travel; k.y1 = 0.62; k.near = false; k.passed = false; k.x = tmp.x; k.y = k.y0; k.z = tmp.z;
    k.s.reset?.(); k.s.group.scale.setScalar(1); k.s.group.visible = true; k.s.group.position.copy(tmp); audio.sfx('bossThrow'); if (type === 'return') { returnShot = k; fx.trail?.(k.s.group, true, PAL.gold); } return k;
  }
  /** One throw. plan: [{lane, at}], at = seconds after the first one leaves his hand. The markers show from the start of the arm swing. */
  function* volley(plan, travel, type = SHOT_OF[id]) {
    const lead = (boss.release ?? 0.35); const types = plan.map(() => (id === 'ex' && type === 'heart' && g.rand() < 0.4 ? 'rose' : type)); boss.play('throw', { shot: types[0] }); const marks = plan.map((p) => mark(p.lane, lead + p.at + travel, type === 'return', null)); yield lead; let gone = 0;
    for (const [i, p] of plan.entries()) { if (p.at > gone) { yield p.at - gone; gone = p.at; } marks[i].shot = launch(types[i], p.lane, travel); }
  }
  function* slam() {
    const sec = boss.play('slam') || 1; yield boss.impact ?? sec * 0.55; g.shake(0.7); audio.sfx('slam'); fx.burst('flour', tmp.set(pos.x, 0.3, pos.z + 2.5), { n: 26, scale: 1.6 });
    wave = { z: pos.z + WAVE_FROM, passed: false }; arena.wave.visible = true; yield (-BOSS_Z - WAVE_FROM) / WAVE_V + 0.3;
  }
  function* script() {
    ui.bossCard(id); audio.sfx('bossEnter'); boss.group.visible = false; yield CARD_SEC; // the card covers everything first
    boss.group.visible = true; const enter = boss.play('enter') || 2; yield enter * 0.45; say(line('enter')); yield Math.max(1.4, enter * 0.55);
    ui.bossBar({ id, name: text.name, hp: 1 }); boss.play('idle'); ui.hint(S.bossHint); yield 0.7;
    for (let round = 0; ; round++) {
      const heat = clamp(hits / (max - 1), 0, 1), world = { challah: 0, spagthulhu: 1, ex: 2 }[id], travel = (1.15 - heat * 0.15 - world * 0.03) * (g.hard ? HARD.travel : 1), n = 2 + (hits > 0) + (g.hard ? HARD.volleys[world] : 0), gap = (0.72 - heat * 0.14 - world * 0.02) * (g.hard ? HARD.gap : 1);
      for (let i = 0; i < n; i++) { // most throws go at her lane, so standing still never works; the wilder ones close a second lane
        if (g.hard) { yield* volley(volleyPlan(g.runner.lane, heat, world, g.rand), travel); yield gap; continue; }
        const own = g.runner.lane, first = g.rand() < 0.72 ? own : Math.floor(g.rand() * 3), lanes = [first];
        if (g.rand() < 0.15 + heat * 0.35 + world * 0.12) { let two = Math.floor(g.rand() * 2); if (two >= first) two++; lanes.push(two); }
        yield* volley(lanes.map((lane) => ({ lane, at: 0 })), travel); yield gap;
      }
      if (world === 2 ? round % 2 === 0 : round > 0 || world > 0) { yield 0.35; yield* slam(); }
      yield 0.5; while (!airClear()) yield 0; // the last throw is over, the next comes when the line is read
      if (proud) { proud = false; say(line('taunts'), 1.9); yield 1.9; }
      say(line('taunts')); boss.play('taunt'); yield 2;
      yield 0.25; yield* volley([{ lane: g.runner.lane, at: 0 }], travel * 1.1, 'return'); let waited = 0; while (returnShot && waited < 4) { yield 0; waited += 1 / 60; }
      if (hp <= 0) return; yield 0.3;
    }
  }
  function* death() {
    dying = true; g.fell(); for (const s of arena.shots) if (s.on) { fx.burst('crumbs', s.s.group.position, { n: 8 }); s.on = false; s.s.group.visible = false; } for (const m of arena.markers) { m.on = false; m.m.visible = false; } wave = null; arena.wave.visible = false;
    ui.bossBar({ id, name: text.name, hp: 0 }); audio.sfx('bossDie'); audio.duck?.(1.5); g.slowmo(0.3, 1.3); g.shake(1); say(line('die'), 3); const sec = boss.play('die') || 2.4;
    for (let i = 0; i < 4; i++) { fx.burst(i % 2 ? 'dough' : 'crumbs', tmp.set(pos.x + (g.rand() - 0.5) * 3, 1.5 + g.rand() * 5, pos.z + 1.5), { n: 30, scale: 1.8 }); yield 0.16; }
    yield Math.max(0.6, Math.min(sec, 4) - 0.9); fx.burst('dough', tmp.set(pos.x, 2.5, pos.z + 1), { n: 50, scale: 2.4 }); fx.burst('stars', tmp, { n: 20, scale: 2 }); fx.burst('confetti', tmp.set(0, 4.5, -5), { n: 90, scale: 1.4 }); g.shake(0.8); ui.bossBar(null); boss.group.visible = false; yield 0.9; over = true; g.done();
  }
  let co = script();
  function takeHit(k) {
    k.on = false; k.s.group.visible = false; fx.trail?.(k.s.group, false); if (dying) return; hits++; hp--; boss.rage = clamp(hits / (max - 1), 0, 1);
    fx.burst('dough', k.s.group.position, { n: 26, scale: 1.5 }); fx.burst('stars', k.s.group.position, { n: 10 }); g.shake(0.6); g.freeze(0.06); audio.sfx('bossHurt'); g.score('bossHit', k.s.group.position); ui.bossBar({ id, name: text.name, hp: Math.max(0, hp / max) });
    if (hp <= 0) { co = death(); wait = 0; return; }
    const sec = boss.play('hurt') || 0.9; say(line('hurt'), 2.2); lunge = 0.35; wait = Math.max(wait, Math.min(sec, 1.4) + 0.15);
  }
  return {
    id, get hp() { return hp; }, max, shots: arena.shots, get wave() { return wave; }, get dying() { return dying; }, waveBox: WAVE, waveV: WAVE_V, get time() { return time; }, get rate() { return clamp(hits / max, 0, 1); },
    /** He took a life: he says something about it in the next breath. */
    gloat() { proud = true; },
    win() { if (!dying) { hp = 0; co = death(); wait = 0; } },
    /** Her whip is live: anything to send back? Returns true if so. */
    whip(r) {
      const k = returnShot; if (!k || !k.on || k.back || k.z > 0.9 || k.z < -8.5 || (!g.mega() && Math.abs(r.x - k.x) > 1.35)) return false;
      k.back = true; returnShot = null; k.bt = 0; k.bx = k.x; k.by = k.y; k.bz = k.z; audio.sfx('return'); g.freeze(0.05); g.shake(0.35); fx.burst('sparkle', k.s.group.position, { n: 16, scale: 1.2 }); for (const m of arena.markers) if (m.shot === k) m.dur = 0; return true;
    },
    step(dt, r, safe) { // game time, small steps
      time += dt; if (over) return; wait -= dt; while (wait <= 0 && !over) { const n = co.next(); if (n.done) { wait = 1e9; break; } wait += Math.max(n.value, dt); }
      for (const k of arena.shots) if (k.on) {
        k.t += dt;
        if (k.back) { k.bt += dt / 0.38; const e = clamp(k.bt, 0, 1); k.x = k.bx + (pos.x - k.bx) * e; k.z = k.bz + (pos.z + 1 - k.bz) * e; k.y = k.by + (3.4 * BOSS_SIZE - k.by) * e + Math.sin(e * Math.PI) * 1.6; k.s.group.position.set(k.x, k.y, k.z); if (e >= 1) takeHit(k); continue; }
        const u = k.t / k.travel, d = clamp(u / 0.72, 0, 1); k.x = k.x0 + (laneX(k.lane) - k.x0) * ease.out(d); k.z = k.z0 + k.v * k.t; k.y = k.y0 + (k.y1 - k.y0) * (k.type === 'return' ? ease.out(d) : d * d) + (k.type === 'return' ? 0 : Math.sin(d * Math.PI) * 0.8) + (d >= 1 ? Math.abs(Math.sin((u - 0.72) * 9)) * 0.14 : 0); k.s.group.position.set(k.x, k.y, k.z); if (k.z > 1) k.s.group.scale.setScalar(Math.max(0.05, 1 - (k.z - 1) / 1.4)); // out of the camera's way
        const b = k.s.box; if (!k.passed && Math.abs(k.z) < b.d * 0.42 + 0.2 && Math.abs(r.x - k.x) < b.w * 0.42 + 0.32 && r.y < k.y + b.h * 0.5 - 0.42 && !safe()) { k.passed = true; k.on = false; k.s.group.visible = false; fx.trail?.(k.s.group, false); if (k === returnShot) returnShot = null; g.hurt('shot-' + k.type); continue; }
        if (Math.abs(r.x - k.x) < 1.2 && k.z > -REACH * 4 && k.z < 0) k.near = true;
        if (k.z > 0.9 && !k.passed) { k.passed = true; if (k.near && k.type !== 'return' && !safe()) g.score('near', k.s.group.position); if (k === returnShot) returnShot = null; }
        if (k.z > GONE_Z) { k.on = false; k.s.group.visible = false; fx.trail?.(k.s.group, false); }
      }
      if (wave) { wave.z += WAVE_V * dt; if (!wave.passed && touches(r, 0, 0, wave.z, WAVE) && !safe()) { wave.passed = true; g.hurt('wave'); } if (wave.z > GONE_Z) { wave = null; arena.wave.visible = false; } }
    },
    look(dt, t) { // pictures, once a frame
      boss.update(dt, t, { heroX: g.runner.x }); lunge = Math.max(0, lunge - dt); pos.z = BOSS_Z - lunge * 3; texT += dt * 2.2; arena.tex.offset.y = texT % 1;
      for (const k of arena.shots) if (k.on) k.s.update(dt, t);
      for (const m of arena.markers) if (m.on) { m.t += dt; const a = m.t / Math.max(m.dur, 0.001); if (a >= 1) { m.on = false; m.m.visible = false; } else m.m.material.opacity = Math.min(1, m.t * 8) * (a > 0.85 ? (1 - a) / 0.15 : 1) * (0.75 + 0.2 * Math.sin(m.t * 18)); }
      if (wave) { arena.wave.position.set(0, 0.12 - Math.max(0, wave.z - 0.8) * 0.9, wave.z); arena.wave.rotation.x += dt * 9; }
      if (speechLeft > 0) { speechLeft -= dt; const h = headAt(); ui.speechMove(h.x, h.y); if (speechLeft <= 0) ui.speech(null); }
    },
    end() { arena.hideAll(); for (const k of arena.shots) fx.trail?.(k.s.group, false); boss.group.visible = false; ui.speech(null); ui.bossBar(null); },
  };
}
