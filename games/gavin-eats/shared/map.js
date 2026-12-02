// Big Chomp: the fast food restaurant every round is played in. Built from boxes, the same on every machine.
// x runs east, z runs south, y up (metres). The building is x -24..24, z -18..18; the parking lot is south of it and
// the drive-thru lane runs down the east side. Everything solid is a box: { x0, y0, z0, x1, y1, z1, m } (m = material).
// Food props (decor) are boxes too, so you can stand on a burger. Bots get a walk grid per body size (nav.js).
import { FOODS } from './rules.js';
import { rng } from './util.js';

export const WALL_H = 4.6;
const T = 0.3;          // wall thickness

/** Rooms, for the "you are in" line and for bots picking where to go. */
export const ROOMS = [
  { id: 'office', name: "Manager's Office", x0: -24, z0: -18, x1: -12, z1: -8 },
  { id: 'restA', name: 'Restroom A', x0: -24, z0: -8, x1: -12, z1: -2 },
  { id: 'restB', name: 'Restroom B', x0: -24, z0: -2, x1: -12, z1: 4 },
  { id: 'play', name: 'Play Place', x0: -24, z0: 4, x1: -12, z1: 18 },
  { id: 'hall', name: 'Back Hall', x0: -12, z0: -18, x1: -8, z1: 4 },
  { id: 'freezer', name: 'Walk-in Freezer', x0: 15, z0: -18, x1: 24, z1: -9 },
  { id: 'kitchen', name: 'Kitchen', x0: -8, z0: -18, x1: 24, z1: -2 },
  { id: 'dining', name: 'Dining Room', x0: -12, z0: -2, x1: 24, z1: 18 },
  { id: 'drive', name: 'Drive-Thru', x0: 24, z0: -20, x1: 31, z1: 18 },
  { id: 'lot', name: 'Parking Lot', x0: -24, z0: 18, x1: 31, z1: 32 },
];
export const roomAt = (x, z) => { for (const r of ROOMS) if (x >= r.x0 && x < r.x1 && z >= r.z0 && z < r.z1) return r; return null; };

export const BOUNDS = { x0: -24, x1: 31, z0: -20, z1: 32 };

let MAP = null;
export function getMap() { if (!MAP) MAP = build(); return MAP; }

function build() {
  const boxes = [], vis = [], props = [], lights = [], signs = [], floors = [], balls = [];
  const box = (x0, y0, z0, x1, y1, z1, m, o) => { const b = { x0: Math.min(x0, x1), y0, z0: Math.min(z0, z1), x1: Math.max(x0, x1), y1, z1: Math.max(z0, z1), m, ...o }; boxes.push(b); return b; };
  const deco = (x0, y0, z0, x1, y1, z1, m, o) => { vis.push({ x0: Math.min(x0, x1), y0, z0: Math.min(z0, z1), x1: Math.max(x0, x1), y1, z1: Math.max(z0, z1), m, ...o }); };
  // a wall along x at z (holes: [a, b, kind]); kinds: door (to 3.4 m), win (sill 0.9, glass to 3.0), open (full), dt (drive-thru window)
  const wall = (axis, at, a0, a1, holes = [], m = 'wall') => {
    const put = (s0, s1, y0, y1, mm) => {
      if (s1 - s0 < 0.01) return;
      if (axis === 'x') box(s0, y0, at - T / 2, s1, y1, at + T / 2, mm); else box(at - T / 2, y0, s0, at + T / 2, y1, s1, mm);
    };
    const hs = [...holes].sort((p, q) => p[0] - q[0]);
    let s = a0;
    for (const [h0, h1, kind] of hs) {
      put(s, h0, 0, WALL_H, m);
      if (kind === 'door') put(h0, h1, 3.4, WALL_H, m);
      else if (kind === 'win') { put(h0, h1, 0, 0.9, m); put(h0, h1, 0.9, 3.0, 'glass'); put(h0, h1, 3.0, WALL_H, m); }
      else if (kind === 'dt') { put(h0, h1, 0, 1.3, m); put(h0, h1, 1.3, 2.6, 'glass'); put(h0, h1, 2.6, WALL_H, m); }
      s = h1;
    }
    put(s, a1, 0, WALL_H, m);
  };
  const floor = (x0, z0, x1, z1, m) => floors.push({ x0, z0, x1, z1, m });
  const prop = (k, x, y, z, ry = 0) => { const f = FOODS[k], b = box(x - f.r * 0.8, y, z - f.r * 0.8, x + f.r * 0.8, y + f.h, z + f.r * 0.8, 'prop', { prop: props.length }); props.push({ k, x, y, z, ry, b }); };
  const light = (x, y, z, c, i, d = 16, pri = 1) => lights.push({ x, y, z, c, i, d, pri });

  // ---------------------------------------------------------------- floors
  floor(-8, -2, 24, 18, 'checker');       // dining
  floor(-12, -18, -8, 18, 'checker');     // back hall + west aisle
  floor(-8, -18, 15, -2, 'quarry');       // kitchen
  floor(15, -9, 24, -2, 'quarry');
  floor(15, -18, 24, -9, 'plate');        // freezer
  floor(-24, -18, -12, -8, 'carpet');     // office
  floor(-24, -8, -12, 4, 'bathtile');     // restrooms
  floor(-24, 4, -12, 18, 'rubber');       // play place
  floor(-24, 18, 31, 21.5, 'sidewalk');
  floor(-24, 21.5, 31, 32, 'asphalt');
  floor(24, -20, 31, 18, 'asphalt');

  // ---------------------------------------------------------------- outside walls
  wall('x', -18, -24, 24);                                                                   // north (back)
  wall('z', -24, -18, 18, [[6, 9.5, 'win'], [11, 16, 'win']]);                               // west: play place windows
  wall('x', 18, -24, 24, [[-22, -14, 'win'], [-6, -2, 'door'], [0.5, 6, 'win'], [8, 14, 'win'], [16, 22, 'win']]);   // south: front doors
  wall('z', 24, -18, 18, [[-7, -4, 'dt'], [3, 8.5, 'win'], [10.5, 16, 'win']]);              // east: drive-thru window
  // the lot and lane fences (hedges)
  const hedge = (x0, z0, x1, z1) => box(x0, 0, z0, x1, 1.6, z1, 'hedge');
  hedge(-24.6, 18, -24, 32.6); hedge(-24.6, 32, 31.6, 32.6); hedge(31, -20.6, 31.6, 32.6); hedge(23.85, -20.6, 31.6, -20); hedge(23.85, -20.6, 24.15, -18);

  // ---------------------------------------------------------------- inside walls
  wall('z', -12, -18, -8, [[-14, -11.5, 'door']], 'wall2');          // office east (the office door is the hide-phase gate)
  const gate = box(-12.12, 0, -14, -11.88, 3.4, -11.5, 'door', { gate: true });
  wall('x', -8, -24, -12, [], 'wall2');                               // office / restroom A
  wall('x', -2, -24, -12, [], 'tileWall');                            // restroom A / B
  wall('z', -12, -8, 4, [[-6.2, -4.4, 'door'], [-0.2, 1.6, 'door']], 'tileWall');
  wall('x', 4, -24, -12, [], 'wall2');                                // restroom B / play place
  wall('z', -12, 4, 18, [[7, 15, 'open']], 'wall2');                  // play place opening
  wall('z', -8, -18, -2, [[-13, -10.5, 'door']], 'tileWall');         // kitchen west (to the back hall)
  wall('x', -2, 15, 24, [], 'wall');                                  // behind the soda station
  wall('z', 15, -18, -9, [], 'freezerWall');                          // freezer
  wall('x', -9, 15, 24, [[18, 20.4, 'door']], 'freezerWall');
  // the counter (front: red, top: steel) and the wall above it (menu boards)
  box(-5, 0, -2.1, 15, 1.28, -0.7, 'counter');
  box(-5, 3.2, -2.15, 15, WALL_H, -1.85, 'wall');
  deco(-5.05, 1.2, -2.15, 15.05, 1.285, -0.65, 'steel');

  // ---------------------------------------------------------------- dining room
  // booths along the front windows (table against the window, a bench each side)
  const booth = (cx, cz, along) => {
    // along = 'z': table runs north-south against a wall on the east; 'x': against the south wall
    if (along === 'x') {
      box(cx - 0.8, 0.95, cz - 0.9, cx + 0.8, 1.05, cz + 0.9, 'tableTop'); box(cx - 0.12, 0, cz - 0.12, cx + 0.12, 0.95, cz + 0.12, 'steelD');
      for (const s of [-1, 1]) { const bx = cx + s * 1.35; box(bx - 0.35, 0, cz - 1.0, bx + 0.35, 0.6, cz + 1.0, 'booth'); box(bx + s * 0.2 - 0.15, 0.6, cz - 1.0, bx + s * 0.2 + 0.15, 1.55, cz + 1.0, 'booth'); }
      return [[cx - 0.4, cz], [cx + 0.35, cz - 0.4], [cx + 0.3, cz + 0.45]];
    }
    box(cx - 0.9, 0.95, cz - 0.8, cx + 0.9, 1.05, cz + 0.8, 'tableTop'); box(cx - 0.12, 0, cz - 0.12, cx + 0.12, 0.95, cz + 0.12, 'steelD');
    for (const s of [-1, 1]) { const bz = cz + s * 1.35; box(cx - 1.0, 0, bz - 0.35, cx + 1.0, 0.6, bz + 0.35, 'booth'); box(cx - 1.0, 0.6, bz + s * 0.2 - 0.15, cx + 1.0, 1.55, bz + s * 0.2 + 0.15, 'booth'); }
    return [[cx, cz - 0.3], [cx - 0.45, cz + 0.35], [cx + 0.4, cz + 0.3]];
  };
  const tops = [];      // [x, z, y] places food can sit on furniture
  for (let i = 0; i < 6; i++) { const cx = 1.6 + i * 3.6; for (const [x, z] of booth(cx, 16.7, 'x')) tops.push([x, z, 1.05]); }
  for (let i = 0; i < 3; i++) { const cz = 5 + i * 3.6; for (const [x, z] of booth(22.7, cz, 'z')) tops.push([x, z, 1.05]); }
  // free-standing tables with chairs
  const table = (cx, cz) => {
    box(cx - 0.75, 0.92, cz - 0.75, cx + 0.75, 1.0, cz + 0.75, 'tableTop'); box(cx - 0.1, 0, cz - 0.1, cx + 0.1, 0.92, cz + 0.1, 'steelD');
    for (const [dx, dz, ry] of [[-1.25, 0, 0], [1.25, 0, 0], [0, -1.25, 1], [0, 1.25, 1]]) {
      const x = cx + dx, z = cz + dz;
      box(x - 0.3, 0, z - 0.3, x + 0.3, 0.5, z + 0.3, 'chair');
      if (ry) box(x - 0.3, 0.5, z + Math.sign(dz) * 0.24 - 0.05, x + 0.3, 1.15, z + Math.sign(dz) * 0.24 + 0.05, 'chair');
      else box(x + Math.sign(dx) * 0.24 - 0.05, 0.5, z - 0.3, x + Math.sign(dx) * 0.24 + 0.05, 1.15, z + 0.3, 'chair');
    }
    tops.push([cx - 0.3, cz - 0.25, 1.0], [cx + 0.35, cz + 0.3, 1.0], [cx + 0.3, cz - 0.35, 1.0]);
  };
  for (const cx of [-4.5, 1, 6.5, 12]) for (const cz of [4, 9.6]) table(cx, cz);
  table(17, 9.6);
  // condiment station, trash bins, soda fountain, plants
  box(17.5, 0, 1.0, 20.5, 1.0, 1.8, 'wood'); tops.push([18.1, 1.4, 1.0], [19.2, 1.4, 1.0], [20.1, 1.4, 1.0]);
  for (const [x, z] of [[-6.8, 2], [14.4, 1.8], [19.6, 13.2]]) { box(x - 0.4, 0, z - 0.4, x + 0.4, 1.25, z + 0.4, 'bin'); deco(x - 0.3, 1.0, z - 0.42, x + 0.3, 1.12, z - 0.4, 'black'); }
  box(16, 0, -1.85, 22.5, 1.1, -0.9, 'wood'); deco(15.98, 1.04, -1.86, 22.52, 1.105, -0.88, 'steel');
  box(17, 1.1, -1.85, 20.6, 2.35, -1.35, 'machine'); deco(17.2, 1.5, -1.36, 20.4, 2.2, -1.33, 'machineFace');
  tops.push([16.5, -1.2, 1.1], [21.1, -1.3, 1.1], [21.9, -1.2, 1.1]);
  for (const [x, z] of [[-7.4, 17.3], [23.3, 17.3], [23.3, 1.8]]) { box(x - 0.4, 0, z - 0.4, x + 0.4, 0.7, z + 0.4, 'pot'); deco(x - 0.55, 0.7, z - 0.55, x + 0.55, 2.0, z + 0.55, 'leaf'); }
  // registers on the counter (and a step stool so food can hop up)
  for (const x of [-2, 3.5, 9]) { box(x - 0.35, 1.28, -1.7, x + 0.35, 1.75, -1.15, 'register'); deco(x - 0.3, 1.75, -1.55, x + 0.3, 2.05, -1.45, 'screen'); }
  box(14.2, 0, -0.6, 14.9, 0.55, 0.1, 'yellow');
  tops.push([-3.6, -1.4, 1.28], [0.6, -1.3, 1.28], [5.8, -1.4, 1.28], [11.8, -1.3, 1.28], [13.8, -1.4, 1.28]);
  // menu boards and the logo
  signs.push({ kind: 'menu', x: 0, y: 3.9, z: -1.83, w: 6, h: 1.25, ry: 0 }, { kind: 'menu2', x: 7, y: 3.9, z: -1.83, w: 6, h: 1.25, ry: 0 }, { kind: 'logo', x: 12.6, y: 3.9, z: -1.83, w: 3.8, h: 1.25, ry: 0 });
  signs.push({ kind: 'logoBig', x: 8, y: 3.75, z: 18.17, w: 9, h: 1.4, ry: 0 });                       // over the front windows, outside
  signs.push({ kind: 'specials', x: 23.83, y: 2.3, z: 9.5, w: 1.6, h: 1.4, ry: -Math.PI / 2 });
  light(0, 4.2, 6.5, 0xffd9a0, 30, 16, 0); light(14, 4.2, 6.5, 0xffd9a0, 30, 16, 0); light(9, 4.2, 14.5, 0xffc98a, 26, 14, 0);

  // ---------------------------------------------------------------- kitchen
  box(-7.7, 0, -17.85, 2, 1.1, -16.5, 'grill'); deco(-7.72, 1.04, -17.86, 2.02, 1.105, -16.48, 'grillTop');
  box(-7.7, 3.0, -17.85, 2, 3.9, -16.2, 'hood');
  box(2, 0, -17.85, 7.5, 1.1, -16.5, 'fryer'); deco(2.3, 1.1, -17.6, 4.6, 1.12, -16.8, 'oil'); deco(4.9, 1.1, -17.6, 7.2, 1.12, -16.8, 'oil');
  box(2, 3.0, -17.85, 7.5, 3.9, -16.2, 'hood');
  box(7.5, 0, -17.85, 14.6, 1.0, -16.6, 'steel'); deco(9, 1.0, -17.6, 11, 1.02, -16.9, 'sink'); deco(11.6, 1.0, -17.6, 13.6, 1.02, -16.9, 'sink');
  for (let x = -6.5; x <= 1.5; x += 2.2) tops.push([x, -17.0, 1.1]);
  tops.push([8.2, -17.2, 1.0], [12.3, -17.2, 1.0], [14.1, -17.1, 1.0]);
  for (const [x0, x1] of [[-5, 0.5], [3.5, 9]]) { box(x0, 0, -11.4, x1, 1.05, -10, 'steel'); for (let x = x0 + 0.6; x < x1; x += 1.4) tops.push([x, -10.7, 1.05]); }
  // low shelves food can hop onto, along the kitchen west wall and by the freezer
  box(-7.85, 0, -8.6, -6.9, 0.45, -2.6, 'shelf'); for (let z = -8; z < -2.8; z += 1.3) tops.push([-7.35, z, 0.45]);
  box(11.4, 0, -8.6, 14.8, 0.45, -7.7, 'shelf'); for (let x = 11.9; x < 14.6; x += 1.2) tops.push([x, -8.15, 0.45]);
  // drive-thru station + heat lamp pass
  box(22.8, 0, -8.2, 23.85, 1.1, -2.6, 'steel'); for (const z of [-7.6, -6.1, -3.4]) tops.push([23.3, z, 1.1]);
  box(16, 0, -6, 19.6, 1.1, -4.6, 'steel'); deco(16, 2.3, -6, 19.6, 2.4, -4.6, 'lamp'); tops.push([16.6, -5.3, 1.1], [17.8, -5.3, 1.1], [19, -5.3, 1.1]);
  // crates
  for (const [x, z, h] of [[12.2, -5.2, 0.9], [13.2, -5.2, 0.9], [12.7, -4.2, 0.6], [-6.4, -15.2, 0.9], [-5.4, -15.2, 0.6]]) { box(x - 0.45, 0, z - 0.45, x + 0.45, h, z + 0.45, 'crate'); tops.push([x, z, h]); }
  light(-2, 4.2, -10, 0xfff0d8, 30, 15, 0); light(10, 4.2, -10, 0xfff0d8, 28, 14, 1);

  // ---------------------------------------------------------------- freezer
  box(15.2, 0, -17.85, 23.85, 0.5, -16.9, 'shelfCold'); for (let x = 15.8; x < 23.6; x += 1.15) tops.push([x, -17.35, 0.5]);
  box(22.9, 0, -16.6, 23.85, 0.5, -10, 'shelfCold'); for (let z = -16; z < -10.3; z += 1.2) tops.push([23.35, z, 0.5]);
  for (const [x, z] of [[17, -13], [18.2, -13], [17.6, -12]]) box(x - 0.45, 0, z - 0.45, x + 0.45, 0.8, z + 0.45, 'ice');
  tops.push([17, -13, 0.8], [18.2, -13, 0.8]);
  light(19.5, 4.0, -13.5, 0xa8d8ff, 16, 10, 1);

  // ---------------------------------------------------------------- office (Gavin waits here while the food hides)
  box(-21.5, 0, -17.2, -18, 1.0, -15.8, 'woodD'); tops.push([-21, -16.5, 1.0], [-18.6, -16.6, 1.0]);
  deco(-20.4, 1.0, -17.0, -19.4, 1.6, -16.9, 'screen');
  box(-23.85, 0, -15, -23, 2.1, -9, 'locker');
  box(-17, 0, -9.0, -13.5, 0.6, -8.2, 'couch'); box(-17, 0.6, -8.45, -13.5, 1.3, -8.15, 'couch'); tops.push([-16.3, -8.6, 0.6], [-14.3, -8.6, 0.6]);
  box(-14.2, 0, -17.85, -12.6, 1.4, -16.6, 'safe');
  signs.push({ kind: 'eotm', x: -17, y: 2.4, z: -17.83, w: 1.5, h: 1.8, ry: 0 });
  light(-18, 4.0, -13, 0xffe2b0, 16, 11, 1);

  // ---------------------------------------------------------------- restrooms
  for (const [z0, flip] of [[-8, 1], [4, -1]]) {
    // two stalls against the west wall, a sink counter on the shared wall
    for (const dz of [2, 4]) { const z = z0 + flip * dz; box(-24, 0, z - 0.05, -21.6, 2.2, z + 0.05, 'stall'); }
    for (const dz of [1, 3]) { const z = z0 + flip * dz; box(-23.8, 0, z - 0.35, -23.1, 0.55, z + 0.35, 'porcelain'); tops.push([-23.45, z, 0.55]); }
    const zs = z0 + flip * 5.4;
    box(-20, 0, Math.min(zs, zs + flip * 0.55), -15.5, 1.0, Math.max(zs, zs + flip * 0.55), 'porcelain');
    tops.push([-19.4, zs + flip * 0.28, 1.0], [-17.7, zs + flip * 0.28, 1.0], [-16.1, zs + flip * 0.28, 1.0]);
  }
  signs.push({ kind: 'restA', x: -11.83, y: 2.2, z: -7.1, w: 0.8, h: 0.8, ry: Math.PI / 2 }, { kind: 'restB', x: -11.83, y: 2.2, z: 2.5, w: 0.8, h: 0.8, ry: Math.PI / 2 });
  light(-18, 4.0, -2, 0xf4f0ff, 18, 12, 1);

  // ---------------------------------------------------------------- play place
  // ball pit: a low wall round a pit full of balls (the balls are only drawn)
  const pit = { x0: -23.4, z0: 9.6, x1: -17.4, z1: 16.0 };
  box(pit.x0, 0, pit.z0, pit.x1, 0.65, pit.z0 + 0.3, 'pB'); box(pit.x0, 0, pit.z1 - 0.3, pit.x1, 0.65, pit.z1, 'pB');
  box(pit.x1 - 0.3, 0, pit.z0, pit.x1, 0.65, pit.z0 + 2.0, 'pB'); box(pit.x1 - 0.3, 0, pit.z0 + 4.6, pit.x1, 0.65, pit.z1, 'pB');
  { const r = rng(42); for (let i = 0; i < 520; i++) balls.push([r.range(pit.x0 + 0.45, pit.x1 - 0.45), r.range(0.1, 0.55), r.range(pit.z0 + 0.45, pit.z1 - 0.45), r.int(0, 4)]); }
  // climbing tower with steps up the south side (the slide is drawn only)
  box(-15.9, 1.6, 5.4, -13.7, 1.8, 7.2, 'pY');
  for (const [x, z] of [[-15.9, 5.4], [-13.9, 5.4], [-15.9, 7.0], [-13.9, 7.0]]) box(x, 0, z, x + 0.2, 3.4, z + 0.2, 'pR');
  box(-15.9, 3.4, 5.4, -13.7, 3.55, 7.2, 'pR');
  for (let i = 0; i < 4; i++) box(-14.5, 0, 7.2 + i * 0.55, -13.7, 1.6 - i * 0.4, 7.75 + i * 0.55, 'pG');
  deco(-15.8, 0, 7.2, -14.8, 1.7, 11, 'slide', { ramp: true });
  tops.push([-15.3, 5.9, 1.8], [-14.3, 6.7, 1.8]);
  // crawl tunnel: two side walls and a roof (food fits through, Gavin doesn't)
  box(-23.4, 0, 5.2, -19.6, 1.0, 5.4, 'pG'); box(-23.4, 0, 6.8, -19.6, 1.0, 7.0, 'pG'); box(-23.4, 1.0, 5.2, -19.6, 1.2, 7.0, 'pG', { tunnel: true });
  // kiddie tables
  for (const [x, z] of [[-19.8, 17], [-16.4, 16.6]]) { box(x - 0.6, 0.55, z - 0.5, x + 0.6, 0.62, z + 0.5, 'pR'); box(x - 0.08, 0, z - 0.08, x + 0.08, 0.55, z + 0.08, 'steelD'); tops.push([x - 0.2, z, 0.62]); }
  light(-18, 4.2, 11, 0xffe4b8, 24, 14, 0);

  // ---------------------------------------------------------------- back hall
  box(-11.85, 0, -3.4, -11.2, 1.0, -2.4, 'steel');      // water fountain
  box(-9.2, 0, 2.4, -8.6, 0.55, 3.0, 'yellow'); tops.push([-8.9, 2.7, 0.55]);   // mop bucket

  // ---------------------------------------------------------------- outside: lot, patio, drive-thru
  const car = (x, z, m, ry) => {
    if (ry) { box(x - 2.2, 0.25, z - 0.95, x + 2.2, 1.05, z + 0.95, m); box(x - 1.1, 1.05, z - 0.85, x + 0.9, 1.75, z + 0.85, m, { cabin: true }); }
    else { box(x - 0.95, 0.25, z - 2.2, x + 0.95, 1.05, z + 2.2, m); box(x - 0.85, 1.05, z - 1.1, x + 0.85, 1.75, z + 0.9, m, { cabin: true }); }
  };
  car(-16.4, 27.5, 'carR'); car(-9.9, 27.5, 'carB'); car(3.1, 27.5, 'carW'); car(16.1, 27.5, 'carY');
  for (let x = -18; x <= 22; x += 3.25) deco(x - 0.06, 0.01, 24.6, x + 0.06, 0.02, 30.4, 'paint');
  for (const x of [-13.1, 6.4, 9.6]) box(x - 0.9, 0, 30.4, x + 0.9, 0.18, 30.7, 'concrete');
  // patio: picnic tables
  for (const x of [8, 13, 18]) {
    box(x - 1, 0.8, 19.3, x + 1, 0.88, 20.5, 'wood'); box(x - 0.1, 0, 19.8, x + 0.1, 0.8, 20.0, 'steelD');
    box(x - 1, 0, 18.75, x + 1, 0.45, 19.05, 'wood'); box(x - 1, 0, 20.75, x + 1, 0.45, 21.05, 'wood');
    tops.push([x - 0.4, 19.9, 0.88], [x + 0.45, 19.75, 0.88]);
  }
  for (const [x0, x1] of [[-23.5, -7.5], [-0.5, 6]]) box(x0, 0, 18.25, x1, 0.6, 19.1, 'planter');
  // the pole sign and the drive-thru menu + speaker
  box(27.7, 0, 25.7, 28.3, 6.5, 26.3, 'steelD'); deco(26, 6.5, 25.9, 30, 8.6, 26.1, 'black');
  signs.push({ kind: 'logoBig', x: 28, y: 7.55, z: 26.12, w: 3.9, h: 1.9, ry: 0 }, { kind: 'logoBig', x: 28, y: 7.55, z: 25.88, w: 3.9, h: 1.9, ry: Math.PI });
  box(29.8, 0, 3, 30.4, 2.6, 6.5, 'black'); signs.push({ kind: 'dtmenu', x: 29.78, y: 1.7, z: 4.75, w: 3.3, h: 1.6, ry: -Math.PI / 2 });
  box(27.6, 0, 8.5, 28.0, 1.3, 8.9, 'steelD'); deco(27.5, 1.3, 8.4, 28.1, 1.8, 9.0, 'speaker');
  for (const [x, z] of [[-20, 31], [0, 31], [20, 31], [30.4, -6], [30.4, 12]]) { box(x - 0.15, 0, z - 0.15, x + 0.15, 6, z + 0.15, 'steelD'); deco(x - 0.6, 6, z - 0.3, x + 0.6, 6.2, z + 0.3, 'lampOut'); }
  light(4, 6, 25, 0xffe0b0, 30, 22, 1);

  // ---------------------------------------------------------------- food decor
  // Food on tables, counters and shelves, plus stacks on the floor (so bots and slow food have somewhere to blend in).
  const R = rng(1337), used = [];
  const free = (x, z, y, r) => used.every((u) => Math.abs(u[2] - y) > 0.3 || (u[0] - x) ** 2 + (u[1] - z) ** 2 > (u[3] + r) ** 2);
  const place = (k, x, z, y) => { const f = FOODS[k]; if (!free(x, z, y, f.r)) return false; used.push([x, z, y, f.r]); prop(k, x, y, z, R.range(0, Math.PI * 2)); return true; };
  // themed picks per place
  const pick = (list) => list[R.int(0, list.length - 1)];
  const ALL = FOODS.map((_, i) => i), COLD = [7, 11, 2, 1, 4, 5], SAUCE = [8, 9, 2];
  for (const [x, z, y] of tops) {
    const r = roomAt(x, z), id = r ? r.id : '';
    const list = id === 'freezer' ? COLD : (x > 17 && x < 21 && z > 0.8 && z < 2) ? SAUCE : ALL;
    place(pick(list), x, z, y);
  }
  // floor clusters: [x, z, count, spread]
  const clusters = [
    [-6.2, 6.6, 3, 0.9], [3.6, 6.8, 3, 1.0], [9.4, 12.8, 3, 1.0], [15.6, 4.2, 2, 0.8], [-9.8, 12.5, 3, 1.0], [-3.2, 13.6, 2, 0.8], [20.2, 1.2, 2, 0.7],
    [-2.5, -6.6, 3, 1.1], [6.4, -7.2, 3, 1.1], [-4.5, -14.4, 2, 0.8], [21.6, -7.9, 2, 0.35], [10.6, -13.6, 3, 1.0],
    [19.6, -15.6, 3, 1.0], [22.0, -11.5, 2, 0.5],
    [-16, -16.4, 2, 0.6], [-21.8, -10.8, 2, 0.8],
    [-17.4, -4.2, 2, 0.6], [-17.4, -0.2, 2, 0.6],
    [-21.0, 11.4, 2, 0.8], [-13.2, 16.6, 3, 0.8], [-19.5, 12.4, 4, 1.4], [-21.2, 14.4, 2, 0.8], [-16, 15.8, 2, 0.8],
    [-8.8, -7.6, 2, 0.3], [-11.3, -16.4, 2, 0.3],
    [-1, 20.2, 2, 0.8], [11, 23.2, 3, 1.1], [-19, 23.5, 2, 1.0], [26.5, 14, 2, 0.8], [27, -12, 2, 0.8], [-3.5, 25.4, 2, 1.0],
  ];
  const o = {};
  for (const [cx, cz, n, s] of clusters) {
    let made = 0;
    for (let tries = 0; tries < 40 && made < n; tries++) {
      const k = pick(roomAt(cx, cz)?.id === 'freezer' ? COLD : ALL), x = cx + R.range(-s, s), z = cz + R.range(-s, s), f = FOODS[k];
      if (hitsAny(boxes, x, 0.05, z, f.r + 0.15, 1.2, o)) continue;
      if (place(k, x, z, 0)) made++;
    }
  }

  const spawns = [];       // food start points: the dining room, the lot and the hall
  for (const [x, z] of [[-1, 2], [4, 2.2], [8, 6.8], [14.5, 6.8], [-6.5, 11.5], [2, 12.5], [9, 11.6], [15, 12.4], [-10, 9], [-10, -4], [19.5, 6.8], [4, 20.5]]) spawns.push({ x, z });

  const map = {
    boxes, vis, props, lights, signs, floors, balls, spawns, gate, pit,
    gavin: { x: -18, z: -12, ry: Math.PI / 2 },       // in the office, facing its door
    officeOut: { x: -10, z: -12.7 },
  };
  indexBoxes(map);
  return map;
}

// ---------------------------------------------------------------- queries
const CELL = 4;
function indexBoxes(map) {
  const g = new Map();
  map.boxes.forEach((b, i) => {
    b.i = i;
    for (let cx = Math.floor(b.x0 / CELL); cx <= Math.floor(b.x1 / CELL); cx++) for (let cz = Math.floor(b.z0 / CELL); cz <= Math.floor(b.z1 / CELL); cz++) {
      const k = cx * 1000 + cz; let l = g.get(k); if (!l) g.set(k, (l = [])); l.push(b);
    }
  });
  map.grid = g;
}
const seen = new Set();
/** Every box whose cell overlaps the rectangle (each once). */
export function boxesNear(map, x0, z0, x1, z1, out = []) {
  out.length = 0; seen.clear();
  for (let cx = Math.floor(x0 / CELL); cx <= Math.floor(x1 / CELL); cx++) for (let cz = Math.floor(z0 / CELL); cz <= Math.floor(z1 / CELL); cz++) {
    const l = map.grid.get(cx * 1000 + cz); if (!l) continue;
    for (const b of l) if (!seen.has(b.i)) { seen.add(b.i); out.push(b); }
  }
  return out;
}

function hitsAny(boxes, x, y, z, r, h) {
  for (const b of boxes) if (b.y0 < y + h && b.y1 > y && x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1) return true;
  return false;
}

const near = [];
/**
 * Is the point inside something solid (a wall, furniture, a prop)? skipGate: the office door counts as open.
 * Used for scissors and the camera.
 */
export function solidAt(map, x, y, z, gateOpen = true, pad = 0) {
  boxesNear(map, x - pad, z - pad, x + pad, z + pad, near);
  for (const b of near) {
    if (b.gate && gateOpen) continue;
    if (x >= b.x0 - pad && x <= b.x1 + pad && z >= b.z0 - pad && z <= b.z1 + pad && y >= b.y0 - pad && y <= b.y1 + pad) return b;
  }
  return null;
}

/** Distance along the segment a->b to the first box it enters (Infinity = clear). Props can be skipped. */
export function rayHit(map, ax, ay, az, bx, by, bz, { props = true, gateOpen = true, minH = 0 } = {}) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, len = Math.hypot(dx, dy, dz) || 1e-6;
  boxesNear(map, Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz), near);
  let best = Infinity;
  for (const b of near) {
    if ((!props && b.prop !== undefined) || (b.gate && gateOpen) || b.y1 - b.y0 < minH) continue;
    let t0 = 0, t1 = 1, ok = true;
    for (const [o, d, lo, hi] of [[ax, dx, b.x0, b.x1], [ay, dy, b.y0, b.y1], [az, dz, b.z0, b.z1]]) {
      if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) { ok = false; break; } continue; }
      let ta = (lo - o) / d, tb = (hi - o) / d; if (ta > tb) { const s = ta; ta = tb; tb = s; }
      if (ta > t0) t0 = ta; if (tb < t1) t1 = tb; if (t0 > t1) { ok = false; break; }
    }
    if (ok && t0 * len < best) best = t0 * len;
  }
  return best;
}
