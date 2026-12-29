// The first time a material is drawn the browser has to translate its shaders and build the graphics chip's program for it. That takes
// anything from 5 to 200 milliseconds a piece, and used to happen in the middle of the first drive, with every new district. So everything
// a drive can show is drawn once beforehand: a little with each picture while the menu is up, the rest behind the loading bar.
import * as THREE from 'three';
import { CHUNK } from './city.js';

/** What decides which program an object needs, besides its material. */
const shape = (g) => {
  let k = g.index ? 'i' : '-';
  for (const n in g.attributes) { const a = g.attributes[n]; k += n + a.itemSize + (a.array ?? a.data.array).BYTES_PER_ELEMENT + (a.normalized ? 'n' : ''); }
  return k;
};
/** Is it left out on purpose, together with everything it belongs to? (Rain in dry weather, a cabin nobody sits in.) */
const away = (o) => { for (o = o.parent; o; o = o.parent) if (!o.visible) return true; return false; };

const CAM = new THREE.PerspectiveCamera();
const ready = (r, m) => { for (const q of Array.isArray(m) ? m : [m]) for (const p of r.properties.get(q).programs?.values() ?? []) if (!p.isReady()) return false; return true; };

export class Warm {
  /** target: what the picture is drawn into, or null for the canvas. */
  constructor(world, target) { this.w = world; this.target = target; this.kinds = new Map(); this.old = new WeakSet(); this.shown = []; this.chunk = null; this.size = 1; this.last = 0; this.idle = 0; this.done = false; this.all = false; this.take = this.take.bind(this); }
  /** How far it has come, 0 to 1. */
  get part() { return this.done ? 1 : this.rest ? 1 - this.rest.length / this.many : 0; }

  /** One stretch of road of every sort there is, in every district. */
  stretches() {
    const { w } = this, seen = new Set(), out = [];
    for (const c of w.plan()) {
      const road = w.city.roads[c.road], s = (c.i + 0.5) * CHUNK, k = [road.districtAt(s).kit, road.isDeck(s)].join();
      if (!seen.has(k)) { seen.add(k); out.push(c); }
    }
    return out;
  }

  /** Just before a picture is drawn: add a few things to it that have not been drawn yet. hurry: nobody is looking. all: every model has arrived. */
  before(hurry) {
    const { w } = this, now = performance.now(), took = now - this.last; this.last = now;
    if (this.of !== w.scenery) { this.of = w.scenery; this.rest = null; this.done = false; } // another map
    if (this.done || (!hurry && this.idle-- > 0)) return;
    // as many at a time as go without a noticeable stop
    this.size = took > (hurry ? 200 : 45) ? Math.max(1, this.size >> 1) : Math.min(hurry ? 24 : 4, this.size + 1);
    if (!hurry) this.idle = took > 45 ? 6 : 1;
    this.left = this.size; this.asks = hurry ? 40 : 3; this.more = false;
    w.scene.traverse(this.take);
    if (this.more || this.left < this.size) return;
    // everything that stands in the scene has been drawn: on to another stretch of road
    if (this.chunk) { w.freeChunk(this.chunk); this.chunk = null; }
    if (w.scenery.prepare()) return;
    if (!this.rest) { this.rest = this.stretches(); this.many = this.rest.length + 1; }
    let c; do c = this.rest.shift(); while (c && w.chunks.has(c.key));
    if (!c) this.done = this.all; // while models are still on their way there is more to come
    else if (w.slots.length > 4) this.chunk = w.makeChunk(c);
  }
  take(o) {
    if (!o.isMesh || o.isBatchedMesh || this.old.has(o)) return;
    const g = o.geometry.isInstancedBufferGeometry && o.geometry.instanceCount !== Infinity ? o.geometry : null; // strings of lights
    if ((!o.visible && !o.isInstancedMesh && !g) || away(o)) return;
    const { shown, kinds, w: { renderer: r, scene } } = this, m = o.material, d = o.userData, k = (m.uuid ?? o.id) + shape(o.geometry) + (o.instanceColor ? 'c' : o.isInstancedMesh ? 'I' : '') + (d.noShadow ? '' : 's');
    if (kinds.get(k) === 2) { this.old.add(o); return; }
    if (!kinds.has(k)) { // have it translated first: several at once, beside the game
      this.more = true; if (this.asks-- <= 0) return;
      const was = r.getRenderTarget(); r.setRenderTarget(this.target); r.compile(o, CAM, scene); r.setRenderTarget(was); kinds.set(k, 1);
      return;
    }
    if (this.left <= 0 || !ready(r, m)) { this.more = true; return; }
    this.left--; kinds.set(k, 2); this.old.add(o);
    shown.push(o, o.visible, o.frustumCulled, g ? g.instanceCount : o.count, d.parts);
    o.visible = true; o.frustumCulled = false; d.parts = undefined; if (o.isInstancedMesh && !o.count) o.count = 1; if (g && !g.instanceCount) { g.instanceCount = 1; const q = g.attributes.iRow; if (q) { q.array[0] = 65535; q.needsUpdate = true; } } // its places are all zero, and the crowd has no such person: nothing to see
  }
  /** And after it: everything as it was. */
  after() {
    const { shown } = this;
    for (let i = 0; i < shown.length; i += 5) { const o = shown[i]; o.visible = shown[i + 1]; o.frustumCulled = shown[i + 2]; if (o.isInstancedMesh) o.count = shown[i + 3]; else if (shown[i + 3] !== undefined) o.geometry.instanceCount = shown[i + 3]; o.userData.parts = shown[i + 4]; }
    shown.length = 0;
  }
}
