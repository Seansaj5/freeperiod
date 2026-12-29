// How much room things take at the height of a person: the box round whatever of a model is between shin and head.
import { has, model } from './assets.js';

const LOW = 0.16, HIGH = 1.9, known = new Map();
/** Things nobody has to walk round, though they have some height. */
/** Districts that also borrow from another one's file. */
const ALSO = { shore: 'beach', a1a: 'beach', flcity: 'west' };
const SOFT = /^(grass|sea_oats|boardwalk|awning|flower)/;

/** Of a triangle soup: { x, z, hx, hz } (middle and half size, in the model's own frame), or null when nothing is in the way. */
export function slab(pos, index, stride = 3, low = LOW, high = HIGH) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const add = (x, z) => { if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; };
  for (let i = 0; i < index.length; i += 3) for (let j = 0; j < 3; j++) {
    const a = index[i + j] * stride, b = index[i + ((j + 1) % 3)] * stride, ya = pos[a + 1], yb = pos[b + 1]; if (ya >= low && ya <= high) add(pos[a], pos[a + 2]);
    for (const h of [low, high]) if ((ya - h) * (yb - h) < 0) { const t = (h - ya) / (yb - ya); add(pos[a] + (pos[b] - pos[a]) * t, pos[a + 2] + (pos[b + 2] - pos[a + 2]) * t); }
  }
  return x1 < x0 ? null : { x: (x0 + x1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2 };
}
/** name: a model, or file/model. home: the file of the district, for a bare name that is not in the shared ones (a heron is a bird in one and a saloon in another). */
export function footprint(name, home = '') {
  const cut = name.indexOf('/'), key = cut < 0 ? home + '/' + name : name; if (known.has(key)) return known.get(key); let file = cut < 0 ? '' : name.slice(0, cut); name = name.slice(cut + 1); if (SOFT.test(name)) { known.set(key, null); return null; }
  file ||= ['street', 'plants', home, ALSO[home]].find((f) => f && has(f, name)); if (!file || !has(file, name)) return { x: 0, z: 0, hx: 0.3, hz: 0.3 };
  let g = model(file, name, 1); if (g.index.count > 24000) g = model(file, name, 0); if (!g.boundingBox) g.computeBoundingBox();
  const tree = file === 'plants' && g.boundingBox.max.y > 3, f = slab(g.attributes.position.array, g.index.array, 3, tree ? 0.3 : LOW, tree ? 0.9 : HIGH); known.set(key, f); return f;
}
