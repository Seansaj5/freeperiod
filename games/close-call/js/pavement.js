import * as THREE from 'three';
import { LANE_W } from './road.js';
import { skyOpening, feeder, slipOffset, SIGNALS, TAPERS, EXITS, SLIP } from './miami.js';
import { triMesh } from './gfx.js';

const white = [0.69, 0.67, 0.66], amber = [1, 0.48, 0.044], stud = [1.15, 1.24, 1.39];
const stone = [0.30, 0.25, 0.31], asphalt = [0.043, 0.032, 0.058];

// One coloured batch for lines, reflectors, merge arrows, kerbs and feeders.
// Sample paint at the same stations as the asphalt, including across hills.
export function pavement(road, s0, s1, step, local, material) {
  const tris = [], rgb = [];
  function quad(a, b, c, d, color) {
    tris.push(a, b, c, a, c, d);
    for (let j = 0; j < 6; j++) rgb.push(...color);
  }
  function stripe(s, e, d, f, w, color, y = 0.016) {
    quad(local(s, d-w/2, y), local(s, d+w/2, y), local(e, f+w/2, y), local(e, f-w/2, y), color);
  }
  for (let s = s0; s < s1; s += step) {
    const e = s + step, a = road.halfAt(s), b = road.halfAt(e);
    const x = road.station(s), ramp = feeder(x + step/2);
    for (const sign of [-1, 1]) {
      const d = sign * a, f = sign * b;
      const opening=sign>0 && skyOpening(x+step/2);
      if (sign < 0 || (!ramp && !opening) || s%8 === 0) stripe(s, e, d, f, 0.145, sign < 0 ? amber : white);
      if (s % 8 === 0) stripe(s, s+0.21, d+0.26*sign, d+0.26*sign, 0.115, amber, 0.026);
      const l = sign * road.wallAt(s), r = sign * road.wallAt(e);
      if (opening) continue;
      if (ramp && sign > 0) {
        const p = a - LANE_W / 2 + slipOffset(x, ramp);
        const q = b - LANE_W / 2 + slipOffset(x + step, ramp);
        quad(local(s, Math.max(l-0.02,p-2.8)), local(s,p+3), local(e,q+3), local(e,Math.max(r-0.02,q-2.8)), asphalt);
        stripe(s,e,p+2.56,q+2.56,0.14,white);
        if (Math.min(p-l,q-r) > 3) stripe(s,e,p-2.45,q-2.45,0.13,amber);
        if (Math.min(p-l,q-r)>3.3) {
          quad(local(s,l,0.009),local(s,p-3,0.009),local(e,q-3,0.009),local(e,r,0.009),[0.055,0.16,0.12]);
          if (s%8===0) stripe(s,e,l+0.12,Math.min(r+1.84,q-3.2),0.32,white,0.028);
        }
      } else {
        quad(local(s,l,-0.1),local(s,l,0.18),local(e,r,0.18),local(e,r,-0.1),stone);
        stripe(s,e,l+sign*0.18,r+sign*0.18,0.36,s%12 ? stone : white,0.18);
      }
    }
    if (s % 12 === 0) {
      for (let j = 1; j * LANE_W < 2 * Math.min(a,b) - 1.2; j++) {
        const d = j * LANE_W - a, f = j * LANE_W - b;
        stripe(s,e,d,f,0.15,white);
        stripe(s+1.9,s+2.1,(d+f)/2,(d+f)/2,0.1,stud,0.028);
      }
    }
  }
  // Three pavement arrows in the disappearing right lane.
  const start = road.station(s0);
  for (const at of SIGNALS) {
    const s = s0 + at - start;
    if (s < s0 || s >= s1) continue;
    const w = road.wallAt(s) - 0.32;
    stripe(s-1, s-0.64, 0, 0, 2*w, white, 0.026);
    for (let d = -w+0.6; d < w; d += 1.06) stripe(s,s+3.5,d,d,0.46,white,0.029);
  }
  // Follow the right fork with a sequence of large mint arrows.
  for (const t of EXITS) for (const at of [t.a-105,t.a-82,t.a-60,t.a-38]) {
    const s = s0 + at - start;
    if (s < s0 || s >= s1) continue;
    const v = (x,z) => local(s+z,road.halfAt(s+z)-LANE_W/2+slipOffset(Math.max(t.a-SLIP,at+z),t)+x,0.04);
    const mint = [0.22,1,0.7];
    quad(v(-0.65,0),v(-0.14,0),v(0.48,5),v(-0.03,5),mint);
    quad(v(-0.75,4),v(1.1,4),v(0.67,8),v(0.62,8),mint);
  }
  for (const t of TAPERS) if (t.from > t.to) {
    for (const at of [t.a-24,t.a+16,t.a+64]) {
      const s = s0 + at - start;
      if (s < s0 || s >= s1) continue;
      const d = road.halfAt(s) - LANE_W/2;
      const v = (dx, dz) => local(s+dz, d+dx, 0.031);
      quad(v(0.12,0), v(0.53,0), v(0.53,3.2), v(0.12,3.2), white);
      quad(v(0.12,3.2), v(0.53,3.2), v(-0.36,6.5), v(-0.75,6.5), white);
      quad(v(-1.01,4.1), v(-0.04,5.9), v(0.4,6.6), v(-1.12,8), white);
    }
  }
  const mesh = triMesh(tris, material);
  mesh.geometry.setAttribute('color', new THREE.Float32BufferAttribute(rgb,3));
  return mesh;
}
