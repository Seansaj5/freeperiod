// Every sound is made here with Web Audio (no sound files): chomps, snips, the stun boing, taunts, bells and jingles.
export class Sfx {
  constructor() { this.vol = 0.8; this.ctx = null; }
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = (this.ctx = new AC());
    this.out = c.createGain(); this.out.gain.value = this.vol;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 5; this.out.connect(comp); comp.connect(c.destination);
    const n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.noise = n;
  }
  setVol(v) { this.vol = v; if (this.out) this.out.gain.value = v; }
  /** Filtered noise. */
  burst(f, q, len, vol, type = 'bandpass', when = 0, f1 = 0) {
    const c = this.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + when;
    s.buffer = this.noise; s.loop = true; fl.type = type; fl.frequency.setValueAtTime(f, t); if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t + len); fl.Q.value = q;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    s.connect(fl); fl.connect(g); g.connect(this.out); s.start(t, Math.random()); s.stop(t + len + 0.03);
  }
  tone(f0, f1, len, vol, type = 'sine', when = 0, attack = 0.008) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + when;
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g); g.connect(this.out); o.start(t); o.stop(t + len + 0.03);
  }
  /** A tone with vibrato (kazoo, duck). */
  vib(f, len, vol, type, rate, depth, when = 0) {
    const c = this.ctx, o = c.createOscillator(), l = c.createOscillator(), ld = c.createGain(), g = c.createGain(), fl = c.createBiquadFilter(), t = c.currentTime + when;
    o.type = type; o.frequency.value = f; l.frequency.value = rate; ld.gain.value = depth; l.connect(ld); ld.connect(o.frequency);
    fl.type = 'bandpass'; fl.frequency.value = f * 3; fl.Q.value = 0.8;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.setValueAtTime(vol, t + len * 0.75); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(fl); fl.connect(g); g.connect(this.out); o.start(t); l.start(t); o.stop(t + len + 0.03); l.stop(t + len + 0.03);
  }
  near(d, r = 18) { return 1 / (1 + (d / r) ** 2); }

  ui() { if (!this.ctx) return; this.tone(880, 1200, 0.06, 0.12, 'triangle'); }
  /** Gavin's chomp: two crunchy bites. real = a person (a juicy one), fake = a squeaky prop. */
  chomp(real, d = 0) {
    if (!this.ctx) return; const a = this.near(d); if (a < 0.03) return;
    for (const w of [0, 0.13]) { this.burst(1400, 0.7, 0.12, 0.7 * a, 'bandpass', w); this.tone(170, 60, 0.12, 0.5 * a, 'triangle', w); }
    if (real) { this.tone(420, 900, 0.18, 0.25 * a, 'sine', 0.3); this.tone(300, 120, 0.25, 0.3 * a, 'square', 0.28); }
    else this.tone(900, 1500, 0.12, 0.2 * a, 'square', 0.28);
  }
  miss(d = 0) { if (!this.ctx) return; const a = this.near(d); this.tone(240, 120, 0.1, 0.3 * a, 'triangle'); this.burst(600, 1, 0.05, 0.2 * a); }
  /** Scissors cutting: two quick metal snips. */
  snip(d = 0) {
    if (!this.ctx) return; const a = this.near(d, 25);
    for (const w of [0, 0.11]) { this.burst(7200, 6, 0.05, 0.8 * a, 'bandpass', w); this.tone(5200, 3800, 0.06, 0.18 * a, 'square', w); }
  }
  stun(d = 0) {
    if (!this.ctx) return; const a = this.near(d, 25);
    this.vib(320, 0.6, 0.35 * a, 'sine', 18, 60, 0.05); this.tone(700, 160, 0.6, 0.25 * a, 'triangle', 0.05);
    for (let i = 0; i < 4; i++) this.tone(2400 + i * 300, 3200 + i * 300, 0.07, 0.07 * a, 'sine', 0.4 + i * 0.12);
  }
  clink(d = 0) { if (!this.ctx) return; const a = this.near(d, 20); this.tone(2600, 2500, 0.25, 0.25 * a, 'sine'); this.tone(3900, 3800, 0.2, 0.12 * a, 'sine'); }
  whoosh(d = 0) { if (!this.ctx) return; const a = this.near(d, 14); this.burst(900, 1.5, 0.3, 0.45 * a, 'bandpass', 0, 3200); }
  thud(d = 0) { if (!this.ctx) return; const a = this.near(d, 9); if (a < 0.03) return; this.tone(90, 45, 0.16, 0.5 * a, 'sine'); this.burst(180, 0.8, 0.08, 0.25 * a, 'lowpass'); }
  coma() { if (!this.ctx) return; this.vib(140, 1.4, 0.4, 'sawtooth', 9, 25); this.tone(220, 70, 1.3, 0.3, 'triangle', 0.1); }
  /** Taunts n = 0..5: squeak toy, kazoo, slide whistle, duck, bloop, ta-da. */
  taunt(n, d = 0) {
    if (!this.ctx) return; const a = this.near(d, 22); if (a < 0.02) return;
    switch (n % 6) {
      case 0: this.tone(1300, 1900, 0.14, 0.35 * a, 'square'); this.tone(1900, 1200, 0.16, 0.35 * a, 'square', 0.16); break;
      case 1: [392, 392, 523, 466].forEach((f, i) => this.vib(f, 0.2, 0.3 * a, 'sawtooth', 28, 12, i * 0.2)); break;
      case 2: this.tone(500, 1800, 0.45, 0.3 * a, 'sine'); this.tone(1800, 600, 0.35, 0.3 * a, 'sine', 0.46); break;
      case 3: for (let i = 0; i < 3; i++) this.vib(600, 0.13, 0.35 * a, 'square', 40, 90, i * 0.17); break;
      case 4: for (let i = 0; i < 4; i++) this.tone(300 + i * 160, 600 + i * 220, 0.09, 0.3 * a, 'sine', i * 0.1); break;
      case 5: this.tone(523, 523, 0.12, 0.28 * a, 'triangle'); this.tone(659, 659, 0.12, 0.28 * a, 'triangle', 0.12); this.tone(784, 784, 0.35, 0.3 * a, 'triangle', 0.24); break;
    }
  }
  bell() { if (!this.ctx) return; for (const w of [0, 0.22]) { this.tone(1568, 1560, 0.5, 0.25, 'sine', w); this.tone(3136, 3130, 0.35, 0.08, 'sine', w); } }
  horn() { if (!this.ctx) return; for (const f of [196, 247, 294]) this.tone(f, f * 0.99, 0.9, 0.16, 'sawtooth', 0, 0.05); this.burst(400, 0.5, 0.9, 0.1, 'lowpass'); }
  tick(hi) { if (!this.ctx) return; this.tone(hi ? 1400 : 1000, hi ? 1400 : 1000, 0.05, 0.12, 'square'); }
  disguise() { if (!this.ctx) return; this.tone(500, 1400, 0.16, 0.25, 'triangle'); this.burst(3000, 1, 0.1, 0.15, 'highpass'); }
  eaten() { if (!this.ctx) return; this.chomp(true); this.tone(1200, 200, 0.9, 0.25, 'sine', 0.35); }
  win() { if (!this.ctx) return; [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone(f, f, i === 5 ? 0.5 : 0.14, 0.22, 'triangle', i * 0.13)); }
  lose() { if (!this.ctx) return; [392, 370, 349, 262].forEach((f, i) => this.tone(f, f * (i === 3 ? 0.9 : 1), i === 3 ? 0.7 : 0.22, 0.22, 'triangle', i * 0.24)); }
}
