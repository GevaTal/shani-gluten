// Live instruments (oscillators) for notes that are held: brass, reeds, strings, voices, synth bass.
import { hz } from './dsp.js';
// harmonics of the custom waves
const WAVES = { reed: [1, 0.75, 0.5, 0.62, 0.34, 0.4, 0.2, 0.24, 0.12, 0.14, 0.07, 0.08], clar: [1, 0.04, 0.72, 0.06, 0.42, 0.1, 0.22, 0.1, 0.12, 0.05, 0.06], organ: [1, 0.8, 0.55, 0.35, 0, 0.22, 0, 0.2], bassoon: [0.6, 1, 0.85, 0.4, 0.28, 0.2, 0.14, 0.08] };
const waves = new WeakMap();
function wave(ctx, n) { let m = waves.get(ctx); if (!m) waves.set(ctx, m = {}); if (!m[n]) { const h = WAVES[n], im = new Float32Array(h.length + 1); im.set(h, 1); m[n] = ctx.createPeriodicWave(new Float32Array(h.length + 1), im); } return m[n]; }
// o: oscillators [wave, cents, half steps, level]; cut: filter [start, peak, hold] in Hz, plus key = times the note's frequency; env [attack, decay, sustain, release]
export const PRESETS = {
  clarinet: { o: [['clar', 0, 0, 1]], cut: [900, 4200, 3000], q: 0.5, env: [0.03, 0.1, 0.85, 0.06], vib: [5.2, 14, 0.22], vol: 0.51, scoop: 60 },
  bassoon: { o: [['bassoon', 0, 0, 1]], cut: [500, 1700, 1200], q: 0.9, env: [0.025, 0.1, 0.7, 0.06], vol: 0.43 },
  accordion: { o: [['reed', -9, 0, 0.6], ['reed', 8, 0, 0.6]], cut: [2500, 4800, 4200], q: 0.4, env: [0.018, 0.1, 0.85, 0.045], vol: 0.58 },
  bandoneon: { o: [['reed', -3, 0, 0.6], ['reed', 3, 12, 0.35]], cut: [1500, 3800, 2600], q: 0.5, env: [0.012, 0.14, 0.7, 0.06], vol: 0.53 },
  violin: { o: [['sawtooth', -4, 0, 0.6], ['sawtooth', 5, 0, 0.5]], cut: [1500, 4200, 3300], q: 0.9, env: [0.06, 0.12, 0.85, 0.09], vib: [5.7, 24, 0.14], vol: 0.62, scoop: 40, slide: 0.09 },
  strings: { o: [['sawtooth', -10, 0, 0.5], ['sawtooth', 9, 0, 0.5]], cut: [900, 3000, 2500], q: 0.4, env: [0.07, 0.2, 0.85, 0.18], vol: 0.44 },
  brass: { o: [['sawtooth', -6, 0, 0.6], ['sawtooth', 6, 0, 0.6]], cut: [500, 4200, 2100], q: 0.9, env: [0.022, 0.12, 0.75, 0.07], vib: [5, 10, 0.3], vol: 0.59, scoop: 90 },
  lowBrass: { o: [['sawtooth', -5, 0, 0.6], ['sawtooth', 5, 0, 0.6], ['sine', 0, -12, 0.5]], cut: [260, 2100, 900], q: 1.1, env: [0.018, 0.14, 0.7, 0.07], vol: 0.54, scoop: 70 },
  muteTpt: { o: [['sawtooth', 0, 0, 1]], type: 'bandpass', cut: [1000, 1900, 1650], q: 1.1, env: [0.018, 0.1, 0.8, 0.05], vib: [5.4, 16, 0.18], vol: 1.3, scoop: 80 },
  sadBone: { o: [['sawtooth', -4, 0, 0.6], ['sawtooth', 4, 0, 0.6]], cut: [350, 1500, 700], q: 2.2, env: [0.05, 0.25, 0.8, 0.12], vib: [4.6, 38, 0.1], vol: 0.42, scoop: 110, slide: 0.12 },
  tubaBass: { o: [['triangle', 0, 0, 1], ['sawtooth', 0, 0, 0.3], ['sine', 0, 12, 0.2]], cut: [300, 1000, 520], q: 0.8, env: [0.015, 0.12, 0.65, 0.05], vol: 0.5, scoop: 50 },
  disco: { o: [['sawtooth', 0, 0, 0.6], ['square', 0, 0, 0.35], ['sine', 0, 0, 0.6]], cut: [500, 1900, 480], q: 2, env: [0.005, 0.16, 0.6, 0.04], vol: 0.42, fast: 1 },
  organ: { o: [['organ', 0, 0, 1]], cut: [2500, 3200, 2800], q: 0.4, env: [0.01, 0.1, 0.85, 0.06], vib: [6.1, 7, 0], vol: 0.32 },
  choir: { o: [['sawtooth', -11, 0, 0.6], ['sawtooth', 11, 0, 0.6]], type: 'bandpass', cut: [600, 820, 760], q: 0.8, env: [0.09, 0.2, 0.9, 0.2], vib: [4.9, 12, 0.1], vol: 0.5 },
  heavy: { o: [['sawtooth', -7, 0, 0.6], ['sawtooth', 7, 0, 0.6]], env: [0.003, 0.08, 0.85, 0.03], vol: 0.5, drive: 1 },
};
/** play one note or chord; returns { end, n } (n = oscillators used) */
export function voice(ctx, out, name, t, notes, dur, vel, from) {
  const P = PRESETS[name], [a, d, s, r] = P.env, hold = Math.max(dur - 0.01, a + 0.01), end = t + hold + r * 3.2, amp = ctx.createGain(), g = amp.gain, v = P.vol * vel / Math.sqrt(notes.length), nodes = [amp]; let into = amp;
  g.setValueAtTime(0, t); g.linearRampToValueAtTime(v, t + a); g.setTargetAtTime(v * s, t + a, d); g.setTargetAtTime(0, t + hold, r);
  if (P.cut) { const f = ctx.createBiquadFilter(), k = 0.6 + vel * 0.5; f.type = P.type ?? 'lowpass'; f.Q.value = P.q; f.frequency.setValueAtTime(P.cut[0], t); f.frequency.linearRampToValueAtTime(P.cut[1] * k, t + Math.max(a, 0.01) * 1.3); f.frequency.setTargetAtTime(P.cut[2] * k, t + a * 1.3, P.fast ? 0.05 : 0.14); f.connect(amp); into = f; nodes.push(f); }
  let lfo; if (P.vib && dur > 0.24) { const o = ctx.createOscillator(); lfo = ctx.createGain(); o.frequency.value = P.vib[0]; lfo.gain.setValueAtTime(0, t + P.vib[2]); lfo.gain.linearRampToValueAtTime(P.vib[1], t + P.vib[2] + 0.18); o.connect(lfo); o.start(t); o.stop(end); nodes.push(o, lfo); }
  let last, k = 0, count = 0; const thin = notes.length > 2 && P.o.length > 1; // big chords: one oscillator per note, detuned in turn
  for (const m of notes) for (const [w, cents, up, lv] of thin ? [P.o[k++ % P.o.length]].map((x) => [x[0], x[1], 0, 1]) : P.o) {
    count++;
    const o = ctx.createOscillator(), f = hz(m + up); if (WAVES[w]) o.setPeriodicWave(wave(ctx, w)); else o.type = w;
    if (from) { o.frequency.setValueAtTime(hz(from + up), t); o.frequency.exponentialRampToValueAtTime(f, t + Math.min(P.slide ?? 0.07, dur * 0.4)); } else o.frequency.setValueAtTime(f, t);
    if (P.scoop && !from && dur > 0.2) { o.detune.setValueAtTime(cents - P.scoop, t); o.detune.linearRampToValueAtTime(cents, t + 0.05); } else o.detune.value = cents;
    lfo?.connect(o.detune); if (lv === 1) o.connect(into); else { const lg = ctx.createGain(); lg.gain.value = lv; o.connect(lg); lg.connect(into); nodes.push(lg); }
    o.start(t); o.stop(end); nodes.push(o); last = o;
  }
  amp.connect(out); last.onended = () => { for (const n of nodes) n.disconnect(); };
  return { end, n: count };
}
