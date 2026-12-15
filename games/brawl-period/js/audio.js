// Brawl Period: procedural audio (SFX + chiptune music).
// Every sound is synthesized at runtime with the Web Audio API: no audio files, no libraries.
// All melodies and chord progressions in this file are original compositions for this game.
//
// Usage:
//   import { audio, SFX_NAMES } from './audio.js';
//   button.onclick = () => { audio.unlock(); audio.music('menu'); };
//   audio.play('hit_m', { vol: 0.9, pitch: 0.95 + Math.random() * 0.1, pan: -0.3 });
//   const h = audio.loop('plasma_charge'); h.setPitch(1 + charge); ... h.stop();
//
// Graph: voices -> sfx bus ----------------\
//        players -> music bus -> duck gain --> master -> compressor -> destination

const WIN = typeof window !== 'undefined' ? window : undefined;
const AC = WIN ? (WIN.AudioContext || WIN.webkitAudioContext) : undefined;
const OAC = WIN ? (WIN.OfflineAudioContext || WIN.webkitOfflineAudioContext) : undefined;

const MAX_VOICES = 24;     // simultaneous one-shot SFX
const MAX_LOOPS = 8;       // simultaneous loops (oldest dropped)
const RETRIGGER = 0.03;    // min seconds between two plays of the same SFX
const LOOKAHEAD = 0.12;    // music scheduling horizon (s)
const TICK_MS = 25;        // scheduler period
const XFADE = 0.6;         // music crossfade (s)

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const fin = (x, d) => (typeof x === 'number' && isFinite(x) ? x : d);
const rnd = Math.random;
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

const warnings = [];
function devWarn(msg) {
  warnings.push(msg);
  try { console.warn('[audio] ' + msg); } catch (e) { /* ignore */ }
}

// Smoothly take over an AudioParam from "now" (keeps its current value).
function holdParam(p, t) {
  try {
    if (typeof p.cancelAndHoldAtTime === 'function') { p.cancelAndHoldAtTime(t); return; }
  } catch (e) { /* fall through */ }
  const v = p.value;
  p.cancelScheduledValues(t);
  p.setValueAtTime(v, t);
}

// ---------------------------------------------------------------------------
// Shared resources (noise buffers, pulse waves, distortion curves)
// ---------------------------------------------------------------------------
function noiseBuf(ac, kind, seconds) {
  const sr = ac.sampleRate, n = Math.max(1, Math.floor(sr * seconds));
  const buf = ac.createBuffer(1, n, sr);
  const d = buf.getChannelData(0);
  if (kind === 'w') {                      // white
    for (let i = 0; i < n; i++) d[i] = rnd() * 2 - 1;
  } else if (kind === 'c') {               // crunchy: sample-and-hold (~10 kHz) + 4-bit quantised
    let hold = 0, v = 0;
    const base = Math.max(2, Math.round(sr / 11000));
    for (let i = 0; i < n; i++) {
      if (hold-- <= 0) { hold = base + ((rnd() * 3) | 0); v = Math.round((rnd() * 2 - 1) * 7) / 7; }
      d[i] = v * 0.9;
    }
  } else if (kind === 'b') {               // brown (seam-corrected so it loops without a click)
    let last = 0, peak = 0;
    for (let i = 0; i < n; i++) { last = (last + 0.02 * (rnd() * 2 - 1)) / 1.02; d[i] = last; }
    const drift = d[n - 1] - d[0];
    for (let i = 0; i < n; i++) { d[i] -= drift * (i / (n - 1)); peak = Math.max(peak, Math.abs(d[i])); }
    const k = 0.95 / (peak || 1);
    for (let i = 0; i < n; i++) d[i] *= k;
  } else {                                  // 'm' metallic: short periodic LFSR-style sequence
    const seq = [];
    for (let i = 0; i < 93; i++) seq.push(rnd() < 0.5 ? -0.8 : 0.8);
    const hold = Math.max(1, Math.round(sr / 8000));
    for (let i = 0; i < n; i++) d[i] = seq[Math.floor(i / hold) % 93];
  }
  return buf;
}

// Band-limited pulse wave with duty `duty` and a gentle harmonic roll-off (keeps it from being shrill).
function pulseWave(ac, duty, roll) {
  const nh = 48;
  const re = new Float32Array(nh + 1), im = new Float32Array(nh + 1);
  for (let n = 1; n <= nh; n++) {
    const k = Math.PI * n, a = 1 / (1 + Math.pow(n / roll, 2));
    re[n] = (a * Math.sin(2 * k * duty)) / k;
    im[n] = (a * (1 - Math.cos(2 * k * duty))) / k;
  }
  return ac.createPeriodicWave(re, im);
}

function tanhCurve(k) {
  const n = 2048, c = new Float32Array(n), d = Math.tanh(k);
  for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = Math.tanh(k * x) / d; }
  return c;
}

const vols = { master: 0.8, music: 0.55, sfx: 0.9 };

function buildEngine(ac) {
  const E = { ac, pan: typeof ac.createStereoPanner === 'function', offline: false };
  const comp = ac.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.knee.value = 10;
  comp.ratio.value = 3.5;
  comp.attack.value = 0.004;
  comp.release.value = 0.2;
  E.master = ac.createGain();
  E.master.gain.value = vols.master;
  E.master.connect(comp);
  comp.connect(ac.destination);
  E.duck = ac.createGain();
  E.duck.connect(E.master);
  E.musicBus = ac.createGain();
  E.musicBus.gain.value = vols.music;
  E.musicBus.connect(E.duck);
  E.sfxBus = ac.createGain();
  E.sfxBus.gain.value = vols.sfx;
  E.sfxBus.connect(E.master);
  E.buf = { w: noiseBuf(ac, 'w', 2), c: noiseBuf(ac, 'c', 1), b: noiseBuf(ac, 'b', 2), m: noiseBuf(ac, 'm', 0.5) };
  E.wave = {
    p12: pulseWave(ac, 0.125, 22), p25: pulseWave(ac, 0.25, 22), p50: pulseWave(ac, 0.5, 22),
    s25: pulseWave(ac, 0.25, 7), s50: pulseWave(ac, 0.5, 6),     // softened variants
  };
  E.curve = { soft: tanhCurve(1.6), drive: tanhCurve(4), hard: tanhCurve(10) };
  return E;
}

// ---------------------------------------------------------------------------
// SFX voice: a tiny DSL for building one sound. Times are nominal seconds (divided by pitch),
// frequencies are nominal Hz (multiplied by pitch), so `pitch` behaves like a playback rate.
// ---------------------------------------------------------------------------
class Voice {
  constructor(E, name, o, isLoop) {
    const ac = E.ac;
    this.E = E;
    this.ac = ac;
    this.name = name;
    this.loop = isLoop;
    this.p = clamp(fin(o.pitch, 1), 0.25, 4);
    this.ts = 1 / this.p;
    this.vol = clamp(fin(o.vol, 1), 0, 4);
    this.trim = Math.pow(10, (TRIM[name] || 0) / 20);
    this.amp = this.vol * this.trim;
    this.t0 = ac.currentTime + 0.003;
    this.out = ac.createGain();
    this.out.gain.value = isLoop ? 0 : this.amp;
    let dest = E.sfxBus;
    const pan = clamp(fin(o.pan, 0), -1, 1);
    if (pan && E.pan) {
      this.pn = ac.createStereoPanner();
      this.pn.pan.value = pan;
      this.pn.connect(dest);
      dest = this.pn;
    }
    this.out.connect(dest);
    this.srcs = [];
    this.trk = [];          // [param, base, exponent] for loop setPitch
    this.end = this.t0;
    this.tail = 0;
    this.stopped = false;
    this.dead = false;
    this.timer = 0;
  }
  T(x) { return this.t0 + x * this.ts; }
  _go(src, t, stop, offset) {
    if (offset !== undefined) src.start(t, offset); else src.start(t);
    if (stop !== undefined) {
      src.stop(stop);
      src._end = stop;
      if (stop > this.end) this.end = stop;
    } else {
      src._end = Infinity;
      this.end = Infinity;
    }
    this.srcs.push(src);
  }
  _conn(node, to) {
    if (!to) node.connect(this.out);
    else if (Array.isArray(to)) for (const d of to) node.connect(d);
    else node.connect(to);
    return node;
  }
  _sweep(param, pts, t, scale) {
    for (const [dt, val] of pts) param.exponentialRampToValueAtTime(clamp(val * scale, 1, 20000), t + dt * this.ts);
  }
  _env(param, t, o, g) {
    const s = this.ts;
    param.setValueAtTime(0, t);
    if (o.env) {
      let last = t;
      for (const [dt, val] of o.env) { last = t + dt * s; param.linearRampToValueAtTime(val * g, last); }
      return last;
    }
    const a = Math.max(0.001, fin(o.a, 0.003) * s), h = fin(o.h, 0) * s, d = fin(o.d, 0.1) * s;
    param.linearRampToValueAtTime(g, t + a);
    if (o.sus) return Infinity;
    if (h > 0) param.setValueAtTime(g, t + a + h);
    param.exponentialRampToValueAtTime(0.0001, t + a + h + d);
    return t + a + h + d;
  }
  _lfo(rate, depth, param, t, stop, type, delay) {
    const ac = this.ac;
    const o = ac.createOscillator();
    o.type = type || 'sine';
    o.frequency.value = rate;
    const g = ac.createGain();
    if (delay) {
      g.gain.setValueAtTime(0, t);
      g.gain.setValueAtTime(0, t + delay);
      g.gain.linearRampToValueAtTime(depth, t + delay + 0.08 * this.ts);
    } else g.gain.value = depth;
    o.connect(g);
    g.connect(param);
    this._go(o, t, stop);
    return o;
  }
  _am(node, am, t, stop) {
    const depth = clamp(am[1], 0, 1);
    const g = this.ac.createGain();
    g.gain.value = 1 - depth / 2;
    node.connect(g);
    const l = this._lfo(am[0] * this.p, depth / 2, g.gain, t, stop, am[2] || 'sine');
    if (this.loop) this.trk.push([l.frequency, am[0], 1]);
    return g;
  }
  track(param, base, ex = 1) { this.trk.push([param, base, ex]); }
  gain(v, to) { const g = this.ac.createGain(); g.gain.value = v; return this._conn(g, to); }
  filt(type, f, q, to, fs, at) {
    const n = this.ac.createBiquadFilter();
    const t = this.T(fin(at, 0));
    n.type = type;
    n.frequency.setValueAtTime(clamp(f * this.p, 10, 20000), t);
    n.Q.value = q !== undefined ? q : type === 'bandpass' ? 1 : 0;
    if (fs) this._sweep(n.frequency, fs, t, this.p);
    return this._conn(n, to);
  }
  shaper(curve, outG, to) {
    const ws = this.ac.createWaveShaper();
    ws.curve = this.E.curve[curve] || this.E.curve.soft;
    ws.connect(this.gain(fin(outG, 1), to));
    return ws;
  }
  echo(time, fb, wet, lp, to) {
    const ac = this.ac;
    const inp = ac.createGain();
    inp.gain.value = wet;
    const d = ac.createDelay(1);
    d.delayTime.value = clamp(time * this.ts, 0.01, 0.99);
    const f = ac.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = lp || 3000;
    const g = ac.createGain();
    g.gain.value = fb;
    inp.connect(d);
    d.connect(f);
    f.connect(g);
    g.connect(d);
    this._conn(f, to);
    const reps = Math.log(0.001) / Math.log(clamp(fb, 0.05, 0.9));
    this.tail = Math.max(this.tail, Math.min(2, reps * time * this.ts));
    return inp;
  }
  tone(o) {
    const ac = this.ac, t = this.T(fin(o.at, 0));
    const osc = ac.createOscillator();
    const w = o.w || 'sine';
    if (this.E.wave[w]) osc.setPeriodicWave(this.E.wave[w]); else osc.type = w;
    osc.frequency.setValueAtTime(clamp(o.f * this.p, 1, 20000), t);
    const pts = o.fs || (o.f2 ? [[fin(o.sw, fin(o.a, 0.003) + fin(o.h, 0) + fin(o.d, 0.1)), o.f2]] : null);
    if (pts) this._sweep(osc.frequency, pts, t, this.p);
    if (o.det) osc.detune.setValueAtTime(o.det, t);
    const g = ac.createGain();
    const end = this._env(g.gain, t, o, fin(o.g, o.env ? 1 : 0.2));
    const stop = end === Infinity ? undefined : end + 0.02;
    osc.connect(g);
    let out = g;
    if (o.am) out = this._am(g, o.am, t, stop);
    this._conn(out, o.to);
    if (o.vib) this._lfo(o.vib[0] * this.p, o.vib[1], osc.detune, t, stop, 'sine', fin(o.vib[2], 0) * this.ts);
    if (o.fm) {
      const l = this._lfo(o.fm[0] * this.p, o.fm[1] * this.p, osc.frequency, t, stop, o.fm[2] || 'sine');
      if (this.loop) this.trk.push([l.frequency, o.fm[0], 1]);
    }
    this._go(osc, t, stop);
    if (this.loop) this.trk.push([osc.frequency, o.f, 1]);
    return osc;
  }
  noise(o) {
    const ac = this.ac, t = this.T(fin(o.at, 0));
    const buf = this.E.buf[o.b || 'w'];
    const src = ac.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.playbackRate.setValueAtTime(fin(o.rate, 1) * this.p, t);
    if (this.loop) this.trk.push([src.playbackRate, fin(o.rate, 1), 1]);
    let node = src;
    if (o.ft) {
      const f = ac.createBiquadFilter();
      const fp = fin(o.fp, 1);
      f.type = o.ft;
      f.frequency.setValueAtTime(clamp(o.f * Math.pow(this.p, fp), 10, 20000), t);
      f.Q.value = o.q !== undefined ? o.q : o.ft === 'bandpass' ? 1 : 0;
      if (o.fs) this._sweep(f.frequency, o.fs, t, this.p);
      if (this.loop) this.trk.push([f.frequency, o.f, fp]);
      src.connect(f);
      node = f;
    }
    const g = ac.createGain();
    const end = this._env(g.gain, t, o, fin(o.g, o.env ? 1 : 0.2));
    const stop = end === Infinity ? undefined : end + 0.02;
    node.connect(g);
    let out = g;
    if (o.am) out = this._am(g, o.am, t, stop);
    this._conn(out, o.to);
    this._go(src, t, stop, rnd() * buf.duration * 0.9);
    return src;
  }
  lfo(rate, depth, param, type, at, dur) {
    const t = this.T(fin(at, 0));
    return this._lfo(rate * this.p, depth, param, t, dur !== undefined ? t + dur * this.ts : undefined, type);
  }
  setPitch(p) {
    if (this.stopped) return;
    p = clamp(fin(p, 1), 0.1, 8);
    const now = this.ac.currentTime;
    for (const [param, base, ex] of this.trk) {
      try { param.setTargetAtTime(clamp(base * Math.pow(p, ex), 0.01, 20000), now, 0.03); } catch (e) { /* ignore */ }
    }
  }
  finish() {
    if (this.E.offline || this.end === Infinity) return;
    const ms = (this.end + this.tail - this.ac.currentTime + 0.15) * 1000;
    this.timer = setTimeout(() => this.dispose(), Math.max(50, ms));
  }
  // Fade out over `f` seconds ending at t1 (t1 may be in the future; an earlier stop overrides a later one).
  stopAt(t1, f) {
    if (this.dead || (this.stopped && t1 >= this.stopT)) return;
    this.stopped = true;
    this.stopT = t1;
    const g = this.out.gain, now = this.ac.currentTime, ts = t1 - f;
    try {
      if (ts > now + 0.005) { g.cancelScheduledValues(ts); g.setValueAtTime(this.amp, ts); } else holdParam(g, now);
      g.linearRampToValueAtTime(0, t1);
    } catch (e) { /* ignore */ }
    for (const s of this.srcs) {
      if (s._end > t1 + 0.01) { try { s.stop(t1 + 0.01); s._end = t1 + 0.01; } catch (e) { /* ignore */ } }
    }
    this.end = t1 + 0.01;
    this.tail = 0;
    if (!this.E.offline) {
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.dispose(), Math.max(30, (t1 - this.ac.currentTime + 0.12) * 1000));
    }
  }
  stop(f = 0.04) { this.stopAt(this.ac.currentTime + f, f); }
  dispose() {
    if (this.dead) return;
    this.dead = true;
    clearTimeout(this.timer);
    try { this.out.disconnect(); } catch (e) { /* ignore */ }
    if (this.pn) { try { this.pn.disconnect(); } catch (e) { /* ignore */ } }
    const i = voices.indexOf(this);
    if (i >= 0) voices.splice(i, 1);
    loops.delete(this);
  }
}

// ---------------------------------------------------------------------------
// Per-sound level trims in dB (balances the set against each other and the music)
// ---------------------------------------------------------------------------
const TRIM = {
  jump: 5, djump: 3, step: 5, dash: 3, ledge: 5, tech: 4, airdodge: 3,
  whoosh_s: 5, whoosh_m: 3, whoosh_l: -1,
  hit_s: 7, slice: 4.5, hit_m: 4.5, hit_l: 0.5, elec: -1,
  web_shoot: 5, web_zip: 3,
  plasma_charge: -6, plasma_fire: 3, plasma_hit: 4, jet: -8, reflect: 6,
  shield_on: -4, shield_hit: 5, shield_break: 3, grab: 6, pummel: 4,
  star_ko: 2, respawn: 3, game: 3, smash_charge: -4, super_ready: 4, crowd_cheer: -2, taunt_de: -4,
  ui_move: 13, ui_select: 2, ui_back: 1, ui_error: -5,
};

// ---------------------------------------------------------------------------
// One-shot SFX definitions
// ---------------------------------------------------------------------------
const SFX = {
  // ----- movement -----
  jump(v) {
    v.tone({ w: 's25', f: 260, fs: [[0.09, 720]], a: 0.004, h: 0.03, d: 0.09, g: 0.16 });
    v.noise({ ft: 'bandpass', f: 900, fs: [[0.08, 2400]], q: 1.2, a: 0.005, d: 0.08, g: 0.22 });
    v.tone({ f: 120, f2: 70, sw: 0.06, a: 0.002, d: 0.07, g: 0.25 });
  },
  djump(v) {
    v.noise({ ft: 'bandpass', f: 600, fs: [[0.12, 3200], [0.22, 1400]], q: 1.4, env: [[0.05, 0.3], [0.07, 0.3], [0.22, 0]] });
    v.tone({ w: 'triangle', f: 520, fs: [[0.08, 1040]], a: 0.004, d: 0.1, g: 0.12 });
    v.tone({ w: 'triangle', at: 0.06, f: 780, fs: [[0.08, 1560]], a: 0.004, d: 0.12, g: 0.09 });
  },
  land(v) {
    v.tone({ f: 150, fs: [[0.09, 48]], a: 0.002, d: 0.14, g: 0.5 });
    v.noise({ b: 'c', ft: 'lowpass', f: 1400, fs: [[0.08, 400]], a: 0.002, d: 0.08, g: 0.3 });
    v.noise({ ft: 'bandpass', f: 2600, q: 1, a: 0.001, d: 0.025, g: 0.08 });
  },
  step(v) {
    v.noise({ ft: 'bandpass', f: 800, q: 1.5, a: 0.002, d: 0.035, g: 0.1 });
    v.tone({ f: 110, f2: 70, sw: 0.03, a: 0.001, d: 0.04, g: 0.1 });
  },
  dash(v) {
    v.noise({ b: 'c', ft: 'bandpass', f: 2600, fs: [[0.1, 700]], q: 1.1, a: 0.003, h: 0.02, d: 0.09, g: 0.32 });
    v.tone({ f: 130, f2: 60, sw: 0.06, a: 0.002, d: 0.07, g: 0.3 });
  },
  ledge(v) {
    const bp = v.filt('bandpass', 1900, 5);
    v.noise({ b: 'm', rate: 2, a: 0.001, d: 0.03, g: 0.6, to: bp });
    v.tone({ w: 'triangle', f: 1250, f2: 900, sw: 0.03, a: 0.001, d: 0.045, g: 0.18 });
    v.tone({ w: 'triangle', at: 0.035, f: 820, f2: 600, sw: 0.03, a: 0.001, d: 0.05, g: 0.16 });
    v.noise({ at: 0.035, ft: 'bandpass', f: 1300, q: 4, a: 0.001, d: 0.03, g: 0.3 });
    v.tone({ f: 160, f2: 90, sw: 0.04, a: 0.001, d: 0.06, g: 0.25 });
  },
  tech(v) {
    v.tone({ w: 'triangle', f: 1318.5, a: 0.002, d: 0.16, g: 0.14 });
    v.tone({ f: 2637, a: 0.002, d: 0.1, g: 0.05 });
    v.tone({ w: 'triangle', at: 0.055, f: 1975.5, a: 0.002, d: 0.28, g: 0.12, vib: [9, 12, 0.05] });
    v.noise({ ft: 'highpass', f: 5000, a: 0.002, d: 0.06, g: 0.05 });
    v.noise({ ft: 'bandpass', f: 900, fs: [[0.1, 2500]], q: 1.5, a: 0.01, d: 0.08, g: 0.12 });
  },
  roll(v) {
    v.noise({ ft: 'bandpass', f: 350, fs: [[0.14, 1500], [0.32, 500]], q: 1.6, env: [[0.12, 0.34], [0.34, 0]] });
    v.tone({ f: 90, f2: 60, sw: 0.3, env: [[0.1, 0.12], [0.32, 0]] });
  },
  airdodge(v) {
    v.noise({ ft: 'bandpass', f: 1200, fs: [[0.12, 4200], [0.3, 1800]], q: 2, env: [[0.06, 0.26], [0.3, 0]] });
    v.tone({ f: 2400, fs: [[0.3, 3000]], env: [[0.04, 0.05], [0.28, 0]], am: [28, 0.6] });
    v.tone({ f: 3200, det: 14, fs: [[0.3, 3900]], env: [[0.06, 0.035], [0.3, 0]], am: [22, 0.6] });
  },

  // ----- whiffs -----
  whoosh_s(v) {
    v.noise({ ft: 'bandpass', f: 1300, fs: [[0.05, 3000], [0.11, 1600]], q: 1.8, env: [[0.025, 0.36], [0.11, 0]] });
  },
  whoosh_m(v) {
    v.noise({ ft: 'bandpass', f: 700, fs: [[0.08, 2300], [0.18, 900]], q: 1.5, env: [[0.05, 0.42], [0.18, 0]] });
    v.noise({ b: 'c', ft: 'highpass', f: 3000, env: [[0.06, 0.04], [0.15, 0]] });
  },
  whoosh_l(v) {
    v.noise({ ft: 'bandpass', f: 320, fs: [[0.13, 1500], [0.3, 480]], q: 1.3, env: [[0.09, 0.52], [0.3, 0]] });
    v.tone({ f: 95, f2: 55, sw: 0.28, env: [[0.08, 0.18], [0.3, 0]] });
  },

  // ----- hits -----
  hit_s(v) {
    const sh = v.shaper('drive', 0.4);
    v.noise({ b: 'c', ft: 'bandpass', f: 2600, q: 0.9, a: 0.001, d: 0.06, g: 0.55, to: sh });
    v.tone({ w: 'square', f: 1100, f2: 260, sw: 0.035, a: 0.001, d: 0.04, g: 0.14, to: sh });
    v.tone({ f: 210, f2: 95, sw: 0.06, a: 0.001, d: 0.08, g: 0.45 });
  },
  hit_m(v) {
    const sh = v.shaper('drive', 0.45);
    v.noise({ b: 'c', ft: 'lowpass', f: 5000, fs: [[0.1, 1200]], a: 0.001, d: 0.11, g: 0.7, to: sh });
    v.tone({ w: 'square', f: 700, f2: 140, sw: 0.06, a: 0.001, d: 0.06, g: 0.25, to: sh });
    v.tone({ f: 170, f2: 60, sw: 0.12, a: 0.001, d: 0.16, g: 0.55 });
  },
  hit_l(v) {
    const sh = v.shaper('hard', 0.42);
    v.noise({ b: 'c', ft: 'lowpass', f: 6000, fs: [[0.2, 700]], q: 3, a: 0.001, h: 0.02, d: 0.2, g: 0.8, to: sh });
    v.tone({ w: 'square', f: 420, f2: 90, sw: 0.1, a: 0.001, d: 0.1, g: 0.3, to: sh });
    const body = v.shaper('soft', 0.7);
    v.tone({ f: 120, f2: 38, sw: 0.25, a: 0.001, h: 0.03, d: 0.28, g: 0.9, to: body });
  },
  hit_xl(v) {
    const sh = v.shaper('hard', 0.4);
    v.noise({ b: 'c', ft: 'lowpass', f: 7000, fs: [[0.35, 500]], q: 2, a: 0.001, h: 0.04, d: 0.32, g: 0.9, to: sh });
    v.noise({ ft: 'highpass', f: 2500, a: 0.001, d: 0.12, g: 0.18 });
    v.tone({ w: 'sawtooth', f: 300, f2: 60, sw: 0.18, a: 0.001, d: 0.18, g: 0.3, to: sh });
    const body = v.shaper('soft', 0.75);
    v.tone({ f: 95, f2: 30, sw: 0.5, a: 0.001, h: 0.05, d: 0.55, g: 1, to: body });
    // short ringing tail ("ear ring")
    [[987.8, 0.07], [1480, 0.05], [2217, 0.03]].forEach(([f, g]) =>
      v.tone({ at: 0.02, f, f2: f * 0.985, sw: 0.7, a: 0.002, d: 0.75, g, am: [11, 0.3] }));
  },
  // a blade going through: a bright scrape over a short thump
  slice(v) {
    const sh = v.shaper('drive', 0.4);
    v.noise({ b: 'c', ft: 'bandpass', f: 5200, fs: [[0.09, 2100]], q: 2.2, a: 0.001, d: 0.12, g: 0.6, to: sh });
    v.tone({ w: 'triangle', f: 2300, f2: 1250, sw: 0.1, a: 0.001, d: 0.12, g: 0.12 });
    v.tone({ f: 185, f2: 70, sw: 0.08, a: 0.001, d: 0.12, g: 0.5 });
  },
  kick(v) {
    const sh = v.shaper('soft', 0.8);
    v.tone({ f: 230, f2: 55, sw: 0.09, a: 0.001, h: 0.02, d: 0.17, g: 0.85, to: sh });
    v.noise({ b: 'c', ft: 'lowpass', f: 1600, fs: [[0.06, 500]], a: 0.001, d: 0.07, g: 0.45 });
    v.noise({ ft: 'bandpass', f: 3200, q: 1.5, a: 0.001, d: 0.02, g: 0.12 });
  },
  elec(v) {
    const lp = v.filt('lowpass', 5500);
    const bp = v.filt('bandpass', 1800, 0.8, lp);
    v.tone({ w: 'square', f: 140, a: 0.002, h: 0.12, d: 0.2, g: 0.32, to: bp, fm: [47, 90, 'square'] });
    v.noise({ b: 'm', rate: 2, ft: 'bandpass', f: 2200, q: 0.8, a: 0.001, h: 0.1, d: 0.2, g: 0.3, am: [60, 0.9, 'square'], to: lp });
    v.noise({ b: 'c', ft: 'bandpass', f: 2600, q: 1, a: 0.001, d: 0.05, g: 0.5, to: lp });
    v.tone({ f: 180, f2: 80, sw: 0.06, a: 0.001, d: 0.08, g: 0.45 });
  },
  fire(v) {
    v.noise({ b: 'b', ft: 'lowpass', f: 2600, fs: [[0.4, 500]], q: 0, a: 0.005, h: 0.05, d: 0.4, g: 0.9 });
    v.noise({ b: 'c', ft: 'bandpass', f: 3500, q: 0.7, a: 0.003, h: 0.05, d: 0.3, g: 0.3, am: [19, 0.85, 'square'] });
    v.noise({ ft: 'highpass', f: 1800, a: 0.001, d: 0.06, g: 0.3 });
    const sh = v.shaper('soft', 0.7);
    v.tone({ f: 160, f2: 50, sw: 0.18, a: 0.001, d: 0.2, g: 0.6, to: sh });
  },

  // ----- Web Dude -----
  web_shoot(v) {
    const lp = v.filt('lowpass', 900, 12, undefined, [[0.05, 5200], [0.1, 2000]]);
    v.tone({ w: 'sawtooth', f: 380, fs: [[0.055, 1900]], a: 0.002, h: 0.02, d: 0.07, g: 0.2, to: lp });
    v.noise({ ft: 'bandpass', f: 2500, fs: [[0.06, 6000]], q: 2.5, a: 0.002, d: 0.06, g: 0.35 });
    v.tone({ f: 900, fs: [[0.05, 2600]], a: 0.002, d: 0.07, g: 0.08 });
  },
  web_hit(v) {
    v.noise({ b: 'c', ft: 'lowpass', f: 2200, fs: [[0.14, 300]], q: 8, a: 0.002, h: 0.02, d: 0.14, g: 0.55 });
    v.tone({ w: 'triangle', f: 420, fs: [[0.1, 130]], a: 0.002, d: 0.14, g: 0.3, vib: [30, 120, 0] });
    v.noise({ ft: 'bandpass', f: 1200, q: 3, at: 0.03, a: 0.01, d: 0.1, g: 0.2, am: [35, 0.7] });
  },
  web_zip(v) {
    const bp = v.filt('bandpass', 600, 3, undefined, [[0.3, 3600]]);
    v.tone({ w: 'sawtooth', f: 300, fs: [[0.3, 1500]], env: [[0.03, 0.28], [0.24, 0.22], [0.36, 0]], to: bp });
    v.noise({ ft: 'bandpass', f: 900, fs: [[0.3, 5000]], q: 2, env: [[0.04, 0.22], [0.3, 0.15], [0.36, 0]], am: [42, 0.8, 'square'] });
    v.tone({ at: 0.26, f: 2200, f2: 2600, sw: 0.1, a: 0.002, d: 0.14, g: 0.05 });
  },
  web_trap(v) {
    v.noise({ b: 'c', ft: 'lowpass', f: 2600, fs: [[0.12, 400]], q: 6, a: 0.002, h: 0.02, d: 0.12, g: 0.6 });
    v.tone({ f: 200, f2: 70, sw: 0.08, a: 0.001, d: 0.1, g: 0.45 });
    const lp = v.filt('lowpass', 1200, 6);
    v.tone({ w: 'sawtooth', at: 0.06, f: 240, fs: [[0.25, 310], [0.5, 190]], env: [[0.05, 0.16], [0.35, 0.12], [0.5, 0]], vib: [11, 60, 0], to: lp });
    v.noise({ at: 0.08, ft: 'bandpass', f: 700, fs: [[0.4, 1400]], q: 6, env: [[0.05, 0.14], [0.42, 0]], am: [16, 0.6] });
  },

  // ----- Dr. Evil -----
  plasma_fire(v) {
    const lp = v.filt('lowpass', 5000, 3, undefined, [[0.2, 900]]);
    v.tone({ w: 'sawtooth', f: 1500, fs: [[0.18, 260]], a: 0.002, h: 0.02, d: 0.18, g: 0.2, to: lp });
    v.tone({ w: 'sawtooth', det: 25, f: 1500, fs: [[0.18, 260]], a: 0.002, h: 0.02, d: 0.18, g: 0.16, to: lp });
    v.tone({ f: 400, fs: [[0.15, 70]], a: 0.002, d: 0.2, g: 0.5 });
    v.noise({ ft: 'bandpass', f: 2200, q: 1.2, a: 0.001, d: 0.07, g: 0.35 });
    v.tone({ w: 's25', f: 1760, f2: 2600, sw: 0.08, a: 0.002, d: 0.08, g: 0.05 });
  },
  plasma_hit(v) {
    const sh = v.shaper('drive', 0.45);
    v.noise({ b: 'c', ft: 'lowpass', f: 5000, fs: [[0.1, 1500]], a: 0.001, d: 0.1, g: 0.6, to: sh });
    v.tone({ f: 190, f2: 65, sw: 0.12, a: 0.001, d: 0.16, g: 0.55 });
    v.noise({ ft: 'highpass', f: 2500, a: 0.004, h: 0.05, d: 0.25, g: 0.16, am: [48, 0.8] });
    v.tone({ w: 'sawtooth', f: 900, f2: 1600, sw: 0.25, a: 0.002, h: 0.05, d: 0.25, g: 0.06, am: [48, 0.8], to: v.filt('lowpass', 3000) });
  },
  jet_burst(v) {
    v.noise({ b: 'b', ft: 'lowpass', f: 300, fs: [[0.08, 3000], [0.45, 600]], q: 2, a: 0.01, h: 0.08, d: 0.35, g: 1 });
    v.noise({ ft: 'bandpass', f: 1500, fs: [[0.4, 700]], q: 0.8, a: 0.01, h: 0.05, d: 0.35, g: 0.2 });
    v.noise({ b: 'c', ft: 'bandpass', f: 2500, q: 1, a: 0.001, d: 0.04, g: 0.4 });
    v.tone({ f: 110, f2: 45, sw: 0.3, a: 0.003, d: 0.35, g: 0.55 });
  },
  barrier(v) {
    const lp = v.filt('lowpass', 400, 10, undefined, [[0.18, 3800], [0.5, 1500]]);
    v.tone({ w: 'p25', f: 220, a: 0.005, h: 0.15, d: 0.35, g: 0.16, to: lp });
    v.tone({ w: 'p25', f: 330, det: 6, a: 0.005, h: 0.15, d: 0.35, g: 0.12, to: lp });
    [880, 1108.7, 1318.5].forEach((f, i) =>
      v.tone({ w: 'triangle', at: 0.04 * i, f: f * 0.97, f2: f, sw: 0.05, a: 0.004, d: 0.4, g: 0.07, vib: [7, 10, 0.1] }));
    v.noise({ ft: 'highpass', f: 4000, env: [[0.1, 0.06], [0.45, 0]], am: [30, 0.6] });
    v.tone({ f: 110, f2: 80, sw: 0.2, a: 0.004, d: 0.25, g: 0.3 });
  },
  reflect(v) {
    v.noise({ b: 'c', ft: 'highpass', f: 2000, a: 0.001, d: 0.03, g: 0.35 });
    [[1240, 0.14, 0.45], [1870, 0.05, 0.35], [3410, 0.06, 0.3], [5150, 0.03, 0.18]].forEach(([f, g, d]) =>
      v.tone({ f, f2: f * 1.02, sw: 0.02, a: 0.001, d, g }));
    v.tone({ w: 'triangle', f: 600, fs: [[0.08, 2400]], a: 0.002, d: 0.09, g: 0.1 });
    v.tone({ f: 200, f2: 120, sw: 0.05, a: 0.001, d: 0.06, g: 0.25 });
  },
  rush(v) {
    v.noise({ ft: 'bandpass', f: 400, fs: [[0.15, 1300], [0.35, 500]], q: 1.2, env: [[0.06, 0.45], [0.36, 0]] });
    v.noise({ b: 'b', ft: 'lowpass', f: 700, env: [[0.03, 0.6], [0.3, 0]] });
    const bp = v.filt('bandpass', 1400, 3);
    v.noise({ b: 'm', rate: 1.6, a: 0.001, d: 0.09, g: 0.5, to: bp });
    v.tone({ w: 'square', f: 220, a: 0.001, d: 0.06, g: 0.1, to: bp });
    v.tone({ f: 140, f2: 60, sw: 0.1, a: 0.001, d: 0.12, g: 0.45 });
  },
  beam(v) {
    // 0-0.18 s charge-in, roar to ~1.5 s, release to 2.0 s
    const sh = v.shaper('drive', 0.32);
    const lp = v.filt('lowpass', 500, 4, sh, [[0.18, 2600], [1.5, 1800], [2.0, 400]]);
    v.lfo(13, 500, lp.frequency, 'sine', 0, 2.0);
    for (const [f, det] of [[55, 0], [55, 12], [110, -8], [165, 5], [220, 14]]) {
      v.tone({ w: 'sawtooth', f: f * 0.5, fs: [[0.18, f]], det, env: [[0.15, 0.14], [1.5, 0.12], [2.0, 0]], to: lp });
    }
    v.noise({ ft: 'bandpass', f: 800, fs: [[0.2, 3000], [2.0, 1500]], q: 0.8, env: [[0.15, 0.32], [1.4, 0.24], [2.0, 0]], am: [17, 0.35] });
    v.noise({ b: 'b', ft: 'lowpass', f: 400, env: [[0.1, 0.7], [1.6, 0.5], [2.0, 0]] });
    v.tone({ at: 0.15, f: 110, f2: 32, sw: 0.5, a: 0.002, d: 0.6, g: 0.8 });
    v.noise({ at: 0.15, b: 'c', ft: 'lowpass', f: 6000, fs: [[0.3, 600]], a: 0.001, d: 0.3, g: 0.5 });
    v.tone({ w: 'p12', f: 880, fs: [[0.2, 1760]], env: [[0.2, 0.035], [1.6, 0.03], [2.0, 0]], am: [23, 0.5], to: v.filt('lowpass', 4000) });
  },

  // ----- defense / grabs -----
  shield_on(v) {
    v.tone({ f: 280, fs: [[0.12, 620]], a: 0.005, h: 0.05, d: 0.18, g: 0.28 });
    v.tone({ w: 'triangle', f: 560, fs: [[0.12, 1240]], a: 0.01, h: 0.05, d: 0.2, g: 0.08, am: [24, 0.5] });
    v.noise({ ft: 'bandpass', f: 1500, fs: [[0.15, 3000]], q: 2, env: [[0.05, 0.08], [0.22, 0]] });
  },
  shield_hit(v) {
    v.tone({ f: 520, f2: 330, sw: 0.1, a: 0.001, d: 0.14, g: 0.4 });
    v.tone({ w: 'triangle', f: 1180, a: 0.001, d: 0.2, g: 0.09, am: [30, 0.4] });
    v.noise({ ft: 'bandpass', f: 1600, q: 3, a: 0.001, d: 0.07, g: 0.35 });
    v.noise({ b: 'c', ft: 'lowpass', f: 2500, a: 0.001, d: 0.04, g: 0.25 });
  },
  shield_break(v) {
    v.noise({ ft: 'highpass', f: 3000, a: 0.001, h: 0.02, d: 0.3, g: 0.28 });
    v.noise({ b: 'c', ft: 'bandpass', f: 1800, q: 1, a: 0.001, d: 0.12, g: 0.5 });
    v.tone({ f: 160, f2: 50, sw: 0.15, a: 0.001, d: 0.2, g: 0.6 });
    for (let i = 0; i < 9; i++) {
      const f = 2200 + rnd() * 3600;
      v.tone({ w: rnd() < 0.5 ? 'sine' : 'triangle', at: rnd() * 0.18, f, f2: f * 0.97, sw: 0.1, a: 0.001, d: 0.08 + rnd() * 0.15, g: 0.035 + rnd() * 0.03 });
    }
    // dizzy wobble
    v.tone({ w: 'triangle', at: 0.25, f: 900, fs: [[0.8, 500]], env: [[0.05, 0.1], [0.6, 0.08], [0.85, 0]], fm: [6.5, 160] });
    v.tone({ w: 'triangle', at: 0.25, f: 1200, fs: [[0.8, 670]], env: [[0.05, 0.05], [0.6, 0.04], [0.85, 0]], fm: [6.5, 210] });
  },
  grab(v) {
    v.noise({ b: 'c', ft: 'bandpass', f: 1100, q: 1.5, a: 0.002, d: 0.06, g: 0.45 });
    v.tone({ f: 170, f2: 90, sw: 0.06, a: 0.001, d: 0.08, g: 0.4 });
    v.tone({ w: 'p25', f: 520, f2: 390, sw: 0.04, a: 0.001, d: 0.05, g: 0.06 });
  },
  throw(v) {
    v.noise({ ft: 'bandpass', f: 2600, fs: [[0.22, 450]], q: 1.4, env: [[0.03, 0.42], [0.26, 0]] });
    v.tone({ f: 150, f2: 60, sw: 0.1, a: 0.002, d: 0.12, g: 0.35 });
    v.noise({ b: 'b', ft: 'lowpass', f: 600, env: [[0.04, 0.4], [0.22, 0]] });
  },
  pummel(v) {
    v.tone({ f: 140, f2: 65, sw: 0.05, a: 0.001, d: 0.07, g: 0.5 });
    v.noise({ b: 'c', ft: 'lowpass', f: 1800, a: 0.001, d: 0.045, g: 0.4 });
  },

  // ----- game flow -----
  ko_blast(v) {
    const sh = v.shaper('hard', 0.45);
    v.noise({ b: 'c', ft: 'lowpass', f: 8000, fs: [[0.6, 300]], q: 1, a: 0.001, h: 0.06, d: 0.9, g: 0.9, to: sh });
    v.noise({ b: 'b', ft: 'lowpass', f: 600, a: 0.003, h: 0.1, d: 1.1, g: 1 });
    const body = v.shaper('soft', 0.8);
    v.tone({ f: 85, f2: 26, sw: 0.9, a: 0.002, h: 0.08, d: 0.9, g: 1, to: body });
    v.tone({ w: 'sawtooth', f: 240, f2: 50, sw: 0.25, a: 0.001, d: 0.25, g: 0.25, to: sh });
    const ech = v.echo(0.11, 0.35, 0.4, 3000);
    v.tone({ at: 0.18, f: 700, fs: [[1.1, 2600]], env: [[0.1, 0.12], [0.8, 0.08], [1.15, 0]], vib: [9, 18, 0.2], to: [v.out, ech] });
  },
  star_ko(v) {
    const ech = v.echo(0.13, 0.45, 0.5, 6000);
    v.tone({ f: 70, f2: 40, sw: 0.2, a: 0.004, d: 0.25, g: 0.18 });
    [2093, 2637, 3136, 4186].forEach((f, i) => v.tone({ w: 'triangle', at: 0.05 + i * 0.06, f, a: 0.002, d: 0.18, g: 0.07, to: [v.out, ech] }));
    v.tone({ at: 0.31, f: 3520, a: 0.002, d: 0.4, g: 0.06, vib: [12, 25, 0], to: [v.out, ech] });
  },
  respawn(v) {
    v.noise({ ft: 'bandpass', f: 400, fs: [[0.55, 4200]], q: 3, env: [[0.4, 0.22], [0.7, 0]] });
    const lp = v.filt('lowpass', 5000);
    const ech = v.echo(0.09, 0.3, 0.35, 5000);
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
      v.tone({ w: 'p25', at: 0.08 + i * 0.05, f, a: 0.002, d: 0.16, g: 0.06, to: [lp, ech] }));
    v.tone({ at: 0.35, f: 1568, a: 0.01, d: 0.4, g: 0.06, am: [18, 0.5] });
  },
  countdown(v) {
    const lp = v.filt('lowpass', 6000);
    v.tone({ w: 'p50', f: 880, a: 0.003, h: 0.1, d: 0.12, g: 0.2, to: lp });
    v.tone({ f: 1760, a: 0.003, h: 0.05, d: 0.12, g: 0.06 });
  },
  go(v) {
    const lp = v.filt('lowpass', 7000);
    const ech = v.echo(0.12, 0.3, 0.3, 4000);
    [[1760, 'p50', 0.15], [1318.5, 'p25', 0.1], [1108.7, 'p25', 0.08], [880, 'p50', 0.1]].forEach(([f, w, g]) =>
      v.tone({ w, f: f * 0.94, f2: f, sw: 0.03, a: 0.003, h: 0.25, d: 0.3, g, vib: [8, 15, 0.12], to: [lp, ech] }));
    v.noise({ ft: 'highpass', f: 3000, a: 0.001, d: 0.1, g: 0.15 });
    v.tone({ f: 220, f2: 110, sw: 0.1, a: 0.001, d: 0.15, g: 0.3 });
  },
  game(v) {
    v.noise({ ft: 'highpass', f: 4000, a: 0.001, d: 1.1, g: 0.22 });
    v.noise({ b: 'c', ft: 'bandpass', f: 5000, q: 0.6, a: 0.001, d: 0.6, g: 0.1 });
    v.tone({ f: 120, f2: 40, sw: 0.3, a: 0.001, d: 0.45, g: 0.8 });
    const lp = v.filt('lowpass', 3200, 0, undefined, [[1.1, 1200]]);
    [130.8, 196, 261.6, 329.6, 392, 523.3].forEach((f, i) => {
      v.tone({ w: 'sawtooth', f, det: i % 2 ? 7 : -7, a: 0.004, h: 0.15, d: 0.95, g: 0.06, to: lp });
      v.tone({ w: 'p25', f, det: i % 2 ? -5 : 5, a: 0.004, h: 0.15, d: 0.95, g: 0.045, to: lp });
    });
  },
  super_ready(v) {
    const ech = v.echo(0.1, 0.35, 0.4, 6000);
    [1046.5, 1318.5, 1568, 2093].forEach((f, i) => v.tone({ w: 'triangle', at: i * 0.045, f, a: 0.002, d: 0.22, g: 0.09, to: [v.out, ech] }));
    v.tone({ at: 0.18, f: 2637, a: 0.005, d: 0.45, g: 0.05, am: [20, 0.5], to: [v.out, ech] });
    v.noise({ ft: 'highpass', f: 6000, at: 0.1, env: [[0.1, 0.05], [0.4, 0]], am: [25, 0.7] });
  },
  super_activate(v) {
    v.noise({ ft: 'bandpass', f: 250, fs: [[0.32, 4500]], q: 1.5, env: [[0.3, 0.5], [0.34, 0]] });
    v.tone({ w: 'sawtooth', f: 80, fs: [[0.32, 640]], env: [[0.3, 0.08], [0.33, 0]], to: v.filt('lowpass', 2500) });
    const sh = v.shaper('hard', 0.4);
    v.noise({ at: 0.32, b: 'c', ft: 'lowpass', f: 7000, fs: [[0.3, 600]], a: 0.001, d: 0.3, g: 0.8, to: sh });
    v.tone({ at: 0.32, f: 110, f2: 32, sw: 0.45, a: 0.001, h: 0.04, d: 0.5, g: 0.9 });
    const lp = v.filt('lowpass', 2800, 1, undefined, [[0.85, 900]], 0.32);
    [146.8, 220, 293.7, 349.2, 440, 659.3].forEach((f, i) =>
      v.tone({ at: 0.32, w: 'sawtooth', f, det: i % 2 ? 8 : -8, a: 0.005, h: 0.1, d: 0.75, g: 0.06, to: lp }));
  },
  crowd_cheer(v) {
    [550, 900, 1400, 2300].forEach((f, i) =>
      v.noise({ ft: 'bandpass', f, q: 1.2, env: [[0.5, 0.16], [0.9, 0.14], [1.5, 0]], am: [3 + i * 1.7 + rnd() * 2, 0.35] }));
    v.noise({ b: 'b', ft: 'lowpass', f: 900, env: [[0.4, 0.2], [1.0, 0.16], [1.5, 0]] });
    v.tone({ at: 0.35, f: 1900, fs: [[0.25, 2500], [0.45, 2300]], env: [[0.06, 0.015], [0.4, 0.012], [0.5, 0]] });
  },
  taunt_wd(v) {
    const lp = v.filt('lowpass', 5000);
    const ech = v.echo(0.09, 0.25, 0.25, 4000);
    v.tone({ w: 'p25', f: 659.3 * 0.9, f2: 659.3, sw: 0.03, a: 0.002, h: 0.05, d: 0.05, g: 0.14, to: [lp, ech] });
    v.tone({ w: 'p25', at: 0.11, f: 987.8 * 0.92, f2: 987.8 * 1.04, sw: 0.18, a: 0.002, h: 0.1, d: 0.12, g: 0.14, vib: [10, 30, 0.06], to: [lp, ech] });
  },
  taunt_de(v) {
    const sh = v.shaper('soft', 0.8);
    const lp = v.filt('lowpass', 250, 2, sh, [[0.08, 1500], [0.7, 400]]);
    [73.4, 110, 146.8, 174.6].forEach((f, i) =>
      v.tone({ w: 'sawtooth', f: f * 0.97, f2: f, sw: 0.06, det: i % 2 ? 9 : -9, env: [[0.06, 0.13], [0.35, 0.1], [0.8, 0]], to: lp }));
    v.tone({ f: 55, env: [[0.05, 0.3], [0.5, 0.2], [0.8, 0]] });
  },

  // ----- UI -----
  ui_move(v) {
    v.tone({ w: 'triangle', f: 1400, a: 0.001, d: 0.035, g: 0.12 });
    v.tone({ f: 2800, a: 0.001, d: 0.02, g: 0.03 });
  },
  ui_select(v) {
    const lp = v.filt('lowpass', 6000);
    v.tone({ w: 'p25', f: 880, a: 0.002, h: 0.03, d: 0.03, g: 0.13, to: lp });
    v.tone({ w: 'p25', at: 0.045, f: 1318.5, a: 0.002, h: 0.04, d: 0.08, g: 0.13, to: lp });
  },
  ui_back(v) {
    const lp = v.filt('lowpass', 4000);
    v.tone({ w: 'p25', f: 659.25, a: 0.002, h: 0.025, d: 0.03, g: 0.12, to: lp });
    v.tone({ w: 'p25', at: 0.05, f: 440, a: 0.002, h: 0.03, d: 0.07, g: 0.12, to: lp });
  },
  ui_error(v) {
    const lp = v.filt('lowpass', 1800);
    for (const at of [0, 0.11]) {
      v.tone({ w: 'square', at, f: 110, a: 0.002, h: 0.07, d: 0.02, g: 0.12, to: lp });
      v.tone({ w: 'square', at, f: 116.5, a: 0.002, h: 0.07, d: 0.02, g: 0.12, to: lp });
    }
  },
  ui_start(v) {
    const lp = v.filt('lowpass', 6000);
    const ech = v.echo(0.09, 0.28, 0.3, 4000);
    [523.25, 659.25, 783.99].forEach((f, i) => v.tone({ w: 'p25', at: i * 0.055, f, a: 0.002, h: 0.03, d: 0.05, g: 0.12, to: [lp, ech] }));
    v.tone({ w: 'p25', at: 0.165, f: 1046.5, a: 0.002, h: 0.18, d: 0.2, g: 0.13, vib: [7, 14, 0.08], to: [lp, ech] });
    v.tone({ w: 'p12', at: 0.165, f: 1318.5, a: 0.002, h: 0.18, d: 0.2, g: 0.07, to: [lp, ech] });
    v.tone({ w: 'triangle', at: 0.165, f: 261.6, a: 0.002, h: 0.1, d: 0.2, g: 0.2 });
  },
};

// ---------------------------------------------------------------------------
// Looping SFX (sources run until stop()). setPitch(p) scales the tracked parameters.
// ---------------------------------------------------------------------------
const LOOPS = {
  plasma_charge(v) {
    const lp = v.filt('lowpass', 700, 8);
    v.track(lp.frequency, 700, 1.3);
    v.tone({ sus: 1, w: 'sawtooth', f: 110, a: 0.15, g: 0.16, to: lp });
    v.tone({ sus: 1, w: 'sawtooth', f: 110, det: 14, a: 0.15, g: 0.14, to: lp });
    v.tone({ sus: 1, f: 220, a: 0.1, g: 0.14, am: [7, 0.5] });
    v.noise({ sus: 1, ft: 'bandpass', f: 2500, q: 3, a: 0.2, g: 0.07, am: [13, 0.6] });
  },
  jet(v) {
    v.noise({ sus: 1, b: 'b', ft: 'lowpass', f: 500, fp: 0.7, a: 0.08, g: 0.7, am: [17, 0.25] });
    v.noise({ sus: 1, ft: 'bandpass', f: 1400, q: 0.7, fp: 0.7, a: 0.08, g: 0.1 });
    const lp = v.filt('lowpass', 300);
    v.tone({ sus: 1, w: 'sawtooth', f: 55, a: 0.08, g: 0.07, to: lp });
  },
  smash_charge(v) {
    const lp = v.filt('lowpass', 3200);
    v.track(lp.frequency, 3200, 0.5);
    v.tone({ sus: 1, w: 'p25', f: 520, a: 0.05, g: 0.07, am: [18, 0.7, 'square'], to: lp });
    v.tone({ sus: 1, w: 'p25', f: 780, det: 9, a: 0.05, g: 0.05, am: [18, 0.7, 'square'], to: lp });
    v.noise({ sus: 1, ft: 'bandpass', f: 4000, q: 2, a: 0.1, g: 0.06, am: [24, 0.6] });
    v.tone({ sus: 1, f: 130, a: 0.08, g: 0.12, vib: [6, 30, 0] });
  },
};

export const SFX_NAMES = [
  'jump', 'djump', 'land', 'step', 'dash', 'ledge', 'tech', 'roll', 'airdodge',
  'whoosh_s', 'whoosh_m', 'whoosh_l',
  'hit_s', 'hit_m', 'hit_l', 'hit_xl', 'kick', 'elec', 'fire',
  'web_shoot', 'web_hit', 'web_zip', 'web_trap',
  'plasma_charge', 'plasma_fire', 'plasma_hit', 'jet', 'jet_burst', 'barrier', 'reflect', 'rush', 'beam',
  'shield_on', 'shield_hit', 'shield_break', 'grab', 'throw', 'pummel',
  'ko_blast', 'star_ko', 'respawn', 'countdown', 'go', 'game', 'smash_charge', 'super_ready', 'super_activate',
  'crowd_cheer', 'taunt_wd', 'taunt_de',
  'ui_move', 'ui_select', 'ui_back', 'ui_error', 'ui_start',
];
export const LOOP_NAMES = Object.keys(LOOPS);

// ---------------------------------------------------------------------------
// Music: note data
//   Melody strings: tokens per 16th step. "E5:2" = E5 for 2 steps (length carries over to the
//   next token), "r:4" = rest, "D3+A3:4" = chord, "~G5" = glide from previous note,
//   "@9" = jump to bar 9, "|" = bar line (checked), "v0.7" = velocity, "=p12" = switch wave.
//   Generated parts (bass/arp/pad/pc) apply a one-bar style to the chord of each step:
//   bass/pc: R root, T third, F fifth, S seventh, O octave, N ninth, or semitones ("-5", "12");
//   arp: chord-tone index (0 = root, 3 = root + octave for triads); pad: "X" = whole chord.
//   Drums: per bar, two 16-char lanes. Body: k/K kick, s/S snare, g ghost, t/m/f toms, i rim,
//   p clap. Cymbals: h/H closed hat, o open hat, c crash.
// ---------------------------------------------------------------------------
const TRACK_DEFS = {
  // D major, 120 BPM: bright, confident title theme (A: hook + answer, B: lift and turnaround).
  menu: {
    bpm: 120, bars: 16, scale: 'D major',
    chords: 'D G Bm A | D G Em A | G A F#m Bm | G A Em A',
    inst: {
      lead: { w: 'p25', g: 0.15, echo: 0.22, lp: 6000 },
      lead2: { w: 'p12', g: 0.09, pan: -0.3, echo: 0.15, lp: 5000 },
      arp: { w: 'p12', g: 0.2, d: 0.11, pan: 0.32, echo: 0.3, lp: 4500 },
      bass: { g: 0.17 },
      pad: { g: 0.016, lp: 1500, det: 9, a: 0.2 },
      dr: { g: 0.55 },
    },
    echo: [3, 0.3, 2600],
    lead: `
      D5:3 A4:1 D5:2 E5:2 F#5:4 E5:2 D5:2 | B4:2 D5:2 G5:3 F#5:1 E5:4 D5:2 B4:2 |
      F#5:3 E5:1 D5:2 F#5:2 B5:4 A5:2 F#5:2 | E5:6 C#5:2 E5:2 A5:6 |
      D5:3 A4:1 D5:2 E5:2 F#5:4 A5:2 F#5:2 | G5:3 F#5:1 E5:2 D5:2 B4:4 D5:2 G5:2 |
      F#5:2 G5:2 A5:4 G5:2 F#5:2 E5:2 D5:2 | E5:3 F#5:1 E5:2 C#5:2 A4:4 r:4 |
      B5:4 A5:2 G5:2 A5:4 B5:2 D6:2 | C#6:6 A5:2 E5:4 r:4 |
      A5:4 F#5:2 E5:2 F#5:4 A5:2 C#6:2 | B5:6 F#5:2 D5:4 r:4 |
      G5:2 A5:2 B5:4 D6:4 B5:2 G5:2 | A5:3 B5:1 A5:2 E5:2 C#5:4 E5:2 A5:2 |
      G5:4 F#5:2 E5:2 B5:4 A5:2 G5:2 | F#5:2 E5:2 C#5:2 E5:2 A5:4 r:2 A4:2 |`,
    lead2: [
      { from: 'lead', deg: -2, bars: [5, 8] },
      { from: 'lead', deg: -2, bars: [13, 16], v: 0.9 },
      '@10 r:12 C#5:1 E5:1 A5:2 | @12 r:12 D5:1 F#5:1 B5:2 |',
    ],
    bass: {
      lo: 38, map: 'AAAAAAAA BBBBBBBC',
      styles: {
        A: 'R:2 O R O R O F O',
        B: 'R:3 R:1 O:2 R F R O F',
        C: 'R:2 R F F O O F T',
      },
    },
    arp: { lo: 57, map: '....AAAA AAAAAAAA', styles: { A: '0:1 1 2 3 2 1 0 1 2 3 4 3 2 1 2 3' } },
    pad: { lo: 54, map: 'AAAAAAAAAAAAAAAA', styles: { A: 'X:16' } },
    dr: {
      map: 'CAAB CAAF CBAB CBAF',
      pats: {
        A: ['k...s...k.k.s...', 'h.h.h.h.h.h.h.h.'],
        B: ['k...s..kk.k.s.g.', 'h.h.h.h.h.h.h.o.'],
        C: ['k...s...k.k.s...', 'c.h.h.h.h.h.h.h.'],
        F: ['k...s...k.k.tmff', 'h.h.h.h.h.......'],
      },
    },
  },

  // E minor, 150 BPM: driving night-city theme. Intro groove, A (minor drive), B (heroic major lift).
  rooftop: {
    bpm: 150, bars: 20, scale: 'E minor',
    chords: 'Em Em C D | Em C G D Em C D B | C D G Em C D Em B',
    inst: {
      lead: { w: 'p50', g: 0.13, echo: 0.2, lp: 5000 },
      lead2: { w: 'p25', g: 0.08, pan: -0.3, echo: 0.15, lp: 4500 },
      arp: { w: 'p12', g: 0.19, d: 0.09, pan: 0.3, echo: 0.22, lp: 5000 },
      bass: { g: 0.17 },
      pad: { g: 0.014, lp: 1300 },
      dr: { g: 0.6 },
    },
    echo: [3, 0.28, 2400],
    lead: `@5
      E5:2 r:1 E5:1 G5:2 E5:2 B5:3 A5:1 G5:2 F#5:2 | E5:2 r:1 E5:1 G5:2 E5:2 C6:4 B5:2 G5:2 |
      D6:3 B5:1 G5:2 D5:2 G5:2 A5:2 B5:2 D6:2 | C6:4 B5:2 A5:2 F#5:6 D5:2 |
      E5:2 r:1 E5:1 G5:2 E5:2 B5:3 A5:1 G5:2 B5:2 | C6:2 r:1 C6:1 B5:2 G5:2 E6:4 D6:2 C6:2 |
      D6:3 C6:1 B5:2 A5:2 F#5:4 A5:2 C6:2 | B5:6 A5:1 G5:1 F#5:4 D#5:4 |
      =p25 G5:4 C6:4 E6:6 D6:2 | D6:4 A5:4 F#5:4 A5:2 D6:2 |
      D6:3 E6:1 D6:2 B5:2 G5:4 B5:2 D6:2 | E6:6 D6:2 B5:4 G5:4 |
      C6:4 E6:4 D6:2 C6:2 B5:2 C6:2 | D6:6 C6:1 B5:1 A5:4 F#5:2 A5:2 |
      B5:4 E6:4 D6:2 B5:2 G5:2 E5:2 | F#5:6 D#5:2 B4:4 r:4 |`,
    lead2: [{ from: 'lead', deg: -2, bars: [13, 19], v: 0.9 }],
    bass: {
      lo: 35, map: 'IIIA AAAAAAAA BBBBBBBF',
      styles: {
        I: 'R:2 r R r R r R:1 R O:2',
        A: 'R:2 R:1 R O:2 R F R:1 R O:2 F',
        B: 'R:1 R R R O R R R R R R R O R F R',
        F: 'R:2 R R R F F O O',
      },
    },
    arp: { lo: 59, map: 'AAAA AAAAAAAA BBBBBBBB', styles: { A: '0:1 2 3 2 4 2 3 2 0 2 3 2 4 2 3 2', B: '0:2 2 3 4 3 2 3 2' } },
    pad: { lo: 52, map: 'AAAAAAAAAAAAAAAAAAAA', styles: { A: 'X:16' } },
    dr: {
      map: '122f CAAACAAF DBBBDBBF',
      pats: {
        1: ['k.......k.......', 'c.h...h...h...h.'],
        2: ['k...s...k...s...', 'h.h.h.h.h.h.h.h.'],
        f: ['k...s...k.s.ssss', 'h.h.h.h.h.......'],
        A: ['k...s..k..k.s...', 'HhHhHhHhHhHhHhHh'],
        C: ['k...s..k..k.s...', 'chHhHhHhHhHhHhHh'],
        F: ['k...s..k..k.tmff', 'HhHhHhHhHh......'],
        B: ['k.k.s..kk.k.s.k.', 'h.o.h.o.h.o.h.o.'],
        D: ['k.k.s..kk.k.s.k.', 'c.o.h.o.h.o.h.o.'],
      },
    },
  },

  // D minor, 138 BPM: villain citadel. Bass ostinato with a phrygian bite, distorted power chords.
  citadel: {
    bpm: 138, bars: 24, scale: 'D minor',
    chords: 'Dm Dm Bb A | Dm Dm Bb A Dm Dm Gm A | Gm Dm Bb A Gm Bb Eb A | Dm Eb Dm A',
    inst: {
      lead: { w: 'p50', g: 0.13, echo: 0.22, lp: 4000, vib: 16 },
      lead2: { w: 'p25', g: 0.08, pan: -0.3, echo: 0.15, lp: 3500 },
      arp: { w: 'p12', g: 0.15, d: 0.2, pan: 0.35, echo: 0.35, lp: 4000 },
      bass: { g: 0.16, sq: 0.03 },
      pad: { g: 0.014, lp: 900 },
      pc: { g: 0.05, out: 0.28, lp: 2200, drive: 2.2 },
      dr: { g: 0.6 },
    },
    echo: [3, 0.32, 2000],
    lead: `@5
      D5:6 A4:2 F5:4 E5:2 D5:2 | C#5:6 D5:2 E5:4 A4:4 |
      F5:6 E5:1 D5:1 Bb4:4 D5:2 F5:2 | E5:8 C#5:4 A4:4 |
      D5:6 A4:2 F5:4 G5:2 A5:2 | Bb5:6 A5:2 G5:2 F5:2 E5:2 D5:2 |
      G5:4 Bb5:4 D6:4 C6:2 Bb5:2 | A5:8 G5:2 F5:2 E5:2 C#5:2 |
      D6:6 C6:2 Bb5:4 G5:4 | A5:6 F5:2 D5:4 F5:2 A5:2 |
      Bb5:4 C6:2 D6:2 F6:6 D6:2 | E6:4 C#6:4 A5:4 E5:4 |
      G5:2 Bb5:2 D6:4 C6:2 Bb5:2 A5:2 G5:2 | F5:2 Bb5:2 D6:4 F6:4 E6:2 D6:2 |
      Eb6:6 D6:2 Bb5:4 G5:4 | A5:4 C#6:4 E6:8 |
      v0.9 D4:12 E4:2 F4:2 | G4:12 F4:2 Eb4:2 | D4:12 F4:2 A4:2 | C#5:8 E5:4 G5:4 |`,
    lead2: [
      { from: 'lead', deg: -2, bars: [13, 15], v: 0.9 },
      { from: 'lead', deg: -2, bars: [17, 18], v: 0.9 },
    ],
    bass: {
      lo: 38, map: 'OOOO OOOOOOOO OOOOOOOO HHHH',
      styles: {
        O: '0:1 0 12 0 r 0 7 0 0 12 0 1 0 r -2 -5',
        H: '0:4 0 12:2 0 7:4',
      },
    },
    pc: {
      lo: 50, map: 'SSSS AAAAAAAA BBBBBBBB SSSS',
      styles: { S: 'R:16', A: 'R:3 r:3 R:2 r:4 R:4', B: 'R:2 R R R R R R R' },
    },
    arp: { lo: 62, map: 'AAAA ........ BBBBBBBB AAAA', styles: { A: '0:4 1 2 1', B: '0:2 1 2 3 4 3 2 1' } },
    pad: { lo: 50, map: 'AAAAAAAAAAAAAAAAAAAAAAAA', styles: { A: 'X:16' } },
    dr: {
      map: 'abad XAAAXAAF YBBBYBBF EEEG',
      pats: {
        a: ['k.....f.k.....f.', 'c...............'],
        b: ['k.....f.k...m.f.', '................'],
        d: ['k..k..f.k.tmmfff', '................'],
        A: ['k..k..k.s...k.k.', 'h.h.h.h.h.h.h.h.'],
        X: ['k..k..k.s...k.k.', 'c.h.h.h.h.h.h.h.'],
        F: ['k..k..k.s.ttmmff', 'h.h.h.h.h.......'],
        B: ['k.k.s.k.k.kks.k.', 'h.h.h.h.h.h.h.h.'],
        Y: ['k.k.s.k.k.kks.k.', 'c.h.h.h.h.h.h.h.'],
        E: ['k.......s.......', 'o...o...o...o...'],
        G: ['k.......s...kkss', 'o...o...o.......'],
      },
    },
  },

  // F major, 100 BPM, light swing: unobtrusive training-room loop.
  lab: {
    bpm: 100, bars: 16, scale: 'F major', swing: 0.28, gain: 0.85,
    chords: 'Fmaj7 Am7 Bbmaj7 C7sus4 | Dm7 Am7 Gm7 C7 | Fmaj7 Am7 Bbmaj7 C7sus4 | Dm7 Am7 Gm7 C7',
    inst: {
      lead: { w: 's50', g: 0.12, echo: 0.3, lp: 2200, vib: 10 },
      lead2: { w: 'triangle', g: 0.18, pan: -0.2, echo: 0.35, lp: 3000 },
      arp: { w: 'p25', g: 0.14, d: 0.18, pan: 0.25, echo: 0.35, lp: 1800 },
      bass: { g: 0.15 },
      pad: { g: 0.014, lp: 1100, a: 0.4 },
      dr: { g: 0.4 },
    },
    echo: [3, 0.35, 1800],
    lead: `@9
      r:4 A4:2 C5:2 E5:6 r:2 | D5:2 C5:2 A4:4 G4:4 r:4 |
      r:4 F4:2 A4:2 D5:6 C5:2 | C5:8 r:4 Bb4:2 A4:2 |
      A4:4 C5:2 D5:2 F5:6 E5:2 | E5:8 C5:4 A4:4 |
      Bb4:4 D5:2 F5:2 E5:4 D5:2 C5:2 | C5:8 r:8 |`,
    lead2: '@3 r:8 D5:2 F5:2 A5:4 | G5:8 F5:4 r:4 | @7 r:8 Bb4:2 D5:2 F5:4 | E5:8 r:8 |',
    bass: { lo: 38, map: 'AAAAAAAAAAAAAAAA', styles: { A: 'R:4 r:2 R:2 F:4 S:2 O:2' } },
    arp: { lo: 60, map: 'AAAAAAAAAAAAAAAA', styles: { A: '0:2 1 2 3 4 3 2 1' } },
    pad: { lo: 53, map: 'AAAAAAAAAAAAAAAA', styles: { A: 'X:16' } },
    dr: {
      map: 'AAAB AAAB CCCD CCCD',
      pats: {
        A: ['k.........k.....', '..h...h...h...h.'],
        B: ['k.........k...i.', '..h...h...h.h.h.'],
        C: ['k...i.....k.i...', 'h.h.h.h.h.h.h.h.'],
        D: ['k...i..k..k.i.i.', 'h.h.h.h.h.h.o...'],
      },
    },
  },

  // C major, 132 BPM: 4-bar victory fanfare (bVI-bVII-I lift), then a calm 8-bar outro loop.
  results: {
    bpm: 132, bars: 12, intro: 4, scale: 'C major',
    chords: 'C F_G Ab_Bb C | C Am F G C Em F G',
    inst: {
      lead: { w: 'p25', g: 0.15, echo: 0.2, lp: 6000 },
      lead2: { w: 'p50', g: 0.085, pan: -0.25, echo: 0.2, lp: 4000 },
      arp: { w: 'p12', g: 0.15, d: 0.16, pan: 0.3, echo: 0.3, lp: 3500 },
      bass: { g: 0.16 },
      pad: { g: 0.016, lp: 1800 },
      dr: { g: 0.55 },
    },
    echo: [3, 0.3, 2600],
    lead: `
      G4:1 C5 E5 G5:5 E5:2 G5:2 C6:4 | A5:4 F5:2 A5:2 B5:4 G5:2 D6:2 |
      C6:4 Ab5:2 C6:2 D6:4 Bb5:2 D6:2 | E6:12 r:4 |
      =s50 v0.75 E5:6 D5:2 C5:4 G4:4 | A4:6 C5:2 E5:8 | F5:6 E5:2 C5:4 A4:4 | B4:8 D5:4 G5:4 |
      G5:6 E5:2 C5:4 E5:4 | B4:8 G4:4 B4:4 | A4:4 C5:4 F5:4 E5:2 D5:2 | D5:12 r:4 |`,
    lead2: 'r:3 E5:5 C5:2 E5:2 G5:4 | F5:4 C5:2 F5:2 G5:4 D5:2 B5:2 | Ab5:4 Eb5:2 Ab5:2 Bb5:4 F5:2 Bb5:2 | G5:12 r:4 |',
    bass: {
      lo: 36, map: 'FFFE OOOOOOOO',
      styles: { F: 'R:2 R O R R R O R', E: 'R:12 r:4', O: 'R:8 F:4 R:4' },
    },
    arp: { lo: 60, map: '.... AAAAAAAA', styles: { A: '0:2 1 2 3 2 1 2 1' } },
    pad: { lo: 55, map: 'AAAA AAAAAAAA', styles: { A: 'X:16' } },
    dr: {
      map: 'AaBC DDDDDDDE',
      pats: {
        A: ['k...s...k...s...', 'c.h.h.h.h.h.h.h.'],
        a: ['k...s...k...s...', 'h.h.h.h.h.h.h.h.'],
        B: ['k.s.s.s.ssssssss', 'h.h.h.h.........'],
        C: ['K...............', 'c...............'],
        D: ['k.......s.......', 'h...h...h...h...'],
        E: ['k.......s...s.g.', 'h...h...h...h...'],
      },
    },
  },
};
export const TRACK_NAMES = Object.keys(TRACK_DEFS);

// ---------------------------------------------------------------------------
// Music: compiler (note strings -> sorted event lists)
// ---------------------------------------------------------------------------
const PCS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const accOf = (a) => (a === '#' ? 1 : a === 'b' ? -1 : 0);
function noteNum(s) {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(s);
  return m ? 12 * (+m[3] + 1) + PCS[m[1]] + accOf(m[2]) : null;
}
const QUAL = {
  '': [0, 4, 7], m: [0, 3, 7], 5: [0, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11],
  sus2: [0, 2, 7], sus4: [0, 5, 7], '7sus4': [0, 5, 7, 10], dim: [0, 3, 6], aug: [0, 4, 8],
  add9: [0, 4, 7, 14], m9: [0, 3, 7, 10, 14], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9],
};
function parseChord(sym, tag) {
  const m = /^([A-G])([#b]?)(.*)$/.exec(sym);
  if (!m || !QUAL[m[3]]) { devWarn(tag + ': bad chord ' + sym); return { root: 0, iv: QUAL[''] }; }
  return { root: (PCS[m[1]] + accOf(m[2]) + 12) % 12, iv: QUAL[m[3]] };
}
function chordSteps(str, bars, tag) {
  const toks = str.replace(/\|/g, ' ').trim().split(/\s+/);
  if (toks.length !== bars) devWarn(tag + ': ' + toks.length + ' chords for ' + bars + ' bars');
  const arr = new Array(bars * 16);
  toks.forEach((tk, b) => {
    const parts = tk.split('_'), seg = 16 / parts.length;
    parts.forEach((p, i) => {
      const c = parseChord(p, tag);
      for (let s = 0; s < seg; s++) arr[b * 16 + Math.round(i * seg) + s] = c;
    });
  });
  return arr;
}
function scaleOf(str) {
  const [r, mode] = str.split(' ');
  const root = (PCS[r[0]] + accOf(r[1] || '') + 12) % 12;
  const steps = mode === 'minor' ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
  return steps.map((x) => (x + root) % 12).sort((a, b) => a - b);
}
// Move a note by `deg` scale degrees (chromatic notes keep their offset from the scale note below).
function diaShift(m, sc, deg) {
  let k = 0;
  while (k < 12 && sc.indexOf((((m - k) % 12) + 12) % 12) < 0) k++;
  const base = m - k, oct = Math.floor(base / 12), idx = sc.indexOf(((base % 12) + 12) % 12);
  const ad = oct * 7 + idx + deg, no = Math.floor(ad / 7), ni = ((ad % 7) + 7) % 7;
  return no * 12 + sc[ni] + k;
}
function parseLine(str, tag) {
  const out = [];
  let s = 0, len = 2, vel = 1, wave = null;
  for (const tok of str.split(/\s+/)) {
    if (!tok) continue;
    if (tok === '|') { if (s % 16) devWarn(tag + ': bar line at step ' + s + ' (bar ' + (s / 16 + 1).toFixed(2) + ')'); continue; }
    const c0 = tok[0];
    if (c0 === '@') { s = (parseInt(tok.slice(1), 10) - 1) * 16; continue; }
    if (c0 === '=') { wave = tok.slice(1); continue; }
    if (/^v[\d.]+$/.test(tok)) { vel = parseFloat(tok.slice(1)); continue; }
    const k = tok.indexOf(':');
    let body = k >= 0 ? tok.slice(0, k) : tok;
    if (k >= 0) len = parseFloat(tok.slice(k + 1));
    let gl = false;
    if (body[0] === '~') { gl = true; body = body.slice(1); }
    if (body !== 'r') {
      const n = body.split('+').map(noteNum);
      if (n.some((x) => x === null)) devWarn(tag + ': bad note ' + tok);
      else out.push({ s, l: len, n, v: vel, gl, w: wave });
    }
    s += len;
  }
  return out;
}
function parseStyle(str, tag) {
  const out = [];
  let s = 0, len = 1, vel = 1;
  for (const tok of str.split(/\s+/)) {
    if (!tok || tok === '|') continue;
    if (/^v[\d.]+$/.test(tok)) { vel = parseFloat(tok.slice(1)); continue; }
    const k = tok.lastIndexOf(':');
    const body = k >= 0 ? tok.slice(0, k) : tok;
    if (k >= 0) len = parseFloat(tok.slice(k + 1));
    if (body !== 'r') out.push({ s, l: len, tok: body, v: vel });
    s += len;
  }
  if (s !== 16) devWarn(tag + ': style is ' + s + ' steps: ' + str);
  return out;
}
const pick = (iv, cands, dflt) => { for (const c of cands) if (iv.indexOf(c) >= 0) return c; return dflt; };
function degree(tok, ch) {
  const m = /^([RTFSON]|-?\d+)([',]*)$/.exec(tok);
  if (!m) return 0;
  let d;
  switch (m[1]) {
    case 'R': d = 0; break;
    case 'T': d = pick(ch.iv, [3, 4, 2, 5], 4); break;
    case 'F': d = pick(ch.iv, [7, 6, 8], 7); break;
    case 'S': d = pick(ch.iv, [10, 11, 9], 10); break;
    case 'O': d = 12; break;
    case 'N': d = 14; break;
    default: d = parseInt(m[1], 10);
  }
  for (const c of m[2]) d += c === "'" ? 12 : -12;
  return d;
}
const rootIn = (pc, lo) => lo + ((pc - (lo % 12) + 24) % 12);
function voiceFor(kind, tok, ch, lo) {
  if (kind === 'bass') return [rootIn(ch.root, lo) + degree(tok, ch)];
  if (kind === 'pc') { const r = rootIn(ch.root, lo) + degree(tok, ch); return [r, r + 7, r + 12]; }
  if (kind === 'arp') {
    const i = parseInt(tok, 10) || 0, iv = ch.iv, n = iv.length;
    return [rootIn(ch.root, lo) + iv[i % n] + 12 * Math.floor(i / n)];
  }
  return ch.iv.map((x) => rootIn((ch.root + x) % 12, lo)).sort((a, b) => a - b); // pad
}
function genChannel(kind, spec, chordAt, bars, tag) {
  const out = [];
  const map = spec.map.replace(/[\s|]/g, '');
  if (map.length !== bars) devWarn(tag + '.' + kind + ': map has ' + map.length + ' bars, expected ' + bars);
  const styles = {};
  for (const k in spec.styles) styles[k] = parseStyle(spec.styles[k], tag + '.' + kind + '.' + k);
  for (let b = 0; b < bars; b++) {
    const st = styles[map[b]];
    if (!st) continue;
    for (const it of st) {
      let s = b * 16 + it.s;
      const end = s + it.l;
      while (s < end) {          // split notes where the chord changes
        const ch = chordAt[s];
        if (!ch) break;
        let e = s + 1;
        while (e < end && chordAt[e] === ch) e++;
        out.push({ s, l: e - s, n: voiceFor(kind, it.tok, ch, spec.lo), v: it.v });
        s = e;
      }
    }
  }
  return out;
}
function genDrums(spec, bars, tag) {
  const out = [];
  const map = spec.map.replace(/[\s|]/g, '');
  if (map.length !== bars) devWarn(tag + '.dr: map has ' + map.length + ' bars, expected ' + bars);
  for (let b = 0; b < bars; b++) {
    const pat = spec.pats[map[b]];
    if (!pat) continue;
    for (const lane of pat) {
      if (lane.length !== 16) devWarn(tag + '.dr: lane length ' + lane.length + ' "' + lane + '"');
      for (let i = 0; i < 16; i++) { const c = lane[i]; if (c && c !== '.') out.push({ s: b * 16 + i, l: 1, d: c }); }
    }
  }
  return out;
}
// Harmony voice under a melody: long or on-beat notes take the nearest chord tone 3-9 semitones
// below; short passing notes move by `deg` scale degrees (parallel motion).
function harmonyNote(m, e, ch, sc, deg) {
  if (ch && (e.l >= 3 || e.s % 4 === 0)) {
    for (let d = 3; d <= 9; d++) {
      const pc = (((m - d) % 12) + 12) % 12;
      if (ch.iv.some((x) => (ch.root + x) % 12 === pc)) return m - d;
    }
  }
  return diaShift(m, sc, deg);
}
function melody(spec, parsed, sc, tag, chordAt) {
  if (!spec) return [];
  if (Array.isArray(spec)) { const all = []; for (const p of spec) all.push(...melody(p, parsed, sc, tag, chordAt)); return all; }
  if (typeof spec === 'string') return parseLine(spec, tag);
  const src = parsed[spec.from] || [];
  const lo = (spec.bars[0] - 1) * 16, hi = spec.bars[1] * 16;
  return src.filter((e) => e.s >= lo && e.s < hi).map((e) => ({
    s: e.s, l: e.l, n: e.n.map((m) => harmonyNote(m, e, chordAt[e.s], sc, spec.deg)), v: e.v * (spec.v || 1), gl: e.gl, w: null,
  }));
}
const compiled = {};
function compileTrack(name) {
  if (compiled[name]) return compiled[name];
  const d = TRACK_DEFS[name];
  const bars = d.bars, steps = bars * 16;
  const chordAt = chordSteps(d.chords, bars, name);
  const sc = scaleOf(d.scale);
  const parsed = {}, evs = [];
  for (const c of ['lead', 'lead2']) {
    const list = melody(d[c], parsed, sc, name + '.' + c, chordAt);
    parsed[c] = list;
    for (const e of list) { e.c = c; evs.push(e); }
  }
  for (const c of ['bass', 'arp', 'pad', 'pc']) {
    if (d[c]) for (const e of genChannel(c, d[c], chordAt, bars, name)) { e.c = c; evs.push(e); }
  }
  if (d.dr) for (const e of genDrums(d.dr, bars, name)) { e.c = 'dr'; evs.push(e); }
  for (const e of evs) if (e.s < 0 || e.s + e.l > steps) devWarn(name + '.' + e.c + ': event outside song at step ' + e.s);
  evs.sort((a, b) => a.s - b.s);
  const is = (d.intro || 0) * 16;
  const T = {
    name, bpm: d.bpm, swing: d.swing || 0, gain: d.gain || 1, inst: d.inst, echo: d.echo || [3, 0.3, 2500],
    intro: is ? { steps: is, ev: evs.filter((e) => e.s < is) } : null,
    loop: { steps: steps - is, ev: evs.filter((e) => e.s >= is).map((e) => Object.assign({}, e, { s: e.s - is })) },
  };
  compiled[name] = T;
  return T;
}

// ---------------------------------------------------------------------------
// Music: player (one per playing track; synthesizes each event with fresh nodes)
// ---------------------------------------------------------------------------
class Player {
  constructor(E, name, start, fadeIn) {
    const ac = E.ac, T = compileTrack(name);
    this.E = E;
    this.ac = ac;
    this.T = T;
    this.name = name;
    this.sd = 60 / T.bpm / 4;
    this.last = {};
    this.deadAt = Infinity;
    this.out = ac.createGain();
    if (fadeIn > 0.03) {
      this.out.gain.setValueAtTime(0, ac.currentTime);
      this.out.gain.setValueAtTime(0, start);
      this.out.gain.linearRampToValueAtTime(T.gain, start + fadeIn);
    } else this.out.gain.value = T.gain;
    this.out.connect(E.musicBus);

    // dotted-8th style echo shared by the melodic channels
    const [es, efb, elp] = T.echo;
    this.echoIn = ac.createGain();
    const dl = ac.createDelay(1.5);
    dl.delayTime.value = Math.min(1.4, es * this.sd);
    const ef = ac.createBiquadFilter();
    ef.type = 'lowpass';
    ef.frequency.value = elp;
    const fb = ac.createGain();
    fb.gain.value = efb;
    this.echoIn.connect(dl);
    dl.connect(ef);
    ef.connect(fb);
    fb.connect(dl);
    ef.connect(this.out);

    this.ch = {};
    for (const c of Object.keys(T.inst)) {
      const cfg = T.inst[c];
      const g = ac.createGain();
      g.gain.value = fin(cfg.out, 1);
      let dest = this.out;
      if (cfg.pan && E.pan) { const p = ac.createStereoPanner(); p.pan.value = cfg.pan; p.connect(dest); dest = p; }
      if (cfg.lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cfg.lp; f.Q.value = 0; f.connect(dest); dest = f; }
      g.connect(dest);
      if (cfg.echo) { const s = ac.createGain(); s.gain.value = cfg.echo; g.connect(s); s.connect(this.echoIn); }
      this.ch[c] = g;
      if (c === 'pc') {
        const pre = ac.createGain();
        pre.gain.value = cfg.drive || 2;
        const ws = ac.createWaveShaper();
        ws.curve = E.curve.drive;
        pre.connect(ws);
        ws.connect(g);
        this.pcIn = pre;
      }
      if (c === 'bass' && cfg.sq) {
        const f = ac.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = 650;
        f.connect(g);
        this.bassSq = f;
      }
      if (c === 'dr') {
        const mk = (type, freq, q) => { const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; f.connect(g); return f; };
        this.dr = {
          bus: g,
          hat: mk('highpass', 7000, 0),
          crash: mk('highpass', 4200, 0),
          snare: mk('bandpass', 1800, 0.8),
          rim: mk('bandpass', 2600, 2),
          clap: mk('bandpass', 1300, 1.4),
        };
      }
    }
    this.phase = T.intro ? 0 : 1;
    this.idx = 0;
    this.base = start;
  }
  pump(until) {
    const T = this.T, now = this.ac.currentTime;
    for (let guard = 0; guard < 5000; guard++) {
      const sec = this.phase === 0 ? T.intro : T.loop;
      if (this.idx >= sec.ev.length) {
        this.base += sec.steps * this.sd;
        this.idx = 0;
        this.phase = 1;
        if (this.base >= until) break;
        continue;
      }
      const ev = sec.ev[this.idx];
      let t = this.base + ev.s * this.sd;
      if (T.swing && ev.s % 4 === 2) t += T.swing * this.sd;
      if (t >= until) break;
      this.idx++;
      if (this.E.offline || t >= now - 0.06) {
        try { this.play(ev, Math.max(t, now)); } catch (e) { /* ignore one bad note */ }
      }
    }
  }
  play(ev, t) {
    if (this.only && this.only.indexOf(ev.c) < 0) return;
    const dur = ev.l * this.sd;
    switch (ev.c) {
      case 'lead': case 'lead2': this.mel(ev, t, dur); break;
      case 'bass': this.bass(ev, t, dur); break;
      case 'arp': this.pluck(ev, t); break;
      case 'pad': this.pad(ev, t, dur); break;
      case 'pc': this.power(ev, t, dur); break;
      case 'dr': this.drum(ev.d, t); break;
      default: break;
    }
  }
  wave(o, w) { const pw = this.E.wave[w]; if (pw) o.setPeriodicWave(pw); else o.type = w || 'square'; }
  mel(ev, t, dur) {
    const c = ev.c, cfg = this.T.inst[c], ac = this.ac;
    if (!cfg) return;
    const len = Math.max(0.03, dur - Math.min(0.035, dur * 0.15));
    const rel = cfg.rel || 0.03, stop = t + len + rel * 6;
    const pk = (cfg.g || 0.08) * (ev.v || 1);
    for (const m of ev.n) {
      const o = ac.createOscillator();
      this.wave(o, ev.w || cfg.w);
      const f = mtof(m), prev = this.last[c];
      if (ev.gl && prev) {
        o.frequency.setValueAtTime(mtof(prev), t);
        o.frequency.exponentialRampToValueAtTime(f, t + Math.min(0.07, len * 0.5));
      } else o.frequency.setValueAtTime(f, t);
      const g = ac.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(pk, t + 0.005);
      g.gain.setTargetAtTime(pk * (cfg.sus || 0.72), t + 0.005, cfg.dec || 0.09);
      g.gain.setTargetAtTime(0, t + len, rel);
      o.connect(g);
      g.connect(this.ch[c]);
      if (len > 0.3 && cfg.vib !== 0) {
        const l = ac.createOscillator();
        l.frequency.value = 5.6;
        const lg = ac.createGain();
        lg.gain.setValueAtTime(0, t);
        lg.gain.setValueAtTime(0, t + 0.16);
        lg.gain.linearRampToValueAtTime(cfg.vib || 12, t + 0.4);
        l.connect(lg);
        lg.connect(o.detune);
        l.start(t);
        l.stop(stop);
      }
      o.start(t);
      o.stop(stop);
    }
    this.last[c] = ev.n[ev.n.length - 1];
  }
  bass(ev, t, dur) {
    const cfg = this.T.inst.bass, ac = this.ac;
    const len = Math.max(0.03, dur - Math.min(0.03, dur * 0.15)), stop = t + len + 0.12;
    const pk = (cfg.g || 0.3) * (ev.v || 1), f = mtof(ev.n[0]);
    const layer = (type, amp, dest) => {
      const o = ac.createOscillator();
      if (type === 'tri') o.type = 'triangle'; else this.wave(o, 'p50');
      o.frequency.setValueAtTime(f, t);
      const g = ac.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(amp, t + 0.004);
      g.gain.setTargetAtTime(amp * 0.85, t + 0.004, 0.15);
      g.gain.setTargetAtTime(0, t + len, 0.015);
      o.connect(g);
      g.connect(dest);
      o.start(t);
      o.stop(stop);
    };
    layer('tri', pk, this.ch.bass);
    if (cfg.sq && this.bassSq) layer('sq', cfg.sq * (ev.v || 1), this.bassSq);
  }
  pluck(ev, t) {
    const cfg = this.T.inst.arp, ac = this.ac;
    const d = cfg.d || 0.14, pk = (cfg.g || 0.03) * (ev.v || 1);
    const o = ac.createOscillator();
    this.wave(o, cfg.w || 'p12');
    o.frequency.setValueAtTime(mtof(ev.n[0]), t);
    const g = ac.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(pk, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g);
    g.connect(this.ch.arp);
    o.start(t);
    o.stop(t + d + 0.02);
  }
  pad(ev, t, dur) {
    const cfg = this.T.inst.pad, ac = this.ac;
    const a = cfg.a || 0.2, rel = 0.22, det = cfg.det || 8, pk = (cfg.g || 0.014) * (ev.v || 1);
    for (const m of ev.n) {
      for (const dt of [-det, det]) {
        const o = ac.createOscillator();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(mtof(m), t);
        o.detune.setValueAtTime(dt, t);
        const g = ac.createGain();
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(pk, t + Math.min(a, dur * 0.8));
        g.gain.setTargetAtTime(0, t + dur, rel);
        o.connect(g);
        g.connect(this.ch.pad);
        o.start(t);
        o.stop(t + dur + rel * 6);
      }
    }
  }
  power(ev, t, dur) {
    const cfg = this.T.inst.pc, ac = this.ac;
    const len = Math.max(0.03, dur - Math.min(0.03, dur * 0.2)), pk = (cfg.g || 0.05) * (ev.v || 1);
    ev.n.forEach((m, i) => {
      for (const dt of i === 0 ? [-6, 6] : [0]) {
        const o = ac.createOscillator();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(mtof(m), t);
        if (dt) o.detune.setValueAtTime(dt, t);
        const g = ac.createGain();
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(pk, t + 0.003);
        g.gain.setTargetAtTime(pk * 0.55, t + 0.003, 0.25);
        g.gain.setTargetAtTime(0, t + len, 0.03);
        o.connect(g);
        g.connect(this.pcIn);
        o.start(t);
        o.stop(t + len + 0.2);
      }
    });
  }
  // ----- drums -----
  nz(dest, b, t, amp, d, rate) {
    const ac = this.ac, buf = this.E.buf[b];
    const src = ac.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    if (rate) src.playbackRate.value = rate;
    const g = ac.createGain();
    g.gain.setValueAtTime(amp, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    src.connect(g);
    g.connect(dest);
    src.start(t, rnd() * buf.duration * 0.9);
    src.stop(t + d + 0.02);
  }
  thump(t, f0, f1, sw, amp, d, type) {
    const ac = this.ac;
    const o = ac.createOscillator();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + sw);
    const g = ac.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g);
    g.connect(this.dr.bus);
    o.start(t);
    o.stop(t + d + 0.02);
  }
  drum(c, t) {
    if (!this.dr) return;
    const D = this.dr, vel = this.T.inst.dr.g || 1;
    switch (c) {
      case 'K': case 'k': {
        const v = vel * (c === 'K' ? 1.2 : 1);
        this.thump(t, 150, 42, 0.11, 0.8 * v, 0.32);
        this.nz(D.rim, 'c', t, 0.07 * v, 0.012);
        break;
      }
      case 'S': case 's': case 'g': {
        const v = vel * (c === 'S' ? 1.2 : c === 'g' ? 0.3 : 1);
        this.nz(D.snare, 'c', t, 0.36 * v, 0.16);
        this.nz(D.hat, 'w', t, 0.07 * v, 0.1);
        this.thump(t, 200, 150, 0.06, 0.26 * v, 0.09, 'triangle');
        break;
      }
      case 'h': this.nz(D.hat, 'w', t, 0.06 * vel, 0.035); break;
      case 'H': this.nz(D.hat, 'w', t, 0.09 * vel, 0.045); break;
      case 'o': this.nz(D.hat, 'w', t, 0.06 * vel, 0.22); break;
      case 'c':
        this.nz(D.crash, 'w', t, 0.12 * vel, 1.3);
        this.nz(D.snare, 'c', t, 0.05 * vel, 0.5, 2);
        break;
      case 't': this.thump(t, 220, 140, 0.18, 0.45 * vel, 0.26); this.nz(D.rim, 'c', t, 0.05 * vel, 0.01); break;
      case 'm': this.thump(t, 160, 100, 0.2, 0.5 * vel, 0.3); this.nz(D.rim, 'c', t, 0.05 * vel, 0.01); break;
      case 'f': this.thump(t, 115, 68, 0.22, 0.55 * vel, 0.34); this.nz(D.rim, 'c', t, 0.05 * vel, 0.01); break;
      case 'i':
        this.thump(t, 1800, 1700, 0.02, 0.1 * vel, 0.03, 'triangle');
        this.nz(D.rim, 'w', t, 0.14 * vel, 0.025);
        break;
      case 'p':
        for (let i = 0; i < 3; i++) this.nz(D.clap, 'w', t + i * 0.011, 0.22 * vel, 0.02);
        this.nz(D.clap, 'w', t + 0.033, 0.18 * vel, 0.14);
        break;
      default: break;
    }
  }
  fadeOut(f) {
    const now = this.ac.currentTime;
    try { holdParam(this.out.gain, now); this.out.gain.linearRampToValueAtTime(0, now + f); } catch (e) { /* ignore */ }
    this.deadAt = now + f + 0.05;
  }
  dispose() { try { this.out.disconnect(); } catch (e) { /* ignore */ } }
}

// ---------------------------------------------------------------------------
// Live state and scheduler
// ---------------------------------------------------------------------------
let ctx = null;
let E = null;
let wantTrack = null;      // last requested track (may be pending until unlock)
let curTrack = null;       // track the live player is playing
let player = null;
const fading = [];
let timer = null;
const voices = [];
const loops = new Set();
const lastAt = Object.create(null);

const DUMMY = Object.freeze({ stop() {} });
const DUMMY_LOOP = Object.freeze({ stop() {}, setPitch() {}, setVol() {} });

const isRunning = () => !!ctx && !!E && (ctx.state === 'running' || ctx.state === undefined);

function tick() {
  if (!ctx || !E) return;
  try {
    const now = ctx.currentTime;
    const hidden = typeof document !== 'undefined' && document.hidden;
    const until = now + (hidden ? 1.5 : LOOKAHEAD);
    if (player) player.pump(until);
    for (let i = fading.length - 1; i >= 0; i--) {
      const p = fading[i];
      if (now >= p.deadAt) { p.dispose(); fading.splice(i, 1); } else p.pump(Math.min(until, p.deadAt));
    }
  } catch (e) { /* never let the scheduler die */ }
  if (!player && !fading.length && timer) { clearInterval(timer); timer = null; }
}

function switchTo(name) {
  if (!E || !isRunning()) return;
  const now = ctx.currentTime;
  const had = !!player;
  if (player) { player.fadeOut(XFADE); fading.push(player); player = null; }
  curTrack = name;
  if (name && TRACK_DEFS[name]) {
    try { player = new Player(E, name, now + 0.05, had ? XFADE : 0); } catch (e) { player = null; }
  }
  if (!timer) timer = setInterval(tick, TICK_MS);
  tick();
}

function onState() {
  if (isRunning() && wantTrack !== curTrack) switchTo(wantTrack);
}

function newVoice(name, o, isLoop) {
  const now = ctx.currentTime;
  for (let i = voices.length - 1; i >= 0; i--) {
    const v = voices[i];
    if (v.dead || v.end + v.tail < now - 0.05) { voices.splice(i, 1); v.dispose(); }
  }
  if (!isLoop) while (voices.length >= MAX_VOICES) voices.shift().stop(0.015);
  return new Voice(E, name, o || {}, isLoop);
}

function startLoop(name, o, autoStop) {
  if (!E || !isRunning()) return DUMMY_LOOP;
  if (loops.size >= MAX_LOOPS) { const old = loops.values().next().value; old.stop(0.05); loops.delete(old); }
  const v = newVoice(name, o, true);
  try { LOOPS[name](v); } catch (e) { v.stop(0.01); return DUMMY_LOOP; }
  const now = ctx.currentTime;
  v.out.gain.setValueAtTime(0, now);
  v.out.gain.linearRampToValueAtTime(v.amp, now + 0.06);
  loops.add(v);
  if (autoStop) v.stopAt(now + autoStop, 0.15);
  return {
    stop() { try { v.stop(0.06); loops.delete(v); } catch (e) { /* ignore */ } },
    setPitch(p) { try { v.setPitch(p); } catch (e) { /* ignore */ } },
    setVol(x) {
      if (v.stopped) return;
      try {
        v.vol = clamp(fin(x, 1), 0, 4);
        v.amp = v.vol * v.trim;
        holdParam(v.out.gain, ctx.currentTime);
        v.out.gain.setTargetAtTime(v.amp, ctx.currentTime, 0.03);
      } catch (e) { /* ignore */ }
    },
  };
}

function renderWith(oac) {
  return new Promise((resolve, reject) => {
    oac.oncomplete = (e) => resolve(e.renderedBuffer);
    try {
      const p = oac.startRendering();
      if (p && typeof p.then === 'function') p.then(resolve, reject);
    } catch (e) { reject(e); }
  });
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------
export const audio = {
  // Call from a user gesture (click/key/touch). Safe to call many times.
  unlock() {
    if (!AC) return;
    try {
      if (!ctx) {
        try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { ctx = new AC(); }
        try { E = buildEngine(ctx); } catch (e) { E = null; return; }
        ctx.onstatechange = onState;
      }
      if (ctx.state !== 'running' && typeof ctx.resume === 'function') {
        const p = ctx.resume();
        if (p && typeof p.then === 'function') p.then(onState, () => {});
      }
      // iOS/Safari: starting a silent buffer inside the gesture fully unlocks output
      const b = ctx.createBufferSource();
      b.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
      b.connect(ctx.destination);
      b.start(0);
      onState();
    } catch (e) { /* audio stays disabled */ }
  },

  setVolumes(v = {}) {
    try {
      if (v && typeof v === 'object') {
        if (typeof v.master === 'number' && isFinite(v.master)) vols.master = clamp(v.master, 0, 1);
        if (typeof v.music === 'number' && isFinite(v.music)) vols.music = clamp(v.music, 0, 1);
        if (typeof v.sfx === 'number' && isFinite(v.sfx)) vols.sfx = clamp(v.sfx, 0, 1);
      }
      if (E) {
        const t = ctx.currentTime;
        E.master.gain.setTargetAtTime(vols.master, t, 0.03);
        E.musicBus.gain.setTargetAtTime(vols.music, t, 0.03);
        E.sfxBus.gain.setTargetAtTime(vols.sfx, t, 0.03);
      }
    } catch (e) { /* ignore */ }
  },

  // One-shot SFX. Returns { stop() }. Loop names played here run briefly and stop on their own.
  play(name, opts = {}) {
    try {
      if (LOOPS[name]) { const h = startLoop(name, opts, 0.7); return { stop: h.stop }; }
      const fn = SFX[name];
      if (!fn || !E || !isRunning()) return DUMMY;
      const now = ctx.currentTime;
      const last = lastAt[name];
      if (last !== undefined && now - last < RETRIGGER && now >= last) return DUMMY;
      lastAt[name] = now;
      const v = newVoice(name, opts, false);
      try { fn(v); } catch (e) { v.stop(0.01); return DUMMY; }
      v.finish();
      voices.push(v);
      return { stop() { try { v.stop(0.04); } catch (e) { /* ignore */ } } };
    } catch (e) {
      return DUMMY;
    }
  },

  // Looping SFX: 'plasma_charge', 'jet', 'smash_charge'. Returns { stop(), setPitch(p), setVol(v) }.
  loop(name, opts = {}) {
    try {
      if (LOOPS[name]) return startLoop(name, opts, 0);
      if (SFX[name]) { const h = audio.play(name, opts); return { stop: h.stop, setPitch() {}, setVol() {} }; }
    } catch (e) { /* ignore */ }
    return DUMMY_LOOP;
  },

  // 'menu' | 'rooftop' | 'citadel' | 'lab' | 'results' | null. Crossfades; same track = no-op.
  music(track) {
    try {
      if (track === undefined) track = null;
      if (track !== null && !TRACK_DEFS[track]) return;
      if (track === wantTrack) return;
      wantTrack = track;
      if (isRunning()) switchTo(track);
    } catch (e) { /* ignore */ }
  },

  // Briefly lower the music (KO, super), then restore.
  duck(amount = 0.5, seconds = 0.6) {
    try {
      if (!E || !isRunning()) return;
      const g = E.duck.gain, now = ctx.currentTime;
      const target = clamp(1 - fin(amount, 0.5), 0, 1);
      const hold = clamp(fin(seconds, 0.6), 0, 30);
      holdParam(g, now);
      g.linearRampToValueAtTime(target, now + 0.04);
      g.setValueAtTime(target, now + 0.04 + hold);
      g.linearRampToValueAtTime(1, now + 0.04 + hold + 0.45);
    } catch (e) { /* ignore */ }
  },

  get ready() { return isRunning(); },

  // ---- testing helpers (not needed by the game) ----
  // Render an SFX / loop / track offline. Resolves to an AudioBuffer (or null without Web Audio).
  _renderOffline(name, seconds = 2, opts = {}) {
    if (!OAC) return Promise.resolve(null);
    try {
      const sr = 44100;
      const oac = new OAC(2, Math.ceil(sr * seconds), sr);
      const E2 = buildEngine(oac);
      E2.offline = true;
      if (TRACK_DEFS[name]) {
        const p = new Player(E2, name, 0.02, 0);
        if (opts.channels) p.only = opts.channels;   // e.g. ['lead', 'bass'] to solo parts
        p.pump(seconds);
      } else if (LOOPS[name]) {
        const v = new Voice(E2, name, opts, true);
        v.out.gain.value = v.amp;
        LOOPS[name](v);
      } else if (SFX[name]) {
        SFX[name](new Voice(E2, name, opts, false));
      } else return Promise.resolve(null);
      return renderWith(oac);
    } catch (e) {
      return Promise.reject(e);
    }
  },
  // Compile every track and return any data warnings (bar-length mistakes etc.).
  _check() {
    warnings.length = 0;
    for (const n of TRACK_NAMES) { delete compiled[n]; compileTrack(n); }
    return warnings.slice();
  },
  _track(name) { return TRACK_DEFS[name] ? compileTrack(name) : null; },
  get _stats() {
    return { voices: voices.length, loops: loops.size, track: curTrack, fading: fading.length, state: ctx ? ctx.state : 'none' };
  },
};

export default audio;
