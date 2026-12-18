import {ride} from './steering.js';

// World coordinates and the distance on the stage map have separate scales.
export const STAGE_KM=60;
export const BOOST_TIME=2.85;
export const BOUNTY_TIME=8;
export const mounts = [
  {name:'Copper', coat:0xb85a30, trait:'All-rounder', pace:20.9, top:31.2, burn:14.5, regen:10.3, turn:10.3},
  {name:'Ghost', coat:0xf3e8d6, trait:'Sprinter', pace:20.1, top:34.3, burn:18, regen:9.1, turn:9.3},
  {name:'Domino', coat:0x342c32, trait:'Endurance', pace:21.2, top:28.7, burn:11, regen:11.7, turn:9.8},
];

export const rivals = [
  ['Cora',0x783d25,0xe8d6b4,0x7d2540,0xb36940],
  ['Boone',0xf6deac,0x46343a,0x324576,0xd69d73],
  ['Luz',0x30222a,0xeeb255,0xd66222,0xb26239],
  ['Finch',0xb66e43,0x5e3729,0x425638,0x8c4d38],
  ['Clara',0xe9e0d4,0xac4927,0x873973,0xf2b98c],
  ['Mack',0x412c25,0xe7cfac,0x4e758d,0x9b5c3b],
  ['Sunny',0xd7a152,0x33303a,0xb43826,0xdea176],
].map(([name,coat,hat,shirt,skin],i)=>({name,coat,hat,shirt,skin,seed:i+1,detail:'low'}));

export const clamp = (x,lo,hi) => Math.min(hi,Math.max(lo,x));
export const ordinal = n => n+(['','st','nd','rd'][n] || 'th');
export function clock(t) {
  const cs=Math.round(t*100);
  return Math.floor(cs/6000)+':'+String(Math.floor(cs/100)%60).padStart(2,'0')+'.'+String(cs%100).padStart(2,'0');
}

const grid = [[0,0],[5,-1.6],[5,1.6],[5,-5],[5,5],[0,-3.5],[0,3.5],[-1.6,-6.6]];
export function newRace(stage,mount=0) {
  const riders=grid.map(([s,lane],id)=>({
    id,s,lane,speed:0,side:0,phase:id*1.7,jump:0,air:0,cool:0,sprint:false,stun:0,
    obstacle:0,finished:0,lean:0,heading:stage.sample(s).yaw,penalty:1,offRoad:false,onFoot:false,
  }));
  return {stage,mount:mounts[mount],riders,broken:0,p:riders[0],place:5,elapsed:0,
    stamina:100,winded:false,draft:false,boost:0,clears:0,knocks:0,ground:1,
    charge:1,burst:0,bank:0,bounties:0,boosts:0,jumpBuffer:0,cue:'',cueTime:0,events:[]};
}

function say(r,cue,duration) {
  r.cue=cue;
  r.cueTime=duration;
  r.events.push(cue);
}

// Banked time pays for stopping to fight. Only mounted riding consumes it.
export function bounty(r) {
  r.bounties++;
  if(r.p.onFoot) r.bank=Math.min(24,r.bank+BOUNTY_TIME);
  else r.burst+=BOUNTY_TIME;
  r.charge=1;
}
export function remount(r) {
  const p=r.p;
  p.onFoot=false;
  p.heading=r.stage.sample(p.s).yaw;
  p.speed=11;
  p.penalty=1;
  p.blocked=p.offRoad=false;
  p.side=p.lean=p.stun=0;
  if(r.bank>0) {
    r.burst+=r.bank;
    say(r,'Bounty  +'+r.bank+'s boost',1.4);
    r.bank=0;
    r.stamina=100;
  }
}

function human(r,b,input,dt) {
  const m=r.mount;
  r.ground=r.stage.terrain(b.s,b.lane,r.broken);
  r.draft=r.riders.some(a=>a.s>b.s+2 && a.s<b.s+24 && Math.abs(a.lane-b.lane)<2.2 && !a.finished);
  if(input.jump) r.jumpBuffer=.15;
  if(r.jumpBuffer>0 && b.cool<=0 && b.stun<=0) {
    b.air=1;
    b.cool=1.17;
    r.lastClear=false;
    r.jumpBuffer=0;
    r.events.push('jump');
  }
  r.jumpBuffer-=dt;
  r.boost-=dt;
  r.burst=Math.max(0,r.burst-dt);
  if(!r.burst && !b.blocked) {
    r.charge=Math.min(1,r.charge+dt*(r.draft?.12:.065));
    if(input.boost && r.charge>=1) {
      r.burst=BOOST_TIME;
      r.charge=0;
      r.boosts++;
      r.events.push('burst');
    }
  }
  if(r.stamina>=38) r.winded=false;
  b.sprint=input.sprint && !input.slow && !r.winded && b.stun<=0 && !r.burst && !b.blocked;
  const recovery=(input.slow?21:m.regen)+(r.draft?6:0);
  r.stamina=clamp(r.stamina+dt*(b.sprint?-m.burn*(r.draft?.68:1):recovery),0,100);
  if(r.stamina===0 && !r.winded) {
    r.winded=true;
    say(r,'Winded',1.4);
  }
  const pace=input.slow ? 12 : r.burst ? 39 : r.winded ? 16 : b.sprint ? m.top : m.pace;
  return Math.min(43,pace*r.ground+(r.draft?1.5:0)+(r.boost>0?4:0))*b.penalty;
}

function ai(r,b,dt,width) {
  const i=b.id, s=b.s;
  const wave=Math.sin(s*.024+i*3.4);
  // Two riders take marked bypasses. A fallen gate sends them back to the main trail.
  const fork=i%3===0 && r.stage.split(s+20,r.broken);
  const branch=fork && !fork.closed && !fork.secret;
  const targetLane=branch?fork.center:(grid[i][1]*.93+wave*1.55)*Math.min(1,(width-1)/7);
  let dx=(targetLane-b.lane)*1.5;
  for(const a of r.riders) {
    const gap=a.s-s, offset=b.lane-a.lane;
    if(a===b || gap< -2 || gap>10 || Math.abs(offset)>2.35) continue;
    dx+=Math.sign(offset || (i%2?1:-1))*(2.35-Math.abs(offset))*2.4;
  }
  const turn=branch || Math.abs(b.lane)>8 ? 12 : 5.9;
  b.side+=(clamp(dx,-turn,turn)-b.side)*Math.min(1,dt*5);
  const obstacle=r.stage.obstacles[b.obstacle];
  if(obstacle && obstacle.s-s<.46*b.speed && b.cool<=0 &&
     (i*17 + b.obstacle*3)%13!==0 && Math.abs(obstacle.lane-b.lane)<obstacle.w*.5+1.6) {
    b.air=1;
    b.cool=1.17;
  }
  // Individual attacks, a final kick, and a small pace response to the pack.
  b.sprint=Math.sin(s*.032+i*2.1)>.3;
  const kick=s>r.stage.LENGTH-180 ? 1.65 : 0;
  // The two leaders trade attacks. The field settles into the player's sustained
  // pace, but never stops for a dismount or copies short bursts of speed.
  const attack=i<=2 ? 1.35+1.25*Math.sin(s/108+i*3) : 0;
  const pace=clamp((r.p.s+145)/(r.elapsed+5),27,31.2);
  const gapAdjust=clamp((r.p.s-s)*.115,s>r.stage.LENGTH-540?-1.65:-3.5,5.5);
  const target=26+(pace-26)*.67-i*.49;
  return (target+wave*1.75+(b.sprint?2.2:-1.15)+kick+gapAdjust+attack+(s<170?1.9:0))*r.stage.terrain(s,b.lane,r.broken);
}

export function advance(r,input,dt) {
  if(r.p.finished) return;
  const {stage,p,riders}=r;
  r.elapsed+=dt;
  r.events.length=0;
  r.cueTime-=dt;
  for(const b of riders) {
    if(b.finished || b.remote) continue;
    if(b.onFoot) {
      b.speed=b.air=b.jump=b.cool=b.stun=b.side=b.lean=0;
      b.sprint=false;
      r.jumpBuffer=0;
      r.draft=false;
      r.stamina=Math.min(100,r.stamina+dt*12);
      r.boost=0;
      b.s=Math.min(stage.LENGTH-.1,b.s);
      while(stage.obstacles[b.obstacle]?.s<=b.s) b.obstacle++;
      continue;
    }
    const {width}=stage.sample(b.s);
    const desired=b===p?human(r,b,input,dt):ai(r,b,dt,width);
    b.cool-=dt;
    b.stun-=dt;
    const acceleration=b===p && r.burst?28:b.speed<14?15:10;
    b.speed+=clamp((b.stun>0?11:desired)-b.speed,-dt*14,dt*acceleration);
    if(b===p) ride(r,b,input,dt);
    else {
      b.lane=clamp(b.lane+b.side*dt,.65-width,width-.65);
      b.lean=clamp(b.side/10,-1,1);
      b.s+=b.speed*dt;
      b.lane=stage.routeLane(b.s,b.lane,r.broken);
    }
    b.phase=(b.phase+dt*Math.min(19,b.speed*.49+4.85))%(2*Math.PI);
    if(b.air>0) {
      b.air=Math.max(0,b.air-dt);
      b.jump=8.8*b.air*(1-b.air);
      if(b.air===0 && b===p) {
        r.events.push('land');
        if(!r.lastClear) r.stamina=Math.max(0,r.stamina-5);
      }
    }
    while(b.obstacle<stage.obstacles.length && stage.obstacles[b.obstacle].s<=b.s) {
      const o=stage.obstacles[b.obstacle++];
      if(Math.abs(b.lane-o.lane)>o.w*.5+.42) continue;
      if(b.jump>=o.h*.87) {
        if(b===p) {
          r.lastClear=true;
          r.boost=1.45;
          r.charge=Math.min(1,r.charge+.2);
          r.clears++;
          say(r,'Clean jump',.95);
        }
      } else if(b.stun<=0) {
        b.stun=.63;
        b.speed*=.45;
        if(b===p) {
          r.knocks++;
          r.boost=0;
          say(r,'Stumble',.9);
        }
      }
    }
    if(b.s>=stage.LENGTH) {
      b.finished=r.elapsed-(b.s-stage.LENGTH)/b.speed;
      b.s=stage.LENGTH;
    }
  }
  // Push apart at the shoulder. Keep an open passing lane even on the bridge.
  for(let i=0;i<riders.length;i++) for(let j=0;j<i;j++) {
    const a=riders[i],b=riders[j],gap=Math.abs(a.s-b.s),dx=a.lane-b.lane;
    if(a.remote || b.remote || gap>=2.4 || Math.abs(dx)>=1.4 || a.finished || b.finished || a.onFoot || b.onFoot || a.jump>1 || b.jump>1) continue;
    const push=Math.sign(dx || 1)*Math.min((1.4-Math.abs(dx))*.5,dt*3.7);
    a.lane+=push*(b===p?1.65:1);
    b.lane-=push*(b===p?.35:1);
  }
  r.place=1+riders.filter(a=>a!==p && (a.s>p.s || (a.finished && a.finished<p.finished))).length;
}
