// Sound: real recordings (all CC0, from Freesound; see sfx/CREDITS.md) played through Web Audio.
//   engine  - steady loops cut from dyno runs at several RPMs; the two nearest the current RPM are
//             crossfaded and pitched to match, and each car picks a voice (i4, i6, v8) and a pitch
//   loops   - wind, road roar, tyre squeal, barrier scrape, nitro rush
//   one-shots - pass-bys, crashes, backfires, horns, cash register, clicks
// Inside tunnels everything gets a short echo.
const BASE = new URL('../sfx/', import.meta.url).href;

export class Sound {
  constructor() {
    this.ctx = null;
    this.volume = 0.7;
    this.buf = {};
    this.voiceId = 'i4'; this.pitch = 1;
    this.slices = [];
    this.tune = { turbo: 0, engine: 0, ecu: 0, exhaust: 0, sport: false, stock: false, ev: false };
    this.loud = 1; this.bright = 1; this.turboVol = 0; this.crackle = 0;
    // download now; decoding has to wait for the AudioContext, which needs a click or key press
    this.files = fetch(BASE + 'sfx.json').then((r) => r.json()).then((man) => {
      this.man = man;
      const names = [...Object.values(man.engines).flat().map((s) => s.file), ...Object.values(man.loops), ...Object.values(man.shots)];
      return Promise.all(names.map((f) => fetch(BASE + f).then((r) => r.arrayBuffer()).then((b) => [f, b]).catch(() => null)));
    }).catch(() => []);
  }

  /** Must be called from a click/keypress (browsers block audio until then). */
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = (this.ctx = new AC());
    this.master = ctx.createGain(); this.master.gain.value = this.volume;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
    this.master.connect(comp); comp.connect(ctx.destination);
    // tunnel echo: a send into a convolver with a made-up impulse response
    this.verb = ctx.createConvolver(); this.verb.buffer = impulse(ctx, 1.7);
    this.wet = ctx.createGain(); this.wet.gain.value = 0;
    this.verb.connect(this.wet); this.wet.connect(this.master);
    this.bus = ctx.createGain(); this.bus.connect(this.master); this.bus.connect(this.verb);
    // engine chain: slices -> mix -> low-pass (opens with throttle) -> gain -> bus
    this.eMix = ctx.createGain();
    this.eFilter = ctx.createBiquadFilter(); this.eFilter.type = 'lowpass'; this.eFilter.frequency.value = 2000; this.eFilter.Q.value = 0.7;
    this.eGain = ctx.createGain(); this.eGain.gain.value = 0;
    this.eDuck = ctx.createGain();
    // tuned cars: more bottom end from the exhaust, more rasp from the engine map
    this.eShelf = ctx.createBiquadFilter(); this.eShelf.type = 'lowshelf'; this.eShelf.frequency.value = 190; this.eShelf.gain.value = 0;
    this.eRasp = ctx.createBiquadFilter(); this.eRasp.type = 'peaking'; this.eRasp.frequency.value = 2300; this.eRasp.Q.value = 0.9; this.eRasp.gain.value = 0;
    this.eMix.connect(this.eFilter); this.eFilter.connect(this.eShelf); this.eShelf.connect(this.eRasp); this.eRasp.connect(this.eDuck); this.eDuck.connect(this.eGain); this.eGain.connect(this.bus);
    // turbo: a whistle (two oscillators) and a rush of air (band-passed noise) that both climb with boost
    {
      const g = (this.tGain = ctx.createGain()); g.gain.value = 0; g.connect(this.bus);
      this.tOsc = ['sine', 'triangle'].map((type, i) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = 1800; const og = ctx.createGain(); og.gain.value = i ? 0.22 : 0.6; o.connect(og); og.connect(g); o.start(); return o; });
      const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = nb.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const n = ctx.createBufferSource(); n.buffer = nb; n.loop = true;
      this.tBand = ctx.createBiquadFilter(); this.tBand.type = 'bandpass'; this.tBand.frequency.value = 3000; this.tBand.Q.value = 2.2;
      const ng = ctx.createGain(); ng.gain.value = 1.5;
      n.connect(this.tBand); this.tBand.connect(ng); ng.connect(g); n.start();
    }
    this.setTune(this.tune);
    this.files.then(async (list) => {
      await Promise.all(list.filter(Boolean).map(async ([f, b]) => { try { this.buf[f] = await ctx.decodeAudioData(b); } catch { /* skip a bad file */ } }));
      this.loops = {};
      for (const [name, file] of Object.entries(this.man.loops)) this.loops[name] = this.loop(file);
      this.ready = true;
      this.setEngine(this.voiceId, this.pitch, true);
    });
  }

  setVolume(v) { this.volume = v; if (this.master) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05); }

  /** A looping source through its own gain (starts silent). */
  loop(file) {
    const b = this.buf[file];
    if (!b) return null;
    const src = this.ctx.createBufferSource(); src.buffer = b; src.loop = true;
    const g = this.ctx.createGain(); g.gain.value = 0;
    src.connect(g); g.connect(this.bus);
    src.start(0, Math.random() * b.duration);
    return { src, g };
  }

  /** Pick the engine for a car: voice 'i4' | 'i6' | 'v8', pitch = how much higher it revs/sounds. */
  setEngine(voice = 'i4', pitch = 1, force = false) {
    if (!force && voice === this.voiceId && pitch === this.pitch && this.slices.length) return;
    this.voiceId = voice; this.pitch = pitch;
    if (!this.ready) return;
    for (const s of this.slices) { try { s.src.stop(); } catch { /* already stopped */ } s.g.disconnect(); }
    this.slices = [];
    if (this.ev) { for (const o of this.ev.o) o.stop(); this.ev.g.disconnect(); this.ev = null; }
    if (voice === 'ev') { // electric: no engine recordings, a motor whine that rises with speed
      const ctx = this.ctx, g = ctx.createGain(); g.gain.value = 0;
      const o = ['sine', 'triangle', 'sawtooth'].map((type) => { const x = ctx.createOscillator(); x.type = type; x.connect(g); x.start(); return x; });
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
      g.connect(lp); lp.connect(this.eMix);
      this.ev = { o, g };
      return;
    }
    for (const { file, rpm } of this.man.engines[voice] || this.man.engines.i4) {
      const b = this.buf[file];
      if (!b) continue;
      const src = this.ctx.createBufferSource(); src.buffer = b; src.loop = true;
      const g = this.ctx.createGain(); g.gain.value = 0;
      src.connect(g); g.connect(this.eMix);
      src.start(0, Math.random() * b.duration);
      this.slices.push({ src, g, rpm });
    }
  }

  /**
   * How tuned the car is (stages 0..7 for turbo / engine / ecu / exhaust, sport mode, stock: has a turbo from the
   * factory, ev: electric). A tuned car is louder and deeper, crackles on the overrun and whistles as its turbo spools.
   */
  setTune(t) {
    this.tune = t = { turbo: 0, engine: 0, ecu: 0, exhaust: 0, sport: false, stock: false, ev: false, ...t };
    const sp = t.sport ? 1 : 0;
    this.loud = t.ev ? 1 : 1 + 0.045 * t.exhaust + 0.02 * t.engine + 0.1 * sp;
    this.bright = 1 + 0.07 * t.exhaust + 0.03 * t.ecu + 0.15 * sp;
    this.turboVol = t.ev ? 0 : Math.min(1, (t.stock ? 0.3 : 0) + 0.13 * t.turbo + 0.1 * sp * (t.stock || t.turbo ? 1 : 0));
    this.crackle = t.ev ? 0 : Math.min(1.6, 0.11 * t.ecu + 0.09 * t.exhaust + 0.3 * sp);
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.eShelf.gain.setTargetAtTime(t.ev ? 0 : 0.9 * t.exhaust + 0.35 * t.engine + 2 * sp, now, 0.1);
    this.eRasp.gain.setTargetAtTime(t.ev ? 0 : 0.5 * t.ecu + 0.45 * t.exhaust + 1.5 * sp, now, 0.1);
  }
  /** Per frame: how much boost the turbo is making, 0..1. */
  turbo(boost) {
    if (!this.ready) return;
    const t = this.ctx.currentTime, b = Math.max(0, Math.min(1, boost)), f = 1500 + b * 5200;
    this.tOsc[0].frequency.setTargetAtTime(f, t, 0.05); this.tOsc[1].frequency.setTargetAtTime(f * 1.503, t, 0.05);
    this.tBand.frequency.setTargetAtTime(1800 + b * 4200, t, 0.05);
    this.tGain.gain.setTargetAtTime(this.turboVol * 0.085 * b ** 1.6, t, 0.04);
  }
  /** Lifting off with boost up: the blow-off valve dumps it (a flutter on bigger turbos). */
  blowoff(boost) {
    if (!this.turboVol) return;
    const big = this.tune.turbo >= 4 || Math.random() < 0.3;
    this.play(big ? 'bov_b' : 'bov_a', { gain: Math.min(0.9, (0.25 + 0.6 * this.turboVol) * boost), rate: 0.92 + Math.random() * 0.2 });
  }
  /** Back on the throttle from nothing: the turbo winds up. */
  spoolUp() { if (this.turboVol > 0.2) this.play('spool_up', { gain: 0.2 + 0.35 * this.turboVol, rate: 0.95 + Math.random() * 0.12 }); }

  /** Per frame. rpm, load 0..1, speed m/s, on = driving (false in menus: a quiet idle), boosting. */
  engine(rpm, load, speed, on, boosting) {
    if (!this.ready) return;
    const t = this.ctx.currentTime, sl = this.slices;
    if (sl.length) {
      const re = rpm * this.pitch;
      let k = 0;
      while (k < sl.length - 2 && re > sl[k + 1].rpm) k++;
      const u = Math.min(1, Math.max(0, (re - sl[k].rpm) / (sl[k + 1].rpm - sl[k].rpm)));
      sl.forEach((s, i) => {
        const g = i === k ? Math.cos((u * Math.PI) / 2) : i === k + 1 ? Math.sin((u * Math.PI) / 2) : 0;
        s.g.gain.setTargetAtTime(g, t, 0.03);
        s.src.playbackRate.setTargetAtTime(Math.min(2.4, Math.max(0.3, re / s.rpm)), t, 0.03);
      });
    }
    if (this.ev) {
      const f = (90 + speed * 15) * this.pitch, [a, b, c] = this.ev.o;
      a.frequency.setTargetAtTime(f, t, 0.05); b.frequency.setTargetAtTime(f * 2.01, t, 0.05); c.frequency.setTargetAtTime(f * 3.02, t, 0.05);
      this.ev.g.gain.setTargetAtTime(on ? 0.05 + load * 0.1 + Math.min(0.06, speed / 1500) : 0.015, t, 0.08);
    }
    this.eFilter.frequency.setTargetAtTime(Math.min(18000, (load > 0 ? (boosting ? 16000 : 9000) : 900 + rpm * 0.25) * this.bright), t, 0.06);
    this.eGain.gain.setTargetAtTime((on ? (load > 0 ? 0.55 : 0.32) + (rpm / 7400) * 0.15 + (boosting ? 0.1 : 0) : 0.14) * this.loud, t, 0.08);
    const L = this.loops, w = Math.min(1, speed / 95);
    if (L.wind) { L.wind.g.gain.setTargetAtTime(on ? w * w * 0.5 : 0, t, 0.1); L.wind.src.playbackRate.setTargetAtTime(0.75 + w * 0.5, t, 0.1); }
    if (L.road) { L.road.g.gain.setTargetAtTime(on ? Math.min(1, speed / 35) * 0.42 : 0, t, 0.1); L.road.src.playbackRate.setTargetAtTime(0.7 + Math.min(1.2, speed / 70) * 0.5, t, 0.1); }
    if (L.boost) L.boost.g.gain.setTargetAtTime(on && boosting ? 0.28 : 0, t, boosting ? 0.05 : 0.2);
  }

  /** Gear change: the engine note dips for a moment. */
  shift() {
    if (!this.ready) return;
    const t = this.ctx.currentTime, g = this.eDuck.gain;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0.3, t + 0.03); g.linearRampToValueAtTime(1, t + 0.16);
  }
  /** Rev limiter: chop the engine note (k = 1 full, lower = cut). */
  cut(k) { if (this.ready) this.eDuck.gain.setTargetAtTime(k, this.ctx.currentTime, 0.006); }
  /** Tyre squeal amount 0..1 and barrier scrape amount 0..1, set every frame. */
  tires(k) { if (this.ready && this.loops.squeal) { this.loops.squeal.g.gain.setTargetAtTime(k * 0.5, this.ctx.currentTime, 0.06); this.loops.squeal.src.playbackRate.setTargetAtTime(0.9 + k * 0.2, this.ctx.currentTime, 0.1); } }
  scrape(k) { if (this.ready && this.loops.scrape) this.loops.scrape.g.gain.setTargetAtTime(k * 0.6, this.ctx.currentTime, 0.04); }
  /** Rain on the roof and road, 0..1 (filtered noise; no recording needed). */
  rain(k) {
    if (!this.ready) return;
    if (!this.rainG) {
      if (k <= 0) return;
      const ctx = this.ctx, b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource(); src.buffer = b; src.loop = true;
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6500;
      const g = ctx.createGain(); g.gain.value = 0;
      src.connect(hp); hp.connect(lp); lp.connect(g); g.connect(this.bus); src.start();
      this.rainG = g;
    }
    this.rainG.gain.setTargetAtTime(k * 0.085, this.ctx.currentTime, 0.4);
  }
  /** 0 outside .. 1 deep in a tunnel. */
  setTunnel(k) { if (this.ctx) this.wet.gain.setTargetAtTime(k * 0.5, this.ctx.currentTime, 0.15); }

  /** Play a one-shot. o: { gain, rate, pan, delay } */
  play(name, o = {}) {
    if (!this.ready) return;
    const b = this.buf[this.man.shots[name]];
    if (!b) return;
    const ctx = this.ctx, t = ctx.currentTime + (o.delay || 0);
    const src = ctx.createBufferSource(); src.buffer = b; src.playbackRate.value = o.rate ?? 1;
    const g = ctx.createGain(); g.gain.value = o.gain ?? 0.7;
    src.connect(g);
    let node = g;
    if (o.pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); g.connect(p); node = p; }
    node.connect(this.bus);
    src.start(t);
  }

  // ---- game events
  /** A car whooshing past on `side` (-1 left, 1 right); tier 0 = closest. */
  whoosh(side, tier, kmh = 150) {
    const name = ['pass_c', 'pass_b', 'pass_a'][tier] || 'pass_a';
    this.play(name, { gain: [0.95, 0.8, 0.6][tier] ?? 0.6, rate: 0.95 + Math.min(0.35, Math.max(0, (kmh - 120) / 600)) + Math.random() * 0.05, pan: side * 0.75 });
  }
  /** A driver nearby: 'honk' or 'screech'. near 0..1 = how close, pan -1 left .. 1 right, long: they lean on the horn. */
  driver(type, near, pan, long = false) {
    if (type === 'screech') return this.play('squeal', { gain: 0.34 * near, rate: 1.05 + Math.random() * 0.2, pan });
    const o = { gain: 0.5 * near, rate: 0.88 + Math.random() * 0.24, pan }, name = ['horn_a', 'horn_b', 'horn_c'][Math.floor(Math.random() * 3)];
    this.play(name, o);
    if (long) this.play(name, { ...o, delay: 0.34 + Math.random() * 0.12 });
  }
  near(tier) { this.play('tick', { gain: 0.35, rate: [1.5, 1.25, 1][tier] ?? 1 }); }
  split() { this.play('swish', { gain: 0.8, rate: 1.1 }); this.play('whoosh', { gain: 0.7, rate: 0.85, delay: 0.05 }); }
  bank() { this.play('chaching', { gain: 0.7 }); }
  lost() { /* the crash itself is the sound */ }
  crash(impact) {
    const k = Math.min(1, impact / 30);
    this.play(k > 0.55 ? 'crash_big' : k > 0.25 ? 'crash_mid' : 'crash_small', { gain: 0.55 + k * 0.4, rate: 0.95 + Math.random() * 0.1 });
    this.play('clank', { gain: 0.5 + k * 0.3, rate: 0.8 + Math.random() * 0.3 });
  }
  /** Two lives mode: the car blows up. Recorded crashes pitched down, plus a synth thump and a roar that closes off. */
  boom(gain = 1) {
    if (!this.ready) return;
    this.play('crash_big', { gain: 1 * gain, rate: 0.6 });
    this.play('crash_mid', { gain: 0.65 * gain, rate: 0.78, delay: 0.04 });
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(), og = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(26, t + 0.7);
    og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(1.5 * gain, t + 0.012); og.gain.exponentialRampToValueAtTime(0.0001, t + 1.0);
    o.connect(og); og.connect(this.bus); o.start(t); o.stop(t + 1.05);
    if (!this.noise) {
      const len = Math.floor(ctx.sampleRate * 2.4), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) { last = last * 0.6 + (Math.random() * 2 - 1) * 0.4; d[i] = last * 2.2; } // a little brown, so it rumbles
      this.noise = b;
    }
    const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), ng = ctx.createGain();
    n.buffer = this.noise;
    f.type = 'lowpass'; f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(120, t + 2.0);
    ng.gain.setValueAtTime(0.0001, t); ng.gain.exponentialRampToValueAtTime(0.95 * gain, t + 0.02); ng.gain.exponentialRampToValueAtTime(0.0001, t + 2.3);
    n.connect(f); f.connect(ng); ng.connect(this.bus); n.start(t); n.stop(t + 2.4);
  }
  /** The wreck (or a wheel) hitting the road. */
  thud(k, small) {
    this.play(small ? 'clank' : 'crash_small', { gain: Math.min(0.9, 0.25 + k * 0.05), rate: (small ? 0.9 : 0.7) + Math.random() * 0.15 });
  }
  wall(impact) { this.play('clank', { gain: Math.min(0.8, 0.25 + impact / 14), rate: 0.75 + Math.random() * 0.2 }); }
  /** A backfire (see exhaust.js). k: 0 a crackle .. 1 a bang; side: 1 left pipe, -1 right. Bigger engines bang deeper. */
  pop(k = 0.5, side = 0) {
    const [name, n] = k > 0.72 ? ['bang', 4] : k > 0.34 ? ['snap', 6] : ['crack', 5];
    let i = Math.floor(Math.random() * n); if (i === this.lastPop) i = (i + 1) % n; this.lastPop = i; // never the same one twice running
    this.play(`${name}_${'abcdef'[i]}`, { gain: name === 'bang' ? 0.52 + 0.42 * k : name === 'snap' ? 0.30 + 0.50 * k : 0.16 + 0.75 * k, rate: (0.9 + Math.random() * 0.22) * ({ v8: 0.9, i4: 1.07 }[this.voiceId] ?? 1), pan: -0.3 * side });
  }
  horn(side) { this.play(['horn_a', 'horn_b', 'horn_c'][Math.floor(Math.random() * 3)], { gain: 0.42, rate: 0.95 + Math.random() * 0.1, pan: side * 0.6, delay: 0.12 }); }
  nitro() { this.play('nitro', { gain: 0.5 }); }
  trap() { this.play('click', { gain: 0.8, rate: 0.6 }); this.play('coins', { gain: 0.5, delay: 0.08 }); }
  squeak() { this.play('squeak', { gain: 0.45, rate: 0.95 + Math.random() * 0.1 }); }
  click() { this.play('click', { gain: 0.35 }); }
  buy() { this.play('register', { gain: 0.75 }); this.play('coins', { gain: 0.5, delay: 0.3 }); }
}

/** A stereo impulse response: decaying noise, a little darker as it fades (concrete tunnel). */
function impulse(ctx, secs) {
  const n = Math.floor(ctx.sampleRate * secs), b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    let lp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / ctx.sampleRate, k = 0.35 + 0.6 * Math.exp(-t * 2);
      lp = lp * (1 - k) + (Math.random() * 2 - 1) * k;
      d[i] = lp * Math.exp(-t * 3.2) * (i < 40 ? i / 40 : 1);
    }
  }
  return b;
}
