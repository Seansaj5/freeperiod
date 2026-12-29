// The street along the Riverwalk: what stands on the pavements between the towers, and the park in the bend.
import { ADS, CELLS } from './fl-city-art.js';
import { CARS, CROSS, river } from './fl-city-town.js';
import { S, pick } from './west-site.js';

const TERRACES = [[-1, 3562, 3604], [-1, 3682, 3736], [-1, 3856, 3898], [1, 3526, 3566], [1, 3736, 3776], [1, 3786, 3828], [1, 4090, 4130], [1, 4142, 4184]];

const CLOTH = [0xe8735a, 0x2f9a9c, 0xf2e6cc, 0xe0b04a, 0x2f5f9a], FLOWER = [0xe8407a, 0xf0a03a, 0xffffff, 0x9a5ae0, 0xff6a4a], SHIRTS = [0xf4f0e6, 0x7fb8d8, 0xe8c45a, 0xd8574a, 0x8fc0a0, 0x3a68a0];
export class Walk {
  constructor(kit) { this.kit = kit; }
  fill(t, c) {
    const a = Math.max(c.s0, 3520), b = Math.min(c.s1, 4376), r = t.rnd, clear = (s) => CROSS.every((q) => Math.abs(s - q) > 9);
    for (const side of [-1, 1]) {
      for (let k = Math.ceil((a - 9) / 13); k * 13 + 6 < b; k++) { // royal palms in pairs, between them planters, flags and seats
        const s = k * 13 + 6; if (s < a || !clear(s) || c.road.isDeck(s)) continue;
        t.pad(s, side, 1.55, 1.7, 1.7, 0.18, 0x5a4636, S.SAND); { const p = t.put('royal', s, side, 1.55, { dy: 0.1, turn: r() * 6.28, k: 0.82 + r() * 0.12 }); if (k % 2) t.wind(p, 'royal'); } t.dot(s, side, 2.3, 0.5, 0xffd9a0, 0.5);
        const m = s + 6.5, h = r(); if (!clear(m) || m > b) continue;
        if (k % 4 === 1) { const p = t.put('rw_lamp', m, side, 1.5, { dy: 0.15, turn: Math.PI / 2 }); for (const e of [0, Math.PI]) t.board(p, CELLS['flag' + (((k >> 2) + (side > 0 ? 2 : 0)) % 5)], 0.31, 1.9, e ? 0.01 : 0.03, 0.48, 1.0, { turn: e, glow: 0.35 }); }
        else if (h < 0.3) { t.put('planter', m, side, 1.4, { dy: 0.15, tint: pick(CLOTH, r()) }); t.put('planter', m + 1.5, side, 1.4, { dy: 0.15, tint: pick(CLOTH, r()) }); } else if (h < 0.55) t.put('bench', m, side, 1.7, { dy: 0.15, turn: Math.PI });
        else if (h < 0.7) { t.put('bin', m, side, 1.0, { dy: 0.15 }); t.put('hydrant', m + 2.4, side, 0.8, { dy: 0.15 }); } else if (h < 0.85) for (let i = 0; i < 4; i++) t.put(i % 3 ? 'scooter' : 'bike', m + i * 0.7, side, 1.3, { dy: 0.15, turn: 1.4, tint: pick(CARS, r()) }); else { t.put('newsbox', m, side, 1, { dy: 0.15, tint: 0xd0302c }); t.put('newsbox', m + 0.6, side, 1, { dy: 0.15, tint: 0x2f5fa8 }); t.put('newsbox', m + 1.2, side, 1, { dy: 0.15, tint: 0xe0b03a }); }
      }
      if (b > 4380 - 10 && c.s0 < 4380) continue;
    }
    // terraces in front of the shops
    for (const [side, s0, s1] of TERRACES) for (let s = s0; s < s1; s += 4.6 + r() * 2) {
      if (s < a || s > b) continue; const p = t.put('cafe_set', s, side, 3.7, { dy: 0.15, turn: r() * 6, tint: 0xf0ece2 }); t.put('umbrella', s, side, 3.7, { dy: 0.15, tint: CLOTH[(s0 >> 3) % 5] }); if (r() < 0.3) t.by(pick(['person_g', 'person_h'], r()), p, 0.8, 0, 0, { turn: -1.6, tint: pick(SHIRTS, r()) });
    }
    if (c.s0 <= 3757 && c.s1 > 3757) { // the pocket square beside the hotel: a pond with a fountain and a view down to the river
      const p = t.pad(3757, -1, 30, 29, 46, 0.17, 0xd9c7a4, S.STONE); this.pond(t, p, 0, -4, 9, 9); for (const [x, z] of [[-10, 14], [10, 14], [-10, 2], [10, 2], [-10, -12], [10, -12]]) t.by('date_palm', p, x, 0, z, { k: 0.8, turn: x }); for (const x of [-6, 0, 6]) t.by('bench', p, x, 0, 9, { turn: x ? 0 : Math.PI }); for (const x of [-9, 9]) t.by('flowerbed', p, x, 0, 20, { tint: 0xff6a4a });
    }
    if (c.s0 <= 3540 && c.s1 > 3540) { // and another beside the gold spire: tables under palms
      const p = t.pad(3539, -1, 30, 34, 50, 0.17, 0xcfc0a0, S.BRICK); t.by('tiki', p, 0, 0, -8, { k: 0.9 }); for (const x of [-13, -6.5, 6.5, 13]) for (const z of [20, 8]) { t.by('date_palm', p, x, 0, z, { k: 0.75, turn: x + z }); if (z > 10) { t.by('cafe_set', p, x + 2.6, 0, z - 5, { turn: x, tint: 0xf0ece2 }); t.by('umbrella', p, x + 2.6, 0, z - 5, { tint: CLOTH[Math.abs(x | 0) % 5] }); } } for (const x of [-12, 12]) t.by('flowerbed', p, x, 0, 14, { tint: 0xf0a03a });
    }
    if (c.s0 < 4400 && c.s1 > 4400) for (const side of [-1, 1]) { // where the street climbs on to its deck: lawns, palms and beds down to the promenade
      for (let s = 4374; s < 4402; s += 7) t.strip(s, s + 7, side, 2.5, 27, 0, 0x5f8a3e, S.GRASS, { step: 7, y: 3.19 });
      for (let s = 4386; s < 4404; s += 6) for (const o of [5, 13, 22]) { const u = r(); if (!t.free(s, side, o, 2)) continue; t.put(pick(['royal', 'coconut', 'poinciana', 'date_palm'], u), s + u * 2, side, o + u * 3, { y: 3.15, k: 0.75 + u * 0.3, turn: u * 6 }); t.put(pick(['flowerbed', 'croton', 'hibiscus'], u), s + 3, side, o + 1, { y: 3.19, tint: pick(FLOWER, u) }); }
    }
    if (b > 3948) this.park(t, c, Math.max(a, 3950), b, r);
    this.ways(t, c);
  }
  /** Where people walk (js/crowd.js), and the strings of lights over the tables. */
  ways(t, c) {
    const { crowd, fairy } = this.kit.x, near = CROSS.filter((q) => q > c.s0 - 8 && q < c.s1 + 8).map((q) => [q - 7, q + 7]);
    if (fairy) for (const [side, s0, s1] of TERRACES) for (let s = s0 - 1.5, n = Math.max(1, Math.round((s1 - s0 + 1) / 14)), L = (s1 - s0 + 1) / n, i = 0; i < n; i++, s += L) { const m = s + L / 2; if (m < c.s0 || m >= c.s1) continue; const p = t.spot(m, side, 2.55, {}); fairy.street(t.slot, p.x, p.y + 0.15, p.z, p.h + (side * Math.PI) / 2, L, 'warm', 4.0); }
    if (!crowd) return;
    for (const side of [-1, 1]) crowd.walk(c, side, 2.35, side > 0 ? 4.95 : 4.6, 0.15, { kerb: -1, busy: 12, road: true, pass: near, where: (s) => s > 3522 && s < 4384 });
    if (c.s0 <= 4450 && c.s1 > 4450) { // the promenade on both banks, where the street crosses the river
      const { x } = c.at(4450, 0), from = Math.max(866, -x - 110), to = Math.min(1366, -x + 110); // the quay goes from the motorway to Andrews Avenue
      for (const b of [1, -1]) { const P = [], q0 = river(from, b * 30.9); let u = from, last = q0; for (P.push(-q0.e, 3.22, q0.n); u < to; ) { u += 0.25; const q = river(u, b * 30.9); if (Math.hypot(q.e - last.e, q.n - last.n) >= 1) { P.push(-q.e, 3.22, q.n); last = q; } } crowd.path(c, P, 4.6, { kind: 'prom', busy: 13, key: b }); }
    }
  }
  /** Water with a stone edge and a jet in it, at (x, z) of something standing at p. */
  pond(t, p, x, z, w, l) { t.flat(p, x, z, w + 1.4, l + 1.4, 0.32, 0xe6dcc6, S.STONE); t.flat(p, x, z, w, l, 0.36, 0x2f8fa0, S.POOL); t.by('jet', p, x, 0.36, z, { k: Math.min(1, w / 11) }); const q = t.on(p, x, 3, z); t.glint(q.x, q.y, q.z, 0x9fe8ff, 3.2); }

  /** The inside of the bend: hedges, flower beds and tall palms on a lawn, with gates to the walk by the water. */
  park(t, c, a, b, r) {
    const house = (s, o) => { const p = t.spot(s, -1, o, {}), e = -p.x, n = p.z; return Math.hypot(e - 941, n - 9203) < 55 || Math.hypot(e - 984, n - 9336) < 46 || Math.abs(e - 1010) < 13; };
    for (let s = Math.ceil(a / 4) * 4; s < b - 2; s += 4) {
      if (house(s, 6) || CROSS.some((q) => Math.abs(q - s) < 10)) continue; t.put(s % 64 < 12 ? 'flowerbed' : 'hedge_low', s, -1, 5.6, { dy: 0.03, turn: 0, tint: s % 64 < 12 ? pick(FLOWER, r()) : 0xffffff });
    }
    for (let s = a + 4; s < b; s += 9) for (const o of [9, 23, 35, 48]) {
      const q = s + r() * 5, u = o + r() * 5; if (house(q, u) || CROSS.some((k) => Math.abs(k - q) < 10) || r() < 0.28 || !t.free(q, -1, u, 3)) continue;
      t.put(o < 15 ? pick(['royal', 'royal', 'poinciana'], r()) : pick(['oak', 'coconut', 'sabal', 'banyan', 'almond', 'date_palm', 'poinciana'], r()), q, -1, u, { k: 0.75 + r() * 0.35, turn: r() * 6 });
      if (r() < 0.5) t.put(pick(['croton', 'hibiscus', 'bush_flower', 'agave', 'philodendron'], r()), q + 3, -1, u - 2, { tint: pick(FLOWER, r()), k: 0.9 + r() * 0.5, turn: r() * 6 });
    }
    for (let s = Math.max(a, 3956); s < b - 1; s += 6) { const e = Math.min(b, s + 6); if (house(s + 3, 18) || Math.abs(s + 3 - 4075) < 11 || Math.abs(s + 3 - 4339) < 11 || e > 4372) continue; t.strip(s, e, -1, 16.6, 19.2, 0.08, 0xb0705a, S.BRICK, { step: 6 }); if (Math.floor(s / 6) % 4 === 0) { t.put('rw_lamp', s, -1, 20, { dy: 0.03, turn: 1.57 }); t.put('bench', s + 3, -1, 20.2, { dy: 0.03 }); for (const k of [6, 8.1]) t.put('flowerbed', s + k, -1, 21, { dy: 0.03, tint: pick(FLOWER, (s / 60) % 1) }); } } // a brick path across the lawn
    for (const [s, o, n] of [[4006, 40, 0], [4150, 26, 1]]) if (s >= c.s0 && s < c.s1 && !house(s, o)) { const p = t.pad(s, -1, o, 26, 20, 0.1, 0xd2c3a2, S.STONE); this.pond(t, p, 0, 0, 14, 9); for (const x of [-10.5, 10.5]) { t.by('bench', p, x, 0, 0, { turn: x > 0 ? -1.57 : 1.57 }); t.by('rw_lamp', p, x, 0, 7); t.by('rw_lamp', p, x, 0, -7); } }
    if (c.s0 <= 4362 && c.s1 > 4362) { // the corner by the river: a steel diner, its cars, a square with a fountain behind
      t.put('diner', 4364, 1, 15, { dy: 0.16 }); for (const o of [-5, 5]) { t.put('date_palm', 4364 + o * 2.4, 1, 8, { k: 0.75, turn: o }); t.put('flowerbed', 4364 + o, 1, 9, { dy: 0.15, tint: 0xff6a4a }); }
      for (const [i, q] of [4350, 4353.2, 4379, 4382.2].entries()) t.put('parked_' + 'bdfh'[i], q, 1, 14, { dy: 0.16, turn: i % 2 ? Math.PI : 0, tint: CARS[(i * 3 + 1) % CARS.length] }); for (const q of [4356, 4360.5, 4367.5, 4372]) { t.put('cafe_set', q, 1, 6.2, { dy: 0.15, turn: q, tint: 0xf0ece2 }); t.put('umbrella', q, 1, 6.2, { dy: 0.15, tint: q > 4364 ? 0xe8735a : 0x2f9a9c }); }
      const p = t.pad(4362, 1, 38, 30, 24, 0.17, 0xd2c3a2, S.STONE); this.pond(t, p, 0, 0, 12, 8); for (const x of [-12, 12]) for (const z of [-9, 0, 9]) t.by(z ? 'royal' : 'bench', p, x, 0, z, { turn: x > 0 ? -1.57 : 1.57, k: z ? 0.9 : 1 });
    }
    for (let s = Math.ceil(a / 14) * 14; s < b; s += 14) for (const o of [56, 68]) { const u = r(); if (t.free(s + u * 6, 1, o, 4) && Math.abs(s - 4075) > 14 && Math.abs(s - 4339) > 14) t.put(pick(['oak', 'almond', 'poinciana', 'coconut', 'banyan', 'sabal'], u), s + u * 6, 1, o + u * 5, { k: 0.8 + u * 0.3, turn: u * 6 }); }
    for (const [s, side, out] of [[4374, 1, 44], [3957, -1, 16]]) if (s >= c.s0 && s < c.s1) { const p = t.put('hoarding', s, side, out, { turn: side * 0.35, dy: -0.1 }); t.board(p, CELLS['ad' + (s % ADS)], 0, 18.5, 0.43, 15, 5, { glow: 1 }); }
  }
}
