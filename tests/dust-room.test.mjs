import test from 'node:test';
import assert from 'node:assert/strict';
import {Peer} from '../games/dust-run/room.js';

// Controllable, asynchronous broadcast bus. No real project or credentials.
function bus(){
  let now=1000000;
  const clients=new Set(),queue=[];
  function deliver(drop=()=>false){
    while(queue.length){
      const packet=queue.shift();
      for(const c of clients){
        if(c.id!==packet.id && !drop(c,packet))c.receive(structuredClone(packet));
      }
    }
  }
  function step(ms){
    now+=ms;
    for(const c of clients)c.tick();
    deliver();
  }
  function connect(create=false,name='',mount=0,offset=0){
    const c=new Peer({create,name,mount,now:()=>now+offset,
      emit:m=>queue.push(m),update:m=>c.messages.push(m),reject:reason=>{c.error=reason;clients.delete(c)}});
    c.messages=[];
    clients.add(c);
    c.tick();
    deliver();
    if(create)step(1500);
    return c;
  }
  function leave(c,silent=false){
    clients.delete(c);
    if(!silent)c.packet({t:'bye'});
    deliver();
  }
  return {connect,step,deliver,leave};
}

test('Dust Run reserves codes, sanitizes names and limits each lobby to four riders',()=>{
  const {connect,step,leave}=bus();
  const first=connect();
  step(5500);
  assert.equal(first.error,4004);
  const host=connect(true,'Ada!',1);
  assert.equal(connect(true).error,4001);
  const guest=connect(false,'',2);
  connect();connect();
  assert.equal(connect().error,4003);
  assert.equal(guest.room.players.length,4);
  assert.equal(guest.room.players[0].name,'Ada');
  assert.equal(guest.room.players[1].name,'Rider 2');
  assert.equal(guest.room.players[1].mount,2);
  leave(guest);
  const replacement=connect();
  assert.equal(replacement.room.players.at(-1).seat,1);
  assert.equal(host.room.players.length,4);
  assert.notEqual(guest.id,replacement.id);
});

test('Dust Run limits starts to the host and forwards only rider poses and valid course changes',()=>{
  const {connect,deliver,step}=bus();
  const host=connect(true);
  host.send({t:'start'});
  assert.equal(host.room.startAt,0);
  const guest=connect(false,'Bo',1,-75000);
  guest.send({t:'start'});
  assert.equal(guest.room.startAt,0);
  host.send({t:'start'});
  deliver();
  assert.equal(guest.time(),host.time());
  assert.equal(guest.room.startAt-guest.time(),3000);
  assert.equal(connect().error,4005);
  step(3100);
  const pose={t:'pose',s:54,lane:1,heading:.9,speed:3,jump:0,lean:0,slot:2,onFoot:true,move:'shot',motion:.6,hp:-40};
  guest.send(pose);
  deliver();
  const received=host.messages.at(-1);
  assert.equal(received.seat,1);
  assert.equal(received.move,'shot');
  assert.equal(received.onFoot,true);
  assert.equal(received.slot,2);
  assert.equal(received.hp,undefined);
  for(const target of [-1,16,32,1.5,'2',null])guest.packet({t:'break',target});
  guest.packet({t:'damage',seat:0,hp:-10});
  deliver();
  assert.equal(host.room.broken,0);
  guest.send({t:'break',id:15});
  deliver();
  assert.equal(host.room.broken,1<<15);
  assert.equal(guest.room.broken,1<<15);
});

test('Dust Run repairs lost starts, breaks and finishes, then isolates the next race',()=>{
  const {connect,deliver,step}=bus();
  const host=connect(true),guest=connect();
  host.send({t:'start'});
  deliver(()=>true);
  assert.equal(guest.room.startAt,0);
  step(1500);
  assert.equal(guest.room.startAt,host.room.startAt);
  step(2000);
  guest.send({t:'break',id:3});
  deliver(()=>true);
  step(1500);
  assert.equal(guest.room.broken,8);
  guest.send({t:'finish'});
  deliver((c,m)=>m.t==='room');
  step(1500);
  host.send({t:'finish'});
  deliver();
  const [a,b]=host.room.players;
  assert.ok(b.finished>0 && b.finished<a.finished);
  assert.deepEqual(guest.room,host.room);
  const old=structuredClone(host.room);
  host.send({t:'again'});
  deliver();
  assert.equal(guest.room.broken,0);
  assert.equal(guest.room.startAt,0);
  host.send({t:'start'});
  deliver();
  step(3100);
  guest.receive({t:'room',id:host.id,r:old,now:host.time()});
  host.receive({t:'break',id:guest.id,key:old.key,round:old.round,target:1});
  assert.equal(guest.room.round,2);
  assert.equal(host.room.broken,0);
  assert.equal(guest.room.players[1].finished,0);
});

test('Dust Run transfers hosting on leave or timeout and keeps the race clock and blocked trails',()=>{
  const {connect,step,deliver,leave}=bus();
  const host=connect(true),second=connect(false,'Bea',0,92000),third=connect(),fourth=connect();
  host.send({t:'start'});
  deliver();
  step(3100);
  host.send({t:'break',id:0});
  deliver();
  const start=host.room.startAt;
  leave(host);
  assert.ok(second.hosting);
  assert.equal(third.room.host,1);
  assert.equal(second.time(),third.time());
  assert.equal(third.room.players[0].left,true);
  leave(second,true);
  for(let i=0;i<10;i++)step(1500);
  assert.ok(third.hosting);
  assert.equal(fourth.room.host,2);
  assert.equal(fourth.room.startAt,start);
  assert.equal(fourth.room.broken,1);
  assert.deepEqual(fourth.room.players.map(p=>p.left),[true,true,false,false]);
});

test('A promoted rider can finish even when the old host missed the request',()=>{
  const {connect,step,deliver,leave}=bus();
  const host=connect(true),guest=connect();
  host.send({t:'start'});
  deliver();
  step(4500);
  guest.send({t:'break',id:7});
  guest.send({t:'finish'});
  deliver(()=>true);
  leave(host);
  assert.ok(guest.hosting);
  assert.equal(guest.room.broken,128);
  assert.equal(guest.room.players[1].finished,1500);
  guest.send({t:'again'});
  assert.equal(guest.room.players.length,1);
  assert.equal(guest.room.startAt,0);
});

test('Stationary riders send changes immediately and refresh a held pose only occasionally',()=>{
  const {connect,step,deliver}=bus();
  const host=connect(true),guest=connect();
  host.send({t:'start'});
  deliver();
  step(3500);
  const pose={t:'pose',s:80,lane:5,heading:.8,speed:0,jump:0,lean:0,slot:1,motion:0};
  const count=()=>host.messages.filter(m=>m.t==='pose').length;
  for(let i=0;i<12;i++)guest.send(pose);
  deliver();
  assert.equal(count(),1);
  pose.slot=3;
  guest.send(pose);
  deliver();
  assert.equal(count(),2);
  step(2100);
  guest.send(pose);
  deliver();
  assert.equal(count(),3);
});
