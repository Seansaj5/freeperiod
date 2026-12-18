import {sample,smooth,edgeWidth,bridgeStart,bridgeEnd,split} from './course.js';

const {sin,cos,abs}=Math;
const roadColors=[0xe8ae69,0xd48a4a,0xd06b3f,0xbb753f,0xdc924e];
const shoulderColors=[0xffd38a,0xc1c556,0xf2a056,0x849648,0xc3c658];

export function biome(s){
  if(s<440)return 0;
  if(s<1470)return 1;
  if(s<2650)return 2;
  if(s<bridgeStart)return 3;
  if(s<4540)return 4;
  if(s<5770)return 2;
  if(s<6420)return 3;
  if(s<6780)return 1;
  if(s<7840)return 2;
  return 4;
}

function ridge(s,lane){
  const r=Math.max(0,abs(lane)-edgeWidth(s,lane)-3.5);
  let y=r*Math.max(.05,.25+.22*sin(.045*s+lane*.08)+.12*cos(.074*s-lane*.16));
  if(lane<0) y=y*smooth(378,475,s)-smooth(0,6,-lane-edgeWidth(s,lane)-3.5)*(1-smooth(378,475,s))*2;
  return y;
}
function point(s,x,y,l=1){
  const p=sample(s);
  const r=Math.max(-35,Math.min(35,x));
  return [p.x+x+r*(cos(p.yaw)-1),p.y+y,p.z-r*sin(p.yaw),l];
}
export function ground(batch,s,x){
  const pos=point(s,x,ridge(s,x));
  batch.at(s,x);
  batch.origin=pos;
  return batch;
}

function row(s,side){
  const w=edgeWidth(s,side), coast=side<0 && s<405;
  const salt=sin(s*.42)*.24+sin(s*.12)*.21;
  const rim=w+salt;
  const dapple=.5+.25*sin(s*.43)+.25*cos(s*.19);
  const shade=biome(s)===3?.37:biome(s)===2?.19:.08;
  const shadeArch=Math.min(abs(s-1724),abs(s-2412));
  const sun=.62+.38*smooth(4,8,shadeArch);
  const row=[point(s,0,0,1.08-.66*shade*dapple),point(s,side*(rim-2.18),0,.96-shade*dapple),point(s,side*rim,0,.79-shade*dapple),
    point(s,side*(rim+.68),0,.92),point(s,side*(w+2.6+salt*.65),-.015,1)];
  for(const dx of [3.5,5.5,7.5,9.5,18,32,70,140,250]){
    const x=w+dx;
    const wave=coast?(.32*sin(s*.87)+.6*sin(s*.18))*(x>18?.4:1):0;
    const d=(x+wave)*side;
    row.push(point(s,d,ridge(s,d),1));
  }
  for(const p of row)p[3]*=sun;
  return row;
}
function bridge(b,s,rnd){
  for(let n=0;n<4;n++){
    const z=s+.5*n,w=9.55+rnd()*.22;
    const wood=[0xc27f4f,0xaa6444,0xce925c,0xb27448][Math.floor(rnd()*4)];
    const light=z%20>=7&&z%20<8?.67:1;
    b.face([point(z,-w,0),point(z,w,0),point(z+.47,w,0),point(z+.47,-w,0)],wood,light,true);
    b.face([point(z+.47,-w,0),point(z+.47,w,0),point(z+.5,w,0),point(z+.5,-w,0)],0x613939,1,true);
    const p=rnd()*10-5;
    b.face([point(z+.17,p,.01),point(z+.25,p+2,.01),point(z+.32,p-2,.01)],wood,.7,true);
  }
  for(const side of [-1,1]){
    const x=side*9.4;
    for(const h of [0,1.12,.46]){
      const edge=[point(s,x,h),point(s+2,x,h),point(s+2,x,h-.19),point(s,x,h-.19)];
      b.face(edge,0x753d35,1,true);
      b.face([edge[0],edge[1],point(s+2,x+side*.22,h),point(s,x+side*.22,h)],0xf8bc6b,1,true);
    }
    if(s%4===2){
      b.at(s,x);
      b.box(0,-1.6,0,.48,6.25,.5,0x8c4432);
      b.box(0,1.48,0,.58,.15,.6,0xffdb91);
      b.box(0,1.17,0,.5,.27,.54,0xb92d21);
      b.box(-side*.5,.014,.11,1,.025,.26,0x834135,-.0);
    }
    if(s%20===10){
      b.at(s,x);
      b.box(0,2.1,0,.62,5,.74,0x7b3a33);
      b.box(0,4.35,0,.94,.85,.92,0x482838);
      b.box(0,4.35,0,1,.48,1,0xffd168);
      b.box(0,4.89,0,1.25,.22,1.25,0x472633);
      b.box(0,5.1,0,.6,.36,.6,0xab4c34);
      if(side<0){
        b.box(9.4,6.8,0,19.8,.65,.6,0x843932);
        b.box(9.4,7.2,0,20.1,.18,.76,0xffb761);
      }
      b.box(0,5.45,0,.39,2.3,.42,0x843932);
      b.box(-side*1.4,5.25,0,.41,4,.4,0xa85438,side*.79);
    }
  }
}

export function landscape(batch,s,rnd){
  if(s>=bridgeStart&&s<bridgeEnd){bridge(batch,s,rnd);return;}
  const k=biome(s);
  const road=roadColors[k], grass=shoulderColors[k];
  for(const side of [-1,1]){
    const a=row(s,side), b=row(s+2,side);
    const beach=side<0 && s<406;
    for(let i=0;i<a.length-1;i++){
      let col=i<=1?road:grass, l=1;
      if(i===1)l=.78+rnd()*.1;
      if(i===2){col=road;l=1.18;}
      if(i>=3)l=.96+rnd()*.064;
      if(i>5 && !beach)l=.92+rnd()*.094;
      if(beach&&i>=5)col=[0xe7b778,0xfbf1cb,0x73ead1,0x57cdbd][Math.min(i-5,3)];
      batch.face([a[i],a[i+1],b[i+1],b[i]],col,l,true);
    }

    // Broken striations in the sand and paired wagon ruts.
    for(let n=0;n<8;n++){
      const z=s+rnd()*1.84;
      const x=side*(n<2?(n===0?2.8:6.6)+.41*sin(.077*s):rnd()*(edgeWidth(s,side)+2.6));
      const w=.032+rnd()*.22,d=n<2?2.25:.07+rnd()*.65;
      const paint=abs(x)>edgeWidth(s,side)+.5?grass:road;
      const sun=.62+.38*smooth(4,8,Math.min(abs(z-1724),abs(z-2412)));
      batch.face([point(z,x,.012),point(z+.04,x+w,.012),point(z+d,x+w*.37,.012),
        point(z+d*.83,x-.06,.012)],paint,sun*(n<2?.87:(rnd()>.45?1.24:.78)),true);
    }
  }

  const a=split(s),b=split(s+2);
  if(a&&b){
    const shadow=.62+.38*smooth(4,8,abs(s-2412));
    const quad=(u,v,w,x,col)=>batch.face([point(s,u,.028),point(s,v,.028),
      point(s+2,x,.028),point(s+2,w,.028)],col,shadow,true);
    const paint=a.secret?road:0xf4a341;
    quad(a.center-6,a.center+6,b.center-6,b.center+6,paint);
    for(const i of [-1,1])quad(a.center+i*6,a.center+i*5.64,b.center+i*6,b.center+i*5.64,a.secret?0x905235:0xffecad);
    if(a.depth>.3&&b.depth>.3){
      const u=a.side*9,v=a.side*6;
      quad(u,a.center-v,u,b.center-v,grass);
      const r=(a.center-v-u);
      for(let i=0;i<2;i++){
        const x=u+r*rnd(),z=s+rnd()*1.95;
        batch.at(z,x);
        batch.rock(0,.016,0,.36,.13+rnd()*.25,.28,k===1?0x989d45:0xd37643,4,rnd(),[[0,1],[1,.47]]);
        for(let j=-1;j<=1;j++)batch.face([[-.11,0,0],[.14,0,.1],[j*.56,.4+rnd()*.46,.21]],k===1?0x93ac43:0xebba51);
      }
    }
    if((!a.secret||a.depth>.75)&&s%12===0)for(const dz of [0,.9]){
      const z=s+dz;
      for(const x of [-3,3])batch.face([[x,0],[0,1],[0,1.49],[x,.49]].map(([u,d])=>
        point(z+d,(split(z+d)?.center??a.center)+u,.052)),a.secret?0x51e6c4:0xffef9b,1,true);
    }
  }
}
