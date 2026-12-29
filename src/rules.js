// The rules as plain numbers and functions: her movement, hit tests, score, and the path finder that proves a level is passable.
// No three.js and no DOM here, so the same code runs in the game, in the bot and in the Node tests.

export const LANE = 2.2, laneX = (i) => (i - 1) * LANE; // same as shared/look.js, which needs a browser
export const JUMP_T = 0.62, JUMP_H = 1.95, LANE_T = 0.16, ROLL_T = 0.6, BUFFER = 0.15, WHIP_CD = 0.3, WHIP_LIVE = 0.14, FLY_Y = 2.7;
const G = (8 * JUMP_H) / JUMP_T ** 2, V0 = (4 * JUMP_H) / JUMP_T, FAST_FALL = 26;
export const EV = { LAND: 1, JUMP: 2, ROLL: 4, WHIP: 8, LANE: 16, EDGE: 32 };

// --- her movement. A flat object, so the path finder can copy it cheaply.
export const newRunner = (lane = 1) => ({ lane, x: laneX(lane), x0: laneX(lane), lt: 1, y: 0, vy: 0, air: false, fly: false, roll: 0, rollOnLand: false, cd: 0, live: 0, buf: '', bt: 0 });

/** One key press. Returns EV bits of what started at once; anything not possible yet waits in the buffer. */
export function press(r, act) {
  if (act === 'left' || act === 'right') {
    const to = r.lane + (act === 'left' ? -1 : 1); if (to < 0 || to > 2) return EV.EDGE;
    r.lane = to; r.x0 = r.x; r.lt = 0; return EV.LANE;
  }
  if (act === 'whip') { if (r.cd > 0) { r.buf = act; r.bt = BUFFER; return 0; } r.cd = WHIP_CD; r.live = WHIP_LIVE; return EV.WHIP; }
  if (r.fly) return 0;
  if (act === 'jump') {
    if (r.air) { r.buf = act; r.bt = BUFFER; return 0; }
    r.air = true; r.vy = V0; r.roll = 0; r.rollOnLand = false; return EV.JUMP;
  }
  if (act === 'roll') {
    if (r.air) { r.vy = Math.min(r.vy, -FAST_FALL); r.rollOnLand = true; return 0; }
    r.roll = ROLL_T; return EV.ROLL;
  }
  return 0;
}

export function stepRunner(r, dt) {
  let ev = 0;
  if (r.lt < 1) { r.lt = Math.min(1, r.lt + dt / LANE_T); const e = 1 - (1 - r.lt) ** 2; r.x = r.x0 + (laneX(r.lane) - r.x0) * e; }
  if (r.cd > 0) r.cd -= dt;
  if (r.live > 0) r.live -= dt;
  if (r.fly) { r.y += (FLY_Y - r.y) * (1 - Math.exp(-6 * dt)); r.vy = 0; r.air = true; r.roll = 0; }
  else if (r.air) {
    r.y += r.vy * dt - (G * dt * dt) / 2; r.vy -= G * dt;
    if (r.y <= 0) { r.y = 0; r.vy = 0; r.air = false; ev |= EV.LAND; if (r.rollOnLand) { r.rollOnLand = false; r.roll = ROLL_T; ev |= EV.ROLL; } }
  } else if (r.roll > 0) r.roll -= dt;
  if (r.bt > 0) {
    r.bt -= dt;
    if (r.buf === 'jump' ? !r.air : r.cd <= 0) { const a = r.buf; r.buf = ''; r.bt = 0; ev |= press(r, a); }
  }
  return ev;
}

// --- hit tests. Her box is about 25% smaller than she looks.
export const HERO = { hw: 0.32, hd: 0.2, lo: 0.15, hi: 1.38, rollLo: 0.08, rollHi: 0.62 };
export const heroLo = (r) => r.y + (r.roll > 0 ? HERO.rollLo : HERO.lo), heroHi = (r) => r.y + (r.roll > 0 ? HERO.rollHi : HERO.hi);
export const overX = (r, x, w) => Math.abs(r.x - x) < w / 2 + HERO.hw;
export const overY = (r, y, h) => heroLo(r) < y + h / 2 && heroHi(r) > y - h / 2;
export const touches = (r, x, y, z, b) => Math.abs(z) < b.d / 2 + HERO.hd && overX(r, x, b.w) && overY(r, y + b.y, b.h);
export const WHIP = { near: 0.5, far: -6.5, megaFar: -13 };
/** Can the whip reach a thing at x,z of width w? The mega bean is long and sweeps all lanes. */
export const whipReach = (r, x, z, w, mega = false) => z < WHIP.near && z > (mega ? WHIP.megaFar : WHIP.far) && (mega || Math.abs(r.x - x) < w / 2 + 0.55);

// --- "chocolate rush", the star power-up: for 7 s the beans lash by themselves, in all lanes, at everything that can be whipped.
export const CHOCO = { sec: 7, boost: 1.2, times: 2, every: 0.15, atOnce: 2, near: 0.8, far: -9 };
/** During the rush a foe that can be whipped cannot hurt her. Walls and curtains still can. */
export const harmless = (power, whippable) => power === 'taami' && whippable;
/** Which foes one automatic lash takes: the nearest ones, in any lane. foes: [{z, whip, gone}] */
export const chocoTargets = (foes) => foes.filter((f) => f.whip && !f.gone && f.z < CHOCO.near && f.z > CHOCO.far).sort((a, b) => b.z - a.z).slice(0, CHOCO.atOnce);

// --- speed. Distance as an exact function of running time, so a pattern lands where the level says at any frame rate.
export const pace = (v0, v1, sec) => { const k = (v1 - v0) / sec; return { v: (t) => (t < sec ? v0 + k * t : v1), d: (t) => (t < sec ? v0 * t + (k * t * t) / 2 : v0 * sec + (k * sec * sec) / 2 + v1 * (t - sec)) }; };

// --- what a boss throws on a computer (hard): plain numbers, so a test can prove that every one has a way out. Returns [{lane, at}], at = seconds after the first one.
/** heat: 0 fresh .. 1 almost beaten. Most go at her own lane. one, pair; twice: at her and then where she may flee; stairs: lane after lane; wall: all three, jump. */
export function volleyPlan(own, heat, world, rand) {
  const roll = rand(), aim = rand() < 0.75 ? own : Math.floor(rand() * 3), other = (l) => { const o = Math.floor(rand() * 2); return o >= l ? o + 1 : o; }, wild = heat * 0.5 + world * 0.08;
  if (heat > 0 && roll < 0.05 + wild * 0.2) return [0, 1, 2].map((lane) => ({ lane, at: 0 }));
  if (heat > 0 && roll < 0.12 + wild * 0.45) { const flip = rand() < 0.5; return [0, 1, 2].map((i) => ({ lane: flip ? 2 - i : i, at: i * 0.3 })); }
  if (roll < 0.3 + wild * 0.7) return [{ lane: aim, at: 0 }, { lane: other(aim), at: 0.36 }];
  if (roll < 0.5 + wild) return [{ lane: aim, at: 0 }, { lane: other(aim), at: 0 }];
  return [{ lane: aim, at: 0 }];
}

// --- score
export const COMBO_STEPS = [5, 10, 20, 35, 50], POINTS = { corn: 10, splat: 50, near: 25, bossHit: 500, life: 200, power: 100, dodgeFaker: 75 };
export const COMBO_ADD = { corn: 0.2, splat: 1, near: 1, bossHit: 3, dodgeFaker: 1 };
export const multOf = (combo) => 1 + COMBO_STEPS.filter((c) => combo >= c).length;
export const newScore = (points = 0) => ({ points, combo: 0, best: 0, corn: 0, splats: 0, near: 0, metres: 0 });
/** Adds one event; times: 2 in a chocolate rush. Returns {got, step}: the points won, and the combo step just reached (or 0). */
export function gain(s, what, times = 1) {
  const before = Math.floor(s.combo + 1e-6); s.combo += COMBO_ADD[what] ?? 0; const now = Math.floor(s.combo + 1e-6); s.best = Math.max(s.best, now);
  const got = POINTS[what] * multOf(now) * times; s.points += got;
  if (what === 'corn') s.corn++; else if (what === 'splat') s.splats++; else if (what === 'near') s.near++;
  return { got, step: COMBO_STEPS.find((c) => before < c && now >= c) ?? 0 };
}
export const dropCombo = (s) => { s.combo = 0; };

// --- path finder. hazards: [{id,x,w,h,d,y, z0, v, whip, hp, prize, want}] with z(t) = z0 + v t. Things that need two lashes count as walls. prize: worth whipping. want: worth touching.
const ACTS = ['', 'left', 'right', 'jump', 'roll', 'whip'], COST = { '': 0, left: 1, right: 1, jump: 1.2, roll: 1.2, whip: 0.7 };
const keyOf = (n) => `${n.r.lane}|${Math.round(n.r.x * 5)}|${Math.round(n.r.y * 6)}|${Math.round(n.r.vy / 4)}|${Math.ceil(n.r.roll * 12)}|${Math.ceil(Math.max(0, n.r.cd) * 12)}|${n.r.live > 0 ? 1 : 0}|${n.r.rollOnLand ? 1 : 0}|${n.dead}`;
/** Walks every choice she has, tick by tick. Returns {ok, act, path, t}: ok if some way through has no hit; act = first key of the cheapest way. */
export function findPath(runner, hazards, { horizon = 1.6, tick = 0.1, sub = 3, wide = 400, mega = false } = {}) {
  const hz = hazards.slice().sort((a, b) => b.z0 - a.z0), dt = tick / sub;
  let front = [{ r: { ...runner, buf: '', bt: 0 }, cost: 0, dead: '', from: null, act: '' }], t = 0;
  while (t < horizon - 1e-6) {
    const next = new Map();
    for (const n of front) for (const act of ACTS) {
      const r = { ...n.r };
      if (act === 'jump' && (r.air || r.fly)) continue; if (act === 'roll' && (r.fly || r.roll > 0.3 || (r.air && r.rollOnLand))) continue;
      if (act === 'whip' && r.cd > 0) continue; if ((act === 'left' && !r.lane) || (act === 'right' && r.lane === 2)) continue;
      let { dead, cost } = n; cost += COST[act]; if (act) press(r, act); let alive = true;
      for (let i = 1; i <= sub && alive; i++) {
        stepRunner(r, dt); const at = t + i * dt;
        for (const h of hz) {
          const z = h.z0 + h.v * at; if (z > h.d / 2 + 0.6) continue; if (z < -14) { if (h.v === hz[0].v) break; continue; }
          const tag = h.id + ','; if (dead.includes(',' + tag) || dead.startsWith(tag)) continue;
          if (r.live > 0 && h.whip && (h.hp ?? 1) === 1 && whipReach(r, h.x, z, h.w, mega)) {
            dead += tag;
            if (h.prize) cost -= h.prize; continue;
          }
          if (h.want) { if (touches(r, h.x, 0, z, h)) { cost -= h.want; dead += tag; } continue; }
          if (touches(r, h.x, 0, z, h)) { alive = false; break; }
        }
      }
      if (!alive) continue;
      const m = { r, cost, dead, from: n, act }, k = keyOf(m), old = next.get(k); if (!old || old.cost > cost) next.set(k, m);
    }
    if (!next.size) return { ok: false, t, act: first(front) };
    t += tick; front = [...next.values()]; if (front.length > wide) front = front.sort((a, b) => a.cost - b.cost).slice(0, wide);
    if (t > 2.5) for (const n of front) { n.dead = n.dead.split(',').slice(-7).join(','); }
  }
  let best = front[0]; for (const n of front) if (n.cost + Math.abs(n.r.lane - 1) * 0.3 < best.cost + Math.abs(best.r.lane - 1) * 0.3) best = n;
  const path = []; for (let n = best; n.from; n = n.from) path.unshift(n.act); return { ok: true, t, act: path[0] ?? '', path };
}
function first(front) { let n = front.reduce((a, b) => (a.cost < b.cost ? a : b)); while (n.from?.from) n = n.from; return n.act; }
