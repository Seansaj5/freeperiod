// 2D skeleton: pose parameters -> joint positions (forward kinematics), pose blending and keyframe sampling.
// Local space: x forward (toward the facing direction), y down, origin = the point between the feet on the ground.
// Limb angles: 0 points straight down, +PI/2 points forward, PI points up. Torso/head angles lean forward when > 0.
import { ease as EASE } from './util.js';

export const POSE_KEYS = ['x', 'y', 'r', 't', 'h', 'sF', 'eF', 'sB', 'eB', 'hF', 'kF', 'hB', 'kB', 'fF', 'fB', 'sq', 'gF', 'gB', 'k1', 'k2'];
export const ZERO = Object.fromEntries(POSE_KEYS.map((k) => [k, 0]));

const ld = (a) => [Math.sin(a), Math.cos(a)];

export function solve(p0, d, facing = 1, ground = false) {
  const J = {};
  let p = p0;
  for (const k of POSE_KEYS) if (!Number.isFinite(p[k])) { p = { ...p0 }; for (const q of POSE_KEYS) if (!Number.isFinite(p[q])) p[q] = 0; break; }
  const pel = [p.x, -(d.thigh + d.shin) * 0.97 + p.y];
  const ts = Math.sin(p.t), tc = Math.cos(p.t);
  const up = [ts, -tc];          // torso axis (pelvis -> chest)
  const fw = [tc, ts];           // forward across the torso
  const chest = [pel[0] + up[0] * d.torso, pel[1] + up[1] * d.torso];
  const ha = p.t + p.h;
  const hu = [Math.sin(ha), -Math.cos(ha)];
  const neck = [chest[0] + up[0] * d.neck * 0.6, chest[1] + up[1] * d.neck * 0.6];
  const head = [chest[0] + hu[0] * (d.neck + d.headR * 0.92), chest[1] + hu[1] * (d.neck + d.headR * 0.92)];
  const sh = [pel[0] + up[0] * (d.torso - d.shDrop), pel[1] + up[1] * (d.torso - d.shDrop)];
  const shF = [sh[0] + fw[0] * d.shW, sh[1] + fw[1] * d.shW];
  const shB = [sh[0] - fw[0] * d.shW * 0.7, sh[1] - fw[1] * d.shW * 0.7];
  const arm = (s, a1, a2) => {
    const u = ld(p.t + a1), l = ld(p.t + a1 + a2);
    const e = [s[0] + u[0] * d.upper, s[1] + u[1] * d.upper];
    const h = [e[0] + l[0] * d.fore, e[1] + l[1] * d.fore];
    return [e, h];
  };
  const [elF, haF] = arm(shF, p.sF, p.eF);
  const [elB, haB] = arm(shB, p.sB, p.eB);
  const hipF = [pel[0] + d.hipW, pel[1]], hipB = [pel[0] - d.hipW, pel[1]];
  const leg = (hip, a1, a2, fa) => {
    const u = ld(a1), l = ld(a1 + a2);
    const k = [hip[0] + u[0] * d.thigh, hip[1] + u[1] * d.thigh];
    const an = [k[0] + l[0] * d.shin, k[1] + l[1] * d.shin];
    const footA = fa + (a1 + a2) * 0.35;
    const toe = [an[0] + Math.cos(footA) * d.footLen, an[1] + Math.sin(footA) * d.footLen];
    return [k, an, toe];
  };
  const [knF, anF, toF] = leg(hipF, p.hF, p.kF, p.fF);
  const [knB, anB, toB] = leg(hipB, p.hB, p.kB, p.fB);
  Object.assign(J, { pel, chest, neck, head, sh, shF, shB, elF, haF, elB, haB, hipF, hipB, knF, anF, toF, knB, anB, toB });
  const names = Object.keys(J);
  // whole-body rotation around the belly (flips, tumbling)
  if (p.r) {
    const cx = pel[0] + up[0] * d.torso * 0.35, cy = pel[1] + up[1] * d.torso * 0.35;
    const c = Math.cos(p.r), s = Math.sin(p.r);
    for (const n of names) { const q = J[n]; const x = q[0] - cx, y = q[1] - cy; q[0] = cx + x * c - y * s; q[1] = cy + x * s + y * c; }
  }
  if (ground) {
    let maxY = -1e9;
    for (const n of ['anF', 'anB', 'toF', 'toB']) maxY = Math.max(maxY, J[n][1] + (n[0] === 'a' ? d.footR : d.footR * 0.6));
    const dy = -maxY;
    for (const n of names) J[n][1] += dy;
  }
  if (p.sq) {
    const sy = 1 - p.sq, sx = 1 + p.sq * 0.5;
    for (const n of names) { J[n][0] *= sx; J[n][1] *= sy; }
  }
  J.angT = p.t; J.angH = ha; J.facing = facing;
  if (facing < 0) for (const n of names) J[n][0] = -J[n][0];
  return J;
}

export function blend(a, b, t, out = {}) {
  for (const k of POSE_KEYS) {
    const va = a[k] ?? 0, vb = b[k] ?? 0;
    out[k] = va + (vb - va) * t;
  }
  return out;
}

// keys: [[frame, pose, easeName?], ...] sorted by frame. Each pose is merged over base.
// The ease of a key controls the segment that ends at that key.
export function sample(keys, f, base, out = {}) {
  if (!keys || !keys.length) return Object.assign(out, base);
  if (f <= keys[0][0]) return merge(base, keys[0][1], out);
  for (let i = 1; i < keys.length; i++) {
    const [f1, p1, e1] = keys[i];
    if (f <= f1) {
      const [f0, p0] = keys[i - 1];
      const t = (f - f0) / Math.max(1e-6, f1 - f0);
      const et = (EASE[e1 || 'inOut'] || EASE.inOut)(t);
      for (const k of POSE_KEYS) {
        const va = p0[k] ?? base[k] ?? 0, vb = p1[k] ?? base[k] ?? 0;
        out[k] = va + (vb - va) * et;
      }
      return out;
    }
  }
  return merge(base, keys[keys.length - 1][1], out);
}

export function merge(base, over, out = {}) {
  for (const k of POSE_KEYS) out[k] = over[k] ?? base[k] ?? 0;
  return out;
}

// Verlet chain for capes and scarves, simulated in world space (visual only).
export class Chain {
  constructor(n, seg) { this.n = n; this.seg = seg; this.p = []; this.q = []; this.ok = false; }
  reset(x, y) { this.p = []; this.q = []; for (let i = 0; i < this.n; i++) { this.p.push([x, y + i * this.seg]); this.q.push([x, y + i * this.seg]); } this.ok = true; }
  // anchor in world space; wind = horizontal push; grav per step
  step(ax, ay, wind, grav = 0.35, dampen = 0.9, maxLen = 1) {
    if (!this.ok) this.reset(ax, ay);
    const P = this.p, Q = this.q;
    P[0][0] = ax; P[0][1] = ay;
    for (let i = 1; i < this.n; i++) {
      const p = P[i], q = Q[i];
      const vx = (p[0] - q[0]) * dampen, vy = (p[1] - q[1]) * dampen;
      q[0] = p[0]; q[1] = p[1];
      p[0] += vx + wind * (i / this.n); p[1] += vy + grav;
    }
    for (let it = 0; it < 3; it++) {
      for (let i = 1; i < this.n; i++) {
        const a = P[i - 1], b = P[i];
        const dx = b[0] - a[0], dy = b[1] - a[1], dist = Math.hypot(dx, dy) || 1e-6;
        const L = this.seg * maxLen;
        const diff = (dist - L) / dist;
        if (i === 1) { b[0] -= dx * diff; b[1] -= dy * diff; }
        else { a[0] += dx * diff * 0.5; a[1] += dy * diff * 0.5; b[0] -= dx * diff * 0.5; b[1] -= dy * diff * 0.5; }
      }
      P[0][0] = ax; P[0][1] = ay;
    }
    // snap if teleported
    const dx = P[this.n - 1][0] - ax, dy = P[this.n - 1][1] - ay;
    if (dx * dx + dy * dy > (this.seg * this.n * 3) ** 2) this.reset(ax, ay);
  }
}
