import test from 'node:test';
import assert from 'node:assert/strict';
import * as stage from '../games/dust-run/world/course.js';
import {newRace, advance, mounts, clock, ordinal, bounty, remount, BOOST_TIME, STAGE_KM} from '../games/dust-run/race.js';
import {turnHint} from '../games/dust-run/steering.js';

const dt=1/90;
function ride(mount,delay) {
  const r=newRace(stage,mount);
  let sprint=true,steer=0;
  for(let i=0;!r.p.finished && r.elapsed<420;i++){
    const {p,stamina}=r;
    if(stamina<=10) sprint=false;
    if(stamina>75 || p.s>stage.LENGTH-100) sprint=true;
    if(i%delay===0){
      const hint=turnHint(r);
      steer=hint==='Left'?-1:hint==='Right'?1:0;
    }
    const o=stage.obstacles[p.obstacle];
    const jump=o && o.s-p.s<p.speed*.51 && Math.abs(o.lane-p.lane)<o.w*.5+1.7;
    advance(r,{sprint,steer,jump,boost:p.speed>=20 && r.charge===1},dt);
  }
  assert.equal(r.p.s,stage.LENGTH);
  assert.ok(r.p.finished>200 && r.p.finished<420);
  const time=r.p.finished;
  advance(r,{sprint:true,jump:true},dt);
  assert.equal(r.p.finished,time);
  return r;
}

test('Dust Run course is continuous and every hurdle has a valid landing',()=>{
  assert.equal(STAGE_KM,60);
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
});

test('Every horse can win using the steering cues, timed jumps and boosts',()=>{
  for(let i=0;i<mounts.length;i++){
    const races=[10,16,22].map(delay=>ride(i,delay));
    assert.ok(races.some(r=>r.place===1),mounts[i].name);
    for(const race of races){
      assert.ok(race.boosts>4 && race.clears>=10);
      assert.ok(race.knocks<10);
    }
  }
});

test('Drafting recovers stamina, and boost has a separate charge',()=>{
  const r=newRace(stage);
  r.stamina=50;
  advance(r,{},dt);
  assert.ok(r.draft && r.stamina>50+r.mount.regen*dt);
  r.stamina=.01;
  advance(r,{sprint:true},dt);
  assert.ok(r.winded);
  advance(r,{boost:true},dt);
  assert.equal(r.burst,BOOST_TIME);
  assert.equal(r.charge,0);
  for(let i=0;i<355;i++) advance(r,{boost:true,slow:true},dt);
  assert.ok(!r.winded);
  assert.ok(!r.burst && r.charge<1 && r.charge>0);
  assert.equal(r.boosts,1);
  assert.equal(ordinal(8),'8th');
  assert.equal(clock(59.999),'1:00.00');
});

test('The field races on during a fight. Banked time transfers once on remount',()=>{
  const r=newRace(stage);
  r.p.onFoot=true;
  for(let i=0;i<270;i++) advance(r,{boost:true,sprint:true},dt);
  assert.equal(r.p.s,0);
  assert.equal(r.place,8);
  assert.ok(r.riders[1].s>50);
  bounty(r);
  bounty(r);
  assert.equal(r.bank,16);
  remount(r);
  assert.equal(r.burst,16);
  assert.equal(r.bank,0);
  assert.equal(r.bounties,2);
  assert.ok(!r.p.onFoot);
  for(let i=0;i<90;i++) advance(r,{},dt);
  assert.ok(r.p.s>21 && r.burst<16);
  assert.equal(newRace(stage).bounties,0);
});

test('An online racer is neither steered by the bots nor pushed in a shoulder collision',()=>{
  const r=newRace(stage);
  const peer={...r.p,id:1,lane:.4,remote:true};
  const initial={...peer};
  r.riders=[r.p,peer];
  for(let i=0;i<60;i++)advance(r,{},dt);
  assert.deepEqual(peer,initial);
  assert.equal(r.p.lane,0);
  assert.ok(r.p.s>peer.s);
});

test('Bots can take a branch and avoid its closed entrance on the next run',()=>{
  const first=stage.forks[0];
  for(const closed of [false,true]){
    const r=newRace(stage);
    if(closed)r.broken|=1<<first.id;
    const bot=r.riders[3];
    let visited=false;
    while(bot.s<first.end+35 && r.elapsed<40){
      advance(r,{},dt);
      const path=stage.split(bot.s,r.broken);
      if(path && path.depth>.9 && Math.abs(path.center-bot.lane)<path.half)visited=true;
    }
    assert.ok(bot.s>first.end);
    assert.equal(visited,!closed);
    assert.equal(newRace(stage).broken,0);
  }
});
