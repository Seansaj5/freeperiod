// The driver you see from the seat: two arms in a race suit and two gloved hands, built from code and posed every
// frame. A hand is a wrist frame plus fifteen finger joints; an arm is two tubes placed by two-bone IK from a fixed
// shoulder to wherever the hand is (on the wheel rim, on the gear knob).
// Hand frame: x = thumb side, y = out of the back of the hand, z = along the fingers. The left hand is the right
// hand mirrored.
import * as THREE from 'three';
import { Geo, shade } from './cabin-kit.js';
import { buildHand, gloveMaterial } from './glove.js';

const UPPER = 0.3, FORE = 0.27;
/** Finger poses: four fingers x three curls (radians), then the thumb [swing out, curl, curl]. */
export const POSE = {
  grip: [[0.88,1.17,0.78], [0.97,1.18,0.82], [0.93,1.19,0.82], [0.78,1.21,0.86], [0.4, 0.7, 0.6]],
  // index and middle reach back for the paddle behind the wheel
  reach: [[0.25, 0.5, 0.3], [0.3, 0.55, 0.3], [1.25, 1.5, 0.85], [1.3, 1.5, 0.9], [0.55, 0.5, 0.45]],
  pull: [[0.75, 1.3, 0.9], [0.8, 1.35, 0.9], [1.25, 1.5, 0.85], [1.3, 1.5, 0.9], [0.55, 0.5, 0.45]],
  knob: [[0.75, 0.95, 0.55], [0.8, 1.0, 0.55], [0.85, 1.0, 0.6], [0.9, 1.0, 0.6], [0.2, 0.55, 0.5]],
  open: [[0.25, 0.35, 0.2], [0.25, 0.4, 0.2], [0.3, 0.4, 0.25], [0.35, 0.45, 0.25], [0.1, 0.2, 0.2]],
  press: [[0.91,1.2,0.8], [0.97,1.2,0.82], [0.94,1.19,0.82], [0.78,1.21,0.86], [0.76,0.84,0.68]],
  // drumming on the rim while stopped: fingers lifted
  lift: [[0.5, 0.9, 0.5], [0.55, 0.95, 0.5], [0.6, 0.95, 0.5], [0.65, 0.95, 0.55], [0.55, 0.5, 0.45]],
};

/** A sleeve: a tapered tube along +z with suit stripes. */
function buildSleeve(mats, len, r0, r1, look, fore) {
  const G = new Geo(), { suit, accent } = look, n = 24;
  const prof = [], cols = []; // each end is a ball, so the joints stay round however far the arm bends
  for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; prof.push([r0 * Math.sin(a), -r0 * (fore ? 1 : 0.9) * Math.cos(a)]); if (i) cols.push(suit); }
  const add = (t, hex) => { prof.push([r0 + (r1 - r0) * t, len * t]); cols.push(hex); };
  if (fore) {
    add(0.18,suit); add(0.27,suit); add(0.34,suit); add(0.4,suit);
    for (let i=0;i<10;i++) {
      const t=0.46+i*0.035;
      prof.push([r0+(r1-r0)*t+Math.sin(i*2.5)*0.0025+0.002,len*t]);
      cols.push(i%3===2 ? shade(suit,-0.3) : suit);
    }
    for (const [r,t,hex] of [[0.037,0.803,suit],[0.037,0.819,accent],[0.036,0.854,0x181a21],[0.033,0.884,0x333642],[0.030,0.917,0x242529],[0.023,0.956,0x171924],[0,0.965,0x171924]]) {
      prof.push([r,len*t]);cols.push(hex);
    }
  } else {
    for (let i = 1; i <= 26; i++) { // the shoulder's muscle, then cloth that bunches up towards the elbow
      const t = i / 27, bunch = THREE.MathUtils.smoothstep(t, 0.45, 0.85);
      prof.push([r0 + (r1 - r0) * t + 0.005 * Math.sin(Math.min(1, t * 2.6) * Math.PI) + bunch * 0.0024 * Math.sin(i * 2.3), len * t]);
      cols.push(i === 9 || i === 11 ? shade(suit, -0.35) : i === 10 ? accent : suit);
    }
    for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI / 2; prof.push([r1 * Math.cos(a), len + r1 * Math.sin(a)]); cols.push(suit); }
  }
  const rings=prof.map(([r,z],i)=>Array.from({length:n},(_,j)=>{
    const a=j*2*Math.PI/n, t=z/len;
    const fold=(fore ? t>0.28 && t<0.81 : t>0.4 && t<0.97) ? 0.002*Math.sin(a*3+i*1.7) : 0;
    return [Math.cos(a)*(r+fold),Math.sin(a)*(r+fold),z+fold*1.3];
  }));
  G.loft(rings,i=>cols[i],'soft',{ctr:i=>[0,0,(prof[i][1]+prof[i+1][1])*0.5]});
  return G.group(mats, 70);
}

const v = () => new THREE.Vector3();
const A = v(), B = v(), C = v(), D = v(), M = new THREE.Matrix4(), ZAX = new THREE.Vector3(0, 0, 1);

export class Driver {
  /** Each arm has its own skeleton. Both use the same glove geometry and fabric. */
  constructor(mats, look, hi) {
    this.fabric = gloveMaterial(look,hi);
    this.group = new THREE.Group();
    this.hands = []; this.upper = []; this.fore = [];
    for (const side of [1, -1]) { // 1 = left arm (the car's +x), -1 = right
      const h = buildHand(this.fabric,hi);
      const wrap = new THREE.Group();
      if (side > 0) h.root.scale.x = -1; // the left hand is the mirrored one
      wrap.add(h.root);
      const up = buildSleeve(mats, UPPER, 0.054, 0.044, look, false), fo = buildSleeve(mats, FORE, 0.042, 0.029, look, true);
      this.group.add(wrap, up, fo);
      this.hands.push({ wrap, root:h.root, joints: h.joints, cur: POSE.grip.map((f) => f.slice()) });
      this.upper.push(up); this.fore.push(fo);
    }
    this.group.traverse((o) => { o.frustumCulled = false; });
  }

  /**
   * Put one arm. i: 0 left, 1 right. shoulder, wrist: Vector3 (cabin space). quat: the hand's turn (x thumb side for
   * a right hand, y back of the hand, z fingers). fingers: a POSE (or a blend). k: how quickly the fingers follow.
   */
  pose(i, shoulder, wrist, quat, fingers, k = 1) {
    const side = i === 0 ? 1 : -1, H = this.hands[i];
    H.wrap.position.copy(wrist); H.wrap.quaternion.copy(quat);
    for (let f = 0; f < 5; f++) {
      const cur = H.cur[f], want = fingers[f], J = H.joints[f];
      for (let s = 0; s < 3; s++) cur[s] += (want[s] - cur[s]) * k;
      if (f < 4) {
        for (let j=0;j<3;j++) J[j].rotation.x=cur[j]-J[j].userData.rest;
      } else {
        J[0].rotation.z=0.4-cur[0];
        J[1].rotation.x=0.7-cur[1];
        J[2].rotation.x=0.6-cur[2];
      }
    }
    // two-bone IK: the elbow hangs down and out
    A.subVectors(wrist, shoulder);
    const dist = Math.min(UPPER + FORE - 0.004, Math.max(0.12, A.length()));
    A.normalize();
    const a = (UPPER * UPPER - FORE * FORE + dist * dist) / (2 * dist), h = Math.sqrt(Math.max(0, UPPER * UPPER - a * a));
    B.set(side * 0.55, -0.82, -0.12); B.addScaledVector(A, -B.dot(A)).normalize(); // the pole, square to the arm
    C.copy(shoulder).addScaledVector(A, a).addScaledVector(B, h); // elbow
    const up = this.upper[i], fo = this.fore[i];
    up.position.copy(shoulder); up.quaternion.setFromUnitVectors(ZAX, D.subVectors(C, shoulder).normalize());
    // the forearm keeps its stripes and patch on top: aim z at the wrist with y as near "up" as it can be
    D.subVectors(wrist, C).normalize();
    M.lookAt(C, A.copy(C).sub(D), B.set(0, 1, 0)); // lookAt points -z at the target, so aim it backwards
    fo.position.copy(C); fo.quaternion.setFromRotationMatrix(M);
    fo.scale.z=C.distanceTo(wrist)/FORE;
  }
  dispose() {
    for (const h of this.hands) h.root.skeleton.dispose();
    this.fabric.map.dispose();
    this.fabric.dispose();
  }
}

/** Blend two finger poses. */
export function blendPose(a, b, t, out) {
  for (let f = 0; f < 5; f++) for (let s = 0; s < 3; s++) out[f][s] = a[f][s] + (b[f][s] - a[f][s]) * t;
  return out;
}
/** A hand's turn from the way the back of the hand faces and the way the fingers point. */
export function handQuat(back, fingers, out) {
  C.copy(fingers).normalize(); B.copy(back).addScaledVector(C, -back.dot(C)).normalize(); A.crossVectors(B, C);
  M.makeBasis(A, B, C);
  return out.setFromRotationMatrix(M);
}
