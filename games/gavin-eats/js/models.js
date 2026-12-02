// The models, all built from simple shapes in code: the 14 foods (one geometry each, colours baked into the vertices so a
// food player and the decor are drawn exactly alike), Gavin (a big round body, a cube head with his photo on every side
// and a mop of hair that scissors cut down in stages) and the scissors.
import * as THREE from 'three';
import { FOODS } from '../shared/rules.js';

// ---------------------------------------------------------------- geometry helpers
const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpS = new THREE.Vector3(), tmpP = new THREE.Vector3();
/** A part: geometry moved into place and painted one colour. */
function part(geo, color, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  tmpM.compose(tmpP.set(x, y, z), tmpQ.setFromEuler(tmpE.set(rx, ry, rz)), tmpS.set(sx, sy, sz));
  g.applyMatrix4(tmpM);
  const c = new THREE.Color(color), n = g.attributes.position.count, col = new Float32Array(n * 3);
  // a little shading by height so stacked parts read even under flat light
  const pos = g.attributes.position.array;
  for (let i = 0; i < n; i++) { const k = 0.86 + 0.14 * Math.min(1, Math.max(0, pos[i * 3 + 1] + 0.2)); col[i * 3] = c.r * k; col[i * 3 + 1] = c.g * k; col[i * 3 + 2] = c.b * k; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}
/** Joins parts into one geometry. */
export function merge(parts) {
  let n = 0; for (const p of parts) n += p.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let o = 0;
  for (const p of parts) { pos.set(p.attributes.position.array, o * 3); nor.set(p.attributes.normal.array, o * 3); col.set(p.attributes.color.array, o * 3); o += p.attributes.position.count; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeBoundingSphere();
  return g;
}
const cyl = (rt, rb, h, s = 20, open = false, t0 = 0, tl = Math.PI * 2) => new THREE.CylinderGeometry(rt, rb, h, s, 1, open, t0, tl);
const sph = (r, ws = 16, hs = 12) => new THREE.SphereGeometry(r, ws, hs);
const bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);

// a tiny repeatable random for sprinkles and fries
function rnd(seed) { let a = seed; return () => { a = (a * 16807) % 2147483647; return (a - 1) / 2147483646; }; }

const C = {
  bun: 0xe0a04e, bunTop: 0xd88a36, seed: 0xfff3d6, patty: 0x6b3a1f, cheese: 0xffc42e, lettuce: 0x5bc24a, tomato: 0xe8412e,
  red: 0xe0302a, yellow: 0xffcc2e, white: 0xf6f2ea, fry: 0xf6c544, brown: 0x9a5a2a, sausage: 0xc0502c, pink: 0xff8fb8,
  cream: 0xfff6ee, cone: 0xd9a35b, choc: 0x6b3d22, mint: 0x9ff0c8, gold: 0xd9952e, crust: 0xd99a48, pepperoni: 0xb82a22, bone: 0xf4ecd8,
  shell: 0xf0c35a, meat: 0x7a4226, blue: 0x3a7be0,
};

const BUILD = {
  burger() {
    return [
      part(cyl(0.39, 0.36, 0.13), C.bun, { y: 0.065 }),
      part(cyl(0.42, 0.42, 0.1), C.patty, { y: 0.18 }),
      part(bx(0.66, 0.025, 0.66), C.cheese, { y: 0.24, ry: 0.78 }),
      part(cyl(0.43, 0.43, 0.035, 14), C.lettuce, { y: 0.27 }),
      part(cyl(0.34, 0.34, 0.045), C.tomato, { y: 0.305 }),
      part(sph(0.41, 20, 12), C.bunTop, { y: 0.33, sy: 0.6 }),
      ...Array.from({ length: 9 }, (_, i) => { const a = i * 2.39, r = 0.12 + (i % 3) * 0.08; return part(sph(0.025, 6, 4), C.seed, { x: Math.cos(a) * r, y: 0.33 + 0.24 * Math.sqrt(1 - (r / 0.41) ** 2) * 0.98, z: Math.sin(a) * r, sx: 1.6 }); }),
    ];
  },
  fries() {
    const R = rnd(7), out = [part(cyl(0.29, 0.22, 0.45, 4), C.red, { y: 0.225, ry: Math.PI / 4 }), part(cyl(0.292, 0.27, 0.1, 4), C.yellow, { y: 0.33, ry: Math.PI / 4 })];
    for (let i = 0; i < 16; i++) out.push(part(bx(0.055, 0.36, 0.055), C.fry, { x: (R() - 0.5) * 0.3, y: 0.52 + R() * 0.08, z: (R() - 0.5) * 0.3, rx: (R() - 0.5) * 0.4, rz: (R() - 0.5) * 0.4 }));
    return out;
  },
  soda() {
    return [
      part(cyl(0.27, 0.21, 0.66, 20), C.white, { y: 0.33 }),
      part(cyl(0.255, 0.235, 0.2, 20), C.red, { y: 0.36 }),
      part(cyl(0.285, 0.285, 0.05, 20), C.white, { y: 0.685 }),
      part(cyl(0.025, 0.025, 0.36, 8), C.red, { x: 0.06, y: 0.82, rz: -0.18 }),
    ];
  },
  hotdog() {
    return [
      part(new THREE.CapsuleGeometry(0.12, 0.55, 6, 12), C.bun, { y: 0.12, rz: Math.PI / 2, sz: 1.7 }),
      part(new THREE.CapsuleGeometry(0.085, 0.62, 6, 12), C.sausage, { y: 0.21, rz: Math.PI / 2 }),
      ...Array.from({ length: 6 }, (_, i) => part(bx(0.1, 0.025, 0.03), C.yellow, { x: -0.25 + i * 0.1, y: 0.29, z: (i % 2 ? 0.03 : -0.03), ry: i % 2 ? 0.7 : -0.7 })),
    ];
  },
  nuggets() {
    const out = [part(bx(0.5, 0.3, 0.38), C.red, { y: 0.15 }), part(bx(0.505, 0.08, 0.385), C.yellow, { y: 0.24 })];
    for (const [x, z, r] of [[-0.12, -0.05, 0.3], [0.1, 0.06, -0.4], [0.0, -0.08, 1.2], [0.15, -0.09, 0.2], [-0.13, 0.08, 2]]) out.push(part(sph(0.09, 10, 8), C.gold, { x, y: 0.33, z, ry: r, sx: 1.25, sy: 0.7 }));
    return out;
  },
  pizza() {
    const s = new THREE.Shape(); s.moveTo(-0.32, -0.3); s.lineTo(0.32, -0.3); s.lineTo(0, 0.42); s.closePath();
    const slab = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: false });
    return [
      part(slab, C.cheese, { y: 0.0, rx: -Math.PI / 2 }),
      part(new THREE.CapsuleGeometry(0.055, 0.6, 4, 10), C.crust, { y: 0.06, z: 0.3, rz: Math.PI / 2 }),
      ...[[-0.1, 0.1], [0.12, 0.05], [0.0, -0.15]].map(([x, z]) => part(cyl(0.07, 0.07, 0.02, 12), C.pepperoni, { x, y: 0.08, z })),
    ];
  },
  taco() {
    return [
      part(cyl(0.3, 0.3, 0.55, 18, false, 0, Math.PI), C.shell, { y: 0.31, rz: -Math.PI / 2, sz: 0.75 }),
      part(cyl(0.2, 0.2, 0.5, 10), C.meat, { y: 0.3, rz: Math.PI / 2, sz: 0.6 }),
      ...[-0.18, -0.06, 0.06, 0.18].map((x, i) => part(sph(0.08, 8, 6), i % 2 ? C.lettuce : C.cheese, { x, y: 0.36, z: (i % 2 ? 0.04 : -0.04), sy: 0.6 })),
    ];
  },
  shake() {
    return [
      part(cyl(0.25, 0.19, 0.56, 20), C.pink, { y: 0.28 }),
      part(cyl(0.255, 0.255, 0.06, 20), C.white, { y: 0.5 }),
      part(sph(0.24, 16, 10), C.cream, { y: 0.6, sy: 0.6 }),
      part(new THREE.ConeGeometry(0.15, 0.18, 14), C.cream, { y: 0.78 }),
      part(sph(0.06, 10, 8), C.red, { y: 0.88 }),
      part(cyl(0.025, 0.025, 0.4, 8), C.blue, { x: -0.08, y: 0.78, rz: 0.25 }),
    ];
  },
  ketchup() { return bottle(C.red); },
  mustard() { return bottle(C.yellow); },
  donut() {
    const R = rnd(3), out = [part(new THREE.TorusGeometry(0.25, 0.12, 12, 24), C.bun, { y: 0.11, rx: Math.PI / 2 }), part(new THREE.TorusGeometry(0.25, 0.115, 10, 24), C.pink, { y: 0.15, rx: Math.PI / 2, sz: 0.55 })];
    const cols = [0xffffff, 0x3ad0ff, 0xffe14d, 0x7bff6a, 0xff5a5a];
    for (let i = 0; i < 18; i++) { const a = R() * Math.PI * 2, r = 0.17 + R() * 0.16; out.push(part(bx(0.05, 0.015, 0.015), cols[i % cols.length], { x: Math.cos(a) * r, y: 0.215, z: Math.sin(a) * r, ry: R() * 3 })); }
    return out;
  },
  cone() {
    return [
      part(new THREE.ConeGeometry(0.17, 0.46, 16), C.cone, { y: 0.23, rx: Math.PI }),
      part(sph(0.2, 16, 12), C.mint, { y: 0.5 }),
      part(sph(0.17, 16, 12), C.pink, { y: 0.66 }),
    ];
  },
  drumstick() {
    return [
      part(sph(0.2, 16, 12), C.gold, { x: 0.08, y: 0.16, sx: 1.4, sy: 0.8 }),
      part(cyl(0.045, 0.045, 0.3, 8), C.bone, { x: -0.25, y: 0.14, rz: Math.PI / 2 }),
      part(sph(0.06, 8, 6), C.bone, { x: -0.4, y: 0.17 }), part(sph(0.06, 8, 6), C.bone, { x: -0.4, y: 0.11 }),
    ];
  },
  rings() {
    return [
      part(bx(0.56, 0.12, 0.4), C.red, { y: 0.06 }),
      part(new THREE.TorusGeometry(0.14, 0.05, 8, 18), C.gold, { x: -0.12, y: 0.16, rx: 1.3 }),
      part(new THREE.TorusGeometry(0.14, 0.05, 8, 18), C.gold, { x: 0.12, y: 0.17, rx: 1.7, ry: 0.3 }),
      part(new THREE.TorusGeometry(0.13, 0.05, 8, 18), C.gold, { x: 0, y: 0.24, z: 0.02, rx: 1.1, rz: 0.4 }),
    ];
  },
};
function bottle(col) {
  return [
    part(cyl(0.19, 0.19, 0.46, 18), col, { y: 0.23 }),
    part(sph(0.19, 18, 10, ), col, { y: 0.46, sy: 0.5 }),
    part(cyl(0.1, 0.12, 0.1, 14), C.white, { y: 0.58 }),
    part(new THREE.ConeGeometry(0.06, 0.14, 12), C.white, { y: 0.69 }),
    part(cyl(0.192, 0.192, 0.14, 18), C.white, { y: 0.24 }),
  ];
}

const GEO = [];
/** The geometry of food kind k (base at y = 0, facing +z). */
export function foodGeo(k) {
  if (!GEO[k]) GEO[k] = merge(BUILD[FOODS[k].id]());
  return GEO[k];
}
export const foodMat = new THREE.MeshLambertMaterial({ vertexColors: true });

// ---------------------------------------------------------------- Gavin
const SKIN = 0xf1c7a0, SHIRT = 0xff7a2b, PANTS = 0x2b4a8a, SHOE = 0xf4f4f4, HAIR = 0x3a2616;

let faceTex = null;
export function gavinFace() {
  if (!faceTex) {
    faceTex = new THREE.TextureLoader().load(new URL('../assets/gavin-face.jpg', import.meta.url).href);
    faceTex.colorSpace = THREE.SRGBColorSpace; faceTex.anisotropy = 4;
  }
  return faceTex;
}

function bibTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#fffdf6'; x.fillRect(0, 0, 256, 256);
  x.fillStyle = '#e8412e'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2 === 0) x.fillRect(i * 32, j * 32, 32, 32);
  x.globalAlpha = 0.85; x.fillStyle = '#fffdf6'; x.fillRect(22, 70, 212, 116); x.globalAlpha = 1;
  x.fillStyle = '#2a1200'; x.font = '900 54px Bungee, Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('GAVIN', 128, 112);
  x.font = '800 26px Outfit, sans-serif'; x.fillText('READY TO EAT', 128, 158);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/**
 * Gavin. Returns { g, parts, setHair(stage), update(dt, state) }. Origin at his feet, facing +z. Height 2.7 m.
 * state: { moving, stun, bite, immune, slow, t }
 */
export function makeGavin() {
  const g = new THREE.Group();
  const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
  const body = new THREE.Mesh(sph(1, 28, 20), lam(SHIRT)); body.scale.set(1.0, 0.95, 0.92); body.position.y = 1.12; g.add(body);
  const belt = new THREE.Mesh(cyl(0.86, 0.86, 0.12, 28), lam(0x3a2a1e)); belt.position.y = 0.62; belt.scale.z = 0.9; g.add(belt);
  // the bib: he came to eat
  const bib = new THREE.Mesh(new THREE.SphereGeometry(1.005, 24, 16, -0.55, 1.1, 0.95, 0.85), new THREE.MeshLambertMaterial({ map: bibTexture() }));
  bib.scale.set(1.0, 0.95, 0.92); bib.position.y = 1.12; bib.rotation.y = 0; g.add(bib);
  const legs = [], arms = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(s * 0.42, 0.55, 0);
    const thigh = new THREE.Mesh(cyl(0.24, 0.2, 0.5, 14), lam(PANTS)); thigh.position.y = -0.25; leg.add(thigh);
    const shoe = new THREE.Mesh(bx(0.34, 0.16, 0.5), lam(SHOE)); shoe.position.set(0, -0.48, 0.08); leg.add(shoe);
    g.add(leg); legs.push(leg);
    const arm = new THREE.Group(); arm.position.set(s * 0.98, 1.62, 0);
    const sleeve = new THREE.Mesh(sph(0.26, 14, 10), lam(SHIRT)); arm.add(sleeve);
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.62, 6, 12), lam(SKIN)); fore.position.y = -0.48; arm.add(fore);
    const hand = new THREE.Mesh(sph(0.17, 12, 10), lam(SKIN)); hand.position.y = -0.92; arm.add(hand);
    // a fork in one hand, a knife in the other
    const utensil = new THREE.Group(); utensil.position.set(0, -0.95, 0.08);
    const handle = new THREE.Mesh(bx(0.06, 0.04, 0.42), lam(0xd8dde6)); handle.position.z = 0.15; utensil.add(handle);
    if (s < 0) { for (const dx of [-0.045, 0, 0.045]) { const tine = new THREE.Mesh(bx(0.018, 0.02, 0.18), lam(0xd8dde6)); tine.position.set(dx, 0, 0.44); utensil.add(tine); } }
    else { const blade = new THREE.Mesh(bx(0.03, 0.09, 0.3), lam(0xe8ecf2)); blade.position.set(0, 0.02, 0.48); utensil.add(blade); }
    arm.add(utensil);
    arm.rotation.z = s * 0.28;
    g.add(arm); arms.push(arm);
  }
  // the head: a cube with his photo on every side
  const head = new THREE.Group(); head.position.y = 2.5; g.add(head);
  const faceMat = new THREE.MeshBasicMaterial({ map: gavinFace(), color: 0xe8e8e8 });
  const cube = new THREE.Mesh(bx(1.0, 1.0, 1.0), faceMat); head.add(cube);
  // hair: a mop of curls on top. Each curl knows the cut (1..4) that takes it off; the buzz stays.
  const hairMat = lam(HAIR), hair = new THREE.Group(); hair.position.y = 0.5; hair.scale.setScalar(1.1); head.add(hair);
  const buzz = new THREE.Mesh(bx(0.93, 0.07, 0.93), hairMat); buzz.position.y = 0.01; hair.add(buzz);
  const curls = [], R = rnd(11), curlGeo = new THREE.IcosahedronGeometry(1, 1);
  const addCurl = (x, y, z, r, cut) => { const m = new THREE.Mesh(curlGeo, hairMat); m.position.set(x, y, z); m.scale.setScalar(r); m.rotation.set(R() * 3, R() * 3, R() * 3); m.userData.cut = cut; hair.add(m); curls.push(m); };
  // layer 1 (cut 4): a thick cap over the top
  for (let i = 0; i < 26; i++) addCurl((R() - 0.5) * 0.88, 0.07 + R() * 0.06, (R() - 0.5) * 0.88, 0.11 + R() * 0.05, 4);
  // drooping curls over the top edges (cut 2), not over the middle of each face
  for (let i = 0; i < 28; i++) {
    const side = i % 4, t = (R() - 0.5) * 0.95, e = 0.47;
    const [x, z] = side === 0 ? [t, e] : side === 1 ? [t, -e] : side === 2 ? [e, t] : [-e, t];
    if (Math.abs(t) < 0.16 && R() < 0.8) continue;
    addCurl(x, -0.02 - R() * 0.06, z, 0.09 + R() * 0.05, 2);
  }
  // layer 2 (cut 3) and the tall poof (cut 1)
  for (let i = 0; i < 22; i++) addCurl((R() - 0.5) * 0.76, 0.2 + R() * 0.08, (R() - 0.5) * 0.76, 0.12 + R() * 0.05, 3);
  for (let i = 0; i < 18; i++) addCurl((R() - 0.5) * 0.6, 0.33 + R() * 0.12, (R() - 0.5) * 0.6, 0.12 + R() * 0.06, 1);
  // dizzy stars
  const stars = new THREE.Group(); stars.position.y = 3.35; stars.visible = false; g.add(stars);
  const starShape = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, r = i % 2 ? 0.06 : 0.14; i ? starShape.lineTo(Math.sin(a) * r, Math.cos(a) * r) : starShape.moveTo(0, r); }
  const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.04, bevelEnabled: false }), starMat = new THREE.MeshBasicMaterial({ color: 0xffe14d });
  for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(starGeo, starMat); stars.add(s); }
  // a glow when scissors bounce off (immune)
  const shield = new THREE.Mesh(sph(1.45, 20, 14), new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.12, depthWrite: false })); shield.position.y = 1.55; shield.scale.y = 1.15; shield.visible = false; g.add(shield);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });

  let hairStage = -1, walkT = 0, biteA = 0;
  const api = {
    g, head, cube, stars, shield,
    setHair(stage) {
      if (stage === hairStage) return;
      hairStage = stage;
      for (const c of curls) c.visible = c.userData.cut > stage;
      buzz.scale.y = stage >= 4 ? 0.6 : 1;
    },
    update(dt, s) {
      walkT += dt * (s.moving ? (s.slow ? 5 : 9) : 0);
      const sw = s.moving ? Math.sin(walkT) : 0;
      legs[0].rotation.x = sw * 0.6; legs[1].rotation.x = -sw * 0.6;
      body.rotation.z = sw * 0.06; bib.rotation.z = body.rotation.z;
      body.position.y = bib.position.y = 1.12 + Math.abs(Math.cos(walkT)) * (s.moving ? 0.05 : 0);
      biteA = s.bite ? Math.min(1, biteA + dt * 12) : Math.max(0, biteA - dt * 5);
      for (let i = 0; i < 2; i++) {
        const sgn = i ? 1 : -1;
        arms[i].rotation.x = -sw * 0.5 * sgn - biteA * 1.3 - (s.stun ? 0 : 0.15);
        arms[i].rotation.z = sgn * (0.28 + (s.stun ? 0.5 + Math.sin(s.t * 6 + i) * 0.2 : 0));
      }
      head.rotation.x = biteA * 0.5 + (s.stun ? Math.sin(s.t * 5) * 0.12 : 0);
      head.position.z = biteA * 0.35;
      head.position.y = 2.5 - biteA * 0.15;
      head.rotation.z = s.stun ? Math.sin(s.t * 4) * 0.18 : 0;
      stars.visible = !!s.stun;
      if (s.stun) { stars.rotation.y = s.t * 3; stars.children.forEach((c, i) => { const a = (i / 5) * Math.PI * 2; c.position.set(Math.cos(a) * 0.6, Math.sin(s.t * 6 + i) * 0.06, Math.sin(a) * 0.6); c.rotation.y = -a; }); }
      shield.visible = !!s.immune;
      if (s.immune) shield.material.opacity = 0.08 + Math.sin(s.t * 8) * 0.04;
    },
  };
  api.setHair(0);
  return api;
}

/** A pair of scissors, about 0.5 m long, centred on the pivot (blades towards +z). */
export function makeScissors() {
  const g = new THREE.Group();
  const steel = new THREE.MeshLambertMaterial({ color: 0xdfe5ee, emissive: 0x30343a }), grip = new THREE.MeshLambertMaterial({ color: 0xff5a2b, emissive: 0x401000 });
  for (const s of [-1, 1]) {
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.34, 4), steel); blade.rotation.x = Math.PI / 2; blade.position.set(s * 0.02, 0, 0.17); blade.rotation.y = s * 0.12; blade.scale.set(1, 1, 0.4); g.add(blade);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.022, 8, 16), grip); ring.position.set(s * 0.07, 0, -0.12); ring.rotation.x = Math.PI / 2; g.add(ring);
    const arm = new THREE.Mesh(bx(0.025, 0.02, 0.1), grip); arm.position.set(s * 0.04, 0, -0.04); arm.rotation.y = -s * 0.5; g.add(arm);
  }
  const pin = new THREE.Mesh(cyl(0.022, 0.022, 0.04, 10), steel); g.add(pin);
  g.scale.setScalar(1.3);
  return g;
}
