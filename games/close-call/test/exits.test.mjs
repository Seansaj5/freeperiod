import test from 'node:test';
import assert from 'node:assert/strict';
import { City, LANE_W, AUX } from '../js/city.js';
import { CarSim } from '../js/physics.js';
import { CARS } from '../js/cars.js';
import { MAPS } from '../js/maps.js';
import { Net } from '../js/net.js';

const city = new City(929, MAPS.keys), exits = city.roads.filter((r) => r.loop).flatMap((r) => r.junctions.filter((j) => j.kind === 'exit'));
/** Drive from (road, s, d) at v until stop(sim). Checks that the car never jumps in the world. */
function drive(spec, road, s, d, v, steer, hz, stop) {
  const sim = new CarSim(spec), events = [], p = {};
  sim.reset(s, d, v, road);
  let at = road.toWorld(s, d, {}), x = at.x, z = at.z, h = at.h;
  for (let i = 0; i < 40 * hz && !stop(sim); i++) {
    for (const e of sim.step(1 / hz, { gas: sim.v < v, steer: typeof steer === 'function' ? steer(sim) : steer }, null, [], 0)) events.push(e);
    sim.road.toWorld(sim.s, sim.d, p);
    const turn = Math.abs(Math.sin(p.h + sim.yaw - h));
    assert.ok(Math.abs(Math.hypot(p.x - x, p.z - z) - sim.v / hz) < 0.12 + sim.v / hz * 0.06, `${sim.road.id}@${Math.round(sim.s)} jumped`);
    assert.ok(turn < 0.15, `${sim.road.id}@${Math.round(sim.s)} spun ${turn}`);
    x = p.x; z = p.z; h = p.h + sim.yaw;
  }
  return { sim, events, roads: events.filter((e) => e.type === 'road').map((e) => e.to.id), walls: events.filter((e) => e.type === 'wall').length };
}
const line = (r) => r.lanes * LANE_W - r.L; // left edge of the exit lane

test('drive into an exit lane with no other input and it takes you, in every car, at any speed and frame rate', () => {
  assert.equal(exits.length, 14);
  for (const [i, spec] of CARS.entries()) for (const { main, ramp, at } of exits) for (const [hz, v] of [[20, 24], [60, 55], [120, Math.min(105, spec.top / 3.6)]]) {
    if (i % 3 !== hz % 7 % 3 && hz !== 60) continue; // every car at 60 Hz, a third of them at the other two
    const { roads, walls } = drive(spec, main, at - AUX.exit + AUX.open + 6, line(main) + LANE_W / 2, v, 0, hz, (c) => c.road === ramp && c.s > 110);
    assert.deepEqual(roads, [ramp.id], `${spec.id} ${main.id} to ${ramp.id} at ${v}`);
    assert.equal(walls, 0);
  }
});

test('close is enough: a car touching the exit lane is drawn in, one in its own lane is left alone', () => {
  for (const { main, ramp, at } of exits) for (const v of [30, 60, 90]) {
    const past = (c) => c.road === ramp ? c.s > 60 : main.near(main.station(c.s) - at) > 60;
    assert.deepEqual(drive(CARS[0], main, at - 190, line(main) - 1.0, v, 0, 60, past).roads, [ramp.id], `${ramp.id} ${v}`);
    assert.deepEqual(drive(CARS[0], main, at - 190, line(main) - LANE_W / 2, v, 0, 60, past).roads, [], `${ramp.id} ${v} stays`);
  }
});

test('steering left out of the exit lane always wins', () => {
  for (const { main, at } of exits) assert.deepEqual(drive(CARS[0], main, at - 190, line(main) + LANE_W / 2, 45, (c) => (c.d > line(main) - LANE_W / 2 ? -0.45 : 0), 60, (c) => main.near(main.station(c.s) - at) > 60 || c.road !== main).roads, []);
});

test('every link brings you onto the next loop, on the ground, without a wall in the way', () => {
  for (const { main, ramp, at } of exits) {
    // a driver who keeps to the lane
    const keep = (c) => Math.max(-1, Math.min(1, (c.road === ramp ? c.d : 0) * -0.35 + c.yaw * 2.2));
    const { roads, walls, sim } = drive(CARS[0], main, at - 100, line(main) + LANE_W / 2, 42, (c) => (c.road === main ? 0 : keep(c)), 60, (c) => c.road === ramp.into && c.road.near(c.road.station(c.s) - ramp.intoAt) > 120);
    if (ramp.len < 40 * 40) { assert.deepEqual(roads, [ramp.id, ramp.into.id], ramp.id); assert.ok(sim.road === ramp.into); }
    assert.equal(walls, 0, ramp.id);
  }
  for (const { ramp } of exits) { // the arrival itself, for the long links too
    const { roads, walls } = drive(CARS[0], ramp, ramp.len - 260, 0, 45, (c) => (c.road === ramp ? Math.max(-1, Math.min(1, c.d * -0.35 + c.yaw * 2.2)) : 0), 60, (c) => c.road !== ramp && c.road.near(c.road.station(c.s) - ramp.intoAt) > 60);
    assert.deepEqual(roads, [ramp.into.id], ramp.id); assert.equal(walls, 0);
  }
});

test('distance keeps counting across a change of road', () => {
  const { main, ramp, at } = exits[0], sim = new CarSim(CARS[0]);
  sim.reset(at - 60 + 5 * main.len, line(main) + LANE_W / 2, 50, main); // on the sixth lap
  let start = sim.s, travelled = 0;
  for (let i = 0; i < 150; i++) { travelled += sim.v / 60; for (const e of sim.step(1 / 60, { gas: true, steer: 0 }, null, [], 0)) if (e.type === 'road') start += e.skip; }
  assert.equal(sim.road, ramp);
  assert.ok(Math.abs(sim.s - start - travelled) < 1.5);
});

test('online: the relay carries every road, and other drivers glide through exits', () => {
  const net = new Net(''), peer = new Net('');
  net.city = peer.city = city;
  peer.addPlayer({ id: 'driver' });
  const other = peer.players.get('driver'), out = {};
  let ts = 1000;
  net.send = (m) => { assert.ok(m.d <= 20 && m.d >= -20 && m.s >= 0 && m.s < 1e8); peer.handle({ t: 'snap', p: [['driver', ts, m.s, m.d, m.y, m.v, m.b, m.sc, m.pd, m.m]] }); };
  const say = (road, s, d, v = 40) => { net.sentAt = -1000; ts += 100; net.sendState({ road, s, d, yaw: 0, v }, { run: 0, pending: 0, mult: 1 }); };
  for (const r of city.roads) for (const s of [4, r.len / 2, r.len - 4]) {
    other.snaps.length = 0; say(r, r.loop ? s + 2 * r.len : s, 1.5);
    const got = peer.sample(other, ts, out), want = r.toWorld(s, 1.5, {});
    assert.equal(got.road, r); assert.ok(Math.hypot(got.x - want.x, got.z - want.z) < 0.02, r.id);
  }
  const { main, ramp, at } = exits[2];
  other.snaps.length = 0;
  say(main, at - 2, line(main) + LANE_W / 2); say(ramp, 2, 0);
  peer.sample(other, ts - 50, out);
  const mid = ramp.toWorld(0, 0, {});
  assert.ok(Math.hypot(out.x - mid.x, out.z - mid.z) < 0.2);
  say(city.byId.keys, 100, 0); // started again across the map
  assert.equal(other.snaps.length, 1);
  peer.handle({ t: 'snap', p: [['driver', ts + 100, 9e7, 0, 0, 30, 0, 0, 0, 1]] }); // nonsense is ignored
  assert.equal(other.snaps.length, 1);
});
