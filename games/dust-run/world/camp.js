import * as T from '../../../lib/three.module.min.js';
import {Batch} from './batch.js';
import {CAMP} from './course.js';
import {flag,bunting,balloon,sign} from './festival.js';
import {boat,palm} from './props.js';

const {cos,sin,PI}=Math;
const ink=0x402237,wood=0x8f4831,cedar=0xc2763f,red=0xd42f21,cream=0xffefba;
const teal=0x08747a,gold=0xffb728;

function cask(b,x,z,r){
  b.shade(x+.09,z-.08,r*1.3,r*.9,0x9c5b37);
  b.rock(x,0,z,r,2.44*r,r,0xb35527,10,.2,[[0,.89],[.39,1],[.61,1],[1,.89]]);
  for(const y of [.24,1.18,2.2]){
    const d=(y===1.18?1.03:.96)*r;
    b.rock(x,r*y,z,d,.16*r,d,ink,10,.2,[[0,1],[1,1]]);
  }
}
function booth(group,b){
  b.at(-39);
  b.shade(.3,-.46,4.76,1.67,0xb87347);
  b.box(0,1.82,1.16,6.04,3.66,.18,wood);
  for(let i=-7;i<=7;i++){
    b.box(.4*i,1.84,1,.38,3.7,.21,i%2?0x6d3431:0x7b3834);
    b.box(.4*i,.56,-.76,.39,1.12,.19,i%2?cedar:0xb9612e);
  }
  b.box(0,1.1,-.84,6.37,.18,.92,wood);
  b.box(0,.1,-.88,6.14,.17,.12,ink);
  b.box(0,1,-.94,6.1,.09,.1,gold);
  for(let n=-2;n<=2;n++)b.box(n*1.19,.56,-.906,.36,.36,.04,cream,PI*.25);
  for(const side of [-1,1]){
    const x=side*2.92;
    b.box(x,2.51,-.8,.24,5.02,.27,wood);
    b.box(x,4.29,-.8,.32,1.21,.38,red);
    for(const y of [.3,1.26,3.02,4.84])b.box(x,y,-.8,.38,.13,.4,gold);
    // Brass lanterns suspended beneath the striped canopy.
    b.box(x*.82,2.8,-.78,.05,.7,.05,ink);
    b.box(x*.82,2.39,-.78,.38,.48,.38,0xffda62);
    for(const y of [2.12,2.67])b.box(x*.82,y,-.78,.5,.1,.5,ink);
    flag(b,x,5.82,-.8,side,red);
    cask(b,x*1.25,-1.2,.51);
    cask(b,x*1.58,-.84,.39);
    // Race notices and the clerk's ledger.
    b.box(x*.59,2.19,.86,1.04,1.13,.1,cream,-side*.07);
    for(let j=0;j<3;j++)b.box(x*.59,1.93+j*.22,.78,.64-j*.09,.079,.04,wood,-side*.07);
    b.box(x*.56,1.29,-.83,.79,.18,.51,red);
    b.box(x*.56,1.31,-.84,.8,.08,.54,cream);
  }
  // Ticket clerk, with a broad brim and red scarf.
  b.box(0,1.33,-.18,.64,.85,.44,teal);
  b.box(0,1.72,-.19,.52,.18,.52,red);
  b.box(0,1.98,-.18,.47,.48,.48,0xab6237);
  for(const i of [-1,1]){
    b.box(i*.12,1.99,-.43,.05,.08,.04,ink);
    b.box(i*.38,1.48,-.33,.19,.56,.27,teal,i*.31);
    b.box(i*.36,1.32,-.59,.19,.24,.36,0xb4653e);
  }
  b.box(0,2.22,-.18,1.17,.09,.9,gold);
  b.box(0,2.42,-.18,.62,.39,.56,gold);
  b.box(0,2.34,-.18,.67,.11,.59,red);
  for(let i=-6;i<=6;i++){
    const x=i*.56,col=i%2?cream:teal;
    b.face([[x-.28,3.17,-1.66],[x+.28,3.17,-1.66],[x+.28,3.93,1.55],[x-.28,3.93,1.55]],col,1.13);
    b.face([[x-.28,3.18,-1.66],[x+.28,3.18,-1.66],[x+.28,2.93,-1.66],
      [x,2.8,-1.66],[x-.28,2.93,-1.66]],col,.8);
  }
  b.at(-40.72);
  b.box(0,4.14,0,6.68,1.51,.64,ink);
  b.box(0,4.94,0,6.89,.17,.74,cedar);
  sign(group,b,4.14,6.5,1.34,'RACE DESK','#9e2b25');
}

function marker(b){
  b.at(CAMP.s);
  const p=(a,r,y=.05)=>[cos(a)*r,y,sin(a)*r];
  for(let i=0;i<72;i++){
    const a=i*PI/36,d=a+PI/36;
    for(const [r,w,c] of [[0,1.96,teal],[1.96,.07,cream],[2.03,.32,i%3===0?cream:teal],
      [2.35,.15,ink],[2.5,.2,gold],[2.75,.07,cream]]){
      b.face([p(a,r),p(d,r),p(d,r+w),p(a,r+w)],c);
    }
  }
  for(let i=0;i<10;i++){
    const a=PI*i/5;
    b.face([[0,.06,0],p(a,i%2?.74:1.72,.06),p(a+PI/5,i%2?1.72:.74,.06)],i%2?gold:0xffe98c);
  }
  for(const z of [-7.2,-5.93,-4.66])for(const x of [-1,1]){
    b.face([[0,.04,z],[.86*x,.04,z-.42],[.86*x,.04,z-.14],[0,.04,z+.33]],cream);
  }
}

// Keep the arrival area in a single reusable group, hidden during races.
export function arrival(scene,rnd){
  const group=new T.Group(), b=new Batch();
  booth(group,b);
  marker(b);
  b.at(-31);
  bunting(b,12,6.65,0,25);
  balloon(b,-23,11,red);
  for(const side of [-1,1]){
    b.at(-31);
    b.box(side*12,4.1,0,.18,8.2,.17,wood);
    for(const s of [-57,-50,-43]){
      b.at(s,side*8.9);
      b.box(0,.76,0,.22,1.58,.23,wood);
      b.box(0,1.49,0,.27,.14,.27,cream);
      for(const y of [.51,1.18])b.box(0,y,1.5,.14,.18,7,cedar);
    }
    for(const [s,x,h] of [[-41,7.1,7.22],[-47,10.5,6.87],[-27,11.6,9.6]]){
      palm(b.at(s,side*x),h+.6*rnd(),rnd);
    }
    b.at(-44,side*8.88);
    cask(b,0,0,.52);
    cask(b,side,.4,.48);
  }
  boat(b,-36,-24,.92);
  boat(b,-7,-41,1.34);
  group.add(b.mesh());
  const pulse=new T.Mesh(new T.RingGeometry(2.66,2.78,64),
    new T.MeshBasicMaterial({color:0xfff3a1,transparent:true,depthWrite:false}));
  pulse.position.set(CAMP.lane,.08,-CAMP.s);
  pulse.rotation.x=-PI/2;
  group.add(pulse);
  scene.add(group);
  return (visible,time)=>{
    group.visible=visible;
    const t=time*.78%1;
    pulse.scale.setScalar(1+t*.32);
    pulse.material.opacity=1-t;
  };
}
