// Original Miami street furniture and landmarks. Each model compiles into
// one shaded and one luminous batch. Instances share the source geometries.
import * as THREE from 'three';
import { mergeGeos } from './gfx.js';
import { LANE_W } from './road.js';
import { DISTRICTS, TAPERS, SIGNALS, SLIP, SLIP_WIDTH, districtSign, MOVERS } from './miami.js';

const cream = 0xffebcd, dark = 0x23334b, aqua = 0x50f7fe, red = 0xff5551, pink = 0xff5995;
const steel = 0x849bb2, glass = 0x143e58, gold = 0xffbc56, white = 0xf3f3f1;

class Model {
  constructor() {
    this.parts = [[], []];
    this.colors = [[], []];
    this.group = new THREE.Group();
  }
  part(g, c, lit = false) {
    this.parts[+lit].push(g);
    this.colors[+lit].push(c);
  }
  box(x,y,z,w,h,d,c,lit = false, tilt = 0) {
    this.part(new THREE.BoxGeometry(w,h,d).rotateZ(tilt).translate(x,y,z),c,lit);
  }
  cylinder(x,y,z,r,h,c,lit = false,top = r,n = 12) {
    this.part(new THREE.CylinderGeometry(top,r,h,n).translate(x,y,z),c,lit);
  }
  sign(x,y,z,w,h,material,rot = 0) {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w,h),material);
    plane.rotation.y = rot;
    plane.position.set(x,y,z);
    this.group.add(plane);
  }
  finish(materials) {
    for (const i of [0,1]) if (this.parts[i].length)
      this.group.add(new THREE.Mesh(mergeGeos(this.parts[i],this.colors[i]),materials[i]));
    return this.group;
  }
}

function lettering(sc, title, sub, color, type) {
  const c = document.createElement('canvas');
  c.width = 768; c.height = 224;
  const ctx = c.getContext('2d');
  ctx.textAlign = 'center';
  ctx.fillStyle = type === 'highway' ? '#006657' : type === 'merge' ? '#ffba32' : '#241731';
  ctx.fillRect(0,0,768,224);
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.roundRect(9,9,750,206,12); ctx.stroke();
  ctx.fillStyle = color;
  if (type === 'hotel') {
    ctx.shadowColor = color; ctx.shadowBlur = 14;
    ctx.font = 'italic 900 110px Georgia, serif';
    ctx.fillText(title,384,126,700);
    ctx.font = '700 38px system-ui';
    ctx.fillText(sub,384,187,680);
  } else {
    ctx.font = 'bold 44px Arial';
    ctx.fillText(sub,384,70,685);
    ctx.font = 'bold 102px Arial';
    ctx.fillText(title,384,177,694);
  }
  const tex = sc.tex(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return sc.mat(new THREE.MeshBasicMaterial({ map:tex, side:THREE.DoubleSide }));
}

function streetSign(m, sc, district, merge) {
  const face = merge ? lettering(sc,'MERGE LEFT','RIGHT LANE ENDS','#261728','merge')
    : lettering(sc,district.name,district.area,'#ffffff','highway');
  const w = merge ? 3.7 : 6.7;
  m.cylinder(0,3.55,0,0.115,7.1,steel);
  m.box(-w/2+0.7,6.45,0,w,0.22,0.27,steel);
  m.box(-w/2+0.7,6.45,0.19,w+0.16,w*0.295+0.13,0.22,dark);
  m.sign(-w/2+0.7,6.45,0.31,w,w*0.295,face);
  for (const x of [-w+1.28,0.13]) m.box(x,6.45+w*0.155+0.12,0.4,0.6,0.09,0.35,merge?gold:white,true);
}

function deco(m, sc, style) {
  const [title, tag, stucco, neon, ink, floors] = [
    ['The Marlin','O C E A N   D R I V E',0xffb2ad,aqua,'#73ffee',3],
    ['Solara','S O U T H   B E A C H',0xa4e5df,pink,'#ff81ba',2],
    ['Palmetto','H O T E L    •    B A R',0xffdea6,0xff784b,'#ffb074',4],
    ['Riviera','M I A M I    B E A C H',0xcbbeff,0xb3ffb2,'#95ffdb',2],
  ][style];
  const H = 5 + floors * 3.25;
  // Low Streamline Moderne wings, curved corners, horizontal eyebrows
  // and a fluted, stepped tower above the entrance.
  m.box(0,H/2-0.4,-7,30,H+0.8,13,stucco);
  for (const k of [-1,1]) {
    m.cylinder(13*k,H/2,-1.75,2.4,H,stucco);
    m.box(8*k,2.1,-0.17,10.8,4.1,0.78,glass);
    for (let j=0;j<5;j++) m.box(k*(3.4+2.43*j),1.9,0.31,0.22,4.1,0.35,cream);
    for (let j=0;j<floors;j++) {
      const y = 5.9+j*3.25;
      m.box(8.5*k,y,0,10.6,2,0.24,glass);
      for (let n=0;n<5;n++) {
        m.box(k*(3.35+2.12*n),y,0.2,0.28,2.2,0.28,cream);
        if ((j*3+n+style+k)%4===0) m.box(k*(4.4+2.12*n),y,0.14,1.78,1.87,0.12,0xc48c66,true);
      }
      m.box(k*8.2,y+1.2,0.35,11.8,0.26,1.76,cream);
      m.cylinder(13*k,y+1.2,-1.75,2.95,0.26,cream);
      m.box(k*8.2,y+1.21,1.25,12,0.105,0.1,neon,true);
    }
    for (let n=0;n<2;n++) m.box(k*(2.1+n*0.62),H*0.5+1,0.6,0.4,H+2-n,2.4,cream);
    // Sidewalk cafe with alternating canvas valances.
    for (let n=0;n<13;n++) {
      const x = k*(4.4+n*0.78), c = n%2 ? cream : stucco;
      m.part(new THREE.BoxGeometry(0.79,0.16,3.35).rotateX(0.23).translate(x,3.6,1.76),c);
      m.box(x,3,3.36,0.79,0.48,0.11,c);
    }
    for (const x of [6,10,13]) {
      m.cylinder(k*x,0.48,2.9,0.09,0.95,dark);
      m.cylinder(k*x,0.96,2.9,0.72,0.1,cream);
      m.cylinder(k*x,1.13,2.9,0.11,0.31,gold,true);
    }
  }
  m.box(0,H+0.2,-6,31,0.55,13.3,cream);
  m.box(0,H+0.3,0.7,31,0.16,0.2,neon,true);
  m.box(0,H/2+1.1,0,3.8,H+3,2.7,stucco);
  for (const j of [-1,0,1]) m.box(j*0.78,H/2+4.7,1.61,0.23,H-1-Math.abs(j)*2,0.4,neon,true);
  m.box(0,2,1.6,4.4,4.1,0.65,glass);
  m.box(0,3.96,3.5,8,0.48,6,cream);
  m.box(0,3.98,6.54,8,0.17,0.15,neon,true);
  m.box(0,5.47,5.94,8.5,2.6,0.58,dark);
  m.sign(0,5.47,6.25,8.36,2.48,lettering(sc,title,tag,ink,'hotel'));
  for (const k of [-1,1]) {
    m.cylinder(3.55*k,2,5.94,0.14,4,cream);
    m.box(3.6*k,2,6.1,0.08,3.5,0.1,neon,true);
  }
}

function rescue(m,c) {
  for (const x of [-1,1]) for (const z of [-1,1]) m.box(1.56*x,1,1.35*z,0.3,3.6,0.31,white,false,0.16*x);
  m.box(0,2.35,0,5.9,0.38,5.3,c);
  m.box(0,3.02,0,3.7,1.3,3.25,cream);
  m.box(0,4.1,0,3.79,1.2,3.3,glass);
  for (const x of [-1,1]) for (const z of [-1,1]) m.box(1.88*x,4.1,1.65*z,0.21,1.3,0.24,c);
  m.box(0,4.9,0,5.6,0.36,4.9,c,false,-0.05);
  for (const z of [-2.5,2.5]) {
    m.box(0,3.42,z,5.91,0.1,0.1,c);
    for (let x=-2.8;x<=2.8;x+=1.4) m.box(x,2.96,z,0.12,1,0.13,c);
  }
  m.box(5.7,1.23,0,6.8,0.18,2.1,cream,false,-0.36);
  m.box(1.3,6.4,0,0.1,3,0.1,white);
  m.box(2.25,7.42,0,1.85,0.86,0.09,red,true);
  m.box(0,3.16,1.67,1.02,0.3,0.07,red,true);
  m.box(0,3.16,1.68,0.3,0.97,0.07,red,true);
}

// Bow to starboard along +x, hull narrowed with a series of paired rings.
function ship(m, yacht = false) {
  const hull = new THREE.BoxGeometry(2,2,2,18,2,1), v = hull.attributes.position;
  for (let i=0;i<v.count;i++) {
    const x = v.getX(i), y = v.getY(i), z = v.getZ(i);
    const bow = Math.max(0,(x-0.62)/0.38);
    v.setXYZ(i, x*76 + bow*(y-1)*3, y*6+3+bow*2, z*13*(1-bow*bow)*(1+0.12*y));
  }
  hull.computeVertexNormals();
  m.part(hull, yacht ? white : 0x1a3358);
  m.box(-7,9,0,126,1.6,27,white);
  if (yacht) {
    for (let i=0;i<3;i++) {
      m.box(-8,12+i*5,0,96-i*19,4.8,21-i*3,white);
      m.box(-8,13+i*5,0,97-i*19,2.5,21.5-i*3,glass);
    }
    m.cylinder(-23,32,0,1,18,white);
    m.box(-17,37,0,18,1,1,steel);
    m.cylinder(-23,41,0,1.3,1.2,red,true);
    return;
  }
  for (let j=0;j<7;j++) {
    const y = 10.4+j*3.1, w = 119 - Math.max(0,j-3)*6;
    m.box(-5,y,0,w,3,24,white);
    m.box(-5,y+0.25,0,w+0.14,1.83,24.5,j===0 ? 0x2e7590 : glass);
    m.box(-5,y+1.45,0,w+1,0.44,25.5,white);
    for (let x=-w/2+3;x<w/2;x+=7.5) {
      m.box(x-5,y+0.25,0,0.45,2,24.8,cream);
      if ((Math.round(x)+j)%3===0) m.box(x-3,y+0.3,0,2.3,1.2,24.67,0xffbc7d,true);
    }
  }
  for (const k of [-1,1]) {
    for (let i=0;i<9;i++) {
      m.box(i*10-47,13.9,13.8*k,8,2.9,2.4,0xff6735);
      m.box(i*10-47,14.9,13.8*k,7.9,0.6,2.55,cream);
    }
    m.box(-3,9.6,k*13.5,120,0.32,0.3,aqua,true);
    m.box(-4,31.1,k*12.6,101,0.48,0.18,gold,true);
  }
  m.box(39,32,0,14,4,31,white);
  m.box(39,32,0,14.2,2.1,31.2,glass);
  for (const x of [9,24]) {
    m.cylinder(x,33,0,1,6,cream);
    m.part(new THREE.SphereGeometry(3.5,12,8).translate(x,37,0),white);
  }
  m.box(-33,37,0,12,13,8,red,false,0.25);
  m.box(-34.3,42,0,12.1,3.5,8.1,dark,false,0.25);
  m.box(-33,37,0,12.1,1.8,8.1,white,false,0.25);
}

function crane(m) {
  const orange = 0xeb6842;
  for (const z of [-6,6]) {
    for (const k of [-1,1]) m.box(k*8,19,z,2.2,44,2.4,orange,false,k*0.29);
    m.box(0,39,z,82,1.9,1.62,orange);
    m.box(0,56,z,1.3,34,1.52,orange);
    for (const k of [-1,1]) m.box(k*18,55,z,0.31,48,0.3,dark,false,k*0.85);
    m.box(0,73.3,z,0.7,0.68,0.7,red,true);
  }
  m.box(-29,42,0,13,7,13,cream);
  m.box(0,22,0,23,2.2,15,orange);
  for (const x of [22,30]) m.box(x,32,0,0.3,16,0.3,dark);
  m.box(26,23,0,12,3,4,0x298d9e);
  m.box(0,0,0,53,5,58,steel);
}

function mover(m) {
  // Elevated concrete guideway and a two-car automated train.
  m.box(0,8.65,0,98,1.23,4.4,0x85919e);
  for (const x of [-39,-15,15,39]) {
    m.box(x,3.6,0,1.82,9.3,2.9,steel);
    m.box(x,7.66,0,4.2,1.14,4.5,cream);
  }
  for (const z of [-2.1,2.1]) {
    m.box(0,9.58,z,98,0.81,0.26,cream);
    m.box(0,8.25,z,98,0.14,0.25,aqua,true);
  }
  for (const x of [-10.6,2]) {
    m.box(x,11.35,0,12.1,3.6,3.1,white);
    m.box(x,11.76,0,12.25,1.74,3.2,glass);
    m.box(x,10.52,0,12.18,0.38,3.17,0xff7a4f,true);
    m.box(x,13.35,0,9,0.52,2.2,steel);
    for (let j=-5;j<=5;j+=2.5) m.box(x+j,11.7,0,0.16,2.05,3.23,white);
  }
}

function villa(m) {
  m.box(0,0.24,0,29,0.66,22,cream);
  for (let i=0;i<2;i++) {
    const y = i*3.55+2;
    m.box(i*3,y,0,23-5*i,3.6,14,cream);
    m.box(i*3,y,6.8,21-5*i,3.3,0.54,glass);
    m.box(i*3,y+1.79,1,25-5*i,0.4,17,white);
    m.box(i*3,y+1.55,9.21,25-5*i,0.08,0.17,gold,true);
    for (let x=-9+5*i;x<=9;x+=3) m.box(x,y,7.2,0.23,3.5,0.24,white);
  }
  m.box(-8,5,3,4.1,10,5,0xbe867d);
  for (const x of [-10,10]) {
    m.box(x,0.6,12,8,1.8,1.4,0x26604b);
    m.box(x,0.36,12,9,0.75,2,cream);
    m.box(x,1.8,12,5,0.19,0.17,aqua,true);
  }
}

function tender(m) {
  // Bridge tender's house on a pier, with the lift gate raised.
  m.cylinder(0,-2.3,0,3.9,6,steel);
  m.cylinder(0,3,0,3,6,cream);
  m.cylinder(0,6.9,0,3.1,2.2,glass);
  m.cylinder(0,5.61,0,3.8,0.4,white);
  m.cylinder(0,8.24,0,3.9,0.44,cream);
  m.cylinder(0,9.45,0,4,2.12,0xc25c43,false,0.2);
  for (let j=0;j<12;j++) m.cylinder(3.1*Math.cos(j*Math.PI/6),6.9,3.1*Math.sin(j*Math.PI/6),0.13,2.2,white);
  for (let j=0;j<11;j++) m.box(-4.5,j*0.71,0,0.19,0.72,0.16,j%2 ? white : red,true);
  m.cylinder(-4.5,7.7,0,0.2,0.27,red,true);
}

// A covered garage hides the far end of each traffic-only feeder.
function garage(m, sc) {
  m.box(0,5,-14,22,11,10,dark);
  for (const k of [-1,1]) {
    m.box(k*7,3.26,1,5.8,6.9,28,steel);
    m.box(k*7,3.4,15,5.85,5.9,0.12,glass);
    for (let j=0;j<4;j++) m.box(k*7,1.12+j*1.5,15.14,5.95,0.09,0.12,aqua,true);
    m.box(k*4.07,3.4,0,0.16,6.9,30,dark);
    m.box(k*4.03,3.3,15.1,0.22,6.6,0.23,gold,true);
  }
  m.box(0,7.4,0,20.5,2.28,31,cream);
  m.box(0,8.44,0,20.7,0.22,31.2,aqua,true);
  m.box(0,9.8,-1,18.8,2.6,26,glass);
  m.box(0,11.25,-1,19.4,0.38,26.4,cream);
  m.box(0,0,0,8.7,0.05,28,dark);
  for (let j=0;j<4;j++) m.box(0,6.22,j*5-1,5,0.13,0.3,white,true);
  m.sign(0,7.4,15.53,7.15,2.04,lettering(sc,'P A R K','MIAMI','#a7fff9','hotel'));
}

function signals(m) {
  for (const k of [-1,1]) m.cylinder(k*10,3.72,0,0.15,7.44,dark);
  m.box(0,7.2,0,20.3,0.19,0.26,dark);
  for (const x of [-4,0,4]) {
    m.box(x,6.83,0.18,1.95,0.86,0.46,0xe9a433);
    m.box(x,6.83,0.39,1.86,0.77,0.09,dark);
    for (let j=-1;j<=1;j++) m.part(new THREE.CylinderGeometry(0.223,0.223,0.21,12)
      .rotateX(Math.PI/2).translate(x+0.6*j,6.83,0.5),j===1 ? 0x46ff98 : 0x101a23,j===1);
  }
}

export class Landmarks {
  constructor(sc) {
    this.sc = sc;
    this.bySlot = new Map();
    this.templates = new Map();
    this.materials = [
      sc.mat(new THREE.MeshLambertMaterial({vertexColors:true})),
      sc.mat(new THREE.MeshBasicMaterial({vertexColors:true,color:new THREE.Color().setScalar(sc.hi ? 1.65 : 1)})),
    ];
  }
  clear(slot) {
    const batch = this.bySlot.get(slot);
    if (batch) this.sc.group.remove(batch);
    this.bySlot.delete(slot);
  }
  dispose() {
    for (const group of this.templates.values()) group.traverse(obj => obj.geometry?.dispose());
    for (const slot of this.bySlot.keys()) this.clear(slot);
  }
  fill(slot, s0, length) {
    const road = this.sc.w.road, x = road.station(s0), batch = new THREE.Group();
    const place = (key, build, at, d, angle = Math.PI, y = 0, scale = 1, sea = false) => {
      if (at < x || at >= x+length) return;
      if (!this.templates.has(key)) {
        const m = new Model();
        build(m);
        this.templates.set(key,m.finish(this.materials));
      }
      const p = road.toWorld(s0+at-x,d);
      const o = this.templates.get(key).clone();
      o.position.set(p.x, (sea ? this.sc.m.sea : p.y) + y,p.z);
      o.rotation.y = p.h + angle;
      o.scale.setScalar(scale);
      batch.add(o);
    };
    const edge = at => road.wallAt(s0+at-x);
    for (const d of DISTRICTS) {
      const at = districtSign(d);
      place(d.id,m=>streetSign(m,this.sc,d,false),at,edge(at)+0.94);
    }
    for (const t of TAPERS) if (t.to<t.from) {
      const at = t.a-128;
      place('merge',m=>streetSign(m,this.sc,null,true),at,edge(at)+0.97);
    }
    if (x<800) {
      for (let j=0;j<4;j++) {
        const at = x+20+40*j, style = (j+Math.floor(x/160)*3)%4;
        place('deco'+style,m=>deco(m,this.sc,style),at,edge(at)+11.5,Math.PI/2,0,1+(j%2)*0.075);
      }
      const color = [aqua,gold,pink][(x/160)%3];
      place('hut'+color,m=>rescue(m,color),x+82,-19,-Math.PI/2-0.34,-1.1);
    }
    for (const t of TAPERS) {
      const exit = t.from > t.to, at = exit ? t.a : t.b;
      const d = (Math.max(t.from,t.to)-1)*LANE_W/2 + SLIP_WIDTH;
      const turn = Math.atan(2 * SLIP_WIDTH / SLIP);
      place('garage', m=>garage(m,this.sc),at,d,exit ? Math.PI-turn : turn);
    }
    for (const at of SIGNALS) place('lights',signals,at,0);
    place('liner',ship,1826,-76,0.59,0,1,true);
    for (const at of [1540,1600,1660,1996,2056,2116]) place('crane',crane,at,-101,0,0,1,true);
    for (const at of [1596,1768,1960,2132,4512,4650,4816,4930,5060]) {
      const side = at>4400 && at%3 ? -1 : 1;
      place('yacht',m=>ship(m,true),at,side*(35+at%32),1.16,0,at%5 ? 0.22 : 0.31,true);
    }
    for (const at of MOVERS) place('mover',mover,at,0,Math.PI-0.31);
    for (const at of [4664,4912]) place('tender',tender,at,edge(at)+5.4,Math.PI);
    if (x>=3680 && x<4480 || x>=5280) {
      for (let j=0;j<4;j++) {
        const at = x+20+j*40;
        if (TAPERS.some(t=> t.to<t.from ? at>=t.a-SLIP-20 && at<=t.a+40 : at>=t.b-40 && at<=t.b+SLIP+20)) continue;
        place('villa',villa,at,edge(at)+19,Math.PI/2,0,0.89+0.08*(j%3));
      }
    }
    if (batch.children.length) {
      this.bySlot.set(slot,batch);
      this.sc.group.add(batch);
    }
  }
}
