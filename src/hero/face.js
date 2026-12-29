import { lerp, clamp } from '../shared/look.js';
import { sin, cos, abs, max, min, V, HC } from './geo.js';
import { FACE, PART, EAR_AT, headP, frame, combOf, beardLine } from './head.js';

// ------------------------------------------------------------------ face
// Face proportions.
//            open squint lookX lookY | brow height, tilt (+ = worried), arch, right brow extra | mouth half width, corner lift, open, shift, teeth, happy-closed
export const FACES = {
  smile: [.9, .95, 0, 0, .1, .05, .5, 0, .082, .027, .033, 0, 1, 0], focus: [.92, .4, 0, 0, -.3, -.5, .35, 0, .06, .011, .011, .005, 1, 0], shock: [1.4, -.3, 0, 0, 1.3, .5, .8, 0, .034, -.010, .062, 0, .45, 0],
  delight: [1.16, .55, 0, 0, .7, .1, .8, 0, .092, .033, .062, 0, .8, 0],
  smug: [.76, .5, .25, 0, 0, -.2, .45, .9, .06, .017, .0, .016, 0, 0], sad: [.9, .1, 0, -.35, .3, 1.1, .1, 0, .044, -.020, 0, 0, 0, 0], laugh: [1, .5, 0, 0, .65, .15, .7, 0, .09, .031, .070, 0, .75, 1],
};
export const NF = 14;
const PX1 = 1024 / (2 * FACE), EX = .083, EY = -.012, MARK = [.137, -.058];
const softOn = (c) => (x, y, rx, ry, rgb, a) => { c.save(); c.translate(512 + x * PX1, 512 - y * PX1); c.scale(rx * PX1, ry * PX1); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(.5, `rgba(${rgb},${a * .45})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); };
/** Everything that never moves, painted once for a look: skin, blush, nose, freckles, mark, beard, the start of the hair. */
export function paintBase(cv, look, S, C) {
  const c = cv.getContext('2d'), X = (x) => 512 + x * PX1, Y = (y) => 512 - y * PX1, soft = softOn(c), d = V(), p = V(), e = S.noseL - .122, W = S.noseW, bald = look.hair === 'bald' || look.hat === 'hijab';
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
  c.fillStyle = C.skin; c.fillRect(0, 0, 1024, 1024); c.lineCap = 'round';
  for (const s of [1, -1]) { soft(s * .122, -.085, .07, .055, C.on(240, 124, 104, .8), S.male ? .10 : .34); soft(s * EX, .012, .07, .038, C.on(186, 112, 78), .3); soft(s * (EX - .038), -.004, .022, .03, C.on(176, 100, 70), .3); }
  soft(0, .1, .12, .055, C.on(255, 230, 200), .4); soft(0, -.247, .05, .026, C.on(255, 226, 198), .4);
  // nose: long and straight, round at the tip
  for (const s of [1, -1]) { soft(s * .022 * W, -.045 - e * .5, .013, .07 + e * .5, C.on(196, 116, 82), .36); soft(s * .040 * W, -.106 - e, .012, .020, C.on(186, 98, 70), .5); }
  soft(0, -.13 - e, .045 * W, .016, C.on(176, 86, 62), .6); soft(0, -.094 - e, .017 * W, .019, C.on(255, 244, 228), .85); soft(0, -.035 - e * .5, .0085 * W, .07 + e * .5, C.on(255, 238, 214), .75);
  for (const s of [1, -1]) { c.strokeStyle = C.line(134, 62, 44, .7); c.lineWidth = 6; c.beginPath(); c.moveTo(X(s * .010 * W), Y(-.1235 - e)); c.quadraticCurveTo(X(s * .018 * W), Y(-.1165 - e), X(s * .027 * W), Y(-.1215 - e)); c.stroke(); c.strokeStyle = C.line(160, 80, 56, .26); c.lineWidth = 5; c.beginPath(); c.moveTo(X(s * .037 * W), Y(-.092 - e)); c.quadraticCurveTo(X(s * .0465 * W), Y(-.106 - e), X(s * .0375 * W), Y(-.1195 - e)); c.stroke(); }
  if (S.male) { for (const s of [1, -1]) { soft(s * .145, -.13, .055, .09, C.on(176, 104, 74), .26); soft(s * .10, -.215, .07, .05, C.on(178, 116, 90), .22); soft(s * EX, .030, .07, .016, C.on(170, 98, 68), .4); } soft(0, -.205, .06, .016, C.on(170, 100, 72), .4); } // planes of the jaw, brow bone and chin
  if (look.freckles > .02) { const n = Math.round(18 + look.freckles * 92); for (let k = 0; k < n; k++) { const q = (m) => { const z = sin(k * 78.233 + m * 37.719) * 43758.5453; return z - Math.floor(z); }, sd = k % 2 ? 1 : -1, nose = k % 7 === 0, x = nose ? (q(1) - .5) * .05 : sd * (.045 + .115 * q(1)), y = nose ? -.05 - .04 * q(2) : -.052 - .052 * q(2) + .012 * cos(q(1) * 6), rr = 2.4 + 2.6 * q(3); c.fillStyle = C.line(168, 92, 58, .30 + .32 * q(4)); c.beginPath(); c.ellipse(X(x), Y(y), rr * 1.1, rr, 0, 0, 7); c.fill(); } }
  if (look.mark !== 'none') { c.fillStyle = C.line(92, 48, 34, .9); c.beginPath(); c.ellipse(X(MARK[0] * (look.mark === 'left' ? 1 : -1)), Y(MARK[1]), 7.2, 7.8, 0, 0, 7); c.fill(); } // left = the left cheek of the hero
  // ears: a rosy hollow, in the spare corner
  { const [ex, ey, z] = EAR_AT, g = c.createRadialGradient(ex, ey, 0, ex, ey, .030 * z); c.fillStyle = C.skin; c.fillRect(ex - 44, ey - 44, 88, 88); g.addColorStop(0, C.line(236, 163, 132, .75)); g.addColorStop(.6, C.line(236, 163, 132, .5)); g.addColorStop(1, C.line(236, 163, 132, 0)); c.fillStyle = g; c.fillRect(ex - 40, ey - 40, 80, 80); }
  if (bald) { if (look.hat === 'none') { soft(-.05, .185, .085, .040, C.on(255, 246, 232), .75); soft(0, .13, .15, .10, C.on(255, 232, 206), .3); } else if (look.hat !== 'kippah') soft(0, .20, .2, .06, C.on(150, 80, 60), .5); }
  if (look.beard !== 'none') paintBeard(c, look.beard, S, C);
  if (bald) return;
  // the hair starts softly: a shadow along the hairline and a few baby hairs combed sideways
  const F = frame(combOf(look.hair, look.hat, S.male)), at = (a, o) => { F.dir(a, F.line(a) + o, d); headP(d.x, d.y, d.z, p); return [X(p.x), Y(p.y)]; };
  for (let k = 0; k <= 70; k++) { const q = at(lerp(-1.25, 1.25, k / 70), -.02); if (!S.male || p.y > .06) soft((q[0] - 512) / PX1, (512 - q[1]) / PX1, .036, .036, C.on(66, 34, 24), .15); }
  if (S.male || look.hair === 'buzz' || look.hair === 'afro') return; c.strokeStyle = `rgba(${C.baby},.24)`; c.lineWidth = 1.8; for (let k = 0; k < 18; k++) { const m = k % 2 ? 1 : -1, a = PART + m * (.10 + .95 * k / 18), h = .5 + .5 * sin(k * 12.9898); c.beginPath(); c.moveTo(...at(a, -.02)); c.quadraticCurveTo(...at(a + m * .015, .02 + .02 * h), ...at(a + m * (.05 + .05 * h), .035 + .03 * h)); c.stroke(); }
}
const MW = .1; // half the width of a wide smile
/** the edge of a beard, right half from the middle down to the chin, then mirrored */
function beardPath(c, kind, S) {
  const X = (x) => 512 + x * PX1, Y = (y) => 512 - y * PX1, m = MW * S.mouth, R = kind === 'goatee' ? [[0, -.139], [.045, -.137], [m - .012, -.128], [m + .014, -.140], [m + .012, -.185], [m - .006, -.225], [.074, -.27], [.06, -.34]] : [[0, -.139], [.045, -.137], [m - .012, -.124], [.125, -.112], [.165, -.083], [.2, -.018], [.232, .062], [.262, .08], [.262, -.34]];
  c.beginPath(); const half = (s) => { const P = s > 0 ? R : R.slice().reverse(); P.forEach(([x, y], i) => { const n = P[i + 1]; if (s > 0 && !i) c.moveTo(X(0), Y(y)); if (n) c.quadraticCurveTo(X(s * x), Y(y), X(s * (x + n[0]) / 2), Y((y + n[1]) / 2)); else c.lineTo(X(s * x), Y(y)); }); }; half(1); half(-1); c.closePath();
}
const wild = (k, m) => { const z = sin(k * 12.9898 + m * 78.233) * 43758.5453; return z - Math.floor(z); };
function paintBeard(c, kind, S, C) {
  if (kind === 'moustache') return; const X = (x) => 512 + x * PX1, Y = (y) => 512 - y * PX1, stub = kind === 'stubble'; c.save();
  if (stub) { // a shadow and dots, soft at the edge
    c.save(); c.translate(-2000, 0); c.shadowOffsetX = 2000; c.shadowBlur = 26; c.shadowColor = `rgba(${C.beard},.34)`; c.fillStyle = '#000'; beardPath(c, kind, S); c.fill(); c.restore(); beardPath(c, kind, S); c.clip(); c.fillStyle = `rgba(${C.beardDeep},.42)`;
    for (let k = 0; k < 1500; k++) { const x = (wild(k, 1) - .5) * .5, y = -.34 + .4 * wild(k, 2), r = 1.1 + 1.1 * wild(k, 3); c.fillRect(X(x), Y(y), r, r * 1.5); } c.restore(); return; }
  c.shadowColor = C.line(120, 60, 44, .6); c.shadowBlur = 16; c.fillStyle = `rgb(${C.beard})`; beardPath(c, kind, S); c.fill(); c.shadowColor = 'transparent';
  const hair = (x, y, L, w, col) => { const out = x * 2.2 + (x > 0 ? .1 : -.1); c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(X(x), Y(y)); c.quadraticCurveTo(X(x + out * L * .5), Y(y - L * .6), X(x + out * L * .55 - x * L * .8), Y(y - L)); c.stroke(); };
  c.save(); beardPath(c, kind, S); c.clip(); const L0 = kind === 'full' ? .05 : .026, n = kind === 'full' ? 520 : 620; for (let k = 0; k < n; k++) { const x = (wild(k, 1) - .5) * .54, y = -.31 + .4 * wild(k, 2), q = wild(k, 4); hair(x, y, L0 * (.6 + .8 * wild(k, 3)), kind === 'full' ? 3.4 : 2.4, q < .62 ? `rgba(${C.beardDeep},.5)` : `rgba(${C.beardShine},.42)`); } c.restore();
  // the edge is made of hairs, not of a line
  const m = MW * S.mouth; for (let k = 0; k < 110; k++) { const s = k % 2 ? 1 : -1, t = wild(k, 5), goat = kind === 'goatee', x = goat ? s * (m - .01 + .02 * t) : s * lerp(.05, .215, t), y = goat ? -.135 - .10 * wild(k, 6) : beardLine(abs(x)) - .012; hair(x, y + .010 * wild(k, 7), .016, 2.2, `rgba(${C.beard},.8)`); }
  c.restore();
}
/** Over the upper lip; follows it. */
function moustache(c, kind, S, C, X, Y, mw, my, cl, cr, ms, happy) {
  const big = kind === 'moustache' ? 1 : .8, e = S.noseL - .122, y0 = -.1375 - e * .6;
  for (const s of [1, -1]) { const ce = s > 0 ? cr : cl, xe = s * (max(mw, .055) + .016 * big) + ms, ye = min(ce - .010, my + .02), x = (t) => lerp(s * .004, xe, t), mid = lerp(y0, ye, .45);
    c.beginPath(); c.moveTo(X(s * .002), Y(y0 + .002)); c.bezierCurveTo(X(x(.25)), Y(y0 + .010 * big), X(x(.62)), Y(mid + .016 * big), X(xe), Y(ye)); c.bezierCurveTo(X(x(.8)), Y(ye - .010 * big), X(x(.45)), Y(min(mid, my + .004) - .010 * big), X(s * .002), Y(my + .007)); c.closePath(); c.fillStyle = `rgb(${C.beard})`; c.fill();
    c.save(); c.clip(); for (let k = 0; k < 17; k++) { const t = k / 16, a = x(t * .9), y = lerp(y0, ye, t) + .010; c.strokeStyle = k % 3 ? `rgba(${C.beardDeep},.6)` : `rgba(${C.beardShine},.5)`; c.lineWidth = 2.8; c.beginPath(); c.moveTo(X(a), Y(y)); c.quadraticCurveTo(X(a + s * .010), Y(y - .012), X(a + s * .020), Y(y - .030)); c.stroke(); } c.restore(); }
}
export function drawFace(c, f, blink, look, S, C, base) {
  let [open, squint, lx, ly, bh, bt, ba, br, mw, mc, mo, ms, teeth, happy] = f; mw *= S.mouth; mc *= .5 + .5 * S.mouth; ba += S.arch; const furry = look.beard === 'short' || look.beard === 'full', X = (x) => 512 + x * PX1, Y = (y) => 512 - y * PX1, U = PX1, soft = softOn(c);
  c.setTransform(1, 0, 0, 1, 0, 0); c.lineCap = c.lineJoin = 'round'; c.drawImage(base, 0, 0);
  // mouth numbers first: the cheeks follow the smile
  const my = -.166 - (S.noseL - .122) * .45, M = (x) => X(x + ms), L = -mw, R = mw, cl = my + mc, cr = my + mc + ms * .7, top = my + (mc < 0 ? .010 : 0), bot = top - mo, up = clamp(mc / .027, 0, 1.2);
  if (up > .02) for (const s of [1, -1]) { soft(s * .112, -.079, .040, .025, C.on(255, 232, 206), .55 * up); if (furry) continue; const x0 = s * (.047 + (S.noseW - 1) * .03), y0 = -.108, x1 = s * (mw + .019) + ms, y1 = my + mc - .006;
    for (const [w, a] of [[18, .05], [11, .07], [5, .09]]) { c.strokeStyle = C.line(160, 82, 58, a * up); c.lineWidth = w; c.beginPath(); c.moveTo(X(x0), Y(y0)); c.quadraticCurveTo(X(lerp(x0, x1, .72)), Y(lerp(y0, y1, .28)), X(x1), Y(y1)); c.stroke(); } }
  for (const s of [1, -1]) {
    const z = S.eye, E = (x) => X(s * EX) + s * x * U * z, T = (y) => Y(EY + y * z), w = .0475, o = open * (1 - blink) * (1 - happy);
    const iy = -.011, oy = .001, lid = lerp(-.013, .033, clamp(o, 0, 1.5)), dn = lerp(-.017, -.034 + squint * .014, clamp(o * 1.5, 0, 1));
    const upper = () => c.bezierCurveTo(E(-w + .017), T(lid * 1.06), E(w - .022), T(lid * 1.2), E(w), T(oy)), lower = () => c.bezierCurveTo(E(w - .015), T(dn), E(-w + .03), T(dn * 1.04), E(-w), T(iy));
    c.save(); if (S.tilt) { c.translate(X(s * EX), Y(EY)); c.rotate(-s * S.tilt); c.translate(-X(s * EX), -Y(EY)); }
    if (happy > .5) { c.strokeStyle = '#1e100d'; c.lineWidth = 13; c.beginPath(); c.moveTo(E(-w), T(-.018)); c.bezierCurveTo(E(-w * .55), T(.026), E(w * .5), T(.032), E(w + .003), T(-.012)); c.stroke(); c.lineWidth = 5; for (const [a, b, d, e] of [[w, -.010, w + .012, -.007], [w * .86, .003, w + .006, .010]]) { c.beginPath(); c.moveTo(E(a), T(b)); c.lineTo(E(d), T(e)); c.stroke(); } }
    else {
      c.save(); c.beginPath(); c.moveTo(E(-w), T(iy)); upper(); lower(); c.closePath(); c.fillStyle = '#fdf6ee'; c.fill(); c.clip();
      const cx = E(-.001) + lx * .014 * U, cy = T(-.001 + ly * .011), r = .0305 * U * z;
      let g = c.createRadialGradient(cx, cy + r * .4, r * .1, cx, cy, r); g.addColorStop(0, C.iris[0]); g.addColorStop(.5, C.iris[1]); g.addColorStop(.85, C.iris[2]); g.addColorStop(1, C.iris[3]); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill();
      c.fillStyle = '#0e0605'; c.beginPath(); c.arc(cx, cy, r * .46, 0, 7); c.fill();
      g = c.createLinearGradient(0, T(lid * .9), 0, T(lid * .9 - .024)); g.addColorStop(0, 'rgba(60,26,30,.6)'); g.addColorStop(1, 'rgba(60,26,30,0)'); c.fillStyle = g; c.fillRect(E(0) - 150, T(.08), 300, 320);
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(cx - r * .32, cy - r * .3, r * .24, r * .26, -.4, 0, 7); c.fill(); c.globalAlpha = .75; c.beginPath(); c.arc(cx + r * .4, cy + r * .36, r * .1, 0, 7); c.fill(); c.globalAlpha = 1; c.restore();
      c.strokeStyle = C.line(112, 58, 42, .6); c.lineWidth = 4; c.beginPath(); c.moveTo(E(w), T(oy)); lower(); c.stroke();
      // lid fold
      c.strokeStyle = C.line(140, 74, 50, .5); c.lineWidth = 4.5; c.beginPath(); c.moveTo(E(-w + .010), T(lid * .62 + .010)); c.bezierCurveTo(E(-w + .028), T(lid * 1.02 + .013), E(w - .02), T(lid * 1.12 + .013), E(w + .006), T(oy + .012)); c.stroke();
      // lash line, thicker outside, with a few short natural lashes
      c.fillStyle = '#1d100d'; const lw = S.male ? .55 : 1; c.beginPath(); c.moveTo(E(-w - .001), T(iy - .001)); upper(); c.quadraticCurveTo(E(w + .005 * lw), T(oy + .001), E(w + .009 * lw * lw), T(oy + .005 * lw)); c.bezierCurveTo(E(w - .013), T(lid * 1.2 + .008 * lw), E(-w + .017), T(lid * 1.06 + .006 * lw), E(-w - .001), T(iy - .001)); c.fill();
      c.strokeStyle = '#1d100d'; c.lineWidth = 3; const q0 = (t, a, b, d, e) => (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * d + t ** 3 * e; if (look.beard === 'none' && !S.male) for (let k = 0; k < 4; k++) { const t = .70 + k * .08, x = q0(t, -w, -w + .017, w - .022, w), y = q0(t, iy, lid * 1.06, lid * 1.2, oy) + .003, l = .0062 + .0012 * k; c.beginPath(); c.moveTo(E(x), T(y)); c.quadraticCurveTo(E(x + l * .55), T(y + l * .35), E(x + l * (.6 + .08 * k)), T(y + l * (1.05 - .07 * k))); c.stroke(); }
    }
    c.restore();
    // brow: thick and nearly straight, soft arch in the outer third. Each point keeps its distance from the middle line times the thickness
    const by = EY + .0455 - .006 * S.male + max(0, S.eye - 1) * .034 + bh * .016 + (s < 0 ? br * .017 : 0), ti = .0065 + bt * .013 + S.tilt * -.03, ar = ba * .007 - .001, K = S.brow, B = (x) => X(s * EX) + s * (x + .004) * U, N = (m, y) => Y(by + m + (y - m) * K), bg = c.createLinearGradient(B(-.052), 0, B(-.012), 0); bg.addColorStop(0, `rgba(${C.brow},.25)`); bg.addColorStop(.45, `rgba(${C.brow},.85)`); bg.addColorStop(1, C.browHex); c.fillStyle = bg;
    const m0 = ti - .001, m1 = .006 + ti * .6, m2 = .0125 + ar * .85 + ti * .15, m3 = .015 + ar, m4 = .008 + ar * .75, m5 = -.013 - ti * .4;
    c.beginPath(); c.moveTo(B(-.044), N(m0, -.0085 + ti)); c.bezierCurveTo(B(-.018), N(m1, -.001 + ti * .5), B(.006), N(m2, .006 + ar), B(.026), N(m3, .0075 + ar)); c.quadraticCurveTo(B(.045), N(m4, .005 + ar * .5), B(.064), N(m5, m5));
    c.bezierCurveTo(B(.049), N(m4, .0115 + ar), B(.034), N(m3, .0222 + ar), B(.022), N(m3, .0222 + ar)); c.bezierCurveTo(B(.0), N(m2, .0195 + ar * .7 + ti * .3), B(-.026), N(m1, .0135 + ti * .8), B(-.043), N(m0, .0065 + ti)); c.quadraticCurveTo(B(-.050), N(m0, -.002 + ti), B(-.044), N(m0, -.0085 + ti)); c.fill();
    c.strokeStyle = `rgba(${C.brow},.3)`; c.lineWidth = 2; for (let k = 0; k < 9; k++) { const q = .18 + .82 * k / 8, x = lerp(-.049, .028, q), y = by + ti * (1 - q) + lerp(.002, .016 + ar, q); c.beginPath(); c.moveTo(B(x), Y(y - .006 * K)); c.lineTo(B(x + .003 + .006 * q), Y(y + (.0045 - .001 * q) * K)); c.stroke(); }
  }
  // mouth
  const topL = () => c.bezierCurveTo(M(L * .6), Y(lerp(cl, top, .78)), M(L * .28), Y(top), M(0), Y(top)), topR = () => c.bezierCurveTo(M(R * .28), Y(top), M(R * .6), Y(lerp(cr, top, .78)), M(R), Y(cr));
  const botC = (e) => c.bezierCurveTo(M(R * .84), Y(lerp(cr, bot, .74) - e), M(R * .52), Y(bot - e * 1.1), M(0), Y(bot - e * 1.1)), botD = (e) => c.bezierCurveTo(M(L * .5), Y(bot - e * 1.1), M(L * .84), Y(lerp(cl, bot, .74) - e), M(L), Y(cl));
  if (!furry && look.beard !== 'goatee') soft(ms, bot - .027, .045, .012, C.on(188, 104, 76), .5);
  if (mo > .004) {
    c.fillStyle = C.lip; c.beginPath(); c.moveTo(M(L - .002), Y(cl)); c.bezierCurveTo(M(L * .6), Y(lerp(cl, top, .8) + .006), M(-.03), Y(top + .0105), M(-.010), Y(top + .0105)); c.quadraticCurveTo(M(0), Y(top + .007), M(.010), Y(top + .0105)); c.bezierCurveTo(M(.03), Y(top + .0105), M(R * .6), Y(lerp(cr, top, .8) + .006), M(R + .002), Y(cr)); botC(S.male ? .008 : .0115); botD(S.male ? .008 : .0115); c.fill();
    c.save(); c.beginPath(); c.moveTo(M(L), Y(cl)); topL(); topR(); botC(0); botD(0); c.closePath(); c.fillStyle = '#5c1820'; c.fill(); c.clip();
    if (mo > .045) { c.fillStyle = '#df7074'; c.beginPath(); c.ellipse(M(0), Y(bot - .003), mw * .55 * U, mo * .34 * U, 0, 0, 7); c.fill(); }
    if (teeth > .05) { const h = min(.034, mo * .93) * teeth, tw = .86; c.fillStyle = '#fffaf0'; c.beginPath(); c.moveTo(M(L * tw), Y(cl + .02)); c.lineTo(M(R * tw), Y(cr + .02)); c.lineTo(M(R * tw), Y(lerp(cr, top, .45) - h * .25)); c.bezierCurveTo(M(R * .72), Y(lerp(cr, top, .82) - h * .8), M(R * .35), Y(top - h), M(0), Y(top - h)); c.bezierCurveTo(M(L * .35), Y(top - h), M(L * .72), Y(lerp(cl, top, .82) - h * .8), M(L * tw), Y(lerp(cl, top, .45) - h * .25)); c.fill();
      c.strokeStyle = 'rgba(190,158,144,.24)'; c.lineWidth = 2; for (const q of [-.43, -.21, 0, .21, .43]) { c.beginPath(); c.moveTo(M(mw * q), Y(top + .02)); c.lineTo(M(mw * q * .985), Y(top - h + .002)); c.stroke(); } }
    c.restore(); soft(ms, bot - .0075, .024, .004, C.on(255, 214, 200), .7);
  } else { c.fillStyle = C.lipShut; c.beginPath(); c.ellipse(M(0), Y(top - .0085), mw * .5 * U, .0085 * U, 0, 0, 7); c.fill(); c.strokeStyle = C.mouthLine; c.lineWidth = 8; c.beginPath(); c.moveTo(M(L), Y(cl)); topL(); topR(); c.stroke(); }
  if (look.beard !== 'none' && look.beard !== 'stubble') moustache(c, look.beard, S, C, X, Y, mw, my, cl, cr, ms, happy);
}
