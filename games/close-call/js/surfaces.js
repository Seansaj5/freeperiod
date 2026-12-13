// Modelling helpers for the five drivable cars. Work in metres and batch by finish.
import * as THREE from 'three';

export const PAINT=0, GLASS=1, TRIM=2, METAL=3;
export const white=0xffffff, ink=0x090b11, graphite=0x21242e, silver=0xc3cedb;
export const tau=Math.PI*2, sides=[-1,1];
export const mix=(a,b,t)=>a+(b-a)*t;
export const sat=t=>Math.min(1,Math.max(0,t));
export const ease=t=>sat(t)**2*(3-2*sat(t));
export const blend=(p,q,t)=>p.map((v,i)=>mix(v,q[i],t));
export const seq=(n,a=0,b=1)=>Array.from({length:n+1},(_,i)=>mix(a,b,i/n));
export const sorted=ts=>ts.sort((a,b)=>a-b).filter((t,i)=>!i || t-ts[i-1]>1e-6);
const colors = new Map();
export function color(hex) {
  if (!colors.has(hex)) colors.set(hex,new THREE.Color(hex));
  return colors.get(hex);
}

// A grid on a parametric surface. Centre is inside the solid, so mirrored panels
// and opposite ends have consistent winding even when sampled in reverse.
export function grid(B,slot,hex,ctr,us,vs,point) {
  const col=color(hex);
  if (typeof us==='number') us=seq(us);
  if (typeof vs==='number') vs=seq(vs);
  let prev;
  for (const v of vs) {
    const row=us.map(u=>point(u,v));
    if(prev) for(let i=1;i<row.length;i++) B.quad(prev[i-1],prev[i],row[i],row[i-1],col,ctr,slot);
    prev=row;
  }
}
export function rail(B,slot,hex,path,r,n=6,squash=1) {
  const col=color(hex), V=new THREE.Vector3(), U=V.clone(), W=V.clone();
  let prev;
  for (let i=0;i<path.length;i++) {
    const c=path[i], a=path[Math.max(0,i-1)], b=path[Math.min(i+1,path.length-1)];
    V.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
    if(!i) Math.abs(V.y)>0.95 ? U.set(0,0,1) : U.set(0,1,0);
    W.crossVectors(V,U).normalize();
    U.crossVectors(W,V).normalize();
    const rr=typeof r==='function'?r(i/(path.length-1)):r;
    const row=Array.from({length:n},(_,j)=>{
      const x=Math.cos(j*tau/n)*rr*squash,y=Math.sin(j*tau/n)*rr;
      return [c[0]+x*U.x+y*W.x,c[1]+x*U.y+y*W.y,c[2]+x*U.z+y*W.z];
    });
    if(prev) {
      const mid=blend(c,path[i-1],0.5);
      for (let j=0;j<n;j++) {
        const k=(j+1)%n;
        B.quad(prev[j],prev[k],row[k],row[j],col,mid,slot);
      }
    }
    prev=row;
  }
}

// Smooth, tapered lens or casing with a superelliptical cross-section.
export function pod(B,slot,hex,c,dims,n=16,exp=0.74,tilt=0) {
  const power=x=>Math.sign(x)*Math.abs(x)**exp;
  grid(B,slot,hex,c,seq(n,0,tau),seq(n>12?8:5,-Math.PI/2,Math.PI/2),(a,b)=>{
    const y=power(Math.sin(b)),w=power(Math.cos(b));
    return [c[0]+dims[0]*power(Math.cos(a))*w,c[1]+dims[1]*y,c[2]+dims[2]*power(Math.sin(a))*w+tilt*y];
  });
}

// Weld the duplicated triangle corners from the modeller, keeping hard edges and
// paint boundaries. Position keys are exact integers for local coordinates < 4 m.
// The index order preserves the separate cabin draw range used by both inside views.
export function pack(builder,angle=43,shadeBody=false) {
  const cos=Math.cos(angle*Math.PI/180);
  return builder.s.map((s,slot)=>{
    if(!s.p.length&&!s.sp.length) return null;
    const p=s.sp.length?s.p.concat(s.sp):s.p;
    const c=s.sc.length?s.c.concat(s.sc):s.c;
    const count=p.length/3;
    const groups=new Map(), indices=new Uint32Array(count);
    const pos=[],norm=[],rgb=[];
    for(let i=0;i<p.length;i+=9){
      const ux=p[i+3]-p[i],uy=p[i+4]-p[i+1],uz=p[i+5]-p[i+2];
      const vx=p[i+6]-p[i],vy=p[i+7]-p[i+1],vz=p[i+8]-p[i+2];
      const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
      const mag=1/Math.hypot(nx,ny,nz);
      const a=nx*mag,b=ny*mag,d=nz*mag;
      for(let j=i;j<i+9;j+=3){
        const x=p[j],y=p[j+1],z=p[j+2];
        const key=(Math.round(x*16384)*65536+Math.round(y*16384))*131072+Math.round(z*16384);
        let g=groups.get(key);
        while(g && (a*g.a+b*g.b+d*g.d<cos || c[j]!==c[g.j] || c[j+1]!==c[g.j+1] || c[j+2]!==c[g.j+2])) g=g.next;
        if(g) {
          norm[g.o]+=a; norm[g.o+1]+=b; norm[g.o+2]+=d;
        } else {
          g={o:pos.length,j,a,b,d,next:groups.get(key)};
          groups.set(key,g);
          pos.push(x,y,z); norm.push(a,b,d);
          const light=shadeBody&&slot===PAINT?0.54+0.46*ease((y-0.085)/0.52):1;
          rgb.push(c[j]*light,c[j+1]*light,c[j+2]*light);
        }
        indices[j/3]=g.o/3;
      }
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geometry.setAttribute('normal',new THREE.Float32BufferAttribute(norm,3));
    geometry.normalizeNormals();
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
    geometry.setIndex(new THREE.BufferAttribute(pos.length/3<65536?new Uint16Array(indices):indices,1));
    geometry.userData.outer=s.p.length/3;
    geometry.computeBoundingSphere();
    return geometry;
  });
}
