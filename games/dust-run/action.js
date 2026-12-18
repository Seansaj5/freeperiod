import {actionView} from './action-view.js';

const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const distance=(a,b)=>Math.hypot(a.s-b.s,a.lane-b.lane);
const copy=({s,lane})=>({s,lane});
const tick=(v,dt)=>Math.max(0,v-dt);
const ease=t=>t*t*(3-2*t);
const strikes=['jab','hook','kick'];
const powers=[15,20,30];
const SEAT_TIME=.38;
const TELL=.55;

function fighter(pos,id) {
  return {...pos,id,hp:id?60:100,angle:id?Math.PI:0,speed:0,stun:0,hurt:0,
    pushS:0,pushX:0,move:'',motion:0,moveTime:0,duration:0,charge:0,guard:false,down:0,
    wait:.52*id,turns:0,warning:0,fade:0};
}

function animate(a,move,duration){
  a.move=move;
  a.duration=a.moveTime=duration;
  a.motion=0;
}

function face(a,other,dt){
  const target=Math.atan2(a.lane-other.lane,other.s-a.s);
  const d=target-a.angle;
  a.angle+=Math.atan2(Math.sin(d),Math.cos(d))*Math.min(dt*24,1);
}

function shove(a,origin,force){
  const d=Math.max(.01,distance(a,origin));
  a.pushX=(a.lane-origin.lane)/d*force;
  a.pushS=(a.s-origin.s)/d*force;
}

// The fixed-step rules also run without a renderer. All horizontal distances
// use the course's longitudinal and lateral coordinates, including on bends.
export function createAction(scene,stage,race,playerRig){
  const p=race.p, hero=fighter(p,0), horse=copy(p);
  const state={
    onFoot:false,hp:100,ammo:18,clips:6,recharge:0,sticks:3,knock:0,guard:false,
    hits:0,kos:0,combo:0,foes:0,dodgeCD:0,nearest:Infinity,horseDistance:0,
    cue:'',cueTime:0,events:[],opponents:[],slot:1,seat:0,time:0,target:null,brokenId:null,counter:0,
  };
  const view=scene?actionView(scene,stage,playerRig):null;
  const camps=stage.checkpoints.map(s=>({s,crew:[]}));
  let active=null,wait=0,chain=0,invulnerable=0,rest=0,parry=0,away=0;
  let seat=null,attack=null,dodge=null,pop=null,queued='',buffer=0;

  function cue(text,duration=.72){
    state.cue=text;
    state.cueTime=duration;
  }
  function event(name){state.events.push(name)}
  function bounds(a){
    a.s=clamp(a.s,0,stage.LENGTH-.15);
    const edge=stage.sample(a.s).width-.88;
    a.lane=stage.routeLane(a.s,clamp(a.lane,-edge,edge),race.broken);
  }
  function move(a,ds,dx,dt){
    const d=Math.hypot(ds,dx);
    a.speed=d/dt;
    a.s+=ds;
    a.lane+=dx;
    bounds(a);
  }
  function updateActor(a,dt){
    a.stun=tick(a.stun,dt);
    a.hurt=tick(a.hurt,dt*3.9);
    a.moveTime=tick(a.moveTime,dt);
    if(!a.moveTime) {a.motion=0;a.move=''}
    else a.motion=1-a.moveTime/a.duration;
    a.speed=0;
    if(Math.abs(a.pushS)+Math.abs(a.pushX)>.02) {
      a.s+=a.pushS*dt;
      a.lane+=a.pushX*dt;
      const friction=Math.exp(-9*dt);
      a.pushS*=friction;
      a.pushX*=friction;
      bounds(a);
    }
  }
  function patrol(camp) {
    if(!camp.crew.length) {
      camp.crew=[[-3,-6],[1,5],[4,8]].map(([ds,lane],i)=>fighter({s:camp.s+ds,lane},i+1));
    }
    return camp.crew;
  }
  function challenge(center=hero){
    // Scatter the challengers ahead, even on a narrow bridge or at the finish.
    const count=active?3:2;
    const side=center.lane>0?-1:1;
    state.opponents=Array.from({length:count},(_,i)=>{
      const a=fighter({s:hero.s+[5.4,8.1,9.2][i],lane:center.lane+side*[1.02,-2.24,3.6][i]},i+1);
      bounds(a);
      if(distance(a,hero)<2) a.lane=hero.lane+(hero.lane>0?-3:3);
      return a;
    });
    if(active) active.crew=state.opponents;
  }
  function onRoad(){
    const camp=camps.find(c=>c.s-p.s<106&&c.s-p.s> -54);
    if(active!==camp){
      active=camp;
      state.opponents=camp?patrol(camp):[];
    }
  }
  function dismount(){
    if(p.air>0||p.jump>0){cue('Land first');return}
    state.onFoot=true;
    state.combo=0;
    state.seat=1;
    wait=buffer=0;
    queued='';
    Object.assign(hero,copy(p),{angle:0,pushS:0,pushX:0,moveTime:0});
    Object.assign(horse,copy(p),{angle:(p.heading??stage.sample(p.s).yaw)-stage.sample(p.s).yaw,speed:0});
    const side=p.lane>0?-1:1;
    const end={s:hero.s+.45,lane:hero.lane+side*1.92};
    bounds(end);
    seat={mount:false,start:copy(hero),end,t:0};
    const nearby=state.opponents.some(a=>a.hp>0&&distance(a,hero)<18);
    // A cleared checkpoint stays cleared; a fresh stop can still attract a
    // roaming pair without recreating the three checkpoint rewards.
    if(active && !state.opponents.some(a=>a.hp))active=null;
    if(!active || (!nearby && state.opponents.every(a=>a.hp>0))) challenge(end);
    else if(!nearby) {
      for(const a of state.opponents) if(a.hp>0) {
        a.s=hero.s+4+a.id;
        a.lane=hero.lane+(a.id%2?1:-1)*a.id;
        bounds(a);
      }
    }
    away=0;
    event('off');
  }
  function beginMount(){
    state.guard=hero.guard=false;
    horse.speed=0;
    queued='';
    dodge=attack=null;
    hero.pushX=hero.pushS=hero.moveTime=0;
    seat={mount:true,start:copy(hero),end:copy(horse),t:0};
  }
  function transition(dt){
    seat.t=Math.min(1,seat.t+dt/SEAT_TIME);
    const k=ease(seat.t);
    state.seat=seat.mount?k:1-k;
    hero.s=seat.start.s+(seat.end.s-seat.start.s)*k;
    hero.lane=seat.start.lane+(seat.end.lane-seat.start.lane)*k;
    hero.angle*=1-10*dt;
    if(seat.t<1)return;
    if(seat.mount){
      state.onFoot=false;
      state.seat=0;
      state.cueTime=0;
      state.combo=0;
      if(pop)finishPop();
      if(!active)state.opponents=[];
      else for (const a of state.opponents) {
        a.fade=a.moveTime=a.hurt=a.warning=a.charge=a.speed=0;
        a.move='';
        a.guard=false;
      }
      event('mount');
    }
    seat=null;
  }
  function closest(reach=Infinity,front=false,origin=hero){
    let target=null;
    for(const a of state.opponents){
      if(!a.hp) continue;
      const d=distance(origin,a);
      if(front && a.s<hero.s-.25 && d>2.5) continue;
      if(d<reach){reach=d;target=a}
    }
    return target;
  }
  function damage(a,power,from,kind) {
    if(!a.hp)return;
    if(a.guard&&kind==='jab'){
      event('guard');
      view?.burst(a,'block');
      cue('Blocked');
      a.guard=false;
      a.wait=.18;
      return;
    }
    a.hp=Math.max(0,a.hp-power);
    a.warning=a.charge=0;
    a.hurt=1;
    a.stun=kind==='kick'?.67:.27;
    a.moveTime=0;
    shove(a,from,a.hp?(kind==='kick'?10:2.5):13);
    state.hits++;
    event('hit');
    view?.burst(a,a.hp?'hit':'win');
    if(!a.hp) {
      state.kos++;
      a.fade=.85;
      event('ko');
      cue('Knockout!',.95);
    }
  }
  function hurt(a){
    if(state.knock||invulnerable>0||seat||dodge)return;
    if(hero.guard){
      const perfect=parry>0;
      event('guard');
      if(perfect)state.counter=.92;
      cue(perfect?'Parry · Strike now!':'Guard');
      a.stun=perfect?1.16:.36;
      a.hurt=1;
      shove(a,hero,perfect?11:4);
      view?.burst(hero,'block');
      return;
    }
    state.hp=Math.max(0,state.hp-12-2*a.id);
    hero.hurt=1;
    hero.stun=.18;
    invulnerable=.49;
    rest=4;
    state.combo=0;
    attack=null;
    shove(hero,a,6);
    view?.burst(hero,'hurt');
    event('hurt');
    if(!state.hp) {
      state.knock=1.5;
      event('down');
      cue('Getting back up…',1.5);
    }
  }
  function rival(a,dt){
    updateActor(a,dt);
    if(!a.hp){
      a.fade=tick(a.fade,dt);
      a.down=clamp((.85-a.fade)*3.2,0,1);
      return;
    }
    if(a.stun>0 || seat || state.knock>0) {
      a.guard=false;
      a.warning=a.charge=0;
      return;
    }
    face(a,hero,dt);
    const d=distance(a,hero);
    a.wait=tick(a.wait,dt);
    if(a.warning>0){
      a.warning=tick(a.warning,dt);
      a.charge=1-a.warning/TELL;
      if(!a.warning){
        a.charge=0;
        a.wait=.92+.13*a.id;
        a.turns++;
        animate(a,a.turns%3?'hook':'kick',.33);
        if(d<2.22)hurt(a);
        else view?.burst(a,'miss');
      }
      return;
    }
    a.guard=a.wait>.48 && a.turns%2===1 && d<2.8 && !a.moveTime;
    if(!a.wait && d<1.83){
      a.warning=TELL;
      return;
    }
    const laneGap=a.lane-hero.lane;
    const side=Math.sign(laneGap)||1;
    const sidestep=a.guard?1.04:.72;
    let x=-laneGap+side*(sidestep+.23*Math.sin(state.time*2+a.id));
    let z=hero.s-a.s+(a.guard?1.86:1.07);
    for(const other of state.opponents) {
      if(other===a||!other.hp)continue;
      const sep=distance(a,other);
      if(sep<1.32) {
        x+=((a.lane-other.lane)||.1)*(1.32-sep)*3.1;
        z+=(a.s-other.s)*(1.32-sep)*2.7;
      }
    }
    const factor=dt*Math.min(4,(3.64+.47*a.id)/Math.max(.1,Math.hypot(x,z)));
    move(a,z*factor,x*factor,dt);
  }

  // Racers never enter either target list. A mounted rider can only hit scenery.
  function bullseye(){
    return stage.targets.find(t=>!(race.broken & (1<<t.id)) &&
      t.s>p.s-2 && t.s<p.s+82 && distance(p,t)<83) || null;
  }
  function breakTarget(id,remote=false){
    const t=stage.targets.find(t=>t.id===id);
    if(!t || race.broken & (1<<id))return;
    race.broken|=1<<id;
    if(!remote) state.brokenId=id;
    if(Math.abs(t.s-p.s)<130){
      view?.burst(t,'pop');
      cue(t.fork?'Shortcut closed!':'Rubble on the trail!',1.45);
      if(!remote)event('hit');
    }
  }
  function startAttack(command){
    const melee=command==='attack'||command==='kick';
    const mark=!melee && bullseye();
    const a=mark || (state.onFoot && closest(melee?2.9:22,!melee));
    if(melee){
      const kick=command==='kick';
      state.combo=kick?0:state.combo%3+1;
      chain=1;
      const index=kick?2:state.combo-1;
      const counter=state.counter>0;
      state.counter=0;
      wait=kick?.62:index===2?.48:.296;
      animate(hero,strikes[index],wait);
      attack={delay:wait*.29,index,counter};
      cue(counter?'Counter!':['Jab','Hook','Kick'][index],wait);
      event('punch');
    } else if(command==='shot'){
      if(!state.ammo){cue('Empty');event('empty');wait=.51;return}
      if(state.recharge>0)return;
      state.ammo--;
      state.clips--;
      if(!state.clips&&state.ammo) state.recharge=1.25;
      wait=.28;
      animate(hero,'shot',wait);
      event('shot');
      view?.trail(hero,a||{s:hero.s+32,lane:hero.lane},state.onFoot);
      if(mark)breakTarget(mark.id);
      else if(a)damage(a,25,hero,'star');
    } else {
      if(!state.sticks){cue('No tosses left');event('empty');wait=.5;return}
      state.sticks--;
      wait=.68;
      animate(hero,'toss',wait);
      event('toss');
      const end=a?copy(a):{s:hero.s+(state.onFoot?6:26),lane:hero.lane};
      if(!mark)bounds(end);
      pop={...end,start:copy(hero),time:0,mark,foot:state.onFoot};
    }
    if(a)face(hero,a,.04);
  }
  function queue(input){
    const slot=input.slot||1;
    if(slot!==state.slot)queued='';
    state.slot=slot;
    const command=input.kick?'kick':input.toss?'toss':input.shot?'shot':input.attack?'attack':'';
    if(!command)return;
    queued=command;
    buffer=seat ? .49 : command==='toss' ? .36 : .11;
  }
  // Resolve a pending pop before the player's bounty is cashed on remount.
  function finishPop(){
    event('pop');
    if(pop.mark)breakTarget(pop.mark.id);
    else view?.burst(pop,'pop');
    if(pop.foot)for(const a of state.opponents)if(distance(a,pop)<5.85)damage(a,70,pop,'pop');
    pop=null;
  }
  function footInput(dt,input) {
    const f=input.forward||0,r=input.right||0;
    const norm=Math.max(1,Math.hypot(f,r));
    const focus=closest();
    if(input.dodge && !state.dodgeCD && !hero.stun) {
      state.dodgeCD=1.05;
      const length=Math.hypot(f,r);
      dodge=length>.1?{x:r/length,z:f/length}:{x:0,z:-1};
      attack=null;
      animate(hero,'dodge',.32);
      event('dodge');
      view?.burst(hero,'miss');
    }
    if(hero.move!=='dodge')dodge=null;
    if(input.guard&&!hero.guard)parry=.18;
    hero.guard=state.guard=!!(input.guard&&!dodge&&!hero.stun&&!attack);
    if(!wait && buffer>0 && queued && !hero.guard && !dodge && !hero.stun){
      startAttack(queued);
      queued='';
    }
    if(attack){
      attack.delay-=dt;
      if(attack.delay<=0){
        const a=closest(attack.counter?3.7:attack.index===2?2.9:2.46);
        if(a)damage(a,attack.counter?60:powers[attack.index],hero,strikes[attack.index]);
        attack=null;
      }
    }
    if(dodge){
      const speed=15.2*Math.sin(Math.PI*(.12+hero.motion*.84));
      move(hero,dodge.z*speed*dt,dodge.x*speed*dt,dt);
    }else{
      const speed=hero.stun?0:hero.guard?2.65:hero.moveTime?3.3:6.35;
      let ds=f*speed/norm, dx=r*speed/norm;
      if((input.attack||hero.guard||hero.moveTime||!r&&!f)&&focus) {
        face(hero,focus,dt);
        if(input.attack&&!f&&!r && distance(hero,focus)>1.35 && distance(hero,focus)<3.8) {
          ds=2.9*Math.cos(hero.angle);
          dx=-2.9*Math.sin(hero.angle);
        }
      } else if(f||r)face(hero,{s:hero.s+f,lane:hero.lane+r},dt);
      move(hero,ds*dt,dx*dt,dt);
    }
  }
  function follow(dt){
    const edge=stage.sample(hero.s).width-1;
    let side=horse.lane>hero.lane ? 1 : -1;
    if(Math.abs(hero.lane+side*2.6)>edge)side=-side;
    const target={s:hero.s-.6,lane:hero.lane+side*2.77};
    const gap=distance(horse,target);
    horse.speed=0;
    if(gap>.28){
      const speed=Math.min(8.2,gap*2.91);
      const ds=(target.s-horse.s)*speed/gap,dx=(target.lane-horse.lane)*speed/gap;
      move(horse,ds*dt,dx*dt,dt);
    }
    horse.angle*=Math.exp(-3*dt);
  }
  function step(dt,input={}){
    state.events.length=0;
    state.brokenId=null;
    state.counter=tick(state.counter,dt);
    state.time+=dt;
    state.cueTime=tick(state.cueTime,dt);
    if(state.recharge){
      state.recharge=tick(state.recharge,dt);
      if(!state.recharge){state.clips=6;event('reload')}
    }
    state.dodgeCD=tick(state.dodgeCD,dt);
    rest=tick(rest,dt);
    if(!rest&&state.hp<100)state.hp=Math.min(100,state.hp+dt*6);
    if(!state.onFoot) onRoad();
    if(input.toggle&&!state.knock&&!seat){
      if(state.onFoot)beginMount();
      else dismount();
    }
    if(state.onFoot){
      if(!seat?.mount)queue(input);
      updateActor(hero,dt);
      wait=tick(wait,dt);
      buffer=tick(buffer,dt);
      invulnerable=tick(invulnerable,dt);
      chain=tick(chain,dt);
      parry=tick(parry,dt);
      if(!chain)state.combo=0;
      if(seat)transition(dt);
      else if(state.knock){
        state.knock=tick(state.knock,dt);
        hero.down=clamp(Math.min(1.5-state.knock,state.knock)*4,0,1);
        if(!state.knock){state.hp=100;invulnerable=1.25}
      } else footInput(dt,input);
      if(state.onFoot){
        for (const a of state.opponents)rival(a,dt);
        if(!seat)follow(dt);
      }
      p.s=hero.s;
      p.lane=hero.lane;
      p.heading=stage.sample(p.s).yaw+(state.onFoot?hero.angle:0);
      state.horseDistance=distance(hero,horse);
    }else{
      Object.assign(hero,copy(p));
      updateActor(hero,dt);
      queue(input);
      wait=tick(wait,dt);
      buffer=tick(buffer,dt);
      if(!wait && buffer && (queued==='shot' || queued==='toss')){
        startAttack(queued);
        queued='';
      }
      if(input.attack || input.kick)cue('Dismount to fight');
    }
    state.speed=hero.speed;
    state.angle=hero.angle;
    state.move=hero.move;
    state.motion=hero.motion;
    state.target=bullseye();
    if(pop){
      pop.time+=dt;
      if(pop.time>=.54)finishPop();
    }
    const nearest=closest(Infinity,false,state.onFoot?hero:p);
    state.nearest=nearest?distance(nearest,state.onFoot?hero:p):Infinity;
    if(state.onFoot&&!seat){
      away=!nearest||state.nearest>26?away+dt:0;
      if(away>7.5){active=null;challenge();away=0}
    }
    state.foes=0;
    for(const a of state.opponents)if(a.hp)state.foes++;
    view?.update(dt,state,hero,horse,pop);
  }
  return {state,step,breakTarget,dispose(){view?.dispose()}};
}
