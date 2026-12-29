// Levels as pattern tables. No three.js here, so Node can test that every one is passable.
//
// How to read a pattern: rows from near to far, one row = 0.2 s of running, three letters = left, middle, right lane.
//   a number = that many empty rows.   Lower case and signs are good things, capitals are foes:
//   c corn on the ground   a corn on a jump arc   * power-up   + rice cake (life)   ! the chocolate bar (taami)
//   B baguette  L long baguette (LLL)  T toast  P pita  O bagel  K faker  F flour sack
//   R croissant  Z pretzel  I pizza  M beer mug  U burekas wall (2 wide)  Y soy ninja
//   S spaghetti (SSS)  W waiter  A cake (2 wide)
import { laneX, pace } from './rules.js';
export const ROW = 0.2;

// by: how to beat it. rush: comes at her faster than the ground moves. sweep: wanders into the next lane. box: same as in foes.js, for the tests and the stand-ins.
export const KINDS = {
  baguette: { ch: 'B', by: ['jump'], box: { w: 1.9, h: 0.7, d: 0.7, y: 0.35 } },
  toast: { ch: 'T', by: ['dodge', 'whip'], box: { w: 1.5, h: 1.9, d: 0.9, y: 0.95 } },
  pita: { ch: 'P', by: ['roll', 'whip'], box: { w: 1.9, h: 1.2, d: 1.2, y: 1.72 } },
  bagel: { ch: 'O', by: ['dodge', 'whip'], rush: 0.35, box: { w: 1.5, h: 1.75, d: 0.8, y: 0.88 } },
  faker: { ch: 'K', by: ['dodge', 'jump', 'whip'], box: { w: 1.2, h: 1.2, d: 0.6, y: 0.95 } },
  flour: { ch: 'F', by: ['dodge', 'whip'], box: { w: 1.5, h: 1.8, d: 1, y: 0.9 } },
  croissant: { ch: 'R', by: ['dodge', 'whip'], sweep: true, box: { w: 1.7, h: 1.3, d: 0.9, y: 0.7 } },
  pretzel: { ch: 'Z', by: ['jump', 'whip'], box: { w: 1.6, h: 0.8, d: 0.5, y: 0.5 } },
  pizza: { ch: 'I', by: ['roll', 'whip'], box: { w: 1.9, h: 1.15, d: 0.8, y: 1.72 } },
  beer: { ch: 'M', by: ['dodge', 'whip'], sweep: true, box: { w: 1.4, h: 1.75, d: 1, y: 0.95 } },
  burekas: { ch: 'U', by: ['dodge'], wide: true, box: { w: 1.9, h: 2.9, d: 1, y: 1.45 } },
  soy: { ch: 'Y', by: ['dodge', 'whip'], box: { w: 1.25, h: 1.8, d: 0.9, y: 0.9 } },
  spaghetti: { ch: 'S', by: ['roll'], wide: true, box: { w: 2.4, h: 3.4, d: 0.8, y: 2.78 } },
  waiter: { ch: 'W', by: ['dodge'], box: { w: 1.6, h: 2.8, d: 0.9, y: 1.45 } },
  cake: { ch: 'A', by: ['dodge', 'whip'], wide: true, hp: 2, box: { w: 1.5, h: 3.1, d: 1.7, y: 1.55 } },
};
const BY_CH = Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [v.ch, k])); BY_CH.L = 'baguette';
const MERGE = 'LUSA';
export const POWERS = ['stamp', 'tahini', 'megabean', 'popcorn'];

// The first 20 s: one move at a time. A hit here costs nothing.
export const TUTORIAL = [
  { hint: 'lanes', p: '.c. .c. .c. .c. 1 c.. c.. c.. c.. 1 .c. .c. .c. 1 ..c ..c ..c ..c 1 .c. .c.' },
  { hint: 'jump', p: '.c. .c. .a. .B. .a. .c. 5 .c. .a. LLL .a. .c.' },
  { hint: 'whip', p: '.c. .c. .T. 6 .c. TTT' },
  { hint: 'roll', p: '.c. .c. .P. .c. 6 PPP .c. .c.' },
];
// Each new foe comes alone first, in an easy place, then once more in a way that asks for the right answer.
export const INTRO = {
  bagel: 'c.. .O. c.. c.. 5 .c. O.O .c.',
  faker: 'c.. K.c ..c ..c 6 .K. c.. c.. c..',
  flour: 'c.. .F. c.. 6 .c. F.F .c. .c.',
  croissant: '.R. 8 R..',
  pretzel: '.c. .a. .Z. .a. .c. 5 .a. ZZZ .a.',
  pizza: '.c. .c. .I. .c. .c. 5 III .c.',
  beer: '.M. 9 .M.',
  burekas: 'UU. ..c ..c ..c 6 .UU c.. c.. c..',
  soy: 'c.. c.. .Y. c.. c.. 6 .c. Y.Y .c.',
  spaghetti: '.c. .c. SSS .c. .c. 6 .c. SSS .c.',
  waiter: '.c. c.. .W. c.. c.. 5 .c. W.W .c. .c.',
  cake: '..c ..c AA. ..c ..c 6 c.. .AA c..',
};
// Pools by world, from calm (1) to wild (3). A pattern is only used once all its foes have been introduced.
export const POOL = [
  [
    [1, '..c B.. .c. .c. 4 .a. LLL .a. 4 .c. ..T'],
    [1, 'T.T .c. .c. .c. 5 PP. ..c ..c'],
    [1, 'c.. .O. c.. c.. 5 .c. O.. .c. .c. 5 ..O'],
    [2, 'TT. ..c ..c .c. 4 .a. LLL .a. .c. 5 PPP .c.'],
    [2, '.c. F.. .c. .a. BBB .a. ..c 5 .FO c.. c..'],
    [2, 'K.. .c. .c. 5 .KO c.. c.. 5 TKT'],
    [3, 'OOO .c. 5 .a. LLL .a. 5 PPP .c. 4 T.T .c.'],
    [3, 'TP. ..c ..c 4 .BT c.. c.. 4 F.F .c. .c. 4 .a. LLL .a.'],
    [3, 'c.. a.. B.F a.. c.. 5 PTP .c. 5 K.K .c. .c.'],
  ],
  [
    [1, '.c. III .c. .c. 5 .a. LLL .a. 5 UU. ..c ..c'],
    [1, '.c. .a. ZZZ .a. .c. 5 T.T .c. .c.'],
    [2, 'UU. ..c ..c .c. 4 III .c. 5 .a. ZZZ .a.'],
    [2, '.R. 7 .UU c.. c.. 5 P.P .c.'],
    [2, '.M. 7 Y.Y .c. .c. 5 .a. LLL .a.'],
    [3, 'UU. ..c ..c 5 .UU c.. c.. 5 UU. ..c ..c'],
    [3, '.a. ZZZ .a. 5 III .c. 5 .a. ZZZ .a. 5 TTT'],
    [3, 'Y.F .c. 5 PB. ..c 5 R.. 7 IZI'],
  ],
  [
    [1, '.c. SSS .c. .c. 5 .a. LLL .a. 5 c.. .W. c..'],
    [1, 'W.W .c. .c. 5 III .c. .c.'],
    [2, 'AA. ..c ..c 5 SSS .c. 5 .a. ZZZ .a.'],
    [2, 'WW. ..c ..c 5 .WW c.. c.. 5 SSS .c.'],
    [3, 'SSS .c. 4 .a. LLL .a. 5 SSS .c. 4 .a. ZZZ .a.'],
    [3, '.AA c.. c.. 5 AA. ..c ..c 5 W.W .c. 5 III'],
    [3, 'M.. 6 Y.Y .c. 5 UU. ..c ..c 6 .WW c.. 5 SSS'],
  ],
];
export const REST = [
  'c.. c.. c.. .c. .c. ..c ..c ..c .c. .c. 1 .*.',
  '.c. .c. ..c ..c ..c .c. .c. c.. c.. c.. 1 *..',
  '..c ..c .c. .c. c.. c.. c.. .c. .c. ..c 1 ..*',
];
// The chocolate bar and, right behind it, a crowd that can all be whipped: she mows through it. Still passable for whoever misses the bar.
// Two for each world: one for the middle and one just before the boss.
export const RUSH = [
  ['.c. .!. .c. .c. 3 TTT 2 P.P 2 TOT 2 PPP 2 T.T 2 OPO 2 TTT 2 PTP 2 O.O 2 TTT 2 PPP',
    '.c. .!. .c. .c. 3 FTF 2 PPP 2 T.T 2 FOF 2 TTT 2 P.F 2 FFF 2 TPT 2 O.O 2 FTF 2 TTT'],
  ['.c. .!. .c. .c. 3 ZZZ 2 TIT 2 F.F 2 III 2 ZTZ 2 TTT 2 I.I 3 UU. ..c 4 FZF 2 TIT 2 ZZZ',
    '.c. .!. .c. .c. 3 YTY 2 III 2 Y.Y 2 ZZZ 2 TYT 2 FIF 3 .UU c.. 4 YYY 2 IZI 2 T.T 2 YFY'],
  ['.c. .!. .c. .c. 3 YIY 2 ZZZ 2 F.F 2 TTT 2 IYI 3 W.. .c. 4 ZTZ 2 III 2 Y.Y 2 TFT 2 ZZZ',
    '.c. .!. .c. .c. 3 IFI 2 YYY 2 AA. 3 TZT 2 III 3 ..W .c. 4 .AA 3 YTY 2 ZIZ 2 F.F 2 TTT'],
];
// What happens in each world, in order. Numbers pick from the pool by how wild it is; '*' is a breather with a power-up, '+' one with a rice cake.
// '!' is a place for the chocolate rush. One of the two places in a world gets it, the other one gets a breather and a pattern.
// New kinds stand at least 8 s apart (after the first lesson), because each one stops the game for a joke.
export const SCRIPT = [
  ['tutorial', '*', 'bagel', 1, '!', 'faker', '+', 'flour', 2, '!'],
  ['croissant', 1, 'pretzel', '*', 'pizza', 1, 'burekas', '!', 'beer', '+', 'soy', '!'],
  ['spaghetti', '*', 'waiter', 2, 'cake', 2, '!', '+', 3, '!'],
];
const CARD_AIR = 8.6; // seconds from one new kind to the next
export const PACE = [[12, 14.5], [14, 17.5], [17, 21]], WORLD_SEC = 70, TUTORIAL_SEC = 20;
/** Empty rows between patterns: less air as it gets wilder, never less than 1 s. */
const AIR = [7, 6, 5];
/** On a computer (hard): faster, and from `from` seconds on less air and now and then a second foe in the row. more: the chance of that, growing towards the end of the world. fill: the chance that a long empty stretch gets a pair of foes she knows. */
export const HARD = { pace: 1.1, from: [15, 0, 0], more: [0.25, 0.5, 0.6], air: 1, fill: [0.4, 0.8, 0.95] };
const doubles = (k) => !k.wide && !k.sweep && !k.rush;
/** A harder pattern: a row with one lone foe may get a second one like it, and long pauses are a row shorter. One lane stays free. */
function harden(items, more, rand) {
  const rows = new Map(); for (const i of items) if (i.kind === 'foe') rows.set(i.row, [...(rows.get(i.row) ?? []), i]);
  for (const [row, foes] of rows) {
    const f = foes[0]; if (foes.length > 1 || f.lanes > 1 || !doubles(KINDS[f.type]) || rand() >= more) continue;
    const free = [0, 1, 2].filter((l) => l !== f.lane), lane = free[Math.floor(rand() * 2)]; items.push({ ...f, lane, x: laneX(lane) }); items = items.filter((i) => i.kind !== 'corn' || i.row !== row || i.lane !== lane);
  }
  return items;
}

const FILL_AIR = 1.1; // seconds free before and after such a pair
/** A pair of known foes in each long stretch without any. The free lane is where a gift lies, if one is near. */
function fillGaps(items, seen, from, chance, rand) {
  const foes = items.filter((i) => i.kind === 'foe').sort((a, b) => a.t - b.t), out = [];
  for (let n = 1; n < foes.length; n++) {
    const a = foes[n - 1], b = foes[n], many = Math.floor((b.t - a.t) / FILL_AIR) - 1; if (many < 1 || a.crowd || KINDS[a.type].rush || KINDS[b.type].rush) continue;
    for (let j = 1; j <= many; j++) {
      const t = a.t + ((b.t - a.t) * j) / (many + 1); if (t < from || rand() >= chance) continue;
      const know = Object.keys(KINDS).filter((k) => doubles(KINDS[k]) && (seen.has(k) || foes.some((f) => f.type === k && f.t < a.t + 0.01))), type = know[Math.floor(rand() * know.length)];
      const gift = items.find((i) => (i.kind === 'power' || i.kind === 'life') && Math.abs(i.t - t) < 1.2), free = gift?.lane ?? Math.floor(rand() * 3);
      for (const lane of [0, 1, 2]) if (lane !== free) { out.push({ row: 0, kind: 'foe', type, lane, lanes: 1, long: false, x: laneX(lane), y: 0, t }); items = items.filter((i) => i.kind !== 'corn' || i.lane !== lane || Math.abs(i.t - t) > 0.25); }
    }
  }
  return [...items, ...out];
}

/** Pattern text -> [{row, kind:'foe'|'corn'|'power'|'life', type, lane, lanes, x, y}] and its length in rows. */
export function parse(text, mirror = false) {
  const items = []; let row = 0;
  for (const word of text.trim().split(/\s+/)) {
    if (/^\d+$/.test(word)) { row += +word; continue; }
    if (word.length !== 3) throw new Error('bad row ' + word + ' in ' + text);
    const s = mirror ? [...word].reverse().join('') : word;
    for (let i = 0; i < 3; i++) {
      const ch = s[i]; if (ch === '.') continue;
      if (ch === 'c' || ch === 'a') { items.push({ row, kind: 'corn', lane: i, x: laneX(i), y: ch === 'c' ? 0.75 : 1.9 }); continue; }
      if ('*+!'.includes(ch)) { items.push({ row, kind: ch === '+' ? 'life' : 'power', ...(ch === '!' && { type: 'taami' }), lane: i, x: laneX(i), y: 0 }); continue; }
      const type = BY_CH[ch]; if (!type) throw new Error('unknown letter ' + ch);
      let lanes = 1; if (MERGE.includes(ch)) while (s[i + lanes] === ch) lanes++;
      const lane = i + (lanes - 1) / 2; items.push({ row, kind: 'foe', type, lane, lanes, long: ch === 'L', x: laneX(lane), y: 0 }); i += lanes - 1;
    }
    row++;
  }
  return { items, rows: row };
}
export const kindsOf = (text) => [...new Set(parse(text).items.filter((i) => i.kind === 'foe').map((i) => i.type))];

/** The kinds that are introduced in a world. */
export const kindsAt = (w) => [...(w ? [] : ['baguette', 'toast', 'pita']), ...SCRIPT[w].filter((s) => INTRO[s])];

const kindsBefore = (w) => SCRIPT.slice(0, w).flatMap((_, i) => kindsAt(i));

/** Seeded random, so a run can be repeated. */
export const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

/** Draws without repeating until the bag is empty. */
const bagOf = (rand) => { const bags = new Map(); return (list, key) => { let b = bags.get(key); if (!b?.length) { b = list.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } bags.set(key, b); } return b.pop(); }; };

function track(rand) {
  const items = [], hints = [], draw = bagOf(rand); let t = 0; // hints wait in their own line: in one line a hint would hold back the foes behind it
  return { items, hints, draw, get t() { return t; }, skip(rows) { t += rows * ROW; },
    /** more: see HARD; undefined: the pattern as it is written. */
    add(text, { hint, crowd = false, mirror = rand() < 0.5, more } = {}) {
      let { items: got, rows } = parse(more === undefined ? text : text.replace(/\b[5-9]\b/g, (n) => n - HARD.air), mirror); if (more !== undefined) got = harden(got, more, rand); const foe = got.find((i) => i.kind === 'foe');
      if (hint) hints.push({ t: Math.max(0.3, t + (foe && hint !== 'lanes' ? foe.row * ROW - 2.3 : 0)), kind: 'hint', type: hint });
      for (const i of got) items.push({ ...i, t: t + i.row * ROW, ...(i.kind === 'power' && !i.type && { type: draw(POWERS, 'power') }), ...(crowd && { crowd }) });
      t += rows * ROW;
    } };
}
const known = (list, seen) => list.filter(([, p]) => kindsOf(p).every((k) => seen.has(k)));

/** World 0..2 -> {items sorted by t, hints, sec, pace}. A foe at time t reaches her exactly t seconds into the run. */
export function buildWorld(w, rand = Math.random, hard = false) {
  const T = track(rand), seen = new Set(['baguette', 'toast', 'pita', ...kindsBefore(w)]);
  T.skip(w ? 19 : 9); let rushes = 0, introAt = -99; const sweet = rand() < 0.5 ? 0 : 1, late = () => hard && T.t >= HARD.from[w], more = () => (late() ? HARD.more[w] * (0.4 + T.t / WORLD_SEC) : undefined), air = (n) => AIR[n] - (late() ? HARD.air : 0);
  const pool = w < 2 ? POOL[w] : POOL.flatMap((p, i) => p.filter(([tier]) => i === 2 || tier === 3));
  const step = (s) => {
    if (s === 'tutorial') { for (const l of TUTORIAL) { T.add(l.p, { hint: l.hint }); T.skip(6); } return; }
    if (s === '!' && rushes++ !== sweet) { step(hard ? '+' : '*'); step(1); return; } // more foes, so one more rice cake
    if (s === '!') { T.add(RUSH[w][sweet], { crowd: true }); T.skip(air(0)); return; }
    if (s === '*') { T.add(T.draw(REST, 'rest')); T.skip(9); return; }
    if (s === '+') { T.add(T.draw(REST, 'rest').replace('*', '+')); T.skip(9); return; }
    if (INTRO[s]) { while (T.t - introAt < CARD_AIR) T.skip(1); introAt = T.t; T.add(INTRO[s], { hint: s }); seen.add(s); T.skip(AIR[0]); return; }
    let fit = known(pool.filter(([tier]) => tier === s), seen); if (!fit.length) fit = known(POOL.flat().filter(([tier]) => tier === s), seen); // early in a world few of its own fit
    T.add(T.draw(fit, 'p' + s + '-' + fit.length)[1], { more: more() }); T.skip(air(s - 1));
  };
  const last = SCRIPT[w].length - 1; SCRIPT[w].forEach((s, i) => { if (i === last) while (T.t < WORLD_SEC - 14) step(3); step(s); });
  const before = new Set(kindsBefore(w)), items = hard ? fillGaps(T.items, before, Math.max(HARD.from[w], 8), HARD.fill[w], rand) : T.items; items.sort((a, b) => a.t - b.t);
  return { items, hints: T.hints, sec: T.t + 0.8, pace: pace(...PACE[w].map((v) => v * (hard ? HARD.pace : 1)), WORLD_SEC) };
}

export const ENDLESS_WORLD_M = 700, ENDLESS_PACE = [13, 22, 200];
/** Endless: more(untilT) adds patterns; wilder with time, with a breather and a power-up about each 20 s, and chocolate at every eighth. */
export function buildEndless(rand = Math.random, hard = false) {
  const T = track(rand); T.skip(12); let rest = T.t + 14, cakes = 0, breaks = 0;
  const lvl = { items: T.items, hints: T.hints, sec: Infinity, pace: pace(...ENDLESS_PACE.map((v) => v * (hard ? HARD.pace : 1))),
    more(until) {
      while (T.t < until) {
        if (T.t > rest && ++breaks % 8 === 0) { T.add(T.draw(RUSH.flat(), 'rush'), { crowd: true }); T.skip(AIR[0]); rest = T.t + 10; continue; }
        if (T.t > rest) { T.add(T.draw(REST, 'rest').replace('*', ++cakes % 3 === 0 ? '+' : '*')); T.skip(5); rest = T.t + 17; continue; }
        const wild = Math.min(1, T.t / 90), roll = rand(), tier = roll < 0.15 + wild * 0.45 ? 3 : roll < 0.6 + wild * 0.3 ? 2 : 1;
        T.add(T.draw(POOL.flat().filter(([n]) => n === tier), 'e' + tier)[1], { more: hard ? wild * HARD.more[2] : undefined }); T.skip(AIR[tier - 1] - (hard ? HARD.air : 0));
      }
    } };
  lvl.more(20); return lvl;
}
