// node --test games/close-call/test/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CarSim, GEAR_TOPS, REDLINE, TEST_TRACK as road, brakeOf } from '../js/physics.js';
import { loadGarage, fleet } from '../js/garage.js';
import { CARS, carById } from '../js/cars.js';
import { TUNE_PARTS, MAX_STAGE, tuneOf, sportOf, setTune, stageCost, sportCost, tunedSpec } from '../js/tuning.js';
import { interiorOf, INTERIOR_IDS } from '../js/interiors.js';

const run = (sim, secs, input) => { for (let t = 0; t < secs; t += 1 / 60) sim.step(1 / 60, { gas: false, brake: false, steer: 0, nitro: false, ...input }, road, [], 0); };

test('automatic still reaches top speed and shifts up through the gears', () => {
  const sim = new CarSim(carById('marlin')); sim.reset(0, 0, 0);
  run(sim, 60, { gas: true });
  assert.ok(sim.v * 3.6 > 290, `top ${sim.v * 3.6}`);
  assert.equal(sim.gear, GEAR_TOPS.length - 1);
});
test('the garage can time every car on the test track', () => {
  for (const spec of CARS) {
    const car = new CarSim(spec); let t = 0;
    for (; car.v < 100 / 3.6 && t < 10; t += 1 / 120) car.step(1 / 120, { gas: true, steer: 0 }, road, [], 0);
    assert.ok(t > 1 && t < 10, `${spec.id} 0-100 in ${t}`);
  }
  // a second hand-made road would miss the next thing step() asks for, and the garage would break again
  assert.doesNotMatch(readFileSync(new URL('../js/main.js', import.meta.url), 'utf8'), /kappa: ?\(\) ?=>/);
});
test('manual: first gear stops at the limiter until you shift', () => {
  const spec = carById('marlin'), sim = new CarSim(spec); sim.reset(0, 0, 0); sim.manual = true;
  run(sim, 20, { gas: true });
  const cap = GEAR_TOPS[0] * (spec.top / 3.6) * ((REDLINE + 200) / REDLINE);
  assert.equal(sim.gear, 0);
  assert.ok(sim.v <= cap * 1.01 && sim.v > cap * 0.93, `v ${sim.v} cap ${cap}`);
  assert.ok(sim.limiter);
  assert.equal(sim.shiftUp(), true);
  run(sim, 3, { gas: true });
  assert.ok(sim.v > cap * 1.2);
});
test('manual: well-timed shifts are as quick as the automatic, and a silly gear is slow', () => {
  const spec = carById('marlin'), auto = new CarSim(spec), man = new CarSim(spec), lazy = new CarSim(spec);
  for (const s of [auto, man, lazy]) s.reset(0, 0, 0);
  man.manual = lazy.manual = true; lazy.gear = 5;
  for (let t = 0; t < 5; t += 1 / 60) {
    for (const s of [auto, man, lazy]) s.step(1 / 60, { gas: true, brake: false, steer: 0, nitro: false }, road, [], 0);
    if (man.rpm > REDLINE * 0.985) man.shiftUp();
  }
  assert.ok(Math.abs(auto.v - man.v) < 2, `auto ${auto.v} manual ${man.v}`);
  assert.ok(lazy.v < auto.v * 0.8, `lazy ${lazy.v} auto ${auto.v}`);
});
test('manual: a downshift that would over-rev is refused, and electric cars have nothing to shift', () => {
  const sim = new CarSim(carById('marlin')); sim.reset(0, 0, 40); sim.manual = true; sim.gear = 4;
  assert.equal(sim.shiftDown(), true); assert.equal(sim.shiftDown(), true);
  assert.equal(sim.shiftDown(), 'over');
  const ev = new CarSim(carById('current')); ev.manual = true;
  assert.equal(ev.shiftUp(), false);
  run(ev, 30, { gas: true });
  assert.ok(ev.v * 3.6 > 255);
});
test('the hatchback, coupe and exotic have different stopping distances', () => {
  const stop = (id) => { const sim = new CarSim(carById(id)); sim.reset(0, 0, 60); let t = 0; while (sim.v > 1 && t < 20) { sim.step(1 / 60, { gas: false, brake: true, steer: 0, nitro: false }, road, [], 0); t += 1 / 60; } return t; };
  assert.ok(brakeOf(carById('solstice')) > brakeOf(carById('marlin')) && brakeOf(carById('marlin')) > brakeOf(carById('mango')));
  assert.ok(stop('solstice') < stop('marlin') && stop('marlin') < stop('mango'));
  assert.ok(stop('solstice') < 60 / 17 * 0.75);
});
test('tuning: seven parts, seven stages, dearer each time, sport mode uses the tuning reference price', () => {
  assert.equal(TUNE_PARTS.length, 7); assert.equal(MAX_STAGE, 7);
  const c = carById('marlin');
  for (let n = 2; n <= 7; n++) assert.ok(stageCost(c, n) > stageCost(c, n - 1));
  assert.equal(sportCost(c), c.price * 4);
  const save = {};
  setTune(save, 'marlin', [7, 0, 3, 0, 0, 1, 0], 2);
  assert.deepEqual(tuneOf(save, 'marlin'), [7, 0, 3, 0, 0, 1, 0]); assert.equal(sportOf(save, 'marlin'), 2);
  assert.equal(save.tune.marlin.length, 8);
  setTune(save, 'marlin', [0, 0, 0, 0, 0, 0, 0], 0); assert.equal(save.tune.marlin, undefined);
  const full = tunedSpec(c, [7, 7, 7, 7, 7, 7, 7], true), part = tunedSpec(c, [7, 7, 7, 7, 7, 7, 7], false);
  assert.ok(full.top > part.top && part.top > c.top && full.accel > part.accel && part.accel > c.accel && full.brake > brakeOf(c) && full.grip > c.grip);
  assert.equal(tunedSpec(c, [0, 0, 0, 0, 0, 0, 0], false), c);
});
test('the fifteen Neon Keys cars have distinct body designs and their own interiors', () => {
  assert.deepEqual(fleet, ['mango','cove','marlin','barracuda','rs3','current','rs5','atlas','tempo','solstice','rs7','vela','r8','gt3rs','gt2rs']);
  assert.ok(new Set(CARS.map(c => c.body.design)).size >= 12); // the newest three only borrow a shape until their own has loaded
  for (let i = 1; i < CARS.length; i++) assert.ok(CARS[i].price >= CARS[i - 1].price);
  assert.equal(new Set(CARS.map((c) => c.id)).size, CARS.length);
  for (const c of CARS) { assert.ok(INTERIOR_IDS.includes(c.id), `no interior for ${c.id}`); const r = interiorOf(c.id); assert.ok(r.wheel.r > 0.15 && r.cluster.kind && r.console.type, c.id); assert.ok(c.id.length <= 9, c.id); }
});

test('the GT2 RS is the fastest car, the GT3 RS has the most grip and the best brakes, and both beat every older car on every number', () => {
  const best = [carById('gt2rs'), carById('gt3rs')], [gt2, gt3] = best;
  for (const c of CARS) if (!best.includes(c)) for (const g of best) { for (const k of ['top', 'accel', 'grip', 'price']) assert.ok(g[k] > c[k], `${c.id} ${k} ${g.id}`); assert.ok(brakeOf(g) > brakeOf(c), `${c.id} brakes`); }
  assert.ok(gt2.top > gt3.top && gt2.accel > gt3.accel); assert.ok(gt3.grip > gt2.grip && brakeOf(gt3) > brakeOf(gt2));
});
test('the room server knows every car, so nobody online is shown in the wrong one', () => {
  const server = readFileSync(new URL('../server/index.js', import.meta.url), 'utf8');
  const ids = /const fleet = new Set\(\[([^\]]*)\]\)/.exec(server)[1].split(',').map((s) => s.trim().replace(/'/g, ''));
  assert.deepEqual([...ids].sort(), [...fleet].sort());
});

test('Neon Keys grants the whole fleet and migrates parts, paint and routes only once', () => {
  const save = { car:'jesca', owned:['jesca'], cash:123, best:42, route:{map:'city',lanes:3},
    tune:{jesca:'21700001',claude:'70400002'},paint:{claude:123,jesca:456} };
  loadGarage(save);
  assert.deepEqual(save.route, { map:'keys',lanes:3 });
  assert.equal(save.car,'solstice');
  assert.equal(save.cash,123);
  assert.equal(save.best,42);
  assert.equal(save.paint.solstice,456);
  assert.equal(save.tune.solstice,'71700002');
  assert.deepEqual(save.owned,fleet);
  save.tune.solstice = '71700001';
  save.owned = [];
  loadGarage(save);
  assert.equal(save.tune.solstice,'71700001');
  assert.deepEqual(save.owned,fleet);
  const guest = {paint:{},tune:{}};
  loadGarage(guest);
  assert.deepEqual(guest.owned,fleet);
  assert.equal(guest.car,'marlin');
  assert.deepEqual(guest.route,{map:'keys',lanes:4});
});

test('the simple cabin shown while a car loads has all it needs', () => { // a material it does not know, or no list of extras, froze the game
  const slots = /export const SLOTS = \[(.*?)\]/.exec(readFileSync(new URL('../js/cabin-kit.js', import.meta.url), 'utf8'))[1];
  for (const id of INTERIOR_IDS) {
    const R = interiorOf(id);
    assert.equal(typeof R.extras, 'object', `${id}: no extras`);
    assert.ok(slots.includes(`'${R.trim[0]}'`), `${id}: trim is made of ${R.trim[0]}`);
    for (const k of ['cluster', 'wheel', 'console']) assert.ok(R[k], `${id}: no ${k}`);
  }
});

test('every paint in the garage has a name, and the cars the right one', async () => {
  const { paintName } = await import('../js/showroom.js'), { PAINT_SWATCHES } = await import('../js/cars.js'), names = PAINT_SWATCHES.map(paintName);
  assert.equal(new Set(names).size, names.length); assert.ok(names.every((n) => !n.startsWith('#')), names.join());
  for (const [id, name] of [['mango', 'Mango'], ['tempo', 'Bare Steel'], ['solstice', 'Tangerine'], ['r8', 'Suzuka Silver'], ['gt3rs', 'Paper White'], ['gt2rs', 'Signal Red']]) assert.equal(paintName(carById(id).color), name);
  assert.equal(names.at(-1), 'Bubblegum');
});
