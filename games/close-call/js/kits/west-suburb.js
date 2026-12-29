// Hialeah and the northwest: ranch houses and villas behind hedges and picket fences, cars on the drives, boats on trailers and
// pools behind the house, then strip malls, a petrol canopy, a school, a church, a drive-in, the water tower and a trailer park
// at the edge of the swamp.
import { hash } from '../util.js';
import { CELLS, signsOf } from './west-atlas.js';
import { CARS, OLD, PAINTS, PEOPLE, SHIRTS } from './west-havana.js';
import { S, pick } from './west-site.js';

const STRIP = signsOf('strip'), WILD = signsOf('wild'), TAR = 0x6e6b66, DRIVES = [0xbdb4a6, 0xc8bda8, 0xa89a8c, 0xb0735c];
const WALLS = [0xf4ead6, 0xf0d8b8, 0xe8c8a8, 0xf2e2c0, 0xdce4d8, 0xf0cfc0, 0xd4e0e6, 0xf6f0e4, 0xe6d6e0, 0xf4dca0, 0xc8dccc], BLOOM = [0xe85a9a, 0xf0a83a, 0xf4f0e6, 0xd8403a, 0xb05ac0], LAWNS = [0x59723c, 0x5f7a40, 0x546c3a, 0x667c44, 0x5a7644];
// one-off places: [station, side, what, metres from the kerb, half width along the road]
const PLACES = [[5400, 1, 'gas', 17, 21], [5560, -1, 'mall', 34, 36], [5668, 1, 'church', 20, 18], [5790, 1, 'mall', 34, 36], [5990, -1, 'school', 30, 32], [6190, 1, 'tank', 46, 14], [6330, -1, 'gas', 17, 21], [6500, 1, 'drivein', 62, 44], [6660, -1, 'mall', 34, 36], [6830, 1, 'trailers', 30, 74], [6930, -1, 'trailers', 30, 60]];
// the houses: name, width of the lot, middle of the drive and how far in front of the house it starts, how wide it is, and the front door
const HOUSES = [['house_a', 22, -5.9, 0, 5.2, -1.5], ['house_b', 20, -5.3, 0, 4.6, -0.6], ['house_c', 20, -5.4, 0.3, 4.4, -0.7], ['house_d', 21, 5.35, 5.2, 5.4, -0.4], ['house_e', 22, -5.6, 0, 4, -1.6], ['house_f', 16, 6.4, -6, 3, 0], ['house_f2', 16, -6.4, -6, 3, 0], ['house_g', 25, -7.8, -1, 7.4, 0], ['house_h', 21, 8.3, -5, 3.2, -2.4]];
const STREET = -Math.PI / 2; // a house on the far side of a side street turns this way
const TREES = ['oak', 'almond', 'poinciana', 'sabal', 'date_palm', 'sabal', 'almond', 'coconut'], BEDS = ['croton', 'hibiscus', 'bush_flower', 'bush', 'fern', 'agave', 'flowerbed'];

export class Suburb {
  constructor(w) { this.w = w; }

  fill(t, c) {
    const { road } = c, r = t.rnd, a = c.s0, b = c.s1, cross = a + 70 + Math.floor(r() * 24); t.floor = road.toWorld((a + b) / 2, 0, {}).y - 0.035;
    for (const side of [-1, 1]) {
      const busy = PLACES.filter((p) => p[1] === side), taken = (s, w = 0) => busy.some((p) => Math.abs(p[0] - s) < p[4] + w), open = (s, o, q) => t.free(s, side, o, q);
      t.strip(a, b, side, 0.36, 2.1, 0.14, 0xc9c0b0, S.CONCRETE, { step: 8 }); t.kerb(a, b, side, 0.36, 0, 0.14, 0xb8b0a2); this.w.x.crowd?.walk(c, side, 0.45, 2.05, 0.14, { kind: 'calm', kerb: -1, busy: 3, road: true, pass: [[cross - 6, cross + 6]] });
      const side2 = !taken(cross, 5) && open(cross, 14, 6); if (side2) this.street(t, c, side, cross);
      for (const p of busy) if (a <= p[0] && p[0] < b) this.place(t, c, side, p);
      // lots, one after the other, each as wide as its house needs; never the same house twice running
      let last = this.last || 0;
      for (let s = a + 0.5; s < b - 12;) {
        if (side2 && s < cross + 7 && s + 14 > cross - 7) { s = cross + 7.2; continue; } let i = Math.floor(r() * HOUSES.length); if (i === last) i = (i + 4) % HOUSES.length; const edge = side2 && s < cross ? cross - 7 : b; if (s + HOUSES[i][1] > edge + 1) { const small = HOUSES.findIndex((h, k) => k !== last && s + h[1] <= edge + 1); if (small < 0) { this.corner(t, side, s, edge); s = edge + 0.1; continue; } i = small; }
        const H = HOUSES[i], mid = s + H[1] / 2; if (!taken(mid, H[1] / 2 - 1) && open(mid, 14, 9)) { this.lot(t, side, mid, H, 12.5 + r() * 3 + (H[3] > 4 ? 3 : 0), r); last = this.last = i; } else if (!taken(mid, 6)) this.corner(t, side, s, s + H[1]);
        s += H[1];
      }
      for (let k = Math.ceil(a / 26); k * 26 + 13 < b; k++) { const s = k * 26 + 13; if (open(s, 3, 1) && !(side2 && Math.abs(s - cross) < 7)) t.put(hash(k, side, 5) < 0.45 ? 'royal' : 'coconut', s, side, 2.75, { k: 0.7 + r() * 0.25, turn: r() * 6 }); }
      this.beyond(t, c, side, side2 ? cross : -999, taken);
    }
    // wires along the south side
    const at = (s, x, y) => { const p = road.toWorld(s, -(road.wallAt(s, -1) + 2.9 + x), {}); p.y += y; return p; };
    for (let i = 0; i < 4; i++) { const s = a + 4 + i * 40, e = s + 40; if (!t.free(s, -1, 3, 0.5)) continue; t.put(i % 2 ? 'pole' : 'transformer', s, -1, 2.9, { turn: Math.PI / 2 }); if (e < road.len && t.free(e, -1, 3, 0.5)) for (const [x, y] of [[-1.1, 9.9], [0.45, 9.9], [1.1, 9.9]]) t.wire(at(s, x, y), at(e, x, y), 0.9); }
  }

  /** Ground no house fits on: a corner garden. */
  corner(t, side, s0, s1) { const r = t.rnd, n = Math.round((s1 - s0) * 1.3); for (let i = 0; i < n; i++) { const s = s0 + r() * (s1 - s0), o = i % 5 ? 3.4 + r() * 26 : 9.5 + r() * 20; if (t.free(s, side, o, 2)) t.put(i % 5 ? pick(BEDS, r()) : pick(TREES, r()), s, side, o, { k: 0.75 + r() * 0.4, turn: r() * 6, tint: pick(BLOOM, r()) }); } }

  /** A house on its lot, `o` metres back. Everything on the lot is measured from the front of the house: x to the right, z to the road. */
  lot(t, side, s, H, o, r, turn = 0, front = o - 2.1) {
    const [name, W, dx, dz, dw, door] = H, wall = pick(WALLS, r()), p = t.put(name, s, side, o, { tint: wall, turn }), F = front, half = W / 2, tone = pick(DRIVES, r()), out = -Math.sign(dx), by = (n, x, z, g = {}) => t.by(n, p, x, 0, z, g), any = () => ({ turn: r() * 6, k: 0.8 + r() * 0.35, tint: pick(BLOOM, r()) });
    t.flat(p, 0, F - 20, W, 40, 0.012, pick(LAWNS, r()), S.GRASS); t.flat(p, dx, (dz + F) / 2, dw, F - dz, 0.05, tone, tone === 0xb0735c ? S.BRICK : S.CONCRETE); t.flat(p, dx, F + 0.9, dw + 1, 1.8, 0.16, 0xbdb4a6, S.CONCRETE);
    const n = Math.max(2, Math.round((F - 2) / 1.1)); for (let i = 0; i < n; i++) t.flat(p, door, 3.0 + (i + 0.5) * (F - 3) / n, 1.2, 0.8, 0.045, 0xc4bbab, S.STONE); // stepping stones to the door
    // on the drive
    const cars = r(), z = dz + 3.2 + r(); if (cars < 0.85) by(pick(r() < 0.3 ? OLD : CARS, r()), dw > 7 ? dx - 1.9 : dx, z, { turn: r() < 0.6 ? 0 : Math.PI, tint: pick(PAINTS, r()) }); if (dw > 7 && cars < 0.6) by(pick(CARS, r()), dx + 1.9, z + 0.6, { turn: Math.PI, tint: pick(PAINTS, r()) }); if (cars > 0.72) by('boat_trailer', dx + out * (dw / 2 + 1.6), dz + 3.6, { turn: Math.PI, tint: pick(PAINTS, r()) }); if (r() < 0.3) by('hoop', dx - out * (dw / 2 + 0.4), dz + 0.9);
    // what the neighbours see: a tree for shade, beds under the windows, an edge
    const tx = out * (half * 0.45 + r() * 2); by(pick(TREES, r()), tx, F * 0.52, { k: 0.62 + r() * 0.25, turn: r() * 6 }); for (let i = 0; i < 4; i++) by('grass_tuft', tx + r() * 2 - 1, F * 0.52 + r() * 2 - 1, { turn: r() * 6, k: 0.7 });
    for (let x = -half + 1; x < half - 1; x += 1.5) if (Math.abs(x - dx) > dw / 2 + 0.7 && Math.abs(x - door) > 1.6 && !(name === 'house_f' || name === 'house_f2' ? Math.abs(x) > 4.8 : false)) by(pick(BEDS, r()), x, name === 'house_h' && x < 3 ? 3.6 : name === 'house_d' && x > 1.6 ? 6 : name[6] === 'f' ? 0.9 : name === 'house_e' ? 2.5 : 0.85, any());
    for (let x = -half + 1.5; x < half - 1; x += 3) if (Math.abs(x - dx) > dw / 2 + 1.2 && r() < 0.6) by('flowerbed', x, F - 1.2, { k: 0.7, tint: pick(BLOOM, r()) });
    const e = r(), kind = e < 0.32 ? 'picket' : e < 0.55 ? 'hedge' : e < 0.72 ? 'garden_wall' : e < 0.86 ? 'hedge_low' : null, len = kind === 'picket' || kind === 'garden_wall' ? 2.5 : 2; if (kind) for (let x = -half + len / 2; x <= half - len / 2 + 0.01; x += len) if (Math.abs(x - dx) > dw / 2 + len / 2 && Math.abs(x - door) > 0.7 + len / 2) by(kind, x, F - 0.4, { tint: kind === 'garden_wall' ? wall : 0xffffff, k: kind === 'hedge' ? [1, 0.85, 0.8] : 1 });
    by('postbox', dx + out * (dw / 2 + 0.7), F - 0.15, { tint: pick(PAINTS, r()) }); if (r() < 0.3) by('trash', dx - out * (dw / 2 + 0.6), F - 0.3);
    if (r() < 0.34) for (let i = 0; i < 3 + r() * 3; i++) by('flamingo', out * (1 + r() * half * 0.7), F * (0.3 + r() * 0.4), { turn: r() * 6, k: 0.9 + r() * 0.3 }); if (r() < 0.55) by(pick(PEOPLE, r()), r() < 0.5 ? dx + out * (dw / 2 + 0.8) : door + 1, F * (0.35 + r() * 0.5), { turn: r() * 6, tint: pick(SHIRTS, r()) });
    // the back yard: fences, a pool or a swing, a shed, more trees
    const zb = -24, fence = r() < 0.6 ? 'board_fence' : 'hedge', L = fence === 'hedge' ? 2 : 2.5; for (let q = -2.5; q > zb; q -= L) by(fence, -half, q, { turn: Math.PI / 2, k: fence === 'hedge' ? [1, 1.3, 1] : 1 }); for (let x = -half + L / 2; x < half; x += L) by(fence, x, zb, { k: fence === 'hedge' ? [1, 1.4, 1] : 1 });
    const h = r(); if (h < 0.32 && W > 17) by('pool_cage', 0.5, -11, { turn: Math.PI }); else if (h < 0.62) { by('pool', 0, -16.5); t.flat(p, 0, -16.5, 12, 8.5, 0.04, 0xcfc4b0, S.STONE); } else { by('swing', 3, -16, { turn: r() * 6 }); by('grass_tuft', 0, -14); } by('shed', half - 2.4, -20, { turn: -0.2, tint: wall });
    for (const x of [-half + 3, half - 6]) by(pick(TREES, r()), x, -20 + r() * 4, { k: 0.75 + r() * 0.4, turn: r() * 6 }); if (r() < 0.6) by('banana', -half + 1.6, -13, { turn: r() * 6 }); by('fan_palm', half - 1.8, -8 - r() * 5, { k: 0.8 + r() * 0.3, turn: r() * 6 });
    const l = t.on(p, door + 0.8, 2.2, 0.6); t.glint(l.x, l.y, l.z, 0xffc890, 1.4);
  }

  /** A side street of the same houses, facing each other across the asphalt. */
  street(t, c, side, s) {
    const r = t.rnd, L = t.free(s, side, 170, 6) ? 190 : t.free(s, side, 80, 6) ? 90 : 34; t.pad(s, side, L / 2, 7.4, L, 0.05, TAR, S.ASPHALT);
    for (const k of [-1, 1]) { t.pad(s + k * 3.85, side, L / 2 + 1.5, 0.3, L - 3, 0.12, 0xc4bcae, S.CONCRETE); t.pad(s + k * 5.0, side, L / 2 + 1.5, 1.4, L - 3, 0.09, 0xc4bcae, S.CONCRETE); } for (let o = 4; o < L; o += 7) t.pad(s, side, o, 0.14, 3, 0.062, 0xe6b84a, S.PAINT); t.pad(s + 1.9, side, 3.2, 3.2, 0.4, 0.064, 0xeceae4, S.PAINT);
    const q = t.put('sign_post', s + 5.6, side, 2.6, { k: 1 }); t.board(q, CELLS.stop, 0, 2.0, 0.05, 0.8, 0.8, { glow: 0.15 });
    // past the houses that face the main road, the street has its own
    for (const k of [-1, 1]) for (let o = 38; o < L - 10;) { const H = pick(HOUSES, r()); if (t.free(s + k * 18, side, o + H[1] / 2, 12)) this.lot(t, side, s + k * (6 + 9.5), H, o + H[1] / 2, r, k * STREET, 9.3); o += H[1]; }
    for (let o = 30; o < L; o += 24) { const k = (o / 24 | 0) % 2 ? 1 : -1; t.put('lamp_deco', s + k * 4.4, side, o, { k: 1.4, turn: k * Math.PI / 2 }); t.dot(s + k * 4.4, side, o, 6.2, 0xffb45a, 1.6); if (r() < 0.7) t.put(pick(CARS, r()), s + k * 2.6, side, o + 9, { turn: r() < 0.5 ? 0 : Math.PI, tint: pick(PAINTS, r()) }); if (r() < 0.5) t.put(pick(PEOPLE, r()), s - k * 5, side, o + 5, { turn: r() * 6, tint: pick(SHIRTS, r()) }); }
  }

  place(t, c, side, [s, , what, o, w]) {
    if (!t.free(s, side, o, Math.min(w, o + 2))) return;
    const r = t.rnd, lot = (out, len, wide = w * 2 - 2) => t.pad(s, side, out, wide, len, 0.03, TAR, S.ASPHALT), car = (x, out, turn, old = 0.25) => t.put(pick(r() < old ? OLD : CARS, r()), s + x, side, out, { dy: 0.03, turn, tint: pick(PAINTS, r()) }), who = (x, out) => t.put(pick(PEOPLE, r()), s + x, side, out, { dy: 0.03, turn: r() * 6, tint: pick(SHIRTS, r()) });
    const stall = (x, out) => t.pad(s + x, side, out, 0.12, 4.8, 0.045, 0xeeeeea, S.PAINT), green = (x0, x1, out, step = 2) => { for (let x = x0; x <= x1; x += step) if (t.free(s + x, side, out, 1)) t.put(r() < 0.25 ? 'flowerbed' : r() < 0.4 ? 'croton' : 'hedge_low', s + x, side, out, { tint: pick(BLOOM, r()), k: 0.9 }); };
    const grove = (n, o0, o1) => { for (let i = 0; i < n; i++) { const x = (r() - 0.5) * w * 2, q = Math.max(9.5, o0 + r() * (o1 - o0)); if (t.free(s + x, side, q, 3)) t.put(pick(TREES, r()), s + x, side, q, { k: 0.75 + r() * 0.4, turn: r() * 6 }); } };
    if (what === 'gas') {
      lot(18, 32); const p = t.put('gas', s, side, o - 3, { dy: 0.03 }); t.board(p, STRIP[8], 0, 3.98, -7.84, 6, 1.1); const q = t.put('pylon', s - 17, side, 4.6, { turn: Math.PI / 2 * side }); this.both(t, q, STRIP[8], 6.95, 6.3, 1.15); for (let i = 0; i < 4; i++) if (r() < 0.8) car(-7.6 + i * 5.2, o - 3.6, r() < 0.5 ? 0 : Math.PI); for (let i = 0; i < 4; i++) t.dot(s - 10 + i * 6.6, side, o - 4, 4.6, 0xeef4ff, 2.6);
      who(-4, o - 1); who(3, o - 6); who(1, o + 3.6); green(-19, -12, 3.4); green(12, 19, 3.4); green(-20, 20, 34); car(16, o + 6, Math.PI / 2); car(16, o + 2.6, Math.PI / 2); t.put('dumpster', s - 15, side, 28, { dy: 0.03 }); grove(7, 38, 50); t.put('newsbox', s - 5, side, o + 4.4, { dy: 0.1 });
    } else if (what === 'mall') {
      const k = Math.floor(hash(s, 7) * 3); lot(18, 32); const p = t.put('mall', s, side, o, { dy: 0.03, tint: [0xf0dcc0, 0xe8c8b0, 0xdce4d8][k] }), first = [0, 3, 5][k], q = t.put('pylon', s - 34, side, 4.6, { turn: Math.PI / 2 * side }); for (let i = 0; i < 6; i++) t.board(p, STRIP[(first + i * 3) % 10 === 8 ? 6 : (first + i * 3) % 10], -18.8 + i * 7, 3.72, 3.42, 5.0, 0.86); this.both(t, q, STRIP[first], 6.95, 6.3, 1.15);
      for (let i = 0; i < 20; i++) for (const [q2, turn] of [[9, 0], [15, Math.PI], [25.5, 0]]) { const x = -30 + i * 3.1; stall(x - 1.55, q2); if (i % 7 === 6) { t.pad(s + x, side, q2, 2.4, 4.8, 0.12, 0x5f7a40, S.GRASS); t.put(i % 2 ? 'sabal' : 'almond', s + x, side, q2, { k: 0.6 + r() * 0.2, turn: r() * 6, dy: 0.08 }); t.put('croton', s + x, side, q2 + 1.6, { k: 0.7 }); } else if (r() < 0.66) car(x, q2, turn, 0.2); }
      for (const x of [-22, 0, 22]) { t.put('lamp_deco', s + x, side, 19.6, { k: 1.7 }); t.dot(s + x, side, 19.6, 7.6, 0xffe8c8, 1.8); } for (let i = 0; i < 9; i++) who(-22 + i * 5.4, i % 3 ? 31.5 : 20 + r() * 3); green(-34, 34, 3.6); for (const x of [-28, 28]) { t.put('dumpster', s + x, side, 38); grove(4, 36, 52); } for (const x of [-14, 3, 17]) t.put('bench', s + x, side, 32.4, { dy: 0.1 });
    } else if (what === 'church') {
      t.pad(s, side, 11, 26, 16, 0.03, 0xc8bca6, S.STONE); t.put('church', s, side, o, { tint: 0xf6ead2 }); for (const x of [-15, 15]) for (let q = 6; q < 40; q += 6) t.put('royal', s + x, side, q, { k: 0.75, turn: q }); green(-13, -4, 4); green(4, 13, 4); for (let i = 0; i < 5; i++) who(-5 + i * 2.4, 13 + r() * 4); for (const x of [-9, 9]) { t.put('oak', s + x, side, 11, { k: 0.7, turn: x }); t.put('bench', s + x * 0.55, side, 9, { turn: Math.PI }); } for (const x of [-10, -7, 7, 10]) t.put('bougainvillea', s + x, side, o + 1.4, { tint: 0xd8407a, turn: x });
    } else if (what === 'tank') {
      t.put('water_tower', s, side, o); t.dot(s, side, o, 35.6, 0xff3020, 4, 0.5); t.pad(s, side, 30, 22, 44, 0.02, 0xa89c88, S.CONCRETE); for (let x = -12; x <= 12; x += 3) t.put('fence', s + x, side, 7); for (let q = 8.5; q < 60; q += 3) for (const x of [-13.5, 13.5]) if (t.free(s + x, side, q, 1)) t.put('fence', s + x, side, q, { turn: Math.PI / 2 }); for (let i = 0; i < 4; i++) car(-9 + i * 5, 12, 0); t.put('shed', s + 8, side, 24, { k: 1.4 }); green(-13, 13, 4.6); t.put('container', s - 7, side, 26, { tint: 0x3f7a6a });
    } else if (what === 'drivein') {
      t.pad(s, side, 46, 84, 78, 0.02, 0x8f8778, S.SAND); const turn = side * 0.62, p = t.put('screen', s + 16, side, o + 24, { turn }); t.board(p, CELLS.screen, 0, 4.1, 0.03, 21.8, 11.1, { glow: 1.6 }); const q = t.put('pylon', s - 34, side, 6, { turn: Math.PI / 2 * side * 0.8 }); this.both(t, q, WILD[5], 6.95, 6.3, 1.15); t.board(q, CELLS.movies, 0, 5.1, 0.24, 6.0, 1.1); t.put('house_e', s + 30, side, 22, { tint: 0xf0b8c0 }); who(27, 18); who(29, 17); who(33, 18.4);
      for (let row = 0; row < 5; row++) for (let i = 0; i < 12; i++) if (r() < 0.7) car(-34 + i * 4.6 + row * 2, 26 + row * 8.5, Math.PI + turn, 0.6); for (let i = 0; i < 6; i++) t.dot(s - 34, side, 6, 2 + i, 0xff5ab0, 1.2, 1); t.dot(s + 16, side, o + 21, 11, 0xffb8d8, 12); for (let x = -42; x <= 42; x += 2) if (Math.abs(x + 26) > 4) t.put('hedge', s + x, side, 5.4, { k: [1, 1.4, 1] }); for (let i = 0; i < 12; i++) t.put(pick(['sabal', 'oak'], r()), s - 42 + i * 7.6, side, 88 + r() * 6, { k: 1, turn: r() * 6 });
    } else if (what === 'school') {
      lot(14, 18); t.put('school', s, side, o, { tint: 0xf2e2c0 }); for (let i = 0; i < 4; i++) t.put('school_bus', s - 20 + i * 11.6, side, 10, { dy: 0.03, turn: Math.PI / 2 }); for (let i = 0; i < 12; i++) t.put(pick(PEOPLE, r()), s - 16 + i * 3, side, 20 + r() * 6, { turn: r() * 6, k: i % 3 ? 0.78 : 1, tint: pick(SHIRTS, r()) }); green(-30, -6, 23.4); green(6, 30, 23.4); green(-30, 30, 3.8, 2.4); for (const x of [-29, -18, 18, 29]) t.put('oak', s + x, side, 26, { k: 0.7, turn: x });
    } else { // trailers: rows of single-wides under the palms
      t.pad(s, side, 34, w * 2 - 4, 64, 0.0, 0x6a7444, S.GRASS); for (let row = 0; row < 3; row++) t.pad(s, side, 5.4 + row * 21 + 1, w * 2 - 8, 4.4, 0.02, 0xb0a48c, S.SAND); const q = t.put('pylon', s - w + 8, side, 6, { turn: Math.PI / 2 * side * 0.8 }); this.both(t, q, WILD[4], 6.95, 6.3, 1.15);
      for (let x = -w + 18; x < w - 8; x += 17.5) for (let row = 0; row < 3; row++) { const u = 13 + row * 21, p = t.put('mobile_home', s + x, side, u, { turn: (r() - 0.5) * 0.1, tint: pick(WALLS, r()) }), by = (n, a, z, g = {}) => t.by(n, p, a, 0, z, g); if (r() < 0.7) by(pick(r() < 0.5 ? OLD : CARS, r()), -5.4, 4.4, { turn: 1.5, tint: pick(PAINTS, r()) }); if (r() < 0.6) for (let i = 0; i < 3; i++) by('flamingo', 2 + i * 0.9, 2 + r() * 2, { turn: r() * 6 }); by(pick(['sabal', 'coconut', 'banana', 'almond'], r()), 8.2, 1.4, { k: 0.7 + r() * 0.3, turn: r() * 6 }); by('sabal', 4, -6.5, { k: 0.8, turn: r() * 6 }); for (let i = 0; i < 4; i++) by(pick(BEDS, r()), -2 + i * 2, 0.6, { k: 0.6, tint: pick(BLOOM, r()), turn: r() * 6 }); by('board_fence', 8.6, -1.4, { turn: 1.57 }); if (r() < 0.45) by(pick(PEOPLE, r()), 1, 2.6, { turn: r() * 6, tint: pick(SHIRTS, r()) }); if (r() < 0.4) by('boat_trailer', 5.6, 4.6, { turn: 1.57, tint: pick(PAINTS, r()) }); by('postbox', -1, 6); t.dot(s + x + 1, side, u - 2.8, 2.7, pick([0xffc23a, 0xff5ab0, 0x5dffd8], r()), 0.8); }
    }
  }
  /** The same picture on both faces of a roadside sign. */
  both(t, p, cell, y, w, h) { t.board(p, cell, 0, y, 0.23, w, h); const q = t.on(p, 0, y, -0.23); q.ry += Math.PI; q.k = 1; t.board(q, cell, 0, 0, 0, w, h); }

  /** Roofs and crowns as far as anyone can see. */
  beyond(t, c, side, cross, taken) {
    const r = t.rnd, thin = Math.max(1.35, 1.75 / this.w.x.graphics.sceneryScale), s0 = c.s0 + 24 + r() * 100; if (r() < 0.4 && t.free(s0, side, 8, 6) && !taken(s0, 6) && Math.abs(s0 - cross) > 14) { const q = t.put('billboard_frame', s0, side, 26, { turn: side * 0.5 }); t.board(q, CELLS[pick(['ad0', 'ad1', 'ad2', 'ad3'], r())], 0, 7.05, 0.45, 11.9, 4.3, { glow: 0.8 }); }
    for (let o = 50; o < 340; o += 23 + o * 0.17) for (let s = c.s0 + r() * 10; s < c.s1; s += (17 + r() * 8 + o * 0.05) * thin) {
      if ((Math.abs(s - cross) < 42 && o < 196) || (o < 100 && taken(s, 8)) || !t.free(s, side, o, 9)) continue; const h = r();
      if (h < 0.62) { const H = pick(HOUSES, r()), p = t.put(H[0], s, side, o, { tint: pick(WALLS, r()), turn: (r() * 4 | 0) * 1.571 }); t.by(pick(TREES, r()), p, H[1] / 2 + 1, 0, 4, { k: 0.8 + r() * 0.4, turn: r() * 6 }); if (o < 130) { t.by('hedge', p, 0, 0, 7); t.by('hedge', p, 2, 0, 7); if (r() < 0.6) t.by(pick(CARS, r()), p, H[2], 0, H[3] + 3.4, { tint: pick(PAINTS, r()) }); if (r() < 0.5) t.by('pool', p, 0, 0.03, -16); } } else t.put(pick(TREES, r()), s, side, o, { k: 0.9 + r() * 0.5, turn: r() * 6 });
      if (r() < 0.12) t.dot(s, side, o - 6, 5, 0xffb45a, 1.2);
    }
  }
}
