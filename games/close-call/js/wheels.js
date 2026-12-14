import { TRIM,METAL,ink,silver,white,tau,sides,mix,grid,pod } from './surfaces.js';

// Shared left/right wheel, looking along -X. The caliper is a separate, non-rotating
// part of the steering knuckle. Rotor and tread rotate with the wheel.
export function runningGear(C,Builder) {
  const {wr:r,b,axZ,hi,id,hw}=C;
  const wheel=new Builder(), brakes=new Builder();
  const ev=id==='arc', muscle=id==='eight', exotic=id==='r'||id==='aero', hatch=id==='rally';
  const style=b.rim, R=r*(style.size+0.016);
  const width=id==='utility'?0.298:id==='wedge'?0.239:exotic?0.307:muscle?0.285:ev?0.257:hatch?0.235:0.275;
  const f=width/2, n=hi?52:28;
  const at=axZ.flatMap((z,i)=>sides.map(s=>[s*(hw-0.012-f-(i?0.008:0)),r,z,!!i]));
  const ring=(prof,hex,slot=METAL,N=n)=>wheel.lathe(0,0,0,'x',prof,N,hex,slot);
  // Bead, rounded tyre shoulders and two circumferential rain channels.
  ring([[R*0.98,-f],[r*0.87,-f],[r*0.961,-f+0.009],[r*0.994,-f+0.029],
    [r,-f+0.046],[r,f-0.046],[r*0.994,f-0.029],[r*0.975,f-0.016],[r*0.923,f-0.003],
    [r*0.86,f+0.003],[R,f]],0x12131a,TRIM);
  ring([[r*0.899,f+0.003],[r*0.886,f+0.005],[r*0.876,f+0.004]],0x252630,TRIM);
  ring([[R*1.048,f+0.001],[R*1.024,f+0.005],[R,f+0.002]],0x272931,TRIM);
  ring([[R,-f],[0,-f]],ink,TRIM);
  if(hi) for(const s of sides) {
    ring([[r+0.0009,s*width*0.117],[r+0.0009,s*width*0.157]],0x06070a,TRIM);
    for(let j=0;j<42;j++){
      const theta=tau*j/42;
      grid(wheel,TRIM,0x08090d,[0,0,0],1,1,(u,v)=>{
        const t=theta+0.017*u+0.052*v;
        return [s*(f-0.043-0.038*v),r*1.003*Math.sin(t),r*1.003*Math.cos(t)];
      });
    }
  }
  const dish=muscle?0.029:0.009;
  ring([[R*1.008,f-0.012],[R*1.002,f+0.004],[R*0.972,f+0.007],[R*0.947,f+0.005]],0xf1f3ff);
  ring([[R*0.946,f+0.004],[R*0.916,f-dish],[R*0.88,f-dish-0.009]],muscle?0xc9d2de:0x555967);
  ring([[R*0.915,f-0.099],[0,f-0.099]],ink,TRIM);
  const disc=R*0.81;
  ring([[disc,f-0.095],[disc,f-0.073],[disc*0.98,f-0.071],[disc*0.49,f-0.071]],0x959398);
  ring([[disc*0.49,f-0.071],[disc*0.42,f-0.052],[0,f-0.052]],0x393c48);
  if(hi) for(let i=0;i<36;i++) {
    const a=i*tau/36, d=disc*(i%2?0.88:0.77);
    wheel.lathe(f-0.073,d*Math.cos(a),d*Math.sin(a),'x',[[0.005,0.004],[0,0.004]],5,ink,TRIM);
  }
  // Curved alloy brake cover with an inset bridge. Bolt heads are on the fixed part.
  pod(brakes,TRIM,b.caliper,[f-0.076,0,-disc*0.852],[0.022,disc*0.53,disc*0.188],12,0.58);
  pod(brakes,TRIM,0x3a2a31,[f-0.056,0,-disc*0.856],[0.005,disc*0.208,0.009],8);
  for(const s of sides) brakes.lathe(f-0.057,s*disc*0.367,-disc*0.82,'x',[[0.007,0.003],[0,0.003]],6,silver,TRIM);
  const finish=['aero','wedge','utility'].includes(id)?style.color:exotic?0xe1af70:muscle?0x5d606b:ev?0x434853:0xd1d7de;
  const face=exotic?0xffdaa1:muscle?0x9296a2:0xf4f5ff;
  const count=ev?9:hatch?10:style.spokes;
  // The outer bevel follows the sweep and dish of the spoke instead of lying
  // in the plane of the rim. The two sports cars branch off one forged root.
  function spoke(angle,r0,r1,a0,a1,w0,w1,x0,x1,fork) {
    const path=(u,v,d=0)=>{
      const a=angle+mix(a0,a1,u),rr=R*mix(r0,r1,u);
      const w=mix(w0,w1,u)*(1-(muscle?0.22:0.08)*Math.sin(u*Math.PI))*v;
      const x=f+mix(x0,x1,u)+d-(0.006+0.005*Number(muscle))*Math.sin(Math.PI*u)-0.004*v*v;
      return [x,rr*Math.cos(a)-w*Math.sin(a),rr*Math.sin(a)+w*Math.cos(a)];
    };
    const steps=hi?4:2;
    grid(wheel,METAL,finish,[-2,0,0],steps,[-1,0,1],path);
    for(const s of sides) {
      const center=path(0.5,0,-0.014);
      grid(wheel,METAL,0x444651,center,steps,1,(u,v)=>path(u,s*(1+v*0.13),-0.026*v));
    }
    const cut=ev?-0.42:fork?0.31:0.51;
    grid(wheel,METAL,face,[-2,0,0],steps,[cut,1],(u,v)=>path(u,v,0.0019));
    if (ev) grid(wheel,METAL,0x9fa8b9,[-2,0,0],[0.55,0.98],[-1,-0.43],(u,v)=>path(u,v,0.0025));
  }
  const fork=style.fork;
  for(let j=0;j<count;j++) {
    const a=j*tau/count;
    if(fork) {
      spoke(a,0.18,0.563,0,0.03,0.034,0.021,-0.014,-0.025,false);
      for(const s of sides) spoke(a,0.531,0.967,0.03,0.04+s*fork,0.019,0.009,-0.025,-0.003,true);
    } else {
      spoke(a,0.185,0.961,0,id==='wedge'||id==='aero'?style.sweep:ev?0.36:muscle?0.035:0.103,muscle?0.053:0.023,
        ev?0.061:muscle?0.055:0.015,-0.017,-dish,false);
    }
  }
  ring([[R*0.349,f-0.042],[R*0.339,f-0.014],[R*0.295,f-0.006],[0,f-0.006]],finish,METAL,24);
  ring([[R*0.17,f-0.006],[R*0.163,f+0.006],[R*0.138,f+0.007]],silver,METAL,20);
  ring([[R*0.14,f+0.007],[0,f+0.007]],hatch?0xd72533:ink,TRIM,20);
  for(let j=0;j<5;j++) {
    const a=j*tau/5, y=R*0.255*Math.cos(a), z=R*0.255*Math.sin(a);
    wheel.lathe(f-0.007,y,z,'x',[[0.013,0.002],[0,0.002]],8,ink,TRIM);
    wheel.lathe(f-0.007,y,z,'x',[[0.008,0.003],[0.008,0.009],[0,0.009]],6,white,METAL);
  }
  return {wheel,brakes,at};
}
