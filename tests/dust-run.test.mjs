import test from 'node:test';
import assert from 'node:assert/strict';
import * as stage from '../games/dust-run/world/course.js';
import {newRace, advance, mounts, clock, ordinal} from '../games/dust-run/race.js';

const dt=1/90;
function ride(mount, pilot) {
  const r=newRace(stage,mount);
  while(!r.p.finished && r.elapsed<180) advance(r,pilot(r),dt);
  assert.equal(r.p.s,stage.LENGTH);
  assert.ok(r.p.finished>90 && r.p.finished<180);
  const time=r.p.finished;
  advance(r,{sprint:true,jump:true},dt);
  assert.equal(r.p.finished,time);
  return r;
}

test('Dust Run course is continuous and every hurdle has a valid landing',()=>{
  let previous=stage.sample(-4);
  for(let s=-3;s<=stage.LENGTH+7;s++){
    const point=stage.sample(s);
    assert.ok(point.width>=7 && point.zone);
    assert.ok(Math.hypot(point.x-previous.x,point.y-previous.y,point.z-previous.z)<2);
    previous=point;
  }
  let last=0;
  for(const o of stage.obstacles){
    assert.ok(o.s-last>40 && o.h<2 && o.w>0 && o.s<stage.LENGTH);
    last=o.s;
  }
  assert.ok(stage.terrain(1600,-5)>stage.terrain(1600,4));
  assert.equal(stage.terrain(2030,-5),1);
});

test('Every mount can win by pacing sprints, steering and timing jumps',()=>{
  for(let i=0;i<mounts.length;i++){
    let sprint=true;
    const race=ride(i,({p,stamina})=>{
      if(stamina<=10) sprint=false;
      if(stamina>75 || p.s>2910) sprint=true;
      const o=stage.obstacles[p.obstacle];
      const dx=(o?.lane||0)-p.lane;
      return {sprint,steer:Math.abs(dx)>.55?Math.sign(dx):0,jump:o && o.s-p.s<p.speed*.6};
    });
    assert.equal(race.place,1);
    assert.equal(race.clears,stage.obstacles.length);
    assert.equal(race.knocks,0);
  }
});

test('Drafting improves stamina, exhaustion clears, and collisions cost time',()=>{
  const race=newRace(stage);
  race.stamina=50;
  advance(race,{},dt);
  assert.ok(race.draft && race.stamina>50+race.mount.regen*dt);
  race.stamina=.01;
  advance(race,{sprint:true},dt);
  assert.ok(race.winded);
  for(let i=0;i<200;i++) advance(race,{slow:true},dt);
  assert.ok(!race.winded);
  const coast=ride(0,()=>({}));
  assert.ok(coast.knocks>10);
  assert.equal(coast.place,8);
  assert.equal(ordinal(coast.place),'8th');
  assert.equal(clock(59.999),'1:00.00');
});
