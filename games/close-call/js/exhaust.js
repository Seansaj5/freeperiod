// When the exhaust pops. Flame, light, smoke and sound come from one event, so a pop is as loud as its flame is big: lifting off at
// high revs sets off a run that dies away, full-throttle shifts crack, the rev limiter stutters. Most pops are only heard. How
// readily fire shows depends on the car and what is fitted to it.
const rnd = (a, b) => a + Math.random() * (b - a);

/** How hot each car runs as it leaves the shop: 0 never a flame .. 1 whenever it can. Small and quiet engines hardly glow; big, loud and racing ones do. */
const TEMPER = { mango: 0.05, marlin: 0.08, cove: 0.14, atlas: 0.24, barracuda: 0.42, solstice: 0.48, rs5: 0.50, rs3: 0.52, rs7: 0.55, r8: 0.60, vela: 0.66, gt3rs: 0.64, gt2rs: 0.7, tempo: 0.2 };
/** The same with its parts. crackle: 0 (standard) .. 1.6 (ECU tune, exhaust and sport mode; see Sound.setTune). */
export function temper(spec, crackle = 0) {
  const voice = spec?.engine?.voice; if (voice === 'ev') return 0;
  return Math.min(1, (TEMPER[spec?.id] ?? { i4: 0.1, i6: 0.2 }[voice] ?? 0.4) + crackle * 0.3);
}

// how big a pop is: below GLOW it can only light up the inside of the pipe, above BURST the fire stands half a metre out of it
export const GLOW = 0.34, BURST = 0.74;

export class Exhaust {
  constructor(fx, sound) { this.fx = fx; this.sound = sound; this.reset(); }
  reset() { this.due = []; this.t = 0; this.gas = false; this.boost = false; this.stutter = 0; }

  /** hard: how good a chance this is for a bang, 0 .. 1. side: -1 right, 1 left, 0 both pipes. wait: seconds from now. */
  fire(hard, hot, side = 0, wait = 0) {
    let k = Math.min(1, Math.max(0.05, hard * (0.36 + 0.64 * hot))), seen = true;
    if (k < GLOW) seen = Math.random() < 0.2 + 0.3 * hot;
    else if (k < BURST) seen = Math.random() < 0.3 + 0.4 * hot;
    if (!seen && k > GLOW) k = GLOW * rnd(0.6, 1); // no flame: a dull crack
    this.due.push({ at: this.t + wait, k, side, seen });
  }

  /** A run after lifting off: a strong first one, then a ragged string that dies away; a hot car may end it with a real bang. */
  overrun(revs, hot) {
    this.fire(rnd(0.4, 0.7) + revs * 0.1, hot, any());
    let t = 0, k = rnd(0.45, 0.85); const n = Math.round(rnd(0.3, 1.5) + hot * 5.5);
    for (let i = 0; i < n; i++) { t += Math.random() < 0.4 ? rnd(0.045, 0.08) : rnd(0.1, 0.27); this.fire(k * rnd(0.5, 1.15), hot, any(), t); k *= 0.9; }
    if (Math.random() < hot * hot * 0.25 * revs) this.fire(rnd(0.95, 1.1), hot, 0, t + rnd(0.1, 0.3));
  }

  /** The gearbox changed. up: to a higher gear. */
  shift(up, gas, hot, manual) {
    if (up && gas && Math.random() < 0.15 + hot * 0.55) this.fire(rnd(0.4, 0.78), hot, any(), 0.02);
    else if (!up && manual && Math.random() < 0.45 + hot * 0.35) { this.fire(rnd(0.35, 0.75), hot, 1, 0.03); this.fire(rnd(0.3, 0.65), hot, -1, rnd(0.09, 0.14)); }
  }

  /** Every frame while driving. hot: see temper(). */
  update(dt, { ev, gas, rpm, v, hot, limiter, boost }) {
    this.t += dt;
    if (ev) { this.due.length = 0; this.gas = gas; this.boost = boost; return; }
    const revs = Math.min(1, Math.max(0, (rpm - 3500) / 4000));
    if (!gas && this.gas && rpm > 5300 - hot * 1100 && Math.random() < 0.55 + hot * 0.4) this.overrun(revs, hot);
    if (!gas && v > 12 && rpm > 4400 - hot * 700 && hot > 0.1 && Math.random() < dt * hot * 2.6) this.fire(rnd(0.2, 0.6), hot, any());
    if (limiter) { this.stutter -= dt; if (this.stutter <= 0) { this.stutter = rnd(0.075, 0.115); this.fire(rnd(0.3, 0.7), hot, any()); } } else this.stutter = 0.05;
    if (boost && !this.boost) this.fire(rnd(0.6, 0.8), hot); // nitro lights
    if (!boost && this.boost) this.fire(rnd(0.4, 0.7), hot, any(), rnd(0.05, 0.12)); // and what is left burns off
    this.gas = gas; this.boost = boost;
    if (this.due.length) this.due = this.due.filter((e) => { if (e.at > this.t) return true; if (e.seen) this.fx.pop(e.k, e.side); this.sound.pop(e.k, e.side); return false; });
  }
}
const any = () => (Math.random() < 0.5 ? 1 : -1); // one pipe or the other
