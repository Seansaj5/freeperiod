// CPU players (levels 1-9) and the training dummy. The AI "holds a controller": it produces the same input frames
// a person would, so it plays by the same rules. Before it swings it predicts where both fighters will be when the
// move comes out, so it only commits to attacks that can land. Lower levels react later, misjudge more and drop combos.
import { clamp, lerp, sign, rng, DEG } from './util.js';
import { KB_SPEED, HITSTUN_MUL } from './game.js';

const N = () => ({ x: 0, y: 0, jump: false, attack: false, special: false, shield: false, grab: false, smash: false, super: false, taunt: false, cx: 0, cy: 0, ax: 0, ay: 0, dig: true });
const GROUND = ['jab1', 'ftilt', 'utilt', 'dtilt', 'fsmash', 'usmash', 'dsmash', 'grab'];
const AIR = ['nair', 'fair', 'bair', 'uair', 'dair'];
const TIER = { jab1: 0, jab2: 0, jab3: 2, dtilt: 1, ftilt: 1, utilt: 1, dashattack: 1, nair: 1, uair: 1, fair: 2, bair: 2, dair: 2, fsmash: 3, usmash: 3, dsmash: 3 };
const DIR = { jab1: [0, 0], ftilt: [1, 0], utilt: [0, 0.6], dtilt: [0, -0.6], fsmash: [1, 0], usmash: [0, 0.6], dsmash: [0, -0.6], grab: [0, 0], nair: [0, 0], fair: [1, 0], bair: [-1, 0], uair: [0, 1], dair: [0, -1] };

// where a fighter will be in n frames if nothing else happens
function ahead(F, n, G, drift = 0) {
  const S = F.S, M = G.stage.main;
  let x = F.x, y = F.y, vx = F.vx, vy = F.vy, kx = F.kbx, ky = F.kby;
  const floor = x > M.x1 && x < M.x2 && y <= M.y + 1 ? M.y : 1e9;
  if (F.grounded) {
    for (let i = 0; i < n; i++) { x += vx + kx; kx *= 0.9; if (F.state === 'attack' || F.state === 'land' || F.state === 'hitstun' || F.state === 'shield') vx *= 0.82; }
    return { x: clamp(x, M.x1, M.x2), y };
  }
  for (let i = 0; i < n; i++) {
    const m = Math.hypot(kx, ky);
    if (m > 0) { const k = Math.max(0, m - G.LAUNCH_DECAY) / m; kx *= k; ky *= k; }
    vy = Math.min(vy + S.gravity, F.fastFall ? S.ffFall : S.maxFall);
    if (drift) vx = clamp(vx + drift * S.airAccel, -S.airSpeed, S.airSpeed);
    x += vx + kx; y += vy + ky;
    if (y >= floor) { y = floor; vy = 0; ky = 0; }
  }
  return { x, y };
}

// would A's move connect with B if its frame counter is at `mf` now? (`wait` = frames before it starts, `face` = facing)
// returns the frames until contact, or -1
function connects(A, B, m, G, { mf = 0, wait = 0, face = A.facing, drift = 0, slop = 0, from = null } = {}) {
  if (!m || !m.hit) return -1;
  const air = m.kind === 'air';
  const Hr = B.S.hurtR + slop, low = B.state === 'knockdown' || B.state === 'crouch';
  let first = 99, lastF = 0;
  for (const h of m.hit) { first = Math.min(first, h.f[0]); lastF = Math.max(lastF, Math.min(h.f[1], h.f[0] + 7)); }
  for (let f = Math.max(first, mf + 1); f <= lastF; f += f === first ? 1 : 2) {
    const t = wait + f - mf;
    const a = from ? ahead({ ...from, S: A.S }, t, G, drift) : ahead(A, t, G, air ? drift : 0), b = ahead(B, t, G);
    if (m.lunge && !air && f > m.lunge[0]) a.x += face * Math.min(24, Math.max(0, (Math.abs(b.x - a.x) - 24) * 0.5));
    if (A.moveId === 'dashattack' || m.start && !air && m.fric) a.x += face * Math.min(70, f * 8);
    for (const h of m.hit) {
      if (f < h.f[0] || f > h.f[1]) continue;
      if (h.grab && !B.grounded) continue;
      const hx = a.x + h.x * face, hy = a.y + h.y;
      const y1 = b.y - Hr * 0.7, y2 = b.y - (low ? B.S.height * 0.5 : B.S.height) + Hr * 0.9;
      const dy = hy > y1 ? hy - y1 : hy < y2 ? y2 - hy : 0, dx = hx - b.x;
      if (dx * dx + dy * dy <= (h.r + Hr) * (h.r + Hr)) return t;
    }
  }
  return -1;
}

// frames until a fighter can act again
function busy(T) {
  if (T.hitlag > 0 && T.state !== 'hitstun') return T.hitlag + 6;
  switch (T.state) {
    case 'attack': return T.move ? Math.max(0, (T.move.iasa || T.move.frames) - T.mf) : 0;
    case 'land': return Math.max(0, T.landLag - T.sf);
    case 'hitstun': return T.hitstun + T.hitlag;
    case 'dizzy': return T.dizzy; case 'trapped': return T.trapped;
    case 'helpless': return 24; case 'knockdown': return Math.max(0, 14 - T.sf);
    case 'shielddrop': return 4 - T.sf; case 'spot': return 20 - T.sf; case 'roll': return T.S.rollFrames - T.sf;
    case 'airdodge': return Math.max(0, (T.data?.dir ? 20 : 26) - T.sf);
    default: return 0;
  }
}

export class CPU {
  constructor(level = 5, seed = 1, mode = 'cpu') {
    this.level = clamp(level, 1, 9);
    this.mode = mode; // 'cpu' or a training dummy behavior
    this.r = rng(seed * 7919 + level);
    this.q = [];
    this.holdShield = 0; this.moveX = 0; this.ledgeWait = 0;
    this.plan = 'in'; this.planT = 0; this.cool = 0; this.hitKey = ''; this.seen = null; this.edgeOk = false;
    const k = (this.level - 1) / 8;
    this.react = Math.round(lerp(26, 5, k));     // frames before it answers something it sees
    this.aggr = lerp(0.12, 0.97, k);             // how often it takes an opening
    this.defend = lerp(0.04, 0.72, k * k);
    this.recover = lerp(0.55, 1, k);
    this.combo = lerp(0, 0.97, Math.pow(k, 1.3));
    this.tech = lerp(0, 0.85, k);
    this.edgeguard = lerp(0, 0.75, k);
    this.slop = lerp(17, 0, k);                  // how badly it misjudges distance
    this.rest = lerp(62, 3, Math.pow(k, 0.65));                  // breathing room between attacks
  }
  press(fields, frames = 1) { for (let i = 0; i < frames; i++) this.q.push({ ...fields }); this.q.push({}); }

  think(F, G) {
    const out = this.think2(F, G);
    // never walk off the main stage by accident
    const M = G.stage.main;
    if (F.grounded && F.plat === M && this.mode === 'cpu' && !this.edgeOk) {
      const pad = 12 + Math.abs(F.vx) * 4;
      if ((out.x > 0 && F.x > M.x2 - pad) || (out.x < 0 && F.x < M.x1 + pad)) { out.x = 0; this.moveX = 0; }
    }
    return out;
  }

  think2(F, G) {
    const out = N();
    if (this.mode !== 'cpu') return this.dummy(F, G, out);
    if (G.phase !== 'play') return out;
    const st = F.state, M = G.stage.main;
    if (this.cool > 0) this.cool--;
    const offstage = !F.grounded && st !== 'respawn' && st !== 'ledge' && st !== 'ledgeact' && (F.x < M.x1 - 2 || F.x > M.x2 + 2 || F.y > M.y + 4);
    if ((offstage && !this.qRec && !this.edgeOk) || st === 'hitstun') this.q.length = 0;
    const T = this.target(F, G);
    // a hit just landed: continue the combo
    if (st === 'attack' && F.confirm > 0 && T) { const c = this.follow(F, G, T, out); if (c) return c; }
    if (F.hitlag > 0) return out;
    // queued presses first
    if (this.q.length) {
      Object.assign(out, this.q.shift());
      if (!this.q.length) this.qRec = false;
      return out;
    }
    this.qRec = false;
    if (this.holdShield > 0) { this.holdShield--; out.shield = true; if (st === 'shield' && T && this.holdShield < 3 && busy(T) > 8) this.outOfShield(F, G, T); return out; }
    if (st === 'hitstun') return this.launched(F, G, out);
    if (st === 'grabbed' || st === 'trapped' || st === 'dizzy' || st === 'captured') {
      if (this.r() < 0.12 + this.level * 0.05) out[['attack', 'special', 'jump'][Math.floor(this.r() * 3)]] = true;
      out.x = this.r() < 0.5 ? -1 : 1;
      return out;
    }
    if (st === 'grabbing') return this.throwThem(F, G, T, out);
    if (st === 'ledge') return this.ledge(F, G, out);
    if (st === 'respawn') { if (this.r() < 0.05) out.x = sign(T ? T.x - F.x : 0) || 1; return out; }
    if (offstage) {
      const near = T && Math.abs(F.x) < Math.max(-M.x1, M.x2) + 90 && F.y < M.y + 20 && F.jumpsLeft > 0;
      if (this.edgeOk && near && !T.grounded) return this.airborne(F, G, T, out);
      this.edgeOk = false;
      return this.recoverTo(F, G, out);
    }
    if (F.grounded) this.edgeOk = false;
    if (!T) return out;
    if (!F.grounded) return this.airborne(F, G, T, out);
    if (st === 'attack' || st === 'land' || st === 'squat' || st === 'shieldstun' || st === 'knockdown' || st === 'getup' || st === 'tech' || st === 'roll' || st === 'spot') {
      if (st === 'knockdown' && this.r() < 0.06 + this.level * 0.02) { out.x = this.r() < 0.6 ? (this.r() < 0.5 ? -1 : 1) : 0; out.attack = !out.x; }
      if (st === 'squat') { out.x = this.moveX; out.jump = this.highJump; }
      return out;
    }
    return this.ground(F, G, T, out);
  }

  // ---- on the ground, free to act ----
  ground(F, G, T, out) {
    const M = G.stage.main, ai = F.char.ai || {};
    const dx = T.x - F.x, adx = Math.abs(dx), face = sign(dx) || F.facing;
    const dy = T.y - F.y; // negative = they are above
    const tOff = T.x < M.x1 - 4 || T.x > M.x2 + 4 || T.y > M.y + 10;
    const safe = T.intangible || T.state === 'respawn';

    if (this.guard(F, G, T, out)) return out;
    if (G.rules.supers && F.meter >= 100 && !safe && !tOff && adx < (ai.superRange || 160) && Math.abs(dy) < 34 && (busy(T) > 10 || this.r() < 0.02 * this.aggr)) { this.press({ super: true, x: face * 0.5 }, 2); return out; }
    if (tOff && !safe) return this.edgeGuard(F, G, T, out);

    // both close and nobody committed: put a shield up now and then (grabs and parries come from here)
    if (!safe && adx < 64 && Math.abs(dy) < 40 && busy(T) < 3 && T.state !== 'hitstun' && this.r() < this.defend * (this.cool > 0 ? 0.05 : 0.022)) { this.holdShield = 9 + Math.floor(this.r() * 14); out.shield = true; return out; }
    const lag = busy(T), open = lag > 6;
    // pick an attack that will land
    if (!safe && this.cool <= 0 && (this.r() < this.aggr * (open ? 0.6 : 0.16))) {
      const id = this.best(F, G, T, GROUND, face, { lag });
      if (id) { this.swing(F, G, T, id, face); return out; }
    }
    // they are above: meet them in the air
    if (!safe && dy < -50 && adx < 70 && this.r() < this.aggr * (T.state === 'hitstun' || T.state === 'helpless' ? 0.5 : 0.05)) { this.hop(out, sign(dx), dy < -80); return out; }
    if (safe) { // give a respawning or rolling rival some space
      out.x = adx < 90 ? -face : 0; this.moveX = out.x; return out;
    }
    // choose what to do with the space between us, and stick to it for a moment
    if (--this.planT <= 0) {
      const r = this.r();
      this.plan = open && this.r() < this.aggr ? 'in' : r < 0.2 + this.aggr * 0.42 ? 'in' : r < 0.62 + this.aggr * 0.3 ? (adx > 120 ? 'zone' : 'space') : 'wait';
      this.planT = 10 + Math.floor(this.r() * (this.plan === 'in' ? 40 : 22));
    }
    if (this.plan === 'zone' && this.cool <= 0 && adx > (ai.zone?.[0] ?? 110) && adx < 330 && Math.abs(dy) < 60) {
      if (this.r() < 0.06 + this.aggr * 0.06) { F.facing = face; this.press({ special: true }, ai.zoneHold ? 6 + Math.floor(this.r() * ai.zoneHold) : 1); this.cool = this.rest + 20; this.planT = 0; return out; }
    }
    if (this.plan === 'space' && adx < 110) { out.x = -face; this.moveX = out.x; if (adx > 85) this.planT = 0; return out; }
    if (this.plan === 'wait') { this.moveX = 0; return out; }
    // go in: run up, slide in, or jump in
    if (this.cool <= 0) {
      const side = ai.side;
      if (side && adx > side[0] && adx < side[1] && Math.abs(dy) < 20 && this.r() < 0.02 + (open ? 0.1 : 0)) { this.press({ special: true, x: face }, 1); this.cool = this.rest + 10; return out; }
      if (F.state === 'run' && adx > 60 && adx < 100 && Math.abs(dy) < 16 && this.r() < 0.06 * this.aggr) { this.press({ attack: true, x: face }, 1); this.cool = this.rest; return out; }
      if (adx > 50 && adx < 130 && this.r() < 0.05 * this.aggr) { this.hop(out, face, dy < -60); return out; }
    }
    if (adx > 150 && Math.abs(dy) < 50 && F.dashCd <= 0 && this.r() < 0.08 + this.aggr * 0.12) { const hold = 2 + Math.floor(this.r() * 16); this.press({ shield: true, x: face }, hold); Object.assign(out, this.q.shift()); return out; }
    if (adx > 30) { out.x = face; this.moveX = face; } else { out.x = 0; this.moveX = 0; if (sign(dx) !== F.facing && this.r() < 0.2) out.x = face; }
    return out;
  }

  hop(out, dir, high = false) { this.moveX = dir; this.highJump = high; out.jump = true; out.x = dir; this.jumpSwing = true; }

  // the best move out of a list, scored by damage, KO chance and how safe it is; '' when nothing would land
  best(F, G, T, list, face, { lag = 0, wait = 0, from = null, need = false } = {}) {
    let top = '', score = -1e9;
    for (const id of list) {
      const m = F.char.moves[id]; if (!m || !m.hit) continue;
      const f = id === 'bair' ? F.facing : id === 'fair' || m.kind === 'air' ? F.facing : face;
      const t = connects(F, T, m, G, { wait, face: f, slop: (this.r() - 0.35) * this.slop, drift: m.kind === 'air' ? sign(T.x - F.x) : 0, from });
      if (t < 0 || (need && t > lag)) continue;
      const h = m.hit[0], dmg = h.dmg || 8;
      let v = dmg * 0.5 - t * 0.35 + this.r() * 5;
      if (h.grab) { v = T.shielding ? 16 : 4 + this.r() * 3; if (T.state === 'hitstun') continue; }
      else if (T.shielding) v -= 7;
      if (t <= lag) v += 5;
      if (TIER[id] === 3) v -= t <= lag ? 4 : 13; // big swings only when they land for free...
      if (!h.grab && T.percent > 45) { const kb = G.calcKB(h, dmg, T.percent + dmg, T.S.weight); if (this.kills(G, T, h, kb, f)) v += 9 + this.level; } // ...or finish the job
      if ((id === 'utilt' || id === 'dtilt') && T.percent < 70) v += 3.5;
      if (id === 'jab1' && T.percent < 100) v += 2;
      if (v > score) { score = v; top = id; }
    }
    return top;
  }
  kills(G, T, h, kb, face) {
    const a = h.ang * DEG, v = kb * KB_SPEED, dir = h.back ? -face : face;
    let vy = -Math.sin(a) * v; if (T.grounded && vy > 0) vy = -vy * 0.8;
    return G.predict(T, Math.cos(a) * v * dir, vy, Math.floor(kb * HITSTUN_MUL));
  }

  swing(F, G, T, id, face) {
    const [x, y] = DIR[id];
    if (id === 'grab') { if (face !== F.facing) F.facing = face; this.press({ grab: true }, 1); }
    else if (TIER[id] === 3) this.press({ smash: true, x: x * face, y }, busy(T) > 30 ? 12 + Math.floor(this.r() * 30) : 2 + Math.floor(this.r() * 3));
    else { if (face !== F.facing && !x) F.facing = face; this.press({ attack: true, x: x * face, y }, 2); }
    this.cool = Math.round(this.rest * (0.5 + this.r()));
    this.planT = 0;
  }

  // ---- a hit landed: cancel into whatever will still reach ----
  follow(F, G, T, out) {
    const key = F.string + F.stats.hits;
    if (this.hitKey === key) return null;
    this.hitKey = key; this.q.length = 0;
    const V = F.lastTarget && !F.lastTarget.dead ? F.lastTarget : T;
    if (this.r() > this.combo || V.state !== 'hitstun') { if (F.moveId.startsWith('jab') && this.r() < 0.4 + this.combo * 0.5) { this.press({ attack: true }, 1); this.q.push({}, {}); this.press({ attack: true }, 1); } return null; }
    const lag = V.hitstun, used = F.string.split(' '), cur = TIER[F.moveId] ?? 9;
    const dx = V.x - F.x, face = sign(dx) || F.facing;
    const can = (id) => !used.includes(id) && cur < 3 && !id.startsWith('jab');
    const now = this.best(F, G, V, (F.grounded ? GROUND.filter((id) => id !== 'grab') : AIR).filter(can), face, { lag, need: true });
    if (now) {
      const [x, y] = DIR[now], s = F.grounded ? face : F.facing;
      const b = TIER[now] === 3 ? { smash: true, x: x * s, y } : { attack: true, x: x * s, y: F.grounded ? y : y };
      this.press(b, 2); Object.assign(out, this.q.shift()); return out;
    }
    const ai = F.char.ai || {};
    // nothing aimed will reach: tap attack and let the follow-up find them
    if (cur < 3 && this.r() < 0.55) { this.press({ attack: true }, 2); Object.assign(out, this.q.shift()); return out; }
    if (cur < 3 && F.grounded && ai.link && Math.abs(dx) > 24 && Math.abs(dx) < ai.link[0] && Math.abs(V.y - F.y) < ai.link[1] && this.r() < 0.7) { this.press({ special: true, x: face }, 1); Object.assign(out, this.q.shift()); return out; }
    // launched upward: jump after them
    if (cur < 3 && V.y < F.y - 4 && Math.abs(dx) < 80 && (F.grounded || F.jumpsLeft > 0)) { this.highJump = V.y + V.kby * 6 < F.y - 70; this.moveX = Math.abs(dx) > 10 ? face : 0; this.jumpSwing = true; out.jump = true; out.x = this.moveX; return out; }
    return null;
  }

  // ---- in the air over the stage ----
  airborne(F, G, T, out) {
    const M = G.stage.main, dx = T.x - F.x, dy = T.y - F.y, adx = Math.abs(dx);
    const over = F.x > M.x1 + 10 && F.x < M.x2 - 10;
    if (F.state === 'attack' || F.state === 'helpless' || F.state === 'airdodge') {
      out.x = !over ? (F.x > 0 ? -1 : 1) : adx > 14 ? sign(dx) : 0;
      if (F.state === 'attack' && F.vy > 0 && over && this.level > 5 && F.move?.kind === 'air' && F.mf > 5 && F.mf % 3 === 0) out.y = -1;
      return out;
    }
    if (F.state !== 'air') return out;
    const hot = T.state === 'hitstun' || busy(T) > 8;
    if (!T.intangible && T.state !== 'respawn' && (this.cool <= 0 || hot) && this.r() < this.aggr * (hot || this.jumpSwing ? 0.75 : 0.3)) {
      const id = this.best(F, G, T, over ? AIR : AIR.filter((k) => k !== 'dair'), sign(dx) || F.facing, { lag: busy(T) });
      if (id) { const [x, y] = DIR[id]; this.press({ attack: true, x: x * F.facing, y }, 2); this.jumpSwing = false; this.cool = Math.round(this.rest * 0.6); return out; }
    }
    // something is about to hit us: dodge
    if (!F.airdodgeUsed && this.r() < this.defend * 0.3 && T.state === 'attack' && T.mf >= this.react * 0.7 && connects(T, F, T.move, G, { mf: T.mf }) > 0) { this.press({ shield: true }, 1); return out; }
    if (hot && dy < -46 && adx < 90 && F.jumpsLeft > 0 && F.vy > -3 && this.r() < this.combo * 0.5) { out.jump = true; out.x = sign(dx); this.jumpSwing = true; return out; }
    out.x = !over ? (F.x > 0 ? -1 : 1) : adx > 12 ? sign(dx) : 0;
    // they are waiting right below: drift away sometimes instead of dropping on their head
    if (over && dy > 40 && adx < 40 && T.grounded && !hot && this.level > 4) out.x = F.x > 0 ? -1 : 1;
    if (F.vy > 0 && over && dy > 20 && adx < 60 && this.r() < 0.08 * this.aggr) this.press({ y: -1, x: out.x }, 2);
    return out;
  }

  // ---- defence: answer an attack that would land ----
  guard(F, G, T, out) {
    const face = sign(T.x - F.x) || 1;
    for (const A of G.fighters) {
      if (A === F || A.team === F.team || A.state !== 'attack' || !A.move || !A.move.hit || A.mf < this.react) continue;
      const key = A.slot + A.moveId + A.string.length;
      if (this.seen === key) continue;
      const t = connects(A, F, A.move, G, { mf: A.mf });
      if (t < 0 || t > 14) continue;
      this.seen = key; // one decision per attack
      if (this.r() > this.defend) continue;
      const k = this.r(), grab = A.move.hit[0].grab || A.move.hit[0].cmd;
      if (grab) { if (k < 0.7) this.hop(out, -face); else this.press({ shield: true, y: -1 }, 2); return true; }
      if (this.level >= 7 && k < 0.16 + (this.level - 7) * 0.06) { for (let i = 0; i < t - 3; i++) this.q.push({}); this.press({ shield: true }, 6); return true; } // parry
      if (k < 0.72) { this.holdShield = t + 8 + Math.floor(this.r() * 6); out.shield = true; return true; }
      if (k < 0.86) { this.q.push({ shield: true }, { shield: true, x: -face }, {}); return true; }
      this.q.push({ shield: true }, { shield: true, y: -1 }, {}); return true;
    }
    for (const p of G.projs) {
      if (p.owner === F.slot || !p.vx) continue;
      const pdx = F.x - p.x;
      if (Math.abs(pdx) > 80 || sign(p.vx) !== sign(pdx) || Math.abs(p.y - (F.y - 30)) > 34 || this.seen === 'p' + p.id) continue;
      this.seen = 'p' + p.id;
      if (this.r() > this.defend + 0.1) continue;
      if (F.char.ai?.reflect && this.r() < 0.5) this.press({ special: true, y: -0.6 }, 1);
      else if (this.r() < 0.5) { this.holdShield = 12; out.shield = true; } else this.hop(out, sign(T.x - F.x), true);
      return true;
    }
    return false;
  }
  outOfShield(F, G, T) {
    if (this.r() > this.aggr) return;
    const face = sign(T.x - F.x) || F.facing;
    const up = connects(F, T, F.char.moves.usmash, G, { face });
    this.holdShield = 0;
    if (up > 0 && up < busy(T)) this.press({ smash: true, y: 0.6 }, 2);
    else if (T.grounded && Math.abs(T.x - F.x) < 42) this.press({ grab: true }, 1);
  }
  throwThem(F, G, T, out) {
    if (F.sf < 8 || !F.grabbing) return out;
    if (F.sf < 30 && this.r() < 0.06) { out.attack = true; return out; }
    if (this.r() > 0.06 + this.level * 0.015) return out;
    const V = F.grabbing, M = G.stage.main;
    const toEdge = F.x > 0 ? 1 : -1, near = Math.min(M.x2 - F.x, F.x - M.x1) < 90;
    if (near || V.percent > 90) out.x = toEdge; else if (V.percent < 60 && this.r() < 0.75) out.y = -1; else out.y = 1;
    return out;
  }
  launched(F, G, out) {
    const M = G.stage.main;
    if (this.level > 3) { out.x = F.x > 0 ? -1 : 1; out.y = this.level > 5 && F.kbSpeed > 9 ? 0.7 : 0; }
    if (F.meter >= 50 && F.meter < 92 && F.combo >= 3 && F.percent > 35 && this.r() < this.level * 0.004) out.super = true;
    if (F.x > M.x1 && F.x < M.x2 && F.y > M.y - 26 && F.y < M.y && F.vy + F.kby > 0 && this.r() < this.tech) out.shield = true;
    return out;
  }

  // ---- they are off the stage ----
  edgeGuard(F, G, T, out) {
    const M = G.stage.main, side = T.x < 0 ? -1 : 1;
    const edgeX = side < 0 ? M.x1 + 26 : M.x2 - 26, d = edgeX - F.x;
    if (Math.abs(d) > 14) { out.x = sign(d); this.moveX = out.x; return out; }
    this.moveX = 0; F.facing = side;
    if (this.cool > 0) return out;
    const id = this.best(F, G, T, ['dtilt', 'ftilt', 'dsmash', 'fsmash', 'utilt'], side, {});
    if (id && this.r() < this.aggr * 0.5) { this.swing(F, G, T, id, side); return out; }
    const gap = Math.abs(T.x - F.x);
    // jump out and hit them before they get back
    if (T.state !== 'ledge' && gap > 30 && gap < 120 && T.y < M.y + 40 && T.y > M.y - 120 && this.r() < this.edgeguard * 0.05) { this.edgeOk = true; this.hop(out, side, T.y < M.y - 60); return out; }
    if (gap > 60 && gap < 220 && Math.abs(T.y - F.y) < 50 && this.r() < 0.02) { this.press({ special: true }, F.char.ai?.zoneHold ? 16 : 1); this.cool = this.rest + 10; }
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
    if (!F.airdodgeUsed && adx > 60 && !under && below > -150) { out.shield = true; out.x = toward; out.y = below > -10 ? 0.9 : 0.25; rec({ shield: true, x: toward, y: out.y }, 12); return out; }
    if ((F.char.ai?.recover || 'rise') === 'rise') {
      if (F.char.ai?.sideRecover && !F.usedSide && adx > 95 && below < 60 && below > -140 && !under) { out.special = true; out.x = toward; rec({ x: toward }, 2); return out; }
      if (!F.usedUp && falling && (below > -60 || adx > 80)) { out.special = true; out.y = 1; out.x = 0; rec({ y: 1, x: under ? side : toward }, 40); }
      return out;
    }
    // aimed zip: reaches ~175 from the hand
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
    if (this.ledgeWait <= 0) this.ledgeWait = 8 + Math.floor(this.r() * (44 - this.level * 3));
    this.ledgeWait--;
    if (this.ledgeWait > 0) return out;
    const k = this.r(), toward = -(F.ledge ? F.ledge.side : 1), T = this.target(F, G);
    const camped = T && Math.abs(T.x - F.x) < 60;
    if (camped ? k < 0.15 : k < 0.5) out.x = toward;
    else if (k < 0.55) out.jump = true;
    else if (k < 0.82) out.shield = true;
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
