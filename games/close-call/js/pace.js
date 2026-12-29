// Keeping an even pace. Watches how long pictures take to come and says how much the game should ask of the graphics chip: level 0 is
// everything the chosen setting has, each further level a little less (see LEVELS in main.js). It steps down within a second when
// pictures come late, and carefully back up when things have been calm for a while.

const MS = 0.001, even = 1 / 60;
export class Pace {
  /** last: the cheapest level there is. start: the one that held the last time somebody played here. */
  constructor(last, start = 0) { this.last = last; this.level = Math.min(last, Math.max(0, start | 0)); this.every = 1; this.turn = 0; this.rest = 12; this.wait = 40; this.since = 1e9; this.clear(3); }
  /** Forget what was measured, and look away for a moment: a change of size costs a picture or two by itself. */
  clear(blind) { this.avg = even; this.late = 0; this.bad = 0; this.calm = 0; this.blind = blind; this.quick = even; this.fast = 0; }

  /** Asked each time the screen could show a picture. False: leave this one out. On a fast screen every second one, evenly, looks better than now one, now two. */
  due() { return this.every === 1 || ++this.turn % this.every === 0; }

  /** After each picture, dt in seconds since the one before. True when the level has changed. */
  frame(dt) {
    if (!(dt > 0) || dt > 0.25) return false; // back from another window
    if (this.every > 1 && (this.wait -= dt) <= 0) { this.every = 1; this.wait = 1e9; this.clear(1); return false; } // one more try at the screen's own speed
    if ((this.blind -= dt) > 0) return false;
    this.since += dt; this.avg += (dt - this.avg) * 0.04; this.quick += (dt - this.quick) * (dt < this.quick ? 0.1 : 0.004);
    this.fast += ((dt < 11 * MS ? 1 : 0) - this.fast) * 0.03; this.late += ((dt > Math.max(this.quick, 6 * MS) * 1.45 ? 1 : 0) - this.late) * 0.03;
    if (this.every === 1 && this.fast > 0.25) { // a screen of 120 pictures a second. Nobody lowers the quality for that: if it does not hold, 60 even ones
      this.bad = this.late > 0.1 ? this.bad + dt : Math.max(0, this.bad - dt);
      if (this.bad > 1.2) { this.every = 2; this.wait = this.wait > 1e8 ? 1e9 : 40; this.clear(0.3); }
      return false;
    }
    const heavy = this.avg > 1 / 56 || this.late > 0.08;
    this.bad = heavy ? this.bad + dt : Math.max(0, this.bad - 2 * dt); this.calm = heavy || this.late > 0.03 ? 0 : this.calm + dt;
    if (this.bad > 0.7 && this.level < this.last) {
      if (this.since < 10) this.rest = Math.min(240, this.rest * 2); // the last step up was one too many: wait longer before the next
      this.level = Math.min(this.last, this.level + (this.avg > 1 / 45 ? 2 : 1)); this.clear(0.4); return true;
    }
    if (this.calm > this.rest && this.level > 0) { this.level--; this.since = 0; this.clear(0.4); return true; }
    return false;
  }
}
