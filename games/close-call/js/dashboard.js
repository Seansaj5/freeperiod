import * as THREE from 'three';
import { screenPlane, shade } from './cabin-kit.js';
import { drawScreen } from './gauges.js';

const PI = Math.PI, chrome = 0xc6cbd4, black = 0x0a0b10, satin = 0x414958;
export const CL_W = 512, CL_H = 232;

// Instrument faces, bezels and switches share the same inclined mounting plane.
// In this frame x moves to the driver's right and z points back into the cabin.
export function mount(G, group, hi, x,y,z,yaw,rake,fn) {
  const panel=new THREE.Group();
  panel.rotation.set(-rake, PI+yaw,0,'YXZ');
  panel.position.set(x,y,z);
  panel.updateMatrix();
  group.add(panel);
  function screen(x,y,w,h,pw,ph,kind,style) {
    const s=screenPlane(w,h,pw,ph,hi);
    s.mesh.position.set(x,y,0.001);
    s.mesh.userData.own=true;
    panel.add(s.mesh);
    if (kind) { drawScreen(s.g,pw,ph,kind,style); s.tex.needsUpdate=true; }
    return s;
  }
  G.in(panel.matrix,()=>fn(screen));
}

function dialRing(G,x,y,r,n=48) {
  G.at(x,y,0,0,0,0,()=>{
    G.lathe([[r+0.004,0],[r+0.003,0.006],[r,0.009],[r-0.001,0.009],[r-0.003,0.003]],n,0x313743,'trim');
    G.lathe([[r+0.002,0.007],[r+0.001,0.0095],[r-0.001,0.0095]],n,chrome,'metal');
  });
}

function knob(G,x,y,r,hi,color) {
  G.at(x,y,0,0,0,0,()=>{
    G.lathe([[r+0.003,-0.001],[r+0.003,0.003],[r,0.005],[r,0.016],[r-0.002,0.019],[0,0.019]],24,black,'trim');
    G.lathe([[r,0.013],[r,0.018],[r-0.002,0.02],[r-0.003,0.02]],24,chrome,'metal');
    if (hi) for (let j=0;j<24;j++) G.at(0,0,0,0,0,j*PI/12,()=>G.box(0,r,0.01,0.0012,0.001,0.009,satin,'trim'));
    G.box(0,r*0.58,0.0202,0.0017,r*0.45,0.001,color,'glow');
  });
}

// Vent internals sit behind the machined rim. Combine the fins with the dash meshes.
function vent(G,x,y,r,R) {
  const kind=R.vent;
  G.at(x,y,0,0,0,0,()=>{
    if (kind==='rect' || kind==='slim') {
      const h=kind==='slim'?0.022:0.059;
      G.rbox(0,0,0,0.121,h,0.016,0.008,chrome,'metal');
      G.rbox(0,0,0.007,0.114,h-0.006,0.006,0.004,black,'trim');
      const n=kind==='rect'?2:0;
      for (let j=-n;j<=n;j++) G.box(0,j*0.009,0.012,0.106,0.0025,0.005,satin,'trim');
      G.rbox(0,0,0.014,0.029,0.005,0.004,0.002,chrome,'metal');
      return;
    }
    const n=kind==='hex'?6:40;
    G.lathe([[r+0.005,-0.01],[r+0.005,0.004],[r+0.003,0.009],[r-0.005,0.009],[r-0.007,0.002],[0,0.002]],n,black,'trim');
    G.lathe([[r+0.004,0.006],[r+0.003,0.01],[r,0.011],[r-0.002,0.01]],n,chrome,'metal');
    G.lathe([[r-0.004,0.009],[r-0.005,0.01]],n,R.glow,'glow');
    if (kind==='turbine') {
      for(let i=0;i<10;i++) G.at(0,0,0,0,0,i*PI/5,()=>{
        G.at(r*0.07,r*0.45,0.006,0,0.35,-0.28,()=>G.rbox(0,0,0,0.006,r*0.64,0.004,0.001,0x707889,'metal'));
      });
      G.lathe([[0.012,0.005],[0.011,0.014],[0.009,0.015],[0,0.015]],24,0x383f4a,'trim');
      G.box(0,0,0.016,0.012,0.002,0.002,chrome,'metal');
    } else {
      for(let j=-2;j<=2;j++) G.box(0,r*j*0.28,0.006,r*(1.56-0.125*Math.abs(j)),0.003,0.006,satin,'trim');
      G.rbox(0,0,0.011,0.028,0.005,0.008,0.002,chrome,'metal');
    }
  });
}

function binnacle(G,R,w,h,hi) {
  const wide=R.fam==='gt', twin=R.bin==='twin';
  const radius=wide?0.017:0.038;
  G.rbox(0,0,-0.029,w+0.03,h+0.027,0.052,radius,R.dash,'soft');
  G.rbox(0,0,-0.004,w+0.015,h+0.014,0.008,radius*0.64,black,'trim');
  if (wide) return;
  // A stitched, double-wall brow following the dial contour.
  const edge=(u,z,offset)=>{
    const x=(w/2+0.022)*Math.sin(PI*u/2);
    const rise=1-Math.abs(u)**3;
    const dip=twin?0.011*Math.exp(-u*u*24):0;
    const y=-0.013 + rise*(h/2+0.045-dip+offset);
    return [x+offset*u,y - Math.max(0,-z-0.045)*0.52, z];
  };
  const strip=(z,e)=>Array.from({length:49},(_,i)=>edge(i/24-1,z,e));
  const outside=[[-0.18,0.003],[-0.11,0.006],[-0.045,0.006],[0.012,0.005],[0.028,0.002],[0.031,0]].map(([z,e])=>strip(z,e));
  G.loft(outside,R.dash,'leather',{loop:false,ctr:[0,-0.025,-0.09]});
  G.loft([strip(0.031,0),strip(0.03,-0.008),strip(0.003,-0.012),strip(-0.05,-0.013)],black,'soft',{loop:false,ctr:[0,0.18,0.16]});
  G.tube(strip(0.031,-0.003),0.0018,6,shade(R.panel,0.08),'soft');
  if (hi) for(let i=0;i<58;i++){
    const u=i/29-1;
    G.tube([edge(u,0.032,0),edge(u+0.021,0.032,0)],0.00076,4,R.accent,'soft',{caps:false});
  }
}

// Moulded dashboard. Each section rolls down over the leading edge then sweeps
// inward into a shadow gap, trim band and lower crash pad.
function shell(G,R,X,yd,zd,zb,yb,floor,hi) {
  const [trimSlot,trimCol]=R.trim;
  const profile=[
    [0.029,0],[0.013,0.001],[0.004,-0.001],[-0.004,-0.007],[-0.008,-0.015],
    [-0.008,-0.026],[-0.004,-0.033],[0.005,-0.038],[0.016,-0.04],[0.016,-0.052],
    [0.004,-0.055],[0.003,-0.061],[0,-0.099],[-0.002,-0.107],[0.002,-0.113],
    [0.011,-0.116],[0.012,-0.123],[0.002,-0.129],[-0.002,-0.139],[-0.001,-0.16],
    [0.009,-0.191],[0.026,-0.216],[0.078,-0.249],[0.154,-0.31]
  ];
  const wing=x=>Math.pow(Math.abs(x)/X,3.8);
  const surface=(x,z,y)=>[x,yd+y+wing(x)*0.039,zd+z-wing(x)*0.127+Math.cos(x*5)*0.007];
  const line=(z,y)=>Array.from({length:55},(_,i)=>surface((i/27-1)*X,z,y));
  const rings=profile.map(([z,y])=>line(z,y));
  const across=(a,b,col,slot,top=false)=>{
    for(let i=0;i<a.length-1;i++){
      const mid=[a[i][0],a[i][1]-(top?0.24:0.005),a[i][2]+(top?0.006:0.16)];
      G.quad(a[i],a[i+1],b[i+1],b[i],col,mid,slot);
    }
  };
  const back=rings[0].map(([x])=>[x,yb+0.002,zb+0.06]);
  const upper=back.map(([x,y,z],i)=>[x,(y+rings[0][i][1])/2+0.006,(z+rings[0][i][2])/2]);
  across(back,upper,shade(R.dash,-0.22),'soft',true);
  across(upper,rings[0],R.dash,'soft',true);
  for(let i=0;i<rings.length-1;i++){
    let col=R.dash, slot='leather';
    if (i>=6) {col=black;slot='trim';}
    if (i>=10&&i<=13) {col=trimCol;slot=trimSlot;}
    if (i>=16) {col=i<21?R.panel:shade(R.panel,-0.42);slot='soft';}
    across(rings[i],rings[i+1],col,slot,i<=2);
  }
  across(rings.at(-1),back.map(([x])=>[x,floor,zb]),0x0f1014,'soft');
  G.tube(line(-0.008,-0.018),0.0013,6,shade(R.dash,0.05),'soft');
  G.tube(line(0.007,-0.039),0.0019,6,chrome,'metal');
  if(R.extras.strip) G.tube(line(0.005,-0.048),0.0017,6,R.glow,'glow');
  if(hi) for(let x=-X+0.01;x<X-0.01;x+=0.011) {
    G.tube([surface(x,-0.0086,-0.023),surface(x+0.0064,-0.0086,-0.023)],0.00065,4,R.accent,'soft',{caps:false});
  }
  for (const s of [-1,1]) {
    const end=surface(s*X,-0.015,0);
    // Continuous upper door cap under the triangular quarter glass.
    G.tube([[s*X,end[1]-0.034,end[2]-0.57],[s*X,end[1]-0.03,end[2]],
      [s*(X-0.023),yb-0.025,zb]],0.043,12,R.dash,'leather',{squash:[1.45,0.81]});
    for(let i=0;i<3;i++) {
      const pts=Array.from({length:13},(_,j)=>{
        const x=s*(0.22+j*0.032), t=(x-0.4)*0.002;
        return [x,(yb+yd)/2+0.009+wing(x)*0.02,zb-0.048-i*0.009+t];
      });
      G.tube(pts,0.003,5,0x0d111a,'trim');
    }
  }
}

function controls(G,x,y,width,R,hi) {
  G.at(x,y,0,0,0,0,()=>{
    G.rbox(0,0,-0.007,width,0.05,0.015,0.012,black,'trim');
    const r=0.015;
    for(const s of [-1,1]) knob(G,s*(width/2-0.025),0,r,hi,s<0?0x73ceff:0xff4a2e);
    const pitch=(width-0.102)/5;
    for(let j=-2;j<=2;j++){
      const x=j*pitch;
      G.rbox(x,0,0.003,pitch-0.002,0.023,0.012,0.003,j===0?0x621817:0x353a44,'trim');
      if(!j) G.tube([[-0.005,-0.004,0.01],[0,0.005,0.01],[0.005,-0.004,0.01]],0.0009,4,0xff6053,'glow',{closed:true});
      else {
        G.box(x,0.003,0.01,0.008,0.0015,0.001,0xcdd3cf,'glow');
        G.box(x,-0.006,0.0095,pitch*0.6,0.002,0.002,chrome,'metal');
        if (j===1) G.box(x,0.003,0.01,0.0015,0.008,0.001,0xcdd3cf,'glow');
      }
    }
  });
}

export function buildDashboard({G,group,R,hi,X,yd,zd,zb,yb,ex,floorY}) {
  shell(G,R,X,yd,zd,zb,yb,floorY,hi);
  const ev=R.fam==='gt', classic=R.fam==='muscle', race=R.fam==='superc';
  const clusterAt=new THREE.Vector3(ex,yd+0.056,zd-0.032);
  let cluster, telemetry;
  const w=0.278, h=w*CL_H/CL_W;
  mount(G,group,hi,ex,clusterAt.y,clusterAt.z,0,0.34,screen=>{
    binnacle(G,R,w,h,hi);
    cluster=screen(0,0,w,h,CL_W,CL_H);
    if(R.bin==='twin') for (const side of [-1,1]) dialRing(G,side*w*(classic?0.24:0.25),-h*0.02,h*(classic?0.45:0.44));
    if(R.bin==='hood') dialRing(G,0,0,h*0.465);
  });

  // The outer vents curve back towards the seats with the ends of the dash.
  for(const s of [-1,1]) {
    const x=s*(X-0.142), wing=(Math.abs(x)/X)**3.8;
    mount(G,group,hi,x,yd-0.067+0.039*wing,zd-0.039-0.127*wing,s*0.36,0.205,()=>{
      G.rbox(0,0,-0.032,0.139,0.119,0.059,0.044,R.dash,'soft');
      vent(G,0,0,0.047,R);
    });
  }
  const style={glow:R.glow,acc:R.cluster.acc};
  const kind=R.screen;
  if(classic) {
    mount(G,group,hi,-0.092,yd-0.004,zd-0.053,-0.18,0.24,screen=>{
      G.rbox(0,-0.038,-0.034,0.358,0.207,0.065,0.031,R.panel,'leather');
      G.rbox(0,-0.012,-0.009,0.342,0.135,0.015,0.021,0x181517,'trim');
      for(let i=-1;i<=1;i++){
        const x=i*0.104;
        dialRing(G,x,0.007,0.042,40);
        G.at(x,0.007,0,0,0,0,()=>{
          for(let j=-6;j<=6;j++) G.at(0,0,0,0,0,j*0.338,()=>G.box(0,0.034,0.003,0.0016,j%3?0.003:0.007,0.001,0xffe4b3,'glow'));
          G.at(0,0,0,0,0,0.6-i*1.4,()=>G.box(0,0.012,0.005,0.0022,0.035,0.002,0xff5226,'glow'));
          G.lathe([[0.005,0.005],[0.004,0.008],[0,0.008]],12,chrome,'metal');
        });
      }
      screen(0,-0.079,0.16,0.042,256,72,'radio',style);
      for (const s of [-1,1]) knob(G,s*0.12,-0.079,0.02,hi,R.glow);
    });
  } else {
    const w=ev?0.333:race?0.193:0.248, h=ev?0.142:race?0.219:0.121;
    const x=ev?-0.061:race?-0.062:-0.096;
    mount(G,group,hi,x,yd+(ev?0.048:race?-0.018:0.009),zd-(ev?0.044:0.068),ev?-0.08:-0.255,ev?0.29:0.235,screen=>{
      const frame=ev?0.021:0.034;
      G.rbox(0,-0.011,-0.054,w+frame+0.012,h+0.061,0.096,0.029,R.dash,'leather');
      G.rbox(0,0,-0.013,w+frame,h+0.024,0.019,0.012,satin,'metal');
      G.rbox(0,0,-0.005,w+0.016,h+0.016,0.009,0.008,black,'trim');
      const panel=screen(0,0,w,h,race?264:384,race?300:190,kind,style);
      if (race) telemetry=state=>{
        drawScreen(panel.g,264,300,kind,style,state);
        panel.tex.needsUpdate=true;
      };
      controls(G,0,-h/2-0.039,w,R,hi);
      if(!ev) {
        const offset=w/2+0.067;
        for (const sign of [-1,1]) {
          G.at(sign*offset,-0.018,-0.014,0,-sign*0.16,0,()=>{
            G.rbox(0,0,-0.044,0.115,0.128,0.087,0.048,R.dash,'soft');
            vent(G,0,0,0.042,R);
          });
        }
      }
    });
  }
  return {cluster,clusterAt,telemetry};
}
