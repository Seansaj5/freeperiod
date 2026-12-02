// Bots for both sides. Food bots run to a hiding spot, dress as the food next to it and keep still; when Gavin gets close
// they sometimes throw scissors, sometimes run for it, and now and then taunt from far away. Bot Gavin roams the
// restaurant, chases anything he sees moving, follows taunts and thrown scissors, and bites the props that look most
// out of place (he doesn't know which ones are people, so he gets bellyaches too).
import { FOODS, GAVIN, SCISSORS, FOOD } from './rules.js';
import { navGrid, findPath, hideSpots, nearestOpen } from './nav.js';
import { newBody, stepBody } from './move.js';
import { rayHit, roomAt, ROOMS } from './map.js';
import { angWrap } from './util.js';

export const BOT_NAMES = ['Tater', 'Pickles', 'Nugget', 'Crumbs', 'Waffles', 'Sprinkles', 'Meatball', 'Biscuit', 'Saucy', 'Noodle', 'Gravy', 'Muffin'];

const FOOD_R = 0.45, FOOD_H = 0.9;

export class Brain {
  constructor(game, P) {
    this.g = game; this.P = P; this.m = game.map;
    const r = game.r;
    this.brave = r.range(0.25, 0.9);      // how keen on throwing scissors
    this.nerve = r.range(0.3, 1);        // how quick to run when Gavin is close
    this.reset();
  }
  reset() {
    this.body = null; this.path = null; this.goal = null; this.mode = 'idle'; this.t = 0; this.think = this.g.r() * 0.3;
    this.spot = null; this.stuckT = 0; this.lastD = Infinity; this.repathT = 0;
    this.bitten = new Set(); this.searchT = 0; this.target = 0; this.reactT = 0; this.seenAt = null; this.noiseSeen = 0;
    this.visited = new Map(); this.biteWait = 0;
  }

  // ---------------------------------------------------------------- movement
  grid() { return this.P.role === 'gavin' ? navGrid(this.m, GAVIN.R, GAVIN.H) : navGrid(this.m, FOOD_R, FOOD_H); }
  go(x, z) {
    this.goal = [x, z];
    this.path = findPath(this.grid(), this.P.x, this.P.z, x, z);
    this.stuckT = 0; this.repathT = 2.5;
    return !!this.path;
  }
  stop() { this.path = null; this.goal = null; }
  /** Walks the path; returns true when there. */
  walk(dt) {
    const P = this.P, g = this.g;
    const isG = P.role === 'gavin';
    const f = isG ? null : FOODS[P.kind];
    if (!this.body) this.body = newBody(P.x, P.z, isG ? GAVIN.R : f.r, isG ? GAVIN.H : f.h, isG ? GAVIN.SPEED : FOOD.SPEED, isG ? GAVIN.JUMP : FOOD.JUMP);
    const b = this.body;
    b.x = P.x; b.y = P.y; b.z = P.z;
    if (!isG) { b.r = f.r; b.h = f.h; }
    let mx = 0, mz = 0, there = false;
    if (this.path && this.path.length) {
      const [tx, tz] = this.path[0];
      const dx = tx - P.x, dz = tz - P.z, d = Math.hypot(dx, dz);
      if (d < 0.35) { this.path.shift(); if (!this.path.length) there = true; }
      else { mx = dx / d; mz = dz / d; }
      this.repathT -= dt;
      // stuck? try again
      const left = this.goal ? Math.hypot(this.goal[0] - P.x, this.goal[1] - P.z) : 0;
      if (left < this.lastD - 0.05) { this.lastD = left; this.stuckT = 0; } else this.stuckT += dt;
      if ((this.stuckT > 1.2 || this.repathT <= 0) && this.goal) { this.lastD = Infinity; if (!this.go(this.goal[0], this.goal[1])) this.stop(); }
    } else if (this.goal) there = true;
    const slow = P.slowT > 0 ? GAVIN.SLOW_MUL : 1;
    stepBody(this.m, b, mx, mz, false, dt, g.gateOpen, slow);
    if (Math.abs(b.x - P.x) + Math.abs(b.z - P.z) > 0.002) { P.mv = true; P.mvT = g.now; P.ry = Math.atan2(b.x - P.x, b.z - P.z); }
    P.x = b.x; P.y = b.y; P.z = b.z;
    if (there) { this.path = null; this.lastD = Infinity; }
    return there;
  }
  face(x, z) { this.P.ry = Math.atan2(x - this.P.x, z - this.P.z); }
  sees(fromY, x, y, z) {
    const P = this.P, d = Math.hypot(x - P.x, y - (P.y + fromY), z - P.z);
    return rayHit(this.m, P.x, P.y + fromY, P.z, x, y, z, { props: false, gateOpen: this.g.gateOpen }) >= d - 0.3;
  }

  update(dt) {
    const P = this.P, g = this.g;
    if (!P.alive || (g.phase !== 'hide' && g.phase !== 'seek')) return;
    this.think -= dt;
    if (P.role === 'food') this.food(dt); else if (P.role === 'gavin') this.gavin(dt);
  }

  // ---------------------------------------------------------------- food
  food(dt) {
    const P = this.P, g = this.g, r = g.r;
    if (!this.spot) this.pickSpot(null);
    if (this.mode === 'run') {
      if (this.walk(dt)) this.settle();
      else if (!this.path) this.settle();
    } else if (this.mode === 'hide' || this.mode === 'idle') {
      // hold still (gravity only)
      this.path = null; this.walk(dt);
    }
    if (this.think > 0 || g.phase !== 'seek') return;
    this.think = 0.4;
    const G = g.players.get(g.gavin);
    if (!G || !G.alive) return;
    const d = Math.hypot(G.x - P.x, G.z - P.z);
    const f = FOODS[P.kind];
    const sees = d < 14 && this.sees(f.h * 0.6, G.x, G.y + 2.2, G.z);
    // Gavin is stunned close by: a good moment to move
    if (G.stunT > 0 && d < 9 && this.mode === 'hide' && r() < 0.35 * this.nerve) return this.flee(G);
    // scissors
    if (sees && d < 11 && d > 1.2 && P.ammo > 0 && G.stunT <= 0 && G.immuneT <= 0 && P.throwCd <= 0 && r() < this.brave * (d < 4.5 ? 0.3 : 0.07)) {
      const tx = G.x - P.x, tz = G.z - P.z, ty = G.y + 1.4 - (P.y + f.h + 0.25);
      const flat = Math.hypot(tx, tz), tt = flat / SCISSORS.SPEED;
      const drop = 0.5 * SCISSORS.GRAV * tt * tt - 1.2 * tt;
      const yaw = Math.atan2(tx, tz) + r.range(-0.07, 0.07), pitch = Math.atan2(ty + drop, flat) + r.range(-0.04, 0.05);
      g.throwScissors(P, yaw, pitch);
      return;
    }
    // too close: maybe run
    if (this.mode === 'hide' && d < 2.6 && sees && r() < 0.07 * this.nerve) return this.flee(G);
    // being chased (Gavin is right there and we're moving): keep running somewhere else
    if (this.mode === 'run' && d < 2.5 && r() < 0.5) return this.flee(G);
    // a taunt now and then, from far away
    if (this.mode === 'hide' && d > 16 && P.tauntCd <= 0 && r() < 0.012) g.taunt(P);
  }
  pickSpot(away) {
    const P = this.P, g = this.g, r = g.r;
    const spots = hideSpots(this.m, navGrid(this.m, FOOD_R, FOOD_H));
    const taken = [...g.players.values()].filter((o) => o !== P && o.brain && o.brain.spot).map((o) => o.brain.spot);
    let best = null, bs = -Infinity;
    for (let i = 0; i < 40; i++) {
      const s = spots[r.int(0, spots.length - 1)];
      const d = Math.hypot(s.x - P.x, s.z - P.z);
      if (d > (g.phase === 'hide' ? 34 : 22)) continue;
      let sc = r() * 3 + (s.kinds.length ? 1.2 : 0) + (s.under ? 0.8 : 0) + (s.pit ? 0.6 : 0);
      if (taken.some((t) => Math.hypot(t.x - s.x, t.z - s.z) < 2.5)) sc -= 4;
      if (away) { const da = Math.hypot(s.x - away.x, s.z - away.z); sc += Math.min(da, 18) * 0.25; if (da < 8) sc -= 5; }
      if (g.phase === 'hide' && Math.hypot(s.x + 12, s.z + 12.7) < 5) sc -= 3;      // not by the office door
      if (sc > bs) { bs = sc; best = s; }
    }
    if (!best) best = spots[r.int(0, spots.length - 1)];
    this.spot = best;
    this.mode = this.go(best.x, best.z) ? 'run' : 'hide';
    if (this.mode === 'hide') this.settle();
  }
  flee(G) { this.pickSpot(G); }
  settle() {
    const P = this.P, g = this.g, r = g.r;
    this.mode = 'hide'; this.stop();
    // dress as a food nearby (one on the floor first)
    let bestI = -1, bd = Infinity;
    this.m.props.forEach((pr, i) => {
      const d = Math.hypot(pr.x - P.x, pr.z - P.z) + (pr.y > 0 ? 1.5 : 0) + r() * 0.8;
      if (d < FOOD.DISGUISE_RANGE && d < bd) { bd = d; bestI = i; }
    });
    if (bestI >= 0) g.disguise(P, bestI);
    P.ry = this.m.props[bestI] ? this.m.props[bestI].ry + r.range(-0.3, 0.3) : r() * Math.PI * 2;
  }

  // ---------------------------------------------------------------- Gavin
  gavin(dt) {
    const P = this.P, g = this.g, r = g.r;
    if (g.phase !== 'seek') return;
    if (P.stunT > 0) { this.stop(); return; }
    // moving (or holding still to search)
    if (this.mode === 'search') { this.searchT -= dt; this.walk(dt); }
    else if (this.walk(dt) || !this.path) { if (this.mode === 'chase') this.mode = 'search', this.searchT = 3; else if (this.mode !== 'search') { this.mode = 'search'; this.searchT = r.range(3, 6); } }
    this.biteWait -= dt;
    if (this.think > 0) return;
    this.think = 0.25;

    // 1. anything moving in sight?
    let seen = null, sd = Infinity;
    for (const v of g.players.values()) {
      if (v.role !== 'food' || !v.alive) continue;
      const d = Math.hypot(v.x - P.x, v.z - P.z);
      const moving = g.now - v.mvT < 0.6, marked = v.revealT > 0;
      if (!(moving && d < 13) && !(marked && d < 24)) continue;
      if (!this.sees(2.3, v.x, v.y + FOODS[v.kind].h * 0.6, v.z)) continue;
      if (d < sd) { sd = d; seen = v; }
    }
    if (seen) {
      if (this.target !== seen.id) { this.target = seen.id; this.reactT = r.range(0.2, 0.45); }
      this.mode = 'chase'; this.seenAt = [seen.x, seen.z];
      if (!this.goal || Math.hypot(this.goal[0] - seen.x, this.goal[1] - seen.z) > 1.2) this.go(seen.x, seen.z);
    }
    if (this.mode === 'chase' && this.target) {
      const v = g.players.get(this.target);
      if (!v || !v.alive) { this.target = 0; this.mode = 'search'; this.searchT = 2; }
      else {
        this.reactT -= 0.25;
        const f = FOODS[v.kind];
        if (this.reactT <= 0 && g.inReach({ ...P, ry: Math.atan2(v.x - P.x, v.z - P.z) }, v.x, v.y, v.z, f.r, f.h)) { this.face(v.x, v.z); g.bite(P, 'p' + v.id); }
        else if (!seen && this.seenAt && Math.hypot(this.seenAt[0] - P.x, this.seenAt[1] - P.z) < 1.5) { this.target = 0; this.mode = 'search'; this.searchT = r.range(3, 5); }
      }
      return;
    }
    // 2. a taunt or a throw we heard
    const noise = g.noises && g.noises.filter((n) => n.t > this.noiseSeen && Math.hypot(n.x - P.x, n.z - P.z) < 32).pop();
    if (noise) { this.noiseSeen = noise.t; this.mode = 'hunt'; this.go(noise.x + r.range(-1.5, 1.5), noise.z + r.range(-1.5, 1.5)); return; }
    // 3. searching around here: bite what looks wrong
    if (this.mode === 'search') {
      if (this.biteWait <= 0) this.searchBite();
      if (this.searchT <= 0) this.roam();
      return;
    }
    if (!this.path && this.mode !== 'hunt') this.roam();
  }

  searchBite() {
    const P = this.P, g = this.g, r = g.r;
    const cands = [];
    const reach = GAVIN.BITE_RANGE + 1.6;      // he'll take a step towards one
    for (const v of g.players.values()) {
      if (v.role !== 'food' || !v.alive) continue;
      const d = Math.hypot(v.x - P.x, v.z - P.z); if (d > reach + 0.5) continue;
      if (!this.sees(2.3, v.x, v.y + FOODS[v.kind].h * 0.6, v.z)) continue;
      const alone = !this.m.props.some((pr) => pr.k === v.kind && Math.hypot(pr.x - v.x, pr.z - v.z) < 3);
      const recent = g.now - v.mvT < 3;
      cands.push({ t: 'p' + v.id, x: v.x, y: v.y, z: v.z, k: v.kind, w: 1 * (alone ? 2.4 : 1) * (recent ? 1.6 : 1), real: true });
    }
    this.m.props.forEach((pr, i) => {
      if (this.bitten.has(i)) return;
      const d = Math.hypot(pr.x - P.x, pr.z - P.z); if (d > reach) return;
      if (!this.sees(2.3, pr.x, pr.y + FOODS[pr.k].h * 0.6, pr.z)) return;
      cands.push({ t: 'd' + i, i, x: pr.x, y: pr.y, z: pr.z, k: pr.k, w: 1 });
    });
    if (!cands.length) { this.searchT = Math.min(this.searchT, 0.3); return; }
    // with a bellyache he only bites what looks really wrong
    const picky = P.ache >= 50;
    const pool = picky ? cands.filter((c) => c.w > 1.5) : cands;
    if (!pool.length) { this.searchT = Math.min(this.searchT, 0.5); return; }
    let sum = 0; for (const c of pool) sum += c.w;
    let x = r() * sum, c = pool[0];
    for (const q of pool) { x -= q.w; if (x <= 0) { c = q; break; } }
    const f = FOODS[c.k];
    if (g.inReach({ ...P, ry: Math.atan2(c.x - P.x, c.z - P.z) }, c.x, c.y, c.z, f.r, f.h)) {
      this.face(c.x, c.z);
      g.bite(P, c.t);
      if (c.i !== undefined) this.bitten.add(c.i);
      this.biteWait = r.range(0.9, 1.6);
    } else {
      // step closer to it
      this.go(c.x, c.z); this.mode = 'hunt'; this.biteWait = 0.4;
    }
  }

  roam() {
    const P = this.P, g = this.g, r = g.r;
    const spots = hideSpots(this.m, navGrid(this.m, FOOD_R, FOOD_H));
    const here = roomAt(P.x, P.z);
    let best = null, bs = -Infinity;
    for (let i = 0; i < 24; i++) {
      const s = spots[r.int(0, spots.length - 1)];
      const d = Math.hypot(s.x - P.x, s.z - P.z);
      if (d < 3) continue;
      const room = roomAt(s.x, s.z), seenAt = this.visited.get(room ? room.id : '') || -99;
      let sc = r() * 4 - d * 0.06 + Math.min(30, g.now - seenAt) * 0.12 + (room === here ? -0.5 : 0);
      if (sc > bs) { bs = sc; best = s; }
    }
    if (here) this.visited.set(here.id, g.now);
    if (!best) return;
    const open = nearestOpen(this.grid(), best.x, best.z, 4);
    if (!open || !this.go(open[0], open[1])) { this.mode = 'search'; this.searchT = 1; return; }
    this.mode = 'roam';
  }
}

export { ROOMS };
