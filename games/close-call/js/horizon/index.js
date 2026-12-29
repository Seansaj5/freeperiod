// Miami beyond the roadside: near.js stands the real thing around the car, far.js shows pictures of everything else up to the
// horizon. All of it arrives in the background; until then the haze closes in after a kilometre, as it does in fog and snow.
import { smooth } from '../util.js';
import { loadPictures, loadSurvey } from './data.js';
import { Far, REACH } from './far.js';
import { Near } from './near.js';
import { plan } from './plan.js';

const rest = () => new Promise((r) => setTimeout(r, 0));
/** Run a generator a few milliseconds at a time. */
async function slowly(steps, gone) { for (let t = performance.now(); ;) { const s = steps.next(); if (s.done) return s.value; if (gone()) return null; if (performance.now() - t > 6) { await rest(); t = performance.now(); } } }

export class Horizon {
  constructor(world) { this.w = world; this.open = 0; this.last = null; this.ready = this.load().catch((e) => { console.warn('The city ends in the haze.', e); return false; }); }
  async load() {
    const { w } = this, gone = () => this.disposed, survey = await loadSurvey(); if (gone()) return false;
    const city = await slowly(plan(survey.taken, survey.green), gone); if (!city) return false;
    this.near = new Near(w, city);
    const pics = await loadPictures(w.renderer, !w.hi); if (gone()) return false;
    const far = new Far(w, survey, pics); this.far = far; await slowly(far.build(city), gone); if (gone()) { far.dispose(); return false; }
    w.scene.add(far.group); return true;
  }
  /** Once a frame, with the camera that draws the picture. */
  follow(cam) {
    const now = performance.now(), dt = Math.min(0.1, (now - (this._t ?? now)) / 1000), p = cam.position, l = (this.last ||= p.clone().setX(1e9)), jump = Math.hypot(p.x - l.x, p.z - l.z) > 250; this._t = now; l.copy(p);
    this.near?.update(p, jump);
    if (!this.far?.ready) return;
    this.far.update(p, jump ? 9 : dt, this.near.ready ? this.near.covers : 0, this.w.chunks);
    if (this.open < 1) { this.open = Math.min(1, this.open + dt / 1.6); this.w.setFog(this.w.fogMult); } // the haze lifts
  }
  /** How far you can see when the weather lets you: `near` metres is what the roads alone need. */
  sight(near, mult) { return mult < 0.8 ? near : near + (REACH * mult * mult - near) * smooth(0, 1, this.open); }
  dispose() { this.disposed = true; this.near?.dispose(); this.far?.dispose(); }
}
