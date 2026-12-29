// A1A between Miami Beach and Fort Lauderdale: Bal Harbour, Sunny Isles and Hollywood Beach.
// Its models: art/city_a1a.py -> art/city-a1a.bin.gz. What stands where: fl-a1a-plan.js; what a plot looks like: fl-a1a-lots.js.
import * as THREE from 'three';
import { names } from '../assets.js';
import { CHUNK } from '../gfx.js';
import { Edge, Lot } from './fl-a1a-lot.js';
import { LOTS } from './fl-a1a-lots.js';
import { PLAN } from './fl-a1a-plan.js';
import { Points, Site } from './west-site.js';
import { Stock } from './west-stock.js';
import { dotMaterial } from './west.js';

const FILES = {
  get a1a() { return names('a1a'); },
  plants: ['royal', 'coconut', 'sabal', 'date_palm', 'oak', 'banyan', 'almond', 'poinciana', 'sea_grape', 'hedge', 'hedge_low', 'bush', 'bush_flower', 'hibiscus', 'banana', 'fern', 'agave', 'croton', 'reeds', 'mangrove', 'pine', 'flowerbed', 'planter', 'grass_tuft', 'philodendron', 'sea_oats'],
  street: ['person_g', 'person_h', 'person_i', ...'abcdefghi'].map((k) => (k.length > 1 ? k : 'parked_' + k)).concat(['bench', 'bin', 'hydrant', 'newsbox', 'mailbox', 'lamp_deco', 'bollard', 'bike', 'scooter', 'cafe_set', 'umbrella', 'dumpster', 'transformer']),
  beach: ['flats_a', 'flats_b', 'flats_c', 'block_a', 'block_b', 'shops_a', 'shops_b', 'shops_c', 'villa_a', 'villa_b', 'villa_c', 'tiki', 'drystack', 'yacht_a', 'yacht_b', 'sport', 'runabout', 'sail_a', 'sail_b', 'hobie', 'beach_set', 'lounger', 'towel', 'cabana', 'volley', 'boards', 'gym', 'shower', 'pooldeck_a', 'hoops', 'parasail'],
};
const KITES = [['a1an', 1660, 1, 170], ['a1an', 1705, 1, 150], ['a1an', 1760, 1, 175], ['a1an', 1815, 1, 145], ['a1as', 4650, -1, 120], ['a1as', 4700, -1, 150], ['a1as', 4745, -1, 110], ['a1as', 4790, -1, 140], ['a1an', 4440, 1, 78], ['a1an', 4660, 1, 74], ['a1an', 4760, 1, 66], ['a1an', 4180, 1, 70]];
const SAIL = [['parasail', 'a1an', 3500, 1, 330, 900], ['parasail', 'a1an', 2700, 1, 420, 800], ['yacht_a', 'a1as', 2700, 1, 210, 700], ['sport', 'a1as', 3300, 1, 240, 900], ['yacht_b', 'a1an', 900, -1, 190, 500], ['sail_a', 'a1as', 3900, 1, 215, 500]]; // model, along which road, from, side, out, how far up and down

const PAVED = new Set(['tower', 'condo', 'resort', 'park', 'court', 'motel', 'marina', 'green', 'homes', 'bayfront', 'quarter']); // plots with a pavement along the kerb

export class A1A {
  static kits = ['a1a'];
  static lazy = true; // built, and its models fetched, when you come within a few kilometres
  constructor(ctx) {
    this.x = ctx; this.uT = { value: 0 }; this.stock = new Stock(ctx, { files: FILES, wide: 9 });
    this.dotMat = ctx.mat(dotMaterial(this.uT, ctx.w.skyMat.uniforms.uNight, ctx.w.reach, ctx.hi)); this.lamps = new Points(ctx, this.dotMat);
    this.edges = new Map(); this.cells = new Map(); const { byId } = ctx.city;
    for (const id in PLAN) for (const name in PLAN[id]) {
      const side = name === 'right' ? 1 : -1, road = byId[id]; this.edges.set(id + side, new Edge(road, side));
      for (const c of PLAN[id][name]) { const k = id + Math.floor((c.a + c.b) / 2 / CHUNK); if (!this.cells.has(k)) this.cells.set(k, []); this.cells.get(k).push({ ...c, side }); }
    }
    this.kites = KITES.map(([id, s, side, out], i) => { const road = byId[id], p = road.toWorld(s, side * (road.wallAt(s, side) + out), {}); return { m: this.stock.mover(['kite_a', 'kite_b', 'kite_c'][i % 3]), x: p.x, z: p.z, i }; });
    this.boats = SAIL.map(([n, id, s, side, out, far], i) => ({ m: this.stock.mover(n), road: byId[id], s, side, out, far, i, slow: n === 'parasail' || n === 'sail_a' ? 6 : 10 }));
  }
  /** Where people walk (js/crowd.js): the Broadwalk, the pavement in front of the shops, and the one behind the green strip. */
  ways(c) {
    const { crowd } = this.x; if (!crowd) return;
    for (const side of [-1, 1]) {
      const row = (this.rows ||= {})[c.road.id + side] ||= Object.entries(PLAN[c.road.id] || {}).filter(([k]) => (k === 'right') === side > 0).flatMap(([, L]) => L).map((q) => [q.a, q.b, q.type === 'walk' ? 'walk' : q.type === 'block' ? ((q.o?.set ?? 8.6) > 15 ? 'far' : 'near') : q.type === 'street' ? 'street' : PAVED.has(q.type) ? 'far' : '']);
      const here = row.filter(([a, b]) => b > c.s0 && a < c.s1), is = (s, ...K) => here.some(([a, b, k]) => s >= a && s <= b && K.includes(k)), pass = here.filter((q) => q[2] === 'street').map(([a, b]) => [a, b]); if (!here.some((q) => q[2])) continue;
      if (here.some((q) => q[2] === 'walk')) crowd.walk(c, side, 2.9, 12.6, 0, { kind: 'prom', busy: 19, level: 3.225, key: 1, where: (s) => is(s, 'walk') });
      if (here.some((q) => q[2] === 'near')) crowd.walk(c, side, 4.3, 8.0, 0, { kerb: -1, busy: 9, level: 3.225, pass, key: 2, where: (s) => is(s, 'near', 'street') });
      if (here.some((q) => q[2] === 'far')) crowd.walk(c, side, 5.4, 7.75, 0, { kind: 'calm', kerb: -1, busy: 5, level: 3.225, pass, key: 3, where: (s) => is(s, 'far', 'street') });
    }
  }
  edge(road, side) { return this.edges.get(road.id + side); }

  fill(c) {
    const site = new Site(this, c); site.floor = -99;
    for (const cell of this.cells.get(c.road.id + c.i) || []) { const L = new Lot(this, site, cell.side, { a: cell.a, b: cell.b, ...cell.o }); L.kind = cell.sea ? 'sea' : 'bay'; LOTS[cell.type](L, cell.o); }
    this.ways(c); this.lamps.put(c.slot, site.dots);
    if (site.land.size) { const m = new THREE.Mesh(site.land.geometry(), this.x.skin); m.userData.noShadow = true; c.meshes.push(m); }
  }

  tick(time, cam) {
    this.stock.eye = cam; this.uT.value = time; this.dotMat.uniforms.uH.value = this.x.w.renderer.domElement.height * 0.5;
    for (const e of this.edges.values()) if (!e.idle(2)) break;
    const { x, z } = cam.position;
    for (const k of this.kites) {
      const near = (k.m.shown = Math.abs(k.x - x) + Math.abs(k.z - z) < 1300); if (!near) continue;
      const t = time * 0.35 + k.i * 2.1, s = 1.7 + (k.i % 4) * 0.35; _e.set(0.25 + 0.1 * Math.sin(t * 2.3), 1.2 + 0.4 * Math.sin(t * 0.7) + k.i, 0.35 * Math.sin(t * 1.7)); _q.setFromEuler(_e);
      k.m.matrix.compose(_v.set(k.x + Math.sin(t) * 7, 30 + (k.i % 5) * 6 + 5 * Math.sin(t * 1.4), k.z + Math.sin(t * 0.8 + 1) * 6), _q, _s.set(s, s, s));
    }
    for (const b of this.boats) {
      const u = (time * b.slow + b.i * 377) % (b.far * 2), back = u > b.far, s = b.s + (back ? b.far * 2 - u : u), p = b.road.toWorld(s, b.side * (b.road.wallAt(s, b.side) + b.out), _p); if (!(b.m.shown = Math.abs(p.x - x) + Math.abs(p.z - z) < 1700)) continue;
      _e.set(0, p.h + (back ? Math.PI : 0), 0.03 * Math.sin(time * 0.9 + b.i)); b.m.matrix.compose(_v.set(p.x, 0.1 * Math.sin(time * 1.1 + b.i), p.z), _q.setFromEuler(_e), _s.set(1, 1, 1));
    }
  }
}
const _e = new THREE.Euler(0, 0, 0, 'YXZ'), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _p = {};
