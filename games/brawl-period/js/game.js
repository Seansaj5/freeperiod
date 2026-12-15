// A match: fighters, projectiles, the stage, hit resolution, KOs, respawns and the rules.
// Visual and audio side effects are queued as events (this.ev) so the same stream can drive the local
// renderer and be sent to online guests.
import { Fighter, SHIELD_MAX, BURST_COST } from './fighter.js';
import { CHARS } from './chars/index.js';
import { stageFor } from './stage-art.js';
import { clamp, sign, DEG } from './util.js';

// Launches start fast and brake hard: same distance as a softer curve, but the hit reads instantly and the target is
// still close by when hitstun ends, which is what makes follow-ups possible.
export const KB_SPEED = 0.18;
export const LAUNCH_DECAY = 0.5;
export const HITSTUN_MUL = 0.5;
const COMBO_CAP = 12; // the hit that ends a combo, however many people are in on it

// The more fighters, the bigger the stage.
export function stageGeometry(id, players = 2) {
  const def = stageFor(id, players);
  const main = { ...def.main, soft: false, main: true };
  const plats = (def.plats || []).map((p) => ({ ...p, soft: true }));
  const ledges = [
    { x: main.x1, y: main.y, side: -1, occupant: null },
    { x: main.x2, y: main.y, side: 1, occupant: null },
  ];
  return { id: def.id, name: def.name, def, main, plats, ledges, blast: def.blast, music: def.music, respawn: { x: 0, y: -190 } };
}

function segDist2(ax, ay, bx, by, cx, cy, dx, dy) {
  // squared distance between segments AB and CD
  const d1x = bx - ax, d1y = by - ay, d2x = dx - cx, d2y = dy - cy, rx = ax - cx, ry = ay - cy;
  const a = d1x * d1x + d1y * d1y, e = d2x * d2x + d2y * d2y, f = d2x * rx + d2y * ry;
  let s, t;
  if (a <= 1e-9 && e <= 1e-9) { s = t = 0; }
  else if (a <= 1e-9) { s = 0; t = clamp(f / e, 0, 1); }
  else {
    const c = d1x * rx + d1y * ry;
    if (e <= 1e-9) { t = 0; s = clamp(-c / a, 0, 1); }
    else {
      const b = d1x * d2x + d1y * d2y, den = a * e - b * b;
      s = den !== 0 ? clamp((b * f - c * e) / den, 0, 1) : 0;
      t = (b * s + f) / e;
      if (t < 0) { t = 0; s = clamp(-c / a, 0, 1); } else if (t > 1) { t = 1; s = clamp((b - c) / a, 0, 1); }
    }
  }
  const px = ax + d1x * s - (cx + d2x * t), py = ay + d1y * s - (cy + d2y * t);
  return px * px + py * py;
}

export function hurtbox(B) {
  const S = B.S, r = S.hurtR;
  if (B.state === 'knockdown' || (B.state === 'getup' && B.sf < 10)) return { x1: B.x - S.height * 0.4, y1: B.y - r * 0.8, x2: B.x + S.height * 0.4, y2: B.y - r * 0.8, r: r * 0.8 };
  const crouch = B.state === 'crouch' || (B.state === 'attack' && B.moveId === 'dtilt');
  const top = crouch ? S.height * 0.62 : S.height;
  return { x1: B.x, y1: B.y - r * 0.7, x2: B.x, y2: B.y - top + r * 0.9, r };
}

export class Match {
  constructor(setup) {
    this.setup = setup;
    this.mode = setup.mode || 'versus';
    this.rules = { stocks: 3, time: 0, ratio: 1, supers: true, ...(setup.rules || {}) };
    this.training = this.mode === 'training';
    this.stage = stageGeometry(setup.stage || 'rooftop', setup.players.length);
    this.LAUNCH_DECAY = LAUNCH_DECAY;
    this.deadzone = setup.deadzone ?? 0.28;
    this.tapJumpOn = setup.tapJump ?? true;
    this.fighters = [];
    this.projs = [];
    this.ev = [];
    this.frame = 0;
    this.phase = setup.skipIntro ? 'play' : 'intro';
    this.introT = setup.skipIntro ? 0 : 96;
    this.timeLeft = this.rules.time ? this.rules.time * 60 * 60 : 0;
    this.cine = null;
    this.slow = 0;
    this.winner = null;
    this.endT = 0;
    this.nextProjId = 1;
    this.lastHit = null;
    this.training = this.mode === 'training';
    this.tr = { infinite: true, dummyPct: 0, resetPct: true, ...(setup.training || {}) };
    const n = setup.players.length;
    const spawnXs = n === 2 ? [-105, 105] : n === 3 ? [-190, 0, 190] : [-270, -90, 90, 270];
    setup.players.forEach((p, i) => {
      const ch = CHARS[p.char] || CHARS.webdude;
      const F = new Fighter(p.slot ?? i, ch, p.pal || 0, { name: p.name, cpu: p.cpu, stocks: this.training ? 99 : this.rules.stocks, team: p.team });
      F.spawnX = spawnXs[i] ?? 0;
      F.reset(F.spawnX, 0, F.spawnX <= 0 ? 1 : -1);
      F.plat = this.stage.main; F.grounded = true;
      F.human = !p.cpu;
      this.fighters.push(F);
    });
  }

  // ---- helpers used by fighters and moves ----
  tapJump() { return this.tapJumpOn; }
  emit(e) { this.ev.push(e); }
  sfx(n, F, o) { this.ev.push({ k: 'sfx', n, s: F ? F.slot : -1, x: F ? F.x : 0, o: o || null }); }
  stopLoop(F, n) { this.ev.push({ k: 'stop', n, s: F.slot }); }
  fx(n, x, y, o) { this.ev.push({ k: 'fx', n, x, y, o: o || null }); }
  shake(a) { this.ev.push({ k: 'shake', a }); }
  opponents(F) { return this.fighters.filter((o) => o !== F && !o.dead && o.state !== 'out' && o.team !== F.team); }
  // the closest living rival within `range` (horizontal), with the offset to them
  nearFoe(F, range = 1e9) {
    let best = null;
    for (const o of this.fighters) {
      if (o === F || o.dead || o.state === 'out' || o.state === 'respawn' || o.team === F.team) continue;
      const dx = o.x - F.x, dy = o.y - F.y;
      if (Math.abs(dx) <= range && Math.abs(dy) < 90 && (!best || Math.abs(dx) < Math.abs(best.dx))) best = { o, dx, dy };
    }
    return best;
  }
  fighter(slot) { return this.fighters.find((f) => f.slot === slot); }

  cinematic(F, frames) {
    this.cine = { s: F.slot, t: frames, total: frames };
    this.emit({ k: 'cine', s: F.slot, t: frames });
    this.sfx('super_activate', F);
  }

  spawnProj(F, type, props = {}) {
    const def = F.char.projectiles?.[type];
    if (!def) return null;
    const p = { id: this.nextProjId++, type, ch: F.char.id, owner: F.slot, x: F.x, y: F.y, vx: 0, vy: 0, r: 6, t: 0, life: 60, dmgMul: 1, hitSet: new Set(), dead: false, ...props };
    if (def.max) {
      const mine = this.projs.filter((q) => q.owner === F.slot && q.type === type);
      if (mine.length >= def.max) mine[0].dead = true;
    }
    if (def.init) def.init(p, F, this);
    this.projs.push(p);
    return p;
  }

  // ---- the frame ----
  step(inputs) {
    this.ev.length = 0;
    this.frame++;
    if (this.phase === 'intro') {
      this.introT--;
      if (this.introT === 90 || this.introT === 60 || this.introT === 30) this.emit({ k: 'count', n: this.introT / 30 });
      if (this.introT <= 0) { this.phase = 'play'; this.emit({ k: 'count', n: 0 }); }
      for (const F of this.fighters) { F.feed(null); F.update(this); }
      return;
    }
    if (this.phase === 'end') { this.endT++; for (const F of this.fighters) { if (!F.dead) { F.feed(null); if (F.state !== 'out') F.update(this); } } return; }
    if (this.cine) {
      this.cine.t--;
      for (const F of this.fighters) F.feed(inputs[F.slot]);
      if (this.cine.t <= 0) this.cine = null;
      return;
    }
    for (const F of this.fighters) {
      if (F.state === 'out') continue;
      F.feed(inputs[F.slot]);
    }
    for (const F of this.fighters) if (F.state !== 'out') F.update(this);
    this.pushBodies();
    this.updateProjs();
    this.resolveHits();
    for (const F of this.fighters) this.checkBlast(F);
    if (this.timeLeft > 0) {
      this.timeLeft--;
      if (this.timeLeft === 0) this.endMatch('time');
    }
    if (!this.training && this.phase === 'play') {
      const alive = this.fighters.filter((f) => f.stocks > 0);
      const teams = new Set(alive.map((f) => f.team));
      if (teams.size <= 1 && this.fighters.length > 1) this.endMatch('stock');
    }
  }

  endMatch(why) {
    if (this.phase === 'end') return;
    this.phase = 'end'; this.endT = 0;
    const ranked = [...this.fighters].sort((a, b) => (b.stocks - a.stocks) || (a.percent - b.percent));
    this.winner = ranked[0];
    this.ranked = ranked;
    this.emit({ k: 'game', s: this.winner ? this.winner.slot : -1, why });
  }

  // Grounded fighters are solid-ish: they shove each other apart instead of standing inside one another.
  pushBodies() {
    const ok = (F) => F.grounded && F.hitlag <= 0 && !F.intangible && !['out', 'dead', 'grabbing', 'grabbed', 'captured', 'trapped', 'ledge', 'ledgeact', 'roll'].includes(F.state);
    for (let i = 0; i < this.fighters.length; i++) for (let j = i + 1; j < this.fighters.length; j++) {
      const A = this.fighters[i], B = this.fighters[j];
      if (!ok(A) || !ok(B) || Math.abs(A.y - B.y) > 4) continue;
      const dx = B.x - A.x, over = (A.S.width + B.S.width) * 0.48 - Math.abs(dx);
      if (over <= 0) continue;
      const d = (sign(dx) || 1) * Math.min(1.4, over * 0.5);
      for (const [F, v] of [[A, -d], [B, d]]) { const P = F.plat || this.stage.main; F.x = clamp(F.x + v, P.x1 + 1, P.x2 - 1); }
    }
  }
  // is a grounded rival standing right in front of F? (sliding attacks stop at them instead of passing through)
  blocked(F) {
    const n = this.nearFoe(F, (F.S.width + 18) * 0.62);
    return !!n && sign(n.dx) === F.facing && Math.abs(n.dy) < 12 && n.o.grounded && !n.o.intangible;
  }

  // ---- projectiles ----
  updateProjs() {
    for (const p of this.projs) {
      if (p.dead) continue;
      const def = this.fighter(p.owner)?.char.projectiles?.[p.type] || CHARS[p.ch]?.projectiles?.[p.type];
      p.t++;
      if (def.update) { if (def.update(p, this) === false) { p.dead = true; continue; } }
      else { p.x += p.vx; p.y += p.vy; }
      if (p.t >= p.life) { p.dead = true; if (def.expire) def.expire(p, this); continue; }
      const b = this.stage.blast;
      if (p.x < b.l || p.x > b.r || p.y > b.b || p.y < b.t) { p.dead = true; continue; }
      if (def.solid !== false) {
        const M = this.stage.main;
        if (p.x > M.x1 && p.x < M.x2 && p.y > M.y + 2 && p.y < M.y + M.h) { if (def.onWall) def.onWall(p, this); else { p.dead = true; this.fx('poof', p.x, p.y, { c: def.color }); } continue; }
      }
      if (def.noHit || p.t < (def.armT || 0)) continue;
      // projectile vs projectile
      for (const q of this.projs) {
        if (q === p || q.dead || q.owner === p.owner) continue;
        const qd = CHARS[q.ch]?.projectiles?.[q.type];
        if (!qd || qd.noHit) continue;
        const dx = q.x - p.x, dy = q.y - p.y, rr = q.r + p.r;
        if (dx * dx + dy * dy < rr * rr) {
          const pw = (def.power || 1) * p.dmgMul, qw = (qd.power || 1) * q.dmgMul;
          if (pw <= qw * 1.5) { p.dead = true; this.fx('clank', p.x, p.y, {}); }
          if (qw <= pw * 1.5) { q.dead = true; this.fx('clank', q.x, q.y, {}); }
          this.sfx('shield_hit', null, { vol: 0.5, pitch: 1.4 });
        }
      }
      if (p.dead) continue;
      const owner = this.fighter(p.owner);
      for (const T of this.fighters) {
        if (T.slot === p.owner || T.dead || T.state === 'out' || T.intangible || p.hitSet.has(T.slot)) continue;
        if (owner && T.team === owner.team) continue;
        if (T.state === 'captured' || (T.state === 'grabbed' && def.ignoreGrabbed)) continue;
        const H = hurtbox(T);
        const r = p.r + H.r;
        if (segDist2(p.x - p.vx, p.y - p.vy, p.x, p.y, H.x1, H.y1, H.x2, H.y2) > r * r) continue;
        if (def.touch) { if (def.touch(p, T, this)) p.hitSet.add(T.slot); if (p.dead) break; continue; }
        // reflectors
        if (T.reflect > 0 && def.reflect !== false) {
          p.owner = T.slot; p.ch = p.ch; p.vx = -p.vx * 1.3; p.vy = -p.vy * 0.5; p.dmgMul *= 1.35; p.t = 0; p.life = Math.max(p.life, 60);
          p.hitSet.clear(); p.reflected = true;
          this.sfx('reflect', T); this.fx('reflect', p.x, p.y, {});
          break;
        }
        p.hitSet.add(T.slot);
        const h = { ...def.hit, dmg: (def.hit.dmg + (p.dmgBonus || 0)) * p.dmgMul, kbg: def.hit.kbg + (p.kbgBonus || 0) };
        if (T.shielding && !h.unblock && T.parryT > 0 && def.reflect !== false) {
          this.parry(T, null);
          p.owner = T.slot; p.vx = -p.vx * 1.4; p.vy = -p.vy * 0.5; p.dmgMul *= 1.4; p.t = 0; p.life = Math.max(p.life, 60); p.hitSet.clear(); p.reflected = true;
          break;
        }
        if (T.shielding && !h.unblock) {
          this.shieldHit(owner || T, T, h, p.x, true);
          if (!def.pierce) p.dead = true;
        } else {
          const res = this.applyHit(owner, T, h, { proj: p, dirX: sign(p.vx) || (owner ? owner.facing : 1), px: p.x, py: p.y, moveId: p.type });
          if (def.onHit) def.onHit(p, T, this, res); else if (!def.pierce) p.dead = true;
        }
        if (p.dead) break;
      }
    }
    if (this.projs.some((p) => p.dead)) this.projs = this.projs.filter((p) => !p.dead);
  }

  // ---- melee hit detection ----
  activeHitboxes(A) {
    const out = [];
    if (A.state !== 'attack' || !A.move || !A.move.hit || A.hitlag > 0) return out;
    const m = A.move;
    m.hit.forEach((h, i) => {
      if (A.mf < h.f[0] || A.mf > h.f[1]) return;
      const x = A.x + h.x * A.facing, y = A.y + h.y;
      const prev = A.prevHit && A.prevHit.move === m && A.prevHit.mf === A.mf - 1 ? A.prevHit.pos[i] : null;
      out.push({ h, i, x, y, px: prev ? prev[0] : x, py: prev ? prev[1] : y });
    });
    return out;
  }

  resolveHits() {
    const hits = [];
    for (const A of this.fighters) {
      const boxes = this.activeHitboxes(A);
      if (A.state === 'attack' && A.move) {
        A.prevHit = { move: A.move, mf: A.mf, pos: {} };
        for (const b of boxes) A.prevHit.pos[b.i] = [b.x, b.y];
      }
      if (!boxes.length) continue;
      for (const B of this.fighters) {
        if (B === A || B.dead || B.state === 'out' || B.team === A.team) continue;
        if (B.intangible) continue;
        if (B.state === 'captured') continue;
        if (B.state === 'grabbed' && B.grabbedBy === A) continue;
        const Hb = hurtbox(B);
        for (const b of boxes) {
          const h = b.h;
          if (h.rehit) {
            const last = A.hitTimers.get(B.slot);
            if (last != null && this.frame - last < h.rehit) continue;
          } else if (A.hitSet.has(B.slot)) continue;
          if (h.grab && (!B.grounded && Math.abs(B.y - A.y) > 14)) continue;
          if (h.groundOnly && !B.grounded) continue;
          if (h.airOnly && B.grounded) continue;
          const r = h.r + Hb.r;
          if (segDist2(b.px, b.py, b.x, b.y, Hb.x1, Hb.y1, Hb.x2, Hb.y2) > r * r) continue;
          hits.push({ A, B, h, x: b.x, y: b.y });
          break; // the first (highest priority) hitbox wins
        }
      }
    }
    for (const { A, B, h, x, y } of hits) {
      if (A.dead || B.dead) continue;
      if (h.rehit) A.hitTimers.set(B.slot, this.frame); else A.hitSet.add(B.slot);
      if (h.grab) { if (A.state === 'attack' && !A.grabbing && B.state !== 'grabbed') this.grabConnect(A, B); continue; }
      if (h.cmd) { if (A.state === 'attack' && !A.data.victim && B.state !== 'grabbed' && B.state !== 'captured') this.capture(A, B, h); continue; }
      if (B.shielding && !h.unblock) { if (B.parryT > 0) this.parry(B, A); else this.shieldHit(A, B, h, x); continue; }
      const res = this.applyHit(A, B, h, { px: x, py: y });
      if (!res.armor) {
        A.confirm = 30; A.lastTarget = B;
        // stay with them: brake a follow-up's rush, and hang in the air for a beat after an aerial
        if (A.chase) { A.chase = 0; A.vx *= 0.45; }
        if (!A.grounded && A.move?.kind === 'air') { A.vy = Math.min(A.vy, -3.4); A.fastFall = false; A.airdodgeUsed = false; }
      }
      if (A.move && A.move.onHit) A.move.onHit(A, B, this, h, res);
    }
  }

  calcKB(h, dmg, pct, weight) {
    const w = weight;
    if (h.fkb != null) return ((((10 + h.fkb * dmg / 20) * (200 / (w + 100)) * 1.4) + 18) * (h.kbg / 100)) + h.bkb;
    return ((((pct / 10 + pct * dmg / 20) * (200 / (w + 100)) * 1.4) + 18) * (h.kbg / 100)) + h.bkb;
  }

  staleMul(A, id) {
    let m = 1, k = 0;
    for (const s of A.stale) { if (s === id) m -= [0.08, 0.07, 0.06, 0.05, 0.04, 0.03, 0.02, 0.02, 0.01][k] || 0; k++; }
    return Math.max(0.55, m);
  }

  // Simulates a launch to see whether it would KO (and returns the path for training mode).
  predict(B, kbx, kby, hitstun, path = null) {
    let x = B.x, y = B.y - B.S.height * 0.5, vx = 0, vy = 0;
    const b = this.stage.blast, M = this.stage.main;
    for (let i = 0; i < hitstun + 40; i++) {
      const m = Math.hypot(kbx, kby), nm = Math.max(0, m - LAUNCH_DECAY);
      if (m > 0) { kbx *= nm / m; kby *= nm / m; }
      vy = Math.min(vy + B.S.gravity, B.S.maxFall);
      x += kbx + vx; y += kby + vy;
      if (path && i % 2 === 0) path.push(x, y);
      if (x < b.l || x > b.r || y > b.b || (y < b.t && i <= hitstun + 5)) return true;
      if (x > M.x1 && x < M.x2 && y > M.y && y < M.y + M.h) return false;
      if (i > hitstun && nm === 0) return false;
    }
    return false;
  }

  applyHit(A, B, h, opts = {}) {
    const moveId = opts.moveId || (A ? A.moveId : '');
    // counter stances: the hit is swallowed and answered
    const C = B.state === 'attack' && B.move && B.move.counter;
    if (C && A && A !== B && B.mf >= C.f[0] && B.mf <= C.f[1]) { this.counter(A, B, C, opts); return { armor: true }; }
    const chargeMul = A && !opts.proj && A.charge ? 1 + A.charge / 60 * 0.4 : 1;
    const stale = A ? this.staleMul(A, moveId) : 1;
    const wasStunned = B.state === 'hitstun' || B.hitlag > 0 || B.state === 'grabbed' || B.state === 'captured' || B.state === 'trapped' || B.state === 'dizzy';
    const nth = wasStunned ? B.combo + 1 : 1; // which hit of the combo this is: long combos fade so nothing is endless
    const fade = nth <= 3 || h.final ? 1 : Math.max(0.35, 1 - (nth - 3) * 0.11);
    let dmg = h.dmg * chargeMul * stale * fade * this.rules.ratio;
    // super armor: take the damage, ignore the knockback
    if (B.state === 'attack' && B.move && B.move.armor && B.mf >= B.move.armor.f[0] && B.mf <= B.move.armor.f[1] && dmg < B.move.armor.dmg) {
      B.percent = Math.min(999, B.percent + dmg);
      B.flash = 6; B.hitlag = 4; if (A && !opts.proj) A.hitlag = 4;
      this.fx('armor', opts.px ?? B.x, opts.py ?? B.y - 30, {});
      this.sfx('shield_hit', B, { pitch: 0.7 });
      return { armor: true };
    }
    B.percent = Math.min(999, B.percent + dmg);
    let kb = this.calcKB(h, dmg / this.rules.ratio, B.percent, B.S.weight);
    if (A) kb *= 1 + clamp((A.percent - 35) / 115, 0, 1) * 0.1; // rage
    if (h.kbMax) kb = Math.min(kb, h.kbMax);
    const out = nth >= COMBO_CAP && moveId !== 'super'; // that's enough: throw them clear
    if (out) kb = Math.max(kb, 82);
    let ang = h.ang;
    if (ang === 361) ang = B.grounded ? (kb < 60 ? 0 : kb < 88 ? (kb - 60) / 28 * 40 : 40) : 45;
    let dirX = opts.dirX ?? (A ? (h.back ? -A.facing : A.facing) : 1);
    if (h.away && A) dirX = sign(B.x - A.x) || A.facing;
    if (h.toward && A) dirX = sign(A.x - B.x) || -A.facing;
    // directional influence: hold perpendicular to the launch to bend it up to 15 degrees
    let a = ang * DEG;
    const lx = Math.cos(a) * dirX, ly = Math.sin(a);
    const ix = B.in.x, iy = B.in.y;
    if (kb > 40 && Math.hypot(ix, iy) > 0.5) {
      const cross = lx * iy - ly * ix; // + = counter-clockwise
      const di = clamp(cross, -1, 1) * 15 * DEG;
      a = Math.atan2(ly, lx) + di;
    } else a = Math.atan2(ly, lx);
    const speed = kb * KB_SPEED;
    let kbx = Math.cos(a) * speed, kby = -Math.sin(a) * speed;
    let hitstun = Math.floor(kb * HITSTUN_MUL * (nth <= 7 ? 1 : Math.max(0.3, 1 - (nth - 7) * 0.16)) + (h.stun || 0));
    // release holds
    if (B.grabbing) { const T = B.grabbing; B.grabbing = null; if (T.grabbedBy === B) { T.grabbedBy = null; T.setState('air'); T.grounded = false; T.vx = B.facing * 2; } }
    if (B.grabbedBy && B.grabbedBy !== A) { const G2 = B.grabbedBy; G2.grabbing = null; if (G2.state === 'grabbing') G2.setState('idle'); B.grabbedBy = null; }
    if (B.ledge) { if (B.ledge.occupant === B) B.ledge.occupant = null; B.ledge = null; }
    if (A && A.data && A.data.victim === B && h.final) A.data.victim = null;
    const grounded = B.grounded;
    if (grounded && kby > 0) kby = kb > 70 ? -kby * 0.8 : 0;
    const stay = grounded && kby > -2.2 && kb < 70;
    B.grabbedBy = null;
    B.move = null; B.moveId = ''; B.mf = 0; B.charge = 0;
    B.state = 'hitstun'; B.sf = 0; B.hitstun = Math.max(stay ? 9 : 10, hitstun); B.confirm = 0; B.string = '';
    B.vx = 0; B.vy = 0; B.fastFall = false;
    B.kbx = kbx; B.kby = stay ? 0 : kby;
    B.kbSpeed = speed; B.kbAngle = a;
    B.tumble = !stay && kb > 80;
    B.trapped = 0; B.dizzy = 0;
    if (!stay) { B.grounded = false; B.plat = null; B.y -= 1; }
    if (stay) B.kbx = kbx * 0.75;
    // hitlag
    const koHit = !this.training && this.predict(B, B.kbx, B.kby, hitstun);
    let hl = Math.floor((dmg * 0.45 + 4) * (h.hitlag ?? 1) * (h.fx === 'elec' ? 1.4 : 1));
    hl = Math.min(koHit ? 22 : 15, hl + (koHit ? 6 : 0));
    B.hitlag = hl;
    if (A && !opts.proj) A.hitlag = hl;
    B.flash = Math.min(10, hl);
    if (out) B.invuln = Math.max(B.invuln, hl + 34);
    B.lastHitBy = A; B.lastHitFrame = this.frame;
    B.facing = -dirX || B.facing;
    // bookkeeping
    if (A) {
      A.stats.dmg += dmg; A.stats.hits++;
      A.meter = Math.min(100, A.meter + (moveId === 'super' ? 0 : dmg * 0.85));
      A.stale.unshift(moveId); if (A.stale.length > 9) A.stale.pop();
    }
    B.stats.taken += dmg;
    B.meter = Math.min(100, B.meter + dmg * 0.5);
    B.combo = nth;
    B.comboDmg = wasStunned ? B.comboDmg + dmg : dmg;
    B.comboTimer = B.hitstun + hl + 6;
    if (A) A.stats.maxCombo = Math.max(A.stats.maxCombo, B.combo);
    // effects
    const cx = opts.px != null ? (opts.px + B.x) / 2 : B.x, cy = opts.py != null ? (opts.py + B.y - B.S.height * 0.5) / 2 : B.y - B.S.height * 0.5;
    const tier = kb < 45 ? 0 : kb < 95 ? 1 : kb < 150 ? 2 : 3;
    this.fx(h.fx === 'elec' ? 'spark_elec' : h.fx === 'fire' ? 'spark_fire' : h.fx === 'web' ? 'spark_web' : h.fx === 'plasma' ? 'spark_plasma' : 'spark', cx, cy, { tier, ang: a, dir: dirX, c: A ? A.char.hitColor : null });
    this.sfx(h.sfx || (h.fx === 'elec' ? 'elec' : h.fx === 'fire' ? 'fire' : ['hit_s', 'hit_m', 'hit_l', 'hit_xl'][tier]), B, { pitch: 1.12 - tier * 0.06 + (Math.random() - 0.5) * 0.08 });
    if (tier >= 1) this.shake(Math.min(9, kb / 22));
    if (koHit) {
      this.emit({ k: 'kohit', s: B.slot, x: cx, y: cy, a });
      this.slow = 12;
    }
    this.lastHit = {
      move: A && A.move ? A.move.name || moveId : (opts.proj ? opts.proj.type : moveId), dmg: Math.round(dmg * 10) / 10, kb: Math.round(kb),
      adv: A && A.move && !opts.proj ? B.hitstun - (A.move.frames - A.mf) : null, comboDmg: Math.round(B.comboDmg * 10) / 10,
      hitstun: B.hitstun, ang: Math.round(a / DEG), attacker: A ? A.slot : -1, target: B.slot, combo: B.combo,
      frames: A && A.move ? { startup: A.move.hit?.[0]?.f[0], total: A.move.frames } : null,
      path: this.training ? (() => { const p = []; this.predict(B, B.kbx, B.kby, hitstun, p); return p; })() : null,
    };
    return { kb, koHit, tier };
  }

  shieldHit(A, B, h, px, isProj = false) {
    const dmg = h.dmg * this.rules.ratio;
    B.shieldHP -= dmg * 1.19 + (h.shield || 0);
    B.state = 'shieldstun'; B.sf = 0;
    B.shieldStun = Math.floor(dmg * 0.55 + 3);
    const dir = A ? sign(B.x - A.x) || -B.facing : 1;
    B.vx = dir * Math.min(5, 0.6 + dmg * 0.14);
    const hl = Math.floor(dmg * 0.4 + 4);
    B.hitlag = hl; if (A && !isProj && A !== B) { A.hitlag = hl; A.vx -= dir * Math.min(3, dmg * 0.08); }
    this.sfx('shield_hit', B, { pitch: 1.1 - Math.min(0.4, dmg / 60) });
    this.fx('shieldspark', (px + B.x) / 2, B.y - B.S.height * 0.5, { s: B.slot });
    if (B.shieldHP <= 0) this.shieldBreak(B);
  }

  counter(A, B, C, opts) {
    const M = this.stage.main;
    this.fx('leaf', B.x, B.y - 30, { n: 12, dir: B.facing, pal: B.pal }); this.sfx('reflect', B);
    if (!opts.proj && Math.abs(A.x - B.x) < 90) {
      // vanish and reappear behind them
      const x = A.x - A.facing * 24, over = x > M.x1 + 8 && x < M.x2 - 8;
      if (over || !B.grounded) { B.x = x; if (!B.grounded) B.y = A.y; }
      B.facing = sign(A.x - B.x) || -B.facing;
      A.hitlag = Math.max(A.hitlag, 16);
    }
    B.invuln = Math.max(B.invuln, 14);
    B.startMove(C.move, this);
    B.hitlag = 5; this.slow = Math.max(this.slow, 8);
    this.fx('leaf', B.x, B.y - 30, { n: 10, dir: B.facing, pal: B.pal });
  }
  // A shield raised right as the hit lands: no shield damage, the attacker is left wide open, projectiles bounce back.
  parry(B, A) {
    B.setState('idle'); B.vx = 0; B.hitlag = 7; B.invuln = Math.max(B.invuln, 12); B.parryT = 0; B.parryCd = 0;
    B.flash = 5; B.meter = Math.min(100, B.meter + 8);
    if (A) { A.hitlag = 26; A.vx = -A.facing * 1.5; if (A.x !== B.x) B.facing = sign(A.x - B.x); }
    this.sfx('reflect', B); this.sfx('tech', B);
    this.fx('parry', B.x + B.facing * 12, B.y - B.S.height * 0.55, { s: B.slot });
    this.shake(3); this.slow = Math.max(this.slow, 8);
  }
  // Spend half the super meter while being hit to blow everyone off you.
  burst(F) {
    F.meter -= BURST_COST;
    F.setState(F.grounded ? 'idle' : 'air');
    F.kbx = F.kby = 0; F.hitstun = 0; F.tumble = false; F.invuln = Math.max(F.invuln, 22); F.vy = F.grounded ? 0 : -3; F.combo = 0; F.comboTimer = 0;
    this.sfx('barrier', F); this.sfx('hit_l', F, { pitch: 0.8 });
    this.fx('burst', F.x, F.y - F.S.height * 0.5, { s: F.slot });
    this.shake(6);
    for (const o of this.opponents(F)) {
      if (o.intangible || Math.hypot(o.x - F.x, o.y - F.y) > 78) continue;
      this.applyHit(F, o, { dmg: 2, ang: 40, bkb: 74, kbg: 0, fx: 'plasma' }, { dirX: sign(o.x - F.x) || 1, px: o.x, py: o.y - 30, moveId: 'burst' });
    }
  }

  shieldBreak(B) {
    B.setState('dizzy');
    B.dizzy = Math.max(110, 230 - B.percent * 0.6);
    B.shieldHP = SHIELD_MAX * 0.3;
    B.vy = -8; B.grounded = false; B.plat = null;
    this.sfx('shield_break', B);
    this.fx('shieldbreak', B.x, B.y - B.S.height * 0.5, { s: B.slot });
    this.shake(5);
  }

  grabConnect(A, B) {
    A.setState('grabbing'); A.grabbing = B;
    A.grabTimer = Math.floor(70 + B.percent * 0.55);
    if (B.ledge) { if (B.ledge.occupant === B) B.ledge.occupant = null; B.ledge = null; }
    B.setState('grabbed'); B.grabbedBy = A; B.kbx = B.kby = 0;
    A.positionGrabbed(B);
    this.sfx('grab', A);
    this.fx('grabspark', (A.x + B.x) / 2, A.y - A.S.height * 0.55, {});
  }
  grabRelease(A, B) {
    A.grabbing = null; A.setState('idle'); A.vx = -A.facing * 2.6;
    if (B.grabbedBy === A) { B.grabbedBy = null; B.setState(B.grounded ? 'idle' : 'air'); B.vx = A.facing * 3.2; B.invuln = 4; }
  }
  // Throws and command-grab finishers: launch the held fighter with hitbox h.
  throwHit(A, B, h) {
    if (!B) return null;
    if (A.grabbing === B) A.grabbing = null;
    B.grabbedBy = null;
    if (B.state === 'grabbed' || B.state === 'captured') B.setState('air');
    if (A.data) A.data.victim = null;
    return this.applyHit(A, B, h, { px: B.x, py: B.y - B.S.height * 0.5, dirX: h.back ? -A.facing : A.facing });
  }
  pummel(A, B, dmg) {
    if (!B || B.grabbedBy !== A) return;
    B.percent = Math.min(999, B.percent + dmg * this.rules.ratio);
    A.meter = Math.min(100, A.meter + dmg);
    B.flash = 4; B.hitlag = 3; A.hitlag = 3;
    A.stats.dmg += dmg;
    this.sfx('pummel', B);
    this.fx('spark', B.x, B.y - B.S.height * 0.55, { tier: 0, c: A.char.hitColor });
  }
  capture(A, B, h) {
    if (B.ledge) { if (B.ledge.occupant === B) B.ledge.occupant = null; B.ledge = null; }
    if (B.grabbing) { const T = B.grabbing; B.grabbing = null; T.grabbedBy = null; T.setState('air'); }
    B.setState('captured'); B.kbx = B.kby = 0; B.vx = B.vy = 0;
    A.data.victim = B;
    B.percent = Math.min(999, B.percent + (h.dmg || 0) * this.rules.ratio);
    this.sfx(h.sfx || 'grab', A);
    this.fx('spark', B.x, B.y - B.S.height * 0.5, { tier: 1, c: A.char.hitColor });
    if (A.move && A.move.onCapture) A.move.onCapture(A, B, this);
  }

  // A one-frame hitbox outside a move (ledge attacks)
  instantHit(A, h) {
    const x = A.x + h.x * A.facing, y = A.y + h.y;
    for (const B of this.opponents(A)) {
      if (B.intangible || A.hitSet.has(B.slot)) continue;
      const Hb = hurtbox(B), r = h.r + Hb.r;
      if (segDist2(x, y, x, y, Hb.x1, Hb.y1, Hb.x2, Hb.y2) > r * r) continue;
      A.hitSet.add(B.slot);
      if (B.shielding) this.shieldHit(A, B, h, x); else this.applyHit(A, B, h, { px: x, py: y, moveId: 'ledgeattack' });
    }
  }
  ledgeAttackHit(F) {
    if (F.sf === 22) F.hitSet.clear();
    this.instantHit(F, { x: 22, y: -F.S.height * 0.45, r: 15, dmg: 9, ang: 45, bkb: 45, kbg: 60, sfx: 'hit_m' });
    if (F.sf === 22) { this.sfx('whoosh_m', F); this.fx('swipe', F.x + F.facing * 18, F.y - F.S.height * 0.45, { dir: F.facing, c: F.char.hitColor }); }
  }

  tryLedge(F) {
    const st = F.state;
    if (F.ledgeCool > 0 || F.hitlag > 0) return;
    const okState = st === 'air' || st === 'helpless' || (st === 'airdodge' && F.sf > (F.data?.dir ? 12 : 20)) || (st === 'attack' && F.move && F.move.ledgeGrab);
    if (!okState || (st === 'air' && F.tumble && F.sf < 4)) return;
    if (F.in.y < -0.7) return; // holding down: don't snap
    const vy = F.vy + F.kby;
    if (vy < -0.5 && !(st === 'attack' && F.move?.ledgeGrab)) return;
    const S = F.S;
    for (const L of this.stage.ledges) {
      if (L.occupant && L.occupant !== F) {
        const O = L.occupant;
        if (O.state === 'ledge' && O.ledgeTimer > 10) { // ledge trump: knock the other one off
          O.ledge = null; L.occupant = null; O.setState('air'); O.vy = -4; O.vx = L.side * 2.2; O.ledgeCool = 40; O.invuln = 0;
        } else continue;
      }
      const dx = (F.x - L.x) * L.side;
      if (dx < -10 || dx > 30) continue;
      const hy = F.y - S.height * 0.8;
      if (hy - L.y < -22 || hy - L.y > 26) continue;
      // grab
      F.setState('ledge');
      F.ledge = L; L.occupant = F; F.ledgeTimer = 0;
      F.facing = -L.side;
      F.x = L.x + L.side * S.ledgeX; F.y = L.y + S.height * 0.62;
      F.vx = F.vy = F.kbx = F.kby = 0;
      F.invuln = Math.max(F.invuln, Math.max(0, 60 - 22 * F.regrabs));
      F.regrabs++;
      F.jumpsLeft = S.airJumps; F.airdodgeUsed = false; F.usedUp = false; F.usedSide = false; F.fastFall = false; F.tumble = false;
      this.sfx('ledge', F);
      this.fx('ledgeflash', L.x, L.y, {});
      return;
    }
  }

  checkBlast(F) {
    if (F.dead || F.state === 'out') return;
    const b = this.stage.blast, H = F.S.height * 0.5;
    const top = F.y - H < b.t && (F.state === 'hitstun' || F.tumble);
    if (F.x < b.l || F.x > b.r || F.y - H > b.b || top) this.ko(F);
  }

  ko(F) {
    const killer = F.lastHitBy && this.frame - F.lastHitFrame < 480 ? F.lastHitBy : null;
    if (killer && killer !== F) killer.stats.kos++;
    F.stats.falls++;
    if (!this.training || !this.tr.infinite) F.stocks--;
    if (F.ledge) { F.ledge.occupant = null; F.ledge = null; }
    if (F.grabbing) { F.grabbing.grabbedBy = null; F.grabbing.setState('air'); F.grabbing = null; }
    const b = this.stage.blast;
    const x = clamp(F.x, b.l, b.r), y = clamp(F.y - F.S.height * 0.5, b.t, b.b);
    let ang = 0;
    if (F.x <= b.l) ang = 0; else if (F.x >= b.r) ang = Math.PI; else if (F.y - F.S.height * 0.5 >= b.b) ang = Math.PI / 2; else ang = -Math.PI / 2;
    const star = F.y - F.S.height * 0.5 < b.t && Math.random() < 0.0; // reserved
    this.emit({ k: 'ko', s: F.slot, x, y, ang, star, killer: killer ? killer.slot : -1, stocks: F.stocks });
    this.sfx('ko_blast', F);
    this.shake(10);
    F.setState('dead'); F.deadT = 42; F.kbx = F.kby = F.vx = F.vy = 0;
    F.percent = 0; F.combo = 0;
    if (F.stocks <= 0) F.deadT = 999999;
  }

  respawn(F) {
    if (F.stocks <= 0 && !(this.training && this.tr.infinite)) { F.state = 'out'; return; }
    const r = this.stage.respawn;
    const keepMeter = F.meter;
    const rx = this.fighters.length > 2 ? F.spawnX * 0.7 : r.x;
    F.reset(rx, r.y, rx > 0 ? -1 : 1);
    F.meter = keepMeter;
    F.grounded = false;
    F.state = 'respawn'; F.sf = 0; F.respawnT = 120; F.invuln = 0;
    if (this.training && !F.human) F.percent = this.tr.dummyPct || 0;
    this.sfx('respawn', F);
    this.fx('respawn', rx, r.y, { s: F.slot });
  }

  // Training: put everyone back where they started
  resetPositions() {
    for (const F of this.fighters) {
      const keep = { pct: F.percent, meter: F.meter };
      F.reset(F.spawnX, 0, F.spawnX <= 0 ? 1 : -1);
      F.plat = this.stage.main; F.grounded = true;
      F.percent = F.human ? (this.tr.resetPct ? this.tr.myPct || 0 : keep.pct) : (this.tr.resetPct ? this.tr.dummyPct || 0 : keep.pct);
      F.meter = keep.meter;
    }
    for (const L of this.stage.ledges) L.occupant = null;
    this.projs.length = 0;
    this.lastHit = null;
  }
}
