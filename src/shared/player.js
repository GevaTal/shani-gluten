// The player: name, form of address, look, outfit. One flat format for the editor, the photo analysis, the 3D hero and the 2D drawings.
// The photo analysis returns only LOOK. Name and form of address always come from the player.
export const OPTIONS = {
  hair: ['bun', 'ponytail', 'long', 'bob', 'short', 'curly', 'afro', 'buzz', 'bald'],
  beard: ['none', 'stubble', 'moustache', 'goatee', 'short', 'full'],
  glasses: ['none', 'round', 'square', 'cat'],
  ears: ['none', 'studs', 'hoops'],
  hat: ['none', 'kippah', 'scarf', 'cap', 'hijab'],
  mark: ['none', 'left', 'right'],
};
export const COLORS = { // hex, any value allowed; the editor offers these
  skin: ['#fbe0cc', '#f5caa8', '#e8b48c', '#d1986c', '#b0774c', '#8a5836', '#643c25', '#452818'],
  hairColor: ['#1f1516', '#3b2418', '#6b4226', '#a06a35', '#d9b066', '#f1dca0', '#a8391f', '#9b9b9f', '#ececec', '#ff5d8f', '#3fa7ff'],
  eyeColor: ['#57301b', '#2e1a10', '#7a5a2a', '#4f7a3a', '#3f78b8', '#7d8a94'],
  glassesColor: ['#2b1631', '#7a3b1d', '#e23e2b', '#ffc93c', '#3fa7ff'],
};
export const RANGES = ['faceWidth', 'jaw', 'eyeSize', 'eyeTilt', 'browThick', 'browArch', 'noseLength', 'noseWidth', 'mouthWidth', 'freckles', 'wave']; // each 0..1, 0.5 = middle; freckles and wave: 0 = none
export const SHANI = { skin: '#f5caa8', hair: 'bun', hairColor: '#1f1516', wave: 0.6, eyeColor: '#57301b', eyeSize: 0.5, eyeTilt: 0.5, browThick: 0.75, browArch: 0.35, noseLength: 0.7, noseWidth: 0.5, mouthWidth: 0.75, faceWidth: 0.5, jaw: 0.4, freckles: 0, beard: 'none', glasses: 'none', glassesColor: '#2b1631', ears: 'hoops', hat: 'none', mark: 'left' };
export const OUTFITS = ['beans', 'tiger', 'sail', 'overalls', 'corn'];
export const DEFAULT = { name: 'שני', g: 'f', outfit: 'beans', look: SHANI };

/** Anything in, a valid look out: unknown keys dropped, bad values replaced by `base`. Used on saved data and on the server's answer. */
export function cleanLook(x, base = SHANI) {
  const o = { ...base }; if (!x || typeof x !== 'object') return o;
  for (const k in OPTIONS) if (OPTIONS[k].includes(x[k])) o[k] = x[k];
  for (const k in COLORS) if (typeof x[k] === 'string' && /^#[0-9a-f]{6}$/i.test(x[k])) o[k] = x[k].toLowerCase();
  for (const k of RANGES) if (Number.isFinite(x[k])) o[k] = Math.min(1, Math.max(0, x[k]));
  return o;
}
/** At most 12 letters; no markup and no template marks. Empty -> the default name. */
export const cleanName = (s) => { const t = String(s ?? '').replace(/'/g, '׳').replace(/"/g, '״').replace(/[<>&{}|\\`\u0000-\u001f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim(); return [...t].slice(0, 12).join('').trim() || DEFAULT.name; };
export const cleanPlayer = (p) => ({ name: cleanName(p?.name), g: p?.g === 'm' ? 'm' : 'f', outfit: OUTFITS.includes(p?.outfit) ? p.outfit : 'beans', look: cleanLook(p?.look) });
/** A happy random look. */
export function randomLook(rand = Math.random) {
  const one = (a) => a[Math.floor(rand() * a.length)], o = {};
  for (const k in OPTIONS) o[k] = rand() < (k === 'hair' ? 0 : 0.55) ? OPTIONS[k][0] : one(OPTIONS[k]); for (const k in COLORS) o[k] = one(COLORS[k]);
  for (const k of RANGES) o[k] = k === 'freckles' ? (rand() < 0.7 ? 0 : rand()) : rand();
  if (o.hat === 'hijab') o.beard = 'none'; return cleanLook(o);
}
