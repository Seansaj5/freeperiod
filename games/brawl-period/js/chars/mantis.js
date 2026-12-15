// JADE MANTIS: a duelist in a jade and ivory insect exo-suit. Original design: a wedge-shaped helm with two huge coral
// eyes and swept antennae, folded wing plates on the back, and long scythe blades that unfold from both forearms.
// Pose keys: k1 = how far the blades are unfolded (0 folded along the forearm, 1 straight out), k2 = wings open.
import { mat } from '../raster.js';
import { hexToU32 } from '../util.js';
import { add, lerpP, frames, hand, rot, norm, sub, perp } from './common.js';

const PALS = [
  { name: 'Jade', plate: '#e6eddc', jade: '#22a879', under: '#15363c', blade: '#c9fbe6', eye: '#ff6f61', wing: '#6fd6ae', trim: '#0f6f66' },
  { name: 'Nightbloom', plate: '#4b4379', jade: '#7c4fe0', under: '#15111f', blade: '#e6d8ff', eye: '#5dffcf', wing: '#b48cff', trim: '#31286b' },
  { name: 'Reef', plate: '#ffe6d6', jade: '#f0806e', under: '#3a2140', blade: '#fff4ec', eye: '#33cfe8', wing: '#ffb9a3', trim: '#a8475a' },
  { name: 'Frost', plate: '#dcebfa', jade: '#4a93e6', under: '#15243f', blade: '#eaf8ff', eye: '#ffc04d', wing: '#9fd0ff', trim: '#28559c' },
];
const cache = new Map();
function mats(pi) {
  let M = cache.get(pi);
  if (M) return M;
  const p = PALS[pi % PALS.length];
  M = {
    plate: mat(p.plate, { spec: '#ffffff', lift: 0.5 }), plateB: mat(p.plate, { bias: -0.55 }),
    jade: mat(p.jade, { spec: '#ffffff', lift: 0.42 }), jadeB: mat(p.jade, { bias: -0.5 }),
    under: mat(p.under), underB: mat(p.under, { bias: -0.4 }),
    blade: mat(p.blade, { spec: '#ffffff', lift: 0.6, dither: 0.2 }), bladeB: mat(p.blade, { bias: -0.6 }),
    wing: mat(p.wing, { lift: 0.5, dither: 0.8 }), wingB: mat(p.wing, { bias: -0.7 }),
    eye: mat(p.eye, { spec: '#ffffff', lift: 0.5, dither: 0.2 }),
    trim: hexToU32(p.trim), jadeC: hexToU32(p.jade), eyeHi: hexToU32('#ffffff'), seam: hexToU32(p.under), pal: p,
  };
  cache.set(pi, M);
  return M;
}

const D = { thigh: 14, shin: 14.5, torso: 16, neck: 3, headR: 6, upper: 11, fore: 11, footLen: 6.8, footR: 2.4, hipW: 1.8, shW: 2.2, shDrop: 3 };
const LB = 21; // blade length

// the mantis guard: forearms up, blades folded, weight low
const BASE = { t: 0.24, h: -0.2, sF: 0.95, eF: 1.75, sB: 0.6, eB: 1.9, hF: 0.6, kF: -0.95, hB: -0.35, kB: -0.6, fF: 0.05, fB: 0.15, x: 1, k1: 0.12, k2: 0 };
const P = (o) => ({ ...BASE, ...o });

const anims = {
  idle: (t) => P({ t: 0.24 + Math.sin(t * 0.07) * 0.035, h: -0.2 + Math.sin(t * 0.035) * 0.08, sF: 0.95 + Math.sin(t * 0.07 + 1) * 0.07, sB: 0.6 + Math.sin(t * 0.07 + 2) * 0.07, y: Math.sin(t * 0.14) * 0.7, k1: 0.12 + Math.max(0, Math.sin(t * 0.035)) * 0.06 }),
  walk: (ph) => { const s = Math.sin(ph), c = Math.cos(ph); return P({ hF: s * 0.5 + 0.15, kF: -0.4 - Math.max(0, -c) * 0.8, hB: -s * 0.5 + 0.1, kB: -0.4 - Math.max(0, c) * 0.8, y: -Math.abs(c) * 1.1, x: 0 }); },
  run: (ph) => { const s = Math.sin(ph), c = Math.cos(ph); return P({ t: 0.78, h: -0.62, hF: 0.35 + s * 0.9, kF: -0.5 - Math.max(0, -c) * 1.3, hB: 0.35 - s * 0.9, kB: -0.5 - Math.max(0, c) * 1.3, sF: -0.5 + s * 0.1, eF: 0.9, sB: -0.8 - s * 0.1, eB: 0.9, k1: 0.0, k2: 0.25, y: 2.5 - Math.abs(s) * 2.2, fF: 0.4, fB: 0.4, x: 0 }); },
  dash: () => P({ t: 0.7, h: -0.5, hF: 1.05, kF: -1.2, hB: -0.6, kB: -0.5, sF: -0.4, eF: 0.9, sB: -0.7, eB: 0.8, k2: 0.5, x: 0 }),
  skid: () => P({ t: -0.2, hF: 0.95, kF: -0.35, hB: -0.15, kB: -1.0, sF: 1.3, eF: 1.0, sB: 1.0, eB: 1.1, k1: 0.5 }),
  crouch: () => P({ t: 0.62, h: -0.45, sF: 1.0, eF: 1.7, sB: 0.75, eB: 1.8, hF: 1.5, kF: -2.35, hB: 0.55, kB: -2.0, fF: 0.1, fB: 0.3 }),
  squat: () => P({ t: 0.5, h: -0.3, hF: 1.15, kF: -1.95, hB: 0.35, kB: -1.6, sF: 0.3, eF: 1.5, sB: 0.0, eB: 1.4 }),
  rise: () => P({ t: 0.1, h: -0.2, sF: 1.4, eF: 1.4, sB: -0.5, eB: 1.2, hF: 0.95, kF: -1.6, hB: -0.1, kB: -1.0, fF: 0.8, fB: 0.9, k2: 0.6 }),
  fall: () => P({ t: 0.15, h: 0.0, sF: 1.5, eF: 1.1, sB: -0.8, eB: 1.0, hF: 0.5, kF: -0.8, hB: -0.3, kB: -0.9, fF: 1, fB: 1.1, k2: 0.9 }),
  djump: [[0, { t: 0.3, sF: 0.4, eF: 1.8, sB: 0.2, eB: 1.8, hF: 1.5, kF: -2.3, hB: 1.2, kB: -2.2, k2: 0.2 }], [5, { t: -0.1, sF: 1.9, eF: 0.6, sB: -1.5, eB: 0.6, hF: 0.2, kF: -0.3, hB: -0.2, kB: -0.3, fF: 1.2, fB: 1.2, k2: 1.3 }, 'out'], [14, { t: 0.05, sF: 1.6, eF: 1.0, sB: -1.0, eB: 0.9, hF: 0.7, kF: -1.2, hB: -0.1, kB: -0.8, fF: 1, fB: 1, k2: 0.7 }], [24, { t: 0.15, h: 0, sF: 1.5, eF: 1.1, sB: -0.8, eB: 1.0, hF: 0.5, kF: -0.8, hB: -0.3, kB: -0.9, fF: 1, fB: 1.1, k2: 0.9 }]],
  shield: () => P({ t: 0.2, h: -0.15, sF: 1.5, eF: 2.0, sB: 1.2, eB: 2.1, hF: 0.75, kF: -1.15, hB: -0.42, kB: -0.6, k1: 0.0, k2: 0.5 }),
  ledge: (t) => P({ t: 0.1, h: -0.4, sF: 3.05, eF: 0.15, gF: 1, sB: 2.95, eB: 0.2, gB: 1, hF: 0.35 + Math.sin(t * 0.06) * 0.1, kF: -0.7, hB: -0.1, kB: -0.4, fF: 1, fB: 1.1, k1: 0, x: 0 }),
  taunt: [[0, P({})], [10, { t: 0.0, h: -0.1, sF: 2.0, eF: 1.2, sB: 1.7, eB: 1.2, k1: 1, k2: 0.6 }, 'out'], [18, { t: 0.1, sF: 1.6, eF: 1.0, sB: 2.1, eB: 1.2, k1: 1, k2: 1 }], [26, { t: 0.1, sF: 2.1, eF: 1.1, sB: 1.6, eB: 1.0, k1: 1, k2: 0.6 }], [34, { t: 0.1, sF: 1.6, eF: 1.0, sB: 2.1, eB: 1.2, k1: 1, k2: 1 }], [48, { t: 0.45, h: -0.1, sF: -0.4, eF: 1.0, sB: -0.7, eB: 0.8, k1: 0.0, hF: 0.7, kF: -1.0 }, 'out'], [64, P({})]],
  victory: (t) => P({ t: 0.0, h: -0.15 + Math.sin(t * 0.04) * 0.05, sF: 2.5, eF: 0.5, sB: 0.5, eB: 1.7, hF: 0.3, kF: -0.35, hB: -0.3, kB: -0.25, k1: 1, k2: 0.7 + Math.sin(t * 0.09) * 0.2, x: 0 }),
};

const leaf = (G, F, x, y, n = 5) => G.fx('leaf', F.x + F.facing * x, F.y + y, { n, dir: F.facing, pal: F.pal });
const arc = (G, F, x, y, r, a0, a1, o = {}) => G.fx('arc', F.x + F.facing * x, F.y + y, { r, a0: F.facing > 0 ? a0 : Math.PI - a0, a1: F.facing > 0 ? a1 : Math.PI - a1, c: PALS[F.pal % 4].wing, ...o });
const CUT = 'slice';

const moves = {
  jab1: {
    name: 'Snip', frames: 16, chain: { next: 'jab2', from: 5, to: 15 }, iasa: 13, lunge: [2, 2],
    hit: [{ f: [4, 5], x: 24, y: -38, r: 10, dmg: 3, ang: 18, bkb: 16, kbg: 22, fkb: 22, stun: 4, sfx: CUT }, { f: [4, 5], x: 9, y: -36, r: 8, dmg: 3, ang: 18, bkb: 16, kbg: 22, fkb: 22, stun: 4, sfx: CUT }],
    anim: [[0, {}], [2, { t: 0.1, sF: 1.9, eF: 1.7, k1: 0.5 }], [4, { t: 0.36, sF: 1.35, eF: 0.15, k1: 1, sB: 0.3, hF: 0.75, kF: -0.95, hB: -0.55 }, 'snap'], [8, { t: 0.36, sF: 1.0, eF: 0.1, k1: 1, sB: 0.3, hF: 0.75, kF: -0.95, hB: -0.55 }], [16, {}]],
    trail: { j: 'blF', f: [2, 6] }, sfx: [[2, 'whoosh_s', { pitch: 1.2 }]],
  },
  jab2: {
    name: 'Snip Snap', frames: 17, chain: { next: 'jab3', from: 5, to: 16 }, iasa: 14, lunge: [2, 2.4],
    hit: [{ f: [4, 5], x: 25, y: -38, r: 10.5, dmg: 3, ang: 18, bkb: 17, kbg: 22, fkb: 24, stun: 4, sfx: CUT }, { f: [4, 5], x: 9, y: -36, r: 8, dmg: 3, ang: 18, bkb: 17, kbg: 22, fkb: 24, stun: 4, sfx: CUT }],
    anim: [[0, { t: 0.36, sF: 1.0, eF: 0.1, k1: 0.9 }], [2, { t: 0.2, sB: 0.4, eB: 1.2, sF: 0.6, eF: 1.4, k1: 1 }], [4, { t: 0.45, sB: 1.85, eB: 0.1, sF: 0.2, eF: 1.8, k1: 1, hF: 0.8, kF: -1.0, hB: -0.6 }, 'snap'], [8, { t: 0.42, sB: 2.1, eB: 0.1, sF: 0.2, eF: 1.8, k1: 1, hF: 0.8, kF: -1.0, hB: -0.6 }], [17, {}]],
    trail: { j: 'blB', f: [2, 6] }, sfx: [[2, 'whoosh_s', { pitch: 1.3 }]],
  },
  jab3: {
    name: 'Cross Cut', frames: 31, lunge: [4, 3],
    hit: [{ f: [6, 8], x: 25, y: -36, r: 13, dmg: 5.5, ang: 42, bkb: 46, kbg: 84, sfx: CUT }],
    anim: [[0, { t: 0.4, sB: 2.1, eB: 0.1, k1: 1 }], [5, { t: -0.05, sF: 2.8, eF: 0.8, sB: 2.5, eB: 0.8, k1: 1, k2: 0.6, hF: 0.6, kF: -1.0 }, 'out'], [7, { t: 0.55, sF: 0.75, eF: 0.1, sB: 1.1, eB: 0.1, k1: 1, k2: 0.2, hF: 0.95, kF: -1.1, hB: -0.75, kB: -0.2 }, 'snap'], [15, { t: 0.5, sF: 0.6, eF: 0.15, sB: 0.95, eB: 0.15, k1: 1, hF: 0.95, kF: -1.1, hB: -0.75, kB: -0.2 }], [31, {}]],
    on: (F, f, G) => { if (f === 6) { arc(G, F, 16, -36, 24, -0.9, 0.9); } },
    trail: { j: 'blF', f: [4, 8] }, sfx: [[5, 'whoosh_m', { pitch: 1.2 }]],
  },
  ftilt: {
    name: 'Reap', frames: 28, iasa: 24, lunge: [3, 3.2],
    hit: [{ f: [7, 10], x: 31, y: -33, r: 11, dmg: 9, ang: 36, bkb: 27, kbg: 86, sfx: CUT }, { f: [7, 10], x: 14, y: -33, r: 9, dmg: 7.5, ang: 38, bkb: 26, kbg: 82, sfx: CUT }],
    anim: [[0, {}], [5, { t: -0.1, h: -0.05, sF: -0.5, eF: 1.0, k1: 0.8, sB: 1.0, eB: 1.6, hF: 0.5, kF: -0.9 }], [8, { t: 0.5, sF: 1.2, eF: 0.05, k1: 1, sB: -0.4, eB: 1.2, hF: 0.9, kF: -1.0, hB: -0.7, kB: -0.2 }, 'snap'], [13, { t: 0.5, sF: 1.7, eF: 0.1, k1: 1, sB: -0.5, eB: 1.2, hF: 0.9, kF: -1.0, hB: -0.7, kB: -0.2 }, 'out'], [28, {}]],
    trail: { j: 'blF', f: [5, 12] }, sfx: [[5, 'whoosh_m', { pitch: 1.15 }]],
  },
  utilt: {
    name: 'Crescent', frames: 29, iasa: 25, lunge: [2, 2.2],
    hit: [{ f: [5, 7], x: 20, y: -46, r: 13, dmg: 6.5, ang: 88, bkb: 34, kbg: 72, sfx: CUT }, { f: [8, 11], x: 0, y: -70, r: 13, dmg: 6.5, ang: 92, bkb: 34, kbg: 72, sfx: CUT }],
    anim: [[0, {}], [3, { t: 0.45, sF: 0.6, eF: 0.4, k1: 0.9 }], [6, { t: 0.1, h: -0.3, sF: 2.0, eF: 0.1, k1: 1, hF: 0.5, kF: -0.6 }, 'snap'], [11, { t: -0.2, h: -0.4, sF: 3.7, eF: 0.15, k1: 1, hF: 0.4, kF: -0.5 }, 'lin'], [16, { t: -0.2, sF: 3.9, eF: 0.3, k1: 1 }], [29, {}]],
    trail: { j: 'blF', f: [4, 12] }, sfx: [[4, 'whoosh_m', { pitch: 1.1 }]],
  },
  dtilt: {
    name: 'Ankle Cut', frames: 21, ground: 'all', iasa: 18, lunge: [2, 2.4],
    hit: [{ f: [5, 7], x: 28, y: -6, r: 10, dmg: 5.5, ang: 80, bkb: 28, kbg: 42, sfx: CUT }, { f: [5, 7], x: 12, y: -8, r: 8, dmg: 5.5, ang: 80, bkb: 28, kbg: 42, sfx: CUT }],
    anim: [[0, anims.crouch()], [3, { ...anims.crouch(), sF: 1.6, eF: 1.2, k1: 0.8 }], [5, { ...anims.crouch(), t: 0.85, sF: 0.75, eF: 0.1, k1: 1 }, 'snap'], [10, { ...anims.crouch(), t: 0.85, sF: 0.45, eF: 0.1, k1: 1 }], [21, anims.crouch()]],
    trail: { j: 'blF', f: [3, 8] }, sfx: [[3, 'whoosh_s']],
  },
  dashattack: {
    name: 'Lunge Cut', frames: 35, fric: 0.32,
    hit: [{ f: [6, 11], x: 24, y: -26, r: 13, dmg: 9, ang: 64, bkb: 46, kbg: 58, sfx: CUT }, { f: [12, 17], x: 20, y: -24, r: 11, dmg: 6.5, ang: 72, bkb: 42, kbg: 48, sfx: CUT }],
    start: (F) => { F.vx = F.facing * 7; },
    anim: [[0, anims.dash()], [4, { ...anims.dash(), sF: -0.9, eF: 0.6, sB: -1.1, eB: 0.6, k1: 0.7 }], [7, { t: 0.85, h: -0.6, sF: 0.85, eF: 0.05, sB: 0.65, eB: 0.1, k1: 1, k2: 0.8, hF: 1.2, kF: -1.3, hB: -0.9, kB: -0.1 }, 'snap'], [19, { t: 0.8, h: -0.5, sF: 1.1, eF: 0.1, sB: 0.9, eB: 0.1, k1: 1, k2: 0.5, hF: 1.2, kF: -1.3, hB: -0.9, kB: -0.1 }], [35, {}]],
    trail: { j: 'blF', f: [5, 14] }, sfx: [[4, 'whoosh_m'], [5, 'dash']],
  },
  fsmash: {
    name: 'Guillotine', frames: 46, charge: 9, kind: 'smash', lunge: [10, 3.6],
    hit: [{ f: [14, 17], x: 32, y: -30, r: 13, dmg: 15, ang: 38, bkb: 36, kbg: 79, sfx: 'hit_l' }, { f: [14, 17], x: 14, y: -34, r: 11, dmg: 14, ang: 40, bkb: 34, kbg: 78, sfx: 'hit_l' }],
    anim: [[0, {}], [9, { t: -0.35, h: 0.05, sF: 3.1, eF: 0.7, sB: 2.8, eB: 0.8, k1: 1, k2: 0.8, hF: 0.6, kF: -1.1, hB: -0.6, kB: -0.4 }, 'out'], [12, { t: -0.3, sF: 3.2, eF: 0.6, sB: 2.9, eB: 0.7, k1: 1, k2: 1, hF: 0.6, kF: -1.1, hB: -0.6, kB: -0.4 }], [15, { t: 0.7, h: -0.35, sF: 0.95, eF: 0.0, sB: 0.75, eB: 0.05, k1: 1, k2: 0.2, hF: 1.1, kF: -1.3, hB: -0.85, kB: -0.1 }, 'snap'], [26, { t: 0.7, h: -0.35, sF: 0.75, eF: 0.05, sB: 0.55, eB: 0.1, k1: 1, hF: 1.1, kF: -1.3, hB: -0.85, kB: -0.1 }], [46, {}]],
    on: (F, f, G) => { if (f === 14) { arc(G, F, 12, -34, 34, -1.5, 0.75, { w: 13, life: 13 }); G.shake(2); } },
    trail: { j: 'blF', f: [12, 17] }, sfx: [[12, 'whoosh_l', { pitch: 1.1 }]],
  },
  usmash: {
    name: 'Twin Moons', frames: 47, charge: 7, kind: 'smash', lunge: [7, 2],
    hit: [{ f: [12, 17], x: 2, y: -73, r: 15.5, dmg: 14, ang: 90, bkb: 36, kbg: 83, sfx: 'hit_l' }, { f: [11, 14], x: 18, y: -40, r: 11, dmg: 10, ang: 92, bkb: 48, kbg: 60, sfx: CUT }],
    anim: [[0, {}], [7, { ...anims.crouch(), sF: 0.0, eF: 0.6, sB: -0.3, eB: 0.6, k1: 0.8 }, 'out'], [10, { ...anims.crouch(), sF: 0.2, eF: 0.4, k1: 1 }], [13, { t: 0.0, h: -0.5, sF: 2.7, eF: 0.1, sB: 3.5, eB: -0.1, k1: 1, k2: 1.1, hF: 0.25, kF: -0.2, hB: -0.25, kB: -0.1 }, 'snap'], [22, { t: 0.0, h: -0.45, sF: 2.2, eF: 0.2, sB: 4.0, eB: -0.1, k1: 1, k2: 1, hF: 0.3, kF: -0.3, hB: -0.3, kB: -0.2 }], [47, {}]],
    on: (F, f, G) => { if (f === 12) { arc(G, F, 2, -58, 34, 0.2, -3.3, { w: 12, life: 13 }); leaf(G, F, 0, -80, 8); } },
    trail: { j: 'blF', f: [10, 16] }, sfx: [[10, 'whoosh_l', { pitch: 1.2 }]],
  },
  dsmash: {
    name: 'Threshing Wheel', frames: 45, charge: 6, kind: 'smash', ground: 'all',
    hit: [{ f: [11, 13], x: 27, y: -9, r: 12, dmg: 13, ang: 30, bkb: 33, kbg: 82, sfx: 'hit_l' }, { f: [13, 16], x: -27, y: -9, r: 12, dmg: 13, ang: 30, bkb: 33, kbg: 82, back: true, sfx: 'hit_l' }],
    anim: [[0, {}], [6, { ...anims.crouch(), sF: -0.6, eF: 0.5, sB: -0.9, eB: 0.5, k1: 0.9 }, 'out'], [11, { ...anims.crouch(), t: 0.5, sF: 1.1, eF: 0.0, sB: -1.9, eB: 0.0, k1: 1, k2: 0.7 }, 'snap'], [15, { ...anims.crouch(), t: 0.3, sF: 1.5, eF: 0.0, sB: -1.5, eB: 0.0, k1: 1, k2: 0.9 }], [24, { ...anims.crouch(), t: 0.3, sF: 1.4, eF: 0.1, sB: -1.4, eB: 0.1, k1: 1 }], [45, {}]],
    on: (F, f, G) => { if (f === 11) G.fx('arc', F.x, F.y - 10, { r: 38, a0: 0.1, a1: 6.1, flat: 0.28, w: 10, life: 13, c: PALS[F.pal % 4].wing }); },
    trail: { j: 'blF', f: [9, 14] }, sfx: [[9, 'whoosh_l', { pitch: 1.2 }]],
  },
  nair: {
    name: 'Spin Leaf', kind: 'air', frames: 34, land: 7, ac0: 3, ac1: 26,
    hit: [{ f: [5, 9], x: 0, y: -32, r: 18, dmg: 8, ang: 50, bkb: 28, kbg: 72, away: true, sfx: CUT }, { f: [10, 20], x: 0, y: -32, r: 16, dmg: 5, ang: 62, bkb: 23, kbg: 55, away: true, sfx: CUT }],
    anim: [[0, anims.rise()], [4, { t: 0.1, sF: 1.6, eF: 0.1, sB: -1.6, eB: 0.1, k1: 1, k2: 0.6, hF: 0.9, kF: -1.8, hB: 0.5, kB: -1.8, r: 0 }, 'snap'], [20, { t: 0.1, sF: 1.6, eF: 0.1, sB: -1.6, eB: 0.1, k1: 1, k2: 0.6, hF: 0.9, kF: -1.8, hB: 0.5, kB: -1.8, r: 6.283 }, 'lin'], [34, { ...anims.fall(), r: 6.283 }]],
    trail: { j: 'blF', f: [4, 18] }, sfx: [[4, 'whoosh_m', { pitch: 1.2 }]],
  },
  fair: {
    name: 'Sickle', kind: 'air', frames: 37, land: 9, ac0: 4, ac1: 30,
    hit: [{ f: [9, 13], x: 25, y: -32, r: 13, dmg: 11.5, ang: 42, bkb: 32, kbg: 88, sfx: CUT }, { f: [11, 13], x: 20, y: -12, r: 9, dmg: 13, ang: -58, bkb: 22, kbg: 78, sfx: 'hit_l' }],
    anim: [[0, anims.rise()], [7, { t: -0.2, sF: 3.2, eF: 0.5, sB: 0.6, eB: 1.6, k1: 1, k2: 1, hF: 0.9, kF: -1.6, hB: 0.1, kB: -1.2 }, 'out'], [11, { t: 0.5, sF: 0.95, eF: 0.0, sB: -0.5, eB: 1.0, k1: 1, k2: 0.5, hF: 0.4, kF: -1.2, hB: -0.3, kB: -1.0 }, 'snap'], [18, { t: 0.5, sF: 0.5, eF: 0.1, sB: -0.5, eB: 1.0, k1: 1, hF: 0.4, kF: -1.2, hB: -0.3, kB: -1.0 }], [37, anims.fall()]],
    trail: { j: 'blF', f: [7, 13] }, sfx: [[8, 'whoosh_m', { pitch: 1.1 }]],
  },
  bair: {
    name: 'Back Reap', kind: 'air', frames: 32, land: 8, ac0: 3, ac1: 25,
    hit: [{ f: [7, 11], x: -27, y: -32, r: 12.5, dmg: 12, ang: 40, bkb: 32, kbg: 89, back: true, sfx: CUT }],
    anim: [[0, anims.fall()], [5, { t: 0.4, sB: 1.2, eB: 1.0, sF: 0.6, eF: 1.8, k1: 0.9, hF: 0.9, kF: -1.6, hB: 0.2, kB: -1.4 }], [8, { t: 0.15, h: 0.3, sB: -1.7, eB: 0.0, sF: 0.8, eF: 1.7, k1: 1, k2: 0.3, hF: 0.7, kF: -1.4, hB: -0.6, kB: -0.8 }, 'snap'], [14, { t: 0.1, sB: -2.2, eB: 0.0, sF: 0.8, eF: 1.7, k1: 1, hF: 0.7, kF: -1.4, hB: -0.6, kB: -0.8 }], [32, anims.fall()]],
    trail: { j: 'blB', f: [5, 12] }, sfx: [[5, 'whoosh_m', { pitch: 1.1 }]],
  },
  uair: {
    name: 'Sky Cut', kind: 'air', frames: 30, land: 7, ac0: 3, ac1: 24,
    hit: [{ f: [6, 12], x: 3, y: -66, r: 14.5, dmg: 7.5, ang: 83, bkb: 30, kbg: 72, sfx: CUT }],
    anim: [[0, anims.rise()], [4, { t: 0.2, sF: 1.6, eF: 0.4, k1: 1, sB: 0.4, eB: 1.6 }], [7, { t: -0.05, h: -0.4, sF: 2.6, eF: 0.0, k1: 1, k2: 0.6, sB: 0.2, eB: 1.6 }, 'snap'], [12, { t: -0.15, h: -0.4, sF: 3.9, eF: 0.0, k1: 1, k2: 0.6, sB: 0.2, eB: 1.6 }, 'lin'], [30, anims.fall()]],
    trail: { j: 'blF', f: [5, 13] }, sfx: [[5, 'whoosh_m', { pitch: 1.2 }]],
  },
  dair: {
    name: 'Falling Thorn', kind: 'air', frames: 40, land: 13, ac0: 3, ac1: 33,
    hit: [{ f: [13, 16], x: 4, y: 2, r: 12, dmg: 13, ang: -80, bkb: 24, kbg: 84, sfx: 'hit_l' }, { f: [17, 22], x: 4, y: -2, r: 11, dmg: 8, ang: 66, bkb: 28, kbg: 64, sfx: CUT }],
    anim: [[0, anims.fall()], [10, { t: 0.1, sF: 2.9, eF: 0.4, sB: 2.7, eB: 0.5, k1: 1, k2: 1.2, hF: 1.3, kF: -2.2, hB: 1.0, kB: -2.2 }], [13, { t: 0.25, h: 0.1, sF: 0.1, eF: 0.0, sB: -0.15, eB: 0.0, k1: 1, k2: 0.3, hF: 0.9, kF: -2.2, hB: 0.3, kB: -2.0 }, 'snap'], [23, { t: 0.25, sF: 0.1, eF: 0.0, sB: -0.15, eB: 0.0, k1: 1, hF: 0.9, kF: -2.2, hB: 0.3, kB: -2.0 }], [40, anims.fall()]],
    trail: { j: 'blF', f: [11, 18] }, sfx: [[11, 'whoosh_l', { pitch: 1.3 }]],
  },
  grab: {
    name: 'Snare', frames: 32, kind: 'grab',
    hit: [{ f: [8, 9], x: 22, y: -36, r: 10, grab: true }],
    anim: [[0, {}], [5, { t: 0.1, sF: 0.8, eF: 2.2, sB: 0.6, eB: 2.2, k1: 0.4 }], [8, { t: 0.5, sF: 1.4, eF: 0.1, gF: 1, sB: 1.2, eB: 0.2, gB: 1, k1: 0.6, hF: 0.85, kF: -1.0, hB: -0.65, kB: -0.2 }, 'snap'], [15, { t: 0.5, sF: 1.3, eF: 0.6, gF: 1, sB: 1.1, eB: 0.7, gB: 1, k1: 0.4 }], [32, {}]],
    sfx: [[6, 'whoosh_s']],
  },
  dashgrab: {
    name: 'Running Snare', frames: 40, kind: 'grab', fric: 0.5,
    hit: [{ f: [9, 10], x: 26, y: -34, r: 11, grab: true }],
    anim: [[0, anims.dash()], [9, { t: 0.65, sF: 1.4, eF: 0.1, gF: 1, sB: 1.2, eB: 0.2, gB: 1, k1: 0.6, hF: 1.0, kF: -1.3, hB: -0.7, kB: -0.2 }, 'snap'], [20, { t: 0.55, sF: 1.3, eF: 0.5, gF: 1, k1: 0.4 }], [40, {}]],
    sfx: [[7, 'whoosh_s']],
  },
  pummel: {
    name: 'Pinch', frames: 15, anim: [[0, hold()], [4, { ...hold(), t: 0.45, eF: 0.9, eB: 1.0, k1: 0.8 }, 'snap'], [15, hold()]],
    on: (F, f, G) => { if (f === 4) G.pummel(F, F.data.victim, 1.5); }, end: (F) => backToGrab(F),
  },
  fthrow: {
    name: 'Fling', frames: 32, anim: [[0, hold()], [7, { t: -0.15, sF: 0.2, eF: 1.4, sB: 0.0, eB: 1.4 }], [10, { t: 0.5, sF: 1.5, eF: 0.0, sB: 1.3, eB: 0.1, k1: 1, gF: 1 }, 'snap'], [32, {}]],
    on: (F, f, G) => { const T = F.data.victim; if (!T) return; if (f < 10) T.x = F.x + F.facing * (18 - f); if (f === 10) { arc(G, F, 12, -34, 24, -0.8, 0.8); G.throwHit(F, T, { dmg: 8, ang: 40, bkb: 60, kbg: 56, sfx: 'throw' }); } },
  },
  bthrow: {
    name: 'Over the Shoulder', frames: 36, anim: [[0, hold()], [8, { t: -0.2, sF: 2.8, eF: 0.4, sB: 2.6, eB: 0.4 }], [14, { t: -0.5, h: 0.2, sF: 4.0, eF: 0.1, sB: 3.8, eB: 0.1, k1: 1 }, 'snap'], [36, {}]],
    on: (F, f, G) => { const T = F.data.victim; if (!T) return; if (f < 14) { const a = f / 14 * Math.PI; T.x = F.x + F.facing * Math.cos(a) * 22; T.y = F.y - 12 - Math.sin(a) * 24; } if (f === 14) G.throwHit(F, T, { dmg: 10, ang: 45, bkb: 62, kbg: 66, back: true, sfx: 'throw' }); },
  },
  uthrow: {
    name: 'Updraft', frames: 34, anim: [[0, hold()], [7, anims.crouch()], [11, { t: -0.1, h: -0.45, sF: 2.9, eF: 0.1, sB: 2.8, eB: 0.1, k1: 1, k2: 1.2 }, 'snap'], [34, {}]],
    on: (F, f, G) => { const T = F.data.victim; if (!T) return; if (f < 11) { T.x = F.x + F.facing * 10; T.y = F.y - f * 3; } if (f === 11) { leaf(G, F, 8, -60, 10); G.throwHit(F, T, { dmg: 7, ang: 90, bkb: 68, kbg: 60, sfx: 'throw' }); } },
  },
  dthrow: {
    name: 'Pin Down', frames: 33, anim: [[0, hold()], [6, { t: -0.1, sF: 2.6, eF: 0.5, sB: 2.4, eB: 0.5, k1: 0.8 }], [11, { t: 0.75, sF: 0.8, eF: 0.1, sB: 0.6, eB: 0.1, k1: 1, hF: 1.2, kF: -1.8, hB: 0.2, kB: -1.4 }, 'snap'], [33, {}]],
    on: (F, f, G) => { const T = F.data.victim; if (!T) return; if (f < 11) { T.x = F.x + F.facing * 14; T.y = F.y - (f < 6 ? f * 4 : 24 - (f - 6) * 5); } if (f === 11) { G.throwHit(F, T, { dmg: 6, ang: 80, bkb: 52, kbg: 34, sfx: CUT }); G.fx('dust', F.x + F.facing * 14, F.y, { n: 8 }); G.shake(3); } },
  },
  nspecial: {
    name: 'Petal Disc', frames: 32, drift: 0.8,
    anim: [[0, {}], [7, { t: -0.05, sF: -0.3, eF: 1.2, k1: 1, sB: 0.9, eB: 1.6 }, 'out'], [10, { t: 0.45, sF: 1.6, eF: 0.0, gF: 1, k1: 0.6, sB: -0.2, eB: 1.4, hF: 0.8, kF: -1.0, hB: -0.6, kB: -0.2 }, 'snap'], [18, { t: 0.4, sF: 1.6, eF: 0.1, gF: 1, k1: 0.3 }], [32, {}]],
    on: (F, f, G) => { if (f === 10) { G.spawnProj(F, 'disc', { x: F.x + F.facing * 24, y: F.y - 36, vx: F.facing * 10.4, vy: 0, r: 8, life: 96 }); G.sfx('whoosh_m', F, { pitch: 1.5 }); } },
  },
  sspecial: {
    name: 'Pounce', frames: 46, noGrav: true, offEdge: true, land: 12,
    hit: [{ f: [10, 24], x: 20, y: -26, r: 14, dmg: 8, ang: 68, bkb: 44, kbg: 50, sfx: CUT }],
    anim: [[0, {}], [7, { ...anims.crouch(), t: 0.8, sF: -0.5, eF: 0.8, sB: -0.8, eB: 0.8, k1: 0.8 }, 'out'], [11, { t: 0.7, h: -0.5, sF: 2.4, eF: 0.1, sB: 2.1, eB: 0.2, k1: 1, k2: 1.2, hF: 0.2, kF: -0.4, hB: -0.6, kB: -0.4, fF: 1, fB: 1 }, 'snap'], [19, { t: 0.9, h: -0.5, sF: 0.7, eF: 0.0, sB: 0.5, eB: 0.1, k1: 1, k2: 0.8, hF: 0.7, kF: -1.2, hB: -0.2, kB: -0.9, fF: 1, fB: 1 }, 'snap'], [46, anims.fall()]],
    start: (F) => { F.vx *= 0.3; F.vy = F.grounded ? 0 : Math.min(F.vy, 0.5); },
    on: (F, f, G) => {
      if (f < 9) { F.vx *= 0.8; if (!F.grounded) F.vy = Math.min(F.vy, 0.5); return; }
      if (f === 9) { F.grounded = false; F.plat = null; F.vx = F.facing * 7.6; F.vy = -5.4; G.sfx('djump', F, { pitch: 1.2 }); leaf(G, F, -10, -6, 6); }
      if (f === 14) arc(G, F, 12, -30, 28, -1.3, 1.0);
      if (f > 9) { F.vy = Math.min(F.vy + 0.52, 7); if (f > 22) F.vx *= 0.96; }
    },
    onHit: (F) => { F.vx *= 0.35; F.vy = Math.min(F.vy, -2.5); },
    trail: { j: 'blF', f: [10, 20] }, sfx: [[10, 'whoosh_l', { pitch: 1.3 }]],
  },
  uspecial: {
    name: 'Wing Rise', frames: 42, noGrav: true, helpless: true, ledgeGrab: true, offEdge: true,
    hit: [{ f: [8, 25], x: 2, y: -40, r: 16, dmg: 2, ang: 86, bkb: 48, kbg: 18, rehit: 5, sfx: CUT }, { f: [27, 30], x: 0, y: -52, r: 19, dmg: 5, ang: 78, bkb: 50, kbg: 74, sfx: 'hit_m' }],
    anim: [[0, anims.squat()], [7, { t: 0.1, h: -0.4, sF: 2.8, eF: 0.1, sB: -0.8, eB: 0.5, k1: 1, k2: 1.4, hF: 0.2, kF: -0.3, hB: -0.2, kB: -0.4, fF: 1.2, fB: 1.2, r: 0 }, 'snap'], [26, { t: 0.1, h: -0.4, sF: 2.8, eF: 0.1, sB: 2.2, eB: 0.5, k1: 1, k2: 1.4, hF: 0.4, kF: -0.8, hB: 0.0, kB: -0.7, fF: 1.2, fB: 1.2, r: 12.566 }, 'lin'], [30, { t: 0.0, sF: 1.8, eF: 0.0, sB: -1.8, eB: 0.0, k1: 1, k2: 1.5, hF: 0.5, kF: -0.9, hB: -0.3, kB: -0.8, r: 12.566 }, 'snap'], [42, { ...anims.fall(), r: 12.566 }]],
    start: (F) => { F.vy = 0; F.vx *= 0.4; },
    on: (F, f, G) => {
      if (f < 7) { F.vy = 0; F.vx *= 0.85; return; }
      if (f === 7) { F.grounded = false; F.plat = null; G.sfx('djump', F, { pitch: 0.8 }); leaf(G, F, 0, 0, 10); }
      if (f <= 26) { F.vy = -8.4; F.vx = Math.max(-3.4, Math.min(3.4, F.vx + F.in.x * 0.5)); if (f % 4 === 0) leaf(G, F, 0, -20, 2); if (f % 6 === 1) G.sfx('whoosh_s', F, { pitch: 1.3 }); }
      else { F.vy = Math.min(F.vy + 0.75, 2.5); F.vx *= 0.94; }
      if (f === 27) G.fx('arc', F.x, F.y - 50, { r: 32, a0: 0.1, a1: 6.1, flat: 0.5, w: 9, life: 12, c: PALS[F.pal % 4].wing });
    },
  },
  dspecial: {
    name: 'Ambush', frames: 42, drift: 0.4, counter: { f: [5, 26], move: 'ambush' },
    anim: [[0, {}], [4, { t: 0.05, h: -0.1, sF: 1.6, eF: 2.2, sB: 1.4, eB: 2.3, k1: 0.0, k2: 1.2, hF: 0.7, kF: -1.1, hB: -0.5, kB: -0.6 }, 'snap'], [26, { t: 0.05, h: -0.1, sF: 1.65, eF: 2.2, sB: 1.45, eB: 2.3, k1: 0.0, k2: 1.2, hF: 0.7, kF: -1.1, hB: -0.5, kB: -0.6 }], [42, {}]],
    on: (F, f, G) => { if (f === 5) { G.sfx('shield_on', F, { pitch: 1.4 }); G.fx('reflect', F.x, F.y - 34, {}); } if (!F.grounded) F.vy = Math.min(F.vy, 1.2); },
  },
  // the answer when Ambush is struck (never picked directly)
  ambush: {
    name: 'Ambush', frames: 34, intang: [[1, 10]],
    hit: [{ f: [5, 8], x: 18, y: -34, r: 20, dmg: 12, ang: 42, bkb: 50, kbg: 74, unblock: true, sfx: 'hit_l' }],
    anim: [[0, { t: -0.1, sF: 2.9, eF: 0.5, sB: -1.0, eB: 0.5, k1: 1, k2: 1.3 }], [4, { t: 0.0, sF: 3.0, eF: 0.4, sB: -1.2, eB: 0.4, k1: 1, k2: 1.3 }], [6, { t: 0.6, sF: 0.9, eF: 0.0, sB: 1.5, eB: 0.0, k1: 1, k2: 0.3, hF: 1.0, kF: -1.2, hB: -0.8, kB: -0.1 }, 'snap'], [16, { t: 0.55, sF: 0.7, eF: 0.1, sB: 1.7, eB: 0.0, k1: 1, hF: 1.0, kF: -1.2, hB: -0.8, kB: -0.1 }], [34, {}]],
    on: (F, f, G) => { if (f === 5) { arc(G, F, 8, -34, 38, -1.4, 1.2, { w: 14, life: 14 }); G.sfx('whoosh_l', F, { pitch: 1.4 }); } },
    trail: { j: 'blF', f: [3, 8] },
  },
  super: {
    name: 'Thousand Cuts', frames: 104, noGrav: true, offEdge: true, intang: [[1, 84]],
    anim: [[0, {}], [14, { ...anims.crouch(), t: 0.75, sF: -0.7, eF: 0.4, sB: -1.0, eB: 0.4, k1: 1, k2: 0.2 }, 'out'], [17, { t: 0.85, h: -0.6, sF: 1.5, eF: 0.0, sB: -1.2, eB: 0.0, k1: 1, k2: 1.4, hF: 1.2, kF: -1.1, hB: -1.0, kB: -0.1 }, 'snap'], [30, { t: 0.75, h: -0.5, sF: 1.6, eF: 0.0, sB: -1.3, eB: 0.0, k1: 1, k2: 0.8, hF: 1.2, kF: -1.1, hB: -1.0, kB: -0.1 }], [64, { t: 0.15, h: -0.1, sF: 1.1, eF: 0.6, sB: 0.6, eB: 1.2, k1: 1, k2: 0.4 }], [72, { t: 0.2, h: 0.1, sF: 0.7, eF: 1.9, sB: 0.6, eB: 1.9, k1: 0, k2: 0 }, 'snap'], [104, {}]],
    start: (F) => { F.vx = 0; F.vy = 0; F.data.vs = []; },
    on: (F, f, G) => {
      F.vx = 0; F.vy = 0;
      const M = G.stage.main, D0 = F.data, hold = () => D0.vs.map((s) => G.fighter(s)).filter((T) => T && T.state === 'captured');
      if (f < 16 && f % 3 === 0) leaf(G, F, 0, -10 - f * 3, 3);
      if (f === 16) {
        // one dash straight through everybody in the way
        const x0 = F.x; let x1 = F.x + F.facing * 185;
        if (x0 > M.x1 && x0 < M.x2) x1 = Math.max(M.x1 + 10, Math.min(M.x2 - 10, x1));
        for (const T of G.opponents(F)) {
          const d = (T.x - x0) * F.facing;
          if (d < -14 || d > Math.abs(x1 - x0) + 22 || Math.abs(T.y - F.y) > 46 || T.intangible || T.shielding || T.state === 'captured') continue;
          G.capture(F, T, { dmg: 2, sfx: CUT }); D0.vs.push(T.slot);
        }
        D0.victim = null; F.x = x1;
        G.fx('cutline', x0, F.y - 32, { x1, c: PALS[F.pal % 4].blade }); G.sfx('whoosh_l', F, { pitch: 1.5 }); G.sfx('dash', F); G.shake(4);
      }
      if (f > 20 && f < 66 && f % 5 === 0) for (const T of hold()) {
        T.percent = Math.min(999, T.percent + 1.7 * G.rules.ratio); F.stats.dmg += 1.7; T.flash = 3;
        T.combo++; T.comboDmg += 1.7; T.comboTimer = 40; T.lastHitBy = F;
        const a = (f * 2.4) % 6.283;
        G.fx('cutline', T.x - Math.cos(a) * 34, T.y - 32 - Math.sin(a) * 34, { x1: T.x + Math.cos(a) * 34, y1: T.y - 32 + Math.sin(a) * 34, c: PALS[F.pal % 4].wing }); G.sfx(CUT, T, { pitch: 1 + f * 0.006 }); G.shake(1.5);
      }
      if (f === 72) {
        for (const T of hold()) { T.setState('air'); G.applyHit(F, T, { dmg: 13, ang: 42, bkb: 76, kbg: 66, final: true, sfx: 'hit_xl' }, { dirX: Math.sign(T.x - F.x) || -F.facing, px: T.x, py: T.y - 32 }); G.fx('arc', T.x, T.y - 32, { r: 40, a0: 0, a1: 6.2, w: 12, life: 16, c: PALS[F.pal % 4].wing }); }
        D0.vs = []; F.hitlag = 0; G.shake(7);
      }
    },
  },
};
function hold() { return { t: 0.35, sF: 1.3, eF: 0.55, gF: 1, sB: 1.1, eB: 0.65, gB: 1, hF: 0.7, kF: -0.95, hB: -0.5, kB: -0.4, k1: 0.35 }; }
function backToGrab(F) { const T = F.data.victim; if (T && T.grabbedBy === F) { F.state = 'grabbing'; F.sf = 7; F.move = null; F.moveId = ''; F.grabbing = T; } }

const projectiles = {
  // flies out, slows, then comes back: it can hit once each way
  disc: {
    max: 1, color: '#6fd6ae', power: 1.2, pierce: true, solid: false,
    hit: { dmg: 5, ang: 60, bkb: 30, kbg: 34, sfx: CUT },
    init(p, F) { p.pal = F.pal; p.dir = F.facing; p.back = false; },
    update(p, G) {
      if (p.reflected) { p.x += p.vx; p.y += p.vy; return true; }
      p.vx -= p.dir * 0.26;
      if (!p.back && p.vx * p.dir <= 0) { p.back = true; p.hitSet.clear(); }
      const O = G.fighter(p.owner);
      if (p.back && O && !O.dead) { p.y += Math.max(-3, Math.min(3, (O.y - 34 - p.y) * 0.08)); if (Math.hypot(O.x - p.x, O.y - 34 - p.y) < 18) { G.sfx('grab', O, { vol: 0.4, pitch: 1.6 }); return false; } }
      p.vx = Math.max(-11.5, Math.min(11.5, p.vx)); p.x += p.vx;
      return true;
    },
    draw(R, p) {
      const q = PALS[p.pal % PALS.length];
      R.glow(p.x, p.y, 20, q.wing, 0.35);
      for (let k = 0; k < 4; k++) {
        const a = p.t * 0.55 + k * 1.571, c = Math.cos(a), s = Math.sin(a), n = [-s, c];
        R.poly([p.x, p.y, p.x + c * 6 + n[0] * 4, p.y + s * 6 + n[1] * 4, p.x + c * 12, p.y + s * 12, p.x + c * 5 - n[0] * 1.5, p.y + s * 5 - n[1] * 1.5], k % 2 ? q.blade : q.wing, q.under, 1);
      }
      R.disc(p.x, p.y, 3, q.under); R.disc(p.x, p.y, 1.8, q.eye);
    },
  },
};

// the blade swings out of the forearm like a pocket knife
function blade(el, ha, k, f) {
  const d = norm(sub(ha, el)), bd = rot(d, f * (1 - Math.min(1, k)) * 2.95), n = perp(bd).map((v) => v * -f);
  const b = add(ha, d, 1.5), at = (u, w) => add(add(b, bd, LB * u), n, w);
  return { tip: at(1, -1.5), pts: [...at(-0.04, 1.9), ...at(0.3, 3.6), ...at(0.62, 2.9), ...at(1, -1.5), ...at(0.62, -0.5), ...at(0.3, 0.1), ...at(-0.04, -1.7)], edge: [at(0.02, -1.3), at(0.62, -0.1), at(1, -1.5)] };
}
function extra(J, pose) { const f = J.facing; J.blF = blade(J.elF, J.haF, pose.k1 || 0, f).tip; J.blB = blade(J.elB, J.haB, pose.k1 || 0, f).tip; }

function draw(buf, J, Pz, vis, pi) {
  const M = mats(pi), { f, up, fw, hu, hf } = frames(J), k1 = Pz.k1 || 0, open = Math.min(1.4, Math.max(0, Pz.k2 || 0));
  // wing plates: folded down the back, fanned out when open
  const root = add(add(J.chest, fw, -3.5), up, 0.5);
  for (const [len, w, a, m, g] of [[25, 5.6, 0.42 + open * 1.25, M.wingB, 30], [28, 6.2, 0.2 + open * 0.8, M.wing, 31]]) {
    const dir = rot([-up[0], -up[1]], f * a), n = perp(dir);
    buf.poly([...root, ...add(add(root, dir, len * 0.35), n, w * 0.8), ...add(add(root, dir, len * 0.8), n, w * 0.6), ...add(root, dir, len), ...add(add(root, dir, len * 0.75), n, -w * 0.55), ...add(add(root, dir, len * 0.3), n, -w * 0.5)], m, { group: g, grad: 0.9 });
    buf.paint(...add(root, dir, 3), ...add(root, dir, len * 0.9), 0.45, M.trim);
  }
  // back arm + blade
  buf.capsule(...J.shB, ...J.elB, 2.9, 2.4, M.underB, { group: 1 });
  const bB = blade(J.elB, J.haB, k1, f); buf.poly(bB.pts, M.bladeB, { group: 32 });
  buf.capsule(...J.elB, ...J.haB, 3.4, 2.5, M.jadeB, { group: 2 });
  hand(buf, J.elB, J.haB, Pz.gB, 2.3, M.underB, 2);
  // back leg
  buf.capsule(...J.hipB, ...J.knB, 4.2, 3.0, M.underB, { group: 3 });
  buf.capsule(...J.knB, ...J.anB, 3.7, 2.3, M.jadeB, { group: 4 });
  buf.capsule(...J.anB, ...J.toB, 2.5, 1.6, M.plateB, { group: 4 });
  // segmented abdomen and chest shell
  const tid = buf.capsule(...J.pel, ...add(J.chest, up, -1), 4.5, 5.6, M.under, { group: 5, pat: (t) => { const q = (t * 5) % 1; return t < 0.62 && q > 0.72 ? M.jadeC : -1; } });
  buf.ellipse(J.pel[0], J.pel[1], 5.4, 4.2, J.angT * f, M.jade, { group: 5 });
  const ch = add(add(J.chest, fw, 1.3), up, -2.6);
  buf.ellipse(ch[0], ch[1], 5.8, 6.4, J.angT * f, M.plate, { group: 6 });
  buf.paint(...add(add(ch, up, 4.5), fw, 2.6), ...add(add(ch, up, -4.5), fw, 2.2), 0.55, M.trim);
  buf.paint(...add(add(ch, up, -2.2), fw, -4), ...add(add(ch, up, -3.2), fw, 5), 0.5, M.trim);
  void tid;
  // front leg
  buf.capsule(...J.hipF, ...J.knF, 4.4, 3.1, M.under, { group: 7 });
  buf.capsule(...lerpP(J.hipF, J.knF, 0.12), ...lerpP(J.hipF, J.knF, 0.7), 3.9, 3.0, M.jade, { group: 7 });
  buf.capsule(...J.knF, ...J.anF, 3.9, 2.4, M.jade, { group: 8, pat: (t, v) => (v > 0.45 && t < 0.8 ? M.plate.t[2] : -1) });
  buf.ellipse(...J.knF, 3.3, 3.0, 0, M.plate, { group: 8 });
  buf.capsule(...J.anF, ...J.toF, 2.6, 1.7, M.plate, { group: 8 });
  // antennae sweep back from the brow
  const Hc = J.head, brow = add(add(Hc, hu, 5), hf, 1.5);
  for (const [a, l] of [[-0.95, 15], [-1.3, 13]]) { const d1 = rot(hu, a * f), d2 = rot(hu, (a - 0.6) * f), m1 = add(brow, d1, l * 0.55); buf.capsule(...brow, ...m1, 0.9, 0.7, M.jade, { group: 33 }); buf.capsule(...m1, ...add(m1, d2, l * 0.5), 0.7, 0.5, M.plate, { group: 33 }); }
  // neck + wedge helm: broad brow, narrow jaw
  buf.capsule(...J.neck, ...Hc, 2.2, 2.4, M.under, { group: 9 });
  const at = (x, y) => add(add(Hc, hf, x), hu, y);
  buf.poly([...at(-6.2, 3.4), ...at(-3, 6.6), ...at(3.4, 6.4), ...at(7.4, 2.8), ...at(5.6, -2.6), ...at(3.4, -6.2), ...at(0.6, -5.4), ...at(-4.4, -1.4)], M.jade, { group: 10, grad: 0.75 });
  buf.poly([...at(1.8, 0.2), ...at(6.6, 0.6), ...at(5.4, -2.6), ...at(3.4, -6), ...at(1.0, -4.8)], M.plate, { group: 10, grad: 0.5 });
  buf.paint(...at(2.6, -3.6), ...at(5.0, -3.0), 0.45, M.seam);
  // the big eyes
  const e2 = at(6.1, 3.5); buf.ellipse(e2[0], e2[1], 1.7, 2.2, J.angH * f, M.eye, { group: 34 });
  const e1 = at(1.7, 2.9); buf.ellipse(e1[0], e1[1], 3.4, 2.9, (J.angH - 0.35) * f, M.eye, { group: 35 });
  buf.paint(...add(add(e1, hf, -0.9), hu, 1.1), ...add(add(e1, hf, -0.3), hu, 1.3), 0.5, M.eyeHi);
  if (vis) vis.glows.push([e1[0], e1[1], 7, M.pal.eye, 0.22]);
  // front arm + blade
  buf.capsule(...J.shF, ...J.elF, 3.1, 2.6, M.under, { group: 12 });
  const bF = blade(J.elF, J.haF, k1, f); buf.poly(bF.pts, M.blade, { group: 13 });
  buf.paint(...bF.edge[0], ...bF.edge[1], 0.5, M.jadeC); buf.paint(...bF.edge[1], ...bF.edge[2], 0.5, M.jadeC);
  buf.capsule(...J.elF, ...J.haF, 3.7, 2.7, M.jade, { group: 14, pat: (t, v) => (v > 0.35 ? M.plate.t[2] : -1) });
  hand(buf, J.elF, J.haF, Pz.gF, 2.5, M.under, 14);
  const sp = add(J.shF, up, 0.8);
  buf.ellipse(sp[0], sp[1], 4.9, 3.9, (J.angT + 0.25) * f, M.plate, { group: 15 });
  buf.paint(...add(add(sp, fw, -3.6), up, -1.8), ...add(add(sp, fw, 3.6), up, -1.8), 0.55, M.jadeC);
}

export const mantis = {
  id: 'mantis',
  name: 'Jade Mantis',
  tagline: 'Patient blade duelist. Long reach, sharp counters.',
  palettes: PALS, dims: D, base: BASE, anims, moves, projectiles, draw, extra,
  hitColor: '#5dffb8', energy: '#6fd6ae', chain: null,
  ai: { recover: 'rise', superRange: 175, zone: [95], side: [60, 125], link: [105, 60], sideRecover: true },
  tauntFrames: 64, tauntSfx: 'slice',
  stats: {
    walk: 2.8, dash: 6.8, run: 6.5, dashFrames: 7, groundFric: 0.76, airSpeed: 4.3, airAccel: 0.45, airFric: 0.07,
    gravity: 0.66, maxFall: 8.9, ffFall: 13.4, jumpSquat: 3, fullHop: 12.7, shortHop: 8.3, djump: 12.2, airJumps: 1,
    weight: 93, width: 15, height: 60, hurtR: 8.5, ledgeX: 10, shieldR: 27, shieldY: 0.5, dashSpeed: 10.2, rollFrames: 19, sfxPitch: 1.04,
  },
  moveList: [
    ['Snip, Snap, Cross Cut', 'Attack (x3)'], ['Reap', 'Side + Attack'], ['Crescent', 'Up + Attack'], ['Ankle Cut', 'Down + Attack'],
    ['Guillotine', 'Side smash'], ['Twin Moons', 'Up smash'], ['Threshing Wheel', 'Down smash'],
    ['Petal Disc', 'Special: flies out and comes back'], ['Pounce', 'Side + Special: leaping slash'], ['Wing Rise', 'Up + Special'], ['Ambush', 'Down + Special: get hit while waiting and strike back'],
    ['Thousand Cuts', 'Super (meter full): Attack + Special or the Super key'],
  ],
};
