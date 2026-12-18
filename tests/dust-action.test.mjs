import test from 'node:test';
import assert from 'node:assert/strict';
import * as stage from '../games/dust-run/world/course.js';
import {createAction} from '../games/dust-run/action.js';
import {createRider} from '../games/dust-run/rider.js';
import {Scene} from '../lib/three.module.min.js';

const dt=1/90;
function encounter(s=102,lane=0,scene=null,player=null){
  const p={s,lane,heading:stage.sample(s).yaw};
  const race={p,broken:0,riders:[p,{s:s+2,lane,hp:100,speed:22}]};
  const {step,state,dispose,breakTarget}=createAction(scene,stage,race,player);
  const events=[];
  function run(ticks,input={}){
    for(let i=0;i<ticks;i++){
      step(dt,input);
      events.push(...state.events);
    }
  }
  function toggle(){
    run(1,{toggle:true});
    run(35);
  }
  const count=name=>events.filter(e=>e===name).length;
  return {run,toggle,p,state,events,count,dispose,race,breakTarget};
}

test('Dismount and remount are continuous, grounded and stay inside the trail',()=>{
  const {p,run,state,count}=encounter(stage.bridgeStart+22,8);
  p.air=.5;
  run(1,{toggle:true});
  assert.equal(state.onFoot,false);
  p.air=0;
  run(1,{toggle:true});
  assert.ok(state.onFoot && state.seat>0 && state.seat<1);
  run(35);
  assert.equal(state.seat,0);
  assert.ok(p.lane<8);
  run(100,{forward:1,right:1});
  assert.ok(p.s>stage.bridgeStart+25);
  assert.ok(p.lane<stage.sample(p.s).width);
  assert.ok(state.horseDistance<5);
  run(1,{toggle:true});
  assert.ok(state.onFoot);
  run(35);
  assert.equal(state.onFoot,false);
  assert.equal(count('off'),1);
  assert.equal(count('mount'),1);
  assert.equal(p.heading,stage.sample(p.s).yaw);
});

test('Each checkpoint has three visible challengers. Roaming encounters work away from camp',()=>{
  for(const c of stage.checkpoints) {
    const {run,state,toggle}=encounter(c-52);
    run(1);
    assert.equal(state.foes,3);
    toggle();
    assert.equal(state.foes,3);
    assert.ok(state.nearest<10);
  }
  for(const s of [0,stage.bridgeStart+150,stage.LENGTH-.2]){
    const {toggle,state}=encounter(s);
    toggle();
    assert.equal(state.foes,2);
    assert.ok(state.nearest<10);
    assert.ok(state.opponents.every(a=>a.s>=0&&a.s<stage.LENGTH));
  }
});

test('Held strikes chain into a finisher, register once per contact, then reset',()=>{
  const {state,toggle,run,count}=encounter();
  toggle();
  for(const combo of [1,2,3]){
    run(1,{attack:true});
    assert.equal(state.combo,combo);
    run(26);
  }
  run(276,{attack:true});
  assert.equal(state.kos,2);
  assert.equal(state.foes,0);
  assert.equal(state.kos,count('ko'));
  assert.ok(state.hits>=6 && state.hits<=count('punch'));
  run(100);
  assert.equal(state.combo,0);
  assert.deepEqual([state.ammo,state.sticks],[18,3]);
});

test('Guards stop enemy tells, and a dodge has a cooldown',()=>{
  const {state,toggle,run,count}=encounter();
  toggle();
  run(486,{guard:true});
  assert.equal(state.hp,100);
  assert.ok(state.guard&&count('guard')>0);
  run(1,{dodge:true,right:1});
  run(42);
  run(1,{dodge:true});
  assert.ok(state.dodgeCD>0);
  assert.equal(count('dodge'),1);
  run(68,{guard:true});
  assert.equal(state.dodgeCD,0);
});

test('Enemy attacks telegraph, stun and knock down an idle rider, who can recover',()=>{
  const {state,toggle,run,count}=encounter();
  toggle();
  let warning=false;
  for(let i=0;i<1800 && !state.knock;i++) {
    run(1);
    if(state.opponents.some(a=>a.warning>0))warning=true;
  }
  assert.ok(warning && count('hurt')>0);
  assert.equal(count('down'),1);
  assert.equal(state.hp,0);
  run(1,{toggle:true});
  assert.ok(state.onFoot);
  run(142);
  assert.equal(state.hp,100);
  assert.equal(state.knock,0);
});

test('The star counter cycles in sixes, preserves spent charges and stops at eighteen',()=>{
  const {toggle,state,count,run}=encounter();
  toggle();
  const hold={slot:2,shot:true};
  run(133,hold);
  assert.deepEqual([state.ammo,state.clips],[12,0]);
  assert.ok(state.recharge>0);
  run(80,hold);
  assert.equal(count('shot'),6);
  run(560,hold);
  assert.equal(count('shot'),18);
  assert.equal(count('reload'),2);
  assert.deepEqual([state.ammo,state.clips,state.recharge],[0,0,0]);
  toggle();
  toggle();
  assert.equal(state.ammo,0);
});

test('A quick swap buffers the toss, the area pop rewards each foe once and the stock is finite',()=>{
  const {run,state,toggle,count}=encounter();
  toggle();
  run(1,{slot:2,shot:true});
  for(let i=0;i<4;i++) {
    run(1,{slot:3,toss:true});
    run(90,{slot:3});
  }
  assert.equal(state.sticks,0);
  assert.equal(count('toss'),3);
  assert.equal(count('pop'),3);
  assert.equal(count('ko'),2);
  assert.equal(count('shot'),1);
});

test('Dismount input persists and a pending pop scores before remount',()=>{
  const {run,state,toggle,events}=encounter();
  run(1,{toggle:true});
  run(1,{slot:3,toss:true});
  run(38,{slot:3});
  assert.equal(state.sticks,2);
  toggle();
  assert.ok(!state.onFoot);
  assert.ok(events.indexOf('pop')>=0 && events.indexOf('ko')>events.indexOf('pop'));
  assert.ok(events.indexOf('mount')>events.lastIndexOf('ko'));
});

test('Crossing the chase camera fades only the loose horse and never leaves duplicate figures',()=>{
  const scene=new Scene(), horse=createRider(), peer=createRider();
  const {run,toggle,dispose}=encounter(60,0,scene,horse);
  const mesh=horse.root.children.find(a=>a.isSkinnedMesh);
  const other=peer.root.children.find(a=>a.isSkinnedMesh);
  toggle();
  run(13);
  run(1,{dodge:true,right:-1});
  let faded=false;
  for(let i=0;i<33;i++){
    run(1);
    if(mesh.material.opacity<.15) faded=true;
  }
  assert.ok(faded);
  assert.equal(other.material.opacity,1);
  toggle();
  horse.update(dt,{});
  assert.equal(mesh.material,other.material);
  assert.ok(mesh.visible);
  dispose();
  assert.equal(scene.children.length,0);
  horse.dispose();
  peer.dispose();
});

test('Both gear slots break nearby scenery from the saddle and on foot, with no racer damage',()=>{
  for(const foot of [true,false])for(const slot of [2,3]){
    const {run,toggle,state,race,count,breakTarget}=encounter(20);
    if(foot)toggle();
    run(1,{slot,shot:slot===2,toss:slot===3});
    if(slot===3){
      assert.equal(race.broken,0);
      run(48,{slot});
    }
    assert.equal(state.brokenId,0);
    assert.equal(race.broken,1);
    assert.equal(state.onFoot,foot);
    assert.equal(state.ammo,slot===2?17:18);
    assert.equal(state.sticks,slot===3?2:3);
    assert.equal(count('ko'),0);
    assert.ok(stage.terrain(85,0,race.broken)<1);
    assert.deepEqual(race.riders[1],{s:22,lane:0,hp:100,speed:22});
    run(1);
    breakTarget(0,true);
    breakTarget(32,true);
    assert.equal(state.brokenId,null);
    assert.equal(race.broken,1);
  }
});

test('Racers cannot be selected as targets even when there is no bullseye',()=>{
  const {run,race,count}=encounter(110);
  run(1,{shot:true,slot:2});
  run(1,{toss:true,slot:3});
  run(90,{slot:3});
  assert.equal(count('pop'),1);
  assert.equal(count('shot'),1);
  assert.equal(count('hit'),0);
  assert.equal(race.broken,0);
  assert.deepEqual(race.riders[1],{s:112,lane:0,hp:100,speed:22});
});

test('The dedicated kick and a timed guard counter work separately from the jab chain',()=>{
  const {run,toggle,state}=encounter();
  toggle();
  run(1,{kick:true});
  assert.equal(state.move,'kick');
  assert.equal(state.combo,0);
  for(let i=0;i<360&&!state.counter;i++){
    run(1,{guard:state.opponents.some(a=>a.warning>0&&a.warning<.1)});
  }
  assert.ok(state.counter>0);
  run(1,{attack:true});
  assert.equal(state.counter,0);
  run(10);
  assert.equal(state.kos,1);
});
