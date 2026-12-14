// Stream the fork, deck, barriers and their lighting with the lower highway.
// The same profile drives the tyres, camera, guardrails and road markings.
import * as THREE from 'three';
import { SKY, skyDistance, skyOpening } from './miami.js';
import { triMesh } from './gfx.js';

export function viaduct(world,s0,s1,base,meshes) {
  const lower=world.road, upper=lower.skyway, origin=s0-lower.station(s0);
  const first=Math.max(s0,origin+SKY.a), last=Math.min(s1,origin+SKY.b);
  if(first>=last) return;
  const surface=[], uv=[], indices=[], cast=[], lit=[], colors=[], q={};
  const point=(s,d,y=0)=>{
    upper.toWorld(s,d,q);
    return [q.x-base.x,q.y+y,q.z-base.z];
  };
  function quad(a,b,c,d,color) {
    (color?lit:cast).push(a,b,c,a,c,d);
    if(color) for(let j=0;j<6;j++) colors.push(...color);
  }
  const mint=[0.09,1,0.68], pearl=[0.87,0.89,0.92], yellow=[1,0.62,0.055];
  const row=s=>{
    const w=upper.wallAt(s), left=Math.max(-w-0.28,lower.wallAt(s)+0.28-upper.offset(s)), right=w+0.28;
    const i=surface.length/3;
    surface.push(...point(s,left),...point(s,right));
    uv.push(0,s/12,1,s/12);
    if(i)indices.push(i-2,i-1,i,i,i-1,i+1);
    return {s,w,left,right};
  };
  let a=row(first);
  for(let s=first+2;s<=last;s+=2){
    const b=row(s), x=s-origin, opening=skyOpening(x-1);
    const band=(from,to,h,d,c)=>quad(point(a.s,from,h),point(a.s,from+d,h),point(s,to+d,h),point(s,to,h),c);
    quad(point(a.s,a.left,-0.94),point(a.s,a.right,-0.94),point(s,b.right,-0.94),point(s,b.left,-0.94));
    for(const sign of [-1,1]){
      if(sign<0 && opening)continue;
      const l=sign*a.w, r=sign*b.w;
      const wall=(u,v,u2,v2,tint)=>quad(point(a.s,l+u*sign,v),point(a.s,l+u2*sign,v2),
        point(s,r+u2*sign,v2),point(s,r+u*sign,v),tint);
      wall(0,-0.08,0,0.29);
      wall(0,0.29,0.14,0.63);
      wall(0.14,0.63,0.14,0.86);
      wall(0.14,0.86,0.36,0.86);
      wall(0.36,0.86,0.36,-0.94);
      wall(0.36,-0.94,0,-0.94);
      wall(0.132,0.69,0.132,0.77,sign>0?mint:yellow);
      wall(0.37,-0.26,0.37,-0.12,mint);
      if(x%8===0)wall(-0.01,0.1,-0.01,0.22,pearl);
      if(!opening || a.right-a.left>1.2)band(l-sign*0.67,r-sign*0.67,0.023,0.14*sign,sign>0?pearl:yellow);
    }
    if(skyDistance(x)>147 && x%12<4)band(-0.078,-0.078,0.022,0.156,pearl);
    // Direction arrows start on the shared apron and trace the climbing lane.
    if([8,28,48,80,108].includes(x-SKY.a) || [94,68,44].includes(SKY.b-x)){
      const v=(d,z)=>point(s+z,d,0.044);
      quad(v(-0.26,0),v(0.26,0),v(0.26,4.4),v(-0.26,4.4),mint);
      quad(v(-0.97,4),v(0.97,4),v(0.05,7.7),v(-0.05,7.7),mint);
    }
    if(!opening && x%32===0){
      const ground=upper.center(s,q).y+2;
      // Flared concrete hammerheads under the deck.
      for (const sign of [-1,1]) {
        const side=(u,v,w,h)=>quad(point(s-1,sign*u,v),point(s+1,sign*u,v),point(s+1,sign*w,h),point(s-1,sign*w,h));
        side(1.17,-ground,1.17,-3.4);
        side(1.17,-3.4,b.w-0.32,-1.5);
        side(b.w-0.32,-1.5,b.w-0.32,-0.93);
        const t=s+sign;
        quad(point(t,-1.17,-ground),point(t,1.17,-ground),point(t,1.17,-3.4),point(t,-1.17,-3.4));
        quad(point(t,-1.17,-3.4),point(t,1.17,-3.4),point(t,b.w-0.32,-1.5),point(t,0.32-b.w,-1.5));
        quad(point(t,0.32-b.w,-1.5),point(t,b.w-0.32,-1.5),point(t,b.w-0.32,-0.93),point(t,0.32-b.w,-0.93));
      }
    }
    a=b;
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(surface,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(indices); g.computeVertexNormals();
  const asphalt=new THREE.Mesh(g,world.matRoad);
  asphalt.receiveShadow=world.dirLight.castShadow;
  const concrete=triMesh(cast,world.scenery.matConcrete), paint=triMesh(lit,world.matPaint);
  paint.geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  meshes.push(asphalt,concrete,paint);
}
