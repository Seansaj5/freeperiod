// The one material for everything built for the city: models from Blender (assets.js) and buildings put together in code.
// A vertex says what it is made of; the shader does the rest: grain, bumps, shine, glass with rooms behind it, leaves that let
// the sun through, neon that comes on at dusk.
//   color  4 bytes: colour as on a screen (sRGB), and the material's number below
//   aux    4 bytes: open sky 0..1 (baked shadow in corners), how much of the copy's own tint it takes, how far wind moves it, any seed
//   uv     metres along the surface (rooms: one unit = one window bay). Leave it out and the grain is laid on by direction.
import * as THREE from 'three';
import { light } from './shade.js';

/** How glossy rain leaves what you can walk or drive on, by kind, 0 to 1. Dry ground does not shine at all: not even stone, which people walk dull. The ray tracer reads the same. */
export const DAMP = (kind) => `(${kind} == ${S.ASPHALT} || ${kind} == ${S.STONE} ? 0.60 : ${kind} == ${S.CONCRETE} || ${kind} == ${S.TILES} || ${kind} == ${S.BRICK} || ${kind} == ${S.DECK} ? 0.52 : 0.0)`;
export const S = { PLASTER: 0, PAINT: 1, CONCRETE: 2, STONE: 3, BRICK: 4, WOOD: 5, METAL: 6, CHROME: 7, ROOM: 8, GLASS: 9, FABRIC: 10, LEAF: 11, BARK: 12, TILES: 13, NEON: 14, LAMP: 15, SIGN: 16, SKIN: 17, RUBBER: 18, GRASS: 19, SAND: 20, ASPHALT: 21, POOL: 22, DECK: 23 };
//            rough metal layer  tiles/m  bump  light through
const TABLE = [
  /* PLASTER */ [0.90, 0.00, 0, 0.55, 0.50, 0.0], /* PAINT */ [0.42, 0.00, 3, 0.60, 0.18, 0.0], /* CONCRETE */ [0.88, 0.00, 1, 0.33, 0.55, 0.0], /* STONE */ [0.30, 0.00, 10, 0.50, 0.35, 0.0],
  /* BRICK */ [0.88, 0.00, 11, 1.00, 0.90, 0.0], /* WOOD */ [0.66, 0.00, 2, 0.80, 0.45, 0.0], /* METAL */ [0.40, 0.78, 3, 0.60, 0.22, 0.0], /* CHROME */ [0.10, 1.00, 3, 0.60, 0.05, 0.0],
  /* ROOM */ [0.05, 0.00, 3, 0.10, 0.02, 0.0], /* GLASS */ [0.05, 0.00, 3, 0.10, 0.02, 0.0], /* FABRIC */ [0.92, 0.00, 5, 3.00, 0.35, 0.35], /* LEAF */ [0.50, 0.00, 6, 1.50, 0.30, 0.75],
  /* BARK */ [0.92, 0.00, 4, 0.80, 1.00, 0.0], /* TILES */ [0.78, 0.00, 7, 0.80, 1.10, 0.0], /* NEON */ [0.30, 0.00, 3, 0.60, 0.00, 0.0], /* LAMP */ [0.35, 0.00, 3, 0.60, 0.00, 0.0],
  /* SIGN */ [0.45, 0.00, 3, 0.60, 0.00, 0.0], /* SKIN */ [0.58, 0.00, 3, 0.60, 0.05, 0.12], /* RUBBER */ [0.80, 0.00, 1, 2.00, 0.20, 0.0], /* GRASS */ [0.86, 0.00, 8, 0.42, 1.00, 0.30],
  /* SAND */ [0.94, 0.00, 9, 0.30, 0.70, 0.0], /* ASPHALT */ [0.86, 0.00, 12, 0.60, 0.70, 0.0], /* POOL */ [0.03, 0.00, 3, 0.20, 0.00, 0.0], /* DECK */ [0.74, 0.00, 13, 0.80, 0.80, 0.0],
];
const LAYERS = 14;

const GRAIN = `precision highp float; in vec2 vUv; out vec4 o; uniform float uL;
  float h1(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 91.7); }
  float vn(vec2 p, vec2 n) { p *= n; vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); vec2 a = mod(i, n), b = mod(i + 1.0, n); return mix(mix(h1(a), h1(vec2(b.x, a.y)), f.x), mix(h1(vec2(a.x, b.y)), h1(b), f.x), f.y); }
  float vn(vec2 p, float n) { return vn(p, vec2(n)); }
  float wo(vec2 p, float n) { p *= n; vec2 i = floor(p), f = p - i; float d = 1.0; for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) { vec2 g = vec2(x, y), c = mod(i + g, n); vec2 r = g + vec2(h1(c), h1(c + 71.3)) - f; d = min(d, dot(r, r)); } return sqrt(d); }
  float fbm(vec2 p, float n) { return vn(p, n) * 0.5 + vn(p + 0.31, n * 2.0) * 0.25 + vn(p + 0.67, n * 4.0) * 0.15 + vn(p + 0.13, n * 8.0) * 0.10; }
  // height, colour (1 = as painted), roughness (0 = as in the table)
  vec3 at(vec2 p) {
    int l = int(uL + 0.5); p = fract(p); float b = fbm(p, 4.0), f = vn(p, 128.0);
    if (l == 0) { float w = smoothstep(0.0, 0.7, wo(p, 40.0)); return vec3(w * 0.40 + fbm(p, 16.0) * 0.45 + f * 0.10, 0.90 + 0.16 * b + 0.04 * f, 0.0); }
    if (l == 1) { float pit = smoothstep(0.16, 0.05, wo(p, 26.0)); float form = smoothstep(0.004, 0.0, abs(p.y - 0.5)); return vec3(fbm(p, 12.0) * 0.35 - pit * 0.5 - form * 0.5 + f * 0.12, 0.80 + 0.36 * b - pit * 0.2 - form * 0.18 + 0.08 * f, 0.0); }
    if (l == 2) { float g = vn(p, vec2(48.0, 3.0)) * 0.6 + vn(p, vec2(128.0, 6.0)) * 0.4; return vec3(g * 0.5, 0.72 + 0.46 * g + 0.1 * (b - 0.5), 0.0); }
    if (l == 3) { return vec3(fbm(p, 32.0) * 0.16, 0.96 + 0.08 * b, (b - 0.5) * 0.3); }
    if (l == 4) { float r = abs(vn(p, vec2(14.0, 5.0)) - 0.5) * 2.0, r2 = abs(vn(p + 0.4, vec2(30.0, 11.0)) - 0.5) * 2.0; return vec3(r * 0.9 + r2 * 0.4 + f * 0.1, 0.55 + 0.50 * r + 0.25 * r2, 0.0); }
    if (l == 5) { vec2 q = p * 32.0; float a = sin(q.x * 6.2832) * 0.5 + 0.5, c = sin(q.y * 6.2832) * 0.5 + 0.5, k = step(0.5, fract((floor(q.x * 2.0) + floor(q.y * 2.0)) * 0.5)); return vec3(mix(a, c, k) * 0.35 + b * 0.5, 0.92 + 0.10 * mix(a, c, k) + 0.08 * (b - 0.5), 0.0); }
    if (l == 6) { float v = abs(fract(p.x * 6.0) - 0.5) * 2.0; return vec3(smoothstep(0.0, 0.25, v) * 0.3 + fbm(p, 8.0) * 0.4, 0.78 + 0.34 * b + 0.10 * smoothstep(0.0, 0.2, v), 0.0); }
    if (l == 7) { float y = p.y * 4.0, row = floor(y), x = fract(p.x * 4.0 + 0.5 * mod(row, 1.0)), d = x < 0.62 ? sqrt(max(0.0, 1.0 - pow(abs(x - 0.31) / 0.31, 2.0))) : -0.45 * sqrt(max(0.0, 1.0 - pow(abs(x - 0.81) / 0.19, 2.0))); float lap = fract(y); float id = h1(vec2(floor(p.x * 4.0), row)); return vec3(d * 1.7 + (1.0 - lap) * 0.8, (0.72 + 0.42 * id) * (0.55 + 0.45 * smoothstep(-0.4, 0.5, d)) * (0.70 + 0.30 * smoothstep(0.0, 0.16, lap)), 0.0); }
    if (l == 8) { float w = max(max(vn(p, vec2(110.0, 34.0)), vn(p + 0.37, vec2(38.0, 104.0))), max(vn(vec2(p.x + p.y, p.y - p.x), vec2(76.0, 24.0)), vn(vec2(p.x - p.y, p.x + p.y) + 0.21, vec2(70.0, 26.0)))); w = smoothstep(0.42, 1.0, w) * (0.75 + 0.5 * vn(p, 11.0)); return vec3(w * 0.9 + b * 0.4, 0.44 + 0.66 * w * w + 0.34 * (b - 0.4), 0.0); }
    if (l == 9) { float r = sin((p.y * 9.0 + 0.8 * sin(p.x * 6.2832) + 1.6 * vn(p, 5.0)) * 6.2832) * 0.5 + 0.5; return vec3(r * 0.55 + f * 0.16 + fbm(p, 10.0) * 0.4, 0.86 + 0.10 * r + 0.10 * f + 0.10 * (b - 0.5), 0.0); }
    if (l == 10) { vec2 q = abs(fract(p * 2.0) - 0.5); float j = smoothstep(0.492, 0.497, max(q.x, q.y)), c = wo(p, 48.0), id = h1(floor(p * 48.0)); return vec3(-j * 0.5, (0.94 + 0.12 * step(c, 0.28) * (id - 0.5) * 2.0 + 0.06 * b) * (1.0 - 0.35 * j), j * 0.5 + (b - 0.5) * 0.25); }
    if (l == 11) { float y = p.y * 12.0, row = floor(y); vec2 q = vec2(fract(p.x * 4.0 + 0.5 * mod(row, 2.0)), fract(y)); float id = h1(vec2(floor(p.x * 4.0 + 0.5 * mod(row, 2.0)) - 4.0 * floor((p.x * 4.0 + 0.5 * mod(row, 2.0)) / 4.0), row)); vec2 e = min(q, 1.0 - q) * vec2(0.25, 0.0833); float m = smoothstep(0.003, 0.010, min(e.x, e.y)); return vec3(m * 0.75 + fbm(p, 24.0) * 0.35, mix(0.92, 0.66 + 0.52 * id, m) + 0.12 * (fbm(p, 24.0) - 0.5), 0.0); }
    if (l == 12) { float w = wo(p, 70.0), w2 = wo(p + 0.5, 110.0); return vec3((1.0 - w) * 0.7 + (1.0 - w2) * 0.3, 0.70 + 0.34 * (1.0 - w) + 0.16 * b + 0.1 * f, 0.0); }
    { float y = p.x * 8.0, id = h1(vec2(floor(y), 3.0)), e = min(fract(y), 1.0 - fract(y)), g = vn(p + id, vec2(96.0, 4.0)); float gap = smoothstep(0.015, 0.05, e); return vec3(gap * 0.9 + g * 0.25, (0.70 + 0.36 * id) * mix(0.35, 1.0, gap) * (0.84 + 0.30 * g), 0.0); }
  }
  void main() {
    const float e = 1.0 / 512.0; vec3 c = at(vUv); float hx = at(vUv + vec2(e, 0.0)).x, hy = at(vUv + vec2(0.0, e)).x;
    vec2 n = (c.x - vec2(hx, hy)) * 7.0; n /= sqrt(1.0 + dot(n, n));
    o = vec4(n * 0.5 + 0.5, clamp(c.y * 0.5, 0.0, 1.0), clamp(c.z * 0.5 + 0.5, 0.0, 1.0));
  }`;

/** Paint the grain of every kind of surface into one stack of pictures. Drawn once by the graphics card, nothing to download. */
export function grainTexture(renderer, size, aniso) {
  const rt = new THREE.WebGLArrayRenderTarget(size, size, LAYERS, { depthBuffer: false }), t = rt.texture;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = aniso; t.format = THREE.RGBAFormat;
  const mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, uniforms: { uL: { value: 0 } }, vertexShader: 'out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: GRAIN });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat), scene = new THREE.Scene().add(quad), cam = new THREE.Camera(), was = renderer.getRenderTarget(), tone = renderer.toneMapping;
  quad.frustumCulled = false; renderer.toneMapping = THREE.NoToneMapping;
  for (let l = 0; l < LAYERS; l++) { mat.uniforms.uL.value = l; t.generateMipmaps = l === LAYERS - 1; renderer.setRenderTarget(rt, l); renderer.render(scene, cam); }
  renderer.setRenderTarget(was); renderer.toneMapping = tone; mat.dispose(); quad.geometry.dispose();
  return t;
}

/** Pieces of GLSL other materials (ground, road) use to lay the same grain. */
export const GRAIN_AT = `
  uniform highp sampler2DArray uGrain;
  /** How a surface coordinate runs along the surface: x = towards larger c, in view space, per metre. */
  vec3 alongOf(float c, vec3 dpx, vec3 dpy, vec3 n) { vec3 a = cross(dpy, n), b = cross(n, dpx); float det = dot(dpx, a); return (a * dFdx(c) + b * dFdy(c)) * sign(det) / max(abs(det), 1e-9); }`;

const VERTEX_HEAD = `attribute vec4 aux; varying vec4 vPaint; varying vec4 vAux; varying vec3 vAt; varying vec3 vFace; varying vec2 vRun; uniform vec4 uHour;\n`;
/** Wind on whatever aux.z says is loose. Also used by the shadow and depth passes, so shadows move with the leaves. */
export const SWAY = `
  { vec3 root = vec3(0.0);
    #ifdef USE_INSTANCING
      root = instanceMatrix[3].xyz;
    #endif
    float t = uHour.w, a = aux.z * aux.z, k = root.x * 0.13 + root.z * 0.17 + position.x * 0.35 + position.z * 0.3;
    transformed += a * vec3(sin(t * 1.25 + k) * 0.34 + sin(t * 2.9 + k * 2.3) * 0.12, sin(t * 2.1 + k * 1.7) * 0.10, cos(t * 1.05 + k * 1.2) * 0.26 + sin(t * 3.3 + k * 3.1) * 0.08); }`;

/**
 * ctx: { hi: the better settings, env: picture for reflections, or null, grain: from grainTexture }.
 * options: side (THREE.DoubleSide for leaves), cut: leaves cut out of cards by their shape in uv.
 */
export function surfaceMaterial(ctx, { side = THREE.FrontSide } = {}) {
  const { hi } = ctx, mat = hi ? new THREE.MeshStandardMaterial({ side, envMap: ctx.env, envMapIntensity: 1 }) : new THREE.MeshLambertMaterial({ side });
  mat.userData.surface = true;
  const rows = (a, b) => TABLE.map((r) => `vec3(${[r[a], r[a + 1], r[a + 2]].map((v) => Number(v).toFixed(3)).join(',')})`).join(',');
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uGrain: { value: ctx.grain } });
    sh.vertexShader = VERTEX_HEAD + sh.vertexShader.replace('#include <color_vertex>', `
      vPaint = vec4(pow(color.rgb, vec3(2.2)), floor(color.a * 255.0 + 0.5)); vAux = aux; vAt = position; vFace = normal; vRun = uv;
      #ifdef USE_INSTANCING_COLOR
        vPaint.rgb *= mix(vec3(1.0), instanceColor.rgb, aux.y);
      #endif
      #ifdef USE_INSTANCING
        vAux.w = fract(aux.w + dot(floor(instanceMatrix[3].xz), vec2(0.1371, 0.3173)));
        vAt *= vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
      #endif`).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + SWAY);
    if (!/attribute vec4 color/.test(sh.vertexShader)) sh.vertexShader = 'attribute vec4 color;\n' + sh.vertexShader;
    sh.fragmentShader = `varying vec4 vPaint; varying vec4 vAux; varying vec3 vAt; varying vec3 vFace; varying vec2 vRun; uniform vec4 uHour; uniform float uWet;
      const vec3 SA[${TABLE.length}] = vec3[](${rows(0)}); const vec3 SB[${TABLE.length}] = vec3[](${rows(3)});
      ` + sh.fragmentShader.replace('#include <clipping_planes_pars_fragment>', `#include <clipping_planes_pars_fragment>
      ${GRAIN_AT}
      float hs(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 91.7); }
      vec3 glowOwn = vec3(0.0); float isGlass = 0.0;
      ${hi ? ROOMS : ''}`)
      .replace('#include <color_fragment>', `
        int kind = int(vPaint.a + 0.5); vec3 sa = SA[kind], sb = SB[kind]; diffuseColor = vec4(vPaint.rgb, 1.0);
        float hush = vAux.x; // how open to the sky
        vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition), flatN = normalize(cross(dpx, dpy));
        vec2 run = vRun; { vec2 w = fwidth(vRun); if (w.x + w.y < 1e-7) { vec3 a = abs(vFace); run = a.y > max(a.x, a.z) ? vAt.xz : a.x > a.z ? vAt.zy : vAt.xy; } }
        vec2 runX = dFdx(run), runY = dFdy(run); vec4 gr = texture(uGrain, vec3(run * sb.x, sa.z)); vec2 lean = gr.rg * 2.0 - 1.0;
        if (kind != ${S.ROOM} && kind != ${S.SIGN}) diffuseColor.rgb *= mix(1.0, gr.b * 2.0, kind == ${S.NEON} || kind == ${S.LAMP} ? 0.0 : 1.0);
        if (kind == ${S.ASPHALT}) diffuseColor.rgb *= 0.30 + 0.72 * textureGrad(uGrain, vec3(run.yx * 0.041, 1.0), runX.yx * 0.041, runY.yx * 0.041).b * 2.0; // worn and stained in broad patches, as the roads are
        vec3 aU = alongOf(run.x, dpx, dpy, flatN), aV = alongOf(run.y, dpx, dpy, flatN);`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = clamp(sa.x + (gr.a - 0.5) * 0.6, 0.03, 1.0);
        if (vFace.y > 0.9) { if (kind == ${S.STONE}) roughnessFactor = max(roughnessFactor, 0.80); float damp = uWet * ${DAMP('kind')} * smoothstep(0.25, 0.8, hush); roughnessFactor = min(roughnessFactor, mix(0.94, 0.10, damp)); diffuseColor.rgb *= 1.0 - 0.75 * damp; }`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = sa.y;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (sb.y > 0.0) normal = normalize(normal + (normalize(aU + 1e-9) * lean.x + normalize(aV + 1e-9) * lean.y) * sb.y * (gl_FrontFacing ? 1.0 : -1.0));
        if (kind == ${S.LEAF} && !gl_FrontFacing) normal = -normal; // a leaf is lit like the crown it belongs to, whichever side we see`)
      .replace('#include <emissivemap_fragment>', `
        float eve = uHour.z;
        if (kind == ${S.NEON}) { glowOwn = vPaint.rgb * mix(0.25, ${hi ? '5.0' : '1.3'}, eve); diffuseColor.rgb *= mix(0.8, 0.1, eve); }
        else if (kind == ${S.LAMP}) { glowOwn = vPaint.rgb * mix(0.22, ${hi ? '3.4' : '1.2'}, eve); }
        else if (kind == ${S.SIGN}) { glowOwn = vPaint.rgb * mix(0.10, 0.95, eve); }
        else if (kind == ${S.POOL}) {
          vec2 q = (cameraPosition + vAir).xz; float a = sin(q.x * 1.7 + uHour.w * 1.6 + 1.4 * sin(q.y * 1.3 - uHour.w)) * sin(q.y * 1.9 - uHour.w * 1.3 + 1.2 * sin(q.x * 1.1 + uHour.w * 0.7));
          diffuseColor.rgb *= 0.85 + 0.45 * smoothstep(0.35, 0.95, abs(a)); glowOwn = vPaint.rgb * eve * (0.9 + 0.5 * smoothstep(0.3, 0.95, abs(a))); isGlass = 0.5; normal = normalize(normal + (normalize(aU + 1e-9) * a + normalize(aV + 1e-9) * a) * 0.03);
        }
        else if (kind == ${S.GLASS}) { isGlass = 1.0; diffuseColor.rgb *= 0.35; }
        else if (kind == ${S.ROOM}) { isGlass = 1.0; ${hi ? 'glowOwn = room(vRun, aU, aV, flatN, vAux.w, eve, hush); diffuseColor.rgb = vec3(0.004);' : 'float on = step(0.45, hs(floor(vRun) + vAux.w * 91.0)); glowOwn = mix(vec3(0.05, 0.07, 0.09), vec3(1.0, 0.66, 0.34) * 0.8 * on, eve); diffuseColor.rgb = vec3(0.02);'} }
        else if (kind <= ${S.METAL} && eve > 0.0) glowOwn = diffuseColor.rgb * vec3(1.0, 0.76, 0.74) * 0.085 * eve * (1.0 - smoothstep(4.0, 30.0, cameraPosition.y + vAir.y)) * (1.0 - 0.75 * max(vFace.y, 0.0)); // what the street throws back up at the walls
        ${hi ? '' : `if (kind == ${S.LEAF} || kind == ${S.GRASS}) glowOwn = diffuseColor.rgb * vec3(0.60, 0.70, 0.88) * (0.17 * eve + 0.10 * uHour.y); // without soft light from the sky, green would go black after sunset`}
        totalEmissiveRadiance += glowOwn;`)
      .replace('#include <lights_fragment_begin>', `${hi ? 'if (isGlass > 0.0) material.specularColor = mix(material.specularColor, vec3(0.10, 0.11, 0.115), isGlass);' : ''}
        #include <lights_fragment_begin>
        #if NUM_DIR_LIGHTS > 0 && defined( USE_FOG )
          if (sb.z > 0.0) { // sunlight coming through a leaf or an awning
            vec3 toSun = normalize(directionalLights[0].direction); float through = max(-dot(geometryNormal, toSun), 0.0) + 0.25 * pow(max(dot(-geometryViewDir, toSun), 0.0), 6.0);
            reflectedLight.directDiffuse += diffuseColor.rgb * diffuseColor.rgb * vec3(2.3, 2.5, 1.0) * directionalLights[0].color * through * sb.z * 0.32 * sunLit;
          }
        #endif`)
      .replace('#include <aomap_fragment>', `
        float open = hush * hush * 0.35 + hush * 0.65; reflectedLight.indirectDiffuse *= open;
        reflectedLight.directDiffuse *= mix(0.55, 1.0, smoothstep(0.0, 0.45, hush));
        ${hi ? 'reflectedLight.indirectSpecular *= mix(open * open, 1.0, 0.15);' : ''}`)
      .replace('#include <envmap_fragment>', hi ? '#include <envmap_fragment>' : `
        if (isGlass > 0.0) { vec3 v = normalize(vViewPosition), ray = inverseTransformDirection(reflect(-v, normal), viewMatrix); float rim = pow(max(1.0 - abs(dot(normal, v)), 0.0), 4.0);
          outgoingLight = mix(outgoingLight, skyAt(ray, 2.0) * (ray.y > 0.0 ? 1.0 : 0.4), (0.16 + 0.7 * rim) * isGlass); }`);
    if (hi) sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n iblIrradiance = vec3(0.0);'); // the sky light above already is the soft light
  };
  mat.customProgramCacheKey = () => 'close-call-surface' + hi;
  return mat;
}

// A window bay with a room behind it that has walls, a floor, furniture and curtains, worked out from where you look through the glass.
const ROOMS = `
  vec3 room(vec2 uv, vec3 aU, vec3 aV, vec3 n, float seed, float eve, float open) {
    float lu = length(aU), lv = length(aV); vec2 cell = floor(uv), f = uv - cell, w = fwidth(uv);
    float a = hs(cell + seed * 57.0), b = hs(cell.yx * 1.7 + seed * 31.0 + 4.0), c = hs(cell + 19.0 + seed * 13.0), far = clamp(max(w.x, w.y) * 2.2 - 0.35, 0.0, 1.0);
    vec3 size = vec3(1.0 / max(lu, 1e-3), 1.0 / max(lv, 1e-3), 3.2 + 2.6 * b), d = normalize(-vViewPosition);
    vec3 r = vec3(dot(d, aU) / max(lu, 1e-3), dot(d, aV) / max(lv, 1e-3), max(abs(dot(d, n)), 0.02)), p = vec3(f * size.xy, 0.0);
    vec3 t3 = vec3(r.x > 0.0 ? size.x - p.x : p.x, r.y > 0.0 ? size.y - p.y : p.y, size.z) / max(abs(r), 1e-4); float t = min(t3.x, min(t3.y, t3.z)); vec3 q = p + r * t, k = q / size;
    vec3 wall = mix(vec3(0.80, 0.72, 0.62), mix(vec3(0.45, 0.62, 0.66), vec3(0.78, 0.50, 0.46), step(0.5, c)), step(0.62, a)), col;
    if (t == t3.y) col = r.y > 0.0 ? vec3(0.86) * (1.0 + 2.2 * smoothstep(0.22, 0.10, length(k.xz - vec2(0.5, 0.45)))) : mix(vec3(0.34, 0.22, 0.14), vec3(0.42, 0.40, 0.40), step(0.6, b)) * (0.85 + 0.15 * step(0.5, fract(q.z * 2.0 + floor(q.x * 3.0) * 0.5)));
    else if (t == t3.x) col = wall * 0.82;
    else { col = wall; vec2 e = abs(k.xy - vec2(0.32 + 0.36 * c, 0.62)); if (max(e.x * 1.4, e.y * 1.7) < 0.17) col = mix(vec3(0.12), vec3(0.75, 0.55, 0.35) * hs(floor(k.xy * 9.0) + a * 9.0), step(max(e.x * 1.4, e.y * 1.7), 0.15)); }
    { // a sofa or a table, as a flat shape half way in
      float z = size.z * 0.55, s = (z - p.z) / r.z; vec3 h = p + r * s; float x = h.x / size.x; if (s < t && h.y < size.y * (0.20 + 0.14 * b) && x > 0.12 + 0.2 * a && x < 0.62 + 0.3 * c) col = mix(vec3(0.16, 0.12, 0.10), vec3(0.42, 0.20, 0.22), step(0.5, b)) * (0.7 + 0.5 * h.y); }
    float on = step(0.42, a) * mix(0.55, 1.0, c); vec3 lamp = mix(vec3(1.0, 0.63, 0.30), b > 0.86 ? vec3(0.45, 0.65, 1.0) : vec3(1.0, 0.80, 0.56), b);
    vec3 day = uSide * 0.10 + mix(vec3(dot(skyAt(vec3(0.0, 1.0, 0.0), 6.0), vec3(0.3, 0.5, 0.2))) * vec3(1.06, 1.0, 0.92), skyAt(vec3(0.0, 1.0, 0.0), 6.0), 0.25) * 0.50 + 0.03; col *= mix(day * exp(-k.z * 1.9) * (0.35 + 0.65 * open), lamp * on * 1.55 * exp(-length((k - vec3(0.5, 0.85, 0.45)) * vec3(0.8, 0.7, 0.7))) * 1.5 + 0.012, eve);
    // curtains, or blinds part of the way down
    float drape = c < 0.72 ? 0.10 + 0.24 * fract(a * 7.0) : 0.0, side = min(f.x, 1.0 - f.x); vec3 cloth = mix(vec3(0.82, 0.78, 0.70), vec3(0.55, 0.62, 0.66), step(0.7, b)) * (0.72 + 0.28 * sin(f.x * 95.0));
    float shut = c >= 0.72 ? step(1.0 - 0.75 * fract(b * 5.0), f.y) : step(side, drape); if (c >= 0.72) cloth = vec3(0.80, 0.78, 0.72) * (0.70 + 0.30 * smoothstep(0.15, 0.4, abs(fract(f.y * size.y * 11.0) - 0.5)));
    vec3 veil = cloth * mix((day + 0.10) * 0.62 * open, lamp * on * 0.52 + 0.01, eve); col = mix(col, veil, shut);
    vec3 mean = mix(day * 0.24 * open, lamp * 0.40 * mix(on, 0.55, far), eve); return mix(col, mean, far);
  }`;

/** Collects flat faces of any material into one mesh for surfaceMaterial(). Colours are 0xrrggbb. */
export class Faces {
  constructor() { this.p = []; this.n = []; this.c = []; this.x = []; this.uv = []; this.i = []; }
  get size() { return this.p.length / 3; }
  v(x, y, z, nx, ny, nz, col, kind, u = 0, v = 0, ao = 1, tint = 0, sway = 0, seed = 0) {
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push((col >> 16) & 255, (col >> 8) & 255, col & 255, kind); this.x.push(ao * 255, tint * 255, sway * 255, seed * 255); this.uv.push(u, v);
    return this.p.length / 3 - 1;
  }
  /** Four corners, anticlockwise seen from the front. uv: [u0, v0, u1, v1] at corners a and c, in metres if left out. ao: one value or four. */
  quad(a, b, c, d, col, kind, { uv = null, ao = 1, tint = 0, seed = 0 } = {}) {
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let nx = e[1] * f[2] - e[2] * f[1], ny = e[2] * f[0] - e[0] * f[2], nz = e[0] * f[1] - e[1] * f[0]; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const [u0, v0, u1, v1] = uv || [0, 0, Math.hypot(...e), Math.hypot(...f)], A = Array.isArray(ao) ? ao : [ao, ao, ao, ao], k = this.size;
    this.v(...a, nx, ny, nz, col, kind, u0, v0, A[0], tint, 0, seed); this.v(...b, nx, ny, nz, col, kind, u1, v0, A[1], tint, 0, seed); this.v(...c, nx, ny, nz, col, kind, u1, v1, A[2], tint, 0, seed); this.v(...d, nx, ny, nz, col, kind, u0, v1, A[3], tint, 0, seed);
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  geometry() {
    const g = new THREE.BufferGeometry(), n = this.size;
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(this.c), 4, true)); g.setAttribute('aux', new THREE.BufferAttribute(new Uint8Array(this.x), 4, true));
    g.setIndex(n < 65536 ? new THREE.BufferAttribute(new Uint16Array(this.i), 1) : new THREE.BufferAttribute(new Uint32Array(this.i), 1)); g.computeBoundingSphere();
    return g;
  }
}
