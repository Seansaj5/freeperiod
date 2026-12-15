// One fighter: input handling, the state machine, physics and its stage collisions.
// Hits between fighters are resolved by game.js (hit detection, knockback, KOs).
import { clamp, approach, sign } from './util.js';

export const BUFFER = 12;
export const PARRY = 5; // a hit in the first frames of a fresh shield is parried
export const BURST_COST = 50;
export const SHIELD_MAX = 50;
const NEUTRAL = { x: 0, y: 0, jump: false, attack: false, special: false, shield: false, grab: false, smash: false, super: false, taunt: false, cx: 0, cy: 0, ax: 0, ay: 0, dig: false };
const BTN = ['jump', 'attack', 'special', 'shield', 'grab', 'smash', 'super', 'taunt'];

// Combos: a normal that HITS flows into any other normal (each one once per string), a special, a jump or a dash, and the
// follow-up steers itself to the target. Smashes end a string. Whiffed and blocked moves can't be cancelled.
const TIER = { jab1: 0, jab2: 0, jab3: 2, dtilt: 1, ftilt: 1, utilt: 1, dashattack: 1, nair: 1, uair: 1, fair: 2, bair: 2, dair: 2, fsmash: 3, usmash: 3, dsmash: 3 };
const HOLD_SMASH = { ftilt: 'fsmash', utilt: 'usmash', dtilt: 'dsmash' };

export const AIRDASH_END = 20; // frames of an air dash (holding shield adds up to DASH_HOLD)
const DASH_HOLD = 10;

const GROUND_FREE = new Set(['idle', 'walk', 'dash', 'run', 'crouch', 'skid']);

export class Fighter {
  constructor(slot, char, pal = 0, opts = {}) {
    this.slot = slot;
    this.char = char;
    this.S = char.stats;
    this.pal = pal;
    this.name = opts.name || char.name;
    this.team = opts.team ?? slot;
    this.cpu = opts.cpu || 0;
    this.stocks = opts.stocks ?? 3;
    this.percent = 0;
    this.meter = 0;
    this.stats = { dmg: 0, kos: 0, falls: 0, taken: 0, hits: 0, maxCombo: 0 };
    this.in = { ...NEUTRAL };
    this.pin = { ...NEUTRAL };
    this.buf = Object.fromEntries(BTN.map((b) => [b, 0]));
    this.bufDir = { x: 0, y: 0, ax: 0, ay: 0 };
    this.tapX = 99; this.tapY = 99; this.tapDirX = 0; this.tapDirY = 0;
    this.stale = [];
    this.phase = 0;
    this.reset(0, 0, 1);
  }

  reset(x, y, facing) {
    Object.assign(this, {
      x, y, vx: 0, vy: 0, kbx: 0, kby: 0, facing, grounded: true, plat: null,
      state: 'idle', sf: 0, move: null, moveId: '', mf: 0, hitSet: new Set(), hitTimers: new Map(),
      jumpsLeft: this.S.airJumps, fastFall: false, airdodgeUsed: false, usedUp: false, usedSide: false,
      hitlag: 0, hitstun: 0, tumble: false, invuln: 0, shieldHP: SHIELD_MAX, shieldStun: 0,
      ledge: null, ledgeTimer: 0, ledgeCool: 0, regrabs: 0, ledgeAct: '', dropPlat: null, dropTimer: 0,
      grabbing: null, grabbedBy: null, grabTimer: 0, charge: 0, landLag: 0, armorHits: 0,
      webbed: 0, trapped: 0, dizzy: 0, flash: 0, combo: 0, comboTimer: 0, lastHitBy: null, lastHitFrame: -999,
      chase: 0, dashCd: 0, techWindow: 0, techLock: 0, squatTap: false, djumpF: 0, respawnT: 0, deadT: 0, superCd: 0, data: {},
      kbAngle: 0, kbSpeed: 0, ko: false, prevHit: null, reflect: 0,
      confirm: 0, lastTarget: null, string: '', holdAtk: false, parryCd: 0, parryT: 0, comboDmg: 0, ffTap: false,
    });
  }

  get dead() { return this.state === 'dead'; }
  get intangible() {
    if (this.invuln > 0 || this.state === 'dead' || this.state === 'respawn') return true;
    const s = this.state;
    if (s === 'roll') return this.sf >= 2 && this.sf <= 10;
    if (s === 'spot') return this.sf >= 3 && this.sf <= 17;
    if (s === 'airdodge') return this.data?.dir ? this.sf >= 2 && this.sf <= 9 : this.sf >= 3 && this.sf <= 19;
    if (s === 'tech') return this.sf <= 20;
    if (s === 'ledgeact') return this.ledgeAct !== 'attack' ? this.sf < 24 : this.sf < 18;
    if (s === 'getup') return true;
    if (s === 'knockdown') return this.sf < 14;
    if (this.move && this.move.intang) for (const [a, b] of this.move.intang) if (this.mf >= a && this.mf <= b) return true;
    return false;
  }
  get shielding() { return this.state === 'shield' || this.state === 'shieldstun'; }

  setState(s, keepMove = false) {
    this.state = s; this.sf = 0; this.line = null; this.confirm = 0; this.chase = 0;
    if (s !== 'squat' && s !== 'attack') this.string = '';
    if (!keepMove) { this.move = null; this.moveId = ''; this.mf = 0; this.charge = 0; }
  }

  // ---- input ----
  feed(inp) {
    this.pin = this.in;
    this.in = inp || NEUTRAL;
    const I = this.in, P = this.pin;
    for (const b of BTN) {
      if (I[b] && !P[b]) {
        this.buf[b] = BUFFER;
        if (b === 'attack' || b === 'special' || b === 'smash') this.bufDir = { x: I.x, y: I.y, ax: I.ax, ay: I.ay };
      } else if (this.buf[b] > 0 && this.hitlag <= 0) this.buf[b]--; // presses during the hit freeze are never lost
    }
    if (!I.attack) this.holdAtk = false;
    // stick taps (for dashes, smash attacks, fast falls, drops)
    const ax = Math.abs(I.x), pax = Math.abs(P.x);
    if (ax > 0.8 && (pax < 0.5 || sign(I.x) !== sign(P.x))) { this.tapX = 0; this.tapDirX = sign(I.x); } else this.tapX++;
    const ay = Math.abs(I.y), pay = Math.abs(P.y);
    if (ay > 0.8 && (pay < 0.5 || sign(I.y) !== sign(P.y))) { this.tapY = 0; this.tapDirY = sign(I.y); } else this.tapY++;
    if (this.state === 'grabbed' || this.state === 'trapped' || this.state === 'dizzy') {
      // mashing gets you out sooner
      let mash = 0;
      for (const b of BTN) if (I[b] && !P[b]) mash++;
      if (this.tapX === 0 || this.tapY === 0) mash++;
      if (mash) {
        if (this.state === 'grabbed' && this.grabbedBy) this.grabbedBy.grabTimer -= 4 * mash;
        if (this.state === 'trapped') this.trapped -= 5 * mash;
        if (this.state === 'dizzy') this.dizzy -= 4 * mash;
      }
    }
  }
  pressed(b) { return this.buf[b] > 0; }
  use(b) { this.buf[b] = 0; }

  // The direction an attack is aimed: C-stick, the stick, the stick as it was when the button went down, then the
  // trackpad pointer. Keyboards are all-or-nothing, so only analog sticks can flick for a smash attack.
  attackDir() {
    const I = this.in, D = this.bufDir;
    if (I.cx || I.cy) return { x: I.cx, y: I.cy, smash: true };
    let x = I.x, y = I.y;
    if (Math.abs(x) < 0.3 && Math.abs(y) < 0.3) {
      if (Math.abs(D.x) > 0.3 || Math.abs(D.y) > 0.3) { x = D.x; y = D.y; }
      else if (I.ax || I.ay) { x = I.ax; y = I.ay; }
      else if (D.ax || D.ay) { x = D.ax; y = D.ay; }
    }
    const flick = !I.dig && ((Math.abs(x) > 0.8 && this.tapX <= 4 && Math.abs(y) < 0.6) || (Math.abs(y) > 0.8 && this.tapY <= 4 && Math.abs(x) < 0.6));
    return { x, y, smash: I.smash || this.buf.smash > 0 || flick };
  }
  // nothing aimed: turn to the closest rival right behind you
  autoFace(G) {
    const n = G.nearFoe(this, 90);
    if (n && sign(n.dx) === -this.facing && Math.abs(n.dx) > 6) this.facing = -this.facing;
  }
  dirName(d) {
    const ax = Math.abs(d.x), ay = Math.abs(d.y);
    if (ax < 0.35 && ay < 0.35) return 'n';
    if (ay > ax * 1.05) return d.y > 0 ? 'u' : 'd';
    return sign(d.x) === this.facing ? 'f' : 'b';
  }

  // ---- moves ----
  startMove(id, G, opts = {}) {
    const m = this.char.moves[id];
    if (!m) return false;
    if (opts.turn != null) this.facing = opts.turn;
    this.state = 'attack'; this.sf = 0; this.line = null;
    this.confirm = 0; this.string += id + ' '; this.holdAtk = this.in.attack;
    this.move = m; this.moveId = id; this.mf = 0; this.charge = 0; this.armorHits = 0;
    this.hitSet.clear(); this.hitTimers.clear();
    this.data = {};
    if (m.kind !== 'air' && this.grounded && !m.keepVel) this.vx *= m.slide ?? 0.5;
    if (m.start) m.start(this, G);
    if (id === 'dashattack') this.vx *= 1.4;
    // following up on someone you just hit: turn to them and home in
    this.chase = 0;
    const T = this.comboTarget();
    if (T && TIER[id] !== undefined && m.hit) {
      this.chase = 1;
      if (id !== 'bair' && Math.abs(T.x - this.x) > 8) this.facing = sign(T.x - this.x);
    }
    return true;
  }
  // the rival this fighter is comboing right now, if they are close enough to follow
  comboTarget() {
    const T = this.lastTarget;
    return T && !T.dead && T.state === 'hitstun' && T.lastHitBy === this && Math.abs(T.x - this.x) < 210 && Math.abs(T.y - this.y) < 170 ? T : null;
  }
  // steer so the hitbox meets them on the frame it comes out
  homeIn(G) {
    const T = this.lastTarget, h = this.move.hit[0], left = h.f[0] - this.mf;
    if (left < 0 || !T || T.state !== 'hitstun') { this.chase = 0; return; }
    const n = left + 1, tx = T.x + T.kbx * left * 0.8 - h.x * this.facing * 0.8;
    this.vx = clamp((tx - this.x) / n, -13, 13);
    if (!this.grounded) {
      const M = G.stage.main, over = this.x > M.x1 && this.x < M.x2;
      let ty = T.y + (T.grounded ? 0 : (T.kby * 0.8 + T.vy + T.S.gravity * left * 0.5) * left) - T.S.height * 0.5 - h.y;
      if (over) ty = Math.min(ty, M.y - 6);
      this.vy = clamp((ty - this.y) / n, -14, 12); this.fastFall = false;
    }
  }

  // Which ground attack the buttons mean right now (turns the fighter when `turn` is set)
  groundPick(G, turn = true) {
    const d = this.attackDir(), dir = this.dirName(d);
    if (dir === 'b' && turn) this.facing = -this.facing;
    if (d.smash) {
      if (dir === 'n' && turn) this.autoFace(G);
      return dir === 'u' ? 'usmash' : dir === 'd' ? 'dsmash' : 'fsmash';
    }
    if (dir === 'u') return 'utilt';
    if (dir === 'd' || this.state === 'crouch') return 'dtilt';
    if (this.state === 'run') {
      // running: a slide attack from range, the normal attack when they are already in front of you
      const n = G.nearFoe(this, 54);
      return n && sign(n.dx) === this.facing && Math.abs(n.dy) < 40 ? 'ftilt' : 'dashattack';
    }
    if (dir === 'f' || dir === 'b') return 'ftilt';
    if (turn) this.autoFace(G);
    return 'jab1';
  }
  groundAttack(G) {
    const id = this.groundPick(G);
    this.use('smash');
    return this.startMove(id, G);
  }
  airPick() { return { n: 'nair', f: 'fair', b: 'bair', u: 'uair', d: 'dair' }[this.dirName(this.attackDir())]; }
  airAttack(G) {
    const id = this.airPick();
    this.use('smash');
    return this.startMove(id, G);
  }
  special(G) {
    const a = this.attackDir();
    const dir = this.dirName(a);
    if (dir === 'n' && this.grounded) this.autoFace(G);
    if (dir === 'u') {
      if (!this.grounded && this.usedUp) return false;
      this.usedUp = !this.grounded;
      return this.startMove('uspecial', G);
    }
    if (dir === 'd') return this.startMove('dspecial', G);
    if (dir === 'f' || dir === 'b') {
      if (dir === 'b') this.facing = -this.facing;
      if (!this.grounded && this.usedSide) return false;
      if (!this.grounded) this.usedSide = true;
      return this.startMove('sspecial', G);
    }
    return this.startMove('nspecial', G);
  }
  // After a clean hit: cancel the rest of the move into the next one. This is what combos are made of.
  tryCancel(G) {
    const cur = TIER[this.moveId];
    if (cur === undefined) return false;
    const used = this.string.split(' ');
    if (this.trySuper(G)) return true;
    if (cur < 3 && this.buf.shield > 0 && Math.abs(this.in.x) > 0.6) {
      if (this.grounded) { this.startDash(G, sign(this.in.x)); return true; }
      if (!this.airdodgeUsed) { this.setState('air'); return 'air'; }
    }
    if (cur < 3 && (this.buf.jump > 0 || (G.tapJump(this) && this.tapY <= 2 && this.tapDirY > 0 && this.buf.attack <= 0 && this.buf.special <= 0))) {
      if (this.grounded) { this.squatTap = this.buf.jump <= 0; this.use('jump'); this.setState('squat'); this.vx *= 0.6; return true; }
      if (this.jumpsLeft > 0) { this.setState('air'); if (this.buf.jump <= 0) this.buf.jump = 1; return 'air'; }
    }
    if (cur < 3 && this.buf.special > 0) {
      const d = this.dirName(this.attackDir());
      const id = { n: 'nspecial', u: 'uspecial', d: 'dspecial', f: 'sspecial', b: 'sspecial' }[d];
      if (!used.includes(id)) { this.use('special'); if (this.special(G)) return true; }
    }
    if (this.buf.attack > 0 || this.buf.smash > 0 || this.in.cx || this.in.cy) {
      const was = this.facing, d = this.attackDir(), plain = this.dirName(d) === 'n' && !d.smash;
      if (plain && this.move.chain) return false; // jab, jab, jab
      let id = plain ? '' : this.grounded ? this.groundPick(G) : this.airPick();
      if (cur < 3 && id) id = this.reach(G, id);
      if (cur < 3 && (!id || used.includes(id) || id.startsWith('jab'))) { this.facing = was; id = this.autoRoute(G, used); }
      if (cur < 3 && id && !used.includes(id)) {
        this.use('attack'); this.use('smash');
        if (this.grounded && this.char.moves[id].kind === 'air') { // leap after them
          this.grounded = false; this.plat = null; this.vy = -this.S.fullHop * 0.8;
          G.sfx('jump', this, { pitch: this.S.sfxPitch || 1 }); G.fx('dust', this.x, this.y, { n: 5 });
        }
        this.startMove(id, G); return true;
      }
      this.facing = was;
    }
    return false;
  }
  // where the target will be, relative to this fighter, in n frames
  aheadOf(G, T, n) {
    let x = T.x, y = T.y, kx = T.kbx, ky = T.kby, vy = T.vy;
    if (T.grounded) return { dx: x + kx * n * 0.7 - this.x, dy: y - this.y };
    for (let i = 0; i < n; i++) {
      const m = Math.hypot(kx, ky), k = m > 0 ? Math.max(0, m - G.LAUNCH_DECAY) / m : 0;
      kx *= k; ky *= k; vy = Math.min(vy + T.S.gravity, T.S.maxFall); x += kx; y += ky + vy;
    }
    return { dx: x - this.x, dy: y - this.y };
  }
  // Just tapping attack: pick whatever keeps the combo going from where they are about to be.
  autoRoute(G, used) {
    const T = this.comboTarget(); if (!T) return '';
    const free = (id) => !used.includes(id), { dx, dy } = this.aheadOf(G, T, 8), adx = Math.abs(dx);
    if (this.grounded) {
      if (dy > -26) for (const id of ['ftilt', 'utilt']) if (free(id)) return id;
      if (dy > -58 && free('utilt')) return 'utilt';
      if (dy > -26) return 'fsmash';
    }
    const order = dy < this.S.height * -0.9 ? ['uair', 'nair', 'fair'] : adx > 60 ? ['fair', 'nair', 'uair'] : ['nair', 'uair', 'fair'];
    return order.find(free) || (this.grounded ? '' : ['bair', 'dair'].find((id) => free(id) && TIER[id] < 3) || '');
  }
  // A ground attack aimed at someone who is already flying becomes the matching air attack, with a leap.
  reach(G, id) {
    const T = this.comboTarget(), up = { ftilt: ['fair', -40], utilt: ['uair', -72], dtilt: ['nair', -24] }[id];
    return T && this.grounded && up && this.aheadOf(G, T, 8).dy < up[1] ? up[0] : id;
  }
  // Shield + a direction: a fast dash through danger. Keep holding shield to go farther.
  startDash(G, dir) {
    this.use('shield');
    this.setState('roll'); this.data = { rollDir: dir, ext: 0 }; this.facing = dir;
    G.sfx('dash', this, { pitch: 1.25 }); G.sfx('roll', this, { vol: 0.6 });
    G.fx('dashburst', this.x, this.y, { dir, pal: this.pal, char: this.char.id });
  }
  trySuper(G) {
    if (!G.rules.supers || this.meter < 100 || !this.char.moves.super) return false;
    const both = this.buf.attack > 0 && this.buf.special > 0;
    if (!(this.buf.super > 0 || both)) return false;
    this.use('super'); this.use('attack'); this.use('special');
    this.meter = 0;
    this.startMove('super', G);
    G.cinematic(this, 30);
    return true;
  }

  // ---- per-frame ----
  update(G) {
    if (this.state === 'dead') { this.deadT--; if (this.deadT <= 0) G.respawn(this); return; }
    if (this.flash > 0) this.flash--;
    if (this.hitlag > 0) {
      this.hitlag--;
      // smash DI: nudge yourself during hitlag
      if (this.state === 'hitstun' && (this.tapX === 0 || this.tapY === 0)) { this.x += this.in.x * 2.2; this.y -= this.in.y * 2.2; }
      return;
    }
    this.sf++;
    if (this.invuln > 0) this.invuln--;
    if (this.ledgeCool > 0) this.ledgeCool--;
    if (this.webbed > 0) this.webbed--;
    if (this.dropTimer > 0 && --this.dropTimer === 0) this.dropPlat = null;
    if (this.comboTimer > 0 && --this.comboTimer === 0) this.combo = 0;
    if (this.reflect > 0) this.reflect--;
    if (this.techWindow > 0) this.techWindow--;
    if (this.techLock > 0) this.techLock--;
    if (this.in.shield && !this.pin.shield) { if (this.techLock === 0) this.techWindow = 20; this.techLock = 40; }
    if (!this.shielding && this.state !== 'dizzy') this.shieldHP = Math.min(SHIELD_MAX, this.shieldHP + 0.09);
    if (this.superCd > 0) this.superCd--;
    if (this.parryCd > 0 && !this.shielding) this.parryCd--;
    if (this.parryT > 0) this.parryT--;
    if (this.dashCd > 0) this.dashCd--;
    const S = this.S;
    const speedMul = this.webbed > 0 ? 0.6 : 1;

    switch (this.state) {
      case 'idle': case 'walk': case 'dash': case 'run': case 'crouch': case 'skid':
        this.groundControl(G, speedMul); break;
      case 'squat':
        if (this.squatTap && this.in.y > 0.5 && (this.buf.attack > 0 || this.buf.special > 0)) {
          // tap-jump players: Up + attack means an up attack, not a jump
          this.setState('idle');
          if (this.buf.special > 0) { this.use('special'); this.special(G); }
          else { this.use('attack'); this.groundAttack(G); }
          break;
        }
        this.vx = approach(this.vx, 0, S.groundFric * 0.35);
        if (this.sf >= S.jumpSquat) {
          const full = this.squatTap ? this.in.y > 0.5 : this.in.jump;
          this.vy = -(full ? S.fullHop : S.shortHop);
          const top = S.airSpeed * (Math.abs(this.vx) > S.run ? 1.7 : 1.15); // jumping out of a dash keeps its speed
          this.vx = clamp(this.vx * 0.9 + this.in.x * S.airSpeed * 0.35, -top, top);
          this.grounded = false; this.plat = null; this.use('jump'); // mashing jump must not burn the double jump
          this.setState('air');
          G.sfx('jump', this, { pitch: S.sfxPitch || 1 });
          G.fx('dust', this.x, this.y, { n: 4 });
        }
        break;
      case 'land':
        this.vx = approach(this.vx, 0, S.groundFric);
        if (this.sf >= this.landLag) { this.setState('idle'); this.groundControl(G, speedMul); }
        break;
      case 'air':
        this.airControl(G, speedMul, true); break;
      case 'helpless':
        this.airPhysics(speedMul * 0.75); break;
      case 'attack':
        this.runMove(G, speedMul); break;
      case 'hitstun':
        this.hitstun--;
        if (this.buf.super > 0 && this.meter >= BURST_COST && G.rules.supers && this.sf > 2) { this.use('super'); G.burst(this); break; }
        if (!this.grounded) this.airPhysics(0, true);
        else { this.vx = approach(this.vx, 0, S.groundFric); }
        if (this.hitstun <= 0) {
          if (this.grounded) this.setState('idle');
          else { this.setState('air'); } // tumble stays set until you act or land
        }
        break;
      case 'shield': this.shieldControl(G); break;
      case 'shieldstun':
        this.vx = approach(this.vx, 0, 0.3);
        if (this.sf >= this.shieldStun) { this.setState(this.in.shield ? 'shield' : 'shielddrop'); }
        break;
      case 'shielddrop':
        this.vx = approach(this.vx, 0, S.groundFric);
        if (this.sf >= 4) this.setState('idle');
        break;
      case 'roll': {
        const d = this.data, dir = d.rollDir, n = S.rollFrames, push = this.in.x * dir > 0.5;
        if (this.sf > 11 && d.ext < DASH_HOLD && this.in.shield && push) { d.ext++; this.sf--; }
        this.vx = dir * (this.sf <= 11 ? S.dashSpeed * Math.min(1, this.sf / 2) : S.dashSpeed + (S.run * 0.8 - S.dashSpeed) * (this.sf - 11) / (n - 11));
        if (this.sf >= 6) {
          // out of a dash: attack, grab, special, jump
          const go = (f) => { this.state = 'run'; this.dashCd = 10; f(); };
          if (this.buf.jump > 0) { this.use('jump'); this.squatTap = false; this.dashCd = 10; this.setState('squat'); break; }
          if (this.buf.grab > 0) { this.use('grab'); go(() => this.startMove('dashgrab', G)); break; }
          if (this.buf.special > 0) { this.use('special'); go(() => this.special(G)); break; }
          if (this.buf.attack > 0 || this.buf.smash > 0 || this.in.cx || this.in.cy) { this.use('attack'); go(() => this.groundAttack(G)); break; }
        }
        if (this.sf >= n) { this.dashCd = 10; this.setState(push ? 'run' : 'idle'); }
        break;
      }
      case 'spot':
        this.vx = 0;
        if (this.sf >= 20) this.setState('idle');
        break;
      case 'airdodge': {
        const d = this.data;
        if (d.dir) {
          // an air dash: straight and fast, farther while shield stays down
          if (this.sf > 10 && d.ext < DASH_HOLD && this.in.shield) { d.ext++; this.sf--; }
          const v = S.dashSpeed * (this.sf <= 10 ? 1.04 : Math.max(0.3, 1.04 - (this.sf - 10) * 0.08));
          this.vx = d.dx * v; this.vy = d.dy * v * 0.85;
          const act = this.buf.attack > 0 || this.buf.special > 0 || this.buf.smash > 0 || this.in.cx || this.in.cy || (this.buf.jump > 0 && this.jumpsLeft > 0);
          if ((this.sf >= 6 && act) || this.sf >= AIRDASH_END) { this.setState('air'); if (act) { this.airControl(G, speedMul); } }
        } else { this.airPhysics(0.6); if (this.sf >= 26) this.setState('air'); }
        break;
      }
      case 'tech':
        this.vx = this.data.techDir * (this.sf < 18 ? 5 : 0);
        if (this.sf >= 21) { this.setState('idle'); this.vx = 0; }
        break;
      case 'knockdown':
        this.vx = approach(this.vx, 0, 0.4);
        if (this.sf >= 14 && (this.sf >= 60 || this.in.attack || this.in.special || this.in.jump || this.in.shield || Math.abs(this.in.x) > 0.5 || this.in.y > 0.5)) {
          this.data.getupDir = Math.abs(this.in.x) > 0.5 ? sign(this.in.x) : 0;
          this.setState('getup');
        }
        break;
      case 'getup':
        this.vx = this.data.getupDir ? this.data.getupDir * 4.6 * (this.sf < 17 ? 1 : 0) : 0;
        if (this.sf >= 20) { if (this.data.getupDir) this.facing = -this.data.getupDir; this.setState('idle'); }
        break;
      case 'ledge': this.ledgeControl(G); return; // position locked
      case 'ledgeact': this.ledgeAction(G); return;
      case 'grabbing': this.grabControl(G); break;
      case 'grabbed':
        if (!this.grabbedBy || this.grabbedBy.grabbing !== this) { this.setState('air'); this.grounded = false; }
        return; // positioned by the grabber
      case 'captured':
        if (this.sf > 240) this.setState('air');
        return; // positioned by the move that holds it
      case 'trapped':
        this.trapped--;
        this.vx = 0; this.vy = 0;
        if (this.trapped <= 0) { this.setState(this.grounded ? 'idle' : 'air'); this.invuln = 10; }
        return;
      case 'dizzy':
        this.dizzy--;
        this.vx = approach(this.vx, 0, 0.3);
        if (!this.grounded) this.airPhysics(0);
        if (this.dizzy <= 0) { this.setState('idle'); this.shieldHP = SHIELD_MAX * 0.4; }
        break;
      case 'taunt':
        this.vx = approach(this.vx, 0, S.groundFric);
        if (this.sf >= (this.char.tauntFrames || 60)) this.setState('idle');
        break;
      case 'respawn':
        this.vx = 0; this.vy = 0;
        this.respawnT--;
        if (this.respawnT <= 0 || (this.sf > 10 && (Math.abs(this.in.x) > 0.5 || this.in.y < -0.5 || this.buf.jump || this.buf.attack || this.buf.special))) {
          this.setState('air'); this.invuln = Math.max(this.invuln, 90);
          if (this.buf.jump) { this.use('jump'); this.vy = -S.djump * 0.6; }
        }
        return;
    }
    this.integrate(G);
  }

  groundControl(G, speedMul) {
    const S = this.S, I = this.in;
    if (this.trySuper(G)) return;
    if (this.buf.taunt > 0) { this.use('taunt'); this.setState('taunt'); G.sfx(this.char.tauntSfx || 'ui_select', this); return; }
    const tapJump = G.tapJump(this) && this.tapY <= 2 && this.tapDirY > 0 && I.y > 0.8;
    if (this.buf.jump > 0 || tapJump) {
      this.use('jump'); this.squatTap = !this.in.jump && tapJump;
      this.setState('squat'); return;
    }
    if (this.buf.grab > 0 || (I.shield && this.buf.attack > 0)) {
      this.use('grab'); this.use('attack'); if (Math.abs(I.x) < 0.3) this.autoFace(G);
      const dash = this.state === 'dash' || this.state === 'run';
      this.startMove(dash ? 'dashgrab' : 'grab', G); return;
    }
    const steer = Math.abs(I.x) > 0.6;
    if (I.shield && steer && this.dashCd <= 0 && (this.buf.shield > 0 || this.tapX <= 3)) { this.startDash(G, sign(I.x)); return; }
    if (I.shield && !steer) { this.use('shield'); this.setState('shield'); this.parryT = this.parryCd > 0 ? 0 : PARRY; this.parryCd = 34; G.sfx('shield_on', this, { vol: 0.5 }); return; }
    if (this.buf.special > 0) { this.use('special'); if (this.special(G)) return; }
    if (this.buf.attack > 0 || this.buf.smash > 0 || I.cx || I.cy) {
      const cst = I.cx || I.cy;
      if (cst && this.pin.cx === I.cx && this.pin.cy === I.cy && this.buf.attack === 0 && this.buf.smash === 0) { /* held c-stick, no repeat */ }
      else { this.use('attack'); this.groundAttack(G); return; }
    }
    // drop through a soft platform
    if (this.plat && this.plat.soft && I.y < -0.8 && this.tapY <= 3 && this.tapDirY < 0) {
      this.dropPlat = this.plat; this.dropTimer = 12;
      this.grounded = false; this.plat = null; this.y += 2; this.vy = 1.5;
      this.setState('air'); return;
    }
    const ax = Math.abs(I.x), dz = G.deadzone;
    let st = this.state;
    if (st === 'skid') {
      this.vx = approach(this.vx, 0, S.groundFric * 1.6);
      if (this.sf >= 5) { this.facing = this.data.skidTo; this.setState(ax > 0.8 ? 'run' : 'idle'); }
      return;
    }
    if (I.y < -0.6 && ax < 0.7) {
      if (st !== 'crouch') this.setState('crouch');
      this.vx = approach(this.vx, 0, S.groundFric);
      return;
    }
    if (ax > 0.8) {
      const dir = sign(I.x);
      if (st === 'run' && dir !== this.facing) { this.data.skidTo = dir; this.setState('skid'); return; }
      if (st === 'dash' && dir !== this.facing) { this.facing = dir; this.setState('dash'); G.fx('dust', this.x, this.y, { n: 3, dir: -dir }); G.sfx('dash', this, { vol: 0.5 }); }
      else if (st !== 'dash' && st !== 'run') { this.facing = dir; this.setState('dash'); G.fx('dust', this.x, this.y, { n: 4, dir: -dir }); G.sfx('dash', this, { vol: 0.6 }); }
      if (this.state === 'dash') {
        this.vx = approach(this.vx, dir * S.dash * speedMul, 2.2);
        if (this.sf >= S.dashFrames) this.setState('run');
      } else {
        this.vx = approach(this.vx, dir * S.run * (I.shield ? 1.2 : 1) * speedMul, 0.8); // shield held: sprint
        this.phase += Math.abs(this.vx) * 0.055;
      }
      return;
    }
    if (ax > dz) {
      const dir = sign(I.x);
      if (st !== 'walk') this.setState('walk');
      this.facing = dir;
      this.vx = approach(this.vx, dir * S.walk * Math.min(1, (ax - dz) / (0.8 - dz)) * speedMul, 0.7);
      this.phase += Math.abs(this.vx) * 0.07;
      return;
    }
    if (st === 'dash' && this.sf < S.dashFrames) { this.vx = approach(this.vx, 0, S.groundFric); return; } // dash finishes its motion
    if (st !== 'idle') this.setState('idle');
    this.vx = approach(this.vx, 0, S.groundFric);
  }

  airPhysics(drift, inHitstun = false) {
    const S = this.S, I = this.in;
    if (!inHitstun && drift > 0) {
      const target = I.x * S.airSpeed * drift;
      if (Math.abs(I.x) > 0.2) this.vx = approach(this.vx, target, S.airAccel * Math.max(0.3, drift));
      else this.vx = approach(this.vx, 0, S.airFric);
    } else if (!inHitstun) this.vx = approach(this.vx, 0, S.airFric);
    if (this.fastFall && this.vy >= 0) this.vy = S.ffFall;
    else this.vy = Math.min(this.vy + S.gravity, S.maxFall);
  }

  // (airControl and runMove only set velocities: update() moves the fighter once, at the end of the frame)
  airControl(G, speedMul) {
    const S = this.S, I = this.in;
    if (this.djumpF > 0) this.djumpF--;
    if (this.trySuper(G)) return;
    const tapJump = G.tapJump(this) && this.tapY === 0 && this.tapDirY > 0;
    if ((this.buf.jump > 0 || tapJump) && this.jumpsLeft > 0) {
      this.use('jump');
      this.jumpsLeft--; this.tumble = false;
      this.vy = -S.djump; this.fastFall = false;
      this.vx = I.x * S.airSpeed * 0.95;
      if (Math.abs(I.x) > 0.5 && !this.tumble) this.facing = sign(I.x); // a double jump turns you around
      this.djumpF = 24; this.sf = 0;
      G.sfx('djump', this, { pitch: S.sfxPitch || 1 });
      G.fx('djump', this.x, this.y - 6, { char: this.char.id, pal: this.pal });
      return;
    }
    if (this.buf.special > 0) { this.use('special'); this.tumble = false; if (this.special(G)) return; }
    if (this.buf.attack > 0 || this.buf.smash > 0 || ((I.cx || I.cy) && (I.cx !== this.pin.cx || I.cy !== this.pin.cy))) {
      this.use('attack'); this.tumble = false; this.airAttack(G); return;
    }
    if (this.buf.shield > 0 && !this.airdodgeUsed) {
      this.use('shield'); this.tumble = false;
      this.airdodgeUsed = true;
      this.setState('airdodge');
      const ax = I.x, ay = I.y, m = Math.hypot(ax, ay);
      this.data = m > 0.4 ? { dir: true, dx: ax / m, dy: -ay / m, ext: 0 } : { dir: false };
      this.vx *= 0.3; this.vy = Math.min(this.vy, 1);
      if (m > 0.4) { if (Math.abs(ax) > 0.3) this.facing = sign(ax); G.sfx('dash', this, { pitch: 1.35 }); G.fx('dashburst', this.x, this.y - this.S.height * 0.4, { dir: sign(ax) || this.facing, pal: this.pal, char: this.char.id, air: true }); }
      this.fastFall = false;
      G.sfx('airdodge', this);
      return;
    }
    if (I.y < -0.8 && this.tapY <= 2 && this.tapDirY < 0 && this.vy > -1.5) {
      if (!this.fastFall) G.fx('ffspark', this.x, this.y - this.S.height * 0.5, {});
      this.fastFall = true;
    }
    this.airPhysics(speedMul);
  }

  shieldControl(G) {
    const I = this.in;
    this.vx = approach(this.vx, 0, this.S.groundFric);
    this.shieldHP -= 0.13;
    if (this.shieldHP <= 0) { G.shieldBreak(this); return; }
    if (this.buf.jump > 0 || (G.tapJump(this) && this.tapY <= 2 && this.tapDirY > 0)) { this.use('jump'); this.squatTap = !I.jump; this.setState('squat'); return; }
    // out of shield: up attack, any smash and the up special come out at once; plain attack grabs
    if (this.buf.special > 0 && this.dirName(this.attackDir()) === 'u') { this.use('special'); this.state = 'idle'; if (this.special(G)) return; this.state = 'shield'; }
    if (this.buf.smash > 0 || I.cx || I.cy) { this.use('attack'); this.groundAttack(G); return; }
    if (this.buf.attack > 0 && this.dirName(this.attackDir()) === 'u') { this.use('attack'); this.startMove('utilt', G); return; }
    if (this.buf.attack > 0 || this.buf.grab > 0) { this.use('attack'); this.use('grab'); this.autoFace(G); this.startMove('grab', G); return; }
    if (Math.abs(I.x) > 0.6 && (this.tapX <= 3 || this.buf.shield > 0)) { this.startDash(G, sign(I.x)); return; }
    if (I.y < -0.8 && this.tapY <= 3) { this.setState('spot'); G.sfx('roll', this, { pitch: 1.3, vol: 0.6 }); return; }
    if (!I.shield && this.sf >= 4) this.setState('shielddrop');
  }

  runMove(G, speedMul) {
    const m = this.move, S = this.S;
    // smash charge: hold the button to freeze on the charge frame
    if (m.charge && this.mf === m.charge && this.charge < 60) {
      const held = this.in.attack || this.in.smash || this.in.cx || this.in.cy;
      if (held) {
        this.charge++;
        if (this.charge === 1) G.sfx('smash_charge', this, { loop: true });
        if (this.charge % 6 === 0) G.fx('charge', this.x, this.y - S.height * 0.55, { pal: this.pal, char: this.char.id });
        this.vx = approach(this.vx, 0, S.groundFric);
        return;
      }
      G.stopLoop(this, 'smash_charge');
    }
    if (this.confirm > 0) {
      this.confirm--;
      const c = this.tryCancel(G);
      if (c === 'air') { this.airControl(G, speedMul); return; }
      if (c) return;
    }
    this.mf++;
    if (m.lunge && this.mf === m.lunge[0] && this.grounded) {
      // step into the attack; a rival just out of reach pulls the step a little longer
      const n = G.nearFoe(this, 92);
      let v = m.lunge[1] * 1.3;
      if (n && sign(n.dx) === this.facing && Math.abs(n.dy) < 50) v = clamp((Math.abs(n.dx) - 26) * 0.14 + 0.9, 0.3, m.lunge[1] * 2.6);
      if (this.vx * this.facing < v) this.vx = this.facing * v;
    }
    if (m.sfx) for (const [f, n, o] of m.sfx) if (f === this.mf) G.sfx(n, this, o);
    if (m.on) m.on(this, this.mf, G);
    if (this.state !== 'attack' || this.move !== m) return; // the hook changed state
    // chains (jab combos) and IASA
    if (m.chain && this.mf >= m.chain.from && this.mf <= m.chain.to && (this.buf.attack > 0 || this.holdAtk) && this.dirName(this.attackDir()) === 'n') {
      this.use('attack'); this.startMove(m.chain.next, G); return;
    }
    // keep holding attack after a tilt and it flows into a charged smash
    if (this.holdAtk && HOLD_SMASH[this.moveId] && this.mf >= (m.hold || m.hit[0].f[1] + 4) && this.grounded) { this.startMove(HOLD_SMASH[this.moveId], G); return; }
    // aerials can fast fall
    if (m.kind === 'air' && !this.grounded && !this.fastFall && this.in.y < -0.8 && this.tapY <= 2 && this.tapDirY < 0 && this.vy > -1.5 && this.mf > 3) { this.fastFall = true; G.fx('ffspark', this.x, this.y - S.height * 0.5, {}); }
    if (m.iasa && this.mf >= m.iasa) {
      if (this.grounded) { const s = this.state; this.state = 'idle'; this.groundControl(G, speedMul); if (this.state !== 'idle') return; this.state = s; }
      else if (this.buf.jump || this.buf.attack || this.buf.special || this.buf.shield) { this.setState('air'); this.airControl(G, speedMul); return; }
    }
    if (this.mf >= m.frames) {
      if (m.end) m.end(this, G);
      if (this.state === 'attack' && this.move === m) {
        if (m.helpless && !this.grounded) this.setState('helpless');
        else this.setState(this.grounded ? 'idle' : 'air');
      }
      return;
    }
    // physics during a move
    if (this.grounded) {
      if (!m.noFric) this.vx = approach(this.vx, 0, S.groundFric * (m.fric ?? 1));
      if (this.vx * this.facing > 0.5 && m.kind !== 'grab' && G.blocked(this)) this.vx = 0;
    } else if (!m.noGrav) {
      const drift = m.drift ?? 1;
      this.airPhysics(drift * speedMul);
    }
    if (this.chase) this.homeIn(G);
  }

  grabControl(G) {
    const T = this.grabbing, I = this.in;
    this.vx = 0;
    if (!T || T.grabbedBy !== this || T.state !== 'grabbed') { this.grabbing = null; this.setState('idle'); return; }
    this.grabTimer--;
    this.positionGrabbed(T);
    if (this.grabTimer <= 0) { G.grabRelease(this, T); return; }
    if (this.sf < 6) return;
    const d = I.cx || I.cy ? { x: I.cx, y: I.cy } : { x: I.x, y: I.y };
    const dir = this.dirName(d);
    if (dir !== 'n' && (Math.abs(d.x) > 0.6 || Math.abs(d.y) > 0.6)) {
      this.startMove({ f: 'fthrow', b: 'bthrow', u: 'uthrow', d: 'dthrow' }[dir], G);
      this.data.victim = T;
      return;
    }
    if (this.buf.attack > 0 && this.sf > 8) { this.use('attack'); this.startMove('pummel', G); this.data.victim = T; }
  }
  positionGrabbed(T) {
    const d = (this.S.width + T.S.width) * 0.5 + 4;
    T.x = this.x + this.facing * d; T.y = this.y; T.facing = -this.facing;
    T.vx = 0; T.vy = 0; T.kbx = 0; T.kby = 0; T.grounded = this.grounded;
  }

  ledgeControl(G) {
    const L = this.ledge, I = this.in;
    this.ledgeTimer++;
    if (!L) { this.setState('air'); return; }
    this.x = L.x + L.side * this.S.ledgeX; this.y = L.y + this.S.height * 0.62;
    this.vx = this.vy = this.kbx = this.kby = 0;
    if (this.ledgeTimer < 8) return;
    const toward = -L.side; // stage direction
    let act = '';
    if (this.buf.jump > 0 || (I.y > 0.8 && this.tapY <= 3)) act = 'jump';
    else if (this.buf.attack > 0 || this.buf.special > 0) act = 'attack';
    else if (this.buf.shield > 0) act = 'roll';
    else if ((sign(I.x) === toward && Math.abs(I.x) > 0.7) || (I.y > 0.7)) act = 'climb';
    else if ((sign(I.x) === L.side && Math.abs(I.x) > 0.7) || I.y < -0.7 || this.ledgeTimer > 300) act = 'drop';
    if (!act) return;
    this.use('jump'); this.use('attack'); this.use('special'); this.use('shield');
    if (act === 'drop') {
      L.occupant = null; this.ledge = null; this.ledgeCool = 30;
      this.setState('air'); this.x += L.side * 4; this.vy = 1;
      return;
    }
    this.setState('ledgeact'); this.ledgeAct = act;
    this.data = { sx: this.x, sy: this.y, L };
    G.sfx(act === 'jump' ? 'jump' : 'ledge', this, { vol: 0.6 });
  }
  ledgeAction(G) {
    const { sx, sy, L } = this.data, toward = -L.side, S = this.S;
    const leave = () => { if (L.occupant === this) L.occupant = null; this.ledge = null; this.ledgeCool = 30; };
    const k = this.ledgeAct;
    if (k === 'jump') {
      const t = Math.min(1, this.sf / 8);
      this.x = sx + toward * 10 * t; this.y = sy - (S.height * 0.62 + 6) * t;
      if (this.sf >= 8) { leave(); this.setState('air'); this.vy = -S.fullHop * 0.95; this.vx = toward * 1.5; this.grounded = false; }
      return;
    }
    const total = k === 'roll' ? 30 : k === 'attack' ? 38 : 22;
    const climbT = k === 'attack' ? 16 : 11;
    const t = Math.min(1, this.sf / climbT);
    const ex = L.x + toward * (k === 'roll' ? 110 : 18), ey = L.y;
    if (this.sf <= climbT) {
      this.x = sx + (L.x + toward * 12 - sx) * t; this.y = sy + (ey - sy) * t;
    } else {
      if (this.sf === climbT + 1) leave();
      const u = Math.min(1, (this.sf - climbT) / (total - climbT - 6));
      this.x = L.x + toward * 12 + (ex - (L.x + toward * 12)) * (k === 'roll' ? u : k === 'attack' ? 0 : u);
      this.y = ey;
      this.grounded = true; this.plat = G.stage.main;
    }
    if (k === 'attack' && this.sf >= 19 && this.sf <= 22) G.ledgeAttackHit(this);
    if (this.sf >= total) { if (L.occupant === this) leave(); this.grounded = true; this.plat = G.stage.main; this.y = L.y; this.setState('idle'); this.facing = toward; }
  }

  // ---- movement + stage collisions ----
  integrate(G) {
    const st = G.stage, S = this.S;
    // knockback decays separately from your own velocity
    if (this.kbx || this.kby) {
      const m = Math.hypot(this.kbx, this.kby);
      const nm = Math.max(0, m - G.LAUNCH_DECAY);
      if (nm <= 0) { this.kbx = this.kby = 0; } else { this.kbx *= nm / m; this.kby *= nm / m; }
    }
    const vx = this.vx + this.kbx, vy = this.vy + this.kby;
    const px = this.x, py = this.y;
    this.x += vx; this.y += vy;
    const hw = S.width * 0.5, H = S.height;

    if (this.grounded) {
      const P = this.plat;
      if (P && (this.x < P.x1 || this.x > P.x2) && this.state !== 'ledgeact') {
        // stepped off an edge
        if (this.state === 'attack' && this.move && this.move.kind !== 'air' && !this.move.offEdge) {
          this.x = clamp(this.x, P.x1, P.x2); this.vx = 0; this.kbx = 0;
        } else if (this.state === 'roll' && P.main) { this.x = clamp(this.x, P.x1 + 1, P.x2 - 1); this.vx = 0;
        } else {
          this.grounded = false; this.plat = null;
          if (GROUND_FREE.has(this.state) || this.state === 'land' || this.state === 'shield' || this.state === 'shielddrop' || this.state === 'taunt' || this.state === 'roll' || this.state === 'spot') this.setState('air');
          if (this.state === 'hitstun') { /* keep */ }
        }
      } else if (P) { this.y = P.y; if (this.kby > 0) this.kby = 0; if (vy < 0 && (this.vy < 0 || this.kby < 0)) { this.grounded = false; this.plat = null; } }
    }
    if (!this.grounded) {
      // soft platforms (only when moving down)
      if (vy >= 0) {
        for (const P of st.plats) {
          if (P === this.dropPlat) continue;
          if (this.x < P.x1 - 2 || this.x > P.x2 + 2) continue;
          if (py <= P.y + 0.01 && this.y >= P.y) {
            if (this.in.y < -0.8 && this.state !== 'hitstun' && this.tapDirY < 0 && this.tapY < 20) continue; // holding down: fall through
            this.land(G, P); break;
          }
        }
      }
      const M = st.main;
      if (!this.grounded && this.x + hw > M.x1 && this.x - hw < M.x2 && this.y > M.y && this.y - H < M.y + M.h) {
        if (py <= M.y + 0.01 && vy >= 0) this.land(G, M);
        else if (py - H >= M.y + M.h - 0.01) { this.y = M.y + M.h + H; if (this.vy < 0) this.vy = 0; if (this.kby < 0) this.kby = -this.kby * 0.4; }
        else {
          if (px <= M.x1) this.x = M.x1 - hw; else if (px >= M.x2) this.x = M.x2 + hw;
          else this.x = (this.x < 0 ? M.x1 - hw : M.x2 + hw);
          if (this.kbx) { this.kbx = -this.kbx * 0.5; G.fx('wallhit', this.x, this.y - H * 0.5, {}); }
          this.vx = 0;
        }
      }
      if (!this.grounded) G.tryLedge(this);
    }
  }

  land(G, P) {
    const S = this.S, st = this.state;
    const impact = this.vy + this.kby;
    this.y = P.y;
    // tumbling / launched into the floor: tech it, bounce, or get knocked down
    if ((st === 'hitstun' && (Math.hypot(this.kbx, this.kby) > 3 || this.tumble)) || (st === 'air' && this.tumble)) {
      if (this.techWindow > 0) {
        this.grounded = true; this.plat = P; this.kbx = this.kby = 0; this.vy = 0; this.tumble = false;
        this.setState('tech'); this.data = { techDir: Math.abs(this.in.x) > 0.5 ? sign(this.in.x) : 0 };
        G.sfx('tech', this); G.fx('tech', this.x, this.y - S.height * 0.5, {});
        this.landReset(); return;
      }
      if (st === 'hitstun' && impact > 4.5 && this.hitstun > 8) {
        this.kby = -Math.abs(this.kby) * 0.55; this.vy = -Math.abs(this.vy) * 0.3; this.kbx *= 0.8;
        G.fx('dust', this.x, this.y, { n: 8 }); G.sfx('land', this, { vol: 0.9, pitch: 0.8 });
        return;
      }
      this.grounded = true; this.plat = P; this.kbx = this.kby = 0; this.vy = 0; this.tumble = false;
      this.setState('knockdown'); this.landReset();
      G.fx('dust', this.x, this.y, { n: 7 }); G.sfx('land', this, { vol: 1, pitch: 0.75 });
      return;
    }
    this.grounded = true; this.plat = P; this.vy = 0; this.kby = 0;
    this.landReset();
    if (st === 'hitstun') { this.kbx *= 0.5; return; }
    if (st === 'attack' && this.move) {
      const m = this.move;
      if (m.landKeep) { if (m.onLand) m.onLand(this, G); return; }
      if (m.onLand) m.onLand(this, G);
      if (this.state !== 'attack' || this.move !== m) return;
      const lag = m.kind === 'air' ? (this.mf < (m.ac0 ?? 3) || this.mf > (m.ac1 ?? m.frames - 4) ? 2 : m.land || 6) : (m.land || 10);
      this.landLag = lag; this.setState('land');
      G.fx('dust', this.x, this.y, { n: 4 }); G.sfx('land', this, { vol: 0.6 });
      return;
    }
    if (st === 'helpless') { this.landLag = 11; this.setState('land'); G.fx('dust', this.x, this.y, { n: 6 }); G.sfx('land', this); return; }
    if (st === 'airdodge') { this.landLag = 3; this.setState('land'); G.sfx('land', this, { vol: 0.5 }); return; }
    if (st === 'air' || st === 'respawn') {
      this.landLag = 2; this.setState('land');
      G.fx('dust', this.x, this.y, { n: this.fastFall ? 6 : 3 }); G.sfx('land', this, { vol: this.fastFall ? 0.8 : 0.45 });
      return;
    }
    if (st === 'dizzy' || st === 'trapped' || st === 'grabbed' || st === 'captured') return;
    if (st === 'ledgeact' || st === 'ledge') return;
  }
  landReset() {
    this.jumpsLeft = this.S.airJumps; this.airdodgeUsed = false; this.usedUp = false; this.usedSide = false;
    this.fastFall = false; this.regrabs = 0; this.djumpF = 0;
  }
}
