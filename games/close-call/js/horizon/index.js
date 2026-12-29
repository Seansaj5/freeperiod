// The city beyond the roadside: near.js stands the real thing around the car, far.js shows pictures of everything else up to the
// horizon. All of it arrives in the background; until then the haze closes in after a kilometre, as it does in fog and snow.
// It comes in two halves, Miami (plan.js) and Fort Lauderdale with all that lies between (north.js): first the one the car is in,
// and then, a few milliseconds a frame, the other.
import { smooth } from '../util.js';
import { loadPictures, loadSurvey } from './data.js';
import { Far, REACH } from './far.js';
import { Near } from './near.js';
import { NORTH, north } from './north.js';
import { plan } from './plan.js';

/** Run a generator a few milliseconds at a time: 6, then a short rest, or, while someone drives, driving() for each picture drawn. */
async function slowly(steps, gone, driving) { for (let t = performance.now(); ;) { const s = steps.next(); if (s.done) return s.value; if (gone()) return null; if (performance.now() - t > (driving ? driving() : 6)) { await new Promise((r) => (driving ? requestAnimationFrame(() => setTimeout(r, 0)) : setTimeout(r, 0))); t = performance.now(); } } }

export class Horizon {
  constructor(world) { this.w = world; this.open = 0; this.last = null; this.ready = this.load().catch((e) => { console.warn('The city ends in the haze.', e); return false; }); }
  async load() {
    const { w } = this, gone = () => this.disposed, survey = await loadSurvey(); if (gone()) return false;
    const miami = await slowly(plan(survey.taken, survey.green), gone); if (!miami) return false;
    const upper = () => north(survey.taken, survey.green, miami.used), near = (this.near = new Near(w)), there = (this.north = (this.last?.z ?? 0) > NORTH); // where the car starts
    const first = there ? await slowly(upper(), gone) : miami; if (!first) return false; await slowly(near.add(first), gone);
    const pics = await loadPictures(w.renderer, !w.hi); if (gone()) return false;
    const far = (this.far = new Far(w, survey, pics)); await slowly(far.build(first, there), gone); if (gone()) { far.dispose(); return false; }
    w.scene.add(far.group);
    const pace = () => ((this.last?.z ?? 0) > NORTH !== there ? 8 : Math.max(2, (this._dt || 0) * 120)); // more when the car has got there already, or when pictures are slow to come
    const second = there ? miami : await slowly(upper(), gone, pace); if (!second) return false; await slowly(near.add(second), gone, pace); await slowly(far.build(second, !there), gone, pace); this.whole = !gone();
    return this.whole;
  }
  /** Once a frame, with the camera that draws the picture. */
  follow(cam) {
    const now = performance.now(), dt = Math.min(0.1, (now - (this._t ?? now)) / 1000), p = cam.position, l = (this.last ||= p.clone().setX(1e9)), jump = Math.hypot(p.x - l.x, p.z - l.z) > 250; this._t = now; this._dt = dt; l.copy(p);
    this.near?.update(p, jump);
    if (!this.far?.ready) return;
    this.far.update(p, jump ? 9 : dt, this.near.ready ? this.near.covers : 0, this.w.chunks);
    if (this.whole) this.shut = false; else if ((jump || this.open === 0) && p.z > NORTH !== this.north && !this.shut) { this.shut = true; this.open = 0; this.w.setFog(this.w.fogMult); } // set down in the half that is not there yet: haze until it is
    if (this.open < 1 && !this.shut) { this.open = Math.min(1, this.open + dt / 1.6); this.w.setFog(this.w.fogMult); } // the haze lifts
  }
  /** How far you can see when the weather lets you: `near` metres is what the roads alone need. */
  sight(near, mult) { return mult < 0.8 ? near : near + (REACH * mult * mult - near) * smooth(0, 1, this.open); }
  dispose() { this.disposed = true; this.near?.dispose(); this.far?.dispose(); }
}
