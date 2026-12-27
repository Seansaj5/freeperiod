// Street and beach models, sign textures and colours shared by the districts' scenery kits.
import * as THREE from 'three';
import { mergeGeos } from './gfx.js';
import { rng } from './util.js';

// ---------------------------------------------------------------- prop geometry

export function pylonFrame() {
  const parts=[],colors=[];
  const add=(geo,c)=>{parts.push(geo);colors.push(c);};
  add(new THREE.BoxGeometry(3.68,10.57,0.5).translate(0,9.4,0),0x292037);
  for (const k of [-1,1]) {
    add(new THREE.CylinderGeometry(0.143,0.2,4.36,8).translate(k*0.93,2.08,0),0xb6a5a7);
    add(new THREE.CylinderGeometry(0.24,0.34,0.74,8).translate(k*0.93,0.26,0),0x4e5065);
    add(new THREE.CylinderGeometry(0.2,0.21,10.31,10).translate(k*1.84,9.4,0),0xffbe78);
    for (let i=0;i<3;i++) add(new THREE.BoxGeometry(3.93-0.62*i,0.16,0.68).translate(0,9.4+k*(5.27+0.19*i),0),i%2?0x16476b:0xd26ca2);
  }
  return mergeGeos(parts,colors);
}

export function adFrame() {
  const parts=[],colors=[];
  const beam=(x,y,z,w,h,d,c,angle=0)=>{
    parts.push(new THREE.BoxGeometry(w,h,d).rotateZ(angle).translate(x,y,z)); colors.push(c);
  };
  beam(0,0,-0.28,12.28,5.52,0.46,0x303047);
  beam(0,-3.13,0.12,12.81,0.17,1.69,0x798695);
  beam(0,-2.47,0.94,12.82,0.048,0.043,0x8595a5);
  beam(0,-3.49,-0.22,0.96,1.41,0.67,0x565465);
  for (let i=-3;i<=3;i++) {
    beam(i*2,-2.78,0.94,0.046,0.72,0.046,0x78849c);
    beam(i*2,0,-0.65,0.14,5.81,0.28,0x8a7b79);
    if (i%2) beam(i*2,-2.97,0.75,1.07,0.17,0.4,0xffc087);
  }
  for (const k of [-1,1]) beam(k*2.2,-1.22,-0.67,0.27,6.36,0.29,0x755157,-k*0.76);
  return mergeGeos(parts,colors);
}

export function paverTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d'), r = rng(51);
  ctx.fillStyle = '#949494'; ctx.fillRect(0,0,256,256);
  for (let i=0;i<8;i++) for (let j=0;j<8;j++) {
    const c = 212+Math.floor(r()*24);
    ctx.fillStyle = 'rgb('+[c,c,c]+')';
    ctx.fillRect(i*32+0.8,j*32+0.8,30.4,30.4);
  }
  const fade = ctx.createLinearGradient(0,0,256,0);
  fade.addColorStop(0,'#0009'); fade.addColorStop(0.17,'#0000');
  fade.addColorStop(0.57,'#ddd0'); fade.addColorStop(0.98,'#ddd');
  ctx.fillStyle = fade; ctx.fillRect(0,0,256,256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function planterGeometry() {
  const parts=[new THREE.BoxGeometry(1.1,0.44,4.5).translate(0,0.22,0),
    new THREE.BoxGeometry(1.19,0.1,4.59).translate(0,0.46,0)];
  const colors=[0xb38d87,0xffefd0], r=rng(71);
  for (let i=0;i<7;i++) {
    const z=i*0.61-1.84;
    parts.push(new THREE.DodecahedronGeometry(0.57).scale(1,0.62+r()*0.46,1).translate(0,0.62,z));
    colors.push(i%2 ? 0x217058 : 0x345742);
    if (i%2) {
      parts.push(new THREE.IcosahedronGeometry(0.22).translate(0.23,1,z));
      colors.push(0xff609b);
    }
  }
  return mergeGeos(parts,colors);
}

export function benchGeometry() {
  const parts=[], colors=[];
  for (const z of [-1.14,1.14]) {
    parts.push(new THREE.BoxGeometry(0.58,0.51,0.12).translate(0,0.26,z),
      new THREE.BoxGeometry(0.07,0.66,0.12).translate(-0.29,0.75,z));
    colors.push(0x272943,0x272943);
  }
  for (let j=0;j<4;j++) {
    parts.push(new THREE.BoxGeometry(0.15,0.085,2.9).translate(j*0.17-0.27,0.54,0),
      new THREE.BoxGeometry(0.09,0.094,2.9).translate(-0.24,j*0.118+0.69,0));
    colors.push(0xb87c55,0xc48a64);
  }
  return mergeGeos(parts,colors);
}

export function palmGeometry() {
  const pos = [], col = [];
  const tri = (a, b, c, k) => { pos.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) col.push(...k); };
  // trunk: rings bending out to one side
  const H = 9, segs = 7, sides = 6, bend = (y) => 1.1 * (y / H) ** 2;
  const ring = (y, r) => Array.from({ length: sides }, (_, i) => { const a = (i / sides) * Math.PI * 2; return [Math.cos(a) * r + bend(y), y, Math.sin(a) * r]; });
  for (let k = 0; k < segs; k++) {
    const y0 = (k / segs) * H, y1 = ((k + 1) / segs) * H, r0 = 0.27 - (k / segs) * 0.1, r1 = 0.27 - ((k + 1) / segs) * 0.1;
    const A = ring(y0, r0), B = ring(y1, r1), c = k % 2 ? [0.42, 0.33, 0.24] : [0.36, 0.28, 0.2];
    for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; tri(A[i], A[j], B[j], c); tri(A[i], B[j], B[i], c); }
  }
  // Alternating raised and drooping crowns with a split fringe down each blade.
  const top = [bend(H), H, 0];
  for (let f = 0; f < 14; f++) {
    const a = f * 2.4, dx = Math.cos(a), dz = Math.sin(a);
    const L = (3.94 + (f%3)*0.4)*(1-0.6*(f/13)**5), rise = 1.7 + 4.5*f/13;
    const point = (u,w) => [top[0]+dx*L*u-dz*w, H+rise*u-3.35*u*u-0.35*Math.abs(w), dz*L*u+dx*w];
    for (let i=0; i<5; i++) {
      const u=i/5, v=(i+1)/5, width=0.57*Math.sin(Math.PI*(u+0.065));
      const A=point(u,0), D=point(v,0);
      for (const side of [-1,1]) {
        const c = [0.029+i*0.006,0.145+0.035*(f%4)+i*0.008,0.114];
        const B=point(u+0.111,side*width), C=point(v+0.091,side*width*0.71);
        tri(A,B,C,c); tri(A,C,D,c);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** The same palm from far away: ten bent blades on a three-sided trunk. */
export function farPalmGeometry() {
  const pos = [], col = [], H = 9, bend = (y) => 1.1 * (y / H) ** 2;
  const quad = (a, b, c, d, k) => { pos.push(...a, ...b, ...c, ...a, ...c, ...d); for (let i = 0; i < 6; i++) col.push(...k); };
  const ring = (y, r) => [0, 1, 2].map((i) => [Math.cos(i * 2.0944) * r + bend(y), y, Math.sin(i * 2.0944) * r]);
  for (const [y0, y1, r0, r1] of [[0, 5, 0.27, 0.21], [5, H, 0.21, 0.17]]) { const A = ring(y0, r0), B = ring(y1, r1); for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; quad(A[i], A[j], B[j], B[i], [0.39, 0.305, 0.22]); } }
  for (let f = 0; f < 10; f++) {
    const a = f * 2.4, dx = Math.cos(a), dz = Math.sin(a), L = (3.94 + (f % 3) * 0.4) * (1 - 0.5 * (f / 9) ** 5), rise = 1.7 + 4.5 * f / 9;
    const at = (u, w) => [1.1 + dx * L * u - dz * w, H + rise * u - 3.35 * u * u, dz * L * u + dx * w], k = [0.041, 0.16 + 0.035 * (f % 4), 0.114];
    quad(at(0, -0.12), at(0, 0.12), at(0.5, 0.5), at(0.5, -0.5), k); quad(at(0.5, -0.5), at(0.5, 0.5), at(1, 0.1), at(1, -0.1), k);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------- textures

/** A glowing billboard for a made-up brand. */
export function adTexture(title, color, tag) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 222;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 222); g.addColorStop(0, '#10131c'); g.addColorStop(1, '#05060a');
  x.fillStyle = g; x.fillRect(0, 0, 512, 222);
  x.strokeStyle = color; x.lineWidth = 6; x.shadowColor = color; x.shadowBlur = 18;
  x.strokeRect(14, 14, 484, 194);
  x.fillStyle = color; x.font = 'bold 64px system-ui, sans-serif'; x.textAlign = 'center';
  x.fillText(title, 256, 112);
  x.shadowBlur = 0; x.fillStyle = '#e8ecf4'; x.font = '600 26px system-ui, sans-serif';
  x.fillText(tag, 256, 166);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ---------------------------------------------------------------- keys: colours, buildings, beach props, signs

export const PASTEL = [0xff8fb0, 0x6fe0d0, 0xffd77a, 0x8fbaff, 0xfff3e6, 0xffab78, 0xc09bff]; // hotel walls, lifeguard huts
export const NEON = [0xff2f9e, 0x2fe6ff, 0xb56bff, 0xffd23a, 0x5dff9a]; // the lines of light on them
export const GLASS_TINT = [0x6f86b8, 0x7fa3b8, 0x8a7fb0, 0x5d7396, 0x9aa6c4]; // the towers behind
export const BEACH = [0xff5a8a, 0x3de0ff, 0xffd23a, 0xffffff, 0xff8a3a, 0x6dff8a]; // umbrellas

/** A flamingo standing on one leg and a bit, about 1.5 m tall. */
export function flamingoGeometry() {
  const pink = 0xff6f9f, pale = 0xff9dbd, dark = 0x1c1418;
  const neck = [[0, 1.12, 0.3], [0, 1.38, 0.5], [0, 1.6, 0.42], [0, 1.74, 0.5]], parts = [], cols = [];
  parts.push(new THREE.SphereGeometry(0.3, 7, 5).scale(0.8, 0.72, 1.5).translate(0, 1.05, 0)); cols.push(pink);
  parts.push(new THREE.ConeGeometry(0.16, 0.5, 5).rotateX(-Math.PI / 2 - 0.3).translate(0, 1.0, -0.55)); cols.push(pale); // tail
  for (let k = 1; k < neck.length; k++) {
    const a = new THREE.Vector3(...neck[k - 1]), b = new THREE.Vector3(...neck[k]), mid = a.clone().add(b).multiplyScalar(0.5), len = a.distanceTo(b);
    const g = new THREE.CylinderGeometry(0.05, 0.065, len + 0.05, 5);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())).translate(mid.x, mid.y, mid.z);
    parts.push(g); cols.push(pink);
  }
  parts.push(new THREE.SphereGeometry(0.085, 6, 4).translate(0, 1.76, 0.54)); cols.push(pink);
  parts.push(new THREE.ConeGeometry(0.05, 0.2, 4).rotateX(Math.PI / 2 + 0.7).translate(0, 1.7, 0.68)); cols.push(dark); // beak
  parts.push(new THREE.CylinderGeometry(0.022, 0.022, 0.95, 4).translate(0.07, 0.47, 0)); cols.push(pale);
  parts.push(new THREE.CylinderGeometry(0.022, 0.022, 0.5, 4).rotateX(0.5).translate(-0.07, 0.72, -0.1)); cols.push(pale);
  return mergeGeos(parts, cols);
}

/** A beach umbrella: white panels that take the instance colour on every other one, on a pole. */
export function umbrellaGeometry() {
  const pos = [], col = [], N = 8, R = 1.7, y0 = 2.0, y1 = 2.65;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, b = ((i + 1) / N) * Math.PI * 2, c = i % 2 ? [1, 1, 1] : [0.38, 0.38, 0.38];
    pos.push(0, y1, 0, Math.cos(b) * R, y0, Math.sin(b) * R, Math.cos(a) * R, y0, Math.sin(a) * R);
    for (let k = 0; k < 3; k++) col.push(...c);
  }
  const top = new THREE.BufferGeometry();
  top.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  top.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  top.computeVertexNormals();
  const pole = mergeGeos([new THREE.CylinderGeometry(0.035, 0.035, 2.7, 5).translate(0, 1.32, 0), new THREE.BoxGeometry(0.62, 0.1, 1.9).translate(0.95, 0.28, 0.2)], [0x8c8c96, 0xa9a9b4]); // a lounger beside it
  const g = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'color']) g.setAttribute(name, new THREE.Float32BufferAttribute([...top.getAttribute(name).array, ...pole.getAttribute(name).array], 3));
  return g;
}

/** A white motor yacht, bow towards +z. */
export function boatGeometry() {
  const parts = [new THREE.BoxGeometry(3.4, 1.5, 8.5).translate(0, 0.45, -0.6), new THREE.ConeGeometry(2.4, 4.4, 4).rotateY(Math.PI / 4).rotateX(Math.PI / 2).scale(1, 0.44, 1).translate(0, 0.45, 5.8),
    new THREE.BoxGeometry(2.7, 1.2, 4.4).translate(0, 1.8, -0.7), new THREE.BoxGeometry(2.75, 0.5, 3.6).translate(0, 1.95, -0.5), new THREE.BoxGeometry(2.1, 0.9, 2.3).translate(0, 2.85, -1.1), new THREE.BoxGeometry(3.5, 0.14, 8.6).translate(0, 0.15, -0.6)];
  return mergeGeos(parts, [0xf4f1f6, 0xf4f1f6, 0xe9e4ee, 0x10202e, 0xf4f1f6, 0x1f5f8a]);
}

/** A tall roadside sign: a word in neon letters down the middle, a neon frame and an arrow. */
export function pylonTexture(word, color, color2) {
  const W = 160, H = 480;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#140b1f'); g.addColorStop(1, '#07050c');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.lineWidth = 6; x.strokeStyle = color2; x.shadowColor = color2; x.shadowBlur = 16;
  x.strokeRect(11, 11, W - 22, H - 22);
  x.fillStyle = color; x.shadowColor = color; x.shadowBlur = 20; x.textAlign = 'center'; x.textBaseline = 'middle';
  const step = Math.min(64, (H - 130) / word.length);
  x.font = `bold ${Math.round(step * 0.95)}px system-ui, sans-serif`;
  [...word].forEach((ch, i) => { x.fillText(ch, W / 2, 50 + step * (i + 0.5)); x.fillText(ch, W / 2, 50 + step * (i + 0.5)); });
  // the arrow pointing in off the road
  x.strokeStyle = color2; x.shadowColor = color2; x.lineWidth = 7; x.lineCap = 'round'; x.lineJoin = 'round';
  const ay = H - 52;
  x.beginPath(); x.moveTo(34, ay); x.lineTo(W - 38, ay); x.moveTo(W - 62, ay - 20); x.lineTo(W - 36, ay); x.lineTo(W - 62, ay + 20); x.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
