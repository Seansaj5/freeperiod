// The water of the Keys: lights lying on it at night, and the beam of the lighthouse.
import * as THREE from 'three';

// ---------------------------------------------------------------- water

/** The long wavering streak a lamp draws on the water, always pointing at the camera. Only after dark. */
export function streakMaterial(ctx) {
  const sky = ctx.w.skyMat.uniforms;
  return ctx.mat(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -20,
    uniforms: { uT: sky.uT, uNight: sky.uNight, uSun: sky.uSun, uFar: { value: ctx.w.reach }, uK: { value: ctx.graphics.bloom ? 0.85 : 0.36 } }, // the simple renderer clips where many lamps overlap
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

/** The lighthouse's beam sweeps round and is lit from dusk on. Which of the two beams a copy is comes in as its "sign" number. */
export function beamMaterial(ctx) {
  const sky = ctx.w.skyMat.uniforms;
  return ctx.mat(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uT: sky.uT, uNight: sky.uNight, uSun: sky.uSun },
    vertexShader: `uniform float uT; attribute vec3 iV; varying float vL, vE;
      void main() { float a = uT * .55 + iV.y * 3.14159, c = cos(a), s = sin(a); vL = clamp(abs(position.z) / 150., 0., 1.); vec3 p = vec3(c * position.x + s * position.z, position.y, c * position.z - s * position.x), n = vec3(c * normal.x + s * normal.z, normal.y, c * normal.z - s * normal.x);
        vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.); vE = abs(dot(normalize(n), normalize(cameraPosition - w.xyz))); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uNight, uSun; varying float vL, vE;
      void main() { float on = clamp(1. - uSun + uNight, 0., 1.); if (on < .02) discard; gl_FragColor = vec4(vec3(1., .88, .62) * on * .3 * vE * vE * pow(max(1. - vL, 0.), 1.6) * smoothstep(0., .05, vL), 1.); }`,
  }));
}
export const beam = () => new THREE.CylinderGeometry(0.5, 7, 150, 10, 1, true).translate(0, -75, 0).rotateX(-Math.PI / 2);
