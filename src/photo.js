// Photo -> look. The picture is shrunk here (which also drops location and camera data), sent once for analysis, and not kept.
import { LOOK_API } from './shared/config.js'; import { cleanLook } from './shared/player.js';
const SIDE = 640;
export const photoOn = () => !!LOOK_API;
async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode(); const k = Math.min(1, SIDE / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k)); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.85).split(',')[1];
  } finally { URL.revokeObjectURL(url); }
}
// text/plain: Apps Script cannot answer the browser's extra permission request that json needs.
export async function analyse(file, base) {
  if (!photoOn()) return { ok: false, why: 'fail' };
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 45000);
  try {
    const r = await fetch(LOOK_API, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify({ image: await shrink(file) }), signal: stop.signal });
    if (!r.ok) return { ok: false, why: 'fail' }; const d = await r.json(); if (d.error) return { ok: false, why: d.error === 'busy' ? 'busy' : 'fail' };
    return d.face ? { ok: true, look: cleanLook(d.look, base) } : { ok: false, why: 'noface' };
  } catch { return { ok: false, why: 'fail' }; } finally { clearTimeout(t); }
}
