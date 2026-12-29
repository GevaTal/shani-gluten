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
// What fills the gaps in an incomplete look. Nobody in particular: every player makes or picks their own character.
export const BASE = { skin: '#e8b48c', hair: 'curly', hairColor: '#3b2418', wave: 0.6, eyeColor: '#57301b', eyeSize: 0.55, eyeTilt: 0.5, browThick: 0.55, browArch: 0.5, noseLength: 0.5, noseWidth: 0.5, mouthWidth: 0.6, faceWidth: 0.5, jaw: 0.45, freckles: 0, beard: 'none', glasses: 'none', glassesColor: '#2b1631', ears: 'none', hat: 'none', mark: 'none' };
// The numbers the 3D head and the 2D drawings were modelled with: with this look nothing is bent. For hero/ and ui-art.js only.
export const MODEL = { skin: '#f5caa8', hair: 'bun', hairColor: '#1f1516', wave: 0.6, eyeColor: '#57301b', eyeSize: 0.5, eyeTilt: 0.5, browThick: 0.75, browArch: 0.35, noseLength: 0.7, noseWidth: 0.5, mouthWidth: 0.75, faceWidth: 0.5, jaw: 0.4, freckles: 0, beard: 'none', glasses: 'none', glassesColor: '#2b1631', ears: 'hoops', hat: 'none', mark: 'left' };
export const OUTFITS = ['beans', 'tiger', 'sail', 'overalls', 'corn'];
const NOBODY = { f: 'הצליאקית', m: 'הצליאקי' }; // the name when there is none
export const DEFAULT = { name: NOBODY.f, g: 'f', outfit: 'beans', look: BASE };

/** Anything in, a valid look out: unknown keys dropped, bad values replaced by `base`. Used on saved data and on the server's answer. */
export function cleanLook(x, base = BASE) {
  const o = { ...base }; if (!x || typeof x !== 'object') return o;
  for (const k in OPTIONS) if (OPTIONS[k].includes(x[k])) o[k] = x[k];
  for (const k in COLORS) if (typeof x[k] === 'string' && /^#[0-9a-f]{6}$/i.test(x[k])) o[k] = x[k].toLowerCase();
  for (const k of RANGES) if (Number.isFinite(x[k])) o[k] = Math.min(1, Math.max(0, x[k]));
  return o;
}
/** At most 12 letters; no markup and no template marks. Empty stays empty. */
export const cleanName = (s) => { const t = String(s ?? '').replace(/'/g, '׳').replace(/"/g, '״').replace(/[<>&{}|\\`\u0000-\u001f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim(); return [...t].slice(0, 12).join('').trim(); };
export const cleanPlayer = (p) => { const g = p?.g === 'm' ? 'm' : 'f'; return { name: cleanName(p?.name) || NOBODY[g], g, outfit: OUTFITS.includes(p?.outfit) ? p.outfit : 'beans', look: cleanLook(p?.look) }; };
/** The player from a save, or null for someone who has not made a character yet. The first version filled in the name שני by itself, so that one does not count. */
export const savedPlayer = (p) => (cleanName(p?.name) && (p.made || p.name !== 'שני') && p.look ? { ...cleanPlayer(p), made: true } : null);
const OFTEN = { f: { hair: ['bun', 'ponytail', 'long', 'long', 'bob', 'curly', 'afro', 'short'], ears: ['none', 'studs', 'hoops'] }, m: { hair: ['short', 'short', 'short', 'curly', 'afro', 'buzz', 'bald', 'bun', 'long'], ears: ['none', 'none', 'none', 'none', 'studs'] } };
/** A happy random look. By hand everything is open to everybody; this only says what comes up often. */
export function randomLook(rand = Math.random, g = 'f') {
  const one = (a) => a[Math.floor(rand() * a.length)], o = {};
  for (const k in OPTIONS) o[k] = rand() < (k === 'hair' ? 0 : 0.55) ? OPTIONS[k][0] : one(OPTIONS[k]); for (const k in COLORS) o[k] = one(COLORS[k]);
  for (const k of RANGES) o[k] = k === 'freckles' ? (rand() < 0.7 ? 0 : rand()) : rand();
  for (const k in OFTEN[g]) o[k] = one(OFTEN[g][k]); if (g === 'f' && o.hat === 'kippah' || g === 'm' && ['hijab', 'scarf'].includes(o.hat)) o.hat = 'none'; if (g === 'm' && o.glasses === 'cat') o.glasses = 'square';
  if (g === 'f') o.beard = 'none'; return cleanLook(o);
}
/** Three characters to choose from, clearly different from each other: [{look, outfit}]. */
export function threeRandom(g, rand = Math.random) {
  const out = [], far = (a, b) => (a.look.hair !== b.look.hair) + (a.look.skin !== b.look.skin) + (a.look.hairColor !== b.look.hairColor) + (a.outfit !== b.outfit);
  for (let tries = 0; out.length < 3; tries++) { const c = { look: randomLook(rand, g === 'm' ? 'm' : 'f'), outfit: OUTFITS[Math.floor(rand() * OUTFITS.length)] }; if (tries > 60 || out.every((o) => o.look.hair !== c.look.hair && far(o, c) >= 3)) out.push(c); }
  return out;
}

// A whole player in a short text, for a link. Lists in OPTIONS and OUTFITS may only grow at their end, or old links change.
const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyz', PACK = /^1([fm])([0-9a-z])([0-9a-z]{6})([0-9a-f]{24})([0-9a-z]{11})\.([\w-]{1,80})$/;
export function packPlayer(p) {
  const c = cleanPlayer(p), l = c.look, name = btoa(String.fromCharCode(...new TextEncoder().encode(c.name))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
  return '1' + c.g + DIGITS[OUTFITS.indexOf(c.outfit)] + Object.keys(OPTIONS).map((k) => DIGITS[OPTIONS[k].indexOf(l[k])]).join('') + Object.keys(COLORS).map((k) => l[k].slice(1)).join('') + RANGES.map((k) => DIGITS[Math.round(l[k] * 35)]).join('') + '.' + name;
}
/** The player from such a text, or null. */
export function unpackPlayer(text) {
  const m = PACK.exec(String(text ?? '')); if (!m) return null; const [, g, outfit, options, colors, ranges, name] = m, look = {};
  try {
    Object.keys(OPTIONS).forEach((k, i) => { look[k] = OPTIONS[k][DIGITS.indexOf(options[i])]; }); Object.keys(COLORS).forEach((k, i) => { look[k] = '#' + colors.slice(i * 6, i * 6 + 6); }); RANGES.forEach((k, i) => { look[k] = DIGITS.indexOf(ranges[i]) / 35; });
    const n = cleanName(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(name.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)))); return n ? cleanPlayer({ name: n, g, outfit: OUTFITS[DIGITS.indexOf(outfit)], look }) : null;
  } catch { return null; }
}
/** The address that opens the game with this player. The part after # stays in the browser: no server sees it. */
export const linkFor = (p, here) => here.split(/[?#]/)[0] + '#p=' + packPlayer(p);
export const playerFromLink = (hash) => unpackPlayer(/^#p=(.+)$/.exec(hash ?? '')?.[1]);
