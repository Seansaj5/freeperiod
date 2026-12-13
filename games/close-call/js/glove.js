// A continuous hand surface. Distances on the control cage and the flat glove pattern are in mm.
// +x is the index side, +y the back, +z towards the fingertips. The left hand mirrors this one.
import * as THREE from 'three';

const TAU = Math.PI * 2;
const cache = new Map();
const channels = 6 + 16; // xyz, uv, ambient occlusion, then the wrist and 15 phalanges
const zero = () => new Float32Array(channels);
function add(dst, src, scale) {
  for (let i=0; i<channels; ++i) dst[i] += src[i]*scale;
  return dst;
}

// Subdivide positions, UVs and skin weights with the same Catmull-Clark stencil.
// Runs once per quality setting. All the animation after that is handled by the GPU.
function subdivide({ points, faces }) {
  const next = points.map(zero), valence = new Uint16Array(points.length);
  const mid = new Map(), result = [];
  for (const face of faces) {
    const center = zero();
    for (const v of face) add(center,points[v],1/face.length);
    const fc = next.push(center)-1;
    const edges = face.map((a,i) => {
      const b = face[(i+1)%face.length], key = Math.min(a,b)*points.length + Math.max(a,b);
      let id = mid.get(key);
      if (id === undefined) {
        id = next.push(add(add(zero(),points[a],0.25),points[b],0.25))-1;
        mid.set(key,id);
      }
      add(next[id],center,0.25);
      add(add(next[a],center,1),points[b],1);
      valence[a]++;
      return id;
    });
    face.forEach((v,i) => result.push([v,edges[i],fc,edges[(i+edges.length-1)%edges.length]]));
  }
  points.forEach((p,i) => {
    const n = valence[i];
    if (!n) { next[i].set(p); return; }
    for (let k=0; k<channels; ++k) next[i][k] = next[i][k]/(n*n) + p[k]*(1-2/n);
  });
  return {points:next, faces:result};
}

function sculpt(hi) {
  if (cache.has(hi)) return cache.get(hi);
  const points = [], faces = [], pivots = [];
  function vertex(x,y,z,u=x,v=z,light=1,bone=0) {
    const p = zero();
    p.set([x,y,z,(u+55)/180,1-(v+40)/250,light]); p[6+bone]=1;
    return points.push(p)-1;
  }
  function bridge(a,b,skipThumb=false) {
    for (let j=0; j<a.length; j++) {
      if (skipThumb && j>=18) continue;
      const k=(j+1)%a.length;
      faces.push([a[j],a[k],b[k],b[j]]);
    }
  }

  // A tapered wrist, the heel of the palm, and an arched row of knuckles.
  const rows = [];
  for (const [z,w,up,down,cx] of [
    [-32,36,23,24,0],[-19,35,21,22,0],[-5,32,19,20,0],
    [7,32,18,20,0],[24,36,18,21,2],[44,41,17,18,2],
    [58,43,16,14,1],[70,44,16,13,0],[79,44,15,12,0],
  ]) {
    const top=[], base=[], mid=[];
    for (let j=0;j<=8;j++) {
      const u=(j-4)/4, x=cx+w*u;
      const side = Math.abs(u), curve = 1-0.37*side**3;
      const bias = Math.max(0,(z-44)/35);
      const dz = bias*(u*5-7*u*u+(j%2?3:-1));
      const arch = -side*side*4 + bias*(j%2?2:-1);
      const pad = z>0 && z<58 ? Math.max(0,u)*5 : 0;
      top.push(vertex(x,up*curve+arch,z+dz,x,z+dz,1-0.14*side));
      base.push(vertex(x,-down*curve-pad,z+dz,x,z+dz,0.24));
      // Leave the thumb socket open between the two bridges.
      if (!j || (j===8 && z!==24) || (z===79 && j%2===0)) {
        mid[j]=vertex(x*1.034,-1,z+dz-3*bias,x,z+dz,0.45);
      }
    }
    const ring=[...top].reverse().concat(mid[0],base,mid[8]);
    if (rows.length) bridge(rows.at(-1).ring,ring,z===24 || z===44);
    else faces.push([...ring].reverse());
    rows.push({top,base,mid,ring});
  }

  // Four webs share their points with the palm. Build in a relaxed curled pose so a
  // tight grip does not collapse the inside of the finger when the joint bends.
  const last=rows.at(-1);
  const fingers = [
    [33,88,11.7,38,26,20],[11,91,11.8,41,29,21],
    [-11,88,11.2,39,27,20],[-33,78,10.1,33,21,17]
  ];
  for (let f=0; f<4; f++) {
    const [x,z,r,l1,l2,l3]=fingers[f], j=6-f*2;
    let loop=[last.top[j+1],last.top[j],last.mid[j],last.base[j],last.base[j+1],last.base[j+2],last.mid[j+2],last.top[j+2]];
    let cy=0, cz=z, arc=z, angle=0;
    const joints=[], lengths=[l1,l2,l3], bends=[0.88,1.14,0.67];
    function section(y,depth,a,radius,v,bone,groove=1) {
      const ring=[];
      for (let k=0;k<8;k++) {
        const t=k*TAU/8, c=Math.cos(t), s=Math.sin(t);
        const dx=-s*radius;
        ring.push(vertex(x+dx,y+radius*c*Math.cos(a),depth+radius*c*Math.sin(a),
          x+dx,v,groove*(0.67+0.33*c),bone));
      }
      bridge(loop,ring); loop=ring;
    }
    for (let k=0;k<3;k++) {
      const len=lengths[k], delta=bends[k], bone=1+f*3+k, rad=r*(1-k*0.064);
      joints.push([x,cy,cz,delta]);
      section(cy,cz,angle+delta*0.5,rad*1.12,arc,k?bone-1:0);
      angle+=delta;
      const sy=-Math.sin(angle), sz=Math.cos(angle);
      const at=(t,m,ao=1)=>section(cy+sy*t,cz+sz*t,angle,rad*m,arc+t,bone,ao);
      at(6,1.04);
      at(len*0.52,0.97);
      if (k===2) { at(len-3,0.88); at(len+1,0.61); at(len+3,0.25); }
      else at(len-6,1,0.83);
      cy+=sy*len; cz+=sz*len; arc+=len;
    }
    faces.push(loop);
    pivots.push(joints);
  }

  // The thumb grows out of the heel, crosses the front of the rim and hooks around its inside edge.
  const [a,b,c]=rows.slice(3,6);
  let loop=[b.top[8],c.top[8],c.mid[8],c.base[8],b.base[8],a.base[8],a.mid[8],a.top[8]];
  const thumb=[
    [41,-9,25,18.2,0.65,0],[46,-18,28,16.8,0.99,13],
    [49,-29,31,14.8,1.29,13],[51,-37,34,14.3,1.31,13],
    [53,-43,36,13.8,1.33,14],[55,-51,39,12.5,1.35,14],
    [57,-58,45,12.8,1.3,14],[58,-62,51,12.3,1.31,15],
    [58,-65,59,11.1,1.4,15],[57,-66,66,8.2,1.51,15],[57,-66,69,4,1.57,15],
  ];
  for (const [i,[x,y,z,r,angle,bone]] of thumb.entries()) {
    const ring=[];
    for (let k=0;k<8;k++) {
      const t=k*TAU/8, v=Math.cos(t), u=Math.sin(t);
      const lift = 0.2+0.055*i;
      ring.push(vertex(x+r*(v*Math.sin(angle)-u*lift*Math.cos(angle)),
        y+r*(v*Math.cos(angle)+u*lift*Math.sin(angle)),z+r*u*(1-lift*0.26),
        44+i*7,26+u*r,0.76+0.24*v,bone));
    }
    bridge(loop,ring); loop=ring;
  }
  faces.push(loop);
  pivots.push([[40,-9,25,0],[51,-37,34,0],[57,-59,43,0]]);

  let cage=subdivide({points,faces});
  if (hi) cage=subdivide(cage);
  const geometry = new THREE.BufferGeometry();
  const pos=[], uv=[], color=[], bones=[], weights=[], triangles=[];
  for (const p of cage.points) {
    pos.push(p[0]*0.001,p[1]*0.001,p[2]*0.001); uv.push(p[3],p[4]);
    color.push(p[5],p[5],p[5]);
    const ids=Array.from({length:16},(_,i)=>i).sort((a,b)=>p[6+b]-p[6+a]).slice(0,4);
    const sum=ids.reduce((s,i)=>s+p[6+i],0) || 1;
    for (const id of ids) { bones.push(id); weights.push(p[6+id]/sum); }
  }
  for (const [a,b,c,d] of cage.faces) triangles.push(a,b,c,a,c,d);
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(color,3));
  geometry.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(bones,4));
  geometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  cache.set(hi,{geometry,pivots});
  return cache.get(hi);
}

export function buildHand(material,hi) {
  const {geometry,pivots}=sculpt(hi);
  const root=new THREE.SkinnedMesh(geometry,material), wrist=new THREE.Bone();
  root.name='Driving glove';
  root.add(wrist);
  const bones=[wrist], joints=[];
  for (const chain of pivots) {
    const digits=[];
    let parent=wrist, origin=[0,0,0];
    for (const p of chain) {
      const joint=new THREE.Bone();
      joint.position.set(p[0]-origin[0],p[1]-origin[1],p[2]-origin[2]).multiplyScalar(0.001);
      joint.userData.rest=p[3];
      parent.add(joint);
      digits.push(joint); bones.push(joint);
      parent=joint; origin=p;
    }
    joints.push(digits);
  }
  root.bind(new THREE.Skeleton(bones));
  return {root,joints};
}

// The pattern lies flat before the fingers curl. Paint the seams in UV space so they bend
// with the knuckles and stay aligned when a hand leaves the wheel.
export function gloveMaterial(look,hi) {
  const canvas=document.createElement('canvas');
  canvas.width=512; canvas.height=768;
  const g=canvas.getContext('2d'), accent='#'+look.accent.toString(16).padStart(6,'0');
  const white='#f2f2eb', shell='#454958', shadow='#151922';
  g.scale(canvas.width/180,canvas.height/250);
  g.translate(55,40);
  function line(path,color,w,dashes=[]) {
    g.strokeStyle=color; g.lineWidth=w; g.setLineDash(dashes);
    g.stroke(new Path2D(path));
  }
  function patch(path,color) {
    g.fillStyle=color; g.fill(new Path2D(path));
  }
  function seam(path) {
    line(path,'#151623',1.45);
    line(path,'#afb2bb',0.46,[1.45,0.9]);
  }
  g.fillStyle=shell; g.fillRect(-55,-40,180,250);
  g.fillStyle='#272b34'; g.fillRect(-55,-40,104,50);
  patch('M-47 13 Q-8 38 45 12 L45 67 L28 85 L-39 79 Z','#333744');
  const panel='M-43 80 Q-24 59 -39 6 L-27 8 Q-11 57 -32 81 M39 87 Q17 49 30 3 L43 2 Q31 53 47 85 Z';
  patch(panel,white);
  seam('M-30 10 Q-16 47 -34 78 M32 6 Q22 51 42 82');
  line('M-39 68 Q-1 79 42 64',shadow,5);
  line('M-40 66 Q0 77 42 62',accent,3);
  seam('M-35 70 Q0 81 39 67');
  for (let k=0;k<4;k++) {
    const x=k*22-33;
    g.fillStyle=shadow;
    g.beginPath();g.roundRect(x-10,80,20,106,8);g.fill();
    g.fillStyle=k===3?white:'#5c616e';
    g.beginPath();g.roundRect(x-8.5,80,17,70,7);g.fill();
    for (const z of [109,116,140,168]) {
      line('M'+(x-10)+' '+z+' q10 4 20 0',shadow,2);
      line('M'+(x-10)+' '+(z+1.5)+' q10 4 20 0',accent,1.1);
    }
    seam('M'+(x-7)+' 84 l0 62');
  }
  // Outer thumb guard, thenar padding and grip material.
  patch('M37 5 Q58 22 87 8 L118 7 L121 47 L55 48 L39 35Z',shadow);
  patch('M41 17 Q60 14 103 18 Q119 27 105 36 L64 37 L44 27Z',white);
  line('M43 15 Q61 7 106 15',accent,3.8);
  seam('M44 21 Q65 15 107 21');
  for (const x of [61,79,82,97]) line('M'+x+' 15 q-3 11 2 23','#272b39',1.35);
  g.fillStyle='#16191e';
  for(let x=-24;x<=24;x+=3.4) for(let y=19;y<66;y+=3.6) {
    if(Math.abs(x)>20 && y<33) continue;
    g.beginPath();g.arc(x+(y%2),y,0.59,0,TAU);g.fill();
  }
  // Embroidered triple chevron and a separate wrist closure.
  for(let i=0;i<3;i++) {
    g.save();g.translate(-5+i*8,46-i*1.4);
    patch('M-10 -12 L3 -3 L-2 10 L-7 10 L-3 -2 L-15 -12Z',i===2?accent:white);
    g.restore();
  }
  for(const [y,h,c] of [[-29,34,shadow],[-24,4,accent],[-18,19,'#444953'],[0,2,white],[4,2,accent]]) {
    g.fillStyle=c; g.fillRect(-49,y,86,h);
  }
  seam('M-45 -15 L36 -15 M-45 -2 L36 -2');
  for(let x=-15;x<12;x+=7) line('M'+x+' -12 l4 7',white,3);
  const pixels=g.getImageData(0,0,canvas.width,canvas.height);
  let rnd=47;
  for(let i=0;i<pixels.data.length;i+=4) {
    rnd=(Math.imul(1664525,rnd)+1013904223)>>>0;
    const value=(rnd/4294967296-0.5)*22;
    for(let k=0;k<3;k++) pixels.data[i+k]+=value;
  }
  g.putImageData(pixels,0,0);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;
  const props={vertexColors:true,map};
  return hi ? new THREE.MeshStandardMaterial({...props, roughness:0.68, bumpMap:map,bumpScale:0.002})
    : new THREE.MeshPhongMaterial({...props, specular:0x222327,shininess:9});
}
