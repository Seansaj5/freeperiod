import test from 'node:test';
import assert from 'node:assert/strict';
import * as stage from '../games/dust-run/world/course.js';
import {ride,turnHint} from '../games/dust-run/steering.js';
import {newRace,advance} from '../games/dust-run/race.js';

const dt=1/90;
const rein=hint=>hint==='Right'?1:hint==='Left'?-1:0;

test('Steering is a world heading, including through a bend with neither rein held',()=>{
  const r=newRace(stage), b=r.p;
  b.s=102;
  b.speed=31;
  const start=stage.sample(b.s);
  for(let j=0;j<160;j++)ride(r,b,{},dt);
  const end=stage.sample(b.s,b.lane);
  assert.equal(b.heading,0);
  assert.ok(Math.abs(end.yaw-start.yaw)>.19);
  assert.ok(b.lane<-2 && Math.abs(end.x-start.x)<.12);
  ride(r,b,{steer:1},dt);
  assert.ok(b.heading<0);
  const heading=b.heading;
  ride(r,b,{},dt);
  assert.equal(b.heading,heading);
});

test('No steering stops the horse at the first bend. Countersteering restores forward travel',()=>{
  const r=newRace(stage), b=r.p;
  for(let i=0;i<25/dt;i++)advance(r,{sprint:true,boost:true},dt);
  assert.ok(b.blocked && b.offRoad && b.penalty===.5);
  assert.ok(b.s>125 && b.s<212 && b.speed===0);
  assert.equal(turnHint(r),'Right');
  const stopped=b.s;
  for(let i=0;i<10/dt;i++)advance(r,{sprint:true},dt);
  assert.equal(b.s,stopped);
  for(let i=0;i<3/dt;i++)advance(r,{steer:rein(turnHint(r))},dt);
  assert.ok(!b.blocked && b.s>stopped+26 && b.speed>12);
});

test('The fast trails are separated from the main path by rough ground',()=>{
  for(const {start,end,side} of stage.forks){
    const mid=(start+end)/2, {center,half}=stage.split(mid);
    assert.equal(Math.sign(center),side);
    assert.ok(Math.abs(center)+half<stage.sample(mid).width);
    assert.ok(stage.terrain(mid,center)>1);
    assert.ok(stage.terrain(mid,center*.48)<1);
    assert.equal(stage.terrain(mid,0),1);
    assert.equal(stage.terrain(end+1,center),1);
    assert.ok(stage.obstacles.filter(o=>o.s>start&&o.s<end).length>=3);
  }
});

test('Camp clearings are flat, wide, straight, and clear of hurdles',()=>{
  for(const s of stage.checkpoints){
    const p=stage.sample(s);
    for(let t=s-55;t<=s+55;t++){
      const q=stage.sample(t);
      assert.equal(q.width,30);
      assert.equal(q.y,p.y);
      assert.equal(q.yaw,p.yaw);
    }
    assert.ok(!stage.obstacles.some(o=>Math.abs(o.s-s)<60));
  }
});

test('Following the course cues handles a full-speed stage on a keyboard',()=>{
  const r=newRace(stage);
  let stopped=0,left=false,right=false;
  for(let i=0;i<270/dt && r.p.s<stage.LENGTH;i++){
    const steer=rein(turnHint(r));
    left||=steer<0;
    right||=steer>0;
    r.p.speed=40;
    ride(r,r.p,{steer},dt);
    if(r.p.blocked)stopped++;
  }
  assert.ok(left && right);
  assert.equal(stopped,0);
  assert.ok(r.p.s>=stage.LENGTH);
});

test('Every branch can be entered, followed on horseback and exited at its own merge',()=>{
  assert.ok(stage.LENGTH>=9000);
  assert.equal(stage.forks.length,8);
  assert.equal(stage.forks.filter(f=>f.secret).length,3);
  for(const f of stage.forks){
    const r=newRace(stage),b=r.p;
    b.s=f.start;
    b.lane=stage.split(b.s).center;
    b.heading=stage.sample(b.s).yaw;
    let reached=false;
    for(let i=0;i<42/dt&&b.s<f.end+50;i++){
      b.speed=29;
      ride(r,b,{steer:rein(turnHint(r))},dt);
      if(b.s>f.start+120&&b.s<f.end-120){
        reached=true;
        assert.ok(Math.abs(b.lane-stage.split(b.s).center)<7,f.name);
      }
    }
    assert.ok(reached&&b.s>=f.end+50&&Math.abs(b.lane)<15,f.name);
  }
});

test('Each sabotage target changes just its own race and never removes the escape route',()=>{
  assert.deepEqual(stage.targets.map(t=>t.id).sort((a,b)=>a-b),Array.from({length:16},(_,i)=>i));
  for(const t of stage.targets){
    const broken=1<<t.id;
    if(t.fork){
      const gate=stage.split(t.s,broken);
      assert.ok(gate.closed&&!stage.split(t.s).closed);
      assert.ok(Math.abs(stage.routeLane(t.s,gate.center,broken))<6);
      assert.equal(stage.routeLane(t.s,0,broken),0);
      const through=stage.split(t.s+6).center;
      assert.equal(stage.routeLane(t.s+6,through,broken),through);
      let lane=14*gate.side;
      for(let s=gate.start;s<gate.start+120;s+=.5){
        lane=stage.routeLane(s,lane+gate.side*.5,broken);
      }
      assert.ok(Math.abs(lane)<=9);
      const mid=(gate.start+gate.end)/2,inside=stage.split(mid).center;
      assert.equal(stage.routeLane(mid,inside,broken),inside);
      assert.equal(stage.routeLane(gate.end+1,0,broken),0);
    }else{
      assert.ok(stage.terrain(t.s+7,0,broken)<1);
      assert.equal(stage.terrain(t.s+7,-8*Math.sign(t.lane),broken),1);
      assert.equal(stage.terrain(t.s+7,0),1);
    }
  }
});
