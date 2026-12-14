import test from 'node:test';
import assert from 'node:assert/strict';
import { Road } from '../js/road.js';
import { SKY, CIRCUIT } from '../js/miami.js';
import { MAPS, LANE_MODES } from '../js/maps.js';
import { CarSim } from '../js/physics.js';
import { CARS } from '../js/cars.js';
import { trafficNear, splitTraffic } from '../js/traffic.js';
import { Net } from '../js/net.js';

test('each car can take the elevated exit, drive the two-lane road and merge continuously',()=>{
  for(const lanes of LANE_MODES) {
    const road=new Road(193,MAPS.keys,lanes), start=SKY.a-road.offset+CIRCUIT;
    for(const spec of CARS) for(const hz of [20,60,120]) {
      const sim=new CarSim(spec), events=[];
      sim.reset(start,road.laneCenter(2,start),45);
      let previous=road.toWorld(sim.s,sim.d), rise=0, upperLanes=0;
      for(let frame=0;frame<20*hz;frame++) {
        const s=sim.s;
        events.push(...sim.step(1/hz,{gas:true,steer:sim.skyway?0:1},road,[],0));
        const active=sim.skyway||road;
        const p=active.toWorld(sim.s,sim.d);
        assert.ok(sim.s>s && sim.s-s<=sim.v/hz+0.01);
        assert.ok(Math.hypot(previous.x-p.x,previous.y-p.y,previous.z-p.z)<sim.v/hz*1.18+0.05);
        assert.ok(Math.abs(sim.d)+sim.hw<=active.wallAt(sim.s)+0.01);
        if(sim.skyway) {
          upperLanes=Math.max(upperLanes,active.lanesAt(sim.s));
          rise=Math.max(rise,p.y-road.toWorld(sim.s,0).y);
        }
        previous=p;
        if(road.station(sim.s)>=SKY.b) break;
      }
      assert.deepEqual(events,[{type:'deck',upper:true},{type:'deck',upper:false}],spec.id);
      assert.equal(upperLanes,2);
      assert.ok(Math.abs(rise-SKY.rise)<1e-5);
      assert.equal(sim.skyway,null);
      assert.ok(Math.abs(sim.d-road.laneCenter(2,sim.s))<0.01);
    }
  }
});

test('drivers can pass the fork in the right lane, or reset during a climb',()=>{
  const road=new Road(42,MAPS.keys,2), sim=new CarSim(CARS[0]);
  sim.reset(SKY.a,road.laneCenter(2,SKY.a),48);
  for(let i=0;i<140;i++) assert.deepEqual(sim.step(1/60,{gas:true,steer:0},road,[],0),[]);
  assert.equal(sim.skyway,null);
  sim.reset(SKY.a,road.halfAt(SKY.a)-0.98,44);
  sim.step(1/60,{gas:true,steer:1},road,[],0);
  assert.equal(sim.skyway,road.skyway);
  sim.reset(300,0,28);
  assert.equal(sim.skyway,null);
});

test('traffic on one deck is excluded from the other deck and stays within its lanes',()=>{
  const road=new Road(301,MAPS.keys,2), pool=[], lower=[], upper=[];
  const lanes=new Set();
  for(let t=0;t<90;t+=3) {
    const n=trafficNear(road,1.8,t,SKY.a-150,SKY.b+150,pool);
    splitTraffic(road,pool,n,lower,upper);
    assert.equal(n,lower.length+upper.length);
    assert.ok(lower.every(c=>!c.upper));
    assert.ok(upper.length);
    for(const c of upper) {
      assert.ok(c.s>=SKY.a && c.s<=SKY.b);
      assert.ok(Math.abs(c.d)+c.hw<=road.skyway.wallAt(c.s));
      if(Math.abs(c.d)>1) lanes.add(Math.sign(c.d));
    }
  }
  assert.equal(lanes.size,2);
});

test('a remote upper deck car is within relay bounds and only scores tandem on its own deck',()=>{
  const road=new Road(398,MAPS.keys,2), net=new Net(''), s=(SKY.a+SKY.b)/2;
  const car={s,d:1.82,yaw:0.01,skyway:road.skyway,v:53};
  let state;
  net.sentAt=-Infinity;
  net.send=m=>state=m;
  net.sendState(car,{run:0,pending:20,mult:2});
  assert.ok(state.d<20);
  net.addPlayer({id:7});
  const ts=net.serverNow();
  net.handle({t:'snap',p:[[7,ts,s,state.d,state.y,53,0,0,20,2]]});
  assert.ok(net.inTandem(car,road));
  assert.ok(!net.inTandem({...car,skyway:null},road));
});
