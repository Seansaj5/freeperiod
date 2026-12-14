// Exterior surfaces for the player fleet. Station t runs from the tail to the nose.
// All seams, intakes and shut lines use the same surface functions as the panels.
import { PAINT,GLASS,TRIM,METAL,white,ink,graphite,silver,tau,sides,mix,sat,ease,blend,seq,sorted,grid,rail,pod,pack } from './surfaces.js';
import { occupant } from './occupants.js';
import { fascia } from './fascia.js';
import { runningGear } from './wheels.js';

const themes={
  rally:{pin:0.024,hip:0.022,waist:0.032,roll:0.051,lip:0.041,trim:0xe72436,front:0.29,back:0.204},
  six:  {pin:0.042,hip:0.033,waist:0.051,roll:0.055,lip:0.032,trim:0xb8e6e5,front:0.36,back:0.295},
  eight:{pin:0.019,hip:0.039,waist:0.043,roll:0.044,lip:0.044,trim:0xffb55c,front:0.258,back:0.232},
  arc:  {pin:0.034,hip:0.027,waist:0.044,roll:0.058,lip:0.027,trim:0x6fe2ff,front:0.363,back:0.278},
  r:    {pin:0.076,hip:0.061,waist:0.066,roll:0.064,lip:0.036,trim:0xff6836,front:0.409,back:0.285},
  wedge:  {pin:0.022,hip:0.024,waist:0.029,roll:0.03,lip:0.039,trim:0xff924a,front:0.261,back:0.201},
  utility:{pin:0.017,hip:0.035,waist:0.027,roll:0.046,lip:0.057,trim:0xc1c6cf,front:0.25,back:0.19},
  aero:   {pin:0.091,hip:0.078,waist:0.083,roll:0.053,lip:0.041,trim:0xc5ff35,front:0.418,back:0.337},
};
const bell=(t,center,w)=>Math.exp(-(((t-center)/w)**2));
const levels=[0,0.036,0.085,0.122,0.16,0.24,0.37,0.51,0.62,0.71,0.773,0.804,0.842,0.902,0.955,0.983,1];

function surfaces(b,sh,hi) {
  const {L,hl,R,wr,axZ}=sh, hw=b.W/2, id=b.design, style=themes[id], [rear,front]=b.axle;
  const z=t=>t*L-hl;
  const start=style.back/L, end=1-style.front/L;
  const width=t=>hw-style.pin*(1-Math.max(bell(t,rear,0.14),bell(t,front,0.146)))
    -0.012*bell(t,front,0.155)-0.024*ease((start+0.079-t)/0.09)-0.038*ease((t-end+0.073)/0.095);
  const belt=t=>Math.max(sh.top(t)+0.009,2*wr+0.139-1.5*Math.min(...axZ.map(a=>(z(t)-a)**2)));
  const foot=t=>b.clear+0.026*ease((t-end+0.105)/0.105)+0.036*ease((start+0.09-t)/0.09);
  const height=(t,v)=>mix(foot(t),belt(t),v);
  const ratio=(t,y)=>(y-foot(t))/(belt(t)-foot(t));
  const arch=t=>{
    const dz=Math.min(...axZ.map(a=>Math.abs(a-z(t))));
    return dz>R+1e-6 ? 0 : Math.max(0,ratio(t,wr+Math.sqrt(Math.max(0,R*R-dz*dz))));
  };
  // The sill tucks in under the door. A second crease travels diagonally into the rear haunch.
  function side(t,v,s=1,d=0) {
    const shoulder=0.784+0.05*Math.cos(7*t);
    const crease=0.19+0.18*ease((0.61-t)/0.27);
    const y=height(t,v);
    const x=width(t)-style.roll*ease((v-0.817)/0.205)**1.75
      -0.046*(1-ease(v/0.195))
      -style.waist*bell(v,0.425,0.237)*bell(t,0.51,0.21)
      +style.hip*(0.48*bell(v,shoulder,0.067)+0.43*bell(v,crease,0.069))*bell(t,0.48,0.29)
      +0.009*bell(v,0.84,0.112);
    return [s*(x+d),y,z(t)];
  }
  function deck(t,u,s=1,d=0) {
    const [w,y,zz]=side(t,1), a=Math.abs(u), center=sh.base(t)+(b.hoodCrown??0.024)+0.043;
    const h=mix(center,y+0.044,ease((a-0.48)/0.34))
      +0.017*(1-a*a)-0.044*ease((a-0.826)/0.174)
      +0.035*bell(a,0.45,0.05)*ease((t-0.645)/0.12)*(id==='eight'?0.42:0)
      -0.011*bell(a,0.60,0.053)*ease((t-0.64)/0.084);
    return [w*u*s,h+d,zz];
  }
  const arches=hi?32:20;
  const ts=[...seq(hi?60:38,start,end),b.cab.f0,b.cab.r0];
  for(const a of axZ) {
    for(const angle of seq(arches,0,Math.PI)) ts.push((a+hl+R*Math.cos(angle))/L);
    for(const s of sides) ts.push((a+hl+s*(R+0.001))/L,(a+hl+s*(R+0.026))/L);
  }
  const stations=sorted(ts.filter(t=>t>=start && t<=end));
  const across=[0,0.1,0.24,0.33,0.406,0.453,0.5,0.55,0.596,0.639,0.696,0.765,0.824,0.887,0.94,0.978,1];
  return {id,b,sh,L,hl,hw,z,wr,R,axZ,start,end,hi,style,belt,foot,height,ratio,arch,side,deck,stations,across,arches,levels};
}

function body(B,C) {
  const {b,hi,hw,L,hl,wr,R,axZ,side,deck,arch,ratio,stations,across,arches,start,end,id,style}=C;

  const topGrid=hi?across:across.filter((_,i)=>i%2===0);
  for(const s of sides) {
    const bands=hi?levels:levels.filter((_,i)=>i%2===0);
    const path=stations.map(t=>({t,cut:arch(t)}));
    grid(B,PAINT,white,[-4*s,0.42,0],path,bands,({t,cut},v)=>side(t,Math.max(v,cut),s));
    // The floor of the passenger cell drops below the windows behind the cowl.
    for(const [a,e] of [[start,b.cab.r0],[b.cab.f0,end]]) {
      if(e<=a) continue;
      grid(B,PAINT,white,[0,-3,0],sorted([a,...stations.filter(t=>t>a&&t<e),e]),topGrid,(t,u)=>deck(t,u,s));
    }
    // Inside the greenhouse the narrow shoulder runs continuously past the pillars.
    const a=Math.max(start,b.cab.r0),e=b.cab.f0;
    const cabin=sorted([a,...stations.filter(t=>t>a&&t<e),e]);
    const shoulder=hi?[0.675,0.75,0.824,0.887,0.94,0.978,1]:[0.675,0.824,0.94,1];
    grid(B,PAINT,white,[0,-3,0],cabin,shoulder,(t,u)=>deck(t,u,s));
    B.shell=true;
    grid(B,TRIM,graphite,[0,-4,0],cabin,[0,0.35,0.675],(t,u)=>deck(t,u,s,-0.004));
    B.shell=false;
    // Rolled wheel openings. Return the painted flange into the wheel well.
    for(const az of axZ) {
      const path=[-1,...seq(arches,0,Math.PI),4];
      const point=(a,k,d)=>{
        const low=a===-1||a===4;
        const angle=low?(a===-1?0:Math.PI):a;
        const t=(az+hl+(R+k)*Math.cos(angle))/L;
        const h=low?0.028:ratio(t,wr+(R+k)*Math.sin(angle));
        const p=side(t,h,s);
        p[0]=s*(mix(Math.abs(p[0]),hw-0.009,0.8)+d);
        return p;
      };
      const cross=[[-0.006,-0.053],[-0.006,0],[0,0.012],[0.012,0.015],[style.lip,0.006],[style.lip+0.014,-0.024]];
      for(let j=1;j<cross.length;j++) {
        const dark=j<3 || (id==='rally' && j<5);
        grid(B,dark?TRIM:PAINT,dark?graphite:white,[0,wr,az],path,[j-1,j],(a,k)=>point(a,...cross[k]));
      }
      grid(B,TRIM,ink,[s*hw,wr,az],path,1,(a,k)=>point(a,-0.005,-0.024-k*0.34));
      // Close the inside of the wheel well, also when the front wheels turn.
      grid(B,TRIM,ink,[0,wr,az],path,1,(a,k)=>{
        const [,y,z]=point(a,-0.005,0);
        return [s*(hw-0.344),mix(b.clear,y,k),z];
      });
      for (const angle of [-1,4]) {
        const [,y,z]=point(angle,-0.005,0);
        grid(B,TRIM,ink,[0,wr,az],1,1,(u,v)=>[s*(hw-0.344+0.288*u),mix(b.clear,y,v),z]);
      }
    }
  }
  B.box(0,b.clear+0.19,0,b.W-0.69,0.37,b.L-0.5,ink,TRIM);
  B.box(0,b.clear+0.018,0,b.W-0.105,0.038,(axZ[1]-axZ[0])-2*R,ink,TRIM);
}

function flanks(B,C) {
  const {id,L,hl,side,hw,style,axZ,R}=C;
  const a=(axZ[0]+hl+R+0.009)/L, e=(axZ[1]+hl-R-0.009)/L;
  const fast=id==='r'||id==='aero', classic=id==='eight',ev=id==='arc';
  const split=ev||id==='utility'?0.444:0, end=e-(fast||ev?0.025:classic?0.069:0.057), start=fast?0.441:Math.max(a+0.023,end-(classic?1.45:1.38)/L);
  for (const s of sides) {
    const S=(t,v,d=0.0075)=>side(t,v,s,d);
    const ctr=[-s*4,0.4,0];
    const sill=(t,v)=>S(t,0.008+v*(0.081+0.082*(1-ease((t-a)/0.08))+0.02*ease((t-e+0.06)/0.06)),0.069+0.02*(1-v));
    const cuts=seq(18,a,e);
    grid(B,TRIM,ink,ctr,cuts,[0,0.2,0.84,1],sill);
    grid(B,TRIM,graphite,[0,-1,0],cuts,1,(t,u)=>blend(sill(t,1),S(t,0.173,-0.052),u));
    grid(B,TRIM,ink,[0,3,0],cuts,1,(t,u)=>blend(sill(t,0),S(t,0,-0.113),u));
    for(const t of [a,e]) grid(B,TRIM,ink,[s*hw,0.14,0],1,1,(j,u)=>blend(sill(t,j),S(t,j*0.125,-0.074),u));
    rail(B,ev?METAL:TRIM,ev?silver:id==='rally'?style.trim:0x545664,cuts.map(t=>sill(t,0.24)),0.005,4);
    // The sill carries a short inlaid strip that rises out of the
    // diffuser. Three milled slashes pick up the brake caliper colour.
    const trim=style.trim;
    rail(B,TRIM,trim,seq(16,a+0.01,e-0.015).map(t=>sill(t,0.52)),0.008,5);
    for (let i=0;i<3;i++) {
      const t=a+0.034+i*0.018;
      grid(B,METAL,i===2?trim:silver,ctr,1,4,(u,v)=>S(t+u*0.008+v*0.019,0.255+0.114*v,0.013));
    }
    // Jambs follow the waist and turn inward at the sill. A flush handle in a milled pocket.
    const doors=split?[[a+0.026,split],[split,end]]:[[start,end]];
    for (let i=0;i<doors.length;i++){
      const [t0,t1]=doors[i];
      const back=v=>t0+0.014*(1-ease((v-0.16)/0.18))-0.019*ease((v-0.49)/0.47);
      const nose=v=>i===0&&split ? t1+0.014*(1-ease((v-0.16)/0.18))-0.019*ease((v-0.49)/0.47)
        : t1-0.012*(1-ease((v-0.16)/0.13))+0.018*ease((v-0.53)/0.44);
      const seam=[...seq(18,0.983,0.186).map(v=>S(back(v),v)),...seq(14,back(0.186),nose(0.186)).map(t=>S(t,0.186))];
      if(i===doors.length-1) seam.push(...seq(18,0.186,0.976).map(v=>S(nose(v),v)));
      rail(B,TRIM,0x191b21,seam,0.0039,4);
      const th=t0+0.034, v=fast?0.812:0.855;
      const [x,y,z]=S(th,v,0.004);
      pod(B,TRIM,0x161922,[x,y,z],[0.012,0.023,0.102],12,0.65);
      pod(B,classic?METAL:fast||ev?TRIM:PAINT,classic?silver:fast||ev?graphite:white,[x+s*0.011,y+0.005,z],[0.016,0.012,0.079],12,0.58);
    }
    if (fast) {
      const vent=(u,v,d)=>S(mix(a+0.006+0.013*v,0.354+0.093*v,u),0.169+0.666*v-0.065*u,d);
      grid(B,TRIM,ink,ctr,7,10,(u,v)=>vent(u,v,0.011));
      for(let j=1;j<6;j++) rail(B,TRIM,0x323444,seq(7).map(u=>vent(u,0.15*j,0.017)),0.006,4);
      grid(B,PAINT,white,ctr,9,5,(u,v)=>vent(0.96+0.144*v,u,0.012+0.063*(1-v)*Math.sin(Math.PI*u)));
      grid(B,TRIM,graphite,[s*hw,0.4,1],9,1,(u,v)=>vent(0.96,u,0.012+v*0.063*Math.sin(Math.PI*u)));
    } else if (!ev) {
      for(let j=0;j<(classic?3:1);j++){
        const c=e-0.012-j*0.012;
        const port=(u,v)=>S(c-(1-v)*(classic?0.011:0.026)+u*(classic?0.006:0.014),0.497+v*0.243,0.01);
        grid(B,TRIM,ink,ctr,2,7,port);
        rail(B,METAL,0x999ba7,seq(7).map(v=>port(0,v)),0.004,4);
      }
    }
  }
}

// A bowed windscreen and rear glass sit between painted rails. The side glass
// has a separate rising lower edge, quarter lights and rubber window channels.
function greenhouse(B,windows,C) {
  const {id,b,z,hw,deck,side,start,hi}=C,c=b.cab;
  const wagon=id==='arc'||id==='utility', hatch=id==='rally', exotic=id==='r'||id==='aero', coupe=id==='six';
  const rear=Math.max(start,c.r0), front=c.f0;
  const r1=c.r1+(hatch?0.016:0),f1=c.f1;
  const mid=(r1+f1)/2, span=(f1-r1)/2;
  const split=wagon?0.423:hatch?0.333:coupe?0.403:exotic?0.46:0.385;
  const rearPillar=hatch?0.053:exotic?0.205:wagon?0.078:0.114;
  const a=rear+rearPillar, e=front-0.019;
  const stations=sorted([rear,r1,f1,front,a,e,split-0.012,split+0.012,
    ...seq(hi?40:24,rear,front),...seq(6,a,a+0.058),...seq(4,e-0.041,e)]);
  function shape(t) {
    const u=sat(Math.min((t-rear)/(r1-rear),(front-t)/(front-f1)));
    const k=u+u*u*(1-u)*(t>f1?0.71:0.94);
    const edge=deck(t,0.878), base=deck(t,0);
    const x=hw*c.gw*(1-0.03*bell(t,mid,0.16)-0.066*(1-k));
    const rx=mix(x*0.955,hw*c.w,k)*(1-0.038*Math.min(1,((t-mid)/span)**2));
    const top=mix(Math.max(edge[1]-0.042,base[1])-0.016,c.h-0.022*Math.min(1,((t-mid)/span)**2),k);
    return {x,rx,y:deck(t,x/side(t,1)[0])[1]-0.013,top,k};
  }
  const sidepane=(t,v,s,d=0)=>{
    const {x,y,rx,top,k}=shape(t);
    const ax=mix(x,rx,v)+0.026*k*4*v*(1-v);
    return [s*(ax+d),mix(y,top-0.027*k,v),z(t)];
  };
  const roof=(t,u,s,d=0)=>{
    const {rx,top,k}=shape(t);
    return [s*rx*u,top-0.027*k*Math.abs(u)**4+0.025*(1-u*u)+d,z(t)];
  };
  B.shell=true;
  for(const s of sides) {
    const ctr=[-4*s,0.8,0];
    const lower=t=>0.091+0.819*(1-ease((t-a)/(exotic?0.096:0.105)))+0.093*ease((t-e+0.036)/0.036);
    const upper=t=>0.911-0.184*ease((t-e+0.032)/0.032);
    const levels=t=>{
      const lo=lower(t),up=upper(t);
      return [0,lo-0.04,lo,mix(lo,up,0.36),mix(lo,up,0.74),up,up+0.035,1];
    };
    for(let i=1;i<stations.length;i++) {
      const p=stations[i-1],q=stations[i],t=(p+q)/2;
      const pillar=t<a || t>e;
      const bpost=Math.abs(t-split)<(wagon||hatch?0.012:0.006);
      const cuts=pillar?[0,0.23,0.6,0.91,1]:[0,1,2,3,4,5,6,7];
      for(let j=1;j<cuts.length;j++) {
        const trim=!pillar && (j===2||j===6||bpost);
        const window=!pillar && !trim && j>2 && j<=5;
        const bright=wagon && trim && !bpost;
        grid(window?windows:B,window?GLASS:bright?METAL:trim?TRIM:PAINT,
          window?0x344763:bright?0x8d9ba9:trim?ink:white,ctr,[p,q],[cuts[j-1],cuts[j]],
          (t,k)=>sidepane(t,pillar?k:levels(t)[k],s));
      }
      const wind=t>f1, back=t<r1, engine=back&&exotic;
      const roofCuts=[0,0.31,0.58,0.76,0.884,0.914,0.963,1];
      for(let j=1;j<roofCuts.length;j++){
        const rim=j>=6, seal=j===5&&(wind||back);
        const glass=!rim&&!seal&&!engine&&(wind||back);
        const pano=wagon&&!rim;
        const darkRoof=(hatch||exotic)&&!wind&&!back;
        const slot=glass||pano?GLASS:seal||darkRoof||engine?TRIM:PAINT;
        const hex=glass?0x3e4c63:pano?0x151c29:seal||engine?ink:darkRoof?0x12151b:white;
        grid(glass?windows:B,slot,hex,[0,-3,z(t)],[p,q],[roofCuts[j-1],roofCuts[j]],(t,u)=>roof(t,u,s));
      }
    }
    // Deep base seals hide the ends of the screens inside the deck.
    for(const t of [rear,front]){
      grid(B,TRIM,ink,[0,0.8,z(mid)],seq(16),1,(u,v)=>blend(roof(t,u,s),deck(t,roof(t,u,s)[0]*s/side(t,1)[0],s,-0.028),v));
    }
    for(const t of [r1,f1]) rail(B,TRIM,ink,seq(12,0,0.915).map(u=>roof(t,u,s,0.001)),0.009);
    if(hi && !exotic) for(let i=1;i<=9;i++){
      const t=mix(rear,r1,i/11);
      rail(B,TRIM,0x362a2b,seq(8,0,0.866).map(u=>roof(t,u,s,0.002)),0.0014,3);
    }
    if(wagon) rail(B,METAL,0x919dae,seq(14,r1-0.018,f1+0.023).map(t=>roof(t,0.93,s,0.017)),0.021,8,0.74);
    // Mirrors have a tapered stalk, a lower shadow break, a glass inset and an indicator lens.
    const t=front-0.052, [x,y,zz]=sidepane(t,0.19,s);
    const mx=s*(hw+0.068), my=y+0.03;
    rail(B,TRIM,graphite,[[x-s*0.036,y-0.039,zz+0.018],[mx-s*0.065,y-0.025,zz-0.006],[mx,y,zz-0.022]],u=>0.038-0.021*u,8,0.72);
    pod(B,PAINT,white,[mx,my,zz],[0.111,0.059,0.086],hi?20:12,0.77);
    pod(B,TRIM,ink,[mx,my-0.016,zz-0.017],[0.114,0.046,0.077],12,0.66);
    pod(B,GLASS,0x57697b,[mx,my-0.001,zz-0.07],[0.094,0.043,0.027],12,0.72);
    rail(B,METAL,0xf7dbad,seq(8,0.05,1.26).map(a=>[mx+s*0.113*Math.sin(a),my+0.002,zz+0.089*Math.cos(a)]),0.005);
    // Thin wiper blades lie on the glass, without the windscreen stalks in the cockpit view.
    rail(B,TRIM,ink,seq(10,-0.04,0.823).map(u=>roof(front-0.009-0.01*u,u,s,0.004)),0.006);
    // Exterior seat silhouettes through the tint. They are culled with the rest of the cabin in first person.
    const seat=s*hw*0.38,base=b.cab.h-0.49,sz=z(split+0.011);
    pod(B,TRIM,0x171721,[seat,base+0.043,sz],[0.222,0.245,0.095],12,0.54,-0.066);
    pod(B,TRIM,0x23232f,[seat,base+0.254,sz-0.071],[0.133,0.118,0.087],12,0.65,-0.025);
    for(const u of sides) rail(B,TRIM,exotic?0xe74817:0x51525b,[[seat+u*0.153,base-0.077,sz+0.119],[seat+u*0.155,base+0.152,sz+0.045],[seat+u*0.1,base+0.198,sz+0.016]],0.023,5);
  }
  const eyeZ=z(split+0.011)+0.161;
  occupant(B,hw*0.375,c.h-0.193,eyeZ,Math.max(0.24,z(front)-0.55-eyeZ),Object.keys(themes).indexOf(id),hi);
  // The dash, shelf and steering wheel cut off the view through the bottom of the glass.
  pod(B,TRIM,ink,[0,deck(front,0)[1],z(front)-0.244],[hw*0.774,0.074,0.225],16,0.57);
  if (!exotic) pod(B,TRIM,ink,[0,deck(rear,0)[1],z(rear)+0.211],[hw*0.705,0.066,0.236],16,0.54);
  const wheel=seq(24,0,tau).map(a=>[hw*0.373+0.163*Math.cos(a),b.cab.h-0.452+0.154*Math.sin(a),z(front)-0.551+0.038*Math.sin(a)]);
  rail(B,TRIM,0x10111b,wheel,0.021,6);
  if(hatch||wagon){
    rail(B,TRIM,ink,seq(13,-0.64,0.24).map(u=>roof(rear+0.019+0.011*u,u,1,0.017)),0.011);
    pod(B,TRIM,graphite,roof(rear+0.012,0,1,0.019),[0.032,0.024,0.021],10);
  }
  if(!exotic) pod(B,TRIM,graphite,roof(r1+0.037,0,1,0.023),[0.026,0.058,0.098],12,0.82,-0.035);
  // Stamped rear sun shades, a raised luggage rack, and a ram-air duct
  // follow the roof curvature. All three disappear with the cabin in seat view.
  if(id==='wedge') {
    for(let i=0;i<7;i++){
      const t=mix(rear+0.016,r1-0.033,i/6);
      const slat=(u,v)=>roof(t+0.024*v,u*0.854,1,0.012+0.048*(1-v));
      grid(B,TRIM,ink,[0,-2,z(t)],seq(16,-1,1),1,slat);
      rail(B,TRIM,graphite,seq(16,-1,1).map(u=>slat(u,0)),0.008,4);
    }
    for(const s of sides) rail(B,TRIM,ink,seq(14,rear+0.01,r1).map(t=>roof(t,0.81,s,0.024)),0.016);
  }
  if(id==='utility'){
    for(const t of [r1+0.062,f1-0.069]){
      for(const s of sides) pod(B,TRIM,graphite,roof(t,0.918,s,0.043),[0.052,0.058,0.093],10,0.61);
      rail(B,METAL,0x89939f,seq(16,-1,1).map(u=>roof(t,u,1,0.085)),0.033,8,0.68);
    }
  }
  if(id==='aero'){
    const inlet=(u,v)=>roof(0.25+v*0.25,Math.sin(u)*(0.134+0.167*v),1,
      -0.012+(0.041+0.099*v)*Math.cos(u));
    const arc=seq(20,-Math.PI/2,Math.PI/2);
    grid(B,PAINT,white,[0,0,0],arc,16,inlet);
    grid(B,TRIM,ink,[0,1,-1],arc,1,(u,v)=>blend(inlet(u,1),roof(0.5,0,1,0.004),v));
    rail(B,TRIM,graphite,arc.map(u=>inlet(u,1)),0.012);
    for(const side of sides) {
      const fin=(t,v)=>roof(t,0.835+v*0.035,side,0.133*(1-ease((t-0.13)/0.289))*v+0.006);
      grid(B,TRIM,graphite,[0,0,0],seq(12,0.143,0.412),1,fin);
      rail(B,TRIM,C.style.trim,seq(12,0.143,0.412).map(t=>fin(t,1)),0.007);
    }
  }
  if(exotic){
    for(let i=0;i<8;i++) {
      const t=rear+0.012+i*0.033;
      const blade=(u,v)=>roof(t+0.022*v,u*(0.77-i*0.009),1,0.009+0.033*(1-v));
      grid(B,TRIM,0x303341,[0,-3,z(t)],seq(16,-1,1),1,blade);
      rail(B,TRIM,0x51545b,seq(16,-1,1).map(u=>blade(u,0)),0.005,4);
    }
  }
  B.shell=false;
}

function aero(B,tail,C) {
  const {b,id,hw,deck,z,end,start,hi}=C;
  const isR=id==='r'||id==='aero', eight=id==='eight', hatch=id==='rally', wagon=id==='arc'||id==='utility';
  for(const s of sides){
    const a=b.cab.f0+0.007;
    const ridge=(t,v)=>deck(t,mix(isR?0.78:0.711,isR?0.42:0.546,(t-a)/(end-a))+v*0.038,s,
      0.005+0.011*v*Math.sin(Math.PI*(t-a)/(end-a)));
    grid(B,PAINT,white,[0,-1,0],seq(15,a,end),1,ridge);
    rail(B,TRIM,0x28252d,seq(15,a,end).map(t=>ridge(t,0)),0.0037,4);
    if(eight) {
      const bulge=(u,v)=>deck(mix(a,end,u),v*(0.382-u*0.089),s,0.004+(0.017+0.043*Math.sin(Math.PI*u))*(1-v**6));
      grid(B,TRIM,0x1e2029,[0,-3,0],12,8,bulge);
      grid(B,TRIM,0x141519,[0,-2,0],seq(10,a,end),[0,0.023],(t,v)=>deck(t,v+0.413-0.089*(t-a)/(end-a),s,0.005));
    }
    if(eight||isR||id==='six'){
      const n=isR?3:5;
      for(let i=0;i<n;i++){
        const t=a+(0.18+0.42*i/n)*(end-a),x=isR?0.231:eight?0.46:0.276;
        const blade=(u,v)=>deck(t+v*0.015+u*0.01,mix(x,x+(eight?0.142:0.229),u),s,0.008+0.012*(1-v));
        grid(B,TRIM,ink,[0,-3,0],7,1,blade);
        rail(B,TRIM,0x454753,seq(7).map(u=>blade(u,0)),0.005,4);
      }
    }
  }
  for(const s of sides) {
    if(id==='utility'){
      const {axZ,wr,R,L,hl,side,foot,belt}=C;
      for(const center of axZ){
        const flare=(u,v)=>{
          const r=R+v*0.052, t=(center+hl+r*Math.cos(u))/L;
          return side(t,(wr+r*Math.sin(u)-foot(t))/(belt(t)-foot(t)),s,0.015+0.018*(1-v));
        };
        grid(B,TRIM,graphite,[-s,0,0],38,3,(u,v)=>flare(u*Math.PI,v));
        rail(B,TRIM,ink,seq(30,0,Math.PI).map(u=>flare(u,1)),0.008,4);
      }
      const step=axZ[1]-axZ[0]-2*R;
      pod(B,TRIM,ink,[s*hw,0.21,0],[0.094,0.046,step/2],16,0.39);
      for(const j of [0,1,2]) B.box((hw+0.02*j)*s,0.254,0,0.012,0.009,step*0.9,silver,METAL);
    }
    if(id==='wedge'){
      // Recessed headlamp covers and two-tone rocker trim.
      const cover=(u,v)=>deck(0.818+v*0.102,0.49+u*0.34,s,0.009);
      grid(B,PAINT,white,[0,-1,0],9,6,cover);
      for(const v of [0,1]){
        rail(B,TRIM,ink,seq(12).map(u=>cover(u,v)),0.004);
        rail(B,TRIM,ink,seq(9).map(u=>cover(v,u)),0.004);
      }
      for(const v of [0.58,0.615]) rail(B,TRIM,v===0.58?graphite:ink,
        seq(24,0.273,0.697).map(t=>C.side(t,v,s,0.009)),0.009);
    }
  }
  // Airfoil sections with a curved trailing edge and a brake strip let into the lip.
  const high=hatch||wagon, wing=b.wing;
  const t=wing?0.082:high?b.cab.r1+0.02:start+0.028;
  const Z=z(t), W=hw*(id==='aero'?0.971:high?b.cab.w*1.012:wing?0.875:0.879);
  const Y=high?b.cab.h+0.032:deck(t,0)[1]+(id==='aero'?0.296:wing?0.177:eight?0.061:0.049);
  const depth=high?0.251:wing?0.214:0.153;
  const profile=[[0,0],[0.29,-0.026],[0.87,-0.04],[1,-0.033],[0.96,-0.021],[0.68,-0.011],[0.05,0.021],[0,0.015],[0,0]];
  const P=(u,v,h)=>[W*u,Y+h+u*u*(wing?0.034:high?-0.056:-0.011),Z+depth*(v-(high?0.94:0.53))+0.072*u*u];
  const us=seq(hi?26:14,-1,1);
  B.shell=true;
  const ctr=[0,Y-0.014,Z-(high?0.136:0.03)];
  for(let j=1;j<profile.length;j++) {
    const paint=j>=5&&(hatch||wing);
    grid(B,paint?PAINT:TRIM,paint?white:j===8?0x373948:0x141620,ctr,us,[j-1,j],(u,k)=>P(u,...profile[k]));
  }
  for(const s of sides) {
    grid(B,TRIM,graphite,ctr,profile,1,([v,h],u)=>blend(P(s,v,h),P(s,0.42,-0.009),u));
    if(wing) {
      const x=s*W*0.6;
      const row=(y,w,z)=>[[x-w,y,z-0.053],[x+w,y,z-0.053],[x+w,y,z+0.074],[x-w,y,z+0.074]];
      B.hexa([...row(deck(t,0.55)[1]-0.04,0.036,Z+0.099),...row(Y-0.007,0.015,Z-0.004)],graphite,TRIM);
      pod(B,TRIM,ink,[W*s,Y+0.024,Z+0.059],[0.012,0.062,0.142],12,0.48,-0.024);
      rail(B,TRIM,C.style.trim,[P(0.69*s,0,0.019),P(0.91*s,0,0.019),P(s,0,0.016)],0.008,6);
      for(const lift of [0.006,0.052]) B.lathe(s*W,Y+lift,Z+0.029,'x',[[0.011,s*0.009],[0.008,s*0.017],[0,s*0.017]],8,silver,METAL);
    } else {
      const p=u=>P(s*u,0,0);
      grid(B,TRIM,ink,[0,Y,Z+0.5],seq(12),1,(u,v)=>blend(p(u),[s*u*W,Y-(high?0.099:0.121),Z+(high?-0.08:0.036)],v));
    }
  }
  // Recess the brake strip in a graphite channel with individual lenses.
  const span=wing?0.67:high?0.47:0.223;
  rail(B,TRIM,ink,seq(20,-span-0.012,span+0.012).map(u=>P(u,0.021,0.007)),0.013,5);
  const strip=(u,v)=>P(u*span,-0.058,0.001+0.016*v);
  const cells=wing?24:high?18:10;
  for(let j=0;j<cells;j++) grid(tail,PAINT,0xff2031,[0,Y,Z+2],[-1+2*j/cells,-1+2*(j+0.91)/cells],1,strip);
  B.shell=false;
}

export function playerGeometry(b,sh,hi,bakeWheels,{Builder,bake,flareQuads}) {
  const C=surfaces(b,sh,hi);
  const B=new Builder(), head=new Builder(),tail=new Builder(),windows=new Builder();
  body(B,C);
  flanks(B,C);
  greenhouse(B,windows,C);
  aero(B,tail,C);
  const {hx,hy,tx,ty,exhausts}=fascia(B,head,tail,C);
  const {wheel,brakes,at}=runningGear(C,Builder);
  if(bakeWheels) for(const [x,y,z] of at) {
    bake(B,wheel,x,y,z); bake(B,brakes,x,y,z);
  }
  return {
    parts:pack(B,46,true), windows:pack(windows,58)[GLASS], head:pack(head)[PAINT],tail:pack(tail)[PAINT],
    headGlow:flareQuads(1,[-hx,hx],hy,0.374,0xcce5ff,C.hl),
    tailGlow:flareQuads(-1,[-tx,tx],ty,0.318,0xff1b25,C.hl),
    wheel:bakeWheels?null:{parts:pack(wheel),brakes:pack(brakes)[TRIM],r:b.wheel,at},
    exhausts,hl:C.hl,hw:C.hw,roofH:b.cab.h,
  };
}
