import * as T from '../../lib/three.module.min.js';
import {createRider,createFighter} from './rider.js';
import {mounts,clock,clamp,ordinal} from './race.js';
import {openRoom} from './room.js';

const messages={
  4001:'That code is taken. Try creating another room.',
  4003:'Room full. Four riders are already in.',
  4004:'Room not found. Check the code with your host.',
  4005:'Race underway. Join after this race ends.',
  4006:'Your rider left the room. Join again for the next race.',
};
const letters='ABCDEFGHJKLMNPQRSTUVWXYZ';
function newCode(){
  return Array.from(crypto.getRandomValues(new Uint8Array(4)),n=>letters[n%letters.length]).join('');
}
function codeFrom(url){
  const params=url.searchParams;
  const raw=params.get('join')||params.get('dust')||params.get('room')||url.hash.match(/^#room=(?:dust-run\.)?([a-z]+)$/i)?.[1];
  return /^[A-Z]{4}$/i.test(raw||'')?raw.toUpperCase():'';
}
function report(room){
  if(parent!==window)parent.postMessage({type:'fp:room',room},location.origin);
}
function markup(){
  const dialog=document.createElement('dialog');
  dialog.id='onlineMenu';
  dialog.setAttribute('aria-labelledby','posseTitle');
  dialog.innerHTML=`
    <header>Dust Run &nbsp; ★ &nbsp; <span id="posseBanner">2–4 riders</span></header>
    <h2 id="posseTitle" tabindex="-1" autofocus>Multiplayer</h2>
    <div id="posseEntry">
      <label for="posseName">Rider name</label>
      <input id="posseName" autocapitalize="words" autocomplete="off" spellcheck="false" maxlength="14" placeholder="Optional">
      <button class="primary" id="posseCreate">Create room</button>
      <div class="posseRule">or join a room</div>
      <div class="posseJoinRow">
        <input id="posseCode" autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="4" aria-label="Four-letter room code" placeholder="Code">
        <button id="posseJoin">Join<svg><use href="#arrow"/></svg></button>
      </div>
    </div>
    <div id="posseShare" hidden>
      <button id="posseCopy"><svg viewBox="0 0 24 24"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M4 16H3V3h13v1"/></svg>Copy link</button>
    </div>
    <ol id="posseRiders" hidden></ol>
    <div id="posseStatus" role="status"></div>
    <button class="primary" id="posseStart" hidden>Start race</button>
    <button class="text" id="posseBack">Back</button>`;
  document.body.append(dialog);
  return dialog;
}

export function createPosse({scene,stage,onStart,onBack,onBreak,onResult}){
  const dialog=markup();
  const el=key=>dialog.querySelector('#posse'+key);
  const invite=codeFrom(new URL(location.href));
  const remotes=new Map();
  let mount=0,room=null,seat=-1,code='',socket=null;
  let timeout,lastSent=0;
  let active=null,done=false,recorded=false,broken=0;
  const countdown=()=>(room.startAt-socket.time())/1000;
  const send=data=>socket?.send(data);
  function panel(entry,share,title,banner,status){
    el('Entry').hidden=!entry;
    el('Share').hidden=!share;
    el('Riders').hidden=true;
    el('Title').textContent=title;
    el('Banner').textContent=banner;
    el('Status').textContent=status;
    el('Start').hidden=true;
    el('Back').textContent=entry?'Back':room?'Leave room':'Cancel';
    if(!dialog.open)dialog.showModal();
  }
  function menu(error=''){
    panel(true,false,'Multiplayer','2–4 riders',error||'Your horse · '+mounts[mount].name);
    if(error)el('Code').focus();
  }
  function board(){
    const host=room.host===seat;
    const riders=room.players.slice();
    const complete=riders.every(p=>p.left||p.finished);
    if(done){
      riders.sort((a,b)=>(a.finished||Infinity)-(b.finished||Infinity));
      const rank=riders.findIndex(p=>p.seat===seat)+1;
      if(!recorded && riders[rank-1].finished){
        recorded=true;
        onResult?.(rank,riders[rank-1].finished/1000);
      }
      const status=!complete?'Waiting for the other riders…':host?'':'Waiting for the host to reopen the room.';
      panel(false,false,riders[rank-1].finished?ordinal(rank)+' place':'Finish','Race results',status);
    }else{
      const status=riders.length===1?'Share the code or link to invite a rider.':host?'':'Waiting for the host to start.';
      panel(false,true,code,'Room code',status);
    }
    const list=el('Riders');
    list.hidden=false;
    list.replaceChildren();
    for(const p of riders){
      const li=document.createElement('li');
      const name=document.createElement('strong');
      const detail=document.createElement('span');
      name.textContent=p.name+(p.seat===seat?' (you)':'');
      detail.textContent=done?(p.finished?clock(p.finished/1000):p.left?'Left':'Racing'):
        (p.seat===room.host?'Host · ':'')+mounts[p.mount].name;
      li.append(name,detail);
      if(p.seat===seat)li.className='local';
      list.append(li);
    }
    el('Start').hidden=!host || (done?!complete:riders.length<2);
    el('Start').textContent=done?'Back to room':'Start race';
  }
  function clearRace(){
    for(const remote of remotes.values())remote.dispose();
    remotes.clear();
    active=null;
    broken=0;
    done=false;
    recorded=false;
  }
  function leave(){
    clearTimeout(timeout);
    clearRace();
    if(room)report(null);
    room=null;
    const old=socket;
    socket=null;
    old?.close();
    dialog.close();
  }
  function fail(reason){
    leave();
    // Restore the game behind the dialog if the connection failed mid-race.
    onBack();
    menu(reason);
  }
  function connect(create,retries=3){
    code=create?newCode():el('Code').value.trim().toUpperCase();
    if(!/^[A-Z]{4}$/.test(code))return menu('Enter the four letters of your room code.');
    panel(false,false,create?'Creating…':'Joining…','Multiplayer',code);
    const reject=reason=>{
      if(ws!==socket)return;
      if(reason===4001 && create && retries>0){
        leave();
        connect(true,retries-1);
      }else fail(messages[reason]||'Connection lost. Check your network and try again.');
    };
    const ws=openRoom(code,{create,name:el('Name').value.trim(),mount,reject,update(data){
      if(socket!==ws)return;
      if(data.t==='pose'){
        if(!done)remotes.get(data.seat)?.receive(data);
      }else if(data.t==='room'){
        clearTimeout(timeout);
        seat=data.seat;
        const previous=room;
        room=data.room;
        if(!room.startAt){
          if(previous?.startAt)clearRace();
          if(!previous || previous.startAt)report(code);
          return board();
        }
        if(!previous?.startAt || room.round!==previous.round){
          clearRace();
          report(null);
          dialog.close();
          onStart();
        }
        if(done)return board();
        for(const player of room.players){
          const remote=remotes.get(player.seat);
          if(!remote)continue;
          if(player.finished){
            remote.rider.finished=player.finished/1000;
            remote.rider.s=stage.LENGTH;
          }else if(player.left){
            active.riders=active.riders.filter(p=>p!==remote.rider);
            remote.dispose();
            remotes.delete(player.seat);
          }
        }
        const changes=room.broken&~broken;
        broken|=room.broken;
        for(let id=0;id<16;id++)if(changes&(1<<id))onBreak(id);
      }
    }});
    socket=ws;
    timeout=setTimeout(()=>reject(0),15000);
  }
  function open(choice){
    leave();
    mount=choice;
    menu();
    if(invite && !el('Code').value){
      el('Code').value=invite;
      connect(false);
    }
  }
  function setup(race){
    active=race;
    race.riders=[race.p];
    race.place=1;
    lastSent=0;
    room.players.forEach((player,index)=>{
      const lane=(index-(room.players.length-1)/2)*3.1;
      if(player.seat===seat){
        race.p.lane=lane;
        return;
      }
      const rider={...race.p,lane,id:race.riders.length,name:player.name,remote:true};
      race.riders.push(rider);
      remotes.set(player.seat,createRemote(scene,stage,rider,player));
    });
  }
  function frame(race,dt,slot,state){
    if(!active || active!==race || done)return;
    const time=performance.now();
    race.elapsed=Math.max(0,-countdown());
    if(race.elapsed>0 && time-lastSent>=135){
      lastSent=time;
      const p=race.p;
      const round=x=>Math.round(x*1000)/1000;
      send({t:'pose',s:round(p.s),lane:round(p.lane),jump:round(p.jump),lean:round(p.lean),
        speed:round(p.onFoot?state.speed:p.speed),sprint:p.sprint||race.burst>0,onFoot:p.onFoot,
        heading:round(p.onFoot?stage.sample(p.s).yaw+state.angle:p.heading),
        slot,move:state?.move,motion:round(state?.motion||0),guard:state?.guard});
    }
    for(const remote of remotes.values())remote.frame(race,dt,time);
  }
  function sendBreak(id){
    if(!active || done || !Number.isInteger(id) || id<0 || id>15 || broken&(1<<id))return;
    broken|=1<<id;
    send({t:'break',id});
  }
  function finish(){
    if(!active || done)return;
    done=true;
    for(const remote of remotes.values())remote.hide();
    send({t:'finish'});
    board();
  }
  function back(){
    leave();
    onBack();
  }
  el('Code').oninput=e=>{e.target.value=e.target.value.toUpperCase().replace(/[^A-Z]/g,'')};
  el('Create').onclick=()=>connect(true);
  el('Join').onclick=()=>connect(false);
  el('Start').onclick=()=>send({t:done?'again':'start'});
  el('Back').onclick=back;
  dialog.oncancel=e=>{e.preventDefault();back()};
  dialog.onkeydown=e=>{
    e.stopPropagation();
    if(e.key==='Enter' && e.target instanceof HTMLInputElement)connect(!el('Code').value && e.target===el('Name'));
  };
  el('Copy').onclick=async()=>{
    const link=new URL('./?v=dust3&dust='+code,location.href).href;
    try{
      await navigator.clipboard.writeText(link);
      el('Status').textContent='Invite link copied.';
    }catch{
      el('Status').textContent='Share this room code · '+code;
    }
  };
  addEventListener('pagehide',leave);
  return {open,invite,setup,countdown,frame,finish,leave,sendBreak,get racing(){return !!active&&!done}};
}

// Render just behind incoming snapshots. Movement then stays smooth across
// uneven delivery without guessing which way a rider chose at a fork.
function createRemote(scene,stage,rider,player){
  const style={mount:player.mount,coat:mounts[player.mount].coat,
    shirt:[0x166d80,0xa32f2b,0x594290,0x3c7341][player.seat],
    hat:[0xffc269,0xf8ecde,0x372233,0xe0b583][player.seat]};
  const horse=createRider(style),foot=createFighter(style);
  const group=new T.Group();
  const label=document.createElement('canvas');
  label.width=320;
  label.height=64;
  const ctx=label.getContext('2d');
  ctx.font='bold 34px Outfit, sans-serif';
  const width=Math.min(320,Math.ceil(ctx.measureText(rider.name).width)+42);
  ctx.fillStyle='#321a10eb';
  ctx.fillRect((320-width)/2,1,width,60);
  ctx.fillStyle='#ffdc86';
  ctx.fillRect((320-width)/2,59,width,4);
  ctx.textAlign='center';
  ctx.fillStyle='#fff5dc';
  ctx.fillText(rider.name,160,44,290);
  const texture=new T.CanvasTexture(label);
  texture.colorSpace=T.SRGBColorSpace;
  const tag=new T.Sprite(new T.SpriteMaterial({map:texture,depthWrite:false}));
  const shadow=new T.Mesh(new T.CircleGeometry(1,18).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0x451f12,transparent:true,depthWrite:false}));
  group.add(horse.root,foot.root,tag,shadow);
  scene.add(group);
  const samples=[];
  function receive(data){
    data.at=performance.now();
    data.s=clamp(data.s,0,stage.LENGTH);
    samples.push(data);
    if(samples.length>8)samples.shift();
  }
  function interpolate(now){
    while(samples.length>1 && samples[1].at<=now)samples.shift();
    const [a,b]=samples;
    if(!a)return;
    Object.assign(rider,a);
    if(!b)return;
    const fraction=clamp((now-a.at)/(b.at-a.at||1),0,1);
    for(const key of ['s','lane','speed','lean','jump']){
      rider[key]+=(b[key]-a[key])*fraction;
    }
    const turn=b.heading-a.heading;
    rider.heading+=Math.atan2(Math.sin(turn),Math.cos(turn))*fraction;
    if(a.move===b.move)rider.motion+=(b.motion-a.motion)*fraction;
  }
  function frame(race,dt,now){
    if(!rider.finished){
      interpolate(now-170);
      // Offset the interpolation delay along the chosen path. Never advance
      // a rider beyond the line or infer a turn from a stale packet.
      if(samples.length && !rider.onFoot){
        const point=stage.sample(rider.s);
        const pace=rider.speed*Math.max(.31,Math.cos(rider.heading-point.yaw));
        const scale=clamp(1+rider.lane*point.curvature,.76,1.32);
        rider.s=Math.min(stage.LENGTH-.01,rider.s+.17*pace/scale);
      }
    }
    const gap=rider.s-race.p.s;
    group.visible=!rider.finished && gap>-6 && gap<145;
    if(!group.visible)return;
    const pos=stage.sample(rider.s,rider.lane);
    const walking=rider.onFoot;
    horse.root.visible=!walking;
    foot.root.visible=walking;
    const actor=walking?foot:horse;
    actor.root.position.set(pos.x,pos.y+rider.jump+.035,pos.z);
    actor.root.rotation.set(walking?0:pos.pitch,rider.heading,0,'YXZ');
    rider.phase=(rider.phase+dt*Math.min(19,rider.speed*.49+4.85))%(2*Math.PI);
    actor.update(dt,{...rider,time:race.elapsed});
    shadow.position.set(pos.x,pos.y+.05,pos.z);
    shadow.scale.set(walking?.46:.86,1,walking?.48:1.68);
    shadow.rotation.set(pos.pitch,rider.heading,0,'YXZ');
    shadow.material.opacity=.47-rider.jump*.13;
    tag.visible=gap<60;
    const size=clamp(.32+.017*gap,.25,1.2);
    tag.scale.set(size*5,size,1);
    tag.position.set(pos.x,pos.y+(walking?2.36:3.4)+rider.jump+size*.7,pos.z);
  }
  function dispose(){
    scene.remove(group);
    horse.dispose();
    foot.dispose();
    texture.dispose();
    tag.material.dispose();
    shadow.geometry.dispose();
    shadow.material.dispose();
  }
  return {rider,frame,receive,dispose,hide(){group.visible=false}};
}
