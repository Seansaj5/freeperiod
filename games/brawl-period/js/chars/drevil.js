// DR. EVIL — a towering armored tyrant. Original design: gunmetal plate armor with gold trim, a crowned helm
// with a glowing visor slit, a crimson cape, a magenta energy core and plasma gauntlets, jet boots.
import { mixHex } from '../util.js';
import { mat } from '../raster.js';
import { hexToU32 } from '../util.js';
import { add, lerpP, frames, hand, strip, rot, norm, sub, perp } from './common.js';

const PALS = [
  { name: 'Tyrant', armor: '#5d6679', under: '#25222e', trim: '#e8b23a', cape: '#93203f', capeIn: '#3d0b1c', energy: '#ff3df2', visor: '#ff4040' },
  { name: 'Obsidian', armor: '#34303f', under: '#17151d', trim: '#a184ff', cape: '#43207a', capeIn: '#1b0d33', energy: '#9a5bff', visor: '#d2a6ff' },
  { name: 'Ivory', armor: '#d6d0c2', under: '#3a3646', trim: '#e8b23a', cape: '#2b4ca3', capeIn: '#101f4a', energy: '#3de6ff', visor: '#3de6ff' },
  { name: 'Bronze', armor: '#8c5c31', under: '#2a1d16', trim: '#ffd56a', cape: '#1f5c55', capeIn: '#0b2724', energy: '#ff7b2e', visor: '#ffb02e' },
];

const cache = new Map();
function mats(pi) {
  let M = cache.get(pi);
  if (M) return M;
  const p = PALS[pi % PALS.length];
  M = {
    armor: mat(p.armor, { spec: '#ffffff', lift: 0.42 }), armorB: mat(p.armor, { bias: -0.5 }),
    face: mat(p.armor, { lift: 0.55, bias: 0.25, spec: '#ffffff' }),
    under: mat(p.under), underB: mat(p.under, { bias: -0.4 }),
    trim: mat(p.trim, { spec: '#fff8e0', lift: 0.5 }), trimB: mat(p.trim, { bias: -0.45 }),
    cape: mat(p.cape, { dither: 0.6 }), capeIn: mat(p.capeIn),
    energy: mat(p.energy, { emit: true, tones: [p.energy, p.energy, p.energy, '#ffffff'] }),
    seam: hexToU32(mixHex(p.armor, '#160c2c', 0.62)), visor: hexToU32(p.visor), visorHi: hexToU32('#ffffff'), en: hexToU32(p.energy), trimC: hexToU32(p.trim),
    pal: p,
  };
  cache.set(pi, M);
  return M;
}

const D = { thigh: 15, shin: 15.5, torso: 19, neck: 2.4, headR: 7.2, upper: 12.5, fore: 12.5, footLen: 7.6, footR: 3.1, hipW: 2.2, shW: 2.6, shDrop: 3.6 };
const BASE = { t: 0.06, h: 0.08, sF: 0.5, eF: 1.0, gF: 1, sB: -0.12, eB: 0.4, hF: 0.28, kF: -0.3, hB: -0.24, kB: -0.12, fF: 0, fB: 0 };
const P = (o) => ({ ...BASE, ...o });

const anims = {
  idle: (t) => P({ t: 0.06 + Math.sin(t * 0.05) * 0.02, h: 0.08 + Math.sin(t * 0.05 + 1) * 0.02, sF: 0.5 + Math.sin(t * 0.05) * 0.05, eF: 1.0 + Math.sin(t * 0.1) * 0.05, y: Math.sin(t * 0.1) * 0.6 }),
  walk: (ph) => {
    const s = Math.sin(ph), c = Math.cos(ph);
    return P({ t: 0.08, hF: s * 0.45, kF: -0.15 - Math.max(0, -c) * 0.7, hB: -s * 0.45, kB: -0.15 - Math.max(0, c) * 0.7, sF: 0.3 - s * 0.2, eF: 0.7, sB: -0.1 + s * 0.2, eB: 0.4, y: -Math.abs(c) * 1.4 });
  },
  // hover glide on the jet boots
  run: (ph) => P({ t: 0.35, h: -0.15, hF: 0.25, kF: -0.55, hB: -0.3, kB: -0.6, fF: 0.9, fB: 1.0, sF: -0.4 + Math.sin(ph * 0.5) * 0.05, eF: 0.5, sB: -0.7, eB: 0.4, y: -6 + Math.sin(ph * 0.5) * 1.2 }),
  dash: () => P({ t: 0.45, h: -0.2, hF: 0.4, kF: -0.7, hB: -0.4, kB: -0.6, fF: 0.9, fB: 1.0, sF: -0.6, eF: 0.5, sB: -0.8, eB: 0.4, y: -5 }),
  skid: () => P({ t: -0.2, hF: 0.7, kF: -0.3, hB: -0.3, kB: -0.6, sF: 1.3, eF: 0.4, sB: 0.6, eB: 0.6 }),
  crouch: () => P({ t: 0.42, h: -0.15, sF: 0.9, eF: 1.2, sB: 0.4, eB: 1.0, hF: 1.4, kF: -2.3, hB: 0.5, kB: -1.9, fF: 0.1, fB: 0.3 }),
  squat: () => P({ t: 0.3, hF: 1.0, kF: -1.8, hB: 0.3, kB: -1.5, sF: 0.1, eF: 0.8, sB: -0.4, eB: 0.6 }),
  rise: () => P({ t: 0.0, h: -0.1, sF: 1.0, eF: 0.6, sB: -0.6, eB: 0.5, hF: 0.7, kF: -1.3, hB: -0.1, kB: -0.8, fF: 0.9, fB: 1.0 }),
  fall: () => P({ t: 0.06, h: 0.1, sF: 1.3, eF: 0.5, sB: -1.2, eB: 0.4, hF: 0.3, kF: -0.4, hB: -0.25, kB: -0.6, fF: 1.0, fB: 1.1 }),
  // jet-boot burst double jump
  djump: [[0, { t: -0.05, h: -0.25, sF: 2.3, eF: 0.3, sB: -1.5, eB: 0.2, hF: 0.1, kF: -0.1, hB: -0.1, kB: -0.1, fF: 1.3, fB: 1.3 }], [10, { t: 0.0, sF: 2.0, eF: 0.4, sB: -1.4, eB: 0.3, hF: 0.4, kF: -0.9, hB: -0.1, kB: -0.6, fF: 1, fB: 1 }], [24, { t: 0.06, h: 0.1, sF: 1.3, eF: 0.5, sB: -1.2, eB: 0.4, hF: 0.3, kF: -0.4, hB: -0.25, kB: -0.6, fF: 1.0, fB: 1.1 }]],
  shield: () => P({ t: 0.15, h: 0.05, sF: 1.5, eF: 1.9, gF: 1, sB: 1.2, eB: 2.0, hF: 0.55, kF: -0.8, hB: -0.35, kB: -0.4 }),
  ledge: (t) => P({ t: 0.05, h: -0.3, sF: 3.05, eF: 0.15, gF: 1, sB: 2.95, eB: 0.2, gB: 1, hF: 0.2 + Math.sin(t * 0.05) * 0.08, kF: -0.4, hB: -0.1, kB: -0.3, fF: 1, fB: 1.1 }),
  taunt: [[0, P({})], [10, { t: -0.15, h: -0.45, sF: 0.5, eF: 2.6, sB: 0.6, eB: 2.5, gF: 0, gB: 0 }], [20, { t: -0.25, h: -0.6, sF: 0.5, eF: 2.6, sB: 0.6, eB: 2.5 }], [30, { t: -0.15, h: -0.4, sF: 0.5, eF: 2.6, sB: 0.6, eB: 2.5 }], [40, { t: -0.25, h: -0.6, sF: 0.5, eF: 2.6, sB: 0.6, eB: 2.5 }], [58, { t: 0.1, h: 0.1, sF: 2.4, eF: 0.2, gF: 1, sB: -0.3, eB: 0.4 }, 'snap'], [70, P({})]],
  victory: (t) => P({ t: -0.05, h: -0.25 + Math.sin(t * 0.04) * 0.03, sF: 2.6, eF: 0.3, gF: 1, sB: 0.5, eB: 2.4, gB: 0, hF: 0.2, kF: -0.15, hB: -0.25, kB: -0.1 }),
};

const elec = 'elec';
const moves = {
  jab1: {
    name: 'Backhand', frames: 20, chain: { next: 'jab2', from: 7, to: 18 }, iasa: 17, lunge: [2, 2.4],
    hit: [{ f: [4, 6], x: 23, y: -46, r: 10.5, dmg: 3.5, ang: 18, bkb: 18, kbg: 26, fkb: 24, stun: 4 }, { f: [4, 6], x: 9, y: -44, r: 8, dmg: 3.5, ang: 18, bkb: 18, kbg: 26, fkb: 24, stun: 4 }],
    anim: [[0, { t: 0.0, sF: -0.3, eF: 2.0, gF: 0 }], [5, { t: 0.25, sF: 1.45, eF: 0.25, gF: 0, sB: -0.3, eB: 0.5 }, 'snap'], [9, { t: 0.22, sF: 1.4, eF: 0.3, gF: 0 }], [20, {}]],
    trail: { j: 'haF', f: [4, 6] }, sfx: [[4, 'whoosh_m', { pitch: 0.8 }]],
  },
  jab2: {
    name: 'Plasma Palm', frames: 32, lunge: [3, 2.8],
    hit: [{ f: [6, 8], x: 27, y: -45, r: 13, dmg: 7, ang: 40, bkb: 44, kbg: 86, fx: elec }, { f: [6, 8], x: 10, y: -44, r: 9, dmg: 6, ang: 42, bkb: 42, kbg: 80, fx: elec }],
    anim: [[0, { t: 0.1, sB: -0.5, eB: 1.6, sF: 0.6, eF: 1.0 }], [6, { t: 0.38, sB: 1.55, eB: 0.05, gB: 1, sF: 0.1, eF: 1.3, hF: 0.6, kF: -0.6, hB: -0.5, kB: -0.1 }, 'snap'], [14, { t: 0.35, sB: 1.5, eB: 0.1, gB: 1, sF: 0.1, eF: 1.3 }], [34, {}]],
    on: (F, f, G) => { if (f === 6) G.fx('plasmapop', F.x + F.facing * 30, F.y - 45, { pal: F.pal, r: 10 }); },
    sfx: [[5, 'plasma_fire', { vol: 0.6, pitch: 1.3 }]],
  },
  ftilt: {
    name: 'Gauntlet Thrust', frames: 31, iasa: 27, lunge: [4, 3.2],
    hit: [{ f: [8, 11], x: 31, y: -42, r: 11, dmg: 10.5, ang: 36, bkb: 28, kbg: 86, sfx: 'hit_m' }, { f: [8, 11], x: 15, y: -42, r: 9, dmg: 9, ang: 38, bkb: 27, kbg: 82, sfx: 'hit_m' }],
    anim: [[0, {}], [6, { t: -0.2, sF: -0.9, eF: 1.9, gF: 0, sB: 0.3, eB: 0.6 }], [9, { t: 0.38, sF: 1.57, eF: 0.0, gF: 0, sB: -0.7, eB: 0.4, hF: 0.8, kF: -0.6, hB: -0.6, kB: -0.1 }, 'snap'], [16, { t: 0.35, sF: 1.55, eF: 0.05, gF: 0 }], [32, {}]],
    trail: { j: 'haF', f: [8, 11] }, sfx: [[7, 'whoosh_m', { pitch: 0.8 }]],
  },
  utilt: {
    name: 'Arc Orb', frames: 33, iasa: 29, lunge: [3, 2.2],
    hit: [{ f: [7, 10], x: 20, y: -52, r: 15, dmg: 8, ang: 88, bkb: 34, kbg: 70, fx: elec }, { f: [11, 15], x: 4, y: -80, r: 15, dmg: 8, ang: 90, bkb: 34, kbg: 70, fx: elec }],
    anim: [[0, {}], [5, { t: 0.2, sF: 0.8, eF: 0.6 }], [9, { t: 0.0, sF: 2.1, eF: 0.3, gF: 1 }, 'snap'], [12, { t: -0.2, sF: 3.0, eF: 0.15, gF: 1 }], [16, { t: -0.3, sF: 3.5, eF: 0.15, gF: 1 }], [36, {}]],
    on: (F, f, G) => { if (f === 9 || f === 12) G.fx('plasmapop', F.x + F.facing * (f === 9 ? 20 : 4), F.y - (f === 9 ? 64 : 82), { pal: F.pal, r: 9 }); },
    trail: { j: 'haF', f: [8, 15], energy: true }, sfx: [[7, 'elec', { vol: 0.5 }]],
  },
  dtilt: {
    name: 'Low Sweep', frames: 24, ground: 'all', iasa: 21, lunge: [3, 2.2],
    hit: [{ f: [6, 9], x: 26, y: -8, r: 11, dmg: 7, ang: 80, bkb: 30, kbg: 44 }, { f: [6, 9], x: 12, y: -9, r: 8, dmg: 7, ang: 80, bkb: 30, kbg: 44 }],
    anim: [[0, anims.crouch()], [7, { t: 0.5, h: -0.2, hF: 1.5, kF: -0.05, fF: 0.0, hB: 0.95, kB: -2.35, sF: 0.9, eF: 0.4, sB: 1.4, eB: 0.5 }, 'snap'], [12, { t: 0.5, hF: 1.45, kF: -0.1, hB: 0.95, kB: -2.35, sF: 0.9, eF: 0.4, sB: 1.4, eB: 0.5 }], [26, anims.crouch()]],
    trail: { j: 'toF', f: [6, 9] }, sfx: [[6, 'whoosh_m', { pitch: 0.8 }]],
  },
  dashattack: {
    name: 'Shoulder Charge', frames: 38, fric: 0.3,
    hit: [{ f: [6, 11], x: 16, y: -40, r: 14, dmg: 11, ang: 50, bkb: 52, kbg: 68, sfx: 'hit_l' }, { f: [12, 18], x: 14, y: -38, r: 12, dmg: 8, ang: 60, bkb: 44, kbg: 58 }],
    start: (F) => { F.vx = F.facing * 6.6; },
    anim: [[0, anims.dash()], [6, { t: 0.6, h: -0.25, sF: -0.4, eF: 1.9, sB: -0.7, eB: 1.6, hF: 0.9, kF: -1.1, hB: -0.6, kB: -0.3 }, 'snap'], [20, { t: 0.55, sF: -0.4, eF: 1.8, sB: -0.7, eB: 1.5, hF: 0.9, kF: -1.1, hB: -0.6, kB: -0.3 }], [40, {}]],
    sfx: [[5, 'rush']],
  },
  fsmash: {
    name: 'Plasma Cannon', frames: 53, charge: 10, kind: 'smash', lunge: [12, 3.4],
    hit: [{ f: [16, 19], x: 31, y: -44, r: 16, dmg: 18, ang: 36, bkb: 36, kbg: 71, fx: elec, sfx: 'hit_xl' }, { f: [16, 19], x: 12, y: -44, r: 11, dmg: 16, ang: 38, bkb: 34, kbg: 70, fx: elec, sfx: 'hit_l' }, { f: [16, 19], x: 54, y: -44, r: 10, dmg: 14, ang: 38, bkb: 32, kbg: 85, fx: 'plasma' }],
    anim: [[0, {}], [10, { t: -0.35, h: 0.1, sF: -1.2, eF: 1.7, gF: 1, sB: 0.6, eB: 1.2, hF: 0.5, kF: -0.7, hB: -0.55, kB: -0.2 }, 'out'], [14, { t: -0.32, sF: -1.15, eF: 1.65, gF: 1 }], [17, { t: 0.42, sF: 1.57, eF: 0.0, gF: 1, sB: -0.5, eB: 0.6, hF: 0.9, kF: -0.9, hB: -0.75, kB: -0.1 }, 'snap'], [28, { t: 0.4, sF: 1.55, eF: 0.05, gF: 1 }], [54, {}]],
    on: (F, f, G) => {
      if (f === 16) { G.fx('blast', F.x + F.facing * 34, F.y - 45, { dir: F.facing, pal: F.pal, len: 40 }); G.sfx('plasma_fire', F); }
      if (f > 0 && f < 16 && f % 4 === 0) G.fx('gather', F.x + F.facing * 6, F.y - 46, { pal: F.pal });
    },
    sfx: [[14, 'whoosh_l', { pitch: 0.8 }]],
  },
  usmash: {
    name: 'Storm Pillar', frames: 53, charge: 8, kind: 'smash', lunge: [10, 2],
    hit: [{ f: [15, 22], x: 6, y: -84, r: 16, dmg: 17, ang: 90, bkb: 38, kbg: 78, fx: elec, sfx: 'hit_xl' }, { f: [15, 17], x: 10, y: -50, r: 11, dmg: 12, ang: 88, bkb: 40, kbg: 86, fx: elec }],
    anim: [[0, {}], [8, { t: 0.35, h: 0.2, sF: 0.6, eF: 1.2, gF: 1, sB: 0.4, eB: 1.3, gB: 1, hF: 0.9, kF: -1.4, hB: 0.1, kB: -1.0 }, 'out'], [15, { t: -0.15, h: -0.45, sF: 3.0, eF: 0.1, gF: 1, sB: 2.9, eB: 0.1, gB: 1, hF: 0.3, kF: -0.2, hB: -0.3, kB: -0.1 }, 'snap'], [26, { t: -0.12, h: -0.4, sF: 2.95, eF: 0.15, gF: 1, sB: 2.85, eB: 0.15, gB: 1 }], [54, {}]],
    on: (F, f, G) => { if (f === 15) { G.fx('pillar', F.x + F.facing * 6, F.y, { pal: F.pal }); G.sfx('elec', F, { pitch: 0.7 }); G.shake(3); } },
  },
  dsmash: {
    name: 'Quake Stomp', frames: 52, charge: 8, kind: 'smash', ground: 'all',
    hit: [{ f: [15, 17], x: 30, y: -8, r: 13, dmg: 15, ang: 28, bkb: 34, kbg: 80, sfx: 'hit_l' }, { f: [15, 17], x: -30, y: -8, r: 13, dmg: 15, ang: 28, bkb: 34, kbg: 80, back: true, sfx: 'hit_l' }],
    anim: [[0, {}], [8, { t: -0.1, h: -0.1, hF: 1.7, kF: -1.9, sF: 2.0, eF: 0.6, gF: 1, sB: -1.2, eB: 0.5 }, 'out'], [15, { t: 0.3, h: 0.2, hF: 0.45, kF: -0.5, hB: -0.5, kB: -0.3, sF: 0.9, eF: 0.5, sB: 0.7, eB: 0.6 }, 'snap'], [28, { t: 0.28, hF: 0.45, kF: -0.5, hB: -0.5, kB: -0.3 }], [52, {}]],
    on: (F, f, G) => { if (f === 15) { G.fx('quake', F.x, F.y, { pal: F.pal }); G.shake(5); G.sfx('hit_l', F, { pitch: 0.6 }); } },
  },
  nair: {
    name: 'Static Field', kind: 'air', frames: 40, land: 8, ac0: 4, ac1: 32,
    hit: [{ f: [6, 11], x: 0, y: -36, r: 19, dmg: 10, ang: 48, bkb: 30, kbg: 76, fx: elec, away: true }, { f: [12, 22], x: 0, y: -36, r: 17, dmg: 6, ang: 60, bkb: 26, kbg: 58, fx: elec, away: true }],
    anim: [[0, anims.rise()], [6, { t: 0.0, sF: 2.0, eF: 0.1, gF: 1, sB: -2.0, eB: 0.1, gB: 1, hF: 0.6, kF: -1.0, hB: -0.5, kB: -0.8 }, 'snap'], [20, { t: 0.0, sF: 1.9, eF: 0.15, gF: 1, sB: -1.9, eB: 0.15, gB: 1 }], [40, anims.fall()]],
    on: (F, f, G) => { if (f === 6) G.fx('field', F.x, F.y - 36, { pal: F.pal, r: 18 }); },
    sfx: [[7, 'elec', { vol: 0.7 }]],
  },
  fair: {
    name: 'Hammer Fist', kind: 'air', frames: 41, land: 11, ac0: 4, ac1: 36,
    hit: [{ f: [11, 15], x: 24, y: -34, r: 14, dmg: 13, ang: 40, bkb: 32, kbg: 84, sfx: 'hit_l' }, { f: [13, 15], x: 22, y: -14, r: 10, dmg: 15, ang: -60, bkb: 22, kbg: 85, sfx: 'hit_l' }],
    anim: [[0, anims.rise()], [8, { t: -0.25, sF: 3.0, eF: 0.4, gF: 0, sB: 2.6, eB: 0.5 }, 'out'], [12, { t: 0.45, sF: 1.0, eF: 0.1, gF: 0, sB: 0.9, eB: 0.2 }, 'snap'], [22, { t: 0.4, sF: 0.9, eF: 0.2 }], [44, anims.fall()]],
    trail: { j: 'haF', f: [12, 16] }, sfx: [[11, 'whoosh_l', { pitch: 0.8 }]],
  },
  bair: {
    name: 'Cape Lash', kind: 'air', frames: 34, land: 8, ac0: 4, ac1: 28,
    hit: [{ f: [8, 12], x: -26, y: -36, r: 14.5, dmg: 13, ang: 38, bkb: 32, kbg: 86, back: true, sfx: 'hit_l' }],
    anim: [[0, anims.fall()], [7, { t: -0.2, sB: 1.0, eB: 1.0, sF: 1.4, eF: 0.8 }], [10, { t: 0.45, sB: -2.0, eB: 0.1, gB: 0, sF: 0.6, eF: 1.0, hB: -1.3, kB: -0.3, hF: 0.5, kF: -1.0 }, 'snap'], [18, { t: 0.4, sB: -1.9, eB: 0.2 }], [36, anims.fall()]],
    on: (F, f, G) => { if (f === 9) F.capeWhip = 10; },
    trail: { j: 'haB', f: [8, 12] }, sfx: [[8, 'whoosh_l', { pitch: 0.75 }]],
  },
  uair: {
    name: 'Crown Orb', kind: 'air', frames: 34, land: 8, ac0: 4, ac1: 30,
    hit: [{ f: [7, 13], x: 4, y: -76, r: 15.5, dmg: 9, ang: 84, bkb: 32, kbg: 76, fx: elec }],
    anim: [[0, anims.rise()], [8, { t: -0.1, h: -0.4, sF: 3.1, eF: 0.15, gF: 1, sB: 2.85, eB: 0.25, gB: 1, hF: 0.8, kF: -1.4, hB: 0.0, kB: -0.8 }, 'snap'], [18, { t: -0.1, sF: 3.0, eF: 0.2, gF: 1, sB: 2.8, eB: 0.3, gB: 1 }], [38, anims.fall()]],
    on: (F, f, G) => { if (f === 8) G.fx('plasmapop', F.x + F.facing * 4, F.y - 82, { pal: F.pal, r: 13 }); },
    sfx: [[7, 'elec', { pitch: 1.2, vol: 0.7 }]],
  },
  dair: {
    name: 'Meteor Stomp', kind: 'air', frames: 43, land: 14, ac0: 4, ac1: 38,
    hit: [{ f: [14, 16], x: 2, y: 2, r: 13, dmg: 15, ang: -85, bkb: 26, kbg: 88, fx: 'fire', sfx: 'fire' }, { f: [17, 22], x: 2, y: -2, r: 12, dmg: 9, ang: 68, bkb: 32, kbg: 66, fx: 'fire' }],
    anim: [[0, anims.fall()], [12, { t: 0.1, hF: 1.5, kF: -2.3, hB: 1.25, kB: -2.1, sF: 2.1, eF: 0.6, sB: -1.8, eB: 0.6 }], [16, { t: 0.08, hF: 0.06, kF: -0.02, fF: 1.4, hB: -0.06, kB: -0.02, fB: 1.4, sF: 2.0, eF: 0.6, sB: -2.0, eB: 0.6 }, 'snap'], [26, { hF: 0.15, kF: -0.2, hB: -0.1, kB: -0.2 }], [46, anims.fall()]],
    on: (F, f, G) => { if (f >= 16 && f <= 22) G.fx('jetfire', F.x, F.y + 2, { pal: F.pal, n: 2 }); },
    sfx: [[15, 'jet_burst']],
  },
  grab: {
    name: 'Grab', frames: 34, kind: 'grab',
    hit: [{ f: [8, 9], x: 22, y: -43, r: 10, grab: true }],
    anim: [[0, {}], [8, { t: 0.38, sF: 1.55, eF: 0.15, gF: 1, sB: 1.0, eB: 0.6, hF: 0.7, kF: -0.7, hB: -0.6, kB: -0.1 }, 'snap'], [16, { t: 0.36, sF: 1.5, eF: 0.2, gF: 1 }], [34, {}]],
    sfx: [[6, 'whoosh_s', { pitch: 0.8 }]],
  },
  dashgrab: {
    name: 'Dash Grab', frames: 42, kind: 'grab', fric: 0.5,
    hit: [{ f: [10, 11], x: 27, y: -42, r: 11, grab: true }],
    anim: [[0, anims.dash()], [10, { t: 0.5, sF: 1.6, eF: 0.1, gF: 1, sB: 1.0, eB: 0.5, hF: 0.9, kF: -1.0, hB: -0.7, kB: -0.1 }, 'snap'], [22, { t: 0.45, sF: 1.5, eF: 0.2, gF: 1 }], [42, {}]],
    sfx: [[8, 'whoosh_s', { pitch: 0.8 }]],
  },
  pummel: {
    name: 'Voltage Squeeze', frames: 18,
    anim: [[0, hold()], [5, { ...hold(), t: 0.42, eF: 0.3 }, 'snap'], [18, hold()]],
    on: (F, f, G) => { if (f === 5) { G.pummel(F, F.data.victim, 1.8); G.fx('plasmapop', F.x + F.facing * 24, F.y - 40, { pal: F.pal, r: 6 }); } },
    end: (F) => backToGrab(F),
  },
  fthrow: {
    name: 'Point Blank', frames: 38,
    anim: [[0, hold()], [10, { t: -0.1, sF: 1.2, eF: 1.4, gF: 1 }], [13, { t: 0.4, sF: 1.57, eF: 0.0, gF: 1 }, 'snap'], [38, {}]],
    on: (F, f, G) => {
      const T = F.data.victim; if (!T) return;
      if (f === 13) { G.fx('blast', F.x + F.facing * 30, F.y - 42, { dir: F.facing, pal: F.pal, len: 24 }); G.throwHit(F, T, { dmg: 10, ang: 40, bkb: 70, kbg: 62, fx: elec, sfx: 'plasma_hit' }); }
    },
  },
  bthrow: {
    name: 'Tyrant Toss', frames: 40,
    anim: [[0, hold()], [12, { t: -0.3, sF: -0.4, eF: 0.4, gF: 1, sB: 0.6, eB: 0.8 }], [16, { t: -0.45, sF: -2.0, eF: 0.1, gF: 1, sB: -0.6, eB: 0.6 }, 'snap'], [40, {}]],
    on: (F, f, G) => {
      const T = F.data.victim; if (!T) return;
      if (f < 16) { const a = f / 16 * Math.PI; T.x = F.x + F.facing * Math.cos(a) * 26; T.y = F.y - 20 - Math.sin(a) * 30; }
      if (f === 16) G.throwHit(F, T, { dmg: 11, ang: 45, bkb: 70, kbg: 72, back: true, sfx: 'throw' });
    },
  },
  uthrow: {
    name: 'Rocket Toss', frames: 40,
    anim: [[0, hold()], [8, anims.crouch()], [14, { t: -0.15, h: -0.45, sF: 3.0, eF: 0.1, gF: 1, sB: 2.9, eB: 0.1, gB: 1 }, 'snap'], [40, {}]],
    on: (F, f, G) => {
      const T = F.data.victim; if (!T) return;
      if (f < 14) { T.x = F.x + F.facing * 8; T.y = F.y - f * 4; }
      if (f === 14) { G.fx('pillar', T.x, F.y - 30, { pal: F.pal, small: true }); G.throwHit(F, T, { dmg: 9, ang: 90, bkb: 70, kbg: 76, fx: elec, sfx: 'elec' }); }
    },
  },
  dthrow: {
    name: 'Grounding Slam', frames: 42,
    anim: [[0, hold()], [8, { t: -0.2, sF: 2.8, eF: 0.4, gF: 1 }], [13, { t: 0.7, sF: 1.0, eF: 0.1, gF: 1, hF: 1.2, kF: -1.8, hB: 0.2, kB: -1.4 }, 'snap'], [42, {}]],
    on: (F, f, G) => {
      const T = F.data.victim; if (!T) return;
      if (f < 13) { T.x = F.x + F.facing * 16; T.y = F.y - (f < 8 ? f * 4 : 32 - (f - 8) * 6.4); }
      if (f === 13) { G.throwHit(F, T, { dmg: 8, ang: 80, bkb: 68, kbg: 44, fx: elec, sfx: 'elec' }); G.fx('quake', T.x, F.y, { pal: F.pal, small: true }); G.shake(4); }
    },
  },
  nspecial: {
    name: 'Plasma Orb', frames: 34, drift: 0.6,
    anim: [[0, {}], [8, { t: 0.1, sF: 1.2, eF: 1.0, gF: 1, sB: 1.0, eB: 1.2, gB: 1 }, 'out'], [10, { t: 0.1, sF: 1.2, eF: 1.0, gF: 1, sB: 1.0, eB: 1.2, gB: 1 }], [12, { t: 0.42, sF: 1.57, eF: 0.0, gF: 1, sB: 1.45, eB: 0.1, gB: 1 }, 'snap'], [20, { t: 0.4, sF: 1.55, eF: 0.05, gF: 1, sB: 1.4, eB: 0.1, gB: 1 }], [34, {}]],
    start: (F) => { F.data.ch = 0; },
    on: (F, f, G) => {
      if (!F.grounded) F.vy = Math.min(F.vy, 1.5);
      if (f === 10 && F.in.special && F.data.ch < 75) {
        if (F.data.ch === 0) G.sfx('plasma_charge', F, { loop: true });
        F.data.ch++; F.mf--;
        if (F.data.ch % 5 === 0) G.fx('gather', F.x + F.facing * 18, F.y - 42, { pal: F.pal });
        return;
      }
      if (f === 11) {
        G.stopLoop(F, 'plasma_charge');
        const c = Math.min(1, (F.data.ch || 0) / 75);
        G.spawnProj(F, 'orb', { x: F.x + F.facing * 26, y: F.y - 43, vx: F.facing * (5.2 + c * 1.5), vy: 0, r: 6 + c * 8, life: 95, charge: c, dmgBonus: c * 17, kbgBonus: c * 30 });
        G.sfx('plasma_fire', F, { pitch: 1.2 - c * 0.4 });
        F.vx -= F.facing * (1 + c * 2);
      }
    },
  },
  sspecial: {
    name: 'Tyrant Rush', frames: 92, drift: 0, noGrav: true, offEdge: false,
    armor: { f: [8, 28], dmg: 13 },
    hit: [{ f: [10, 28], x: 20, y: -42, r: 13, cmd: true, dmg: 4, sfx: 'grab' }],
    anim: [[0, {}], [9, { t: 0.55, h: -0.2, sF: 1.4, eF: 0.4, gF: 1, sB: -0.7, eB: 0.5, hF: 0.6, kF: -0.9, hB: -0.6, kB: -0.4, fF: 0.6, fB: 0.8, y: -3 }, 'snap'], [28, { t: 0.55, sF: 1.5, eF: 0.2, gF: 1, sB: -0.7, eB: 0.5, y: -3 }], [44, {}]],
    start: (F) => { F.vy = F.grounded ? 0 : Math.min(F.vy, 0); },
    onCapture: (F, T, G) => { F.mf = 44; F.vx = 0; G.sfx('elec', F); },
    on: (F, f, G) => {
      const T = F.data.victim;
      if (!T) {
        if (f >= 10 && f <= 28) { F.vx = F.facing * (F.grounded ? 7.4 : 5.4); F.vy = F.grounded ? 0 : Math.min(F.vy + 0.05, 1.2); if (f % 3 === 0) G.fx('jetfire', F.x - F.facing * 10, F.y - 2, { pal: F.pal, n: 1 }); }
        else if (f > 28) { F.vx *= 0.82; if (!F.grounded) F.vy = Math.min(F.vy + 0.3, 4); }
        if (f === 50) F.mf = 92;
        return;
      }
      F.vx = 0; if (!F.grounded) F.vy = 0;
      const lift = Math.min(1, (f - 44) / 20);
      T.x = F.x + F.facing * 24; T.y = F.y - 6 - lift * 22; T.state = 'captured'; T.sf = Math.min(T.sf, 100);
      if (f % 6 === 0 && f < 68) { G.fx('plasmapop', T.x, T.y - 26, { pal: F.pal, r: 8 }); G.pummel(F, T, 1); }
      if (f === 70) { G.fx('blast', F.x + F.facing * 30, F.y - 40, { dir: F.facing, pal: F.pal, len: 36 }); G.throwHit(F, T, { dmg: 11, ang: 40, bkb: 78, kbg: 68, fx: elec, sfx: 'plasma_hit', final: true }); G.shake(5); }
    },
    animFn: (F, f) => {
      if (!F.data.victim || f < 44) return null;
      const k = Math.min(1, (f - 44) / 20);
      return f < 70 ? { t: 0.1 - k * 0.3, h: -0.3 * k, sF: 1.6 + k * 0.9, eF: 0.2, gF: 1, sB: 0.4, eB: 1.0 } : { t: 0.45, sF: 1.57, eF: 0.0, gF: 1, sB: -0.5, eB: 0.6 };
    },
  },
  uspecial: {
    name: 'Jet Ascent', frames: 46, noGrav: true, helpless: true, ledgeGrab: true, offEdge: true,
    hit: [{ f: [9, 34], x: 0, y: 4, r: 11, dmg: 2.5, ang: 80, bkb: 40, kbg: 25, rehit: 7, fx: 'fire' }, { f: [36, 39], x: 0, y: -36, r: 17, dmg: 7, ang: 80, bkb: 55, kbg: 82, fx: elec, sfx: 'hit_l' }],
    anim: [[0, anims.squat()], [8, { t: -0.05, h: -0.3, sF: 1.0, eF: 0.4, gF: 1, sB: -0.5, eB: 0.4, hF: 0.15, kF: -0.1, hB: -0.12, kB: -0.1, fF: 1.3, fB: 1.3 }, 'snap'], [34, { t: 0.0, h: -0.25, sF: 1.2, eF: 0.4, gF: 1, sB: -0.6, eB: 0.4, hF: 0.2, kF: -0.2, hB: -0.15, kB: -0.15, fF: 1.3, fB: 1.3 }], [37, { t: 0.0, sF: 2.2, eF: 0.1, gF: 1, sB: -2.2, eB: 0.1, gB: 1, hF: 0.6, kF: -0.9, hB: -0.4, kB: -0.6 }, 'snap'], [46, anims.fall()]],
    start: (F) => { F.vy = 0; F.vx *= 0.5; },
    on: (F, f, G) => {
      if (f < 8) { F.vy = 0; F.vx *= 0.85; return; }
      if (f === 8) { G.sfx('jet_burst', F); G.sfx('jet', F, { loop: true }); F.grounded = false; F.plat = null; }
      if (f <= 34) {
        F.vy = f < 12 ? -4 - (f - 8) : -7.6;
        F.vx = Math.max(-2.6, Math.min(2.6, F.vx + F.in.x * 0.35));
        G.fx('jetfire', F.x, F.y + 2, { pal: F.pal, n: 2 });
      } else {
        if (f === 35) G.stopLoop(F, 'jet');
        F.vy = Math.min(F.vy + 0.5, 2); F.vx *= 0.9;
      }
      if (f === 36) G.fx('field', F.x, F.y - 36, { pal: F.pal, r: 18 });
    },
    end: (F, G) => G.stopLoop(F, 'jet'),
  },
  dspecial: {
    name: 'Hex Barrier', frames: 40, drift: 0.5,
    hit: [{ f: [4, 6], x: 0, y: -36, r: 21, dmg: 5, ang: 50, bkb: 70, kbg: 40, away: true, fx: 'plasma' }],
    anim: [[0, {}], [4, { t: -0.05, h: -0.15, sF: 2.1, eF: 0.1, gF: 1, sB: -2.1, eB: 0.1, gB: 1, hF: 0.5, kF: -0.6, hB: -0.45, kB: -0.3 }, 'snap'], [30, { t: -0.05, sF: 2.0, eF: 0.15, gF: 1, sB: -2.0, eB: 0.15, gB: 1 }], [40, {}]],
    on: (F, f, G) => {
      if (f === 4) { G.sfx('barrier', F); }
      if (f >= 4 && f <= 30) F.reflect = 2;
      if (!F.grounded) F.vy = Math.min(F.vy, 1.2);
    },
  },
  super: {
    name: 'Tyrant Cannon', frames: 118, noGrav: true,
    armor: { f: [1, 118], dmg: 99 },
    hit: (() => {
      const h = [];
      for (let k = 0; k < 11; k++) h.push({ f: [24, 84], x: 46 + k * 44, y: -44, r: 30, dmg: 2.2, ang: 0, bkb: 30, kbg: 0, fkb: 0, rehit: 6, fx: 'plasma', unblock: false, sfx: 'plasma_hit', hitlag: 0.5 });
      for (let k = 0; k < 11; k++) h.push({ f: [86, 88], x: 46 + k * 44, y: -44, r: 34, dmg: 13, ang: 34, bkb: 76, kbg: 66, fx: 'plasma', sfx: 'hit_xl' });
      return h;
    })(),
    anim: [[0, {}], [12, { t: -0.35, h: -0.3, sF: -1.3, eF: 1.6, gF: 1, sB: -1.1, eB: 1.5, gB: 1, hF: 0.6, kF: -0.8, hB: -0.6, kB: -0.2 }, 'out'], [24, { t: 0.4, sF: 1.57, eF: 0.0, gF: 1, sB: 1.47, eB: 0.08, gB: 1, hF: 1.0, kF: -1.1, hB: -0.8, kB: -0.1 }, 'snap'], [88, { t: 0.38, sF: 1.55, eF: 0.04, gF: 1, sB: 1.45, eB: 0.1, gB: 1, hF: 1.0, kF: -1.1, hB: -0.8, kB: -0.1 }], [118, {}]],
    start: (F) => { F.vx = 0; F.vy = 0; },
    on: (F, f, G) => {
      F.vx = 0; F.vy = 0;
      if (f < 24 && f % 3 === 0) G.fx('gather', F.x + F.facing * 20, F.y - 44, { pal: F.pal, big: true });
      if (f === 24) { G.sfx('beam', F); G.shake(6); }
      if (f > 24 && f < 88 && f % 4 === 0) G.shake(2);
    },
  },
};
function hold() { return { t: 0.35, sF: 1.5, eF: 0.25, gF: 1, sB: 0.9, eB: 0.7, hF: 0.6, kF: -0.6, hB: -0.5, kB: -0.1 }; }
function backToGrab(F) { const T = F.data.victim; if (T && T.grabbedBy === F) { F.state = 'grabbing'; F.sf = 7; F.move = null; F.moveId = ''; F.grabbing = T; } }

const projectiles = {
  orb: {
    max: 1, color: '#ff3df2', power: 2,
    hit: { dmg: 5, ang: 40, bkb: 32, kbg: 72, fx: 'plasma', sfx: 'plasma_hit' },
    init(p, F) { p.pal = F.pal; },
    update(p) { p.x += p.vx; p.y += p.vy + Math.sin(p.t * 0.25) * 0.15; },
    onHit(p, T, G) { p.dead = true; G.fx('plasmapop', p.x, p.y, { pal: p.pal, r: p.r * 1.6 }); },
    expire(p, G) { G.fx('plasmapop', p.x, p.y, { pal: p.pal, r: p.r }); },
    draw(R, p) {
      const c = PALS[p.pal % PALS.length].energy;
      R.glow(p.x, p.y, p.r * 2.6, c, 0.55);
      R.disc(p.x, p.y, p.r + 1.5, '#2a0a2a');
      R.disc(p.x, p.y, p.r, c);
      R.disc(p.x - p.r * 0.2, p.y - p.r * 0.2, p.r * 0.55, '#ffd9fb');
      R.disc(p.x - p.r * 0.3, p.y - p.r * 0.35, Math.max(1, p.r * 0.2), '#ffffff');
      for (let k = 0; k < 3; k++) {
        const a = p.t * 0.3 + k * 2.1, rr = p.r + 3 + Math.sin(p.t * 0.5 + k) * 2;
        R.line(p.x + Math.cos(a) * p.r * 0.6, p.y + Math.sin(a) * p.r * 0.6, p.x + Math.cos(a + 0.4) * rr, p.y + Math.sin(a + 0.4) * rr, '#ffffff', 1);
      }
    },
  },
};

function draw(buf, J, Pz, vis, pi) {
  const M = mats(pi);
  const { f, up, fw, hu, hf } = frames(J);
  // a plated greave with a raised knee and a pointed iron boot
  const leg = (kn, an, to, m, knee, g) => {
    const d = norm(sub(an, kn)), q = perp(d), s = norm(sub(to, an)), n = rot(s, -f * Math.PI / 2);
    buf.poly([...add(kn, q, -4.6), ...add(kn, q, 4.6), ...add(add(an, q, 5.4), d, -1), ...add(add(an, q, -5.4), d, -1)], m, { group: g, grad: 0.4, tilt: 0.8 });
    buf.poly([...add(add(an, s, -4.2), n, 1), ...add(add(an, s, -2), n, 3.6), ...add(add(an, s, 3), n, 2.8), ...add(add(to, s, 4.4), n, -1.6), ...add(add(to, s, 3), n, -2.8), ...add(add(an, s, -4.2), n, -2.8)], m, { group: g + 60, grad: 0.5 });
    buf.paint(...add(add(an, q, -4.6), d, -3.2), ...add(add(an, q, 4.6), d, -3.2), 0.7, knee === M.trim ? M.trimC : M.trimB.t[1]);
    buf.poly([...add(kn, d, -5.4), ...add(kn, q, 4), ...add(kn, d, 4), ...add(kn, q, -4)], knee, { group: g + 61, grad: 0.6 });
  };
  // a bell-shaped gauntlet
  const gaunt = (el, ha, m, g) => {
    const d = norm(sub(ha, el)), q = perp(d);
    buf.poly([...add(el, q, 5.2), ...add(el, q, -5.2), ...add(add(ha, d, -1), q, -3.4), ...add(add(ha, d, -1), q, 3.4)], m, { group: g, grad: 0.5, tilt: 0.5 });
    buf.paint(...add(add(el, d, 1.4), q, 4.4), ...add(add(el, d, 1.4), q, -4.4), 0.8, m === M.armor ? M.trimC : M.trimB.t[1]);
  };
  // layered pauldron with a horn
  const pauldron = (sh, m, trim, g, k) => {
    const c = add(sh, up, 1.4), horn = add(add(c, up, 9.5 * k), fw, -3.5);
    buf.poly([...add(add(c, up, 2.5), fw, -3.6), ...horn, ...add(add(c, up, 3.4), fw, 1.6)], trim, { group: g, grad: 0.6 });
    buf.ellipse(...add(c, up, -2.8), 6.2 * k, 4.2 * k, J.angT * f, m, { group: g });
    buf.ellipse(...c, 6.9 * k, 5.1 * k, J.angT * f, m, { group: g + 60 });
    buf.paint(...add(add(c, fw, -5.6 * k), up, -2.8), ...add(add(c, fw, 5.6 * k), up, -2.8), 0.7, trim === M.trim ? M.trimC : M.trimB.t[1]);
  };
  // cape behind everything: lining, cloth, gold hem
  if (vis && vis.chain) {
    const C = vis.chain, w = C.map((_, i) => 10 + i * 3);
    buf.poly(strip(C.map((p) => [p[0] + f * 1.6, p[1] + 1]), w), M.capeIn, { group: 39, grad: 0.5 });
    buf.poly(strip(C, w), M.cape, { group: 40, grad: 0.9 });
    const last = C[C.length - 1], prev = C[C.length - 2], n = perp(norm(sub(last, prev))), hw = w[w.length - 1] * 0.5;
    buf.paint(...add(last, n, hw), ...add(last, n, -hw), 1.1, M.trimC);
  }
  // back arm and leg
  buf.capsule(...J.shB, ...J.elB, 4.2, 3.6, M.underB, { group: 1 });
  gaunt(J.elB, J.haB, M.armorB, 2);
  hand(buf, J.elB, J.haB, Pz.gB, 3.9, M.underB, 2);
  pauldron(J.shB, M.armorB, M.trimB, 3, 0.9);
  buf.capsule(...J.hipB, ...J.knB, 5.6, 4.6, M.underB, { group: 4 });
  leg(J.knB, J.anB, J.toB, M.armorB, M.trimB, 5);
  const p0 = J.pel, tr = (x, y) => add(add(p0, fw, x), up, y);
  // torso: waist of dark mail under a faceted breastplate
  buf.capsule(...p0, ...add(p0, up, 8), 7.0, 7.4, M.under, { group: 7, pat: (t, v, x, y) => ((x + y) % 4 === 0 ? 1 : -1) });
  const ct = (x, y) => add(add(J.chest, fw, x), up, y);
  const tid = buf.poly([...ct(-9, 2.5), ...ct(-3, 5), ...ct(5, 4.6), ...ct(9.6, 0), ...ct(8.6, -6), ...ct(3, -10.5), ...ct(-6.5, -9), ...ct(-9.6, -4)], M.armor, { group: 8, grad: 0.75, tilt: 0.4 });
  buf.paint(...ct(8.6, -5.6), ...ct(3, -9.8), 0.7, M.trimC, tid); buf.paint(...ct(3, -9.8), ...ct(-6.2, -8.4), 0.7, M.trimC, tid);
  buf.paint(...ct(4.6, 4), ...ct(3.2, -9.4), 0.5, M.seam, tid); buf.paint(...ct(-8.6, -2.4), ...ct(2, -3.8), 0.5, M.seam, tid);
  // reactor core in a gold ring
  const core = ct(5.2, -1.8);
  buf.ellipse(core[0], core[1], 3.2, 3.2, 0, M.trim, { group: 9 });
  buf.ellipse(core[0], core[1], 2.0, 2.0, 0, M.energy, { group: 9 });
  if (vis) vis.glows.push([core[0], core[1], 7, M.pal.energy, 0.36]);
  // front leg
  buf.capsule(...J.hipF, ...J.knF, 5.8, 4.8, M.under, { group: 10 });
  buf.capsule(...lerpP(J.hipF, J.knF, 0.1), ...lerpP(J.hipF, J.knF, 0.66), 5.0, 4.4, M.armor, { group: 10 });
  leg(J.knF, J.anF, J.toF, M.armor, M.trim, 11);
  // wine tabard over gold-belted hips
  buf.poly([...tr(-8, 3), ...tr(8, 3), ...tr(9.5, -6), ...tr(5.5, -8), ...tr(-6, -8), ...tr(-9.5, -5.5)], M.armor, { group: 13, grad: 0.8 });
  const lean = Math.max(-3, Math.min(3, (J.knF[0] - p0[0]) * 0.25 * f));
  const tb = buf.poly([...tr(1, 2), ...tr(7, 2), ...tr(7.6 + lean, -13), ...tr(4.4 + lean, -16), ...tr(1.2 + lean, -13)], M.cape, { group: 14, grad: 0.8 });
  buf.paint(...tr(7.4 + lean, -12.6), ...tr(4.4 + lean, -15.4), 0.6, M.trimC, tb); buf.paint(...tr(4.4 + lean, -15.4), ...tr(1.4 + lean, -12.6), 0.6, M.trimC, tb);
  buf.capsule(...tr(-7.2, 3), ...tr(7.6, 3), 1.6, 1.6, M.trim, { group: 15 });
  // high collar
  const Hc = J.head, at = (x, y) => add(add(Hc, hf, x), hu, y);
  buf.poly([...ct(-9.5, -1), ...ct(3, 2), ...at(-2, -2), ...at(-5, 6), ...at(-11.5, 8.5)], M.capeIn, { group: 16, grad: 0.5 });
  buf.paint(...at(-5, 5.6), ...at(-11, 8), 0.6, M.trimC);
  // crown: a gold band with tall swept points
  for (const [a, l] of [[-1.0, 12], [-0.45, 15.5], [0.08, 16.5], [0.6, 12.5]]) {
    const dir = rot(hu, a * f), q = perp(dir), b = add(Hc, dir, 5.4);
    buf.poly([...add(b, q, 2.3), ...add(add(Hc, dir, l), hf, -1.6), ...add(b, q, -2.3)], M.trim, { group: 17, grad: 0.6 });
  }
  // angular great-helm with a single burning slit
  buf.poly([...at(-6.6, 4.4), ...at(-2.4, 7.4), ...at(4, 6.8), ...at(7.2, 3), ...at(7.6, -1.4), ...at(4.2, -7.4), ...at(-1.6, -7), ...at(-6.8, -3)], M.armor, { group: 18, grad: 0.75, tilt: 0.3 });
  buf.poly([...at(1.6, 0.2), ...at(7.6, -0.2), ...at(6.4, -4.4), ...at(4.2, -7.4), ...at(1.4, -6)], M.face, { group: 18, grad: 0.5 });
  buf.paint(...at(-6, 4.2), ...at(6.4, 4.2), 0.8, M.trimC);
  const v0 = at(0.4, 1.5), v1 = at(7.2, 1.0);
  buf.paint(...at(0, 1.5), ...at(7.2, 1.0), 1.4, M.seam);
  buf.paint(...v0, ...v1, 0.75, M.visor);
  buf.dot(v1[0] - hf[0] * 1.4, v1[1] - hf[1] * 1.4, M.visorHi);
  buf.paint(...at(2.2, 0), ...at(4.2, -6.6), 0.4, M.seam);
  if (vis) vis.glows.push([(v0[0] + v1[0]) / 2, (v0[1] + v1[1]) / 2, 8, M.pal.visor, 0.45]);
  // front arm
  buf.capsule(...J.shF, ...J.elF, 4.4, 3.8, M.under, { group: 20 });
  gaunt(J.elF, J.haF, M.armor, 21);
  hand(buf, J.elF, J.haF, Pz.gF, 4.2, M.under, 21);
  const kn = add(J.haF, norm(sub(J.haF, J.elF)), 2.2);
  buf.paint(kn[0], kn[1], kn[0], kn[1], 1.5, M.en);
  if (vis) vis.glows.push([kn[0], kn[1], 7, M.pal.energy, 0.4]);
  pauldron(J.shF, M.armor, M.trim, 22, 1);
}

export const drevil = {
  id: 'drevil',
  name: 'Dr. Evil',
  tagline: 'Armored tyrant. Heavy, powerful, plasma everywhere.',
  palettes: PALS,
  dims: D,
  base: BASE,
  anims,
  moves,
  projectiles,
  draw,
  hitColor: '#ff3df2',
  energy: '#ff3df2',
  chain: { n: 6, seg: 6.2, anchor: 'shoulders', back: 4, grav: 0.38, cape: true },
  ai: { recover: 'rise', sideRecover: true, superRange: 340, zone: [100], zoneHold: 45, side: [60, 130], link: [100, 26], reflect: true },
  tauntFrames: 70,
  tauntSfx: 'taunt_de',
  stats: {
    walk: 1.95, dash: 4.5, run: 4.2, dashFrames: 10, groundFric: 0.48, airSpeed: 2.85, airAccel: 0.25, airFric: 0.06,
    gravity: 0.46, maxFall: 6.9, ffFall: 10.2, jumpSquat: 4, fullHop: 10.1, shortHop: 6.5, djump: 9.9, airJumps: 1,
    weight: 111, width: 18, height: 66, hurtR: 10, ledgeX: 11, shieldR: 31, shieldY: 0.5, rollDist: 70, rollFrames: 32, sfxPitch: 0.85,
  },
  moveList: [
    ['Backhand > Plasma Palm', 'Attack (x2)'], ['Gauntlet Thrust', 'Side + Attack'], ['Arc Orb', 'Up + Attack'], ['Low Sweep', 'Down + Attack'],
    ['Plasma Cannon', 'Side smash'], ['Storm Pillar', 'Up smash'], ['Quake Stomp', 'Down smash'],
    ['Plasma Orb', 'Special: hold to charge'], ['Tyrant Rush', 'Side + Special: armored grab dash'], ['Jet Ascent', 'Up + Special'], ['Hex Barrier', 'Down + Special: reflects projectiles'],
    ['Tyrant Cannon', 'Super (meter full): Attack + Special or the Super key'],
  ],
};
