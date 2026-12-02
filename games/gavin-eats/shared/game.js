// Gavin EATS: one room's whole game. Runs in the browser for solo and on the server for online rooms.
// Rounds loop by themselves: HIDE (Gavin is shut in the office, blind) -> SEEK (he hunts) -> END (scores) -> next Gavin.
// People move themselves (it feels instant) and the game checks it; bites, scissors, disguises and scores are decided here.
import { getMap, solidAt, BOUNDS } from './map.js';
import { ROUND, GAVIN, SCISSORS, FOOD, SCORE, FOODS, PF, NET, seekTime } from './rules.js';
import { rng, angWrap } from './util.js';
import { Brain, BOT_NAMES } from './bots.js';

export const MAX_ALL = 10;      // people + bots in one room

export class Game {
  /**
   * seed: randomness; bots: fill the room with bots up to this many players; solo: a one-person game in the browser;
   * pref (solo only): 'turns' | 'food' | 'gavin' (who you play).
   */
  constructor({ seed = 1, bots = ROUND.BOTS, solo = false, pref = 'turns' } = {}) {
    this.map = getMap();
    this.r = rng(seed); this.seed = seed;
    this.botTarget = Math.max(2, Math.min(MAX_ALL, bots));
    this.solo = solo; this.pref = pref;
    this.players = new Map();
    this.scissors = new Map(); this.sid = 1;
    this.events = [];
    this.now = 0;
    this.phase = 'wait'; this.phaseT = 1.5; this.round = 0; this.gavin = 0; this.win = null;
    this.joinN = 0; this.botN = 0; this.nextBotId = 10000;
    this.rv = 1;                // roster version: bumps when names / scores change
    this.gateOpen = false;
    this.foodTotal = 0;
    this.noises = [];          // taunts and throws, for bot Gavin's ears
  }

  // ---------------------------------------------------------------- people
  addPlayer({ id, name, own = false, acct = null, bot = false }) {
    const P = {
      id, name: String(name || 'Player').slice(0, 16), own: !!own, acct, bot, joinN: this.joinN++, lot: this.r(),
      role: 'spec', alive: false, x: -10, y: 0, z: 10, ry: 0, pitch: 0, kind: 0, vy: 0,
      mv: false, mvT: -99, stT: this.now,
      ammo: 0, regen: 0, throwCd: 0, tauntCd: 0, biteCd: 0, stunT: 0, immuneT: 0, slowT: 0, ache: 0, hair: 0, revealT: 0, biteT: 0,
      score: 0, pts: 0, gavinN: 0, eats: 0, snips: 0, aliveFor: 0, brain: null, warnT: -9,
    };
    this.players.set(id, P);
    // joining while the food is still hiding: you are food this round
    if (this.phase === 'hide' && this.gavin) { this.makeFood(P, this.map.spawns[this.r.int(0, this.map.spawns.length - 1)]); this.foodTotal++; }
    else { const s = this.map.spawns[0]; P.x = s.x; P.z = s.z; }
    if (bot) P.brain = new Brain(this, P);
    this.rv++;
    this.emit({ e: 'join', id, name: P.name, bot: bot ? 1 : 0 });
    if (!bot && this.humans() + this.bots() > Math.max(this.botTarget, this.humans())) this.trimBots(true);
    return P;
  }

  removePlayer(id) {
    const P = this.players.get(id); if (!P) return;
    this.players.delete(id);
    for (const s of this.scissors.values()) if (s.by === id) s.by = 0;
    this.rv++;
    this.emit({ e: 'leave', id, name: P.name });
    if (P.role === 'gavin' && (this.phase === 'hide' || this.phase === 'seek')) this.endRound('left');
    else this.checkWin();
    if (!P.bot && !this.solo) this.fillBots(false);
  }

  humans() { let n = 0; for (const p of this.players.values()) if (!p.bot) n++; return n; }
  bots() { let n = 0; for (const p of this.players.values()) if (p.bot) n++; return n; }

  /** Adds bots up to the target; between rounds it can also take bots away. */
  fillBots(betweenRounds) {
    const want = Math.max(0, this.botTarget - this.humans());
    while (this.bots() < want && this.players.size < MAX_ALL) {
      const id = this.nextBotId++, name = BOT_NAMES[this.botN++ % BOT_NAMES.length];
      this.addPlayer({ id, name, bot: true });
    }
    if (betweenRounds) this.trimBots(false);
  }
  /** Too many players: drop bots (any bot between rounds, only spectating/eaten ones mid-round). */
  trimBots(midRound) {
    const want = Math.max(0, this.botTarget - this.humans());
    for (const p of [...this.players.values()].reverse()) {
      if (this.bots() <= want) break;
      if (!p.bot) continue;
      if (midRound && p.alive && (this.phase === 'hide' || this.phase === 'seek')) continue;
      if (p.id === this.gavin && (this.phase === 'hide' || this.phase === 'seek')) continue;
      this.players.delete(p.id); this.rv++;
      this.emit({ e: 'leave', id: p.id, name: p.name, bot: 1 });
    }
  }
  setBots(n) { this.botTarget = Math.max(2, Math.min(MAX_ALL, n | 0)); this.fillBots(this.phase === 'end' || this.phase === 'wait'); }

  // ---------------------------------------------------------------- rounds
  pickGavin() {
    const all = [...this.players.values()];
    if (this.solo) {
      const me = all.find((p) => !p.bot);
      if (me && this.pref === 'gavin') return me;
      if (this.pref === 'food' || (this.pref === 'turns' && this.round === 1)) {
        const bots = all.filter((p) => p.bot).sort((a, b) => a.gavinN - b.gavinN || a.lot - b.lot);
        if (bots.length) return bots[0];
      }
    }
    // fewest turns as Gavin first; people before bots; then by a random lot drawn when they joined
    all.sort((a, b) => a.gavinN - b.gavinN || (a.bot - b.bot) || a.lot - b.lot);
    return all[0];
  }

  makeFood(P, spot) {
    P.role = 'food'; P.alive = true;
    P.kind = this.r.int(0, FOODS.length - 1);
    const a = this.r() * Math.PI * 2, d = this.r.range(0, 1.2);
    P.x = spot.x + Math.cos(a) * d; P.z = spot.z + Math.sin(a) * d; P.y = 0; P.vy = 0; P.ry = this.r() * Math.PI * 2; P.pitch = 0;
    P.ammo = SCISSORS.AMMO; P.regen = 0; P.throwCd = 0; P.tauntCd = 2; P.revealT = 0; P.aliveFor = 0; P.stunT = 0; P.immuneT = 0; P.slowT = 0;
    P.stT = this.now;
    this.emit({ e: 'tp', id: P.id, x: r2(P.x), y: 0, z: r2(P.z), ry: r2(P.ry), k: P.kind });
  }

  startRound() {
    this.fillBots(true);
    if (this.players.size < 2) { this.phase = 'wait'; this.phaseT = 2; return; }
    this.round++;
    this.scissors.clear(); this.noises = [];
    const G = this.pickGavin();
    this.gavin = G.id; G.gavinN++;
    const spots = [...this.map.spawns];
    for (let i = spots.length - 1; i > 0; i--) { const j = this.r.int(0, i); [spots[i], spots[j]] = [spots[j], spots[i]]; }
    let k = 0;
    this.foodTotal = 0;
    for (const P of this.players.values()) {
      P.pts = 0; P.eats = 0; P.snips = 0; P.biteT = 0; P.hair = 0; P.ache = 0;
      if (P === G) {
        P.role = 'gavin'; P.alive = true; P.ammo = 0; P.stunT = 0; P.immuneT = 0; P.slowT = 0; P.biteCd = 0;
        P.x = this.map.gavin.x; P.z = this.map.gavin.z; P.y = 0; P.vy = 0; P.ry = this.map.gavin.ry; P.pitch = 0; P.stT = this.now;
        this.emit({ e: 'tp', id: P.id, x: P.x, y: 0, z: P.z, ry: P.ry, k: -1 });
      } else { this.makeFood(P, spots[k++ % spots.length]); this.foodTotal++; }
      if (P.brain) P.brain.reset();
    }
    this.phase = 'hide'; this.phaseT = ROUND.HIDE; this.gateOpen = false; this.win = null;
    this.rv++;
    this.emit({ e: 'round', n: this.round, gavin: G.id, name: G.name, t: ROUND.HIDE });
  }

  startSeek() {
    this.phase = 'seek'; this.phaseT = seekTime(this.foodTotal); this.gateOpen = true;
    this.emit({ e: 'seek', t: this.phaseT });
  }

  foodsAlive() { let n = 0; for (const p of this.players.values()) if (p.role === 'food' && p.alive) n++; return n; }

  checkWin() {
    if (this.phase !== 'seek' && this.phase !== 'hide') return;
    if (!this.players.has(this.gavin)) return this.endRound('left');
    if (this.foodsAlive() === 0) this.endRound('gavin');
  }

  endRound(win) {
    if (this.phase === 'end') return;
    this.phase = 'end'; this.phaseT = ROUND.END; this.win = win; this.gateOpen = true;
    const surv = [];
    for (const P of this.players.values()) {
      if (win === 'food' && P.role === 'food' && P.alive) { this.give(P, SCORE.SURVIVE); surv.push(P.id); }
      if (win === 'gavin' && P.role === 'gavin') this.give(P, SCORE.GAVIN_WIN);
    }
    const G = this.players.get(this.gavin);
    this.scissors.clear();
    this.emit({ e: 'end', win, surv, gavin: this.gavin, gname: G ? G.name : '', next: this.peekNext(), board: this.board() });
  }

  /** Who will be Gavin next round (for the end screen). */
  peekNext() {
    const saveRound = this.round; this.round++;
    const p = this.pickGavin(); this.round = saveRound;
    return p ? p.name : '';
  }

  board() {
    return [...this.players.values()].sort((a, b) => b.score - a.score).map((p) => ({ id: p.id, name: p.name, score: p.score, pts: p.pts, role: p.role, alive: p.alive ? 1 : 0, bot: p.bot ? 1 : 0, eats: p.eats, snips: p.snips }));
  }

  give(P, n) { P.score += n; P.pts += n; this.rv++; }

  // ---------------------------------------------------------------- the clock
  update(dt) {
    dt = Math.min(0.1, Math.max(0, dt));
    this.now += dt;
    this.phaseT -= dt;
    if (this.phase === 'wait' && this.phaseT <= 0) this.startRound();
    else if (this.phase === 'hide' && this.phaseT <= 0) this.startSeek();
    else if (this.phase === 'seek' && this.phaseT <= 0) this.endRound('food');
    else if (this.phase === 'end' && this.phaseT <= 0) this.startRound();

    for (const P of this.players.values()) {
      P.throwCd = Math.max(0, P.throwCd - dt); P.tauntCd = Math.max(0, P.tauntCd - dt); P.biteCd = Math.max(0, P.biteCd - dt);
      P.revealT = Math.max(0, P.revealT - dt); P.biteT = Math.max(0, P.biteT - dt); P.slowT = Math.max(0, P.slowT - dt);
      if (P.stunT > 0) { P.stunT -= dt; if (P.stunT <= 0) { P.stunT = 0; this.emit({ e: 'unstun', id: P.id }); } }
      else P.immuneT = Math.max(0, P.immuneT - dt);
      if (P.role === 'gavin') P.ache = Math.max(0, P.ache - GAVIN.ACHE_DRAIN * dt);
      if (P.role === 'food' && P.alive && this.phase === 'seek') {
        if (P.ammo < SCISSORS.MAX) { P.regen += dt; if (P.regen >= SCISSORS.REGEN) { P.regen = 0; P.ammo++; } } else P.regen = 0;
        P.aliveFor += dt;
        if (P.aliveFor >= 10) { P.aliveFor -= 10; this.give(P, SCORE.ALIVE_10S); }
      }
      if (P.role === 'gavin' && this.phase === 'hide') { P.x = this.map.gavin.x; P.z = this.map.gavin.z; P.y = 0; }
      if (P.brain) P.brain.update(dt);
      if (this.now - P.mvT > 0.35) P.mv = false;
    }
    this.stepScissors(dt);
  }

  // ---------------------------------------------------------------- moves from people
  /** A person's own movement: { x, y, z, ry, p }. Checked so nobody can teleport or move while pinned. */
  state(id, s) {
    const P = this.players.get(id);
    if (!P || P.bot || !s) return;
    const x = +s.x, y = +s.y, z = +s.z, ry = +s.ry, p = +s.p;
    if (![x, y, z, ry, p].every(Number.isFinite)) return;
    if (!P.alive || (this.phase !== 'hide' && this.phase !== 'seek')) { P.stT = this.now; return; }
    const pinned = P.role === 'gavin' && (this.phase === 'hide' || P.stunT > 0);
    P.ry = angWrap(ry); P.pitch = Math.max(-1.5, Math.min(1.5, p));
    if (pinned) { P.stT = this.now; return; }
    const el = Math.min(0.6, Math.max(0.05, this.now - P.stT));
    const sp = P.role === 'gavin' ? GAVIN.SPEED : FOOD.SPEED;
    const d = Math.hypot(x - P.x, z - P.z);
    const outside = x < BOUNDS.x0 - 1 || x > BOUNDS.x1 + 1 || z < BOUNDS.z0 - 1 || z > BOUNDS.z1 + 1 || y < -1 || y > 8;
    if (d > sp * el * 1.6 + 0.8 || outside) {
      // too far for the time that passed: put them back where the game last had them
      if (this.now - P.warnT > 0.5) { P.warnT = this.now; this.emit({ e: 'tp', id: P.id, x: r2(P.x), y: r2(P.y), z: r2(P.z), ry: r2(P.ry), k: P.role === 'food' ? P.kind : -1, fix: 1 }); }
      P.stT = this.now;
      return;
    }
    if (d > 0.02 || Math.abs(y - P.y) > 0.05) { P.mv = true; P.mvT = this.now; }
    P.x = x; P.y = y; P.z = z; P.stT = this.now;
  }

  // ---------------------------------------------------------------- actions
  action(id, a) {
    const P = this.players.get(id);
    if (!P || !a || typeof a.k !== 'string') return false;
    switch (a.k) {
      case 'bite': return this.bite(P, a.t);
      case 'throw': return this.throwScissors(P, +a.yaw, +a.pitch);
      case 'disguise': return this.disguise(P, a.d | 0);
      case 'taunt': return this.taunt(P);
      case 'admin':
        if (!P.own) return false;
        if (a.cmd === 'skip') { if (this.phase === 'hide') this.startSeek(); else if (this.phase === 'seek') this.endRound('food'); else this.startRound(); return true; }
        if (a.cmd === 'bots') { this.setBots(a.n); return true; }
        if (a.cmd === 'tp' && Number.isFinite(+a.x) && Number.isFinite(+a.z)) { P.x = +a.x; P.z = +a.z; P.y = +a.y || 0; P.stT = this.now; this.emit({ e: 'tp', id: P.id, x: P.x, y: P.y, z: P.z, ry: P.ry, k: P.role === 'food' ? P.kind : -1, fix: 1 }); return true; }
        return false;
    }
    return false;
  }

  /** Gavin bites. t: 'p<id>' (a player), 'd<index>' (decor) or nothing (whatever is closest in front of him). */
  bite(P, t) {
    if (P.role !== 'gavin' || !P.alive || this.phase !== 'seek' || P.stunT > 0 || P.biteCd > 0) return false;
    P.biteCd = GAVIN.BITE_CD; P.biteT = 0.35;
    let tgt = null;
    if (typeof t === 'string' && t.length > 1) {
      const n = +t.slice(1);
      if (t[0] === 'p') { const v = this.players.get(n); if (v && v.role === 'food' && v.alive && this.inReach(P, v.x, v.y, v.z, FOODS[v.kind].r, FOODS[v.kind].h)) tgt = { p: v }; }
      else if (t[0] === 'd') { const d = this.map.props[n]; if (d && this.inReach(P, d.x, d.y, d.z, FOODS[d.k].r, FOODS[d.k].h)) tgt = { d, i: n }; }
    }
    if (!tgt && !(typeof t === 'string' && t.length > 1)) tgt = this.closestBite(P);
    const fx = P.x + Math.sin(P.ry) * 1.4, fz = P.z + Math.cos(P.ry) * 1.4;
    if (!tgt) { this.emit({ e: 'bite', by: P.id, r: -1, x: r2(fx), y: r2(P.y + 1.6), z: r2(fz) }); return true; }
    if (tgt.p) {
      const v = tgt.p;
      v.alive = false; v.revealT = 0;
      P.eats++; this.give(P, SCORE.EAT);
      P.ache = Math.max(0, P.ache + GAVIN.ACHE_EAT);
      this.emit({ e: 'bite', by: P.id, r: 1, v: v.id, x: r2(v.x), y: r2(v.y + FOODS[v.kind].h / 2), z: r2(v.z), k: v.kind });
      this.emit({ e: 'eaten', id: v.id, by: P.id, name: v.name, gname: P.name, k: v.kind });
      this.checkWin();
      return true;
    }
    // a wrong bite: bellyache and a slowdown
    P.ache += GAVIN.WRONG_ACHE; P.slowT = GAVIN.WRONG_SLOW;
    this.emit({ e: 'bite', by: P.id, r: 0, d: tgt.i, x: r2(tgt.d.x), y: r2(tgt.d.y + FOODS[tgt.d.k].h / 2), z: r2(tgt.d.z), ache: Math.round(P.ache) });
    if (P.ache >= 100) {
      P.ache = 0; P.stunT = GAVIN.COMA; P.immuneT = Math.max(P.immuneT, 0);
      this.emit({ e: 'coma', id: P.id, t: GAVIN.COMA });
    }
    return true;
  }

  inReach(P, x, y, z, r, h) {
    const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz);
    if (d - r > GAVIN.BITE_RANGE) return false;
    if (y > P.y + GAVIN.H + 0.6 || y + h < P.y - 0.6) return false;
    if (d < 0.9) return true;
    return Math.abs(angWrap(Math.atan2(dx, dz) - P.ry)) <= GAVIN.BITE_CONE;
  }

  /** The best thing to bite in front of Gavin (bots and "bite at nothing in particular"). */
  closestBite(P) {
    let best = null, bd = Infinity;
    const score = (x, z) => { const dx = x - P.x, dz = z - P.z; return Math.hypot(dx, dz) + Math.abs(angWrap(Math.atan2(dx, dz) - P.ry)) * 1.2; };
    for (const v of this.players.values()) {
      if (v.role !== 'food' || !v.alive) continue;
      const f = FOODS[v.kind]; if (!this.inReach(P, v.x, v.y, v.z, f.r, f.h)) continue;
      const s = score(v.x, v.z); if (s < bd) { bd = s; best = { p: v }; }
    }
    this.map.props.forEach((d, i) => {
      const f = FOODS[d.k]; if (Math.abs(d.x - P.x) > 4 || Math.abs(d.z - P.z) > 4 || !this.inReach(P, d.x, d.y, d.z, f.r, f.h)) return;
      const s = score(d.x, d.z); if (s < bd) { bd = s; best = { d, i }; }
    });
    return best;
  }

  throwScissors(P, yaw, pitch) {
    if (P.role !== 'food' || !P.alive || this.phase !== 'seek' || P.ammo <= 0 || P.throwCd > 0) return false;
    if (!Number.isFinite(yaw) || !Number.isFinite(pitch)) return false;
    pitch = Math.max(-1.2, Math.min(1.2, pitch));
    P.ammo--; P.throwCd = SCISSORS.CD; P.revealT = SCISSORS.REVEAL;
    const f = FOODS[P.kind], cp = Math.cos(pitch);
    const dx = Math.sin(yaw) * cp, dy = Math.sin(pitch), dz = Math.cos(yaw) * cp;
    const y0 = P.y + f.h + 0.25;
    const s = { id: this.sid++, by: P.id, x: P.x + dx * (f.r + 0.2), y: y0, z: P.z + dz * (f.r + 0.2), vx: dx * SCISSORS.SPEED, vy: dy * SCISSORS.SPEED + 1.2, vz: dz * SCISSORS.SPEED, life: SCISSORS.LIFE };
    this.scissors.set(s.id, s);
    this.noise(P.x, P.z);
    this.emit({ e: 'throw', s: s.id, by: P.id, x: r2(s.x), y: r2(s.y), z: r2(s.z), vx: r2(s.vx), vy: r2(s.vy), vz: r2(s.vz) });
    return true;
  }

  stepScissors(dt) {
    const G = this.players.get(this.gavin);
    for (const s of this.scissors.values()) {
      const n = 4, h = dt / n;
      let end = null;
      for (let i = 0; i < n && !end; i++) {
        s.vy -= SCISSORS.GRAV * h;
        s.x += s.vx * h; s.y += s.vy * h; s.z += s.vz * h;
        s.life -= h;
        if (G && G.alive && this.gavinHit(G, s.x, s.y, s.z)) end = 'gavin';
        else if (s.y <= 0.02 || solidAt(this.map, s.x, s.y, s.z, this.gateOpen)) end = 'wall';
        else if (s.life <= 0) end = 'gone';
      }
      if (!end) continue;
      this.scissors.delete(s.id);
      if (end === 'gavin') {
        if (G.stunT > 0 || G.immuneT > 0) { this.emit({ e: 'sx', s: s.id, hit: 'clink', x: r2(s.x), y: r2(s.y), z: r2(s.z) }); continue; }
        G.stunT = SCISSORS.STUN; G.immuneT = SCISSORS.IMMUNE; G.hair = Math.min(GAVIN.HAIR, G.hair + 1); G.biteT = 0;
        const by = this.players.get(s.by);
        if (by) { by.snips++; this.give(by, SCORE.SNIP); }
        this.emit({ e: 'sx', s: s.id, hit: 'gavin', x: r2(s.x), y: r2(s.y), z: r2(s.z) });
        this.emit({ e: 'snip', id: G.id, by: s.by, name: by ? by.name : '', hair: G.hair, t: SCISSORS.STUN });
      } else this.emit({ e: 'sx', s: s.id, hit: end, x: r2(s.x), y: r2(Math.max(0.02, s.y)), z: r2(s.z) });
    }
  }

  /** Does a point touch Gavin (his round body or his cube head)? */
  gavinHit(G, x, y, z) {
    const r = SCISSORS.HIT_R;
    const by = G.y + 1.1, d2 = (x - G.x) ** 2 + (y - by) ** 2 * 0.8 + (z - G.z) ** 2;
    if (d2 < (1.0 + r) ** 2) return true;
    const hy = G.y + 2.5;
    return Math.abs(x - G.x) < 0.52 + r && Math.abs(z - G.z) < 0.52 + r && Math.abs(y - hy) < 0.7 + r;
  }

  disguise(P, d) {
    if (P.role !== 'food' || !P.alive || (this.phase !== 'hide' && this.phase !== 'seek')) return false;
    const pr = this.map.props[d]; if (!pr) return false;
    if (Math.hypot(pr.x - P.x, pr.z - P.z) > FOOD.DISGUISE_RANGE + 0.5 || Math.abs(pr.y - P.y) > 4) return false;
    if (P.kind === pr.k) return false;
    P.kind = pr.k;
    this.emit({ e: 'disguise', id: P.id, k: P.kind });
    return true;
  }

  taunt(P) {
    if (P.role !== 'food' || !P.alive || P.tauntCd > 0 || (this.phase !== 'hide' && this.phase !== 'seek')) return false;
    P.tauntCd = FOOD.TAUNT_CD;
    if (this.phase === 'seek') this.give(P, SCORE.TAUNT);
    if (this.phase === 'seek') this.noise(P.x, P.z);
    this.emit({ e: 'taunt', id: P.id, n: this.r.int(0, 5), x: r2(P.x), y: r2(P.y), z: r2(P.z) });
    return true;
  }

  noise(x, z) { this.noises.push({ x, z, t: this.now }); if (this.noises.length > 10) this.noises.shift(); }

  // ---------------------------------------------------------------- what everyone sees
  emit(e) { this.events.push(e); }
  drain() { const e = this.events; this.events = []; return e; }

  flags(P) {
    let f = 0;
    if (P.role === 'gavin') f |= PF.GAVIN;
    if (P.alive) f |= PF.ALIVE;
    if (P.stunT > 0) f |= PF.STUN;
    if (P.immuneT > 0 && P.stunT <= 0) f |= PF.IMMUNE;
    if (P.slowT > 0) f |= PF.SLOW;
    if (P.mv) f |= PF.MOVE;
    if (P.bot) f |= PF.BOT;
    if (P.role === 'spec') f |= PF.SPEC;
    if (P.revealT > 0) f |= PF.REVEAL;
    if (P.biteT > 0) f |= PF.BITE;
    if (P.own) f |= PF.OWN;
    return f;
  }

  snapshot() {
    const p = [];
    for (const P of this.players.values()) {
      p.push([P.id, r2(P.x), r2(P.y), r2(P.z), r3(P.ry), r3(P.pitch), P.kind, this.flags(P), P.hair, P.ammo, Math.round(P.ache), Math.round(P.stunT * 10), Math.round(P.immuneT * 10), Math.round(P.regen)]);
    }
    return { ph: this.phase, pt: Math.max(0, Math.round(this.phaseT * 10) / 10), n: this.round, gv: this.gavin, fl: this.foodsAlive(), ft: this.foodTotal, rv: this.rv, p };
  }

  roster() { return [...this.players.values()].map((P) => [P.id, P.name, P.score, P.bot ? 1 : 0, P.own ? 1 : 0, P.gavinN]); }

  full() { return { roster: this.roster(), rv: this.rv, bots: this.botTarget }; }
}

const r2 = (v) => Math.round(v * 100) / 100;
const r3 = (v) => Math.round(v * 1000) / 1000;
export { NET };
