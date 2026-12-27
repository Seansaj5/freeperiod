// The water of the Keys: colour over the sandbars, lights lying on it at night, and everything that floats, swims or flies.
import * as THREE from 'three';
import { coastAt } from '../land.js';
import { K, PLAIN, TINT, HOT, GLOW, SOFT, WIN, FOAM, TGLOW, blink } from './keys-build.js';
import { C } from './keys-town.js';
import { pelican } from './keys-wild.js';

const SKIN = [0xf0c49a, 0xc58a5c, 0x8a5636], RED = 0xe0342c;

// ---------------------------------------------------------------- water

const X0 = -4500, Z0 = -7400, CELL = 25, NX = 446, NZ = 430; // the grid land.js surveys the coast on
/** A sheet just above the sea: pale over the sand near every shore, turquoise over the banks, dark over reefs and channels. */
export class Shallows {
  constructor(ctx) {
    const D = new Uint8Array(NX * NZ), sky = ctx.w.skyMat.uniforms, fog = ctx.w.scene.fog;
    for (let j = 0, k = 0; j < NZ; j++) for (let i = 0; i < NX; i++) D[k++] = Math.max(0, Math.min(255, coastAt(X0 + i * CELL, Z0 + j * CELL) + 215));
    const tex = ctx.tex(new THREE.DataTexture(D, NX, NZ, THREE.RedFormat)); tex.colorSpace = THREE.NoColorSpace; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.unpackAlignment = 1; tex.needsUpdate = true;
    this.mat = ctx.mat(new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8,
      uniforms: { uCoast: { value: tex }, uT: sky.uT, uNight: sky.uNight, uMid: sky.uMid, uGlow: sky.uGlow, uSun: sky.uSun, uSunDir: sky.uSunDir, uSunCol: sky.uSunCol, uFog: { value: fog.color }, uFar: { value: fog.far } },
      vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform sampler2D uCoast; uniform float uT, uNight, uSun, uFar; uniform vec3 uMid, uGlow, uSunDir, uSunCol, uFog; varying vec3 vW;
        float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
        void main() {
          vec2 p = vW.xz; float e = -p.x, north = p.y;
          // the Keys and the bay; the open coast off the city keeps the plain sea
          float here = max(1. - smoothstep(-1750., -1450., north), smoothstep(960., 1120., e) * (1. - smoothstep(2820., 2960., e)) * (1. - smoothstep(1500., 2000., north)) * .75);
          float dist = distance(cameraPosition.xz, p); here *= 1. - smoothstep(uFar * .75, uFar * 1.05, dist);
          if (here < .01) discard;
          float c = texture2D(uCoast, vec2((p.x + 4500.) / 25. + .5, (p.y + 7400.) / 25. + .5) / vec2(446., 430.)).r * 255. - 215.; // metres inland, below 0 at sea
          float big = n(p * .0062 + 3.) * .65 + n(p * .017) * .35, mid = n(p * .041 + 9.), fine = n(p * .13);
          float sea = -c + (big - .5) * 34., bank = smoothstep(.34, .54, big + mid * .1), reef = smoothstep(.56, .66, n(p * .022 + 40.) * .72 + fine * .28) * smoothstep(24., 60., sea);
          vec3 col = mix(vec3(.62, .84, .72), vec3(.16, .70, .66), smoothstep(-6., 26., sea)); // sand showing through, then aqua
          col = mix(col, vec3(.012, .40, .50), smoothstep(20., 78., sea)); col = mix(col, vec3(.006, .22, .38), smoothstep(80., 175., sea) * (1. - bank));
          col = mix(col, vec3(.10, .60, .60), bank * smoothstep(50., 120., sea) * .85); col = mix(col, vec3(.012, .15, .19), reef * .72);
          float a = p.x * .045 + uT * .8, b = p.y * .052 - uT * .7, d = (p.x + p.y) * .13 + uT * 1.3, g = (p.x * .6 - p.y) * .31 - uT * 1.9, q = (p.y * .8 + p.x * .3) * .7 + uT * 2.6;
          vec3 N = normalize(vec3(-(cos(a) * .5 + cos(d) * .3 + cos(g) * .11 + cos(q) * .08) * .11, 1., -(cos(b) * .5 + cos(d) * .3 - cos(g) * .18 + cos(q) * .1) * .11)), V = normalize(cameraPosition - vW), R = reflect(-V, N);
          float net = 1. - abs(n(p * .55 + vec2(uT * .35, 0.)) - n(p * .6 - vec2(0., uT * .3) + 7.)) * 3.; // light dancing on the bottom
          col *= .88 + .24 * smoothstep(.55, 1., net) * (1. - smoothstep(30., 130., dist)) * (1. - smoothstep(20., 110., sea));
          col *= mix(vec3(.22, .24, .34), vec3(1.), uSun) * mix(1., .30, uNight);
          float fr = pow(1. - max(dot(N, V), 0.), 4.); col = mix(col, mix(uMid, uGlow, .35), .05 + fr * mix(.60, .46, uSun));
          float s = max(dot(R, uSunDir), 0.), m = max(dot(R, -uSunDir), 0.); col += uSunCol * uSun * (pow(s, 350.) * .3 + pow(s, 80.) * .05) + vec3(.5, .6, .85) * uNight * (pow(m, 300.) * .5 + pow(m, 40.) * .05);
          float surf = smoothstep(.62, .8, n(p * .35 + vec2(uT * .25)) + .32 * sin(sea * .55 + uT * .8)) * (1. - smoothstep(2., 13., sea)) * step(-9., sea); col = mix(col, vec3(.92, .97, .95) * mix(.22, 1., uSun), surf * .7);
          col = mix(col, uFog, smoothstep(90., uFar * 1.35, dist) * .85);
          gl_FragColor = vec4(col, here * smoothstep(7., -1., c));
          #include <colorspace_fragment>
        }`,
    }));
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2100, 2100).rotateX(-Math.PI / 2), this.mat); this.mesh.renderOrder = -1; this.mesh.frustumCulled = false; ctx.group.add(this.mesh);
    this.fog = fog;
  }
  tick(cam) {
    const { x, z } = cam.position; this.mesh.position.set(x, 0.05, z); this.mat.uniforms.uFar.value = this.fog.far;
    this.mesh.visible = z < -650 || (x < -150 && x > -3900 && z < 2300);
  }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); }
}

/** The long wavering streak a lamp draws on the water, always pointing at the camera. Only after dark. */
export function streakMaterial(ctx) {
  const sky = ctx.w.skyMat.uniforms;
  return ctx.mat(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -20,
    uniforms: { uT: sky.uT, uNight: sky.uNight, uSun: sky.uSun, uFar: { value: ctx.w.scene.fog.far }, uK: { value: ctx.graphics.bloom ? 0.85 : 0.36 } }, // the simple renderer clips where many lamps overlap
    vertexShader: `uniform float uT; varying vec2 vU; varying vec3 vC; varying float vD, vS; attribute vec3 iV;
      void main() { // the copy sits at the foot of its lamp; its height is the lamp's, its width the streak's
        vec3 foot = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz; float high = length(instanceMatrix[1].xyz), wide = length(instanceMatrix[0].xyz);
        vec2 to = cameraPosition.xz - foot.xz; float D = length(to); to /= D; float up = max(cameraPosition.y - foot.y, .5), mirror = D * high / (high + up);
        float a = mirror * .25, b = min(D * .97, mirror * 1.9 + 3.), t = mix(a, b, uv.y); vec2 side = vec2(-to.y, to.x) * wide * (.6 + t / D * .7 + D * .0022) * (uv.x - .5) * 2.;
        vec3 w = vec3(foot.x + to.x * t + side.x, foot.y + .09, foot.z + to.y * t + side.y);
        vU = uv; vC = instanceColor; vD = D; vS = iV.x * 60. + t * .55; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
      }`,
    fragmentShader: `uniform float uT, uNight, uSun, uFar, uK; varying vec2 vU; varying vec3 vC; varying float vD, vS;
      void main() {
        float on = clamp(1. - uSun + uNight, 0., 1.); if (on < .02) discard;
        float w = .28 * sin(vS * 1.7 + uT * 2.1) + .2 * sin(vS * 3.9 - uT * 3.3), x = abs((vU.x - .5) * 2. + w), bars = .45 + .55 * smoothstep(-.3, .7, sin(vS * 2.6 + uT * 2.7) + .5 * sin(vS * 6.1 - uT * 4.));
        float k = (1. - smoothstep(.05, .72, x)) * smoothstep(0., .22, vU.y) * (1. - smoothstep(.55, 1., vU.y)) * bars * (1. - smoothstep(uFar * .6, uFar, vD));
        gl_FragColor = vec4(vC * k * on * uK, 1.);
        #include <colorspace_fragment>
      }`,
  }));
}
export const streak = () => new THREE.PlaneGeometry(1, 1, 1, 8).rotateX(-Math.PI / 2);

// ---------------------------------------------------------------- boats: bow at +z, waterline at y = 0

/** Foam behind a moving hull: length l, half width w at the stern end. Drawn only while the boat is under way. */
const wake = (b, z, l, w, v = 0.35) => { b.quad([-w * 0.25, 0.1, z], [w * 0.25, 0.1, z], [w * 0.5, 0.08, z - l], [-w * 0.5, 0.08, z - l], 0xf4fbff, FOAM, [0, v, 1, v + 0.35]); for (const s of [-1, 1]) b.quad([s * w * 0.2, 0.12, z + l * 0.24], [s * w * 0.42, 0.12, z + l * 0.2], [s * w * 1.5, 0.08, z - l * 0.75], [s * w * 1.05, 0.08, z - l * 0.75], 0xf4fbff, FOAM, [0, v - 0.05, 1, v + 0.33]); };
const engine = (b, x, y, z, hex = C.ink) => { b.taper(x, y, z, 0.42, 0.75, 0.6, 0.34, 0.45, hex); b.box(x, y - 0.9, z - 0.05, 0.16, 0.9, 0.24, hex); };

export const skiff = () => (b) => { // an open fishing boat with a sunshade
  b.hull(7.4, 2.5, 0.85, C.white, 0xffffff, C.cream, { fx: PLAIN }); for (const s of [-1, 1]) b.box(s * 1.18, 0.6, -0.8, 0.07, 0.24, 5, 0xffffff, TINT);
  b.box(0, 0.8, -0.5, 1, 1.05, 0.8, C.white); b.quad([-0.45, 1.85, -0.2], [0.45, 1.85, -0.2], [0.42, 2.3, -0.45], [-0.42, 2.3, -0.45], 0x23465c); b.box(0, 0.8, -1.7, 1, 0.55, 0.6, 0xffffff, TINT); b.box(0, 2.75, -0.7, 1.9, 0.09, 2.4, 0xffffff, TINT); for (const x of [-0.7, 0.7]) for (const z of [-1.6, 0.1]) b.rod([x, 0.8, z], [x, 2.75, z], 0.035, C.steel);
  engine(b, -0.4, 0.75, -3.95); engine(b, 0.4, 0.75, -3.95); if (b.fine) { for (const x of [-0.7, 0, 0.7]) b.rod([x, 2.75, -1.8], [x * 1.6, 4.6, -3.2], 0.018, C.dark, PLAIN, 3); b.person(0, 0.8, -1.2, 0, C.coral, C.navy, SKIN[1], 0, C.white); b.person(0.5, 0.85, 1.7, 1.2, C.white, C.sand, SKIN[0]); }
  b.box(0, 2.95, -0.7, 0.14, 0.2, 0.14, 0xfff6dd, HOT); b.box(0, 0.95, 3.4, 0.16, 0.12, 0.12, 0x5dff8a, HOT); wake(b, -3.6, 15, 2.2);
};
export const cruiser = () => (b) => { // a sport-fishing yacht with outriggers and a tower
  b.hull(15, 4.6, 1.7, C.white, C.navy, 0xd8b48a, { sheer: 0.6 }); b.taper(0, 1.7, 0.6, 3.7, 1.7, 7, 3.2, 5.2, C.white); b.panel(0, 2.1, 3.72, 2.6, 0.7, 0, 0x16303f, PLAIN); for (const s of [-1, 1]) b.quad([s * 1.78, 2.1, 3.2 * s], [s * 1.78, 2.1, -2.3 * s], [s * 1.62, 2.95, -2 * s], [s * 1.62, 2.95, 2.4 * s], 0x16303f); b.box(0, 3.4, -0.2, 3.3, 0.14, 5, C.white); b.box(0, 3.5, 0.4, 2.4, 0.9, 1.2, C.white); b.box(0, 5.3, -0.4, 2.5, 0.12, 2.8, C.navy);
  for (const s of [-1, 1]) { for (const z of [-1.4, 0.8]) b.rod([s * 1.1, 3.5, z], [s * 0.9, 5.3, z], 0.05, C.steel); b.rod([s * 1.7, 3, 0.6], [s * 4.8, 9, -2.6], 0.035, C.steel, PLAIN, 3); b.rod([s * 0.6, 5.4, -0.4], [0, 8.4, -0.6], 0.04, C.steel, PLAIN, 3); } b.box(0, 7.4, -0.55, 1, 0.08, 0.9, C.white); b.box(0, 8.4, -0.6, 0.2, 0.2, 0.2, 0xfff6dd, HOT); for (let i = 0; i < 4; i++) b.box(-1.2 + i * 0.8, 1.5, -5 + i * 0.3, 0.5, 0.7, 0.5, C.white);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.box(s * 1.72, 2.4, 1.8 - i * 1.6, 0.05, 0.3, 0.8, C.bulb, SOFT); if (b.fine) { b.person(0, 3.5, -0.6, 0, C.aqua, C.navy, SKIN[1], 0, C.white); b.person(0.9, 1.7, -4.4, 2.6, C.pink, C.white, SKIN[0]); b.box(0, 0.5, -7.55, 3.6, 0.1, 0.1, 0x46d8ff, HOT); } wake(b, -7, 26, 4);
};
export const sloop = () => (b) => { // a yacht under sail; the big front sail takes the colour of the copy
  b.hull(9.5, 2.9, 0.95, C.white, C.navy, 0xd8b48a, { bow: 1.8 }); b.taper(0, 0.95, 0.2, 1.9, 0.6, 3.8, 1.5, 3, C.white); b.box(0, 1.15, 0.2, 1.92, 0.2, 2.8, 0x1d3a4c); b.rod([0, 0.9, 0.9], [0, 13.4, 0.7], 0.075, 0xe6e9ec, PLAIN, 5, 0.05); b.rod([0, 2, 0.8], [0, 1.9, -3.9], 0.06, 0xe6e9ec);
  b.sail([0.1, 2.1, 0.6], [0.3, 2.05, -3.8], [0, 13, 0.6], 0.55, 0xfdf8ee, PLAIN, 0x2fa8a8); b.sail([0.1, 1.5, 4.6], [0.5, 1.6, 0.9], [0, 12.2, 0.9], 1.1, 0xffffff, TINT); b.rod([0, 0.9, 4.7], [0, 12.6, 0.8], 0.02, C.steel, PLAIN, 3); b.box(0, 13.4, 0.7, 0.16, 0.16, 0.16, 0xfff6dd, HOT);
  if (b.fine) { b.person(0.7, 0.8, -3, -1.2, C.white, C.navy, SKIN[0], 2); b.person(-0.7, 0.8, -2.4, 1.2, C.coral, C.navy, SKIN[1], 2, C.sand); } wake(b, -4.4, 9, 1.2, 0.5);
};
export const schooner = () => (b) => { // two masts, tan sails, a line of lamps
  b.hull(26, 6, 2.2, 0x1f4a44, 0xe8dcc0, 0xc99a68, { bow: 1.7, sheer: 0.9 }); b.rod([0, 2.8, 12.4], [0, 4.6, 19], 0.2, C.wood, PLAIN, 5, 0.09); b.box(0, 2.2, -3, 2.6, 0.9, 5, C.wood); b.box(0, 2.2, 4.4, 2.2, 0.7, 2.4, C.wood);
  for (const [z, h] of [[5, 20], [-3.6, 22]]) { b.rod([0, 2, z], [0, h, z - 0.7], 0.2, C.wood, PLAIN, 6, 0.1); b.rod([0, 3.6, z], [0, 3.6, z - 7.6], 0.12, C.wood); b.rod([0, h - 5.6, z - 0.4], [0, h - 1.8, z - 6], 0.09, C.wood); b.sail([0.1, 3.9, z - 0.3], [0.5, 3.8, z - 7.4], [0.1, h - 2.2, z - 5.6], 1, 0xffffff, TINT); b.quad([0.15, 3.9, z - 0.3], [0.5, h - 2.4, z - 5.4], [0.3, h - 5.8, z - 0.5], [0.15, 3.9, z - 0.3], 0xffffff, TINT); b.box(0, h, z - 0.7, 0.24, 0.24, 0.24, 0xfff0cc, HOT); }
  b.sail([0.1, 4.6, 18.4], [0.9, 4, 7], [0.1, 18.4, 4.6], 1.6, 0xffffff, TINT); b.sail([0.1, 4, 14.4], [0.9, 3.6, 6], [0.1, 13, 4.7], 1, 0xffffff, TINT); for (let i = 0; i < 12; i++) b.box((i % 2 ? 1 : -1) * 2.7, 3, 7 - i * 1.6, 0.16, 0.2, 0.16, C.bulb, HOT); if (b.fine) for (let i = 0; i < 7; i++) b.person(((i % 3) - 1) * 1.7, 2.1, 6.4 - i * 2.4, i * 2, [C.white, C.pink, C.aqua, C.yellow][i % 4], C.navy, SKIN[i % 3], i % 3 ? 0 : 1); wake(b, -12, 16, 3, 0.5);
};
export const jetski = () => (b) => { b.at(0, 0.1, 0, 0, () => b.hull(3, 1.05, 0.55, 0xffffff, C.ink, C.white, { n: 4, fx: TINT }), -0.12); b.taper(0, 0.65, -0.5, 0.5, 0.35, 1.3, 0.36, 1.1, C.ink); b.taper(0, 0.7, 0.55, 0.6, 0.5, 0.7, 0.3, 0.3, 0xffffff, TINT); b.person(0, 0.55, -0.45, 0, C.yellow, C.ink, SKIN[1], 2); b.rod([-0.4, 1.2, 0.3], [0.4, 1.2, 0.3], 0.03, C.ink); wake(b, -1.2, 13, 1.3, 0.3); b.quad([-0.2, 0.2, -1.5], [0.2, 0.2, -1.5], [0.7, 1.5, -3.6], [-0.7, 1.5, -3.6], 0xf4fbff, FOAM, [0, 0.5, 1, 0.72]); };
export const surfer = () => (b) => { b.ball(0, 0.08, 0, 0.34, 0.08, 1.35, C.white, PLAIN, 6, 4); b.person(-0.55, 0.12, -0.2, 0.8, C.navy, C.ink, SKIN[1], 0); b.at(0, 0.1, 0.1, 0, () => { b.rod([0, 0, 0], [0, 4.6, -0.3], 0.035, C.ink, PLAIN, 4); b.sail([0.05, 0.6, 0], [0.05, 1, -2.2], [0, 4.6, -0.3], 0.35, 0xffffff, TINT, C.white); }, 0, 0.16); wake(b, -1.1, 6, 0.7, 0.42); };
export const kite = () => (b) => { // a kitesurfer and the kite high above
  b.box(0, 0.05, 0, 0.42, 0.06, 1.4, C.white); b.person(0, 0.1, 0, 1.4, C.ink, C.ink, SKIN[0], 1); const P = (t) => [14 + Math.cos(t) * 0.6, 15 + Math.cos(t) * 2.6, Math.sin(t) * 4.4]; for (let i = 0; i < 8; i++) { const p = P(-1.35 + i * 0.3375), q = P(-1.35 + (i + 1) * 0.3375); b.quad([p[0], p[1], p[2]], [q[0], q[1], q[2]], [q[0] + 1.5, q[1] + 0.35, q[2] * 0.94], [p[0] + 1.5, p[1] + 0.35, p[2] * 0.94], i % 2 ? 0xffffff : C.white, TINT); } for (const t of [-1.3, 1.3]) b.rod([0.2, 1.4, 0], P(t), 0.012, C.stone, PLAIN, 3); wake(b, -0.7, 8, 0.7, 0.4);
};
export const parasail = () => (b) => { // a launch with its passengers forty metres up
  b.hull(9, 3, 1.1, C.white, 0xffffff, C.cream, {}); b.box(0, 1, 0.8, 1.6, 1.2, 1.4, C.white); b.rod([0, 1, -1], [0, 4, -1.4], 0.08, C.steel); b.person(0, 1, -0.4, 0, C.navy, C.sand, SKIN[1]); engine(b, -0.5, 1, -4.6); engine(b, 0.5, 1, -4.6); b.rod([0, 4, -1.4], [0, 30, -44], 0.03, 0xe8e8e8, PLAIN, 3);
  const O = [0, 38, -49]; for (let j = 0; j < 3; j++) for (let i = 0; i < 12; i++) { const p = (u, v) => { const a = (u / 12) * 6.2832, t = (v / 3) * 1.45; return [O[0] + Math.cos(a) * Math.sin(t) * 5.6, O[1] + Math.cos(t) * 4.4, O[2] + Math.sin(a) * Math.sin(t) * 5.6]; }; b.quad(p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j), i % 3 === 0 ? 0xffffff : i % 3 === 1 ? 0xffd34a : 0xff5f8a, i % 3 === 0 ? TINT : PLAIN); } for (let i = 0; i < 6; i++) { const a = i * 1.047; b.rod([Math.cos(a) * 5.5, 38.6, -49 + Math.sin(a) * 5.5], [0, 31, -45], 0.02, 0xe8e8e8, PLAIN, 3); } b.person(-0.4, 29.2, -44.6, 0, C.coral, C.navy, SKIN[0], 2); b.person(0.4, 29.2, -44.6, 0, C.aqua, C.navy, SKIN[1], 2); wake(b, -4.2, 20, 2.4);
};
export const eight = () => (b) => { // a rowing eight
  b.ball(0, 0.12, 0, 0.42, 0.26, 9, 0xffffff, TINT, 6, 8); for (let i = 0; i < 8; i++) { const z = 5 - i * 1.35, s = i % 2 ? 1 : -1; b.taper(0, 0.25, z, 0.4, 0.62, 0.28, 0.46, 0.26, i % 2 ? C.white : C.navy); b.ball(0, 1.02, z, 0.13, 0.16, 0.14, SKIN[i % 3], PLAIN, 5, 3); b.rod([0, 0.5, z + 0.2], [s * 3.3, 0.12, z + 0.9], 0.03, C.white, PLAIN, 3); b.box(s * 3.4, 0.05, z + 0.95, 0.6, 0.05, 0.24, C.coral); } b.taper(0, 0.25, -6.6, 0.4, 0.6, 0.3, 0.44, 0.26, C.yellow); b.ball(0, 0.98, -6.6, 0.13, 0.16, 0.14, SKIN[0], PLAIN, 5, 3); wake(b, -8, 8, 0.7, 0.5);
};
export const tug = () => (b) => { b.hull(18, 7, 2, 0x1d2430, C.coral, C.stone, { bow: 2.8, sheer: 0.9 }); b.box(0, 2, 1.4, 4.6, 2.6, 6.6, C.white); b.box(0, 4.6, 2.6, 3.8, 2.2, 3.4, C.white); for (const r of [0, 1.5708, -1.5708]) b.panel(Math.sin(r) * 1.93, 5.3, 2.6 + Math.cos(r) * 1.73, 3, 1, r, C.white, WIN, [0, 0, 3, 1]); b.box(0, 6.8, 2.6, 4.3, 0.22, 4, C.coral); b.cyl(0, 4.6, -1, 0.8, 0.7, 3, C.coral, PLAIN, 9); b.cyl(0, 7, -1, 0.74, 0.74, 0.6, C.ink, PLAIN, 9); b.rod([0, 6.9, 2], [0, 11.5, 1.6], 0.08, C.steel); b.box(0, 11.4, 1.6, 0.3, 0.3, 0.3, 0xfff6dd, HOT); b.box(1.4, 6.9, 3, 0.24, 0.24, 0.24, 0x5dff8a, HOT); b.box(-1.4, 6.9, 3, 0.24, 0.24, 0.24, 0xff4a3a, HOT); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) b.ball(s * 3.4, 1.4, -7.4 + i * 1.5, 0.34, 0.4, 0.4, 0x22242c, PLAIN, 5, 4); b.box(0, 2, -5.4, 1.4, 0.8, 1.2, C.steel); wake(b, -8.6, 22, 5); };
export const seaplane = () => (b) => { // on floats; the same machine flies circles overhead
  b.at(0, 2.5, 0, 0, () => { b.ball(0, 0, 0.4, 0.78, 0.86, 3.4, C.white, PLAIN, 9, 8); b.rod([0, 0.1, -1.8], [0, 0.6, -5], 0.5, C.white, PLAIN, 7, 0.16); b.box(0, 0.06, 0.4, 1.62, 0.16, 5.4, 0xffffff, TINT); b.quad([-0.62, 0.35, 2], [0.62, 0.35, 2], [0.5, 0.86, 1.2], [-0.5, 0.86, 1.2], 0x1d3a4c); for (const s of [-1, 1]) b.quad([s * 0.74, 0.25, 1.4 * s], [s * 0.74, 0.25, -1.2 * s], [s * 0.6, 0.7, -1.2 * s], [s * 0.6, 0.7, 1.1 * s], 0x1d3a4c); b.box(0, 0.92, 0.5, 11.6, 0.16, 1.7, C.white); for (const s of [-1, 1]) { b.box(s * 5, 0.94, 0.5, 1.7, 0.18, 1.72, 0xffffff, TINT); b.rod([s * 0.7, -0.4, 0.4], [s * 3, 0.9, 0.5], 0.06, C.steel); } b.box(0, 0.62, -4.7, 3.8, 0.1, 0.95, 0xffffff, TINT); b.taper(0, 0.6, -4.7, 0.12, 1.6, 1.4, 0.1, 0.8, 0xffffff, TINT, 0, -0.35); b.cyl(0, -0.45, 3.4, 0.01, 0.01, 0.01, C.ink); b.box(0, -0.85, 3.86, 0.14, 1.75, 0.05, C.ink); b.ball(0, 0, 3.8, 0.2, 0.2, 0.3, 0xffffff, TINT, 6, 4); });
  for (const s of [-1, 1]) { b.at(s * 1.35, 0, 0.4, 0, () => b.ball(0, 0.22, 0, 0.36, 0.36, 3.1, C.white, PLAIN, 7, 6)); b.rod([s * 1.35, 0.4, 1.6], [s * 0.5, 1.9, 1.3], 0.05, C.steel); b.rod([s * 1.35, 0.4, -0.7], [s * 0.5, 1.9, -0.6], 0.05, C.steel); b.box(s * 5.8, 3.46, 0.5, 0.18, 0.12, 0.3, s > 0 ? 0xff4a3a : 0x5dff8a, HOT); }
};
export const dolphins = () => (b) => { for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 1.9, z = [0, 2.6, -2.2, 0.9][i], fx = [0, 0, K.leap, i * 0.21], G = 0x6f8798; const n0 = b.n; b.ball(x, 0, z, 0.36, 0.4, 1.35, G, fx, 7, 7); b.ball(x, -0.08, z + 0.1, 0.3, 0.33, 1.15, 0xd3dde3, fx, 6, 6); b.tri([x, 0.34, z + 0.12], [x, 0.34, z - 0.38], [x, 0.86, z - 0.42], G, fx); b.rod([x, 0.02, z + 1.2], [x, -0.04, z + 1.7], 0.12, G, fx, 5, 0.05); b.rod([x, 0, z - 1.1], [x, 0.05, z - 1.65], 0.17, G, fx, 5, 0.06); for (const s of [-1, 1]) { b.tri([x, 0.05, z - 1.55], [x + s * 0.48, 0.05, z - 1.95], [x, 0.05, z - 1.75], G, fx); b.tri([x + s * 0.28, -0.12, z + 0.5], [x + s * 0.72, -0.3, z + 0.05], [x + s * 0.3, -0.14, z + 0.2], G, fx); } b.middle(n0, x, z); } };
export const flight = () => (b) => { for (let i = 0; i < 6; i++) { const k = Math.ceil(i / 2), x = (i % 2 ? 1 : -1) * k * 2.7, z = -k * 2.3, fx = [0, 0, K.flap, i * 0.13], W = 0x83705f, n0 = b.n; b.ball(x, 0, z, 0.19, 0.18, 0.52, W, fx, 6, 5); b.rod([x, 0.05, z + 0.4], [x, 0.1, z + 0.68], 0.12, 0xf5ecd6, fx, 5, 0.09); b.rod([x, 0.06, z + 0.7], [x, -0.05, z + 1.25], 0.06, 0xd9a45a, fx, 4, 0.02); for (const s of [-1, 1]) { b.quad([x + s * 0.12, 0.08, z + 0.22 * s], [x + s * 0.12, 0.08, z - 0.22 * s], [x + s * 0.85, 0.1, z - 0.2 * s], [x + s * 0.85, 0.1, z + 0.26 * s], W, fx); b.tri([x + s * 0.85, 0.1, z + 0.26], [x + s * 0.85, 0.1, z - 0.2], [x + s * 1.65, 0.05, z - 0.24], 0x4f4339, fx); } b.tri([x - 0.12, 0.02, z - 0.45], [x + 0.12, 0.02, z - 0.45], [x, 0.02, z - 0.75], 0x4f4339, fx); b.middle(n0, x, z); } }; // pelicans in a V

/** Channel marker: v 0 a red triangle, 1 a green square; its light blinks. */
export const beacon = (green) => () => (b) => { const c = green ? 0x1f9a58 : RED; b.cyl(0, -6, 0, 0.32, 0.26, 10, 0x9b8a78, PLAIN, 7); b.box(0, 3.4, 0, 1.2, 0.12, 1.2, C.wood); for (const r of [0, 1.5708, 3.1416, -1.5708]) b.at(0, 0, 0, r, () => { if (green) { b.quad([-0.85, 1.6, 0.36], [0.85, 1.6, 0.36], [0.85, 3.2, 0.36], [-0.85, 3.2, 0.36], c); b.quad([-0.6, 1.85, 0.38], [0.6, 1.85, 0.38], [0.6, 2.95, 0.38], [-0.6, 2.95, 0.38], 0x36c878); } else { b.tri([-1, 1.6, 0.36], [1, 1.6, 0.36], [0, 3.3, 0.36], c); b.tri([-0.65, 1.8, 0.38], [0.65, 1.8, 0.38], [0, 2.9, 0.38], 0xff6a55); } }); b.cyl(0, 3.52, 0, 0.12, 0.12, 0.5, C.ink, PLAIN, 6); b.cyl(0, 4, 0, 0.2, 0.16, 0.36, green ? 0x46ff8a : 0xff3a2a, blink(green ? 3 : 2, 0, 2.4), 7); pelican(b, 0.4, 3.5, 0.2, 1, 1.1); };
/** A nun buoy, tilted by the current. */
export const buoy = () => (b) => b.at(0, 0, 0, 0, () => { b.cyl(0, -0.8, 0, 1.1, 1.1, 1.5, 0xffffff, TINT, 9); b.cyl(0, 0.7, 0, 0.75, 0.2, 2.6, 0xffffff, TINT, 8, false); b.cyl(0, 1.5, 0, 0.6, 0.44, 0.6, C.white, PLAIN, 8, false); b.cyl(0, 3.3, 0, 0.2, 0.2, 0.34, C.bulb, blink(3, 0.3, 2.2), 6); }, 0.08);

/** A cruise liner, 190 m: decks of balconies, slides on top, a funnel, party lights. */
export const liner = (art) => (b) => {
  b.hull(190, 27, 13, C.white, 0x1f6f9e, 0xd8b48a, { bow: 2.4, sheer: 0.32, draft: 3, n: b.fine ? 12 : 8 }); for (let j = 0; j < 7; j++) { const y = 13.4 + j * 3.1, l = 146 - Math.max(0, j - 2) * 9, z = -6 - Math.max(0, j - 3) * 2; b.box(0, y, z, 25, 3.1, l, C.white); for (const s of [-1, 1]) { b.panel(s * 12.9, y + 0.35, z, l - 3, 2.2, (s * Math.PI) / 2, C.white, WIN, [0, j * 3, Math.round(l / 3.4), j * 3 + 1]); b.box(s * 13.1, y - 0.12, z, 0.9, 0.26, l, C.white); } b.panel(0, y + 0.4, z + l / 2 + 0.06, 22, 2, 0, C.white, WIN, [0, j, 9, j + 1]); }
  for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) { b.at(s * 13.8, 12.4, 38 - i * 11, 0, () => { b.taper(0, 0, 0, 1.9, 1.3, 7.6, 2.5, 8.6, 0xff7a3a); b.taper(0, 1.3, 0, 2.5, 0.9, 8.6, 1.6, 7, C.white); }); } b.panel(s * 13.62, 8, 58, 40, 3.8, (s * Math.PI) / 2, 0xffffff, art.fx('ship', K.pic, 0.6), art.uv('ship')); b.panel(s * 13.4, 5.4, -4, 120, 1.4, (s * Math.PI) / 2, 0x1f6f9e, WIN, [0, 3, 44, 4]); b.box(s * 12.8, 34.8, -14, 0.4, 0.3, 118, 0x46eaff, HOT); b.box(s * 13.2, 13.3, -4, 0.3, 0.3, 150, 0xff3a94, HOT); }
  b.box(0, 26, 58, 32, 3.4, 9, C.white); b.panel(0, 26.8, 62.6, 31, 1.7, 0, C.white, WIN, [0, 9, 16, 10]); b.taper(0, 35, -44, 11, 13, 15, 8, 11, 0xff5f9a); b.box(0, 43, -44, 9.4, 1.6, 12.6, C.white); b.cyl(-2, 48, -46, 1, 1, 3, C.ink, PLAIN, 8); b.cyl(2, 48, -46, 1, 1, 3, C.ink, PLAIN, 8); b.oval(0, 35.3, -4, 7, 13, 0x35d5e0, [0.9, 0, K.pool, 0], 14); b.tube(Array.from({ length: 15 }, (_, i) => [Math.cos(i * 0.9) * (6 + (i % 2)), 45 - i * 0.62, -24 + Math.sin(i * 0.9) * 6]), 0.8, C.yellow, PLAIN, 5); for (const z of [20, 30]) b.ball(0, 38, z, 3.2, 3.4, 3.2, C.white, PLAIN, 9, 6); b.rod([0, 35, 40], [0, 50, 38], 0.5, C.white); b.box(0, 50, 38, 0.9, 0.9, 0.9, 0xff4a3a, HOT); for (let i = 0; i < 22; i++) { const t = i / 21; b.box(0, 36 + 13 * (1 - t) ** 2 + 2, 38 - t * 74, 0.5, 0.5, 0.5, [0xff5f8a, 0xffd34a, 0x46e0ff][i % 3], HOT); } wake(b, -92, 90, 15, 0.45);
};
/** A tanker, 170 m, low in the water. */
export const tanker = () => (b) => { b.hull(170, 26, 8, 0x26303c, 0xa33a30, 0x7a4a3c, { bow: 2.8, sheer: 0.3, draft: 3, n: b.fine ? 11 : 7 }); b.box(0, 8, -66, 24, 4, 26, C.cream); b.box(0, 12, -66, 21, 9, 18, C.cream); for (let j = 0; j < 3; j++) for (const r of [0, 1.5708, -1.5708]) b.panel(Math.sin(r) * 10.6, 12.6 + j * 2.9, -66 + Math.cos(r) * 9.1, r ? 16 : 19, 1.6, r, C.cream, WIN, [0, j, 9, j + 1]); b.box(0, 21, -62, 27, 3, 8, C.cream); b.panel(0, 21.6, -57.9, 26, 1.6, 0, C.white, WIN, [0, 5, 14, 6]); b.taper(0, 21, -73, 7, 9, 8, 5, 6, 0x2b6f8a); for (let i = 0; i < 6; i++) { for (const x of [-6.5, 6.5]) b.cyl(x, 7.6, 50 - i * 19, 6, 5.6, 2.2, i % 2 ? 0x9c4a3a : 0x8a5a44, PLAIN, 10); } b.box(0, 9.6, 6, 1.4, 1.4, 116, C.steel); for (const z of [58, 20, -20]) { b.rod([0, 9, z], [0, 24, z], 0.4, C.cream); b.box(0, 24, z, 0.9, 0.9, 0.9, 0xfff0cc, HOT); b.rod([0, 21, z], [0, 12, z + 13], 0.3, C.cream); } for (const s of [-1, 1]) for (let i = 0; i < 9; i++) b.box(s * 12.2, 9.2, 60 - i * 14, 0.4, 0.4, 0.4, C.bulb, HOT); wake(b, -82, 80, 14, 0.45); };
/** A slowly turning double beam for the lamp of a lighthouse. */
/** The lighthouse's beam sweeps round and is lit from dusk on. Which of the two beams a copy is comes in as its "sign" number. */
export function beamMaterial(ctx) {
  const sky = ctx.w.skyMat.uniforms;
  return ctx.mat(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uT: sky.uT, uNight: sky.uNight, uSun: sky.uSun },
    vertexShader: `uniform float uT; attribute vec3 iV; varying float vL, vE;
      void main() { float a = uT * .55 + iV.y * 3.14159, c = cos(a), s = sin(a); vL = clamp(abs(position.z) / 150., 0., 1.); vec3 p = vec3(c * position.x + s * position.z, position.y, c * position.z - s * position.x), n = vec3(c * normal.x + s * normal.z, normal.y, c * normal.z - s * normal.x);
        vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.); vE = abs(dot(normalize(n), normalize(cameraPosition - w.xyz))); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uNight, uSun; varying float vL, vE;
      void main() { float on = clamp(1. - uSun + uNight, 0., 1.); if (on < .02) discard; gl_FragColor = vec4(vec3(1., .88, .62) * on * .3 * vE * vE * pow(1. - vL, 1.6) * smoothstep(0., .05, vL), 1.); }`,
  }));
}
export const beam = () => new THREE.CylinderGeometry(0.5, 7, 150, 10, 1, true).translate(0, -75, 0).rotateX(-Math.PI / 2);
