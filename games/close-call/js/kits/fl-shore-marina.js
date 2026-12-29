// The marina on the lagoon side, 400 metres behind the beach: a quay with a sea wall, piers full of yachts, the harbour house, a boat store.
import { S, pick } from './west-site.js';

const Y = 3.12, HULLS = [0xf4f5f3, 0x20344c, 0xf4f5f3, 0x8a2f38, 0x2f6f7a, 0xd8dcd8, 0x1b1f26];
/** How far east the water's edge is at a northing (js/land.js draws it as a straight line there). */
export const edge = (n) => 3171 - (n - 7300) * 0.0092;
const OUT = 9; // the sea wall stands this far out, where the water is deep enough for a keel
const FROM = 7350, TO = 8110, PIERS = [7392, 7466, 7540, 7650, 7724, 7798, 7908, 7982, 8056];

export class Marina {
  constructor(w) { this.w = w; }
  fill(t, c) {
    const p = c.at(c.s0, 0), q = c.at(c.s1 - 0.01, 0), n0 = Math.max(FROM, p.z), n1 = Math.min(TO, q.z); if (n1 - n0 < 1 || c.s0 > 5000 && c.s0 < 9400) return;
    this.quay(t, c, n0, n1); for (const n of PIERS) if (n >= n0 && n < n1) this.pier(t, n);
    if (n0 <= 7595 && 7595 < n1) this.house(t, 7595); if (n0 <= 7853 && 7853 < n1) this.store(t, 7853);
  }
  at(t, model, e, n, y, turn, o = {}) { return t.place(model, { x: -e, y, z: n, ry: turn }, o); }

  quay(t, c, n0, n1) {
    const { land } = t, r = t.rnd, v = (e, y, n) => [-e - c.base.x, y, n - c.base.z], k = Math.max(1, Math.round((n1 - n0) / 16));
    for (let i = 0; i < k; i++) {
      const a = n0 + ((n1 - n0) * i) / k, b = n0 + ((n1 - n0) * (i + 1)) / k, A = edge(a) - OUT, B = edge(b) - OUT, top = (e0, e1, col, kind, y = Y) => land.quad(v(A + e0, y, a), v(A + e1, y, a), v(B + e1, y, b), v(B + e0, y, b), col, kind, { uv: [e0, a, e1, b] }); // west is +x: seen from above this runs anticlockwise
      top(1, 5, 0xb98f76, S.BRICK); top(5, 9.6, 0xcbbca3, S.STONE); top(9.6, 13, 0x7fa04c, S.GRASS); top(13, 19.5, 0xc4b8a4, S.CONCRETE); top(19.5, 37.5, 0x716e69, S.ASPHALT); top(37.5, 58, 0x86a552, S.GRASS);
      land.quad(v(B, -1.6, b), v(A, -1.6, a), v(A, Y + 0.14, a), v(B, Y + 0.14, b), 0xb8b2a4, S.CONCRETE, { ao: [0.5, 0.5, 1, 1] }); land.quad(v(A, Y + 0.14, a), v(A + 1, Y + 0.14, a), v(B + 1, Y + 0.14, b), v(B, Y + 0.14, b), 0xe6e0d2, S.CONCRETE); land.quad(v(A + 1, Y, a), v(B + 1, Y, b), v(B + 1, Y + 0.14, b), v(A + 1, Y + 0.14, a), 0xe6e0d2, S.CONCRETE);
    }
    for (let n = Math.ceil(n0 / 9) * 9; n < n1; n += 9) {
      const e = edge(n), i = Math.round(n / 9); if (i % 2) this.at(t, r() < 0.6 ? 'royal' : 'coconut', e + 2.3, n, Y, r() * 6, { k: 0.85 + r() * 0.2 }); else { this.at(t, 'lamp_mast', e - OUT + 3, n, Y, -Math.PI / 2); t.glint(-(e - OUT + 1.6), Y + 4.9, n, 0xffdca8, 1.6); }
      for (const [x, ry] of [[14, 1.57], [25.5, -1.57]]) for (const d of [0, 2.9, 5.8]) if (r() < 0.5) this.at(t, pick('abcdefghi'.split(''), r()).replace(/^/, 'parked_'), e + x, n + d, Y, ry, { tint: pick(HULLS, r()) });
      if (i % 3 === 0 && Math.abs(n - 7595) > 20 && Math.abs(n - 7853) > 24) this.at(t, r() < 0.5 ? 'almond' : 'oak', e + 36 + r() * 4, n, Y, r() * 6, { k: 0.8 + r() * 0.3 });
    }
  }

  pier(t, n) {
    const e = edge(n) - OUT + 0.1, r = t.rnd, W = -Math.PI / 2, D = (e0, n0, y0) => [-e0 - t.c.base.x, y0, n0 - t.c.base.z]; this.at(t, 'dock', e, n, 0, W); // the pier goes west, its land end to the east
    t.land.quad(D(e, n - 0.8, 1.32), D(e + 2.6, n - 0.8, Y + 0.02), D(e + 2.6, n + 0.8, Y + 0.02), D(e, n + 0.8, 1.32), 0xb9a78c, S.DECK); this.at(t, 'pumps', e + 4, n + 9, Y, W, n === 7466 ? {} : { k: 0.001 });
    for (const [f, z] of [[0, 14], [1, 33], [2, 52]]) for (const s of [-1, 1]) { // beside each finger lies a boat, its stern to the pier
      const big = f === 2 && (n % 4 === 0), m = big ? 'superyacht' : pick(['flybridge', 'sportfisher', 'yacht_a', 'yacht_b', 'sail_a', 'flybridge', 'sport', 'sail_a'], r()); if (r() < 0.06) continue;
      const lng = { superyacht: 54, yacht_a: 25, flybridge: 20, sportfisher: 16, yacht_b: 15, sail_a: 13, sport: 9 }[m] || 12, wid = { superyacht: 6.2, yacht_a: 4.1, flybridge: 3.7, sportfisher: 3.4, yacht_b: 3.2 }[m] || 2.8;
      const x = e - z - (big ? 7.4 : wid + 0.9), y = n + s * (big ? 0 : 3.4 + lng / 2); if (big) { if (s > 0) this.at(t, m, e - 66, n, 0, 0, {}); continue; }
      this.at(t, m, x, y, 0, s > 0 ? 0 : Math.PI, { tint: pick(HULLS, r()) }); if (r() < 0.75 && wid < 3.9) { const m2 = pick(['flybridge', 'sportfisher', 'yacht_b', 'sail_a', 'runabout', 'sport'], r()), l2 = { flybridge: 20, sportfisher: 16, yacht_b: 15, sail_a: 13 }[m2] || 8; this.at(t, m2, e - z + 4.3, n + s * (3.4 + l2 / 2), 0, s > 0 ? 0 : Math.PI, { tint: pick(HULLS, r()) }); }
    }
    for (const z of [8, 24, 42]) t.glint(-(e - z), 4.6, n, 0xffdca8, 1.3); for (const [z, s] of [[14, 1], [14, -1], [33, 1], [33, -1], [52, 1], [52, -1]]) t.glint(-(e - z), 2.4, n + s * 12, 0xffdca8, 0.7);
  }
  house(t, n) { const e = edge(n), p = this.at(t, 'harbour', e + 33, n, Y, -Math.PI / 2); t.by('name_lantern', p, 0, 7.55, 2.0, { k: 0.9 }); for (let i = -2; i < 3; i++) if (i) this.at(t, 'royal', e + 6.4, n + i * 8, Y, i, { k: 0.95 }); t.board(p, this.w.cells.marina, 0, 3.3, 2.26, 5, 1.25, { glow: 0.8 }); }
  store(t, n) { this.at(t, 'drystack', edge(n) + 40, n, Y, -Math.PI / 2); }
}
