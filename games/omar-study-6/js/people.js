// People: who wears what, the skeleton, and how a body moves (walking, running, aiming, swinging, cowering, falling).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildBody, BONES, B, UPPER, FORE, THIGH, SHIN, ANKLE, SHX, SHY, mixHex } from './body.js';
import { OUTFITS, ROLE, PS } from '../shared/rules.js';

const PI = Math.PI, TAU = PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const dark = (h, k) => mixHex(h, 0x000000, k);

// ---------------------------------------------------------------- looks
const SKIN = [0xf1c9a5, 0xe0ac86, 0xc68e62, 0x9c6a42, 0x70482c, 0x4f3220];
const HAIR = [0x17120e, 0x2c1d13, 0x5a3a1c, 0xd2ad66, 0x8a8d93, 0x7a3320];
const face = (n, fem) => ({ jaw: (fem ? 0.9 : 0.97) + hash(n * 3.1) * 0.12, wide: 0.97 + hash(n * 5.3) * 0.07, eye: (fem ? 1.12 : 0.95) + hash(n * 7.7) * 0.15, brow: hash(n * 9.1) - 0.4 });
const sneaker = (c, o = {}) => ({ t: 'sneaker', c, ...o }), boot = (c = 0x18181b) => ({ t: 'boot', c, sole: 0x101012, toe: c }), dress = (c = 0x1a1210) => ({ t: 'dress', c });

// the eight outfits a player can pick (colours come from the shared list so every screen agrees)
const FITS = {
  street: (o) => ({ top: { t: 'tee', c: o.top, band: 0xf4f6fa }, bot: { t: 'jeans', c: o.legs }, shoes: sneaker(0xf4f4f0, { toe: 0xffffff, sock: 0xf4f4f0 }), hairStyle: 'short', stubble: 1, extra: { watch: 0xc8ccd4 } }),
  hoodie: (o) => ({ top: { t: 'hoodie', c: o.top, c2: 0x2a2d35 }, bot: { t: 'cargo', c: o.legs }, shoes: sneaker(0x202227, { toe: 0x2c2f36, lace: 0x8a8f99 }), hairStyle: 'short', hat: { t: 'hood', c: o.top }, extra: { cord: 0xd9d9d4 } }),
  suit: (o) => ({ top: { t: 'suit', c: o.top }, bot: { t: 'slim', c: o.legs }, shoes: dress(), hairStyle: 'slick', extra: { tie: o.tie, shirt: 0xf2f2ee, belt: 0x16100c, buckle: 0xd2b25a, watch: 0xd2b25a } }),
  beach: (o) => ({ top: { t: 'shirt', c: o.top, pat: 0xffe2b0 }, bot: { t: 'shorts', c: o.legs }, shoes: sneaker(0xf4f4f0, { toe: 0xffffff }), hairStyle: 'short', hat: { t: 'cap', c: o.hat, c2: 0xf2874b }, shades: 0x15161a, extra: { chain: 0xd2b25a } }),
  track: (o) => ({ top: { t: 'track', c: o.top, c2: 0xffffff }, bot: { t: 'jogger', c: o.legs }, shoes: sneaker(0xf4f4f0, { toe: 0xffffff, lace: 0xb81f24 }), hairStyle: 'fade', extra: { stripe: o.stripe } }),
  crew: (o) => ({ top: { t: 'long', c: o.top }, bot: { t: 'cargo', c: o.legs }, shoes: boot(), hairStyle: 'buzz', hat: { t: 'beanie', c: o.hat }, stubble: 1, extra: { vest: 0x1d2026, gloves: 0x16181d, belt: 0x101114, holster: 0x101114 } }),
  gold: (o) => ({ top: { t: 'bomber', c: o.top, c2: 0x16181d }, bot: { t: 'slim', c: o.legs }, shoes: sneaker(0x16181d, { toe: 0x16181d, sole: 0xe0a416, lace: 0xe0a416 }), hairStyle: 'slick', shades: 0x101114, extra: { chain: 0xf0c64a, watch: 0xf0c64a } }),
  mint: (o) => ({ top: { t: 'polo', c: o.top, c2: 0xf4f6fa }, bot: { t: 'slim', c: o.legs }, shoes: sneaker(0xf4f6fa, { toe: 0x3fd6a8, lace: 0x3fd6a8 }), hairStyle: 'fade', hat: { t: 'capback', c: o.hat, c2: 0xf4f6fa }, extra: { watch: 0xf4f6fa, belt: 0x3a3f4a } }),
};
/** The look for player outfit i. */
export function outfitLook(i) {
  const k = clamp(i | 0, 0, OUTFITS.length - 1), o = OUTFITS[k];
  return { key: 'o' + k, h: 1, skin: o.skin, hair: o.hair, face: face(k + 40, 0), fem: 0, bulk: k === 5 ? 0.35 : k === 2 ? -0.1 : 0.1, ...(FITS[o.id] || FITS.street)(o) };
}

// people on the street: [fem, bulk, skin, hair colour, hair style, top, top colour, bottom, bottom colour, shoes, more]
const CIVS = [
  [0, 0.1, 1, 1, 'short', 'tee', 0xd94f3a, 'jeans', 0x2f4a7a, sneaker(0xf4f4f0), { top: { band: 0xf4f6fa }, stubble: 1 }],
  [1, -0.3, 0, 3, 'long', 'tee', 0xf4f6fa, 'shorts', 0x3b5f9a, sneaker(0xf28ab2, { sock: 0xf4f4f0 }), { top: { yoke: 0xf28ab2 } }],
  [0, 0.5, 3, 0, 'fade', 'hoodie', 0x8a8f99, 'cargo', 0x4a4f3a, sneaker(0x23262e, { toe: 0x2c2f36 }), { hat: { t: 'cap', c: 0x23262e } }],
  [1, 0, 4, 0, 'afro', 'long', 0xf2c14b, 'jeans', 0x23262e, sneaker(0xf4f4f0), { extra: { chain: 0xd2b25a } }],
  [0, -0.2, 2, 2, 'slick', 'suit', 0x3a3f4a, 'slim', 0x3a3f4a, dress(), { extra: { tie: 0x2a6fdb, shirt: 0xf2f2ee, belt: 0x16100c } }],
  [1, -0.1, 1, 5, 'pony', 'bomber', 0x3aa56b, 'slim', 0x23262e, sneaker(0xf4f4f0), { top: { c2: 0x1d5f3c } }],
  [0, 0.8, 0, 4, 'bald', 'polo', 0x2a6fdb, 'shorts', 0x6b5a45, sneaker(0x8a8f99, { sock: 0xf4f4f0 }), { top: { c2: 0xf4f6fa }, shades: 0x15161a, stubble: 1 }],
  [1, 0.2, 3, 0, 'bun', 'dress', 0x8a4fc9, 'skirt', 0x8a4fc9, sneaker(0xf4f4f0), {}],
  [0, 0, 4, 0, 'buzz', 'track', 0x23262e, 'jogger', 0x23262e, sneaker(0xd94f3a, { toe: 0xd94f3a }), { top: { c2: 0xd94f3a }, extra: { stripe: 0xd94f3a } }],
  [1, -0.2, 2, 1, 'bob', 'shirt', 0x3ab8c9, 'skirt', 0xd8d2c2, sneaker(0xf4f4f0), { top: { pat: 0xf4f6fa }, shades: 0x3a2a1c }],
  [0, 0.3, 1, 2, 'curly', 'shirt', 0xf28ab2, 'shorts', 0xd8d2c2, sneaker(0xf4f4f0, { toe: 0xffffff }), { top: { pat: 0xfff0f4 }, extra: { pack: 0x2f4a7a } }],
  [1, 0, 5, 0, 'long', 'hoodie', 0xb86a2e, 'jeans', 0x2f4a7a, boot(0x5a3a1c), { hat: { t: 'beanie', c: 0x3a3f4a } }],
  [0, -0.4, 0, 3, 'short', 'long', 0x3aa56b, 'jeans', 0x4a4f5a, sneaker(0x23262e), { extra: { pack: 0xd94f3a } }],
  [1, 0.4, 1, 1, 'pony', 'polo', 0xf4f6fa, 'jeans', 0x2f4a7a, sneaker(0x3ab8c9), { top: { c2: 0x3ab8c9 }, hat: { t: 'cap', c: 0x3ab8c9 } }],
  [0, 0.2, 5, 0, 'fade', 'bomber', 0x8a4fc9, 'slim', 0x16181d, sneaker(0xf4f4f0, { toe: 0xffffff }), { top: { c2: 0x16181d }, extra: { chain: 0xc8ccd4 }, hat: { t: 'capback', c: 0x16181d } }],
  [0, 1, 2, 4, 'short', 'jacket', 0x6b5a45, 'jeans', 0x23262e, boot(0x3a2a1c), { stubble: 1 }],
];
/** The look for a computer-run person: role decides the uniform, n (0..15) decides who they are. */
export function lookFor(role, n) {
  n = ((n | 0) % 16 + 16) % 16;
  const fem = hash(n * 2.7 + role) > 0.68 ? 1 : 0, base = { key: 'r' + role + 'n' + n, fem, bulk: hash(n * 4.1) * 0.9 - 0.2, skin: SKIN[(n * 5 + role) % 6], hair: HAIR[(n * 3 + role) % 5], face: face(n + role * 16, fem), h: (fem ? 0.93 : 0.97) + hash(n * 6.3) * 0.07 };
  const hs = fem ? ['pony', 'bun', 'bob', 'pony'][n % 4] : ['short', 'fade', 'buzz', 'bald', 'slick'][n % 5];
  if (role === ROLE.COP) return { ...base, hairStyle: hs, stubble: !fem && n % 3 === 0, shades: n % 4 === 1 ? 0x15161a : null, top: { t: 'uniform', c: 0x1f2f55, c2: 0x182544 }, bot: { t: 'jeans', c: 0x161d33 }, shoes: boot(), hat: { t: 'police', c: 0x161d33, band: 0x0d1122, badge: 0xe0b23a }, extra: { belt: 0x0e0f12, buckle: 0xc9a227, badge: 0xe0b23a, radio: 0x15161a, holster: 0x0e0f12, patch: 0xe0b23a, stripe: 0x2c3f73 } };
  if (role === ROLE.SWAT) return { ...base, fem: 0, bulk: 0.6, h: 1.02, hairStyle: 'buzz', mask: 0x1b1c20, top: { t: 'long', c: 0x17191e }, bot: { t: 'cargo', c: 0x17191e }, shoes: boot(), hat: { t: 'helmet', c: 0x16181d }, extra: { vest: 0x22252c, label: 0xd8dbe0, gloves: 0x101114, pads: 0x101114, belt: 0x0e0f12, holster: 0x0e0f12 } };
  if (role === ROLE.GUARD) return { ...base, hairStyle: hs, stubble: !fem && n % 2 === 0, top: { t: 'uniform', c: 0x8b9099, c2: 0x6f747d }, bot: { t: 'jeans', c: 0x23262e }, shoes: boot(), hat: { t: 'police', c: 0x23262e, band: 0x15161a, badge: 0xd8dbe0 }, extra: { belt: 0x0e0f12, buckle: 0xb9bdc4, badge: 0xd8dbe0, radio: 0x15161a, patch: 0x23262e } };
  if (role === ROLE.CLERK) return { ...base, hairStyle: fem ? ['pony', 'bob', 'long', 'bun'][n % 4] : ['short', 'curly', 'fade', 'slick'][n % 4], top: { t: 'polo', c: 0x2f8f5b, c2: 0xf4f6fa }, bot: { t: 'jeans', c: 0x3a3f4a }, shoes: sneaker(0x23262e), extra: { apron: 0x1d5f3c, badge: 0xf4f6fa } };
  const c = CIVS[n], m = c[10];
  return { key: 'c' + n, h: (c[0] ? 0.93 : 0.97) + hash(n * 6.3) * 0.07, fem: c[0], bulk: c[1], skin: SKIN[c[2]], hair: HAIR[c[3]], hairStyle: c[4], face: face(n, c[0]), top: { t: c[5], c: c[6], ...(m.top || {}) }, bot: { t: c[7], c: c[8] }, shoes: c[9], hat: m.hat, shades: m.shades, stubble: m.stubble, extra: m.extra || {} };
}

// ---------------------------------------------------------------- the rig
const REST = BONES.map((b) => new THREE.Vector3(b[2], b[3], b[4]));
const INV = REST.map((p) => new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z)), IDENT = new THREE.Matrix4();
const geos = new Map();
let MAT = null, GMAT = null;
function personMat() {
  if (MAT) return MAT;
  MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
  // a soft light on the edges, so a figure stands out from the street behind it
  MAT.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  float rimK = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 2.6);\n  reflectedLight.indirectDiffuse *= 1.0 + rimK * 1.1;'); };
  MAT.customProgramCacheKey = () => 'person-rim';
  return MAT;
}
const gunMat = () => (GMAT ||= new THREE.MeshLambertMaterial({ vertexColors: true }));
/** How many triangles one person is (for the test page). */
export const bodyStats = (A) => { const g = bodyGeo(A); return { tris: g.index.count / 3, verts: g.attributes.position.count }; };
function bodyGeo(A) { let g = geos.get(A.key); if (!g) { g = buildBody(A); geos.set(A.key, g); } return g; }

export function makePerson(A) {
  const g = new THREE.Group(), bones = BONES.map((b) => { const o = new THREE.Bone(); o.name = b[0]; return o; });
  BONES.forEach((b, i) => { if (b[1] < 0) bones[i].position.copy(REST[i]); else { bones[i].position.subVectors(REST[i], REST[b[1]]); bones[b[1]].add(bones[i]); } });
  const mesh = new THREE.SkinnedMesh(bodyGeo(A), personMat());
  mesh.add(bones[0]); mesh.bind(new THREE.Skeleton(bones, INV), IDENT);
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, -0.3), 2.0); mesh.boundingBox = new THREE.Box3(new THREE.Vector3(-2, -0.4, -2.3), new THREE.Vector3(2, 2.2, 2));
  mesh.castShadow = true; mesh.receiveShadow = true;
  const h = A.h || 1, slim = A.fem ? 0.93 : 1; g.add(mesh); g.scale.set(h * slim, h, h * (A.fem ? 0.97 : 1));      // women are built narrower across the shoulders
  const hand = new THREE.Group(); hand.position.set(0.03, -0.056, 0.012); hand.rotation.x = PI / 2; bones[B.handR].add(hand);
  const seed = Math.random();
  return { g, mesh, bones, hand, gun: null, gunId: -1, t: seed * 10, dead: 0, seed, muzzle: new THREE.Vector3(0, 1.4, 0.6), s: { ph: seed, sp: 0, mv: 0, run: 0, dx: 0, dz: 1, aim: 0, cow: 0, flee: 0, fight: 0, air: 0, land: 0, wasAir: false, ikR: 0, ikL: 0, kick: 0, lastFire: 0, hy: 0.948, sw: 0, grip: 0 } };
}
/** Frees what one person holds (the shared body shapes stay for the next person). */
export function dropPerson(m) { if (m && m.mesh) { m.mesh.skeleton.dispose(); m.g.removeFromParent(); } }

// ---------------------------------------------------------------- weapons
const paint = (geo, hex) => { const g = geo.index ? geo.toNonIndexed() : geo, c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
const bx = (w, h, d, hex, x = 0, y = 0, z = 0, rx = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); g.translate(x, y, z); return paint(g, hex); };
const cyl = (r0, r1, len, hex, x, y, z, seg = 10) => { const g = new THREE.CylinderGeometry(r1, r0, len, seg); g.rotateX(PI / 2); g.translate(x, y, z + len / 2); return paint(g, hex); };      // along +z, starting at z
const lathe = (pts, hex, seg = 12) => { const g = new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, z)), seg); g.rotateX(PI / 2); return paint(g, hex); };
const STEEL = 0x2b2e35, BLACK = 0x17181c, WOOD = 0x8a5a2c, POLY = 0x23252b;
// Each weapon is built around the grip (the origin), pointing along +z. All original, generic shapes.
const GUNS = [null,
  () => [lathe([[0.0, -0.1], [0.024, -0.1], [0.026, -0.085], [0.016, -0.07], [0.0155, 0.1]], 0x1c1c20), lathe([[0.0155, 0.1], [0.018, 0.25], [0.031, 0.47], [0.034, 0.62], [0.031, 0.685], [0.018, 0.7], [0, 0.702]], 0xb07a40), lathe([[0.0315, 0.5], [0.0345, 0.52], [0.0348, 0.55], [0.0335, 0.57]], 0x7a1f1f)],
  () => [bx(0.03, 0.034, 0.19, STEEL, 0, 0.058, 0.085), bx(0.027, 0.022, 0.15, POLY, 0, 0.032, 0.07), bx(0.029, 0.105, 0.046, POLY, 0, -0.012, 0.0, 0.2), bx(0.031, 0.012, 0.05, BLACK, 0, -0.068, -0.012, 0.2), bx(0.008, 0.008, 0.05, POLY, 0, 0.004, 0.06), bx(0.008, 0.03, 0.008, POLY, 0, 0.016, 0.084), cyl(0.0075, 0.0075, 0.012, 0x0c0c0e, 0, 0.058, 0.18, 8), bx(0.006, 0.008, 0.012, BLACK, 0, 0.079, 0.17), bx(0.016, 0.008, 0.012, BLACK, 0, 0.079, 0.0)],
  () => [bx(0.042, 0.062, 0.25, POLY, 0, 0.06, 0.1), bx(0.03, 0.1, 0.044, POLY, 0, -0.008, 0.0, 0.18), bx(0.027, 0.17, 0.036, BLACK, 0, -0.045, 0.105, 0.06), cyl(0.011, 0.011, 0.13, STEEL, 0, 0.062, 0.225, 8), cyl(0.016, 0.016, 0.07, BLACK, 0, 0.062, 0.29, 8), bx(0.03, 0.012, 0.2, BLACK, 0, 0.096, 0.1), bx(0.008, 0.018, 0.012, BLACK, 0, 0.108, 0.19), bx(0.012, 0.018, 0.012, BLACK, 0, 0.108, 0.02), bx(0.012, 0.012, 0.14, STEEL, 0.02, 0.062, -0.09), bx(0.012, 0.012, 0.14, STEEL, -0.02, 0.062, -0.09), bx(0.056, 0.07, 0.016, BLACK, 0, 0.05, -0.165), bx(0.009, 0.009, 0.06, POLY, 0, 0.012, 0.055)],
  () => [bx(0.044, 0.062, 0.25, STEEL, 0, 0.052, 0.06), cyl(0.0125, 0.0125, 0.54, BLACK, 0, 0.068, 0.18, 10), cyl(0.0135, 0.0135, 0.4, STEEL, 0, 0.038, 0.18, 10), cyl(0.024, 0.024, 0.17, WOOD, 0, 0.04, 0.3, 10), bx(0.034, 0.095, 0.05, WOOD, 0, -0.014, -0.012, 0.42), bx(0.036, 0.062, 0.1, WOOD, 0, 0.022, -0.1, -0.12), bx(0.038, 0.1, 0.15, WOOD, 0, 0.006, -0.2, -0.1), bx(0.04, 0.115, 0.014, BLACK, 0, 0.0, -0.28, -0.1), bx(0.009, 0.009, 0.06, STEEL, 0, 0.008, 0.045), bx(0.006, 0.012, 0.008, 0xd8dbe0, 0, 0.088, 0.71)],
  () => [bx(0.044, 0.07, 0.2, POLY, 0, 0.056, 0.05), bx(0.046, 0.05, 0.26, BLACK, 0, 0.06, 0.28), cyl(0.0105, 0.0105, 0.3, STEEL, 0, 0.062, 0.4, 8), cyl(0.0155, 0.014, 0.07, BLACK, 0, 0.062, 0.75, 8), bx(0.03, 0.105, 0.046, BLACK, 0, -0.012, -0.004, 0.24), bx(0.026, 0.2, 0.058, BLACK, 0, -0.07, 0.115, -0.2), bx(0.026, 0.012, 0.36, BLACK, 0, 0.097, 0.17), bx(0.01, 0.03, 0.012, BLACK, 0, 0.115, 0.02), bx(0.008, 0.036, 0.01, BLACK, 0, 0.118, 0.5), bx(0.03, 0.034, 0.16, STEEL, 0, 0.056, -0.12), bx(0.042, 0.11, 0.09, POLY, 0, 0.03, -0.225, -0.08), bx(0.044, 0.12, 0.012, BLACK, 0, 0.026, -0.275, -0.08), bx(0.009, 0.009, 0.06, POLY, 0, 0.008, 0.05)],
  () => [bx(0.044, 0.064, 0.26, 0x4a4f3a, 0, 0.05, 0.05), bx(0.046, 0.05, 0.3, 0x4a4f3a, 0, 0.044, 0.32), cyl(0.012, 0.0105, 0.6, STEEL, 0, 0.062, 0.38, 10), cyl(0.018, 0.018, 0.075, BLACK, 0, 0.062, 0.975, 10), bx(0.036, 0.1, 0.05, 0x4a4f3a, 0, -0.012, -0.01, 0.34), bx(0.04, 0.085, 0.21, 0x4a4f3a, 0, 0.022, -0.175, -0.06), bx(0.036, 0.03, 0.12, 0x3a3f2f, 0, 0.074, -0.17), bx(0.042, 0.115, 0.014, BLACK, 0, 0.012, -0.283, -0.06), bx(0.026, 0.07, 0.07, BLACK, 0, -0.012, 0.12), cyl(0.021, 0.021, 0.25, BLACK, 0, 0.125, 0.0, 12), cyl(0.027, 0.023, 0.06, BLACK, 0, 0.125, 0.25, 12), cyl(0.025, 0.021, 0.04, BLACK, 0, 0.125, -0.04, 12), cyl(0.022, 0.022, 0.004, 0x5aa9d6, 0, 0.125, 0.309, 12), bx(0.012, 0.03, 0.02, BLACK, 0, 0.094, 0.06), bx(0.012, 0.03, 0.02, BLACK, 0, 0.094, 0.19), bx(0.01, 0.01, 0.05, STEEL, -0.03, 0.06, 0.02), bx(0.008, 0.008, 0.22, BLACK, 0.012, 0.01, 0.5), bx(0.008, 0.008, 0.22, BLACK, -0.012, 0.01, 0.5), bx(0.009, 0.009, 0.06, STEEL, 0, 0.006, 0.05)],
];
export const GUN_LEN = [0, 0.7, 0.2, 0.36, 0.72, 0.82, 1.05];
const BORE = [0, 0, 0.058, 0.062, 0.068, 0.062, 0.062];              // how far above the grip the barrel sits
const FORE_GRIP = [0, 0, 0, 0.19, 0.34, 0.29, 0.33];                 // where the other hand holds on, along the barrel
const gunGeo = [];
/** Puts weapon w in a person's right hand (0 = empty hands). */
export function setGun(m, w) {
  if (m.gunId === w) return; m.gunId = w;
  if (m.gun) { m.hand.remove(m.gun); m.gun = null; }
  if (!GUNS[w]) return;
  gunGeo[w] ||= mergeGeometries(GUNS[w]());
  m.gun = new THREE.Mesh(gunGeo[w], gunMat()); m.gun.castShadow = true; m.hand.add(m.gun);
}
/** A loose weapon model (shop shelves, pickups, the test page). */
export function gunMesh(w) { if (!GUNS[w]) return null; gunGeo[w] ||= mergeGeometries(GUNS[w]()); return new THREE.Mesh(gunGeo[w], gunMat()); }

// ---------------------------------------------------------------- movement
const V3 = () => new THREE.Vector3(), Q4 = () => new THREE.Quaternion();
const _e = new THREE.Euler(), _m = new THREE.Matrix4();
const qe = (q, x, y, z, order = 'YXZ') => q.setFromEuler(_e.set(x, y, z, order));
const basis = (q, x, y, z) => q.setFromRotationMatrix(_m.makeBasis(x, y, z));
const T = Array.from({ length: 12 }, V3);
/**
 * Bends a two-part limb so its end reaches a target. Everything is in the figure's own space.
 * pole = which way the middle joint points; zs = +1 for a leg (knee leads), -1 for an arm (elbow trails).
 * Fills qa and qb with the facing of the upper and lower parts, and end with where the tip landed.
 */
function ik2(root, target, l1, l2, pole, zs, qa, qb, end) {
  const n = T[0].subVectors(target, root); let d = n.length();
  if (d < 1e-5) { n.set(0, -1, 0); d = 0.05; } else n.multiplyScalar(1 / d);
  d = clamp(d, Math.abs(l1 - l2) + 0.03, (l1 + l2) * 0.9985);
  const cosA = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), sinA = Math.sqrt(1 - cosA * cosA);
  const p = T[1].copy(pole).addScaledVector(n, -pole.dot(n)); if (p.lengthSq() < 1e-8) p.set(n.y, -n.x, 0.001); p.normalize();
  const u = T[2].copy(n).multiplyScalar(cosA).addScaledVector(p, sinA), mid = T[3].copy(root).addScaledVector(u, l1);
  end.copy(root).addScaledVector(n, d);
  const v = T[4].subVectors(end, mid).normalize();
  const y1 = T[5].copy(u).negate(), z1 = T[6].copy(p).multiplyScalar(cosA).addScaledVector(n, -sinA).multiplyScalar(zs), x1 = T[7].crossVectors(y1, z1).normalize();
  basis(qa, x1, y1, T[8].crossVectors(x1, y1));
  const y2 = T[5].copy(v).negate();
  basis(qb, x1, y2, T[8].crossVectors(x1, y2));
}
// ankle position for a foot whose flat spot is at `a` and which is tipped by th (toe down is positive): it rolls over the heel or the ball
const ankZ = (a, th) => (th < 0 ? a - 0.065 + 0.065 * Math.cos(th) + ANKLE * Math.sin(th) : a + 0.105 - 0.105 * Math.cos(th) + ANKLE * Math.sin(th));
const ankY = (th) => (th < 0 ? -0.065 * Math.sin(th) + ANKLE * Math.cos(th) : 0.105 * Math.sin(th) + ANKLE * Math.cos(th));
const softmin = (a, b, k = 45) => -Math.log(Math.exp(-k * a) + Math.exp(-k * b)) / k;

const NONE = {};
const Ph = V3(), Pc = V3(), Qh = Q4(), Qs = Q4(), Qc = Q4(), qSp = Q4(), qCh = Q4(), qNk = Q4(), qHd = Q4(), qa = Q4(), qb = Q4(), qt = Q4(), qf = Q4(), qInv = Q4(), Qg = Q4(), Qg2 = Q4(), Qhand = Q4();
const foot = [{ p: V3(), th: 0, yaw: 0 }, { p: V3(), th: 0, yaw: 0 }], hipJ = V3(), pole = V3(), end = V3(), sh = V3(), tgt = V3(), gp = V3(), gd = V3(), gp2 = V3(), gd2 = V3(), up = V3(), vx = V3(), vy = V3(), vz = V3(), tmp = V3();
const fkA = [Q4(), Q4()], fkF = [Q4(), Q4()], fkH = [Q4(), Q4()];
const RX_N90 = new THREE.Quaternion().setFromEuler(new THREE.Euler(-PI / 2, 0, 0)), CHEST0 = new THREE.Vector3(0, 1.24, 0), PALM = [new THREE.Vector3(-0.03, -0.056, 0.012), new THREE.Vector3(0.03, -0.056, 0.012)], Qci = Q4();
const lookQ = (q, dir, upHint) => { vz.copy(dir).normalize(); vx.crossVectors(upHint, vz); if (vx.lengthSq() < 1e-6) vx.set(1, 0, 0); vx.normalize(); vy.crossVectors(vz, vx); return basis(q, vx, vy, vz); };

/**
 * Poses a person for this frame.
 * st: a PS value. sp: how fast they move (m/s). pitch: where they aim (looking down is positive). swing: 0, or 0..1 through a punch or bat swing.
 * o (all optional): { air, vy, mx, mz (which way they move, in their own space: +x is their left, +z ahead), fire (true on a frame a shot goes off) }
 */
export function pose(m, st, dt, sp, pitch = 0, swing = 0, o = NONE) {
  const s = m.s, b = m.bones, w = m.gunId > 0 ? m.gunId : 0; dt = Math.min(dt, 0.1);
  const k = (r) => 1 - Math.exp(-r * dt), isDead = st === PS.DEAD;
  m.dead = isDead ? Math.min(1, m.dead + dt / 0.85) : Math.max(0, m.dead - dt * 3.5);
  m.t += dt;
  const D = m.dead, Dl = sstep(0, 1, D), live = 1 - sstep(0, 0.5, D);
  s.sp += ((isDead ? 0 : sp) - s.sp) * k(11);
  const v = s.sp, mvT = v > 0.25 ? 1 : 0; s.mv += (mvT - s.mv) * k(9);
  s.run += (sstep(1.9, 2.7, v) - s.run) * k(9);
  const mlen = Math.hypot(o.mx || 0, o.mz ?? 1) || 1, tdx = (o.mx || 0) / mlen, tdz = (o.mz ?? 1) / mlen;
  s.dx += (tdx - s.dx) * k(10); s.dz += (tdz - s.dz) * k(10);
  const dl = Math.hypot(s.dx, s.dz) || 1, dx = s.dx / dl, dz = s.dz / dl;
  const aimT = !isDead && (st === PS.AIM) ? 1 : 0; s.aim += (aimT - s.aim) * k(13);
  s.cow += ((st === PS.COWER ? 1 : 0) - s.cow) * k(7); s.flee += ((st === PS.FLEE ? 1 : 0) - s.flee) * k(7); s.fight += ((st === PS.FIGHT ? 1 : 0) - s.fight) * k(8);
  const air = o.air && !isDead ? 1 : 0; if (s.wasAir && !air) s.land = 1; s.wasAir = !!air;
  s.air += (air - s.air) * k(air ? 14 : 18); s.land = Math.max(0, s.land - dt * 4.2);
  if (o.fire) s.kick = 1; s.kick = Math.max(0, s.kick - dt * 9);
  const run = s.run, mv = s.mv, aim = sstep(0, 1, s.aim), cow = sstep(0, 1, s.cow), flee = s.flee, fight = sstep(0, 1, s.fight);

  // ---- the stride
  const fw = 0.55 + 0.3 * v, tc = clamp(0.95 / Math.max(v, 0.1), 0.125, 0.3), fr = clamp(0.92 + 0.145 * v, 1.2, 2.05), f = lerp(fw, fr, run);
  const duty = lerp(0.62, clamp(tc * fr, 0.24, 0.42), run), S = (v * duty) / f, a0 = S * lerp(0.37, 0.34, run), back = dz < -0.3 ? 1 : 0;
  s.ph = (s.ph + f * dt * (v > 0.12 ? 1 : 0)) % 1;
  const thH = lerp(0.3, 0.12, run) * mv, thT = lerp(0.85, 1.05, run) * mv, lift = lerp(0.07, clamp(0.1 + v * 0.045, 0.16, 0.44), run) * mv, wd = lerp(lerp(0.1, 0.075, mv), 0.055, run);
  let c0 = 1e9, c1 = 1e9;
  for (let i = 0; i < 2; i++) {
    const F = foot[i], side = i ? -1 : 1, phi = (s.ph + (i ? 0.5 : 0)) % 1; let a, y, z, th;
    if (phi < duty) { const u = phi / duty; a = a0 - S * u; th = (u < 0.18 ? -thH * (1 - u / 0.18) : u > 0.52 ? thT * sstep(0.52, 1, u) : 0) * dz; z = ankZ(a * dz, th); y = ankY(th); F.p.set(side * wd + dx * a, y, z); }
    else {
      const q = (phi - duty) / (1 - duty), e = q * q * (3 - 2 * q), tOff = thT * dz, tOn = -thH * dz, z0 = ankZ((a0 - S) * dz, tOff), z1 = ankZ(a0 * dz, tOn), bump = Math.sin(PI * q ** lerp(1, 0.72, run)) ** lerp(1, 1.25, run);
      th = lerp(tOff, tOn, sstep(0.12, 0.92, q)) + run * 0.35 * Math.sin(PI * q) * Math.max(0, dz);
      F.p.set(side * wd + dx * lerp(a0 - S, a0, e), lerp(ankY(tOff), ankY(tOn), q) + lift * bump, lerp(z0, z1, lerp(e, q, 0.25)) + (back ? 0 : S * 0.05 * Math.sin(PI * q)));
    }
    F.th = th; F.yaw = side * lerp(0.11, 0.05, mv);
    if (mv < 1) { F.p.z += (1 - mv) * (i ? -0.025 : 0.035); }
  }
  // ---- the hips: as high as the legs allow, bouncing when running
  const sway = lerp(0.022, 0.012, run) * mv * Math.cos(TAU * (s.ph - duty / 2)) + (1 - mv) * 0.012 * Math.sin(m.t * 0.55 + m.seed * 9);
  const reach = lerp(0.8375, 0.832, mv);
  let hx = sway, hz = 0, base = lerp(lerp(0.958, 0.948, mv), 0.9 - 0.028 * Math.cos(2 * TAU * (s.ph - duty / 2)), run * mv);
  for (let i = 0; i < 2; i++) { const F = foot[i], hd = Math.hypot(F.p.x - (hx + (i ? -0.092 : 0.092)), F.p.z - hz), al = F.p.y + Math.sqrt(Math.max(0.01, reach * reach - hd * hd)) + 0.035; if (i) c1 = al; else c0 = al; }
  let hy = lerp(Math.min(base, c0, c1), Math.max(softmin(base, softmin(c0, c1, 90), 90), base - lerp(0.045, 0.085, run)), mv);
  hy -= s.land * 0.11 * Math.sin(PI * Math.min(1, (1 - s.land) * 1.6 + 0.25));
  // crouching, fighting stance, being in the air
  hy = lerp(hy, 0.6, cow); hz -= 0.17 * cow; hz += 0.02 * (1 - mv) - 0.035 * aim; hy -= fight * 0.035 + aim * 0.02 * (w ? 1 : 1.5);
  let lean = lerp(0.03, 0.17 + Math.max(0, v - 4.5) * 0.03, run) * mv * dz + flee * 0.08, hipYaw = -lerp(0.07, 0.11, run) * mv * Math.cos(TAU * s.ph) * dz, hipRoll = lerp(0.045, 0.03, run) * mv * Math.sin(TAU * (s.ph - duty / 2)) * -1;
  if (s.air > 0.01) {
    const A = s.air, up2 = clamp((o.vy || 0) / 5, -1, 1);
    foot[0].p.set(lerp(foot[0].p.x, 0.1, A), lerp(foot[0].p.y, 0.3 + up2 * 0.08, A), lerp(foot[0].p.z, 0.2, A)); foot[0].th = lerp(foot[0].th, 0.5, A);
    foot[1].p.set(lerp(foot[1].p.x, -0.1, A), lerp(foot[1].p.y, 0.2 - up2 * 0.06, A), lerp(foot[1].p.z, -0.2, A)); foot[1].th = lerp(foot[1].th, 0.75, A);
    hy = lerp(hy, 0.95, A); lean = lerp(lean, 0.1, A);
  }
  if (cow > 0.01) for (let i = 0; i < 2; i++) { const F = foot[i]; F.p.set(lerp(F.p.x, (i ? -1 : 1) * 0.13, cow), lerp(F.p.y, ankY(0.5), cow), lerp(F.p.z, ankZ(i ? -0.06 : 0.04, 0.5), cow)); F.th = lerp(F.th, 0.5, cow); }
  if (fight > 0.01 || aim > 0.01) { const g = Math.max(fight, aim) * (1 - mv); foot[0].p.z += 0.14 * g; foot[1].p.z -= 0.13 * g; foot[0].p.x += 0.02 * g; foot[1].p.x -= 0.03 * g; foot[1].yaw -= 0.35 * g; }

  // ---- the spine
  const br = Math.sin(m.t * 1.6 + m.seed * 6), tw = -hipYaw, upper = 1 - aim * 0.75;
  let spX = lean * 0.45 + br * 0.006 + cow * 0.28 + aim * 0.05, spY = tw * 0.7 * upper, chX = lean * 0.35 + br * 0.012 + cow * 0.22 + aim * 0.06, chY = tw * 1.5 * upper, chZ = -hipRoll * 0.8, hipX = lean * 0.4 + cow * 0.3 + aim * 0.03, hdX = -lean * 0.75 + cow * 0.3 + flee * 0.12 - aim * 0.1, hdY = -tw * 0.5 * upper + (1 - mv) * (1 - aim) * (1 - cow) * 0.16 * Math.sin(m.t * 0.37 + m.seed * 20), nkX = cow * 0.2;
  // aiming: turn side-on behind the weapon and follow it up and down
  const stance = w >= 3 ? 1 : w === 2 ? 0.35 : 0.5, pc = clamp(pitch, -1.2, 1.2);
  hipYaw += -0.16 * aim * stance; spY += -0.14 * aim * stance; chY += -0.22 * aim * stance; hdY += 0.5 * aim * stance; chX += pc * 0.3 * aim; spX += pc * 0.18 * aim; hdX += pc * 0.42 * aim;
  hipYaw += fight * -0.3; chY += fight * -0.15; hdY += fight * 0.42; chX += fight * 0.12;
  // a punch or a bat swing turns the whole trunk
  const sw = swing > 0 ? clamp(swing, 0, 1) : 0, swTwist = sw > 0 ? lerp(-0.45, 0.6, sstep(0.12, 0.6, sw)) * Math.sin(PI * Math.min(1, sw * 1.15)) ** 0.5 : 0;
  s.sw += (swTwist - s.sw) * k(30); chY += s.sw; spY += s.sw * 0.5; hipYaw += s.sw * 0.3;

  // ---- falling down: the legs give way, the body tips back and settles on the ground
  if (D > 0) {
    const fall = D * D * (3 - 2 * D), drop = sstep(0.05, 0.75, D) ** 1.6, bounce = Math.sin(PI * clamp((D - 0.75) / 0.25, 0, 1)) * 0.03, sd = m.seed > 0.5 ? 1 : -1;
    hy = lerp(hy, 0.118, drop) + bounce; hz = lerp(hz, -0.88, sstep(0.1, 0.9, D)); hx += sd * 0.05 * fall;
    hipX = lerp(hipX, -PI / 2, sstep(0.12, 0.85, D)); hipYaw = lerp(hipYaw, sd * 0.12, fall); hipRoll *= 1 - fall;
    const curl = Math.sin(PI * sstep(0, 0.8, D)) * 0.5;
    spX = lerp(spX, 0, fall) + curl * 0.5; chX = lerp(chX, 0, fall) + curl * 0.4; spY *= 1 - fall; chY *= 1 - fall; chZ *= 1 - fall; nkX = curl * 0.3; hdX = lerp(hdX, -0.12, fall) + curl * 0.3; hdY = lerp(hdY, sd * 0.75, sstep(0.6, 1, D));
    foot[0].p.set(lerp(foot[0].p.x, 0.17, fall), lerp(foot[0].p.y, 0.07, fall), lerp(foot[0].p.z, sd > 0 ? -0.16 : 0.0, fall)); foot[1].p.set(lerp(foot[1].p.x, -0.15, fall), lerp(foot[1].p.y, 0.07, fall), lerp(foot[1].p.z, sd > 0 ? 0.0 : -0.2, fall));
    foot[0].th = lerp(foot[0].th, -1.15, fall); foot[1].th = lerp(foot[1].th, -1.15, fall); foot[0].yaw = lerp(foot[0].yaw, 0.55, fall); foot[1].yaw = lerp(foot[1].yaw, -0.6, fall);
  }
  s.hy = hy;
  Ph.set(hx, hy, hz); qe(Qh, hipX, hipYaw, hipRoll);
  b[B.hips].position.copy(Ph); b[B.hips].quaternion.copy(Qh);
  qe(qSp, spX, spY, 0); qe(qCh, chX, chY, chZ); qe(qNk, nkX, hdY * 0.4, 0); qe(qHd, hdX, hdY * 0.6, 0);
  b[B.spine].quaternion.copy(qSp); b[B.chest].quaternion.copy(qCh); b[B.neck].quaternion.copy(qNk); b[B.head].quaternion.copy(qHd);
  Qs.multiplyQuaternions(Qh, qSp); Qc.multiplyQuaternions(Qs, qCh);
  Pc.set(0, 0.12, 0).applyQuaternion(Qh).add(Ph).add(tmp.set(0, 0.16, 0).applyQuaternion(Qs));

  // ---- the legs reach for the ground
  for (let i = 0; i < 2; i++) {
    const F = foot[i], side = i ? -1 : 1, th = i ? B.thighR : B.thighL;
    hipJ.set(side * 0.092, -0.035, 0).applyQuaternion(Qh).add(Ph);
    pole.set(side * (lerp(0.03, 0.1, mv) + cow * 0.22 + Dl * 0.5), 0, 1).applyQuaternion(Qh); if (D > 0) pole.y += Dl * 0.6;
    ik2(hipJ, F.p, THIGH, SHIN, pole, 1, qa, qb, end);
    b[th].quaternion.copy(qInv.copy(Qh).invert()).multiply(qa);
    b[th + 1].quaternion.copy(qInv.copy(qa).invert()).multiply(qb);
    qe(qf, F.th, F.yaw + hipYaw * 0.5, 0); b[th + 2].quaternion.copy(qInv.copy(qb).invert()).multiply(qf);
  }

  // ---- the arms, swinging freely
  const cph = Math.cos(TAU * (s.ph - 0.03)), Aa = lerp(0.36, 0.8, run) * mv * Math.abs(dz) * (1 + flee * 0.15), bias = lerp(0.02, 0.1, run) * mv, bend = lerp(0.22, 1.5, run * mv), abd = lerp(0.05, 0.14, run * mv);
  for (let i = 0; i < 2; i++) {
    const side = i ? -1 : 1, c = i ? -cph : cph, sx = bias + Aa * c + s.air * -0.5 + br * 0.008;
    let ax = sx, ay = -side * 0.38 * run * mv, az = side * (abd + s.air * 0.45), fx = -(bend + lerp(0.2, 0.3, run) * mv * (0.5 - 0.5 * c) + s.air * 0.6), hzr = 0, curl = lerp(0.42, 1.3, run * mv), turn = lerp(0.5, 0.12, run * mv) * (1 - cow) * (1 - Dl);
    if (cow > 0) { const sh2 = Math.sin(m.t * 23 + i) * 0.025; ax = lerp(ax, -2.05 + sh2, cow); az = lerp(az, side * 0.42, cow); ay = lerp(ay, -side * 0.75, cow); fx = lerp(fx, -2.35, cow); curl = lerp(curl, 0.8, cow); }
    if (flee > 0.01 && (m.seed > 0.5)) { ax = lerp(ax, -2.5 + c * 0.3, flee * 0.85); fx = lerp(fx, -1.9, flee * 0.85); az = lerp(az, side * 0.35, flee * 0.85); ay = lerp(ay, -side * 0.4, flee * 0.85); }
    const guard = Math.max(fight, w <= 1 ? aim * (w ? 0 : 1) : 0);
    if (guard > 0.01) { const jab = fight > 0.5 ? Math.max(0, Math.sin(m.t * 5.2 + i * PI + m.seed * 6)) ** 6 : 0; turn *= 1 - guard; ax = lerp(ax, (i ? -1.0 : -1.25) - jab * 0.55, guard); az = lerp(az, side * 0.16, guard); ay = lerp(ay, -side * 0.55, guard); fx = lerp(fx, -2.15 + jab * 1.7, guard); curl = lerp(curl, 1.5, guard); }
    if (D > 0) { const sd = m.seed > 0.5 ? 1 : -1, hi = (i ? -sd : sd) > 0, fl = Math.sin(PI * sstep(0, 0.7, D)); ax = lerp(ax, 0.05, Dl) - fl * 1.1; az = lerp(az, side * (hi ? 1.25 : 0.55), Dl) + side * fl * 0.5; ay *= 1 - Dl; fx = lerp(fx, 0, Dl) - fl * 0.5; hzr = side * (hi ? 1.0 : 0.25) * Dl; curl = lerp(curl, 0.5, Dl); }
    qe(fkA[i], ax, ay, az, 'YZX'); qe(fkF[i], fx, -side * turn * 0.25, hzr); qe(fkH[i], 0, -side * turn * 0.75, 0);
    m['curl' + i] = curl;
  }

  // ---- hands on a weapon, or throwing a punch
  const hasGun = w > 0 && D < 0.25, two = w >= 3 || (w === 2 && aim > 0.5);
  const fist = w === 0 && sw > 0 && D === 0;
  s.ikR += (((hasGun || fist) ? 1 : 0) - s.ikR) * k(hasGun || fist ? 16 : 9); s.ikL += (((hasGun && two && sw === 0) ? 1 : 0) - s.ikL) * k(12);
  const cq = Qci.copy(Qc).invert();
  if (s.ikR > 0.005) {
    const lowT = w >= 3 ? 1 : 0, gph = Math.sin(TAU * s.ph), runUp = run * mv;
    // where the weapon sits when it is just being carried (relative to the chest, so it moves with the body)
    if (w === 1) { gp.set(-0.255, -0.335 + runUp * 0.12, 0.05 + gph * 0.09 * mv + runUp * 0.08); gd.set(-0.1, -0.62 + runUp * 0.5, 0.78); up.set(0, 0.4, -1); }
    else if (w === 2) { gp.set(-0.245, -0.33 + runUp * 0.13, 0.06 + gph * 0.1 * mv + runUp * 0.1); gd.set(0.02, -0.84 + runUp * 0.55, 0.55); up.set(0, 0.5, 1); }
    else if (w === 3) { gp.set(-0.1, -0.1 + runUp * 0.06, 0.2); gd.set(0.52, -0.42 + runUp * 0.3, 0.74); up.set(-0.15, 1, 0.1); }
    else { gp.set(-0.095, -0.03 + runUp * 0.06, 0.15); gd.set(0.5, -0.5 + runUp * 0.42, 0.71); up.set(-0.2, 1, 0.1); }
    if (fist) { gp.set(-0.13, 0.13, 0.2); gd.set(0.25, 0.1, 1); up.set(0.5, 1, 0); }
    gd.normalize(); gp.add(CHEST0);
    gp.sub(CHEST0).applyQuaternion(Qc).add(Pc); gd.applyQuaternion(Qc); up.applyQuaternion(Qc);
    lookQ(Qg, gd, up);
    // where it sits when aimed: up at the shoulder, pointing where they look
    if (aim > 0.001 && w >= 2) {
      const sp2 = Math.sin(pc), cp2 = Math.cos(pc), rec = s.kick * (w === 2 ? 0.03 : 0.022), ly = w === 2 ? 0.03 : w === 3 ? -0.04 : -0.035, lz = (w === 2 ? 0.45 : w === 3 ? 0.27 : 0.25) - rec, lx = w === 2 ? -0.03 : -0.105;
      gp2.set(lx, 1.45 + (hy - 0.948) + ly * cp2 - lz * sp2, -0.02 + ly * sp2 + lz * cp2);
      gd2.set(0, -Math.sin(pc - s.kick * 0.07), Math.cos(pc - s.kick * 0.07)); lookQ(Qg2, gd2, tmp.set(w === 2 ? 0 : 0.06, 1, 0));
      gp.lerp(gp2, aim); Qg.slerp(Qg2, aim);
    }
    if (sw > 0 && w === 1) {          // the bat: wind up over the shoulder, sweep across, follow through
      const a1 = sstep(0, 0.24, sw), a2 = sstep(0.24, 0.52, sw), a3 = sstep(0.52, 0.8, sw), a4 = sstep(0.8, 1, sw);
      const key = (px, py, pz, dx2, dy2, dz2, t) => { gp2.set(px, py + (hy - 0.948), pz).applyAxisAngle(vy.set(0, 1, 0), s.sw * 0.6); gd2.set(dx2, dy2, dz2).normalize(); lookQ(Qg2, gd2, tmp.set(0, 1, 0.01)); gp.lerp(gp2, t); Qg.slerp(Qg2, t); };
      key(-0.22, 1.5, 0.06, -0.3, 0.8, -0.52, a1); key(-0.12, 1.36, 0.42, -0.75, 0.12, 0.65, a2); key(0.16, 1.28, 0.38, 0.9, -0.05, 0.42, a3);
      if (a4 > 0) { gp.lerp(gp2.set(-0.255, 0.905, 0.05).sub(CHEST0).applyQuaternion(Qc).add(Pc), a4); }
    }
    if (fist) {                        // a straight right
      const out = Math.sin(PI * clamp(sw / 0.75, 0, 1)) ** 0.8;
      gp2.set(-0.04, 1.44 + (hy - 0.948), 0.66).applyAxisAngle(vy.set(0, 1, 0), s.sw * 0.5); gp.lerp(gp2, out);
    }
    // the right hand takes the grip
    Qhand.copy(Qg).multiply(RX_N90);
    tgt.copy(PALM[1]).applyQuaternion(Qhand); tgt.subVectors(gp, tgt);
    sh.set(-SHX, SHY - 1.24, -0.01).applyQuaternion(Qc).add(Pc);
    pole.set(-0.55, -0.75, -0.35).applyQuaternion(Qc);
    ik2(sh, tgt, UPPER, FORE, pole, -1, qa, qb, end);
    const wR = s.ikR;
    fkA[1].slerp(qt.copy(cq).multiply(qa), wR); fkF[1].slerp(qt.copy(qInv.copy(qa).invert()).multiply(qb), wR); fkH[1].slerp(qt.copy(qInv.copy(qb).invert()).multiply(Qhand), wR);
    m.curl1 = lerp(m.curl1, w === 1 || fist ? 1.5 : 1.3, wR);
    // where the barrel ends (for the flash and the tracer)
    gp2.copy(tgt.copy(PALM[1]).applyQuaternion(Qhand)).add(end);
    m.muzzle.set(0, BORE[w] || 0, GUN_LEN[w] || 0).applyQuaternion(Qg).add(gp2);
    // the other hand supports it
    if (s.ikL > 0.005) {
      const fg = FORE_GRIP[w] || 0;
      if (w === 2) { tgt.set(0.036, -0.03, 0.012).applyQuaternion(Qg).add(gp2); lookQ(Qhand, tmp.set(-0.42, 0.12, 0.9).applyQuaternion(Qg), vy.set(0.25, 1, 0).applyQuaternion(Qg)); Qhand.multiply(RX_N90); }
      else { tgt.set(0.012, (BORE[w] || 0.06) - 0.05, fg).applyQuaternion(Qg).add(gp2); vz.set(-0.82, 0.12, 0.55).applyQuaternion(Qg).normalize(); vx.set(0, -1, 0).applyQuaternion(Qg); vy.copy(vz).negate(); tmp.crossVectors(vx, vy).normalize(); vx.crossVectors(vy, tmp).normalize(); basis(Qhand, vx, vy, tmp); }
      tgt.sub(tmp.copy(PALM[0]).applyQuaternion(Qhand));
      sh.set(SHX, SHY - 1.24, -0.01).applyQuaternion(Qc).add(Pc);
      pole.set(0.5, -0.85, -0.1).applyQuaternion(Qc);
      ik2(sh, tgt, UPPER, FORE, pole, -1, qa, qb, end);
      const wL = s.ikL;
      fkA[0].slerp(qt.copy(cq).multiply(qa), wL); fkF[0].slerp(qt.copy(qInv.copy(qa).invert()).multiply(qb), wL); fkH[0].slerp(qt.copy(qInv.copy(qb).invert()).multiply(Qhand), wL);
      m.curl0 = lerp(m.curl0, 1.15, wL);
    }
  }
  b[B.armL].quaternion.copy(fkA[0]); b[B.foreL].quaternion.copy(fkF[0]); b[B.handL].quaternion.copy(fkH[0]);
  b[B.armR].quaternion.copy(fkA[1]); b[B.foreR].quaternion.copy(fkF[1]); b[B.handR].quaternion.copy(fkH[1]);
  qe(b[B.fingL].quaternion, 0, 0, -m.curl0, 'XYZ'); qe(b[B.fingR].quaternion, 0, 0, m.curl1, 'XYZ');
}
/** Where a person's gun barrel ends, in the world. */
export function muzzleWorld(m, out) { return out.copy(m.muzzle).multiply(m.g.scale).applyAxisAngle(vy.set(0, 1, 0), m.g.rotation.y).add(m.g.position); }
