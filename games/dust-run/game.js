import * as T from '../../lib/three.module.min.js';
import * as stage from './world.js';
import {createRider} from './rider.js';
import {newRace,advance,mounts,rivals,clock,ordinal,clamp} from './race.js';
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
  return {mount:count(saved.mount),best:Number.isFinite(saved.best)&&saved.best>0?saved.best:0,
    place:count(saved.place),races:count(saved.races),wins:count(saved.wins)};
}
let account=key(),stats=records();
let mount=Number.isInteger(stats.mount) && mounts[stats.mount]?stats.mount:0;
let race=newRace(stage,mount);
const keys=new Set(), touches=new Map();
let jump=false;
function clear(){
  keys.clear();
  touches.clear();
  jump=false;
  document.querySelectorAll('.held').forEach(el=>el.classList.remove('held'));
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
  choose();
  $('pb').hidden=!(stats.best>0);
  if(stats.best>0) setText('pb','★  Best  '+clock(stats.best));
  modeTo('title');
}
function start(){
  race=newRace(stage,mount);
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
  const t=race.p.finished;
  const pb=!(stats.best>0) || t<stats.best;
  stats.best=pb?t:stats.best;
  stats.place=Math.min(stats.place||8,race.place);
  stats.races=(stats.races||0)+1;
  stats.wins=(stats.wins||0)+Number(race.place===1);
  const stored=store.setJson(key(),stats);
  setText('result',ordinal(race.place)+' place');
  setText('medal',!stored?'Record this session only':pb?'★  Personal record  ★':mounts[mount].name+'  ★  15 km');
  setText('finalTime',clock(t));
  setText('best',clock(stats.best));
  setText('clears',race.clears);
  setText('knocks',race.knocks);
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
  const codes=['KeyA','KeyD','KeyW','KeyS','ShiftLeft','ShiftRight','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','KeyP','Escape','Enter','KeyM'];
  addEventListener('keydown',e=>{
    if(!codes.includes(e.code) || e.metaKey || e.ctrlKey || e.altKey) return;
    if((e.code==='Enter'||e.code==='Space') && e.target instanceof HTMLButtonElement && mode!=='race' && mode!=='countdown') return;
    e.preventDefault();
    if(e.repeat) return;
    audio.unlock();
    keys.add(e.code);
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
    }else if(mode==='race'&&e.code==='Space') jump=true;
  });
  addEventListener('keyup',e=>keys.delete(e.code));
  for(const el of document.querySelectorAll('[data-input]')){
    el.onpointerdown=e=>{
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      touches.set(e.pointerId,el.dataset.input);
      el.classList.add('held');
      if(el.dataset.input==='jump' && mode==='race') jump=true;
    };
    el.onlostpointercapture=el.onpointercancel=el.onpointerup=e=>{
      touches.delete(e.pointerId);
      el.classList.remove('held');
    };
  }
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
  shadow.visible=root.visible=title?id===0:Math.abs(b.s-race.p.s)<148 && b.s>race.p.s-4 && !(b.finished&&id);
  if(!root.visible)return;
  const done=mode==='finish';
  if(done&&id) {root.visible=shadow.visible=false;return}
  const pos=stage.sample(title?-3:done?stage.LENGTH+7:b.s,title||done?0:b.lane);
  const jumpY=title||done?0:b.jump;
  root.position.set(pos.x,pos.y+jumpY+.035,pos.z);
  root.rotation.set(pos.pitch,title?-2.98:done?pos.yaw:pos.yaw-b.lean*.29,0,'YXZ');
  const stopped=title||mode==='finish';
  actor.update(stopped?.25:dt,{
    speed:stopped?0:b.speed,phase:stopped?0:b.phase,jump:jumpY,lean:stopped?0:b.lean,
    sprint:!stopped&&b.sprint,time:elapsed,result:mode==='finish'&&!id?(race.place<=3?1:-1):0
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
  const yaw=pos.yaw*.66+turn.yaw*.34;
  const dist=(portrait?9.8:8.5)+t*.48;
  const height=portrait?4.49:4.15;
  const lift=p.jump*.42;
  const shake=reduced.matches?0:Math.max(0,p.stun)*.13;
  camera.clearViewOffset();
  camera.fov=(portrait?65:56)+t*6;
  camera.updateProjectionMatrix();
  camera.position.set(pos.x+sin(yaw)*dist+shake*sin(elapsed*44),pos.y+height-dist*Math.tan(pos.pitch)+lift+shake*cos(elapsed*62),pos.z+cos(yaw)*dist);
  camera.lookAt(pos.x-sin(yaw)*9,pos.y+2.1+9*Math.tan(pos.pitch)+lift,pos.z-cos(yaw)*9);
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
  setText('km',(progress*15).toFixed(1)+' / 15 km');
  setText('zone',stage.sample(p.s).zone);
  $('dot').style.left=progress*100+'%';
  $('completed').style.transform='scaleX('+progress+')';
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
  setText('speedState',r.winded?'Recovering':r.ground>1?'Shortcut':r.draft?'Drafting':p.sprint?'Sprinting':'');
  const choice=p.s>1418&&p.s<1530;
  const last=p.s>2800&&p.s<2860;
  const cue=r.cueTime>0?r.cue:choice?'← Fast trail left':last?'Final kilometre':'';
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
    const held=(pad,...codes)=>codes.some(k=>keys.has(k))||[...touches.values()].includes(pad);
    const action={
      steer:Number(held('right','KeyD','ArrowRight'))-Number(held('left','KeyA','ArrowLeft')),
      sprint:held('sprint','ShiftLeft','ShiftRight','KeyW','ArrowUp'),
      slow:held('slow','KeyS','ArrowDown')
    };
    while(accum>=1/90){
      advance(race,{...action,jump},1/90);
      jump=false;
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
  camera=new T.PerspectiveCamera(52,1,.09,720);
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
