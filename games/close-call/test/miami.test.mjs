import test from 'node:test';
import assert from 'node:assert/strict';
import { Road, LANE_W, SHOULDER } from '../js/road.js';
import { BRIDGES, CIRCUIT, DISTRICTS, TAPERS, clearForGantry, feeder, startName } from '../js/miami.js';
import { MAPS, LANE_MODES, DAY_CYCLE_SECONDS, solarAngle, sunlight } from '../js/maps.js';
import { trafficNear } from '../js/traffic.js';
import { CarSim } from '../js/physics.js';
import { CARS } from '../js/cars.js';

const make = (lanes = 2) => new Road(1729, MAPS.keys, lanes);

test('all three room starts cover the same repeating Miami route', () => {
  for (const entry of LANE_MODES) {
    const road = make(entry);
    for (let spawn = 216; spawn <= 300; spawn += 4) {
      assert.equal(road.lanesAt(spawn), entry);
      assert.equal(road.districtAt(spawn).name, startName(entry));
    }
    const areas = new Set(), lanes = new Set();
    for (let s = 0; s < CIRCUIT; s += 4) {
      areas.add(road.districtAt(s));
      lanes.add(road.lanesAt(s));
      assert.equal(road.wallAt(s), road.wallAt(s + CIRCUIT));
      assert.equal(road.elev(s), road.elev(s + CIRCUIT));
      assert.ok(Math.abs(road.wallAt(s) - road.wallAt(s + 4)) < 0.052);
    }
    assert.deepEqual(areas,new Set(DISTRICTS));
    assert.deepEqual(lanes,new Set([1,2,3,4]));
    assert.ok(Math.abs(road.center(CIRCUIT).h) < 1e-9);
    const spans = road.featuresIn(0,CIRCUIT);
    assert.equal(spans.length,BRIDGES.length);
    for (const f of spans) {
      for (let s = f.a - 60; s <= f.b + 60; s++)
        assert.equal(road.wallAt(s),road.wallAt(f.a));
    }
  }
});

test('every taper preserves full-width through lanes and stays clear of road works', () => {
  const road = make();
  for (const {a,b,from,to} of TAPERS) {
    assert.equal(road.lanesAt(a),from);
    assert.equal(road.lanesAt(b),to);
    assert.equal(road.countAt((a+b)/2),(from+to)/2);
    assert.deepEqual(road.worksIn(a,b),[]);
    for (let s=a; s<=b; s++) for (let lane=0; lane<road.lanesAt(s); lane++) {
      const d = road.laneCenter(lane,s);
      assert.ok(Math.abs(d)+LANE_W/2+SHOULDER <= road.wallAt(s)+1e-9);
    }
  }
});

test('traffic has the same slot paths in different client windows, including feeder roads', () => {
  const a = make(), b = make(), cars = [], narrow = [];
  let portals = 0;
  for (let i=0; i<80; i++) {
    const t = i*0.73;
    const n = trafficNear(a,2.4,t,0,CIRCUIT,cars);
    const m = trafficNear(b,2.4,t,3250,4700,narrow);
    assert.deepEqual(narrow.slice(0,m),cars.slice(0,n).filter(o=>o.s>=3250 && o.s<=4700));
    for (let j=0; j<n; j++) {
      const car = cars[j];
      assert.ok(car.lane<a.lanesAt(car.s));
      assert.ok(Math.abs(car.yaw)<0.5);
      if (Math.abs(car.d)+car.hw > a.wallAt(car.s)) {
        assert.ok(feeder(a.station(car.s)));
        assert.equal(car.lane,a.lanesAt(car.s)-1);
        portals++;
      }
    }
  }
  assert.ok(portals>0);
});

test('all five cars fit past traffic on the one-lane crossing and follow narrowing barriers', () => {
  const road = make(), cars = [];
  const n = trafficNear(road,2.4,51,4450,5110,cars);
  assert.ok(n>0);
  for (const spec of CARS) {
    const sim = new CarSim(spec);
    for (const c of cars.slice(0,n)) {
      const d = road.wallAt(c.s)-sim.hw-0.3;
      assert.ok(d-sim.hw-c.d-c.hw > 0.2);
    }
    sim.reset(4210,road.wallAt(4210)-sim.hw-0.1,58);
    for (let i=0;i<340;i++) {
      sim.step(1/60,{gas:true,steer:0},road,[],0);
      assert.ok(Math.abs(sim.d)+sim.hwEff <= road.wallAt(sim.s)+1e-6);
    }
    assert.ok(sim.s>4448);
    assert.ok(sim.v>50);
  }
});

test('speed traps clear the bridges, side roads and signs even across chunk boundaries', () => {
  for (const entry of LANE_MODES) {
    const road = make(entry);
    const end = CIRCUIT * 25, all = road.trapsIn(0,end), streamed = [];
    for (let s=0;s<end;s+=160) streamed.push(...road.trapsIn(s,s+160));
    assert.deepEqual(streamed,all);
    for (const s of all) {
      assert.ok(!road.featureAt(s));
      assert.ok(clearForGantry(road.station(s)));
    }
  }
});

test('sunlight fades at the horizon, switches off overnight, and returns the next day', () => {
  const amountAt = (seconds) => sunlight(Math.cos(solarAngle(seconds)));
  assert.equal(amountAt(0), 1);
  assert.equal(amountAt(84), 0);
  assert.equal(amountAt(DAY_CYCLE_SECONDS), amountAt(0));
  assert.equal(sunlight(-0.0001), 0);
  assert.equal(sunlight(0), 0);
  assert.ok(sunlight(0.05) > 0 && sunlight(0.05) < 1);
});
