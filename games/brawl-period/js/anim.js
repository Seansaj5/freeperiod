// Picks a pose for a fighter from its state (only from data that is also sent to online guests),
// then solves the skeleton. Moves carry their own keyframes; everything else is built here.
import { solve, sample, merge, blend } from './rig.js';
import { clamp } from './util.js';

const P = {};
const A = {}, B = {};

function lying(base) {
  return { ...base, r: -1.5, t: 0.1, h: -0.3, sF: 2.4, eF: 0.5, sB: 2.2, eB: 0.6, hF: 0.5, kF: -0.9, hB: 0.2, kB: -0.4, fF: 0.6, fB: 0.6 };
}
function hurt(base, k = 0) {
  return { ...base, t: -0.35 + k * 0.1, h: 0.35, sF: -0.6, eF: 0.6, sB: -1.2, eB: 0.5, hF: 0.5, kF: -0.9, hB: -0.4, kB: -0.6, gF: 1, gB: 1 };
}
function tumble(base, sf, dir) {
  return { ...base, r: sf * 0.32 * dir, t: -0.2, h: 0.3, sF: 2.4, eF: 0.3, sB: -2.0, eB: 0.4, hF: 0.9, kF: -0.4, hB: -0.8, kB: -0.3, gF: 1, gB: 1 };
}

export function fighterPose(F, t) {
  const C = F.char, an = C.anims, base = C.base;
  let pose = null, ground = 'feet', pin = null;
  const st = F.state;
  switch (st) {
    case 'idle': case 'respawn': pose = an.idle(t + F.slot * 17); break;
    case 'walk': pose = an.walk(F.phase); break;
    case 'run': pose = an.run(F.phase); if (C.id === 'drevil') ground = false; break;
    case 'dash': pose = an.dash(F.sf); if (C.id === 'drevil') ground = false; break;
    case 'skid': pose = an.skid(); break;
    case 'crouch': pose = an.crouch(); break;
    case 'squat': pose = an.squat(); break;
    case 'land': {
      const k = clamp(F.sf / Math.max(1, F.landLag), 0, 1);
      pose = blend(an.squat(), an.idle(t), k < 0.5 ? 0 : (k - 0.5) * 2, {});
      break;
    }
    case 'air': case 'helpless': case 'respawnfall': {
      ground = false;
      if (F.djumpF > 0 && st === 'air') { pose = sample(an.djump, 24 - F.djumpF, base, {}); break; }
      if (F.tumble && st === 'air') { pose = tumble(base, F.sf + 20, F.facing); break; }
      const k = clamp((F.vy + 3.5) / 7, 0, 1);
      pose = blend(an.rise(), an.fall(), k, {});
      if (st === 'helpless') { pose.sF = 2.6 + Math.sin(t * 0.3) * 0.3; pose.sB = 2.2 + Math.cos(t * 0.3) * 0.3; pose.hF = 0.4 + Math.sin(t * 0.25) * 0.3; }
      break;
    }
    case 'attack': {
      const m = F.move;
      if (!m) { pose = an.idle(t); break; }
      let f = F.mf;
      const over = m.animFn ? m.animFn(F, f) : null;
      if (over) pose = merge(base, over, {});
      else pose = sample(m.anim, f, base, {});
      if (m.ground === 'all') ground = 'all';
      else if (m.kind === 'air' || !F.grounded) ground = false;
      if (C.id === 'drevil' && (F.moveId === 'sspecial' || F.moveId === 'dashattack') && F.grounded) ground = false;
      break;
    }
    case 'hitstun':
      ground = F.grounded ? 'feet' : false;
      pose = F.tumble && !F.grounded ? tumble(base, F.sf, -F.facing) : hurt(base, Math.min(1, F.sf / 10));
      break;
    case 'shield': case 'shieldstun': pose = an.shield(); break;
    case 'shielddrop': pose = blend(an.shield(), an.idle(t), F.sf / 7, {}); break;
    case 'roll': {
      // low and stretched out, then up into the run
      const p = clamp((F.sf - 11) / Math.max(1, F.S.rollFrames - 11), 0, 1), d = an.dash(F.sf);
      pose = blend({ ...d, t: 1.05, h: -0.75, y: (d.y || 0) + 5, hF: 1.5, kF: -1.5, hB: -0.95, kB: -0.25, sF: -0.9, eF: 0.4, sB: -1.2, eB: 0.4 }, d, p, {});
      if (C.id === 'drevil') ground = false;
      break;
    }
    case 'spot': {
      const k = F.sf < 4 ? F.sf / 4 : F.sf > 18 ? 1 - (F.sf - 18) / 6 : 1;
      pose = blend(an.idle(t), { ...base, t: -0.35, h: 0.2, sF: -0.4, eF: 1.6, sB: -0.6, eB: 1.4, hF: 0.6, kF: -1.2, hB: -0.6, kB: -0.6, x: -3 }, k, {});
      break;
    }
    case 'airdodge':
      ground = false;
      pose = F.data?.dir
        ? { ...an.dash(F.sf), t: 1.1 - clamp(-F.data.dy, -1, 1) * 0.7, h: -0.7, y: 0, hF: 0.9, kF: -1.5, hB: -0.6, kB: -0.5, sF: -0.9, eF: 0.4, sB: -1.2, eB: 0.4, fF: 0.9, fB: 1 }
        : { ...an.fall(), t: 0.5, hF: 1.4, kF: -2.2, hB: 1.1, kB: -2.0, sF: 1.4, eF: 1.9, sB: 1.2, eB: 2.0 };
      break;
    case 'tech': {
      const p = clamp(F.sf / 26, 0, 1);
      pose = { ...an.crouch(), r: (F.data?.techDir || 0) * F.facing * p * Math.PI * 2 };
      ground = 'all';
      break;
    }
    case 'knockdown': pose = lying(base); ground = 'all'; break;
    case 'getup': {
      const p = clamp(F.sf / 26, 0, 1);
      pose = p < 0.5 ? blend(lying(base), an.crouch(), p * 2, {}) : blend(an.crouch(), an.idle(t), (p - 0.5) * 2, {});
      ground = 'all';
      break;
    }
    case 'ledge':
      pose = an.ledge(t); ground = false;
      pin = [F.S.ledgeX - 1, -F.S.height * 0.62 + 1];
      break;
    case 'ledgeact': {
      const k = F.ledgeAct;
      ground = false;
      if (k === 'jump') { pose = an.rise(); break; }
      const climbT = k === 'attack' ? 18 : 16;
      if (F.sf <= climbT) {
        const p = F.sf / climbT;
        pose = blend(an.ledge(t), { ...an.crouch(), hF: 1.9, kF: -2.4 }, p, {});
        ground = p > 0.6 ? 'feet' : false;
        if (p <= 0.6) pin = [F.S.ledgeX - 1 - p * 8, -F.S.height * 0.62 + 1 - p * 20];
      } else if (k === 'roll') {
        const p = clamp((F.sf - climbT) / 20, 0, 1);
        pose = { ...an.crouch(), r: p * Math.PI * 2, t: 0.8, hF: 1.6, kF: -2.4, hB: 1.4, kB: -2.4 };
        ground = 'all';
      } else if (k === 'attack') {
        const f = F.sf - climbT;
        pose = f < 4 ? an.crouch() : f < 12 ? { ...base, t: -0.4, hF: 1.5, kF: -0.05, sF: -0.4, eF: 1.0, sB: 0.9, eB: 1.5, hB: -0.2, kB: -0.3 } : blend({ ...base, t: -0.4, hF: 1.5, kF: -0.05 }, an.idle(t), clamp((f - 12) / 14, 0, 1), {});
        ground = 'feet';
      } else { pose = blend(an.crouch(), an.idle(t), clamp((F.sf - climbT) / 12, 0, 1), {}); ground = 'feet'; }
      break;
    }
    case 'grabbing': pose = { ...base, t: 0.35, sF: 1.5, eF: 0.3, gF: 1, sB: 1.3, eB: 0.45, gB: 1, hF: 0.6, kF: -0.8, hB: -0.5, kB: -0.3 }; break;
    case 'grabbed': pose = { ...hurt(base, 0.5), t: 0.45, h: 0.3 }; ground = F.grounded ? 'feet' : false; break;
    case 'captured': pose = { ...hurt(base, 0.5), sF: 2.4 + Math.sin(t * 0.6) * 0.3, sB: -2.2, hF: 0.7 + Math.sin(t * 0.5) * 0.3 }; ground = false; break;
    case 'trapped': pose = { ...an.crouch(), t: 0.2 + Math.sin(t * 0.5) * 0.12, sF: 2.0 + Math.sin(t * 0.7) * 0.5, sB: 1.8 + Math.cos(t * 0.6) * 0.5 }; break;
    case 'dizzy': {
      const w = Math.sin(t * 0.12);
      pose = { ...an.idle(t), t: 0.25 + w * 0.25, h: 0.4 + w * 0.3, sF: 0.1 + w * 0.2, eF: 0.4, sB: -0.1 - w * 0.2, eB: 0.4, hF: 0.25 + w * 0.15, kF: -0.4, hB: -0.25 + w * 0.15, kB: -0.4 };
      ground = F.grounded ? 'feet' : false;
      break;
    }
    case 'taunt': pose = sample(an.taunt, F.sf, base, {}); ground = 'all'; if (C.id === 'webdude') ground = F.sf > 4 && F.sf < 26 ? false : 'feet'; break;
    case 'victory': pose = an.victory(t); break;
    default: pose = an.idle(t);
  }
  return { pose, ground, pin };
}

// How many frames a pose takes to flow into the next one. Being hit snaps at once, everything else eases.
const FLOW = { hitstun: 0, captured: 2, grabbed: 2, attack: 3, squat: 2, land: 2, shield: 3, roll: 3, airdodge: 3, spot: 3, knockdown: 3, dash: 3, ledge: 4 };

// v (optional) remembers the last drawn pose so a change of state or move blends instead of popping.
export function fighterJoints(F, t, v = null) {
  const { pose, ground, pin } = fighterPose(F, t);
  if (v) {
    const key = F.state + F.moveId;
    if (v.poseKey !== key) { v.from = v.last ? { ...v.last } : null; v.flow = v.flowN = v.from && F.state !== 'respawn' ? FLOW[F.state] ?? 5 : 0; v.poseKey = key; }
    if (v.flow > 0 && v.from) {
      const k = v.flow / (v.flowN + 1), e = k * k * (3 - 2 * k);
      v.from.r -= Math.round((v.from.r - (pose.r || 0)) / (Math.PI * 2)) * Math.PI * 2; // take the short way round after a flip
      blend({ ...pose }, v.from, e, pose);
      if (F.hitlag <= 0) v.flow--;
    }
    v.last = { ...pose };
  }
  const J = solve(pose, F.char.dims, F.facing, ground === 'feet');
  const names = JOINTS;
  if (ground === 'all') {
    let maxY = -1e9;
    for (const n of names) maxY = Math.max(maxY, J[n][1] + (n === 'head' ? F.char.dims.headR : 3));
    for (const n of names) J[n][1] -= maxY;
  }
  if (pin) {
    const hx = (J.haF[0] + J.haB[0]) / 2, hy = (J.haF[1] + J.haB[1]) / 2;
    const dx = pin[0] * F.facing - hx, dy = pin[1] - hy;
    for (const n of names) { J[n][0] += dx; J[n][1] += dy; }
  }
  if (F.char.extra) F.char.extra(J, pose);
  return { J, pose };
}

export const JOINTS = ['pel', 'chest', 'neck', 'head', 'sh', 'shF', 'shB', 'elF', 'haF', 'elB', 'haB', 'hipF', 'hipB', 'knF', 'anF', 'toF', 'knB', 'anB', 'toB'];

// Poses for menus / results (not tied to a live fighter)
export function standaloneJoints(char, kind, t, facing = 1) {
  let pose, ground = true;
  if (kind === 'victory') pose = char.anims.victory(t);
  else if (kind === 'taunt') { pose = sample(char.anims.taunt, t % (char.tauntFrames || 60), char.base, {}); ground = false; }
  else pose = char.anims.idle(t);
  return { J: solve(pose, char.dims, facing, ground), pose };
}
void P; void A; void B;
