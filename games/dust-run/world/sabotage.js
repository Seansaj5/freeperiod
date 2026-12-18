import {Batch} from './batch.js';
import {sample} from './course.js';
import {sign} from './festival.js';

const {sin,cos,PI,abs}=Math;
const wood=0x813e2d,ink=0x412135,red=0xe82c1a,cream=0xfff4d9,gold=0xffc13a;
function bullseye(b,h){
  b.box(0,h*.5,0,.5,h*1.25,.54,wood);
  for(const y of [.21,.95])b.box(0,y,0,.66,.19,.73,gold);
  for(const [i,col] of [ink,gold,red,cream,red,cream,red].entries()){
    const r=[1.7,1.58,1.46,1.22,.97,.67,.4][i];
    const ring=[];
    for(let j=0;j<24;j++){
      const a=j*PI/12;
      ring.push([r*cos(a),h+r*sin(a),-.32-i*.018]);
    }
    b.face(ring,col);
  }
}

function trestle(b,side,secret){
  const paint=secret?0x168b84:gold;
  b.box(side*5.1,5.6,0,11.76,.59,.65,wood);
  b.box(side*5.1,5.99,0,11.81,.18,.73,paint);
  for(const x of [0,10.2]){
    const dir=x?1:-1;
    b.box(side*x,2.81,0,.54,5.85,.66,wood);
    b.box(side*(x-dir*.9),4.83,0,.32,2.63,.41,wood,side*dir*.8);
    for(const y of [.3,1.24,4.17,5.57])b.box(side*x,y,0,.78,.24,.76,paint);
    b.box(side*x,5.61,-.43,.17,.17,.14,ink,.7);
  }
  for(let j=1;j<=9;j++){
    const x=side*j*1.02;
    b.face([[x-.5,5.34,0],[x+.5,5.34,0],[x,4.54,.21]],j%2===0?cream:paint);
  }
}

function rockRack(b,side){
  for(const x of [0,4,8]){
    b.box(side*x,2.14,0,.5,4.39,.56,wood);
    b.box(side*x,2,0,.37,5.45,.46,wood,-side*.81);
  }
  for(const y of [2.97,4.02])b.box(side*4,y,0,9,.42,.88,wood);
  for(let i=0;i<8;i++){
    b.rock(side*(.18+i*1.07),3.36,0,1.02,1.94+.72*sin(i*3.65),1.36,
      i%2?0xb46447:0xcc7851,6,i);
  }
  b.box(4*side,3.77,-1.01,9.32,.35,.26,ink);
  for(let j=0;j<10;j++)b.box(side*(j*.9),3.77,-1.19,.55,.35,.15,gold,.3);
}

function rubble(b,t,side){
  const end=abs(t.lane)+2;
  for(let n=0;n<48;n++){
    const s=t.s+Math.floor(n/4)*2.4+.22*sin(n);
    const w=.59+.39*cos(n*2.41);
    b.at(s,side*(-3+(end+2)*((n*.381966)%1)));
    b.shade(.21,0,1.9*w,1.1*w,0x8e4d36,.035);
    b.rock(0,-.035,0,w,.19+.38*w,w*.81,n%2?0xaf5638:0xc37651,6,n);
  }
  b.at(t.s,t.lane);
  b.box(0,.29,0,7.5,.41,.51,wood,.05*side);
  b.box(-1.14*side,.48,-.62,4.61,.36,.4,wood,-.09*side);
}

function barricade(group,b,t,side){
  b.at(t.s,t.lane+side*5.1);
  for(let i=-4;i<=4;i++){
    b.rock(i*1.22,-.12,0,1.26,1.4+.74*cos(i*2.41),1.88,0xa55637,6,i);
  }
  for(const d of [-1,1]){
    b.box(d*3.5,1.92,0,.54,4.48,.58,wood,.11*d);
    b.box(0,1.79,-1.29,10.35,.48,.65,wood,d*.28);
  }
  b.box(0,3.57,0,7.83,1.8,.68,ink);
  return sign(group,b,3.57,7.62,1.66,'CLOSED','#9b271d');
}

// Only construct the two variants in the current streaming window. A late
// arrival should see settled debris, never a replay of an earlier collapse.
export function breakable(chunk,t){
  const intact=new Batch(),broken=new Batch(),shards=new Batch();
  const side=Math.sign(t.lane);
  intact.at(t.s,t.lane);
  if(t.fork)trestle(intact,side,t.fork.secret);
  else rockRack(intact,side);
  bullseye(intact,t.y);
  const after=[];
  if(t.fork){
    after.push(barricade(chunk,broken,t,side));
  }else rubble(broken,t,side);
  after.push(broken.mesh());
  const before=intact.mesh();
  // Local geometry lets one draw call handle the burst of wood splinters.
  shards.at(0);
  for(let j=0;j<26;j++){
    const a=j*2.4,d=.72+j%4*.48;
    shards.box(d*cos(a),d*sin(a),.7*cos(j),.13,.42,.16,[wood,gold,cream,red][j%4],a);
  }
  const burst=shards.mesh(),p=sample(t.s,t.lane);
  chunk.add(before,after.at(-1),burst);
  let last,when=-Infinity;
  return (mask,time)=>{
    const hit=!!(mask&(1<<t.id));
    if(hit&&!last&&last!==undefined)when=time;
    last=hit;
    before.visible=!hit;
    const age=(time-when)/.62;
    for(const mesh of after){
      mesh.visible=hit;
      if(!mesh.material.map)mesh.position.y=age<.57?2.4*(1-(age/.57)**2):0;
    }
    burst.visible=hit&&age<1;
    if(burst.visible){
      burst.position.set(p.x,p.y+t.y+4*age-7*age*age,p.z);
      burst.scale.setScalar(.25+age*1.8);
      burst.rotation.z=age*1.4;
    }
  };
}
