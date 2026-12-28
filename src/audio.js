// Sound and music. Everything is made in code. See DESIGN.md for the interface; nothing here makes a sound or throws before unlock().
import { SR } from './audio/dsp.js';
import { tone, hit, TONES, HITS } from './audio/samples.js';
import { SFX, sfxKeys, makeSfx } from './audio/sfx.js';
import { SONGS, compile } from './audio/songs.js';
import { voice, PRESETS } from './audio/synth.js';

// measured in dev/audio.html so that all tracks are equally loud
export const LEVEL = { title: 0.74, kitchen: 0.46, bakery: 0.46, wedding: 0.44, boss: 0.42, ex: 0.42, win: 0.47, over: 0.7 };
const MAX_MUSIC = 34, MAX_SFX = 10, LOOK = 0.24, clamp01 = (v) => Math.min(1, Math.max(0, +v || 0));
const HIT_VOL = { kick: 1, kickSoft: 0.95, stomp: 0.95, snare: 0.62, brush: 0.5, clap: 0.4, snap: 0.62, hat: 0.3, hatOpen: 0.24, shaker: 0.24, crash: 0.42, dum: 1, tek: 0.72, ka: 0.42, riq: 0.3, wood: 0.5, woodLo: 0.55, spoon: 0.3, spoon2: 0.28, pot: 0.42, lid: 0.3, cow: 0.3, tomLo: 0.9, tomMid: 0.72, tomHi: 0.62, timp: 0.7, hey: 0.55, scrape: 0.32, whoosh: 0.3 };
const MINOR = new Set(['hat', 'riq', 'shaker', 'ka', 'spoon', 'spoon2', 'wood', 'woodLo']); // first to go when it gets crowded
const SCALES = { min: [0, 3, 5, 7, 10], maj: [0, 2, 4, 7, 9] };

/** opts.ctx: any BaseAudioContext (tests pass an OfflineAudioContext and call audio._tick() themselves) */
export function createAudio(opts = {}) {
  let ctx = null, out, musicBus, duckGain, sfxBus, rev, deck = null, old = [], want = null, inten = 0.6, rush = false, muted = false, paused = false, pauseAt = 0, timer = 0;
  const buffers = new Map(), songs = new Map(), voices = [], sounding = [], ready = new Set(), lastPlay = {}, turn = {}, stats = { maxVoices: 0, dropped: 0, late: 0 };
  let cornStep = 0, cornAt = -9; const todo = sfxKeys.map(([k, v]) => () => buffer('s' + k + v, makeSfx(k, v)));
  /** make a song's plucked notes and drums ahead of time */
  function prepare(id) { const seen = new Set(), l = []; for (const e of song(id).ev) { const ins = SONGS[id].ch[e.ch].ins; for (const m of [].concat(e.n)) { const k = ins === 'kit' ? 'h' + m : TONES[ins] ? ins + Math.round(m / 2) : ''; if (k && !seen.has(k)) { seen.add(k); l.push(() => { if (ins === 'kit') buffer(k, hit(m)); else { const x = tone(ins, m); buffer(x.key, x.data); } }); } } } return l; }
  const song = (id) => { if (!songs.has(id)) songs.set(id, compile(id)); return songs.get(id); };
  const buffer = (key, data) => { let b = buffers.get(key); if (!b) { b = new AudioBuffer({ length: data.length, sampleRate: SR }); b.copyToChannel(data, 0); buffers.set(key, b); } return b; };
  const G = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };

  function build() {
    // both buses -> glue compressor -> soft ceiling just under 0 dBFS
    out = G(muted ? 0 : 1); const comp = ctx.createDynamicsCompressor(); Object.assign(comp.threshold, { value: -15 }); comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = 0.004; comp.release.value = 0.16;
    const ceil = ctx.createWaveShaper(), c = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 2, a = Math.abs(x); c[i] = Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.35 * Math.tanh((a - 0.6) / 0.35)); } ceil.curve = c;
    comp.connect(G(0.5, null)).connect(ceil); ceil.connect(out); out.connect(ctx.destination);
    duckGain = G(1, comp); musicBus = G(1, duckGain); sfxBus = G(1.25, comp);
    // small bright room: 1.1 s of filtered noise, different left and right
    const n = Math.round(ctx.sampleRate * 1.1), ir = ctx.createBuffer(2, n, ctx.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let l = 0, h = 0, s = 1234 + ch * 999; for (let i = 0; i < n; i++) { const t = i / ctx.sampleRate; s = (s * 16807) % 2147483647; l += (s / 1073741823 - 1 - l) * (0.75 - 0.5 * Math.min(1, t)); h += (l - h) * 0.03; d[i] = (l - h) * Math.exp(-t / 0.24) * Math.min(1, t / 0.004); } for (const [ms, g] of [[11, 0.6], [17, 0.5], [26, 0.45], [37, 0.35]]) d[Math.round((ms + ch * 3) * ctx.sampleRate / 1000)] += g; }
    rev = ctx.createConvolver(); rev.buffer = ir; rev.connect(G(0.75, comp));
  }

  const wanted = (d) => (d.rush ? rush : rush || inten >= (d.min ?? 0));
  // --- music
  function startDeck(id, at) {
    const s = song(id), S = SONGS[id], spb = 60 / s.bpm, gain = G(LEVEL[id], musicBus), wet = G(LEVEL[id], rev), delay = ctx.createDelay(1), fb = G(0.34), nodes = [gain, wet, delay, fb], ch = {}, step = spb * 0.75;
    delay.delayTime.value = step; delay.connect(fb); fb.connect(delay); delay.connect(gain);
    for (const [k, d] of Object.entries(S.ch)) {
      const on = wanted(d), g = G(on ? d.vol : 0), pan = ctx.createStereoPanner(); pan.pan.value = d.pan ?? 0; g.connect(pan); pan.connect(gain); let input = g; nodes.push(g, pan);
      if (d.rev) { const r = G(d.rev, wet); g.connect(r); nodes.push(r); } if (d.echo) { const e = G(d.echo, delay); g.connect(e); nodes.push(e); }
      if (PRESETS[d.ins]?.drive) { const ws = ctx.createWaveShaper(), cab = ctx.createBiquadFilter(), low = ctx.createBiquadFilter(), c = new Float32Array(1025); for (let i = 0; i < 1025; i++) c[i] = Math.tanh((i / 512 - 1) * 5) * 0.7; ws.curve = c; ws.oversample = '2x'; cab.type = 'lowpass'; cab.frequency.value = 3300; cab.Q.value = 1.1; low.type = 'highpass'; low.frequency.value = 95; ws.connect(low); low.connect(cab); cab.connect(g); input = ws; nodes.push(ws, cab, low); }
      ch[k] = { g, input, on, def: d, last: 0 };
    }
    deck = { id, s, spb, t0: at, i: 0, loop: 0, gain, wet, ch, nodes, over: 0 };
  }
  function fade(d, sec) { for (const g of [d.gain.gain, d.wet.gain]) { g.cancelScheduledValues(ctx.currentTime); g.setValueAtTime(g.value, ctx.currentTime); g.linearRampToValueAtTime(0, ctx.currentTime + sec); } d.over = ctx.currentTime + sec + 0.4; old.push(d); }
  function setMusic(id) {
    if (!ctx) return; if (deck && deck.id === id) return;
    const now = ctx.currentTime, had = !!deck; if (deck) fade(deck, id === 'over' ? 0.12 : 0.7); deck = null;
    if (id && SONGS[id]) { startDeck(id, now + (had ? 0.3 : 0.08)); if (paused) { pauseAt = deck.t0; deck.gain.gain.value = deck.wet.gain.value = 0; } }
  }
  const live = (list, t) => { let n = 0; for (let i = list.length - 1; i >= 0; i--) { if (list[i].end < t) { list[i] = list[list.length - 1]; list.pop(); } else if (list[i].at <= t) n += list[i].n; } return n; };
  function sample(dest, data, key, t, vol, rate, stopAt) {
    const b = ctx.createBufferSource(), g = ctx.createGain(); b.buffer = buffer(key, data); b.playbackRate.value = rate; g.gain.value = vol; b.connect(g); g.connect(dest); b.start(t); let end = t + data.length / SR / rate;
    if (stopAt && stopAt < end) { g.gain.setValueAtTime(vol, stopAt); g.gain.setTargetAtTime(0, stopAt, 0.03); end = stopAt + 0.16; b.stop(end); } b.onended = () => { b.disconnect(); g.disconnect(); }; return end;
  }
  function playEvent(d, e, t) {
    const c = d.ch[e.ch], ins = c.def.ins; const from = e.sl ? c.last : 0; if (!Array.isArray(e.n)) c.last = e.n; if (!c.on) return;
    const busy = live(voices, t); stats.maxVoices = Math.max(stats.maxVoices, busy + live(sounding, t));
    if (ins === 'kit') { if (busy > MAX_MUSIC + 4 && MINOR.has(e.n)) return void stats.dropped++; voices.push({ at: t, n: 1, end: sample(c.input, hit(e.n), 'h' + e.n, t, HIT_VOL[e.n] * e.v, 1 + (e.v - 0.6) * 0.05) }); return; }
    const notes = Array.isArray(e.n) ? e.n : [e.n], dur = e.d * d.spb; if (busy > MAX_MUSIC - notes.length && notes.length > 1) return void stats.dropped++;
    if (TONES[ins]) { const roll = ins === 'nylon' ? 0.012 : ins === 'pizz' ? 0.006 : 0; notes.forEach((m, i) => { const x = tone(ins, m); voices.push({ at: t, n: 1, end: sample(c.input, x.data, x.key, t + i * roll, e.v / Math.sqrt(notes.length) * 0.75, x.rate, ins === 'slap' || ins === 'clav' || ins === 'upright' ? t + dur : c.def.cut ? t + dur * c.def.cut : 0) }); }); } else { const r = voice(ctx, c.input, ins, t, notes, dur, e.v, from); voices.push({ at: t, n: r.n, end: r.end }); }
  }
  function tick() {
    // prepare effects and instruments a little at a time
    if (todo.length) { const until = performance.now() + 5; while (todo.length && performance.now() < until) todo.shift()(); }
    if (!ctx) return; const now = ctx.currentTime;
    for (let i = old.length - 1; i >= 0; i--) if (old[i].over < now) { for (const n of old[i].nodes) n.disconnect(); old.splice(i, 1); }
    if (!deck || paused) return; const { s, spb } = deck, len = s.beats - s.loopBeat;
    for (;;) {
      const e = s.ev[deck.i], t = deck.t0 + (e.b + deck.loop * len) * spb; if (t > now + LOOK) break;
      if (t >= now - 0.03) playEvent(deck, e, Math.max(now, t)); else stats.late++;
      if (++deck.i >= s.ev.length) { deck.loop++; deck.i = s.ev.findIndex((x) => x.b >= s.loopBeat - 1e-6); }
    }
  }
  // --- effects
  function sfx(name, { pitch, pan = 0, vol = 1 } = {}) {
    const def = SFX[name]; if (!def || !ctx || muted) return; const now = ctx.currentTime; if (now - (lastPlay[name] ?? -1) < 0.03 || live(sounding, now) >= MAX_SFX) return; lastPlay[name] = now;
    let v = 0; if (def.n > 1) { v = Math.floor(Math.random() * def.n); if (v === turn[name]) v = (v + 1) % def.n; turn[name] = v; }
    let rate = Number.isFinite(pitch) && pitch > 0 ? pitch : 1;
    if (name === 'corn' || name === 'combo') { // stays in the key of the music; corn climbs a scale by itself while pickups keep coming
      const S = SONGS[deck?.id], sc = S?.minor ? SCALES.min : SCALES.maj; let key = S?.key ?? 0; if (key > 6) key -= 12;
      if (name === 'combo') rate *= 2 ** (((key + (S?.minor ? 3 : 0) + 23) % 12 - 6) / 12); else { if (Number.isFinite(pitch) && pitch > 0) { const w = 12 * Math.log2(rate); cornStep = 0; while (cornStep < 10 && sc[(cornStep + 1) % 5] + 12 * Math.floor((cornStep + 1) / 5) <= w + 0.5) cornStep++; } else cornStep = now - cornAt < 0.9 ? Math.min(10, cornStep + 1) : 0; cornAt = now; rate = 2 ** ((key - 12 + sc[cornStep % 5] + 12 * Math.floor(cornStep / 5)) / 12); }
    }
    const data = makeSfx(name, v), b = ctx.createBufferSource(), g = G(vol), p = ctx.createStereoPanner(), nodes = [b, g, p]; b.buffer = buffer('s' + name + v, data); b.playbackRate.value = rate; p.pan.value = Math.max(-1, Math.min(1, pan)) * 0.8; b.connect(g); g.connect(p); p.connect(sfxBus);
    if (def.send) { const r = G(def.send, rev); g.connect(r); nodes.push(r); } b.onended = () => { for (const n of nodes) n.disconnect(); }; b.start(now); sounding.push({ at: now, n: 1, end: now + data.length / SR / rate }); if (def.duck) duck(def.duck, 0.55);
  }
  function duck(sec = 1, to = 0.32) { if (!ctx) return; const g = duckGain.gain, now = ctx.currentTime; g.cancelScheduledValues(now); g.setTargetAtTime(to, now, 0.025); g.setTargetAtTime(1, now + sec, 0.18); }
  function setLayers() { if (!deck) return; for (const c of Object.values(deck.ch)) { const on = wanted(c.def); if (on !== c.on) { c.on = on; c.g.gain.setTargetAtTime(on ? c.def.vol : 0, ctx.currentTime, on ? 0.12 : 0.5); } } }

  const audio = {
    unlock() {
      try {
        if (!ctx) { ctx = opts.ctx ?? new (window.AudioContext ?? window.webkitAudioContext)({ latencyHint: 'interactive' }); build(); if (want) setMusic(want); if (!opts.ctx) document.addEventListener('visibilitychange', () => { if (document.hidden) ctx.suspend(); else ctx.resume(); }); }
        if (!opts.ctx && ctx.state !== 'running') ctx.resume()?.catch?.(() => {});
      } catch (e) { ctx = null; }
    },
    music(id) { want = SONGS[id] ? id : null; if (want && !ready.has(want)) { ready.add(want); todo.unshift(...prepare(want)); } setMusic(want); },
    intensity(v) { inten = clamp01(v); setLayers(); },
    /** chocolate rush: every layer plus sparkle, claps, brass and shouts on top of any track */
    rush(on) { rush = !!on; setLayers(); },
    sfx, duck: (sec) => duck(sec),
    mute(on) { muted = !!on; if (ctx) out.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.02); },
    /** freezes the music where it is; button clicks still sound */
    setPaused(on) {
      on = !!on; if (on === paused) return; paused = on; if (!ctx || !deck) return; const now = ctx.currentTime;
      if (on) pauseAt = now; else { deck.t0 += Math.max(0, now - pauseAt); }
      for (const g of [deck.gain.gain, deck.wet.gain]) { g.cancelScheduledValues(now); g.setTargetAtTime(on ? 0 : LEVEL[deck.id], now, on ? 0.04 : 0.06); }
    },
    /** 0..1: jumps up on each beat, a bit more on the first of the bar. Runs without sound too, so lights always dance. */
    get beat() {
      let b; if (ctx && deck && ctx.state !== 'suspended') b = ((paused ? pauseAt : ctx.currentTime) - (ctx.outputLatency || ctx.baseLatency || 0) - deck.t0) / deck.spb; else if (want && !paused) b = performance.now() / 60000 * (SONGS[want]?.bpm ?? 120); else return 0;
      if (b < 0) return 0; const i = Math.floor(b); return (i % 4 ? 0.8 : 1) * Math.exp(-4.5 * (b - i));
    },
    _tick: tick, _stats: stats, _song: song, get _deck() { return deck; }, get _ctx() { return ctx; },
    dispose() { clearInterval(timer); if (ctx && !opts.ctx) ctx.close(); ctx = null; deck = null; },
  };
  if (!opts.ctx) for (const id in SONGS) todo.push(() => { if (!ready.has(id)) { ready.add(id); todo.push(...prepare(id)); } });
  if (!opts.ctx) timer = setInterval(tick, 40); // the scheduler has to run between frames
  return audio;
}
