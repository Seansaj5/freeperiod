// The last street models made in code. Everything else comes from Blender (see assets.js).
import * as THREE from 'three';
import { mergeGeos } from './gfx.js';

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
