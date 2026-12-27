// Buildings of Key West and the Keys. Each function draws one model into a Build: front at +z, standing on y = 0.
import { K, PLAIN, TINT, BOARD, TBOARD, TIN, TTIN, WIN, TWIN, THATCH, GLOW, SOFT, HOT, TGLOW, POOL, blink } from './keys-build.js';

export const C = { white: 0xf9f5ec, cream: 0xffeccf, sand: 0xf1dfb9, wood: 0xa5734c, dark: 0x5e4232, tin: 0xc5d1d9, coral: 0xff8a73, aqua: 0x63d6cf, teal: 0x1f9c9a, pink: 0xff8fb8, yellow: 0xffd36b, navy: 0x23385c, green: 0x2f7a4a, leaf: 0x458f4c, lime: 0x8abb4c, red: 0xe5483c, steel: 0x8b98a8, stone: 0xcfc6b8, ink: 0x2a2436, bulb: 0xffcf8a, amber: 0xffa94d };
export const HOUSE = [0xffffff, 0xffdcb4, 0xffbccb, 0xaeeadb, 0xfff0a0, 0xb4d4ff, 0xe0c6ff, 0xffb18f, 0xffffff];
const SKIN = [0xf0c49a, 0xc58a5c, 0x8a5636, 0xe8b088];

/** A window with an optional pair of shutters. nx, ny: panes across and up. */
const win = (b, x, y, z, w, h, nx = 2, ny = 2, shut = null, ry = 0) => {
  b.panel(x, y, z, w, h, ry, C.white, WIN, [0, 0, nx, ny]);
  if (shut !== null && b.fine) { const c = Math.cos(ry), s = -Math.sin(ry), o = w / 2 + 0.27; for (const k of [-1, 1]) b.at(x + c * o * k, y - 0.05, z + s * o * k, ry, () => b.box(0, 0, 0.03, 0.46, h + 0.1, 0.07, shut)); }
};
const bulbs = (b, p, q, n, sag, hex = C.bulb, r = 0.075) => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, y = p[1] + (q[1] - p[1]) * t - sag * 4 * t * (1 - t); b.box(p[0] + (q[0] - p[0]) * t - 0, y - r * 2, p[2] + (q[2] - p[2]) * t, r * 2, r * 2.4, r * 2, Array.isArray(hex) ? hex[i % hex.length] : hex, HOT); } };
/** A veranda floor from x0 to x1 and z0 to z1: slab, posts, lace, railing and a painted ceiling. gap: where the steps are. */
const veranda = (b, art, x0, x1, z0, z1, y, h, n, { rail = true, gap = 0, post = C.white, slab = C.white } = {}) => {
  const w = x1 - x0, m = (x0 + x1) / 2, step = w / n;
  b.box(m, y - 0.16, (z0 + z1) / 2, w, 0.18, z1 - z0, slab);
  b.quad([x0, y + h, z0], [x1, y + h, z0], [x1, y + h, z1], [x0, y + h, z1], 0xc9eee6, SOFT);
  for (let i = 0; i <= n; i++) b.box(x0 + i * step, y, z1 - 0.12, 0.17, h, 0.17, post);
  if (!b.fine) return;
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * step;
    b.panel(x, y + h - 0.62, z1 - 0.1, step - 0.12, 0.62, 0, post, art.fx('lace'), art.uv('lace'));
    if (rail && !(gap && Math.abs(x) < gap)) b.panel(x, y + 0.08, z1 - 0.1, step - 0.12, 0.86, 0, post, art.fx('rail'), art.uv('rail'));
  }
  for (const x of [x0 + 0.05, x1 - 0.05]) { b.panel(x, y + h - 0.62, (z0 + z1) / 2, z1 - z0, 0.62, Math.PI / 2, post, art.fx('lace'), art.uv('lace')); if (rail) b.panel(x, y + 0.08, (z0 + z1) / 2, z1 - z0, 0.86, Math.PI / 2, post, art.fx('rail'), art.uv('rail')); }
};
const door = (b, x, y, z, hex, w = 1.1, h = 2.3) => { b.box(x, y, z, w + 0.24, h + 0.14, 0.1, C.white); b.box(x, y, z + 0.05, w, h, 0.09, hex); b.box(x + w * 0.9, y + h * 0.8, z + 0.1, 0.16, 0.3, 0.16, C.bulb, HOT); };
const pot = (b, x, y, z, s = 1, hex = 0xc8643c) => { b.cyl(x, y, z, 0.2 * s, 0.28 * s, 0.45 * s, hex, PLAIN, 6); b.bush(x, y + 0.35 * s, z, 0.42 * s, 0.9 * s, C.leaf); };
const chair = (b, x, y, z, ry, hex) => b.at(x, y, z, ry, () => { b.box(0, 0.4, 0, 0.6, 0.08, 0.6, hex); b.at(0, 0.42, -0.3, 0, () => b.box(0, 0, 0, 0.6, 0.85, 0.07, hex), -0.25); for (const s of [-1, 1]) b.box(s * 0.28, 0, 0, 0.07, 0.62, 0.6, hex); });
export const lounger = (b, x, y, z, ry, hex) => b.at(x, y, z, ry, () => { b.box(0, 0.3, 0.2, 0.7, 0.1, 1.3, hex); b.at(0, 0.34, -0.42, 0, () => b.box(0, 0, -0.32, 0.7, 0.09, 0.8, hex), 0.6); b.box(0, 0, 0.6, 0.6, 0.3, 0.07, C.white); b.box(0, 0, -0.4, 0.6, 0.3, 0.07, C.white); });
export const parasol = (b, x, y, z, a, c, r = 1.5) => { b.cyl(x, y, z, 0.04, 0.04, 2.4, C.white, PLAIN, 4, false); for (let i = 0; i < 8; i++) { const p = (i / 8) * 6.2832, q = ((i + 1) / 8) * 6.2832; b.tri([x + Math.cos(q) * r, y + 1.95, z + Math.sin(q) * r], [x + Math.cos(p) * r, y + 1.95, z + Math.sin(p) * r], [x, y + 2.55, z], i % 2 ? a : c); } };
const awning = (b, x0, x1, y, z, out, a, c) => { const n = Math.max(2, Math.round((x1 - x0) / (b.fine ? 0.6 : 2))), w = (x1 - x0) / n; for (let i = 0; i < n; i++) { const x = x0 + i * w, h = i % 2 ? a : c; b.quad([x, y - 0.75, z + out], [x + w, y - 0.75, z + out], [x + w, y, z], [x, y, z], h); b.quad([x, y - 1.02, z + out], [x + w, y - 1.02, z + out], [x + w, y - 0.75, z + out], [x, y - 0.75, z + out], h); } };
const steps = (b, x, z, w, y) => { const n = Math.round(y / 0.2); for (let i = 0; i < n; i++) b.box(x, 0, z + 0.16 + i * 0.3, w, y - (i * y) / n - 0.02, 0.32, C.stone); };

// ---------------------------------------------------------------- Key West

/** A conch cottage: gable to the street, a porch with lace, a tin roof. 9 m of street. */
export const cottage = (art) => (b) => {
  b.box(0, 0, -1.5, 8.5, 0.62, 9, 0xcfc4b4); b.box(0, 0.6, -1.5, 8.4, 3.3, 9, 0xffffff, TBOARD);
  b.gable(0, 3.9, -1.5, 9, 8.4, 2.9, 0.45, C.tin, TIN, 0xffffff, TBOARD, true);
  b.quad([-4.7, 3.2, 6.1], [4.7, 3.2, 6.1], [4.4, 4.15, 3], [-4.4, 4.15, 3], C.tin, TIN);
  veranda(b, art, -4.2, 4.2, 3, 5.8, 0.62, 2.55, 4, { gap: 1.2 });
  win(b, -2.55, 1.2, 3.03, 1.2, 1.9, 1, 2, C.teal); win(b, 2.55, 1.2, 3.03, 1.2, 1.9, 1, 2, C.teal); win(b, 0, 4.55, 3.03, 1.3, 1.3, 2, 2, C.teal);
  for (const s of [-1, 1]) for (const z of [-4, -0.4]) win(b, s * 4.23, 1.4, z, 1.2, 1.7, 1, 2, b.fine ? C.teal : null, (s * Math.PI) / 2);
  door(b, 0, 0.62, 3, C.coral);
  if (!b.fine) return;
  steps(b, 0, 5.8, 1.9, 0.62); chair(b, -2.9, 0.62, 4.6, 0.3, C.white); chair(b, 2.6, 0.62, 4.6, -0.4, C.yellow); pot(b, -1.4, 0, 6.4); pot(b, 1.4, 0, 6.4); b.box(0, 3, 4.5, 0.26, 0.3, 0.26, C.bulb, HOT);
  b.bush(-3.4, 0, 6.6, 0.9, 1.3, C.leaf); b.bush(3.5, 0, 6.6, 1, 1.2, C.lime); b.ball(-3.2, 0.9, 7.1, 0.16, 0.16, 0.16, 0xff4f86, PLAIN, 5, 3); b.ball(3.2, 0.8, 7.2, 0.16, 0.16, 0.16, 0xffb03a, PLAIN, 5, 3); b.box(2.8, 5.2, -3, 0.7, 2.1, 0.7, 0xb5654a);
};

/** A sea captain's house: two storeys of veranda, a hipped roof and a lookout on top. 12 m of street. */
export const captain = (art) => (b) => {
  b.box(0, 0, -1.6, 11, 0.8, 10, 0xc9bdae); b.box(0, 0.8, -1.6, 10.8, 6.8, 9.8, 0xffffff, TBOARD);
  veranda(b, art, -5.5, 5.5, 3.3, 6.2, 0.8, 3.1, 5, { gap: 1.2 }); veranda(b, art, -5.5, 5.5, 3.3, 6.2, 4.15, 3.05, 5);
  b.taper(0, 7.35, -0.1, 12.6, 2.7, 13.4, 4.4, 5, C.tin, TIN); b.box(0, 7.2, -0.1, 12.5, 0.2, 13.3, C.white);
  b.box(0, 10, -0.1, 3, 1.5, 3, 0xffffff, TBOARD); b.taper(0, 11.5, -0.1, 3.8, 1.3, 3.8, 0, 0, C.tin, TIN); for (const r of [0, 1.5708, 3.1416, -1.5708]) b.panel(Math.sin(r) * 1.53, 10.2, -0.1 + Math.cos(r) * 1.53, 2.3, 1.1, r, C.white, WIN, [0, 0, 3, 1]);
  for (const y of [1.5, 4.85]) { for (const x of [-4, -2.1, 2.1, 4]) win(b, x, y, 3.33, 1.05, 2, 1, 2, C.green); for (const s of [-1, 1]) for (const z of [-4.6, -1.6, 1.4]) win(b, s * 5.43, y, z, 1.1, 1.8, 1, 2, b.fine ? C.green : null, (s * Math.PI) / 2); }
  door(b, 0, 0.8, 3.3, 0x7a2f3c, 1.4, 2.4); win(b, 0, 4.6, 3.33, 1.3, 2.3, 2, 2);
  if (!b.fine) return;
  steps(b, 0, 6.2, 2.4, 0.8); for (const x of [-3.2, 3.1]) chair(b, x, 0.8, 4.9, x > 0 ? -0.3 : 0.3, C.white); for (const [x, y] of [[-2.8, 3.5], [2.8, 3.5], [0, 6.9]]) b.box(x, y, 4.8, 0.3, 0.34, 0.3, C.bulb, HOT);
  pot(b, -1.8, 0, 6.9, 1.3); pot(b, 1.8, 0, 6.9, 1.3); for (let i = -2; i <= 2; i++) if (i) { b.bush(i * 2.1, 0, 7, 1, 1.2, i % 2 ? C.leaf : C.lime); b.ball(i * 2.1 + 0.3, 1, 7.6, 0.18, 0.18, 0.18, 0xff5f9a, PLAIN, 5, 3); }
  b.rod([4, 7.4, 6.4], [5.6, 10.4, 7.6], 0.05, C.white); b.panel(5.2, 9.1, 7.5, 1.5, 1, 0.5, C.coral, PLAIN);
};

/** A low house with a long side-on roof that shades the upper windows. 13 m of street. */
export const eyebrow = (art) => (b) => {
  b.box(0, 0, -1, 12, 0.5, 8, 0xcfc4b4); b.box(0, 0.5, -1, 11.8, 4.3, 7.8, 0xffffff, TBOARD);
  b.gable(0, 4.8, 0.4, 12, 10.8, 2.6, 0.4, 0xa9b8c4, TIN, 0xffffff, TBOARD);
  veranda(b, art, -5.9, 5.9, 2.9, 5.6, 0.5, 3.9, 6, { gap: 1 });
  for (const x of [-4.4, -2.4, 2.4, 4.4]) { win(b, x, 1, 2.93, 1.05, 1.8, 1, 2, 0x3f6fa8); win(b, x, 3.35, 2.93, 1, 0.8, 2, 1); }
  for (const s of [-1, 1]) for (const z of [-3, 0.6]) win(b, s * 5.93, 1.2, z, 1.1, 1.7, 1, 2, b.fine ? 0x3f6fa8 : null, (s * Math.PI) / 2);
  door(b, 0, 0.5, 2.9, 0xe0a030, 1.2); win(b, 0, 3.35, 2.93, 1, 0.8, 2, 1);
  if (!b.fine) return;
  steps(b, 0, 5.6, 2, 0.5); b.at(-3, 1.1, 4.4, 0, () => { b.box(0, 0, 0, 1.7, 0.08, 0.6, C.wood); b.box(0, 0.05, -0.3, 1.7, 0.6, 0.06, C.wood); }); for (const s of [-1, 1]) b.rod([-3 + s * 0.8, 1.2, 4.4], [-3 + s * 0.8, 4.3, 4.4], 0.02, C.stone, PLAIN, 3);
  for (const x of [-5, -1.7, 1.7, 5]) { b.box(x, 0, 6.2, 1.8, 0.4, 0.7, C.wood); b.bush(x, 0.3, 6.2, 0.8, 0.8, C.leaf); for (const k of [-0.4, 0.1, 0.5]) b.ball(x + k, 0.95, 6.5, 0.12, 0.12, 0.12, [0xff4f86, 0xffd34a, 0xffffff][Math.round(k * 2 + 1) % 3], PLAIN, 4, 3); }
};

/** Three shops under a gallery, on Duval Street. 17 m of street. */
export const shops = (art) => (b) => {
  b.box(0, 0, -3, 17, 8.2, 11, 0xffffff, TINT); b.box(0, 8.1, -3, 17.5, 0.45, 11.5, C.white); b.box(0, 8.5, 2.3, 17.2, 0.9, 0.5, 0xffffff, TINT); b.taper(0, 9.3, 2.3, 6, 1, 0.5, 3.4, 0.5, 0xffffff, TINT); b.cyl(0, 9.6, 2.5, 0.35, 0.35, 0.1, C.white, PLAIN, 8);
  for (let i = -1; i <= 1; i++) {
    const x = i * 5.6;
    b.panel(x, 0.1, 2.54, 5, 3, 0, 0x2b2a33, PLAIN); b.panel(x - 1.05, 0.55, 2.58, 2.5, 2.2, 0, C.white, WIN, [0, 0, 2, 1]); b.panel(x + 1.5, 0.05, 2.58, 1.1, 2.6, 0, [C.teal, C.coral, C.navy][i + 1], WIN, [0, 0, 1, 1]);
    b.panel(x, 3.12, 2.62, 4.9, 0.92, 0, 0xffffff, art.fx('shops', K.pic, 0.75, true), art.uv('shops', i + 1));
    awning(b, x - 2.5, x + 2.5, 3.1, 2.6, 1.5, [C.coral, C.teal, C.yellow][i + 1], C.white);
    for (const k of [-1.3, 1.3]) win(b, x + k, 5, 2.54, 1.15, 2.1, 1, 2, C.green);
  }
  veranda(b, art, -8.5, 8.5, 2.5, 4.9, 4.35, 3, 6); for (let i = 0; i <= 3; i++) b.box(-8.4 + i * 5.6, 0, 4.7, 0.18, 4.2, 0.18, C.white); b.quad([-8.8, 7.35, 5.2], [8.8, 7.35, 5.2], [8.6, 8, 2.5], [-8.6, 8, 2.5], C.tin, TIN);
  for (const s of [-1, 1]) b.panel(s * 8.53, 3.2, -3.4, 8.6, 4.15, (s * Math.PI) / 2, 0xe4dccf, art.fx('ads', K.pic, 0, true), art.uv('ads')); // adverts painted on the side walls
  if (!b.fine) return;
  bulbs(b, [-8.4, 7.3, 4.95], [8.4, 7.3, 4.95], 22, 0.25); for (const x of [-7.2, -2, 3.6, 7.4]) pot(b, x, 0, 3.6, 1.1, C.teal);
  b.box(-4.6, 0, 3.6, 1.6, 0.8, 0.9, C.wood); b.box(-4.6, 0.8, 3.6, 1.5, 0.2, 0.8, 0xf0b64a); for (const x of [0.4, 1.3, 2.2]) b.box(x, 0.2, 4, 0.7, 1.5, 0.05, [C.pink, C.yellow, C.aqua][Math.round(x) % 3]); b.person(-3, 0, 4.6, 2.4, C.pink, C.navy, SKIN[0], 0, C.sand); b.person(5.4, 0, 3.9, -0.6, C.yellow, C.white, SKIN[1]);
};

/** A saloon open to the street with a lit bar inside, people on stools and its name in neon on the roof. 16 m of street. */
export const saloon = (art) => (b) => {
  b.box(0, 0, -7.2, 15, 7.4, 5, 0xffffff, TBOARD); for (const s of [-1, 1]) b.box(s * 7.2, 0, -1.5, 0.6, 7.4, 8, 0xffffff, TBOARD); b.box(0, 3.8, -1.2, 15, 3.6, 7.6, 0xffffff, TBOARD); b.box(0, 0, -1, 15.2, 0.16, 8.6, 0x9a6b4a);
  b.panel(0, 0.2, -4.65, 13.8, 3.5, 0, 0xb5642e, SOFT); for (let i = 0; i < 9; i++) b.box(-5.6 + i * 1.4, 1.5 + (i % 2) * 0.5, -4.5, 0.9, 0.42, 0.2, [0xffb03a, 0x46e0c8, 0xff5f8a][i % 3], GLOW); // bottles
  b.box(0, 0.1, -2.2, 11, 1.05, 0.8, C.dark); b.box(0, 1.14, -2.2, 11.4, 0.09, 1.1, 0xd99a5c); b.box(0, 0.3, -1.76, 11, 0.09, 0.06, 0xff3a94, HOT);
  veranda(b, art, -7.6, 7.6, 2.7, 5.4, 3.85, 3, 6); for (let i = 0; i <= 4; i++) b.box(-7.5 + i * 3.75, 0, 5.2, 0.24, 3.7, 0.24, C.white); for (const x of [-5.6, -2.8, 0, 2.8, 5.6]) win(b, x, 4.2, 2.64, 1.2, 2.1, 1, 2, C.navy);
  b.taper(0, 7.35, -1.8, 16.4, 1.5, 15.2, 12, 9, C.tin, TIN);
  b.panel(0, 9, 3.4, 9.6, 2.4, 0, 0xffffff, art.fx('bars', K.neon, 1, true), art.uv('bars')); b.panel(0, 9, 3.3, 9.6, 2.4, Math.PI, 0x241a30, PLAIN); for (const x of [-3.6, 0, 3.6]) b.rod([x, 8, 1.6], [x, 10.4, 3.2], 0.07, C.steel);
  b.box(8.35, 4.3, 4.6, 0.14, 1.1, 3.9, C.ink); for (const s of [-1, 1]) b.panel(8.35 + s * 0.09, 4.36, 4.6, 3.8, 0.96, (s * Math.PI) / 2, 0xffffff, art.fx('bars', K.neon, 1, true), art.uv('bars'));
  if (!b.fine) return;
  for (let i = 0; i < 7; i++) { const x = -4.8 + i * 1.6; b.cyl(x, 0.1, -1.1, 0.04, 0.04, 0.68, C.steel, PLAIN, 4); b.cyl(x, 0.76, -1.1, 0.23, 0.23, 0.1, C.red, PLAIN, 7); if (i % 3 !== 1) b.person(x, 0.4, -1.2, Math.PI, [C.pink, C.aqua, C.yellow, C.white][i % 4], C.navy, SKIN[i % 4], 2); }
  for (const x of [-5, 0, 5]) { b.cyl(x, 0.1, 3, 0.05, 0.05, 1, C.dark, PLAIN, 4); b.cyl(x, 1.1, 3, 0.5, 0.5, 0.07, 0xd99a5c, PLAIN, 8); b.person(x + 0.8, 0, 3, -1.6, [C.coral, C.lime, C.navy][Math.round(x / 5) + 1], C.sand, SKIN[1], x ? 0 : 1, x > 0 ? C.sand : null); b.person(x - 0.8, 0, 3.1, 1.5, [C.white, C.pink, C.yellow][Math.round(x / 5) + 1], C.dark, SKIN[2]); }
  bulbs(b, [-7.5, 3.8, 5.45], [7.5, 3.8, 5.45], 24, 0.2, [0xff5f8a, 0xffd34a, 0x46e0ff, 0x7dff9a]); bulbs(b, [-7.5, 7.2, 5.4], [7.5, 7.2, 5.4], 20, 0.1);
  for (const x of [-3, 3]) { b.rod([x, 3.8, 0.5], [x, 3.1, 0.5], 0.03, C.dark); b.box(x, 3, 0.5, 2.2, 0.05, 0.22, C.wood); b.box(x, 3, 0.5, 0.22, 0.05, 2.2, C.wood); b.box(x, 2.85, 0.5, 0.3, 0.14, 0.3, C.bulb, HOT); } b.panel(-6.6, 1, 5.3, 0.9, 1.3, 0.3, 0xffffff, art.fx('menu'), art.uv('menu'));
};

/** The picture house: a stepped deco front with a neon name and a lit canopy. 20 m of street. */
export const cinema = (art) => (b) => {
  b.box(0, 0, -7, 19, 11, 18, 0xffb9a8); for (let i = 0; i < 4; i++) b.box(0, 0, 2.2 + i * 0.5, 14 - i * 3, 13 + i * 1.7, 0.7, [0xffc9b0, C.cream, 0xffb9a8, C.white][i]);
  for (const s of [-1, 1]) { b.cyl(s * 8, 0, 1.2, 1.6, 1.6, 12, C.cream, PLAIN, 12); b.cyl(s * 8, 12, 1.2, 1.9, 1.9, 0.4, 0xff3a94, HOT, 12); b.cyl(s * 8, 12.4, 1.2, 1.2, 0.9, 1.6, C.white, PLAIN, 10); for (const y of [4, 7, 10]) b.cyl(s * 8, y, 1.2, 1.68, 1.68, 0.16, 0x46eaff, HOT, 12, false); for (const x of [2.2, 3.3, 4.4, 5.5]) b.box(s * x, 5.4, 4.3 - (x > 4 ? 0.9 : x > 3 ? 0.5 : 0), 0.13, 7 - x * 0.4, 0.1, 0xff3a94, HOT); }
  b.panel(0, 8.6, 4.12, 8.4, 2.1, 0, 0xffffff, art.fx('cinema', K.neon, 1), art.uv('cinema')); b.taper(0, 14.6, 3.6, 1.1, 5, 0.8, 0.3, 0.3, C.white); b.box(0, 15.2, 4.06, 0.16, 3.6, 0.06, 0x46eaff, HOT);
  b.box(0, 3.9, 5.3, 13, 1.5, 4.4, C.white); b.panel(0, 3.95, 7.53, 12.6, 1.4, 0, 0xffffff, art.fx('marquee', K.neon, 0.75), art.uv('marquee')); b.quad([-6.4, 3.88, 7.4], [6.4, 3.88, 7.4], [6.4, 3.88, 3.2], [-6.4, 3.88, 3.2], 0xffdf9a, GLOW); for (let i = 0; i < 16; i++) b.box(-6.3 + i * 0.84, 5.42, 7.5, 0.2, 0.2, 0.2, C.bulb, blink(2, (i % 2) * 0.5));
  for (const x of [-4.2, -1.4, 1.4, 4.2]) b.panel(x, 0.1, 4.2, 2, 3.1, 0, C.yellow, WIN, [0, 0, 2, 1]); b.box(0, 0, 5.2, 1.7, 1.2, 1.3, 0xff5fa8); b.box(0, 1.2, 5.2, 1.6, 1.3, 1.2, 0xffe3a8, SOFT); b.box(0, 2.5, 5.2, 1.9, 0.2, 1.5, C.white); b.box(0, 0, 6, 14, 0.12, 6, 0x9a2f5c);
  for (const x of [-5.6, -3, 3.2, 5.4]) b.person(x, 0.1, 6.4 + (x % 1), x > 0 ? -2 : 1.8, [C.white, C.aqua, C.yellow, C.pink][Math.abs(Math.round(x)) % 4], C.navy, SKIN[Math.abs(Math.round(x)) % 4]);
};

/** A white timber church with a steeple. */
export const church = () => (b) => {
  b.box(0, 0, -6, 9, 5.4, 15, C.white, BOARD); b.gable(0, 5.4, -6, 15, 9, 4, 0.4, 0x9aaebb, TIN, C.white, BOARD, true); b.box(0, 0, 2.6, 4, 10, 4, C.white, BOARD); b.box(0, 10, 2.6, 4.5, 0.3, 4.5, C.white); b.box(0, 10.3, 2.6, 3, 2.6, 3, C.white, BOARD); b.box(0, 12.9, 2.6, 3.5, 0.25, 3.5, C.white); b.taper(0, 13.1, 2.6, 3.2, 7.6, 3.2, 0, 0, 0x7fa39a, TIN); b.box(0, 20.6, 2.6, 0.12, 1.5, 0.12, 0xffd98a, GLOW); b.box(0, 21.3, 2.6, 0.8, 0.12, 0.12, 0xffd98a, GLOW);
  for (const s of [-1, 1]) for (const z of [-11, -8, -5, -2]) win(b, s * 4.53, 1.4, z, 1.1, 3, 1, 3, null, (s * Math.PI) / 2); for (const r of [0, 1.57, -1.57]) b.panel(Math.sin(r) * 1.53, 10.8, 2.6 + Math.cos(r) * 1.53, 1.3, 1.6, r, 0x32424e, PLAIN); win(b, 0, 5.2, 4.63, 1.3, 2.6, 1, 3); b.box(0, 0, 4.6, 2, 3, 0.2, 0x9a3b3b); steps(b, 0, 4.6, 3, 0.4); b.box(2.9, 0, 6, 2.4, 1.3, 0.2, C.white); b.bush(-3, 0, 5.4, 1.1, 1.3, C.leaf); b.bush(3.4, 0, 5, 1.1, 1.2, C.lime);
};

// ---------------------------------------------------------------- along the Overseas Highway

/** A thatched bar with lanterns, stools and surfboards. 14 m of road. */
export const tiki = (art) => (b) => {
  b.cyl(0, 0, 0, 8, 8, 0.12, 0xf3e2bd, PLAIN, 14); b.box(0, 0.1, -1, 10, 0.2, 7, C.wood);
  for (const x of [-4.6, 0, 4.6]) for (const z of [-4.2, 2.2]) b.rod([x, 0, z], [x * 0.98, 3.4, z], 0.14, 0x8a6240, PLAIN, 5);
  b.taper(0, 3, -1, 13, 2.3, 10, 7, 3.6, 0xc9a263, THATCH); b.taper(0, 5.1, -1, 7.8, 2, 4.4, 4, 0.4, 0xd6b172, THATCH); b.quad([-6.4, 3, -5.9], [6.4, 3, -5.9], [6.4, 3, 3.9], [-6.4, 3, 3.9], 0x7a5a38, SOFT);
  b.box(0, 0.3, 0.6, 8, 1, 0.7, 0x8a5a3a); b.box(0, 1.3, 0.6, 8.6, 0.1, 1.1, 0xe0a868); for (const s of [-1, 1]) b.box(s * 3.9, 0.3, -1.6, 0.7, 1, 4, 0x8a5a3a); b.box(0, 0.3, -3.6, 6.4, 2, 0.5, 0x6d4a30); for (let i = 0; i < 8; i++) b.box(-2.6 + i * 0.75, 1.3 + (i % 2) * 0.45, -3.3, 0.5, 0.36, 0.16, [0xffb03a, 0x46e0c8, 0xff5f8a, 0xfff0b0][i % 4], GLOW);
  b.panel(0, 3.5, 4.2, 6.6, 1.65, 0, 0xffffff, art.fx('bars', K.neon, 1, true), art.uv('bars'));
  for (const s of [-1, 1]) { b.rod([s * 6.6, 0, 4.6], [s * 6.6, 2.3, 4.6], 0.07, C.wood); b.cyl(s * 6.6, 2.3, 4.6, 0.1, 0.17, 0.3, C.dark, PLAIN, 5); b.cyl(s * 6.6, 2.55, 4.6, 0.13, 0, 0.6, C.amber, HOT, 5); }
  if (!b.fine) return;
  for (let i = 0; i < 6; i++) { const x = -3.4 + i * 1.36; b.cyl(x, 0.2, 1.8, 0.05, 0.05, 0.6, C.dark, PLAIN, 4); b.cyl(x, 0.78, 1.8, 0.23, 0.23, 0.1, [C.coral, C.aqua, C.yellow][i % 3], PLAIN, 7); if (i % 2) b.person(x, 0.42, 1.7, Math.PI, [C.white, C.pink, C.lime][i % 3], C.navy, SKIN[i % 4], 2, i === 3 ? C.sand : null); } b.person(0.6, 0.2, -1.8, 0, C.coral, C.white, SKIN[1], 1);
  for (let i = 0; i < 3; i++) b.at(-7 + i * 0.75, 0, -1.6 + i * 0.4, 0.5, () => { b.ball(0, 1.4, 0, 0.3, 1.5, 0.06, [C.aqua, C.coral, C.yellow][i], PLAIN, 6, 5); b.box(0, 0.2, 0.06, 0.05, 2.4, 0.02, C.white); }, -0.12); bulbs(b, [-6.4, 3, 3.9], [6.4, 3, 3.9], 16, 0.2, [0xff5f8a, 0xffd34a, 0x46e0ff]);
  b.cyl(5.6, 0, 6, 0.5, 0.42, 2, 0x8f6238, PLAIN, 6); b.box(5.6, 1.1, 6.4, 0.7, 0.18, 0.1, C.cream); for (const s of [-1, 1]) b.box(5.6 + s * 0.2, 1.45, 6.4, 0.18, 0.2, 0.1, 0xffe08a, GLOW); b.cyl(5.6, 2, 6, 0.55, 0.3, 0.4, C.coral, PLAIN, 6);
  for (const x of [-4.4, 3]) { b.cyl(x, 0.1, 6, 0.05, 0.05, 0.8, C.dark, PLAIN, 4); b.cyl(x, 0.9, 6, 0.6, 0.6, 0.07, 0xe0a868, PLAIN, 8); parasol(b, x, 0, 6, C.coral, C.white); chair(b, x - 1, 0, 6, 1.4, C.aqua); chair(b, x + 1, 0, 6, -1.4, C.aqua); }
};

/** A dive shop with a reef painted on it, tanks in a rack and the red flag. 18 m of road. */
export const dive = (art) => (b) => {
  b.box(0, 0, -3.5, 16, 4.4, 9, 0xffffff, TINT); b.box(0, 4.4, -3.5, 16.5, 0.5, 9.5, C.white); b.panel(-3.6, 0.3, 1.04, 8.2, 3.9, 0, 0xffffff, art.fx('mural', K.pic, 0.25), art.uv('mural')); for (const s of [-1, 1]) b.panel(s * 8.04, 0.3, -3.5, 8.4, 3.9, (s * Math.PI) / 2, 0xffffff, art.fx('mural', K.pic, 0.2), art.uv('mural'));
  b.panel(4.4, 0.5, 1.05, 3, 2.6, 0, C.white, WIN, [0, 0, 3, 2]); b.box(7, 0, 1, 1.2, 2.6, 0.14, C.red); awning(b, 2.2, 7.8, 3.9, 1.1, 1.6, C.red, C.white);
  b.panel(0, 5, 1.2, 6, 3.4, 0, 0xffffff, art.fx('dive', K.pic, 0.7), art.uv('dive')); b.panel(0, 5, 1.1, 6, 3.4, Math.PI, 0xffffff, art.fx('dive', K.pic, 0.7), art.uv('dive')); for (const x of [-2.6, 2.6]) b.rod([x, 4.6, -0.5], [x, 7.8, 1.1], 0.07, C.steel);
  b.rod([-8.8, 0, 4], [-8.8, 9, 4], 0.08, C.white); b.panel(-7.4, 7.2, 4, 2.7, 1.8, 0, 0xffffff, art.fx('dive', K.pic, 0.3), art.uv('dive'));
  if (!b.fine) return;
  b.box(-4, 0.1, 2.2, 5, 0.12, 0.9, C.wood); for (let i = 0; i < 9; i++) { const x = -6.2 + i * 0.52; b.cyl(x, 0.2, 2.2, 0.16, 0.16, 0.85, [0xffd34a, 0xd0d6dc, 0x46c8d8][i % 3], PLAIN, 7); b.cyl(x, 1.05, 2.2, 0.14, 0.05, 0.16, C.steel, PLAIN, 6); } b.rod([-1, 1.7, 3], [2.4, 1.7, 3], 0.03, C.steel); for (let i = 0; i < 4; i++) b.box(-0.6 + i * 0.9, 0.6, 3, 0.5, 1.1, 0.12, i % 2 ? C.navy : 0x222833);
  b.at(6.2, 0.7, 4.6, 1.2, () => { b.hull(5, 1.9, 0.8, C.white, C.red, C.cream, { n: 5 }); b.cyl(0, 0.8, -2.4, 0.2, 0.2, 0.8, C.ink, PLAIN, 6); b.box(0, 0.8, -0.3, 0.8, 0.8, 0.5, C.white); }); b.person(1.4, 0, 4.4, 0.4, 0x222833, 0x222833, SKIN[0]); b.person(2.6, 0, 4.8, -0.8, C.coral, C.navy, SKIN[2], 1);
};

/** A bait shack on short stilts under a rusty roof. 11 m of road. */
export const bait = (art) => (b) => {
  for (const x of [-4, 0, 4]) for (const z of [-4, 0.6]) b.box(x, 0, z, 0.3, 0.8, 0.3, C.dark); b.box(0, 0.7, -0.6, 10, 0.18, 9, C.wood); b.box(-0.6, 0.88, -2, 7.6, 2.8, 5, 0xffffff, TBOARD); b.gable(-0.6, 3.68, -1.4, 7.8, 6.6, 1.7, 0.5, 0xb5715a, TIN, 0xffffff, TBOARD); b.quad([-4.8, 3, 3.2], [3.6, 3, 3.2], [3.4, 3.7, 0.6], [-4.6, 3.7, 0.6], 0xa9b1b4, TIN); for (const x of [-4.4, 3.2]) b.box(x, 0.8, 3, 0.14, 2.3, 0.14, C.wood);
  b.panel(-1.8, 1.8, 0.53, 3, 1.3, 0, C.white, WIN, [0, 0, 2, 1]); b.box(1.6, 0.88, 0.5, 1, 2.1, 0.1, C.teal); b.panel(-0.6, 4, 2.3, 3.6, 2.7, 0, 0xffffff, art.fx('bait', K.pic, 0.6), art.uv('bait')); b.panel(-0.6, 4, 2.2, 3.6, 2.7, Math.PI, C.dark, PLAIN);
  if (!b.fine) return;
  b.box(4, 0.88, 1.4, 1.4, 1.2, 1, C.white); b.box(4, 2, 1.4, 1.5, 0.14, 1.1, 0x4aa8d8); for (let i = 0; i < 9; i++) b.box(-6 + (i % 3) * 1.05, Math.floor(i / 3) * 0.62, -1.4, 0.96, 0.58, 1.2, i % 2 ? 0xa67c4a : 0xb98d58, BOARD); for (let i = 0; i < 7; i++) { b.rod([-4 + i * 1.1, 3, 3.1], [-4 + i * 1.1, 2.6, 3.1], 0.015, C.stone, PLAIN, 3); b.ball(-4 + i * 1.1, 2.35, 3.1, 0.17, 0.28, 0.17, [C.red, C.yellow, C.white, C.aqua, 0xff8a3a][i % 5], PLAIN, 6, 4); }
  for (const x of [5.2, 5.6, 6]) b.rod([x, 0.9, -2], [x + 0.5, 4.2, -2.6], 0.02, C.dark, PLAIN, 3); steps(b, 1.6, 3.9, 1.6, 0.8); b.person(2.6, 0.88, 2.4, 0.2, C.yellow, C.navy, SKIN[3], 0, C.sand); b.box(-3, 0.88, 2.2, 1.7, 0.5, 0.5, C.wood); b.box(-0.6, 3, 0.7, 0.3, 0.3, 0.3, C.bulb, HOT);
};

/** A two-storey motel round a kidney-shaped pool. 36 m of road. */
export const motel = (art) => (b) => {
  const doors = [C.coral, C.aqua, C.yellow, C.pink];
  b.box(0, 0, -11, 34, 6.5, 7, C.cream); b.box(0, 6.5, -10.3, 36, 0.35, 9.6, C.white); b.box(0, 6.3, -5.55, 36, 0.16, 0.12, 0xff3a94, HOT); b.box(0, 3.1, -6.6, 34, 0.24, 2.2, C.white); b.box(0, 2.95, -5.5, 34, 0.12, 0.08, 0x46eaff, HOT); b.box(-13.6, 0, -3, 7, 6.5, 9, C.cream); b.box(-13.6, 6.5, -2.6, 8, 0.35, 10, C.white); b.box(-9.6, 6.3, -2.4, 0.12, 0.16, 9.6, 0xff3a94, HOT); b.box(-10, 3.1, -2.6, 0.9, 0.24, 9.6, C.white);
  for (const y of [0.05, 3.35]) { for (let i = 0; i < 8; i++) { const x = -8 + i * 3.35; b.box(x, y, -7.46, 1, 2.2, 0.1, doors[(i + (y > 1 ? 2 : 0)) % 4]); b.panel(x + 1.55, y + 0.6, -7.44, 1.5, 1.4, 0, C.white, WIN, [i, y, i + 1, y + 1]); if (b.fine) b.box(x + 0.68, y + 2, -7.4, 0.14, 0.2, 0.16, C.bulb, HOT); } for (const z of [-5.6, -2.6, 0.4]) { b.at(-10.08, y, z, Math.PI / 2, () => { b.box(0, 0, 0, 1, 2.2, 0.1, doors[Math.abs(Math.round(z)) % 4]); b.panel(1.4, 0.6, 0.03, 1.4, 1.4, 0, C.white, WIN, [0, 0, 1, 1]); }); } }
  if (b.fine) { for (let i = 0; i < 11; i++) b.panel(-8.2 + i * 2.4, 3.32, -5.55, 2.4, 0.9, 0, C.white, art.fx('rail'), art.uv('rail')); for (let i = 0; i < 9; i++) b.box(-9 + i * 3.2, 0, -5.6, 0.12, 6.4, 0.12, C.white); } b.panel(-13.6, 1, 1.54, 4.6, 2.2, 0, C.white, WIN, [0, 0, 4, 1]); b.panel(-13.6, 4, 1.56, 6, 2.2, 0, 0xffffff, art.fx('motels', K.neon, 1, true), art.uv('motels'));
  b.box(2.6, 0, 1.2, 22, 0.1, 11, 0xf0d9c4); b.oval(3, 0.16, 1.4, 6, 3.5, C.white, PLAIN, 18, 0.42); b.oval(3, 0.2, 1.4, 5.6, 3.1, 0x35d5e0, POOL, 18, 0.42);
  const g = b.fine ? 7 : 3; for (let i = 0; i < g; i++) lounger(b, -4 + i * 2.2 * (7 / g), 0.1, 6, Math.PI + 0.1 * (i % 3), [C.white, C.coral, C.aqua][i % 3]); parasol(b, -2.9, 0, 5.6, C.pink, C.white, 1.7); parasol(b, 6, 0, 5.8, C.yellow, C.white, 1.7); b.palm(12.6, 0, 2.4, 8, 1.4, 0.4); b.palm(-6.6, 0, -1.4, 7, 1, 2.4, 1); b.palm(14.6, 0, -3.6, 9, 1.2, 1.4, 2);
  if (b.fine) { b.person(0.6, 0.1, 5.2, 0, C.pink, C.pink, SKIN[0], 1); b.person(8.6, 0.1, 3.8, -2, C.navy, SKIN[1], SKIN[1]); b.rod([8, 0.1, 0.4], [8, 1, 0.4], 0.04, C.steel); b.rod([8, 0.1, 1.2], [8, 1, 1.2], 0.04, C.steel); for (const x of [-7, 11, 13.4]) { b.bush(x, 0, 7.4, 1.1, 1.2, C.leaf); b.ball(x + 0.4, 1, 8, 0.2, 0.2, 0.2, 0xff5f9a, PLAIN, 5, 3); } }
};

/** The motel's sign: a name between two poles, a neon star and an arrow of running bulbs. Readable from both ways. */
export const pylon = (art) => (b) => {
  for (const s of [-1, 1]) b.box(s * 1.5, 0, 0, 0.3, 9.6, 0.3, s > 0 ? C.coral : C.aqua); b.taper(0, 0, 0, 4.6, 0.9, 1.4, 4.2, 1.1, C.stone); b.bush(-1, 0.6, 0.2, 0.9, 0.9, C.leaf); b.bush(1, 0.6, 0.2, 0.9, 0.8, C.lime);
  b.box(0, 5.4, 0, 6.6, 2.5, 0.4, C.ink); b.box(0, 7.95, 0, 6.8, 0.12, 0.5, 0x46eaff, HOT); b.box(0, 5.3, 0, 6.8, 0.12, 0.5, 0xff3a94, HOT); b.box(0, 4.2, 0, 3, 0.7, 0.3, C.ink);
  for (const r of [0, Math.PI]) b.at(0, 0, 0, r, () => { b.panel(0, 5.48, 0.22, 6.4, 2.4, 0, 0xffffff, art.fx('motels', K.neon, 1, true), art.uv('motels')); b.panel(0, 4.24, 0.17, 2.9, 0.6, 0, 0xffffff, art.fx('stay', K.neon, 1), art.uv('stay')); });
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; b.rod([0, 10.6, 0], [Math.cos(a) * 1.5, 10.6 + Math.sin(a) * 1.5, 0], 0.07, i % 2 ? C.white : 0xffd34a, i % 2 ? GLOW : HOT, 4, 0.02); } b.ball(0, 10.6, 0, 0.42, 0.42, 0.42, 0xffb03a, HOT, 7, 5);
  for (let i = 0; i < 9; i++) { const t = i / 8, x = 4.4 - 1.9 * t * t, y = 9.4 - t * 5.8; b.box(x, y, 0, 0.26, 0.26, 0.6, 0xffd34a, blink(1, t * 0.95)); } b.at(2.5, 3.2, 0, 0, () => { b.tri([-0.9, 0.7, 0.2], [0, -0.3, 0.2], [0.9, 1, 0.2], 0xff6a4a, HOT); b.tri([0.9, 1, -0.2], [0, -0.3, -0.2], [-0.9, 0.7, -0.2], 0xff6a4a, HOT); });
};

/** A house on legs with its boat parked underneath. 13 m of road. */
export const stilts = (art) => (b) => {
  for (const x of [-4.6, 0, 4.6]) for (const z of [-7, -2.4, 2.2]) b.box(x, 0, z, 0.4, 3.4, 0.4, C.stone); b.box(0, 3.3, -1.8, 11.4, 0.3, 12.4, C.white); b.box(0, 3.6, -3.2, 10, 3.3, 8.4, 0xffffff, TBOARD); b.taper(0, 6.9, -2.2, 12.2, 2.6, 13, 4, 3, C.tin, TIN); veranda(b, art, -5.6, 5.6, 1, 4.3, 3.6, 3.1, 5);
  for (const x of [-3.4, 3.4]) win(b, x, 4.4, 1.03, 1.6, 1.7, 2, 2, C.teal); b.panel(0, 3.65, 1.04, 2, 2.4, 0, C.white, WIN, [0, 0, 2, 1]); for (const s of [-1, 1]) for (const z of [-5.6, -2.4]) win(b, s * 5.03, 4.6, z, 1.4, 1.5, 2, 2, b.fine ? C.teal : null, (s * Math.PI) / 2);
  b.at(6.3, 0, 2.6, Math.PI, () => { for (let i = 0; i < 9; i++) b.box(0, i * 0.38, i * 0.42 - 1.4, 1.1, 0.12, 0.44, C.wood); b.rod([0.55, 1, -1.5], [0.55, 4.3, 2.2], 0.04, C.white); });
  if (!b.fine) { b.box(0, 0.2, -3, 2.4, 1.6, 6, C.white); return; }
  b.at(-2.2, 0.8, -2, 0, () => { b.hull(6.4, 2.2, 0.9, C.white, C.aqua, C.cream, { n: 5 }); b.box(0, 0.9, -0.4, 0.9, 0.9, 0.6, C.white); b.cyl(0, 0.7, -3.4, 0.24, 0.24, 1, C.ink, PLAIN, 6); b.box(0, -0.6, 0, 1.4, 0.2, 5, C.steel); }); b.at(2.4, 0, -1.6, 0.05, () => { b.taper(0, 0.4, 0, 1.8, 0.6, 4.2, 1.7, 4, 0xff9a7a); b.taper(0, 1, -0.2, 1.6, 0.6, 2.2, 1.3, 1.6, 0x24303c); for (const s of [-1, 1]) for (const z of [-1.3, 1.3]) b.at(s * 0.85, 0.36, z, 0, () => b.cyl(0, -0.1, 0, 0.36, 0.36, 0.2, 0x20222a, PLAIN, 8), 0, Math.PI / 2); });
  b.at(4, 1.2, 3.2, 0.4, () => b.box(0, 0, 0, 0.7, 0.12, 2.2, C.coral)); for (const x of [3.6, 4.4]) b.rod([x, 1.25, 3.2], [x, 3.3, 3.2], 0.015, C.stone, PLAIN, 3); for (const x of [-5, -3.4, 5]) b.bush(x, 0, 4.6, 1, 1.3, x > 0 ? C.lime : C.leaf); b.box(0, 6.4, 2.6, 0.3, 0.3, 0.3, C.bulb, HOT); b.box(0, 2.9, -1, 0.3, 0.3, 0.3, C.bulb, HOT);
};

/** Two trailers, awnings, flamingos and party lights. 22 m of road. */
export const trailers = () => (b) => {
  b.at(-5, 0, -1.5, 0.12, () => { b.box(0, 0.55, 0, 11, 2.7, 3.6, 0xffffff, TINT); b.box(0, 1.5, 0, 11.08, 0.35, 3.68, C.white); b.box(0, 3.25, 0, 11.3, 0.18, 3.9, C.white); b.box(0, 0, 0, 10.6, 0.55, 3.2, 0xb9aea2); for (const x of [-3.6, -0.8, 3.4]) win(b, x, 1.4, 1.84, 1.5, 1.1, 2, 1); b.box(1.4, 0.6, 1.84, 0.9, 2.1, 0.08, C.coral); awning(b, -1.6, 5.2, 3.2, 1.9, 2.6, C.aqua, C.white); for (const x of [-1.5, 5.1]) b.rod([x, 0, 4.4], [x, 2.4, 4.4], 0.05, C.white); });
  b.at(6.6, 0, -1, -0.3, () => { const M = 0xd5dde4; b.box(0, 0.6, 0, 5, 2, 2.5, M); b.ball(-2.5, 1.6, 0, 1, 1, 1.25, M, PLAIN, 8, 6); b.ball(2.5, 1.6, 0, 1, 1, 1.25, M, PLAIN, 8, 6); b.at(0, 2.55, 0, 0, () => b.taper(0, 0, 0, 5.2, 0.34, 2.4, 4.4, 1.2, M)); b.panel(-1.3, 1.5, 1.27, 1.2, 0.75, 0, C.white, WIN, [0, 0, 1, 1]); b.panel(1.7, 1.5, 1.27, 1, 0.75, 0, C.white, WIN, [0, 0, 1, 1]); b.box(0.3, 0.65, 1.26, 0.7, 1.7, 0.06, 0xb8c4ce); b.box(0, 1.25, 0, 5.2, 0.12, 2.56, C.red); for (const s of [-1, 1]) b.at(0, 0.38, s * 1.2, 0, () => b.cyl(0, -0.1, 0, 0.38, 0.38, 0.2, 0x20222a, PLAIN, 8), Math.PI / 2); });
  if (!b.fine) return;
  for (const [x, z] of [[-0.6, 3.6], [0.5, 4.2], [2.2, 3.4]]) { b.rod([x, 0, z], [x, 0.7, z], 0.02, C.dark, PLAIN, 3); b.ball(x, 0.85, z, 0.12, 0.15, 0.27, 0xff6f9f, PLAIN, 6, 4); b.tube([[x, 0.95, z + 0.2], [x, 1.25, z + 0.38], [x, 1.32, z + 0.3]], 0.035, 0xff6f9f, PLAIN, 4); }
  chair(b, -5.4, 0, 3.6, 0.3, C.coral); chair(b, -4, 0, 3.8, -0.3, C.lime); b.person(-5.4, 0.05, 3.7, 0.3, C.white, C.navy, SKIN[0], 2, C.sand); b.cyl(-8.6, 0, 3.4, 0.35, 0.35, 0.8, 0x2a2d33, PLAIN, 7); b.ball(-8.6, 0.95, 3.4, 0.38, 0.26, 0.38, C.red, PLAIN, 7, 4); for (const x of [-10.4, 1.8, 10.4]) b.rod([x, 0, 4.4], [x, 3.6, 4.4], 0.06, C.wood); bulbs(b, [-10.4, 3.5, 4.4], [1.8, 3.5, 4.4], 14, 0.5, [0xff5f8a, 0xffd34a, 0x46e0ff]); bulbs(b, [1.8, 3.5, 4.4], [10.4, 3.5, 4.4], 10, 0.4, [0xff5f8a, 0xffd34a, 0x46e0ff]); b.bush(3, 0, -2.6, 1.3, 1.8, C.leaf); b.bush(-11, 0, 1, 1, 1.4, C.lime);
};

/** A filling station with a swooping canopy. 22 m of road. */
export const fuel = (art) => (b) => {
  b.box(0, 0, 0, 22, 0.1, 15, 0x8c8791); b.box(0, 0, -5.6, 12, 3.8, 5, C.cream); b.box(0, 3.8, -5.6, 12.8, 0.4, 5.8, C.coral); b.panel(-1.4, 0.5, -3.06, 7, 2.6, 0, C.white, WIN, [0, 0, 5, 2]); b.box(4, 0.1, -3.1, 1.2, 2.5, 0.1, C.teal); b.panel(0, 4.2, -2.8, 5.4, 1, 0, 0xffffff, art.fx('shops', K.pic, 0.7), art.uv('shops', 5));
  for (const s of [-1, 1]) { b.quad([-9 * (s > 0 ? 0 : 1), 4.6 + (s > 0 ? 0 : 1.6), 5.6], [9 * (s > 0 ? 1 : 0), 4.6 + (s > 0 ? 1.6 : 0), 5.6], [9 * (s > 0 ? 1 : 0), 4.6 + (s > 0 ? 1.6 : 0), -1.4], [-9 * (s > 0 ? 0 : 1), 4.6 + (s > 0 ? 0 : 1.6), -1.4], C.white, SOFT); b.at(s * 4.5, 5.4, 5.62, 0, () => b.box(0, -0.18, 0, 9.16, 0.34, 0.12, C.coral), 0, s * 0.176); b.at(s * 4.5, 5.36, 5.7, 0, () => b.box(0, -0.04, 0, 9.1, 0.1, 0.1, 0x46eaff, HOT), 0, s * 0.176); }
  for (const x of [-4, 4]) { b.taper(x, 0, 2, 0.5, 5.2, 0.5, 0.9, 0.9, C.white); b.box(x, 0.1, 2, 4.6, 0.22, 1.5, C.stone); for (const k of [-1.5, 1.5]) { b.box(x + k, 0.3, 2, 0.9, 1.7, 0.6, k > 0 ? C.coral : C.aqua); b.box(x + k, 1.4, 2, 0.7, 0.4, 0.64, 0xfff0c8, GLOW); b.ball(x + k, 2.3, 2, 0.3, 0.3, 0.3, 0xffe9b8, GLOW, 7, 5); } }
  b.box(-10, 0, 5.6, 0.3, 8.4, 0.3, C.white); b.box(-10, 5.6, 5.6, 3.8, 2.9, 0.3, C.ink); for (const r of [0, Math.PI]) b.at(-10, 0, 5.6, r, () => b.panel(0, 5.66, 0.18, 3.6, 2.7, 0, 0xffffff, art.fx('fuel', K.neon, 1), art.uv('fuel')));
};

/** A little stand under a giant slice of pie. 7 m of road. */
export const pie = (art) => (b) => {
  b.box(0, 0, 0, 5, 1.1, 3.2, 0xffffff, TINT); b.box(0, 1.1, 0.5, 5.3, 0.1, 2.6, C.wood); b.panel(0, 1.1, -1.5, 5, 1.7, 0, 0xffe0a0, SOFT); for (const s of [-1, 1]) b.box(s * 2.4, 1.1, 1.5, 0.12, 1.9, 0.12, C.white); b.box(0, 2.9, 0, 5.8, 0.2, 4, C.white); awning(b, -2.9, 2.9, 2.95, 2, 1.1, C.lime, C.white); b.panel(0, 3.1, 2.02, 4.4, 0.82, 0, 0xffffff, art.fx('shops', K.pic, 0.8), art.uv('shops', 0));
  b.at(0, 4, -0.2, 0.35, () => { const T = [[0, 2.5], [2.6, -1.6], [-2.6, -1.6]]; b.quad([-2.6, 0, -1.6], [0, 0, 2.5], [0, 1, 2.5], [-2.6, 1, -1.6], 0xd9ea86); b.quad([0, 0, 2.5], [2.6, 0, -1.6], [2.6, 1, -1.6], [0, 1, 2.5], 0xd9ea86); b.quad([-2.8, -0.1, -1.7], [2.8, -0.1, -1.7], [2.8, 1.25, -1.9], [-2.8, 1.25, -1.9], 0xc98f4e); b.flat([T[0], T[1], T[2]], 1, 0xfffbe8); b.flat([T[0], T[1], T[2]], -0.02, 0xc98f4e); for (const [x, z, r] of [[0, 1, 0.5], [-0.9, -0.5, 0.75], [0.95, -0.6, 0.75], [0, -0.4, 0.8]]) b.ball(x, 1.25, z, r, r * 0.75, r, 0xffffff, PLAIN, 7, 4); b.at(0.2, 1.9, -0.3, 0, () => b.cyl(0, 0, 0, 0.55, 0.55, 0.14, C.lime, PLAIN, 10), 1.3); });
  if (b.fine) { b.person(0.6, 0, -0.6, 0, C.white, C.navy, SKIN[1], 1, C.white); b.person(-1.2, 0, 2.9, Math.PI, C.pink, C.white, SKIN[0]); b.person(1.4, 0, 3, 2.9, C.aqua, C.sand, SKIN[3], 0, C.sand); for (let i = 0; i < 6; i++) b.ball(-1.9 + i * 0.3, 1.32, 1.2, 0.13, 0.13, 0.13, C.lime, PLAIN, 5, 4); }
};

/** A hoarding on two legs, lit from below. 11 m wide. */
export const hoarding = (art) => (b) => {
  for (const x of [-3.2, 3.2]) b.box(x, 0, -0.4, 0.34, 8.4, 0.34, C.dark); for (const r of [0, Math.PI]) b.at(0, 0, -0.4, r, () => { b.box(0, 3.4, 0.24, 11.2, 5.6, 0.16, 0xd8cdbf); b.panel(0, 3.6, 0.34, 10.8, 5.2, 0, 0xffffff, art.fx('ads', K.pic, 0.85, true), art.uv('ads')); }); b.box(0, 3, 0.9, 11.2, 0.12, 0.9, C.steel); for (const x of [-4, 0, 4]) { b.rod([x, 3.1, 0.6], [x, 3.1, 1.7], 0.04, C.dark); b.box(x, 3.1, 1.7, 0.7, 0.16, 0.3, C.bulb, HOT); } if (b.fine) for (const x of [-4.4, -1.6, 1.8, 4.6]) b.bush(x, 0, 0.2, 1.3, 1.6, x > 0 ? C.leaf : C.lime);
};

/** A wooden power pole and its wires to the next one, 40 m further along +z. */
export const wires = () => (b) => {
  b.cyl(0, -0.5, 0, 0.19, 0.13, 11, 0x9c8f82, PLAIN, 6); b.box(0, 9.5, 0, 2.6, 0.16, 0.16, 0x8a7d70); b.cyl(0.42, 7.7, 0, 0.26, 0.26, 0.9, 0xa8b0b4, PLAIN, 7); const n = b.fine ? 6 : 3;
  for (const x of [-1.2, 0.05, 1.2]) { b.cyl(x, 9.66, 0, 0.06, 0.05, 0.24, 0x6fa39a, PLAIN, 5); for (let i = 0; i < n; i++) { const y = (t) => 9.86 - 3.4 * t * (1 - t), t = i / n, u = (i + 1) / n; b.quad([x, y(t), t * 40], [x, y(u), u * 40], [x, y(u) + 0.045, u * 40], [x, y(t) + 0.045, t * 40], 0x2c2a33); } }
};

/** Ten metres of picket fence with flowers over it. */
export const fence = (art) => (b) => { for (let i = 0; i < 4; i++) b.panel(-3.75 + i * 2.5, 0, 0, 2.5, 1.05, 0, C.white, art.fx('picket'), art.uv('picket')); for (let i = 0; i < 5; i++) { const x = -4.2 + i * 2.1; b.bush(x, 0, -0.9, 1, 1.25 + (i % 2) * 0.4, i % 2 ? C.leaf : 0x5a9a4c); b.panel(x + 0.3, 0.35, -0.35, 2, 1.45, 0.25 - (i % 3) * 0.2, 0xffffff, art.fx('bloom', K.pic, 0, false, 1), art.uv('bloom')); } };

/** Twenty metres of lights strung between two poles, along x. */
export const festoon = () => (b) => { b.rod([-10, 0, 0], [-10, 4.4, 0], 0.07, C.white, PLAIN, 5); b.cyl(-10, 0, 0, 0.2, 0.14, 0.5, C.teal, PLAIN, 6); bulbs(b, [-10, 4.3, 0], [10, 4.3, 0], 18, 0.8, [C.bulb, C.bulb, 0xff8ab0, C.bulb, 0x8af0ff]); const n = 8, y = (t) => 4.32 - 3.2 * t * (1 - t); for (let i = 0; i < n; i++) { const t = i / n, u = (i + 1) / n; b.quad([-10 + t * 20, y(t), 0], [-10 + u * 20, y(u), 0], [-10 + u * 20, y(u) + 0.03, 0], [-10 + t * 20, y(t) + 0.03, 0], 0x2c2a33); } };
