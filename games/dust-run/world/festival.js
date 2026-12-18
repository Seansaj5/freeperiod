import * as T from '../../../lib/three.module.min.js';
import {sample,checkpoints,split,forks,edgeWidth,bridgeStart,bridgeEnd,LENGTH} from './course.js';
import {ground} from './land.js';

const cream=0xffe9b3, ink=0x382036, gold=0xffc547, red=0xe33721, blue=0x188b96;
const colors=[red,cream,blue,gold,0xe65538,0x294a65,0xa64152,0x339764];
const {cos,sin,PI}=Math;

export function sign(group,b,y,w,h,words,base){
  const canvas=document.createElement('canvas');
  canvas.width=1024; canvas.height=176;
  const c=canvas.getContext('2d');
  c.fillStyle=base;c.fillRect(0,0,1024,176);
  c.fillStyle='#ffb92d';
  for(const v of [6,165])c.fillRect(0,v,1024,5);
  c.font='900 128px Georgia, serif';
  c.textBaseline='middle';
  c.textAlign='center';
  c.save();
  c.translate(512,98);
  c.scale(740/c.measureText(words).width,1);
  c.fillStyle='#43192a';c.fillText(words,3,6);
  c.fillStyle='#fff1c3';c.fillText(words,0,0);
  c.restore();
  for(const x of [75,949]){
    c.beginPath();
    for(let i=0;i<10;i++){
      const a=i*PI*.2-PI*.5,r=i%2?24:55;
      c.lineTo(x+r*cos(a),88+r*sin(a));
    }
    c.fillStyle='#ffce40';c.fill();
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const plaque=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
  plaque.position.fromArray(b.point(0,y,-.37));
  plaque.rotation.y=Math.atan2(b.sn,b.cs);
  group.add(plaque);
  return plaque;
}

export function flag(b,x,y,z,side,color){
  const tip=x+side*1.54;
  b.box(x,y-.86,z,.074,2.58,.074,ink);
  b.box(x,y+.48,z,.15,.17,.16,gold);
  b.face([[x,y+.3,z],[tip,y+.11,z+.18],[tip-side*.35,y-.2,z+.13],
    [tip,y-.56,z+.16],[x,y-.62,z]],color);
  b.face([[x,y+.074,z-.01],[x+side*.82,y-.13,z+.07],[x,y-.35,z-.01]],cream);
}

export function bunting(b,w,y,z,n){
  for(let j=0;j<n;j++){
    const u=2*j/n-1,v=u+2/n;
    const a=y+1.5*u*u,d=y+1.5*v*v;
    b.face([[u*w,a,z],[v*w,d,z],[v*w,d+.055,z],[u*w,a+.055,z]],ink);
    b.face([[u*w,a,z],[v*w,d,z],[(u+v)*w*.5,(a+d)*.5-.84,z+.16]],colors[j%4]);
  }
}

function gate(group,b,s,finish){
  b.at(s);
  const w=finish?10.05:11.08;
  for(const side of [-1,1]){
    const x=w*side;
    b.box(x,4.31,0,.61,8.7,.64,0x8c3730);
    b.box(x,1.09,0,.95,2.18,.9,ink);
    b.box(x,4.12,0,.66,3.11,.7,red);
    for(const y of [.32,2.18,5.71,7.89,8.62])b.box(x,y,0,1.14,.18,1.08,gold);
    b.box(x-side*1.17,6.4,0,.39,3.36,.38,0x773438,side*.83);
    b.box(x,8.84,0,.57,.42,.57,red);
    flag(b,x,10,0,side,finish?red:blue);
  }
  b.box(0,7.49,0,w*2,.58,.55,0x643330);
  b.box(0,7.19,0,13.08,2.16,.67,ink);
  b.box(0,8.34,0,13.5,.17,.91,gold);
  for(const side of [-1,1])for(let i=0;i<8;i++)for(let j=0;j<3;j++){
    const l=(w-6.48)/8;
    b.box(side*(6.48+l*(i+.5)),7.38+(j-1)*.46,0,l,.46,.58,(i+j)%2?cream:ink);
  }
  sign(group,b,7.19,12.9,2,finish?'FINISH':'START',finish?'#ac2527':'#00636f');
  for(let i=0;i<36;i++){
    const d=(w-.4)/18;
    for(let j=0;j<2;j++)b.face([[d*i-w+.4,.022,j*d],[d*(i+1)-w+.4,.022,j*d],
      [d*(i+1)-w+.4,.022,(j+1)*d],[d*i-w+.4,.022,(j+1)*d]],(i+j)%2?cream:ink);
  }
  b.face([[-w,.021,-3],[w,.021,-3],[w,.021,-2.6],[-w,.021,-2.6]],finish?0xbb6845:0xd8945c);
}

function fan(b,s,x,side,rnd){
  ground(b,s,x);
  b.cs=cos(-side*1.22);b.sn=sin(-side*1.22);
  const skin=[0xf0aa72,0xa25b3d,0xe89962,0xffce92][Math.floor(rnd()*4)];
  const outfit=colors[Math.floor(rnd()*colors.length)],hat=rnd()>.48?0x894026:0xffcb71;
  const height=.78+rnd()*.24;
  b.shade(.08,-.28,.47,.42,0xa57046);
  b.box(0,.42*height,0,.46,.84*height,.35,ink);
  b.box(0,1.12*height,0,.57,.72*height,.39,outfit);
  b.box(0,1.61*height,0,.43,.46*height,.42,skin);
  b.box(0,1.82*height,0,.51,.18*height,.48,0x55302a);
  if(rnd()>.35){
    b.box(0,1.89*height,0,.86,.085,.74,hat);
    b.box(0,2*height,0,.53,.23,.46,hat);
  }
  for(const hand of [-1,1]){
    b.box(.105*hand,1.61*height,-.216,.032,.071,.024,ink);
    const high=rnd()>.38?1:-1;
    b.box(hand*.45,(1.32+.15*high)*height,0,.2,.54,.26,outfit,hand*high*-.58);
    b.box(hand*.6,(1.32+.42*high)*height,0,.19,.21,.21,skin);
  }
}

function fence(b,s,side,col){
  const a=sample(s),d=sample(s+4);
  const x=side*(a.width+.77);
  b.at(s,x);
  b.box(0,.76,0,.26,1.58,.28,col);
  b.box(0,1.52,0,.31,.18,.32,cream);
  for(const y of [.48,1.14]){
    const from=sample(s,x),to=sample(s+4,side*(d.width+.77));
    const edge=[[from.x,from.y+y,from.z],[to.x,to.y+y,to.z],[to.x,to.y+y+.19,to.z],[from.x,from.y+y+.19,from.z]];
    b.face(edge,col,.8,true);
    b.face([edge[2],edge[3],edge[3].map((v,i)=>i===0?v+.14:v),edge[2].map((v,i)=>i===0?v+.14:v)],col,1.16,true);
  }
}

// Each camp has a distinct balloon, visible above the rim of the clearing.
// Leave the full width of the clearing free for riders and people on foot.
export function balloon(b,x,y,col){
  const rings=[[0,1.6],[2,2.4],[5.7,5.5],[9.8,6.75],[13.4,5.93],[16.1,3.35],[16.9,.57]];
  for(let i=0;i<16;i++){
    const point=(n,j)=>{
      const [h,r]=rings[n],a=j*PI/8;
      return [x+r*cos(a),y+h,r*sin(a)];
    };
    for(let n=1;n<rings.length;n++){
      b.face([point(n-1,i),point(n-1,i+1),point(n,i+1),point(n,i)],i%2?col:cream,
        .82-.31*cos((i+.5)*PI/8)+n*.034);
    }
  }
  b.box(x,y-2.8,0,2.34,1.52,2.25,0xb95d2f);
  b.box(x,y-2.06,0,2.5,.21,2.43,ink);
  for(const side of [-1,1])b.box(x+side*1.08,y-1,0,.1,2.33,.1,ink,side*-.14);
  b.box(x,(y-3.5)*.5,0,.085,y-3.5,.085,shadeBrown);
}

const shadeBrown=0x74382e;
function outpost(group,b,s,n){
  const col=[blue,red,0x6f527c][n%3];
  b.at(s);
  balloon(b,n===1?33:-33,n===2?20:16,col);
  for(const side of [-1,1]){
    b.box(30.8*side,6.2,0,.48,12.6,.46,shadeBrown);
    b.box(30.8*side,9.6,0,1.01,3.81,.8,col);
    for(const y of [7.48,11.62])b.box(30.8*side,y,0,1.16,.31,1.2,gold);
    flag(b,30.8*side,13,0,side,col);
    // Two striped canvas tents and low supply crates flank the approach.
    for(const z of [-17,18]){
      for(const d of [-1,1]){
        const x=side*36;
        b.box(x+d*2,1.5,z,.2,3.1,.2,shadeBrown);
        for(let j=0;j<8;j++)b.box(x+d*2.1,3.63,z+j-3.5,5.4,.14,1.01,j%2?cream:col,-d*.68);
        if(d===-1)b.box(x,1.76,z+4,6.6,3.5,.2,cream);
      }
      for(let i=0;i<3;i++)b.box(side*(32.8+i%2),.62+(i===2?1.15:0),z-4.5,1.05,1.17,1.28,i%2?0xc88a46:0x814331);
    }
  }
  bunting(b,30.8,9.33,0,48);
  b.box(0,9.15,0,14.25,2.55,.56,ink);
  sign(group,b,9.15,14.08,2.36,'CAMP 0'+(n+1),['#086474','#bb3620','#654375'][n%3]);
  for(const z of [-.26,.26])b.box(0,.023,z,60,.02,.17,cream);
  // Painted concentric bands pick out the meeting ground from any angle.
  for(const radius of [16,16.65,22]){
    for(let i=0;i<64;i++){
      const p=(j,r)=>[r*cos(j*PI/32),.025,r*sin(j*PI/32)];
      const w=radius===16?.38:.16;
      b.face([p(i,radius),p(i+1,radius),p(i+1,radius+w),p(i,radius+w)],i%4===0?gold:cream,.88);
    }
  }
}

function bend(b,s,direction){
  const width=edgeWidth(s,-direction);
  b.at(s,-direction*(width+1.24),0,direction*.31);
  const wood=0x754638;
  for(const x of [-1.06,1.06])b.box(x,1.25,0,.16,2.72,.17,wood);
  b.box(0,2.48,0,3.47,1.87,.2,ink);
  b.box(0,2.48,-.11,3.27,1.67,.05,gold);
  for(const x of [-.68,.68])for(const side of [-1,1]){
    b.face([[x-.58*direction,2.48+.71*side,-.15],[x,2.48+.71*side,-.15],
      [x+.58*direction,2.48,-.15],[x,2.48,-.15]],ink);
  }
}

export function fairground(group,b,s,rnd){
  const camp=checkpoints.indexOf(s);
  if(camp!==-1)outpost(group,b,s,camp);
  if(s%22===0&&s>=126&&s<LENGTH-100){
    const change=sample(s+12).yaw-sample(s-18).yaw;
    if(Math.abs(change)>(s<185?.11:.22))bend(b,s,-Math.sign(change));
  }
  if(s===16||s===LENGTH)gate(group,b,s,s===LENGTH);
  if(forks.some(f=>f.start===s&&!f.secret)){
    const {side,center}=split(s);
    b.at(s,center);
    b.box(side*6.6,3.45,0,.26,7,.27,0x793323);
    b.box(side*5.2,5.25,0,.27,3.54,.31,0x793323,side*.92);
    b.box(side*5.07,6.65,0,3.42,.33,.27,0x793323);
    b.box(0,6.31,0,7.1,1.39,.55,ink);
    sign(group,b,6.31,6.98,1.24,'SHORTCUT','#b9341a');
  }
  // A pair of feather trail markers hints at the unadvertised passages.
  for(const f of forks)if(f.secret&&(s===f.start-38||s===f.start)){
    b.at(s,14.8*f.side);
    b.box(0,1.32,0,.21,2.68,.21,shadeBrown);
    const p=(x,y,z=0)=>[x*f.side,y,z];
    b.face([p(0,2),p(-1.02,3.65),p(-.95,4.7),p(0,4.1),p(.36,3.22)],0x04b7b2);
    b.face([p(0,2,-.03),p(-.95,4.7,-.03),p(0,4.1,-.03),p(.36,3.22,-.03)],0x046978);
    b.box(-.4*f.side,3.15,-.08,.08,3,.08,cream,.32*f.side);
    for(const y of [1,1.61])b.box(0,y,0,.3,.24,.32,gold);
  }
  const festival=(s>=0&&s<=68)||(s>=LENGTH-280&&s<=LENGTH+36);
  for(const side of [-1,1]){
    if(side<0&&s<16)continue;
    const x=side*(edgeWidth(s,side)+.77);
    if(s%4===0&&(festival || (s>=432&&s<=695) || (s>=3700&&s<=3990)))fence(b,s,side,festival?0xba4e28:0x965030);
    if(festival&&(s<55||s>=LENGTH-50||s%8===0)){
      fan(b,s+rnd()*.15,x+side*1.14,side,rnd);
      if(s%6!==0)fan(b,s+.94,x+side*1.54,side,rnd);
    }
    if(s%24===0&&s>=24&&s<=LENGTH-10&&!(s>=bridgeStart&&s<bridgeEnd)){
      b.at(s,x+side*.31);
      b.box(0,1.42,0,.14,2.86,.16,0x713026);
      b.box(0,1.48,0,.28,.57,.25,cream);
      flag(b,0,3.29,0,side,side===1?blue:red);
    }
  }
  if([46,8940,9000,9080,9166,9228].includes(s)){
    b.at(s);
    const w=sample(s).width+.85;
    for(const side of [-1,1])b.box(side*w,4.5,0,.19,9,.18,0x653c34);
    bunting(b,w,7.35,0,22);
  }
}
