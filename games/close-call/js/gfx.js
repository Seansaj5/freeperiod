// Small graphics helpers shared by world.js and scenery.js.
import * as THREE from 'three';
import { SLOTS } from './gfx-slots.js';

export { CHUNK } from './city.js';
export { SLOTS };


/**
 * An instanced mesh split into SLOTS parts (one per live chunk), each holding up to `per` copies.
 * add() places one copy in a slot; clear() hides a slot's copies.
 */
export class Pool {
  constructor(parent, geo, mat, per, colors = false) {
    this.per = per;
    this.m = new THREE.InstancedMesh(geo, mat, per * SLOTS);
    this.m.frustumCulled = false;
    if (colors) this.m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(per * SLOTS * 3).fill(1), 3);
    this.m.count = 0;
    this.source = new Float32Array(per * SLOTS * 16);
    this.tints = colors ? new Float32Array(per * SLOTS * 3).fill(1) : null;
    this.dirty = true;
    this.last = new THREE.Vector3();
    this.facing = new THREE.Vector3();
    this.used = new Int32Array(SLOTS);
    parent.add(this.m);
    this._M = new THREE.Matrix4(); this._Q = new THREE.Quaternion(); this._E = new THREE.Euler(0, 0, 0, 'YXZ'); this._V = new THREE.Vector3(); this._S = new THREE.Vector3(); this._C = new THREE.Color();
  }
  clear(slot) { this.used[slot] = 0; this.dirty = true; }
  detail(geo,mat,radius) {
    if (!geo || this.near) return;
    const near = this.near = new THREE.InstancedMesh(geo,mat,this.per*SLOTS);
    if (this.tints) near.instanceColor = this.m.instanceColor.clone();
    near.count = 0;
    near.frustumCulled = false;
    this.radiusSq = radius*radius;
    this.dirty = true;
    this.m.parent.add(near);
  }

  /** A much simpler model for copies further away than radius. */
  thin(geo,mat,radius) {
    if (this.far) return;
    const far = this.far = new THREE.InstancedMesh(geo,mat,this.per*SLOTS);
    if (this.tints) far.instanceColor = this.m.instanceColor.clone();
    far.count = 0;
    far.frustumCulled = false;
    this.thinSq = radius*radius;
    this.dirty = true;
    this.m.parent.add(far);
  }

  /** Replace the shapes by finished models: close up, across the street, far away (see assets.js). near, far: metres. */
  dress(mat, [close, middle, distant], near, far) {
    for (const m of [this.near, this.far]) if (m) m.removeFromParent();
    this.near = this.far = null;
    this.m.geometry = middle; this.m.material = mat; this.m.userData.sorted = false;
    if (close !== middle) this.detail(close, mat, near);
    if (distant !== middle) this.thin(distant, mat, far);
    this.dirty = true;
  }

  // Compact live slots into the GPU buffers. Unused slots used to submit
  // every triangle with a zero matrix, even when no props were visible.
  update(camera,forward) {
    if (!this.dirty && this.last.distanceToSquared(camera)<16 && this.facing.dot(forward)>0.985) return;
    this.facing.copy(forward);
    this.dirty = false;
    this.last.copy(camera);
    this.m.count = 0;
    if (this.near) this.near.count = 0;
    if (this.far) this.far.count = 0;
    const a = this.source;
    for (let slot=0;slot<SLOTS;slot++) for (let j=0;j<this.used[slot];j++) {
      const i = slot*this.per+j, offset = 16*i;
      const dx=a[offset+12]-camera.x,dz=a[offset+14]-camera.z;
      const distSq=dx*dx+dz*dz;
      // Keep the cheap model in the rear-view mirror. Buildings use the
      // full fog range. Small props don't need to be submitted out to 1 km.
      if (distSq > (this.maxSq ?? 930*930)) continue;
      const close = this.near && distSq < this.radiusSq && dx*forward.x+dz*forward.z > -12;
      const mesh = close ? this.near : this.far && distSq > this.thinSq ? this.far : this.m, k = mesh.count++;
      const dest = mesh.instanceMatrix.array;
      for (let n=0;n<16;n++) dest[k*16+n] = a[offset+n];
      if (this.tints) for (let n=0;n<3;n++) mesh.instanceColor.array[k*3+n] = this.tints[i*3+n];
    }
    for (const mesh of [this.m,this.near,this.far]) if (mesh) {
      mesh.visible = mesh.count > 0;
      if (!mesh.count) continue;
      // send only the copies in use: most of a pool is empty most of the time
      for (const [attr,size] of [[mesh.instanceMatrix,16],[mesh.instanceColor,3]]) if (attr) {
        attr.clearUpdateRanges(); attr.addUpdateRange(0,mesh.count*size); attr.needsUpdate = true;
      }
    }
  }
  add(slot, x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, color = null) {
    if (this.used[slot] >= this.per) return;
    const i = slot * this.per + this.used[slot]++;
    this._Q.setFromEuler(this._E.set(rx, ry, 0));
    this._M.compose(this._V.set(x, y, z), this._Q, this._S.set(sx, sy, sz));
    this._M.toArray(this.source,i*16);
    if (this.tints) this._C.set(color ?? 0xffffff).toArray(this.tints,i*3);
    this.dirty = true;
  }
  dispose() {
    this.m.removeFromParent();
    this.m.geometry.dispose();
    this.m.dispose();
    if (this.near) { this.near.removeFromParent(); this.near.dispose(); }
    if (this.far) { this.far.removeFromParent(); this.far.geometry.dispose(); this.far.dispose(); }
  }
}

export function triMesh(tris, mat) {
  const pos = new Float32Array(tris.length * 3);
  tris.forEach((v, i) => { pos[i * 3] = v[0]; pos[i * 3 + 1] = v[1]; pos[i * 3 + 2] = v[2]; });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return new THREE.Mesh(g, mat);
}

/** Merge simple geometries (position + normal, optional colour per part). */
export function mergeGeos(list, colors = null) {
  const pos = [], nor = [], col = [];
  list.forEach((g, i) => {
    if (g.index) g = g.toNonIndexed();
    const p = g.getAttribute('position').array;
    pos.push(...p); nor.push(...g.getAttribute('normal').array);
    if (colors) { const c = new THREE.Color(colors[i]); for (let k = 0; k < p.length / 3; k++) col.push(c.r, c.g, c.b); }
  });
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  if (colors) out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}

export function radialTexture(inner) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 2, 32, 32, 32);
  g.addColorStop(0, inner); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
