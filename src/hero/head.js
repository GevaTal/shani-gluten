// The head: its surface, 9 hair styles, 4 hats, glasses, earrings, beard volume. All built for the head of MODEL; look.js warps the result.
import * as THREE from 'three';
import { mergeGeometries } from '../../vendor/jsm/utils/BufferGeometryUtils.js';
import { PAL, clamp, lerp } from '../shared/look.js';
import { sin, cos, exp, abs, max, min, PI, TAU, hypot, sign, V, sstep, col, HC, grid, blob, tube, skin, atRes, res, sidesAt, loft } from './geo.js';

const S0 = { noseL: .122, noseH: .048, noseW: 1, beard: 'none', male: 0 };
/** Head surface for a direction (unit vector), relative to the head centre. */
export function headP(dx, dy, dz, p, S = S0) {
  let x = dx * .199, y = dy * (dy < 0 ? .284 : .262), z = dz * .222; const lo = max(0, -dy), f = sstep(.08, .5, dz), ax = abs(x);
  x *= 1 - .19 * lo ** 2.1; if (dz < 0) { z *= 1 + .07 * max(0, dy); y += lo * .05 * -dz; } else z *= .96 - .06 * lo ** 3;
  if (f > 0) {
    const g = (cx, cy, sx, sy) => exp(-(((ax - cx) / sx) ** 2) - ((y - cy) / sy) ** 2) * f;
    const ch = g(.108, -.088, .055, .055) * (1 - .55 * S.male); x += sign(dx) * .010 * ch; z += .017 * ch; // full soft cheeks
    z += .027 * g(0, -.242, .06, .04) - .010 * g(.080, -.012, .045, .030) + .008 * g(.075, .045, .07, .025) + .010 * g(0, -.170, .075, .035);
    // nose: a straight bridge that grows from between the brows to a round tip
    const e = S.noseL - .122, t = clamp((.028 - y) / S.noseL, 0, 1), sx = lerp(.0145, .029, t * t) * S.noseW, h = (.006 * sstep(.05, .02, y) + S.noseH * t ** 1.15) * sstep(-.133 - e, -.110 - e, y);
    z += (h * exp(-((ax / sx) ** 2)) + .019 * exp(-(((ax - .031 * S.noseW) / (.0135 * (.5 + .5 * S.noseW))) ** 2) - ((y + .108 + e) / .0145) ** 2)) * f;
  }
  if (S.male) { x += sign(dx) * .017 * exp(-(((y + .175) / .055) ** 2)) * sstep(-.5, .1, dz); y -= .012 * exp(-((ax / .085) ** 4)) * lo ** 5; if (f > 0) z += (.010 * exp(-((ax / .12) ** 4) - ((y - .040) / .020) ** 2) + .012 * exp(-((ax / .055) ** 2) - ((y + .232) / .035) ** 2)) * f; } // brow bone, jaw and chin
  return p.set(x, y, z);
}
export const FACE = .3; // the face canvas covers +-FACE around the head centre
/** upper edge of a beard on the cheek, for |x| */
export const beardLine = (ax) => { const P = [[0, -.137], [.05, -.137], [.09, -.120], [.125, -.108], [.165, -.080], [.2, -.015], [.225, .05], [.3, .2]]; let i = 0; while (i < P.length - 2 && P[i + 1][0] < ax) i++; const t = clamp((ax - P[i][0]) / (P[i + 1][0] - P[i][0]), 0, 1); return lerp(P[i][1], P[i + 1][1], t); };
const BEARD = { goatee: .016, short: .015, full: .036, moustache: .009 };
function beardOn(p, S) { // hair has volume
  const T = BEARD[S.beard]; if (!T) return p; const ax = abs(p.x), y = p.y, z = p.z, mouth = 1 - .8 * exp(-((ax / (.09 * S.mouth)) ** 2) - ((y + .178) / .030) ** 2); let m;
  if (S.beard === 'moustache') m = exp(-((ax / .075) ** 4) - ((y + .146) / .014) ** 2) * sstep(0, .1, z);
  else { m = sstep(beardLine(ax) + .012, beardLine(ax) - .045, y) * sstep(-.055, .03, z) * mouth; if (S.beard === 'goatee') m *= sstep(.13, .085, ax) * sstep(0, .08, z); }
  const L = hypot(p.x, y * .3, z) || 1, chin = sstep(-.16, -.28, y) * sstep(-.03, .08, z); p.x += p.x / L * T * m; p.z += z / L * T * m * (1 + .35 * chin); p.y -= T * (S.beard === 'full' ? 1.35 : .7) * chin * m; return p;
}
const jawW = (S) => (!BEARD[S.beard] || S.beard === 'moustache' ? 'head' : (p) => { const w = .9 * sstep(HC.y - .19, HC.y - .27, p.y) * sstep(HC.z, HC.z + .1, p.z); return w > 0 ? ['head', 1 - w, 'jaw', w] : ['head', 1]; });
const EAR_UV = [.955, .955], q0 = V();
/** face and ears, one canvas. The canvas has a spare corner for the ear. */
export function buildHead(S) {
  const at = (u, v, p) => { const s = 2 * u - 1, a = PI * (.36 * s + .64 * s * s * s), b = PI * (v + .08 * (sin(TAU * (v - .07)) + sin(TAU * .07))); return headP(sin(b) * sin(a), cos(b), sin(b) * cos(a), p, S); };
  const parts = [skin(grid(62, 44, (u, v, p) => beardOn(at(u, v, p), S).add(HC), { uv: (u, v) => { const p = at(u, v, q0); return [.5 + lerp(p.x, sign(p.x) * .285, sstep(.02, -.05, p.z)) / FACE / 2, .5 + p.y / FACE / 2]; } }), jawW(S))];
  for (const s of [-1, 1]) parts.push(skin(blob(V(s * .207, 1.38, -.008), V(.018, .05, .035), 14, 10, (p) => { const o = hypot((p.y - 1.38) / .032, (p.z + .004) / .02); if (s * p.x > .207) p.x -= s * .012 * exp(-o * o * 1.6); if (p.y < 1.36) p.z += .25 * (1.36 - p.y); }), 'head'));
  for (const g of parts.slice(1)) { const P = g.attributes.position, t = g.attributes.uv; for (let i = 0; i < P.count; i++) t.setXY(i, EAR_UV[0] + (P.getZ(i) + .006) * .5, EAR_UV[1] + (P.getY(i) - 1.38) * .5); }
  return mergeGeometries(parts);
}
export const EAR_AT = [EAR_UV[0] * 1024, (1 - EAR_UV[1]) * 1024, 512]; // canvas x, y, pixels in a unit

// ------------------------------------------------------------------ hair is combed towards a pole
export const PART = .13; // the parting: a little to the left
const PX = V(1, 0, 0), frames = {};
export const POLES = { bun: [0, .84, -.54], low: [0, .04, -1], pony: [0, .42, -.91], crown: [0, .95, -.3], crop: [0, .95, -.3], crownM: [0, .95, -.3], cropM: [0, .95, -.3], bunM: [0, .84, -.54], lowM: [0, .04, -1], ponyM: [0, .42, -.91] };
export function frame(name) {
  if (frames[name]) return frames[name]; const POLE = V(...POLES[name]).normalize(), PY = V().crossVectors(PX, POLE).normalize();
  const male = name.endsWith('M'), back = name.startsWith('crop') ? [[69, -9], [74, -10], [80, 1], [87, 8], [97, 9], [106, -3], [114, -22], [126, -38], [145, -48], [180, -51]] : [[69, -9], [74, -10], [80, 1], [87, 8], [97, 9], [106, -3], [112, -24], [124, -44], [148, -60], [180, -68]];
  const side = (pts) => { const tab = [], P = [...pts, ...back].map(([az, el]) => { az *= PI / 180; el *= PI / 180; const d = V(cos(el) * sin(az), sin(el), cos(el) * cos(az)); return [Math.atan2(d.dot(PX), d.dot(PY)), Math.acos(clamp(d.dot(POLE), -1, 1))]; }).sort((a, b) => a[0] - b[0]);
    for (let i = 0; i <= 120; i++) { const a = PI * i / 120; let k = 0; while (k < P.length - 2 && P[k + 1][0] < a) k++; const m = clamp((a - P[k][0]) / (P[k + 1][0] - P[k][0] || 1), 0, 1); tab.push(lerp(P[k][1], P[k + 1][1], m)); } return tab.map((v, i) => (tab[max(0, i - 1)] + 2 * v + tab[min(120, i + 1)]) / 4); };
  const tl = male ? side([[0, 38], [16, 38.5], [30, 37], [42, 31], [50, 20], [56, 6], [62, -9]]) : side([[0, 36.5], [9, 38], [20, 35], [34, 28], [46, 18], [56, 7], [64, -4]]), tr = male ? side([[0, 38], [16, 38.5], [30, 37], [42, 31], [50, 20], [56, 6], [62, -9]]) : side([[0, 36.5], [12, 34], [26, 30], [38, 23], [49, 14], [57, 5], [64, -4]]);
  const line = (a) => { a = ((a + PI) % TAU + TAU) % TAU - PI; const tab = a > 0 ? tl : tr; a = abs(a) / PI * 120; const i = min(119, Math.floor(a)); return lerp(tab[i], tab[i + 1], a - i); };
  return (frames[name] = { POLE, line, dir: (a, th, d) => d.copy(POLE).multiplyScalar(cos(th)).addScaledVector(PX, sin(th) * sin(a)).addScaledVector(PY, sin(th) * cos(a)) });
}
/** which way the hair is combed */
export const combOf = (hair, hat, male) => (male ? (hair === 'curly' ? 'crop' : combOf(hair, hat)) + 'M' : hair === 'bun' ? (hat === 'none' ? 'bun' : 'low') : hair === 'ponytail' ? 'pony' : hair === 'short' || hair === 'buzz' || hair === 'afro' ? 'crop' : 'crown');
export const coversEars = (hair, male) => hair === 'long' || hair === 'bob' || (hair === 'curly' && !male);

const RAD = PI / 180, dirOf = (az, el, d) => d.set(cos(el * RAD) * sin(az * RAD), sin(el * RAD), cos(el * RAD) * cos(az * RAD)), d0 = V();
const at = (az, el, out) => { const d = dirOf(az, el, V()); return headP(d.x, d.y, d.z, V()).addScaledVector(d, out).add(HC); };
const ridge = (a) => sin(a * 19 + 2.2 * sin(a * 3)) * .6 + sin(a * 29 + 3 * cos(a * 5)) * .4;
const lumps = (p, k, w = 0) => sin(p.x * k + w) * sin(p.y * k * 1.05 + 1.3) * sin(p.z * k + .7) * .6 + sin(p.x * k * 1.7 + 2 + w) * sin(p.y * k * 1.6) * sin(p.z * k * 1.8 + 1) * .4;
// Colours of hair are painted later: r = dark to middle, g = shine, b = kind (0 hair, 1..2 parting, 3 the tie)
const tc = new THREE.Color(), tone = (rk, ring = 0) => tc.setRGB(clamp(rk * .5 + .4, 0, 1), ring, 0), TIE = tc.clone().setRGB(0, 0, 3);

/** Hair of one style. wave 0..1. Returns one geometry; inked parts only when the detail is low. */
function hairParts(style, wave, hat, male) {
  const parts = [], coarse = res() < 1, cover = HATS[hat]?.cover?.(style), add = (inked, f, free) => { if (inked || !coarse) { const g = f(); if (cover && !free) press(g, cover, style === 'afro'); parts.push(g); } }, w = wave / .6, d = V();
  const lock = (pts, r, seg, sides, bone, rk, inked = false) => add(inked, () => skin(tube(pts, inked ? r : (t) => r(t) * min(1, t * 7), seg, sides), bone, (p, i) => { const j = i % (sidesAt(sides) + 1); return tone(rk + .5 * cos(TAU * j / sides), .5 * max(0, cos(TAU * j / sides - 1)) ** 2); }), typeof bone === 'function' || bone === 'bun');
  const F = frame(combOf(style, hat, male)), ears = !coversEars(style, male) && combOf(style, hat) !== 'bun'; /* the hair goes round the ear */ const capA = (u) => { const q = 2 * u - 1; return PI * (.68 * q + .32 * q * q * q); };
  const cap = (nu, nv, off, paint, bone = 'head') => add(true, () => { const n = max(5, Math.round(nu * res())), m = max(3, Math.round(nv * res())); return skin(grid(nu, nv, (u, v, p) => { const a = capA(u), th = v * F.line(a); F.dir(a, max(th, 1e-4), d); headP(d.x, d.y, d.z, p); const o = off(a, v, d, p), e = ears ? exp(-((((p.y + .024) / .056) ** 2 + ((p.z + .016) / .046) ** 2) ** 2)) * sstep(.12, .16, abs(p.x)) : 0; p.addScaledVector(d, lerp(o, -.016, e) + (coarse ? -.012 : .008) * exp(-((v / .13) ** 2)) /* no outline shows through at the crown */).add(HC); }), bone, (p, i) => paint(capA((i % (n + 1)) / n), Math.floor(i / (n + 1)) / m, p)); });
  const tie = (o, q, r, z, th) => add(false, () => skin(tube(Array.from({ length: 13 }, (_, i) => V(cos(TAU * i / 12) * r, sin(TAU * i / 12) * r, z).applyQuaternion(q).add(o)), () => th, 24, 7), style === 'ponytail' ? 'head' : 'bun', TIE), true);

  if (style === 'bun' || style === 'ponytail') {
    const wv = (a, v) => a + .075 * w * sin(v * 8 + a * 4) * sstep(.1, .6, v), part = (a, v) => (male ? 0 : 1) * exp(-(((a - PART) / .055) ** 2)) * sstep(.42, .7, v);
    cap(100, 16, (a, v) => { const e = 1 - v ** 7, side = exp(-(((abs(a - PART) - .42) / .3) ** 2)); return -.007 + .034 * e + .012 * sin(PI * v) + .010 * side * sin(PI * v) - .019 * part(a, v) * e + .0065 * ridge(wv(a, v)) * sin(PI * min(1, v * 1.02)) ** .6; },
      (a, v) => { const rk = ridge(wv(a, v)), pt = part(a, v); if (pt > .8 && v < .99) return tc.setRGB(0, 0, 1 + sstep(.95, .6, v)); return tone(rk, clamp(exp(-(((v - .6 - .05 * sin(a * 5)) / .17) ** 2)) * (.15 + .85 * rk), 0, .8)); });
    const P = F.POLE, q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), P), bun = style === 'bun', low = hat !== 'none';
    if (bun && hat !== 'scarf') { // a ball of thick wound locks
      const bc = headP(P.x, P.y, P.z, V()).add(HC).addScaledVector(P, .095); add(true, () => skin(blob(bc, V(.1, .1, .095), 16, 12), 'bun', tone(-.8)), true);
      const wind = [[.2, .1, .078, .034], [1.0, .5, .074, .033], [-.9, .7, .072, .034], [.45, -1.0, .07, .031], [-.35, 1.35, .074, .03], [1.35, -.3, .066, .032], [0, 0, .092, .03]];
      wind.forEach(([rx, ry, R, r], k) => { const e = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, k)), pts = []; for (let i = 0; i <= 9; i++) { const a = TAU * 1.06 * i / 9; pts.push(V(cos(a) * R * 1.1, sin(a) * R, (i / 9 - .5) * .05 + .01 * sin(a * 3 + k)).multiplyScalar(1.22).applyQuaternion(e).applyQuaternion(q).add(bc)); } lock(pts, (t) => 1.22 * r * (.35 + .65 * sin(PI * clamp(t, .02, .98)) ** .5), 26, 8, 'bun', sin(k * 2.1) * .7 + .35, true); });
      // loose ends sticking out of the bun
      if (!male) [[.3, 1.35, .05], [1.35, 1.0, .035], [2.3, 1.45, .06], [3.3, 1.35, .04], [4.2, 1.1, .05], [5.3, 1.4, .045], [.9, .6, .03]].forEach(([a, b, L], k) => { const o = V(cos(a) * sin(b), sin(a) * sin(b), cos(b)), s = V(-sin(a), cos(a), 0).multiplyScalar(k % 2 ? .03 : -.03); const on = (r, m, n) => o.clone().multiplyScalar(r).addScaledVector(s, m).add(V(0, 0, n)).multiplyScalar(1.2).applyQuaternion(q).add(bc); lock([on(.07, 0, 0), on(.105 + L * .3, .3, .01), on(.1 + L * .75, 1, .0), on(.1 + L, 2.1, -.02)], (t) => .0115 * (1 - t) ** .7, 9, 5, 'bun', .3); });
      tie(bc, q, .104, -.054, .024);
    } else if (!bun) { // the tail: thick locks that fall in one curve and end in points
      const drop = hat === 'scarf' || hat === 'cap' ? (hat === 'cap' ? .03 : .17) : 0, b = hat === 'scarf' ? at(180, -40, .012) : headP(P.x, P.y, P.z, V()).add(HC).addScaledVector(P, .022); if (hat === 'cap') b.y -= drop;
      const tw = (p) => { const t = sstep(1.52 - drop, 1.38 - drop, p.y) * .85 + .15, k = sstep(1.3 - drop, 1.14 - drop, p.y); return ['head', 1 - t, 'tail1', t * (1 - k), 'tail2', t * k]; };
      for (let k = 0; k < 7; k++) { const a = k * TAU / 6, m = k ? 1 : 0, ox = m * cos(a) * .036, oz = m * sin(a) * .030, L = .44 - .05 * (k % 3) * m, pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8, open = sstep(0, .3, t) * (1 - .55 * t * t), wob = .014 * w * sin(t * 13 + k * .9) * sstep(.15, .5, t); pts.push(V(b.x + ox * (.45 + 1.15 * open) + wob, b.y + .028 * sin(PI * min(1, t * 3)) - L * t ** 1.25, b.z - .10 * sstep(0, .42, t) + .035 * t * t + oz * (.45 + 1.15 * open) + wob * .5)); }
        lock(pts, (t) => .042 * (.55 + .5 * sin(PI * clamp(t * 1.15 + .02, 0, 1)) ** .7) * (t > .55 ? sstep(1.02, .5, t) ** .75 : 1), 20, 8, tw, sin(k * 2.3) * .6 + .35, true); }
      if (hat !== 'scarf') tie(b.clone().addScaledVector(P, .006), q, .046, .0, .019);
    }
    if (male && bun && hat === 'scarf') { // a little hair looks out under the scarf, and in front of the ears
      [-44, -33, -22, -11, 0, 11, 22, 33, 44].forEach((az, k) => { const e = scarfRim(az), t = 7 + 2 * sin(k * 2.3); lock([at(az - 5, e + 7, .008), at(az - 2, e + 1, .016), at(az + 3, e - t * .55, .015), at(az + 8, e - t, .004)], (q) => .021 * (1 - .75 * q ** 2), 9, 6, 'head', sin(k * 2.6) * .5 + .3, true); });
      for (const s of [1, -1]) for (const j of [0, 1]) lock([at(s * (59 + j * 7), 20, .004), at(s * (60 + j * 7), 9, .008), at(s * (62 + j * 6), -3 - j * 3, .001)], (q) => .016 * (1 - .6 * q * q), 8, 6, 'head', .2 + j * .3, true);
    }
    if (!coarse && !male) for (const s of [1, -1]) { const b = s > 0 ? 'wispL' : 'wispR', m = (k, x) => lerp(k, x, w); // flyaway strands, straight when wave is 0
      lock([at(s * 48, 20, .0), at(s * m(56, 57), 12, .022), at(s * m(62, 64), 0, m(.02, .012)), at(s * m(64, 62), -12, m(.022, .026)), at(s * m(65, 68), -22, m(.026, .014)), at(s * m(66, 64), -33, m(.030, .034)), at(s * m(66, 70), -42, .04)], (t) => .0062 * (1 - t) ** .6 + .0007, 18, 5, b, .4);
      if (!low) { lock([at(s * 44, 26, .002), at(s * 58, 24, .04), at(s * 70, 12, .036), at(s * 72, 1, m(.044, .056)), at(s * m(75, 79), -8, .046), at(s * 77, -18, m(.052, .064))], (t) => .0036 * (1 - t) ** .6 + .0006, 14, 5, b, .8);
        lock([at(s * 100, 40, .018), at(s * 112, 48, .06), at(s * 120, 40, .085)], (t) => .0036 * (1 - t) ** .6 + .0005, 8, 5, b, .8);
        lock([at(s * 12, 52, .018), at(s * 20, 64, .04), at(s * 36, 68, .052)], (t) => .0034 * (1 - t) ** .6 + .0005, 8, 5, b, .9); }
      lock([at(s * 122, -40, .0), at(s * m(121, 118), -50, .024), at(s * m(121, 126), -58, .034), at(s * m(121, 118), -65, .066), at(s * m(121, 124), -70, .09)], (t) => .005 * (1 - t) ** .6 + .0008, 12, 5, 'wispB', .2);
      lock([at(s * 160, -60, .004), at(s * 158, -66, .025), at(s * 150, -68, .045)], (t) => .003 * (1 - t) ** .6 + .0008, 8, 5, 'wispB', .5); }
  }

  // hair that hangs: a curtain round the back and sides. o: hem(az), fat, amp of waves, curl in at the end
  const hang = (o) => add(true, () => { const ROWS = [[1.61, .135, .16], [1.55, .185, .212], [1.46, .222, .246], [1.37, .236, .256], [1.28, .234, .252], [1.19, .222, .236], [1.10, .212, .216], [1.0, .204, .194], [.9, .198, .176]], rad = (y, k) => { let i = 0; while (i < 7 && ROWS[i + 1][0] > y) i++; return lerp(ROWS[i][k], ROWS[i + 1][k], clamp((ROWS[i][0] - y) / (ROWS[i][0] - ROWS[i + 1][0]), 0, 1)); };
    const N = o.lump ? 60 : 72, M = o.lump ? 20 : 26, wob = (az, y) => o.amp * sin(y * 34 + az * .06 + sin(az * .1)) * sstep(1.45, 1.2, y), rk = (az, y) => ridge(az * RAD * 1.1 + (.10 * w + .02) * sin(y * 21 + az * .05));
    const g = grid(N, M, (u, v, p) => { if (coarse) v *= male ? .6 : .7; const s = 2 * u - 1, az = 180 + s * (180 - o.az), edge = 1 - abs(s), hem = o.hem(abs(((az + 180) % 360) - 180)) + .02 * rk(az, 1) * o.rag, out = v < .62, q = out ? v / .62 : 1 - (v - .62) / .38 * .8, y = lerp(1.60, hem, q ** .9), tip = sstep(hem + .1, hem, y), t = o.fat * sstep(1.6, 1.45, y) - .022 * sstep(.10, .0, edge) - (out ? 0 : .030 * (1 - tip * .6)) - o.curl * tip + .0075 * rk(az, y) * (out ? 1 : 0) + wob(az, y) + (o.lump && out ? .017 * lumps(V(sin(az * RAD) * .25, y, cos(az * RAD) * .25), 62) * sstep(1.6, 1.5, y) : 0);
      p.set(sin(az * RAD) * (rad(y, 1) + t), y, .012 + cos(az * RAD) * (rad(y, 2) + t)); });
    const n = max(5, Math.round(N * res()));
    return skin(g, (p) => { const az = abs(Math.atan2(p.x, p.z - .012)) / RAD, t = sstep(1.44, 1.24, p.y) * .95, b = sstep(105, 150, az), S = p.x > 0 ? 'locL' : 'locR', k = sstep(1.2, 1.04, p.y), W = []; if (t < 1) W.push('head', 1 - t); if (t * (1 - b) > 0) W.push(S, t * (1 - b)); if (t * b * (1 - k) > 0) W.push('locB', t * b * (1 - k)); if (t * b * k > 0) W.push('locB2', t * b * k); return W; },
      (p, i) => { const u = (i % (n + 1)) / n, az = 180 + (2 * u - 1) * (180 - o.az), r = rk(az, p.y), v = Math.floor(i / (n + 1)) / Math.round(M * res()); if (v > .68) return tone(-.7); const L = o.lump ? lumps(V(sin(az * RAD) * .25, p.y, cos(az * RAD) * .25), 62) * 1.6 : 0; return tone(r + L, clamp((exp(-(((p.y - 1.47 - .02 * sin(az * .09)) / .045) ** 2)) + .55 * exp(-(((p.y - 1.2 - .02 * sin(az * .1)) / .04) ** 2))) * (.2 + .8 * r) + .3 * L, 0, .8)); }); });

  if (style === 'long' || style === 'bob') {
    const wv = (a, v) => a + .05 * w * sin(v * 9 + a * 3), part = (a, v) => (male ? 0 : 1) * exp(-(((a - PART) / lerp(.4, .06, sstep(.1, .5, v))) ** 2)) * sstep(.10, .34, v);
    cap(92, 14, (a, v) => { const e = 1 - v ** 8; return -.007 + .036 * e + .013 * exp(-(((abs(a - PART) - .5) / .4) ** 2)) * sin(PI * v) - .020 * part(a, v) * e + .005 * ridge(wv(a, v)) * sin(PI * v) ** .6; },
      (a, v) => { const r = ridge(wv(a, v)); return part(a, v) > .8 && v < .99 ? tc.setRGB(0, 0, 1 + sstep(.98, .5, v)) : tone(r, clamp(exp(-(((v - .55) / .16) ** 2)) * (.2 + .8 * r), 0, .8)); });
    if (style === 'long') hang({ az: male ? 72 : 63, hem: (a) => (male ? 1.135 : 1.095) - .15 * sstep(112, 158, a) - .05 * sstep(92, 66, a), fat: .004, amp: .011 * w, curl: .012, rag: 1 });
    else hang({ az: male ? 72 : 61, hem: (a) => 1.165 + .012 * sstep(70, 150, a), fat: .012, amp: .007 * w, curl: .038, rag: .35 });
  }
  if (style === 'curly' && male) { // cut short at the sides, full on top
    const big = .8 + .35 * wave, up = (y) => .25 + .75 * sstep(.0, .62, y);
    cap(84, 20, (a, v, dd) => -.007 + (.056 + .026 * lumps(dd, 17) + .008 * lumps(dd, 34, 1)) * (1 - v ** 9) ** .7 * big * up(dd.y), (a, v, p) => { const n = p.sub(HC).normalize(), L = lumps(n, 17) + .4 * lumps(n, 34, 1); return tone(L * 1.6 - .5 * sstep(.35, -.1, n.y), clamp(L * 1.1 - .1, 0, .6)); });
    if (!cover) for (const [az, el, s] of [[4, 40, 1], [-12, 41, -1], [20, 40, 1], [-28, 38, -1], [34, 36, 1], [10, 52, -1], [-18, 54, 1]]) { const pts = []; for (let i = 0; i <= 11; i++) { const t = i / 11, c = t * 10 * s; pts.push(at(az + s * (3 + 6 * t) + 6 * cos(c) * (1 - t * .4), el + 11 - 14 * t, .044 * big + .015 * sin(c))); } lock(pts, (t) => .020 * (1 - .7 * t ** 2.5), 16, 5, 'head', .5); }
  }
  if (style === 'curly' && !male) {
    const big = .75 + .4 * wave;
    cap(72, 15, (a, v, dd) => (-.007 + (.062 + .024 * lumps(dd, 17) * 1) * (1 - v ** 6) * big), (a, v, p) => { const L = lumps(p.sub(HC).normalize(), 17); return tone(L * 1.7, clamp(L * 1.2 - .1, 0, .6)); });
    hang({ az: 62, hem: () => 1.17, fat: .024 * big, amp: .006, curl: .02, rag: 1.6, lump: true });
    const n = 17; for (let k = 0; k < n; k++) { const s = k / (n - 1) * 2 - 1, az = 180 + s * 121, b = abs(((az + 180) % 360) - 180), y0 = 1.30 + .05 * sin(k * 2.4), L = .155 + .035 * sin(k * 3.7), R = .238 + .02 * big, pts = []; for (let i = 0; i <= 15; i++) { const t = i / 15, c = t * 15 * (k % 2 ? 1 : -1) + k, r = .013 * big * sin(PI * min(.5, t * 2 + .1)) ** .5, y = y0 - L * t; pts.push(V(sin(az * RAD) * (R - .03 * t * t + r * cos(c)) + cos(az * RAD) * r * sin(c), y, .012 + cos(az * RAD) * (R + .008 - .05 * t * t + r * cos(c)) - sin(az * RAD) * r * sin(c))); }
      lock(pts, (t) => .025 * (1 - .35 * t) * (t > .8 ? Math.sqrt(max(0, 1 - ((t - .8) / .2) ** 2)) : 1), 20, 5, b > 125 ? 'locB' : az % 360 < 180 ? 'locL' : 'locR', sin(k * 5) * .5 + .4, true); }
    if (!cover) for (const [az, el, s] of [[14, 36, 1], [-10, 35, -1], [34, 29, 1], [-32, 29, -1], [50, 17, 1], [-49, 17, -1]]) { const pts = []; for (let i = 0; i <= 11; i++) { const t = i / 11, c = t * 11 * s; pts.push(at(az + s * (3 + 6 * t) + 5 * cos(c) * (1 - t * .4), el + 11 - 17 * t, .036 + .016 * sin(c))); } lock(pts, (t) => .019 * (1 - .7 * t ** 2.5), 14, 5, 'head', .5); }
  }
  if (style === 'afro') cap(76, 24, (a, v, dd, p) => { const m = cover ? .86 : 1, cy = cover ? -.03 : .05, X = dd.x / (.345 * m), Y = dd.y / (.355 * m), Z = dd.z / (.36 * m), oy = cy / (.355 * m), oz = -.025 / (.36 * m), A = X * X + Y * Y + Z * Z, B = Y * oy + Z * oz, r = (B + Math.sqrt(max(0, B * B - A * (oy * oy + oz * oz - 1)))) / A; return -.007 + (max(.03, r - p.length()) + .014 * lumps(dd, 21) + .010 * lumps(dd, 38, 2)) * (1 - v ** 9) ** .5; }, (a, v, p) => { const n = p.sub(HC).normalize(), L = lumps(n, 21) + .7 * lumps(n, 38, 2); return tone(L * 1.6 + .1, clamp(L * .9 + .25 * sstep(.2, .9, n.y) - .1, 0, .5)); }, (p) => { const o = p.distanceTo(HC); return ['head', 1 - .55 * sstep(.24, .38, o), 'bun', .55 * sstep(.24, .38, o) + 1e-4]; });
  if (style === 'buzz') cap(84, 14, (a, v) => -.006 + .017 * (1 - v ** 12), (a, v, p) => tone(sin(p.x * 900) * sin(p.y * 830) * sin(p.z * 870) * 1.3 + .1, .16 * exp(-(((v - .5) / .2) ** 2))));
  if (style === 'short') {
    const wv = (a, v) => a + .06 * w * sin(v * 9 + a * 3);
    cap(92, 16, (a, v, dd) => -.007 + ((male ? .014 : .018) + (male ? .046 : .040) * sstep(male ? .42 : .35, .95, dd.y) + (male ? .003 : .006) * ridge(wv(a, v))) * (1 - v ** 9), (a, v, p) => { const y = p.sub(HC).normalize().y, r = ridge(wv(a, v)); return tone(r - .9 * sstep(.35, .0, y), clamp(exp(-(((v - .42) / .16) ** 2)) * (.1 + .8 * r), 0, .7)); });
    // a brushed-up front, and a few tufts on the crown
    if (!cover) [-46, -37, -28, -19, -10, -1, 8, 17, 26, 35, 44].forEach((az, k) => { const h = (1 - .45 * abs(az + 6) / 50) * (1 + .16 * sin(k * 2.7)), j = .008 * sin(k * 4.1), s = az * .8 + 34 + (5 + 6 * w) * sin(k * 2.2); lock([at(az - 5, 35 - abs(az) * .26 + 2.5 * sin(k * 1.9), -.010), at(az + 1, 43 - abs(az) * .2, .026 * h + .008 + j), at(lerp(az, s, .5), 54, .054 * h + j), at(s, 65 + 3 * sin(k * 3.3), .056 * h), at(s + 14, 74, .030)], (t) => .031 * (.30 + .70 * sin(PI * clamp(t * .9 + .06, 0, 1))) * (t > .75 ? sstep(1.03, .7, t) ** .7 : 1), 13, 7, 'head', sin(k * 2.6) * .55 + .3, k % 2 === 1); });
    [[150, 62, 30], [-160, 58, -26], [175, 42, 12], [120, 48, 24], [-124, 46, -24]].forEach(([az, el, t], k) => lock([at(az, el + 14, .034), at(az + t * .4, el + 3, .044), at(az + t, el - 9, .034), at(az + t * 1.3, el - 17, .026)], (q) => .024 * sin(PI * clamp(q * .9 + .08, 0, 1)) ** .7, 9, 6, 'head', sin(k * 3) * .4 + .2));
  }
  if (!parts.length) return null; return mergeGeometries(parts);
}
const ball = (d) => 1 / hypot(d.x / .199, d.y / .266, d.z / .226);
/** A hat presses the hair under it to the head. */
function press(g, cover, soft) {
  const P = g.attributes.position; for (let i = 0; i < P.count; i++) { d0.fromBufferAttribute(P, i).sub(HC); const r = d0.length(), el = Math.asin(d0.y / r) / RAD, az = Math.atan2(d0.x, d0.z) / RAD, c = soft ? max(cover(az, el), .75 * cover(az, el + 16)) : cover(az, el); if (c <= 0) continue; d0.divideScalar(r); const R = ball(d0) + .012, q = r > R ? lerp(r, R + (r - R) * .06, c) : r; P.setXYZ(i, HC.x + d0.x * q, HC.y + d0.y * q, HC.z + d0.z * q); }
}

// ------------------------------------------------------------------ hats. rim(az) = height of the edge, in degrees
const smooth = (P) => (az) => { az = abs(((az + 180) % 360 + 360) % 360 - 180); let i = 0; while (i < P.length - 2 && P[i + 1][0] < az) i++; const t = sstep(P[i][0], P[i + 1][0], az); return lerp(P[i][1], P[i + 1][1], t); };
const capRim = smooth([[0, 27], [35, 25], [75, 15], [110, 9], [180, 3]]), tailRim = smooth([[0, 27], [35, 25], [75, 15], [110, 9], [154, 6], [167, 29], [180, 32]]), rimFor = (hair) => (hair === 'ponytail' ? tailRim : capRim), scarfRim = smooth([[0, 31], [30, 28], [55, 18], [76, 8], [98, 7], [112, -14], [135, -34], [180, -42]]);
const over = (rim) => (az, el) => sstep(rim(az) - 5, rim(az) + 3, el);
/** A dome from the crown to its rim, with a turned-in edge. */
const dome = (nu, nv, rim, off, w, c) => skin(grid(nu, nv, (u, v, p) => { const az = 360 * (u - .5), k = min(1, v / .9), el = lerp(89.9, rim(az), k); dirOf(az, el, d0); headP(d0.x, d0.y, d0.z, p); p.addScaledVector(d0, off(az, el, k) - .026 * sstep(.9, 1, v)).add(HC); }), w, (p, i) => { const n = max(5, Math.round(nu * res())), m = max(3, Math.round(nv * res())); return c(360 * ((i % (n + 1)) / n - .5), min(1, Math.floor(i / (n + 1)) / m / .9)); });
const KIP = V(0, .955, -.296).normalize(); // the middle of a kippah: far enough forward to show from the front
const HATS = {
  kippah: { build(hair, top) {
    const K = KIP, KY = V().crossVectors(PX, K), A = .50, c1 = col(0x2456dd), c2 = col(0xfdf6e6), c3 = col(0x6fb7ff), n = 32, N = max(5, Math.round(n * res())), M = max(3, Math.round(16 * res()));
    return [skin(grid(n, 16, (u, v, p) => { const a = TAU * u, k = v < .8 ? v / .8 : 1 - (v - .8) * .5, th = max(1e-3, A * k); d0.copy(K).multiplyScalar(cos(th)).addScaledVector(PX, sin(th) * sin(a)).addScaledVector(KY, sin(th) * cos(a)); const r = max(ball(d0) + .004, lerp(top + .024, top + .001, k ** 3)); p.copy(d0).multiplyScalar(r - (v > .8 ? .012 : 0)).add(HC); }), hair === 'afro' ? (p) => ['head', .45, 'bun', .55] : 'head',
      (p, i) => { const u = (i % (N + 1)) / N, v = Math.floor(i / (N + 1)) / M / .8, z = Math.round(u * 32) % 4 < 2; return v > .93 ? c2 : v > .72 ? (z ? c2 : c1) : v > .62 ? c3 : c1; })];
  } },
  cap: { cover: (hair) => over(rimFor(hair)), build(hair) {
    const R = col(0xf0483c), D = col(0xc9322b), W = col(0xfff6e6), P = [dome(48, 14, rimFor(hair), (az, el, k) => .034 + .020 * sin(PI * min(1, k * 1.05)) ** 1.2, 'head', (az, k) => (k > .93 ? D : abs(az) < 41 && k < .9 && k > .12 ? W : abs(abs(az) % 60 - 30) < 2 ? D : R))];
    const rimP = (az, o) => at(az, capRim(az) + 1.5, .030 + o); // the peak: a thin curved plate
    P.push(skin(grid(26, 12, (u, v, p) => { const s = 2 * u - 1, az = s * 62, up = v < .5, q = up ? v * 2 : 2 - v * 2, L = .155 * max(0, 1 - abs(s) ** 2.6) ** .55; p.copy(rimP(az, 0)); p.z += L * q; p.y += -.055 * q * q - .030 * s * s * q + (up ? .007 : -.007) * (1 - q * .55); p.x *= 1 + .05 * q; }), 'head', (p, i) => (Math.floor(i / (max(5, Math.round(26 * res())) + 1)) / max(3, Math.round(12 * res())) < .5 ? R : D)));
    P.push(skin(blob(at(0, 89.9, .036), V(.017, .012, .017), 10, 6), 'head', W));
    if (hair === 'ponytail') P.push(skin(tube([at(-166, 12, .042), at(-174, 9, .046), at(174, 9, .046), at(166, 12, .042)], () => .0095, 8, 6), 'head', D)); return P;
  } },
  scarf: { cover: () => over(scarfRim), build(hair) {
    const A = col(0xe0508a), B = col(0xc23a73), C = col(0xf59ac0), full = hair === 'bald' || hair === 'buzz' || hair === 'short' ? 0 : hair === 'bun' || hair === 'afro' ? .055 : .025, f = (az, k) => sin(az * RAD * 9 + k * 5);
    const P = [dome(56, 15, scarfRim, (az, el, k) => .030 + full * exp(-(((abs(az) - 180) / 75) ** 2)) * sin(PI * clamp(k * .95 + .1, 0, 1)) + .0055 * f(az, k) * sstep(.12, .5, k), 'head', (az, k) => tc.copy(A).lerp(B, sstep(.2, 1, -f(az, k)) * .8 * sstep(.1, .4, k)))];
    P.push(skin(tube(Array.from({ length: 17 }, (_, i) => { const az = -100 + i * 12.5; return at(az, scarfRim(az) + 2, .031); }), (t) => .0155 * (.5 + .5 * sin(PI * t)), 28, 6), 'head', C));
    const n = at(180, -36, .035 + full * .3); P.push(skin(blob(n, V(.034, .028, .026), 12, 8), 'head', C));
    for (const s of [-1, 1]) { const L = s > 0 ? .27 : .21; P.push(skin(grid(8, 9, (u, v, p) => { const a = TAU * u, w = (.014 + .036 * sstep(0, .5, v)) * (1 - sstep(.86, 1, v) * .8); p.set(n.x + s * (.012 + (hair === 'ponytail' ? .11 : .05) * v) + cos(a) * w, n.y - .006 - L * v, n.z - .012 - .03 * sin(PI * v * .8) + sin(a) * .008 + .012 * sin(v * 6 + cos(a) * 1.5)); }, { flip: true }), (p) => { const t = sstep(n.y, n.y - .08, p.y), k = sstep(1.2, 1.04, p.y); return ['head', 1 - t, 'locB', t * (1 - k), 'locB2', t * k]; }, (p) => { const v = (n.y - p.y) / L; return v > .86 ? C : A; })); }
    return P;
  } },
  hijab: { build() {
    const A = col(0x2f9fa3), B = col(0x23858b), C = col(0x8adcd6); // head: from the edge round the face to the back
    const open = (a) => { const t = abs(((a + PI) % TAU + TAU) % TAU - PI) / PI; return (t < .5 ? lerp(34, 60, sstep(0, .5, t)) : lerp(60, 73, sstep(.5, 1, t))) * RAD; }, fold = (a, k) => sin(a * 5 + k * 6) * .5 + sin(a * 11 - k * 4) * .5; // a = 0: forehead
    const N = max(5, Math.round(48 * res())), M = max(3, Math.round(16 * res())), P = [skin(grid(48, 16, (u, v, p) => { const a = TAU * u, k = max(0, v - .1) / .9, th = v < .1 ? open(a) + .06 * (1 - v / .1) : lerp(open(a), PI - .001, k), y = sin(th) * cos(a), dn = max(0, -y); d0.set(sin(th) * sin(a), y, cos(th)); headP(d0.x, d0.y, d0.z, p); const lift = v < .1 ? .012 + .020 * v / .1 : .032 + .022 * sin(PI * min(1, k * 1.6)) + .012 * sstep(.5, 1, k) + .005 * fold(a, k) * sstep(0, .25, k) * sstep(.85, .5, k); p.addScaledVector(d0, lift * (1 - .35 * dn)).add(HC); }, { flip: true }), 'head', (p, i) => { const v = Math.floor(i / (N + 1)) / M, u = (i % (N + 1)) / N; return v < .17 ? C : tc.copy(A).lerp(B, sstep(.1, .5, -fold(TAU * u, (v - .1) / .9)) * sstep(.7, .45, v)); })];
    // and down: round the neck, over the shoulders
    const nk = (p) => { const h = sstep(1.12, 1.2, p.y), c = sstep(1.1, 1.0, p.y), s = sstep(.1, .19, abs(p.x)) * c * .55; return ['head', h, p.x < 0 ? 'clavR' : 'clavL', (1 - h) * s, 'neck', (1 - h) * (1 - c), 'chest', (1 - h) * c * (1 - s)].reduce((o, q, i, L) => (i % 2 && q > 0 ? [...o, L[i - 1], q] : o), []); };
    P.push(skin(loft([[1.26, .165, .13, 0, -.07], [1.19, .178, .16, 0, -.045], [1.125, .165, .165, 0, -.012], [1.07, .172, .15, 0, 0], [1.02, .204, .145, 0, .002], [.96, .222, .148, 0, .004], [.915, .222, .15, 0, .004], [.905, .215, .144, 0, .004], [.93, .2, .13, 0, .004], [1.02, .17, .11]], 40, 18, { pw: 2.1, mod: (p, u, v) => { const k = sstep(1.18, 1.02, p.y), a = TAU * u, r = 1 + k * (.030 * sin(a * 4 + p.y * 16)); p.x *= r; p.z *= r; p.y -= k * .035 * max(0, cos(a - PI)) * sstep(.2, .7, v) * (v < .75 ? 1 : 0); } }), nk, (p) => (p.y < .925 && p.y > .895 ? C : tc.copy(A).lerp(B, sstep(-.3, 1, -sin(Math.atan2(p.x, p.z) * 4 + p.y * 16)) * .7 * sstep(1.17, 1.06, p.y)))));
    return P;
  } },
};

// ------------------------------------------------------------------ glasses and earrings
function gearParts(look, male) {
  const P = [], coarse = res() < 1;
  if (look.glasses !== 'none' && !coarse) {
    const c = look.glassesColor, r = .0072, Z = (x, y) => HC.z + .247 - 2.7 * x * x - .12 * max(0, .02 - y), pt = (x, y) => V(x, HC.y + y, Z(x, y)), kind = look.glasses;
    for (const s of [-1, 1]) {
      const ring = Array.from({ length: 25 }, (_, i) => { const a = TAU * i / 24, ca = cos(a), sa = sin(a); let x, y; if (kind === 'round') { x = .055 * ca; y = .053 * sa; } else if (kind === 'square') { x = .059 * sign(ca) * abs(ca) ** .42; y = .044 * sign(sa) * abs(sa) ** .42; } else { x = .058 * sign(ca) * abs(ca) ** .7; y = .042 * sign(sa) * abs(sa) ** .75; const k = sstep(-.02, .058, x) * sstep(-.02, .04, y); x += .016 * k; y += .026 * k - .004 * sstep(.0, -.058, x) * (y > 0 ? 1 : 0); } return pt(s * (.083 + x), -.012 + y); });
      P.push(skin(tube(ring, () => (kind === 'round' ? r : r * 1.18), 40, 6), 'head', c)); const ox = kind === 'cat' ? .152 : kind === 'square' ? .141 : .137, oy = kind === 'cat' ? .036 : .008;
      P.push(skin(tube([pt(s * ox, oy), V(s * .176, HC.y + oy, HC.z + .135), V(s * .214, HC.y + .012, HC.z + .02), V(s * .222, HC.y - .004, HC.z - .03)], () => r * .85, 14, 6), 'head', c));
    }
    P.push(skin(tube([pt(-.030, .000), V(-.012, HC.y + .010, HC.z + .254), V(.012, HC.y + .010, HC.z + .254), pt(.030, .000)], () => r * .95, 10, 6), 'head', c));
  }
  if (look.ears !== 'none' && look.hat !== 'hijab' && !coarse) for (const s of [-1, 1]) { const out = !coversEars(look.hair, male) ? 0 : look.hair === 'curly' ? .052 : coversEars(look.hair) ? .036 : 0, S = s < 0 ? 'R' : 'L', x = s * (.219 + out), z = .004 + out;
    P.push(look.ears === 'hoops' ? skin(new THREE.TorusGeometry(.028, .0056, 8, 24).rotateY(PI / 2 - s * .35).translate(x, 1.306, z), 'hoop' + S, 0xffc23c) : skin(blob(V(x + s * .004, 1.336, z + .008), V(.013, .013, .013), 12, 8), 'head', 0xffc23c)); }
  return P;
}

// ------------------------------------------------------------------ cache: built once for each style, never sent to the card from here
const cache = new Map(), keep = (key, f, n = 40) => { let v = cache.get(key); if (v !== undefined) cache.delete(key); else v = f(); cache.set(key, v); if (cache.size > n) cache.delete(cache.keys().next().value); return v; };
const LEVELS = [1, .72, .32], perLevel = (f) => LEVELS.map((r) => atRes(r, f));
export const headOf = (S) => { const v = [S.noseL, S.noseH, S.noseW, S.beard, S.beard === 'none' ? 1 : S.mouth, S.male]; return keep('head' + v.map((x) => (x.toFixed ? x.toFixed(4) : x)), () => perLevel(() => buildHead(S))); };
export const hairOf = (look, male) => { const hat = look.hat; if (look.hair === 'bald' || hat === 'hijab') return null; const w = Math.round(look.wave * 5) / 5; return keep(`hair ${look.hair} ${w} ${hat} ${male}`, () => perLevel(() => hairParts(look.hair, w, hat, male))); };
/** hat, glasses and earrings: [all, inked, shadow] */
export function gearOf(look, male) {
  const hat = HATS[look.hat], join = (a) => (a.length ? mergeGeometries(a) : null); let top = 0;
  if (look.hat === 'kippah') { const g = hairOf(look, male), P = g?.[1].attributes.position, K = KIP; top = ball(K) + .004; if (P) for (let i = 0; i < P.count; i++) { d0.fromBufferAttribute(P, i).sub(HC); const r = d0.length(); if (d0.dot(K) > r * .9 && (look.hair !== 'bun' || r < .33)) top = max(top, r); } }
  const hats = hat ? keep(`hat ${look.hat} ${look.hair} ${look.hat === 'kippah' ? top.toFixed(3) : ''}`, () => perLevel(() => mergeGeometries(hat.build(look.hair, top)))) : [];
  const small = keep(`gear ${look.glasses} ${look.glassesColor} ${look.ears} ${look.hat === 'hijab'} ${coversEars(look.hair, male)} ${look.hair === 'curly'}`, () => { const a = join(gearParts(look, male)); return [a]; });
  return [[hats[0], small[0]], [hats[1]], [hats[2]]].map((a) => a.filter(Boolean));
}
