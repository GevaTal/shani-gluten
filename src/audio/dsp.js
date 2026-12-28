// Small sample-by-sample synthesis kit. No browser APIs: it also runs in node for tests.
export const SR = 44100, TAU = Math.PI * 2;
export const hz = (m) => 440 * 2 ** ((m - 69) / 12);
let s = 1;
export const seed = (v) => { s = (v * 2654435761) >>> 0 || 1; };
export const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const nz = () => rnd() * 2 - 1, rr = (a, b) => a + rnd() * (b - a);
export const buf = (sec) => new Float32Array(Math.ceil(sec * SR));
/** add fn(t) into out from `at` seconds for `dur` seconds */
export function add(out, at, dur, fn) { const i0 = Math.round(at * SR), n = Math.min(out.length - i0, Math.round(dur * SR)); for (let i = 0; i < n; i++) out[i0 + i] += fn(i / SR); return out; }
/** attack a, then exponential decay with time constant d */
export const ad = (t, a, d) => (t < a ? t / a : Math.exp(-(t - a) / d));
/** rises, holds, falls: smooth window for a sound of length d */
export const win = (t, d, a = 0.01, r = 0.05) => Math.max(0, Math.min(1, t / a, (d - t) / r));
export const mix = (a, b, k) => a + (b - a) * Math.min(1, Math.max(0, k));
/** exponential glide a -> b over d seconds */
export const glide = (t, a, b, d) => a * (b / a) ** Math.min(1, t / d);
export const sine = (p = 0) => (f) => { p += f / SR; return Math.sin(TAU * p); };
export const tri = (p = 0) => (f) => { p = (p + f / SR) % 1; return 4 * Math.abs(p - 0.5) - 1; };
const blep = (p, d) => (p < d ? ((p /= d), p + p - p * p - 1) : p > 1 - d ? ((p = (p - 1) / d), p * p + p + p + 1) : 0);
export const saw = (p = 0) => (f) => { const d = f / SR; p = (p + d) % 1; return 2 * p - 1 - blep(p, d); };
export const sq = (p = 0, w = 0.5) => (f) => { const d = f / SR; p = (p + d) % 1; return (p < w ? 1 : -1) + blep(p, d) - blep((p + 1 - w) % 1, d); };
/** biquad: lp hp bp pk. f.set(freq, q) while running. */
export function bq(type, f0, q0 = 0.707, db = 0) {
  let b0, b1, b2, a1, a2, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  const f = (x) => { const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
  f.set = (fr, q = q0) => {
    const w = TAU * Math.min(fr, SR * 0.45) / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q), A = 10 ** (db / 40); let a0 = 1 + al;
    if (type === 'lp') { b1 = 1 - c; b0 = b2 = b1 / 2; } else if (type === 'hp') { b1 = -1 - c; b0 = b2 = -b1 / 2; } else if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; } else { a0 = 1 + al / A; b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; }
    a1 = -2 * c / a0; a2 = (type === 'pk' ? 1 - al / A : 1 - al) / a0; b0 /= a0; b1 /= a0; b2 /= a0; return f;
  };
  return f.set(f0, q0);
}
/** noise through a filter whose frequency moves: fr(t) */
export function hiss(out, at, dur, type, fr, q, amp) { const f = bq(type, 1000, q); let i = 0; return add(out, at, dur, (t) => { if (!(i++ & 15)) f.set(fr(t), q); return f(nz()) * amp(t); }); }
/** ringing partials: [[freq, amp, decay], ...] */
export function modes(out, at, list, a = 0.001) { for (const [f, g, d] of list) { const o = sine(); add(out, at, Math.min(d * 7, out.length / SR - at), (t) => o(f) * g * ad(t, a, d)); } return out; }
/** bread crunch: lots of tiny broken grains, dense at first */
export function crunch(out, at, dur, n, lo, hi, g) {
  for (let i = 0; i < n; i++) { const u = rnd() ** 1.7, f = bq('bp', lo * (hi / lo) ** rnd(), rr(1.5, 5)), d = rr(0.0015, 0.009), a = g * rr(0.3, 1) * (1 - u * 0.75); add(out, at + u * dur, d * 7, (t) => f(nz()) * 3 * a * ad(t, 0.0004, d)); }
  return out;
}
export const map = (out, fn) => { for (let i = 0; i < out.length; i++) out[i] = fn(out[i], i / SR); return out; };
/** trim silence at the end, fade the last few ms, remove rumble */
export function finish(out) {
  const h = bq('hp', 28); let pk = 0; for (let i = 0; i < out.length; i++) { out[i] = h(out[i]); pk = Math.max(pk, Math.abs(out[i])); }
  let e = out.length - 1; while (e > 400 && Math.abs(out[e]) < pk * 0.002) e--; out = out.slice(0, e + 1); const n = Math.min(400, out.length >> 2); for (let i = 0; i < n; i++) out[out.length - 1 - i] *= i / n; return out;
}
/** loudest 100 ms (or the whole sound if it is shorter), ear-weighted: bass counts less, 2-5 kHz a little more */
export function loud(x, rate = SR) { const h = bq('hp', 100 * SR / rate, 0.6), p = bq('pk', 3000 * SR / rate, 0.6, 4), w = Math.round(rate * 0.1); let e = 0, best = 0; const q = new Float32Array(x.length); for (let i = 0; i < x.length; i++) { const y = p(h(x[i])); q[i] = y * y; e += q[i]; if (i >= w) e -= q[i - w]; best = Math.max(best, e); } return Math.sqrt(best / w); }
export function peak(x) { let p = 0; for (let i = 0; i < x.length; i++) p = Math.max(p, Math.abs(x[i])); return p; }

// --- formant voice
const V = { a: [760, 1180, 2500], e: [520, 1800, 2500], i: [290, 2250, 3000], o: [520, 880, 2400], u: [320, 800, 2250], x: [500, 1450, 2450] };
/** syl: [{c, v, w, d, p, q, g}] = consonant, vowel, vowel it slides to, seconds, pitch at start and end (times f0), gain */
export function talk(syl, { f0 = 130, shift = 1, rough = 0, breath = 0.04, vib = 0, tail = 0.12, drive = 1 } = {}) {
  const total = syl.reduce((a, y) => a + y.d, 0) + tail, out = buf(total), g1 = saw(), F = [bq('bp', 500, 7), bq('bp', 1500, 11), bq('bp', 2500, 12), bq('bp', 3500, 10)], G = [1, 1.1, 0.75, 0.35], tilt = bq('lp', 2600, 0.6), nose = bq('lp', 380, 0.8), sh = bq('bp', 3300, 1.1); let at = 0, i = 0, amp = 0, jit = 0, cur = V[syl[0].v].slice();
  for (const y of syl) {
    const A = V[y.v], B = V[y.w ?? y.v], n = Math.round(y.d * SR), c = y.c || '', cl = { m: 0.07, n: 0.06, l: 0.05, b: 0.05, g: 0.05, d: 0.04, s: 0.11, h: 0.06, r: 0.06 }[c] ?? 0;
    for (let k = 0; k < n && i < out.length; k++, i++) {
      const t = k / SR, u = t / y.d, p = mix(y.p ?? 1, y.q ?? y.p ?? 1, u ** 0.8);
      if (!(i & 31)) { jit = jit * 0.96 + nz() * 0.0022; for (let j = 0; j < 3; j++) { cur[j] += ((mix(A[j], B[j], (u - 0.25) * 1.8)) * shift - cur[j]) * 0.045; F[j].set(cur[j], [7, 11, 12][j]); } }
      const f = f0 * p * (1 + jit + vib * Math.sin(TAU * 5.8 * t) * Math.min(1, t * 3)), src = g1(f), sub = rough ? 1 - rough * (0.5 + 0.5 * Math.sin(TAU * i / SR * f * 0.5)) : 1, con = t < cl;
      amp += ((con ? ({ m: 0.5, n: 0.5, l: 0.45, h: 0.05, s: 0, r: 0.4 }[c] ?? 0.03) : (y.g ?? 1) * Math.min(1, (y.d - t) / 0.05)) - amp) * 0.0045;
      const ex = (tilt(src) * 1.6 * sub + nz() * breath) * amp; let v = 0; for (let j = 0; j < 4; j++) v += F[j](ex) * G[j] * 3;
      if (con && 'mnl'.includes(c)) v = v * 0.4 + nose(ex) * 1.1;
      if (c === 's' && con) v += sh(nz()) * 0.55 * win(t, cl, 0.03, 0.03); if (c === 'h' && con) v += F[1](nz() * 0.5) * 0.7;
      if ('bgd'.includes(c) && c && t > cl && t < cl + 0.018) v += (c === 'b' ? nose(nz()) : sh(nz())) * 0.6 * (1 - (t - cl) / 0.018); if (c === 'r' && con) v *= 0.55 + 0.45 * Math.sin(TAU * 26 * t);
      out[i] = Math.tanh(v * drive) / Math.max(1, drive * 0.7);
    }
    at += y.d;
  }
  return out;
}
