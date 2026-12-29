// Photo -> look, all of it on the player's own device: nothing is sent or kept. faces.js finds and measures the faces, here the numbers become a character.
// With several people in the picture the player picks one.
import { COLORS, RANGES, cleanLook } from './shared/player.js';
const SMALL = 0.35, MOST = 1600; // faces under SMALL of the largest one are passers-by; pictures are first shrunk to MOST pixels
export const photoOn = () => typeof WebAssembly === 'object';

/** Who can be chosen: without faces far smaller than the largest. */
export function choices(people) { const top = Math.max(0, ...people.map((p) => p.h)); return people.filter((p) => p.h >= top * SMALL); }

// The middle and the spread of each proportion, from portraits of 22 people. A cartoon needs more than life: one spread away is a clear feature.
const USUAL = { faceWidth: [0.86, 0.042], jaw: [0.815, 0.02], eyeSize: [0.174, 0.011], eyeTilt: [0.063, 0.017], browArch: [0.112, 0.01], noseLength: [0.29, 0.013], noseWidth: [0.3, 0.022], mouthWidth: [0.41, 0.042], browThick: [0.055, 0.023] };
const between = (v, lo, hi) => Math.min(hi, Math.max(lo, v)), bright = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11, hex = (c) => '#' + c.map((v) => Math.round(between(v, 0, 255)).toString(16).padStart(2, '0')).join(''), rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** A photo shows skin with its light. The tone is worked out from how red it is and how bright next to the white of the eye, then taken from the editor's own row of skin colours. */
function skinTone(m) {
  const want = (647 * m.skin[1]) / Math.max(1, m.skin[0]) + (136 * bright(m.skin)) / Math.max(1, bright(m.white)) - 438, tone = between(want, 45, 205) * 1.13, row = COLORS.skin.map(rgb); // 1.13: the game's warm light darkens skin
  let i = row.findIndex((c) => bright(c) <= tone); if (i === 0) return hex(row[0]); if (i < 0) return hex(row.at(-1)); const a = row[i - 1], b = row[i], t = (bright(a) - tone) / (bright(a) - bright(b)); return hex(a.map((v, k) => v + (b[k] - v) * t));
}
function eyeColour(m) {
  if (m.wide < 110) return '#57301b'; const e = m.iris[0].map((v, i) => (v + m.iris[1][i]) / 2), cool = e[2] / e[0] / (m.white[2] / m.white[0]), light = bright(e) / Math.max(1, bright(m.white)); // too few pixels in small faces
  return cool > 1.08 ? '#3f78b8' : light > 0.5 && cool > 0.7 ? '#7a5a2a' : light < 0.24 ? '#2e1a10' : '#57301b';
}
/** Hair cut from where hair is around the face, and curls from how often the strands change direction. g: tied hair is a bun or a ponytail for her, short for him. */
export function hairCut(h, g, lit) {
  const pale = h.colour && bright(h.colour) > lit * 1.05, sure = h.blocks >= 40, curls = sure && h.straight < 0.4;
  if (h.top < 0.2 || (h.top < 0.3 && pale)) return 'bald'; if (h.high > 0.55 && sure && h.straight < 0.3) return 'afro';
  if (h.ear > 0.45) return curls ? 'curly' : h.neck > 0.5 || h.low > 0.08 ? 'long' : 'bob'; if (curls) return 'curly'; if (g === 'f' && h.high > 0.28) return 'bun'; if (g === 'f' && (h.ear > 0.08 || h.side > 0.2)) return 'ponytail';
  return h.top < 0.3 && h.high < 0.05 ? 'buzz' : 'short';
}
/** What faces.js measured -> a look. Glasses, beard, hats, earrings and freckles are not read: the player adds them. */
export function toLook(m, g) {
  const o = { skin: skinTone(m), eyeColor: eyeColour(m), hair: hairCut(m.hair, g, bright(m.skin)), wave: m.hair.blocks >= 20 ? between((0.72 - m.hair.straight) / 0.42, 0, 1) : 0.2, freckles: 0, beard: 'none', glasses: 'none', hat: 'none', ears: 'none', mark: 'none' };
  const c = o.hair === 'bald' ? m.brow : m.hair.colour ?? m.brow, k = between(190 / Math.max(1, bright(m.skin)), 0.9, 1.35); o.hairColor = hex(c.map((v, i) => Math.max(v * k, [0x1f, 0x15, 0x16][i])));
  for (const r of RANGES) if (USUAL[r] && Number.isFinite(m.r[r])) o[r] = between(0.5 + ((m.r[r] - USUAL[r][0]) / USUAL[r][1]) * 0.24, 0.05, 0.95); return cleanLook(o);
}

async function open(file) {
  const url = URL.createObjectURL(file), img = new Image(); try { img.src = url; await img.decode(); } finally { URL.revokeObjectURL(url); }
  const k = Math.min(1, MOST / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k)); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height); return c;
}
/**
 * {ok: true, look} | {ok: false, why: 'noface'|'fail'} | {ok: true, people: [{x, y, w, h}], choose(index)}: more than one person, boxes as parts of the
 * picture from left to right; choose(index) gives one of the first two answers. g: 'f' or 'm', only for hair that is tied up.
 */
export async function analyse(file, g) {
  try {
    const { findFaces, measure } = await import('./faces.js'), img = await open(file), people = choices(await findFaces(img)); if (!people.length) return { ok: false, why: 'noface' };
    const one = async (b) => { try { const m = await measure(img, b); return m ? { ok: true, look: toLook(m, g) } : { ok: false, why: 'noface' }; } catch { return { ok: false, why: 'fail' }; } };
    if (people.length === 1) return one(people[0]);
    return { ok: true, people: people.map((b) => ({ x: Math.max(0, b.x / img.width), y: Math.max(0, b.y / img.height), w: b.w / img.width, h: b.h / img.height })), choose: (i) => one(people[i]) };
  } catch { return { ok: false, why: 'fail' }; }
}
