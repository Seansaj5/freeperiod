import * as T from '../../lib/three.module.min.js';
import * as stage from './world.js';
import {createRider} from './rider.js';
import {newRace,advance,mounts,rivals,clock,ordinal,clamp,remount,bounty,STAGE_KM} from './race.js';
import {createAction} from './action.js';
import {turnHint,angleError} from './steering.js';
import {controls} from './controls.js';
import {effects} from './effects.js';
import {drawLogo} from './brand.js';
import {soundscape} from './audio.js';
import * as store from '../../fp/store.js';
import {userKey,onChange} from '../../fp/session.js';

const $=id=>document.getElementById(id);
const setText=(id,value)=>{
  const el=$(id);
  if(el.textContent!==String(value)) el.textContent=value;
};
const canvas=$('view');
const mobile=matchMedia('(pointer:coarse)').matches;
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const key=()=> 'fp.dustRun.1.'+(userKey()?'user.'+userKey():'guest');
const audio=soundscape();
let muted=store.get('fp.dustRun.muted')==='1';
function setMute(value){
  muted=value;
  audio.mute(value);
  $('sound').setAttribute('aria-label',value?'Enable sound':'Mute sound');
  $('sound').querySelector('use').setAttribute('href',value?'#muted':'#volume');
}
setMute(muted);

let dirty=true;
let mode='loading',beforeHelp='title',previous='race',elapsed=0,countdown=0,accum=0;
let scene,camera,renderer,world,fill,fx,actors,ratio,portrait;
function records(){
  const saved=store.json(key(),{});
  const count=n=>Number.isSafeInteger(n)&&n>0?n:0;
  return {mount:count(saved.mount),
    best:saved.course===2&&Number.isFinite(saved.best)&&saved.best>0?saved.best:0,
    beachBest:saved.course===2?saved.beachBest:saved.best,course:2,
    place:count(saved.place),races:count(saved.races),wins:count(saved.wins)};
}
let account=key(),stats=records();
let mount=Number.isInteger(stats.mount) && mounts[stats.mount]?stats.mount:0;
let race=newRace(stage,mount);
let combat=null,slot=1,hitFlash=0,footBlend=0;
const controlsUI=controls(canvas,()=>mode==='race',()=>race.p.onFoot,equip);
function equip(value){
  if(!race.p.onFoot)return;
  slot=value;
  audio.play('select');
  for(const el of $('belt').children) el.setAttribute('aria-pressed',Number(el.dataset.input)===slot);
  const attack=document.querySelector('[data-input=attack]');
  attack.querySelector('span').textContent=['Punch','Fire','Toss'][slot-1];
  attack.querySelector('use').setAttribute('href',['#fist','#star','#burst'][slot-1]);
}
function clear(){controlsUI.clear()}
function endCombat(){
  combat?.dispose();
  combat=null;
  footBlend=hitFlash=0;
  $('hud').className='';
}
function modeTo(next){
  mode=next;
  dirty=true;
  clear();
  document.body.dataset.mode=mode;
  document.activeElement?.blur();
  if(next!=='race') audio.ride(race,false);
}
function unsupported(message){
  modeTo('unsupported');
  if(message) setText('failure',message);
}

function createPlayer(){
  return createRider({mount,coat:mounts[mount].coat,hat:0xffc269,skin:0xd78b5c,hair:0x301d25,shirt:0x166d80,seed:0,detail:'high'});
}
function choose(step=0){
  if(step){
    mount=(mount+step+mounts.length)%mounts.length;
    scene.remove(actors[0].root);
    actors[0].dispose?.();
    actors[0]=createPlayer();
    dirty=true;
    scene.add(actors[0].root);
    stats.mount=mount;
    store.setJson(key(),stats);
    audio.play('select');
  }
  setText('horse',mounts[mount].name);
  setText('trait',mounts[mount].trait);
}
function home(){
  endCombat();
  choose();
  $('pb').hidden=!(stats.best>0);
  if(stats.best>0) setText('pb','★  Best  '+clock(stats.best));
  modeTo('title');
}
function start(){
  endCombat();
  race=newRace(stage,mount);
  slot=1;
  combat=createAction(scene,stage,race,actors[0]);
  accum=0;
  countdown=3;
  setText('count','3');
  modeTo('countdown');
  audio.play('count');
}
function pause(){
  if(mode==='pause') modeTo(previous);
  else if(mode==='race'||mode==='countdown'){
    previous=mode;
    modeTo('pause');
  }
}
function help(){
  beforeHelp=mode;
  modeTo('help');
}
function finish(){
  endCombat();
  const t=race.p.finished;
  const pb=!(stats.best>0) || t<stats.best;
  stats.best=pb?t:stats.best;
  stats.place=Math.min(stats.place||8,race.place);
  stats.races=(stats.races||0)+1;
  stats.wins=(stats.wins||0)+Number(race.place===1);
  const stored=store.setJson(key(),stats);
  setText('result',ordinal(race.place)+' place');
  setText('medal',!stored?'Record this session only':pb?'★  Personal record  ★':mounts[mount].name+'  ★  30 km');
  setText('finalTime',clock(t));
  setText('best',clock(stats.best));
  setText('clears',race.clears);
  setText('kos',race.bounties);
  modeTo('finish');
  audio.play('finish');
}

function input(){
  const bind=(id,fn)=>$(id).addEventListener('click',fn);
  bind('prev',()=>choose(-1));
  bind('next',()=>choose(1));
  bind('start',start);
  bind('pause',pause);
  bind('resume',pause);
  bind('guide',help);
  bind('how',help);
  bind('back',()=>modeTo(beforeHelp));
  document.querySelectorAll('.home').forEach(el=>el.addEventListener('click',home));
  document.querySelectorAll('.retry').forEach(el=>el.addEventListener('click',start));
  function toggleSound(){
    setMute(!muted);
    if(!muted){ audio.unlock();audio.play('select') }
    store.set('fp.dustRun.muted',Number(muted));
  }
  bind('sound',toggleSound);
  addEventListener('pointerdown',audio.unlock,{passive:true});
  const codes=['KeyA','KeyD','ArrowLeft','ArrowRight','KeyP','Escape','Enter','KeyM'];
  addEventListener('keydown',e=>{
    if(!codes.includes(e.code) || e.metaKey || e.ctrlKey || e.altKey) return;
    if((e.code==='Enter'||e.code==='Space') && e.target instanceof HTMLButtonElement && mode!=='race' && mode!=='countdown') return;
    e.preventDefault();
    if(e.repeat) return;
    audio.unlock();

    if(e.code==='KeyM') toggleSound();
    else if(mode==='help'){
      if(e.code==='Escape'||e.code==='Enter') modeTo(beforeHelp);
    }else if(e.code==='KeyP'||e.code==='Escape') pause();
    else if(e.code==='Enter'){
      if(mode==='finish'||mode==='title') start();
      else if(mode==='pause') pause();
    }else if(mode==='title'){
      if(['KeyA','ArrowLeft'].includes(e.code)) choose(-1);
      if(['KeyD','ArrowRight'].includes(e.code)) choose(1);
    }
  });
  const away=()=>{
    clear();
    if(mode==='race'||mode==='countdown') pause();
  };
  addEventListener('blur',away);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)away()});
  addEventListener('contextmenu',e=>e.preventDefault());
}

function resize(){
  dirty=true;
  const w=Math.max(innerWidth,1),h=Math.max(innerHeight,1);
  ratio=w/h;
  portrait=ratio<=1;
  renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.55:1.8,Math.sqrt(2350000/(w*h))));
  renderer.setSize(w,h,false);
  camera.aspect=ratio;
  camera.updateProjectionMatrix();
}
const {sin,cos}=Math;
function pose(b,title,dt){
  const {id}=b, actor=actors[id],root=actor.root,shadow=fx.shadows[id];
  if(!title && !id && mode!=='finish' && b.onFoot) {
    shadow.visible=false;
    return;
  }
  shadow.visible=root.visible=title?id===0:Math.abs(b.s-race.p.s)<148 && b.s>race.p.s-4 && !(b.finished&&id);
  if(!root.visible)return;
  const done=mode==='finish';
  if(done&&id) {root.visible=shadow.visible=false;return}
  const pos=stage.sample(title?-3:done?stage.LENGTH+7:b.s,title||done?0:b.lane);
  const jumpY=title||done?0:b.jump;
  root.position.set(pos.x,pos.y+jumpY+.035,pos.z);
  root.rotation.set(pos.pitch,title?-2.98:done?pos.yaw:id?pos.yaw-b.lean*.29:b.heading,0,'YXZ');
  const stopped=title||mode==='finish';
  actor.update(stopped?.25:dt,{
    speed:stopped?0:b.speed,phase:stopped?0:b.phase,jump:jumpY,lean:stopped?0:b.lean,
    sprint:!stopped&&(b.sprint||(!id&&race.burst>0)),time:elapsed,result:mode==='finish'&&!id?(race.place<=3?1:-1):0
  });
  shadow.position.set(pos.x,pos.y+.049,pos.z);
  shadow.rotation.copy(root.rotation);
  shadow.material.opacity=.47-jumpY*.13;
  if(!stopped && b.speed>5 && !b.jump && Math.random()<(id?.21:.86)*dt*60 && b.s-race.p.s<38) fx.puff(pos,b);
}

function titleCamera(){
  const yaw=(portrait?1.19:1.08)+(reduced.matches?0:sin(elapsed*.18)*.045);
  const dist=portrait?Math.max(8.74,3.85/ratio):Math.max(innerHeight<480?6.17:5.83,8.97/ratio);
  camera.fov=portrait?54:44;
  camera.position.set(sin(yaw)*dist,1.32,3+cos(yaw)*dist);
  camera.lookAt(0,1.66,3);
  const w=innerWidth,h=innerHeight;
  camera.setViewOffset(w,h,w*(portrait?-.04:-.224),h*(portrait?-.132:.086),w,h);
}
function finishCamera(){
  const pos=stage.sample(stage.LENGTH+7);
  const tall=portrait && innerHeight>=740;
  const dist=portrait?(tall?10.9:7):Math.max(5.9,8.6/ratio);
  camera.fov=44;
  camera.position.set(pos.x-dist*.77,pos.y+1.32,pos.z-dist*.64);
  camera.lookAt(pos.x,pos.y+1.67,pos.z);
  camera.setViewOffset(innerWidth,innerHeight,innerWidth*(portrait?-.025:-.23),innerHeight*(tall?.235:0),innerWidth,innerHeight);
}
function chaseCamera(){
  const p=race.p;
  const pos=stage.sample(p.s,p.lane);
  const turn=stage.sample(p.s+16,p.lane);
  const t=reduced.matches?0:clamp((p.speed-19)/13,0,1);
  const delta=p.onFoot?0:clamp(angleError(p.s,p.heading),-.87,.87);
  const yaw=pos.yaw+(turn.yaw-pos.yaw)*.32*(1-footBlend)+delta*.42;
  const dist=(portrait?9.8:8.5)+t*.48;
  const height=(portrait?4.49:4.15)+footBlend*1.05;
  const lift=p.jump*.42;
  const shake=reduced.matches?0:Math.max(0,p.stun)*.13;
  camera.clearViewOffset();
  camera.fov=(portrait?65:56)+t*6+footBlend*4;
  camera.updateProjectionMatrix();
  camera.position.set(pos.x+sin(yaw)*dist+shake*sin(elapsed*44),pos.y+height-dist*Math.tan(pos.pitch)+lift+shake*cos(elapsed*62),pos.z+cos(yaw)*dist);
  // Keep the camera on the near side of fences while the horse turns in from the rail.
  const trail=stage.sample(p.s-dist);
  const across=(camera.position.x-trail.x)*cos(trail.yaw)-(camera.position.z-trail.z)*sin(trail.yaw);
  const correction=clamp(across,1-trail.width,trail.width-1)-across;
  camera.position.x+=correction*cos(trail.yaw);
  camera.position.z-=correction*sin(trail.yaw);
  const ahead=9-footBlend*5.8;
  camera.lookAt(pos.x-sin(yaw)*ahead,pos.y+2.1+ahead*Math.tan(pos.pitch)+lift-footBlend*.73,pos.z-cos(yaw)*ahead);
}
function render(dt){
  const title=mode==='title'||(mode==='help'&&beforeHelp==='title');
  fill.intensity=title?.98:.28;
  if(title) titleCamera();
  else if(mode==='finish') finishCamera();
  else chaseCamera();
  world.update(title?-3:race.p.s,elapsed,camera);
  for(const rider of race.riders) pose(rider,title,dt);
  fx.update(dt,camera,title||mode==='finish');
  renderer.render(scene,camera);
}

function hud(){
  const r=race,p=r.p;
  const progress=p.s/stage.LENGTH;
  setText('time',clock(r.elapsed));
  setText('rank',r.place);
  setText('suffix',ordinal(r.place).slice(1));
  setText('km',(progress*STAGE_KM).toFixed(1)+' / '+STAGE_KM+' km');
  setText('zone',stage.sample(p.s).zone);
  $('dot').style.left=progress*100+'%';
  $('completed').style.transform='scaleX('+progress+')';
  const state=combat.state;
  $('hud').classList.toggle('foot',p.onFoot);
  $('hud').classList.toggle('hit',hitFlash>0&&!reduced.matches);
  $('hud').classList.toggle('flare',!p.onFoot&&r.burst>0&&!reduced.matches);
  $('toggle').querySelector('span').textContent=p.onFoot?'Ride':'Dismount';
  if(p.onFoot) {
    setText('hp',Math.ceil(state.hp));
    setText('foes',state.foes===1?'1 outlaw':state.foes+' outlaws');
    setText('earned',r.bank?'★  +'+r.bank+'s boost':state.guard?'Guarding':'');
    $('life').style.transform='scaleX('+state.hp/100+')';
    setText('ammo',state.recharge>0?'Ready '+state.recharge.toFixed(1):state.clips+' / '+state.ammo);
    setText('sticks','× '+state.sticks);
    setText('combo',state.combo?'× '+state.combo:'Combo');
    setText('cue',state.knock?'Get up  '+state.knock.toFixed(1):state.cueTime>0?state.cue:'');
    setText('warning',p.s>stage.LENGTH-1?'Remount to finish':'');
    document.querySelector('[data-input=dodge]').classList.toggle('cool',state.dodgeCD>0);
    return;
  }
  const nearest=r.riders.filter(a=>a!==p && (r.place===1||a.s>p.s))
    .sort((a,b)=>Math.abs(a.s-p.s)-Math.abs(b.s-p.s))[0];
  $('leader').hidden=!nearest;
  if(nearest){
    $('leader').style.left=clamp(nearest.s/stage.LENGTH*100,0,100)+'%';
    const diff=Math.abs(nearest.s-p.s);
    const seconds=nearest.finished?r.elapsed-nearest.finished:diff/Math.max(14,p.speed,nearest.speed);
    const name=rivals[nearest.id-1].name;
    setText('gap',r.elapsed<4?'':seconds<.07?'Neck and neck':name+'  ·  '+seconds.toFixed(1)+'s '+(nearest.s>p.s?'ahead':'behind'));
  }
  setText('speed',Math.round(p.speed*2.25));
  setText('reserve',Math.ceil(r.stamina)+'%');
  $('energy').style.transform='scaleX('+r.stamina/100+')';
  $('energy').style.background=r.stamina<24||r.winded?'#f44a21':'';
  setText('speedState',p.offRoad?'Off road':r.burst?'Boosting':r.winded?'Recovering':r.ground>1?'Shortcut':r.ground<1?'Rough':r.draft?'Drafting':p.sprint?'Sprinting':'');
  const boost=$('boost');
  boost.classList.toggle('active',r.burst>0);
  boost.classList.toggle('ready',!r.burst&&r.charge>=1);
  boost.querySelector('span').textContent=r.burst?r.burst.toFixed(1)+'s':r.charge>=1?'Boost':Math.floor(r.charge*100)+'%';
  boost.querySelector('i').style.transform='scaleX('+r.charge+')';
  const hint=turnHint(r);
  const turn=$('turn');
  turn.hidden=!hint||mode!=='race';
  turn.classList.toggle('left',hint==='Left');
  turn.classList.toggle('alert',p.offRoad);
  turn.querySelector('span').textContent=hint;
  const camp=stage.checkpoints.some(c=>c-p.s<68&&c-p.s>-20);
  const route=stage.split(p.s+65);
  const choice=route && !stage.split(p.s);
  const cue=p.blocked?'Steer '+hint:camp?'Outlaw camp · Dismount':r.cueTime>0?r.cue:choice?route.side===1?'Fast trail →':'← Fast trail':progress>29/30?'Final kilometre':'';
  setText('cue',cue);
  const ob=stage.obstacles[p.obstacle];
  const gap=ob?(ob.s-p.s)/Math.max(p.speed,1):Infinity;
  const danger=ob && Math.abs(ob.lane-p.lane)<ob.w*.5+.42 && p.air<=0 && p.cool<.14;
  setText('warning',danger&&gap<.88&&gap>.08?'Jump!':'');
  $('hint').hidden=r.elapsed>12;
}
function tick(dt){
  if(mode==='countdown'){
    const prev=Math.ceil(countdown);
    countdown-=dt;
    if(countdown<=0){
      mode='race';
      document.body.dataset.mode='race';
      setText('count','Go!');
      audio.play('go');
    }else if(Math.ceil(countdown)<prev){
      setText('count',Math.ceil(countdown));
      audio.play('count');
    }
  }
  if(mode==='race'){
    accum+=dt;
    while(accum>=1/90){
      const action=controlsUI.poll(slot);
      const p=race.p;
      action.yaw=stage.sample(p.s).yaw;
      // No midair dismount. Keep the next ground action immediately available.
      if(action.toggle && p.air>0) action.toggle=false;
      const before=p.onFoot;
      combat.step(1/90,action);
      const state=combat.state;
      for(const event of state.events){
        audio.play(event);
        if(event==='ko') bounty(race);
        if(event==='hurt') hitFlash=.2;
      }
      p.onFoot=state.onFoot;
      if(before!==p.onFoot) {
        clear();
        if(p.onFoot) equip(slot);
        else remount(race);
      }
      hitFlash-=1/90;
      const blend=Number(p.onFoot);
      footBlend=reduced.matches?blend:footBlend+clamp(blend-footBlend,-.028,.028);
      advance(race,action,1/90);
      accum-=1/90;
      for(const event of race.events) audio.play(event);
      if(race.p.finished){ finish();return }
    }
    if(race.elapsed>.72) setText('count','');
    audio.ride(race,true);
  }
  if(mode==='race'||mode==='countdown') hud();
}
let last=0;
function frame(now=performance.now()){
  if(mode==='unsupported') return;
  requestAnimationFrame(frame);
  if(document.hidden) {last=now;return}
  const active=mode==='race'||mode==='countdown';
  if(!active && !dirty && (mode!=='title' || reduced.matches || now-last<1000/24-.5)) return;
  dirty=false;
  const dt=Math.min(.1,(now-last)/1000);
  last=now;
  if(mode!=='pause'&&mode!=='help') elapsed+=dt;
  tick(dt);
  render(dt);
}
function boot(){
  drawLogo($('logo'));
  scene=new T.Scene();
  camera=new T.PerspectiveCamera(52,1,.09,850);
  try{
    renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  }catch{ unsupported();return }
  canvas.addEventListener('webglcontextlost',()=>unsupported('Graphics connection lost. Reload to return to the trail.'));
  resize();
  addEventListener('resize',resize);
  addEventListener('pageshow',()=>dirty=true);
  document.addEventListener('visibilitychange',()=>dirty=true);
  world=stage.createWorld(scene,{mobile,quality:mobile?.7:1});
  fill=new T.DirectionalLight(0xffede3,1);
  fill.position.set(38,21,50);
  scene.add(fill);
  actors=[createPlayer(),...rivals.map(createRider)];
  for(const a of actors) scene.add(a.root);
  fx=effects(scene,mobile);
  input();
  onChange(()=>{
    if(key()===account) return;
    account=key();
    stats=records();
    if(mode==='title') home();
  });
  home();
  frame();
}
boot();
