// The moving flap of a rear wing (Zuffen GT3 RS): it lies flat for top speed and stands up as an air brake. In the car's files it is part
// of the carbon mesh, so it is cut out once and hung on its hinge. cars.js says where it is: body.flap = { y, z: everything carbon above and
// behind this is flap, at: [y, z] of the hinge, open, brake: how far it turns for each (radians) }.
import * as THREE from 'three';
import { damp } from './util.js';

const CUT = new WeakMap();
/** The triangles of a mesh in two geometries that share its corners: [everything else, the flap], or null when it has no flap. size: metres in one unit. */
export function cutFlap(geometry, { y, z }, size = 1) {
  if (CUT.has(geometry)) return CUT.get(geometry);
  const p = geometry.attributes.position, ix = geometry.index, n = (ix ?? p).count, outer = geometry.userData.outer ?? n, side = [[], []], out = [0, 0];
  const behind = (i) => p.getZ(i) * size < z && p.getY(i) * size > y;
  for (let t = 0; t < n; t += 3) {
    const a = ix ? ix.getX(t) : t, b = ix ? ix.getX(t + 1) : t + 1, c = ix ? ix.getX(t + 2) : t + 2, k = behind(a) && behind(b) && behind(c) ? 1 : 0;
    side[k].push(a, b, c); if (t < outer) out[k] += 3;
  }
  let cut = null;
  if (side[1].length) {
    const Index = p.count > 65535 ? Uint32Array : Uint16Array;
    cut = side.map((list, k) => {
      const g = new THREE.BufferGeometry();
      for (const [name, attr] of Object.entries(geometry.attributes)) g.setAttribute(name, attr);
      g.setIndex(new THREE.BufferAttribute(new Index(list), 1)); g.boundingSphere = geometry.boundingSphere; g.boundingBox = geometry.boundingBox;
      Object.assign(g.userData, geometry.userData); if (geometry.userData.outer !== undefined) g.userData.outer = out[k];
      return g;
    });
    geometry.addEventListener('dispose', () => { for (const g of cut) g.dispose(); CUT.delete(geometry); });
  }
  CUT.set(geometry, cut); return cut;
}

export class Flap {
  constructor(group, spec) { this.spec = spec; this.hinge = new THREE.Group(); this.hinge.position.set(0, ...spec.at); group.add(this.hinge); this.turn = 0; }
  hang(mesh) { mesh.position.set(0, -this.spec.at[0], -this.spec.at[1]); this.hinge.add(mesh); return mesh; }
  /** The finest version (studio.js): the same cut in each of its carbon lumps. */
  dress(finest) {
    for (const m of [...finest.meshes]) {
      const l = m.userData.lump; if (l.slot !== 'carbon' || l.group !== 'mid') continue;
      const cut = cutFlap(m.geometry, this.spec, l.size); if (!cut) continue;
      m.geometry = cut[0]; const f = new THREE.Mesh(cut[1], m.material); f.scale.copy(m.scale); f.visible = false; Object.assign(f.userData, m.userData, { lump: l.flap ??= { warm: false } });
      l.warm = false; finest.meshes.push(this.hang(f));
    }
  }
  /** want: 1 flat (nitro), 0 as it stands, -1 up (braking). */
  set(want, dt) { const to = want > 0 ? -this.spec.open : want < 0 ? this.spec.brake : 0; this.turn = damp(this.turn, to, 9, dt); this.hinge.rotation.x = Math.abs(this.turn) < 1e-4 ? 0 : this.turn; }
}
