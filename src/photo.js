// Photo -> look. The picture is shrunk here (which also drops location and camera data), sent for analysis, and not kept.
// With several people in it the player picks one; then only the part around that face is sent, cut from the full picture.
import { LOOK_API } from './shared/config.js'; import { cleanLook } from './shared/player.js'; import { readAnswer } from './read.js';
const SIDE = 640, AROUND = 2.4, SMALL = 0.35; // cut: this many face heights; faces under SMALL of the largest one are passers-by
export const photoOn = () => !!LOOK_API;

/** The square to cut around a face, in pixels of the picture, kept inside it. box: parts of the picture, 0..1. */
export function cutAround(box, W, H) {
  const side = Math.min(W, H, Math.max(box.w * W, box.h * H) * AROUND), x = (box.x + box.w / 2) * W - side / 2, y = (box.y + box.h / 2) * H - side / 2;
  return { x: Math.min(W - side, Math.max(0, x)), y: Math.min(H - side, Math.max(0, y)), side };
}
/** Now and then the model marks a whole body. A box much taller than wide is one: the head is at its top. */
export function faceOf(b, W, H) { if (b.h * H < b.w * W * 1.7) return b; const w = b.w / 2; return { x: b.x + w / 2, y: b.y, w, h: Math.min(b.h, (w * W * 1.2) / H) }; }
/** Who can be chosen: without faces far smaller than the largest. */
export function choices(people) { const top = Math.max(0, ...people.map((p) => p.h)); return people.filter((p) => p.h >= top * SMALL); }

async function open(file) { const url = URL.createObjectURL(file), img = new Image(); try { img.src = url; await img.decode(); return img; } finally { URL.revokeObjectURL(url); } }
function draw(img, cut) {
  const w = cut?.side ?? img.naturalWidth, h = cut?.side ?? img.naturalHeight, k = Math.min(1, SIDE / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, cut?.x ?? 0, cut?.y ?? 0, w, h, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.85).split(',')[1];
}
async function ask(image, middle) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 45000);
  try { // text/plain: Apps Script cannot answer the browser's extra permission request that json needs
    const r = await fetch(LOOK_API, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify({ image, middle }), signal: stop.signal });
    if (!r.ok) return { why: 'fail' }; let d = await r.json(); if (d.answer) d = readAnswer(d.answer); return d.error ? { why: d.error === 'busy' ? 'busy' : 'fail' } : d.face ? d : { why: 'noface' };
  } finally { clearTimeout(t); }
}
/**
 * {ok: true, look} | {ok: false, why: 'noface'|'busy'|'fail'} | {ok: true, people: [{x, y, w, h}], choose(index)}: more than one person, boxes as parts of the
 * picture from left to right; choose(index) gives one of the first two answers.
 */
export async function analyse(file, base) {
  if (!photoOn()) return { ok: false, why: 'fail' };
  try {
    const img = await open(file), d = await ask(draw(img), false); if (d.why) return { ok: false, why: d.why };
    const people = choices((d.people ?? []).map((p) => faceOf(p, img.naturalWidth, img.naturalHeight))); if (people.length < 2) return { ok: true, look: cleanLook(d.look, base) };
    return { ok: true, people, async choose(i) {
      try { const one = await ask(draw(img, cutAround(people[i], img.naturalWidth, img.naturalHeight)), true); return one.why ? { ok: false, why: one.why } : { ok: true, look: cleanLook(one.look, base) }; } catch { return { ok: false, why: 'fail' }; }
    } };
  } catch { return { ok: false, why: 'fail' }; }
}
