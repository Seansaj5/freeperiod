// What stands in Miami Beach and how it is put together: sizes of the models from art/city_beach.py, where their porches are, the
// colours they come in, and which hotels stand side by side on Ocean Drive.

/** Hotels of Ocean Drive. w: width with everything that sticks out, d: depth, h: height, gx: where the steps are, seats: [from, to, rows of tables on the porch]. */
export const HOTELS = {
  coraline: { w: 25.5, d: 19, h: 15, gx: 0, seats: [-10.4, 10.4, 1.4, 2.9], glow: 1 }, starliner: { w: 29.3, d: 19, h: 18, gx: 0, seats: [-12, 12, 1.4, 2.9], glow: 2 },
  halcyon: { w: 22, d: 18, h: 21, gx: -3.3, seats: [-0.6, 9, 1.4, 2.9], glow: 3 }, seaglass: { w: 26.3, d: 18, h: 13, gx: 0, seats: [-11, 11, 1.4, 2.9], glow: 2 },
  azurea: { w: 22.3, d: 19, h: 30, gx: 0, seats: [-9, 9, 1.4, 2.9], glow: 2 }, marisol: { w: 27.1, d: 17, h: 14, gx: 0, seats: [-8, 11, 1.5], glow: 0, old: true },
  sanderling: { w: 32.8, d: 18, h: 16, gx: 0, seats: [-13, 13, 1.4, 2.9], glow: 4 }, lunette: { w: 18.2, d: 18, h: 20, gx: 0, seats: [-7, 7, 2.9], glow: 1 },
  bellamar: { w: 33, d: 20, h: 42, gx: 0, seats: [-14, 14, 1.4, 2.9], glow: 5 }, veladora: { w: 28.1, d: 18, h: 13, gx: 0, seats: null, glow: 0, old: true },
  calypso: { w: 20.3, d: 17, h: 13, gx: 0, seats: [-8, 8, 1.4, 2.9], glow: 1 }, palmera: { w: 28.8, d: 19, h: 21, gx: -2.2, seats: [-11, 8.6, 1.4, 2.9], glow: 2 },
};
const REST = {
  flats_a: [20.2, 16, 11], flats_b: [23, 11, 7], flats_c: [19, 14, 8], block_a: [38, 16, 26], block_b: [24, 20, 20], condo_a: [28, 20, 86], condo_b: [31, 20, 78], condo_c: [28, 20, 92], condo_d: [20, 18, 106],
  resort_a: [82, 24, 58], resort_b: [82, 22, 88], resort_c: [82, 20, 62], resort_d: [62, 18, 76], shops_a: [24, 14, 6], shops_b: [22, 15, 8], shops_c: [18, 14, 7], villa_a: [20, 15, 7], villa_b: [21, 14, 9], villa_c: [19, 14, 7],
  garage: [40, 26, 17], cinema: [24, 32, 12], church: [14, 28, 12], tank: [10, 10, 26], tiki: [24, 15, 5], drystack: [24, 9, 13],
};
/** [width, depth, height] of every building, for plain boxes until the models are here. */
export const SIZES = { ...Object.fromEntries(Object.entries(HOTELS).map(([k, q]) => [k, [q.w - 1.5, q.d, q.h]])), ...REST };

/** Walls: pastels that have seen some sun. The second list is for the old Mediterranean houses. */
export const TINTS = [0xf9b4b0, 0xfbe0a4, 0xa8e2cc, 0xfbbd96, 0xa9d8ee, 0xfff3dc, 0xe3cfee, 0xfadf86, 0xf79cb0, 0xc2e2a8, 0xfdf4e6, 0x92dcdc];
export const OCHRES = [0xfaecd0, 0xf7dfbd, 0xfdf6ea, 0xf3cfb2, 0xf9e6d6];
export const WHITES = [0xffffff, 0xfcead6, 0xe3f1f6, 0xfad8ce, 0xd9f0e6];
/** Car paint, shirts, parasols, boats. */
export const CARS = [0xf1f1ee, 0x16181c, 0xb9bec4, 0x5f666e, 0xa5161b, 0x1d3f7a, 0xefe6d2, 0x2f7f86, 0xd9772b, 0x263a2e, 0xe8c34a, 0xf4a6b4, 0x8fc9d6];
export const SHIRTS = [0xf4efe6, 0x2f6f9f, 0xe5675a, 0x2fa6a0, 0xf0b440, 0x33363c, 0xd98ab0, 0x7fae6a, 0xb7472f, 0xa9c6dc, 0x6a4c8c, 0xe9d6b0];
export const PARASOLS = [0xe85a5a, 0x2f8fb0, 0xf2b632, 0x2fa68c, 0xf0855a, 0x23507f, 0xe07fa0, 0xf4efe4];
export const HULLS = [0xffffff, 0xffffff, 0xdfeef4, 0x2f5f8f, 0xe5e0d2, 0x3a7f7a, 0xc8473a];

/** Fill `len` metres of Ocean Drive with hotels: [{ name, at, kx }], at = middle, metres from the start. recent: names used last, kept up to date. */
export function row(len, r, recent) {
  const all = Object.keys(HOTELS); let best = null, score = 1e9;
  for (let t = 0; t < 90; t++) {
    const pick = [], n = len > 88 ? (r() < 0.55 ? 4 : 3) : len > 58 ? 3 : len > 34 ? 2 : 1, pool = all.filter((k) => !recent.slice(-6).includes(k));
    while (pick.length < n && pool.length) pick.push(pool.splice((r() * pool.length) | 0, 1)[0]);
    const sum = pick.reduce((a, k) => a + HOTELS[k].w, 0), gap = (len - sum) / Math.max(1, pick.length - 1 || 1), old = pick.filter((k) => HOTELS[k].old).length;
    const e = (gap < 1.4 ? (1.4 - gap) * 9 : gap > 4.2 ? (gap - 4.2) * 2 : 0) + (old > 1 ? 4 : 0) + (pick.includes('bellamar') && r() < 0.6 ? 3 : 0) + Math.abs(HOTELS[pick[0]].h - HOTELS[pick[pick.length - 1]].h < 3) * 0.5;
    if (e < score) { score = e; best = pick; }
  }
  const sum = best.reduce((a, k) => a + HOTELS[k].w, 0), n = best.length, kx = Math.max(0.93, Math.min(1.07, (len - (n - 1) * 2.6) / sum)), gap = n > 1 ? Math.min(6, (len - sum * kx) / (n - 1)) : 0; let at = (len - sum * kx - gap * (n - 1)) / 2;
  recent.push(...best); recent.splice(0, Math.max(0, recent.length - 8));
  return best.map((name) => { const w = HOTELS[name].w * kx, q = { name, at: at + w / 2, kx, w }; at += w + gap; return q; });
}
