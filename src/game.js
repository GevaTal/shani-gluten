// The game: states, the run, hits, score, powers, saving. Pictures and sound live in the other modules.
import * as THREE from 'three';
import { S, setPlayer } from './shared/strings.js';
import { clamp, damp, toScreen, PAL } from './shared/look.js';
import { newRunner, press, stepRunner, EV, FLY_Y, heroHi, heroLo, touches, overX, whipReach, newScore, gain, dropCombo, HERO, LANE, CHOCO, harmless, chocoTargets } from './rules.js';
import { createVariety } from './shared/variety.js';
import { buildWorld, buildEndless, KINDS, kindsAt, TUTORIAL_SEC, ENDLESS_WORLD_M, rng } from './levels.js';
import { createArena, createFight, BOSS_IDS } from './bossfight.js';
import { createRig } from './camera.js';
import { createEditor, createStart, askedPlayer, whoPlays } from './editor.js';
import { cleanPlayer, savedPlayer, playerFromLink, linkFor, DEFAULT } from './shared/player.js';
import { analyse, photoOn } from './photo.js';
import { cleanMet, calm, newcomer, cardDepth, newChats, stepChats, comeBack, hitLine, CARD_GAP, CARD_SEC, CARD_SLOW, CARD_OUT, CARD_GUARD } from './jokes.js';

const VIEW = 80, CROWD_VIEW = 48, CROWD_NEAR = 26, CROWD_MAX = 9, SHADOW_Z = -20, INK_Z = -30, WORD_GAP = 0.4, POWER_WORD = 1.4, RIBBON = 0.22, BOSS_LAMP = 0.3, GONE = 2.4, LEAVE = 1, CORN_GONE = 1.3, LOSE_CLEAR = -12, BLINK = 1.7, HIT_SLOW = 0.3, HIT_SEC = 0.9, JOKE_SEC = 1.6, EASE_SEC = 0.2, LIVES = 3, MAX_LIVES = 4, SUB = 1 / 60, CHEER = 1.1, PARTY = 3, CORN_MAX = 170;
const POWER_SEC = { stamp: 16, tahini: 9, megabean: 9, popcorn: 4.2, taami: CHOCO.sec }, ROCKET = 1.7;
const MUSIC = ['kitchen', 'bakery', 'wedding'], SAVE = 'shani-gluten';
export const load = () => { try { return JSON.parse(localStorage.getItem(SAVE)) ?? {}; } catch { return {}; } };

export function createGame({ R, M, hero, worlds, ui, audio, fx, opts = {} }) {
  const { scene, camera, fin } = R, rig = createRig(R, fx), v = new THREE.Vector3(), v2 = new THREE.Vector3();
  const rand = opts.seed ? rng(opts.seed) : Math.random, save = { best: 0, ...load() }, store = () => { try { localStorage.setItem(SAVE, JSON.stringify(save)); } catch { /* private window: play on without saving */ } };
  scene.add(hero.group); save.met = cleanMet(save.met, Object.keys(S.foes)); delete save.outfits;
  const corn = M.createCornField(CORN_MAX), cornNode = corn.isObject3D ? corn : corn.group ?? corn.mesh; if (cornNode) scene.add(cornNode);
  const arena = createArena(scene, M), bosses = {};
  const query = opts.query ?? new URLSearchParams(), hard = query.has('hard') ? query.get('hard') === '1' : !ui.isTouch;
  // what tests and the bot may read
  const G = { state: 'title', paused: false, world: 0, endless: false, god: false, player: newRunner(), foes: [], picks: [], hits: [], hard, log: { splats: 0, choco: 0, bosses: [], lines: [], cards: [] }, score: newScore(), lives: LIVES, fight: null, t: 0, rt: 0, dist: 0, travel: 0, speed: 0, lvl: null, power: null, shield: 0, made: 0, card: null, chats: newChats(9) };
  let next = 0, hintNo = 0, blink = 0, tutorial = 0, stop = 0, slow = 1, slowLeft = 0, aberr = 0, flash = 0, flour = 0, yaw = Math.PI, heroState = '', lashNo = 0, laid = 0, phoneNext = null, jokeTill = 0, hintNow = '', hintAt = -9, worldNow = -1, startScore = 0, doughLeft = 0, faceLeft = 0, progress = 0, intensity = 0, swapping = false, fakers = 0, autoIn = 0, ribbon = 0, origin = 0, faceNow = 'focus', quietTill = 0, wordAt = 0, epoch = 0, who = null, newLook = false, turn = 0, gift = null, waiting = null;
  // what was said is kept, so that nothing comes twice before everything was said. Saved once a second at most
  let unsaved = false, savedAt = 0, losses = 0; const vary = createVariety(save.said, () => { unsaved = true; }, rand); save.said = vary.memo; delete save.lastLost;
  for (const k of save.met) save.said['foe.' + k] ??= [0]; // saves from before there were more jokes
  const keepSaid = (real) => { if ((savedAt += real) > 1 && unsaved) { savedAt = 0; unsaved = false; store(); } };
  let shown = new Set(), again = [], lastCard = -99; // cards: the kinds of this game, those that come back in this world, when the last one was
  const old = () => save.met.filter((k) => !again.includes(k)); // kinds that need no card now
  const timers = [], after = (sec, fn) => timers.push({ sec, fn }), me = () => G.player;
  const screen = (p) => toScreen(p, camera), choco = () => G.power?.kind === 'taami', mega = () => G.power?.kind === 'megabean';
  const pop = (text, p, style, dy = 0) => { const s = screen(p); if (s) ui.pop(text, clamp(s.x, 0.08, 0.92), clamp(s.y + dy, 0.12, 0.9), style); };
  const at = (up = 1.2) => v.set(me().x, me().y + up, 0);
  const face = (f, sec = 1) => { hero.face(f); faceNow = f; faceLeft = sec; };

  // --- pools: a foe is made once and used again, so the scene stops growing after loading
  const foePool = new Map(), pickPool = new Map(), cornFree = [], corns = [];
  const keyOf = (i) => i.type + (i.long ? '-long' : '') + (i.lanes > 1 ? i.lanes : '');
  const optsOf = (i) => ({ long: !!i.long, lanes: i.lanes, lane: i.lane, dir: i.lane < 1 ? 1 : i.lane > 1 ? -1 : rand() < 0.5 ? 1 : -1 }); // wanderers stay on the track
  function takeFoe(i) {
    const k = keyOf(i), o = optsOf(i); let pool = foePool.get(k); if (!pool) foePool.set(k, (pool = [])); let f = pool.pop();
    if (f) f.reset(o); else { f = M.createFoe(i.type, o); f.poolKey = k; f.lod = { ink: [], cast: [] }; f.group.traverse((o) => { if (!o.isMesh) return; if (o.castShadow) f.lod.cast.push(o); else if (o.material.side === THREE.BackSide) f.lod.ink.push(o); }); scene.add(f.group); G.made++; }
    f.group.visible = true; f.group.scale.setScalar(1); return f;
  }
  const dropFoe = (f) => { f.group.visible = false; foePool.get(f.poolKey).push(f); };
  function takePick(kind) { let pool = pickPool.get(kind); if (!pool) pickPool.set(kind, (pool = [])); let p = pool.pop(); if (!p) { p = M.createPickup(kind); p.poolKey = kind; scene.add(p.group); G.made++; } p.reset?.(); p.group.scale.setScalar(1); p.group.visible = true; return p; }
  const dropPick = (p) => { p.group.visible = false; pickPool.get(p.poolKey).push(p); };
  for (let i = 0; i < CORN_MAX; i++) { cornFree.push(i); corn.hide(i); corns.push({ on: false, x: 0, y: 0, at: 0, pull: 0, z: 0 }); }
  const addCorn = (x, y, d) => { const i = cornFree.pop(); if (i === undefined) return; const c = corns[i]; c.on = true; c.x = x; c.y = y; c.at = d; c.pull = 0; c.z = -99; };
  const dropCorn = (i) => { corns[i].on = false; corn.hide(i); cornFree.push(i); };
  function clearTrack() { for (const f of G.foes) dropFoe(f.foe); G.foes.length = 0; for (const p of G.picks) dropPick(p.pick); G.picks.length = 0; corns.forEach((c, i) => c.on && dropCorn(i)); timers.length = 0; fx.clear(); }

  // --- score and words
  function score(what, p, word) {
    const { got, step } = gain(G.score, what, choco() ? CHOCO.times : 1); const rush = choco(); if (what !== 'corn' && !rush) pop('+' + got, p, 'score', -0.05);
    if (word && G.t > jokeTill) pop(word, p, what === 'near' ? 'near' : 'good', 0.02);
    if (step) { if (G.t > quietTill) ui.pop(S.combo[step], 0.5, 0.3, 'combo'); audio.sfx('combo', { pitch: 1 + step / 50 }); face('smug', 1.4); if (step >= 10) hero.act('cheer'); }
  }
  function setPower(kind) {
    gain(G.score, 'power'); audio.sfx(kind === 'taami' ? 'choco' : 'power'); fx.burst('sparkle', at(1), { n: 24, scale: 1.3 }); face('laugh', 1.2); if (kind === 'taami') { ui.pop(S.power.taami, 0.5, 0.27, 'combo'); quietTill = wordAt = G.t + POWER_WORD; } else pop(S.power[kind], at(1.9), 'good');
    if (kind === 'stamp') { G.shield = POWER_SEC.stamp; hero.setShield(true); return; }
    if (choco() && kind !== 'taami') return; // nothing cuts the chocolate short
    endPower(true); G.power = { kind, left: POWER_SEC[kind] };
    if (kind === 'tahini') hero.setMagnet(true); if (kind === 'megabean') hero.setMega(true);
    if (kind === 'popcorn') { me().fly = true; me().roll = 0; hero.setRocket(true); laid = G.dist + 14; }
    if (kind === 'taami') { hero.setChoco?.(true); audio.rush?.(true); fx.burst('choco', at(1), { n: 22, scale: 0.7 }); fx.shake(0.4); autoIn = 0; }
  }
  function endPower(quiet = false) {
    const k = G.power?.kind; if (!k) return; G.power = null; if (!quiet) audio.sfx('powerEnd');
    if (k === 'tahini') hero.setMagnet(false); if (k === 'megabean') hero.setMega(false);
    if (k === 'popcorn') { me().fly = false; me().vy = 0; hero.setRocket(false); setBlink(1.5); }
    if (k === 'taami') { hero.setChoco?.(false); audio.rush?.(false); setBlink(0.9); } // a moment to find her feet
  }
  const setBlink = (sec) => { blink = Math.max(blink, sec); hero.setBlink(true); };
  const safe = () => blink > 0 || me().fly || !(G.state === 'run' || G.state === 'boss');
  const slowmo = (k, sec) => { slow = k; slowLeft = sec; };
  const tempo = () => slow + (1 - slow) * (1 - clamp(slowLeft / EASE_SEC, 0, 1)); // the last moment of slow motion eases back

  function hurt(kind) {
    if (safe()) return; G.hits.push({ kind, world: G.world, t: +G.rt.toFixed(1), boss: G.state === 'boss', ...(G.trace && { near: G.trace() }) });
    if (G.shield > 0) { G.shield = 0; hero.setShield(false); setBlink(1); audio.sfx('shield'); fx.burst('ring', at(1), { n: 1 }); fx.burst('bean', at(1), { n: 14 }); fx.shake(0.3); stop = 0.04; return; }
    setBlink(BLINK); dropCombo(G.score); hero.act('hit'); hero.setDough(1); doughLeft = 5; face('shock', 1.2); audio.sfx('hit'); audio.duck(0.5); stop = 0.07; aberr = 1; fx.shake(0.8); fx.burst('dough', at(1.1), { n: 22 });
    pop(hitLine(vary, kind, S, rand), at(1.9), 'joke');
    slowmo(HIT_SLOW, HIT_SEC); jokeTill = G.t + JOKE_SEC;
    if (G.god || tutorial > 0) return; // the first lesson is free
    G.lives--; if (G.lives <= 0) lose(); else G.fight?.gloat();
  }
  function result() { const sc = Math.round(G.score.points), isBest = sc > save.best; if (isBest) { save.best = sc; store(); } return { score: sc, best: save.best, isBest, corn: G.score.corn, splats: G.score.splats, combo: G.score.best, distance: Math.round(G.score.metres) }; }
  function lose() {
    checkpoint(!!G.fight); G.state = 'over'; dropCard(); slowmo(0.35, 0.7); endPower(true); blink = 0; hero.setBlink(false); audio.music('over'); audio.sfx('over'); face('sad', 99); rig.go('over', 1.4); clearNear();
    const o = vary.pick('gameOver', S.gameOver), text = losses++ % 2 ? null : vary.pick('phone.lost', S.phone.lost); // he writes after every second loss
    const receipt = () => ui.screen('over', { ...result(), title: o.t, sub: o.s, tip: vary.pick('tips', S.tips), canContinue: !G.endless && (save.world > 0 || !!save.boss) });
    after(1.75, () => { ui.showHud(false); G.fight?.end(); if (text) phone(text, true, receipt); else receipt(); }); // so late that the line of the last hit can be read
  }
  /** All he sent in this world, then `last` typed out. then: what follows when she has blocked him. */
  function phone(last, isLost, then) { if (!ui.foeCard) { then(); return; } phoneNext = then; ui.screen('phone', { threads: G.chats.threads, last, lost: isLost }); audio.sfx('chat'); }
  /** She lies down in peace: nothing big may stand near the camera behind the receipt. */
  function clearNear() {
    for (let i = G.foes.length - 1; i >= 0; i--) if (G.foes[i].z > LOSE_CLEAR) { dropFoe(G.foes[i].foe); G.foes.splice(i, 1); }
    for (let i = G.picks.length - 1; i >= 0; i--) if (G.picks[i].z > LOSE_CLEAR) { dropPick(G.picks[i].pick); G.picks.splice(i, 1); } corns.forEach((c, i) => c.on && c.z > LOSE_CLEAR && dropCorn(i));
  }
  function checkpoint(boss) { if (G.endless) return; Object.assign(save, { world: G.world, boss, score: startScore }); store(); }

  // --- whip
  function crack() { hero.act('whip'); audio.sfx('whip'); ribbon = RIBBON; fx.trail(hero.whipTip, true, mega() ? PAL.gold : 0x8dff4a, mega() ? 0.3 : undefined); }
  function lash() {
    if (G.fight?.whip(me())) return;
    for (const f of G.foes) if (!f.gone && f.lashed !== lashNo && (f.whip || mega()) && whipReach(me(), f.x, f.z, f.foe.box.w, mega())) {
      f.lashed = lashNo; if (--f.hp > 0 && !mega()) { f.foe.hit?.(1); stop = 0.03; audio.sfx('splat', { pitch: 1.4 }); fx.burst('crumbs', f.foe.group.position, { n: 10 }); continue; }
      splat(f);
    }
  }
  function autoLash(dt) {
    if ((autoIn -= dt) > 0) return; const got = chocoTargets(G.foes); if (!got.length) return; autoIn = CHOCO.every; crack(); for (const f of got) { splat(f); G.log.choco++; }
  }
  function splat(f, free = false) {
    f.gone = true; const p = f.foe.group.position, b = f.foe.box, big = b.w > 2 || b.h > 2.1, rush = choco(); f.foe.splat(me().x <= p.x ? 1 : -1); if (free) return; G.log.splats++;
    if (!rush) stop = 0.05; fx.shake(big ? 0.35 : 0.18); v.set(f.x, f.y + b.y, f.z); fx.burst(f.type === 'flour' ? 'flour' : f.type === 'soy' || f.type === 'pizza' ? 'sauce' : 'crumbs', v, { n: (big ? 34 : 20) >> (rush ? 1 : 0), scale: big ? 1.5 : 1.1 }); if (rush) fx.burst('choco', v, { n: 8 });
    audio.sfx(big ? 'splatBig' : 'splat', { pan: clamp(f.x / 4, -1, 1), pitch: 0.92 + rand() * 0.16 });
    const say = !rush || G.t > wordAt; if (rush && say) wordAt = G.t + WORD_GAP; score('splat', v, !say ? undefined : f.type === 'faker' ? S.fakerDodged : vary.pick('splat', S.splat)); if (faceLeft <= 0) face(rush ? 'laugh' : 'smug', 0.7);
  }

  // --- the track
  function spawn() {
    const { lvl } = G; lvl.more?.(G.rt + 9); while (lvl.hints[hintNo]?.t <= G.rt) hint(lvl.hints[hintNo++].type);
    while (next < lvl.items.length) {
      const i = lvl.items[next], d = lvl.pace.d(i.t); if (d - G.dist > (i.crowd && i.kind === 'foe' ? (G.foes.length < CROWD_MAX ? CROWD_VIEW : CROWD_NEAR) : VIEW)) break; next++;
      if (i.kind === 'corn') addCorn(i.x, i.y, d);
      else if (i.kind === 'foe') { const k = KINDS[i.type]; G.foes.push({ foe: takeFoe(i), type: i.type, x0: i.x, x: i.x, y: 0, z: -VIEW, at: d, rush: 1 + (k.rush ?? 0), hp: M.FOES?.[i.type]?.hp ?? k.hp ?? 1, whip: k.by.includes('whip'), gone: false, crowd: !!i.crowd, lashed: -1, threat: -9, over: false, passed: false, near: null, shade: null }); }
      else { const kind = i.kind === 'life' ? 'ricecake' : i.type; G.picks.push({ pick: takePick(kind), kind, x: i.x, at: d, z: -VIEW, taken: 0 }); }
    }
  }
  /** Keys of the first lesson. New foes have their card instead. */
  function hint(type) { const row = { lanes: 0, jump: 1, roll: 2, whip: 3 }[type]; if (row === undefined) return; hintNow = (ui.isTouch ? S.controlsTouch : S.controls)[row].join('  '); hintAt = G.t; ui.hint(hintNow); }
  // --- entrance cards: the game almost stands still while she reads
  function openCard(f) {
    const jokes = S.foes[f.type][1], joke = vary.pick('foe.' + f.type, jokes); if (!save.met.includes(f.type)) save.met = [...save.met, f.type]; again = again.filter((k) => k !== f.type); shown.add(f.type); lastCard = G.t; G.log.cards.push([G.world, f.type, joke]); store(); if (!ui.foeCard) return; G.card = { f, t: 0, out: -1 }; ui.hint(null); ui.chat(null); ui.foeCard(f.type, joke); audio.sfx('faker', { pitch: 0.8 }); audio.duck(CARD_SEC);
  }
  function closeCard() { G.card.out = 0; ui.foeCard(null); ui.pop(S.ready, 0.5, 0.3, 'combo'); audio.duck(0.01); if (G.t - hintAt < 2.5) ui.hint(hintNow); } // the key to press is still needed
  function dropCard() { if (!G.card) return; G.card = null; ui.foeCard(null); rig.focus(null); }
  /** Runs on the clock of the wall, not of the game. Returns how fast the game goes. */
  function runCard(real) {
    const c = G.card; if (!c) return 1; c.t += real; if (c.out >= 0) c.out += real; else if (c.t >= CARD_SEC) closeCard();
    if (c.out >= CARD_OUT) { dropCard(); return 1; } const k = cardDepth(c.t, c.out); rig.focus(c.f, k); return 1 - (1 - CARD_SLOW) * k;
  }
  /** What she has passed shrinks, sinks and slides outwards at once, so nothing stands between her and the camera. */
  function stepAside(node, side, z) { const k = clamp((z - LEAVE) / (GONE - LEAVE), 0, 1); node.scale.setScalar(Math.max(0.02, 1 - k)); node.position.x += side * k * 1.6; node.position.y -= k * 0.8; }
  /** Far foes: no shadow, no ink line. Nobody sees the difference there, and it halves their triangles. */
  function detail(f) {
    const near = f.z > INK_Z, shade = f.z > SHADOW_Z; if (f.near === near && f.shade === shade) return; f.near = near; f.shade = shade; const { lod } = f.foe;
    for (const m of lod.ink) m.visible = near; for (const m of lod.cast) m.castShadow = shade;
  }
  const hb = { w: 0, h: 0, d: 0, y: 0 }, hitBox = (b) => { hb.w = b.w * 0.9; hb.h = b.h * 0.94; hb.d = b.d * 0.85; hb.y = b.y; return hb; };
  function trackFoes(r) {
    for (let i = G.foes.length - 1; i >= 0; i--) {
      const f = G.foes[i], b = f.foe.box; f.z = (G.dist - f.at) * f.rush; f.x = f.x0 + (f.foe.offX || 0); f.y = f.foe.offY || 0;
      if (f.z > GONE || (f.gone && f.foe.dead)) { dropFoe(f.foe); G.foes.splice(i, 1); continue; }
      if (f.gone || f.passed) continue;
      if (f.z > -G.speed * 0.24 && f.z < 0 && overX(r, f.x, b.w * 0.9)) f.threat = G.rt;
      if (!safe() && touches(r, f.x, f.y, f.z, hitBox(b))) { if (harmless(G.power?.kind, f.whip)) { splat(f); continue; } f.passed = true; hurt(f.type); if (f.type !== 'burekas' && f.type !== 'spaghetti') splat(f, true); if (G.state === 'over') return; continue; }
      if (Math.abs(f.z) < b.d / 2 && overX(r, f.x, b.w * 0.9)) { const gap = Math.max(heroLo(r) - (f.y + b.y + b.h / 2), f.y + b.y - b.h / 2 - heroHi(r)); if (gap > 0 && gap < 0.5) f.over = true; }
      if (f.z > b.d / 2 + HERO.hd + 0.05) {
        f.passed = true; if (safe()) continue; v2.set(f.x, b.y + 0.6, 0);
        if (f.type === 'faker') { if (Math.abs(r.x - f.x) < LANE * 1.3) { score('dodgeFaker', v2, fakers++ < 3 ? S.fakerDodged : undefined); audio.sfx('faker'); } }
        else if (f.over || G.rt - f.threat < 0.2) { score('near', v2, choco() ? undefined : vary.pick('near', S.near)); audio.sfx('near', { pan: clamp((f.x - r.x) / 3, -1, 1) }); }
      }
    }
  }
  function trackGoods(r, dt) {
    for (let i = G.picks.length - 1; i >= 0; i--) {
      const p = G.picks[i], star = p.kind === 'taami'; p.z = G.dist - p.at; if ((p.taken > 0 && (p.taken -= dt) <= 0) || p.z > GONE) { dropPick(p.pick); G.picks.splice(i, 1); continue; }
      if (p.taken > 0) continue; if (star && p.z > -14) p.x = damp(p.x, r.x, 7, dt); // the chocolate comes to her: nobody should miss it
      if (Math.abs(p.z) > 0.9 || Math.abs(p.x - r.x) > 1.25 || (r.y > 2.2 && !star)) continue;
      p.taken = 0.5; p.pick.take(); if (p.kind !== 'ricecake') { setPower(p.kind); continue; }
      audio.sfx('life'); fx.burst('sparkle', at(1), { n: 20 }); if (G.lives < MAX_LIVES) G.lives++; pop(S.life, at(1.9), 'good'); gain(G.score, 'life'); face('laugh');
    }
    const pull = G.power?.kind === 'tahini' || r.fly, cy = r.y + (r.roll > 0 ? 0.45 : 0.85);
    for (let i = 0; i < CORN_MAX; i++) {
      const c = corns[i]; if (!c.on) continue; c.z = G.dist - c.at; if (c.z > CORN_GONE) { dropCorn(i); continue; }
      if (pull && c.z > -9 && (!r.fly || c.y > 2.5)) c.pull = Math.min(1, c.pull + dt * 4.5);
      if (c.pull > 0) { const k = Math.min(1, c.pull * dt * 16); c.x += (r.x - c.x) * k; c.y += (r.y + 0.8 - c.y) * k; }
      if (Math.abs(c.z) < 0.7 && Math.abs(c.x - r.x) < 0.85 && Math.abs(c.y - cy) < 1.05) { v.set(c.x, c.y, 0); score('corn', v); audio.sfx('corn'); fx.burst('corn', v, { n: 4, scale: 0.7 }); dropCorn(i); }
    }
    if (r.fly && G.power?.left > 1.4) while (laid < G.dist + 48) { laid += 2.4; addCorn(Math.sin(laid * 0.07) * LANE, FLY_Y + 0.85, laid); }
  }
  function sneezes(r) {
    for (const f of G.foes) if (f.foe.sneeze) { if (f.gone || f.z < -40) continue; audio.sfx('sneeze', { pan: clamp(f.x / 4, -1, 1) }); v.set(f.x, 1.1, f.z + 0.8); fx.burst('flour', v, { n: 30, scale: 1.5, dir: v2.set(0, 0.2, 1) }); if (Math.abs(f.x - r.x) < 1.5 && f.z > -14 && f.z < 1 && !r.fly && !choco()) flour = 1.5; }
  }

  // --- parts of the game
  function resetHero(lane = 1) { G.player = newRunner(lane); if (G.power?.kind === 'taami') audio.rush?.(false); G.power = null; G.shield = 0; for (const f of ['setMega', 'setShield', 'setMagnet', 'setRocket', 'setChoco', 'setBlink']) hero[f]?.(false); hero.setDough(0); blink = 0; doughLeft = 0; }
  function setWorld(i) { if (worldNow !== i) { worldNow = i; worlds.set(i); origin = G.travel; } } // a world counts its own metres from its door
  /** world: 0..2 or 'endless'. where: 'start' | 'boss' */
  function begin(world, where = 'start', { points = 0, lives = LIVES, swing = false, card = true } = {}) {
    epoch++; phoneNext = null; dropCard(); G.fight?.end(); G.fight = null; clearTrack(); G.endless = world === 'endless'; G.world = G.endless ? 0 : world; setWorld(G.world); worlds.boss(false); resetHero(me().lane);
    G.lvl = G.endless ? buildEndless(rand, hard) : buildWorld(G.world, rand, hard); again = G.endless ? [] : comeBack(kindsAt(G.world), save.met, shown, (k) => vary.fresh('foe.' + k, S.foes[k][1].length), rand); next = hintNo = 0; G.rt = 0; G.dist = 0; G.score = newScore(points); startScore = points; G.lives = lives; progress = 0; flour = aberr = 0; slow = 1; slowLeft = stop = 0; swapping = false; fakers = quietTill = wordAt = jokeTill = 0; hintAt = -9;
    tutorial = !G.endless && G.world === 0 && where === 'start' ? TUTORIAL_SEC : 0; G.chats = newChats(tutorial ? 14 : 8); G.state = 'run'; G.paused = false;
    ui.screen('none'); ui.showHud(true); ui.bossBar(null); ui.speech(null); rig.go('play', swing ? 1.2 : 0.7); audio.music(MUSIC[G.world]); face('focus', 0.5);
    if (where === 'boss') { G.rt = G.lvl.sec; G.dist = G.lvl.pace.d(G.rt); next = G.lvl.items.length; startBoss(); return; }
    if (card && !G.endless) after(swing ? 0.9 : 0.2, () => ui.worldCard(G.world)); checkpoint(false);
  }
  function getBoss(id) { let b = bosses[id]; if (!b) { b = bosses[id] = M.createBoss(id); scene.add(b.group); b.group.visible = false; } b.reset?.(); return b; }
  function startBoss() {
    const id = BOSS_IDS[G.world]; endPower(true); G.state = 'boss'; checkpoint(true); worlds.boss(true); audio.music(id === 'ex' ? 'ex' : 'boss'); rig.go('boss', 1); progress = 1;
    G.fight = createFight({ S, ui, audio, fx, boss: getBoss(id), id, arena, get runner() { return me(); }, hurt, score: (w, p) => score(w, v2.copy(p), w === 'near' ? vary.pick('near', S.near) : undefined), screen, slowmo, freeze: (s) => { stop = s; }, shake: (a) => fx.shake(a), mega, rand, hard, line: (key, list) => { const l = vary.pick(key, list); G.log.lines.push(l); return l; }, fell: () => { G.state = 'bossDie'; G.log.bosses.push({ id, sec: +G.fight.time.toFixed(1) }); }, done: cleared });
  }
  function cleared() {
    G.state = 'clear'; G.fight.end(); G.fight = null; worlds.boss(false); hero.act('cheer'); face('laugh', 3); audio.sfx('win'); if (G.world === 2) { win(); return; }
    ui.hint(vary.pick('worldClear.' + G.world, S.worldClear[G.world])); const w = G.world + 1, keep = G.score, lives = Math.max(LIVES, G.lives);
    const points = Math.round(keep.points);
    const go = () => { begin(w, 'start', { points, lives, swing: true }); flash = 1.7; const { combo, best, corn: c, splats, near, metres } = keep; Object.assign(G.score, { combo, best, corn: c, splats, near, metres }); };
    after(2, () => {
      epoch++; clearTrack(); endPower(true); G.state = 'phone'; Object.assign(save, { world: w, boss: false, score: points }); store(); // she may close the page here: the boss stays beaten
      ui.showHud(false); rig.go('title', 1); audio.music('title'); face('smile', 0); phone(vary.pick('phone.after.' + G.world, S.phone.after[G.world]), false, go);
    });
  }
  function win() {
    G.state = 'win'; Object.assign(save, { won: true, world: 0, boss: false, score: 0 }); store(); endPower(true); clearTrack(); rig.go('win', 1.8); audio.music('win'); after(1.6, () => { ui.showHud(false); ui.screen('win', { ...result(), sub: vary.pick('win', S.win.s) }); });
    const party = () => { fx.burst('confetti', v.set((rand() - 0.5) * 5, 4.2, -1.5), { n: 50 }); after(1.3, party); }; party();
  }
  /** Nothing runs any more: she stands on her table, as on the title. */
  function quiet(state) {
    epoch++; phoneNext = null; dropCard(); G.fight?.end(); G.fight = null; clearTrack(); resetHero(); G.state = state; G.paused = false; G.speed = 0; slow = 1; slowLeft = 0; flour = aberr = 0; worlds.boss(false); setWorld(0); audio.music('title'); face('smile', 0);
    ui.showHud(false); ui.speech(null); ui.bossBar(null);
  }
  function title() {
    if (waiting) { const p = waiting; waiting = null; useLink(p); } quiet('title'); if (!made) { start.open(); return; } start.close(); rig.go('title', rig.mode === 'title' ? 0 : 1);
    ui.screen('title', { tagline: vary.pick('tagline', S.tagline), best: save.best, endless: !!save.won, canContinue: save.world > 0 || !!save.boss });
  }

  // --- keys
  const playing = () => !G.paused && ['run', 'boss', 'bossDie', 'clear'].includes(G.state);
  /** Returns true if the press only closed a card: the same finger must then do nothing more. */
  function act(a, code) { if (editor.on) { if (code === 'Escape') editor.cancel(); } else if (start.on) { if (code === 'Escape') start.back(); } else if (gift) { if (code === 'Escape') giftClose(); } else if (a === 'pause') { if (G.paused) resume(); else pause(); } else if (G.card && G.card.out < 0 && playing()) { if (G.card.t > CARD_GUARD) closeCard(); return true; } else if (playing() && a !== 'any') events(press(me(), a), a); }
  function events(ev, a) {
    if (!ev) return; if (ev & EV.LANE) { hero.act(a === 'left' ? 'laneL' : 'laneR'); audio.sfx('lane', { pan: a === 'left' ? -0.4 : 0.4 }); }
    if (ev & EV.JUMP) audio.sfx('jump'); if (ev & EV.ROLL) audio.sfx('roll'); if (ev & EV.LAND) { hero.act('land'); audio.sfx('land'); } if (ev & EV.WHIP) { crack(); lashNo++; }
  }
  function pause() { if (!playing()) return; G.paused = true; audio.setPaused(true); ui.screen('pause'); }
  function unpause() { G.paused = false; audio.setPaused(false); }
  function resume() { if (!G.paused) return; unpause(); ui.screen('none'); }

  const hud = { lives: 3, maxLives: LIVES, score: 0, corn: 0, combo: 0, progress: 0, power: null }, hudPower = { kind: '', left: 0 };
  function drawHud() {
    hud.lives = G.lives; hud.maxLives = Math.max(LIVES, G.lives); hud.score = Math.round(G.score.points); hud.corn = G.score.corn; hud.combo = Math.floor(G.score.combo + 1e-6); hud.progress = progress; hud.power = null;
    if (G.power) { hudPower.kind = G.power.kind; hudPower.left = clamp(G.power.left / POWER_SEC[G.power.kind], 0, 1); hud.power = hudPower; } else if (G.shield > 0) { hudPower.kind = 'stamp'; hudPower.left = G.shield / POWER_SEC.stamp; hud.power = hudPower; }
    ui.hud(hud);
  }
  function endlessWorld() {
    const w = Math.floor(G.score.metres / ENDLESS_WORLD_M) % 3; if (w === G.world || swapping) return; swapping = true; flash = 1.5;
    after(0.25, () => { G.world = w; setWorld(w); swapping = false; audio.music(MUSIC[w]); ui.worldCard(w); });
  }

  const nextThread = () => vary.pick('chats', S.chats).map((l) => l.replace('{c}', G.score.corn));
  /** One small step of the rules. */
  function step(dt) {
    G.t += dt; const r = me(), run = epoch;
    for (let i = timers.length - 1; i >= 0; i--) { timers[i].sec -= dt; if (timers[i].sec <= 0) { const { fn } = timers[i]; timers.splice(i, 1); fn(); if (epoch !== run) return; } }
    if (['title', 'start', 'win', 'over', 'phone'].includes(G.state)) {
      stepRunner(r, dt); G.speed = damp(G.speed, 0, 4, dt); G.dist += G.speed * dt; G.travel += G.speed * dt;
      for (const f of G.foes) f.z = (G.dist - f.at) * f.rush; for (const p of G.picks) p.z = G.dist - p.at; for (const c of corns) if (c.on) c.z = G.dist - c.at; return;
    }
    const live = r.live > 0; events(stepRunner(r, dt), ''); const was = G.dist;
    if (G.state === 'run') { G.rt += dt * (r.fly ? ROCKET : choco() ? CHOCO.boost : 1); G.dist = G.lvl.pace.d(G.rt); G.speed = (G.dist - was) / dt; tutorial -= dt; } else { G.speed = damp(G.speed, 14 + G.world * 1.5, 3, dt); G.dist += G.speed * dt; }
    const d = G.dist - was; G.travel += d; G.score.points += d; G.score.metres += d;
    if (blink > 0 && (blink -= dt) <= 0) hero.setBlink(false);
    if (G.shield > 0 && (G.shield -= dt) <= 0) { hero.setShield(false); audio.sfx('powerEnd'); }
    if (G.power && (G.power.left -= dt) <= 0) endPower();
    if (G.state === 'run') spawn(); if (r.live > 0 || live) lash(); if (choco()) autoLash(dt);
    trackFoes(r); if (G.state === 'over') return; trackGoods(r, dt); sneezes(r); G.fight?.step(dt, r, safe); if (epoch !== run || G.state !== 'run') return;
    progress = G.endless ? (G.score.metres % ENDLESS_WORLD_M) / ENDLESS_WORLD_M : clamp(G.rt / G.lvl.sec, 0, 1);
    if (G.endless) endlessWorld(); else if (G.rt > G.lvl.sec && !r.fly) { startBoss(); return; }
    if (G.card || r.fly || choco()) return; const slowed = slowLeft > 0 || G.t < jokeTill, f = slowed ? null : newcomer(G.foes, G.t - lastCard < CARD_GAP ? save.met : old(), G.speed); if (f) { openCard(f); return; }
    const line = stepChats(G.chats, dt, !slowed && calm(G.lvl.items, G.rt, G.lvl.sec, old()), nextThread); if (line) { ui.chat([line]); audio.sfx('chat'); }
  }

  /** One picture's worth of time; real = seconds on the clock. */
  function update(real) {
    dress(); keepSaid(real); if (G.paused) { drawHud(); return; }
    if (slowLeft > 0 && (slowLeft -= real) <= 0) slow = 1;
    const read = !!G.card; let dt = real * tempo() * runCard(real); if (stop > 0) { stop -= real; dt = 0; }
    const from = G.travel; for (let left = dt; left > 1e-6; left -= SUB) step(Math.min(SUB, left));
    const moved = G.travel - from, r = me(), show = G.state === 'title' || G.state === 'start' || G.state === 'win' || G.state === 'over' || G.state === 'phone', soft = read ? real : dt || real * 0.25;
    const s = G.state === 'title' || G.state === 'start' || G.state === 'phone' ? 'idle' : G.state === 'win' ? 'dance' : G.state === 'over' ? 'sad' : r.fly ? 'fly' : r.roll > 0 ? 'roll' : r.air ? 'jump' : G.state === 'boss' ? 'boss' : 'run'; if (s !== heroState) { heroState = s; hero.set(s); if (faceLeft > 0) hero.face(faceNow); }
    turn = damp(turn, 0, 1.6, real); const sway = editor.on || start.on ? turn + 0.12 * Math.sin(G.t * 0.7) : 0; // in the editor she shows herself from both sides
    yaw = damp(yaw, show ? (G.state === 'over' ? Math.PI * 0.86 : Math.PI - 0.12 + sway) : 0, 7, soft); hero.group.rotation.y = yaw; hero.group.position.set(r.x, r.y, 0); hero.update(dt, G.t, { speed: G.speed });
    if (ribbon > 0 && (ribbon -= dt) <= 0) fx.trail(hero.whipTip, false);
    if (faceLeft > 0 && (faceLeft -= dt) <= 0) hero.face(G.state === 'title' || G.state === 'start' ? 'smile' : G.state === 'win' ? 'laugh' : choco() ? 'laugh' : 'focus'); if (doughLeft > 0) { doughLeft -= dt; hero.setDough(clamp(doughLeft / 4, 0, 1)); }
    for (const f of G.foes) { f.foe.group.position.set(f.x0 + (f.foe.offX || 0), f.foe.offY || 0, f.z); f.foe.update(dt, G.t, { z: f.z, heroX: r.x }); detail(f); if (f.z > LEAVE) stepAside(f.foe.group, f.x < r.x ? -1 : 1, f.z); }
    for (const p of G.picks) { p.pick.group.position.set(p.x, 0, p.z); p.pick.update(dt, G.t); if (p.z > LEAVE && !p.taken) stepAside(p.pick.group, p.x < r.x ? -1 : 1, p.z); }
    const sink = G.card ? cardDepth(G.card.t, G.card.out) * 3.5 : 0; // the corn dives under the road while a new foe is shown, so it never hides his face
    for (let i = 0; i < CORN_MAX; i++) { const c = corns[i]; if (c.on) corn.set(i, c.x, c.y - sink, c.z); } corn.commit(G.t); G.fight?.look(dt, G.t);
    worlds.update(dt, G.t, G.travel - origin, G.speed); worlds.pulse(audio.beat || 0); if (G.fight && worlds.lamps) for (const l of worlds.lamps) l.intensity *= BOSS_LAMP; // the hopping lamps wash out a big pale boss
    fx.speedLines(r.fly || choco() ? 1 : clamp((G.speed - 15) / 9, 0, 0.6)); fx.update(real, { scroll: moved }); rig.update(soft, { x: r.x, y: r.y, roll: r.roll > 0, speed: G.speed, fly: r.fly });
    const want = choco() ? 1 : G.state === 'boss' ? 0.7 + 0.3 * (G.fight?.rate ?? 0) : show ? 0.3 : 0.35 + 0.45 * clamp((G.speed - 12) / 9, 0, 1) + Math.min(0.2, G.score.combo / 100); if (Math.abs(want - intensity) > 0.04) { intensity = want; audio.intensity(want); }
    aberr = Math.max(0, aberr - real * 2.2); flash = Math.max(0, flash - real * 2.6); flour = Math.max(0, flour - real); fin.uAberr.value = aberr * 1.6 + (r.fly ? 0.35 : 0); fin.uFlash.value.w = Math.min(1, flash); fin.uFlour.value = Math.min(1, flour * 1.6) * 0.62;
    if (!show) drawHud();
  }

  // --- menus
  const click = (fn) => () => { audio.sfx('click'); unpause(); fn(); }, swing = () => ({ swing: rig.mode === 'title' });
  ui.on('play', click(() => { ui.screen('intro'); }));
  ui.on('phoneDone', click(() => { const go = phoneNext; phoneNext = null; go?.(); }));
  for (const e of ['next', 'skip']) ui.on(e, click(() => { save.seen = true; store(); shown.clear(); begin(0, 'start', swing()); }));
  ui.on('continue', click(() => begin(save.world ?? 0, save.boss ? 'boss' : 'start', { points: save.score ?? 0, ...swing() })));
  ui.on('endless', click(() => { shown.clear(); begin('endless', 'start', swing()); }));
  ui.on('again', () => { const here = G.paused; click(() => { if (G.endless) begin('endless'); else if (here) begin(G.world, 'start', { points: startScore }); else { shown.clear(); begin(0); } })(); }); // from the pause: this world again

  // --- the character. A slider can send many changes between two pictures: the hero is rebuilt once a picture at most
  function dress() { if (!newLook) return; newLook = false; hero.setBody?.(who.g); hero.setLook?.(who.look); hero.setOutfit?.(who.outfit); }
  function showPlayer(p, what = '', fromUi = false) {
    who = p; newLook = true; setPlayer(p); document.title = S.title; if (!fromUi) ui.setPlayer?.(p);
    if (what === 'outfit') { audio.sfx('boing'); hero.act('cheer'); face('laugh', 1); turn = 0.55; }
    if (what === 'pick') { face('laugh', 0.7); turn = turn > 0 ? -0.22 : 0.22; }
    if (what === 'photo') { audio.sfx('power'); face('laugh', 1.4); hero.act('cheer'); turn = 0.3; for (const y of [1.15, 1.5]) fx.burst('sparkle', at(y), { n: 14, scale: 0.6 }); }
  }
  const keep = (p) => { save.player = { ...p, made: true }; store(); };
  /** She made a character of her own: a link in the address must not bring the other one back at the next visit. */
  const forgetLink = () => { try { if (playerFromLink(location.hash)) history.replaceState(null, '', location.href.split('#')[0]); } catch { /* a page without an address of its own */ } };
  const editor = createEditor({ show: showPlayer, analyse: (file, look) => analyse(file, look), photoState: (name, data) => ui.photoState?.(name, data), keep: (p) => { if (start.on) start.edited(p); else { keep(p); forgetLink(); audio.sfx('life'); } }, close: () => { if (start.on) start.edited(null); else if (G.state !== 'start') title(); } });
  function openEditor(tab = 'face', player = who) { editor.open(player); rig.frame(tab === 'clothes' ? 0 : 1); rig.go('editor', 0.9); face('smile', 0); ui.screen('editor', { player, photo: photoOn(), tab, start: start.on, gift: !!gift }); }
  // --- the first visit. The state is 'start' until the character is made
  const start = createStart({
    rand, edit: (p, tab) => openEditor(tab, p), choices: (list) => ui.startChoices?.(list),
    screen: (step, d) => { G.state = 'start'; rig.frame(0); rig.go('editor', 0.9); if (step === 1) ui.setPlayer?.(null); ui.screen('start', { step, ...d, photo: photoOn(), gift: !!gift }); },
    show: (p, nobody) => { if (!nobody) { showPlayer(p, 'pick'); return; } who = p; newLook = true; setPlayer(DEFAULT); ui.setPlayer?.(null); }, // in step 1 somebody stands there, but it is not the player yet
    finish: (p) => {
      showPlayer(p); quiet('start'); audio.sfx('life'); if (gift) { rig.frame(0); rig.go('editor', 0.9); ui.screen('gift', { player: p, url: linkFor(p, location.href) }); party(); return; }
      keep(p); forgetLink(); made = true; ui.screen('none'); rig.go('title', 1); cheer(); after(CHEER, title);
    },
    leave: (p) => { if (gift) giftClose(); else { showPlayer(p); title(); } },
  });
  function cheer() { hero.act('cheer'); face('laugh', 1.6); for (const y of [0.9, 1.5]) fx.burst('sparkle', at(y), { n: 18, scale: 0.8 }); }
  function party() { cheer(); after(PARTY, party); }
  // --- a link for somebody: the same steps for another character, and nothing of the maker changes. gift: {mine}, who the maker plays with, or null before the first character
  function giftOpen() { if (gift || editor.on || !(G.state === 'title' || start.step === 1)) return; gift = { mine: !made ? null : start.on ? start.old : who }; start.open(null, true); }
  function giftClose() { if (!gift) return; const { mine } = gift; gift = null; if (editor.on) editor.abort(); start.close(); if (mine) showPlayer(mine); title(); }
  function giftAgain() { if (gift && !start.on) { quiet('start'); start.open(null, true); } }
  // --- a link from somebody: with no character on this device it becomes hers, otherwise it is for this visit only
  function useLink(p) { if (!savedPlayer(save.player)) keep(p); made = true; showPlayer(p); }
  /** The address changed while the game is open. In a run, in the editor or while making a link it waits for the next title. */
  function link(hash) {
    if (askedPlayer(null, query)) return; const p = playerFromLink(hash); if (!p) return; waiting = p; if (gift || (editor.on && !start.on)) return;
    if (G.state === 'title' || start.on) { if (editor.on) editor.abort(); title(); }
  }
  function newPlayer() { if (!editor.on) return; const before = editor.abort(); if (start.on) start.again(); else start.open(before); }
  for (const [e, f] of [['startName', start.name], ['startRandom', start.random], ['startPick', start.pick], ['startOk', start.ok], ['startBuild', () => start.edit('face')], ['startPhoto', () => { if (photoOn()) start.edit('photo'); }], ['startBack', start.back], ['newPlayer', newPlayer], ['giftOpen', giftOpen], ['giftAgain', giftAgain], ['giftClose', giftClose]]) ui.on(e, (d) => { audio.sfx('click'); f(d); });
  ui.on('openEditor', click(() => { if (G.state === 'title' && !editor.on) openEditor(); })); ui.on('look', editor.change); ui.on('editorDone', editor.done);
  for (const [e, f] of [['editorCancel', editor.cancel], ['dice', editor.dice]]) ui.on(e, () => { audio.sfx('click'); f(); });
  ui.on('photo', editor.photo); ui.on('photoWho', editor.who); ui.on('editorTab', (tab) => { rig.frame(tab === 'clothes' ? 0 : 1); });
  const { player: first, keep: isFirst } = whoPlays(save, query, opts.hash), kept = savedPlayer(save.player); if (kept) save.player = kept; if (isFirst) keep(first);
  let made = !!first || query.get('god') === '1'; showPlayer(first ?? cleanPlayer(DEFAULT)); dress(); // tests that jump into a world without a character play with a stand-in
  ui.on('home', click(title)); ui.on('pause', pause); ui.on('resume', resume);

  /** Makes every actor, draws all of them once in each world, and puts them away, so nothing stutters when it first shows up. */
  async function prewarm(onProgress) {
    worlds.prewarm?.();
    const need = new Map(), many = (i, n) => { const k = keyOf(i), e = need.get(k); if (!e || e.n < n) need.set(k, { i, n }); }; // the most of each foe on the track at one time, over some dealt levels
    for (let w = 0; w < 3; w++) for (let s = 1; s <= 6; s++) { const L = buildWorld(w, rng(s * 77), hard), foes = L.items.filter((i) => i.kind === 'foe').map((i) => ({ i, d: L.pace.d(i.t), k: keyOf(i) })); for (const a of foes) many(a.i, foes.filter((b) => b.k === a.k && b.d >= a.d && b.d - a.d < (a.i.crowd ? CROWD_VIEW : VIEW) + GONE).length); }
    const jobs = []; for (const { i, n } of need.values()) for (let c = 0; c < n; c++) jobs.push(() => ({ foe: takeFoe(i) })); for (const k of ['ricecake', 'popcorn', 'tahini', 'stamp', 'megabean', 'taami']) jobs.push(() => ({ pick: takePick(k) })); for (const id of BOSS_IDS) jobs.push(() => ({ boss: getBoss(id) }));
    const made = [], rest = () => new Promise((q) => setTimeout(q)); let last = performance.now(); for (const job of jobs) { made.push(job()); if (performance.now() - last > 30) { onProgress(0.6 * (made.length / jobs.length)); await rest(); last = performance.now(); } }
    made.forEach((m, n) => { const o = (m.foe ?? m.pick ?? m.boss).group; o.visible = true; o.position.set(((n % 9) - 4) * 1.6, 0, -8 - Math.floor(n / 9) * 5); (m.foe ?? m.pick ?? m.boss).update(0.016, 0, { z: -20, heroX: 0 }); }); arena.showAll(); for (let i = 0; i < 40; i++) corn.set(i, (i % 7) - 3, 1, -6 - i * 0.2); corn.commit(0);
    for (const k of ['crumbs', 'flour', 'sauce', 'corn', 'sparkle', 'ring', 'dough', 'confetti', 'stars', 'bean', 'choco']) fx.burst(k, v.set(0, 1, -5), { n: 3 }); for (const f of ['setMega', 'setShield', 'setMagnet', 'setRocket', 'setChoco']) hero[f]?.(true); hero.setDough(1); hero.update(0.016, 0, { speed: 12 }); fx.speedLines(1); fx.update(0.016, { scroll: 0 });
    const culled = new Set(), noCull = () => scene.traverse((o) => { if (o.frustumCulled) { culled.add(o); o.frustumCulled = false; } });
    for (const [n, w] of [1, 2, 0].entries()) { setWorld(w); worlds.boss(true); worlds.update(0.05, 0.05, 0, 0); noCull(); try { await R.renderer.compileAsync(scene, camera); } catch { /* it compiles when first drawn */ } R.render(0.016); worlds.boss(false); onProgress(0.7 + 0.1 * n); await rest(); }
    for (const o of culled) o.frustumCulled = true;
    for (const m of made) { if (m.foe) dropFoe(m.foe); if (m.pick) dropPick(m.pick); if (m.boss) m.boss.group.visible = false; } arena.hideAll(); for (let i = 0; i < 40; i++) corn.hide(i); corn.commit(0); fx.clear(); fx.speedLines(0); resetHero(); G.prewarmed = G.made; G.made = 0;
  }
  /** Tests: jump to a time in a world. */
  function seek(world, sec) { begin(world, 'start', { card: false }); tutorial = 0; G.rt = sec; G.lvl.more?.(sec + 9); G.dist = G.lvl.pace.d(sec); while (next < G.lvl.items.length && G.lvl.items[next].t < sec + 1.2) next++; while (G.lvl.hints[hintNo]?.t < sec) hintNo++; rig.go('play', 0); }
  Object.defineProperty(G, 'who', { get: () => who }); Object.defineProperty(G, 'gift', { get: () => !!gift });
  return Object.assign(G, { update, act, playing, pause, resume, title, begin, prewarm, seek, hurt, setPower, save, rig, editor, openEditor, first: start, link, bosses, newGame: () => shown.clear(), startBoss: (i) => begin(i, 'boss'), isSafe: safe, showsTitle: () => G.state === 'title' });
}
