// Fields of small plants: sawgrass, cane, corn, crop rows. One draw call per chunk, thinned with distance, swaying in the
// wind in the vertex shader. Each plant is four numbers of position and size and four of turn, tint and height.
import * as THREE from 'three';

/** Grass blades: each a bent strip of three triangles. n blades within radius r, about h tall. */
export function tuft(n, r, h, rnd, low = [0.09, 0.13, 0.05], high = [0.62, 0.60, 0.26], wide = 0.075) {
  const pos = [], col = [];
  for (let i = 0; i < n; i++) {
    const a = rnd() * 6.283, d = Math.sqrt(rnd()) * r, x = Math.cos(a) * d, z = Math.sin(a) * d, t = rnd() * 6.283, H = h * (0.6 + rnd() * 0.5), lean = 0.18 + rnd() * 0.5, w = wide * (0.7 + rnd() * 0.6);
    const c = Math.cos(t), s = Math.sin(t), P = (u, k) => [x + c * k * w * (1 - u * 0.55) + s * lean * u * u * H * 0.6, H * u, z - s * k * w * (1 - u * 0.55) + c * lean * u * u * H * 0.6], C = (u) => [0, 1, 2].map((k) => low[k] + (high[k] - low[k]) * u * (0.75 + 0.3 * rnd()));
    const A = P(0, -1), B = P(0, 1), D = P(0.55, -1), E = P(0.55, 1), T = P(1, 0), c0 = C(0), c1 = C(0.5), c2 = C(1);
    pos.push(...A, ...B, ...E, ...A, ...E, ...D, ...D, ...E, ...T); col.push(...c0, ...c0, ...c1, ...c0, ...c1, ...c1, ...c1, ...c1, ...c2);
  }
  return { pos: new Float32Array(pos), col: new Float32Array(col) };
}

export function fieldMaterial(uT) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uT = uT;
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); // both sides of a blade catch the same light
    sh.vertexShader = 'uniform float uT; attribute vec4 aPos, aTurn;\n' + sh.vertexShader
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);') // lit like the ground it grows from
      .replace('#include <color_vertex>', '#include <color_vertex>\n vColor.rgb *= mix(vec3(1.0), vec3(1.25, 1.02, 0.6), aTurn.z) * (0.78 + 0.4 * fract(aTurn.z * 7.3));')
      .replace('#include <begin_vertex>', `
        vec3 q = position * vec3(aPos.w, aTurn.w, aPos.w);
        vec3 transformed = vec3(q.x * aTurn.x + q.z * aTurn.y, q.y, q.z * aTurn.x - q.x * aTurn.y) + aPos.xyz;
        vec2 W = (modelMatrix * vec4(aPos.xyz, 1.0)).xz;
        float gust = sin(W.x * 0.05 + W.y * 0.035 + uT * 1.4) * 0.6 + sin(W.x * 0.19 - W.y * 0.13 + uT * 2.7) * 0.28 + sin(uT * 5.1 + W.x * 1.7 + W.y) * 0.1;
        transformed.xz += vec2(0.8, 0.6) * (0.22 + gust * 0.26) * q.y * q.y * 0.32;`);
  };
  return mat;
}

/** Put a list of plants (8 numbers each) in random order, so that any first part of it is an even thinning. */
export function shuffle(list, r) {
  for (let i = list.length / 8 - 1; i > 0; i--) { const a = i * 8, b = Math.floor(r() * (i + 1)) * 8; for (let k = 0; k < 8; k++) { const v = list[a + k]; list[a + k] = list[b + k]; list[b + k] = v; } }
  return list;
}
/** Turn a list of plants (8 numbers each, already shuffled so any first part is an even thinning) into a mesh. */
export function fieldMesh(base, list, mat) {
  const g = new THREE.InstancedBufferGeometry(), n = list.length / 8, a = new Float32Array(n * 4), b = new Float32Array(n * 4);
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < n; i++) { const k = i * 8; for (let j = 0; j < 4; j++) { a[i * 4 + j] = list[k + j]; b[i * 4 + j] = list[k + 4 + j]; } x0 = Math.min(x0, list[k]); x1 = Math.max(x1, list[k]); z0 = Math.min(z0, list[k + 2]); z1 = Math.max(z1, list[k + 2]); }
  g.setAttribute('position', new THREE.BufferAttribute(base.pos.slice(), 3)); g.setAttribute('color', new THREE.BufferAttribute(base.col.slice(), 3));
  g.setAttribute('aPos', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aTurn', new THREE.InstancedBufferAttribute(b, 4));
  g.instanceCount = n;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3((x0 + x1) / 2, 2, (z0 + z1) / 2), Math.hypot(x1 - x0, z1 - z0) / 2 + 6);
  const m = new THREE.Mesh(g, mat); m.userData.count = n;
  return m;
}
