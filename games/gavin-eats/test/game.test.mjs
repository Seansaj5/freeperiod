// Gavin EATS: the shared rules, checked without a browser. Run: node --test games/gavin-eats/test/
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../shared/game.js';
import { getMap, ROOMS, BOUNDS } from '../shared/map.js';
import { navGrid, findPath, hideSpots } from '../shared/nav.js';
import { GAVIN, SCISSORS, SCORE, FOODS, ROUND, seekTime } from '../shared/rules.js';

const M = getMap();

/** Two people and no bots: one is Gavin, one is food. Starts the hunt. */
function duel() {
  const g = new Game({ seed: 5, bots: 2 });
  g.addPlayer({ id: 1, name: 'Ann' }); g.addPlayer({ id: 2, name: 'Ben' });
  g.startRound();
  const gav = g.players.get(g.gavin), food = [...g.players.values()].find((p) => p.role === 'food');
  g.startSeek(); g.drain();
  return { g, gav, food };
}
const put = (p, x, z, ry = 0) => { p.x = x; p.z = z; p.y = 0; p.ry = ry; };
const evs = (g, kind) => g.drain().filter((e) => e.e === kind);
/** Throws from the food at Gavin's belly and runs the game until the scissors land. */
function throwAtGavin(g, food, gav) {
  const tx = gav.x - food.x, tz = gav.z - food.z, flat = Math.hypot(tx, tz), oy = food.y + FOODS[food.kind].h + 0.25, ty = gav.y + 1.2 - oy;
  const tt = flat / SCISSORS.SPEED, drop = 0.5 * SCISSORS.GRAV * tt * tt - 1.2 * tt;
  const ok = g.throwScissors(food, Math.atan2(tx, tz), Math.atan2(ty + drop, flat));
  for (let i = 0; i < 60 && g.scissors.size; i++) g.stepScissors(1 / 30);
  return ok;
}

test('the restaurant builds the same every time, with lots of food to hide among', () => {
  assert.equal(getMap(), M);
  assert.ok(M.props.length > 150, 'decor food ' + M.props.length);
  for (const p of M.props) assert.ok(p.k >= 0 && p.k < FOODS.length);
  assert.ok(M.lights.length >= 6 && M.signs.length >= 6);
  const kinds = new Set(M.props.map((p) => p.k));
  assert.equal(kinds.size, FOODS.length, 'every food appears as decor');
});

test('Gavin can walk from the office to every room, and food fits places he does not', () => {
  const gg = navGrid(M, GAVIN.R, GAVIN.H), fg = navGrid(M, 0.45, 0.9);
  for (const r of ROOMS) {
    if (r.id === 'office') continue;
    const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
    assert.ok(findPath(gg, M.gavin.x, M.gavin.z, cx, cz), 'Gavin to ' + r.name);
    assert.ok(findPath(fg, -1, 2, cx, cz), 'food to ' + r.name);
  }
  let foodOnly = 0; for (let i = 0; i < fg.ok.length; i++) if (fg.ok[i] && !gg.ok[i]) foodOnly++;
  assert.ok(foodOnly > 300, 'under tables, the tunnel, tight gaps: ' + foodOnly);
  assert.ok(hideSpots(M, fg).length > 80);
  // every place a bot hides is in Gavin's reach from somewhere he can walk to
  const seen = new Uint8Array(gg.ok.length), W = gg.W, q = [];
  const start = (c) => { if (gg.ok[c] && !seen[c]) { seen[c] = 1; q.push(c); } };
  start(Math.floor((M.gavin.z - BOUNDS.z0) / 0.5) * W + Math.floor((M.gavin.x - BOUNDS.x0) / 0.5));
  while (q.length) { const c = q.pop(), i = c % W, j = (c - i) / W; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ni = i + di, nj = j + dj; if (ni >= 0 && nj >= 0 && ni < W && nj < gg.H) start(nj * W + ni); } }
  const reach = [];
  for (let c = 0; c < seen.length; c++) if (seen[c]) reach.push([BOUNDS.x0 + ((c % W) + 0.5) * 0.5, BOUNDS.z0 + (Math.floor(c / W) + 0.5) * 0.5]);
  for (const s of hideSpots(M, fg)) assert.ok(reach.some(([x, z]) => Math.hypot(x - s.x, z - s.z) < GAVIN.BITE_RANGE + 0.15), `hide spot ${s.x},${s.z} (${s.room}) is out of Gavin's reach`);
});

test('biting a person eats them, scores, and ends the round when nobody is left', () => {
  const { g, gav, food } = duel();
  put(food, 0, 6); put(gav, 0, 4.4, 0);
  assert.equal(g.bite(gav, 'p' + food.id), true);
  assert.equal(food.alive, false);
  assert.equal(gav.eats, 1);
  assert.equal(gav.score, SCORE.EAT + SCORE.GAVIN_WIN);
  assert.equal(g.phase, 'end');
  assert.equal(g.win, 'gavin');
});

test('biting plain food gives a bellyache and a slowdown; a full bellyache is a food coma', () => {
  const { g, gav, food } = duel();
  put(food, 20, 12);
  const i = M.props.findIndex((p) => p.y === 0 && Math.abs(p.x) < 20 && p.z > 3 && p.z < 16);
  const p = M.props[i];
  put(gav, p.x, p.z - 1.6, 0);
  assert.equal(g.bite(gav, 'd' + i), true);
  assert.equal(gav.ache, GAVIN.WRONG_ACHE);
  assert.ok(gav.slowT > 0);
  assert.equal(food.alive, true);
  // a bite on cooldown does nothing
  assert.equal(g.bite(gav, 'd' + i), false);
  for (let k = 0; k < 3; k++) { gav.biteCd = 0; g.bite(gav, 'd' + i); }
  assert.ok(evs(g, 'coma').length === 1, 'coma after 4 wrong bites');
  assert.equal(gav.ache, 0);
  assert.ok(gav.stunT > 0);
  gav.biteCd = 0;
  assert.equal(g.bite(gav, 'd' + i), false, 'no biting in a food coma');
});

test('Gavin cannot bite what is behind him or out of reach', () => {
  const { g, gav, food } = duel();
  put(food, 0, 6); put(gav, 0, 4.4, Math.PI);                 // facing away
  g.bite(gav, 'p' + food.id);
  assert.equal(food.alive, true);
  gav.biteCd = 0; put(gav, 0, 0, 0);                         // 6 m away
  g.bite(gav, 'p' + food.id);
  assert.equal(food.alive, true);
});

test('scissors cut his hair and stun him, then bounce off for a while', () => {
  const { g, gav, food } = duel();
  put(food, 3, 12); put(gav, 3, 6, 0);
  assert.equal(throwAtGavin(g, food, gav), true);
  assert.equal(gav.hair, 1);
  assert.ok(Math.abs(gav.stunT - SCISSORS.STUN) < 0.1);
  assert.equal(gav.immuneT, SCISSORS.IMMUNE);
  assert.equal(food.snips, 1);
  assert.equal(food.score, SCORE.SNIP);
  assert.ok(evs(g, 'snip').length === 1);
  // stunned: no bites, and his own moves are ignored
  put(food, 3, 7.6); gav.biteCd = 0;
  assert.equal(g.bite(gav, 'p' + food.id), false);
  put(food, 3, 12);
  // a second pair right away: immune
  food.throwCd = 0;
  throwAtGavin(g, food, gav);
  assert.equal(gav.hair, 1, 'no second cut while immune');
  assert.ok(g.drain().some((e) => e.e === 'sx' && e.hit === 'clink'));
  // immunity runs out after the stun plus 6 s
  for (let t = 0; t < SCISSORS.STUN + SCISSORS.IMMUNE + 0.2; t += 1 / 30) g.update(1 / 30);
  put(food, 3, 12); put(gav, 3, 6, 0);
  assert.equal(gav.immuneT, 0);
  assert.equal(food.ammo, SCISSORS.AMMO - 2, 'two pairs thrown, none back yet');
  food.throwCd = 0;
  throwAtGavin(g, food, gav);
  assert.equal(gav.hair, 2);
});

test('scissors need ammo and the hunt; ammo comes back over time', () => {
  const { g, gav, food } = duel();
  put(food, 3, 12); put(gav, -20, -10, 0);
  for (let k = 0; k < SCISSORS.AMMO; k++) { food.throwCd = 0; assert.equal(g.throwScissors(food, 0, 0), true); }
  food.throwCd = 0;
  assert.equal(g.throwScissors(food, 0, 0), false, 'out of scissors');
  for (let t = 0; t < SCISSORS.REGEN + 0.1; t += 1 / 30) g.update(1 / 30);
  assert.equal(food.ammo, 1);
  // throwing marks you for Gavin
  food.throwCd = 0; g.throwScissors(food, 0, 0);
  assert.ok(g.flags(food) & 256);
  // no throwing while hiding
  const h = new Game({ seed: 2, bots: 2 }); h.addPlayer({ id: 1, name: 'A' }); h.addPlayer({ id: 2, name: 'B' }); h.startRound();
  const f = [...h.players.values()].find((p) => p.role === 'food');
  assert.equal(h.throwScissors(f, 0, 0), false);
});

test('the food wins when the clock runs out, and survivors score', () => {
  const { g, food } = duel();
  put(food, 15, 14);
  const t = seekTime(1);
  for (let s = 0; s < t + 1; s += 0.1) g.update(0.1);
  assert.equal(g.phase, 'end');
  assert.equal(g.win, 'food');
  assert.ok(food.score >= SCORE.SURVIVE);
});

test('the round ends if Gavin leaves; joining during the hunt waits for the next round', () => {
  const { g, gav } = duel();
  const late = g.addPlayer({ id: 3, name: 'Late' });
  assert.equal(late.role, 'spec');
  g.removePlayer(gav.id);
  assert.equal(g.phase, 'end');
  assert.equal(g.win, 'left');
});

test('everyone takes a turn as Gavin, people before bots', () => {
  const g = new Game({ seed: 9, bots: 4 });
  for (const id of [1, 2, 3]) g.addPlayer({ id, name: 'P' + id });
  g.fillBots(true);
  assert.equal(g.bots(), 1);
  const order = [];
  for (let r = 0; r < 4; r++) { g.startRound(); order.push(g.gavin); g.endRound('food'); }
  assert.deepEqual(order.slice(0, 3).sort(), [1, 2, 3]);
  assert.ok(order[3] >= 10000, 'then the bot');
  // solo "take turns" starts you as food
  const s = new Game({ seed: 3, bots: 5, solo: true, pref: 'turns' });
  s.addPlayer({ id: 1, name: 'Me' }); s.fillBots(true); s.startRound();
  assert.notEqual(s.gavin, 1);
  s.endRound('food'); s.startRound();
  assert.equal(s.gavin, 1, 'then you');
  const always = new Game({ seed: 3, bots: 5, solo: true, pref: 'gavin' });
  always.addPlayer({ id: 1, name: 'Me' }); always.fillBots(true);
  for (let r = 0; r < 3; r++) { always.startRound(); assert.equal(always.gavin, 1); always.endRound('food'); }
});

test('moves are checked: no teleports, Gavin waits in the office while the food hides', () => {
  const g = new Game({ seed: 4, bots: 2 });
  g.addPlayer({ id: 1, name: 'A' }); g.addPlayer({ id: 2, name: 'B' });
  g.startRound(); g.drain();
  const gav = g.players.get(g.gavin), food = [...g.players.values()].find((p) => p.role === 'food');
  g.update(0.1);
  g.state(gav.id, { x: -10, y: 0, z: -12, ry: 0, p: 0 });
  assert.equal(gav.x, M.gavin.x, 'pinned in the office');
  const fx = food.x;
  g.update(0.1);
  g.state(food.id, { x: fx + 0.4, y: 0, z: food.z, ry: 0, p: 0 });
  assert.equal(food.x, fx + 0.4, 'a normal step is fine');
  g.update(0.1);
  g.state(food.id, { x: fx + 30, y: 0, z: food.z, ry: 0, p: 0 });
  assert.equal(food.x, fx + 0.4, 'a 30 m jump is refused');
  assert.ok(g.drain().some((e) => e.e === 'tp' && e.id === food.id && e.fix));
  // dressing up: only as food within reach
  const near = M.props.findIndex((p) => Math.hypot(p.x - food.x, p.z - food.z) < 4 && p.k !== food.kind);
  const far = M.props.findIndex((p) => Math.hypot(p.x - food.x, p.z - food.z) > 12);
  assert.equal(g.disguise(food, far), false);
  if (near >= 0) { assert.equal(g.disguise(food, near), true); assert.equal(food.kind, M.props[near].k); }
});

test('a room of bots plays whole rounds that end sensibly', () => {
  let food = 0, gavin = 0, eats = 0, snips = 0, wrong = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const g = new Game({ seed, bots: 6 });
    g.fillBots(true);
    assert.equal(g.players.size, 6);
    let ends = 0;
    while (ends < 1 && g.now < ROUND.HIDE + ROUND.SEEK_MAX + 10) {
      g.update(1 / 30);
      for (const e of g.drain()) {
        if (e.e === 'end') { ends++; if (e.win === 'food') food++; else if (e.win === 'gavin') gavin++; }
        if (e.e === 'eaten') eats++;
        if (e.e === 'snip') snips++;
        if (e.e === 'bite' && e.r === 0) wrong++;
      }
      if (g.phase === 'seek' && Math.abs(g.phaseT - 60) < 0.02) {
        for (const p of g.players.values()) {
          assert.ok(Number.isFinite(p.x) && Number.isFinite(p.z) && p.x > BOUNDS.x0 - 1 && p.x < BOUNDS.x1 + 1 && p.z > BOUNDS.z0 - 1 && p.z < BOUNDS.z1 + 1, p.name + ' stays on the map');
        }
      }
    }
    assert.equal(ends, 1, 'round ' + seed + ' ended');
  }
  assert.equal(food + gavin, 6);
  assert.ok(eats > 3, 'bot Gavin eats people: ' + eats);
  assert.ok(wrong > 3, 'and bites plain food too: ' + wrong);
  assert.ok(food > 0 && gavin > 0, `both sides can win (food ${food}, gavin ${gavin})`);
  console.log(`  bot rounds: food won ${food}, Gavin won ${gavin}, ${eats} eaten, ${wrong} wrong bites, ${snips} snips`);
});
