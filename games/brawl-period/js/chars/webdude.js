// WEB DUDE — a light, fast web-slinging acrobat. Original design: indigo hooded suit, big amber goggles,
// a lime scarf and lime "web node" emblem, wrist web shooters.
import { mat } from '../raster.js';
import { hexToU32 } from '../util.js';
import { add, lerpP, frames, hand, strip, rot, norm, sub, perp } from './common.js';

const PALS = [
  { name: 'Classic', suit: '#4249c2', hood: '#30358f', mask: '#232048', accent: '#c4f53d', gog: '#ffb22e', glove: '#28243c', scarf: '#c4f53d', web: '#eef8ff', metal: '#b9c3d6', pants: '#7d7a9c', shoe: '#eceff8' },
  { name: 'Ember', suit: '#d6652c', hood: '#a9471c', mask: '#3a1d17', accent: '#2fe3d1', gog: '#8af4ff', glove: '#2b2023', scarf: '#2fe3d1', web: '#f2fffd', metal: '#c9c2b8', pants: '#6e5a52', shoe: '#fbeee2' },
  { name: 'Noir', suit: '#3a3a46', hood: '#26262f', mask: '#141419', accent: '#f4f4f4', gog: '#ff4b6e', glove: '#17171d', scarf: '#f4f4f4', web: '#ffffff', metal: '#9fa3ad', pants: '#6a6a78', shoe: '#f2f2f2' },
  { name: 'Bubblegum', suit: '#e2589f', hood: '#b53d7c', mask: '#3a2350', accent: '#7a52f0', gog: '#86f7ff', glove: '#3a2350', scarf: '#7a52f0', web: '#fff2fb', metal: '#e0d6f2', pants: '#6f58a8', shoe: '#fff2fb' },
];

const cache = new Map();
function mats(pi) {
  let M = cache.get(pi);
  if (M) return M;
  const p = PALS[pi % PALS.length];
  M = {
    suit: mat(p.suit), suitB: mat(p.suit, { bias: -0.45 }),
    hood: mat(p.hood), mask: mat(p.mask, { dither: 0.3 }),
    accent: mat(p.accent, { lift: 0.4 }), accentB: mat(p.accent, { bias: -0.45 }),
    glove: mat(p.glove), gloveB: mat(p.glove, { bias: -0.4 }),
    pants: mat(p.pants), pantsB: mat(p.pants, { bias: -0.55 }),
    boot: mat(p.shoe), bootB: mat(p.shoe, { bias: -0.7 }),
    gog: mat(p.gog, { spec: '#ffffff', lift: 0.5, dither: 0.2 }),
    rim: mat('#2a2a35'), metal: mat(p.metal, { spec: '#ffffff' }),
    scarf: mat(p.scarf, { lift: 0.3 }), scarfB: mat(p.scarf, { bias: -0.5 }),
    web: hexToU32(p.web), acc: hexToU32(p.accent), dark: hexToU32('#120c22'), strap: hexToU32('#1b1830'),
    pal: p,
  };
  M.accentC = M.accent.t[2]; M.accentCB = M.accentB.t[1];
  cache.set(pi, M);
  return M;
}

const D = { thigh: 13, shin: 13.5, torso: 15, neck: 2.5, headR: 6.4, upper: 10.5, fore: 10.5, footLen: 6.2, footR: 2.3, hipW: 1.6, shW: 1.8, shDrop: 2.6 };

function zipDir(I, F) {
  let dx = I.x, dy = Math.max(I.y, 0.35);
  if (Math.abs(I.x) < 0.3 && I.y < 0.3) { dx = 0; dy = 1; }
  if (Math.abs(I.x) < 0.3 && Math.abs(I.y) < 0.3 && (I.ax || I.ay)) { dx = I.ax; dy = Math.max(I.ay, 0.35); }
  const m = Math.hypot(dx, dy) || 1;
  if (Math.abs(dx) > 0.3) F.facing = Math.sign(dx);
  return [dx / m, -dy / m];
}

const BASE = { t: 0.16, h: -0.1, sF: 0.55, eF: 1.95, sB: 0.3, eB: 1.75, hF: 0.42, kF: -0.6, hB: -0.32, kB: -0.42, fF: 0.05, fB: 0.1, x: 3 };
const P = (o) => ({ ...BASE, ...o });

// ---- animation keys for the states (used by anim.js) ----
const anims = {
  idle: (t) => P({ t: 0.16 + Math.sin(t * 0.08) * 0.03, sF: 0.55 + Math.sin(t * 0.08 + 1) * 0.06, eF: 1.95 + Math.sin(t * 0.08) * 0.08, y: Math.sin(t * 0.16) * 0.8, h: -0.1 + Math.sin(t * 0.08 + 2) * 0.03 }),
  walk: (ph) => {
    const s = Math.sin(ph), c = Math.cos(ph);
    return P({ t: 0.14, hF: s * 0.55, kF: -0.25 - Math.max(0, -c) * 0.9, hB: -s * 0.55, kB: -0.25 - Math.max(0, c) * 0.9, sF: 0.35 - s * 0.35, eF: 1.5, sB: 0.3 + s * 0.35, eB: 1.4, y: -Math.abs(c) * 1.2, x: 0 });
  },
  // low parkour sprint with the arms trailing behind
  run: (ph) => {
    const s = Math.sin(ph), c = Math.cos(ph);
    return P({ t: 0.62, h: -0.45, hF: 0.3 + s * 0.95, kF: -0.4 - Math.max(0, -c) * 1.4, hB: 0.3 - s * 0.95, kB: -0.4 - Math.max(0, c) * 1.4, sF: -1.05 + s * 0.15, eF: 0.35, sB: -1.2 - s * 0.15, eB: 0.4, y: 2 - Math.abs(s) * 2.5, fF: 0.4, fB: 0.4, x: 0 });
  },
  dash: (f) => P({ t: 0.5, h: -0.35, hF: 1.0, kF: -1.2, hB: -0.6, kB: -0.6, sF: -0.9, eF: 0.4, sB: -1.1, eB: 0.4, x: 0 }),
  skid: () => P({ t: -0.25, h: 0.1, hF: 0.9, kF: -0.3, hB: -0.2, kB: -1.0, sF: 1.6, eF: 0.4, sB: 1.2, eB: 0.6 }),
  crouch: () => P({ t: 0.5, h: -0.35, sF: 0.9, eF: 1.7, sB: 0.7, eB: 1.6, hF: 1.5, kF: -2.4, hB: 0.6, kB: -2.0, fF: 0.1, fB: 0.3 }),
  squat: () => P({ t: 0.4, h: -0.2, hF: 1.15, kF: -1.95, hB: 0.35, kB: -1.6, sF: 0.1, eF: 1.0, sB: -0.3, eB: 0.8 }),
  rise: () => P({ t: 0.05, h: -0.18, sF: 2.4, eF: 0.4, gF: 1, sB: -0.8, eB: 0.8, hF: 1.0, kF: -1.7, hB: -0.05, kB: -1.1, fF: 0.8, fB: 0.9 }),
  fall: () => P({ t: 0.08, h: 0.05, sF: 1.6, eF: 0.7, sB: -1.1, eB: 0.6, hF: 0.4, kF: -0.6, hB: -0.35, kB: -0.8, fF: 1.0, fB: 1.1 }),
  // front flip double jump
  djump: [[0, { t: 0.3, hF: 1.6, kF: -2.4, hB: 1.4, kB: -2.4, sF: 1.6, eF: 1.8, sB: 1.4, eB: 1.9, r: 0 }], [16, { t: 0.3, hF: 1.6, kF: -2.4, hB: 1.4, kB: -2.4, sF: 1.6, eF: 1.8, sB: 1.4, eB: 1.9, r: 6.283 }, 'out'], [24, { r: 6.283, t: 0.08, sF: 1.6, eF: 0.7, sB: -1.1, eB: 0.6, hF: 0.4, kF: -0.6, hB: -0.35, kB: -0.8, fF: 1, fB: 1.1 }]],
  shield: () => P({ t: 0.28, h: -0.25, sF: 1.25, eF: 2.4, sB: 1.05, eB: 2.5, hF: 0.75, kF: -1.15, hB: -0.42, kB: -0.6 }),
  ledge: (t) => P({ t: 0.1, h: -0.45 + Math.sin(t * 0.06) * 0.05, sF: 3.05, eF: 0.15, gF: 1, sB: 2.95, eB: 0.2, gB: 1, hF: 0.35 + Math.sin(t * 0.06) * 0.1, kF: -0.7, hB: -0.1, kB: -0.4, fF: 1, fB: 1.1, x: 0 }),
  taunt: [[0, P({})], [8, { y: -10, r: -1.2, t: 0.1, hF: 1.4, kF: -2.2, hB: 1.2, kB: -2.2, sF: 2.5, eF: 0.3, sB: -0.5, eB: 1.2 }, 'out'], [18, { y: -12, r: -5.0, t: 0.1, hF: 1.4, kF: -2.2, hB: 1.2, kB: -2.2, sF: 2.5, eF: 0.3, sB: -0.5, eB: 1.2 }], [26, { y: 0, r: -6.283, t: 0.2, h: -0.2, sF: 1.6, eF: 0.0, gF: 0, sB: -0.4, eB: 1.8, hF: 0.7, kF: -1.0, hB: -0.4, kB: -0.3 }, 'out'], [52, { r: -6.283, t: 0.2, h: -0.25, sF: 1.75, eF: 0.0, sB: -0.3, eB: 1.9, hF: 0.6, kF: -0.8, hB: -0.4, kB: -0.3 }], [60, P({ r: -6.283 })]],
  victory: (t) => P({ t: 0.05 + Math.sin(t * 0.05) * 0.02, h: -0.2, sF: 2.9, eF: 0.4, gF: 0, sB: 0.4, eB: 1.9, hF: 0.25, kF: -0.3, hB: -0.25, kB: -0.2, x: 0 }),
};

// ---- moves ----
const W = (n) => ['whoosh_s', 'whoosh_m', 'whoosh_l'][n];
const moves = {
  jab1: {
    name: 'Jab', frames: 15, chain: { next: 'jab2', from: 5, to: 14 }, iasa: 12, lunge: [2, 2],
    hit: [{ f: [3, 4], x: 19, y: -40, r: 8.5, dmg: 2.5, ang: 18, bkb: 15, kbg: 22, fkb: 20, stun: 4 }, { f: [3, 4], x: 8, y: -38, r: 7, dmg: 2.5, ang: 18, bkb: 15, kbg: 22, fkb: 20, stun: 4 }],
    anim: [[0, { t: 0.2, sF: 0.5, eF: 2.2 }], [3, { t: 0.32, sF: 1.55, eF: 0.05, sB: 0.15, eB: 2.0, hF: 0.55, kF: -0.7, hB: -0.45, kB: -0.35 }, 'snap'], [6, { t: 0.3, sF: 1.5, eF: 0.15, sB: 0.15, eB: 2.0, hF: 0.55, kF: -0.7, hB: -0.45, kB: -0.35 }], [15, {}]],
    trail: { j: 'haF', f: [2, 4] }, sfx: [[2, 'whoosh_s']],
  },
  jab2: {
    name: 'Jab 2', frames: 16, chain: { next: 'jab3', from: 5, to: 15 }, iasa: 13, lunge: [2, 2.4],
    hit: [{ f: [3, 4], x: 20, y: -40, r: 9, dmg: 2.5, ang: 18, bkb: 16, kbg: 22, fkb: 22, stun: 4 }, { f: [3, 4], x: 8, y: -38, r: 7, dmg: 2.5, ang: 18, bkb: 16, kbg: 22, fkb: 22, stun: 4 }],
    anim: [[0, { t: 0.3, sF: 1.3, eF: 0.6 }], [3, { t: 0.36, sB: 1.6, eB: 0.05, sF: 0.35, eF: 2.2, hF: 0.55, kF: -0.7, hB: -0.45, kB: -0.35 }, 'snap'], [6, { t: 0.34, sB: 1.5, eB: 0.15, sF: 0.35, eF: 2.2, hF: 0.55, kF: -0.7, hB: -0.45, kB: -0.35 }], [16, {}]],
    trail: { j: 'haB', f: [2, 4] }, sfx: [[2, 'whoosh_s']],
  },
  jab3: {
    name: 'Web Palm', frames: 30, lunge: [3, 2.6],
    hit: [{ f: [5, 7], x: 22, y: -38, r: 11, dmg: 5, ang: 42, bkb: 46, kbg: 86, fx: 'web', sfx: 'web_hit' }],
    anim: [[0, { t: 0.0, sF: -0.4, eF: 1.8, sB: -0.5, eB: 1.8 }], [4, { t: -0.1, sF: -0.5, eF: 1.7, sB: -0.6, eB: 1.7, hF: 0.6, kF: -0.9 }], [6, { t: 0.42, sF: 1.5, eF: 0.1, gF: 1, sB: 1.4, eB: 0.2, gB: 1, hF: 0.85, kF: -0.95, hB: -0.65, kB: -0.2 }, 'snap'], [14, { t: 0.4, sF: 1.45, eF: 0.15, gF: 1, sB: 1.35, eB: 0.2, gB: 1, hF: 0.85, kF: -0.95, hB: -0.65, kB: -0.2 }], [30, {}]],
    on: (F, f, G) => { if (f === 6) G.fx('webburst', F.x + F.facing * 24, F.y - 38, { dir: F.facing, pal: F.pal, small: true }); },
    sfx: [[5, 'web_shoot', { vol: 0.6 }]],
  },
  ftilt: {
    name: 'Side Kick', frames: 26, iasa: 22, lunge: [3, 3],
    hit: [{ f: [6, 9], x: 25, y: -25, r: 9.5, dmg: 8, ang: 36, bkb: 26, kbg: 88, sfx: 'kick' }, { f: [6, 9], x: 12, y: -27, r: 7.5, dmg: 7, ang: 38, bkb: 25, kbg: 84, sfx: 'kick' }],
    anim: [[0, {}], [5, { t: -0.15, hF: 1.6, kF: -2.3, sF: 0.0, eF: 1.6, sB: 0.9, eB: 1.6, hB: -0.25, kB: -0.3 }], [7, { t: -0.55, h: 0.25, hF: 1.45, kF: -0.04, fF: -0.1, sF: -0.5, eF: 1.0, sB: 1.0, eB: 1.5, hB: -0.2, kB: -0.3 }, 'snap'], [12, { t: -0.5, h: 0.2, hF: 1.4, kF: -0.1, sF: -0.5, eF: 1.0, sB: 1.0, eB: 1.5, hB: -0.2, kB: -0.3 }], [27, {}]],
    trail: { j: 'toF', f: [6, 9] }, sfx: [[5, 'whoosh_m']],
  },
  utilt: {
    name: 'Flip Kick', frames: 28, iasa: 24, lunge: [2, 2.2],
    hit: [{ f: [5, 7], x: 16, y: -42, r: 12, dmg: 6, ang: 88, bkb: 34, kbg: 74, sfx: 'kick' }, { f: [8, 11], x: 0, y: -64, r: 12, dmg: 6, ang: 90, bkb: 34, kbg: 74, sfx: 'kick' }],
    anim: [[0, {}], [4, { t: 0.4, hF: 1.0, kF: -1.6, hB: 0.2, kB: -1.0, sF: 0.6, eF: 1.5 }], [7, { t: -0.25, hF: 2.4, kF: -0.15, fF: 0.6, sF: -0.6, eF: 1.0, sB: 0.6, eB: 1.4 }, 'snap'], [10, { t: -0.55, h: 0.3, hF: 3.0, kF: -0.1, fF: 0.8, sF: -0.9, eF: 0.8, sB: 0.4, eB: 1.2 }], [14, { t: -0.35, hF: 2.4, kF: -0.8 }], [30, {}]],
    trail: { j: 'toF', f: [5, 11] }, sfx: [[5, 'whoosh_m']],
  },
  dtilt: {
    name: 'Leg Sweep', frames: 20, ground: 'all', iasa: 17, lunge: [2, 2.2],
    hit: [{ f: [4, 6], x: 23, y: -6, r: 9, dmg: 5, ang: 80, bkb: 27, kbg: 42 }, { f: [4, 6], x: 12, y: -8, r: 7, dmg: 5, ang: 80, bkb: 27, kbg: 42 }],
    anim: [[0, anims.crouch()], [5, { t: 0.55, h: -0.25, hF: 1.55, kF: -0.04, fF: 0.0, hB: 0.95, kB: -2.4, sF: 0.6, eF: 0.4, sB: 1.7, eB: 0.4 }, 'snap'], [10, { t: 0.55, h: -0.25, hF: 1.5, kF: -0.1, hB: 0.95, kB: -2.4, sF: 0.6, eF: 0.4, sB: 1.7, eB: 0.4 }], [21, anims.crouch()]],
    trail: { j: 'toF', f: [4, 7] }, sfx: [[4, 'whoosh_s']],
  },
  dashattack: {
    name: 'Slide Kick', frames: 33, ground: 'all', fric: 0.35,
    hit: [{ f: [5, 9], x: 18, y: -14, r: 11, dmg: 8, ang: 66, bkb: 44, kbg: 58, sfx: 'kick' }, { f: [10, 16], x: 16, y: -12, r: 10, dmg: 6, ang: 74, bkb: 40, kbg: 48, sfx: 'kick' }],
    start: (F) => { F.vx = F.facing * 6.8; },
    anim: [[0, anims.dash()], [5, { t: -0.95, h: 0.35, hF: 1.55, kF: -0.05, fF: -0.2, hB: 1.25, kB: -0.6, sF: -1.4, eF: 0.4, sB: -1.6, eB: 0.4 }, 'snap'], [18, { t: -0.9, h: 0.3, hF: 1.5, kF: -0.1, hB: 1.2, kB: -0.6, sF: -1.4, eF: 0.4, sB: -1.6, eB: 0.4 }], [26, anims.crouch()], [34, {}]],
    sfx: [[4, 'whoosh_m'], [6, 'dash']],
    on: (F, f, G) => { if (f % 3 === 0 && f < 18) G.fx('dust', F.x, F.y, { n: 1, dir: -F.facing }); },
  },
  fsmash: {
    name: 'Web Burst', frames: 42, charge: 8, kind: 'smash', lunge: [9, 3.4],
    hit: [{ f: [12, 15], x: 27, y: -38, r: 13, dmg: 15, ang: 38, bkb: 36, kbg: 82, fx: 'web', sfx: 'hit_l' }, { f: [12, 15], x: 12, y: -38, r: 10, dmg: 13, ang: 40, bkb: 34, kbg: 80, fx: 'web', sfx: 'hit_l' }],
    anim: [[0, {}], [8, { t: -0.3, h: 0.1, sF: -0.7, eF: 1.9, gF: 1, sB: -0.9, eB: 1.8, gB: 1, hF: 0.65, kF: -1.0, hB: -0.65, kB: -0.3 }, 'out'], [12, { t: -0.25, sF: -0.6, eF: 1.8, gF: 1, sB: -0.8, eB: 1.7, gB: 1, hF: 0.65, kF: -1.0, hB: -0.65, kB: -0.3 }], [13, { t: 0.48, sF: 1.55, eF: 0.0, gF: 1, sB: 1.45, eB: 0.08, gB: 1, hF: 1.05, kF: -1.25, hB: -0.8, kB: -0.1 }, 'snap'], [22, { t: 0.45, sF: 1.5, eF: 0.1, gF: 1, sB: 1.4, eB: 0.12, gB: 1, hF: 1.05, kF: -1.25, hB: -0.8, kB: -0.1 }], [44, {}]],
    on: (F, f, G) => { if (f === 13) { G.fx('webburst', F.x + F.facing * 30, F.y - 38, { dir: F.facing, pal: F.pal }); G.sfx('web_shoot', F); } },
    trail: { j: 'haF', f: [12, 14] }, sfx: [[11, 'whoosh_l']],
  },
  usmash: {
    name: 'Handspring Kick', frames: 46, charge: 6, kind: 'smash', ground: 'all', lunge: [6, 2],
    hit: [{ f: [11, 16], x: 2, y: -64, r: 13, dmg: 14, ang: 88, bkb: 36, kbg: 86, sfx: 'hit_l' }, { f: [9, 10], x: 10, y: -30, r: 9, dmg: 10, ang: 90, bkb: 50, kbg: 60 }],
    anim: [[0, {}], [6, anims.crouch(), 'out'], [9, { y: -4, r: -1.4, t: 0.2, hF: 1.2, kF: -1.5, hB: 0.8, kB: -1.2, sF: 2.4, eF: 0.4, sB: 2.4, eB: 0.4 }], [12, { y: 0, r: -3.0, t: 0.0, hF: 0.15, kF: -0.05, hB: -0.15, kB: -0.05, sF: 2.9, eF: 0.1, gF: 1, sB: 2.85, eB: 0.1, gB: 1, fF: 1.2, fB: 1.2 }, 'snap'], [20, { r: -3.1, t: 0.0, hF: 0.3, kF: -0.3, hB: -0.3, kB: -0.3, sF: 2.9, eF: 0.1, gF: 1, sB: 2.85, eB: 0.1, gB: 1 }], [30, { r: -6.0, y: -3, t: 0.2, hF: 1.3, kF: -2.0, hB: 1.1, kB: -2.0 }], [38, anims.crouch()], [46, {}]],
    trail: { j: 'toF', f: [10, 16] }, sfx: [[9, 'whoosh_l']],
  },
  dsmash: {
    name: 'Split Kick', frames: 44, charge: 5, kind: 'smash', ground: 'all',
    hit: [{ f: [10, 12], x: 24, y: -6, r: 9.5, dmg: 13, ang: 30, bkb: 32, kbg: 84, sfx: 'kick' }, { f: [10, 12], x: -24, y: -6, r: 9.5, dmg: 13, ang: 30, bkb: 32, kbg: 84, back: true, sfx: 'kick' }],
    anim: [[0, {}], [5, anims.crouch(), 'out'], [10, { t: 0.0, h: -0.1, hF: 1.6, kF: -0.02, fF: -0.1, hB: -1.6, kB: 0.02, fB: 0.1, sF: 2.0, eF: 0.2, sB: -2.0, eB: 0.2, gF: 1, gB: 1 }, 'snap'], [20, { t: 0.0, hF: 1.55, kF: -0.05, hB: -1.55, kB: 0.05, sF: 1.9, eF: 0.2, sB: -1.9, eB: 0.2 }], [34, anims.crouch()], [44, {}]],
    sfx: [[9, 'whoosh_m']],
  },
  nair: {
    name: 'Tornado Kick', kind: 'air', frames: 34, land: 6, ac0: 3, ac1: 26,
    hit: [{ f: [4, 8], x: 0, y: -30, r: 16, dmg: 8, ang: 50, bkb: 28, kbg: 72, away: true, sfx: 'kick' }, { f: [9, 20], x: 0, y: -30, r: 14, dmg: 5, ang: 60, bkb: 22, kbg: 56, away: true }],
    anim: [[0, anims.rise()], [4, { t: 0.2, hF: 1.4, kF: -0.15, hB: -1.3, kB: -0.25, sF: 2.0, eF: 0.3, sB: -2.0, eB: 0.3, r: 0 }, 'snap'], [20, { t: 0.2, hF: 1.4, kF: -0.15, hB: -1.3, kB: -0.25, sF: 2.0, eF: 0.3, sB: -2.0, eB: 0.3, r: 6.283 }, 'lin'], [34, { ...anims.fall(), r: 6.283 }]],
    trail: { j: 'toF', f: [5, 18] }, sfx: [[4, 'whoosh_m'], [12, 'whoosh_s']],
  },
  fair: {
    name: 'Axe Flip', kind: 'air', frames: 36, land: 9, ac0: 4, ac1: 30,
    hit: [{ f: [8, 12], x: 20, y: -28, r: 12, dmg: 11, ang: 42, bkb: 32, kbg: 92, sfx: 'kick' }, { f: [10, 12], x: 18, y: -10, r: 8, dmg: 13, ang: -55, bkb: 22, kbg: 80, sfx: 'hit_l' }],
    anim: [[0, anims.rise()], [7, { t: -0.35, h: 0.2, hF: 2.7, kF: -0.25, fF: 0.8, hB: 0.2, kB: -1.0, sF: -0.7, eF: 1.0, sB: 0.4, eB: 1.4, r: -0.3 }, 'out'], [11, { t: 0.55, h: -0.2, hF: 1.0, kF: -0.05, fF: 0.6, hB: -0.2, kB: -1.2, sF: 1.2, eF: 0.8, sB: -0.4, eB: 1.2, r: 0.5 }, 'snap'], [18, { t: 0.5, hF: 0.9, kF: -0.3, r: 0.4 }], [38, anims.fall()]],
    trail: { j: 'toF', f: [9, 13] }, sfx: [[8, 'whoosh_m']],
  },
  bair: {
    name: 'Mule Kick', kind: 'air', frames: 30, land: 7, ac0: 3, ac1: 24,
    hit: [{ f: [6, 10], x: -23, y: -27, r: 11, dmg: 12, ang: 40, bkb: 32, kbg: 94, back: true, sfx: 'kick' }],
    anim: [[0, anims.fall()], [5, { t: 0.4, h: -0.2, hB: 0.4, kB: -2.0, hF: 0.9, kF: -1.6, sF: 0.6, eF: 1.8, sB: 0.4, eB: 1.8 }], [7, { t: 0.62, h: -0.35, hB: -1.7, kB: -0.02, fB: -0.2, hF: 0.8, kF: -1.7, sF: 0.9, eF: 1.6, sB: 1.0, eB: 1.4 }, 'snap'], [14, { t: 0.6, hB: -1.6, kB: -0.1, hF: 0.8, kF: -1.6 }], [32, anims.fall()]],
    trail: { j: 'toB', f: [6, 10] }, sfx: [[5, 'whoosh_m']],
  },
  uair: {
    name: 'Bicycle Kick', kind: 'air', frames: 28, land: 6, ac0: 3, ac1: 24,
    hit: [{ f: [5, 12], x: 2, y: -58, r: 13.5, dmg: 7, ang: 82, bkb: 30, kbg: 70, sfx: 'kick' }],
    anim: [[0, anims.rise()], [5, { r: -0.6, t: -0.1, hF: 2.0, kF: -1.5, hB: 1.4, kB: -0.8, sF: -0.6, eF: 0.8, sB: -0.9, eB: 0.6 }], [8, { r: -1.5, t: 0.0, hF: 2.8, kF: -0.2, hB: 1.8, kB: -1.4, sF: -0.6, eF: 0.8, sB: -1.0, eB: 0.6 }, 'snap'], [12, { r: -1.7, hF: 2.2, kF: -1.4, hB: 2.9, kB: -0.2 }], [32, anims.fall()]],
    trail: { j: 'toF', f: [6, 12] }, sfx: [[5, 'whoosh_m']],
  },
  dair: {
    name: 'Double Stomp', kind: 'air', frames: 38, land: 12, ac0: 3, ac1: 33,
    hit: [{ f: [12, 14], x: 2, y: 0, r: 11, dmg: 13, ang: -80, bkb: 24, kbg: 85, sfx: 'hit_l' }, { f: [15, 20], x: 2, y: -4, r: 10, dmg: 8, ang: 65, bkb: 28, kbg: 66 }],
    anim: [[0, anims.fall()], [10, { t: 0.15, hF: 1.6, kF: -2.4, hB: 1.4, kB: -2.4, sF: 2.4, eF: 0.4, sB: 2.2, eB: 0.5 }], [14, { t: 0.1, hF: 0.12, kF: -0.02, fF: 1.3, hB: -0.05, kB: -0.02, fB: 1.3, sF: 2.6, eF: 0.4, sB: 2.4, eB: 0.5 }, 'snap'], [22, { t: 0.1, hF: 0.2, kF: -0.2, hB: 0.0, kB: -0.2 }], [40, anims.fall()]],
    onHit: (F) => { F.vy = -6.5; F.fastFall = false; },
    sfx: [[12, 'whoosh_m']],
  },
  grab: {
    name: 'Grab', frames: 30, kind: 'grab',
    hit: [{ f: [7, 8], x: 18, y: -35, r: 9, grab: true }],
    anim: [[0, {}], [7, { t: 0.4, sF: 1.55, eF: 0.15, gF: 1, sB: 1.4, eB: 0.3, gB: 1, hF: 0.8, kF: -1.0, hB: -0.6, kB: -0.2 }, 'snap'], [14, { t: 0.4, sF: 1.5, eF: 0.2, gF: 1, sB: 1.35, eB: 0.3, gB: 1 }], [30, {}]],
    sfx: [[5, 'whoosh_s']],
  },
  dashgrab: {
    name: 'Dash Grab', frames: 38, kind: 'grab', fric: 0.5,
    hit: [{ f: [9, 10], x: 23, y: -33, r: 10, grab: true }],
    anim: [[0, anims.dash()], [9, { t: 0.55, sF: 1.6, eF: 0.1, gF: 1, sB: 1.45, eB: 0.2, gB: 1, hF: 1.0, kF: -1.3, hB: -0.7, kB: -0.2 }, 'snap'], [20, { t: 0.5, sF: 1.5, eF: 0.2, gF: 1 }], [38, {}]],
    sfx: [[7, 'whoosh_s']],
  },
  pummel: {
    name: 'Knee', frames: 16,
    anim: [[0, moveKeyHold()], [4, { t: 0.3, hF: 1.6, kF: -2.0, sF: 1.4, eF: 0.4, gF: 1, sB: 1.2, eB: 0.5 }, 'snap'], [16, moveKeyHold()]],
    on: (F, f, G) => { if (f === 4) G.pummel(F, F.data.victim, 1.4); },
    end: (F) => backToGrab(F),
  },
  fthrow: {
    name: 'Web Sling', frames: 30,
    anim: [[0, moveKeyHold()], [6, { t: -0.2, sF: -0.6, eF: 0.6, sB: -0.8, eB: 0.6 }], [9, { t: 0.45, sF: 1.6, eF: 0.0, gF: 1, sB: 1.5, eB: 0.1, gB: 1 }, 'snap'], [30, {}]],
    on: (F, f, G) => {
      const T = F.data.victim; if (!T) return;
      if (f < 9) { T.x = F.x + F.facing * (14 - f * 0.5); T.y = F.y - f * 0.6; }
      if (f === 9) { G.throwHit(F, T, { dmg: 8, ang: 40, bkb: 60, kbg: 58, fx: 'web', sfx: 'throw' }); G.fx('webburst', T.x, T.y - 25, { dir: F.facing, pal: F.pal, small: true }); }
    },
  },
  bthrow: {
    name: 'Back Spin Throw', frames: 36,
    anim: [[0, moveKeyHold()], [10, { r: -3.1, y: -6, t: 0.2, sF: 1.6, eF: 0.1, sB: 1.5, eB: 0.1 }], [14, { r: -6.0, y: -2, t: 0.3, sF: -1.4, eF: 0.1, sB: -1.3, eB: 0.1 }, 'snap'], [26, { r: -6.283 }], [36, { r: -6.283 }]],
    on: (F, f, G) => {
      const T = F.data.victim; if (!T) return;
      if (f < 14) { const a = f / 14 * Math.PI; T.x = F.x + F.facing * Math.cos(a) * 18; T.y = F.y - 10 - Math.sin(a) * 14; }
      if (f === 14) G.throwHit(F, T, { dmg: 10, ang: 45, bkb: 62, kbg: 70, back: true, sfx: 'throw' });
    },
  },
  uthrow: {
    name: 'Web Launch', frames: 32,
    anim: [[0, moveKeyHold()], [6, anims.crouch()], [10, { t: -0.1, h: -0.4, sF: 3.0, eF: 0.1, gF: 1, sB: 2.9, eB: 0.1, gB: 1 }, 'snap'], [32, {}]],
    on: (F, f, G) => {
      const T = F.data.victim; if (!T) return;
      if (f < 10) { T.x = F.x + F.facing * 10; T.y = F.y - f * 3; }
      if (f === 10) { G.throwHit(F, T, { dmg: 7, ang: 90, bkb: 72, kbg: 62, fx: 'web', sfx: 'web_shoot' }); }
    },
  },
  dthrow: {
    name: 'Floor Slam', frames: 36,
    anim: [[0, moveKeyHold()], [6, { t: -0.2, sF: 2.8, eF: 0.4, sB: 2.6, eB: 0.4 }], [11, { t: 0.7, sF: 1.0, eF: 0.1, sB: 0.9, eB: 0.2, hF: 1.2, kF: -1.8, hB: 0.2, kB: -1.4 }, 'snap'], [36, {}]],
    on: (F, f, G) => {
      const T = F.data.victim; if (!T) return;
      if (f < 11) { T.x = F.x + F.facing * 12; T.y = F.y - (f < 6 ? f * 4 : 24 - (f - 6) * 5); }
      if (f === 11) { G.throwHit(F, T, { dmg: 6, ang: 82, bkb: 62, kbg: 38, sfx: 'hit_m' }); G.fx('dust', F.x + F.facing * 12, F.y, { n: 8 }); G.shake(3); }
    },
  },
  nspecial: {
    name: 'Web Shot', frames: 28, drift: 0.8,
    anim: [[0, {}], [6, { t: 0.15, sF: 1.6, eF: 0.0, gF: 1, sB: 0.4, eB: 1.9, h: -0.1 }, 'snap'], [10, { t: 0.2, sF: 1.6, eF: -0.05, gF: 1, sB: 0.35, eB: 1.9 }], [18, { t: 0.18, sF: 1.5, eF: 0.1, gF: 1 }], [28, {}]],
    on: (F, f, G) => {
      if (f === 10) {
        G.spawnProj(F, 'webshot', { x: F.x + F.facing * 22, y: F.y - 39, vx: F.facing * 7.6, vy: 0, r: 5, life: 42 });
        G.sfx('web_shoot', F);
      }
    },
  },
  sspecial: {
    name: 'Web Yank', frames: 42, drift: 0.4,
    anim: [[0, {}], [7, { t: 0.2, sF: 1.6, eF: 0.0, gF: 1, sB: 0.3, eB: 1.9 }, 'snap'], [24, { t: 0.15, sF: 1.55, eF: 0.05, gF: 1, sB: 0.3, eB: 1.9 }], [30, { t: -0.3, sF: 0.5, eF: 1.6, gF: 0, sB: -0.4, eB: 1.5, hF: 0.6, kF: -0.8, hB: -0.6, kB: -0.3 }, 'out'], [42, {}]],
    start: (F) => { F.data.tip = 0; F.data.ret = 0; },
    on: (F, f, G) => {
      if (!F.grounded) F.vy = Math.min(F.vy, 1.2);
      const ox = F.x + F.facing * 18, oy = F.y - 39;
      const T = F.data.victim;
      if (T) {
        // pull the caught fighter in
        const tx = F.x + F.facing * 26;
        T.x += Math.max(-12, Math.min(12, tx - T.x)); T.y += Math.max(-10, Math.min(10, F.y - T.y));
        F.line = [ox, oy, T.x, T.y - T.S.height * 0.55];
        if (Math.abs(T.x - tx) < 2 || f > 30) {
          F.line = null;
          G.throwHit(F, T, { dmg: 5, ang: 78, bkb: 48, kbg: 32, fx: 'web', sfx: 'web_hit' });
          F.mf = Math.max(F.mf, 32);
        }
        return;
      }
      if (f === 8) G.sfx('web_shoot', F, { pitch: 0.9 });
      if (f >= 8 && f <= 22) F.data.tip = Math.min(170, F.data.tip + 13);
      else if (f > 22) F.data.tip = Math.max(0, F.data.tip - 18);
      const tipX = ox + F.facing * F.data.tip;
      F.line = F.data.tip > 0 ? [ox, oy, tipX, oy] : null;
      if (f >= 8 && f <= 22) {
        for (const T2 of G.opponents(F)) {
          if (T2.intangible || T2.state === 'captured') continue;
          const lo = Math.min(ox, tipX), hi = Math.max(ox, tipX);
          if (T2.x + T2.S.hurtR < lo || T2.x - T2.S.hurtR > hi) continue;
          if (oy < T2.y - T2.S.height - 4 || oy > T2.y + 4) continue;
          if (T2.shielding) { G.shieldHit(F, T2, { dmg: 3 }, tipX); F.data.tip = 0; F.mf = 26; return; }
          G.capture(F, T2, { dmg: 3, sfx: 'web_hit' });
          return;
        }
      }
    },
    end: (F) => { F.line = null; },
  },
  uspecial: {
    name: 'Web Zip', frames: 32, noGrav: true, helpless: true, ledgeGrab: true, offEdge: true,
    hit: [{ f: [10, 24], x: 0, y: -30, r: 11, dmg: 3.5, ang: 80, bkb: 55, kbg: 40, rehit: 8, fx: 'web' }],
    anim: [[0, anims.squat()], [5, { t: 0.0, sF: 3.0, eF: 0.0, gF: 1, sB: 0.4, eB: 1.6, hF: 0.9, kF: -1.5, hB: -0.1, kB: -1.0 }, 'snap'], [10, { t: 0.0, sF: 3.0, eF: 0.0, gF: 1, sB: -0.6, eB: 1.2, hF: 1.2, kF: -1.8, hB: 0.4, kB: -1.6 }], [26, { t: 0.1, sF: 2.9, eF: 0.2, gF: 1, sB: -0.8, eB: 1.0, hF: 0.6, kF: -1.0, hB: -0.2, kB: -0.9 }], [30, anims.rise()]],
    start: (F) => { F.data.d = zipDir(F.in, F); F.vx *= 0.3; F.vy = 0; },
    on: (F, f, G) => {
      // the aim locks on frame 4: press up + special, then point where to zip
      if (f === 4) { const I = F.in; if (Math.abs(I.x) > 0.3 || Math.abs(I.y) > 0.3 || I.ax || I.ay) F.data.d = zipDir(I, F); }
      const d = F.data.d;
      if (f === 5) {
        F.data.ax = F.x + d[0] * 175; F.data.ay = F.y - 44 + d[1] * 175;
        // aimed near a ledge: the web sticks to the ledge so the zip lands you on it
        let best = null, bestA = 0.5;
        for (const L of G.stage.ledges) {
          const off = L.side * (F.S.width * 0.5 + 5);
          const lx = L.x + off - F.x, ly = L.y - (F.y - 44), ld = Math.hypot(lx, ly);
          if (ld > 205 || ld < 8) continue;
          const da = Math.abs(Math.atan2(ly, lx) - Math.atan2(d[1], d[0]));
          const a = Math.min(da, Math.PI * 2 - da);
          if (a < bestA) { bestA = a; best = [L.x + off, L.y]; }
        }
        if (best) { F.data.ax = best[0]; F.data.ay = best[1]; }
        G.sfx('web_zip', F);
      }
      if (f < 5) { F.vx *= 0.8; F.vy = 0; return; }
      const hx = F.x + d[0] * 6, hy = F.y - 44;
      const ext = Math.min(1, (f - 4) / 5);
      F.line = [hx, hy, hx + (F.data.ax - hx) * ext, hy + (F.data.ay - hy) * ext];
      if (f >= 9 && f <= 28) {
        const dx = F.data.ax - F.x, dy = F.data.ay - (F.y - 44), dist = Math.hypot(dx, dy);
        if (dist < 10) { F.vx *= 0.5; F.vy *= 0.5; F.mf = Math.max(F.mf, 29); }
        else { const sp = Math.min(12.5, dist * 0.38 + 5); F.vx = dx / dist * sp; F.vy = dy / dist * sp; }
        if (f % 3 === 0) G.fx('speedline', F.x, F.y - 30, { a: Math.atan2(F.vy, F.vx) });
      }
      if (f >= 29) { F.line = null; F.vx *= 0.82; F.vy = F.vy * 0.6 + 0.2; }
    },
    end: (F) => { F.line = null; F.vy = Math.max(F.vy, -4); },
  },
  dspecial: {
    name: 'Web Trap', frames: 34, drift: 0.6,
    anim: [[0, {}], [8, { t: -0.2, sF: -0.4, eF: 1.8, gF: 1, sB: 0.3, eB: 1.8 }], [12, { t: 0.6, sF: 1.1, eF: 0.1, gF: 1, sB: 0.3, eB: 1.9, hF: 1.0, kF: -1.6, hB: -0.3, kB: -0.6 }, 'snap'], [34, {}]],
    on: (F, f, G) => {
      if (f === 12) {
        G.spawnProj(F, 'webtrap', { x: F.x + F.facing * 18, y: F.y - 26, vx: F.facing * 4.2, vy: F.grounded ? -2.4 : 1.5, r: 6, life: 520 });
        G.sfx('web_shoot', F, { pitch: 0.8 });
      }
    },
  },
  super: {
    name: 'Web Barrage', frames: 120, noGrav: true, offEdge: true,
    armor: { f: [1, 24], dmg: 99 },
    hit: [{ f: [2, 24], x: 14, y: -30, r: 18, cmd: true, dmg: 4, sfx: 'web_hit' }],
    anim: [[0, anims.dash()], [24, anims.dash()], [30, {}]],
    start: (F) => { F.data.hits = 0; F.vy = 0; F.data.sx = F.x; F.data.g = F.grounded; },
    onCapture: (F, T, G) => { F.mf = 30; F.vx = 0; F.vy = 0; T.x = F.x + F.facing * 24; T.y = F.y; G.fx('webburst', T.x, T.y - 30, { dir: F.facing, pal: F.pal }); },
    on: (F, f, G) => {
      const T = F.data.victim;
      const M = G.stage.main;
      const pastEdge = F.data.g && (F.facing > 0 ? F.x + 10 > M.x2 - 4 : F.x - 10 < M.x1 + 4);
      if (!T && f <= 24 && (Math.abs(F.x - F.data.sx) > 175 || pastEdge)) { F.mf = 100; F.vx = 0; return; }
      if (f <= 24 && !T) { F.vx = F.facing * 9; F.vy = 0; if (f % 2 === 0) G.fx('speedline', F.x, F.y - 30, { a: F.facing > 0 ? 0 : Math.PI }); return; }
      if (f === 25 && !T) { F.mf = 100; F.vx *= 0.3; return; }
      if (!T) { F.vx *= 0.85; return; }
      F.vx = 0; F.vy = 0;
      T.x = F.x + F.facing * 24; T.y = F.y; T.state = 'captured'; T.sf = Math.min(T.sf, 100);
      if (f >= 32 && f <= 86 && (f - 32) % 6 === 0) {
        F.data.hits++;
        G.pummel(F, T, 2);
        G.fx('spark_web', T.x + (Math.random() - 0.5) * 12, T.y - 20 - Math.random() * 20, { tier: 1, c: '#ffffff' });
        G.sfx(F.data.hits % 2 ? 'hit_m' : 'kick', F, { pitch: 1 + F.data.hits * 0.03 });
        G.shake(2);
      }
      if (f === 94) {
        G.throwHit(F, T, { dmg: 14, ang: 40, bkb: 78, kbg: 68, fx: 'web', final: true, sfx: 'hit_xl' });
        G.fx('webburst', F.x + F.facing * 30, F.y - 30, { dir: F.facing, pal: F.pal });
        G.shake(8);
      }
    },
    animFn: (F, f) => {
      if (f < 30 || f > 100) return null;
      const k = Math.floor((f - 30) / 6) % 4;
      return [
        { t: 0.35, sF: 1.55, eF: 0.05, sB: 0.2, eB: 2.0, hF: 0.6, kF: -0.8, hB: -0.5, kB: -0.3 },
        { t: 0.35, sB: 1.6, eB: 0.05, sF: 0.3, eF: 2.1, hF: 0.6, kF: -0.8, hB: -0.5, kB: -0.3 },
        { t: -0.4, h: 0.2, hF: 1.5, kF: -0.05, sF: -0.4, eF: 1.0, sB: 0.9, eB: 1.5, hB: -0.2, kB: -0.3 },
        { t: -0.2, hF: 2.6, kF: -0.2, sF: -0.6, eF: 1.0, sB: 0.5, eB: 1.3, hB: -0.2, kB: -0.3 },
      ][k];
    },
  },
};
function moveKeyHold() { return { t: 0.3, sF: 1.5, eF: 0.4, gF: 1, sB: 1.3, eB: 0.5, gB: 1, hF: 0.6, kF: -0.8, hB: -0.5, kB: -0.3 }; }
function backToGrab(F) { const T = F.data.victim; if (T && T.grabbedBy === F) { F.state = 'grabbing'; F.sf = 7; F.move = null; F.moveId = ''; F.grabbing = T; } }

// ---- projectiles ----
const projectiles = {
  webshot: {
    max: 3, color: '#eef8ff', power: 1,
    hit: { dmg: 3.5, ang: 50, bkb: 22, kbg: 25, fx: 'web', sfx: 'web_hit' },
    update(p) { p.x += p.vx; p.y += p.vy; p.vx *= 0.995; },
    onHit(p, T, G) { T.webbed = 50; p.dead = true; G.fx('webburst', p.x, p.y, { dir: Math.sign(p.vx), pal: p.pal ?? 0, small: true }); },
    init(p, F) { p.pal = F.pal; },
    draw(R, p) {
      const c = PALS[p.pal % PALS.length].web;
      const s = R.s;
      const x = R.X(p.x), y = R.Y(p.y), dir = Math.sign(p.vx) || 1;
      // trailing strands
      for (let i = 1; i <= 3; i++) R.ctx.fillStyle = c, R.ctx.fillRect(x - dir * Math.round((5 + i * 3) * s), y + (i % 2 ? -1 : 1) * Math.round(s), Math.max(1, Math.round(2 * s)), Math.max(1, Math.round(s)));
      R.disc(p.x, p.y, 4.6, '#1d2340');
      R.disc(p.x, p.y, 3.6, c);
      const a = p.t * 0.4;
      for (let k = 0; k < 4; k++) R.line(p.x, p.y, p.x + Math.cos(a + k * 1.57) * 6.5, p.y + Math.sin(a + k * 1.57) * 6.5, c, 1);
      R.ctx.fillStyle = '#ffffff'; R.ctx.fillRect(x - Math.round(s), y - Math.round(2 * s), Math.max(1, Math.round(s)), Math.max(1, Math.round(s)));
    },
  },
  webtrap: {
    max: 1, color: '#eef8ff', power: 1, reflect: false, pierce: true, solid: false,
    hit: { dmg: 3, ang: 0, bkb: 0, kbg: 0 },
    init(p, F) { p.pal = F.pal; p.set = false; },
    update(p, G) {
      if (!p.set) {
        p.vy = Math.min(p.vy + 0.32, 7); p.x += p.vx; p.y += p.vy;
        const st = G.stage;
        const plats = [st.main, ...st.plats];
        for (const P of plats) {
          if (p.x > P.x1 + 4 && p.x < P.x2 - 4 && p.y >= P.y && p.y - p.vy <= P.y + 1) { p.set = true; p.y = P.y; p.vx = p.vy = 0; p.r = 13; p.t = 0; p.life = 480; G.sfx('web_trap', null, {}); G.fx('webburst', p.x, p.y - 2, { dir: 0, pal: p.pal, small: true }); break; }
        }
      }
      return true;
    },
    touch(p, T, G) {
      if (!p.set) return false;
      if (T.state === 'trapped' || !T.grounded) return false;
      T.setState('trapped'); T.trapped = 70; T.vx = 0; T.percent = Math.min(999, T.percent + 3 * G.rules.ratio);
      T.x = p.x;
      G.sfx('web_trap', T); G.fx('webburst', p.x, p.y - 20, { dir: 0, pal: p.pal });
      p.dead = true;
      return true;
    },
    draw(R, p) {
      const c = PALS[p.pal % PALS.length].web;
      if (!p.set) { R.disc(p.x, p.y, 5, '#1d2340'); R.disc(p.x, p.y, 4, c); R.line(p.x - 5, p.y, p.x + 5, p.y, '#9fb0d0', 1); return; }
      const fade = p.life - p.t < 60 && Math.floor(p.t / 4) % 2 === 0;
      if (fade) return;
      const w = 15;
      for (let k = -3; k <= 3; k++) R.line(p.x, p.y - 2, p.x + k * 5, p.y, c, 1);
      R.line(p.x - w, p.y - 1, p.x + w, p.y - 1, c, 1);
      R.line(p.x - w * 0.6, p.y - 3, p.x + w * 0.6, p.y - 3, c, 1);
      R.disc(p.x, p.y - 2, 2, '#ffffff');
    },
  },
};

// ---- drawing ----
function draw(buf, J, Pz, vis, pi) {
  const M = mats(pi);
  const { f, up, fw, hu, hf } = frames(J);
  // sneaker: canvas upper, pale toe cap, glowing sole
  const shoe = (kn, an, to, up1, cap, sole, g) => {
    const d = norm(sub(to, an)), dn = rot(d, f * Math.PI / 2);
    buf.capsule(...add(add(an, d, -1.4), dn, 1.5), ...add(add(to, d, 0.6), dn, 1.1), 1.5, 1.3, sole, { group: g });
    buf.capsule(...lerpP(kn, an, 0.8), ...an, 3.1, 2.9, up1, { group: g });
    buf.capsule(...an, ...to, 2.7, 1.9, up1, { group: g });
    buf.ellipse(...add(to, d, -0.2), 2.1, 1.7, Math.atan2(d[1], d[0]), cap, { group: g });
  };
  // scarf tail behind everything, notched at the end
  if (vis && vis.chain) {
    const C = vis.chain, n = C.length;
    for (let i = 0; i < n - 1; i++) buf.capsule(C[i][0], C[i][1], C[i + 1][0], C[i + 1][1], 2.5 - i * 0.15, 2.4 - i * 0.15, i % 2 ? M.scarf : M.scarfB, { group: 40 });
    const a = C[n - 1], d = norm(sub(a, C[n - 2])), q = perp(d);
    buf.poly([...add(a, q, 2), ...add(add(a, d, 4.5), q, 2.6), ...add(a, d, 1.6), ...add(add(a, d, 4), q, -2.6), ...add(a, q, -2)], M.scarf, { group: 40 });
  }
  // back arm: baggy sleeve, cuff, spinner bracelet
  buf.capsule(...J.shB, ...J.elB, 3.1, 2.9, M.suitB, { group: 1 });
  buf.capsule(...J.elB, ...lerpP(J.elB, J.haB, 0.66), 3.1, 3.0, M.suitB, { group: 2 });
  buf.capsule(...lerpP(J.elB, J.haB, 0.68), ...lerpP(J.elB, J.haB, 0.84), 2.5, 2.4, M.metal, { group: 2 });
  hand(buf, J.elB, J.haB, Pz.gB, 2.6, M.gloveB, 2);
  // back leg
  buf.capsule(...J.hipB, ...J.knB, 4.1, 3.5, M.pantsB, { group: 3 });
  buf.capsule(...J.knB, ...lerpP(J.knB, J.anB, 0.82), 3.5, 3.1, M.pantsB, { group: 4 });
  shoe(J.knB, J.anB, J.toB, M.bootB, M.suitB, M.accentB, 4);
  // hips, then the hoodie: lime hem, zip, kangaroo pocket
  buf.ellipse(J.pel[0], J.pel[1], 5.2, 4.2, J.angT * f, M.pants, { group: 5 });
  const tid = buf.capsule(...add(J.pel, up, 1.6), ...add(J.chest, up, -0.5), 5.5, 6.6, M.suit, { group: 6 });
  const hem = add(J.pel, up, 0.2);
  buf.paint(...add(hem, fw, -5), ...add(hem, fw, 5), 0.9, M.accentC, tid);
  const z = (k, w) => add(add(J.pel, up, k), fw, w);
  buf.paint(...z(1.5, 3.4), ...z(13, 4.4), 0.45, M.dark, tid);
  buf.paint(...z(2.8, -3.2), ...z(6.4, -1.2), 0.45, M.hood.t[0], tid); buf.paint(...z(6.4, -1.2), ...z(6.4, 2.6), 0.45, M.hood.t[0], tid);
  // emblem: a little hexagon web
  const em = add(add(J.chest, fw, 1.2), up, -3.4);
  for (let k = 0; k < 6; k++) {
    const a0 = k * Math.PI / 3 + J.angT * f, a1 = a0 + Math.PI / 3;
    buf.paint(em[0] + Math.cos(a0) * 2.6, em[1] + Math.sin(a0) * 2.6, em[0] + Math.cos(a1) * 2.6, em[1] + Math.sin(a1) * 2.6, 0.5, M.acc, tid);
  }
  buf.dot(em[0], em[1], M.acc);
  // front leg: cargo pants with a pocket and a stripe
  buf.capsule(...J.hipF, ...J.knF, 4.4, 3.7, M.pants, { group: 7, pat: (t, v) => (v > 0.66 ? M.accentC : -1) });
  buf.paint(...add(lerpP(J.hipF, J.knF, 0.5), fw, -0.6), ...add(lerpP(J.hipF, J.knF, 0.78), fw, -0.6), 1.5, M.pants.t[1]);
  buf.capsule(...J.knF, ...lerpP(J.knF, J.anF, 0.82), 3.7, 3.2, M.pants, { group: 8 });
  buf.ellipse(...J.knF, 2.7, 2.5, 0, M.glove, { group: 8 });
  shoe(J.knF, J.anF, J.toF, M.boot, M.suit, M.accent, 8);
  // scarf wrap
  const nk = add(J.neck, up, -0.6);
  buf.ellipse(nk[0], nk[1], 5.4, 3.3, J.angT * f, M.scarf, { group: 9 });
  buf.paint(...add(nk, fw, -4), ...add(add(nk, fw, 4), up, -0.8), 0.45, M.accentCB);
  // the hood: deep, with a drooping point and a lit rim around the face
  const Hc = J.head, at = (x, y) => add(add(Hc, hf, x), hu, y);
  buf.poly([...at(-1, 7), ...at(-6.4, 5.4), ...at(-11.6, 0.6), ...at(-10.2, -2.4), ...at(-5.8, -3.2)], M.hood, { group: 10, grad: 0.8 });
  buf.ellipse(Hc[0], Hc[1], 6.9, 7.2, J.angH * f, M.hood, { group: 10 });
  const fr = at(1.9, -0.5); buf.ellipse(fr[0], fr[1], 5.3, 6.0, J.angH * f, M.suit, { group: 10 });
  const fc = at(2.6, -0.7); buf.ellipse(fc[0], fc[1], 4.3, 5.1, J.angH * f, M.mask, { group: 11 });
  // mouth guard
  buf.paint(...at(3.2, -3.6), ...at(5.8, -3.2), 0.5, M.accentC);
  // round goggles on a strap
  buf.paint(...at(1.5, 1.4), ...at(-6, 1.0), 0.8, M.strap);
  const g2 = at(1.3, 1.5); buf.ellipse(g2[0], g2[1], 2.1, 2.7, J.angH * f, M.rim, { group: 12 }); buf.ellipse(g2[0], g2[1], 1.4, 1.9, J.angH * f, M.gog, { group: 12 });
  const g = at(4.9, 1.2); buf.ellipse(g[0], g[1], 3.0, 3.4, J.angH * f, M.rim, { group: 13 }); buf.ellipse(g[0] + hf[0] * 0.3, g[1] + hf[1] * 0.3, 2.2, 2.6, J.angH * f, M.gog, { group: 13 });
  buf.dot(g[0] - 0.8 * f, g[1] - 1.1, hexToU32('#ffffff'));
  if (vis) vis.glows.push([g[0], g[1], 5, M.pal.gog, 0.22]);
  // front arm with its spinner
  buf.capsule(...J.shF, ...J.elF, 3.3, 3.0, M.suit, { group: 14 });
  buf.capsule(...J.elF, ...lerpP(J.elF, J.haF, 0.66), 3.2, 3.1, M.suit, { group: 15, pat: (t, v) => (v < -0.6 || t > 0.9 ? M.accentC : -1) });
  buf.capsule(...lerpP(J.elF, J.haF, 0.7), ...lerpP(J.elF, J.haF, 0.86), 2.7, 2.6, M.metal, { group: 15 });
  hand(buf, J.elF, J.haF, Pz.gF, 2.8, M.glove, 15);
  const kn = add(J.haF, norm(sub(J.haF, J.elF)), 1.6); buf.dot(kn[0], kn[1], M.acc);
}

export const webdude = {
  id: 'webdude',
  name: 'Web Dude',
  tagline: 'Web-slinging acrobat. Fast, floaty, tricky.',
  palettes: PALS,
  dims: D,
  base: BASE,
  anims,
  moves,
  projectiles,
  draw,
  hitColor: '#c4f53d',
  energy: '#eef8ff',
  chain: { n: 5, seg: 3.2, anchor: 'neck', back: 3, grav: 0.3, width: 2.6 },
  ai: { recover: 'zip', superRange: 150, zone: [110], side: [70, 165], link: [150, 34] },
  tauntFrames: 60,
  tauntSfx: 'taunt_wd',
  stats: {
    walk: 2.3, dash: 5.2, run: 4.9, dashFrames: 9, groundFric: 0.55, airSpeed: 3.3, airAccel: 0.32, airFric: 0.07,
    gravity: 0.5, maxFall: 7.2, ffFall: 11, jumpSquat: 3, fullHop: 10.7, shortHop: 6.9, djump: 10.1, airJumps: 2,
    weight: 88, width: 14, height: 56, hurtR: 8, ledgeX: 9, shieldR: 25, shieldY: 0.5, rollDist: 78, rollFrames: 28, sfxPitch: 1.12,
  },
  moveList: [
    ['Jab', 'Attack (x3)'], ['Side Kick', 'Side + Attack'], ['Flip Kick', 'Up + Attack'], ['Leg Sweep', 'Down + Attack'],
    ['Web Burst', 'Side smash'], ['Handspring Kick', 'Up smash'], ['Split Kick', 'Down smash'],
    ['Web Shot', 'Special'], ['Web Yank', 'Side + Special: pull them in'], ['Web Zip', 'Up + Special: zip anywhere (aim it)'], ['Web Trap', 'Down + Special: sticky net'],
    ['Web Barrage', 'Super (meter full): Attack + Special or the Super key'],
  ],
};
