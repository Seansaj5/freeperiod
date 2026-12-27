// Miami Beach: Ocean Drive (hotels and the sand), South Pointe (park, pier and condo towers), Sunset Harbour (the marina) and
// Collins Avenue (the resorts). The front row is laid out along the road; everything behind it stands on the island's own street
// grid in world space, so blocks line up from every side and never overlap. All of it is planned once, then built chunk by chunk.
import * as THREE from 'three';
import { GLOSS, LAMP, Mason, NAMES, NEON, PAINT, W, WATER, WIDE_ASPECT, WIDES, beachMaterial, coarse, ring, word } from './beach-build.js';
import { NEONS, PAL, SHIRTS, awning, church, cinema, collins, condo, deco, flats, gateSign, hedge, lights, parking, resort, shops, villa, waterTower } from './beach-hotels.js';
import { propPools } from './beach-props.js';
import { Sea } from './beach-sea.js';
import { coastAt } from '../land.js';
import { hash, rng } from '../util.js';

const SAND = 0xf3dfbb, WALK = 0xe9c4bb, WALK2 = 0xf4dcd0, LAWN = 0x5da84f, LAWN2 = 0x6cb65a, TAR = 0x4a4851, LANE = 0x6a6268, WHITE = 0xffffff, WOOD = 0xb98a5e, CORAL = 0xffe9d2, WARM = 0xffb066, DARK = 0x2b3044;
const FRONT = { ocean: 11.4, belle: 16, marina: 9, resort: 42 }; // front wall of the first row, metres beyond the kerb
const DEEP = { ocean: 33, belle: 52, marina: 30, resort: 66 }; // where the first row ends and the street grid begins

export class Beach {
  static kits = ['ocean', 'belle', 'marina', 'resort'];

  constructor(ctx) {
    this.x = ctx;
    this.mat = beachMaterial(ctx);
    const k = ctx.graphics.sceneryScale; coarse(k < 0.7 ? 0.6 : k < 0.9 ? 0.8 : 1);
    this.M = new Mason(90000); this.F = this.M.twin = new Mason(90000); // the bulk of a chunk, and its fine work: a mesh each
    this.pools = propPools(ctx, this.mat);
    this.sea = new Sea(ctx, this.mat);
    this.plan(ctx.city.byId.beach);
  }

  // ---------------------------------------------------------------- the site plan

  plan(road) {
    const { city } = road, r = rng(2026), B = [], O = [];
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
    let last = this.lastStyle ?? 0;
    if (kit === 'resort') { this.site((a + b) / 2, { type: 'resort', w: Math.min(94, len - 6), seed: id }); return; }
    if (kit === 'belle') { const n = len > 90 ? 2 : 1, w = len / n; for (let i = 0; i < n; i++) this.site(a + (i + 0.5) * w, { type: 'condo', w: Math.min(34, w - 16), seed: id + i }); return; }
    const kinds = kit === 'ocean' ? [18, 36] : [16, 28], gap = kit === 'ocean' ? 2.6 : 4;
    const W0 = []; let left = len;
    while (left > kinds[0] * 0.9) { let w = kinds[0] + r() * (kinds[1] - kinds[0]); if (left - w - gap < kinds[0]) w = left; W0.push(Math.min(w, kinds[1] + 5)); left -= w + gap; if (W0.length > 8) break; }
    const sum = W0.reduce((p, q) => p + q + gap, -gap), k = (len - gap * (W0.length - 1)) / (sum - gap * (W0.length - 1));
    let at = a;
    for (const w0 of W0) {
      const w = w0 * k, s = at + w / 2; at += w + gap;
      if (kit === 'ocean') { let style = (r() * 8) | 0; while (style === last || style === this.before || (style === 7 && w < 27) || (style === 3 && w < 22)) style = (style + 1 + ((r() * 3) | 0)) % 8; this.before = last; last = style; this.site(s, { type: 'deco', w, style, seed: id + Math.round(s) * 7 }); }
      else this.site(s, { type: r() < 0.5 ? 'shops' : 'villa', w, seed: id + Math.round(s) * 7 });
    }
    this.lastStyle = last;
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
    const { M, F } = this;
    M.begin(c.base.x, c.base.z); F.begin(c.base.x, c.base.z); this.c = c;
    this.put = (name, x, y, z, ry = 0, k = 1, color = 0xffffff) => {
      const pool = name === 'palm' ? this.x.palms : this.pools[name];
      const X = M.ox + M.bx + x * M.ca + z * M.sa, Z = M.oz + M.bz - x * M.sa + z * M.ca;
      if ((name === 'palm' || name === 'royal') && !this.x.city.clear(X, Z, 3.4 * k, { skip: c.road })) return; // nothing grows through a flyover
      pool.add(c.slot, X, M.oy + y * M.sc, Z, M.a + ry, k, k, k, 0, color);
    };
    if (c.road.id !== 'beach') return;
    this.coast = this.coastline(c);
    const kit = c.zone.kit, ocean = this.coast[this.coast.length >> 1] > 84;
    this.right(c, kit); if (ocean) this.sands(c, kit); else this.bay(c, kit);
    this.landmarks(c);
    for (const lots of [false, true]) for (const q of this.sites[c.i]) if ((q.type === 'lot') === lots) this.build(c, q); // the front row has first call on the shared palms
    if (M.n) { const m = this.mesh(M); m.castShadow = m.receiveShadow = this.x.w.dirLight.castShadow; c.meshes.push(m); }
    if (F.n) { const m = this.mesh(F); m.userData.reach = 230; m.visible = false; c.meshes.push(m); }
  }
  mesh(M) { const g = M.geometry(), m = new THREE.Mesh(g, this.mat); return m; }

  /** Metres beyond the kerb to the water on the left, every 8 m. */
  coastline(c) {
    const out = [], p = {}, { road } = c;
    for (let s = c.s0; s <= c.s1 + 1; s += 8) { let a = 34, da = 1; for (let o = 38; o < 140; o += 6) { road.toWorld(s, -(road.wallAt(s, -1) + o), p); const d = coastAt(p.x, p.z); if (d <= 0) { a += ((o - a) * da) / (da - d); break; } a = o; da = d; } out.push(a); }
    return out;
  }
  shoreAt(s) { const { c, coast } = this, u = Math.max(0, Math.min(coast.length - 1.001, (s - c.s0) / 8)), i = Math.floor(u); return coast[i] + (coast[i + 1] - coast[i]) * (u - i); }

  /** Lay a strip of ground beside the road between two distances from the kerb (numbers or functions of s). */
  strip(side, a, b, color, { s0 = this.c.s0, s1 = this.c.s1, lift = 0.09, step = 8, kind = PAINT, alt = 0, every = 1, g = 0, g0 = 0, g1 = 0, ao0 = 1, ao1 = 1, level = null, rise = 0 } = {}) {
    const { M, c } = this, A = typeof a === 'function' ? a : () => a, B = typeof b === 'function' ? b : () => b, n = Math.max(1, Math.round((s1 - s0) / step)), { bx, bz } = M;
    M.frame(bx, 0, bz);
    let p = null, q = null;
    for (let i = 0; i <= n; i++) {
      const s = s0 + ((s1 - s0) * i) / n, u = c.spot(s, side, A(s)), v = c.spot(s, side, B(s)); if (level !== null) u.y = v.y = level;
      if (p) { const col = alt && Math.floor(i / every) % 2 ? alt : color, o = { kind, g, g0, g1, ao0, ao1 }, X = (k) => [k.x - bx, k.y + lift + (k === v || k === q ? rise : 0), k.z - bz]; if (side > 0) M.quad(...X(u), ...X(p), ...X(q), ...X(v), col, o); else M.quad(...X(p), ...X(u), ...X(v), ...X(q), col, o); }
      p = u; q = v;
    }
  }
  /** A low wall, hedge or rail that follows the road at out(s): h high, t thick. */
  curb(side, out, h, t, color, { s0 = this.c.s0, s1 = this.c.s1, step = 8, y = 0, kind = PAINT, g = 0, g0 = 0, level = null, M = this.M } = {}) {
    const { c } = this, f = typeof out === 'function' ? out : () => out, n = Math.max(1, Math.round((s1 - s0) / step)), { bx, bz } = M; M.frame(bx, 0, bz);
    let p = null;
    for (let i = 0; i <= n; i++) {
      const s = s0 + ((s1 - s0) * i) / n, a = c.spot(s, side, f(s) - t / 2), b = c.spot(s, side, f(s) + t / 2), ya = (level ?? a.y) + y, q = [a.x - bx, ya, a.z - bz, b.x - bx, ya, b.z - bz];
      if (p) { const o = { kind, g, g0, g1: g0 * 0.6, ao0: 0.84 }, [ax, y0, az, dx, , dz] = side > 0 ? q : p, [ex, y1, ez, fx, , fz] = side > 0 ? p : q; M.quad(ax, y0, az, ex, y1, ez, ex, y1 + h, ez, ax, y0 + h, az, color, o); M.quad(fx, y1, fz, dx, y0, dz, dx, y0 + h, dz, fx, y1 + h, fz, color, o); M.quad(ax, y0 + h, az, ex, y1 + h, ez, fx, y1 + h, fz, dx, y0 + h, dz, color, { kind }); }
      p = q;
    }
  }
  /** Stand the masons (and put) at a spot beside the road, facing it. */
  stand(s, side, out, turn = 0, y = 0, scale = 1) { const p = this.c.spot(s, side, out), a = p.h + (side * Math.PI) / 2 + turn; this.M.frame(p.x, p.y + y, p.z, a, scale); this.F.frame(p.x, p.y + y, p.z, a, scale); return p; }
  fits(s, side, out, w, d) { const r = d / 2, n = Math.max(1, Math.ceil(w / d)); for (let i = 0; i < n; i++) if (!this.c.free(s + ((i + 0.5) / n - 0.5) * (w - Math.min(w, d)) , side, out, r)) return false; return true; }

  // ---- the right: pavement, parked cars, then the front row

  right(c, kit) {
    const { put, x, M } = this, { road } = c, deep = DEEP[kit], open = (s) => c.free(s, 1, 6, 5, 4);
    for (let s = c.s0; s < c.s1; s += 16) { // ground, laid only where no other road needs it
      const s1 = Math.min(c.s1, s + 16), mid = (s + s1) / 2; if (!open(mid)) { for (const [a, b] of [[2.6, 11], [11, 22], [22, 34]]) { const q = c.spot(mid, 1, (a + b) / 2); if (!x.city.clear(q.x, q.z, 5.5, { skip: road, high: 9 })) break; this.strip(1, a, b, LAWN, { s0: s, s1, step: 8, alt: LAWN2, lift: 0.07 }); if (b > 11) { this.stand(mid, 1, (a + b) / 2); M.ball(0, 0, 0, 1.8, 1.1, 1.5, (s / 16) % 2 ? 0xff5f94 : 0x37864d, 7, 3, { g: 0xff5fb0, g0: 0.35 }); M.ball(3.4, 0, 1, 1.4, 0.9, 1.3, 0x3f8f52, 7, 3, { g: 0xff5fb0, g0: 0.35 }); } } continue; }
      const far = c.free(mid, 1, deep - 9, 9) ? deep : c.free(mid, 1, 17, 8) ? 25 : 11, o = { s0: s, s1, step: 8 };
      if (kit === 'resort') { this.strip(1, 2.6, Math.min(far, 24), LAWN, { ...o, alt: LAWN2 }); if (far > 24) this.strip(1, 24, far, 0xdccabb, o); }
      else { this.strip(1, 0.34, 3.6, LANE, { ...o, lift: 0.05 }); this.strip(1, 3.15, 6.7, WALK, { ...o, step: 4, alt: WALK2, lift: 0.16, g: 0xff5fa8, g0: kit === 'ocean' ? 0.4 : 0.15, g1: 0.4 }); this.strip(1, 6.7, far, kit === 'marina' ? 0xdfd0bd : 0xcdbab0, { ...o, lift: 0.12, g: 0xff70b0, g0: 0.35, g1: 0.1 }); }
    }
    for (const x0 of this.cross) if (x0 >= c.s0 && x0 < c.s1 && open(x0)) this.side(c, x0, kit);
    if (kit === 'resort') return;
    for (let s = c.s0 + 3.5; s < c.s1 - 2; s += 6.6) { // the parking lane
      if (this.nearCross(s, 9) || !open(s) || road.openAt(s)) continue;
      const lamp = Math.abs(((s / 26 + 1000.5) % 1) - 0.5) * 26 < 2.6; this.stand(s + 3.3, 1, 2);
      this.M.quad(-0.06, 0.09, -1.1, 0.06, 0.09, -1.1, 0.06, 0.09, 1.05, -0.06, 0.09, 1.05, WHITE); void lamp;
      this.stand(s, 1, 2.02); if (c.rnd() < (kit === 'ocean' ? 0.74 : 0.5)) put('classic', 0, 0.06, 0, -Math.PI / 2, 0.94 + c.rnd() * 0.06, CARS[(c.rnd() * CARS.length) | 0]);
    }
    for (let s = c.s0 + 6; s < c.s1; s += 13) { // palms and people on the pavement
      if (this.nearCross(s, 7) || !open(s)) continue;
      const p = this.stand(s, 1, 4.0);
      if (kit === 'ocean') { if (Math.round(s / 13) % 2) put('royal', 0, 0.1, 0, c.rnd() * 6, 0.62 + c.rnd() * 0.16); } else put('royal', 0, 0.1, 0, c.rnd() * 6, 0.78 + c.rnd() * 0.25);
      this.F.box(0, 0.1, 0, 1.3, 0.34, 1.3, 0xf4e4d6, {}, 'u'); this.F.ball(0, 0.42, 0, 0.62, 0.36, 0.62, 0x3b8a50, 7, 3, { g: 0xff5fb0, g0: 0.7 });
      for (let i = 0; i < 2; i++) if (c.rnd() < 0.72) put('walk', (c.rnd() - 0.5) * 9, 0.16, -0.8 - c.rnd() * 1.4, c.rnd() < 0.5 ? Math.PI / 2 : -Math.PI / 2, 0.95 + c.rnd() * 0.1, SHIRTS[(c.rnd() * SHIRTS.length) | 0]);
      if (c.rnd() < 0.2) x.seats.add(c.slot, p.x, p.y + 0.16, p.z, p.h + Math.PI);
    }
  }
  nearCross(s, r) { for (const q of this.cross) if (Math.abs(q - s) < r) return true; return false; }
  /** A side street running inland between two blocks. */
  side(c, s, kit) {
    const { M } = this, deep = DEEP[kit] + 6; let far = 0; for (const o of [8, 16, 24, 34, 44, 54, 64]) if (o < deep && c.free(s, 1, o, 6)) far = o + 6; else if (o < deep) break;
    if (far < 10) return; this.stand(s, 1, 0);
    M.quad(-4.6, 0.2, -far, 4.6, 0.2, -far, 4.6, 0.12, -0.4, -4.6, 0.12, -0.4, TAR);
    for (let i = 0; i < 6; i++) M.quad(-3.9 + i * 1.45, 0.225, -4.6, -3.2 + i * 1.45, 0.225, -4.6, -3.2 + i * 1.45, 0.215, -1.9, -3.9 + i * 1.45, 0.215, -1.9, WHITE);
    for (let z = 8; z < far; z += 5) M.quad(-0.08, 0.23, -z - 2, 0.08, 0.23, -z - 2, 0.08, 0.23, -z, -0.08, 0.23, -z, 0xffd66b);
    for (const k of [-1, 1]) { this.put('royal', k * 5.4, 0.1, -9, 1, 0.8); if (far > 28) this.put('royal', k * 5.4, 0.1, -26, 2, 0.85); if (c.rnd() < 0.8) this.put('classic', k * 3.4, 0.2, -14 - c.rnd() * 6, k > 0 ? 0 : Math.PI, 1, CARS[(c.rnd() * CARS.length) | 0]); }
    M.box(5.2, 0.1, -3.2, 0.12, 3.1, 0.12, 0xd8dde4); M.box(5.2, 2.75, -3.2, 1.7, 0.42, 0.07, 0x1f8f7a); // street name
  }

  build(c, q) {
    const { M, F, put } = this, rnd = rng(q.seed), pick = (rnd() * PAL.length) | 0, pal = PAL[pick], [neon, neon2] = NEONS[(rnd() * NEONS.length) | 0], name = (rnd() * NAMES) | 0;
    if (q.type === 'lot') { F.mute = this.x.graphics.sceneryScale < 0.7 && q.d > 95; this.lot(c, q, rnd); F.mute = false; return; }
    if (q.type === 'green') { // a piece of garden, 13 m square
      M.frame(q.x, 3.05, q.z, 0); M.quad(-6.5, 0.1, 6.5, 6.5, 0.1, 6.5, 6.5, 0.1, -6.5, -6.5, 0.1, -6.5, q.wild ? 0x6f8a58 : (Math.round(q.x / 13) + Math.round(q.z / 13)) % 2 ? LAWN : LAWN2, { g: 0xff5fb0, g0: 0.08, g1: 0.08 });
      if (q.t < 0.34) this.tree(q.k * 6 - 3, q.t * 12 - 2, 0.8 + q.k * 0.6); else if (q.t < 0.62) put('palm', q.k * 8 - 4, 0, q.t * 8 - 4, q.k * 6, 0.8 + q.k * 0.5); else if (q.t < 0.74) for (let i = 0; i < 3; i++) M.ball(i * 2.2 - 2, 0, q.k * 6 - 3, 1.5, 1, 1.3, i % 2 ? 0xff5f94 : 0x37864d, 7, 3, { g: 0xff5fb0, g0: 0.3 });
      return;
    }
    const kit = c.road.districtAt(q.s).kit, front = FRONT[kit];
    if (q.type === 'deco') {
      const d = 18 + rnd() * 3.4; let n = 2 + ((rnd() * 3) | 0); if (q.style === 6) n = 4 + ((rnd() * 2) | 0); if (q.style === 3) n = 1 + ((rnd() * 2) | 0) + (q.w > 28 ? 1 : 0);
      if (!this.fits(q.s, 1, front + d / 2 - 1, q.w - 2, d - 2)) return this.pocket(c, q, rnd);
      this.stand(q.s, 1, front, 0, 0.1); deco(M, F, put, { w: q.w, d, n, style: q.style, pal, neon, neon2, name, rnd, porch: 4.5, canopy: (rnd() * 3) | 0, blade: rnd() < 0.55 });
    } else if (q.type === 'condo') {
      const n = 15 + ((rnd() * 13) | 0), style = (rnd() * 4) | 0, d = 19 + rnd() * 4;
      if (!this.fits(q.s, 1, front + d / 2 + 3, q.w + 10, d + 6)) return this.pocket(c, q, rnd);
      this.stand(q.s, 1, front + 6, 0, 0.1); condo(M, F, { w: q.w, d, n, r: style === 1 ? 2 : style === 0 ? d * 0.48 : 5, tint: [0xcfe8f0, 0xbfe6ea, 0xe6eef4, 0xf2e2d8][style], pal: { ...pal, trim: 0xffffff }, neon, style, rnd, podium: 7 });
      for (let i = 0; i < 4; i++) put('royal', -q.w / 2 - 2 + (i * (q.w + 4)) / 3, 0, 9.4, i, 0.9); hedge(M, -q.w / 2 - 4, 8.4, -4, 8.4, 0.9); hedge(M, 4, 8.4, q.w / 2 + 4, 8.4, 0.9); put('classic', 0, 0.05, 10.4 - 2, Math.PI / 2, 1, CARS[(rnd() * CARS.length) | 0]);
    } else if (q.type === 'shops') { const d = 15; if (!this.fits(q.s, 1, front + d / 2, q.w - 2, d)) return this.pocket(c, q, rnd); this.stand(q.s, 1, front, 0, 0.1); shops(M, F, put, { w: q.w, d, rnd, tone: pick }); }
    else if (q.type === 'villa') { const d = 17; if (!this.fits(q.s, 1, front + 9 + d / 2, q.w, d)) return this.pocket(c, q, rnd); this.stand(q.s, 1, front + 8, 0, 0.1); villa(M, F, put, { w: q.w - 2, d, pal, neon, rnd }); }
    else if (q.type === 'resort') this.resort(c, q, rnd, pal, neon, neon2, name);
  }
  /** Where a building won't fit beside a ramp: palms and flowers. */
  pocket(c, q, rnd) { for (let i = -1; i <= 1; i++) for (const out of [6, 13]) { const s = q.s + i * q.w * 0.33; if (!c.free(s, 1, out, 3, 4)) continue; this.stand(s, 1, out); this.put('palm', 0, -0.1, 0, rnd() * 6, 0.8 + rnd() * 0.5); for (let k = 0; k < 3; k++) this.M.ball((k - 1) * 1.5, 0.2, 0.6, 1.1, 0.8, 0.9, k % 2 ? 0xff5f94 : 0x37864d, 7, 3, { g: 0xff5fb0, g0: 0.4 }); } }

  // ---- the blocks behind

  lot(c, q, rnd) {
    const { M, F, put } = this, y = 3.05, w = 46, d = Math.min(48, q.pitch - 13), pal = PAL[(rnd() * PAL.length) | 0], [neon, neon2] = NEONS[(rnd() * NEONS.length) | 0], name = (rnd() * NAMES) | 0;
    M.frame(q.x, y, q.z, q.face);
    if (!q.big) { // a sliver beside a ramp: a small house
      M.frame(q.x, y, q.z, q.face); F.frame(q.x, y, q.z, q.face); M.box(0, 0, 0, 26, 0.2, 26, LAWN, NONE); M.frame(q.x + Math.sin(q.face) * 8, y + 0.1, q.z + Math.cos(q.face) * 8, q.face); F.frame(q.x + Math.sin(q.face) * 8, y + 0.1, q.z + Math.cos(q.face) * 8, q.face); if (q.gap > 38) flats(M, F, put, { w: 20, d: 16, n: 2, pal, neon, rnd }); else { this.tree(-5, 1, 1.1); this.tree(4, -5, 0.9); this.tree(6, 5, 1); } for (const k of [-1, 1]) put('palm', k * 11.5, 0, 3 + rnd() * 2, rnd() * 6, 0.8 + rnd() * 0.4); return;
    }
    M.quad(-31, 0.07, q.pitch / 2, 31, 0.07, q.pitch / 2, 31, 0.07, -q.pitch / 2, -31, 0.07, -q.pitch / 2, TAR); // streets round the block
    const green = rnd() < 0.5; M.box(0, 0, 0, w + 2, 0.24, d + 2, green ? 0xd9c3b8 : 0xe0cdbf, { top: green ? LAWN : 0xcdbdb2, g: neon, g1: 0.12 });
    for (const k of [-1, 1]) for (const j of [-1, 1]) put(rnd() < 0.5 ? 'palm' : 'royal', k * (w / 2 - 1.4), 0.2, j * (d / 2 - 1.2), rnd() * 6, 0.75 + rnd() * 0.4);
    const at = (x, z, turn = 0) => { const a = q.face, X = q.x + x * Math.cos(a) + z * Math.sin(a), Z = q.z - x * Math.sin(a) + z * Math.cos(a); M.frame(X, y + 0.24, Z, a + turn); F.frame(X, y + 0.24, Z, a + turn); };
    const near = q.d < 118, t = rnd(), kind = q.kind || (near ? (t < 0.62 ? 'tall' : t < 0.8 ? 'mid' : t < 0.9 ? 'garage' : 'condo') : t < 0.2 ? 'condo' : t < 0.42 ? 'tall' : t < 0.6 ? 'mid' : t < 0.92 ? 'flats' : t < 0.96 ? 'garage' : 'park');
    if (kind === 'tall') { at(-4, d / 2 - 5); collins(M, { w: 30 + rnd() * 8, d: 17, n: 7 + ((rnd() * 8) | 0), pal, neon, neon2, style: (rnd() * 5) | 0, name, rnd }); at(8, -5); flats(M, F, put, { w: 26, d: 17, n: 2, pal: PAL[(rnd() * 12) | 0], neon: neon2, rnd }); }
    else if (kind === 'mid') { for (const k of [-1, 1]) { at(k * 12, d / 2 - 4); collins(M, { w: 19, d: 24 + rnd() * 8, n: 3 + ((rnd() * 5) | 0), pal: PAL[(rnd() * 12) | 0], neon: k > 0 ? neon : neon2, neon2, style: (rnd() * 5) | 0, name: (name + k + NAMES) % NAMES, rnd }); } }
    else if (kind === 'condo') { at(0, d / 2 - 14); condo(M, F, { w: 26 + rnd() * 6, d: 19, n: 15 + ((rnd() * 14) | 0), r: rnd() < 0.5 ? 8 : 3, tint: [0xcfe8f0, 0xbfe6ea, 0xf0e4dc][(rnd() * 3) | 0], pal: { ...pal, trim: 0xffffff }, neon, style: (rnd() * 4) | 0, rnd, podium: 7, back: true }); }
    else if (kind === 'garage') { at(0, d / 2 - 5); parking(M, { w: 40, d: 26, n: 4 + ((rnd() * 3) | 0), pal, neon, rnd }); }
    else if (kind === 'cinema') { at(-4, d / 2 - 7); cinema(M, F, put, { w: 26, d: 32, pal, neon, neon2, rnd }); }
    else if (kind === 'church') { at(-3, d / 2 - 8); church(M, put, { w: 26, d: 28, rnd }); }
    else if (kind === 'water') { at(6, 0); waterTower(M, { h: 27, pal }); at(-10, d / 2 - 6); flats(M, F, put, { w: 20, d: 20, n: 2, pal, neon, rnd }); }
    else if (kind === 'mast') { at(0, 4); this.mast(); at(0, -4); flats(M, F, put, { w: 34, d: 18, n: 2, pal, neon, rnd }); }
    else if (kind === 'park') { at(0, 0); for (let i = 0; i < 9; i++) { const x = (rnd() - 0.5) * 40, z = (rnd() - 0.5) * 38; if (i < 5) put('palm', x, 0, z, rnd() * 6, 0.8 + rnd() * 0.5); else this.tree(x, z, 1 + rnd() * 0.5); } M.quad(-9, 0.03, 6, 9, 0.03, 6, 9, 0.03, -6, -9, 0.03, -6, 0x2f8f9a); M.quad(-6, 0.05, 4, 6, 0.05, 4, 6, 0.05, -4, -6, 0.05, -4, 0x3f6fc0); M.quad(-0.06, 0.07, 4, 0.06, 0.07, 4, 0.06, 0.07, -4, -0.06, 0.07, -4, WHITE); M.box(0, 0, 0, 0.05, 1, 12, 0xf4f4f4, NONE, 'u'); }
    else for (const [x, z, turn] of [[-12, d / 2 - 3, 0], [12, d / 2 - 3, 0], [-12, -d / 2 + 3, Math.PI], [12, -d / 2 + 3, Math.PI]]) { at(x, z, turn); if (rnd() < 0.16) { put('palm', 0, 0, -6, 1, 1); this.tree(4, -9, 1); } else flats(M, F, put, { w: 20, d: 18, n: 2 + ((rnd() * 2) | 0), pal: PAL[(rnd() * 12) | 0], neon: rnd() < 0.5 ? neon : neon2, rnd }); }
    for (let i = 0; i < 3; i++) { M.frame(q.x, y, q.z, q.face); if (rnd() < 0.6) put('classic', (rnd() - 0.5) * 38, 0.09, d / 2 + 2.6, Math.PI / 2, 1, CARS[(rnd() * CARS.length) | 0]); }
  }
  /** Is this spot in the masons' frame clear of every other road, r metres round? */
  clear(x, z, r) { const { M } = this; return this.x.city.clear(M.ox + M.bx + x * M.ca + z * M.sa, M.oz + M.bz - x * M.sa + z * M.ca, r, { skip: this.road }); }
  tree(x, z, k = 1) { const { M } = this; if (!this.clear(x, z, 5 * k)) return; M.tube(x, 0, z, 0.35 * k, 3 * k, 0x7a5a44, 6, 0.24 * k, { g: 0xff5fb0, g0: 0.5 }, false); M.ball(x, 4.6 * k, z, 3.4 * k, 2.2 * k, 3.2 * k, 0x3b8548, 7, 4, { g: 0xff5fb0, g0: 0.22 }); this.F.frame(M.ox + M.bx, M.oy, M.oz + M.bz, M.a); this.F.ball(x + 1.6 * k, 5.4 * k, z + 0.8, 2.2 * k, 1.6 * k, 2.2 * k, 0x4d9a52, 7, 4); }
  mast() { const { M } = this; let p = 2.6; for (let j = 0; j < 8; j++) { const y = j * 8, q = 2.6 - (j + 1) * 0.29; for (let i = 0; i < 3; i++) { const a = i * 2.094, b = a + 2.094; M.bar(Math.sin(a) * p, y, Math.cos(a) * p, Math.sin(a) * q, y + 8, Math.cos(a) * q, 0.16, j % 2 ? 0xffffff : 0xff4d3d); M.bar(Math.sin(a) * p, y, Math.cos(a) * p, Math.sin(b) * q, y + 8, Math.cos(b) * q, 0.08, j % 2 ? 0xffffff : 0xff4d3d); } p = q; if (j % 3 === 2) M.ball(0, y + 8, 0, 0.4, 0.4, 0.4, 0xff2a2a, 6, 4, { kind: NEON }); } M.tube(0, 64, 0, 0.1, 9, WHITE, 5, 0.04); M.ball(0, 73, 0, 0.4, 0.4, 0.4, 0xff2a2a, 6, 4, { kind: NEON }); }

  resort(c, q, rnd, pal, neon, neon2, name) {
    const { M, F, put } = this, front = FRONT.resort, bend = [9, 13, -7, 11, 6][(rnd() * 5) | 0], n = 9 + ((rnd() * 5) | 0);
    if (!this.fits(q.s, 1, front + 9 + Math.max(0, bend) * 0.6, q.w, 24)) return this.pocket(c, q, rnd);
    this.stand(q.s, 1, front, 0, 0.1); resort(M, F, put, { w: q.w, n, bend, pal, neon, neon2, name, rnd });
    // the drive: in at one end, past the door, out at the other; a pool of flowers in the middle. lim: how far the garden reaches at x
    const K = this.kerbline(c, q.s, 4.2), lim = (u) => { let z = 0, s = q.s, best = 1e9; for (const k of K) { const e = Math.abs(k[0] - u); if (e < best) { best = e; z = k[1]; s = k[2]; } } return [z, s]; };
    M.quad(-26, 0.08, 14.5, 26, 0.08, 14.5, 26, 0.08, 7.5, -26, 0.08, 7.5, 0xb9727a);
    for (const k of [-1, 1]) {
      const end = lim(k * 30)[0], z0 = lim(k * 26.4)[0], z1 = lim(k * 33.6)[0], [za, zb] = k > 0 ? [z0, z1] : [z1, z0]; M.quad(k * 30 - 3.6, 0.07, za + 1.4, k * 30 + 3.6, 0.07, zb + 1.4, k * 25 + 3.2, 0.09, 9, k * 25 - 3.2, 0.09, 9, 0xb9727a);
      for (let i = 0; i < 3; i++) put('royal', k * (23.6 - i * 0.6), 0, 19 + (i * (end - 23)) / 2, i, 0.92 + rnd() * 0.12); for (let i = 0; i < 3; i++) put('royal', k * (36 - i * 0.6), 0, 20 + (i * (end - 24)) / 2, i, 0.88 + rnd() * 0.12);
      for (let i = 0; i < 3; i++) if (rnd() < 0.7) put('classic', k * (30 + i * 3.4), 0.05, 21 + i, k * 0.2, 1, CARS[(rnd() * CARS.length) | 0]);
      const s1 = lim(k * 37)[1], s2 = lim(k * 46)[1]; const { ox, oy, oz, a } = M; this.curb(1, 5, 1, 0.9, 0x2f7a45, { s0: Math.min(s1, s2), s1: Math.max(s1, s2), step: 3, y: 0, g: 0x7dffb0, g0: 0.16 }); M.frame(ox + M.bx, oy, oz + M.bz, a);
    }
    const g = q.seed % 3; M.disc(0, 0.12, 26, 13, 0xf0dccb, 22, PAINT, neon, 0.3, 7); M.disc(0, 0.16, 26, 11.6, g ? 0x2ccbe0 : 0x4e9e4c, 22, g ? WATER : PAINT, 0, 0, 5.8);
    if (g) for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283, x = Math.sin(a) * 6.4, z = 26 + Math.cos(a) * 3; M.bar(x, 0.1, z, x * 0.55, 3.4, 26 + (z - 26) * 0.5, 0.05, 0xdff8ff, { kind: GLOSS, g: neon2, g0: 1, g1: 0.7 }); M.bar(x * 0.55, 3.4, 26 + (z - 26) * 0.5, 0, 0.6, 26, 0.05, 0xdff8ff, { kind: GLOSS, g: neon2, g0: 0.7, g1: 0.8 }); } else for (let i = 0; i < 13; i++) { const a = i * 2.4, e = 1.4 + i * 0.7; M.ball(Math.sin(a) * e, 0.2, 26 + Math.cos(a) * e * 0.5, 1.3, 1, 1.1, [0xff5f94, 0xffc44a, 0x3a8f54, 0xff7f5a][i % 4], 7, 3, { g: neon, g0: 0.4 }); }
    this.stand(q.s + (rnd() < 0.5 ? -8 : 8), 1, 6.4, 0, 0.1); gateSign(M, F, put, { pal, neon, neon2, name, rnd, style: (rnd() * 3) | 0 });
    for (const k of [-1, 1]) { this.stand(q.s + k * 40, 1, 8); for (let i = 0; i < 5; i++) M.ball((i - 2) * 2, 0.1, (i % 2) * 1.4, 1.2, 0.8 + rnd() * 0.5, 1.1, i % 2 ? 0x3f9656 : 0xff6f9f, 7, 3, { g: neon2, g0: 0.35 }); put('palm', 0, -0.1, -3, rnd() * 6, 1.05); }
  }

  /** The line `out` metres beyond the kerb near station s0, seen from where the masons stand: [x, z, station]. */
  kerbline(c, s0, out) { const { M } = this, L = []; for (let d = -66; d <= 66; d += 3) { const p = c.spot(s0 + d, 1, out), dx = p.x - M.ox - M.bx, dz = p.z - M.oz - M.bz; L.push([dx * M.ca - dz * M.sa, dx * M.sa + dz * M.ca, s0 + d]); } return L; }

  // ---- the left, on the ocean: promenade, park, sand, sea

  sands(c, kit) {
    const { M, F, put, x } = this, r = c.rnd, coast = (s) => this.shoreAt(s), wave = (s) => 19.4 + 1.7 * Math.sin(s * 0.045) + 0.6 * Math.sin(s * 0.13), night = 0xff5fb0;
    const pink = [0xffb9c8, 0xf9d9c4];
    this.strip(-1, 2.6, 3.5, WALK2, { lift: 0.07, g: 0x6fd8ff, g0: 0.3, g1: 0.2 });
    this.strip(-1, 3.5, (s) => wave(s) - 2.4, LAWN, { alt: LAWN2, lift: 0.1, ao1: 0.94 });
    this.strip(-1, (s) => wave(s) - 2.4, (s) => wave(s) + 2.2, pink[0], { step: 4, alt: pink[1], lift: 0.14, g: 0x59e0ff, g0: 0.35, g1: 0.7 });
    this.curb(-1, (s) => wave(s) + 2.6, 0.72, 0.5, CORAL, { step: 5, g: 0x59e0ff, g0: 0.8 }); this.curb(-1, (s) => wave(s) + 2.6, 0.1, 0.66, WHITE, { step: 5, y: 0.72, M: F }); this.curb(-1, (s) => wave(s) + 2.33, 0.07, 0.05, 0x35e0ff, { step: 5, y: 0.6, kind: NEON });
    const sand = (a, b, o) => this.strip(-1, a, b, SAND, { step: 10, alt: 0xf0dab4, lift: 0.12, ...o });
    sand((s) => wave(s) + 2.8, 34); sand(34, 48, { alt: 0xf7e6c6 }); sand(48, 62); sand(62, (s) => coast(s) - 28, { alt: 0xf7e6c6, rise: 0.18 }); sand((s) => coast(s) - 28, (s) => coast(s) - 15, { lift: 0.3 }); sand((s) => coast(s) - 15, (s) => coast(s) - 6, { lift: 0.32, ao1: 0.86 });
    this.strip(-1, (s) => coast(s) - 6, (s) => coast(s) + 3, 0xcfb189, { step: 10, lift: 0.3, kind: GLOSS, ao0: 1, ao1: 0.78 });
    this.sea.shore(c, [70, 78, 84, 90, 96, 102, 108, 114, 122, 134, 152, 180, 220, 270], 1);
    // coconut palms in the park, denser towards the promenade
    for (let s = c.s0 + 4; s < c.s1; s += 8.2) { const q = Math.round(s / 8.2) % 3, out = [6.4, 11.5, 15.2][q] + r() * 1.6; this.stand(s, -1, out); put('palm', 0, -0.05, 0, r() * 6.3, 0.82 + r() * 0.42); if (q === 0) { M.ball(0.9, 0.1, 0.3, 1.1, 0.75, 0.9, 0x3f8f52, 7, 3, { g: night, g0: 0.4 }); M.ball(-0.8, 0.1, -0.2, 0.9, 0.6, 0.8, r() < 0.5 ? 0xff5f94 : 0xffc44a, 6, 3, { g: night, g0: 0.4 }); } }
    for (let s = c.s0 + 14; s < c.s1; s += 26) { const p = c.spot(s, -1, 2.7); x.seats.add(c.slot, p.x, p.y + 0.1, p.z, p.h + Math.PI); }
    for (let s = c.s0 + 3; s < c.s1; s += 6) { const k = r(); if (k > 0.8) continue; this.stand(s, -1, wave(s) - 1.6 + r() * 3); put('walk', 0, 0.14, 0, k < 0.4 ? Math.PI / 2 : -Math.PI / 2, 0.94 + r() * 0.12, SHIRTS[(r() * SHIRTS.length) | 0]); }
    // a lifeguard tower in every chunk, no two the same
    const tower = c.s0 + 52 + (c.i % 3) * 18; this.stand(tower, -1, 57); this.guard(c.i);
    // beach clubs: parasols in the colours of a hotel
    const hues = [0xff5a8a, 0x2fc3d8, 0xffcf3a, 0xff7f45, 0x6ccf7a, 0x8d6bea, WHITE];
    for (let k = 0; k < 2; k++) { const s = c.s0 + 14 + k * 78 + (c.i % 2) * 8, hue = hues[(c.i * 2 + k * 3) % 7]; for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { if (Math.abs(s + i * 6 - tower) < 12 && j === 0 || r() < 0.07) continue; this.stand(s + i * 6, -1, 54 + j * 6.4); put('parasol', 0, 0.1, 0, Math.PI, 1, j === 1 ? WHITE : hue); if (r() < 0.55) put('lie', r() < 0.5 ? 1.05 : -1.05, 0.26, -0.2, Math.PI, 1, SHIRTS[(r() * SHIRTS.length) | 0]); } this.stand(s - 5, -1, 50); this.flag(hue); }
    for (let i = 0; i < 10; i++) { this.stand(c.s0 + r() * 160, -1, 28 + r() * 52); if (i % 2) { put('stand', 0, 0.12, 0, r() * 6, 1, SHIRTS[(r() * 10) | 0]); if (r() < 0.6) put('walk', 1.1, 0.12, 0.4, r() * 6, 0.98, SHIRTS[(r() * 10) | 0]); } else { M.quad(-0.5, 0.17, 1.2, 0.6, 0.17, 1.2, 0.6, 0.17, -1.2, -0.5, 0.17, -1.2, hues[(r() * 7) | 0]); put('lie', 0, 0, 0, 0, 1, SHIRTS[(r() * 10) | 0]); } }
    const it = c.i % 4; if (it === 0 || it === 2) this.volley(c, c.s0 + 118, r); if (it === 1) this.gym(c, c.s0 + 116, r); if (it === 3) this.kiosk(c, c.s0 + 128, r); if (it % 2) this.cats(c, c.s0 + 20 + r() * 30, r);
    for (const q of this.cross) if (q >= c.s0 && q < c.s1) { // a boardwalk through the sea oats at the end of every street
      this.strip(-1, 3.4, 60, WOOD, { s0: q - 1.4, s1: q + 1.4, step: 2.8, lift: 0.2 }); for (const k of [-1, 1]) { this.stand(q + k * 1.5, -1, 41); for (let i = 0; i < 9; i++) { F.tube(0, 0, 16 - i * 4, 0.07, 1.1, WOOD, 5, 0.07); if (i) F.bar(0, 0.95, 16 - i * 4, 0, 0.95, 20 - i * 4, 0.03, 0xf2ead8); } for (let i = 0; i < 8; i++) this.oats(k * (1.6 + r() * 3.4), 14 - i * 2.6, r); put('torch', k * 0.2, 0.1, 18, 0, 1); }
    }
    { const D = this.stand(c.s0 + 80, -1, coast(c.s0 + 80) + 46); void D; for (let i = -5; i <= 5; i++) M.ball(i * 15, 0.18 - M.oy, 0, 0.45, 0.45, 0.45, i % 2 ? 0xffffff : 0xff5a2a, 6, 4); for (let i = 0; i < 6; i++) { const X = (r() - 0.5) * 140, Z = 12 + r() * 24, col = hues[(r() * 6) | 0]; M.ball(X, 0.12 - M.oy, Z, 0.13, 0.2, 0.13, 0x8a5a3c, 6, 3); if (i % 2) for (let k = 0; k < 6; k++) { const a = k * 1.047, b = a + 1.047; M.bar(X + Math.sin(a) * 0.6, 0.16 - M.oy, Z + Math.cos(a) * 0.6, X + Math.sin(b) * 0.6, 0.16 - M.oy, Z + Math.cos(b) * 0.6, 0.2, k % 2 ? WHITE : col); } } }
    if (c.i % 3 === 0) { const p = c.spot(c.s0 + 60, -1, coast(c.s0 + 60) + 120 + r() * 60); this.pools.sail.add(c.slot, p.x, 0, p.z, p.h + r() * 1.4 - 0.7 + Math.PI, 1, 1, 1, 0, hues[(r() * 6) | 0]); } if (c.i % 3 === 1) { const p = c.spot(c.s0 + 100, -1, coast(c.s0 + 100) + 105 + r() * 70); this.pools.yacht.add(c.slot, p.x, 0, p.z, p.h + 2.2 + r(), 1.2, 1.2, 1.2, 0, 0xffffff); }
    void kit;
  }
  oats(x, z, r) { const { F } = this; for (let i = 0; i < 5; i++) { const a = r() * 6.28, q = 0.25 + r() * 0.4, h = 0.8 + r() * 0.6; F.quad(x - 0.09, 0, z, x + 0.09, 0, z, x + Math.cos(a) * q, h, z + Math.sin(a) * q, x + Math.cos(a) * q - 0.02, h, z + Math.sin(a) * q, 0x8fae5c, { ao0: 0.7, ao1: 1.15 }); F.quad(x + 0.09, 0, z, x - 0.09, 0, z, x + Math.cos(a) * q - 0.02, h, z + Math.sin(a) * q, x + Math.cos(a) * q, h, z + Math.sin(a) * q, 0xa8bd6a, { ao0: 0.7, ao1: 1.1 }); } }
  flag(color) { const { M } = this; M.tube(0, 0, 0, 0.05, 5.4, WHITE, 5, 0.035); for (let i = 0; i < 3; i++) { const a = i * 0.62, b = a + 0.62, f = (t) => 0.12 * Math.sin(t * 4); for (const s of [1, -1]) { const p = s > 0 ? [a, b] : [b, a]; M.quad(p[0], 4.3, f(p[0]), p[1], 4.3, f(p[1]), p[1], 5.3, f(p[1]), p[0], 5.3, f(p[0]), color); } } }

  /** Lifeguard towers. Local frame faces the road; the lookout faces the sea (-z). */
  guard(i) {
    const { M, F, put } = this, s = i % 7, [wall, roof, trim, neon] = [[0xff8fb2, 0xffe066, 0x35c4cf, 0xff2f9a], [0xffd84d, 0xff6b4a, 0xffffff, 0xff8a2a], [0x54cfd6, 0xff7fae, 0xffe9a8, 0x20dcff], [0xb08cf0, 0x6fe3c4, 0xffffff, 0xa65bff], [0xffffff, 0xff4f5e, 0x2f7fd8, 0xff4040], [0x8ee07a, 0xffb03a, 0xff5f94, 0x3dffb0], [0xff9c5a, 0x3f7fe0, 0xfff0c0, 0x28a0ff]][s], g = { g: neon, g0: 0.7, g1: 0.35 };
    for (const a of [-1.7, 1.7]) for (const b of [-1.5, 1.5]) { M.bar(a * 1.25, 0, b * 1.2, a, 2.3, b, 0.13, trim); M.bar(a * 1.2, 0.4, b * 1.15, -a, 2.2, b, 0.06, trim); }
    M.box(0, 2.3, 0, 5.6, 0.22, 5.2, trim, NONE, ''); M.neon(0, 2.34, 0, 5.7, 0.1, 5.3, neon, 'tu');
    for (const [x0, z0, x1, z1] of [[-2.7, 2.5, 2.7, 2.5], [-2.7, -2.5, 2.7, -2.5], [-2.7, -2.5, -2.7, 2.5], [2.7, -2.5, 2.7, 2.5]]) { for (const h of [2.95, 3.35]) M.bar(x0, h, z0, x1, h, z1, 0.05, WHITE); for (let k = 0; k <= 4; k++) M.bar(x0 + ((x1 - x0) * k) / 4, 2.5, z0 + ((z1 - z0) * k) / 4, x0 + ((x1 - x0) * k) / 4, 3.35, z0 + ((z1 - z0) * k) / 4, 0.045, WHITE); }
    const cabin = (R, y0, y1) => { M.wall(R, y0, y0 + 0.9, wall, g); M.wall(R, y0 + 0.9, y1, wall, { kind: W.ribbon, v0: 0.18, v1: 0.82, ...g }); };
    if (s === 0) { cabin(ring(3.6, 3.4, 0.7, { z: 1.7, bay: 1.8 }), 2.5, 4.9); for (let k = 0; k < 6; k++) M.box(0, 4.9 + k * 0.17, 0, 5 - k * 0.55, 0.18, 4.6 - k * 0.5, k % 2 ? wall : roof, NONE, ''); }
    else if (s === 1) { M.tube(0, 2.5, 0, 1.9, 2.4, wall, 10, 1.9, { kind: W.ribbon, bays: 6, v0: 0, v1: 1, ...g }, false); M.tube(0, 4.9, 0, 2.7, 1.5, roof, 10, 0.2); M.tube(0, 4.8, 0, 2.75, 0.14, trim, 10); }
    else if (s === 2) { cabin(ring(3.4, 3.2, 0, { z: 1.6, bay: 1.7 }), 2.5, 4.8); for (const k of [-1, 1]) { M.quad(k > 0 ? 0 : -2.7, k > 0 ? 6.4 : 4.7, 2.4, k > 0 ? 2.7 : 0, k > 0 ? 4.7 : 6.4, 2.4, k > 0 ? 2.7 : 0, k > 0 ? 4.7 : 6.4, -2.4, k > 0 ? 0 : -2.7, k > 0 ? 6.4 : 4.7, -2.4, roof); M.quad(-1.7, 4.8, k * 1.6, 1.7, 4.8, k * 1.6, 0.05, 5.95, k * 1.6, -0.05, 5.95, k * 1.6, wall); M.quad(1.7, 4.8, k * 1.6, -1.7, 4.8, k * 1.6, -0.05, 5.95, k * 1.6, 0.05, 5.95, k * 1.6, wall); } }
    else if (s === 3) { cabin(ring(3.6, 3.2, 1.5, { z: 1.6, bay: 1.8 }), 2.5, 4.9); const E = ring(5.2, 4.8, 2.3, { z: 2.4 }); M.wall(E, 4.9, 5.25, trim); M.roof(E, 5.25, roof); M.ball(0, 5.25, 0, 1.6, 0.9, 1.6, roof, 10, 3, NONE, 0); M.wall(ring(5.3, 4.9, 2.35, { z: 2.45 }), 5, 5.1, neon, { kind: NEON }); }
    else if (s === 4) { M.tube(0, 2.5, 0, 1.75, 3.1, wall, 12, 1.5, g, false); for (const y of [2.5, 3.72, 4.94]) M.tube(0, y, 0, 1.77 - (y - 2.5) * 0.08, 0.62, roof, 12, 1.72 - (y - 2.5) * 0.08, g, false); M.tube(0, 5.6, 0, 2.1, 0.2, trim, 12); M.tube(0, 5.8, 0, 1, 1.2, 0xffe3a8, 8, 1, { kind: LAMP }, false); M.tube(0, 7, 0, 1.4, 1, roof, 10, 0.1); }
    else if (s === 5) { cabin(ring(3.6, 3.2, 0, { z: 1.6, bay: 1.8 }), 2.5, 4.8); M.quad(-2.8, 4.6, 2.5, 2.8, 5.9, 2.5, 2.8, 5.9, -2.5, -2.8, 4.6, -2.5, roof); M.quad(2.8, 5.7, 2.5, -2.8, 4.4, 2.5, -2.8, 4.4, -2.5, 2.8, 5.7, -2.5, trim, { ao0: 0.7, ao1: 0.7 }); M.quad(-2.8, 4.4, 2.5, 2.8, 5.7, 2.5, 2.8, 5.9, 2.5, -2.8, 4.6, 2.5, neon, { kind: NEON }); M.quad(1.8, 4.8, 1.6, 1.8, 4.8, -1.6, 1.8, 5.5, -1.6, 1.8, 5.5, 1.6, wall); }
    else { cabin(ring(3.4, 3.2, 0.4, { z: 1.6, bay: 1.7 }), 2.5, 4.8); M.tube(0, 4.8, 0, 2.9, 0.2, trim, 14); for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI; M.bar(0, 5, 1.75, Math.cos(a) * 2.6, 5 + Math.sin(a) * 2.4, 1.75, 0.16, k % 2 ? roof : wall); } M.tube(0, 5, 0, 0.8, 0.6, roof, 10, 0.4); }
    for (let k = 0; k < 12; k++) M.box(3 + k * 0.36, 2.32 - k * 0.2, 1.4, 0.38, 0.1, 1.5, k % 2 ? trim : WHITE, NONE, ''); for (const z of [0.66, 2.14]) M.bar(2.8, 3.3, z, 7.3, 0.95, z, 0.05, trim); // ramp
    M.sign(0, 2.5, 2.56, 2.2, 0.5, word('OCEAN DR'), trim); M.box(-1.9, 2.75, 2.62, 0.6, 0.6, 0.1, 0xff6633, { kind: PAINT }, ''); M.tube(-2.4, 2.5, -2.3, 0.05, 6, WHITE, 5, 0.03); M.quad(-2.4, 7.5, -2.3, -0.9, 7.3, -2.2, -0.9, 8.2, -2.2, -2.4, 8.4, -2.3, roof); M.quad(-0.9, 7.3, -2.2, -2.4, 7.5, -2.3, -2.4, 8.4, -2.3, -0.9, 8.2, -2.2, roof);
    put('stand', 1.6, 2.5, -2, Math.PI, 1, 0xff4040); F.box(0, 0.05, 3.4, 0.8, 0.9, 0.5, 0xff5a4a); put('stand', 4.4, 0.05, 4, 1, 1, 0xff4040);
  }
  volley(c, s, r) {
    const { M, put } = this; for (let n = 0; n < 2; n++) {
      this.stand(s + n * 21, -1, 34.5); const line = 0x2f7fe0; for (const [x, z, w, d] of [[0, 8, 9, 0.12], [0, -8, 9, 0.12], [4.5, 0, 0.12, 16], [-4.5, 0, 0.12, 16]]) M.box(x, 0.12, z, w, 0.03, d, line, NONE, 'u');
      for (const k of [-1, 1]) M.tube(k * 5, 0, 0, 0.08, 2.7, n ? 0xff5a8a : 0xffd23a, 6, 0.08); M.box(0, 2.35, 0, 10, 0.1, 0.04, WHITE); M.box(0, 1.6, 0, 10, 0.07, 0.03, WHITE); for (let i = 0; i < 12; i++) M.box(-4.6 + i * 0.84, 1.62, 0, 0.03, 0.74, 0.02, 0xd8d8d8, NONE, 'ut'); for (let i = 0; i < 2; i++) M.box(0, 1.8 + i * 0.2, 0, 9.8, 0.025, 0.02, 0xd8d8d8, NONE, 'ut');
      for (const [x, z] of [[-2, 4], [2, 5.4], [-1.4, -3.6], [2.4, -5]]) put(r() < 0.5 ? 'walk' : 'stand', x + r(), 0.12, z + r(), z > 0 ? Math.PI : 0, 1, z > 0 ? 0xff5a8a : 0x30c4d8); M.ball(0.7, 3.6, 0.8, 0.14, 0.14, 0.14, 0xfff6c8, 6, 4);
    }
  }
  gym(c, s, r) {
    const { M, put } = this, P = [0x2fc3d8, 0xff5a8a, 0xffd23a]; this.stand(s, -1, 32); M.disc(0, 0.16, 0, 13, 0xe88f6a, 20, PAINT, 0xff7f5a, 0.4, 7.4);
    for (let i = 0; i < 4; i++) { const x = -9 + i * 5.4, c0 = P[i % 3]; for (const k of [0, 2.4]) M.tube(x + k, 0.1, 0, 0.08, 2.9, c0, 6, 0.08); M.bar(x, 2.9, 0, x + 2.4, 2.9, 0, 0.06, WHITE); if (i % 2) { for (const k of [0, 2.4]) M.tube(x + k, 0.1, -3, 0.08, 2.9, c0, 6, 0.08); for (let j = 0; j <= 5; j++) M.bar(x, 2.9, -j * 0.6, x + 2.4, 2.9, -j * 0.6, 0.045, WHITE); } else { M.box(x + 1.2, 0.5, 2.4, 0.5, 0.1, 1.6, 0x3a4a88); M.box(x + 1.2, 0.1, 2.4, 0.1, 0.4, 0.8, DARK); M.bar(x, 1.2, 3, x + 2.4, 1.2, 3, 0.05, 0xc8ced6); for (const k of [0, 2.4]) M.box(x + k, 0.95, 3, 0.12, 0.5, 0.5, DARK); } put('stand', x + 1.2, 0.12, r() * 1.2 + 0.4, r() * 6, 1.04, SHIRTS[(r() * 10) | 0]); }
    M.box(0, 0.1, -6.4, 9, 0.7, 0.5, P[1]); M.sign(0, 0.9, -6.2, 6, 1.4, word('BIKES'), 0x1d1830); M.box(0, 0.8, -6.45, 6.4, 1.6, 0.4, 0x1d1830);
  }
  kiosk(c, s, r) {
    const { M, F, put } = this, o = c.i % 2 ? [0xff7fa8, 0xffffff, 'Gelato', 0xff2f9a] : [0x40c8c8, 0xffe08a, 'TIKI BAR', 0x20dcff]; this.stand(s, -1, 27.5);
    M.box(0, 0, 0, 12, 0.25, 8, WOOD, { g: o[3], g1: 0.5 }, 'u'); M.box(0, 0.25, -1.4, 6.4, 2.7, 3, o[0], { g: o[3], g0: 0.8, g1: 0.4 }, 'u'); M.quad(-2.8, 1.25, 0.12, 2.8, 1.25, 0.12, 2.8, 2.5, 0.12, -2.8, 2.5, 0.12, WHITE, { kind: W.shop, uv: [0, 0.2, 2, 0.8] }); M.box(0, 1.12, 0.4, 6.2, 0.12, 0.7, WHITE); awning(M, -3.4, 3.4, 3.1, 0.1, 1.7, o[0], o[1], 0.6);
    M.box(0, 2.95, -1.4, 7.4, 0.22, 4, o[1], NONE, ''); M.neon(0, 2.98, -1.4, 7.5, 0.12, 4.1, o[3], 'tu'); M.box(0, 3.17, -0.4, 5, 1.3, 0.2, 0x1d1830); M.sign(0, 3.2, -0.28, 4.8, 4.8 / WIDE_ASPECT, word(o[2]), 0x1d1830); M.sign(0, 3.2, -0.52, 4.8, 4.8 / WIDE_ASPECT, word(o[2]), 0x1d1830, 2);
    for (const k of [-1, 1]) { put('parasolTable', k * 4.6, 0.25, 2.2, 0, 1, k > 0 ? o[0] : WHITE); put('sit', k * 4.6 - 0.8, 0.25, 2.2, Math.PI / 2, 1, SHIRTS[(r() * 10) | 0]); put('stand', k * 1.4, 0.25, 1.5, Math.PI, 1, SHIRTS[(r() * 10) | 0]); lights(F, k * 3.7, 3.1, 0.4, k * 6, 2.8, 4, 0.5); F.tube(k * 6, 0, 4, 0.05, 2.9, WOOD, 5); } lights(F, -6, 2.8, 4, 6, 2.8, 4, 0.9);
  }
  /** Catamarans drawn up on the sand with their sails up. */
  cats(c, s, r) { const { M } = this; for (let i = 0; i < 4; i++) { this.stand(s + i * 5, -1, 76 + (i % 2) * 2, 0.5 + r() * 0.3); const col = [0xff5a5a, 0xffcf3a, 0x2fc3d8, 0x8d6bea][i]; for (const k of [-1, 1]) M.bar(k * 1.1, 0.4, -2.6, k * 1.1, 0.45, 2.6, 0.24, col); M.box(0, 0.6, 0, 2.3, 0.06, 2, DARK); M.tube(0, 0.6, 0.6, 0.05, 7.4, 0xe0e4e8, 5, 0.04); for (let j = 0; j < 5; j++) { const y = 1.4 + j * 1.25, w0 = 2.5 * (1 - j / 5.4), w1 = 2.5 * (1 - (j + 1) / 5.4), co = j % 2 ? WHITE : col; M.quad(0, y, 0.5, 0.3, y, 0.5 - w0, 0.3, y + 1.25, 0.5 - w1, 0, y + 1.25, 0.5, co); M.quad(0.3, y, 0.5 - w0, 0, y, 0.5, 0, y + 1.25, 0.5, 0.3, y + 1.25, 0.5 - w1, co); } } }

  // ---- the left, on the bay: lawn, promenade, sea wall, boats

  bay(c, kit) {
    const { M, F, put, x } = this, r = c.rnd, top = 3.12, edge = (s) => this.shoreAt(s) - 1.2, inner = (s) => edge(s) - 5.4, belle = kit === 'belle', green = kit !== 'marina', o = { level: top };
    this.strip(-1, 2.6, 3.5, WALK2, { lift: 0.07, g: 0x6fd8ff, g0: 0.3, g1: 0.2 });
    this.strip(-1, 3.5, 16, LAWN, { alt: LAWN2, lift: 0.1 }); this.strip(-1, 16, inner, green ? LAWN2 : 0xe2d2bf, { alt: green ? LAWN : 0xead9c6, g: WARM, g0: green ? 0 : 0.2, g1: green ? 0.12 : 0.42, ...o });
    this.strip(-1, inner, edge, WOOD, { ...o, lift: 0.14, step: 4, alt: 0xc89a6e, g: 0xffb066, g0: 0.3, g1: 0.5 });
    this.curb(-1, edge, 0.4, 0.5, 0xf4ece2, { level: top }); this.curb(-1, (s) => edge(s) + 0.2, 5.2, 0.3, 0xcdbfb2, { level: -2.1 }); this.curb(-1, (s) => edge(s) + 0.38, 0.1, 0.05, belle ? 0x35e0ff : 0xff5fb0, { level: top, y: -0.35, kind: NEON });
    this.sea.shore(c, [this.lo(c) - 4, 50, 58, 66, 76, 90, 110, 140, 180, 230], 0);
    for (let s = c.s0 + 6; s < c.s1; s += 13) { this.stand(s, -1, 6.4); put('royal', 0, 0, 0, r() * 6, 0.92 + r() * 0.16); M.ball(1.6, 0.05, 0, 1.2, 0.8, 1, r() < 0.5 ? 0xff5f94 : 0x3f8f52, 7, 3, { g: 0xff5fb0, g0: 0.4 }); M.ball(-1.4, 0.05, 0.2, 1, 0.65, 0.9, 0x357e48, 6, 3, { g: 0xff5fb0, g0: 0.4 }); }
    for (let s = c.s0 + 10; s < c.s1; s += 20) { this.stand(s, -1, inner(s) - 1.6); M.oy = top; put('palm', 0, 0, 0, r() * 6, 0.8 + r() * 0.35); if (!c.free(s, -1, inner(s) - 1.6, 5)) continue; M.box(5, 0, 0.4, 0.14, 3.6, 0.14, DARK); M.ball(5, 3.8, 0.4, 0.26, 0.26, 0.26, 0xffdca8, 6, 4, { kind: LAMP }); if (r() < 0.7) { this.stand(s + 6, -1, inner(s) + 2.6); M.oy = top; put('walk', 0, 0.14, 0, r() < 0.5 ? 1.57 : -1.57, 1, SHIRTS[(r() * 10) | 0]); } }
    for (let s = c.s0 + 16; s < c.s1; s += 40) { const p = c.spot(s, -1, 2.7); x.seats.add(c.slot, p.x, p.y + 0.1, p.z, p.h + Math.PI); }
    const berth = (s, far, big) => { // a finger pier with a boat on each side
      const e = edge(s) + 0.6; if (!c.free(s, -1, e + far + 6, 9, 4, true)) return;
      this.stand(s, -1, e); M.oy = F.oy = 0; M.box(0, 0.75, -far / 2, 2.2, 0.22, far, WOOD, { g: 0xffb066, g1: 0.4 }, ''); M.quad(-1, 0.95, 0.4, 1, 0.95, 0.4, 1, 0.95, -0.2, -1, 0.95, -0.2, WOOD); for (let z = 3; z <= far; z += 6) for (const k of [-1, 1]) { M.tube(k * 1.15, -2, -z, 0.16, 4, 0xd8cfc4, 6, 0.16); M.tube(k * 1.15, 2, -z, 0.17, 0.12, 0x35e0ff, 6, 0.17, { kind: NEON }); }
      for (const k of [-1, 1]) { const t = r(); if (t < 0.12) continue; if (big ? t < 0.6 : t < 0.3) put('yacht', k * 4.7, 0, -far * 0.55, k > 0 ? 0 : 0, 0.82 + r() * 0.26, HULLS[(r() * HULLS.length) | 0]); else put('moored', k * 3.8, 0, -far * 0.52, Math.PI, 0.9 + r() * 0.3, WHITE); }
    };
    if (kit === 'marina') { for (let s = c.s0 + 11; s < c.s1 - 4; s += 17) berth(s, 19 + ((s * 7) % 5), r() < 0.7); this.waterfront(c, r, edge, top);
      for (let s = c.s0 + 8; s < c.s1; s += 16) { if (!c.free(s, -1, 12.5, 2)) continue; this.stand(s, -1, 12.5); M.oy = top; this.flag([0xff5a8a, 0x2fc3d8, 0xffcf3a, 0xff7f45, 0x8d6bea][Math.round(s / 16) % 5]); }
      for (const d of [6, 14, 82, 90]) { const s = c.s0 + d, o = 20 + r() * 4; if (r() < 0.25 || !c.free(s, -1, o, 5, 4)) continue; this.stand(s, -1, o, 0.5 + r() * 0.3); M.oy = top; this.skiff(0, 0.75, 0, [0xffffff, 0xff6f91, 0x35c4cf, 0xffd45e, 0x3f5fc0][(r() * 5) | 0]); M.box(0, 0.45, -0.4, 1.7, 0.14, 5.4, 0x9aa4b2, NONE, ''); for (const k of [-1, 1]) M.wheel(k * 0.95, 0.34, -0.9, 0.34, 0.2, 0x17171d, 0xe8e8ee, 10); }
    }
    else if (kit === 'resort') { for (const s of [c.s0 + 30, c.s0 + 118]) berth(s, 20, true); this.poolDeck(c, r, top); }
    else { if (c.s0 > 2880) for (const s of [c.s0 + 40, c.s0 + 110]) berth(s, 20, true); this.park(c, r, top, edge); }
    { const s = c.s0 + 70, out = edge(s) + 95 + r() * 90; if (c.free(s, -1, out, 14, 30, true)) { const p = c.spot(s, -1, out); (c.i % 2 ? this.pools.sail : this.pools.yacht).add(c.slot, p.x, 0, p.z, p.h + r() * 6, 1.1, 1.1, 1.1, 0, HULLS[(r() * HULLS.length) | 0]); } }
  }
  lo(c) { let m = 999; for (const v of this.coast) if (v < m) m = v; return m; void c; }
  /** Sunset Harbour: bars on the boardwalk and racks of boats. */
  waterfront(c, r, edge, top) {
    const { M, F, put } = this;
    for (let k = 0; k < 2; k++) {
      const s = c.s0 + 40 + k * 80, out = Math.min(26, edge(s) - 17), kind = (c.i + k * 2) % 4, [neon, neon2] = NEONS[(c.i * 3 + k) % NEONS.length]; if (!c.free(s, -1, out, 10, 12)) continue;
      this.stand(s, -1, out); M.oy = F.oy = top; const pal = PAL[(c.i * 5 + k * 3) % PAL.length];
      if (kind === 0 || kind === 2) { // thatched bar under strings of bulbs
        M.box(0, 0, 0, 24, 0.3, 15, WOOD, { g: WARM, g1: 0.6 }, 'u'); M.box(0, 0.3, 0, 8, 1.1, 5, kind ? 0x9c6b45 : pal.accent, { g: WARM, g0: 0.8, g1: 0.8 }, 'u'); M.box(0, 1.4, 0, 8.6, 0.12, 5.6, 0xf6e6cf); M.box(0, 1.5, 0, 2.6, 1.5, 1.4, 0x5a3c2a, { g: 0xff9a50, g0: 0.9, g1: 0.9 }, 'u'); for (const a of [-3.8, 3.8]) for (const b of [-2.3, 2.3]) M.tube(a, 1.4, b, 0.13, 2.1, 0x8a6240, 6, 0.13);
        M.tube(0, 3.3, 0, 6.6, 1.1, 0xc79a5a, 10, 4.2, { ao0: 0.85 }, false); M.tube(0, 4.3, 0, 4.5, 2.2, 0xd6ab68, 10, 0.2); M.tube(0, 3.22, 0, 6.6, 0.12, neon, 10, 6.6, { kind: NEON }, false);
        for (const [a, b] of [[-11, 6.6], [11, 6.6], [-11, -6.6], [11, -6.6]]) { M.tube(a, 0, b, 0.09, 4, DARK, 5, 0.09); lights(F, a, 3.9, b, a * 0.4, 3.9, b * 0.4, 0.5); } lights(F, -11, 3.9, 6.6, 11, 3.9, 6.6, 1); lights(F, -11, 3.9, -6.6, 11, 3.9, -6.6, 1);
        for (const a of [-9, -6.4, 6.4, 9]) for (const b of [-4.4, 0, 4.4]) { put('parasolTable', a, 0.3, b, r() * 6, 1, r() < 0.5 ? pal.accent : 0xffffff); if (r() < 0.7) put('sit', a + 0.8, 0.28, b, -1.57, 1, SHIRTS[(r() * 10) | 0]); } for (let i = 0; i < 5; i++) put('stand', -3.2 + i * 1.6, 0.3, 3.4, Math.PI, 1, SHIRTS[(r() * 10) | 0]);
        M.box(0, 3.9, 6.7, 6, 1.5, 0.2, 0x1d1830); M.sign(0, 3.95, 6.82, 5.6, 5.6 / WIDE_ASPECT, word(kind ? 'TIKI BAR' : 'SUNSET MARINA'), 0x1d1830); M.sign(0, 3.95, 6.58, 5.6, 5.6 / WIDE_ASPECT, word(kind ? 'TIKI BAR' : 'SUNSET MARINA'), 0x1d1830, 2);
      } else if (kind === 1) { // dry stack: motor boats on shelves
        for (let i = 0; i < 6; i++) { const X = -11.5 + i * 4.6; for (const z of [-4, 0, 4]) M.box(X, 0, z, 0.3, 11, 0.3, 0x3f7fd8); if (i < 5) for (let j = 0; j < 3; j++) { M.box(X + 2.3, 0.6 + j * 3.4, -3.4, 4.6, 0.2, 0.24, 0xffc04a); M.box(X + 2.3, 0.6 + j * 3.4, 3.4, 4.6, 0.2, 0.24, 0xffc04a); if (r() < 0.9) this.skiff(X + 2.3, 1 + j * 3.4, 0, [0xffffff, 0xff6f91, 0x35c4cf, 0xffd45e, 0x3f5fc0][(r() * 5) | 0]); } }
        M.box(0, 11, 0, 24.4, 0.35, 10, 0xf4f1ec, NONE, ''); M.neon(0, 11.05, 0, 24.5, 0.18, 10.1, neon, 'tu'); M.box(0, 11.4, 4.6, 14, 3.5, 0.3, 0x1d1830, NONE, 'u'); M.sign(0, 11.5, 4.78, 13, 13 / WIDE_ASPECT, word('SUNSET MARINA'), 0x1d1830); M.sign(0, 11.5, 4.42, 13, 13 / WIDE_ASPECT, word('SUNSET MARINA'), 0x1d1830, 2);
      } else { // clubhouse
        const R = ring(20, 11, 4, { z: 5.5, bay: 2.8 }); M.wall(R, 0, 4, pal.wall, { kind: W.lobby, g: WARM, g0: 0.6, g1: 0.5 }); const E = ring(24, 15, 6, { z: 7.5 }); M.wall(E, 4, 4.4, pal.trim); M.roof(E, 4.4, WOOD); M.ledge(R, E, 4, pal.trim, false, { ao0: 0.65, g: WARM, g0: 0.7 }); M.wall(ring(24.1, 15.1, 6.05, { z: 7.55 }), 4.12, 4.26, neon, { kind: NEON }); const R2 = ring(12, 7, 3, { z: 3, bay: 2.4 }); M.wall(R2, 4.4, 7.6, pal.wall, { kind: W.ribbon, g: neon2, g0: 0.7, g1: 0.2 }); const T = ring(15, 10, 4.4, { z: 4.6 }); M.wall(T, 7.6, 7.95, pal.trim); M.roof(T, 7.95, pal.trim); M.wall(ring(15.1, 10.1, 4.45, { z: 4.65 }), 7.7, 7.84, neon2, { kind: NEON });
        for (const X of [-9, -5, 5, 9]) put('parasolTable', X, 4.4, 5.6, r() * 6, 1, pal.accent); M.tube(0, 7.9, -1, 0.14, 9, 0xf4f1ec, 6, 0.08); M.box(0, 13, -1, 4.6, 0.09, 0.09, 0xf4f1ec); M.sign(0, 8.2, 3.6, 8, 8 / WIDE_ASPECT, word('La Fontana'), 0x1d1830); M.box(0, 8.1, 3.42, 8.4, 2.1, 0.3, 0x1d1830);
      }
    }
  }
  skiff(x, y, z, color) { const { M } = this; M.loft([[-3.2, 0.95, 0.9], [0, 1.05, 0.95], [2, 0.8, 1.05], [3.4, 0.05, 1.2]].map(([q, w, h]) => [[x - w, y + h, z + q], [x - w * 0.7, y + 0.15, z + q], [x + w * 0.7, y + 0.15, z + q], [x + w, y + h, z + q]]), color, { kind: GLOSS }); M.quad(x - 0.9, y + 0.85, z - 3, x + 0.9, y + 0.85, z - 3, x + 0.7, y + 0.95, z + 1.9, x - 0.7, y + 0.95, z + 1.9, 0xf4ece0); M.box(x, y + 0.9, z - 0.4, 1, 0.7, 0.9, WHITE, NONE, 'u'); M.box(x, y + 0.3, z - 3.4, 0.4, 1.2, 0.5, 0x22242e); }

  /** Collins Avenue, bay side: the resorts' pools, cabanas and lawns. */
  poolDeck(c, r, top) {
    const { M, F, put } = this;
    for (let k = 0; k < 2; k++) {
      const s = c.s0 + 42 + k * 78, out = 27; if (!c.free(s, -1, out, 13, 6) || this.shoreAt(s) < 42) continue;
      const [neon, neon2] = NEONS[(c.i * 2 + k) % NEONS.length], hue = [0xff5a8a, 0x2fc3d8, 0xffcf3a, 0xff7f45, 0xffffff][(c.i + k * 2) % 5], shape = (c.i + k) % 3; this.stand(s, -1, out); M.oy = F.oy = top;
      M.box(0, 0, 0, 60, 0.22, 20, 0xf2dfd0, { g: 0x35d8ff, g1: 0.35 }, 'u'); const P = shape === 0 ? ring(30, 9, 4.4, { z: 4.5 }) : shape === 1 ? ring(22, 11, 5.4, { x: -4, z: 5.5 }) : ring(34, 7, 1, { z: 3.5 }); M.wall(P, 0.22, 0.34, 0xffffff); M.roof(P, 0.33, 0x2fd0e4, WATER); if (shape === 1) { const Q = ring(10, 8, 3.9, { x: 11, z: 4 }); M.wall(Q, 0.22, 0.35, 0xffffff); M.roof(Q, 0.34, 0x2fd0e4, WATER); }
      for (let i = 0; i < 9; i++) { const X = -26 + i * 6.5; if (i % 3 !== 1) put('cabana', X, 0.2, -8, 0, 1, i % 2 ? hue : 0xffffff); if (Math.abs(X) > 18) put('parasol', X, 0.2, 5, 0, 1, hue); if (i % 2) put('parasol', X, 0.2, 7.8, Math.PI, 1, i % 4 === 1 ? hue : 0xffffff); if (r() < 0.5) put('lie', X + 1.05, 0.36, 7.6, 0, 1, SHIRTS[(r() * 10) | 0]); if (r() < 0.4) put('stand', X, 0.22, -5, r() * 6, 1, SHIRTS[(r() * 10) | 0]); }
      for (const X of [-22, -9, 9, 22]) put('palm', X, 0.1, -5.6, r() * 6, 0.72 + r() * 0.2); for (const X of [-29, 29]) for (const Z of [-9, 9]) put('torch', X, 0.2, Z, 0, 1.1); hedge(M, -30, 10.6, 30, 10.6, 0.9); void neon; void neon2;
      if (k) { const a = -30, b = 30; for (const X of [a, 0, b]) F.tube(X, 0.2, 9.4, 0.06, 4, DARK, 5); lights(F, a, 4.1, 9.4, 0, 4.1, 9.4, 1.1, hue); lights(F, 0, 4.1, 9.4, b, 4.1, 9.4, 1.1, hue); }
    }
  }

  /** South Pointe: lawns, winding path, light pylons. */
  park(c, r, top, edge) {
    const { M, put } = this, path = (s) => 21 + 4 * Math.sin(s * 0.052); this.strip(-1, (s) => path(s) - 1.7, (s) => path(s) + 1.7, 0xf6e2d2, { step: 4, alt: 0xffc9d0, level: top, lift: 0.08, g: 0x59e0ff, g0: 0.5, g1: 0.5 });
    for (let s = c.s0 + 8; s < c.s1; s += 14) { const o = 12 + r() * 22; if (Math.abs(o - path(s)) < 2.6 || o > edge(s) - 9) continue; this.stand(s, -1, o); M.oy = top; const t = r(); if (t < 0.45) put('palm', 0, 0, 0, r() * 6, 0.9 + r() * 0.4); else if (t < 0.75) { if (c.free(s, -1, o, 4)) this.tree(0, 0, 0.9 + r() * 0.4); } else M.ball(0, 0, 0, 5, 1.3, 4, LAWN2, 10, 3, NONE, 0); }
    for (let s = c.s0 + 20; s < c.s1; s += 40) { this.stand(s, -1, path(s) + 3.4); M.oy = top; if (!this.clear(0, 0, 4)) continue; const hue = [0xff3fa0, 0x28e0ff, 0xa65bff, 0xff9a3c][Math.round(s / 40) % 4]; M.tube(0, 0, 0, 0.42, 9, 0xffffff, 8, 0.3, { g: hue, g0: 1, g1: 0.8 }, false); for (let i = 0; i < 6; i++) M.tube(0, 2.2 + i * 1.15, 0, 0.5, 0.42, hue, 8, 0.5, { kind: NEON }); M.tube(0, 9, 0, 0.7, 0.3, 0xffffff, 8, 0.7); }
    for (let i = 0; i < 8; i++) { const s = c.s0 + r() * 160; this.stand(s, -1, path(s) + (r() - 0.5) * 2.4); M.oy = top; put('walk', 0, 0.1, 0, r() < 0.5 ? 1.57 : -1.57, 1, SHIRTS[(r() * 10) | 0]); }
  }

  // ---- one of a kind

  landmarks(c) {
    const at = (s) => s >= c.s0 && s < c.s1, { M, F, put } = this;
    if (at(2230)) { // the fishing pier, straight out from the point
      const s = 2230, e = this.shoreAt(s) - 3; this.stand(s, -1, e); M.oy = F.oy = 0; const L = 120, y = 3.2; M.box(0, y, -L / 2, 6, 0.4, L, WOOD, { g: WARM, g1: 0.5 }, ''); M.box(0, y, -L - 7, 18, 0.4, 16, WOOD, { g: WARM, g1: 0.5 }, '');
      for (let z = 6; z < L; z += 12) for (const k of [-1, 1]) { M.tube(k * 2.6, -4, -z, 0.28, 7.4, 0xcfc4b8, 7, 0.28); M.box(k * 2.8, y + 0.4, -z, 0.14, 4, 0.14, DARK); M.ball(k * 2.8, y + 4.6, -z, 0.3, 0.3, 0.3, 0xffdca8, 6, 4, { kind: LAMP }); M.neon(k * 3.02, y + 0.1, -z, 0.06, 0.16, 8, z % 24 ? 0x35e0ff : 0xff4fa8, ''); }
      for (const k of [-1, 1]) { for (const h of [0.75, 1.2]) M.box(k * 2.9, y + h, -L / 2, 0.08, 0.08, L, WHITE, NONE, ''); for (let z = 2; z < L; z += 3) F.box(k * 2.9, y + 0.4, -z, 0.06, 0.8, 0.06, WHITE); M.box(k * 8.9, y + 1.1, -L - 7, 0.1, 0.1, 16, WHITE, NONE, ''); }
      M.tube(0, y + 0.4, -L - 7, 5, 3, 0xffffff, 12, 5, { kind: W.lobby, bays: 9, v1: 1, g: WARM, g0: 0.5, g1: 0.5 }, false); M.tube(0, y + 3.4, -L - 7, 7.4, 0.3, 0xffffff, 12); M.tube(0, y + 3.46, -L - 7, 7.5, 0.16, 0xff3fa0, 12, 7.5, { kind: NEON }, false); M.tube(0, y + 3.7, -L - 7, 6.6, 3.2, 0xff8f6a, 12, 0.6); M.tube(0, y + 6.9, -L - 7, 0.6, 1.4, 0xffe3a8, 8, 0.6, { kind: LAMP }); for (let i = 0; i < 6; i++) put('stand', (i % 2 ? 2 : -2), y + 0.4, -14 - i * 16, i % 2 ? 1.57 : -1.57, 1, SHIRTS[i]);
    }
    if (at(2400)) { // the lookout: a white lighthouse with a ramp winding round it
      this.stand(2400, -1, 25); M.oy = F.oy = 3.12; const H = 24; M.tube(0, 0, 0, 10, 0.5, 0xf4e4d6, 20, 10, { g: 0x59e0ff, g1: 0.5 }); M.tube(0, 0.5, 0, 3.6, H, 0xffffff, 16, 2.3, { ao0: 0.92, g: 0xff4fa8, g0: 1, g1: 0.25 }, false); for (const [a, b] of [[4, 7.4], [11, 14.4], [18, 21.4]]) M.tube(0, 0.5 + a, 0, 3.62 - (1.3 * a) / H, b - a, 0xff7f9f, 16, 3.62 - (1.3 * b) / H, { g: 0xff4fa8, g0: 0.8, g1: 0.5 }, false);
      let p = null; for (let i = 0; i <= 64; i++) { const a = i * 0.36, y = 0.6 + (i / 64) * (H - 3), q = 5.6 - (i / 64) * 1.5, P = [Math.sin(a) * 3.4, y, Math.cos(a) * 3.4], Q = [Math.sin(a) * q, y, Math.cos(a) * q]; if (p) { M.quad(...p[1], ...Q, ...P, ...p[0], 0xf0e2d6); M.quad(...p[0], ...P, ...Q, ...p[1], 0xe0d0c4, { ao0: 0.7, ao1: 0.7 }); const up = (v, h) => [v[0], v[1] + h, v[2]]; M.quad(...p[1], ...Q, ...up(Q, 0.9), ...up(p[1], 0.9), 0xbfe6ea, { kind: GLOSS }); M.quad(...Q, ...p[1], ...up(p[1], 0.9), ...up(Q, 0.9), 0xbfe6ea, { kind: GLOSS }); M.quad(...up(p[1], -0.12), ...up(Q, -0.12), ...Q, ...p[1], i % 16 < 8 ? 0x35e0ff : 0xff4fa8, { kind: NEON }); } p = [P, Q]; }
      M.tube(0, H, 0, 4.6, 0.4, 0xffffff, 16, 4.6); M.tube(0, H + 0.1, 0, 4.7, 0.18, 0x35e0ff, 16, 4.7, { kind: NEON }, false); M.tube(0, H + 0.4, 0, 1.9, 3, 0xfff0c0, 10, 1.9, { kind: LAMP }, false); for (let i = 0; i < 8; i++) M.box(Math.sin(i * 0.785) * 1.95, H + 0.4, Math.cos(i * 0.785) * 1.95, 0.14, 3, 0.14, 0xffffff); M.tube(0, H + 3.4, 0, 2.7, 1.8, 0xff5f83, 12, 0.2); M.tube(0, H + 5.2, 0, 0.07, 2.4, 0xffffff, 5, 0.03);
    }
    if (at(6900) || at(1640)) this.arch(c, at(6900) ? 6900 : 1640);
  }
  /** OCEAN DRIVE over the road, on two art deco pylons. */
  arch(c, s) {
    const { M } = this, { road } = c; let y = 0; if (road.openAt(s)) return;
    for (const k of [-1, 1]) { this.stand(s, k, 1.5); y = M.oy; for (const [w, h, col] of [[2.2, 1.2, 0xffffff], [1.7, 9.6, 0xffb3c8], [1.2, 11, 0xffffff]]) M.box(0, 0, 0, w, h, w, col, { g: 0xff3fa0, g0: 1, g1: 0.4 }, 'u'); for (const z of [-0.87, 0.87]) for (const x of [-0.5, 0, 0.5]) M.neon(x * k, 1.4, z, 0.1, 8, 0.06, x ? 0x35e0ff : 0xff3fa0, 'u'); for (const x of [-0.87, 0.87]) M.neon(x, 1.4, 0, 0.06, 8, 0.12, 0xff3fa0, 'u'); M.ball(0, 11.6, 0, 0.7, 0.7, 0.7, 0x35e0ff, 10, 6, { kind: NEON }); }
    const L = road.wallAt(s, -1) + 1.5, R = road.wallAt(s, 1) + 1.5, p = road.toWorld(s, (R - L) / 2, {}), span = L + R; M.frame(p.x, y, p.z, p.h + Math.PI);
    const n = 14; let q = null; for (let i = 0; i <= n; i++) { const t = (i / n) * 2 - 1, X = (t * span) / 2, Y = 8.6 + 1.5 * (1 - t * t); if (q) { M.bar(q[0], q[1], 0, X, Y, 0, 0.26, 0xffffff); for (const z of [-0.3, 0.3]) M.bar(q[0], q[1] + 0.2, z, X, Y + 0.2, z, 0.07, i % 2 ? 0xff3fa0 : 0x35e0ff, { kind: NEON }); } q = [X, Y]; }
    const w = 7.4, h = w / WIDE_ASPECT; M.box(0, 7.6, 0, w + 0.6, h + 0.5, 0.36, 0x1d1830, NONE, ''); M.sign(0, 7.85, 0.2, w, h, word('OCEAN DR'), 0x1d1830); M.sign(0, 7.85, -0.2, w, h, word('OCEAN DR'), 0x1d1830, 2); M.neon(0, 7.55, 0, w + 0.7, 0.12, 0.44, 0xff3fa0, 't'); M.neon(0, h + 8.1, 0, w + 0.7, 0.12, 0.44, 0x35e0ff, 'u');
  }

  tick(time, cam) {
    this.mat.uT.value = time;
    this.sea.tick(time, cam);
  }
  dispose() { this.sea.dispose(); }
}
const NONE = {};
const CARS = [0xff7f9f, 0x5fd0d2, 0xf7f3ea, 0xffd45e, 0xe8483f, 0x9fd4ff, 0x8fe0b0, 0xc9a6ff, 0x2c3350, 0xff9a5a];
const HULLS = [0xffffff, 0xffffff, 0xeef4ff, 0xffe9ee];
void hash; void WIDES;
