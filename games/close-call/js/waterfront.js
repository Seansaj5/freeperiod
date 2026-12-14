// World-space scenery. All of these meshes share the road's streaming slots,
// fog, daylight and camera origin, including the opposite shore of the bay.
import * as THREE from 'three';
import { mergeGeos } from './gfx.js';
import { feeder, slipOffset, skyClearance, RAMPS, SLIP, SLIP_WIDTH } from './miami.js';
import { LANE_W, SHOULDER } from './road.js';
import { hash } from './util.js';

const ivory=0xfff1d8, navy=0x243857, teal=0x26aeaf, coral=0xf2746d, bronze=0xb57751;
const glass=0x285775, lime=0x78a046, green=0x23745b;
class Kit {
  parts=[]; colors=[]; uv=[];
  add(g,x,y,z,color,rooms=false) {
    const geo=g.translate(x,y,z).toNonIndexed();
    this.parts.push(geo);
    this.colors.push(color);
    const {position,normal}=geo.attributes;
    for (let i=0;i<position.count;i++) {
      if (rooms && Math.abs(normal.getY(i))<0.5)
        this.uv.push((position.getX(i)+position.getZ(i))/49,Math.max(0,position.getY(i))/56);
      else this.uv.push(0,-1);
    }
  }
  box(x,y,z,w,h,d,c,rooms) { this.add(new THREE.BoxGeometry(w,h,d),x,y,z,c,rooms); }
  post(x,y,z,r,h,c) { this.add(new THREE.CylinderGeometry(r,r*1.15,h,8),x,y,z,c); }
  geo() {
    const g=mergeGeos(this.parts,this.colors);
    g.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2));
    return g;
  }
}

// The silhouettes vary independently of height. Window coordinates are in
// metres so the projecting setbacks never stretch a single room over a wall.
export function waterfrontBlock(style) {
  const k=new Kit();
  k.box(0,-2,0,55,7,53,0x899eae);
  k.box(0,2,0,54,1,52,green);
  k.box(0,5,0,42,6,38,ivory,true);
  k.box(0,8.2,0,44,0.8,40,ivory);
  for (let j=0;j<3;j++) {
    const w=style===0 ? 34-j*6 : style===1 ? 24 : 31-j*2;
    const d=style===1 ? 32-j*6 : 27-j*3, x=style===2 ? j*2 : 0;
    const bottom=8.5+j*20;
    k.box(x,bottom+10,0,w,20,d,0xb0dee9,true);
    k.box(x,bottom+20,0,w+1.6,0.9,d+1.6,ivory);
    if (style===2) for (let n=1;n<5;n++) k.box(x,bottom+n*4,0,w+1,0.41,d+1,0xbce1f0);
    for (const side of [-1,1]) k.box(x+side*(w/2-1),bottom+10,0,1.2,20,d+0.65,ivory);
  }
  k.box(0,70,0,11,4,12,0x93aabc);
  if (style===1) {
    k.box(5,46,0,6,55,9,navy);
    k.post(5,80,0,0.32,19,ivory);
    k.post(5,89,0,0.57,1.4,coral);
  }
  return k.geo();
}

function gardens() {
  const k=new Kit();
  k.box(0,0,0,2.3,0.58,8,ivory);
  k.box(0,0.31,0,2.12,0.08,7.8,green);
  for (let i=0;i<9;i++) {
    const x=(i%2-0.5)*0.84, z=i*0.82-3.3;
    k.add(new THREE.SphereGeometry(1,6,4).scale(0.75,0.56+(i%3)*0.16,0.95),x,0.85,z,[green,0x43935c,lime][i%3]);
    for (let j=0;j<2;j++) k.add(new THREE.SphereGeometry(0.147,4,2),
      x+Math.cos(i+j)*0.42,1.37+i%3*0.16,z+j*0.18, i%2 ? 0xfb608d : 0xffc562);
  }
  return k.geo();
}

function waterside() {
  const k=new Kit();
  // Two-storey floating clubhouse, timber finger piers and boarding lamps.
  k.box(0,0.35,0,21,0.83,42,bronze);
  for (const s of [-1,1]) {
    k.box(s*9.8,0.6,0,1,0.45,43,ivory);
    for (let j=-2;j<=2;j++) {
      const z=10*j;
      k.box(s*17,0.39,z,14,0.63,1.45,bronze);
      for (const x of [11,18,23]) {
        k.post(x*s,0.56,z,0.23,3.7,navy);
        k.post(x*s,2.46,z,0.24,0.19,ivory);
      }
    }
  }
  for (let i=0;i<2;i++) {
    const y=2.4+i*3.4;
    k.box(0,y,0,13-i*3,3.3,20-i*5,glass,true);
    k.box(0,y+1.6,0,17-i*3,0.39,24-i*5,ivory);
    k.box(0,y+1.38,0,17-i*3,0.16,24-i*5,teal);
    for (const s of [-1,1]) for(let j=-2;j<=2;j++) k.post(s*(7-i*1.5),y,j*(5-i),0.17,3.3,ivory);
  }
  k.post(3,10,0,0.082,6,navy);
  k.box(4.57,12,0,3.1,1.54,0.06,coral);
  return k.geo();
}

function sailboat() {
  const k=new Kit();
  k.add(new THREE.CylinderGeometry(1,0.72,1.47,10).scale(1.8,1,5.6),0,0.34,0,ivory);
  k.add(new THREE.CylinderGeometry(1,1,0.23,10).scale(1.79,1,5.53),0,0.8,0,navy);
  k.box(0,1.36,-0.38,2.76,0.82,4.8,glass);
  k.box(0,1.84,-0.5,2.91,0.17,4.86,ivory);
  k.post(0,8,0.7,0.092,15.5,navy);
  k.box(0,2.55,-1.37,0.12,0.13,4.4,navy);
  // A full sail with camber and two contrasting bands.
  for (const side of [-1,1]) for (let j=0;j<9;j++) {
    const sail=new THREE.PlaneGeometry(1,1,5,1), a=sail.attributes.position;
    for (let i=0;i<a.count;i++) {
      const u=a.getX(i)+0.5,v=(j+a.getY(i)+0.5)/9;
      a.setXYZ(i,0.55*(1-v)*Math.sin(u*Math.PI),2.72+v*(side<0?12.7:9.9),0.7+side*(0.14+4.28*u*(1-v)));
    }
    sail.computeVertexNormals();
    k.add(sail,0,0,0, j===2 || j===6 ? (side>0?teal:coral) : ivory);
  }
  return k.geo();
}

function market() {
  const k=new Kit();
  k.box(0,0,0,13,0.4,7.2,ivory);
  k.box(0,1.56,-1.2,11,3.25,4.1,teal);
  k.box(0,1.92,0.85,10,1.52,0.12,navy);
  k.box(0,1.1,1.25,10.8,0.18,1.3,ivory);
  k.box(0,3.45,-0.82,12,0.39,5.45,ivory);
  for (let i=-8;i<=8;i++) {
    k.add(new THREE.BoxGeometry(0.68,0.1,2.2).rotateX(0.25),i*0.68,3,1.78,i%2 ? coral : ivory);
    k.box(i*0.68,2.64,2.84,0.68,0.28,0.12,i%2 ? coral : ivory);
  }
  for (const x of [-5,0,5]) k.post(x,1.5,2.68,0.078,3,ivory);
  for (let j=-3;j<=3;j++) {
    k.post(j*1.24,0.58,2.13,0.06,0.86,navy);
    k.post(j*1.24,0.98,2.13,0.28,0.14,coral);
    k.post(j*1.24,1.37,1.14,0.1,0.4,0xffbd4a);
  }
  for (let i=0;i<3;i++) k.box(-3+i*3,2.05,0.99,1.68,0.77,0.09,[coral,teal,0xffbb59][i]);
  return k.geo();
}

export class Waterfront {
  constructor(sc) {
    this.sc=sc;
    const reach=sc.w.graphics.sceneryScale;
    this.blocks=[0,1,2].map(i=>sc.pool(waterfrontBlock(i),sc.facade,24,true));
    const matte=sc.mat(new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));
    this.garden=sc.pool(gardens(),matte,26);
    this.garden.maxSq=(120+90*reach)**2;
    this.club=sc.pool(waterside(),sc.facade,2);
    this.sail=sc.pool(sailboat(),matte,12);
    this.kiosk=sc.pool(market(),matte,5);
    this.kiosk.maxSq=(200+145*reach)**2;
    this.guides=sc.pool(mergeGeos([
      new THREE.CylinderGeometry(0.075,0.12,0.96,7).translate(0,0.44,0),
      new THREE.CylinderGeometry(0.091,0.091,0.19,7).translate(0,0.89,0),
    ],[navy,0x64ffcc]),sc.mat(new THREE.MeshBasicMaterial({vertexColors:true})),32);
    this.ramps=sc.pool(new THREE.BoxGeometry(0.24,0.32,4.55),sc.mat(new THREE.MeshLambertMaterial({color:0xe8dfcf})),50);
  }

  fill(slot,s0,x,land,shade) {
    const sc=this.sc, {road,seed}=sc.w, sea=sc.m.sea;
    const at=(s,d)=>road.toWorld(s,d);
    const random=(s,j)=>hash(seed+854,s,j);
    const block=(s,d,y,height,scale,style)=>{
      const p=at(s,d);
      this.blocks[style].add(slot,p.x,y,p.z,p.h+0.17*(random(s,6)-0.5),scale,height,scale,0,
        [0xa9deef,0xffd6ca,0xbfcaf1,0xb6e8db][Math.floor(random(s,4)*4)]);
    };
    // Across the bay, leave open channels and uninterrupted ocean views.
    // The next row is staggered to get parallax out of the gaps.
    for (const side of [-1,1]) {
      const onBay=side<0 || x>=1440 && x<2240 || x>=4480 && x<5120;
      if (side<0 && x<800) continue;
      for (let j=0;j<4;j++) {
        const s=s0+20+40*j, t=random(s,side);
        if (t<0.15 && onBay) continue;
        const pos=onBay ? 314 : 168;
        const scale=0.82+0.29*random(s,23);
        block(s,side*(pos+22*random(s,56)),onBay?sea:road.elev(s)-0.55,
          0.28+1.26*t*t,scale,Math.floor(random(s,side*5)*3));
        if (t>0.45) block(s+19,side*(pos+92),sea,0.65+1.85*random(s,9),1.15,(j+1)%3);
      }
    }
    if ([1440,1920,2560,3680,4160,4480,4800,5120,5440].includes(x)) {
      const side=x===1440 || x===1920 || x===4800 ? 1 : -1;
      const s=s0+88, d=side*(x===2560 ? 115 : 88), p=at(s,d);
      this.club.add(slot,p.x,sea,p.z,p.h);
      for (const j of [-15,-5,5,15]) {
        const q=at(s+j,d-side*17);
        this.sail.add(slot,q.x,sea,q.z,p.h+Math.PI/2,0.86,0.83+0.46*random(s,j),0.86);
      }
    }
    if (x<800 || x>=1440 && x<2240 || x>=3680) {
      const s=s0+32,p=at(s,-(100+107*random(s,8)));
      this.sail.add(slot,p.x,sea,p.z,p.h+0.54,1.3,1.42,1.3);
    }
    for (let j=0;j<8;j++) {
      const s=s0+10+j*20;
      if (!land(s)) continue;
      const station=road.station(s), ramp=feeder(station), edge=road.wallAt(s);
      const near=RAMPS.some(t=>Math.abs(station-(t.dest?t.a:t.b)) < 45);
      const gap=ramp ? Math.max(0,slipOffset(station,ramp)-LANE_W/2-SHOULDER) : 0;
      // Fill the broad apron outside each fork, respecting both portal wings.
      const island=x>=3680 && x<4480 || x>=5120;
      if (ramp || near || island || x>=1440 && x<2560) {
        const off=near ? 48 : ramp ? gap+22 : 38;
        const p=at(s,edge+off);
        const k=0.82+0.52*random(s,16);
        sc.palms.add(slot,p.x,p.y-0.44,p.z,j,k,k,k);
        this.garden.add(slot,p.x,p.y-0.08,p.z,p.h,1.5,1.52,2.42);
        if (!near && !ramp && island && j%2===0)
          block(s,edge+65,p.y-0.75,0.25+random(s,11)*0.39,0.72,j%3);
      }
      if (skyClearance(station)) {
        // Follow the taper instead of planting a straight row across the landing.
        const off=Math.max(8,road.skyway.offset(s)+11-edge);
        const p=at(s,edge+off);
        sc.palms.add(slot,p.x,p.y-0.32,p.z,0.79*j,0.92,0.97+random(s,21)*0.36,0.92);
        this.garden.add(slot,p.x,p.y-0.11,p.z,p.h+road.skyway.heading(s),1.15,1.26,1.84);
        shade(s,1,off,2,8);
        if(j%2 && off<23) {
          const q=at(s,edge+off+10);
          this.kiosk.add(slot,q.x,q.y-0.2,q.z,q.h+Math.PI/2);
          shade(s,1,off+10,5.2,9);
        }
      }
      if (ramp && !near && j%2===0) {
        const offset=gap+10;
        const p=at(s,edge+offset);
        this.garden.add(slot,p.x,p.y-0.1,p.z,p.h-0.21,1.2,1.26,1.43);
        shade(s,1,offset,2.1,7.8);
      }
      if (!ramp && (island || near || x>=2560 && x<3680)) {
        const p=at(s,edge+5.45);
        this.garden.add(slot,p.x,p.y-0.11,p.z,p.h,0.78,0.95,1.47);
        shade(s,1,5.45,1.8,7.6);
      }
      if ((ramp || x===5120) && j%2 && !near) {
        const offset=gap+12;
        const p=at(s,edge+offset);
        this.kiosk.add(slot,p.x,p.y-0.18,p.z,p.h+Math.PI/2);
        shade(s,1,offset,6,10);
      }
      if (!ramp && j===(x%320 ? 1 : 5) && (x<800 || x>=3680 && x<4480 || x>=5120)) {
        const p=at(s,-edge-(x<800?13:7.42));
        this.kiosk.add(slot,p.x,p.y-(x<800?0.61:0.3),p.z,p.h-Math.PI/2,0.77,0.82,0.77);
        shade(s,-1,x<800?13:7.42,4,7);
      }
    }
    for (let j=0;j<40;j++) {
      const s=s0+2+j*4, station=road.station(s), ramp=feeder(station);
      if (!ramp) continue;
      const advance=ramp.dest ? ramp.a-station : station-ramp.b;
      if (advance<16) continue;
      const d=road.halfAt(s)-LANE_W/2+slipOffset(station,ramp);
      const yaw=(ramp.dest?-1:1)*Math.atan(2*SLIP_WIDTH/SLIP*(1-advance/SLIP));
      for (const side of [-1,1]) {
        if (side<0 && d-road.wallAt(s)<3.6) continue;
        const p=at(s,d+side*3.12);
        this.ramps.add(slot,p.x,p.y,p.z,p.h+yaw);
        if (j%2) this.guides.add(slot,p.x,p.y+0.12,p.z,p.h);
      }
    }
  }
}
