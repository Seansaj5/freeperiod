// The sea side of A1A: the brick promenade, the wave wall and its gates, dunes, palms, and a day's worth of things on the sand.
import { S, Site, pick, shade } from './west-site.js';
import { HALF, WALL, wallTop } from './fl-shore-glow.js';
import { DUNES, GATES, WALLS, flat } from './fl-shore-plan.js';

const Y = 3.2, SAND = 0xe5d2b0, WHITE = 0xfbfbf9, BRICK = 0xc4907a, PALE = 0xe8dccb;
const OUTS = [8.85, 10.5, 12.2, 14, 16, 18, 20.5, 24, 29, 35, 42, 50, 58, 66, 73];
const TOWEL = [0xe8685a, 0x2f9fa6, 0xf0a04a, 0xf4f1ea, 0x5a8fd0, 0xf6d04a], CLOTH = [0x1f7f9a, 0xe8685a, 0xf0a04a, 0x2f6fb0, 0x2f9f8a, 0xf4f1ea];
const bump = (a, b, w, s) => Math.max(0, Math.min(1, (s - a) / w, (b - s) / w)), soft = (t) => t * t * (3 - 2 * t);

/** Height of the sand at a station (counted as in the plan) and `out` metres from the kerb. */
export function sandAt(s, out) {
  let d = 0; for (const [a, b] of DUNES) d = Math.max(d, soft(bump(a, b, 16, s)));
  const near = Math.min(1, (out - 8.8) / 3), rolls = 0.05 * Math.sin(s * 0.23 + out * 0.31) + 0.05 * Math.sin(s * 0.11 - out * 0.19 + 2) + 0.03 * Math.sin(s * 0.61 + out * 0.8);
  const hill = d * Math.exp(-(((out - 17.5) / 5) ** 2)) * (0.95 + 0.35 * Math.sin(s * 0.17) + 0.2 * Math.sin(s * 0.43 + 1));
  return Y - 0.02 + near * (0.05 + rolls) + hill - (out > 62 ? 0.028 * (out - 62) : 0);
}
const inWall = (s) => WALLS.some(([a, b]) => s > a && s < b);

export class Beach {
  constructor(w) { this.w = w; }

  fill(t, c) {
    const { road } = c, r = t.rnd, side = 1, F = (s) => flat(road.station(s)), a = F(c.s0 + 0.01), b = a + c.length;
    if (b < -250 || a > 1300) return;
    const open = (s, out = 12, rad = 5) => t.free(s, side, out, rad), hi = this.w.x.hi;
    // ---- bricks, with a pale band every sixteen metres, and the strip the palms stand in
    for (let q = Math.ceil(a / 8) * 8 - 8; q < b; q += 8) {
      const s0 = Math.max(a, q), s1 = Math.min(b, q + 8); if (s1 - s0 < 0.05 || s0 < -232 || s0 > 1262 || !open((s0 + s1) / 2, 7, 1.5)) continue;
      const band = (((q / 8) % 2) + 2) % 2 === 0, m = band ? Math.min(s1, Math.max(s0, q + 1)) : s0;
      if (m > s0) t.strip(s0, m, side, 2.7, 8.5, 0.0, PALE, S.STONE, { step: 8 });
      if (s1 > m) { t.strip(m, s1, side, 2.7, 3.0, 0.0, PALE, S.STONE, { step: 8 }); t.strip(m, s1, side, 3.0, 4.6, 0.0, 0xb5806a, S.BRICK, { step: 8 }); t.strip(m, s1, side, 4.6, 8.5, 0.0, BRICK, S.BRICK, { step: 8 }); }
    }
    this.sand(t, c, a, b);
    this.wall(t, c, a, b);
    for (const g of GATES) if (g >= a && g < b && open(g, 11, 3)) this.gate(t, g);
    if (a <= 560 && 560 < b) this.house(t, 560);
    this.walk(t, a, b, open);
    this.day(t, a, b, open, hi);
    this.oats(t, c, a, b, r);
  }

  sand(t, c, a, b) {
    const { land } = t, road = c.road, from = Math.max(a, -226), to = Math.min(b, 1300); if (to - from < 2) return;
    const n = Math.max(1, Math.round((to - from) / 4)), m = OUTS.length, rows = [], e = 0.6;
    for (let i = 0; i <= n; i++) {
      const s = from + ((to - from) * i) / n, w = road.wallAt(road.station(s), 1), row = [];
      for (let j = 0; j < m; j++) {
        const o = OUTS[j] * (s < -160 ? 0.55 + 0.45 * Math.max(0, (s + 226) / 66) : 1), h = sandAt(s, o), gs = (sandAt(s + e, o) - h) / e, go = (sandAt(s, o + e) - h) / e, p = c.local(road.station(s), w + o, 0), k = Math.hypot(1, gs, go), H = this.h(road, s);
        const fx = Math.sin(H), fz = Math.cos(H); // forward; right is (-fz, fx)
        row.push(land.v(p[0], h, p[2], (-gs * fx + go * fz) / k, 1 / k, (-gs * fz - go * fx) / k, SAND, S.SAND, s, o, 1));
      }
      rows.push(row);
    }
    for (let i = 0; i < n; i++) { const s = from + ((to - from) * (i + 0.5)) / n; if (!t.free(road.station(s), 1, 12, 1.5)) continue; for (let j = 0; j < m - 1; j++) { const A = rows[i][j], B = rows[i][j + 1], C = rows[i + 1][j + 1], D = rows[i + 1][j]; land.i.push(A, B, C, A, C, D); } }
  }
  h(road, s) { const p = road.toWorld(road.station(s), 0, _p); return p.h; }

  /** The wave wall: white, waist high, its top rolling like a swell. */
  wall(t, c, a, b) {
    const { land } = t, road = c.road, sta = (s) => road.station(s), gap = (s) => GATES.some((g) => Math.abs(s - g) < 3.95), q = (s, o, y) => { const p = c.local(sta(s), road.wallAt(sta(s), 1) + o, 0); p[1] = y; return p; };
    const i = WALL - HALF, o = WALL + HALF, cap = 0.05;
    for (const [w0, w1] of WALLS) for (let s = Math.max(a, w0); s < Math.min(b, w1) - 0.01;) {
      const edge = GATES.flatMap((g) => [g - 3.95, g + 3.95]).find((x) => x > s + 0.01 && x < s + 1.2), e = Math.min(b, w1, edge ?? s + 1.2), m = (s + e) / 2; const s0 = s; s = e;
      if (gap(m) || !t.free(sta(m), 1, WALL, 0.6)) continue;
      const h0 = Y + wallTop(s0), h1 = Y + wallTop(e), k = { ao: [0.72, 0.72, 1, 1] };
      land.quad(q(e, i, Y - 0.05), q(s0, i, Y - 0.05), q(s0, i, h0 - 0.12), q(e, i, h1 - 0.12), WHITE, S.PLASTER, k); land.quad(q(s0, o, Y - 0.25), q(e, o, Y - 0.25), q(e, o, h1 - 0.12), q(s0, o, h0 - 0.12), WHITE, S.PLASTER, k);
      land.quad(q(e, i - cap, h1 - 0.12), q(s0, i - cap, h0 - 0.12), q(s0, i - cap * 0.4, h0 - 0.02), q(e, i - cap * 0.4, h1 - 0.02), WHITE, S.PLASTER); land.quad(q(s0, o + cap, h0 - 0.12), q(e, o + cap, h1 - 0.12), q(e, o + cap * 0.4, h1 - 0.02), q(s0, o + cap * 0.4, h0 - 0.02), WHITE, S.PLASTER);
      land.quad(q(s0, i - cap * 0.4, h0 - 0.02), q(s0, o + cap * 0.4, h0 - 0.02), q(e, o + cap * 0.4, h1 - 0.02), q(e, i - cap * 0.4, h1 - 0.02), WHITE, S.PLASTER);
      if (Math.abs(s0 - w0) < 0.01) land.quad(q(s0, i, Y), q(s0, o, Y), q(s0, o, h0), q(s0, i, h0), WHITE, S.PLASTER); if (Math.abs(e - w1) < 0.01) land.quad(q(e, o, Y), q(e, i, Y), q(e, i, h1), q(e, o, h1), WHITE, S.PLASTER);
    }
  }

  gate(t, g) {
    const s = t.c.road.station(g), r = t.rnd; t.put('gate', s, 1, WALL, { y: Y }); t.strip(s - 2.3, s + 2.3, 1, 8.5, 15, 0.09, 0xd9bf98, S.DECK, { step: 5 });
    for (const k of [-1, 1]) { t.put('bush', s + k * 5.4, 1, 7.9, { y: Y, k: 0.55 }); t.dot(s + k * 3, 1, WALL, 2.6, 0x9ff0ff, 0.5); }
    t.put('rinse', s + 5.6, 1, 11, { y: sandAt(g + 5.6, 11) }); const p = t.put('notice', s - 5.2, 1, 7.7, { y: Y }); t.board(p, this.w.cells[r() < 0.5 ? 'no' : 'warn'], 0, 0.95, 0.045, 0.9, 0.9, { glow: 0.3 });
  }

  /** The beach house in its own opening of the wall. */
  house(t, at) {
    const s = t.c.road.station(at), p = t.put('pavilion', s, 1, 10.4, { y: Y + 0.02, turn: 0 }); t.strip(s - 23.8, s + 23.8, 1, 8.5, 20.5, 0.015, PALE, S.STONE, { step: 8 });
    t.board(p, this.w.cells.low, 11, 2.5, -1.36, 4.4, 1.1, { glow: 0.8 }); for (const x of [-20, 20, -21.5, 21.5]) t.put('coconut', s + x, 1, 12 + Math.abs(x) % 3 * 2, { y: Y, turn: x, k: 1 + (x & 1) * 0.1 });
    for (const x of [-19, 19]) t.put('planter', s + x, 1, 9, { y: Y }); t.put('cycles', s - 21, 1, 6.6, { y: Y }); for (let i = 0; i < 8; i++) t.dot(s - 14 + i * 4, 1, 10, 3.4, 0xffc880, 0.7);
  }

  /** What stands on the bricks. */
  walk(t, a, b, open) {
    const r = t.rnd, st = (s) => t.c.road.station(s), gate = (s, k) => GATES.some((g) => Math.abs(g - s) < k);
    for (let q = Math.ceil(a / 13) * 13; q < b; q += 13) { // palms in the bricks, lights between them
      if (q < -226 || q > 1250 || !open(st(q), 5, 2)) continue; const k = ((q / 13) % 4 + 4) % 4, house = Math.abs(q - 560) < 25;
      if (k % 2 === 0) { const p = t.put('lamp_mast', st(q), 1, 7.7, { y: Y }); t.dot(st(q), 1, 6.3, 4.9, 0xffdca8, 1.5); if (k === 0) for (const e of [-1, 1]) t.board(p, this.w.cells['flag' + 'ABCD'[Math.abs(q / 52 | 0) % 4]], 0, 2.6, 0.09 * e, 0.62, 1.24, { turn: e > 0 ? 0 : Math.PI, glow: 0.35 }); }
      else if (!gate(q, 3)) { const n = k === 1 ? 'coconut' : 'royal', p = t.put(n, st(q), 1, 3.8, { y: Y, turn: r() * 6, k: 0.86 + r() * 0.24 }); if (k === 1) t.wind(p, n); }
      const m = q + 6.5; if (house || gate(m, 4.6) || !open(st(m), 5, 2)) continue; const w = r();
      if (w < 0.36) t.put('bench_wave', st(m), 1, 7.55, { y: Y, turn: 0 }); else if (w < 0.52) { t.put('cycles', st(m), 1, 6.9, { y: Y }); for (const x of [-1.05, 0.35]) if (r() < 0.75) t.put('bike', st(m + x), 1, 6.9, { y: Y, turn: Math.PI / 2, tint: pick(TOWEL, r()) }); } else if (w < 0.8) t.put('planter', st(m), 1, 3.8, { y: Y }); else t.put('hedge_low', st(m), 1, 3.8, { y: Y, turn: 0 });
      if (r() < 0.3) t.put('bin', st(m + 2.9), 1, 7.7, { y: Y });
    }
  }

  /** What the day has left on the sand. */
  day(t, a, b, open, hi) {
    const r = t.rnd, st = (s) => t.c.road.station(s), put = (n, s, out, o = {}) => open(st(s), out, 2.5) && t.put(n, st(s), 1, out, { y: sandAt(s, out) - 0.02 + (o.up || 0), ...o }), dune = (s) => DUNES.some(([x, y]) => s > x - 4 && s < y + 4);
    const N = (step, from, fn) => { for (let q = Math.ceil((a - from) / step) * step + from; q < b; q += step) if (q > -200 && q < 1250) fn(q); };
    N(7.3, 1.7, (q) => { if (r() < 0.8 && !GATES.some((g) => Math.abs(g - q) < 4) && Math.abs(q - 560) > 26) { const o = dune(q) ? 11 + r() * 3 : 10.6 + r() * r() * 22; put('coconut', q, o, { turn: r() * 6.28, k: 0.85 + r() * 0.42, lean: (r() - 0.3) * 0.16, up: -0.1 }); } });
    N(110, 26, (q) => { const k = Math.round((q - 26) / 110), m = k % 2 ? 'watch_b' : 'watch_a'; put(m, q, 60, { turn: Math.PI, tint: [0x2fa6b4, 0xf0a04a, 0xe8685a, 0x5fb884][((k % 4) + 4) % 4] }); put('volley', q + 26, 34, { turn: 0.1, k: 1 }); if (k % 2 === 0) put('volley', q + 45, 34, { turn: 0.1 }); });
    N(16, 5, (q) => { // the hotels' umbrellas, each hotel its own colour
      const own = Math.floor((q + 300) / 74), tint = CLOTH[((own % 6) + 6) % 6]; if (((own * 7) % 5 + 5) % 5 === 0) return;
      for (const o of [66, 72.5, 79]) { const s = q + 0.4 * (r() - 0.5), out = o; if (r() < 0.9 && open(st(s), out, 6)) t.put('rental', st(s), 1, out, { turn: Math.PI, tint, y: out > 72 ? undefined : Math.max(sandAt(s, out), t.c.ground(st(s), 1, out)) }); }
    });
    N(148, 60, (q) => { const p = put('beach_hut', q, 44, { tint: pick(CLOTH, r()) }); if (p) t.board(p, this.w.cells[r() < 0.6 ? 'rent' : 'hut'], 0, 2.68, 0.16, 2.6, 0.65, { glow: 0.4 }); put('rack_kayaks', q + 6, 45, { turn: 0.2 }); for (let i = 0; i < 4; i++) if (open(st(q + 14 + i * 4.4), 92, 4)) t.put('hobie', st(q + 14 + i * 4.4), 1, 92 + (i % 2) * 2, { turn: Math.PI + 0.12 * (r() - 0.5), tint: pick(TOWEL, r()) }); });
    for (let i = 0; i < (hi ? 26 : 9); i++) { const s = a + r() * (b - a), out = 26 + r() * 74; if (s < -190 || s > 1240 || !open(st(s), out, 3)) continue; const y = out > 70 ? undefined : Math.max(sandAt(s, out), t.c.ground(st(s), 1, out)) + 0.01; t.put(r() < 0.55 ? 'towel' : 'beach_set', st(s), 1, out, { turn: Math.PI + (r() - 0.5) * 0.9, tint: pick(TOWEL, r()), y }); }
    N(8, 0, (q) => { if (dune(q) && dune(q + 4) && dune(q - 4)) { put('ropes', q, 11.2, {}); put('ropes', q, 24.5, {}); } });
    for (const [x, y] of DUNES) for (let q = Math.max(a, x + 6); q < Math.min(b, y - 4); q += 9 + r() * 8) put('sea_grape', q, 13 + r() * 4, { turn: r() * 6, k: 0.5 + r() * 0.35, up: -0.1 });
  }

  /** Sea oats on the dunes, and a thin line of them in front of the wall. */
  oats(t, c, a, b, r) {
    const list = [], hi = this.w.x.hi, road = c.road; let n = 0;
    for (const [x, y] of DUNES) {
      const s0 = Math.max(a, x), s1 = Math.min(b, y); if (s1 <= s0) continue; n = Math.round((s1 - s0) * (hi ? 17 : 5));
      for (let i = 0; i < n; i++) { const s = s0 + r() * (s1 - s0), o = 17.5 + (r() + r() - 1) * 7.5, e = r() * 6.28, p = c.local(road.station(s), road.wallAt(road.station(s), 1) + o, 0); list.push(p[0], sandAt(s, o) - 0.04, p[2], 0.7 + r() * 0.6, Math.cos(e), Math.sin(e), r(), 0.7 + r() * 0.75); }
    }
    if (list.length) t.fields.push({ base: this.w.oats, list, reach: 260 });
  }
}
const _p = {};
