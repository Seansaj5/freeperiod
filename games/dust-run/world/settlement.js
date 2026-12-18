import {ground} from './land.js';
import {edgeWidth,LENGTH,bridgeStart,bridgeEnd} from './course.js';

const {sin,cos,PI}=Math;
const adobe=0xffdf9c,terra=0xda5128,shade=0x66333b,gold=0xffb635,dark=0x482338;

function arch(b,x,y,z,r,h,col){
  const points=[[x+r,y,z],[x-r,y,z]];
  for(let i=0;i<=10;i++){
    const a=i*PI/10;
    points.push([x-r*cos(a),y+h+r*sin(a),z]);
  }
  b.face(points,col);
}
function bellTower(b,x,h){
  b.box(x,h/2-1,0,5.8,h+2,5.8,adobe);
  b.box(x,h+3,0,5.21,6,5.15,0xffedae);
  for(const y of [h-.5,h+.17,h+5.8,h+6.29])b.box(x,y,0,6.3,.35,6.3,terra);
  arch(b,x,h+.52,-2.59,1.53,2.71,dark);
  b.box(x,h+4.28,-2.62,.15,1.3,.09,0x7a462a);
  b.rock(x,h+1.9,-2.72,.88,1.96,.8,gold,9,.02,[[0,1.08],[.22,.79],[.79,.62],[1,.24]]);
  b.box(x,h+1.83,-2.81,.48,.56,.39,0x9f5226);
  b.rock(x,h+6.39,0,2.61,3.24,2.61,terra,10,.03,[[0,1],[.4,.94],[.77,.7],[1,.13]]);
  b.box(x,h+11.05,0,.34,3.1,.34,shade);
  b.box(x,h+11.37,0,1.82,.32,.3,shade);
}
function mission(b){
  b.at(LENGTH+56);
  b.box(0,5,0,22,17,10,adobe);
  b.box(0,7,-2,14,19,8,0xffebb7);
  b.box(0,16.54,-2,14.7,.49,8.66,terra);
  b.box(0,16.58,-2,9,3.7,8,0xffebb7);
  b.box(0,18.62,-2,9.5,.36,8.61,terra);
  b.box(0,20.1,-2,.32,3.32,.46,dark);
  b.box(0,20.58,-2,1.9,.33,.47,dark);
  arch(b,0,-1,-6.08,4.19,6.3,terra);
  arch(b,0,-1,-6.1,3.68,6.3,shade);
  arch(b,0,-1,-6.13,3.4,6.3,0x884034);
  for(let i=-3;i<=3;i++)b.box(i,2.99,-6.16,.08,6,.1,shade);
  for(const y of [1.32,4.85])b.box(0,y,-6.19,6.84,.28,.16,dark);
  for(const x of [-5.5,5.5]){
    b.box(x,5.8,-6.25,.84,12.5,.77,0xfff4cb);
    b.box(x,12.1,-6.21,1.31,.47,1.18,terra);
  }
  for(const [radius,z,col] of [[2.42,-6.04,terra],[1.99,-6.08,dark],[1.64,-6.14,0x26798a],[.54,-6.17,gold]]){
    const points=[];
    for(let i=0;i<16;i++){
      const a=i*PI/8;
      points.push([radius*cos(a),12.97+radius*sin(a),z]);
    }
    b.face(points,col);
  }
  for(let i=0;i<4;i++)b.box(0,12.97,-6.18,.13,3.58,.11,gold,i*PI*.25);
  for(const side of [-1,1]){
    bellTower(b,side*10.2,side>0?18:15);
    b.box(25*side,2.83,0,27,8,6,adobe);
    b.box(25*side,6.91,0,27.7,.61,7,terra);
    for(let i=0;i<5;i++)arch(b,side*(16+i*5),-.1,-3.06,1.78,3.4,shade);
  }
}

function village(b,s,side,rnd){
  const h=5.4+rnd()*5, x=side*(edgeWidth(s,side)+7+rnd()*3);
  const facade=[0xffcf86,0xe99254,0xffefad,0x6aa49a,0xe76c44][Math.floor(rnd()*5)];
  b.at(s,x,-1,-side*PI/2);
  b.box(0,h*.5,0,11.8,h,7.3,facade);
  b.box(0,h+.23,0,12.76,.73,8,terra);
  b.box(1.91,h+1.32,0,1.28,2.13,1.21,adobe);
  b.box(1.91,h+2.5,0,1.51,.36,1.46,terra);
  arch(b,0,0,-3.68,1.1,3,shade);
  for(const i of [-1,1]){
    b.box(i*3.44,3,-3.68,1.94,2,.1,0x392e3c);
    b.box(i*3.44,3,-3.75,.11,2,.1,adobe);
    b.box(i*3.44,3,-3.76,2,.11,.09,adobe);
    b.box(i*3.44,1.91,-3.77,2.33,.2,.29,terra);
    if(h>7)arch(b,i*3,5.2,-3.72,.74,1.12,0x523039);
  }
  for(let n=0;n<12;n++)b.box(n-5.5,4.92,-4.75,.99,.24,2.76,n%2===0?adobe:0xc7462e);
  for(let n=-1;n<=1;n++)b.box(n*5,2.49,-5.73,.17,4.81,.18,shade);
}

function ranch(b,s,side){
  const x=side*(edgeWidth(s,side)+18);
  b.at(s,x,-2,-side*1.06);
  b.box(0,4,0,13,12,17,0xcf3e2a);
  b.box(0,10,-8.55,13.2,.44,.29,adobe);
  b.face([[-6.5,10,-8.5],[0,15,-8.5],[6.5,10,-8.5]],0x963629);
  for(const i of [-1,1]){
    b.box(i*3.6,12.43,0,9.1,.65,18.5,shade,-i*.65);
    b.box(i*3,5,-8.55,.26,9,.28,adobe);
    b.box(i*5.72,5,-8.55,.31,9,.28,adobe);
  }
  b.box(0,4.41,-8.56,5.68,7.3,.24,shade);
  for(const i of [-1,1])b.box(0,4.4,-8.69,.33,8.69,.21,adobe,i*.65);
  b.box(0,8.22,-8.65,6.29,.33,.24,adobe);
  b.box(0,11.72,-8.64,2.73,1.81,.24,adobe);
  b.box(0,11.72,-8.79,2.26,1.37,.11,shade);
  b.rock(-10,-3,4,3.8,19,3.8,0xf8d699,12,.1,[[0,1],[1,1]]);
  b.rock(-10,16,4,4,3,4,0xbd3f23,12,.1,[[0,1],[.68,.69],[1,.23]]);
}

function mill(b,s,side){
  ground(b,s,side*(edgeWidth(s,side)+10));
  for(const sign of [-1,1])b.box(sign*1.46,6,0,.37,15,.46,shade,sign*.16);
  for(let j=0;j<5;j++){
    b.box(0,1.4+j*2.32,0,4.75-j*.66,.24,.32,shade);
    b.box(0,2.5+j*2.32,0,.2,4.8-j*.56,.3,shade,j%2?.87:-.87);
  }
  b.box(0,13,0,2.8,2,1.7,terra);
  const n=14;
  for(let i=0;i<n;i++){
    const a=i*2*PI/n;
    b.box(2.4*cos(a),13+2.4*sin(a),-1,.1,5.34,.14,dark,a-PI*.5);
    const p=(t,r)=>[r*cos(t),13+r*sin(t),-1.12];
    b.face([p(a-.08,2.36),p(a+.08,2.36),p(a+.19,5.07),p(a-.17,5.07)],i%2?adobe:terra);
  }
  b.box(0,13,-1.24,1.15,1.15,.25,gold);
}

// The last view of the Pacific, a shore beacon and a timber landing.
function beacon(b){
  b.at(302,-53);
  b.rock(0,-2,0,12,4,13,0xb17b63,9,.45,[[0,1],[.6,.96],[1,.69]]);
  b.rock(0,1.66,0,3.9,17,3.9,adobe,12,.1,[
    [0,1],[.14,.96,0,0,.94,terra],[.34,.86],[.49,.83,0,0,1,terra],
    [.71,.72],[.84,.68,0,0,1,terra],[1,.59]]);
  b.rock(0,18.65,0,3.54,.69,3.54,dark,12,.1,[[0,.8],[1,1]]);
  b.rock(0,19.28,0,2.22,2.7,2.22,0xffe276,12,.1,[[0,1],[1,1]]);
  for(let i=0;i<8;i++){
    const a=i*PI/4;
    b.box(cos(a)*2.19,20.55,sin(a)*2.19,.21,2.9,.21,dark);
  }
  b.rock(0,21.81,0,2.87,2.21,2.87,terra,12,.1,[[0,1],[.22,1],[1,.18]]);
  b.box(0,24.58,0,.13,2.77,.13,dark);
  b.face([[0,25.88,0],[0,24.65,0],[2.87,25.18,0]],terra);
  b.box(21,.69,0,33,.38,2.88,0x945139);
  for(let i=8;i<=36;i+=4)for(const side of [-1,1]){
    b.box(i,.07,1.28*side,.32,3.58,.31,shade);
    b.box(i,1.63,1.28*side,.39,.18,.35,adobe);
  }
}

export function settlement(b,s,rnd){
  if(s===302)beacon(b);
  if(s===LENGTH+56)mission(b);
  if(s>=LENGTH-310&&s<=LENGTH+20&&s%14===0){
    village(b,s,1,rnd);
    village(b,s+4,-1,rnd);
  }
  if(s===536||s===3780||s===4652||s===6470||s===7876)ranch(b,s,1);
  if(s===748||s===3980||s===5630||s===7982)ranch(b,s,-1);
  if(s===470||s===1148||s===3712||s===6462||s===8240)mill(b,s,-1);
  if(s===684||s===1260||s===4012||s===4982||s===7350)mill(b,s,1);
  if(s>=7410&&s<7840&&s%22===0){
    const side=s%44===0?1:-1,h=4.8+3*rnd();
    b.at(s,side*(edgeWidth(s,side)+6),-.3,-side*PI/2);
    const paint=[0x975037,0xbf7542,0x9b5733][Math.floor(rnd()*3)];
    b.box(0,h/2,0,12,h,6,paint);
    b.box(0,h-1,-3,12.6,3,.43,paint);
    for(const y of [h+.56,h-1.65])b.box(0,y,-3.03,12.95,.26,.72,shade);
    b.box(0,2.97,-4,12.2,.18,2.86,shade);
    for(const d of [-1,1]){
      b.box(d*3.8,1.8,-3.1,2.1,1.75,.22,dark);
      b.box(d*3.8,1.8,-3.3,2.69,.38,.16,0xdd9051,d*.33);
      b.box(d*5.7,1.52,-5.28,.18,3.08,.18,shade);
    }
    b.box(0,1.22,-3.07,2.16,2.55,.19,dark);
  }
  if(s===bridgeStart){
    b.at((bridgeStart+bridgeEnd)/2,0,-23);
    b.box(0,0,0,360,1,240,0x37bbbe);
    for(let j=0;j<48;j++)b.box(rnd()*230-115,.52,rnd()*177-88,7+rnd()*24,.02,.67,0x87dad1);
  }
}
