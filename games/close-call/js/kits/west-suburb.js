// Hialeah and the northwest: pastel bungalows behind picket fences, boats on trailers, pools and plastic flamingos, then
// strip malls, bright petrol canopies, a drive-in, the water tower and a trailer park at the edge of the swamp.
import { hash } from '../util.js';
import { flamingoGeometry } from '../props.js';
import { CELLS, signsOf } from './west-atlas.js';
import { BOX, FLOOD, FLOOR, LAMP, MATTE, NEON, RIBS, bytes, forge } from './west-forge.js';
import { CLOTH, HOT, PAINTS, PALE, ROOFS, TRIM, billboard, boxCar, bungalow, bush, farHouse, hedge, oldCar, person, pick, pickets, plainCar, plate, pole, royalPalm, tree, wire } from './west-common.js';

const STRIP = signsOf('strip'), WILD = signsOf('wild');
const LAWN = [0x4f8f3a, 0x5c9a3e, 0x46853c, 0x6a9a44].map(bytes), DRIVE = bytes(0xc9c0b6), TARMAC = [24, 22, 22];
// one-off places: [station, side, what, metres from the kerb, half width along the road]
const PLACES = [[5400, 1, 'gas', 17, 21], [5560, -1, 'mall', 34, 36], [5790, 1, 'mall', 34, 36], [5990, -1, 'school', 30, 32], [6190, 1, 'tank', 46, 14], [6330, -1, 'gas', 17, 21], [6500, 1, 'drivein', 62, 44], [6660, -1, 'mall', 34, 36], [6830, 1, 'trailers', 30, 74], [6930, -1, 'trailers', 30, 60]];

/** Borrow a plain coloured geometry (props.js) as a model. */
function borrow(f, g) { const p = g.getAttribute('position'), n = g.getAttribute('normal'), c = g.getAttribute('color'); for (let i = 0; i < p.count; i++) { f.vert([p.getX(i), p.getY(i), p.getZ(i)], [n.getX(i), n.getY(i), n.getZ(i)], [c.getX(i), c.getY(i), c.getZ(i)].map((v) => Math.sqrt(v) * 255), CELLS.white[0], CELLS.white[1]); f.i.push(i); } g.dispose(); }

/** A sport-fishing boat on its trailer, bow at +z. Hull slot 1. */
function boat(f) {
  const ring = (z, w, y0, y1) => [[w * 0.12, y0, z], [w * 0.8, y0 + (y1 - y0) * 0.45, z], [w, y1, z], [w * 0.88, y1 + 0.05, z], [-w * 0.88, y1 + 0.05, z], [-w, y1, z], [-w * 0.8, y0 + (y1 - y0) * 0.45, z], [-w * 0.12, y0, z]];
  f.loft([ring(-3, 1.1, 0.75, 1.7), ring(0, 1.16, 0.72, 1.75), ring(1.8, 0.86, 0.85, 1.9), ring(3.1, 0.12, 1.35, 2.1)], (j, i) => (i === 3 || i === 4 ? 0xf4f0ea : i === 0 || i === 7 ? 0x8a3030 : 0xffffff)); f.as(MATTE, 1, () => { for (const k of [-1, 1]) f.sheet([k * 1.14, 1.35, -3], [k * 1.19, 1.4, 0], [k * 1.19, 1.62, 0], [k * 1.14, 1.58, -3], 0xffffff); });
  f.quad([-1.1, 0.8, -3.01], [1.1, 0.8, -3.01], [1.1, 1.7, -3.01], [-1.1, 1.7, -3.01], 0xe8e4de); f.box(0, 1.78, -0.2, 0.9, 0.75, 0.7, 0xf4f0ea); f.quad([-0.5, 2.5, 0.2], [0.5, 2.5, 0.2], [0.4, 2.95, -0.05], [-0.4, 2.95, -0.05], 0x24343e); for (const k of [-0.7, 0.7]) for (const z of [0.2, -1.2]) f.tube([[k, 1.7, z], [k * 0.9, 3.4, z]], 0.03, 0xd8dde2, 4); f.box(0, 3.4, -0.5, 1.7, 0.08, 2.0, 0xffffff, 'fklrtb');
  f.box(0, 1.2, -3.35, 0.45, 1.2, 0.5, 0x22252c); f.box(0, 0.5, -3.4, 0.16, 0.8, 0.3, 0x3a3e46); for (const k of [-1, 1]) { f.tube([[k * 0.8, 0.5, -2.8], [k * 0.7, 0.5, 1.6], [0, 0.45, 4.2]], 0.05, 0xb8c0c6, 4); f.at(k * 1.05, 0.33, -1.2, 0, () => { f.cyl(0, -0.1, 0, 0.33, 0.33, 0.2, 0x17171b, 9); f.disc(0, 0.11, 0, 0.18, 0xd0d5da, 8); }, 1, 0, -k * Math.PI / 2); }
}
/** A petrol station: long canopy edged in light, pumps, a shop behind and a price board. Canopy at z = 0. */
function gas(f) {
  for (const x of [-10, 0, 10]) for (const z of [-1.5, 3.5]) f.box(x, 0, z, 0.55, 5, 0.55, 0xf6f2ec, 'fklr'); f.box(0, 5, 1, 28, 1.1, 12, 0xffffff, 'fklrtb'); f.as(LAMP, 0, () => { for (let i = 0; i < 6; i++) for (const z of [-2.5, 1, 4.5]) f.box(-11 + i * 4.4, 4.93, z, 1.3, 0.06, 1.3, 0xf4f8ff, 'b'); }); f.as(NEON, 0, () => { f.box(0, 5.12, 1, 28.2, 0.16, 12.2, 0xff6a1a, 'fklr'); f.box(0, 5.8, 1, 28.2, 0.16, 12.2, 0xffd23a, 'fklr'); }); f.as(BOX, 0, () => { f.panel(-6, 5.1, 7.12, 7.5, 0.95, STRIP[8]); f.panel(14.12, 5.1, 1, 6, 0.95, STRIP[8], 0xffffff, Math.PI / 2); f.panel(-14.12, 5.1, 1, 6, 0.95, STRIP[8], 0xffffff, -Math.PI / 2); });
  for (const x of [-10, 0, 10]) { f.box(x, 0, 1, 1.4, 0.22, 7, 0xd8d2ca); for (const z of [-0.2, 2.4]) { f.box(x, 0.2, z, 0.8, 1.7, 0.5, 0xff6a1a); f.box(x, 1.3, z, 0.82, 0.45, 0.52, 0x20242c, 'fklr'); f.box(x, 1.9, z, 0.9, 0.35, 0.56, 0xffffff); for (const k of [-1, 1]) f.tube([[x + k * 0.42, 1.5, z], [x + k * 0.62, 0.9, z], [x + k * 0.45, 0.6, z]], 0.03, 0x17171b, 4); } }
  f.as(FLOOD, 0, () => f.box(0, -0.3, -16, 20, 4.4, 9, 0xfff0dc, 'fklr')); f.box(0, 4.1, -16, 20.6, 0.9, 9.6, 0xff6a1a); f.as(BOX, 0, () => { f.panel(-5.2, 0.4, -11.44, 7, 2.6, 'grocer'); f.panel(4.6, 0.4, -11.44, 7, 2.6, 'cakes'); f.panel(-0.2, 3.3, -11.14, 7.4, 1.4, STRIP[0]); }); f.glass(-0.3, 0, -11.44, 2.2, 2.7, 'door'); for (let i = 0; i < 3; i++) f.box(8.6, 0, -11 + i * 0.9 - 0.4, 0.9, 1.8, 0.8, 0xe8f2f6);
  f.at(-17, 0, 9, 0, () => { for (const k of [-1.3, 1.3]) f.box(k, 0, 0, 0.3, 9, 0.3, 0xf6f2ec); f.box(0, 4.2, 0, 3.6, 4.8, 0.5, 0x20242c, 'fklrtb'); f.as(BOX, 0, () => { for (const [z, a] of [[0.27, 0], [-0.27, Math.PI]]) { f.panel(0, 7.6, z, 3.4, 1.2, STRIP[8], 0xffffff, a); f.panel(0, 4.5, z, 3.2, 2.8, 'menu', 0xffffff, a); } }); });
}
/** A strip mall 66 m long: six shops under one roof, a covered walk, a car park in front. Shops at z = 0. */
function mall(f, first) {
  const W = 66, H = 5.4, C = [0xf7dcc0, 0xbfe3dc, 0xf5c0c8, 0xfff0c8, 0xc8d8f2, 0xe8d0f0]; f.box(0, H - 0.02, -9, W, 0.05, 18, 0x74706e, 't');
  for (let i = 0; i < 6; i++) {
    const x = -W / 2 + 5.5 + i * 11, c = C[(i + first) % 6], h = i % 3 === 1 ? 2.6 : 1.5; f.as(FLOOD, 0, () => { f.box(x, -0.3, -9, 11, H + 0.3, 18, c, i === 0 ? 'fkl' : i === 5 ? 'fkr' : 'fk'); f.box(x, H, 0.0, 10.96, h, 0.7, c); f.box(x, H + h, 0, 11.1, 0.25, 0.9, 0xffffff); });
    f.as(BOX, 0, () => { f.panel(x - 2.5, 0.4, 0.06, 4.6, 2.5, ['washers', 'dresses', 'cakes', 'barber', 'records', 'tables', 'grocer', 'cigars'][(i * 3 + first) % 8]); f.panel(x + 3, 0.4, 0.06, 3.6, 2.5, ['cakes', 'grocer', 'records', 'dresses'][(i + first) % 4]); f.panel(x, H + 0.1, 0.4, 7.6, 1.42, STRIP[(i + first) % 8]); }); f.glass(x + 0.45, 0, 0.06, 1.3, 2.8, 'door');
    f.box(x - 5.4, 0, 3.2, 0.35, 3.6, 0.35, 0xffffff, 'fklr'); f.box(x + 2, H, -11, 2.4, 1.2, 2, 0xa8b0b4);
  }
  f.box(W / 2 - 0.2, 0, 3.2, 0.35, 3.6, 0.35, 0xffffff, 'fklr'); f.as(RIBS, 0, () => f.quad([-W / 2, 3.6, 3.7], [W / 2, 3.6, 3.7], [W / 2, 4.8, 0.36], [-W / 2, 4.8, 0.36], first % 2 ? 0xc4552e : 0x2f8f94, [60, 3.6])); f.quad([-W / 2, 3.55, 0], [W / 2, 3.55, 0], [W / 2, 3.55, 3.7], [-W / 2, 3.55, 3.7], 0xd8cfc4); f.box(0, 0, 1.9, W, 0.16, 3.6, 0xd0c8be, 'flrt'); f.as(NEON, 0, () => f.box(0, 3.56, 3.72, W, 0.12, 0.06, first % 2 ? 0xff5ab0 : 0x3fe8ff, 'f')); f.as(LAMP, 0, () => { for (let i = 0; i < 12; i++) f.box(-30 + i * 5.45, 3.5, 1.9, 0.9, 0.05, 0.4, 0xfff2d8, 'b'); });
}
/** The tall sign by the road with a board for each shop. */
const totem = (f, first) => { for (const k of [-1, 1]) f.box(k * 1.9, 0, 0, 0.4, 10, 0.5, 0xf2ebe0); f.box(0, 10, 0, 5.2, 0.5, 0.9, 0xff5a8a); f.as(BOX, 0, () => { for (let i = 0; i < 5; i++) for (const [z, a] of [[0.28, 0], [-0.28, Math.PI]]) f.panel(0, 8.7 - i * 1.25, z, 3.5, 1.1, STRIP[(i + first) % 8], 0xffffff, a); }); f.box(0, 3.5, 0, 3.6, 6.5, 0.4, 0x20242c, 'fklrtb'); f.as(NEON, 0, () => { for (const k of [-1, 1]) f.box(k * 2.12, 0.4, 0, 0.08, 9.8, 0.3, 0x3fe8ff, 'fklr'); }); };
/** The water tower, 38 m, with the town's name round it. */
function waterTower(f) {
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283, b = a + 1.047, P = (t, y, k = 1) => [Math.cos(t) * (6.6 - y * 0.05) * k, y, Math.sin(t) * (6.6 - y * 0.05) * k]; f.tube([P(a, -0.4), P(a, 25)], 0.34, 0xe8f0f2, 6); for (const y of [8, 16.5]) { f.tube([P(a, y), P(b, y)], 0.12, 0xd0dade, 4); f.tube([P(a, y - 8), P(b, y)], 0.06, 0xd0dade, 4); f.tube([P(b, y - 8), P(a, y)], 0.06, 0xd0dade, 4); } }
  f.cyl(0, 0, 0, 0.8, 0.8, 24, 0xe8f0f2, 8, false); const S = [[22, 0.8], [24.5, 5], [27, 7.6], [29.5, 8.4], [33, 8.4], [35.5, 6.6], [37.4, 2.6], [38, 0.3]]; f.loft(S.map(([y, r]) => Array.from({ length: 16 }, (_, i) => { const a = -(i / 16) * 6.283; return [Math.cos(a) * r, y, Math.sin(a) * r]; })), (j) => (j > 4 ? 0xff8a78 : j < 2 ? 0xbcd8dc : 0xdff3f7)); f.cyl(0, 27.4, 0, 8.9, 8.9, 0.25, 0xff8a78, 16);
  f.as(FLOOD, 0, () => { for (let q = 0; q < 3; q++) for (let i = 0; i < 4; i++) { const a0 = q * 2.094 + (i - 2) * 0.36, a1 = a0 + 0.36, P = (a, y) => [Math.sin(a) * 8.5, y, Math.cos(a) * 8.5], U = WILD[6], u = (k) => U[0] + ((U[2] - U[0]) * k) / 4; f.quad(P(a0, 29.7), P(a1, 29.7), P(a1, 32.7), P(a0, 32.7), 0xffffff, [u(i), U[1], u(i + 1), U[3]]); } }); f.as(NEON, 0, () => f.ball(0, 38.4, 0, 0.35, 0.35, 0.35, 0xff2a1a, 6, 4));
}
/** Drive-in: the screen, 24 m wide, on its frame. */
function driveScreen(f) { f.as(BOX, 0, () => f.panel(0, 4.5, 0, 24, 14, 'screen')); for (const [x, y, w, h] of [[0, 3.6, 26, 1], [0, 18.4, 26, 1], [-12.6, 3.6, 0.9, 15.8], [12.6, 3.6, 0.9, 15.8]]) f.box(x, y, -0.1, w, h, 0.5, 0xf4efe6); f.as(FLOOD, 0, () => f.quad([13, 3.6, -0.4], [-13, 3.6, -0.4], [-13, 19.4, -0.4], [13, 19.4, -0.4], 0x2f8f94)); for (const x of [-10, -3.4, 3.4, 10]) { f.box(x, 0, -0.5, 0.5, 19, 0.5, 0x8a949a); f.tube([[x, 13, -0.7], [x, 0, -8]], 0.18, 0x8a949a, 5); } }
/** A single-wide trailer home: stripe slot 1, awning slot 3. */
function trailer(f) {
  f.as(RIBS, 0, () => f.box(0, 0.7, -1.9, 13, 2.7, 3.8, 0xf2eee6, 'fklr')); f.box(0, 3.4, -1.9, 13.3, 0.25, 4.1, 0xd8d4cc); f.as(FLOOD, 1, () => f.box(0, 1.5, -1.9, 13.04, 0.5, 3.84, 0xffffff, 'fklr')); f.box(0, 0, -1.9, 12.6, 0.7, 3.5, 0x8a8078, 'fklr'); for (const x of [-4.6, -1.8, 4.4]) f.glass(x, 2.0, 0.05, 1.5, 0.95, 'jal'); f.as(MATTE, 3, () => f.box(1.4, 0.8, 0.02, 0.95, 2.05, 0.06, 0xffffff, 'flr')); f.box(1.4, 0, 0.8, 1.5, 0.7, 1.5, 0xb09a80);
  for (let i = 0; i < 8; i++) f.as(FLOOD, i % 2 ? 0 : 3, () => f.sheet([-1.4 + i * 0.7, 2.75, 2.8], [-0.7 + i * 0.7, 2.75, 2.8], [-0.7 + i * 0.7, 3.25, 0.05], [-1.4 + i * 0.7, 3.25, 0.05], 0xffffff)); for (const x of [-1.3, 4.1]) f.cyl(x, 0, 2.75, 0.04, 0.04, 2.75, 0xd8d8d8, 5, false); for (const [x, c] of [[-0.4, 0xff5a8a], [3, 0x2fb5b0]]) { f.box(x, 0.35, 2, 0.6, 0.07, 0.6, c); f.box(x, 0.4, 1.7, 0.6, 0.55, 0.06, c); } f.cyl(-5.6, 0.4, 0.5, 0.35, 0.35, 1.3, 0xd8dce0, 8); f.tube([[5.6, 3.6, -2], [5.6, 6, -2]], 0.03, 0xb8c0c6, 4); for (let i = 0; i < 4; i++) f.box(5.6, 4.6 + i * 0.4, -2, 1.5 - i * 0.25, 0.03, 0.03, 0xb8c0c6);
}
function schoolBus(f) {
  f.box(0, 0.75, -0.7, 2.4, 2.2, 9.4, 0xffb400, 'fklr'); f.box(0, 2.95, -0.7, 2.3, 0.18, 9.3, 0xfff4d8); f.box(0, 0.75, 4.7, 2.0, 1.05, 1.5, 0xffb400); for (const k of [-1, 1]) { for (let i = 0; i < 9; i++) f.box(k * 1.2, 1.85, -4.8 + i * 0.98, 0.03, 0.72, 0.78, 0x1c2630, 'lr'); for (const y of [1.2, 1.6]) f.box(k * 1.21, y, -0.7, 0.03, 0.09, 9.4, 0x17171b, 'lr'); for (const z of [-3.6, 3.6]) f.at(k * 1.05, 0.5, z, 0, () => { f.cyl(0, -0.16, 0, 0.5, 0.5, 0.32, 0x17171b, 10); f.disc(0, 0.17, 0, 0.24, 0xffb400, 8); }, 1, 0, -k * Math.PI / 2); } f.quad([-1.05, 1.85, 4.02], [1.05, 1.85, 4.02], [1.05, 2.8, 4.02], [-1.05, 2.8, 4.02], 0x1c2630); f.box(0, 0.55, 5.5, 2.3, 0.3, 0.15, 0x17171b); f.box(0, 0.55, -5.45, 2.4, 0.3, 0.15, 0x17171b); f.quad([0.9, 1.8, -5.42], [-0.9, 1.8, -5.42], [-0.9, 2.75, -5.42], [0.9, 2.75, -5.42], 0x1c2630); for (const z of [4.05, -5.43]) for (const k of [-0.95, 0.95]) f.box(k, 2.82, z, 0.24, 0.2, 0.05, 0xe02020);
}
function school(f) { f.as(FLOOD, 0, () => { f.box(0, -0.3, -8, 58, 6.8, 13, 0xffe2b8, 'fklr'); f.box(-6, -0.3, -1, 10, 9.3, 3, 0xff9a7a, 'fklr'); }); f.box(0, 6.5, -8, 59, 0.6, 14, 0x2f8f94); f.box(-6, 9, -1, 10.8, 0.5, 3.8, 0xffffff); for (let j = 0; j < 2; j++) for (let i = 0; i < 13; i++) { const x = -26 + i * 4.3; if (Math.abs(x + 6) > 6) f.glass(x, 1 + j * 3.1, -1.46, 3, 1.7, 'win2'); } f.glass(-6, 0, 0.54, 5, 3, 'door', 3, 1); for (const k of [-1, 1]) f.box(-6 + k * 3.6, 0, 3, 0.4, 3.4, 0.4, 0xffffff, 'fklr'); f.box(-6, 3.4, 2, 9, 0.35, 4, 0xffffff, 'fklrtb'); f.cyl(8, 0, 8, 0.08, 0.05, 10, 0xd8dce0, 6); f.sheet([8, 8.3, 8], [10.6, 8.2, 8.2], [10.6, 9.8, 8.2], [8, 9.9, 8], 0x2fb5b0); }
const pool = (f) => { f.box(0, 0, 0, 9.4, 0.1, 6, 0xe8ddd0, 'fklrt'); f.as(LAMP, 0, () => { f.disc(-0.8, 0.13, 0, 3.1, 0x35c8dc, 14, 2); }); for (const x of [3.6]) { f.cyl(x, 0, 1.4, 0.04, 0.04, 2.3, 0xf0f0f0, 5, false); f.as(MATTE, 1, () => f.cyl(x, 2.1, 1.4, 1.3, 0.05, 0.55, 0xffffff, 8, false)); f.box(x, 0.3, -1, 0.65, 0.1, 1.8, 0xffffff, 'fklrt'); } };
const basket = (f) => { f.cyl(0, 0, 0, 0.07, 0.06, 3, 0x8a929a, 6, false); f.box(0, 2.7, 0.1, 1.5, 1.05, 0.06, 0xf6f6f6, 'fklrt'); f.tube([0, 1, 2, 3, 4, 5, 6].map((i) => [Math.sin(i * 1.047) * 0.24, 2.85, 0.38 + Math.cos(i * 1.047) * 0.24]), 0.025, 0xff5a1a, 4); };
const mailbox = (f) => { f.box(0, 0, 0, 0.1, 1.1, 0.1, 0x7a5a40); f.as(MATTE, 1, () => f.box(0, 1.1, 0, 0.24, 0.26, 0.5, 0xffffff)); f.box(0.14, 1.2, 0, 0.03, 0.26, 0.08, 0xe02020); };

export class Suburb {
  constructor(w) {
    this.w = w; const g = (f, k = 0.8) => f.ground(k, 1.3);
    this.houses = [0, 1, 2, 3].map((k) => forge((f) => { bungalow(f, k); g(f); })); this.far = [forge(farHouse), forge((f) => farHouse(f, true))]; this.cars = ['hardtop', 'open', 'wagon', 'truck'].map((t) => forge((f) => oldCar(f, t))); this.plain = [forge(plainCar), forge((f) => plainCar(f, true))]; this.back = w.x.hi ? null : forge(boxCar); // for the back rows on the lower settings
    this.boat = forge(boat); this.gas = forge(gas); this.malls = [0, 3, 5].map((n) => forge((f) => { mall(f, n); g(f, 0.85); })); this.totems = [0, 3, 5].map((n) => forge(totem, n)); this.tank = forge(waterTower); this.screen = forge(driveScreen); this.trailer = forge(trailer); this.bus = forge(schoolBus); this.school = forge((f) => { school(f); g(f, 0.85); }); this.pool = forge(pool);
    this.flamingo = forge((f) => { if (!f.low) return borrow(f, flamingoGeometry()); f.ball(0, 1.05, -0.05, 0.24, 0.22, 0.5, 0xff6f9f, 7, 4); f.tube([[0, 1.1, 0.3], [0, 1.4, 0.5], [0, 1.74, 0.45]], 0.07, 0xff6f9f, 4); f.tri([-0.06, 1.78, 0.45], [0.06, 1.78, 0.45], [0, 1.62, 0.74], 0x1c1418, true); f.sheet([-0.03, 0, 0], [0.03, 0, 0], [0.03, 0.95, 0], [-0.03, 0.95, 0], 0xff9dbd); }); this.pickets = forge((f) => pickets(f, 6)); this.block = forge((f) => { f.as(FLOOD, 1, () => f.box(0, -0.2, 0, 6, 1.35, 0.2, 0xffffff)); f.box(0, 1.15, 0, 6.05, 0.12, 0.34, 0xffffff); for (const x of [-2.9]) { f.box(x, -0.2, 0, 0.4, 1.75, 0.4, 0xffffff); } }); this.hedge = forge((f) => hedge(f, 6, 1.2, 1.1, 0x3a8040)); this.bush = forge((f) => bush(f, 0.8));
    this.tree = [forge((f) => tree(f, 8.5, 3.6, 0x3a7a38, 5)), forge((f) => tree(f, 6.5, 2.9, 0x4a8a3a, 4, 0x5a4334, 0xff5a2a)), forge((f) => tree(f, 5, 2.2, 0x35713a, 3))]; this.farTree = forge((f) => tree(f, 8, 3.6, 0x35743a, 1)); this.royal = forge((f) => royalPalm(f, 10.5, 14, 4)); this.pole = forge(pole); this.basket = forge(basket); this.mail = forge(mailbox);
    this.people = [0, 1, 2].map((i) => forge((f) => person(f, 0, 0, 0, 0, i === 1 ? 'wave' : 'stand', i, i === 2))); this.stop = forge((f) => plate(f, 'stop')); this.ads = ['ad0', 'ad1', 'ad2'].map((a) => forge((f) => billboard(f, a)));
    this.marquee = [5, 4].map((n) => forge((f) => { for (const k of [-1, 1]) f.box(k * 3.4, 0, 0, 0.35, 7.6, 0.4, 0x2fb5b0); f.box(0, 4.3, 0, 9.4, 3.2, 0.5, 0x1a1424, 'fklrtb'); f.as(BOX, 0, () => { for (const [z, a] of [[0.27, 0], [-0.27, Math.PI]]) { f.panel(0, 5.7, z, 9, 1.7, WILD[n], 0xffffff, a); f.panel(0, 4.4, z, 6.8, 1.25, 'movies', 0xffffff, a); } }); f.as(NEON, 0, () => { for (let i = 0; i < 7; i++) f.box(-4.2 + i * 1.4, 7.6 + Math.sin((i / 6) * Math.PI) * 1.2, 0, 0.3, 0.3, 0.3, i % 2 ? 0xffd23a : 0xff5ab0); }); }));
  }

  fill(t, c) {
    const { road } = c, r = t.rnd, a = c.s0, b = c.s1, cross = a + 70 + Math.floor(r() * 24);
    t.floor = road.toWorld((a + b) / 2, 0, {}).y - 0.035;
    for (const side of [-1, 1]) {
      const busy = PLACES.filter((p) => p[1] === side), taken = (s, w = 0) => busy.some((p) => Math.abs(p[0] - s) < p[4] + w), open = (s, o, q) => t.free(s, side, o, q);
      t.strip(a, b, side, 0.36, 2.1, 0.14, [40, 28, 34], FLOOR, CELLS.pave, 8);
      for (let s = a; s < b - 1; s += 20) if (open(s + 10, 20, 8)) t.strip(s, Math.min(b, s + 20), side, 2.1, 40, -0.035, LAWN[Math.floor(hash(s, side, 3) * 4)], MATTE, null, 10);
      const side2 = !taken(cross, 5) && open(cross, 14, 6);
      if (side2) this.street(t, c, side, cross);
      for (const p of busy) if (a <= p[0] && p[0] < b) this.place(t, c, side, p);
      // house lots
      for (let s = a + 10; s < b - 5; s += 20) { if (taken(s, 9) || (side2 && Math.abs(s - cross) < 14) || !open(s, 14, 9)) continue; this.lot(t, c, side, s, r); }
      for (let k = Math.ceil(a / 26); k * 26 + 13 < b; k++) { const s = k * 26 + 13; if (open(s, 3, 1) && !(side2 && Math.abs(s - cross) < 7)) { if (hash(k, side, 5) < 0.45) t.put(this.royal, s, side, 3.1, { k: 0.8 + r() * 0.3, turn: r() * 6 }); else { const p = t.spot(s, side, 3), z = 0.75 + r() * 0.3; this.w.x.palms.add(c.slot, p.x, p.y - 0.1, p.z, r() * 6.28, z, z, z); } } }
      this.beyond(t, c, side, side2 ? cross : -999, taken);
    }
    // wires along the south side
    const at = (s, x, y) => { const p = road.toWorld(s, -(road.wallAt(s, -1) + 2.9 + x), {}); return [p.x - c.base.x, p.y + y, p.z - c.base.z]; };
    for (let i = 0; i < 4; i++) { const s = a + 4 + i * 40, e = s + 40; if (!t.free(s, -1, 3, 0.5)) continue; t.put(this.pole, s, -1, 2.9, { turn: Math.PI / 2, dy: 0.1 }); if (t.free(e, -1, 3, 0.5)) for (const [x, y] of [[-1.1, 9.2], [0.45, 9.2], [1.1, 9.2], [0, 6.8]]) wire(t.near, at(s, x, y), at(e, x, y), 0.9); }
  }

  lot(t, c, side, s, r) {
    const K = Math.floor(r() * 4), o = 12 + r() * 3, A = pick(r() < 0.72 ? PALE : HOT, r()), flip = r() < 0.5 ? 1 : -1, wide = K === 3 ? 0.9 : 1;
    t.put(this.houses[K], s - flip * 1.4, side, o, { k: wide, A, B: pick(ROOFS, r()), C: pick([...TRIM, ...CLOTH], r()) }); t.contact(s - flip * 1.4, side, o, 1.4, 7);
    const d = s + flip * 7.2; t.pad(d, side, (o + 2.4) / 2 + 0.6, 3.4, o - 1, 0.045, DRIVE); t.pad(s - flip * 1.2, side, o / 2 + 1, 1.2, o - 3, 0.05, DRIVE);
    const h = r(), near = { mass: t.near, dy: 0.06 }; if (h < 0.72) { t.put(pick(this.cars, r()), d, side, 7.4, { ...near, turn: r() < 0.6 ? Math.PI : 0, A: pick(PAINTS, r()) }); t.contact(d, side, 7.4, 3, 1.2); } if (h > 0.5) { t.put(this.boat, d + flip * 0.2, side, h < 0.72 ? 14.5 : 8, { ...near, turn: 0, A: pick(CLOTH, r()) }); }
    // the edge of the lot
    const e = r(), F = e < 0.4 ? this.pickets : e < 0.62 ? this.block : e < 0.85 ? this.hedge : null; if (F) for (const q of [-6.6, -0.4]) t.put(F, s - flip * (q + 5.4) + flip * 2, side, 3.3 + (F === this.hedge ? 0.4 : 0), { mass: t.near, A, k: 0.98 });
    t.put(this.mail, d - flip * 2.2, side, 2.5, { mass: t.near, dy: 0.1, turn: 0, A: pick(HOT, r()) });
    if (r() < 0.42) for (let i = 0; i < 3 + r() * 3; i++) t.put(this.flamingo, s - flip * (2 + r() * 6), side, 4.8 + r() * 4, { mass: t.near, turn: r() * 6, k: 0.62 + r() * 0.16 });
    if (r() < 0.75) t.put(pick(this.tree, r()), s - flip * (6 + r() * 2), side, 6 + r() * 3, { k: 0.62 + r() * 0.35, turn: r() * 6 }); for (let i = 0; i < 4; i++) t.put(this.bush, s - flip * 1.4 + (i - 1.5) * 2.9, side, o - 0.9, { mass: t.near, k: 0.5 + r() * 0.3, A: pick(HOT, r()) });
    if (r() < 0.45) { t.put(this.pool, s, side, o + 15, { A: pick(HOT, r()), dy: 0.03 }); t.dot(s, side, o + 15, 0.4, 0x40e0ff, 3); } if (r() < 0.3) t.put(this.basket, d + flip * 2, side, o - 1.5, { mass: t.near }); if (r() < 0.35) t.put(pick(this.people, r()), s + (r() - 0.5) * 8, side, 5 + r() * 4, { mass: t.near, turn: r() * 6, A: pick(HOT, r()), B: pick(TRIM, r()) });
    const p = t.spot(s + 8, side, o + 13); if (r() < 0.7) this.w.x.palms.add(c.slot, p.x, p.y, p.z, r() * 6.28, 0.8 + r() * 0.35);
  }

  /** A house, or on the lower settings a plain one once it is a street or two away. */
  house(o, h) { return this.w.x.hi || o < 40 ? pick(this.houses, h) : this.far[0]; }
  street(t, c, side, s) {
    const r = t.rnd, L = t.free(s, side, 170, 6) ? 190 : t.free(s, side, 80, 6) ? 90 : 34; t.pad(s, side, L / 2, 7.4, L, 0.06, TARMAC, FLOOR, CELLS.lot); for (const k of [-1, 1]) t.pad(s + k * 4.5, side, L / 2 + 1.5, 1.4, L - 3, 0.09, [30, 24, 24], FLOOR, CELLS.pave); t.put(this.stop, s + 4.6, side, 2.8, { mass: t.near, turn: Math.PI });
    for (let o = 34; o < L; o += 19) for (const k of [-1, 1]) if (t.free(s + k * 14, side, o, 7)) { t.put(this.house(o, r()), s + k * 11, side, o, { turn: -k * Math.PI / 2, A: pick(PALE, r()), B: pick(ROOFS, r()), C: pick(TRIM, r()), k: 0.92 }); if (r() < 0.6) t.put(this.plain[r() < 0.3 ? 1 : 0], s + k * 7.4, side, o + 6.5, { turn: k * Math.PI / 2, dy: 0.06, A: pick(PAINTS, r()) }); } for (let o = 24; o < L; o += 38) t.dot(s - 4.6, side, o, 5.6, 0xffb45a, 1.1);
  }

  place(t, c, side, [s, , what, o, w]) {
    if (!t.free(s, side, o, Math.min(w, o + 2))) return;
    const r = t.rnd, lot = (out, len, wide = w * 2 - 2) => t.pad(s, side, out, wide, len, 0.075, TARMAC, FLOOR, CELLS.lot), near = { mass: t.near, dy: 0.08 };
    if (what === 'gas') { lot(18, 36); t.put(this.gas, s, side, o - 3, { dy: 0.06 }); for (let i = 0; i < 4; i++) if (r() < 0.8) t.put(pick(this.cars, r()), s - 7.6 + i * 5.2, side, o - 3.6, { ...near, turn: r() < 0.5 ? 0 : Math.PI, A: pick(PAINTS, r()) }); for (let i = 0; i < 4; i++) t.dot(s - 10 + i * 6.6, side, o - 4, 4.6, 0xeef4ff, 2.6); }
    else if (what === 'mall') { const k = Math.floor(hash(s, 7) * 3); lot(18, 32); t.put(this.malls[k], s, side, o, { dy: 0.04 }); t.put(this.totems[k], s - 34, side, 4.6); for (let i = 0; i < 19; i++) for (const [q, turn] of [[9, 0], [15, Math.PI], [24, 0]]) { if (i % 2 === 0) t.pad(s - 30 + i * 3.2 - 1.6, side, q, 0.12, 4.6, 0.1, bytes(0xe8e8e8)); if (r() < 0.62) t.put(r() < 0.25 ? pick(this.cars, r()) : (q > 12 && this.back) || this.plain[r() < 0.25 ? 1 : 0], s - 30 + i * 3.2, side, q, { ...near, turn, A: pick(PAINTS, r()) }); } for (const x of [-22, 0, 22]) t.dot(s + x, side, 19, 8, 0xffe8c8, 1.6); }
    else if (what === 'tank') { t.put(this.tank, s, side, o); t.contact(s, side, o, 7, 7); t.dot(s, side, o, 38.5, 0xff3020, 4, 0.5); for (let i = 0; i < 5; i++) t.put(this.tree[2], s - 16 + i * 8, side, 24 + r() * 6, { k: 0.8 + r() * 0.5 }); for (let i = 0; i < 4; i++) t.put(this.plain[1], s - 9 + i * 5, side, 11, { ...near, A: bytes(0xffffff) }); }
    else if (what === 'drivein') {
      t.pad(s, side, 46, 84, 78, 0.05, [30, 26, 22], FLOOR, CELLS.lot); const turn = side * 0.62; t.put(this.screen, s + 16, side, o + 24, { turn }); t.put(this.marquee[0], s - 34, side, 6); t.put(this.houses[2], s + 30, side, 22, { A: bytes(0xff8fb0), B: bytes(0x2fb5b0), C: bytes(0xffffff) });
      for (let row = 0; row < 5; row++) for (let i = 0; i < 12; i++) if (r() < 0.7) { const q = s - 34 + i * 4.6 + row * 2, u = 26 + row * 8.5, K = pick(this.cars, r()); t.put((row > 1 && this.back) || K, q, side, u, { ...near, turn: Math.PI + turn, A: pick(PAINTS, r()) }); } for (let i = 0; i < 6; i++) t.dot(s - 34, side, 6, 2 + i, 0xff5ab0, 1.2, 1); t.dot(s + 16, side, o + 21, 11, 0xffb8d8, 12);
    } else if (what === 'school') { lot(14, 20); t.put(this.school, s, side, o); for (let i = 0; i < 4; i++) t.put(this.bus, s - 20 + i * 11.6, side, 10, { dy: 0.08, turn: Math.PI / 2 }); for (let i = 0; i < 6; i++) t.put(pick(this.people, r()), s - 14 + i * 3, side, 20 + r() * 5, { mass: t.near, turn: r() * 6, k: 0.8, A: pick(HOT, r()), B: pick(TRIM, r()) }); }
    else { // trailers: rows of single-wides under the palms
      t.pad(s, side, 34, w * 2 - 4, 64, 0.03, bytes(0xb8a888)); t.put(this.marquee[1], s - w + 8, side, 6); for (let q = s - w + 18; q < s + w - 8; q += 17) for (let row = 0; row < 3; row++) { const u = 13 + row * 21, A = pick(HOT, r()); t.put(this.trailer, q, side, u, { turn: (r() - 0.5) * 0.12, A, C: pick(CLOTH, r()) }); if (r() < 0.6) t.put(pick(this.cars, r()), q - 3, side, u - 6.6, { ...near, turn: 1.4 + r() * 0.4, A: pick(PAINTS, r()) }); if (r() < 0.7) for (let i = 0; i < 2; i++) t.put(this.flamingo, q + 5 + i, side, u - 3 - r() * 2, { mass: t.near, turn: r() * 6, k: 0.65 }); if (r() < 0.6) { const p = t.spot(q + 8, side, u + 3); this.w.x.palms.add(c.slot, p.x, p.y, p.z, r() * 6.28, 0.8 + r() * 0.3); } t.dot(q + 1, side, u - 2.8, 2.7, pick([0xffc23a, 0xff5ab0, 0x5dffd8], r()), 0.8); }
    }
  }

  beyond(t, c, side, cross, taken) {
    const r = t.rnd; if (r() < 0.4) { const s = c.s0 + 24 + r() * 100; if (t.free(s, side, 8, 6) && !taken(s, 6) && Math.abs(s - cross) > 14) t.put(pick(this.ads, r()), s, side, 24, { turn: side * 0.5 }); }
    for (let o = 48; o < 340; o += 22 + o * 0.13) for (let s = c.s0 + r() * 10; s < c.s1; s += 15 + r() * 12 + o * 0.03) {
      if ((Math.abs(s - cross) < 20 && o < 196) || (o < 100 && taken(s, 8)) || !t.free(s, side, o, 9)) continue; const h = r();
      if (h < 0.5) t.put(o < 90 ? this.house(o, r()) : this.far[h < 0.06 ? 1 : 0], s, side, o, { A: pick(PALE, r()), B: pick(ROOFS, r()), C: pick(TRIM, r()), turn: (r() * 4 | 0) * 1.571 }); else if (h < 0.88) t.put(this.farTree, s, side, o, { k: 0.7 + r() * 0.7, turn: r() * 6 }); else { const p = t.spot(s, side, o); this.w.x.palms.add(c.slot, p.x, p.y, p.z, r() * 6.28, 1 + r() * 0.4); } if (r() < 0.12) t.dot(s, side, o - 6, 5, 0xffb45a, 1.2);
    }
  }
}
