// Miami Beach: Ocean Drive (hotels, the park and the sand), South Pointe (park, pier and condo towers), Sunset Harbour (the marina) and
// Collins Avenue (the resorts). The front row is laid out along the road; everything behind it stands on the island's own street
// grid in world space, so blocks line up from every side and never overlap. All of it is planned once, then built chunk by chunk.
// What stands there are models (art/city_beach.py and the shared street and plants files). Paving and lawns are laid here; the sand
// and the sea are the world's own.
import * as THREE from 'three';
import { GLOW, Lay, PLAIN, Town, beachSkin, lit } from './beach-build.js';
import { HOTELS, HULLS, OCHRES, PARASOLS, SHIRTS, SIZES, TINTS, WHITES, row } from './beach-hotels.js';
import { Stage } from './beach-props.js';
import { Sea } from './beach-sea.js';
import { S as KIND } from '../surface.js';
import { Chunk } from '../chunk.js';
import { coastAt } from '../land.js';
import { rng } from '../util.js';

const { ASPHALT, BARK, CONCRETE, DECK, GRASS, METAL, PAINT, RUBBER, SAND, STONE } = KIND;
const LAWN = 0x5c7340, TAR = 0x6b6863, WALK = 0xc9beb0, TERRAZZO = 0xdcb9a8, PROM = 0xdfc3ae, CORAL = 0xe0cfae, KERB = 0xc6c0b4, LINE = 0xf2efe6, WOOD = 0xb08a62, DRIVE = 0xc9a792, TRACK = 0xc9b797;
const FRONT = { ocean: 11.4, belle: 16, marina: 9, resort: 42 }; // front wall of the first row, metres beyond the kerb
const DEEP = { ocean: 33, belle: 52, marina: 30, resort: 66 }; // where the first row ends and the street grid begins
const TREES = ['almond', 'oak', 'poinciana', 'almond'];
const any = (list, r) => list[(r() * list.length) | 0];

export class Beach {
  static kits = ['ocean', 'belle', 'marina', 'resort'];

  constructor(ctx) {
    this.x = ctx; this.low = !ctx.hi; this.skin = beachSkin(ctx);
    this.rich = ctx.graphics.sceneryScale > 1.2; this.town = new Town(ctx, SIZES); this.stage = new Stage(this.town, this.low);
    this.sea = new Sea(ctx, this.skin);
    this.plan(ctx.city.byId.beach);
  }

  // ---------------------------------------------------------------- the site plan

  plan(road) {
    const { city } = road, r = rng(2031), B = [], O = [];
    this.road = road; this.sites = Array.from({ length: Math.ceil(road.len / 160) }, () => []);
    for (let s = 0; s < road.len; s += 8) B.push(road.xs[s], road.zs[s], s);
    for (const q of city.roads) if (q !== road) for (let s = 0; s < q.len; s += 8) if (q.xs[s] < -2600 && q.xs[s] > -3900 && q.zs[s] > -2000 && q.zs[s] < 2100) O.push(q.xs[s], q.zs[s], q.Y[s]);
    // streets run east-west every 112 m; the front row leaves a gap for each
    const cross = []; this.cross = cross;
    for (let k = 0, z = -1428; z < 1700; k++, z += 112) for (let i = 0; i < B.length; i += 3) { const j = (i + 3) % B.length; if ((B[i + 1] - z) * (B[j + 1] - z) <= 0 && Math.abs(Math.cos(road.H[B[i + 2]])) > 0.75) cross.push(B[i + 2] + (8 * (z - B[i + 1])) / (B[j + 1] - B[i + 1] || 1)); }
    for (const [a, b] of [[2130, 2790], [5790, 6530]]) for (let s = a; s < b; s += 104) cross.push(s); // round the two ends
    cross.sort((a, b) => a - b);
    for (let i = cross.length - 1; i > 0; i--) if (cross[i] - cross[i - 1] < 40) cross.splice(i, 1);
    for (let i = 0; i < cross.length; i++) { const a = cross[i] + 6.5, b = (i + 1 < cross.length ? cross[i + 1] : cross[0] + road.len) - 6.5; this.block(a, b, r); }
    this.grid(B, O, r);
  }
  site(s, o) { const x = this.road.station(s); this.sites[Math.min(this.sites.length - 1, Math.floor(x / 160))].push({ s: x, ...o }); }


  /** Fill the front of one block, from station a to b, with neighbours that never match. */
  block(a, b, r) {
    const kit = this.road.districtAt((a + b) / 2).kit, len = b - a, id = Math.round(a);
    if (kit === 'resort') { this.resorts = ((this.resorts ?? 0) + 1) % 4; this.site((a + b) / 2, { type: 'resort', name: 'resort_' + 'abcd'[this.resorts], w: Math.min(88, len - 6), kx: Math.min(1.05, (len - 6) / 87), seed: id }); return; }
    if (kit === 'ocean') {
      let last = -1;
      for (const q of row(len, r, (this.recent ||= []))) {
        const old = HOTELS[q.name].old, list = old ? OCHRES : TINTS; let t = (r() * list.length) | 0; if (!old) { if (t === last) t = (t + 3) % list.length; last = t; }
        this.site(a + q.at, { type: 'hotel', name: q.name, w: q.w, kx: q.kx, tint: list[t], seed: id + Math.round(q.at) * 7 });
      }
      return;
    }
    if (kit === 'belle') { const n = len > 88 ? 2 : 1, w = len / n; for (let i = 0; i < n; i++) { this.towers = ((this.towers ?? 0) + 1 + ((r() * 2) | 0)) % 4; this.site(a + (i + 0.5) * w, { type: 'condo', name: 'condo_' + 'abcd'[this.towers], w: 36, kx: Math.min(1.05, (w - 4) / 37), tint: any(WHITES, r), seed: id + i }); } return; }
    const n = Math.max(1, Math.round(len / 26)), w = len / n, list = ['shops_a', 'villa_a', 'shops_b', 'villa_b', 'shops_c', 'villa_c'];
    for (let i = 0; i < n; i++) { this.turn = ((this.turn ?? 0) + 1 + ((r() * 2) | 0)) % 6; const name = list[this.turn]; this.site(a + (i + 0.5) * w, { type: 'shop', name, w: SIZES[name][0] + 1, tint: any(TINTS, r), seed: id + i * 7 }); }
  }

  /** The island's inner blocks: lots of 46 by 48 m on a street grid that follows both shores. */
  grid(B, O, r) {
    const { road } = this, near = (A, st, x, z) => { let b = 1e12, at = 0; for (let i = 0; i < A.length; i += st) { const q = (A[i] - x) ** 2 + (A[i + 1] - z) ** 2; if (q < b) { b = q; at = i; } } return [Math.sqrt(b), at]; };
    const side = (z, east) => { let b = 1e9, x = 0; for (let i = 0; i < B.length; i += 3) { const c = Math.cos(road.H[B[i + 2]]); if (east ? c < -0.5 : c > 0.5) { const q = Math.abs(B[i + 1] - z); if (q < b) { b = q; x = B[i]; } } } return x; };
    let n = 0; const taken = new Set(), cell = (x, z) => Math.round(x / 13) * 1000 + Math.round(z / 13), claim = (x, z, w, d) => { for (let a = -w; a <= w; a += 6) for (let b = -d; b <= d; b += 6) taken.add(cell(x + a, z + b)); };
    const special = { 20: 'church', 47: 'water', 71: 'cinema', 96: 'church', 118: 'water', 150: 'cinema', 171: 'park', 205: 'water', 236: 'cinema', 262: 'church', 300: 'mast', 330: 'park' };
    for (let k = -1; k < 28; k++) for (const half of [0, 1]) {
      const z = -1428 + k * 112 + 7 + 24.5 + half * 49, e = side(Math.max(-1330, Math.min(1560, z)), true), w = side(Math.max(-1330, Math.min(1560, z)), false), T = w - e, inset = 5 + 33 + 12 + 23, m = Math.round((T - inset * 2) / 62), pitch = (T - inset * 2) / m;
      for (let i = 0; i <= m; i++) {
        const x = e + inset + i * pitch, [d, at] = near(B, 3, x, z), s = B[at + 2], kit = road.districtAt(s).kit, other = near(O, 3, x, z)[0];
        if (d < 5 + DEEP[kit] + 25) continue;
        // what stands beside a link is the link's own scenery (chunk.free keeps it on its half of the ground, some 50 m deep)
        const mine = d < other - 6, big = other > 74 || (mine && other > 46);
        if (!big && !(mine && other > 24) && other < 58) continue;
        const h = Math.atan2(road.xs[s] - x, road.zs[s] - z), face = Math.round(h / (Math.PI / 2)) * (Math.PI / 2); n++;
        const turned = Math.abs(Math.sin(face)) > 0.5, w2 = big ? (turned ? pitch / 2 : 31) : 13, d2 = big ? (turned ? 31 : pitch / 2) : 13; claim(x, z, w2, d2);
        this.site(s, { type: 'lot', x, z, face, d, big, pitch, kind: special[n] || null, seed: 5000 + n * 13, gap: other });
      }
    }
    // what is left between the front row, the lots and the ramps becomes gardens
    let x0 = 1e9, x1 = -1e9; for (let i = 0; i < B.length; i += 3) { x0 = Math.min(x0, B[i]); x1 = Math.max(x1, B[i]); }
    for (let z = -1430; z < 1780; z += 13) { const e = side(z, true), w = side(z, false); for (let x = Math.max(x0, e + 30); x < Math.min(x1, w - 30); x += 13) {
      if (taken.has(cell(x, z))) continue;
      const [d, at] = near(B, 3, x, z), s = B[at + 2]; if (d < 5 + DEEP[road.districtAt(s).kit] + 8 || (x - road.xs[s]) * -Math.cos(road.H[s]) + (z - road.zs[s]) * Math.sin(road.H[s]) < 0) continue;
      const [other, o] = near(O, 3, x, z), high = O[o + 2] > 7.5, t = r(), k = r(); if (other < 16 && !high) continue; // the ground right beside a link at street level is the link's
      this.site(s, { type: 'green', x: Math.round(x / 13) * 13, z: Math.round(z / 13) * 13, wild: d > other - 6 && other < 45, t: other < 17 ? 1 : d > other - 6 && other < 58 ? t * 1.8 : t, k });
    } }
  }

  // ---------------------------------------------------------------- building a chunk

  fill(c) {
    if (c.road.id !== 'beach') return;
    this.c = c; this.lay = new Lay(c); this.town.begin(c); this.coast = this.coastline(c);
    const kit = c.zone.kit, ocean = this.coast[this.coast.length >> 1] > 84;
    this.right(c, kit); if (ocean) this.sands(c); else this.bay(c, kit);
    this.ways(c, kit, ocean); this.landmarks(c);
    for (const lots of [false, true]) for (const q of this.sites[c.i]) if ((q.type === 'lot' || q.type === 'green') === lots) this.build(c, q); // the front row has first call on the shared palms
    if (this.lay.size) c.meshes.push(new THREE.Mesh(this.lay.geometry(), this.skin));
    this.town.finish(c);
  }

  /** Where people walk (js/crowd.js). */
  ways(c, kit, ocean) {
    const { crowd } = this.x, front = kit === 'ocean', wave = (s) => 19.4 + 1.7 * Math.sin(s * 0.045) + 0.6 * Math.sin(s * 0.13), pass = this.cross.filter((q) => q > c.s0 - 6 && q < c.s1 + 6).map((q) => [q - 5.5, q + 5.5]); if (!crowd) return;
    if (kit !== 'resort') crowd.walk(c, 1, 3.55, 7.05, 0.18, { kerb: -1, busy: front ? 20 : 7, pass });
    if (ocean) { crowd.walk(c, -1, (s) => wave(s) - 2.3, (s) => wave(s) + 2.2, 0.14, { kind: 'prom', busy: 16, key: 1 }); crowd.walk(c, -1, (s) => this.shoreAt(s) - 9, (s) => this.shoreAt(s) - 5, 0.02, { kind: 'sand', busy: 5, key: 2 }); } else crowd.walk(c, -1, (s) => this.shoreAt(s) - 6.4, (s) => this.shoreAt(s) - 1.7, 0.14, { kind: 'prom', busy: 9, level: 3.12, pier: true, key: 3 });
  }
  /** Metres beyond the kerb to the water on the left, every 8 m. */
  coastline(c) {
    const out = [], p = {}, { road } = c;
    for (let s = c.s0; s <= c.s1 + 1; s += 8) { let a = 34, da = 1; for (let o = 38; o < 140; o += 6) { road.toWorld(s, -(road.wallAt(s, -1) + o), p); const d = coastAt(p.x, p.z); if (d <= 0) { a += ((o - a) * da) / (da - d); break; } a = o; da = d; } out.push(a); }
    return out;
  }
  shoreAt(s) { const { c, coast } = this, u = Math.max(0, Math.min(coast.length - 1.001, (s - c.s0) / 8)), i = Math.floor(u); return coast[i] + (coast[i + 1] - coast[i]) * (u - i); }

  /** Does a building w wide and d deep fit, its middle `out` metres beyond the kerb? */
  fits(s, side, out, w, d) { const r = d / 2, n = Math.max(1, Math.ceil(w / d)); for (let i = 0; i < n; i++) if (!this.c.free(s + ((i + 0.5) / n - 0.5) * (w - Math.min(w, d)), side, out, r)) return false; return true; }
  /** Set the stage at a spot beside the road, facing it. */
  stand(s, side, out, turn = 0, y = 0) { const p = this.c.spot(s, side, out); return this.stage.at(p.x, p.y + y, p.z, p.h + (side * Math.PI) / 2 + turn); }
  /**
   * The skyline: tall buildings are seen from much farther away than the streets around them are built. Every frame one stretch is
   * walked through without building it, only to learn which tall ones stand there; then Town keeps them all at their simplest.
   */
  survey() {
    const { town } = this, all = (this.tall ||= []), i = all.length; if (i >= this.sites.length || !town.ready) return;
    const c = (this.c = new Chunk(this.road, i, -1)); this.lay = new Lay(c); town.begin(c); this.dry = true;
    this.landmarks(c); for (const q of this.sites[i]) if (q.type !== 'green') this.build(c, q);
    this.dry = false; all.push(town.now.q[0].filter((q) => (q.name === 'lighthouse' ? 32 : SIZES[q.name]?.[2] || 0) >= (this.low ? 40 : 18)));
    if (all.length === this.sites.length) town.skyline(all);
  }
  /** A palm of the shared kind, unless it would grow through a flyover. */
  palm(x, z, k = 1, y = 0) { if (this.dry) return; const t = this.stage, X = t.X(x, z), Z = t.Z(x, z); if (this.x.city.clear(X, Z, 3.4 * k, { skip: this.c.road })) this.x.palms.add(this.c.slot, X, t.f.y + y, Z, t.f.h + X, k); }
  tree(x, z, k = 1, name = 'almond', o) { if (this.dry) return; const t = this.stage; if (this.x.city.clear(t.X(x, z), t.Z(x, z), 4 * k, { skip: this.c.road })) t.plant(name, x, 0, z, x + z, { k, ...o }); }
  /** A bed of flowers, 2 m along x. */
  bed(x, z, color, y = 0.05, turn = 0) { if (this.dry) return; const t = this.stage; this.x.beds.add(this.c.slot, t.X(x, z), t.f.y + y, t.Z(x, z), t.f.h + turn, 1, 1, 1, 0, color); }
  bench(x, z, turn = 0, y = 0.1) { const t = this.stage; this.x.seats.add(this.c.slot, t.X(x, z), t.f.y + y, t.Z(x, z), t.f.h + turn); }

  // ---- the right: parked cars, pavement, then the front row

  right(c, kit) {
    const { stage: t, lay, x } = this, { road } = c, r = c.rnd, deep = DEEP[kit], open = (s) => c.free(s, 1, 6, 5, 4), ocean = kit === 'ocean';
    for (let s = c.s0; s < c.s1; s += 16) { // ground, laid only where no other road needs it
      const s1 = Math.min(c.s1, s + 16), mid = (s + s1) / 2, o = { s0: s, s1, step: 8 };
      if (!open(mid)) {
        for (const [a, b] of [[2.6, 11], [11, 22], [22, 34]]) {
          const q = c.spot(mid, 1, (a + b) / 2); if (!x.city.clear(q.x, q.z, 5.5, { skip: road, high: 9 })) break;
          lay.strip(1, a, b, LAWN, GRASS, { ...o, lift: 0.07 }); if (b < 12) continue;
          this.stand(mid, 1, (a + b) / 2); t.plant('bush_flower', 0, 0, 0, s, { tint: (s / 16) % 2 ? 0xe5538a : 0xf0a43a, lv: 0 }); t.plant('croton', 2.6, 0, 1, s, { lv: 0 }); t.plant('bush', -2.4, 0, 0.5, s, { lv: 0 });
        }
        continue;
      }
      const far = c.free(mid, 1, deep - 9, 9) ? deep : c.free(mid, 1, 17, 8) ? 25 : 11;
      if (kit === 'resort') { lay.strip(1, 2.6, Math.min(far, 24), LAWN, GRASS, o); if (far > 24) lay.strip(1, 24, far, WALK, CONCRETE, o); continue; }
      lay.strip(1, 0.34, 3.3, TAR, ASPHALT, { ...o, lift: 0.05 }); lay.curb(1, 3.38, 0.16, 0.2, KERB, CONCRETE, { ...o, y: 0.03 });
      lay.strip(1, 3.46, 7.1, ocean ? TERRAZZO : WALK, ocean ? STONE : CONCRETE, { ...o, lift: 0.18, glow: ocean ? [GLOW.pink, 0.16, 0.42] : null });
      lay.strip(1, 7.1, far, ocean ? 0xc9b6a6 : 0xbfb6aa, CONCRETE, { ...o, lift: 0.13, glow: ocean ? [GLOW.warm, 0.6, 0.3] : null });
    }
    for (const x0 of this.cross) if (x0 >= c.s0 && x0 < c.s1 && open(x0)) this.side(c, x0, kit);
    if (kit === 'resort') return;
    for (let s = c.s0 + 3.5; s < c.s1 - 2; s += 6.6) { // the parking lane
      if (this.nearCross(s, 9.5) || !open(s) || road.openAt(s)) continue;
      const at = this.stand(s + 3.3, 1, 1.9); lay.box(at, 0, 0.055, 0, 0.1, 0.012, 2.1, LINE, PAINT); if (r() < 0.8 && !this.low) t.street('meter', 0, 0.18, -1.8, Math.PI, { near: 14, far: -1 });
      this.stand(s, 1, 2.0); if (r() < (ocean ? 0.78 : 0.55) * (this.low ? 0.5 : 1)) t.car(0, 0.055, (r() - 0.5) * 0.2, -Math.PI / 2, r);
    }
    for (let s = c.s0 + 6, i = 0; s < c.s1; s += 13, i++) { // palms, things and people on the pavement
      if (this.nearCross(s, 7) || !open(s)) continue;
      const at = this.stand(s, 1, 4.3), k = (c.i * 5 + i) % 6; this.palm(0, 0, 0.86 + r() * 0.2, 0.12);
      if (ocean && k % 3 === 1) this.x.fairy.trunk(c.slot, this.x.palms.last);
      lay.box(at, 0, 0.12, 0, 1.5, 0.12, 1.5, 0x8d7c6a, CONCRETE); lay.box(at, 0, 0.2, 0, 1.24, 0.06, 1.24, 0x4a3a2c, BARK); t.plant('philodendron', 0.3, 0.2, 0.2, i, { k: 0.5, near: 18, lv: 0 });
      if (k === 0) t.street('bin', 2.6, 0.18, 0.4, 0); else if (k === 1) t.street('bike_rack', 3.4, 0.18, 0.3, 0); else if (k === 2) t.street('newsbox', 2.4, 0.18, 0.4, Math.PI);
      else if (k === 3) for (const u of [2.8, 3.7]) t.street('scooter', u, 0.18, 0.3, 1.2, { tint: any(SHIRTS, r) }); else if (k === 4) this.bench(3, 0.3, Math.PI, 0.18); else t.street('hydrant', 2.4, 0.18, 0.6, 0);
      if (ocean && i % 2) t.street('lamp_deco', -4.6, 0.18, 0.5, 0, { near: 20 });
      for (let j = 0; j < 3; j++) if (r() < 0.62) t.person('walk', (r() - 0.5) * 11, 0.18, -0.7 - r() * 1.1, r() < 0.5 ? Math.PI / 2 : -Math.PI / 2, r);
      if (r() < 0.4) { const u = 4 + r() * 2; t.person('stand', u, 0.18, -1.3, 1.3, r); t.person('stand', u + 0.95, 0.18, -1.2, -1.5, r); }
    }
  }
  nearCross(s, r) { for (const q of this.cross) if (Math.abs(q - s) < r) return true; return false; }
  /** A side street running inland between two blocks. */
  side(c, s, kit) {
    const { stage: t, lay } = this, r = c.rnd, deep = DEEP[kit] + 6; let far = 0; for (const o of [8, 16, 24, 34, 44, 54, 64]) if (o < deep && c.free(s, 1, o, 6)) far = o + 6; else if (o < deep) break;
    if (far < 10) return;
    const at = this.stand(s, 1, 0); lay.flat(at, [[-4.6, -0.4], [4.6, -0.4], [4.6, -far], [-4.6, -far]], 0.205, TAR, ASPHALT);
    for (let i = 0; i < 6; i++) lay.flat(at, [[-3.9 + i * 1.45, -1.9], [-3.2 + i * 1.45, -1.9], [-3.2 + i * 1.45, -4.6], [-3.9 + i * 1.45, -4.6]], 0.225, LINE, PAINT);
    for (let z = 8; z < far; z += 5) lay.flat(at, [[-0.07, -z], [0.07, -z], [0.07, -z - 2], [-0.07, -z - 2]], 0.225, 0xe8b93a, PAINT);
    for (const k of [-1, 1]) { this.palm(k * 5.6, -9, 0.85, 0.12); if (far > 28) this.palm(k * 5.6, -26, 0.9, 0.12); if (r() < 0.8) t.car(k * 3.5, 0.21, -14 - r() * 6, k > 0 ? 0 : Math.PI, r); if (r() < 0.7) t.person('walk', k * 5.4, 0.18, -4 - r() * 14, r() < 0.5 ? 0 : Math.PI, r); }
    t.street('mailbox', -5.6, 0.18, -4.8, 0); lay.box(at, 5.4, 0.1, -3.2, 0.09, 3, 0.09, 0x9aa0a4, METAL); lay.box(at, 5.4, 2.72, -3.2, 1.5, 0.34, 0.04, 0x1f6b52, PAINT);
  }

  build(c, q) {
    const { stage: t, lay } = this, r = rng(q.seed);
    if (q.type === 'lot') return this.lot(c, q, r);
    if (q.type === 'green') return this.green(q);
    const kit = c.road.districtAt(q.s).kit, front = FRONT[kit], d = (SIZES[q.name] || [0, 20])[1];
    if (q.type === 'resort') return this.resort(c, q, r);
    if (q.type === 'hotel') {
      if (!this.fits(q.s, 1, front + d / 2 - 1, q.w - 2, d - 2)) return this.pocket(c, q, r);
      this.stand(q.s, 1, front, 0, 0.1); t.put(q.name, 0, 0, 0, 0, { kx: q.kx, tint: q.tint }); this.porch(HOTELS[q.name], q, r);
    } else if (q.type === 'condo') {
      if (!this.fits(q.s, 1, front + 12, q.w + 2, 24)) return this.pocket(c, q, r);
      const at = this.stand(q.s, 1, front, 0, 0.1); t.put(q.name, 0, 0, 0, 0, { kx: q.kx, tint: q.tint, lv: this.low ? 0 : 1 });
      lay.flat(at, [[-9, 9.2], [9, 9.2], [9, 1], [-9, 1]], 0.06, DRIVE, STONE, { glow: lit(GLOW.warm, 0.5) });
      for (const k of [-1, 1]) { const hue = k > 0 ? 0xf2a0c0 : 0xf6d060; for (let i = 0; i < 3; i++) this.palm(k * (11 + i * 4.6), 7.2, 1); t.hedge(k * 10, 8.6, k * 19.5, 8.6); t.hedge(k * 10, 3.4, k * 17, 3.4, 'hedge_low'); this.bed(k * 12, 5.4, hue); this.bed(k * 15, 5.4, hue); }
      t.car(-3, 0.07, 6.6, Math.PI / 2, r); if (r() < 0.6) t.car(3.4, 0.07, 6.7, Math.PI / 2, r); t.person('stand', 5.5, 0.1, 4, 0.4, r); t.person('walk', -7, 0.1, 4.5, 1.4, r);
    } else {
      const villa = q.name.startsWith('villa'), z = villa ? 6 : 0; if (!this.fits(q.s, 1, front + z + d / 2, q.w - 1, d)) return this.pocket(c, q, r);
      const at = this.stand(q.s, 1, front + z, 0, 0.1); t.put(q.name, 0, 0, 0, 0, { tint: q.tint });
      if (villa) {
        lay.flat(at, [[-12, 6.6], [12, 6.6], [12, 0], [-12, 0]], 0.05, LAWN, GRASS); for (const [a, b] of [[4.6, 9], [-1.2, 1.2]]) lay.flat(at, [[a, 6.8], [b, 6.8], [b, 0], [a, 0]], 0.08, DRIVE, STONE);
        t.hedge(-12, 7, -1.8, 7); t.hedge(1.8, 7, 4, 7); t.hedge(-12, 6, -12, -9); this.palm(-9.6, 4, 0.9); this.tree(-5, 3.6, 0.62, r() < 0.5 ? 'poinciana' : 'almond'); t.plant('hibiscus', 2.8, 0.05, 1.4, 1); t.plant('bush_flower', -3, 0.05, 1.2, 1, { tint: 0xf2a23a }); t.plant('bougainvillea', -8.6, 0.05, 0.05, 0, { tint: 0xd8418a, k: 0.9 });
        if (r() < 0.7) t.car(6.8, 0.09, 3.4, r() < 0.5 ? 0 : Math.PI, r);
      } else {
        const tint = any(PARASOLS, r); for (const u of [-7, -3, 3, 7]) if (r() < 0.6) { t.street('cafe_set', u, 0.06, 1.5, r() * 6, { tint }); t.street('umbrella', u, 0.06, 1.5, 0, { tint }); if (r() < 0.6) t.person('sit', u + 0.62, 0.06, 1.5, -Math.PI / 2, r); }
        t.plant('planter', -9.6, 0.06, 0.9, 0); t.plant('planter', 9.4, 0.06, 0.9, 2); t.person('stand', 0.6, 0.06, 1.1, Math.PI, r); t.person('walk', -5, 0.06, 2.6, 1.57, r);
      }
    }
  }
  /** Tables, guests and flowers in front of a hotel, on the porch and out on the pavement. */
  porch(H, q, r) {
    const { stage: t } = this, tint = any(PARASOLS, r), flower = tint === 0xf4efe4 ? 0xe5538a : tint, { seats } = H, out = seats && r() < 0.62;
    if (seats) {
      const [a, b, ...rows] = seats;
      for (const z of rows) for (let x = a * q.kx + 1; x < b * q.kx - 0.8; x += 2.55) {
        if (Math.abs(x - H.gx) < 2.3 || r() < (this.low ? 0.5 : 0.12)) continue;
        t.street('cafe_set', x, 0.46, z, r() < 0.5 ? 0 : Math.PI, { tint, near: 14, far: -1, lv: z < 2 && !this.rich ? 0 : 1 }); for (const k of [-1, 1]) if (r() < 0.36) t.person('sit', x + k * 0.64, 0.46, z, (-k * Math.PI) / 2, r, { near: 11, lv: z < 2 && !this.rich ? 0 : 1 });
      }
      t.person('stand', H.gx + 1.9, 0.46, 2.6, 0.5, r);
    }
    if (out) for (let x = -q.w / 2 + 2.4; x < q.w / 2 - 1.6; x += 3.7) {
      if (Math.abs(x - H.gx) < 2.7 || r() < 0.14) continue;
      t.street('umbrella', x, 0.08, 5.7, 0, { tint, near: 24 }); t.street('cafe_set', x, 0.08, 5.7, r() * 0.6, { tint, near: 16, far: -1 }); for (const k of [-1, 1]) if (r() < 0.4) t.person('sit', x + k * 0.64, 0.08, 5.7, (-k * Math.PI) / 2, r);
    } else for (let x = -q.w / 2 + 1.8; x < q.w / 2 - 1.4; x += 2.3) {
      if (Math.abs(x - H.gx) < 2.6) continue;
      if (r() < 0.5) this.bed(x, 4.95, flower, 0.05); else t.plant(any(['croton', 'bush_flower', 'hibiscus', 'agave'], r), x, 0.05, 4.95, x, { k: 0.62, tint: flower, near: 20, lv: 0 });
    }
    for (const k of [-1, 1]) t.plant('planter', H.gx + k * 2.15, 0.08, 4.95, k, { k: 0.8, near: 22 });
    if (out && !this.dry && r() < 0.7) this.x.fairy.terrace(this.c.slot, t.f, q.name, q.w, 0.1);
  }
  /** Where a building won't fit beside a ramp: palms and flowers. */
  pocket(c, q, r) {
    for (let i = -1; i <= 1; i++) for (const out of [6, 13]) {
      const s = q.s + i * q.w * 0.33; if (!c.free(s, 1, out, 3, 4)) continue;
      this.stand(s, 1, out); this.palm(0, 0, 0.85 + r() * 0.35, 0.05); this.bed(-1.6, 0.6, any(PARASOLS, r)); this.stage.plant(any(['bush_flower', 'croton', 'hibiscus'], r), 1.4, 0, 0.6, i, { tint: 0xe5538a, lv: 0 });
    }
  }

  // ---- the blocks behind

  /** A piece of garden, 13 m square, between the blocks. */
  green(q) {
    const { stage: t, lay } = this, at = t.at(q.x, 3.05, q.z, 0), o = { lv: 0, near: 0 }; lay.flat(at, [[-6.5, 6.5], [6.5, 6.5], [6.5, -6.5], [-6.5, -6.5]], 0.1, q.wild ? 0x6f7c48 : LAWN, GRASS);
    if (q.t < 0.3) this.tree(q.k * 6 - 3, q.t * 12 - 2, 0.8 + q.k * 0.4, TREES[(q.k * 4) | 0], o); else if (q.t < 0.62) this.palm(q.k * 8 - 4, q.t * 8 - 4, 0.85 + q.k * 0.4);
    else if (q.t < 0.76) for (let i = 0; i < 3; i++) t.plant(i % 2 ? 'bush_flower' : 'bush', i * 2.2 - 2, 0.1, q.k * 6 - 3, i, { tint: 0xe5538a, k: 1.2, ...o });
  }
  lot(c, q, r) {
    const { stage: t, lay } = this, y = 3.05, w = 46, d = Math.min(48, q.pitch - 13), P = (X, Z) => [[-X, Z], [X, Z], [X, -Z], [-X, -Z]], far = q.d > 95, o = { near: 50, lv: this.low || q.d > (this.rich ? 105 : 80) ? 0 : 1 }, at = { ...t.at(q.x, y, q.z, q.face) };
    const spot = (x, z, turn = 0) => t.at(q.x + x * Math.cos(q.face) + z * Math.sin(q.face), y + 0.24, q.z - x * Math.sin(q.face) + z * Math.cos(q.face), q.face + turn), tint = () => any(TINTS, r);
    if (!q.big) { // a sliver beside a ramp: a small house, or trees
      lay.flat(at, P(13, 13), 0.12, LAWN, GRASS); for (const k of [-1, 1]) this.palm(k * 11.5, 3 + r() * 2, 0.85 + r() * 0.3);
      if (q.gap > 38) { spot(0, 8); t.f.y = y + 0.1; t.put('flats_' + 'ab'[(r() * 2) | 0], 0, 0, 0, 0, { tint: tint(), near: 50, k: 0.96 }); } else { this.tree(-5, 1, 0.9, 'oak'); this.tree(5, -4, 0.8, 'almond'); }
      return;
    }
    lay.flat(at, P(31, q.pitch / 2), 0.07, TAR, ASPHALT); // streets round the block
    const garden = r() < 0.5; lay.box(at, 0, 0, 0, w + 2, 0.24, d + 2, KERB, CONCRETE, { top: garden ? LAWN : WALK, topKind: garden ? GRASS : CONCRETE });
    for (const k of [-1, 1]) for (const j of this.rich || q.d < 80 ? [-1, 1] : [1]) this.palm(k * (w / 2 - 1.4), j * (d / 2 - 1.2), 0.8 + r() * 0.35, 0.2);
    const a = r(), near = q.d < 118, kind = q.kind || (near ? (a < 0.5 ? 'tall' : a < 0.78 ? 'mid' : a < 0.9 ? 'garage' : 'condo') : a < 0.2 ? 'condo' : a < 0.42 ? 'tall' : a < 0.6 ? 'mid' : a < 0.92 ? 'flats' : a < 0.96 ? 'garage' : 'park');
    if (this.low && (kind === 'flats' || kind === 'tall' || kind === 'mid')) { // the plainest setting: outlines with windows
      if (kind === 'tall') { lay.house(at, -3, d / 2 - 2, 38, 18, 8, tint()); } else for (const k of [-1, 1]) { const n = kind === 'mid' ? 5 : 2 + ((r() * 2) | 0); lay.house(at, k * 11.8, d / 2 - 3, 20, kind === 'mid' ? 18 : 14, n, tint()); if (kind === 'flats') lay.house(at, k * 11.8, -d / 2 + 17, 20, 14, 2 + ((r() * 2) | 0), tint()); }
    } else if (kind === 'tall') { spot(-3, d / 2 - 2); t.put('block_a', 0, 0, 0, 0, { tint: tint(), ...o }); spot(8, -9); t.put('flats_b', 0, 0, 0, Math.PI, { tint: tint(), ...o }); spot(-13, -14); this.tree(0, 0, 0.8, 'oak', { lv: 0 }); }
    else if (kind === 'mid') for (const k of [-1, 1]) { spot(k * 12.2, d / 2 - 2); t.put(k > 0 && r() < 0.5 ? 'flats_a' : 'block_b', 0, 0, 0, 0, { tint: tint(), kx: 0.94, ...o }); }
    else if (kind === 'condo') { spot(0, d / 2 - 11); t.put('condo_' + 'abcd'[(r() * 4) | 0], 0, 0, 0, 0, { tint: any(WHITES, r), ...o, ...(this.low ? { lv: PLAIN, far: PLAIN } : null) }); for (const k of [-1, 1]) t.hedge(k * 8, 10, k * 21, 10, 'hedge', 0, { near: 0 }); }
    else if (kind === 'garage') { spot(0, d / 2 - 5); t.put('garage', 0, 0, 0, 0, { tint: tint(), ...o }); }
    else if (kind === 'cinema') { spot(-4, d / 2 - 6); t.put('cinema', 0, 0, 0, 0, { tint: any(OCHRES, r), ...o }); }
    else if (kind === 'church') { spot(-3, d / 2 - 8); t.put('church', 0, 0, 0, 0, o); this.tree(14, 2, 1, 'oak'); this.tree(-14, -8, 0.9, 'poinciana'); }
    else if (kind === 'water') { spot(6, -6); t.put('tank', 0, 0, 0, 0, o); spot(-8, d / 2 - 3); t.put('flats_c', 0, 0, 0, 0, { tint: any(OCHRES, r), ...o }); }
    else if (kind === 'mast') { spot(0, 6); t.put('mast', 0, 0, 0, 0, o); spot(0, -8); t.put('flats_b', 0, 0, 0, Math.PI, { tint: tint(), ...o }); }
    else if (kind === 'park') { spot(0, 0); t.put('hoops', 0, 0.02, 0, 0, o); for (let i = 0; i < 7; i++) { const x = (i - 3) * 6.6, z = (i % 2 ? 1 : -1) * (12 + r() * 6); if (i < 3) this.palm(x, z, 0.9 + r() * 0.4); else this.tree(x, z, 0.9 + r() * 0.3, TREES[i % 4], { lv: far ? 0 : 1 }); } }
    else for (const [x, z, turn] of [[-11.8, d / 2 - 3, 0], [11.8, d / 2 - 3, 0], [-11.8, -d / 2 + 3, Math.PI], [11.8, -d / 2 + 3, Math.PI]]) {
      spot(x, z, turn); if (r() < 0.16) { this.palm(0, -6, 1); this.tree(4, -9, 0.9, 'oak', { lv: 0 }); continue; }
      const n = 'abc'[(r() * 3) | 0]; t.put('flats_' + n, 0, 0, 0, 0, { tint: n === 'c' ? any(OCHRES, r) : tint(), kx: n === 'b' ? 0.86 : 1, ...o });
    }
    t.at(q.x, y, q.z, q.face); for (let i = 0; i < 3; i++) if (r() < 0.6) t.car((r() - 0.5) * 38, 0.08, d / 2 + 2.6, Math.PI / 2, r, { near: 0, lv: 0, far: -1 });
  }

  /** Collins Avenue: a resort behind its garden, drive, fountain and gate. */
  resort(c, q, r) {
    const { stage: t, lay } = this, front = FRONT.resort; if (!this.fits(q.s, 1, front + 9, q.w, 24)) return this.pocket(c, q, r);
    const at = { ...this.stand(q.s, 1, front, 0, 0.1) }; t.put(q.name, 0, 0, 0, 0, { kx: q.kx, tint: any(WHITES, r), near: 74, lv: this.low ? 0 : 1 });
    // the drive: in at one end, past the door, out at the other. lim: how far the garden reaches at x
    const K = this.kerbline(c, q.s, 4.2), lim = (u) => { let z = 0, best = 1e9; for (const k of K) { const e = Math.abs(k[0] - u); if (e < best) { best = e; z = k[1]; } } return z; }, g = { glow: lit(GLOW.warm, 0.45) };
    lay.flat(at, [[-27, 15.6], [27, 15.6], [27, 5], [-27, 5]], 0.08, DRIVE, STONE, g); lay.flat(at, Array.from({ length: 20 }, (_, i) => [Math.sin((i / 20) * 6.283) * 9.4, 24.5 + Math.cos((i / 20) * 6.283) * 8.4]), 0.06, DRIVE, STONE, g);
    for (const k of [-1, 1]) {
      const end = lim(k * 30), z0 = lim(k * 26.4), z1 = lim(k * 33.6), A = [k * 30 - 3.6, (k > 0 ? z0 : z1) + 1.4], E = [k * 30 + 3.6, (k > 0 ? z1 : z0) + 1.4]; lay.flat(at, [A, E, [k * 25 + 3.4, 12], [k * 25 - 3.4, 12]], 0.075, DRIVE, STONE);
      for (let i = 0; i < 3; i++) { this.palm(k * (22.6 - i * 0.6), 19 + (i * (end - 23)) / 2, 1 + r() * 0.12); if (!this.dry && i !== 1) this.x.fairy.trunk(c.slot, this.x.palms.last); this.palm(k * (36 - i * 0.6), 20 + (i * (end - 24)) / 2, 0.96 + r() * 0.12); }
      for (let i = 0; i < 3; i++) if (r() < 0.75) t.car(k * (34 + i * 3), 0.1, 14 + i * 0.4, 0, r);
      t.hedge(k * 37, end - 1.2, k * 44, end - 1.2); t.hedge(k * 12, end - 1.2, k * 25.6, end - 1.2); for (let i = 0; i < 4; i++) this.bed(k * (12.6 + i * 2.2), end - 2.4, i % 2 ? 0xf4a0c0 : 0xf6cf5a);
      this.tree(k * 41, 25, 0.8 + r() * 0.2, k > 0 ? 'poinciana' : 'almond'); t.plant('banana', k * 40, 0, 17, 1); t.plant('fern', k * 14, 0.05, 17, 1, { k: 1.4 }); t.plant('bush_flower', k * 16.4, 0.05, 18, 2, { tint: 0xe5538a, k: 1.2 });
    }
    t.put('gatehouse', 24.4, 0, lim(24) - 4.4, -0.2, { near: 40, tint: any(TINTS, r) }); t.put('fountain', 0, 0.02, 24.5, 0, { near: 50 }); t.put('gatewall', 0, 0, lim(0) - 2.6, 0, { near: 44, tint: any(TINTS, r) });
    t.car(-6, 0.09, 12.2, -Math.PI / 2, r); t.car(5, 0.09, 12.6, -Math.PI / 2, r); for (let i = 0; i < 5; i++) t.person(i % 2 ? 'stand' : 'walk', -9 + i * 4.4 + r(), 0.17, 6 + r() * 2, r() * 6, r);
  }

  /** The line `out` metres beyond the kerb near station s0, seen from where the stage is: [x, z, station]. */
  kerbline(c, s0, out) { const { f, c: C, s: S } = this.stage, L = []; for (let d = -66; d <= 66; d += 3) { const p = c.spot(s0 + d, 1, out), dx = p.x - f.x, dz = p.z - f.z; L.push([dx * C - dz * S, dx * S + dz * C, s0 + d]); } return L; }

  // ---- the left, on the ocean: path, park, promenade, dunes, sand

  sands(c) {
    const { stage: t, lay } = this, r = c.rnd, coast = (s) => this.shoreAt(s), wave = (s) => 19.4 + 1.7 * Math.sin(s * 0.045) + 0.6 * Math.sin(s * 0.13), cross = this.cross.filter((q) => q > c.s0 - 4 && q < c.s1 + 4), clear = (s, d) => !cross.some((q) => Math.abs(q - s) < d), fine = 1;
    lay.strip(-1, 2.6, 3.5, WALK, CONCRETE, { lift: 0.07 }); lay.strip(-1, 3.5, (s) => wave(s) - 2.4, LAWN, GRASS, { lift: 0.1 });
    lay.curb(-1, (s) => wave(s) - 2.45, 0.1, 0.14, KERB, CONCRETE, { step: 4, y: 0.06 }); lay.strip(-1, (s) => wave(s) - 2.4, (s) => wave(s) + 2.35, PROM, STONE, { step: 4, lift: 0.14, glow: [GLOW.warm, 0.42, 0.42] });
    let a = c.s0; // the low coral wall, open at every crossing
    for (const q of [...cross, 1e9]) { const b = Math.min(c.s1, q - 1.5); if (b > a + 1) { const o = { s0: a, s1: b, step: 5, ends: true }; lay.curb(-1, (s) => wave(s) + 2.6, 0.62, 0.46, CORAL, CONCRETE, o); lay.curb(-1, (s) => wave(s) + 2.6, 0.08, 0.6, 0xf0e6d0, STONE, { ...o, y: 0.62 }); } a = Math.max(a, q + 1.5); }
    for (const o of [47.4, 49.2]) lay.strip(-1, (s) => o + 1.6 * Math.sin(s * 0.031), (s) => o + 0.42 + 1.6 * Math.sin(s * 0.031), TRACK, SAND, { step: 6, lift: 0.05 }); // where the lifeguards' truck drives
    // the lawn: palms and flowers
    for (let s = c.s0 + 4; s < c.s1; s += 9.2) {
      const q = Math.round(s / 9.2) % 3, out = [6.6, 11.5, 14.8][q] + r() * 1.2; if (!clear(s, 2.2)) continue;
      this.stand(s, -1, out); this.palm(0, 0, 0.86 + r() * 0.4, 0.04); if (q === 0) { this.bed(1.7, 0.3, r() < 0.5 ? 0xf08fb0 : 0xf6c850, 0.08); t.plant(any(this.low ? ['bush_flower', 'fern'] : ['croton', 'agave', 'bush_flower', 'fern'], r), -1.5, 0.08, 0, s, { tint: 0xe5538a, k: 0.8, lv: 0 }); }
    }
    for (let s = c.s0 + 14; s < c.s1; s += 26) { this.stand(s, -1, 2.95); this.bench(0, 0, 0, 0.1); if (r() < 0.5) t.person('sit', 0.4, 0.1, 0.02, 0, r); t.street('bin', 1.7, 0.1, 0, 0); }
    // the promenade: joggers, skaters, dogs, lamps, benches that look at the sea
    for (let s = c.s0 + 2; s < c.s1; s += 4.6) { const k = r(); if (k > 0.86) continue; this.stand(s, -1, wave(s) - 1.7 + r() * 3.2); t.person(k < 0.2 ? 'run' : k < 0.36 ? 'skate' : k < 0.42 ? 'surf' : 'walk', 0, 0.14, 0, r() < 0.5 ? Math.PI / 2 : -Math.PI / 2, r); }
    for (let s = c.s0 + 10; s < c.s1; s += 20) {
      if (!clear(s, 3)) continue; this.stand(s, -1, wave(s) - 2.9); t.street('lamp_deco', 0, 0.1, 0, 0, { near: 26 });
      if (Math.round(s / 20) % 2) { this.bench(2.4, 0, Math.PI, 0.1); if (r() < 0.6) t.person('sit', 2.8, 0.1, -0.02, Math.PI, r); } else t.street('bike', 2.2, 0.1, 0.2, 1.3, { tint: any(SHIRTS, r) });
    }
    // dunes: sea grapes and sea oats between the crossings
    for (let s = c.s0 + 1.5; s < c.s1; s += 3.1) {
      if (!clear(s, 4.2) || Math.sin(s * 0.021) + Math.sin(s * 0.057 + 2) < -0.75) continue;
      this.stand(s, -1, 25.4 + r() * 1.4); if (Math.round(s / 3.1) % 2) t.plant('sea_grape', 0, 0, 0, r() * 6, { k: 0.72 + r() * 0.4, near: 22, lv: this.low ? 0 : 1 });
      for (let i = this.low ? 2 : 0; i < 2; i++) t.plant('sea_oats', (r() - 0.5) * 3, 0, -1.6 - r() * 3.6, r() * 6, { k: 0.9 + r() * 0.5, near: 22, lv: 0, far: i || !this.rich ? -1 : 0 });
    }
    for (const q of cross) {
      if (q < c.s0 || q >= c.s1) continue;
      for (let i = 0; i < 4; i++) { this.stand(q, -1, wave(q) + 4.8 + i * 4); t.put('boardwalk', 0, 0, 0, 0, { small: true, lv: 2, near: 0 }); if (i === 1) t.person('surf', 0.3, 0.32, 0, Math.PI, r); }
      this.stand(q, -1, wave(q) + 1); t.put('shower', 3.2, 0, -2.8, 0, { near: 24 }); const at = this.stand(q, -1, 3.4), l = wave(q) - 5.6; lay.flat(at, [[-1.4, 0], [1.4, 0], [1.4, -l], [-1.4, -l]], 0.13, PROM, STONE); if (r() < 0.8) t.person('walk', 0.4, 0.14, -4 - r() * 8, Math.PI, r);
    }
    // a lifeguard tower in every chunk, never two alike in a row
    const tower = c.s0 + 52 + (c.i % 3) * 18, far = { near: 0, lv: 0 }, sand = { near: 0, lv: this.rich ? 1 : 0 }; this.stand(tower, -1, 56, Math.PI); t.put('guard_' + 'acbed'[c.i % 5], 0, 0, 0, 0, { lv: fine, near: 0 }); t.person('stand', 1.7, 2.1, 1.9, 0, r, { near: 0 }); t.person('stand', 3.6, 0, 2, 0.4, r, { near: 0, tint: 0xd23f3f });
    // beach clubs: rows of parasols in the colours of a hotel
    for (let k = 0; k < 2; k++) {
      const s = c.s0 + 12 + k * 78 + (c.i % 2) * 8, hue = PARASOLS[(c.i * 2 + k * 3) % 7];
      for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) {
        if ((Math.abs(s + i * 5.2 - tower) < 9 && j < 2) || r() < 0.07) continue;
        this.stand(s + i * 5.2, -1, 53 + j * 5.6, Math.PI); t.put('beach_set', 0, 0, 0, (r() - 0.5) * 0.12, { small: true, tint: j % 2 ? 0xffffff : hue, near: 0 }); if (r() < 0.24) t.person('lie', r() < 0.5 ? 0.95 : -0.95, 0.4, 0.1, 0, r, far);
      }
      this.stand(s - 4, -1, 51); t.put('boards', 0, 0, 0, 0, { near: 0, small: true });
    }
    for (let i = 0; i < 16; i++) { // people who brought their own towel
      this.stand(c.s0 + r() * 160, -1, 33 + r() * 45, r() * 6.28); const k = r();
      if (k < 0.45) { t.put('towel', 0, 0, 0, 0, { small: true, tint: any(PARASOLS, r), near: 0, far: -1 }); if (r() < 0.6) t.person('lie', 1.6, 0.05, 0, 0, r, sand); } else if (k < 0.7) { t.person('stand', 0, 0, 0, 0, r, sand); t.person('stand', 0.2, 0, 1.1, Math.PI, r, sand); } else { t.person('lie', 0, 0.05, 0, 0, r, sand); t.person('lie', 1.2, 0.05, 0.1, 0.1, r, sand); }
    }
    const it = c.i % 4; if (it === 0 || it === 2) this.volley(c.s0 + 112, r);
    if (it === 1) { const at = this.stand(c.s0 + 116, -1, 31.5); lay.flat(at, [[-6, 3], [8, 3], [8, -5], [-6, -5]], 0.08, 0xb77a60, RUBBER); t.put('gym', 0, 0.08, 0, 0, { near: 0, lv: fine }); for (let i = 0; i < 4; i++) t.person('stand', -3 + i * 2.8, 0.08, 1 + r(), r() * 6, r); }
    if (it === 3) { this.stand(c.s0 + 128, -1, 33); t.put('kiosk', 0, 0, 0, 0, { tint: any(PARASOLS, r), lv: fine, near: 0 }); this.x.fairy.set(c.slot, 'beach/kiosk', t.f.x, t.f.y, t.f.z, t.f.h); for (let i = 0; i < 4; i++) t.person('stand', Math.sin(i * 1.7) * 3.4, 0.15, Math.cos(i * 1.7) * 3.4, i * 1.7 + Math.PI, r); }
    if (it % 2) for (let i = 0; i < 4; i++) { const s = c.s0 + 24 + i * 5; this.stand(s, -1, coast(s) - 17 + (i % 2) * 2, 0.5 + r() * 0.3); t.put('hobie', 0, 0, 0, 0, { tint: PARASOLS[(c.i + i * 2) % 7], near: 0 }); }
    if (c.i % 3 < 2) { const s = c.s0 + 60, p = c.spot(s, -1, coast(s) + 110 + r() * 80); t.at(p.x, 0, p.z, p.h + r() * 6); t.put(c.i % 3 ? 'yacht_a' : 'sail_b', 0, 0, 0, 0, { near: 0, tint: any(HULLS, r) }); }
  }
  volley(s, r) { const { stage: t } = this; for (let n = 0; n < 2; n++) { this.stand(s + n * 18, -1, 38.5); t.put('volley', 0, 0.03, 0, 0, { near: 0, lv: this.low ? 1 : 2 }); for (let i = 0; i < 28; i++) r(); this.x.crowd?.game(this.c, t.X(0, n ? 4.6 : -4.6), t.f.y + 0.02, t.Z(0, n ? 4.6 : -4.6), 2.5, 3 + n); } }

  // ---- the left, on the bay: lawn, promenade, sea wall, boats

  bay(c, kit) {
    const { stage: t, lay } = this, r = c.rnd, top = 3.12, edge = (s) => this.shoreAt(s) - 1.2, inner = (s) => edge(s) - 5.4, green = kit !== 'marina', o = { level: top };
    lay.strip(-1, 2.6, 3.5, WALK, CONCRETE, { lift: 0.07 }); lay.strip(-1, 3.5, 16, LAWN, GRASS, { lift: 0.1 }); lay.strip(-1, 16, inner, green ? LAWN : WALK, green ? GRASS : STONE, { ...o, glow: green ? null : [GLOW.warm, 0.3, 0.45] });
    lay.strip(-1, inner, edge, WOOD, DECK, { ...o, lift: 0.14, step: 4, glow: [GLOW.warm, 0.4, 0.5] }); lay.curb(-1, edge, 0.36, 0.5, 0xe6decf, CONCRETE, { level: top }); lay.curb(-1, (s) => edge(s) + 0.2, 5.2, 0.3, 0xb3a996, CONCRETE, { level: -2.1 });
    for (let s = c.s0 + 6; s < c.s1; s += 13) { this.stand(s, -1, 6.4); this.palm(0, 0, 0.96 + r() * 0.2, 0.04); this.bed(1.8, 0, r() < 0.5 ? 0xf08fb0 : 0xf6c850, 0.08); t.plant(any(['croton', 'bush_flower', 'agave', 'hibiscus'], r), -1.6, 0.08, 0.1, s, { tint: 0xe5538a, k: 0.9, lv: 0 }); }
    for (let s = c.s0 + 10; s < c.s1; s += 20) {
      this.stand(s, -1, inner(s) - 1.6); t.f.y = top; this.palm(0, 0, 0.85 + r() * 0.35); if (!c.free(s, -1, inner(s) - 1.6, 5)) continue;
      t.street('lamp_deco', 5, 0.02, 0.4, 0); this.bench(8, 0.6, Math.PI, 0.02); if (r() < 0.75) { this.stand(s + 6, -1, inner(s) + 2.6); t.f.y = top; t.person(r() < 0.3 ? 'run' : 'walk', 0, 0.14, 0, r() < 0.5 ? 1.57 : -1.57, r); }
    }
    for (let s = c.s0 + 16; s < c.s1; s += 40) { this.stand(s, -1, 2.95); this.bench(0, 0, 0, 0.1); }
    const BERTH = { yacht_a: [4.7, -16.4], yacht_b: [3.9, -10], sail_a: [3.4, -9], sport: [3.1, -8], runabout: [2.8, -7] };
    const berth = (s, big) => { // a finger pier with a boat on each side
      const e = edge(s) + 0.5; if (!c.free(s, -1, e + 27, 9, 4, true)) return;
      this.stand(s, -1, e); t.f.y = 0; t.put('pier', 0, 0, 0, 0, { near: 40 }); if (r() < 0.6) t.person('stand', 0.3, 0.95, -4 - r() * 12, r() * 6, r, { near: 0 });
      for (const k of [-1, 1]) { const a = r(); if (a < 0.1) continue; const n = big ? (a < 0.42 ? 'yacht_a' : a < 0.74 ? 'yacht_b' : a < 0.88 ? 'sail_a' : 'sport') : a < 0.3 ? 'yacht_b' : a < 0.55 ? 'sport' : a < 0.85 ? 'sail_a' : 'runabout', [x, z] = BERTH[n]; t.put(n, k * x, 0, z, r() < 0.7 ? Math.PI : 0, { near: 46, tint: any(HULLS, r) }); }
    };
    if (kit === 'marina') {
      for (let s = c.s0 + 11; s < c.s1 - 4; s += 17) berth(s, r() < 0.7); this.waterfront(c, r, edge, top);
      for (const d of [6, 14, 82, 90]) { // boats on trailers
        const s = c.s0 + d, u = 20 + r() * 4; if (r() < 0.25 || !c.free(s, -1, u, 5, 4)) continue;
        const at = this.stand(s, -1, u, 0.5 + r() * 0.3); at.y = top; t.put(r() < 0.5 ? 'sport' : 'runabout', 0, 1.05, 0, 0, { near: 30, tint: any(HULLS, r) }); lay.box(at, 0, 0.5, -0.3, 1.5, 0.16, 5.6, 0x8a9096, METAL); for (const k of [-1, 1]) lay.box(at, k * 0.86, 0, -1.2, 0.22, 0.66, 0.66, 0x222428, RUBBER);
      }
    } else if (kit === 'resort') { for (const s of [c.s0 + 30, c.s0 + 118]) berth(s, true); this.poolDeck(c, r, top); }
    else { if (c.s0 > 2880) for (const s of [c.s0 + 40, c.s0 + 110]) berth(s, true); this.park(c, r, top, edge); }
    const s = c.s0 + 70, out = edge(s) + 95 + r() * 90; if (c.free(s, -1, out, 14, 30, true)) { const p = c.spot(s, -1, out); t.at(p.x, 0, p.z, p.h + r() * 6); t.put(c.i % 2 ? 'sail_b' : 'yacht_a', 0, 0, 0, 0, { near: 0, tint: any(HULLS, r) }); }
  }
  /** Sunset Harbour: bars on the boardwalk, racks of boats, the dockmaster. */
  waterfront(c, r, edge, top) {
    const { stage: t } = this;
    for (let k = 0; k < 2; k++) {
      const s = c.s0 + 40 + k * 80, out = Math.min(26, edge(s) - 17), kind = (c.i + k * 2) % 4; if (!c.free(s, -1, out, 10, 12)) continue;
      this.stand(s, -1, out - 7.5); t.f.y = top; t.put(['tiki', 'drystack', 'dockhouse', 'shops_c'][kind], 0, 0.02, 0, 0, { tint: any(TINTS, r) });
      if (kind === 0) {
        this.x.fairy.set(c.slot, 'beach/tiki', t.f.x, t.f.y + 0.02, t.f.z, t.f.h);
        for (const a of [-9, -6.4, 6.4, 9]) for (const b of [-3.4, -7.5, -11.6]) { t.street('cafe_set', a, 0.32, b, r() * 6, { tint: 0xf2b632 }); t.street('umbrella', a, 0.32, b, 0, { tint: a > 0 ? 0x2fa68c : 0xf0855a }); if (r() < 0.7) t.person('sit', a + 0.64, 0.32, b, -1.57, r); }
        for (let i = 0; i < 5; i++) t.person('stand', -3.2 + i * 1.6, 0.32, -3.6, Math.PI, r);
      } else {
        this.palm(-14.4, -2, 0.95); t.plant('planter', -11, 0.02, 1.6, 0); t.plant('planter', 11, 0.02, 1.6, 1); t.person('stand', 3, 0.02, 2.4, r() * 6, r); t.person('walk', -4, 0.02, 3, 1.57, r);
        if (kind === 2) { t.street('crate', 7.4, 0.02, -2, 0.3); t.street('crate', 7.9, 0.02, -2.8, 0.1); this.palm(13, -4, 0.9); }
      }
    }
  }
  /** Collins Avenue, bay side: the resorts' pools, cabanas and lawns. */
  poolDeck(c, r, top) {
    const { stage: t } = this;
    for (let k = 0; k < 2; k++) {
      const s = c.s0 + 42 + k * 78, out = 27; if (!c.free(s, -1, out, 13, 6) || this.shoreAt(s) < 42) continue;
      const hue = PARASOLS[(c.i + k * 2) % 6], b = (c.i + k) % 2; this.stand(s, -1, out); t.f.y = top; t.put(b ? 'pooldeck_b' : 'pooldeck_a', 0, 0, 0, 0, { near: 50 });
      for (let i = 0; i < 11; i++) {
        const X = -26.5 + i * 5.3, z = b ? 6.6 : 7.6; if (!b && i % 2 === 0) t.put('cabana', X, 0.22, -8.2, 0, { small: true, tint: i % 4 ? hue : 0xffffff, near: 40 });
        if (r() < 0.9) t.put('beach_set', X, 0.22, z, 0, { small: true, tint: i % 2 ? 0xffffff : hue, near: 0, lv: this.low ? 1 : 2 }); if (r() < 0.4) t.person('lie', X + 0.95, 0.62, z + 0.1, 0, r); if (r() < 0.4) t.person('stand', X, 0.22, 5.6, r() * 6, r);
      }
      for (const X of [-30, -20, 20, 30]) this.palm(X, 10.8, 0.86 + r() * 0.2); t.hedge(-30, 10.7, 30, 10.7, 'hedge_low'); for (const X of [-29.6, 29.6]) for (const Z of [-9, 9]) t.put('torch', X, 0, Z, 0, { near: 0 });
    }
  }
  /** South Pointe: lawns, winding path, trees and lamps. */
  park(c, r, top, edge) {
    const { stage: t, lay } = this, path = (s) => 21 + 4 * Math.sin(s * 0.052); lay.strip(-1, (s) => path(s) - 1.7, (s) => path(s) + 1.7, PROM, STONE, { step: 4, level: top, lift: 0.07, glow: [GLOW.warm, 0.42, 0.42] });
    for (let s = c.s0 + 8; s < c.s1; s += 11) {
      const o = 12 + r() * 22; if (Math.abs(o - path(s)) < 3 || o > edge(s) - 9) continue; this.stand(s, -1, o); t.f.y = top; const a = r();
      if (a < 0.4) this.palm(0, 0, 0.95 + r() * 0.4); else if (a < 0.72) { if (c.free(s, -1, o, 4)) this.tree(0, 0, 0.8 + r() * 0.3, any(TREES, r)); } else { t.plant('sea_grape', 0, 0, 0, s, { k: 1 }); t.plant('bush_flower', 2.4, 0, 0.6, s, { tint: 0xf2a23a }); }
    }
    for (let s = c.s0 + 20; s < c.s1; s += 20) { this.stand(s, -1, path(s) + 2.6); t.f.y = top; t.street('lamp_deco', 0, 0.02, 0, 0); if (Math.round(s / 20) % 2) { this.bench(2.2, 0, 0, 0.02); if (r() < 0.6) t.person('sit', 2.5, 0.02, 0.02, 0, r); } }
    for (let i = 0; i < 9; i++) { const s = c.s0 + r() * 160; this.stand(s, -1, path(s) + (r() - 0.5) * 2.4); t.f.y = top; t.person(any(['walk', 'run', 'skate', 'walk'], r), 0, 0.08, 0, r() < 0.5 ? 1.57 : -1.57, r); }
  }

  // ---- one of a kind

  landmarks(c) {
    const at = (s) => s >= c.s0 && s < c.s1, { stage: t } = this, r = c.rnd;
    if (at(2230)) { this.stand(2230, -1, this.shoreAt(2230) - 3); t.f.y = 0; t.put('pier_big', 0, 0, 0, 0, { near: 90 }); for (let i = 0; i < 9; i++) t.person('stand', i % 2 ? 2.2 : -2.2, 3.55, -10 - i * 12, i % 2 ? 1.57 : -1.57, r); }
    if (at(2400)) { this.stand(2400, -1, 25); t.f.y = 3.12; t.put('lighthouse', 0, 0, 0, 0, { near: 80 }); }
    for (const s of [6900, 1640]) if (at(s)) this.arch(c, s);
  }
  /** OCEAN DRIVE over the road, on two art deco pylons. */
  arch(c, s) {
    const { stage: t } = this, { road } = c; let y = 0; if (road.openAt(s)) return;
    for (const k of [-1, 1]) { this.stand(s, k, 1.5); y = t.f.y; t.put('pylon', 0, 0, 0, Math.PI / 2, { near: 80 }); }
    const L = road.wallAt(s, -1) + 1.5, R = road.wallAt(s, 1) + 1.5, p = road.toWorld(s, (R - L) / 2, {}); t.at(p.x, y, p.z, p.h + Math.PI); t.put('archsign', 0, 0, 0, 0, { kx: (L + R) / 10, near: 0 }); t.put('archname', 0, 0, 0, 0, { near: 120 });
  }

  tick(time, cam) { this.survey(); this.town.tick(cam); this.sea.tick(time, cam); }
  dispose() { this.town.dispose(); this.sea.dispose(); }
}
