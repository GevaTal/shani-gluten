// From a look (shared/player.js) to numbers: head shape, a warp that widens head, hair, hats and glasses together, and all colours.
// Everything is measured from MODEL, so with that look nothing moves and no colour changes.
import * as THREE from 'three';
import { clamp, lerp } from '../shared/look.js';
import { MODEL } from '../shared/player.js';
import { V, col, sstep, max, min, abs } from './geo.js';

/** -1..1, and 0 at the value of MODEL */
const from = (look, k) => { const v = look[k], a = MODEL[k]; return v < a ? (v - a) / a : (v - a) / (1 - a || 1); };
const pick = (t, lo, hi) => (t < 0 ? -t * lo : t * hi);
export function shapeOf(look, male = 0) {
  const jaw = from(look, 'jaw'), nl = from(look, 'noseLength'), nw = from(look, 'noseWidth'), eye = from(look, 'eyeSize'), brow = from(look, 'browThick'), arch = from(look, 'browArch'), mouth = from(look, 'mouthWidth');
  const s = {
    male: male ? 1 : 0, wide: from(look, 'faceWidth') * .1, jaw: .19 + pick(jaw, .075, -.125), chin: jaw,
    noseL: .122 * (1 + pick(nl, -.36, .12)), noseH: .048 * (1 + pick(nl, -.3, .16)), noseW: 1 + pick(nw, -.26, .34),
    eye: 1 + pick(eye, -.2, .22), tilt: from(look, 'eyeTilt') * .17, brow: 1 + pick(brow, -.5, .3), arch: pick(arch, -.75, 1.25), mouth: 1 + pick(mouth, -.3, .14),
    beard: look.beard,
  };
  if (male) { s.wide += .015; s.jaw -= .085; s.eye *= .91; s.brow = s.brow * 1.35 + .08; s.arch = s.arch * .5 - .3; s.noseW *= 1.13; s.noseH *= 1.08; }
  return s;
}

// ---- warp. Heights are measured from the middle of the head.
export function warpOf(S) {
  const f = (y) => { const lo = clamp(-y / .284, 0, 1) ** 2.1, k = (1 + S.wide) * (1 - S.jaw * lo) / (1 - .19 * lo) - 1; return 1 + k * sstep(-.44, -.28, y); }, N = 128, Y0 = -.6, DY = 1 / N, tab = new Float32Array(N + 2), tall = -.35 * S.wide;
  for (let i = 0; i <= N + 1; i++) tab[i] = f(Y0 + i * DY);
  const none = !S.wide && S.jaw === .19;
  return { none, tall, /** width factor and its slope */ at(y, o) { const q = clamp((y - Y0) / DY, 0, N), i = Math.floor(q); o.s = lerp(tab[i], tab[i + 1], q - i); o.d = (tab[i + 1] - tab[i]) / DY; return o; } };
}

// ---- colours
const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)], hex = (a) => '#' + a.map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
const lum = (a) => (a[0] * .3 + a[1] * .59 + a[2] * .11) / 255, mixc = (a, b, t) => a.map((v, i) => lerp(v, b[i], Array.isArray(t) ? t[i] : t));
const S0 = rgb(MODEL.skin), H0 = rgb(MODEL.hairColor), E0 = rgb(MODEL.eyeColor);
export function paletteOf(look, male = 0) {
  const s = rgb(look.skin), h = rgb(look.hairColor), e = rgb(look.eyeColor), k = s.map((v, i) => v / S0[i]), dark = clamp((lum(S0) - lum(s)) / lum(S0), 0, 1), lh = lum(h), light = sstep(.12, .6, lh);
  /** a colour made for the skin of MODEL, moved to this skin. red: a little life for dark skin */
  const on = (r, g, b, red = 0) => [r * k[0] + 90 * red * dark, g * k[1] + 22 * red * dark, b * k[2] + 26 * red * dark].map((v, i) => v + ([r, g, b][i] >= S0[i] && r + g + b > S0[0] + S0[1] + S0[2] ? 48 * dark * [1, .72, .5][i] : 0)).map((v) => clamp(Math.round(v), 0, 255));
  const mid = h, deep = h.map((v, i) => v * lerp([.387, .381, .409][i], .66, light)), shine = mixc(h, [255, 255, 255], light < .01 ? [.4196, .3034, .2759] : lerp(.3, .42, light));
  // brows: the hair, darker for light hair, and never lost on the skin
  let brow = mixc([h[0] + 5, h[1] - 2, h[2] - 7], h.map((v) => v * .56), light); const gap = lum(s) - lum(brow); if (abs(gap) < .2) brow = brow.map((v) => v * (lum(s) > .3 ? .55 : .3));
  let beard = h.map((v) => v * lerp(1, .8, light)); if (abs(lum(s) - lum(beard)) < .14) beard = beard.map((v) => v * (lh > lum(s) && lum(s) < .4 ? 1.25 : .72));
  const plain = on(208, 144, 116, .3), lip = male ? plain : mixc(on(219, 138, 128, .75), on(214, 140, 116, .4), look.beard === 'none' || look.beard === 'stubble' ? 0 : .5), iris = (r, g, b) => hex([r / E0[0] * e[0], g / E0[1] * e[1], b / E0[2] * e[2]]);
  const linear = (a) => col(hex(a));
  return {
    skin: look.skin, skinC: col(look.skin), dark, on: (r, g, b, red) => on(r, g, b, red).join(), line: (r, g, b, a = 1, red) => `rgba(${on(r, g, b, red).join()},${a})`,
    lip: hex(lip), lipShut: hex(male ? on(200, 132, 106, .3) : on(204, 120, 109, .75)), mouthLine: hex(on(126, 54, 48)), iris: [iris(128, 73, 42), look.eyeColor, iris(50, 26, 16), iris(28, 14, 9)],
    brow: brow.map((v) => clamp(Math.round(v), 0, 255)).join(), browHex: hex(brow), beard: beard.map(Math.round), beardDeep: beard.map((v) => Math.round(v * lerp(.4, .72, light))), beardShine: mixc(beard, [255, 255, 255], lerp(.2, .35, light)).map(Math.round), baby: lerpCss([36, 20, 17], h, light),
    hair: [linear(deep), linear(mid), linear(shine)], part: linear(mixc(h, s, [.2757, .2211, .2192])), rim: lerp(1, .42, max(dark, 0)), hairRim: lerp(1, .45, light),
  };
}
const lerpCss = (a, h, t) => mixc(a, h.map((v) => v * .6), t).map(Math.round).join();
/** ratio of two skin colours in light, for vertex colours that a material multiplies with the skin */
export const shadeOf = (hexA) => { const a = col(hexA), b = col(MODEL.skin); return new THREE.Color(a.r / b.r, a.g / b.g, a.b / b.b); };
