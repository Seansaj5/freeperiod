// The Tempo 88: nitro lifts it over the traffic for a while, and it comes down by itself where there is room.
import test from 'node:test';
import assert from 'node:assert/strict';
import { City } from '../js/city.js';
import { MAPS } from '../js/maps.js';
import { CarSim, TEST_TRACK } from '../js/physics.js';
import { CARS, carById } from '../js/cars.js';
import { CRUISE, HIGH, Flight, overhead, roofOf, timeDown, timeUp } from '../js/flight.js';
import { Scorer } from '../js/score.js';
import { tunedSpec } from '../js/tuning.js';
import { Net } from '../js/net.js';
import { readFileSync } from 'node:fs';

const city = new City(929, MAPS.keys), HZ = 60, dt = 1 / HZ, tempo = carById('tempo');
const flat = { ...TEST_TRACK, loop: true, len: 1e6, station: (s) => s, near: (s) => s, exitAhead: () => null, junctions: [], lanes: 4, L: 6.6, edgeAt: () => 8, wallAt: () => 9 };
const start = (spec = tempo, road = flat, v = 50, s = 1000, d = 0) => { const sim = new CarSim(spec); sim.reset(s, d, v, road); sim.nitro = 1; return sim; };
/** Runs for t seconds. input(sim, time) and traffic are optional. */
function run(sim, t, input = {}, cars = [], each = () => {}) {
  const events = [];
  for (let i = 0; i < t * HZ; i++) {
    for (const c of cars) c.s += c.v * dt;
    events.push(...sim.step(dt, { steer: 0, ...(typeof input === 'function' ? input(sim, i * dt) : input) }, null, cars, cars.length)); each(sim, i * dt);
  }
  return events;
}
const car = (s, d, v, hl = 2.35, hw = 0.9) => ({ id: s, s, d, v, hl, hw, yaw: 0 });

test('only the Tempo flies, and no other car leaves the road on nitro', () => {
  assert.deepEqual(CARS.filter((c) => c.fly).map((c) => c.id), ['tempo']);
  const sim = start(carById('r8')); run(sim, 3, { gas: true, nitro: true }, [], (s) => assert.equal(s.alt, 0));
  assert.equal(tunedSpec(tempo, [0, 0, 0, 0, 0, 0, 0, 0], false).fly, true, 'tuning keeps it');
});

test('nitro lifts it to cruising height within two seconds, and a full bottle lasts about five', () => {
  const sim = start(); let top = 0, up = 0, dry = 0;
  run(sim, 6, { gas: true, nitro: true }, [], (s, t) => { top = Math.max(top, s.alt); if (!up && s.alt > CRUISE - 1) up = t; if (!dry && !s.boosting) dry = t; });
  assert.ok(up > 0.8 && up < 2.1, `up after ${up}`); assert.ok(top < CRUISE + 0.5, `${top}`); assert.ok(dry > 4.5 && dry < 5.5, `empty after ${dry}`);
});

test('letting go brings it down softly by itself: wheels out before they touch, never below the road', () => {
  const sim = start(); run(sim, 2.5, { gas: true, nitro: true }); assert.ok(sim.fold > 0.95, 'wheels flat in the air');
  let down = 0, hit = 0; const events = run(sim, 5, { gas: true }, [], (s, t) => { assert.ok(s.alt >= 0); if (!down && s.alt === 0) { down = t; assert.ok(s.fold < 0.35, `wheels ${s.fold}`); } if (s.alt > 0) hit = s.climb; });
  assert.ok(down > 1.2 && down < 3.6, `down after ${down}`); assert.ok(hit > -3, `touches at ${hit} m/s`); assert.equal(sim.alt, 0); assert.ok(sim.fold < 0.02);
  assert.deepEqual(events.filter((e) => e.type === 'land').length, 1);
});

test('it takes the time it says it does, up and down', () => {
  for (const from of [12, 8, 4, 2]) { const f = new Flight(); f.alt = from; let t = 0; while (f.alt > 0 && t < 9) { f.step(dt, { want: false, v: 0, s: 0, d: 0, hl: 2, hw: 1, road: flat, traffic: [], n: 0 }); t += dt; } assert.ok(Math.abs(t - timeDown(from)) < 0.4, `down from ${from}: ${t} ${timeDown(from)}`); }
  for (const to of [6, 10]) { const f = new Flight(); let t = 0; while (f.alt < to && t < 9) { f.step(dt, { want: true, v: 0, s: 0, d: 0, hl: 2, hw: 1, road: flat, traffic: [], n: 0 }); t += dt; } assert.ok(Math.abs(t - timeUp(0, to)) < 0.4, `up to ${to}: ${t} ${timeUp(0, to)}`); }
});

test('it flies over cars and lorries without touching them, and that is not a near miss', () => {
  const sim = start(), cars = [car(1050, 0, 20), car(1085, 0.5, 20, 8.3, 1.28), car(1115, 0, 22)], score = new Scorer(), ev = [];
  const events = run(sim, 4.5, { gas: true, nitro: true }, cars, (s) => score.update(dt, s, cars, cars.length, ev, flat));
  assert.ok(sim.s > cars[2].s + 30, 'past all of them'); assert.deepEqual(events.filter((e) => e.type === 'crash'), []); assert.deepEqual(ev.filter((e) => e.type === 'near'), []); assert.equal(sim.ghost, 0);
});

test('a car right in front is still a crash: it cannot jump', () => {
  const sim = start(), cars = [car(1008, 0, 20)]; assert.equal(run(sim, 1, { gas: true, nitro: true }, cars).filter((e) => e.type === 'crash').length, 1);
});

test('it does not come down on a car: it waits above, then lands behind or in front of it', () => {
  for (const hl of [2.35, 8.3]) for (const gap of [-20, 0, 20, 60, 90, 120]) {
    const sim = start(); run(sim, 2.5, { gas: true, nitro: true }); const v = sim.v, cars = [car(sim.s + gap, 0.3, v - 12, hl, 1.1)];
    let t = 0, since = 0; const events = []; // up to a second after it has landed: what comes then is up to the driver
    while (since < 1 && t < 9) { cars[0].s += cars[0].v * dt; events.push(...sim.step(dt, { gas: sim.v < v, steer: 0 }, null, cars, 1)); t += dt; if (sim.alt === 0) since += dt; }
    assert.deepEqual(events.filter((e) => e.type === 'crash'), [], `hl ${hl} gap ${gap}`); assert.equal(sim.alt, 0, `hl ${hl} gap ${gap}: down`);
  }
});

test('with a car always underneath it still comes down after a while, and that is safe', () => {
  const sim = start(); run(sim, 2.5, { gas: true, nitro: true }); const cars = [car(sim.s, 0, 0)]; let t = 0, ev = [];
  while (sim.alt > 0 && t < 9) { cars[0].s = sim.s; cars[0].v = sim.v; ev.push(...sim.step(dt, { gas: true, steer: 0 }, null, cars, 1)); t += dt; }
  assert.ok(t < 7, `${t}`); assert.equal(sim.alt, 0); assert.ok(sim.ghost > 0); assert.deepEqual(ev.filter((e) => e.type === 'crash'), []);
});

test('signs and bridges: it waits on the road until it is past, or stays above until it is past', () => {
  const road = (at) => ({ ...flat, signs: [{ s: at, put: 'gantry' }] }), clash = (s, at) => Math.abs(s.s - at) < s.hl + 1 && s.alt > 3.9 && s.alt < 10.9;
  for (const v of [25, 50, 80]) for (let off = 0; off < 520; off += 13) {
    const sim = start(tempo, road(1000 + off), v); let bad = '';
    run(sim, 9, (s, t) => ({ gas: true, nitro: t < 2.4 }), [], (s, t) => { if (clash(s, 1000 + off)) bad ||= `v ${v} sign ${off} m on: ${s.alt.toFixed(1)} m high after ${t.toFixed(1)} s`; });
    assert.equal(bad, ''); assert.equal(sim.alt, 0, 'and it is down again');
  }
});

test('the map says where a road passes over another: eight places, and it flies over those as well', () => {
  const places = []; for (const r of city.roads) { const all = overhead(r, 0, r.len - 1); for (const o of all) if (o.high > 12 && !places.some((p) => p.r === r && Math.abs(p.o.a - o.a) < 200)) places.push({ r, o }); }
  assert.equal(places.length, 8, places.map((p) => `${p.r.id}@${p.o.a}`).join(' '));
  for (const { r, o } of places) for (const back of [40, 160, 300]) {
    if (!r.loop && o.a - back < 60) continue;
    const sim = start(tempo, r, 50, o.a - back, r.laneCenter(1)); let bad = '';
    run(sim, 8, (s, t) => ({ gas: true, nitro: t < 3 }), [], (s) => { if (s.road === r && s.s + s.hl > o.a + 4 && s.s - s.hl < o.b - 4 && s.alt > 4.2 && s.alt < HIGH - 1) bad ||= `${r.id} at ${Math.round(s.s)}: ${s.alt.toFixed(1)}`; });
    assert.equal(bad, '');
  }
});

test('in the air the walls hold it without a scrape, and a new start puts it on the road', () => {
  const sim = start(); run(sim, 2, { gas: true, nitro: true }); const v = sim.v; const events = run(sim, 1.5, { gas: true, nitro: true, steer: 1 }, [], (s) => assert.equal(s.scrape, 0));
  assert.deepEqual(events.filter((e) => e.type === 'wall'), []); assert.ok(sim.v >= v * 0.98); assert.ok(sim.d <= 9);
  sim.reset(500, 0, 30, flat); assert.equal(sim.alt, 0); assert.equal(sim.fold, 0); assert.equal(sim.climb, 0);
});

test('how high a vehicle is: lorries and buses, vans, cars', () => { assert.ok(roofOf({ hl: 8.3 }) >= 4 && roofOf({ hl: 2.6 }) > 2 && roofOf({ hl: 2.35 }) < 2); });

test('online: others see how high it flies, and a room with older games in it still works', () => {
  const road = city.roads[0], sim = start(tempo, road, 50, 1000, road.laneCenter(1)), sent = [], me = new Net('x'), you = new Net('x'); for (const n of [me, you]) n.city = city;
  me.send = (m) => sent.push(m); const score = { run: 0, pending: 0, mult: 1 };
  me.sentAt = -1e9; me.sendState(sim, score); assert.ok(!('a' in sent[0]), 'nothing extra on the road'); sim.flight.alt = 9.25; me.sentAt = -1e9; me.sendState(sim, score); assert.equal(sent[1].a, 9.25);
  // the server's own line, run here
  const line = /me\.st = (\[.*\]);/.exec(readFileSync(new URL('../server/index.js', import.meta.url), 'utf8'))[1], num = (x, lo, hi) => (Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : 0), row = (m, at) => { const r = new Function('me', 'm', 'num', `return ${line}`)({ id: 7 }, m, num); r[1] = at; return r; };
  you.addPlayer({ id: 7, name: 'A', car: 'tempo', color: 1 }); const p = you.players.get(7);
  you.handle({ t: 'snap', p: [row(sent[0], 1000)] }); you.handle({ t: 'snap', p: [row(sent[1], 1100)] });
  assert.ok(Math.abs(you.sample(p, 1050, {}).alt - 4.625) < 0.01); assert.equal(you.sample(p, 1300, {}).alt, 9.25);
  you.handle({ t: 'snap', p: [row(sent[1], 1200).slice(0, 10)] }); assert.equal(you.sample(p, 1200, {}).alt, 0, 'a server that does not know height yet');
  assert.equal(row({ ...sent[1], a: 999 }, 0).at(-1), 30, 'nobody flies to the moon');
});
