// Public, ephemeral race rooms. No accounts or database writes. The host owns
// the roster, countdown, course changes and results. Each rider owns one pose.
// Room IDs separate reused codes, rider IDs separate reused seats, and round
// numbers keep delayed poses and old break requests out of a rematch.
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>n.toString(16).padStart(2,'0')).join('');
const validID=id=>typeof id==='string' && /^[a-f0-9]{16}$/.test(id);
const seat=value=>Number.isInteger(value)&&value>=0&&value<4;
const validTarget=id=>Number.isInteger(id)&&id>=0&&id<=15;
const clean=name=>typeof name==='string'?name.replace(/[^a-zA-Z0-9 _.-]/g,'').trim().slice(0,14):'';
const moves=['','jab','hook','kick','dodge','shot','toss'];
const limit=(n,min,max)=>Math.max(min,Math.min(max,n));
const timeout=12000;
function player({id,name,mount},index){
  return {id,seat:index,name:clean(name)||'Rider '+(index+1),mount:mount===1||mount===2?mount:0,left:false,finished:0};
}
function validRoom(r){
  return r && validID(r.key) && seat(r.host) && Number.isSafeInteger(r.round) &&
    Number.isSafeInteger(r.term) && Number.isSafeInteger(r.rev) && Number.isFinite(r.startAt) &&
    Number.isInteger(r.broken) && r.broken>=0 && r.broken<=65535 &&
    Array.isArray(r.players) && r.players.length>0 && r.players.length<=4 &&
    r.players.every(p=>p && seat(p.seat) && validID(p.id) && Number.isFinite(p.finished) &&
      [0,1,2].includes(p.mount) && clean(p.name) && clean(p.name)===p.name) &&
    new Set(r.players.map(p=>p.id)).size===r.players.length &&
    new Set(r.players.map(p=>p.seat)).size===r.players.length;
}
function pack(p){
  return [p.s,p.lane,p.speed,p.heading,p.jump,p.lean,Number(!!p.sprint),Number(!!p.onFoot),p.slot,
    moves.indexOf(p.move),p.motion,Number(!!p.guard)];
}
function unpack(a,seat){
  if(!Array.isArray(a)||a.length!==12||!a.every(Number.isFinite))return;
  const [s,lane,speed,heading,jump,lean,sprint,onFoot,slot,move,motion,guard]=a;
  return {t:'pose',seat,s,lane:limit(lane,-80,80),speed:limit(speed,0,75),heading:limit(heading,-100,100),
    jump:limit(jump,0,3),lean:limit(lean,-1,1),sprint:!!sprint,onFoot:!!onFoot,slot:slot===2||slot===3?slot:1,
    move:moves[move]||'',motion:limit(motion,0,1),guard:!!guard};
}
function host(r){return r.players.find(p=>p.seat===r.host && !p.left)}
function member(r,id){return r.players.find(p=>p.id===id && !p.left)}

export class Peer {
  constructor({create,name,mount,emit,update,reject,now=Date.now}){
    this.id=token();
    this.entry={t:create?'probe':'join',name:clean(name),mount};
    this.emit=data=>emit({...data,id:this.id});
    this.update=update;
    this.reject=reject;
    this.now=now;
    this.since=now();
    this.offset=0;
    this.last=new Map();
    this.room=null;
    this.pending=new Set();
    this.seq=0;
    this.received=new Map();
  }
  get hosting(){return this.room && host(this.room)?.id===this.id}
  time(){return this.now()+this.offset}
  packet(data){
    const {key,round}=this.room;
    this.emit({...data,key,round});
  }
  notify(){
    const me=member(this.room,this.id);
    if(!me)return this.reject(4006);
    this.update({t:'room',room:this.room,seat:me.seat,now:this.time()});
  }
  publish(room){
    this.room={...room,rev:room.rev+1};
    this.emit({t:'room',r:this.room,now:this.time()});
    this.notify();
  }
  // Resend the full snapshot periodically. A lost "start" or "break" event
  // recovers on its own. Guest requests are retried until reflected in it.
  tick(){
    const now=this.now();
    const r=this.room;
    if(!r){
      if(this.entry.t==='probe' && now-this.since>=1400){
        this.publish({key:token(),host:0,term:0,rev:0,round:0,startAt:0,broken:0,
          players:[player({...this.entry,id:this.id},0)]});
      }else if(now-this.since>5000)this.reject(4004);
      else this.emit(this.entry);
      return;
    }
    const expired=p=>!p.left && p.id!==this.id && now-this.last.get(p.id)>timeout;
    if(this.hosting){
      const gone=r.players.filter(expired);
      if(gone.length)this.depart(gone);
      else this.emit({t:'room',r,now:this.time()});
    }else if(expired(host(r))){
      this.depart(r.players.filter(expired));
    }else{
      this.packet({t:'pulse',sent:now});
      for(const id of this.pending)this.packet(id==='finish'?{t:'finish'}:{t:'break',target:id});
    }
  }
  depart(gone){
    const r=this.room;
    const players=r.players.map(p=>gone.includes(p)?{...p,left:true}:p).filter(p=>r.startAt||!p.left);
    const next=players.find(p=>p.seat===r.host&&!p.left)||players.find(p=>!p.left);
    if(next?.id===this.id){
      this.publish({...r,players,host:next.seat,term:r.term+Number(next.seat!==r.host)});
      // Promotion can race an unacknowledged finish or a broken support.
      for(const target of this.pending){
        this.action(target==='finish'?{t:'finish'}:{t:'break',target},member(this.room,this.id));
      }
      this.pending.clear();
    }
  }
  state({id,r,now}){
    if(!validRoom(r)||host(r)?.id!==id||!Number.isFinite(now))return;
    const old=this.room;
    if(!old){
      if(this.entry.t==='probe')return this.reject(4001);
      if(!member(r,this.id))return;
    }else{
      if(r.key!==old.key || r.term<old.term || r.round<old.round)return;
      if(r.term===old.term && (host(old).id!==id || r.rev<old.rev))return;
      if(r.term>old.term && !member(old,id))return;
      if(!member(r,this.id))return this.reject(4006);
    }
    this.last.set(id,this.now());
    if(!old || old.term!==r.term){
      this.offset=now-this.now();
      this.bestRTT=Infinity;
      this.emit({t:'pulse',key:r.key,round:r.round,sent:this.now()});
    }
    if(old && r.rev===old.rev && r.term===old.term)return;
    for(const p of r.players)if(!old || !member(old,p.id))this.last.set(p.id,this.now());
    if(!old||r.round!==old.round||!r.startAt)this.pending.clear();
    for(const target of this.pending){
      if(target==='finish'?member(r,this.id).finished:r.broken&(1<<target))this.pending.delete(target);
    }
    this.room=r;
    this.notify();
  }
  receive(m){
    if(!m||!validID(m.id)||m.id===this.id)return;
    if(m.t==='bye' && m.r && this.room && m.id===host(this.room).id)this.state(m);
    const r=this.room;
    if(m.t==='probe'){
      // Existing rooms always win. Simultaneous creators break a tie by ID.
      if(r || (this.entry.t==='probe' && this.id<m.id))this.emit({t:'taken',to:m.id});
      return;
    }
    if(!r && m.to===this.id){
      if(m.t==='taken' && this.entry.t==='probe')return this.reject(4001);
      if(m.t==='deny')return this.reject(m.full?4003:4005);
    }
    if(m.t==='room')return this.state(m);
    if(!r)return;
    if(m.t==='join' && this.hosting){
      if(member(r,m.id))return this.emit({t:'room',r,now:this.time()});
      if(r.startAt || r.players.length>=4)return this.emit({t:'deny',to:m.id,full:!r.startAt});
      let index=0;
      while(r.players.some(p=>p.seat===index))index++;
      this.last.set(m.id,this.now());
      this.publish({...r,players:[...r.players,player(m,index)]});
      return;
    }
    const p=member(r,m.id);
    if(!p || m.key!==r.key || m.round!==r.round)return;
    this.last.set(p.id,this.now());
    if(m.t==='bye'){
      if(this.hosting || p.seat===r.host)this.depart([p]);
    }else if(m.t==='pulse' && this.hosting && Number.isFinite(m.sent)){
      this.packet({t:'sync',to:p.id,sent:m.sent,now:this.time()});
    }else if(m.t==='sync' && p.seat===r.host && m.to===this.id && Number.isFinite(m.now)){
      const rtt=this.now()-m.sent;
      if(rtt>=0 && rtt<this.bestRTT){
        this.bestRTT=rtt;
        this.offset=m.now+rtt/2-this.now();
      }
    }else if(r.startAt && !p.finished){
      if(m.t==='pose' && Number.isSafeInteger(m.n) && m.n>(this.received.get(p.id)||0)){
        const data=unpack(m.a,p.seat);
        if(data){this.received.set(p.id,m.n);this.update(data)}
      }else if(this.hosting)this.action(m,p);
    }
  }
  action(m,p){
    const r=this.room;
    if(!r.startAt || this.time()<r.startAt || p.finished)return;
    if(m.t==='break' && validTarget(m.target) && !(r.broken&(1<<m.target))){
      this.publish({...r,broken:r.broken|(1<<m.target)});
    }else if(m.t==='finish'){
      const previous=Math.max(...r.players.map(q=>q.finished));
      const finished=Math.max(previous+1,Math.round(this.time()-r.startAt));
      this.publish({...r,players:r.players.map(q=>q===p?{...p,finished}:q)});
    }
  }
  send(m){
    const r=this.room;
    if(!r)return;
    if(m.t==='pose'){
      const a=pack(m),now=this.now();
      // A horse waiting at a rail needs only an occasional snapshot. A turn,
      // weapon change or animation still goes out on the next pose sample.
      if(this.lastRound===r.round && now-this.lastSent<2000 && a.every((v,i)=>v===this.lastPose[i]))return;
      this.lastPose=a;
      this.lastRound=r.round;
      this.lastSent=now;
      this.packet({t:'pose',a,n:++this.seq});
    }
    if(m.t==='start' && this.hosting && !r.startAt && r.players.length>=2){
      this.publish({...r,round:r.round+1,startAt:this.time()+3000});
    }
    if(m.t==='again' && this.hosting && r.startAt && r.players.every(p=>p.left||p.finished)){
      const players=r.players.filter(p=>!p.left).map(p=>({...p,finished:0}));
      this.publish({...r,players,startAt:0,broken:0});
    }
    if(m.t==='finish'||(m.t==='break'&&validTarget(m.id))){
      const request={t:m.t,target:m.id};
      if(this.hosting)this.action(request,member(r,this.id));
      else {
        this.pending.add(m.t==='finish'?'finish':m.id);
        this.packet(request);
      }
    }
  }
}

let client;
export function openRoom(code,options){
  let channel,peer,interval,closed=false;
  function close(){
    if(closed)return;
    if(peer?.room)peer.packet({t:'bye',r:peer.hosting?peer.room:undefined,now:peer.time()});
    closed=true;
    clearInterval(interval);
    if(channel)client.removeChannel(channel).catch(()=>{});
  }
  const reject=reason=>{if(!closed)options.reject(reason)};
  async function connect(){
    const [{createClient},{CHAT_PROJECTS}]=await Promise.all([
      import('../../fp/vendor/supabase.js'),import('../../fp/chat/config.js'),
    ]);
    if(closed)return;
    const {url,key}=CHAT_PROJECTS.live;
    client??=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
    channel=client.channel('dust-run:v1:'+code,{config:{broadcast:{self:false}}});
    const emit=payload=>channel.send({type:'broadcast',event:'ride',payload}).catch(()=>reject(0));
    channel.on('broadcast',{event:'ride'},({payload})=>{if(!closed)peer?.receive(payload)});
    channel.subscribe(status=>{
      if(closed)return;
      if(status!=='SUBSCRIBED')return reject(0);
      if(peer)return;
      peer=new Peer({...options,reject,emit});
      peer.tick();
      interval=setInterval(()=>peer.tick(),1500);
    });
  }
  connect().catch(()=>reject(0));
  return {send:m=>peer?.send(m),time:()=>peer?.time()??Date.now(),close};
}
