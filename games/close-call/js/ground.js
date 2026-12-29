// What the land and the sea are made of. Both work in world metres, so neighbouring tiles and the strips beside the road match.
import * as THREE from 'three';
import { SANDBARS } from './sandbars.js';
import { coastField } from './land.js';
import { GRAIN_AT } from './surface.js';
import { light } from './shade.js';

export const SHINE = '1.5'; // how strongly lamps light the ground at night

/** Lawn, sand, bare earth or paving, told apart by the colour of the vertices (see shade() in terrain.js). */
export function groundMaterial(world) {
  const hi = world.hi, mat = hi ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }) : new THREE.MeshLambertMaterial({ vertexColors: true });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uGrain = { value: world.grain }; Object.assign(s.uniforms, world.ground, { uHour: light.uHour });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform sampler2D uCity, uShine; uniform vec4 uCityAt, uNear, uHour; uniform float uCityK, uWet;')
      .replace('#include <clipping_planes_pars_fragment>', `#include <clipping_planes_pars_fragment>\n${GRAIN_AT}\nfloat dull = 0.95, bumpy = 0.0; vec2 lean = vec2(0.0);`)
      .replace('#include <color_fragment>', `
        vec3 c = vColor.rgb; vec2 p = vW.xz; float sat = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)), lawn = smoothstep(0.0, 0.05, c.g - c.r), sand = smoothstep(0.34, 0.50, c.r) * (1.0 - lawn), paved = (1.0 - smoothstep(0.03, 0.07, sat)) * (1.0 - sand);
        float big = texture(uGrain, vec3(p * 0.0061, 1.0)).b * 2.0, mid = texture(uGrain, vec3(p.yx * 0.031 + 0.37, 0.0)).b * 2.0, away = length(vAir), close = 1.0 - smoothstep(20.0, 110.0, away);
        // each surface twice, at two sizes that never line up, so no pattern shows from afar
        vec4 g1 = texture(uGrain, vec3(p * 0.42, 8.0)), g2 = texture(uGrain, vec3(p.yx * 0.071 + 0.2, 8.0)), s1 = texture(uGrain, vec3(p * 0.62, 9.0)), s2 = texture(uGrain, vec3(p.yx * 0.083, 0.0)), q1 = texture(uGrain, vec3(p * 0.33, 1.0));
        float worn = smoothstep(0.98, 1.18, big * 0.55 + mid * 0.55) * lawn;
        vec3 turf = c * mix(vec3(0.80, 0.86, 0.72), vec3(1.22, 1.12, 1.10), clamp((big - 0.78) * 2.2, 0.0, 1.0)) * mix(1.0, g1.b * 2.0, 0.35 + 0.65 * close) * mix(1.0, g2.b * 2.0, 0.55);
        turf = mix(turf, vec3(0.27, 0.21, 0.12) * (0.7 + 0.6 * g1.b), worn * 0.62);
        vec3 beach = c * mix(1.0, s1.b * 2.0, close * 0.8) * (0.80 + 0.26 * s2.b * 2.0) * (0.90 + 0.14 * mid), stone = c * q1.b * 2.0 * (0.72 + 0.34 * big);
        vec3 earth = c * (0.62 + 0.55 * mid) * mix(1.0, g1.b * 2.0, 0.5);
        diffuseColor.rgb = turf * lawn + beach * sand + stone * paved + earth * max(0.0, 1.0 - lawn - sand - paved);
        lean = (g1.rg * lawn * 1.1 + s1.rg * sand * 0.8 + q1.rg * paved * 0.4 + (1.0 - lawn - sand * 0.8 - paved * 0.4 - lawn * 0.1) * 0.5) * 2.0 - 1.0; bumpy = close * (lawn + sand + paved * 0.6);
        // past the real streets of js/horizon/near.js: the same streets from its map
        vec2 cu = (p - uCityAt.xy) * uCityAt.zw; { vec4 city = texture2D(uCity, cu); diffuseColor.rgb = mix(diffuseColor.rgb, city.rgb, uCityK * step(0.5, city.a) * smoothstep(uNear.z - 60.0, uNear.z + 60.0, distance(p, uNear.xy)) * uNear.w); }
        diffuseColor.rgb *= 1.0 - uWet * (0.44 * paved + 0.36 * sand + 0.20); // rain`)
      .replace('#include <emissivemap_fragment>', '{ vec3 q = texture2D(uShine, cu).rgb; totalEmissiveRadiance += (diffuseColor.rgb * 1.1 + 0.015) * q * q * 4.0 * SHINE * uHour.z * uCityK; }'.replace('SHINE', SHINE))
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.95, 0.88 - 0.42 * uWet, paved);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize(normal + (viewMatrix * vec4(lean.x, 0.0, lean.y, 0.0)).xyz * bumpy * 0.55);`);
    if (hi) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
          { vec3 toSun = normalize(directionalLights[0].direction); float glow = pow(max(dot(-geometryViewDir, toSun), 0.0), 4.0); reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.3, 1.5, 0.5) * directionalLights[0].color * glow * lawn * 0.12 * sunLit; } // blades lit from behind
        #endif`);
  };
  mat.customProgramCacheKey = () => 'close-call-ground' + hi;
  return mat;
}

/** The distance to the coast as a picture: how deep the water is, and where the waves break. */
function coastTexture() {
  const f = coastField(), a = new Uint16Array(f.data.length); for (let i = 0; i < a.length; i++) a[i] = THREE.DataUtils.toHalfFloat(Math.max(-900, Math.min(900, f.data[i])));
  const t = new THREE.DataTexture(a, f.nx, f.nz, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return [t, new THREE.Vector4(f.x0 - f.cell / 2, f.z0 - f.cell / 2, 1 / (f.cell * f.nx), 1 / (f.cell * f.nz))]; // a sample sits in the middle of its texel
}

/** Where the water is shallow far from any coast: sandbars, as soft discs in one small picture. */
function shoalTexture() {
  const N = 1024, x0 = -3900, z0 = -6900, w = 8400, a = new Uint8Array(N * N), k = N / w;
  for (let i = 0; i < SANDBARS.length; i += 3) {
    const x = (SANDBARS[i] - x0) * k, z = (SANDBARS[i + 1] - z0) * k, r = (SANDBARS[i + 2] * 1.5 + 26) * k;
    for (let j = Math.max(0, Math.floor(z - r)); j <= Math.min(N - 1, z + r); j++) for (let l = Math.max(0, Math.floor(x - r)); l <= Math.min(N - 1, x + r); l++) { const e = Math.max(0, 1 - Math.hypot(l - x, j - z) / r); a[j * N + l] = Math.max(a[j * N + l], 255 * e * e * (3 - 2 * e)); }
  }
  const t = new THREE.DataTexture(a, N, N, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return [t, new THREE.Vector4(x0, z0, 1 / w, 1 / w)];
}

// direction, metres from crest to crest, steepness
const WAVES = [[0.9, 0.42, 47, 0.030], [0.55, 0.83, 29, 0.034], [-0.35, 0.94, 17.3, 0.036], [0.98, -0.2, 11.1, 0.040], [0.2, 0.98, 6.7, 0.046], [-0.8, 0.6, 4.3, 0.050], [0.72, -0.69, 2.7, 0.054], [0.45, 0.89, 1.63, 0.058], [-0.97, 0.22, 1.03, 0.060], [0.1, -0.99, 0.61, 0.062]];

export function seaMaterial(world) {
  const { uSunCol, uSun } = world.skyMat.uniforms, hi = world.hi, waves = hi ? WAVES : WAVES.slice(0, 6), [coast, at] = coastTexture(), [shoal, shoalAt] = shoalTexture();
  return new THREE.ShaderMaterial({
    fog: true,
    uniforms: { fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 1 }, uT: { value: 0 }, uCoast: { value: coast }, uCoastAt: { value: at }, uShoal: { value: shoal }, uShoalAt: { value: shoalAt }, uSunCol, uSun, uSunLight: { value: new THREE.Vector3() }, uSkyLight: { value: new THREE.Vector3() } },
    vertexShader: '#include <common>\n#include <fog_pars_vertex>\nvarying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}',
    fragmentShader: `#include <common>
      #include <fog_pars_fragment>
      varying vec3 vW; uniform float uT, uSun; uniform vec3 uSunCol, uSunLight, uSkyLight; uniform sampler2D uCoast, uShoal; uniform vec4 uCoastAt, uShoalAt;
      float h(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 91.7); }
      float vn(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + 1.0), f.x), f.y); }
      void main() {
        vec2 p = vW.xz; vec3 V = normalize(cameraPosition - vW); float away = length(cameraPosition - vW), px = max(length(dFdx(p)), length(dFdy(p)));
        float shore = -textureLod(uCoast, (p - uCoastAt.xy) * uCoastAt.zw, 0.0).r, calm = smoothstep(1.0, 45.0, shore) * 0.75 + 0.25;
        // the surface: ten trains of waves. Those finer than a pixel stop being drawn and make the water look rougher instead
        vec2 g = vec2(0.0), warp = vec2(vn(p * 0.021 + uT * 0.03), vn(p.yx * 0.019 - uT * 0.026)) * 9.0; float lost = 0.0;
        ${waves.map(([x, z, l, s], i) => { const n = Math.hypot(x, z), k = (Math.PI * 2) / l; return `{ float seen = 1.0 - smoothstep(${(l * 0.16).toFixed(3)}, ${(l * 0.5).toFixed(3)}, px), a = dot(p, vec2(${(x / n).toFixed(4)}, ${(z / n).toFixed(4)})) * ${k.toFixed(4)} + uT * ${Math.sqrt(9.8 * k).toFixed(4)} + dot(warp, vec2(${(0.3 + (i % 3) * 0.25).toFixed(2)}, ${(0.8 - (i % 4) * 0.2).toFixed(2)})) ; g += vec2(${(x / n).toFixed(4)}, ${(z / n).toFixed(4)}) * cos(a) * seen * ${s.toFixed(4)}; lost += (1.0 - seen) * ${(s * s * 0.5).toFixed(6)}; }`; }).join('\n        ')}
        float gust = 0.55 + 0.9 * vn(p * 0.0083 + uT * 0.012); g *= calm * gust; lost *= calm * calm * gust * gust;
        vec3 N = normalize(vec3(-g.x, 1.0, -g.y)); float nv = max(dot(N, V), 0.0), F = 0.02 + 0.98 * pow(max(1.0 - nv, 0.0), 5.0) / (1.0 + 14.0 * lost);
        // below the surface: pale sand where it is shallow, then turquoise, then blue
        float sun = uSunLight.x + uSunLight.y > 0.001 ? sunShade(vW, vec3(0.0, 1.0, 0.0)) : 0.0; vec3 light_ = uSunLight * max(uSunW.y, 0.0) * sun + uSkyLight;
        float deep = max(shore, 0.0) * 0.085 + 0.0016 * shore * step(0.0, shore), keys = smoothstep(-2300.0, -3300.0, p.y), weed = 0.0;
        if (keys > 0.0) { // the Keys: a wide shallow bank of pale sand, with beds of seagrass and deeper channels
          float roll = vn(p * 0.0042) * 0.65 + vn(p * 0.0131 + 7.0) * 0.35; weed = keys * smoothstep(0.52, 0.66, vn(p * 0.0093 + 3.0) * 0.6 + vn(p * 0.047) * 0.4) * smoothstep(8.0, 30.0, shore);
          deep = mix(deep, min(deep, 1.0 + 4.2 * roll * roll + 5.0 * smoothstep(0.62, 0.80, roll)), keys);
        }
        { vec2 q = (p - uShoalAt.xy) * uShoalAt.zw; if (q.x > 0.0 && q.y > 0.0 && q.x < 1.0 && q.y < 1.0) { float s = textureLod(uShoal, q, 0.0).r; deep = mix(deep, 0.22, s); weed *= 1.0 - s; } }
        float path = deep * (1.0 + 0.6 / max(V.y, 0.25));
        float ripple = pow(1.0 - abs(sin(p.x * 0.9 + warp.x + uT * 0.8 + g.x * 9.0) * sin(p.y * 0.8 + warp.y - uT * 0.7 + g.y * 9.0)), 6.0) * smoothstep(190.0, 40.0, away); // light dancing on the sand
        vec3 bed = vec3(0.70, 0.60, 0.42) * (0.78 + 0.30 * vn(p * 0.13) + ripple * 0.5 * sun * exp(-deep * 0.5)) * exp(-path * vec3(0.92, 0.150, 0.125));
        vec3 body = mix(vec3(0.010, 0.215, 0.215), vec3(0.004, 0.052, 0.105), smoothstep(2.0, 26.0, deep)) * (1.0 - exp(-path * vec3(0.7, 0.30, 0.28)));
        float town = smoothstep(3500.0, 3900.0, p.y) * smoothstep(-3570.0, -3480.0, p.x); // canals and harbours north of Miami: brown green, over mud
        bed *= mix(vec3(1.0), vec3(0.16, 0.20, 0.12), town); body = mix(body, vec3(0.010, 0.060, 0.056) * (1.0 - exp(-path * 1.6)), town);
        bed *= mix(vec3(1.0), vec3(0.20, 0.42, 0.34), weed * 0.8); F *= 1.0 - 0.35 * keys * step(0.01, uSunLight.x);
        vec3 col = (bed + body) * light_ * 0.3183 * (1.0 - F);
        // above: the sky, or what a ray found
        vec3 R = reflect(-V, N); R.y = abs(R.y); vec3 up = skyAt(normalize(R + vec3(0.0, 0.02 + lost * 3.0, 0.0)), 1.0 + min(lost * 90.0, 4.0));
        if (uLK.y > 0.5) { vec2 u = gl_FragCoord.xy * uLK.zw; float push = 0.9 / (1.0 + away * 0.02); vec2 w = u + vec2(dot(g, normalize(vec2(-V.z, V.x))), -abs(dot(g, normalize(V.xz)))) * push * vec2(0.6, 1.0); vec4 at = textureLod(uLG, w, 0.0); if (at.z < 0.96 || at.z > 0.98) w = u; vec4 m = textureLod(uLR, w, 0.0); up = mix(up, m.rgb, m.a); }
        col += up * F;
        vec3 H = normalize(V + uSunW); float a2 = 0.00035 + lost * 1.6, nh = max(dot(N, H), 0.0), q = nh * nh * (a2 - 1.0) + 1.0; col += uSunLight * sun * min(a2 / (3.1416 * q * q), 900.0) * (0.02 + 0.98 * pow(max(1.0 - max(dot(H, V), 0.0), 0.0), 5.0)) * 0.25 * smoothstep(0.0, 0.08, uSunW.y);
        // foam: a line that runs up the beach, and torn patches behind it
        float edge = shore + 2.2 * vn(p * 0.11) - 1.1, run = sin(uT * 0.42 + vn(p * 0.018) * 5.0) * 1.7, lace = vn(p * 1.7 + g * 5.0 + uT * 0.1) * 0.6 + vn(p * 4.1 - uT * 0.13) * 0.4;
        float foam = smoothstep(2.6, 0.2, abs(edge - 1.6 - run)) * smoothstep(0.32, 0.62, lace) + smoothstep(0.80, 0.98, sin(edge * 0.42 + uT * 0.55 + warp.x * 0.5)) * smoothstep(17.0, 5.0, edge) * smoothstep(0.45, 0.72, lace) * 0.8;
        foam *= step(-3.0, shore) * smoothstep(300.0, 120.0, away) * (1.0 - town); col = mix(col, vec3(0.86, 0.90, 0.90) * light_ * 0.3183, clamp(foam, 0.0, 0.92));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
