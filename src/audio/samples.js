// Instruments made once as short recordings, then played like samples: one buffer source per note, so the CPU cost is tiny.
import { SR, hz, buf, add, ad, modes, hiss, bq, nz, rnd, rr, seed, sine, map, glide, crunch, finish, talk, saw } from './dsp.js';

// --- plucked strings (Karplus-Strong, tuned with an allpass)
function pluck(m, sec, { damp = 0.5, loss = 0.996, bright = 1, pos = 0.18, click = 0 }) {
  const f = hz(m), P = SR / f - damp, N = Math.floor(P - 0.35), fr = P - N, c = (1 - fr) / (1 + fr), d = new Float32Array(N), out = buf(sec), lp = bq('lp', Math.min(16000, 900 * bright + f * 5 * bright), 0.6);
  for (let i = 0; i < N; i++) d[i] = lp(nz()); const cut = Math.max(1, Math.round(N * pos)), e = d.slice(); for (let i = 0; i < N; i++) d[i] = e[i] - e[(i + N - cut) % N] * 0.9;
  let mean = 0; for (const v of d) mean += v / N; for (let i = 0; i < N; i++) d[i] -= mean;
  let p = 0, l = 0, ax = 0, ay = 0;
  for (let i = 0; i < out.length; i++) { const x = d[p]; out[i] = x; const y = (x * (1 - damp) + l * damp) * loss; l = x; const z = c * y + ax - c * ay; ax = y; ay = z; d[p] = z; p = (p + 1) % N; }
  if (click) hiss(out, 0, 0.02, 'bp', () => 2400, 1, (t) => click * ad(t, 0.0005, 0.004)); return out;
}
const body = (x, f, g) => { const b = bq('pk', f, 1.2, g); return map(x, b); };
const norm = (x, p = 0.8) => { let k = 0; for (const v of x) k = Math.max(k, Math.abs(v)); return map(x, (v) => v * p / k); };
export const TONES = {
  pizz: (m) => map(body(pluck(m, 0.7, { damp: 0.5, loss: 0.975 + Math.min(0.018, (84 - m) * 0.0005), bright: 1.3, pos: 0.3 }), 300, 5), (v, t) => v * Math.exp(-t * 5)),
  nylon: (m) => body(pluck(m, 1.6, { damp: 0.42, loss: 0.994, bright: 1.6, pos: 0.2, click: 0.08 }), 220, 4),
  oud: (m) => body(pluck(m, 1.1, { damp: 0.3, loss: 0.991, bright: 3, pos: 0.1, click: 0.25 }), 420, 6),
  clav: (m) => map(pluck(m, 0.5, { damp: 0.12, loss: 0.985, bright: 5, pos: 0.08 }), (v, t) => Math.tanh(v * 2.2) * Math.exp(-t * 7)),
  upright: (m) => { const x = pluck(m, 1.1, { damp: 0.5, loss: 0.993, bright: 1.1, pos: 0.25, click: 0.12 }), o = sine(), h = sine(); return add(map(body(x, 180, 4), (v, t) => v * Math.exp(-t * 1.5)), 0, 1.1, (t) => (o(hz(m)) * 0.6 + h(hz(m) * 2) * 0.25) * ad(t, 0.006, 0.28)); },
  slap: (m) => { const x = pluck(m, 0.9, { damp: 0.25, loss: 0.99, bright: 4, pos: 0.12, click: 0.4 }), o = sine(); return map(add(x, 0, 0.9, (t) => o(hz(m)) * 0.75 * ad(t, 0.003, 0.22)), (v, t) => Math.tanh(v * 1.6) * Math.exp(-t * 2)); },
  vibes: (m) => modes(buf(1.6), 0, [[hz(m), 0.7, 0.5], [hz(m) * 4, 0.16, 0.16], [hz(m) * 10, 0.05, 0.03]], 0.002),
  xylo: (m) => modes(buf(0.5), 0, [[hz(m), 0.8, 0.09], [hz(m) * 3, 0.3, 0.04], [hz(m) * 6.1, 0.14, 0.015]]),
  celesta: (m) => modes(buf(1.8), 0, [[hz(m), 0.6, 0.5], [hz(m) * 2, 0.14, 0.3], [hz(m) * 4.02, 0.16, 0.12], [hz(m) * 8.1, 0.05, 0.04]], 0.002),
  glass: (m) => modes(buf(0.9), 0, [[hz(m), 0.6, 0.22], [hz(m) * 2.76, 0.28, 0.11], [hz(m) * 5.4, 0.14, 0.05], [hz(m) * 8.9, 0.07, 0.02]]),
};
// --- drums and kitchen things
const kick = (f0, f1, d, k, len = 0.5) => { const o = sine(), x = add(buf(len), 0, len, (t) => o(f1 + (f0 - f1) * Math.exp(-t / 0.022)) * ad(t, 0.001, d)); hiss(x, 0, 0.02, 'lp', () => 3500, 0.7, (t) => k * ad(t, 0.0003, 0.003)); return map(x, (v) => Math.tanh(v * 1.5) * 0.8); };
const tom = (f, d) => { const o = sine(), h = sine(), x = add(buf(d * 6), 0, d * 6, (t) => { const k = 1 + 0.55 * Math.exp(-t / 0.035); return (o(f * k) * ad(t, 0.001, d) + h(f * 1.58 * k) * 0.35 * ad(t, 0.001, d * 0.4)); }); return hiss(x, 0, 0.08, 'bp', () => 900, 0.8, (t) => 0.7 * ad(t, 0.0005, 0.012)); };
const metal = (len, d, lo, g = 1) => { const x = buf(len), hp = bq('hp', lo, 0.8), fs = [1, 1.342, 1.232, 1.717, 1.919, 2.5].map((r) => { let p = rnd(); return () => ((p = (p + 487 * r * 1.9 / SR) % 1) < 0.5 ? 1 : -1); }); return add(x, 0, len, (t) => hp(fs.reduce((a, f) => a + f(), 0) * 0.16 + nz() * 0.5) * g * ad(t, 0.0008, d)); };
export const HITS = {
  kick: () => kick(150, 48, 0.13, 0.35), kickSoft: () => kick(110, 52, 0.09, 0.12, 0.4), stomp: () => { const x = kick(120, 41, 0.2, 0.6, 0.8); hiss(x, 0, 0.3, 'lp', () => 420, 0.8, (t) => 1.1 * ad(t, 0.002, 0.05)); return map(x, (v) => Math.tanh(v * 1.4)); },
  snare: () => { const x = buf(0.35), a = sine(), b = sine(); add(x, 0, 0.3, (t) => (a(185 + 70 * Math.exp(-t / 0.01)) * 0.55 + b(331) * 0.25) * ad(t, 0.0008, 0.05)); return hiss(x, 0, 0.35, 'hp', () => 1700, 0.7, (t) => 0.55 * ad(t, 0.0008, 0.065)); },
  brush: () => { const x = buf(0.3); hiss(x, 0, 0.3, 'bp', (t) => 3800 - t * 4000, 0.6, (t) => 0.8 * Math.min(1, t / 0.012) * Math.exp(-t / 0.06)); return hiss(x, 0, 0.05, 'bp', () => 420, 1, (t) => 0.5 * ad(t, 0.001, 0.014)); },
  clap: () => { const x = buf(0.35); for (const [a, g, d] of [[0, 0.7, 0.004], [0.011, 0.8, 0.004], [0.021, 0.7, 0.005], [0.031, 1, 0.06]]) hiss(x, a, 0.3, 'bp', () => 1350, 1.1, (t) => 1.6 * g * ad(t, 0.0005, d)); return x; },
  snap: () => { const x = buf(0.16); hiss(x, 0, 0.02, 'bp', () => 1900, 2, (t) => 0.8 * ad(t, 0.0005, 0.004)); return hiss(x, 0.009, 0.15, 'bp', () => 2300, 5, (t) => 3.4 * ad(t, 0.0004, 0.017)); },
  hat: () => metal(0.09, 0.016, 7200), hatOpen: () => metal(0.36, 0.11, 6800, 0.8), shaker: () => hiss(buf(0.1), 0, 0.1, 'hp', () => 5200, 0.8, (t) => 0.5 * Math.min(1, t / 0.018) * Math.exp(-t / 0.022)),
  crash: () => { const x = metal(1.6, 0.4, 3600, 0.7); return hiss(x, 0, 1.4, 'bp', () => 5200, 0.4, (t) => 0.5 * ad(t, 0.002, 0.3)); },
  dum: () => { const o = sine(), h = sine(); const x = add(buf(0.5), 0, 0.5, (t) => (o(96 + 40 * Math.exp(-t / 0.02)) + h(205) * 0.3 * Math.exp(-t * 20)) * ad(t, 0.001, 0.12)); return hiss(x, 0, 0.03, 'lp', () => 1500, 0.8, (t) => 0.5 * ad(t, 0.0005, 0.006)); },
  tek: () => hiss(modes(buf(0.2), 0, [[1180, 0.4, 0.022], [1890, 0.35, 0.016], [2750, 0.25, 0.012], [410, 0.25, 0.03]]), 0, 0.12, 'bp', () => 4200, 0.8, (t) => 0.9 * ad(t, 0.0004, 0.014)),
  ka: () => hiss(modes(buf(0.12), 0, [[960, 0.3, 0.014], [1620, 0.25, 0.01]]), 0, 0.1, 'bp', () => 3300, 0.8, (t) => 0.6 * ad(t, 0.0004, 0.009)),
  riq: () => { const x = buf(0.2); for (let i = 0; i < 5; i++) modes(x, rr(0, 0.03), [[rr(5200, 9800), 0.2, 0.03], [rr(7000, 12000), 0.14, 0.02]]); return hiss(x, 0, 0.1, 'hp', () => 6500, 0.8, (t) => 0.3 * ad(t, 0.001, 0.02)); },
  wood: () => modes(buf(0.15), 0, [[1080, 0.7, 0.02], [1760, 0.35, 0.012], [2900, 0.15, 0.006]]), woodLo: () => modes(buf(0.18), 0, [[760, 0.7, 0.026], [1240, 0.35, 0.014], [2100, 0.15, 0.007]]),
  spoon: () => modes(buf(0.4), 0, [[3140, 0.3, 0.07], [4870, 0.25, 0.05], [7300, 0.18, 0.03], [1720, 0.2, 0.02]]), spoon2: () => modes(buf(0.4), 0, [[3700, 0.3, 0.06], [5620, 0.25, 0.045], [8300, 0.16, 0.025], [2050, 0.2, 0.02]]),
  pot: () => hiss(modes(buf(0.7), 0, [[392, 0.5, 0.12], [830, 0.3, 0.16], [1311, 0.22, 0.1], [2140, 0.16, 0.06], [3420, 0.1, 0.03]]), 0, 0.02, 'bp', () => 2500, 0.8, (t) => 0.5 * ad(t, 0.0004, 0.004)),
  lid: () => modes(buf(1), 0, [[1246, 0.22, 0.22], [1973, 0.2, 0.18], [3260, 0.18, 0.13], [4710, 0.15, 0.09], [6630, 0.12, 0.05]]), cow: () => map(modes(buf(0.35), 0, [[562, 0.5, 0.05], [845, 0.5, 0.06], [1690, 0.2, 0.02]]), (v) => Math.tanh(v * 2) * 0.7),
  tomLo: () => tom(72, 0.17), tomMid: () => tom(104, 0.13), tomHi: () => tom(148, 0.11), timp: () => { const x = modes(buf(1.3), 0, [[65.4, 0.8, 0.32], [98.5, 0.45, 0.22], [130, 0.3, 0.16], [164, 0.14, 0.1]], 0.003); return hiss(x, 0, 0.05, 'lp', () => 600, 0.8, (t) => 0.8 * ad(t, 0.001, 0.012)); },
  hey: () => { const x = buf(0.5); for (const [f, sh, a] of [[165, 1, 0], [220, 1.12, 0.012], [131, 0.92, 0.02], [262, 1.2, 0.008], [196, 1.05, 0.025]]) { const y = talk([{ c: 'h', v: 'e', w: 'i', d: 0.3, p: 1.12, q: 0.84 }], { f0: f, shift: sh, breath: 0.25, drive: 1.6 }); for (let i = 0; i < y.length; i++) x[i + Math.round(a * SR)] += y[i] * 0.3; } return x; },
  scrape: () => { const x = buf(0.35); for (let i = 0; i < 14; i++) modes(x, i * 0.02 + i * i * 0.0002, [[2600 + i * 60, 0.25, 0.006], [4100, 0.2, 0.005]]); return x; },
  whoosh: () => hiss(buf(0.9), 0, 0.9, 'bp', (t) => 400 + 6000 * (t / 0.9) ** 2, 1, (t) => 0.9 * (t / 0.9) ** 2 * (t > 0.86 ? (0.9 - t) / 0.04 : 1)),
};
const cache = new Map();
/** Float32Array of a tone at the nearest even note, and the playback rate that corrects it */
export function tone(name, midi) { const m = Math.round(midi / 2) * 2, k = name + m; if (!cache.has(k)) { seed(m * 31 + name.length); cache.set(k, norm(finish(TONES[name](m)))); } return { key: k, data: cache.get(k), rate: 2 ** ((midi - m) / 12) }; }
export function hit(name) { if (!cache.has(name)) { seed(name.length * 77 + name.charCodeAt(0)); cache.set(name, norm(finish(HITS[name]()))); } return cache.get(name); }
