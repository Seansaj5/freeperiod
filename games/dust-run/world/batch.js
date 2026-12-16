import * as T from '../../../lib/three.module.min.js';
import {sample} from './course.js';

// Build one vertex-colored mesh per stretch. Light and shade are baked into
// faces, so dense props don't require separate draw calls or shadow maps.
const palette=new Map();
function pigment(hex){
  if(!palette.has(hex))palette.set(hex,new T.Color(hex));
  return palette.get(hex);
}
export const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});

export class Batch{
  pos=[]; colors=[]; idx=[];
  at(s,x=0,h=0,angle=0){
    const p=sample(s,x);
    this.origin=[p.x,p.y+h,p.z];
    this.cs=Math.cos(p.yaw+angle);
    this.sn=Math.sin(p.yaw+angle);
    this.grade=Math.tan(p.pitch);
    return this;
  }
  point(x,y,z){
    const [a,b,c]=this.origin;
    return [a+x*this.cs-z*this.sn,b+y,c-x*this.sn-z*this.cs];
  }
  face(points,col,light=1,absolute=false){
    const start=this.pos.length/3;
    const color=pigment(col);
    const r=color.r*light, g=color.g*(light<1?.1+light*.9:light), b=color.b*(light<1?.27+light*.73:light);
    for(let i=0;i<points.length;i++){
      const p=points[i];
      const o=this.origin;
      if(absolute)this.pos.push(p[0],p[1],p[2]);
      else this.pos.push(o[0]+p[0]*this.cs-p[2]*this.sn,o[1]+p[1],o[2]-p[0]*this.sn-p[2]*this.cs);
      const l=p[3]??1;
      this.colors.push(r*l,g*l,b*l);
      if(i>1)this.idx.push(start,start+i-1,start+i);
    }
  }
  box(x,y,z,w,h,d,col,tilt=0){
    const dx=w*.5,dy=h*.5,dz=d*.5;
    const c=Math.cos(tilt),s=Math.sin(tilt);
    const xy=(u,v,l)=>[x+u*c-v*s,y+u*s+v*c,z+l];
    const a=xy(-dx,-dy,-dz),b=xy(dx,-dy,-dz),f=xy(-dx,dy,-dz),e=xy(dx,dy,-dz);
    const p=xy(-dx,-dy,dz),q=xy(dx,-dy,dz),r=xy(dx,dy,dz),t=xy(-dx,dy,dz);
    this.face([a,b,e,f],col,.74);
    this.face([p,q,r,t],col,.97);
    this.face([a,p,t,f],col,1.13);
    this.face([b,e,r,q],col,.54);
    this.face([e,f,t,r],col,1.22);
    this.face([a,b,q,p],col,.38);
  }
  // Stack polygonal rings, including off-center ones, into sculpted solids.
  rock(x,y,z,w,h,d,col,n=6,phase=.3,profile=[[0,.79],[.59,1],[.93,.76],[1,.39]]){
    let last;
    for(const [a,r,dx=0,dz=0,l=1,paint=col] of profile){
      const ring=[];
      for(let i=0;i<n;i++){
        const t=phase+i*2*Math.PI/n;
        ring.push([x+w*(dx+r*Math.cos(t)),y+a*h,z+d*(dz+r*Math.sin(t))]);
      }
      if(last)for(let i=0;i<n;i++){
        const j=(i+1)%n;
        const t=phase+(i+.5)*2*Math.PI/n;
        this.face([last[i],last[j],ring[j],ring[i]],paint,l*(.73+.36*Math.cos(t-2.67)));
      }
      last=ring;
    }
    this.face(last,col,1.2);
  }
  shade(x,z,w,d,col,height=.028,n=8){
    const a=[];
    for(let i=0;i<n;i++){
      const t=i*2*Math.PI/n;
      const v=z+d*Math.sin(t);
      a.push([x+w*Math.cos(t),height+v*this.grade,v]);
    }
    this.face(a,col);
  }
  mesh(material=mat){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));
    g.setIndex(this.idx);
    return new T.Mesh(g,material);
  }
}
