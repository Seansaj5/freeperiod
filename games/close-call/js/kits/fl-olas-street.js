// Las Olas Boulevard: brick bays and wide pavements, low shops that are all different, cafés under parasols, an inn, a church and
// small squares; side streets run back between them to flats and cottages under old oaks. West of the last canal the houses of the
// garden quarter lead up to it.
import { S, hash, pick, shade } from './west-site.js';
import { CELLS, ICONS, SHOPS } from './fl-olas-signs.js';

const H = Math.PI / 2, FRONT = 8.2, WALK = 3.2, BACK = 31; // metres beyond the kerb: the shop fronts, where the pavement starts, the end of the yards behind the shops
export const FROM = 2852, TO = 3516; // the boulevard proper
export const STREETS = [2742, 2940, 3076, 3212, 3324, 3436]; // side streets, just beyond the crosswalks
const HALF = 7.4; // from the middle of a side street to the nearest shop
// width, name boards [x, y, z, width], and what stands on the pavement in front
const KIND = {
  ol_galeria: { w: 12, at: [[0, 3.15, -2.76, 3.8]], tints: 'wall', front: 'pots' }, ol_gallery: { w: 10, at: [[-2.5, 5.1, 0.325, 3.8]], front: 'art' }, ol_bistro: { w: 11, at: [[0, 3.52, 0.135, 5.2]], tints: 'cloth', front: 'cafe' },
  ol_jewel: { w: 7.5, at: [[0, 2.98, 0.105, 5.8]], front: 'none' }, ol_book: { w: 9, at: [[0, 3.08, 0.295, 5.6]], tints: 'paint', front: 'bench' }, ol_deco: { w: 10, at: [[-0.8, 3.36, 0.105, 4.2]], tints: 'wall', front: 'cafe2' },
  ol_brick: { w: 12, at: [[0, 3.96, 1.795, 5.4]], front: 'market' }, ol_court: { w: 16, at: [[-5.1, 3.3, 0.105, 3.4], [5.1, 3.3, 0.105, 3.4]], tints: 'wall', front: 'pots' }, ol_gelato: { w: 6.5, at: [[0, 3.5, 0.155, 4.8]], tints: 'wall', front: 'cafe2' },
  ol_loft: { w: 13, at: [[-3.3, 3.62, -0.225, 4.2], [3.3, 3.62, -0.225, 4.2]], front: 'boxes' }, ol_colonial: { w: 11, at: [[0, 3.58, 2.405, 4.8]], tints: 'wall', front: 'cafe2', reach: 2.6 }, ol_wine: { w: 8.5, at: [[0, 3.35, 0.115, 3.4]], tints: 'wall', front: 'lights' },
  ol_corner: { w: 13, at: [[-2.9, 3.78, 6.615, 5]], tints: 'wall', front: 'corner' }, ol_grill: { w: 14, at: [[-3.7, 3.55, -0.105, 5]], tints: 'cloth', front: 'valet' },
};
const ORDER = Object.keys(KIND).filter((k) => k !== 'ol_corner');
const WALLS = [0xfff4e0, 0xf6dcc0, 0xf2c8a4, 0xf8e8bc, 0xdfe8dc, 0xf4cfc4, 0xe8e2d4, 0xf0d6a4, 0xd6e4e6, 0xfaf6ec], CLOTH = [0xb8432f, 0x2f6a5a, 0x24486e, 0xd8a03a, 0x7a2f42, 0x3f8a8a], PAINT = [0x27443c, 0x26324a, 0x6a2a2c, 0x2a2c30, 0x4a6a62, 0xe8dcc0];
const CARS = ['parked_b', 'parked_f', 'parked_i', 'parked_a', 'parked_c', 'parked_f', 'parked_e', 'parked_i'], PAINTS = [0xf2f0ea, 0x1c1e22, 0xb8bcc0, 0x8f1f24, 0x1f3a5a, 0xe8d8b0, 0x2f5a4a, 0xd8dade, 0x5a5e64];
const FLOWERS = [0xffffff, 0xe0409a, 0xf08a3a, 0xf4e8f0, 0xd03a5a, 0xf0c040], SHADE = ['oak', 'oak', 'banyan', 'oak', 'poinciana', 'almond'];
const BRICKS = 0xa8674f, SLAB = 0xcfc3b0;

const L = {};

export class Boulevard {
  constructor(w) { this.w = w; this.rows = null; }

  /** The whole street at once, so that no shop stands beside or across from its twin: [side, from, width, kind, seed]. */
  plan() {
    const R = (this.rows = []); let n = 0;
    const fill = (side, a, b) => { // shops from a to b; what is left over becomes one garden
      const from = R.length; let s = a, k; while (b - s > 6.6 && (k = this.choose(side, s, b - s, n))) { R.push([side, s, KIND[k].w, k, n++]); s += KIND[k].w + 0.1; }
      const left = b - s; if (left < 1.5) { for (let i = from; i < R.length; i++) R[i][1] += (left * (i - from + 1)) / (R.length - from + 1); return; }
      const at = from + ((R.length - from) >> 1), g = [side, at < R.length ? R[at][1] : s, left, 'garden', n++]; for (let i = at; i < R.length; i++) R[i][1] += left; R.splice(at, 0, g);
    };
    for (const side of [1, -1]) {
      const cuts = STREETS.filter((q) => q > FROM && q < TO), fixed = side > 0 ? [[3000, 17, 'square'], [3372, 15, 'square']] : [[3247, 42, 'inn'], [3132, 17, 'square']];
      let a = FROM; for (const q of [...cuts, TO + HALF]) {
        let s = a, b = q - HALF; if (side > 0 && a > FROM) { R.push([side, s, 13, 'ol_corner', n++]); s += 13.1; } if (side < 0 && q < TO) { R.push([side, b - 13, 13, 'ol_corner', n++]); b -= 13.1; }
        for (const [at, w, what] of fixed.filter(([at]) => at > a && at < q).sort((u, v) => u[0] - v[0])) { fill(side, s, at); R.push([side, at, w, what, n++]); s = at + w + 0.1; }
        fill(side, s, b); a = q + HALF;
      }
    }
    this.open = new Set(); for (const q of R) { const before = R.find((o) => o[0] === q[0] && Math.abs(o[1] + o[2] - q[1]) < 0.6); if (!before || before[3] === 'square' || before[3] === 'garden') this.open.add(q[4]); }
    return R;
  }
  choose(side, s, room, i) {
    const near = this.rows.filter(([d, a, w]) => (d === side ? s - a - w < 34 : Math.abs(a + w / 2 - s - 6) < 26)).map((q) => q[3]);
    for (let q = 0; q < ORDER.length; q++) { const k = ORDER[(i * 5 + q + (side > 0 ? 0 : 3)) % ORDER.length]; if (KIND[k].w <= room && !near.includes(k)) return k; }
    return ORDER.find((k) => KIND[k].w <= room) || null;
  }

  fill(t, c) {
    if (!this.rows) this.plan();
    const a = Math.max(c.s0, FROM), b = Math.min(c.s1, TO);
    if (b > a) for (const side of [-1, 1]) this.pavement(t, c, side, a, b);
    for (const [side, s, w, kind, n] of this.rows) { const m = s + w / 2; if (m < c.s0 || m >= c.s1) continue; if (!t.free(m, side, FRONT + 8, Math.min(8, w / 2))) continue; if (kind === 'inn') this.inn(t, side, m, n); else if (kind === 'square') this.square(t, side, m, w, n); else if (kind === 'garden') this.garden(t, side, m, w, n); else this.shop(t, side, m, kind, n); }
    for (const s of STREETS) if (s >= c.s0 && s < c.s1) for (const side of [-1, 1]) this.sideStreet(t, c, side, s);
    if (c.s0 < FROM) this.quarter(t, c, Math.max(c.s0, 2658), Math.min(c.s1, FROM));
  }
  onStreet(s, r) { return STREETS.some((q) => Math.abs(q - s) < r); }

  // ---------------------------------------------------------------- the pavement

  pavement(t, c, side, a, b) {
    const r = t.rnd, y = 0.1;
    for (let s = a; s < b - 0.01; ) { // up to the next side street, never longer than ten metres
      const x = STREETS.find((q) => q + 5.4 > s + 0.01 && q - 5.4 < s + 10), e0 = Math.min(b, Math.floor(s / 10 + 1.001) * 10);
      if (x && s >= x - 5.4 - 0.01) { s = Math.min(b, x + 5.4); continue; }
      const e = x ? Math.min(e0, x - 5.4) : e0, o = { step: 5 };
      t.strip(s, e, side, -0.02, 0.42, 0.18, 0xb9b0a0, S.CONCRETE, o); t.strip(s, e, side, 0.42, 1.0, 0.18, 0xb9b0a0, S.CONCRETE, { ...o, dy1: 0.02 }); // a low mountable kerb, then the bays
      t.strip(s, e, side, 1.0, WALK, 0.02, shade(BRICKS, 0.82), S.BRICK, o); t.kerb(s, e, side, WALK, 0, y, 0xd8cfbe, S.STONE);
      t.strip(s, e, side, WALK, WALK + 0.3, y, 0xd8cfbe, S.STONE, o); t.strip(s, e, side, WALK + 0.3, WALK + 1.5, y, BRICKS, S.BRICK, o); t.strip(s, e, side, WALK + 1.5, FRONT - 0.6, y, SLAB, S.STONE, o); t.strip(s, e, side, FRONT - 0.6, FRONT + 0.4, y, BRICKS, S.BRICK, o);
      t.strip(s, e, side, FRONT + 0.4, BACK, 0.0, 0x8b857b, S.ASPHALT, { step: 10 }); t.strip(s, e, side, BACK, BACK + 5, 0.0, 0x7a8a4e, S.GRASS, { step: 10, dy1: -0.3 }); s = e;
    }
    // every 26 m a planted island in the row of bays: the road's own lamps stand in every second one
    for (let k = Math.ceil(a / 26); k * 26 < b; k++) {
      const s = k * 26, lamp = side < 0 ? k % 2 === 0 : k % 2 !== 0, h = hash(k, side, 3); if (this.onStreet(s, 9.5)) continue;
      if (t.free(s, side, 4, 1)) {
        t.put('bulb_out', s, side, 1.9, { y: 3.2 });
        const at = s + (lamp ? 1.3 : 0), big = !lamp && h > 0.25; this.w.tree(t, t.put(big ? 'oak' : 'royal', at, side, big ? 2.6 : 1.9, { y: 3.18, turn: h * 6, k: big ? 0.55 + h * 0.08 : 0.88 + h * 0.2 }), big ? 'oak' : 'royal');
        for (const q of [-1.9, lamp ? -0.6 : -0.9, 0.9, 2.0]) t.put(pick(['flowerbed', 'fern', 'croton', 'flowerbed', 'agave', 'bush_flower'], hash(k, side, q * 10)), s + q, side, 1.8 + hash(k, q) * 0.4, { y: 3.27, turn: h * 6 + q, k: 0.6, tint: pick(FLOWERS, hash(k, q, 5)) });
      }
      for (const q of [6.9, 13, 19.1]) { const u = hash(k * 3 + side, q); if (u < 0.2 || s + q > b - 3 || this.onStreet(s + q, 9) || !t.free(s + q, side, 2, 1.5)) continue; const i = (k * 3 + Math.round(q / 6.3)) * 3 + (side > 0 ? 1 : 0); t.put(CARS[(i + Math.floor(u * 3)) % CARS.length], s + q, side, 1.98, { y: 3.225, turn: H + (u - 0.5) * 0.04, tint: PAINTS[(i + (u > 0.6 ? 1 : 0)) % PAINTS.length] }); }
      const l = s + 13; if (!this.onStreet(l, 8) && l < b && t.free(l, side, 4, 1)) { const p = t.put('lamp_olas', l, side, WALK + 0.7, { y: 3.3, turn: H }); for (const q of [-1, 1]) { const g = t.on(p, q * 0.6, 4.18, 0); t.glint(g.x, g.y, g.z, 0xffdca4, 1.6); } t.pool(-p.x, 3.325, p.z, 5.6, 0xffc27a, 0.3); }
      if (h > 0.5 && !this.onStreet(s + 9, 8) && s + 9 < b) t.put(h > 0.75 ? 'bin' : 'bike_rack', s + 9, side, WALK + 0.8, { y: 3.3, turn: h > 0.75 ? 0 : H });
    }
  }

  // ---------------------------------------------------------------- the shops

  shop(t, side, s, m, n) {
    const K = KIND[m], h = (i) => hash(n * 3 + side, i, 11), corner = m === 'ol_corner', tint = K.tints === 'wall' ? pick(WALLS, h(1)) : K.tints === 'cloth' ? pick(CLOTH, h(1)) : K.tints === 'paint' ? pick(PAINT, h(1)) : 0xffffff;
    const p = t.put(m, s, side, FRONT + (corner ? 6.5 : 0), { y: 3.29, tint }), z0 = corner ? 6.5 : 0, names = SHOPS[m];
    K.at.forEach(([x, y, z, w], i) => { const k = (n + i + Math.floor(h(2) * 3)) % names.signs.length; t.board(p, CELLS[m + k], x, y, z, w, w / names.by, { glow: m === 'ol_gallery' ? 0.3 : m === 'ol_gelato' ? 0.45 : 1.1 }); });
    if (this.open.has(n)) { const k = Math.floor(h(8) * 3) % names.signs.length, high = m === 'ol_bistro' || m === 'ol_grill' ? 1.9 : 4.6, w = Math.min(7, high > 3 ? 7 : 6); if (['ol_brick', 'ol_bistro', 'ol_book', 'ol_galeria', 'ol_loft'].includes(m)) t.board(p, CELLS[m + k], side * (K.w / 2 + 0.05), high, -6.6, w, w / names.by, { turn: side * H, glow: 0.35 }); } // painted on the end wall the driver sees
    if (corner) { const k = Math.floor(h(3) * 3); t.board(p, CELLS[m + k], 6.615, 3.78, 2.9, 5, 5 / names.by, { turn: H, glow: 1.1 }); }
    if (h(4) < 0.6 && !corner && m !== 'ol_galeria' && m !== 'ol_colonial') { const x = (h(5) < 0.5 ? -1 : 1) * (K.w / 2 - 0.3), q = m === 'ol_brick' ? 4.9 : 2.75; t.by('blade_olas', p, x, q, 0); for (const k of [-1, 1]) t.board(p, CELLS['icon_' + pick(ICONS, h(6))], x + k * 0.035, q + 0.04, 0.72, 0.62, 0.62, { turn: k * H, glow: 0.7 }); }
    this.front(t, p, K, z0, h, n);
    t.spill(p, 0, 0.03, z0 + (m === 'ol_galeria' ? -2.6 : 0), K.w - 0.4, m === 'ol_galeria' ? 7.4 : 5.4, 0xffb868, 0.42); if (corner) t.glows.push({ ...t.glows.at(-1), ...(({ x, z }) => ({ x, z }))(t.on(p, 9, 0, 0, {})), ry: p.ry + H, l: 5 });
    // behind: bins, a van, the neighbour's oak looking over the roof
    const back = (x, z, name, o) => t.by(name, p, x, -0.1, z, o); if (h(20) < 0.55) back((h(21) - 0.5) * 5, -19.2 + z0, 'dumpster', { tint: pick([0x2f5a44, 0x3a4a6a, 0x5a5e60], h(22)) });
    if (h(23) < 0.5) back((h(24) - 0.5) * 6, -20.6 + z0, pick(CARS, h(25)), { turn: H + (h(26) - 0.5) * 0.1, tint: pick(PAINTS, h(27)) }); if (h(28) < 0.72) t.by(pick(SHADE, h(29)), p, (h(30) - 0.5) * 7, -0.45, -26.6 + z0, { turn: h(31) * 6, k: 0.85 + h(32) * 0.3 });
  }
  /** Tables, plants, boards: what a shop puts out on the pavement. z0: the shop front in the model. */
  front(t, p, K, z0, h, n) {
    const { front, w } = K, put = (name, x, z, o) => t.by(name, p, x, 0.012, z0 + z, o), cloth = pick([0xf7f1e4, 0xf7f1e4, 0xb8432f, 0x2f6a5a, 0x24486e, 0xe8c46a], h(40));
    const sit = (x, z, turn) => { if (h(x * 7 + z) < 0.3) put(h(x + z * 3) < 0.5 ? 'person_g' : 'person_h', x, z, { turn, tint: pick([0xf4f0e6, 0x7fb8d8, 0xe8c45a, 0xd8574a, 0x8fc0a0, 0x2f3a44], h(x * 3 + z)) }); };
    // lamps over the tables: slim posts by the kerb, a string from one to the next
    const strings = (z, kind = 'warm') => { const X = w / 2 - 0.5, n = Math.max(1, Math.round((2 * X) / 5.4)), at = (i) => -X + (2 * X * i) / n; for (let i = 0; i <= n; i++) { t.post(p, at(i), z0 + z, 3.7); if (i < n) t.hang(p, [at(i), 3.66, z0 + z], [at(i + 1), 3.66, z0 + z], 0.42, kind, 0.03, { wide: 3 }); } };
    if (front === 'cafe2' || front === 'corner') strings(4.6);
    if (front === 'cafe') { for (const x of [-3.6, 0, 3.6]) put('cafe_four', x, 3.35, { tint: cloth, turn: (h(x + 9) - 0.5) * 0.4 }); for (const x of [-w / 2 + 1.4, -1.9, 1.9, w / 2 - 1.4]) if (Math.abs(x) > 2 || h(41) > 0.5) put('planter_box', x, 4.72); put('aboard', w / 2 - 0.6, 3.6, { turn: 0.4 }); strings(4.6); sit(-3.12, 2.65, -0.6 + Math.PI); sit(4.0, 4.0, 2.2); }
    else if (front === 'cafe2') { for (const x of [-w / 2 + 1.7, 0.2, w / 2 - 1.8]) put(h(x + 5) > 0.45 ? 'cafe_two' : 'cafe_four', x, 3.5, { tint: cloth, turn: (h(x) - 0.5) * 0.8 }); put('aboard', -w / 2 + 0.8, 2.9, { turn: -0.3 }); sit(-w / 2 + 2.38, 3.5, -H); }
    else if (front === 'pots') { for (const x of [-w / 2 + 0.7, w / 2 - 0.7]) put('urn', x, 0.75, { turn: h(x) * 6 }); put('cafe_two', -w / 4, 2.3, { turn: 0.2 }); if (h(42) > 0.5) put('cafe_two', w / 4, 2.4, { turn: -0.2 }); }
    else if (front === 'market') { put('fruit_kiosk', -3.4, 2.9, {}); put('cafe_two', 1.6, 2.9); put('cafe_two', 3.9, 2.9, { turn: 0.5 }); put('urn', 0.3, 0.7); }
    else if (front === 'lights') { put('aboard', -3.6, 3.3, { turn: 0.3 }); for (const x of [-4.1, 4.1]) put('urn', x, 3.0); put('bougainvillea', -3.9, 0.6, { tint: 0xe0409a, k: 0.95 }); }
    else if (front === 'valet') { put('valet', 0.8, 3.6); for (const x of [-6.2, -3.2, 5.8]) put('planter_box', x, 1.9, { k: [0.9, 1, 1] }); put('urn', -0.6, 0.6); put('urn', 2.1, 0.6); for (const x of [-4.8, 4.4]) put('cafe_four', x, 3.6, { tint: cloth }); }
    else if (front === 'boxes') { for (const x of [-3.4, 3.4]) put('planter_box', x, 0.9); put('bench', 0, 1.0); }
    else if (front === 'bench') { put('bench', 0, 3.4, { turn: Math.PI }); put('aboard', 1.4, 1.6, { turn: 0.3 }); }
    else if (front === 'art') { put('topiary', -4.4, 0.9); put('topiary', 4.4, 0.9); }
    else if (front === 'corner') { for (const x of [-4.6, -1.4]) put('cafe_four', x, 3.4, { tint: cloth }); put('aboard', 1.2, 2.4, { turn: 0.5 }); for (const x of [-5.4, -2.9]) put('planter_box', x, 4.75); }
  }

  /** A little square between two shops: a fountain or a clock, two oaks full of lamps, benches. */
  square(t, side, s, w, n) {
    const p = t.put('ol_fountain', s, side, FRONT + 6.4, { y: 3.3, k: 0.86 }), q = { ...p, k: 1 }, add = (name, x, z, o) => t.by(name, q, x, 0, z, o); t.flat({ ...q, y: 3.31 }, 0, -2, w - 0.2, 17, 0, 0xcdbda2, S.STONE); t.flat({ ...q, y: 3.318 }, 0, 0, 9.4, 9.4, 0, BRICKS, S.BRICK);
    for (const x of [-1, 1]) { this.w.tree(t, add('oak', x * (w / 2 - 2.4), -6.4, { k: 0.66, turn: n + x }), 'oak'); add('bench', x * (w / 2 - 2.2), 1.2, { turn: -x * H }); add('bench', x * 2.6, -5.0, {}); add('planter_box', x * (w / 2 - 1.5), 5.6); add('urn', x * 3.6, 4.6);}
    { const X = w / 2 - 1.1, C = [[-X, 3.4], [X, 3.4], [X, -8.6], [-X, -8.6]]; for (const [x, z] of C) t.post(q, x, z, 4.9); C.forEach(([x, z], i) => { const [u, v] = C[(i + 1) % 4]; t.hang(q, [x, 4.86, z], [u, 4.86, v], 0.75, 'warm', 0.03); }); for (const [a, b] of [[0, 2], [1, 3]]) t.hang(q, [C[a][0], 4.86, C[a][1]], [C[b][0], 4.86, C[b][1]], 0.7, 'warm', null); }
    add('ol_clock', w / 2 - 2.6, 4.4); t.pool(-p.x, 3.34, p.z, 8, 0xffc27a, 0.3); add('arbor', 0, -9.6, { k: 1.15 }); for (let x = -w / 2 + 1; x < w / 2; x += 2.1) add('hedge', x, -10.4, { k: [1, 1.5, 1] }); for (const x of [-4.6, 4.6]) add('bougainvillea', x, -9.7, { tint: 0xe0409a }); this.w.tree(t, add('banyan', 1, -18, { k: 0.95, turn: n }), 'banyan', 0.5);
  }
  /** A gap: a path between hedges to a garden behind. */
  garden(t, side, s, w, n) {
    const p = t.spot(s, side, FRONT + 1, {}); Object.assign(p, { y: 3.3, ry: p.h + side * H, k: 1 }); const add = (name, x, z, o) => t.by(name, p, x, 0, z, o); t.flat(p, 0, -6.4, w, 14, 0.004, 0x5d8f3a, S.GRASS); t.flat(p, 0, -6.4, 1.7, 14, 0.02, 0xcdbda2, S.STONE);
    if (w > 3) { add('arbor', 0, -0.4, { k: Math.min(1, w / 4) }); for (let z = -1.6; z > -12; z -= 2.2) for (const x of [-1, 1]) add(pick(['hedge_low', 'flowerbed', 'hibiscus', 'hedge_low'], hash(n, z)), x * 1.7, z, { turn: H, k: 0.8, tint: pick(FLOWERS, hash(n, z, 2)) }); }
    if (w > 6) for (const x of [-1, 1]) { this.w.tree(t, add(x > 0 ? 'poinciana' : 'oak', x * (w / 2 - 1.6), -6, { k: 0.55, turn: n + x }), x > 0 ? 'poinciana' : 'oak'); add('bench', x * 2.6, -3.4, { turn: -x * H }); }
    add('royal', w > 3 ? 0 : 0.4, -13.6, { k: 0.95, turn: n });
  }
  /** The Rivermere Inn: a drive under its porch, a clipped garden, two parasols and old trees. */
  inn(t, side, s, n) {
    const p = t.put('ol_inn', s, side, FRONT + 8.4, { y: 3.32 }), q = { ...p, k: 1 }, add = (name, x, z, o) => t.by(name, q, x, 0, z, o); t.flat(q, 0, -4.2, 41.8, 25, -0.008, 0x5d8f3a, S.GRASS); t.flat(q, 0, 4.2, 41.8, 8.2, 0.0, 0x5d8f3a, S.GRASS);
    t.flat(q, 0, 3.6, 24, 6.6, 0.012, 0xb98f74, S.BRICK); for (const x of [-1, 1]) { t.flat(q, x * 13.6, 5.6, 5.6, 6.8, 0.02, 0xb98f74, S.BRICK); this.w.tree(t, add('royal', x * 9.6, 7.4, { k: 1.05, turn: x }), 'royal'); this.w.tree(t, add('royal', x * 17.9, 6.8, { k: 1.0, turn: x + 1 }), 'royal'); this.w.tree(t, add('oak', x * 23.4, -10, { k: 0.8, turn: x }), 'oak', 0.6); for (const z of [1.4, 3.6]) add('cafe_four', x * 17.6, z, { tint: 0x4f7f6c }); for (const u of [10.9, 16.6, 19.6]) add('hedge_low', x * u, 7.6, { k: [1.2, 0.9, 1] }); add('urn', x * 5.4, 6.6); add('topiary', x * 7.2, 1.2); }
    for (const x of [-7.2, -4.9, 4.9, 7.2]) add('flowerbed', x, 7.4, { k: 1.1, tint: pick(FLOWERS, hash(x, n)) }); add('parked_f', -1.7, 3.6, { turn: H, tint: 0x8f1f24 }); add('parked_b', 6.6, 3.4, { turn: H, tint: 0xf2f0ea }); add('valet', 3.0, 1.2); t.pool(-q.x, 3.36, q.z, 9, 0xffbe74, 0.4); for (const x of [-1, 1]) for (const z of [1.3, 4.6]) { const g = t.on(q, x * 4, 3.4, z); t.glint(g.x, g.y, g.z, 0xffd9a0, 1.6); }
  }

  // ---------------------------------------------------------------- behind the shops

  sideStreet(t, c, side, s) {
    if (!t.free(s, side, 14, 5)) return; const L = t.free(s, side, 150, 8) ? 158 : t.free(s, side, 96, 8) ? 104 : 40, p = t.spot(s, side, 0, {}), h = (i) => hash(s, side, i), W = 3.6, quiet = s < FROM; Object.assign(p, { y: 0, ry: p.h + side * H, k: 1 });
    const Y = (o) => (o < 12 ? 3.215 : o < BACK ? 3.215 - (0.24 * (o - 12)) / (BACK - 12) : 2.975), ramp = (x0, x1, o0, o1, dy, col, kind, dy1 = dy) => { const a = (x, o, e) => { const q = t.on(p, x, Y(o) + e, -o, {}); return [q.x - c.base.x, q.y, q.z - c.base.z]; }; t.land.quad(a(x0, o0, dy), a(x1, o0, dy), a(x1, o1, dy1), a(x0, o1, dy1), col, kind, { uv: [x0, o0, x1, o1] }); };
    ramp(-W - 1.6, W + 1.6, -0.02, 0.42, 0.165, 0xb9b0a0, S.CONCRETE); ramp(-W - 1.6, W + 1.6, 0.42, 1.2, 0.165, 0xb9b0a0, S.CONCRETE, 0.0); ramp(-W - 1.8, W + 1.8, 1.2, 3.0, 0, 0x716e69, S.ASPHALT);
    for (const [a, b] of [[3, 12], [12, BACK], [BACK, L]]) { ramp(-W, W, a, b, 0, 0x716e69, S.ASPHALT); for (const k of [-1, 1]) { const x0 = k > 0 ? W : -W - 1.8, x1 = k > 0 ? W + 1.8 : -W; ramp(x0, x1, a, b, 0.11, a < BACK ? BRICKS : 0xc4baa8, a < BACK ? S.BRICK : S.CONCRETE); const v = (o, e) => { const q = t.on(p, k * W, Y(o) + e, -o, {}); return [q.x - c.base.x, q.y, q.z - c.base.z]; }; if (k > 0) t.land.quad(v(a, 0), v(b, 0), v(b, 0.11), v(a, 0.11), 0xd0c8b8, S.CONCRETE); else t.land.quad(v(b, 0), v(a, 0), v(a, 0.11), v(b, 0.11), 0xd0c8b8, S.CONCRETE); } }
    for (let o = 6; o < L - 3; o += 7) ramp(-0.06, 0.06, o, o + 2.6, 0.02, 0xe4c060, S.PAINT);
    const at = (name, x, o, u = {}) => t.by(name, p, x, Y(o) + (u.up ?? 0.02), -o, u);
    if (!quiet) for (let o = 9; o < 30; o += 6.6) { const e = { ...p, y: Y(o) }; t.hang(e, [-7.1, 5.7, -o], [7.1, 5.7, -o], 0.95, 'warm', 0.13, { wide: 3.4 }); } // lamps from corner to corner
    for (let o = 16; o < L - 8; o += 6.4) for (const k of [-1, 1]) if (hash(s + k, o, side) < 0.5) at(pick(CARS, hash(s, o, k)), k * (W - 1.05), o, { turn: k > 0 ? 0 : Math.PI, tint: pick(PAINTS, hash(o, s, k + 3)) });
    for (let o = BACK + 3; o < L; o += 13) for (const k of [-1, 1]) { const big = hash(o, s, k) > 0.3, q = at(big ? 'oak' : 'royal', k * (W + 2.9), o, { up: -0.1, turn: o + k, k: big ? 0.72 + 0.2 * hash(o, k, s) : 1 }); if (o < 60 && !quiet) this.w.tree(t, q, big ? 'oak' : 'royal', 0.5); }
    for (let o = BACK - 3; o < L; o += 26) { const q = at('lamp_deco', (o % 52 < 26 ? 1 : -1) * (W + 0.6), o, { up: 0.11, turn: H }), g = t.on(q, 0, 3.5, 0); t.glint(g.x, g.y, g.z, 0xffd9a0, 1.5); t.pool(-q.x, q.y + 0.03, q.z, 5, 0xffc27a, 0.25); }
    // the houses: big ones first, each with a hedge, a path and something in flower
    for (const k of [-1, 1]) {
      let o = BACK + 7, i = 0; while (o < L - 8) {
        const u = hash(s, i, k * side + 7), [name, w, d] = pick(quiet ? [['bung_porch', 11, 11], ['bung_stucco', 12, 11], ['apt_town', 21, 12], ['bung_porch', 11, 11]] : [['apt_garden', 20, 12], ['bung_stucco', 12, 11], ['apt_deco', 16, 12], ['bung_porch', 11, 11], ['apt_town', 21, 12]], (u + i * 0.41 + (k > 0 ? 0.2 : 0)) % 1), m = o + w / 2; if (o + w > L) break;
        const X = W + 1.8 + 4.6, turn = -k * H; t.flat(p, k * (X + 6), -m, 25, w + 4, 3.0, 0x5d8f3a, S.GRASS); at(name, k * X, m, { turn, up: 0.04, tint: pick(WALLS, hash(i, s, k)) }); t.flat(p, k * (X - 2.4), -m, 4.8, 1.5, 3.03, 0xc9bda6, S.CONCRETE);
        for (let q = -w / 2; q <= w / 2; q += 2.2) if (Math.abs(q) > 1.4) at(pick(['hedge_low', 'hedge_low', 'hibiscus', 'croton'], hash(q, i, s)), k * (W + 2.5), m + q, { turn: H, k: 0.85, tint: pick(FLOWERS, hash(q, s, i)) });
        for (const q of [-0.34, 0.3]) at(pick(['bougainvillea', 'fan_palm', 'hibiscus', 'date_palm', 'banana'], hash(q * 50, i, s + k)), k * (X - 1.2), m + q * w, { turn: q * 9, k: 0.6, tint: pick(FLOWERS, hash(i, q * 9, k)) });
        at(pick(SHADE, hash(i, s, 9)), k * (X + d + 7), m + 2, { up: -0.15, turn: u * 6, k: 0.85 + u * 0.25 }); at(pick(['banana', 'coconut', 'almond', 'sabal'], hash(i, s, 12)), k * (X + d + 3), m - w * 0.36, { up: -0.1, turn: u * 5, k: 0.8 }); o += w + 4.5; i++;
      }
    }
  }

  /** A little public garden on a corner that no house takes: hedge along the pavement, a path under an arbour, benches, beds and shade. m: station of its middle, w: how wide. */
  pocket(t, m, side, w) {
    if (!t.free(m, side, 24, w / 2)) return; const h = (i) => hash(m, side, i, 7), out = 12.5, q = { ...t.put('arbor', m, side, out, { y: 3.21, tint: 0xffffff }), k: 1 }, add = (n, x, z, o = {}) => t.by(n, q, x, 0.01, z, o), g = out - 4.2;
    t.flat(q, 0, -1.5, 2.4, 2 * g + 1, 0.03, 0xb98f74, S.BRICK); t.flat(q, 0, -g - 3.6, w - 3, 5, 0.032, 0xcdbda2, S.STONE);
    for (const x of [-1, 1]) {
      const n = Math.max(1, Math.round((w / 2 - 1.5) / 4)), l = (w / 2 - 1.5) / n; for (let i = 0; i < n; i++) add('hedge4', x * (1.5 + l * (i + 0.5)), g, { k: [l / 4, 0.5, 1] });
      for (let i = 0; i < 5; i++) add(pick(['flowerbed', 'hibiscus', 'croton', 'flowerbed', 'bush_flower', 'agave'], h(i * 2 + x)), x * (2.3 + (i % 2) * 1.5), g - 1.7 - i * 2.3, { k: 0.75 + h(i + 20 + x) * 0.35, turn: h(i + 30) * 6, tint: pick(FLOWERS, h(i + 40 + x)) });
      add('bench', x * 2.6, -g - 2.4, { turn: -x * H }); add('urn', x * (w / 2 - 2), -g - 5.4); add(x > 0 === h(3) > 0.5 ? 'poinciana' : 'oak', x * (w / 2 - 1.2), -1.5 - h(4 + x) * 3, { up: -0.1, k: 0.55 + h(6 + x) * 0.12, turn: h(8 + x) * 6 }); add(pick(['sabal', 'date_palm', 'fan_palm'], h(10 + x)), x * (w / 2 - 1), g - 3.4, { up: -0.1, k: 0.62, turn: h(12 + x) * 6 });
    }
    for (let i = 0; i < 3; i++) add(pick(['hedge_low', 'philodendron', 'hibiscus'], h(50 + i)), (i - 1) * w * 0.3, -g - 7.2, { k: 1, tint: pick(FLOWERS, h(60 + i)) }); add(pick(SHADE, h(70)), 0, -g - 12, { up: -0.1, k: 0.8, turn: h(71) * 6 });
    for (let z = g - 1.2; z > -g; z -= 3.2) for (const x of [-1.35, 1.35]) t.spark(-t.on(q, x, 0, z, L).x, 3.32, L.z, 0xffd9a0, 0.3); t.pool(-q.x, 3.26, q.z, 5, 0xffc27a, 0.28);
  }

  /** The garden quarter before the boulevard: old houses back from the road behind hedges, under oaks, and the church. */
  quarter(t, c, a, b) {
    const LOTS = [[2676, 30, 'man_old', 0xfaf2e0], [2708, 28, 'man_bermuda', 0xf4d8c8], [2774, 28, 'man_med', 0xf5dcc0], [2801, 25, 'man_mid', 0xfffaf0], [2830, 30, 'ol_church', 0xffffff]], LEFT = [[2674, 28, 'man_mid', 0xffffff], [2706, 30, 'man_palazzo', 0xf6e2c4], [2772, 26, 'man_curve', 0xffffff], [2802, 24, 'man_old', 0xe2ece6], [2832, 24, 'apt_town', 0xffffff]];
    for (const side of [-1, 1]) {
      for (let s = a; s < b - 0.01; s += 8) { const e = Math.min(b, s + 8), m = (s + e) / 2; if (this.onStreet(m, 6) || !t.free(m, side, 12, 3)) continue; t.strip(s, e, side, 2.85, 48, 0.02, 0x5d8f3a, S.GRASS, { step: 8, y: 3.2 }); t.strip(s, e, side, 48, 54, 0.02, 0x5d8f3a, S.GRASS, { step: 8, y: 3.2, dy1: -0.4 }); }
      for (const [m, w] of [[2729, 13.4], [2753.5, 9.6]]) if (m >= c.s0 && m < c.s1) this.pocket(t, m, side, w);
      for (const [m, w, name, tint] of side > 0 ? LOTS : LEFT) {
        if (m < c.s0 || m >= c.s1 || !t.free(m, side, 20, 10)) continue; const church = name === 'ol_church', out = church ? 12 : 17, h = (i) => hash(m, side, i), p = t.put(name, m, side, out, { y: 3.21, tint }), q = { ...p, k: 1 }, add = (n, x, z, o) => t.by(n, q, x, 0.01, z, o), g = out - 4.4;
        t.flat(q, 0, g / 2 + 0.6, church ? 5 : 2.2, g - 1, 0.03, 0xcdbda2, S.STONE); if (!church) { t.flat(q, w / 2 - 2.6, g / 2 - 7, 4.2, g + 14, 0.035, 0xb98f74, S.BRICK); add(pick(CARS, h(1)), w / 2 - 2.6, 3 - h(2) * 3, { turn: h(3) > 0.5 ? 0 : Math.PI, tint: pick(PAINTS, h(4)) }); }
        t.spill(q, 0, 0.09, church ? 1.6 : 0.6, w * 0.66, 5.5, 0xffc27a, 0.34); for (let z = 2.6; z < g; z += 2.6) for (const x of [-1, 1]) t.spark(-t.on(q, x * 1.5, 0, z, L).x, 3.32, L.z, 0xffd9a0, 0.3);
        if (church) for (const x of [-1, 1]) { for (let i = 0; i < 4; i++) add(pick(['flowerbed', 'hibiscus', 'flowerbed', 'agave'], h(i + 80 + x)), x * (4.4 + i * 2.4), 4.6 + (i % 2), { k: 0.9, tint: pick(FLOWERS, h(i + 90 + x)) }); add('bench', x * 4.2, 2.6, { turn: -x * H }); }
        const wall = h(5) > 0.5 || church; for (const [x0, x1] of church ? [[-w / 2, -3.2], [3.2, w / 2]] : [[-w / 2, -1.6], [1.6, w / 2 - 5]]) { const m2 = Math.max(1, Math.round((x1 - x0) / 4)); for (let i = 0; i < m2; i++) add(wall ? 'gwall' : 'hedge4', x0 + ((x1 - x0) * (i + 0.5)) / m2, g, { k: [(x1 - x0) / m2 / 4, wall ? 0.7 : 0.62, 1], tint: 0xfff8ea }); }
        for (const x of [-1, 1]) { if (!church) add('gate_post', x * 1.75, g, { k: 0.72 }); this.w.tree(t, add(x > 0 === h(6) > 0.5 ? 'oak' : 'poinciana', x * (w / 2 - 6.5), g - 5.4, { up: -0.1, k: 0.72 + h(7 + x) * 0.2, turn: h(9 + x) * 6 }), x > 0 === h(6) > 0.5 ? 'oak' : 'poinciana', church ? 0.8 : 0.35); add('royal', x * 3.4, g - 2.2, { k: 0.95 }); add('royal', x * (w / 2 - 0.6), g + 1.6, { k: 1 }); }
        for (let i = 0; i < 7; i++) add(pick(['hibiscus', 'bougainvillea', 'croton', 'bush_flower', 'agave', 'philodendron', 'fern'], h(20 + i)), (i - 3) * w * 0.12 + (i === 3 ? 1.9 : 0), i % 2 ? 1.6 : g - 1.1, { k: 0.5 + h(30 + i) * 0.35, turn: h(40 + i) * 6, tint: pick(FLOWERS, h(50 + i)) });
        for (const [x, z] of [[-w / 2 + 3, -24], [w / 2 - 4, -27], [0, -23]]) add(pick(SHADE, h(x + 60)), x, z - (church ? 8 : 0), { k: 0.9 + h(x + 70) * 0.25, turn: h(x) * 6 }); for (let i = 0; i < 5; i++) add('hedge4', -w / 2 - 0.2, 6 - i * 6.6, { k: [1.65, 0.85, 1], turn: H });
      }
    }
  }
}
