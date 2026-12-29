// Gemini's answer -> a look in the game's own format. Everything it says is checked here.
import { RANGES, cleanLook } from './shared/player.js';

const BOLD = 1.7, FACE = RANGES.filter((k) => k !== 'freckles' && k !== 'wave'); // the model stays near the middle; a cartoon needs more
// The game's warm light darkens skin: #f5caa8 is seen as #e0a97b. This undoes it.
const LIGHT = [0xf5 / 0xe0, 0xca / 0xa9, 0xa8 / 0x7b];
function relight(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex;
  let [r, g, b] = LIGHT.map((k, i) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) * k);
  r = Math.min(r, 0xfb); g = Math.min(g, r * (0xe0 / 0xfb)); b = Math.min(b, g * (0xcc / 0xe0)); // never paler or bluer than the lightest skin in the editor
  return '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
}
/** The model answers by picture side; the game uses the character's own side. */
function toCharacter(x) {
  const o = { ...x, mark: { left: 'right', right: 'left' }[x.mark] ?? 'none', skin: relight(x.skin) };
  for (const k of FACE) if (Number.isFinite(x[k])) o[k] = 0.5 + (x[k] - 0.5) * BOLD;
  return cleanLook(o);
}
export function readAnswer(body) {
  const c = body?.candidates?.[0], t = c?.content?.parts?.filter((p) => !p.thought).map((p) => p.text ?? '').join('');
  if (!t) return { face: false }; // blocked or empty: same as no usable face
  const x = JSON.parse(t); return x.face === true ? { face: true, look: toCharacter(x), people: boxes(x.faces) } : { face: false };
}
/** Face boxes as parts of the picture, 0..1, from left to right. */
function boxes(list) {
  return (Array.isArray(list) ? list : []).map((p) => p?.box_2d).filter((b) => Array.isArray(b) && b.length === 4 && b.every((v) => Number.isFinite(v) && v >= 0 && v <= 1000) && b[2] - b[0] > 8 && b[3] - b[1] > 8).slice(0, 12)
    .map(([top, left, bottom, right]) => ({ x: left / 1000, y: top / 1000, w: (right - left) / 1000, h: (bottom - top) / 1000 })).sort((a, b) => a.x - b.x);
}
