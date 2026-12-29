// Little Havana: Calle Ocho's shopfronts shoulder to shoulder, side streets of small houses, the Caribe cinema, domino park,
// roosters on the pavement and coloured bulbs over the road.
import { BLADES, CELLS, signsOf } from './west-atlas.js';
import { S, hash, pick, shade } from './west-site.js';

const FRONT = 4.7; // the shop fronts stand this far from the kerb
export const WALLS = [0xf0c883, 0xe9a384, 0xa9d2c2, 0xecb8ac, 0xf3e4c2, 0x9cc4d2, 0xd99a78, 0xd2dbab, 0xf4efe2, 0xc3b2d2, 0xf2cf9c, 0x88b8ac];
export const PAINTS = [0x3f9aa6, 0xc23a34, 0xf0e6d2, 0x2f4a6a, 0xe0b45a, 0x7ab09a, 0x26282c, 0xd98a8a, 0x9aa4ac, 0xe8e8e6, 0x5a6a3a, 0x8a2f3a];
export const CARS = ['parked_a', 'parked_b', 'parked_c', 'parked_d', 'parked_e', 'parked_f', 'parked_g', 'parked_h', 'parked_i'], OLD = ['old_car', 'old_open', 'old_truck', 'old_car'];
export const PEOPLE = [...'abcdabcdfl'].map((k) => 'person_' + k), SEATED = ['person_g', 'person_h'], SHIRTS = [0xf4f0e6, 0x7fb8d8, 0xe8c45a, 0xd8574a, 0x8fc0a0, 0xe8a8b8, 0xffffff, 0x3a68a0, 0x2f3a44];
const CLOTH = [0xd8503a, 0x2f8f6a, 0x2f6fa8, 0xe0a83a, 0x8a3a5a, 0x1f7a80];
// model, width, height of its front, its sign [x, y, z, width] and which painted signs it may carry, what else belongs to it
const SHOPS = [
  { m: 'sh_cafe', w: 12, h: 5.65, at: [0, 4.36, 0.17, 6.5], signs: [16, 0], extra: 'cafe' }, { m: 'sh_arcade', w: 14, h: 7.5, at: [0, 3.44, 0.15, 4.4], signs: [4, 13, 5], extra: 'tables' },
  { m: 'sh_cigar', w: 9, h: 5, at: [0, 3.64, 0.19, 4.8], signs: [2], extra: 'cigar' }, { m: 'sh_records', w: 11, h: 8.3, at: [-1.1, 3.36, 0.15, 6.0], signs: [6] },
  { m: 'sh_fruit', w: 12, h: 5.3, at: [0, 3.58, 0.15, 6.8], signs: [9], extra: 'fruit' }, { m: 'sh_hotel', w: 15, h: 11.2 },
  { m: 'sh_bakery', w: 10, h: 5.1, at: [0, 3.52, 0.15, 5.6], signs: [1, 10], extra: 'tables' }, { m: 'sh_laundry', w: 12, h: 3.9, at: [2, 4.25, 1.91, 5.15], signs: [3] },
  { m: 'sh_barber', w: 8, h: 5.1, at: [0, 3.44, 0.19, 5.2], signs: [7] }, { m: 'sh_botanica', w: 9, h: 7.9, at: [0, 3.29, 0.15, 3.2], signs: [14] },
  { m: 'sh_bodega', w: 13, h: 5.3, at: [-1.4, 3.43, 0.15, 7.5], signs: [8, 19] }, { m: 'sh_dance', w: 12, h: 8.4, at: [0, 3.43, 0.15, 4.3], signs: [15, 18] },
];
const HOUSES = ['house_f', 'house_e', 'house_c', 'house_h', 'house_f2'], FLATS = ['flats_a', 'flats_b'], MURALS = ['rooster', 'sunset', 'domino', 'flowers', 'trumpet'];

export class Havana {
  constructor(w) { this.w = w; this.signs = signsOf('havana'); }

  fill(t, c) {
    const { road } = c, r = t.rnd, cross = c.s0 + 62 + Math.floor(r() * 40); // where the side street is
    const facing = []; this.murals = []; // what already stands across the street, so no shop looks at its own twin
    for (const side of [-1, 1]) {
      const open = (s) => t.free(s, side, 9, 4);
      for (let s = c.s0; s < c.s1 - 1; s += 5) { // red pavers by the kerb, then slabs up to the shops
        const e = Math.min(c.s1, s + 5); if (!open(s + 2.5) || Math.abs(s + 2.5 - cross) < 6) continue;
        t.strip(s, e, side, 0.36, 1.25, 0.15, 0xa9654f, S.BRICK, { step: 5 }); t.strip(s, e, side, 1.25, FRONT + 0.3, 0.15, 0xc6bdae, S.CONCRETE, { step: 5 });
      }
      for (let s = c.s0; s < c.s1 - 1; s += 10) if (t.free(s + 5, side, 17, 6)) t.strip(s, Math.min(c.s1, s + 10), side, FRONT, 24, -0.02, 0x77726c, S.ASPHALT); // yards behind the pavement
      this.crossStreet(t, c, side, cross);
      let s = c.s0 + 0.5, last = -1;
      const special = side < 0 ? [[430, 24, 'park'], [1640, 24, 'park']] : [[560, 22, 'cinema'], [1790, 22, 'cinema']];
      while (s < c.s1 - 8) {
        const spot = special.find(([at]) => s <= at && at < s + 15 && at + 24 < c.s1 + 6);
        if (Math.abs(s + 5 - cross) < 11) { s = cross + 6.2; continue; }
        if (spot && t.free(spot[0] + spot[1] / 2, side, 14, 12)) { this.landmark(t, c, side, Math.max(s, spot[0] - 2) + spot[1] / 2, spot[2]); s = Math.max(s, spot[0] - 2) + spot[1]; continue; }
        const next = cross > s ? cross - 6 : c.s1, room = next - s;
        let i = Math.floor(r() * SHOPS.length); if (i === last) i = (i + 5) % SHOPS.length;
        const twin = (k) => k === last || facing.some(([m, q]) => Math.abs(m - s - 6) < 26 && q === k);
        for (let q = 0; (SHOPS[i].w > room || twin(i)) && q < 12; q++) i = (i + 1) % SHOPS.length;
        const K = SHOPS[i];
        if (K.w > room) { this.yard(t, c, side, s, room); s = next + 0.01; if (room < 1) s += 1; continue; }
        const mid = s + K.w / 2, bend = Math.abs(road.kappa(mid)) * 6; // a little air between fronts on the inside of a bend
        if (t.free(mid, side, FRONT + 7, 7)) { last = i; facing.push([mid, i]); this.shop(t, c, side, mid, K); if (r() < 0.28 && next - s - K.w > 11) { this.lot(t, c, side, s + K.w, 9.5); s += 9.5; } } else this.yard(t, c, side, s, K.w);
        s += K.w + 0.05 + bend;
      }
      this.pavement(t, c, side, cross); this.w.x.crowd?.walk(c, side, 0.5, FRONT - 0.15, 0.15, { kerb: -1, busy: 19, road: true, pass: [[cross - 6, cross + 6]] });
      this.behind(t, c, side, cross);
    }
    this.overhead(t, c, cross);
  }

  shop(t, c, side, s, K) {
    const r = t.rnd; let wall = pick(WALLS, r()); if (wall === this.wall) wall = pick(WALLS, (WALLS.indexOf(wall) + 5.5) % WALLS.length / WALLS.length); this.wall = wall;
    const p = t.put(K.m, s, side, FRONT, { dy: 0.1, tint: wall }); // cloth and awnings take the wall's colour with them
    if (K.at) t.board(p, this.signs[pick(K.signs, r())], K.at[0], K.at[1], K.at[2] + 0.012, K.at[3], K.at[3] * 3 / 16, { glow: 0.8 });
    if (r() < 0.42 && K.m !== 'sh_hotel') { const x = (r() < 0.5 ? -1 : 1) * (K.w / 2 - 0.45), y = K.h > 6 ? 3.6 : 3.1; t.by('blade_box', p, x, y, 0, {}); const cell = CELLS['blade' + Math.floor(r() * BLADES.length)]; for (const k of [-1, 1]) t.board(p, cell, x + k * 0.171, y + 0.05, 0.95, 1.1, 4.4, { turn: k * Math.PI / 2, glow: 1.5 }); }
    let m = Math.floor(r() * 5); for (let q = 0; q < 4 && this.murals.some(([at, k]) => k === m && Math.abs(at - s) < 24); q++) m = (m + 1) % 5;
    this.murals.push([s, m]); const hi = Math.min(K.h - 0.9, 4.5); // murals on the end wall the driver sees
    t.board(p, CELLS[MURALS[m]], side * (K.w / 2 + 0.03), 0.6, -5.4, Math.min(9, hi * 1.78), hi - 0.4, { turn: side * Math.PI / 2, glow: 0.35 });
    if (K.extra === 'cigar') t.by('cigar_big', p, 0, K.h + 0.95, -1.2);
    if (K.extra === 'cafe') { t.by('cup_big', p, 4.2, 5.5, -1.4, { k: 0.85 }); for (const [x, z, a] of [[-4.4, 1.55, 3.1], [-3.4, 1.7, 2.7], [-1.0, 1.9, -1.2], [-0.2, 1.7, 1.8]]) this.person(t, p, x, 0.05, z, a); }
    if (K.extra === 'fruit') { this.person(t, p, 1.6, 0.05, 2.1, 3.0); this.person(t, p, -3.1, 0.05, 2.2, 2.6); this.person(t, p, 0.2, 0.05, -1.6, 0.1); }
    if (K.extra === 'tables') for (const x of [-3.4, 3.1]) { t.by('cafe_set', p, x, 0.05, 1.9, { turn: r() * 6, tint: 0xf0ece2 }); t.by('umbrella', p, x, 0.05, 1.9, { tint: pick(CLOTH, r()) }); if (r() < 0.8) this.person(t, p, x + 1.3, 0.05, 2.0, -1.4); }
  }
  person(t, p, x, y, z, turn) { const r = t.rnd; t.by(pick(PEOPLE, r()), p, x, y, z, { turn, k: 0.96 + r() * 0.08, tint: pick(SHIRTS, r()) }); }
  landmark(t, c, side, s, what) {
    const r = t.rnd;
    if (what === 'park') {
      const p = t.put('dominos', s, side, FRONT - 0.6, { dy: 0.04 }); t.w.x.fairy.set(t.slot, 'west/dominos', p.x, p.y, p.z, p.ry); t.board(p, this.signs[4], 0, 3.96, -0.83, 5.9, 1.1);
      for (const [x, z] of [[-6, -4.4], [0, -4.6], [6, -4.3], [-3, -7.6], [3.2, -7.7]]) {
        t.by('domino_table', p, x, 0.16, z);
        for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + r() * 0.1; if (r() < 0.86) t.by(pick(SEATED, r()), p, x + Math.sin(a) * 0.95, 0.16, z + Math.cos(a) * 0.95, { turn: a + Math.PI, tint: pick(SHIRTS, r()) }); }
      }
      for (const [x, z, a] of [[-1.6, -2.8, 2.6], [8, -2.9, -0.4], [-8.4, -6.5, 1.2], [4.4, -5.6, -1]]) this.person(t, p, x, 0.16, z, a);
      for (const [x, m] of [[-7.2, 'domino'], [0, 'flowers'], [7.2, 'trumpet']]) t.board(p, CELLS[m], x, 0.2, -13.88, 6.2, 2.4, { glow: 0.4 });
      for (const k of [-1, 1]) { this.bird(t, s + k * 9.6, side, 3.0, k * 0.5); t.by('poinciana', p, k * 8, 0, -17.5, { turn: r() * 6 }); t.by('bougainvillea', p, k * 5, 0.1, -13.8, { tint: 0xe0409a }); }
    } else {
      const p = t.put('cinema', s, side, FRONT, { dy: 0.1 }), a = Math.atan2(3, 4.1); t.board(p, CELLS.marquee, 0, 3.74, 4.112, 8.2, 1.78, { glow: 1.3 });
      for (const k of [-1, 1]) { t.board(p, CELLS.movies, k * 5.72, 3.86, 2.06, 4.9, 1.5, { turn: k * (Math.PI / 2 - a), glow: 1.1 }); for (const x of [6.3, 8.5]) t.board(p, CELLS[x < 7 ? 'sunset' : 'trumpet'], k * x, 1.0, 0.105, 1.34, 1.75, { glow: 0.9 }); t.board(p, CELLS.sunset, k * 10.03, 1.6, -9, 12.4, 7, { turn: k * Math.PI / 2, glow: 0.4 }); }
      for (const x of [-3.2, -2.1, 0.4, 2.7, 5.2]) this.person(t, p, x, 0.05, 2.4 + r() * 1.4, r() * 6);
    }
  }
  bird(t, s, side, out, turn = 0) { t.put('rooster', s, side, out, { dy: 0.15, turn, tint: pick([0xc83a2c, 0xf2ece0, 0x2f6fa8, 0xe8b03a, 0x2f8f6a, 0x7a3a8a], t.rnd()) }); }

  /** A car park between two shops: tarmac, old cars nose out, houses behind. */
  lot(t, c, side, s, w) {
    if (hash(Math.round(s), side + 2) < 0.6) return this.patio(t, side, s, w);
    const r = t.rnd; t.pad(s + w / 2, side, FRONT + 7, w, 14, 0.07, 0x6b6863, S.ASPHALT);
    for (const k of [-1, 0, 1]) t.pad(s + w / 2 + k * w * 0.47, side, FRONT + 4.5, 0.12, 5, 0.085, 0xe4e0d6, S.PAINT);
    for (const k of [-1, 1]) if (r() < 0.85) t.put(pick(OLD, r()), s + w / 2 + k * w * 0.24, side, FRONT + 4 + r(), { dy: 0.08, turn: (r() - 0.5) * 0.1, tint: pick(PAINTS, r()) });
    t.put(pick(HOUSES, r()), s + w / 2, side, FRONT + 15, { tint: pick(WALLS, r()) });
  }
  /** Or a patio: tables on red tiles under strings of bulbs, a wall with flowers at the back. Measured from its middle: x along the street, z towards it. */
  patio(t, side, s, w) {
    const r = t.rnd, p = t.pad(s + w / 2, side, FRONT + 6.8, w, 13.6, 0.09, 0xb06a4c, S.STONE), { fairy } = t.w.x, by = (n, x, z, o) => t.by(n, p, x, 0, z, o), X = w / 2 - 0.55, Z = [6.1, 0, -6.1], cloth = pick(CLOTH, r());
    const top = Z.map((z) => [-X, X].map((x) => { const q = t.on(p, x, 0, z); fairy.post(t.slot, q.x, q.y, q.z, 4.1, 0x4a3a2c, q.ry); q.y += 4.06; return q; })), tie = (a, b, sag, kind) => fairy.string(t.slot, a.x, a.y, a.z, b.x, b.y, b.z, sag, kind, p.y, { wide: 3, k: 0.8 });
    top.forEach(([a, b], i) => tie(a, b, 0.5, i ? 'warm' : 'party')); tie(top[0][0], top[1][1], 0.55, 'warm'); tie(top[1][0], top[2][1], 0.55, 'warm'); tie(top[1][1], top[2][0], 0.55, 'warm');
    for (const [x, z] of [[-2.4, 3.6], [2.3, 2.6], [-2.2, -1.2], [2.5, -2.6]]) { by('cafe_set', x, z, { turn: r() * 0.5, tint: 0xf0ece2 }); for (const k of [-1, 1]) if (r() < 0.6) by(pick(SEATED, r()), x + k * 0.64, z, { turn: -k * Math.PI / 2, tint: pick(SHIRTS, r()) }); }
    this.person(t, p, 0.2, 0, 0.6, r() * 6); for (let x = -w / 2 + 1.3; x < w / 2 - 1; x += 2.5) by('garden_wall', x, -6.7, { tint: 0xe9a384 }); for (const k of [-1, 1]) { by('bougainvillea', k * 2.6, -6.3, { tint: pick([0xe0409a, 0xf0803a], r()) }); by('planter', k * (X - 0.5), 5.4, { tint: cloth }); by('banana', k * (X - 0.4), -5.2, { turn: r() * 6, k: 0.8 }); }
    t.put(pick(HOUSES, r()), s + w / 2, side, FRONT + 24, { tint: pick(WALLS, r()) });
  }
  /** Odd ends: a planted corner. */
  yard(t, c, side, s, w) { const r = t.rnd; for (let q = s + 1.2; q < s + w - 0.8; q += 2.2) if (t.free(q, side, FRONT + 1.5, 1)) t.put(pick(['croton', 'hibiscus', 'bush_flower', 'agave', 'fern'], r()), q, side, FRONT + 0.8 + r() * 2, { k: 0.8 + r() * 0.4, turn: r() * 6, tint: pick([0xe8407a, 0xf0a03a, 0xffffff], r()) }); }

  crossStreet(t, c, side, s) {
    if (!t.free(s, side, 14, 6)) return;
    const r = t.rnd, L = t.free(s, side, 150, 6) ? 170 : t.free(s, side, 80, 6) ? 90 : 34;
    t.pad(s, side, L / 2 + 0.3, 8, L, 0.05, 0x716e69, S.ASPHALT); for (let o = 8; o < L - 4; o += 9) t.pad(s, side, o, 0.14, 3, 0.07, 0xe0b040, S.PAINT);
    for (const k of [-1, 1]) { t.pad(s + k * 4.9, side, L / 2 + 2, 1.8, L - 4, 0.14, 0xbdb5a8, S.CONCRETE); if (L > 40) t.pad(s + k * 14, side, L / 2 + 14, 16, L - 36, 0.03, 0x6f8a44, S.GRASS); }
    for (let k = -3; k <= 3; k++) t.pad(s + k * 1.1, side, 2.4, 0.55, 2.6, 0.08, 0xe6e2da, S.PAINT);
    const o1 = t.put('sign_post', s - 5.2, side, 1.4, { dy: 0.1, turn: side > 0 ? 1.57 : -1.57 }); t.board(o1, CELLS.ocho, 0, 2.2, 0.05, 0.75, 0.75, { glow: 0.1 }); const o2 = t.put('sign_post', s + 5, side, 5.4, { turn: Math.PI }); t.board(o2, CELLS.stop, 0, 2.2, 0.05, 0.75, 0.75, { glow: 0.1 }); if (r() < 0.7) this.bird(t, s - 6.6, side, 2.6, 0.9 * side);
    for (let o = 16; o < L - 12; o += 9 + r() * 7) for (const k of [-1, 1]) if (r() < 0.62) t.put(r() < 0.4 ? pick(OLD, r()) : pick(CARS, r()), s + k * 2.9, side, o, { dy: 0.06, turn: k > 0 ? 0 : Math.PI, tint: pick(PAINTS, r()) });
    for (let o = 26; o < L; o += 17) {
      t.dot(s + 4.4, side, o, 5.4, 0xffb45a, 1.1);
      for (const k of [-1, 1]) if (t.free(s + k * 13, side, o + 4, 7)) { t.put(pick(HOUSES, r()), s + k * 9.6, side, o + 2, { turn: -k * Math.PI / 2, tint: pick(WALLS, r()) }); t.put(pick(['oak', 'coconut', 'royal', 'poinciana', 'almond'], r()), s + k * (7 + r()), side, o + 10, { k: 0.5 + r() * 0.3, turn: r() * 6 }); }
    }
  }

  pavement(t, c, side, cross) {
    const r = t.rnd, ok = (s, o) => Math.abs(s - cross) > 7 && t.free(s, side, o, 0.6);
    for (let k = Math.ceil((c.s0 - 9) / 26); ; k++) { // palms half way between the lamp posts
      const s = k * 26 + 13; if (s >= c.s1) break; if (s < c.s0 || !ok(s, 1.7)) continue;
      const name = k % 3 ? 'royal' : 'sabal', p = t.put(name, s, side, 1.7, { dy: 0.1, turn: r() * 6.28, k: 0.72 + r() * 0.2 }); if (k % 6 === 1) t.w.x.fairy.trunk(t.slot, { name, ...p, sx: p.k, sy: p.k, sz: p.k }); t.pad(s, side, 1.7, 1.4, 1.4, 0.17, 0x5a4636, S.SAND);
    }
    for (let s = c.s0 + 4; s < c.s1 - 3; s += 5 + r() * 6) {
      if (!ok(s, 2.4)) continue;
      const h = r();
      if (h < 0.42) { const n = 1 + Math.floor(r() * 2.4), a = r() * 6.28; for (let i = 0; i < n; i++) t.put(pick(PEOPLE, r()), s + i * 0.75, side, 2.6 + r() * 0.9, { dy: 0.15, turn: n > 1 ? a + i * 2.4 : a, tint: pick(SHIRTS, r()), k: 0.96 + r() * 0.08 }); }
      else if (h < 0.49) { t.put('newsbox', s, side, 1.0, { dy: 0.15, tint: 0xd0302c }); t.put('newsbox', s + 0.6, side, 1.0, { dy: 0.15, tint: 0x2f5fa8 }); } else if (h < 0.57) t.put('bin', s, side, 1.0, { dy: 0.15 }); else if (h < 0.62) t.put('hydrant', s, side, 0.8, { dy: 0.15 });
      else if (h < 0.67) this.bird(t, s, side, 1.9, (r() - 0.5) * 1.4); else if (h < 0.71) { t.put('bus_stop', s, side, 2.0, { dy: 0.15 }); s += 4; } else if (h < 0.78) t.put('bench', s, side, 1.7, { dy: 0.15, turn: Math.PI });
      else if (h < 0.83) t.put(r() < 0.5 ? 'scooter' : 'bike', s, side, 1.2, { dy: 0.15, turn: 1.4, tint: pick(PAINTS, r()) }); else if (h < 0.92) t.put('planter', s, side, 1.4, { dy: 0.15, tint: pick(CLOTH, r()) }); else t.put('meter', s, side, 0.7, { dy: 0.15 });
    }
  }

  /** Behind the shops: houses, flats and trees, thinning to a skyline of roofs. */
  behind(t, c, side, cross) {
    const r = t.rnd;
    for (let s = c.s0 + 9; s < c.s1 - 6; s += 19) {
      if (Math.abs(s - cross) < 22) continue;
      const o = 34 + r() * 5; if (!t.free(s, side, o, 10)) continue;
      t.put(r() < 0.34 ? pick(FLATS, r()) : pick(HOUSES, r()), s, side, o, { tint: pick(WALLS, r()), turn: r() < 0.5 ? 0 : Math.PI });
      t.put(r() < 0.55 ? pick(['royal', 'coconut', 'sabal'], r()) : pick(['oak', 'poinciana', 'almond', 'banana'], r()), s + 9, side, o - 5, { turn: r() * 6.28, k: 0.8 + r() * 0.3 });
    }
    for (let o = 62; o < 330; o += 30 + o * 0.12) for (let s = c.s0 + r() * 12; s < c.s1; s += 17 + r() * 14 + o * 0.03) {
      if (Math.abs(s - cross) < 24 && o < 176) continue; if (!t.free(s, side, o, 9)) continue;
      const h = r();
      if (h < 0.17) t.put(pick(FLATS, r()), s, side, o, { tint: pick(WALLS, r()), turn: r() < 0.5 ? 0 : 1.57 });
      else if (h < 0.62) t.put(pick(HOUSES, r()), s, side, o, { tint: pick(WALLS, r()), turn: (r() * 4 | 0) * 1.571 });
      else t.put(pick(['oak', 'royal', 'poinciana', 'coconut', 'almond', 'oak'], r()), s, side, o, { k: 0.8 + r() * 0.5, turn: r() * 6 });
    }
    if (side > 0 || r() < 0.4) { const s = c.s0 + 20 + r() * 110; if (Math.abs(s - cross) > 14 && t.free(s, side, 26, 6)) { const p = t.put('billboard_frame', s, side, 21, { turn: side * 0.5 }); t.board(p, CELLS['ad' + (r() * 3 | 0)], 0, 7.05, 0.45, 11.9, 4.3, { glow: 0.75 }); } }
  }

  /** Telephone poles with sagging wires, and strings of coloured bulbs from side to side. */
  overhead(t, c, cross) {
    const { road } = c, at = (s, side, out, y) => { const p = road.toWorld(s, side * (road.wallAt(s, side) + out), {}); p.y += y; return p; }, ok = (s, side) => t.free(s, side, 4.0, 0.5) && !road.openAt(s);
    for (let i = 0; i < 5; i++) {
      const s = c.s0 + 6 + i * 32, e = s + 32; if (!ok(s, 1)) continue; t.put('pole', s, 1, 3.7, { turn: Math.PI / 2, dy: 0.1 });
      if (ok(e, 1)) for (const [x, y] of [[-1.1, 9.9], [1.1, 9.9], [0.45, 9.9], [-0.7, 8.8], [0, 7.2]]) t.wire(at(s, 1, 3.7 + x, y), at(e, 1, 3.7 + x, y), y < 8 ? 0.9 : 0.6);
      if (i % 2 && ok(s, -1)) t.wire(at(s, 1, 3.7, 8.8), at(s + 6, -1, FRONT + 1, 7), 0.5);
    }
    // strings of bulbs from pole to pole, there and back again: over some stretches of the street, not all of it
    const lamp = (s) => { const d = (((s % 26) + 26) % 26); return Math.min(d, 26 - d) < 0.9; }, up = 7.9, fairy = t.w.x.fairy; let from = null;
    if (c.i % 2) return;
    for (let i = 0; i < 5; i++) {
      const s = c.s0 + 6 + i * 16 + (c.i % 4 ? 64 : 0), side = i % 2 ? -1 : 1, good = ok(s, side) && t.free(s, side, 9, 3) && !lamp(s) && Math.abs(s - cross) > 4.5 && !road.trapsIn(s - 16, s + 16).length;
      if (!good) { from = null; continue; } const p = at(s, side, 3.7, up); if (side < 0) t.put('pole', s, side, 3.7, { turn: Math.PI / 2, dy: 0.1, k: [1, 0.76, 1] });
      if (from) fairy.string(t.slot, from.x, from.y, from.z, p.x, p.y, p.z, 1.1, 'party', Math.min(from.y, p.y) - up + 0.05, { wide: 4, gap: 0.5 }); from = p;
    }
  }
}
