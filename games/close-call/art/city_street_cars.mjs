// Writes the traffic's car shapes (js/models.js) to a file that city_street.py turns into parked cars.
//   node art/city_street_cars.mjs OUT.json
import { registerHooks } from 'node:module';
import { writeFileSync } from 'node:fs';
const lib = new URL('../../../lib/', import.meta.url);
const nobody = 'data:text/javascript,export const occupant = () => {}, person = occupant;'; // the drivers have got out
registerHooks({ resolve: (spec, ctx, next) => (spec === './occupants.js' ? { url: nobody, shortCircuit: true } : spec === 'three' ? { url: new URL('three.module.min.js', lib).href, shortCircuit: true } : spec.startsWith('three/addons/') ? { url: new URL('addons/' + spec.slice(13), lib).href, shortCircuit: true } : next(spec, ctx)) });
const { trafficGeometry, midGeometry, distantGeometry } = await import('../js/models.js');

const CARS = { a: ['sedan', 0], b: ['sport', 1], c: ['sedan', 2], d: ['hatch', 0], e: ['suv', 0], f: ['sport', 2], g: ['pickup', 1], h: ['hatch', 1], i: ['suv', 1] };
const SLOT = ['paint', 'glass', 'trim', 'metal'], r = (a, k) => Array.from(a, (v) => Math.round(v * k) / k);
const mesh = (g, slot, scale) => { if (!g) return null; if (scale) g.scale(...scale); const { position: p, normal: n, color: c } = g.attributes; return { slot, w: c.itemSize, p: r(p.array, 1e4), n: r(n.array, 1e3), c: r(c.array, 1e3), i: Array.from(g.index ? g.index.array : { length: p.count }, (v, i) => (g.index ? v : i)) }; };
const out = {};
for (const [id, [kind, v]] of Object.entries(CARS)) {
  const near = trafficGeometry(kind, false, v), mid = midGeometry(kind, v), far = distantGeometry(kind, v), k = [near.hw, mid.height, near.hl];
  out[id] = { hw: near.hw, hl: near.hl, near: [...near.parts.map((g, i) => mesh(g, SLOT[i])), mesh(near.head, 'head'), mesh(near.tail, 'tail')].filter(Boolean), mid: [mesh(mid.body, 'mixed'), mesh(mid.lights, 'lights')], far: [mesh(far.body, 'mixed', k), mesh(far.lights, 'lights', k)] };
}
writeFileSync(process.argv[2], JSON.stringify(out));
