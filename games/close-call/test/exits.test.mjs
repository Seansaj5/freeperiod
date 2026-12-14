import test from 'node:test';
import assert from 'node:assert/strict';
import { Road } from '../js/road.js';
import { EXITS, CIRCUIT, SLIP, feeder, slipOffset } from '../js/miami.js';
import { CarSim } from '../js/physics.js';
import { CARS } from '../js/cars.js';
import { MAPS, LANE_MODES } from '../js/maps.js';
import { KINDS, trafficNear } from '../js/traffic.js';

test('each signed turn joins a real receiving lane at speed for every car and start',()=>{
  assert.equal(EXITS.length,4);
  for (const lanes of LANE_MODES) for (const exit of EXITS) {
    const road=new Road(929,MAPS.keys,lanes);
    const begin=exit.a-SLIP-road.offset+CIRCUIT;
    const entry=feeder(exit.dest+1);
    assert.ok(entry.to>entry.from && entry.b===exit.dest);
    for (const spec of CARS) for (const hz of [20,60,120]) {
      const sim=new CarSim(spec);
      sim.reset(begin,road.laneCenter(exit.from-1,begin),hz===20?64:26);
      const events=[];
      let total=0,skip=0;
      for (let frame=0;frame<12*hz;frame++) {
        const s=sim.s, onRamp=!!sim.link;
        const result=sim.step(1/hz,{gas:true,steer:onRamp?0:1},road,[],0);
        events.push(...result);
        const gap=result.find(e=>e.type==='exit')?.skip || 0;
        total+=sim.s-s-gap;
        skip+=gap;
        assert.ok(sim.s>s && sim.v>20);
        assert.ok(Math.abs(sim.yaw)<0.55);
        if (onRamp && !sim.link) break;
        if (!sim.link) continue;
        const x=road.station(sim.s), ramp=feeder(x);
        assert.ok(ramp);
        const center=road.laneCenter(road.lanesAt(sim.s)-1,sim.s)+slipOffset(x,ramp);
        assert.ok(Math.abs(sim.d-center)<2.6);
      }
      assert.deepEqual(events.map(e=>e.type),['exit']);
      assert.equal(events[0].name,exit.name);
      assert.equal(sim.link,null);
      assert.ok(Math.abs(road.station(sim.s)-exit.dest-SLIP)<6);
      assert.ok(Math.abs(sim.d-road.laneCenter(entry.to-1,sim.s))<0.05);
      assert.ok(Math.abs(sim.s-begin-skip-total)<1e-6 && total>=2*SLIP && total<2*SLIP+6);
    }
  }
});

test('no accidental turn when coasting through the fork or steering in the left lane',()=>{
  const road=new Road(3,MAPS.keys,2);
  for (const exit of EXITS) {
    const sim=new CarSim(CARS[0]);
    sim.reset(exit.a-SLIP,road.wallAt(exit.a-SLIP)-sim.hw-0.01,45);
    for (let i=0;i<150;i++) {
      const events=sim.step(1/60,{gas:true,steer:0},road,[],0);
      assert.ok(!sim.link && events.every(e=>e.type!=='exit'));
    }
    assert.ok(sim.s>exit.a);
    sim.reset(exit.a-80,road.laneCenter(0,exit.a-80),55);
    sim.step(1/30,{gas:true,steer:1},road,[],0);
    assert.equal(sim.link,null);
  }
});

test('merging into an occupied lane is safe and collision protection ends once clear',()=>{
  const road=new Road(3,MAPS.keys,2), sim=new CarSim(CARS[0]);
  sim.reset(546,3.6,50);
  for (let i=0; i<360 && !sim.merging; i++) sim.step(1/60,{gas:true,steer:1},road,[],0);
  assert.ok(sim.merging);
  const c={s:sim.s+1,d:sim.d,v:24,hl:4.6,hw:1.25};
  assert.deepEqual(sim.step(1/60,{steer:0},road,[c],1),[]);
  assert.ok(sim.ghost>0);
  for (let i=0;i<40;i++) sim.step(1/60,{steer:0},road,[],0);
  assert.ok(!sim.merging && !sim.ghost);
  sim.reset(546,3.6,50);
  sim.step(1/60,{steer:1},road,[],0);
  assert.ok(sim.link);
  sim.reset(300,0,0);
  assert.equal(sim.link,null);
});

test('traffic speeds match motion, braking varies and dense slots retain a gap',()=>{
  const road=new Road(119,MAPS.keys,2), first=[], next=[];
  const n=trafficNear(road,2.4,57,0,CIRCUIT,first);
  const m=trafficNear(road,2.4,57.001,0,CIRCUIT,next);
  const lookup=new Map(next.slice(0,m).map(c=>[c.id,c]));
  const last=new Map(), phases=new Set();
  for (const car of first.slice(0,n)) {
    const other=lookup.get(car.id), prev=last.get(car.lane);
    if (other) assert.ok(Math.abs((other.s-car.s)*1000-car.v)<0.002);
    if (prev) assert.ok(car.s-prev.s>car.hl+prev.hl);
    last.set(car.lane,car);
    phases.add(car.braking);
    assert.ok(Number.isFinite(car.roll) && Math.abs(car.roll)<=0.29);
    assert.ok(KINDS[car.kind]);
  }
  assert.equal(phases.size,2);
});

test('the relay preserves ramp positions and peers do not interpolate across districts',async()=>{
  const {Net}=await import('../js/net.js');
  const net=new Net(''), peer=new Net('');
  peer.addPlayer({id:'driver'});
  const other=peer.players.get('driver');
  let ts=1;
  net.send=m=>{
    assert.ok(m.d<=20 && m.d>=-20);
    peer.handle({t:'snap',p:[['driver',ts++,m.s,m.d,m.y,m.v,m.b,m.sc,m.pd,m.m]]});
  };
  for (const [s,d] of [[3170,-7.226],[3230,7.25],[3358,29.06],[5345,26.15]]) {
    net.sentAt=-1000;
    net.sendState({s,d,yaw:0,v:40},{run:0,pending:0,mult:1});
    assert.ok(Math.abs(other.snaps.at(-1).d-d)<0.002);
  }
  assert.equal(other.snaps.length,1);
  assert.equal(peer.sample(other,2,{}).s,5345);
});
