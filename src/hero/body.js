// Body, five outfits with their canvases, and the moving skirt.
import { mergeGeometries } from '../../vendor/jsm/utils/BufferGeometryUtils.js';
import { canvasTex, clamp, lerp } from '../shared/look.js';
import { sin, cos, exp, abs, max, min, PI, TAU, hypot, V, sstep, col, NC, SKA, SKR, SK0, SKL, grid, blob, tube, finger, skin, loft, bend, table } from './geo.js';
import { shadeOf } from './look.js';

// ------------------------------------------------------------------ body
// the material holds the skin colour; these are shades of it
const SKIN = col(0xffffff), SKIN_D = shadeOf('#e5ab86'), SKIN_P = shadeOf('#eca384');
const two = (a, b, y, h) => (p) => { const w = sstep(y + h, y - h, p.y); return [a, 1 - w, b, w]; }; // a above y, b below
// The male body: the same parts, bent. Shoulders and chest wider, waist and hips straight, thicker neck, arms and calves.
export const ARM_OUT = .05; // how far his arms move out, bones too
const TS = [[1.09, 1.36, 1.32], [1.05, 1.28, 1.14], [1.0, 1.32, 1.13], [.93, 1.30, 1.13], [.86, 1.16, 1.05], [.79, 1.0, .98], [.73, .97, .97], [.6, .95, .96]], tsx = table(TS), tsz = table(TS, 2), AK = table([[1.07, 1.08], [.95, 1.24], [.86, 1.2], [.8, 1.15], [.68, 1.2], [.61, 1.12]]), PX = table([[.75, .96], [.66, .93], [.5, .92], [.36, .90], [.3, .96], [.1, .98]]), LK = table([[.5, 1.04], [.32, 1.06], [.22, 1.16], [.1, 1.12]]);
const MALE = {
  none: (p) => p,
  neck: (p) => { const k = lerp(1.15, 1.62, sstep(1.045, 1.085, p.y)) - .14 * sstep(1.12, 1.2, p.y); p.x *= k; p.z *= k; return p; },
  torso: (p) => { const y = p.y; p.y += .012 * sstep(.06, .14, abs(p.x)) * sstep(.94, 1.02, y); p.x *= tsx(y); p.z *= tsz(y); return p; },
  shirt: (p) => { const y = p.y, k = sstep(.84, .75, y); MALE.torso(p); p.x *= 1 + .07 * k; p.z *= 1 + .09 * k; p.y -= .05 * k; return p; }, // worn over the trousers
  arm: (p) => { const s = p.x < 0 ? -1 : 1, k = AK(p.y), x0 = s * lerp(.158, .18, sstep(1.0, .62, p.y)); p.x = x0 + (p.x - x0) * k + s * ARM_OUT; p.z *= k; if (p.y < .605) p.y = .605 + (p.y - .605) * 1.1; return p; },
  leg: (p) => { const s = p.x < 0 ? -1 : 1, k = LK(p.y); p.x = s * .095 + (p.x - s * .095) * k; p.z *= k; return p; },
  pants: (p) => { const k = PX(p.y); p.x *= k; p.z *= lerp(1, k, .7); return p; },
};
export function buildBody(male = false) {
  const parts = [], inked = [], add = (g, w, c, i = true) => { skin(g, w, c); if (male) bend(g, MALE[zone]); parts.push(g); if (i) inked.push(g); return g; }, tc = col(0); let zone = 'neck';
  // neck
  add(loft([[1.2, .05, .05, 0, -.01], [1.13, .05, .05, 0, -.008], [1.07, .058, .055], [1.03, .075, .06]], 18, 6), two('head', 'chest', 1.12, .05), (p) => tc.copy(SKIN).lerp(SKIN_D, sstep(1.1, 1.16, p.y) * .75));
  for (const s of [-1, 1]) { const S = s < 0 ? 'R' : 'L', arm = 'arm' + S, fore = 'fore' + S, hand = 'hand' + S; zone = 'arm';
    // arm, wrist to shoulder in one piece
    add(loft([[1.0, .04, .04, s * .16], [.92, .0465, .0475, s * .166], [.86, .043, .044, s * .17], [.8, .039, .041, s * .173, -.002], [.75, .0405, .042, s * .175], [.68, .034, .036, s * .178], [.62, .0275, .03, s * .18], [.585, .026, .032, s * .18]], 14, 18), two(arm, fore, .8, .05), (p) => tc.copy(SKIN).lerp(SKIN_P, .25 * exp(-(((p.y - .8) / .03) ** 2))));
    // hand
    const hx = s * .18; add(blob(V(hx, .56, 0), V(.029, .05, .046), 14, 10), (p) => { const w = sstep(.62, .59, p.y); return [fore, 1 - w, hand, w]; }, SKIN);
    if (s < 0) { // fist, round a grip that runs along z
      const gx = hx + .03, gy = .548; for (let k = 0; k < 4; k++) { const z = .0375 - k * .0245, R = .0375 - (k === 3 ? .004 : 0), pts = []; for (let i = 0; i <= 7; i++) { const a = PI * (.86 + 1.36 * i / 7); pts.push(V(gx + cos(a) * R * 1.02, gy + sin(a) * R, z)); } add(tube(pts, finger(.0158 - (k === 3 ? .002 : 0)), 14, 8), hand, SKIN); }
      add(tube([[gx - .032, gy + .04, .005], [gx - .018, gy + .058, .045], [gx - .008, gy + .062, .09], [gx - .008, gy + .078, .132]], (t) => finger(.0198)(t) * (1 + .12 * sin(t * 9 - 3)), 14, 9), 'thumbR', (p) => tc.copy(SKIN).lerp(SKIN_P, .4 * sstep(.09, .115, p.z)));
    } else { // relaxed open hand
      for (let k = 0; k < 4; k++) { const z = .033 - k * .0225, L = [.06, .068, .064, .05][k]; add(tube([[hx, .535, z * .9], [hx - .001, .515, z], [hx - .008, .515 - L * .6, z * 1.06], [hx - .024, .515 - L, z * 1.04]], finger(.0142 - (k === 3 ? .0015 : 0)), 12, 8), hand, SKIN); }
      add(tube([[hx - .004, .59, .025], [hx - .008, .57, .05], [hx - .012, .545, .066], [hx - .016, .52, .069]], finger(.0155), 12, 8), hand, SKIN);
    }
    // leg
    zone = 'leg';
    const lx = s * .095, thigh = 'thigh' + S, shin = 'shin' + S, foot = 'foot' + S;
    add(loft([[.52, .064, .066, lx], [.42, .06, .062, lx], [.35, .053, .056, lx, .003], [.31, .05, .053, lx, .003], [.25, .0515, .056, lx, -.008], [.19, .045, .05, lx, -.007], [.12, .0345, .038, lx, -.004], [.07, .033, .038, lx, -.004], [.035, .034, .042, lx]], 16, 20), (p) => { const k = sstep(.38, .29, p.y), f = sstep(.11, .06, p.y); return [thigh, 1 - k, shin, k * (1 - f), foot, k * f]; }, (p) => tc.copy(SKIN).lerp(SKIN_P, .35 * exp(-(((p.y - .335) / .03) ** 2)) * sstep(0, .05, p.z)));
    add(blob(V(lx, .036, .028), V(.043, .04, .098), 18, 14, (p) => { const f = (p.z + .06) / .19; p.x = lx + (p.x - lx) * (.8 + .32 * sstep(.2, .8, f)) - s * .006 * sstep(.4, 1, f); if (p.y > .036) p.y -= .02 * sstep(.4, 1, f) * (p.y - .036) / .04; p.y = max(p.y, .004 + .012 * sstep(.006, .0, p.y) * 0); }), foot, SKIN);
    for (let k = 0; k < 5; k++) { const r = [.0195, .0145, .0138, .0128, .0118][k], x = lx - s * (.03 - [0, .024, .043, .06, .0745][k]), z = [.122, .125, .119, .11, .098][k]; add(blob(V(x, r * .95, z), V(r * .95, r * .95, r * 1.25), 9, 7), foot, k ? SKIN : () => tc.copy(SKIN).lerp(SKIN_P, .15)); }
  }
  return { geo: mergeGeometries(parts), ink: inked };
}

// ------------------------------------------------------------------ denim shorts
function paintDenim(c, w) {
    c.fillStyle = '#5b8ac6'; c.fillRect(0, 0, w, w); let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 5200; i++) { c.strokeStyle = R() > .5 ? 'rgba(190,215,245,.13)' : 'rgba(35,60,120,.13)'; c.lineWidth = 1 + R() * 1.5; const x = R() * w, y = R() * w, l = 6 + R() * 18; c.beginPath(); c.moveTo(x, y); c.lineTo(x + l * .35, y + l); c.stroke(); }
    const fade = (x, y, rx, ry, a) => { c.save(); c.translate(x, y); c.scale(rx, ry); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(178,208,242,${a})`); g.addColorStop(1, 'rgba(178,208,242,0)'); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); };
    const seam = (f) => { c.setLineDash([]); c.strokeStyle = 'rgba(38,62,118,.75)'; c.lineWidth = 6; c.beginPath(); f(0); c.stroke(); c.strokeStyle = '#f0c47e'; c.lineWidth = 4.5; c.setLineDash([13, 8]); c.beginPath(); f(9); c.stroke(); c.setLineDash([]); };
    // upper half: hips. x: 0 = middle of the back, 512 = front, 1024 = back again
    c.fillStyle = '#4d7ab5'; c.fillRect(0, 0, w, 74); seam((o) => { c.moveTo(0, 74 + o); c.lineTo(w, 74 + o); }); c.strokeStyle = '#f0c47e'; c.lineWidth = 4; c.setLineDash([13, 8]); c.beginPath(); c.moveTo(0, 16); c.lineTo(w, 16); c.stroke(); c.setLineDash([]);
    for (const x of [60, 330, 694, 964]) { c.fillStyle = '#6f9ed8'; c.fillRect(x - 11, 4, 22, 82); c.strokeStyle = '#2d4a86'; c.lineWidth = 3; c.strokeRect(x - 11, 4, 22, 82); }
    seam((o) => { c.moveTo(512 + o, 80); c.lineTo(512 + o, 512); }); seam((o) => { c.moveTo(556 + o, 80); c.lineTo(556 + o, 170); c.quadraticCurveTo(552 + o, 222, 512, 236); }); seam((o) => { c.moveTo(o, 80); c.lineTo(o, 512); });
    for (const m of [1, -1]) { const X = (x) => 512 + m * x; seam((o) => { c.moveTo(X(128 - o), 80); c.bezierCurveTo(X(135 - o), 190 + o, X(180), 232 + o, X(262), 236 + o); }); seam((o) => { c.moveTo(X(262 + o), 80); c.lineTo(X(262 + o), 512); });
      const px = X(382); c.save(); c.translate(px, 98); c.fillStyle = '#6897d2'; c.beginPath(); c.moveTo(-66, 0); c.lineTo(66, 0); c.lineTo(63, 112); c.lineTo(0, 138); c.lineTo(-63, 112); c.closePath(); c.fill(); c.strokeStyle = 'rgba(38,62,118,.8)'; c.lineWidth = 6; c.stroke(); c.scale(.87, .9); c.translate(0, 9); c.strokeStyle = '#f0c47e'; c.lineWidth = 5; c.setLineDash([13, 8]); c.stroke(); c.setLineDash([]); c.beginPath(); c.moveTo(-68, 26); c.lineTo(68, 26); c.stroke(); c.restore(); }
    c.fillStyle = '#d98f45'; c.beginPath(); c.arc(530, 42, 17, 0, 7); c.fill(); c.strokeStyle = '#8c4f1c'; c.lineWidth = 4; c.stroke();
    // lower half: a leg
    fade(512, 800, 170, 150, .4); fade(0, 810, 170, 140, .3); fade(1024, 810, 170, 140, .3); seam((o) => { c.moveTo(256 + o, 512); c.lineTo(256 + o, 1024); }); seam((o) => { c.moveTo(768 + o, 512); c.lineTo(768 + o, 1024); });
    c.fillStyle = '#9dc1e8'; c.fillRect(0, 878, w, 62); c.fillStyle = '#e8f1fb'; for (let x = 0; x < w; x += 7) c.fillRect(x, 916 - R() * 22, 5, 40); c.strokeStyle = '#3f67a8'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 876); c.lineTo(w, 876); c.stroke(); c.fillStyle = '#2f4c85'; c.fillRect(0, 942, w, 82);
}
// ------------------------------------------------------------------ outfits. One mapped mesh each: top, sleeves, shorts or skirt
// Canvas 1024x2048. y 0-512: the top, once round the body (x 512 = front). Below it: left a sleeve, right plain colours and the collar. y 1024-2048: shorts, or skirt.
const TEE = [[1.088, .07, .062], [1.076, .084, .07], [1.055, .118, .078], [1.028, .152, .088], [.985, .168, .1], [.93, .168, .108, 0, .004], [.87, .163, .112, 0, .005], [.82, .164, .114, 0, .004], [.785, .172, .12, 0, .002], [.757, .172, .12], [.742, .158, .108], [.75, .14, .09]];
const teeAt = (y, k) => { let i = 0; while (i < 9 && TEE[i + 1][0] > y) i++; const a = TEE[i], b = TEE[i + 1]; return lerp(a[k] ?? 0, b[k] ?? 0, clamp((a[0] - y) / (a[0] - b[0]), 0, 1)); };
const topY = (y) => clamp((1.09 - y) / .35, .004, .996) * 512, slY = (y) => 516 + clamp((1.07 - y) / .19, 0, 1) * 248, skY = (y) => 1028 + clamp((.76 - y) / .42, 0, 1) * 504;
const swatch = (k) => () => [(544 + 64 * k) / 1024, 1 - 640 / 2048];
const SKIRT = [[.757, .166, .116], [.742, .174, .124], [.68, .196, .15], [.6, .217, .176], [.5, .239, .199], [.42, .255, .215], [.354, .268, .228], [.343, .266, .226], [.35, .257, .217], [.5, .228, .188], [.68, .185, .14], [.742, .162, .112]];

export function buildCloth(id, male = false) {
  const parts = [], inked = [], add = (g, w, i = true) => { skin(g, w); if (male) bend(g, MALE[add.zone]); parts.push(g); if (i) inked.push(g); return g; }, dress = id === 'sail' && !male; add.zone = id === 'sail' ? 'shirt' : 'torso';
  const teeW = (p) => { const h = sstep(.86, .75, p.y), c = sstep(.84, .95, p.y), sh = sstep(.08, .16, abs(p.x)) * sstep(.93, 1.02, p.y) * .75; return [p.x < 0 ? 'clavR' : 'clavL', c * sh, 'chest', c * (1 - sh), 'spine', max(0, 1 - c - h), 'hips', h]; };
  if (id === 'corn') cob(add, teeW); else add(loft(TEE, 38, 26, { pw: 2.1, uv: (u, v, p) => [u, 1 - topY(p.y) / 2048], mod: (p, u) => { const k = sstep(.95, .8, p.y) * sstep(.735, .77, p.y), a = TAU * u, r = 1 + k * (.018 * sin(a * 9 + p.y * 30) + .012 * sin(a * 5 - p.y * 22)); p.x *= r; p.z *= r; } }), teeW);
  const uvAll = (g, f) => { const t = g.attributes.uv, q = f(); for (let i = 0; i < t.count; i++) t.setXY(i, q[0], q[1]); return g; };
  if (id !== 'sail' && id !== 'corn') add(uvAll(tube(Array.from({ length: 17 }, (_, i) => V(-sin(TAU * i / 16) * .073, 1.086 + .008 * cos(TAU * i / 16), -cos(TAU * i / 16) * .066)), () => .0085, 32, 6), swatch(0)), 'chest', false);
  for (const s of [-1, 1]) { const S = s < 0 ? 'R' : 'L', sw = (p) => { const w = sstep(1.06, .99, p.y) * .85 + .15; return ['clav' + S, 1 - w, 'arm' + S, w]; }; add.zone = 'arm';
    if (id === 'tiger' && !male) add(loft([[1.05, .004, .004, s * .13], [1.044, .024, .030, s * .134], [1.02, .043, .05, s * .143], [.98, .052, .056, s * .155], [.93, .051, .053, s * .164], [.89, .046, .048, s * .168], [.87, .038, .04, s * .17]], 18, 11, { uv: swatch(1) }), sw); // bare shoulder
    else add(loft([[1.066, .004, .004, s * .13], [1.06, .03, .036, s * .135], [1.03, .054, .06, s * .146], [.98, .061, .066, s * .158], [.92, .066, .069, s * .168], [.893, .067, .07, s * .171], [.885, .061, .064, s * .171], [.9, .05, .05, s * .17]], 20, 14, { uv: (u, v, p) => [.004 + u * .49, 1 - slY(p.y) / 2048] }), sw); }
  add.zone = 'torso'; if (id === 'sail') collar(add); if (dress) skirtParts(add, uvAll); else if (id === 'overalls') dungarees(add, uvAll); else if (id === 'corn') husk(add, uvAll); else shorts(add, uvAll, 1, 1, id !== 'sail');
  return { geo: mergeGeometries(parts), ink: inked };
}
/** Knee-length shorts. full = denim with seams and threads; else plain, a little slimmer, to go under the dress. */
function shorts(add, uvAll, full, slim = .8, frayed = true) {
  add.zone = 'pants';
  const f = full ? 1 : slim, thin = (rows, g = f) => rows.map(([y, a, b, x = 0]) => [y, a * g, b * g, x * lerp(1, .93, full ? 0 : 1)]), d = full ? 1 : .62;
  add(loft(thin([[.75, .148, .098], [.756, .164, .113], [.73, .167, .117], [.69, .175, .123], [.66, .179, .125], [.64, .165, .108], [.615, .12, .07], [.6, .06, .03], [.597, .003, .003]], full ? 1 : .92), 40 * d, 22 * d, { pw: 2.2, uv: full ? (u, v) => [u, .5 - .25 * clamp((v - .11) / .8, 0, .99)] : swatch(2) }), (p) => { const k = sstep(.64, .54, p.y) * .5 * sstep(.02, .1, abs(p.x)); return ['hips', 1 - k, p.x < 0 ? 'thighR' : 'thighL', k]; });
  for (const s of [-1, 1]) { const S = s < 0 ? 'R' : 'L';
    add(loft(thin([[.72, .004, .004, s * .085], [.7, .065, .09, s * .086], [.655, .0885, .1195, s * .09], [.6, .0955, .1285, s * .093], [.5, .101, .126, s * .1], [.425, .105, .121, s * .106], [.368, .109, .12, s * .11], [.357, .106, .116, s * .11], [.362, .098, .106, s * .108], [.42, .06, .064, s * .098]]), 30 * d, 26 * d, { pw: 2.9, uv: full ? (u, v) => [u, .25 - .25 * clamp(v / .95, .02, .98)] : swatch(2),
      mod: (p, u) => { const k = sstep(.55, .38, p.y), r = 1 + k * .022 * sin(TAU * u * 5 + s); p.x = s * .1 + (p.x - s * .1) * r; p.z *= r; if (s * p.x < .003) p.x = s * .003; } }), (p) => { const k = sstep(.67, .56, p.y); return ['hips', 1 - k, 'thigh' + S, k]; });
    if (full && frayed) for (let i = 0; i < 26; i++) { const a = TAU * (i + .3 * sin(i * 7)) / 26, l = .014 + .012 * abs(sin(i * 12.9)), px = max(.006, .11 + sin(a) * .106), pz = cos(a) * .116; add(uvAll(tube([[s * px, .364, pz], [s * (px + .003 * sin(i * 3)), .364 - l * .5, pz * 1.02], [s * (px + .008 * sin(i * 5)), .364 - l, pz * 1.03]], (q) => .0036 * (1 - q * .6), 2, 3), () => [.5, .045]), 'thigh' + S, false); } } // frayed threads
}
/** shirt collar: folded down, open in front, with two points */
function collar(add) { add(grid(34, 5, (u, v, p) => { const a = lerp(.3, TAU - .3, u), e = min(a, TAU - a) - .3, drop = .034 + .03 * exp(-((e / .4) ** 2)), y = 1.098 - drop * v ** 1.2, rx = max(.071, teeAt(y - .004, 1)) + .008 + .01 * sin(PI * v), rz = max(.063, teeAt(y - .004, 2)) + .010 + .01 * sin(PI * v); p.set(sin(a) * rx, y, cos(a) * rz); }, { uv: (u, v) => [.51 + .48 * u, 1 - lerp(784, 1008, v) / 2048] }), 'chest'); }
function skirtParts(add, uvAll) {
  shorts(add, uvAll, 0);
  const col2 = (p) => { const a = (Math.atan2(p.x, p.z) + TAU) % TAU / TAU * NC, i = Math.floor(a) % NC, f = a - Math.floor(a), j = (i + 1) % NC, h = sstep(.725, .752, p.y), l = sstep(.57, .46, p.y), w = []; if (h > 0) w.push('hips', h); for (const [n, q] of [[i, 1 - f], [j, f]]) { if (q * (1 - h) * (1 - l) > 0) w.push('sk' + n, q * (1 - h) * (1 - l)); if (q * l > 0) w.push('sl' + n, q * l); } return w; };
  const inner = swatch(3)(); add(loft(SKIRT, 60, 24, { uv: (u, v, p) => (v < 7.2 / 11 ? [u, 1 - skY(p.y) / 2048] : inner), mod: (p, u) => { const k = sstep(.74, .42, p.y), a = TAU * u, r = 1 + k * (.045 * cos(a * 9) + .016 * sin(a * 5 + 1)); p.x *= r; p.z *= r; } }), col2);
  // waist tie, bow at the back
  add(loft([[.778, .166, .116], [.773, .179, .128], [.755, .182, .131], [.737, .181, .13], [.731, .168, .118]], 34, 6, { pw: 2.1, uv: swatch(4) }), 'hips');
  const z = -.142, flat = (g, k, o) => { const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, o + (P.getZ(i) - o) * k); return g; };
  add(uvAll(blob(V(0, .756, z), V(.02, .021, .017), 10, 8), swatch(4)), 'hips');
  for (const s of [-1, 1]) { add(uvAll(flat(tube([[0, .757, z], [s * .042, .786, z - .008], [s * .084, .79, z - .004], [s * .09, .757, z], [s * .046, .748, z - .006], [0, .755, z]], () => .0125, 16, 7), .75, z), swatch(4)), 'hips');
    add(uvAll(flat(tube([[s * .004, .75, z], [s * .022, .69, z - .034], [s * .034, .62, z - .062], [s * .04, .555, z - .086]], (t) => .008 + .007 * t, 9, 7), .9, z), swatch(4)), (p) => { const k = sstep(.75, .69, p.y), l = sstep(.57, .46, p.y); return l > 0 ? ['sk5', 1 - l, 'sl5', l] : ['hips', 1 - k, 'sk5', k]; }); }
}

const LEG = [[.70, .06, .08, .086], [.655, .0885, .117, .09], [.6, .0955, .122, .093], [.5, .094, .110, .097], [.42, .088, .100, .098], [.335, .083, .094, .098], [.25, .080, .091, .098], [.19, .080, .091, .098], [.178, .088, .099, .098], [.125, .089, .1, .098], [.115, .084, .095, .098], [.13, .058, .064, .098]], legY = (y) => 1540 + clamp((.7 - y) / .59, 0, 1) * 500;
/** Dungarees: bib and straps are painted on the tee, long legs with turned-up ends. */
function dungarees(add, uvAll) {
  add.zone = 'pants';
  add(loft([[.752, .150, .100], [.758, .168, .117], [.73, .172, .121], [.69, .178, .126], [.66, .180, .126], [.64, .165, .108], [.615, .12, .07], [.6, .06, .03], [.597, .003, .003]], 40, 20, { pw: 2.2, uv: (u, v) => [u, .5 - .24 * clamp((v - .11) / .8, 0, .99)] }), (p) => { const k = sstep(.64, .54, p.y) * .5 * sstep(.02, .1, abs(p.x)); return ['hips', 1 - k, p.x < 0 ? 'thighR' : 'thighL', k]; });
  for (const s of [-1, 1]) { const S = s < 0 ? 'R' : 'L';
    add(loft(LEG.map(([y, a, b, x]) => [y, a, b, s * x]), 28, 30, { pw: 2.5, uv: (u, v, p) => [u, 1 - (v > .93 ? 2044 : legY(p.y)) / 2048], mod: (p, u) => { const k = sstep(.45, .3, p.y) * .02, r = 1 + k * sin(TAU * u * 4 + p.y * 40 + s); p.x = s * .098 + (p.x - s * .098) * r; p.z *= r; if (s * p.x < .003) p.x = s * .003; } }), (p) => { const k = sstep(.67, .56, p.y), q = sstep(.39, .28, p.y); return k < 1 ? ['hips', 1 - k, 'thigh' + S, k] : ['thigh' + S, 1 - q, 'shin' + S, q]; });
    add.zone = 'torso'; const z = teeAt(.965, 2) + .004; add(uvAll(blob(V(s * .078, .968, z - .008), V(.021, .021, .011), 12, 8), swatch(1)), 'chest', false); add(uvAll(blob(V(s * .078, .968, z + .002), V(.010, .010, .006), 8, 6), swatch(3)), 'chest', false); add.zone = 'pants'; }
}
// The cob: kernels all round, wide in the middle, round below
const COB = [[1.09, .068, .060], [1.078, .092, .076], [1.05, .134, .092], [1.0, .168, .112, 0, .002], [.93, .184, .130, 0, .004], [.86, .196, .144, 0, .004], [.79, .204, .152, 0, .003], [.72, .206, .155], [.66, .199, .149], [.615, .178, .132], [.585, .130, .094], [.578, .05, .04], [.578, .003, .003]], cobY = (y) => 4 + clamp((1.09 - y) / .515, 0, 1) * 504;
const cob = (add, w) => add(loft(COB, 48, 26, { uv: (u, v, p) => [u, 1 - cobY(p.y) / 2048], mod: (p, u) => { const r = 1 + .010 * cos(u * TAU * 20); p.x *= r; p.z *= r; } }), (p) => { const q = w(p); return q; });
/** A leaf along a path of points; half = half width; flat, closed, a little folded in the middle. side = direction of its width */
function leaf(pts, side, half, w, add) {
  const n = pts.length - 1; add(grid(10, 12, (u, v, p) => { const f = v * n, i = min(n - 1, Math.floor(f)), t = f - i, a = TAU * u, W = half * sin(PI * clamp(.16 + .84 * v, 0, 1)) ** .75, c = cos(a), up = pts[min(n, i + 1)].clone().sub(pts[i]).cross(side).normalize(); p.copy(pts[i]).lerp(pts[i + 1], t).addScaledVector(side, c * W).addScaledVector(up, sin(a) * .008 - .10 * abs(c) * W); }, { flip: true, uv: (u, v) => [.75 + .22 * cos(TAU * u), 1 - lerp(776, 1016, v) / 2048] }), w);
}
function husk(add, uvAll) {
  shorts(add, uvAll, 0, .9); add.zone = 'none';
  SKA.forEach((a, i) => { const s = sin(a), c = cos(a), side = V(c, 0, -s), R = (y, o) => V(s * (SKR[i] + o), y, c * (SKR[i] + o)), L = i % 2 ? .03 : 0; // husk leaves hang from the waist and move like a skirt
    leaf([R(.745, .024), R(.69, .042), R(.61, .062), R(.52, .084), R(.44 + L, .112), R(.385 + L, .158)], side, .078, (p) => { const h = sstep(.70, .74, p.y), l = sstep(.57, .46, p.y); return h > 0 ? (h < 1 ? ['hips', h, 'sk' + i, 1 - h] : ['hips', 1]) : l > 0 ? (l < 1 ? ['sk' + i, 1 - l, 'sl' + i, l] : ['sl' + i, 1]) : ['sk' + i, 1]; }, add); });
  add.zone = 'torso'; for (let i = 0; i < 9; i++) { const a = TAU * (i + .5) / 9, s = sin(a), c = cos(a), side = V(c, 0, -s), big = i % 2 ? 1 : .86, R = (x, y) => V(s * x * 1.12, y, c * x * .94); // a collar of leaves
    leaf([R(.064, 1.088), R(.10, 1.105), R(.15, 1.092), R(.15 + .052 * big, 1.045), R(.15 + .078 * big, .985)], side, .052, (p) => { const k = sstep(.09, .19, abs(p.x)) * .6; return k > 0 ? ['chest', 1 - k, p.x < 0 ? 'clavR' : 'clavL', k] : ['chest', 1]; }, add); }
}
function paintOveralls(c, w, { sw, clip, angle }) {
  const M = '#e5a218', D = '#bd7d0c', L = '#f6c04a', ST = '#fff0c4', NV = '#24407a', CR = '#fff6e4'; c.fillStyle = CR; c.fillRect(0, 0, w, 512); c.fillStyle = NV;
  for (let y = 1.075; y > .72; y -= .044) c.fillRect(0, topY(y), w, topY(y - .021) - topY(y)); c.fillStyle = CR; c.fillRect(0, 512, 512, 512); c.fillStyle = NV; for (let y = 1.06; y > .88; y -= .044) c.fillRect(0, slY(y), 512, slY(y - .021) - slY(y)); c.fillStyle = CR; c.fillRect(0, slY(.900), 512, 200);
  sw(NV, '#fff1c9', D, '#c98a1c', M);
  const F = (x, y) => 512 + Math.sign(x) * angle(y, abs(x)), B = (x, y) => { const q = 1024 - angle(y, abs(x)); return x > 0 ? q : 1024 - q; }; // canvas x on the front and back
  const line = (P, col, lw, dash) => { c.strokeStyle = col; c.lineWidth = lw; c.setLineDash(dash ? [12, 8] : []); c.beginPath(); P.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.stroke(); c.setLineDash([]); };
  const patch = (P) => { c.fillStyle = M; c.beginPath(); P.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.closePath(); c.fill(); };
  for (const s of [1, -1]) { // straps: up from the bib, over the shoulder, crossed on the back
    const up = [[F(s * .078, .97), topY(.97)], [F(s * .082, 1.02), topY(1.02)], [F(s * .088, 1.05), topY(1.05)], [512 + s * 190, topY(1.066)], [512 + s * 330, topY(1.066)]], dn = [[s > 0 ? 512 + 330 : 512 - 330, topY(1.066)], [B(s * .088, 1.05), topY(1.05)], [B(s * .06, .98), topY(.98)]];
    for (const [col, lw, dash] of [[D, 50], [M, 42], [ST, 3, 1]]) { line(up, col, lw, dash); line(dn, col, lw, dash); }
    const x0 = s > 0 ? 1024 : 0, x1 = B(s * .06, .98); for (const [col, lw, dash] of [[D, 50], [M, 42], [ST, 3, 1]]) line([[x1, topY(.98)], [x0, topY(.915)], [x0 + s * (1024 - (s > 0 ? x1 : 1024 - x1)) * .0 + (s > 0 ? 1 : -1) * 60, topY(.86)]], col, lw, dash); }
  // bib in front, low at the sides and back
  const bib = [], side = (s) => [[F(s * .098, .985), topY(.985)], [F(s * .108, .93), topY(.93)], [F(s * .135, .885), topY(.885)], [512 + s * 235, topY(.855)], [512 + s * 330, topY(.862)], [512 + s * 430, topY(.888)], [512 + s * 512, topY(.90)]]; const Rr = side(1), Ll = side(-1).reverse(); bib.push(...Ll, ...Rr);
  patch([...bib, [1024, 512], [0, 512]]); line(bib, D, 8); line(bib.map(([x, y]) => [x, y + 13]), ST, 3.5, 1);
  // a pocket with a bean on it
  const px = angle(.86, .062); c.fillStyle = L; c.beginPath(); c.moveTo(512 - px, topY(.925)); c.lineTo(512 + px, topY(.925)); c.lineTo(512 + px * .96, topY(.845)); c.lineTo(512, topY(.825)); c.lineTo(512 - px * .96, topY(.845)); c.closePath(); c.fill(); c.strokeStyle = D; c.lineWidth = 5; c.stroke(); line([[512 - px, topY(.912)], [512 + px, topY(.912)]], ST, 3.5, 1);
  c.strokeStyle = '#4c9a34'; c.lineWidth = 17; c.beginPath(); c.moveTo(512 - px * .5, topY(.862)); c.quadraticCurveTo(512, topY(.846), 512 + px * .5, topY(.895)); c.stroke(); c.strokeStyle = '#86d35c'; c.lineWidth = 6; c.stroke();
  // trousers
  c.fillStyle = M; c.fillRect(0, 1024, w, 1024); for (let k = 0; k < 2600; k++) { c.strokeStyle = k % 2 ? 'rgba(255,224,140,.16)' : 'rgba(140,84,0,.13)'; c.lineWidth = 1.6; const x = (k * 97.3) % w, y = 1024 + (k * 61.7) % 1024; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 5, y + 13); c.stroke(); }
  c.fillStyle = D; c.globalAlpha = .55; c.fillRect(0, 1024, w, 26); c.globalAlpha = 1; line([[0, 1056], [w, 1056]], ST, 4, 1); for (const x of [2, 512, 1022]) line([[x, 1050], [x, 1530]], D, 6);
  for (const s of [1, -1]) { line([[512 + s * 250, 1050], [512 + s * 250, 1530]], D, 6); line([[512 + s * 238, 1056], [512 + s * 238, 1530]], ST, 3.5, 1); c.strokeStyle = D; c.lineWidth = 7; c.beginPath(); c.moveTo(512 + s * 130, 1052); c.quadraticCurveTo(512 + s * 145, 1180, 512 + s * 250, 1200); c.stroke();
    c.fillStyle = L; const x = 512 + s * 390; c.fillRect(x - 64, 1090, 128, 150); c.strokeStyle = D; c.lineWidth = 6; c.strokeRect(x - 64, 1090, 128, 150); line([[x - 60, 1114], [x + 60, 1114]], ST, 3.5, 1); }
  for (const x of [256, 768]) { line([[x, 1536], [x, legY(.18)]], D, 6); line([[x + 13, 1536], [x + 13, legY(.18)]], ST, 3.5, 1); }
  c.fillStyle = L; c.fillRect(0, legY(.186), w, 500); c.fillStyle = D; c.fillRect(0, legY(.188), w, 6); c.fillStyle = '#9a640a'; c.fillRect(0, 2036, w, 12); line([[0, legY(.135)], [w, legY(.135)]], ST, 4, 1);
}
function paintCorn(c, w, { sw, rnd }) {
  c.fillStyle = '#c47a10'; c.fillRect(0, 0, w, 512); const N = 20, R = 15, W = 1024 / N, Hh = 512 / R;
  for (let r = 0; r <= R; r++) for (let k = 0; k < N; k++) { const x = k * W, y = r * Hh - (k % 2) * Hh * .5, q = rnd(), g = c.createRadialGradient(x + W * .40, y + Hh * .32, 2, x + W * .5, y + Hh * .5, W * .72); const [a, b, d] = q < .12 ? ['#fffbe0', '#ffeaa0', '#e0ac3c'] : q < .5 ? ['#fff0a0', '#ffd23c', '#e89a14'] : ['#ffe57c', '#ffc526', '#df8c0c']; g.addColorStop(0, a); g.addColorStop(.45, b); g.addColorStop(1, d); c.fillStyle = g; c.beginPath(); c.roundRect ? c.roundRect(x + 2.5, y + 2, W - 5, Hh - 4, 14) : c.rect(x + 2.5, y + 2, W - 5, Hh - 4); c.fill(); }
  const G1 = '#6fc23c', G2 = '#3f8f2c', G3 = '#c9ee86'; sw(G2, G1, '#3a7f2b', G2); c.fillStyle = G1; c.fillRect(0, 512, 512, 512); for (let x = 0; x < 512; x += 32) { c.fillStyle = x % 64 ? '#62b235' : '#7bcd47'; c.fillRect(x, 512, 18, 512); } c.fillStyle = G2; c.fillRect(0, slY(.905), 512, 200);
  // one leaf: middle rib and veins
  let g = c.createLinearGradient(512, 0, 1024, 0); g.addColorStop(0, G2); g.addColorStop(.3, G1); g.addColorStop(.5, '#8fd84f'); g.addColorStop(.7, G1); g.addColorStop(1, G2); c.fillStyle = g; c.fillRect(512, 768, 512, 256); c.strokeStyle = G3; c.lineWidth = 11; c.beginPath(); c.moveTo(768, 768); c.lineTo(768, 1024); c.stroke(); c.strokeStyle = 'rgba(48,118,34,.6)'; c.lineWidth = 5; for (const x of [80, 145, 205]) for (const s of [1, -1]) { c.beginPath(); c.moveTo(768 + s * x, 768); c.lineTo(768 + s * x, 1024); c.stroke(); }
  g = c.createLinearGradient(0, 768, 0, 1024); g.addColorStop(0, 'rgba(30,90,24,.45)'); g.addColorStop(.3, 'rgba(30,90,24,0)'); g.addColorStop(1, 'rgba(210,240,130,.4)'); c.fillStyle = g; c.fillRect(512, 768, 512, 256);
}

/** Prints. (units: drawn in the size of the real thing, wrapped round the back) */
const BOAT = (c) => { c.beginPath(); c.moveTo(.03, -.02); c.lineTo(.03, -.80); c.quadraticCurveTo(.36, -.42, .46, -.02); c.closePath(); c.fill(); c.beginPath(); c.moveTo(-.04, -.02); c.lineTo(-.04, -.66); c.quadraticCurveTo(-.22, -.34, -.34, -.02); c.closePath(); c.fill(); c.beginPath(); c.moveTo(-.44, .06); c.lineTo(.54, .06); c.quadraticCurveTo(.44, .25, .30, .25); c.lineTo(-.24, .25); c.quadraticCurveTo(-.38, .22, -.44, .06); c.fill(); };
const PALM = (c) => { c.lineWidth = .085; c.beginPath(); c.moveTo(.06, .24); c.quadraticCurveTo(-.06, -.1, .02, -.42); c.stroke(); c.lineWidth = .075; for (const [x, y, k] of [[-.40, -.22, -.55], [-.34, -.52, -.68], [.02, -.78, -.7], [.40, -.54, -.70], [.44, -.22, -.55]]) { c.beginPath(); c.moveTo(.02, -.42); c.quadraticCurveTo(x * .6, k, x, y); c.stroke(); } c.beginPath(); c.ellipse(.05, .26, .32, .065, 0, 0, 7); c.fill(); };
const GULL = (c) => { c.lineWidth = .1; c.beginPath(); c.moveTo(-.42, -.02); c.quadraticCurveTo(-.2, -.3, 0, .04); c.quadraticCurveTo(.2, -.3, .42, -.02); c.stroke(); };
/** Light cotton shorts for the printed shirt */
function paintCotton(c, w) {
  const A = '#f3e3bd', D = '#b99a5e'; c.fillStyle = A; c.fillRect(0, 0, w, 1024); for (let k = 0; k < 2600; k++) { c.strokeStyle = k % 2 ? 'rgba(255,255,255,.28)' : 'rgba(170,135,70,.13)'; c.lineWidth = 1.6; const x = (k * 97.3) % w, y = (k * 61.7) % 1024; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 3, y + 13); c.stroke(); }
  c.strokeStyle = D; c.lineWidth = 5; const line = (...P) => { c.beginPath(); P.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.stroke(); }; line([0, 74], [w, 74]); for (const x of [2, 512, 1022]) line([x, 74], [x, 512]); for (const x of [256, 768]) { line([x, 74], [x, 512]); line([x, 512], [x, 1024]); }
  for (const m of [1, -1]) { line([512 + m * 135, 80], [512 + m * 245, 236]); c.strokeRect(512 + m * 382 - 60, 120, 120, 8); } c.fillStyle = '#e6d0a0'; c.fillRect(0, 880, w, 144); line([0, 878], [w, 878]);
}
export function outfitTex(id, male = false) {
  const tex = canvasTex(1024, 2048, (c, w) => {
    const rnd = (() => { let s = 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(), sw = (...h) => h.forEach((x, k) => { c.fillStyle = x; c.fillRect(512 + 64 * k, 512, 64, 256); });
    c.lineCap = c.lineJoin = 'round';
    /** draw at (x, y in units) in a band that starts at canvas y0; sx, sy = pixels in a unit */
    const at = (x, y, y0, sx, sy, size, turn, f) => { for (const o of [-1024, 0, 1024]) { c.save(); c.translate(x * sx + o, y0 + y * sy); c.scale(sx, sy); c.rotate(turn); c.scale(size, size); f(c); c.restore(); } };
    const clip = (x, y, a, b, f) => { c.save(); c.beginPath(); c.rect(x, y, a, b); c.clip(); f(); c.restore(); };
    /** bare skin: a hole, the material fills it with the colour of the skin */
    const bare = (f) => { c.save(); c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; f(); c.fill(); c.restore(); };
    /** the part of the top outside of |x| = half(y) is skin: the shoulders */
    const angle = (y, x) => Math.asin(min(1, (x / teeAt(y, 1)) ** 1.05)) / TAU * 1024;
    if (id === 'beans') { let g = c.createLinearGradient(0, topY(.8), 0, topY(.745)); g.addColorStop(0, '#28386f'); g.addColorStop(1, '#1f2d5f'); c.fillStyle = g; c.fillRect(0, 0, w, 512); c.fillStyle = '#28386f'; c.fillRect(0, 512, 512, 512); c.fillStyle = '#1c2958'; c.fillRect(0, slY(.910), 512, 300); sw('#172350'); }
    if (id === 'tiger') {
      const OR = '#f0761f', BK = '#17100f'; c.fillStyle = OR; c.fillRect(0, 0, w, 512); sw(BK);
      const stripe = (L, T) => { const n = 9, top = [], bot = []; for (let i = 0; i <= n; i++) { const t = i / n, q = T * sin(PI * t) ** .6, m = .010 * sin(t * 7 + L * 90); top.push([(t - .5) * L, m - q * (.55 + .5 * rnd())]); bot.unshift([(t - .5) * L, m + q * (.55 + .5 * rnd())]); } return (c) => { c.beginPath(); [...top, ...bot].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); }; };
      c.fillStyle = BK; clip(0, 0, w, 512, () => { for (let r = 0; r < 6; r++) for (let k = 0; k < 4; k++) { const x = (k + (r % 2) * .5 + (rnd() - .5) * .2) * .225, y = .02 + r * .063, d = rnd(); at(x, y + (rnd() - .5) * .012, 0, 1138, 1463, 1, (x % .9 < .45 ? .26 : -.26) + (rnd() - .5) * .16, stripe(.21 + .06 * d, .0185 + .005 * d)); } });
      if (male) clip(0, 512, 512, 256, () => { c.fillStyle = OR; c.fillRect(0, 512, 512, 256); c.fillStyle = BK; for (let r = 0; r < 5; r++) for (let k = 0; k < 3; k++) { const x = (k + (r % 2) * .5 + (rnd() - .5) * .2) * .14, d = rnd(); at(x, .012 + r * .045, 512, 1220, 1305, 1, (k % 2 ? .22 : -.22) + (rnd() - .5) * .16, stripe(.13 + .03 * d, .016)); } c.fillRect(0, slY(.900), 512, 200); });
      const half = (y) => (y < .95 ? 1 : y < .99 ? lerp(.168, .118, ((y - .95) / .04) ** .6) : lerp(.118, .078, ((y - .99) / .1) ** .8)); c.strokeStyle = BK; c.lineWidth = 13;
      if (!male) for (const m of [1, -1]) { const X = (u) => 512 + m * u, ys = Array.from({ length: 29 }, (_, i) => .948 + i * .0052), F = ys.map((y) => [X(angle(y, half(y))), topY(y)]), Bk = ys.map((y) => [X(512 - angle(y, half(y))), topY(y)]);
        bare(() => { c.beginPath(); [...F, ...Bk.slice().reverse()].forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.closePath(); }); for (const L of [F, Bk]) { c.beginPath(); L.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.stroke(); }
        c.fillStyle = BK; c.fillRect(m > 0 ? X(90) : X(422), topY(1.072), 332, topY(1.054) - topY(1.072)); } // the strap over the shoulder
      if (!male) bare(() => { c.beginPath(); c.rect(576, 512, 64, 256); }); c.fillStyle = BK; c.fillRect(0, 0, w, topY(1.076)); c.fillRect(0, topY(.752), w, 40);
    }
    if (id === 'sail') {
      const BL = '#1f50d8', DK = '#173fb4', WH = '#ffffff'; c.fillStyle = BL; c.fillRect(0, 0, w, 2048); sw(DK, DK, '#1a2450', '#163791', '#14318f');
      c.fillStyle = DK; c.fillRect(0, slY(.910), 512, 768 - slY(.910)); c.fillStyle = BL; c.fillRect(512, 768, 512, 256); c.fillStyle = '#e9f0ff'; c.fillRect(512, 990, 512, 34);
      const kinds = [BOAT, PALM, BOAT, GULL]; c.fillStyle = c.strokeStyle = WH;
      const print = (x0, y0, W, HH, sx, sy, cell, n) => clip(x0, y0, W, HH, () => { const rows = Math.ceil(HH / sy / cell); for (let r = 0; r <= rows; r++) for (let k = 0; k < n; k++) { const f = kinds[(k + r * 2) % 4], x = (k + (r % 2) * .5) * (W / sx / n), y = (r + .55) * cell; at(x, y, y0, sx, sy, cell * (f === GULL ? .62 : 1), (f === BOAT ? .14 : .05) * (r % 2 ? 1 : -1), f); } });
      // folds first, then the print on them
      for (let k = 0; k < 9; k++) { const x = (k + .5) / 9 * 1024; const g = c.createLinearGradient(x - 40, 0, x + 40, 0); g.addColorStop(0, 'rgba(14,38,130,0)'); g.addColorStop(.5, 'rgba(14,38,130,.5)'); g.addColorStop(1, 'rgba(14,38,130,0)'); c.fillStyle = g; c.fillRect(x - 40, 1060, 80, 480); } c.fillStyle = WH;
      print(0, 0, 1024, 512, 1138, 1463, .082, 12); print(0, 512, 512, slY(.912) - 512, 1220, 1305, .078, 6); if (!male) print(0, 1024, 1024, skY(.366) - 1024, 760, 1200, .108, 12);
      c.fillStyle = DK; c.fillRect(0, skY(.363), w, 60); c.strokeStyle = 'rgba(233,240,255,.75)'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, skY(.366)); c.lineTo(w, skY(.366)); c.stroke();
      // open neck, button row
      c.fillStyle = BL; c.fillRect(490, 0, 44, 512); c.fillRect(492, 1024, 40, skY(.366) - 1024); c.strokeStyle = 'rgba(14,34,110,.8)'; c.lineWidth = 4; for (const x of [490, 534]) { c.beginPath(); c.moveTo(x, topY(1.04)); c.lineTo(x, 512); c.moveTo(x, 1024); c.lineTo(x, skY(.366)); c.stroke(); }
      c.fillStyle = WH; for (let y = 1.015; y > .79; y -= .05) { c.beginPath(); c.ellipse(512, topY(y), 9, 11, 0, 0, 7); c.fill(); } for (let y = .7; y > .4; y -= .07) { c.beginPath(); c.ellipse(512, skY(y), 8, 11, 0, 0, 7); c.fill(); }
      if (male) { c.save(); c.translate(0, 1024); c.setLineDash([]); paintCotton(c, w); c.restore(); }
      bare(() => { c.beginPath(); c.moveTo(512 - angle(1.086, .04), 0); c.lineTo(512, topY(1.036)); c.lineTo(512 + angle(1.086, .04), 0); });
    } else if (id === 'overalls') paintOveralls(c, w, { sw, clip, angle }); else if (id === 'corn') paintCorn(c, w, { sw, rnd });
    else { c.save(); c.translate(0, 1024); paintDenim(c, w); if (id === 'tiger') { c.fillStyle = 'rgba(226,238,250,.42)'; c.fillRect(0, 0, w, 1024); } c.restore(); }
  }); tex.premultiplyAlpha = true; return tex;
}

/** The skirt: each column is pushed out by the legs, pulled by gravity, wind and body moves, and hangs from the hinge below. */
export function createSkirt(B) {
  const a = new Float32Array(NC).fill(SK0), va = new Float32Array(NC), b = new Float32Array(NC).fill(SK0), vb = new Float32Array(NC), show = new Float32Array(NC), D = SKA.map((q) => [sin(q), cos(q)]), AX = SKA.map((q) => V(-cos(q), 0, sin(q))), P = Array.from({ length: 12 }, () => V()), RAD = [.112, .116, .112, .08, .07, .066], W = .742 - .68;
  /** least angle that lets a column at (o, y) clear a ball */
  const clear = (p, rad, i, o, y) => { const [dx, dz] = D[i], u = p.x * dx + p.z * dz - o, lat = p.x * dz - p.z * dx, h = y - p.y, r2 = rad * rad - lat * lat * .22; if (r2 <= 0) return -9; const L = hypot(u, h); return L < .03 ? -9 : Math.atan2(u, h) + Math.asin(min(1, Math.sqrt(r2) / L)); };
  return {
    reset() { a.fill(SK0); b.fill(SK0); va.fill(0); vb.fill(0); },
    /** g = pull on the cloth in the space of the hips */
    step(dt, t, g, wind, roll, rocket) {
      let n = 0; for (const S of ['R', 'L']) { const th = B['thigh' + S], sh = B['shin' + S], ft = B['foot' + S]; for (const k of [.5, .78, 1.02]) P[n++].copy(sh.position).multiplyScalar(k).applyQuaternion(th.quaternion).add(th.position); const knee = P[n - 1]; for (const k of [.28, .6, 1.1]) P[n++].copy(ft.position).multiplyScalar(k).applyQuaternion(sh.quaternion).applyQuaternion(th.quaternion).add(knee); }
      const down = max(3, -g.y);
      for (let i = 0; i < NC; i++) { const [dx, dz] = D[i], pull = clamp(Math.atan2(g.x * dx + g.z * dz, down), -.6, .75) * (1 - roll), fl = wind * .07 * sin(t * 11 + i * 2.2), air = clamp((g.y + 9.8) * .03, -.15, .5) * (1 - roll);
        let lo = -.05; for (let j = 0; j < 12; j++) if (j % 6 < 3) lo = max(lo, clear(P[j], RAD[j % 6], i, SKR[i], W)); if (rocket > .3) lo = max(lo, .55 + .5 * abs(dz)); lo = min(lo, 1.75);
        const ta = max(lo, SK0 + pull * .8 + air + fl); for (let z = 0; z < 2; z++) { va[i] += ((ta - a[i]) * 190 - va[i] * 13) * dt / 2; a[i] += va[i] * dt / 2; } if (a[i] < lo) { a[i] = lo; va[i] = max(va[i], 0); } if (a[i] > 1.8) { a[i] = 1.8; va[i] = 0; }
      }
      for (let i = 0; i < NC; i++) show[i] = max(a[i], .5 * a[i] + .25 * (a[(i + 1) % NC] + a[(i + NC - 1) % NC]));
      for (let i = 0; i < NC; i++) { const [dx, dz] = D[i], pull = clamp(Math.atan2(g.x * dx + g.z * dz, down), -.8, .9), fl = wind * .13 * sin(t * 11 - 1.1 + i * 2.2), air = clamp((g.y + 9.8) * .04, -.15, .6), o = SKR[i] + SKL * sin(show[i]), y = W - SKL * cos(show[i]);
        let lo = -.4; for (let j = 0; j < 12; j++) if (j % 6 > 1 && P[j].y < y + .03) lo = max(lo, clear(P[j], RAD[j % 6], i, o, y)); lo = min(lo, 1.4); lo = lerp(lo, show[i] - 1.9, roll);
        const tb = max(lo, lerp(SK0 + pull + air + fl, show[i] - 1.8, roll)); for (let z = 0; z < 2; z++) { vb[i] += ((tb - b[i]) * 130 - vb[i] * 8) * dt / 2; b[i] += vb[i] * dt / 2; } if (b[i] < lo) { b[i] = lo; vb[i] = max(vb[i], 0); } b[i] = clamp(b[i], show[i] - 2, show[i] + .7);
        B['sk' + i].quaternion.setFromAxisAngle(AX[i], show[i] - SK0); B['sl' + i].quaternion.setFromAxisAngle(AX[i], b[i] - show[i]); }
    } };
}
