import { PAINT,GLASS,TRIM,METAL,white,ink,graphite,silver,tau,sides,mix,sat,ease,blend,seq,sorted,grid,rail,pod } from './surfaces.js';

const lamp=0xff1022, ice=0xe9f8ff, dark=0x080911, red=0x83081c;
const round=(v,k=0.62)=>Math.sign(v)*Math.abs(v)**k;

// Cross-car bumper sections. The surface used to fit the grille, optics and apron
// is the same one which rolls around to the wings and up on to the bonnet.
function end(B,C,dir) {
  const {style,side,deck,start,end,levels,hl,hi,id}=C;
  const front=dir>0,t=front?end:start, length=front?style.front:style.back;
  const ctr=[0,0.45,-dir*3];
  const depth=u=>length*Math.sqrt(Math.max(0,1-Math.abs(u)**9))*(1-0.24*u*u);
  const drop=front?(id==='r'?0.119:id==='eight'?0.059:0.092):0.081;
  function P(u,v,d=0){
    const [w,y,z]=side(t,v), h=side(t,1)[1], top=deck(t,u)[1];
    const shoulder=ease((v-0.64)/0.36);
    const dy=(top-h-drop*(1-Math.abs(u)**4))*(v*0.53+shoulder*0.47);
    const edge=ease((v-0.867)/0.133);
    // Forward lip, bumper roll, and a shallow inset in the lamp band.
    const profile=0.968-0.182*(1-ease(v/0.235))+0.046*ease((v-0.301)/0.086)
      -0.061*ease((v-0.469)/0.119)+0.02*ease((v-0.77)/0.099)-0.216*edge**2;
    return [w*u+Math.sign(u)*d*u**4,y+dy,z+dir*(depth(u)*profile+d)];
  }
  const cuts=hi?sorted([...seq(24),...C.across,0.966,0.989,0.997,0.9997])
    :sorted([...C.across.filter((_,i)=>i%2===0),0.19,0.982,0.995,0.9997]);
  const rows=hi?sorted([...levels,0.22,0.298,0.33,0.44,0.55,0.585,0.735,0.938,0.968,0.995])
    :[0,0.085,0.16,0.24,0.30,0.37,0.46,0.51,0.587,0.62,0.773,0.842,0.955,1];
  for(const s of sides) {
    grid(B,PAINT,white,ctr,cuts,rows,(u,v)=>P(s*u,v));
    grid(B,PAINT,white,[0,-3,0],cuts,[0,0.33,0.68,0.931,1],(u,v)=>{
      const p=blend(deck(t,u,s),P(s*u,1),v);
      p[1]+=0.012*Math.sin(Math.PI*v)*(1-u*u);
      return p;
    });
    grid(B,TRIM,ink,[0,3,0],cuts,1,(u,v)=>blend(P(s*u,0),side(t,0,s*u),v));
  }
  return {P,ctr,front,dir,hi,t,length,hl};
}

// Frame with rolled corners and a recessed face, expressed in local coordinates
// so the lamps, grille fins, chrome and light guides all wrap round the corner.
function bezel(B,E,sign,x0,x1,y0,y1,opts={}) {
  const {P,ctr}=E;
  const {lean=0,taper=0,rise=0,bow=0,corner=0.024,glass=false,d=0.015,rim=graphite,fill=dark,lip=0.023}=opts;
  const map=(u,v,h=0)=>{
    const round=sat((0.14-Math.min(v,1-v))/0.14);
    const curve=(lean+taper*(1-2*u))*(v-0.5)+(1-2*u)*corner*round*round;
    const x=mix(x0,x1,u)+curve*(x0===0?sat(2*u):1);
    const y=mix(y0,y1,v)+rise*u+bow*4*u*(1-u);
    return P(sign*x,y,d+h);
  };
  const n=Math.max(E.hi?6:4,Math.ceil((x1-x0)*(E.hi?16:8)));
  const us=seq(n), vs=E.hi?[0,0.034,0.092,0.19,0.42,0.65,0.87,0.966,1]:[0,0.081,0.18,0.55,0.867,1];
  grid(B,glass?GLASS:TRIM,fill,ctr,us,vs,map);
  const dx=lip/(x1-x0),dy=lip/(0.66*(y1-y0));
  for (const side of [0,1]) {
    const k=side*2-1;
    for (const horiz of [true,false]){
      if(!horiz && side===0 && x0===0) continue;
      const pt=(u,v)=>{
        const t=[0,0.58,1][v],a=u+(x0===0&&horiz?u:2*u-1)*(horiz?dx:dy)*t, b=side+k*t*(horiz?dy:dx);
        const out=[0,0.023,-d+0.003][v];
        return horiz?map(a,b,out):map(b,a,out);
      };
      grid(B,TRIM,rim,ctr,horiz?us:vs,[0,1],pt);
      grid(B,TRIM,0x12151e,ctr,horiz?us:vs,[1,2],pt);
    }
  }
  // Seal the outboard end of the housing where it wraps around the fender.
  grid(B,TRIM,rim,[-sign*3,0.45,E.dir*E.hl],vs,1,(v,u)=>map(1,v,-d-0.012+u*(d+0.025)));
  return map;
}

function lamps(B,lit,E,C) {
  const {ctr,front,hi,P}=E, {id}=C;
  const race=id==='r'||id==='aero',ev=id==='arc',classic=id==='eight',rally=id==='rally',six=id==='six';
  for(const s of sides){
    const band=(panel,u0,u1,v,h,hex,d=0.011,slant=0)=>{
      const n=Math.max(1,Math.ceil((u1-u0)*14));
      grid(lit,PAINT,hex,ctr,seq(n,u0,u1),1,(u,t)=>panel(u+slant*(t-0.5), (typeof v==='function'?v(u):v)+h*t,d));
    };
    const orb=(M,x,y,rx,ry,brake=false)=>{
      const n=hi?32:14;
      const ring=(B,mat,col,r0,r1,h,k=h)=>{
        grid(B,mat,col,ctr,seq(n,0,tau),1,(a,v)=>M(x+Math.cos(a)*mix(r0,r1,v)*rx,y+Math.sin(a)*mix(r0,r1,v)*ry,mix(h,k,v)));
      };
      ring(B,TRIM,ink,1.15,0.99,0.005,0.021);
      ring(B,METAL,brake?0x8c4452:0xc4cbdd,1.01,0.944,0.021,0.025);
      ring(B,GLASS,brake?0x67071b:0x465775,0.95,0,0.024,0.038);
      ring(lit,PAINT,brake?lamp:ice,0.891,0.706,0.033,0.036);
      ring(B,TRIM,brake?0x4a0918:ink,0.603,0.48,0.04);
      ring(lit,PAINT,brake?0xff4232:0xc0eaff,0.361,brake?0.264:0,0.041);
      if(hi) for(let i=0;i<12;i++){
        grid(B,METAL,brake?0x9d1222:silver,ctr,[i*tau/12,i*tau/12+0.02],[0.59,0.7],(a,r)=>M(x+Math.cos(a)*rx*r,y+Math.sin(a)*ry*r,0.039));
      }
    };
    if(id==='wedge') {
      const M=bezel(B,E,s,front?0.373:0.066,0.941,front?0.546:0.544,front?0.763:0.846,
        {corner:0.013,lip:0.014,glass:true,fill:front?0x233449:0x300d21});
      if(front){
        for(const u of [0.051,0.441]) band(M,u,u+0.34,0.19,0.59,ice);
        band(M,0.823,0.962,0.19,0.59,0xff9027);
      }else{
        for(const u of [0.495,0.815]) orb(M,u,0.51,0.113,0.407,true);
        for(let j=0;j<3;j++) band(M,0,0.329,0.217+j*0.239,0.053,lamp);
      }
      continue;
    }
    if(id==='utility'){
      const M=bezel(B,E,s,front?0.4:0.31,0.952,front?0.546:0.513,0.864,
        {corner:0.028,rise:0.024,lip:0.018,glass:true});
      const tint=front?ice:lamp;
      band(M,0.037,0.933,0.741,0.112,tint);
      band(M,0.838,0.933,0.086,0.656,tint);
      for(let j=0;j<4;j++) band(M,0.086+j*0.188,0.212+j*0.188,front?0.332:0.17,front?0.24:0.414,tint);
      continue;
    }
    if(id==='aero'){
      const M=bezel(B,E,s,front?0.414:0,0.942,front?0.486:0.62,front?0.694:0.855,
        {corner:0.012,rise:front?0.135:0.027,lean:0.042,lip:0.013,glass:true});
      band(M,0.012,0.953,u=>0.659+0.113*Math.sin(u*Math.PI),0.099,front?ice:lamp);
      const n=front?6:12;
      for(let j=0;j<n;j++){
        const u=0.087+0.84*j/n;
        band(M,u,u+0.56/n,0.114,0.169+0.275*u,front?ice:lamp,0.012,0.045);
      }
      continue;
    }
    if (front) {
      if(classic){
        const M=bezel(B,E,s,0,0.929,0.524,0.84,{taper:0.018,corner:0.014,lip:0.017});
        for(let j=0;j<6;j++) grid(B,TRIM,0x353945,ctr,9,1,(u,v)=>M(u*0.53,0.12+0.15*j+v*0.023,0.008));
        orb(M,0.652,0.493,0.089,0.376);
        orb(M,0.867,0.493,0.091,0.387);
        band(M,0.586,0.944,0.04,0.03,0xff7925);
      } else {
        const M=bezel(B,E,s,ev?0:race?0.394:0.352,race?0.891:0.938,
          race?0.504:ev?0.65:0.577,race?0.702:ev?0.794:0.81,{
            rise:race?0.136:ev?0.015:0.046,lean:race?0.081:0.015,taper:race?-0.023:-0.032,
            bow:race?-0.028:0.006,corner:0.024,rim:0x232931,glass:true,fill:0x10182a,lip:0.011});
        if(race) {
          band(M,0.038,0.952,u=>0.2+u*0.565,0.115,ice);
          band(M,0.314,0.949,u=>0.004+u*0.418,0.09,0xa9dfff);
          for(let j=0;j<4;j++) band(M,0.509+j*0.103,0.56+j*0.103,0.541+j*0.053,0.135,ice,0.015,0.041);
        } else {
          band(M,ev?0:0.04,0.962,u=>0.746-0.16*(1-u)**3,0.102,ice);
          const n=ev?6:rally?3:2, w=ev?0.073:rally?0.194:0.277;
          for(let i=0;i<n;i++) {
            const u=0.893-w*(i+0.5);
            if(!ev) orb(M,u,0.4,w*0.34,0.258);
            else band(M,u-0.026,u+0.026,0.218,0.287,0xb4eaff,0.016,0.011);
          }
          if(!ev) band(M,0.045,0.259,u=>0.539-(u-0.045)*2.05,0.102,ice);
        }
        band(M,0.922,0.958,0.184,0.314,0xff8123);
      }
    } else if(six){
      const M=bezel(B,E,s,0,0.944,0.533,0.904,{corner:0.016,lip:0.015,lean:0.008,rise:0.012,glass:true,fill:0x141425});
      orb(M,0.521,0.508,0.113,0.397,true);
      orb(M,0.811,0.508,0.119,0.415,true);
      band(M,0.388,0.956,0.029,0.034,red);
    } else {
      const M=bezel(B,E,s,rally?0.404:race?0.131:0,0.949,classic?0.58:rally?0.582:race?0.634:0.671,
        classic?0.865:rally?0.853:race?0.867:0.858,
        {corner:0.018,lean:classic?0.039:rally?0.054:0.014,rise:classic?0:rally?0.041:0.039,
         bow:ev?-0.038:0,glass:true,fill:classic?0x190d1d:0x270b1a,rim:0x20121d,lip:0.012});
      if (classic||rally) {
        for(let i=0;i<3;i++){
          const p=(rally?0.148:0.492)+(rally?0.279:0.163)*i, w=rally?0.155:0.115;
          grid(B,GLASS,0x840b1c,ctr,3,4,(u,v)=>M(p+u*w+0.042*v,0.063+0.847*v,0.008));
          for(const j of [0,1]) band(M,p+w*(j?0.827:0.119)+0.017,p+w*(j?1:0.292)+0.017,0.156,0.665,0xff1934,0.016,0.038);
          band(M,p+0.049,p+w+0.029,0.755,0.079,0xff2532,0.018);
          if(!rally) band(M,p+0.007,p+w+0.002,0.131,0.076,0xff2133,0.019);
        }
        if(rally) band(M,0.049,0.954,u=>0.807+0.066*u,0.098,lamp,0.016);
      } else if(ev){
        band(M,0,0.967,u=>0.669+0.123*u,0.122,lamp);
        band(M,0.399,0.967,u=>0.186+0.35*u,0.071,0xff3044);
        for(let i=0;i<10;i++) band(M,0.572+i*0.037,0.584+i*0.037,0.148,0.216,lamp,0.009,0.021);
      } else {
        band(M,0.037,0.962,u=>0.687+0.114*u,0.115,lamp);
        band(M,0.188,0.953,u=>0.13+0.547*u**2,0.103,0xff2131);
        for(let i=0;i<8;i++) band(M,0.332+0.074*i,0.372+0.074*i,u=>0.086+0.38*u**2,0.089,red,0.014,0.017);
      }
    }
  }
}

function lower(B,lit,E,C,exhausts){
  const {P,ctr,front,hi}=E;
  const {id,b,style,hw,hl}=C;
  const race=id==='r'||id==='aero',ev=id==='arc',classic=id==='eight',rally=id==='rally';
  const port=classic?0.623:race?0.29:ev?0.536:rally?0.459:0.411;
  for(const s of sides) {
    if(front) {
      const up=ev?0.291:race?0.35:rally?0.516:0.428;
      const main=bezel(B,E,s,0,port,0.09,up,{taper:race?-0.059:0.035,corner:0.025,lip:0.019});
      const count=rally?7:classic?5:4;
      for(let i=0;i<count;i++){
        grid(B,TRIM,0x343946,ctr,9,1,(u,v)=>main(u*0.969,(i+0.5)/(count+0.023)+0.039*v,0.011+v*0.006));
      }
      if(hi) for(let i=0;i<12;i++) grid(B,TRIM,0x232835,ctr,1,5,(u,v)=>main((i+0.383+u*0.095)/12,v,0.004));
      const scoop=bezel(B,E,s,port+0.092,0.889,0.101,classic?0.395:race?0.414:0.506,
        {lean:race?0.041:0.012,taper:race?0.024:0.034,corner:0.029,rise:race?0.074:0.022});
      for(let i=0;i<3;i++) {
        const vane=(u,v)=>scoop(u,0.172+0.227*i+v*0.063+0.061*u,0.024-0.015*v);
        grid(B,TRIM,0x384151,ctr,8,1,vane);
        rail(B,TRIM,0x58616d,seq(8).map(u=>vane(u,0)),0.004,4);
      }
      if(race || ev) grid(lit,PAINT,ice,ctr,1,9,(u,v)=>scoop(0.808+u*0.034,0.161+v*0.679,0.032));
    } else {
      const top=race?0.55:classic?0.286:ev?0.239:0.273;
      const lower=bezel(B,E,s,0,0.903,-0.021,top,{corner:0.026,taper:0.056,bow:race?-0.036:0,rise:ev?0.092:0.028,lip:0.016});
      if(race) for(let j=0;j<7;j++) grid(B,TRIM,0x3b404b,ctr,12,1,(u,v)=>lower(0.332+u*0.635,0.32+0.088*j+0.017*v,0.011));
      const finSet=rally?[0.208,0.372,0.722]:ev?[0.625,0.754]:[0.132,0.279,0.413,0.791];
      for(const u of finSet) {
        const x=s*u*hw,k=0.009, z=P(u,0.178)[2]-0.087;
        const foot=(y,z,l,r)=>[[x-k,y,z],[x+k,y,z],[x+k,y+r,z+l],[x-k,y+r,z+l]];
        B.hexa([...foot(b.clear,z+0.062,0.451,-0.012),...foot(b.clear+0.092,z,0.39,0.036)],0x292d37,TRIM);
      }
      const y=race?0.595:ev?0.394:0.374;
      grid(B,TRIM,ink,ctr,7,1,(u,v)=>P(s*(0.669+u*0.196),y+v*0.049+u*0.025,0.011));
      grid(lit,PAINT,0xd01026,ctr,7,1,(u,v)=>P(s*(0.68+u*0.172),y+v*0.024+u*0.025+0.013,0.017));
      if(!ev) for(const x of (classic?[0.511,0.651]:rally?[0.077]:race?[0.571]:[0.631])){
        const r=b.exR+(race?0.012:0.008),y=b.exY+(race?0.019:0.025),z=-hl-0.031;
        const ring=(prof,hex,slot)=>B.lathe(s*x,y,z,'z',prof,hi?26:14,hex,slot);
        ring([[r*1.3,0.128],[r*1.26,0.005],[r,-0.005]],ink,TRIM);
        ring([[r,0.149],[r,-0.042],[r*0.954,-0.051],[r*0.79,-0.051],[r*0.78,-0.044]],race?0xd3b092:silver,METAL);
        ring([[r*0.794,-0.045],[0,-0.041]],0x07080a,TRIM);
        exhausts.push([s*x,y,z-0.057]);
      }
    }
    // Close the lower lip underneath the bumper, including the return behind each air duct.
    const path=[...seq(hi?18:10,0,0.951),0.979,0.992,0.998,1];
    const lip=(u,v,h)=>{
      const [x,y,z]=P(s*u,0);
      return [x*(1.063-v*0.093),y-0.033+h+0.009*u**6,z+E.dir*(0.108-0.237*v-0.107*u**8)];
    };
    grid(B,TRIM,ink,ctr,path,1,(u,v)=>blend(lip(u,0.224,0.022),P(s*u,0.13,-0.039),v));
    // The end turns up against the arch and tapers as it runs down the wing.
    const overhang=front?hl-C.axZ[1]-C.R:hl+C.axZ[0]-C.R;
    const tip=(u,v)=>{
      const edge=lip(1,0,v*0.039);
      const end=[s*(hw-0.048),C.b.clear+0.006+v*0.023,E.dir*(hl-overhang+0.009)];
      return blend(edge,end,u);
    };
    grid(B,TRIM,graphite,[0,0.14,0],1,1,tip);
    grid(B,TRIM,ink,[0,-2,0],1,1,(u,v)=>{
      const p=tip(u,1); p[0]-=s*v*0.068; p[1]+=0.029*v; return p;
    });
    // Brushed fin edges and inset coloured return on the rear valance.
    if (!front) {
      const edge=seq(18,0.29,0.94).map(u=>lip(u,0,0.029));
      rail(B,METAL,classic?0xe3c592:style.trim,edge,0.006,5);
      for (let i=0;i<4;i++) {
        const u=0.753+i*0.038;
        rail(B,TRIM,0x4b5061,[P(s*u,0.142,0.031),P(s*(u+0.041),0.26,0.032)],0.008,4);
      }
    }
    // A lower strip traces the grille surround into each corner.
    if(!front){
      for(const v of [0.055,0.104]) {
        const from=rally?0.218:0.025, to=rally||ev?0.812:0.46;
        rail(B,TRIM,0x373940,seq(14,from,to).map(u=>P(s*u,v,0.029)),0.006,4);
      }
    }
    grid(B,TRIM,0x151827,[0,-3,0],path,1,(u,v)=>lip(u,v,0.039));
    grid(B,TRIM,0x242634,ctr,path,1,(u,v)=>lip(u,0,v*0.039));
    if(rally||ev||race) rail(B,ev?METAL:TRIM,style.trim,path.map(u=>lip(u,0,0.012)),0.0058,5);
  }
}

// Original stamped type for the rear script and the contrasting enamel plate.
// Each stroke shares the existing trim/metal buffers with the rest of the car.
export const glyphs = {
  A:['004880','2464'], B:['00087887857404','7483817000'], C:['881807011080'], D:['00086887816000'],
  E:['80000888','0464'], I:['4048'], K:['0008','800488'], L:['080080'],
  M:['0008448880'], N:['00088088'], R:['00087887857404','4480'], S:['88180705147483817000'],
  U:['080110708188'], Y:['084488','4440'], V:['084088'], ' ':[],
  0:['107081877818070110'], 1:['264840'], 3:['088845658381701001'], 5:['880805658481701001'], 7:['088830'], 8:['147483817010010314','1405071878878574'],
};
export function label(B,word,x,y,z,w,h,weight,slot,hex,space) {
  const cells=word.length+(word.length-1)*space;
  const step=w/cells, ctr=[0,y,z+1];
  for(let j=0;j<word.length;j++){
    const shapes=glyphs[word[j]];
    const p=i=>[x+w/2-step*(j*(1+space)+Number(i[0])/8),y+h*(Number(i[1])/8-0.5),z];
    for(const line of shapes) for(let k=2;k<line.length;k+=2) {
      const a=p(line.slice(k-2,k)),b=p(line.slice(k,k+2));
      const dx=b[0]-a[0],dy=b[1]-a[1],f=weight/Math.max(0.0001,Math.hypot(dx,dy))/2;
      grid(B,slot,hex,ctr,1,[-1,1],(u,v)=>[a[0]+dx*u+f*(dx*(2*u-1)*0.52-dy*v),a[1]+dy*u+f*(dy*(2*u-1)*0.52+dx*v),z]);
    }
  }
}

function badging(B,E,C) {
  const {dir,P,front}=E, {id,hl}=C;
  const classic=id==='eight',ev=id==='arc',race=id==='r'||id==='aero',hatch=id==='rally';
  if(front||race||hatch||ev) {
    const v=front?(ev?0.505:race?0.643:classic?0.68:0.74):ev?0.608:race?0.752:0.712;
    const [,y,z]=P(0,v,classic&&front?0.044:0.012);
    const r=(front?0.045:0.049);
    B.lathe(0,y,z,'z',[[r,dir*-0.016],[r,dir*0.004],[r*0.819,dir*0.01]],12,silver,METAL);
    B.lathe(0,y,z,'z',[[r*0.851,dir*0.008],[0,dir*0.01]],12,ink,TRIM);
    for(let j=-1;j<2;j++) grid(B,TRIM,j===1?0xf8b248:white,[0,y,0],[-1,1],[-1,1],(u,v)=>
      [dir*(0.015*j+u*0.0046+v*0.007),y+v*(0.021-j*0.003),z+dir*0.011]);
  }
  if(front) return;
  if(classic||id==='six') {
    const [,y,z]=P(0,0.721,0.028);
    label(B,classic?'BARRACUDA':'MARLIN',0,y,z,classic?0.657:0.518,0.046,0.009,TRIM,0xf8faff,0.61);
  }
  // A small undercut and return around the number plate, with twin mounting screws.
  const [,y]=P(0,race?0.344:classic?0.433:hatch?0.424:ev?0.453:0.41);
  const z=-hl-0.043;
  const w=race?0.207:0.237;
  const point=(i,a)=>{
    const [dx,dy,dz]=[[0.105,0.024,0.069],[0.058,0.012,0.029],[0.014,0.006,0.019],[0.007,0.002,0.005],[0,0,0]][i];
    const v=round(Math.sin(a),0.29);
    return [(w+dx)*round(Math.cos(a),0.29)*(1+0.045*v),y+(0.071+dy)*v,z+dz];
  };
  const ctr=[0,y,z+0.5];
  for(let i=0;i<4;i++) grid(B,i===3?METAL:TRIM,[race?ink:0x1b1d26,ink,graphite,silver][i],ctr,
    seq(40,0,tau),[i,i+1],(a,k)=>point(k,a));
  const enamel=hatch?0xf1e8c7:ev?0x003a48:classic?0x1e1821:0x090f19;
  const type=hatch?0x152339:classic?0xffcf73:ev?0x7eecff:race?0xff9154:0xfdfeff;
  grid(B,TRIM,enamel,ctr,seq(40,0,tau),1,(a,u)=>blend(point(4,a),[0,y,z],u));
  label(B,'KEYS',0,y-0.002,z-0.002,w*1.226,0.077,0.0132,TRIM,type,0.37);
  for (const s of sides) {
    B.box(s*w*0.387,y+0.058,z-0.007,w*0.52,0.008,0.014,type,TRIM);
    B.box(s*w*0.725,y+0.076,z+0.002,0.061,0.017,0.034,ink,TRIM);
  }
  for(const s of sides) {
    B.lathe(s*w*0.835,y+0.024,z,'z',[[0.007,-0.002],[0,-0.004]],8,silver,METAL);
    for(let i=0;i<3;i++) B.box(s*(w*0.784+i*0.012),y-0.018,z-0.002,0.006,0.022,0.003,0xffb532,TRIM);
  }
}


export function fascia(B,head,tail,C) {
  const exhausts=[];
  for(const dir of sides) {
    const E=end(B,C,dir), lit=dir>0?head:tail;
    lower(B,lit,E,C,exhausts);
    lamps(B,lit,E,C);
    badging(B,E,C);
  }
  return {hx:0.642,hy:C.sh.top(1)-0.071,tx:0.658,ty:C.b.tly[1]-0.084,exhausts};
}
