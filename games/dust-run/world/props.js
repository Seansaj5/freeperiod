import {ground,biome} from './land.js';
import {sample,roadWidth,split,edgeWidth} from './course.js';

const {cos,sin}=Math;

export function palm(b,h,rnd){
  const lean=(rnd()-.5)*h*.38, a=lean/h;
  const trunk=[];
  for(let j=0;j<=8;j++)trunk.push([j/8,.98-.035*j,a*j*j/64*h/.29,0,j%2?1:.8]);
  b.rock(0,-.05,0,.29,h,.29,0x96502d,7,.1,trunk);
  const spread=h*.51;
  for(let i=0;i<13;i++){
    const t=i*2.4, u=cos(t), v=sin(t);
    const r=spread*(.69+.32*rnd());
    const lift=i<4?.62:i<8?.29:.08;
    const color=[0x418b56,0x89b83d,0x309465,0x75aa33,0x488f34][i%5];
    const p=(x,y,w)=>[lean+(x*u+w*v)*r,h+y*r,(x*v-w*u)*r];
    let last;
    for(const [x,y,w] of [[0,0,0],[.36,.69*lift+.09,.138],[.71,lift,.11],[1,lift-.32,0]]){
      const cur=[p(x,y-w,-w),p(x,y,0),p(x,y-w,w)];
      if(last)for(let j=0;j<2;j++)b.face([last[j],last[j+1],cur[j+1],cur[j]],color,j?.72:1.24);
      last=cur;
    }
    b.face([[0,.03,0],[1.1+r*u*.42,.035,r*v*.42-.6],[.9+r*u*.63,.03,r*v*.7-.7]],0xc78256);
  }
  for(let n=0;n<3;n++)b.box(lean+cos(n*2)*.27,h-.25,sin(n*2)*.27,.37,.44,.35,0x643627,n);
}

function cactus(b,h,rnd){
  b.shade(.37,-.17,.64,.38,0xb56c42);
  b.rock(0,-.08,0,.26,h,.27,0x529c6a,6,0,[[0,.8],[.93,1],[1,.44]]);
  for(const side of [-1,1]){
    const height=h*(.28+rnd()*.22);
    b.box(side*.36,height,0,.78,.25,.31,0x3d9264);
    b.box(side*.69,height+.15*h,0,.31,h*.3+.22,.34,0x53ae70);
    b.box(side*.69,height+.3*h+.15,0,.28,.11,.27,0x8ac963);
    if(rnd()>.6)b.box(side*.69,height+.3*h+.29,0,.15,.19,.17,0xff6640);
  }
}
function pine(b,h,rnd){
  b.shade(1,-.4,h*.38,1.38,0x606739);
  b.box(0,h*.19,0,h*.081,h*.43,h*.081,0x653a32);
  for(let j=0;j<3;j++){
    const r=h*(.23-.05*j);
    b.rock(0,h*(.2+j*.185),0,r,h*.46,r,[0x235955,0x34725a,0x4e9460][j],7,rnd(),
      [[0,.96],[.22,.88],[1,.05]]);
  }
}
function oak(b,h,rnd){
  b.shade(.8,-.3,h*.46,1.3,0x8d8e3a);
  b.box(0,h*.3,0,.54,h*.66,.58,0x80432a);
  for(let i=0;i<3;i++){
    const x=(i-1)*h*.228;
    b.box(x*.48,h*.43,0,.28,h*.45,.37,0x713930,(1-i)*.68);
    b.rock(x,h*(i===1?.63:.43),rnd()-.5,h*.29,h*.43,h*.3,[0x83a637,0xa7c537,0x67943e][i],6,rnd());
  }
}

export function flora(b,s,rnd){
  const k=biome(s),side=s%4===0?-1:1;
  if(s<0&&side<0&&s>-12)return;
  const width=edgeWidth(s,side);
  const x=side*(width+.96+rnd()*3.2);
  ground(b,s,x);
  const col=k===2?0xb56c35:k===3?0x537539:0x95a439;
  if(rnd()>.53 || k>0){
    const h=.28+rnd()*.48;
    b.shade(.19,-.08,.56,.31,[0xd69f5d,0xa1a444,0xd78042,0x68713d,0xa1a444][k]);
    for(let a=0;a<6;a++){
      const theta=2.4*a;
      b.face([[-.11,0,.068*a],[.18,0,.068*a],[.64*cos(theta),h*(.5+rnd()*.63),.2+.45*sin(theta)]],
        a%2?col:0xe5bf45,.92+.37*rnd());
    }
  }else b.rock(0,-.04,0,.39,.32,.4,0xca855c,5,rnd());
  if(k===0){
    if(side<0&&s<40)return;
    if(s%24===4||s%28===6)palm(ground(b,s,side*(side<0?width+2.7:width+5+rnd()*5)),5.8+rnd()*3.8,rnd);
    return;
  }
  if(k===3){
    pine(ground(b,s,side*(width+2+rnd()*5)),6.3+9*rnd(),rnd);
    pine(ground(b,s+1,side*(width+8+rnd()*13)),9+12*rnd(),rnd);
  } else if(k===2){
    if(s%10<4)cactus(ground(b,s,side*(width+1.65+rnd()*1.41)),1.9+rnd()*2.5,rnd);
  } else if(s<8230){
    if(s%14<4)oak(ground(b,s,side*(width+5+rnd()*10)),4+rnd()*6,rnd);
    if(s%20<4)cactus(ground(b,s,side*(width+3+rnd()*5)),2+rnd()*2,rnd);
  } else if(s%24<4)palm(ground(b,s,side*(width+3.9)),8.5+rnd()*3,rnd);
}

function stoneArch(b,s){
  b.at(s);
  // An eroded sandstone span. The irregular inner rim leaves both racing lines open.
  const edge=[[-17,-4,-24],[-12,3,-23],[-10,8,-20],[-7,10,-15],[-2,11,-4],
    [2,10.5,4],[7,9.4,13],[11,6,17],[13,1,21],[16,-4,26]];
  for(let j=1;j<edge.length;j++){
    const section=([x,y,u],i)=>{
      const top=14.5+Math.sin(i*2.1)*.84, z=3+cos(i*.71);
      x*=roadWidth(s)/9; u*=roadWidth(s)/9;
      return [[x,y,z],[x,y,-z],[x*.92+u*.08,y*.75+top*.25,-z-1.2],
        [u,top-.96,-z-.8],[u*.95,top,-z],[u*.96,top,4],[u,top-1,5]];
    };
    const a=section(edge[j-1],j-1),c=section(edge[j],j);
    for(let i=0;i<a.length;i++){
      const k=(i+1)%a.length;
      b.face([a[i],a[k],c[k],c[i]],[0x703437,0x9c4835,0xc9633b,0xd98248,0xfba956,0xe88448,0xc05938][i],
        .93+.18*sin(j*.8));
    }
  }
}

// Tall islands hide the other line once committed. Each trail has its own
// silhouette, from palm groves along the beach to the covered mine gallery.
export function island(b,s,rnd){
  const f=split(s);
  if(!f||f.depth<.61)return;
  const k=biome(s),x=(Math.abs(f.center)+3)/2;
  b.at(s,x*f.side);
  if(k===2){
    const r=Math.min(x-10,2.2+rnd()*3.4);
    b.rock(0,-1,0,r,6+rnd()*9,r*1.2,0xcc6239,7,rnd(),[
      [0,1],[.37,.86],[.58,.66],[.66,.71,0,0,1,0xffaf60],[.93,.62],[1,.5]]);
  }else if(k===0)palm(b,7+rnd()*4,rnd);
  else if(k===3)pine(b,9+rnd()*7,rnd);
  else if(s<8150)oak(b,5+rnd()*4,rnd);
  else palm(b,8+rnd()*4,rnd);
  if(f.name==='Lost Mine'&&f.depth===1){
    b.at(s,f.center);
    for(const side of [-1,1]){
      b.box(6.22*side,3.58,0,.49,7.3,.66,0x773733);
      b.box(5.12*side,5.92,0,.4,3.05,.4,0x793823,.8*side);
      b.box(5.75*side,3.94,0,.56,.95,.52,0xffcd57);
      for(const y of [3.5,4.38])b.box(5.75*side,y,0,.61,.13,.66,0x502331);
    }
    b.box(0,7.1,0,14.2,.56,.65,0x562532);
    b.box(0,7.6,0,14.3,.46,5.11,0x9c5135);
  }
}

// On hairpins the shoulder can turn back toward a mesa planted well outside
// its own cross-section. Check each footprint against the nearby trail swept
// by the rider and chase camera, including the full width of both branches.
function clearsTrail(b,s,radius){
  const [x,,z]=b.origin;
  for(let i=s-240;i<=s+240;i+=8){
    const p=sample(i);
    const safe=radius+p.width+9;
    if((p.x-x)**2+(p.z-z)**2<safe*safe)return false;
  }
  return true;
}

export function mesas(b,s,rnd){
  if(s===1728||s===2416)stoneArch(b,s);
  for(const side of [-1,1]){
    if(side<0&&s<410)continue;
    const canyon=biome(s)===2;
    const high=s>=3020&&s<=3320;
    const r=12+rnd()*21;
    const h=(canyon?26:12)+rnd()*27;
    const x=side*(edgeWidth(s,side)+(canyon?12:high?65:35)+r+rnd()*17);
    ground(b,s,x);
    b.origin[1]=sample(s).y-13;
    const phase=rnd();
    if(clearsTrail(b,s,r*1.3))b.rock(0,0,0,r,h+12,r*1.12,canyon?0xde7447:0xd88b60,8,phase,[
      [0,1.16],[.37,1,0,0,.85],[.46,.81,0,0,1.25],[.54,.78,0,0,.79],
      [.81,.68,.05,0,1],[.85,.64,.05,0,1.2,0xffb273],[.94,.59,.06,0,.81],
      [1,.55,.06,0,1.2,canyon?0xffbb6d:0xeec376]]);
    if(canyon){
      for(let n=0;n<3;n++){
        const w=3+rnd()*7;
        ground(b,s+n*5,side*(edgeWidth(s+n*5,side)+5+rnd()*3+w));
        b.rock(0,-3,0,w,5+rnd()*16,w*.94,0xe77843,6,rnd(),[[0,1.07],[.65,.84],[.92,.7],[1,.61]]);
      }
    }
    if(s%48===0){
      ground(b,s,side*(110+rnd()*68));
      b.origin[1]=sample(s).y-22;
      const height=50+rnd()*74,rotation=rnd();
      if(clearsTrail(b,s,92))b.rock(0,0,0,55,height,61,0x946481,7,rotation,[[0,1.5],[.64,.82],[1,.35,.2,0]]);
    }
  }
}

export function hazard(b,{s,lane,w,h,type}){
  b.at(s,lane);
  b.shade(.31,-.18,w*.61,1.16,0x914932,.049);
  if(type==='hay'){
    const count=Math.ceil(w/1.9);
    for(let n=0;n<count;n++){
      const d=w/count,x=d*(n+.5)-w*.5;
      b.box(x,h*.49,0,d-.06,h,1.03,0xffb42e);
      b.box(x,h*.16,-.525,d-.05,.045,.035,0xd07920);
      for(const sign of [-1,1])b.box(x+sign*d*.31,h*.5,0,.092,h+.05,1.07,0x9d4b25);
    }
  }else if(type==='rock'){
    const count=Math.ceil(w/2);
    for(let n=0;n<count;n++){
      const x=w*((n+.5)/count-.5);
      b.rock(x,-.08,0,w/count*.64,h*(.88+.18*cos(n*3))+.1,.83,0x774a48,6,n,
        [[0,.88],[.29,1],[.86,.72,.04,0,1.42],[1,.41,.08,0,1.58,0xc88c6a]]);
    }
  }else{
    b.box(0,h*.5,0,w,h*.93,.8,0x693424);
    b.box(0,h*.76,-.41,w,.078,.04,0xab6539);
    for(const side of [-1,1]){
      b.box(side*(w*.5-.22),h*.5,0,.3,h,.88,0xf09439);
      b.box(side*w*.5,h*.5,0,.03,h*.79,.67,0xf2b673);
    }
  }
  // Alternating warning stripes repeat on every jumpable, including stone.
  for(let i=0;i<5;i++)b.box((i-2)*.38,h*.6,-.84,.39,.23,.06,i%2?0xfff7d8:0xe23424);
}

export function boat(b,s,x,r){
  b.at(s,x,-.65);
  b.rock(0,-.11,0,2*r,r,4*r,0x9a4634,6,.12,[[0,.72],[.79,1],[1,1,0,0,1,0xffcc89]]);
  b.box(0,4*r,0,.12,8*r,.12,0x8b493a);
  b.face([[0,7.8*r,0],[0,1.55*r,0],[0,1.55*r,3.6*r]],0xfff1ce);
  b.face([[0,6.6*r,-.18],[0,1.55*r,-.29],[0,1.55*r,-3.3*r]],0xe94935);
  b.face([[0,8*r,0],[0,7.3*r,0],[0,7.7*r,1.6*r]],0xff9a2e);
}
