// CPU players (levels 1-9) and the training dummy. The AI "holds a controller": it produces the same input frames
// a person would, so it plays by the same rules.
import { clamp, lerp, sign, rng } from './util.js';

const ATTACKS = ['jab1', 'ftilt', 'utilt', 'dtilt', 'fsmash', 'usmash', 'dsmash', 'dashattack', 'nair', 'fair', 'bair', 'uair', 'dair', 'grab'];

// reach box of each move relative to the fighter (x forward), from its hitboxes
const reachCache = new Map();
function reach(char) {
  let r = reachCache.get(char.id);
  if (r) return r;
  r = {};
  for (const id of ATTACKS) {
    const m = char.moves[id];
    if (!m || !m.hit) continue;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, f0 = 99;
    for (const h of m.hit) { x0 = Math.min(x0, h.x - h.r); x1 = Math.max(x1, h.x + h.r); y0 = Math.min(y0, h.y - h.r); y1 = Math.max(y1, h.y + h.r); f0 = Math.min(f0, h.f[0]); }
    r[id] = { x0, x1, y0, y1, f0 };
  }
  reachCache.set(char.id, r);
  return r;
}

const N = () => ({ x: 0, y: 0, jump: false, attack: false, special: false, shield: false, grab: false, smash: false, super: false, taunt: false, cx: 0, cy: 0, ax: 0, ay: 0 });

export class CPU {
  constructor(level = 5, seed = 1, mode = 'cpu') {
    this.level = clamp(level, 1, 9);
    this.mode = mode; // 'cpu' or a training dummy behavior
    this.r = rng(seed * 7919 + level);
    this.q = [];
    this.wait = 0;
    this.holdShield = 0;
    this.moveX = 0;
    this.lastX = 0;
    this.ledgeWait = 0;
    const k = (this.level - 1) / 8;
    this.react = Math.round(lerp(26, 3, k));
    this.aggr = lerp(0.3, 0.92, k);
    this.defend = lerp(0.04, 0.55, k);
    this.recover = lerp(0.55, 1, k);
    this.combo = lerp(0.05, 0.9, k);
    this.tech = lerp(0, 0.75, k);
    this.edgeguard = lerp(0, 0.7, k);
  }
  press(fields, frames = 1) { for (let i = 0; i < frames; i++) this.q.push({ ...fields }); this.q.push({}); }

  think(F, G) {
    const out = this.think2(F, G);
    // never walk off the main stage by accident
    const M = G.stage.main;
    if (F.grounded && F.plat === M && this.mode === 'cpu' && !this.edgeOk) {
      if ((out.x > 0 && F.x > M.x2 - 16) || (out.x < 0 && F.x < M.x1 + 16)) { out.x = 0; this.moveX = 0; }
    }
    return out;
  }

  think2(F, G) {
    const out = N();
    if (this.mode !== 'cpu') return this.dummy(F, G, out);
    if (G.phase !== 'play') return out;
    const st = F.state;
    const M = G.stage.main;
    const offstage = !F.grounded && st !== 'respawn' && st !== 'ledge' && st !== 'ledgeact' && (F.x < M.x1 - 2 || F.x > M.x2 + 2 || F.y > M.y + 4);
    if (offstage && !this.qRec) this.q.length = 0;
    // queued presses first
    if (this.q.length) {
      const f = this.q.shift();
      Object.assign(out, f);
      if (f.x === undefined) out.x = this.moveX;
      if (!this.q.length) this.qRec = false;
      return out;
    }
    this.qRec = false;
    if (this.holdShield > 0) { this.holdShield--; out.shield = true; return out; }
    // being launched: DI toward the stage, tech near the floor
    if (st === 'hitstun') {
      if (this.level > 3) { out.x = F.x > 0 ? -1 : 1; out.y = this.level > 5 ? 0.7 : 0; }
      const overStage = F.x > M.x1 && F.x < M.x2;
      if (overStage && F.y > M.y - 26 && F.y < M.y && F.vy + F.kby > 0 && this.r() < this.tech) out.shield = true;
      return out;
    }
    if (st === 'grabbed' || st === 'trapped' || st === 'dizzy' || st === 'captured') {
      if (this.r() < 0.15 + this.level * 0.05) out[['attack', 'special', 'jump'][Math.floor(this.r() * 3)]] = true;
      out.x = this.r() < 0.5 ? -1 : 1;
      return out;
    }
    if (st === 'ledge') return this.ledge(F, G, out);
    if (offstage) return this.recoverTo(F, G, out);
    if (st === 'attack' && !F.grounded) { out.x = (F.x < M.x1 + 50 || F.x > M.x2 - 50) ? (F.x > 0 ? -1 : 1) : this.moveX; return out; }
    const T = this.target(F, G);
    if (st === 'respawn') { if (this.r() < 0.05) out.x = sign(T ? T.x - F.x : 0) || 1; return out; }
    if (!T) return out;
    if (this.wait > 0) { this.wait--; out.x = this.moveX; return out; }
    this.wait = Math.max(0, Math.round(this.react * (0.6 + this.r() * 0.8)));

    const dx = T.x - F.x, dy = (T.y - T.S.height * 0.5) - (F.y - F.S.height * 0.5);
    const adx = Math.abs(dx), face = sign(dx) || F.facing;
    const R = reach(F.char);
    const tOff = T.x < M.x1 || T.x > M.x2 || (!T.grounded && T.y > M.y + 10);

    // super when it would connect
    if (G.rules.supers && F.meter >= 100 && adx < (F.char.id === 'drevil' ? 380 : 200) && Math.abs(dy) < 40 && T.state !== 'respawn' && !tOff && this.r() < 0.5) {
      F.facing = face; this.press({ super: true, x: face }, 2); return out;
    }
    // defend against an attack coming in
    if (T.state === 'attack' && T.move && T.move.hit && adx < 75 && Math.abs(dy) < 60 && T.mf < (T.move.hit[0]?.f[0] ?? 0) + 2 && F.grounded && this.r() < this.defend) {
      const k = this.r();
      if (k < 0.6) { this.holdShield = 10 + Math.floor(this.r() * 12); out.shield = true; return out; }
      if (k < 0.8) { this.press({ shield: true, x: -face }, 2); return out; }
      this.press({ shield: true, y: -1 }, 2); return out;
    }
    // projectile coming: shield or jump
    for (const p of G.projs) {
      if (p.owner === F.slot) continue;
      const pdx = F.x - p.x;
      if (Math.abs(pdx) < 70 && sign(p.vx) === sign(pdx) && Math.abs(p.y - (F.y - 30)) < 30 && this.r() < this.defend) {
        if (F.char.id === 'drevil' && this.r() < 0.5) { this.press({ special: true, y: -1 }, 1); return out; }
        if (this.r() < 0.5) { this.holdShield = 12; out.shield = true; } else this.press({ jump: true }, 3);
        return out;
      }
    }
    // shielding opponent up close: grab
    if (T.shielding && adx < 40 && F.grounded && this.r() < this.aggr) { F.facing = face; this.press({ grab: true, x: face }, 1); return out; }
    // edge guard
    if (tOff && T.state !== 'respawn' && this.r() < this.edgeguard + 0.2) return this.edgeGuard(F, G, T, out);
    // combo follow-ups on a stunned opponent
    const stunned = T.state === 'hitstun' || T.state === 'dizzy' || T.state === 'trapped' || T.state === 'knockdown';
    if (stunned && this.r() < this.combo + 0.15) return this.followUp(F, G, T, dx, dy, out, R);
    // in range: attack
    const inRange = (id) => {
      const r = R[id]; if (!r) return false;
      const fx = dx * F.facing;
      return fx > r.x0 - 6 && fx < r.x1 + 6 && dy + T.S.height * 0.4 > r.y0 + F.S.height * 0.5 - 8 && dy - T.S.height * 0.4 < r.y1 + F.S.height * 0.5 + 8;
    };
    if (F.grounded && (st === 'idle' || st === 'walk' || st === 'run' || st === 'dash' || st === 'crouch')) {
      if (sign(dx) !== F.facing && adx < 60) { out.x = face; this.moveX = 0; this.wait = 1; return out; }
      const killPct = 120 - this.level * 5;
      const opts = [];
      if (inRange('jab1')) opts.push(['jab1', 3]);
      if (inRange('ftilt')) opts.push(['ftilt', 3]);
      if (inRange('dtilt')) opts.push(['dtilt', 2]);
      if (inRange('utilt') && dy < -10) opts.push(['utilt', 4]);
      if (inRange('grab') && T.grounded) opts.push(['grab', 2]);
      if (inRange('fsmash') && T.percent > killPct) opts.push(['fsmash', 6]);
      if (inRange('usmash') && dy < -15 && T.percent > killPct - 10) opts.push(['usmash', 5]);
      if (inRange('dsmash') && T.percent > killPct) opts.push(['dsmash', 3]);
      if (opts.length && this.r() < this.aggr) {
        const id = this.pick(opts);
        this.doMove(F, id, face);
        return out;
      }
      // above: jump and up-air
      if (dy < -55 && adx < 50 && this.r() < this.aggr) { this.press({ jump: true }, 6); this.q.push({}, {}, {}, {}); this.press({ attack: true, y: 1 }, 1); return out; }
      // ranged: projectile / special
      if (adx > 110 && this.r() < 0.35 * this.aggr) { F.facing = face; this.press({ special: true }, F.char.id === 'drevil' ? 10 + Math.floor(this.r() * 40) : 1); return out; }
      if (adx > 60 && adx < 150 && this.r() < 0.12 && F.char.id === 'drevil') { this.press({ special: true, x: face }, 1); return out; }
      // aerial approach
      if (adx > 40 && adx < 110 && !tOff && Math.abs(F.x + face * 70) < Math.max(-M.x1, M.x2) - 10 && this.r() < 0.25 * this.aggr) {
        this.moveX = face; this.press({ jump: true, x: face }, 2);
        for (let i = 0; i < 6; i++) this.q.push({ x: face });
        this.press({ attack: true, x: face }, 1);
        return out;
      }
      // approach or space
      if (adx > 34) { this.moveX = face; out.x = face; if (this.r() < 0.15 && adx < 140) { this.press({ attack: true, x: face }, 1); } return out; }
      this.moveX = 0;
      if (this.r() < 0.1) { this.press({ shield: true }, 6); }
      return out;
    }
    // in the air near the target: aerials
    if (!F.grounded && st === 'air') {
      out.x = face;
      const overStage = F.x > M.x1 + 10 && F.x < M.x2 - 10;
      if (!overStage && F.y > M.y - 50) { out.x = F.x > 0 ? -1 : 1; return out; }
      const fx = dx * F.facing;
      if (adx < 45 && Math.abs(dy) < 50) {
        let dir = 'n';
        if (dy < -25) dir = 'u'; else if (dy > 25) dir = 'd'; else if (fx > 8) dir = 'f'; else if (fx < -8) dir = 'b';
        const map = { n: [0, 0], u: [0, 1], d: [0, -1], f: [F.facing, 0], b: [-F.facing, 0] };
        this.press({ attack: true, x: map[dir][0], y: map[dir][1] }, 1);
        return out;
      }
      if (dy < -40 && F.jumpsLeft > 0 && this.r() < 0.3) this.press({ jump: true, x: face }, 1);
      if (dy > 40 && F.vy > 0 && overStage && this.r() < 0.3 && F.y < M.y - 30) { this.press({ y: -1 }, 1); }
      return out;
    }
    out.x = this.moveX;
    return out;
  }

  pick(opts) {
    let tot = 0; for (const o of opts) tot += o[1];
    let r = this.r() * tot;
    for (const o of opts) { r -= o[1]; if (r <= 0) return o[0]; }
    return opts[0][0];
  }

  doMove(F, id, face) {
    const x = face;
    switch (id) {
      case 'jab1': this.press({ attack: true }, 1); if (this.r() < 0.7) { this.q.push({}, {}, {}, {}, {}); this.press({ attack: true }, 1); this.q.push({}, {}, {}, {}, {}); this.press({ attack: true }, 1); } break;
      case 'ftilt': this.press({ attack: true, x: x * 0.5 }, 1); this.q[0].x = x * 0.5; break;
      case 'utilt': this.press({ attack: true, y: 0.5 }, 1); break;
      case 'dtilt': this.press({ y: -1 }, 2); this.press({ attack: true, y: -1 }, 1); break;
      case 'grab': this.press({ grab: true }, 1); this.q.push(...Array(14).fill({})); this.press({ x: this.r() < 0.5 ? x : -x, y: this.r() < 0.3 ? 1 : 0 }, 2); break;
      case 'fsmash': this.press({ smash: true, attack: true, x }, 10 + Math.floor(this.r() * 15)); break;
      case 'usmash': this.press({ smash: true, attack: true, y: 1 }, 8 + Math.floor(this.r() * 10)); break;
      case 'dsmash': this.press({ smash: true, attack: true, y: -1 }, 8 + Math.floor(this.r() * 10)); break;
      default: this.press({ attack: true, x }, 1);
    }
  }

  followUp(F, G, T, dx, dy, out, R) {
    const face = sign(dx) || F.facing;
    const adx = Math.abs(dx);
    if (T.state === 'knockdown') { this.moveX = face; out.x = adx > 30 ? face : 0; if (adx < 40) this.doMove(F, T.percent > 100 ? 'fsmash' : 'ftilt', face); return out; }
    if (F.grounded) {
      if (dy < -50 && adx < 60) { this.press({ jump: true, x: face }, 4); this.q.push({ x: face }, { x: face }); this.press({ attack: true, y: 1 }, 1); return out; }
      if (adx < 40 && Math.abs(dy) < 30) { this.doMove(F, T.percent > 110 ? 'fsmash' : 'ftilt', face); return out; }
      this.moveX = face; out.x = face; return out;
    }
    out.x = face;
    if (adx < 45) this.press({ attack: true, x: dy < -25 ? 0 : face, y: dy < -25 ? 1 : 0 }, 1);
    void R;
    return out;
  }

  edgeGuard(F, G, T, out) {
    const M = G.stage.main;
    const side = T.x < 0 ? -1 : 1;
    const edgeX = side < 0 ? M.x1 + 22 : M.x2 - 22;
    const d = edgeX - F.x;
    if (F.grounded && Math.abs(d) > 10) { out.x = sign(d); this.moveX = sign(d); return out; }
    this.moveX = 0;
    F.facing = side;
    const tx = T.x - F.x, ty = T.y - F.y;
    if (Math.abs(tx) < 50 && ty > -70 && ty < 30) {
      if (this.r() < 0.5) this.press({ smash: true, attack: true, y: -1 }, 3);
      else this.press({ smash: true, attack: true, x: side }, 3);
      return out;
    }
    if (Math.abs(tx) < 200 && this.r() < 0.15) this.press({ special: true }, F.char.id === 'drevil' ? 20 : 1);
    return out;
  }

  recoverTo(F, G, out) {
    const M = G.stage.main;
    const side = F.x < (M.x1 + M.x2) / 2 ? -1 : 1;
    const lx = side < 0 ? M.x1 : M.x2, ly = M.y;
    const toward = -side;
    const adx = Math.abs(lx - F.x);
    const below = F.y - ly; // + means under the ledge
    const under = F.x > M.x1 - 8 && F.x < M.x2 + 8 && F.y > ly + 4;
    out.x = under ? side : toward;
    if (F.state === 'helpless') { out.x = under ? side : toward; return out; }
    if (F.state !== 'air') return out;
    if (this.r() > this.recover && this.r() < 0.08) return out; // low levels sometimes hesitate
    const rec = (fields, n) => { this.qRec = true; for (let i = 0; i < n; i++) this.q.push({ ...fields }); };
    const falling = F.vy > -0.5;
    if (F.jumpsLeft > 0) {
      if (falling && (below > -25 || (adx > 150 && below > -100))) { out.jump = true; out.x = under ? side : toward; }
      return out;
    }
    if (F.vy < -1) return out;
    if (F.char.id === 'drevil') {
      if (!F.usedSide && adx > 95 && below < 60 && below > -140 && !under) { out.special = true; out.x = toward; rec({ x: toward }, 2); return out; }
      if (!F.usedUp && falling && (below > -60 || adx > 80)) { out.special = true; out.y = 1; out.x = 0; rec({ y: 1, x: under ? side : toward }, 40); }
      return out;
    }
    // Web Dude: Web Zip reaches ~175 from the hand
    if (F.usedUp) return out;
    const tx = lx + toward * 6, ty = ly - 14;
    const hx = F.x, hy = F.y - 44;
    const dist = Math.hypot(tx - hx, ty - hy);
    const ledgeAbove = ty < hy + 24;
    if (!under && (!ledgeAbove || dist > 165) && below < 30) return out; // keep drifting in
    let ax = tx - hx, ay = -(ty - hy);
    if (under) { ax = side * 0.7; ay = 1; }
    const m = Math.hypot(ax, ay) || 1;
    const d = { x: ax / m, y: Math.max(0.36, ay / m) };
    out.special = true; out.x = 0; out.y = 1;
    rec(d, 7);
    return out;
  }

  ledge(F, G, out) {
    if (this.ledgeWait <= 0) this.ledgeWait = 8 + Math.floor(this.r() * (40 - this.level * 3));
    this.ledgeWait--;
    if (this.ledgeWait > 0) return out;
    const k = this.r();
    const toward = -(F.ledge ? F.ledge.side : 1);
    if (k < 0.35) out.x = toward;
    else if (k < 0.6) out.jump = true;
    else if (k < 0.8) out.shield = true;
    else out.attack = true;
    this.ledgeWait = 0;
    return out;
  }

  target(F, G) {
    let best = null, bd = 1e9;
    for (const o of G.fighters) {
      if (o === F || o.dead || o.state === 'out' || o.team === F.team) continue;
      const d = Math.abs(o.x - F.x) + Math.abs(o.y - F.y) * 0.6;
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }

  // training dummy behaviors
  dummy(F, G, out) {
    const m = this.mode;
    if (F.state === 'ledge') { out.x = -(F.ledge ? F.ledge.side : 1); return out; }
    const M = G.stage.main;
    if (!F.grounded && (F.x < M.x1 || F.x > M.x2) && m !== 'stand') return this.recoverTo(F, G, out);
    if (m === 'crouch') out.y = -1;
    else if (m === 'shield') out.shield = !(F.state === 'shield' && F.shieldHP < 8);
    else if (m === 'jump') { if (F.grounded && F.state === 'idle' && (G.frame % 50) === 0) out.jump = true; }
    else if (m === 'walk') { if (G.frame % 240 < 120) out.x = 0.6; else out.x = -0.6; if (F.x > M.x2 - 40) out.x = -0.6; if (F.x < M.x1 + 40) out.x = 0.6; }
    else if (m === 'run') { const ph = G.frame % 160; out.x = ph < 80 ? 1 : -1; if (F.x > M.x2 - 50) out.x = -1; if (F.x < M.x1 + 50) out.x = 1; }
    return out;
  }
}
