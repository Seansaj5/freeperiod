// Three distinct curtain-wall systems and two South Beach hotel profiles.
// The lit rooms are drawn once per load. Mullions, slab edges, fins, canopies
// and stepped crowns project in 3D and share one batch per type and surface.
import * as THREE from 'three';
import { rng } from './util.js';

function rooms() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext('2d'), r = rng(7335);
  const palette = ['#ff9c69','#ffd2a0','#ffe7bc','#a3d7ed','#d5d9fa'];
  for (let y=0;y<16;y++) {
    const light = 0.23+r()*0.48, office = r()<0.33;
    const tint = palette[Math.floor(r()*palette.length)];
    for (let x=0;x<16;x++) {
      const on = r()<light, fill = office?tint:palette[Math.floor(r()*5)];
      ctx.save();
      ctx.translate(64*x,64*y);
      ctx.beginPath(); ctx.rect(0,0,64,64); ctx.clip();
      ctx.fillStyle='#101327'; ctx.fillRect(0,0,64,64);
      const g = ctx.createLinearGradient(0,2,0,64);
      g.addColorStop(0,on?'#342440':'#102039');
      g.addColorStop(0.31,on?fill:'#233952');
      g.addColorStop(1,on?'#673944':'#375068');
      ctx.globalAlpha=on?0.54+r()*0.45:0.85;
      ctx.fillStyle=g; ctx.fillRect(2,4,60,55);
      ctx.globalAlpha=1;
      if (on) {
        ctx.fillStyle = '#fff2dd';
        ctx.fillRect(12,12,office?40:17,2);
        if (!office) {
          const w=5+Math.floor(24*r());
          for (let j=0;j<w;j+=3) {
            ctx.fillStyle=j%2?'#38254466':'#ffddb766';
            ctx.fillRect(3+j,6,3,52);
          }
        }
        ctx.fillStyle='#332239bf';
        for (let j=0;j<4;j++) ctx.fillRect(4+r()*37,38+r()*14,4+r()*18,23);
        if (r()<0.37) {
          ctx.fillStyle='#251c32a8';
          const drop=r()*36+6;
          for (let j=4;j<drop;j+=3) ctx.fillRect(2,j,60,2.5);
        }
      }
      ctx.fillStyle='#0e192b'; ctx.fillRect(30,2,2,58); ctx.fillRect(0,16,64,1.7);
      ctx.fillStyle='#647896'; ctx.fillRect(1,2,1.4,57); ctx.fillRect(0,59,64,1.1);
      ctx.restore();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function facadeMaterial(sc) {
  const mat = sc.mat(new THREE.MeshLambertMaterial({
    map:sc.tex(rooms()), vertexColors:true, side:THREE.DoubleSide
  }));
  mat.onBeforeCompile = shader => {
    const { uSun, uSunDir, uSunCol, uMid, uGlow, uNight } = sc.w.skyMat.uniforms;
    Object.assign(shader.uniforms, { uSun, uSunDir, uSunCol, uMid, uGlow, uNight });
    shader.fragmentShader = `
      uniform float uSun, uNight;
      uniform vec3 uSunDir, uSunCol, uMid, uGlow;
    ` + shader.fragmentShader.replace('#include <map_fragment>','')
      .replace('#include <opaque_fragment>',`
        if (vMapUv.y>=0.0) {
          vec3 glass = texture2D(map,vMapUv).rgb;
          vec3 v = normalize(vViewPosition);
          vec3 ray = inverseTransformDirection(reflect(-v,normal), viewMatrix);
          float rim = pow(max(1.-abs(dot(normal,v)),0.),3.);
          float band = exp(-abs(ray.y-0.03)*6.);
          vec3 sky = mix(uMid, uGlow, band);
          float sun = uSun * pow(max(0., dot(ray, uSunDir)), 220.);
          float shine = 0.09 + 0.38*rim;
          outgoingLight = glass * mix(0.85, 1.18, uNight) + diffuseColor.rgb * 0.073 + sky * shine + sun * uSunCol * 0.15;
        } else outgoingLight += diffuseColor.rgb*0.18;
        #include <opaque_fragment>`);
  };
  return mat;
}

// Four arcs joined by long straight runs. Section changes produce real
// setbacks. Texture distance follows the perimeter through each curve.
function outline(w,d,r,steps,x,z) {
  const result=[];
  for (let j=0;j<4;j++) {
    const a=j*Math.PI/2;
    const cx=x+(j===0||j===3?1:-1)*(w/2-r), cz=z+(j<2?1:-1)*(d/2-r);
    for (let k=0;k<=steps;k++) {
      const t=a+k*Math.PI/(2*steps);
      result.push([cx+r*Math.cos(t),cz+r*Math.sin(t)]);
    }
  }
  return result;
}

class Sections {
  p=[]; uv=[]; c=[]; idx=[];
  panel(a,b,c,d,color,u=0,v=-1,du=0,dv=0) {
    const i=this.p.length/3;
    this.p.push(...a,...b,...c,...d);
    this.uv.push(u,v,u,v+dv,u+du,v+dv,u+du,v);
    for (let j=0;j<4;j++) this.c.push(color.r,color.g,color.b);
    this.idx.push(i,i+1,i+2,i,i+2,i+3);
  }
  shell(x,y,z,w,h,d,r,n,hex,floors=0,offset=0) {
    const ring=outline(w,d,r,n,x,z), tint=new THREE.Color(hex);
    let u=offset/16;
    for (let i=0;i<ring.length;i++) {
      const [a,b]=ring[i],[c,e]=ring[(i+1)%ring.length];
      const span=Math.hypot(c-a,e-b)/(16*3);
      this.panel([a,y,b],[a,y+h,b],[c,y+h,e],[c,y,e],tint,u,floors?offset/16:-1,span,floors/16);
      u+=span;
    }
  }
  // A shallow slab around a curved facade. The underside darkens the balcony.
  slab(x,y,z,w,h,d,r,n,hex) {
    const ring=outline(w,d,r,n,x,z), color=new THREE.Color(hex);
    const first=this.p.length/3;
    for (const [a,b] of ring) {
      this.p.push(a,y,b,a,y+h,b);
      this.uv.push(0,-1,0,-1);
      this.c.push(color.r*0.57,color.g*0.57,color.b*0.57,color.r,color.g,color.b);
    }
    for (let j=0;j<ring.length;j++) {
      const i=first+2*j, k=first+2*((j+1)%ring.length);
      this.idx.push(i,i+1,k+1,i,k+1,k);
      if (j>0 && j<ring.length-1) this.idx.push(first,i,k,first+1,k+1,i+1);
    }
  }
  beam(x,y,z,w,h,d,hex) {
    const c=new THREE.Color(hex),a=x-w/2,b=x+w/2,k=z-d/2,l=z+d/2;
    this.panel([a,y,k],[a,y+h,k],[b,y+h,k],[b,y,k],c);
    this.panel([b,y,k],[b,y+h,k],[b,y+h,l],[b,y,l],c);
    this.panel([b,y,l],[b,y+h,l],[a,y+h,l],[a,y,l],c);
    this.panel([a,y,l],[a,y+h,l],[a,y+h,k],[a,y,k],c);
    this.panel([a,y+h,k],[a,y+h,l],[b,y+h,l],[b,y+h,k],c);
  }
  geometry() {
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2));
    g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));
    g.setIndex(this.idx); g.computeVertexNormals();
    return g;
  }
}

export function building(style,hotel=false) {
  const shell=new Sections(), lamps=new Sections();
  const white=0xfff4ec, blue=0x607493, steel=0xa5b8c8;
  const w=hotel?(style?26:33):28, d=hotel?20:25;
  const radius=style===0?4.8:style===1?2.5:5;
  const steps=style===0?4:1;
  // Recessed lobby, double-height glazing, entrance canopy and perimeter colonnade.
  shell.shell(0,0,0,w-1.4,5.6,d-1.4,radius,steps,steel,1,2+style);
  shell.slab(0,5.41,0,w+1.1,0.48,d+1.1,radius,steps,white);
  lamps.shell(0,5.6,0,w+1.19,0.12,d+1.19,radius,steps,white);
  for (const side of [-1,1]) {
    for (let j=-2;j<=2;j++) {
      shell.beam(side*w/2,0,j*3.3,0.44,5.52,0.61,white);
      if (j) shell.beam(j*4.45,0,side*d/2,0.54,5.55,0.6,white);
    }
    shell.slab(0,3.77,side*(d/2+0.57),10,0.42,4.16,0.91,3,white);
    lamps.shell(0,3.89,side*(d/2+0.57),10.1,0.12,4.25,0.96,3,white);
    for (const k of [-1,1]) shell.beam(4*k,0,side*(d/2+1.99),0.23,3.88,0.23,steel);
  }
  if (hotel) {
    const levels=style?8:5,H=5.88+levels*3.4;
    shell.shell(0,5.86,0,w,H-5.86,d,radius,steps,white,levels,style*4);
    for (let j=0;j<=levels;j++) {
      const y=5.88+j*3.4;
      shell.slab(0,y,0,w+2.64,0.24,d+2.44,radius+0.61,steps,white);
      if (j<levels) {
        shell.shell(0,y+0.25,0,w+2.38,0.77,d+2.29,radius+0.59,steps,blue);
        shell.shell(0,y+1,0,w+2.48,0.12,d+2.41,radius+0.61,steps,steel);
      }
      if (j%3===0 || j===levels) lamps.shell(0,y+0.08,0,w+2.72,0.127,d+2.52,radius+0.61,steps,white);
    }
    for (let i=-2;i<=2;i++) {
      const x=i*0.91,y=H+4.97-Math.abs(i)*1.34;
      shell.beam(x,4.3,d/2+1.34,0.84,y-4.3,1.72,white);
      lamps.beam(x,5.6,d/2+2.25,0.143,y-5.94,0.12,white);
    }
    shell.shell(0,H,-1,w*0.61,3.17,d*0.74,2,3,steel,1);
    shell.slab(0,H+3,-1,w*0.67,0.45,d*0.79,2,3,white);
  } else if (style===0) {
    // Marina balconies, with a staggered sweep across the glass core.
    shell.shell(0,5.8,0,24,76,21,6,5,white,22);
    for (let j=0;j<=22;j++) {
      const y=5.85+j*3.45, x=0.97*Math.sin(j*0.33);
      shell.slab(x,y,0,27.5,0.33,24.2,6.83,3,white);
      if (j%6===0 || j===22) lamps.shell(x,y+0.12,0,27.64,0.18,24.34,6.83,3,white);
    }
    shell.shell(0,81,0,19,5.2,17,5,4,steel,1);
    shell.slab(0,86,0,20,0.57,18,5,4,white);
  } else if (style===1) {
    // Chamfered office tower with projecting vertical sun shades.
    shell.shell(0,5.8,0,26,77,24,3,1,steel,21,4);
    for (let j=-3;j<=3;j++) for (const k of [-1,1]) {
      const h=84.3-2.4*Math.abs(j);
      shell.beam(j*3,5.82,12.36*k,0.42,h,1.1,white);
      shell.beam(13.29*k,5.82,j*2.7,0.91,h,0.37,white);
      if (Math.abs(j)===3) lamps.beam(j*3,6,12.96*k,0.21,h,0.11,white);
    }
    shell.slab(0,82.6,0,26.8,0.47,24.5,3,1,white);
    shell.shell(0,82.9,0,16,6,14,2,1,blue,2);
    lamps.shell(0,88.5,0,16.3,0.65,14.5,2,1,white);
    shell.beam(2,87,0,0.67,14,0.67,steel);
    lamps.beam(2,100,0,0.68,1.31,0.68,white);
  } else {
    // Terraced penthouses step back towards the bay.
    let y=5.8;
    for (let i=0;i<4;i++) {
      const w=29-i*4, d=27-i*3, x=1.62*i, floors=9-i*2, h=floors*3.55;
      shell.shell(x,y,0,w,h,d,3.67,1,white,floors,i*3);
      for (let j=1;j<floors;j++) shell.shell(x,y+3.55*j,0,w+0.44,0.22,d+0.44,3.67,1,steel);
      shell.slab(x,y+h,0,w+1.12,0.88,d+1.12,3.67,1,white);
      lamps.shell(x,y+h+0.52,0,w+1.2,0.32,d+1.2,3.67,1,white);
      y+=h+0.87;
    }
  }
  return [shell.geometry(),lamps.geometry()];
}
