// How light behaves everywhere: sun and its shadows, light from the sky, haze and film colour.
// Three.js builds every material from shared pieces of shader text. This file rewrites those pieces, so the whole city follows
// the same rules without each material knowing about them. Import it before anything is drawn.
import * as THREE from 'three';

const v3 = (x = 0, y = 0, z = 0) => ({ value: new THREE.Vector3(x, y, z) });
/** Values every material reads. The world sets them once a frame. */
export const light = {
  uSkyMap: { value: null }, // the sky as a picture, see SKY_AT
  uSunW: v3(0, 1, 0), // towards the light that casts the shadows: the sun, or the moon at night
  uAirSun: v3(), // colour of haze lit by the sun
  uAir: { value: new THREE.Vector4(0.00042, 0.012, 1, 1) }, // haze per metre, how fast it thins with height, brightness of the far haze, 1 = on
  uSide: v3(), // extra sky light from the side the sun is on
  uHour: { value: new THREE.Vector4(1, 0, 0, 0) }, // day, dusk, how far the street lights are on, seconds
  uWet: { value: 0 }, // rain on everything that lies open to the sky, 0..1
  uFilm: { value: new THREE.Vector4(1, 1, 0, 0) }, // exposure, saturation, warmth, how deep the blacks go
  // shadows: four square maps in one picture
  // without shadows (Low) there must still be a depth picture to read: some browsers draw nothing when it is missing
  uShadow: { value: Object.assign(new THREE.DepthTexture(1, 1, THREE.UnsignedIntType), { compareFunction: THREE.LessEqualCompare, needsUpdate: true }) },
  uShadowM: { value: [0, 1, 2, 3].map(() => new THREE.Matrix4()) },
  uShadowK: { value: new THREE.Vector4(0, 1, 0, 0) }, // maps in use, strength, size of a map pixel, softness
  uShadowS: { value: new THREE.Vector4(1, 1, 1, 1) }, // metres a pixel covers in each map
  uShadowT: { value: new THREE.Vector2(0.5, 0.5) }, // share of the picture one map takes
  // what the ray tracer or the ambient occlusion pass found for this frame, seen from the camera
  uLB: { value: null }, uLS: { value: null }, uLR: { value: null }, uLG: { value: null },
  uLK: { value: new THREE.Vector4(0, 0, 1, 1) }, // 0 off, 1 occlusion, 2 traced light; reflections on; 1 / size of the canvas
};

/** The sky picture: across = compass direction, up = height above the horizon with more room near the bottom. */
export const SKY_AT = `
  uniform sampler2D uSkyMap;
  vec3 skyAt(vec3 d, float lod) {
    float v = sqrt(clamp(asin(clamp(d.y, 0.0, 1.0)) / 1.5707963, 0.0, 1.0));
    return textureLod(uSkyMap, vec2(atan(d.x, d.z) * 0.15915494 + 0.5, v * 0.992 + 0.004), lod).rgb;
  }`;

/** Film: a soft shoulder so bright things keep their colour, a little contrast, warm lights and cool shadows. */
export const FILM = `
  uniform vec4 uFilm;
  vec3 film(vec3 c) {
    c = max(c * uFilm.x, 0.0);
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c = max(mix(vec3(l), c, uFilm.y), 0.0);
    c *= mix(vec3(0.965, 0.99, 1.06), vec3(1.035, 1.0, 0.955), smoothstep(0.02, 0.9, l) * 0.9 + uFilm.z);
    vec3 m = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14);
    float p = max(m.r, max(m.g, m.b)); // very bright neon turns pale at its core, not at its edge
    m = mix(m, vec3(p), smoothstep(0.92, 1.35, p) * 0.5);
    return clamp(m - uFilm.w * (1.0 - m) * (1.0 - m), 0.0, 1.0);
  }`;

export const SHADOW = `
  uniform highp sampler2DShadow uShadow; uniform mat4 uShadowM[4]; uniform vec4 uShadowK, uShadowS; uniform vec2 uShadowT;
  float shadowTap(vec2 tile, vec3 c) { return texture(uShadow, vec3((tile + clamp(c.xy, 0.004, 0.996)) * uShadowT, c.z)); }
  /** 1 = in the sun. w: a point in the world, n: the way its surface faces. */
  float sunShade(vec3 w, vec3 n) {
    if (uShadowK.x < 0.5) return 1.0;
    float facing = clamp(dot(n, uSunW), 0.0, 1.0), lit = 1.0; int maps = int(uShadowK.x + 0.5);
    for (int i = 0; i < maps; i++) {
      vec3 at = w + n * uShadowS[i] * (1.1 + 2.2 * (1.0 - facing));
      vec3 c = (uShadowM[i] * vec4(at, 1.0)).xyz;
      vec2 e = abs(c.xy - 0.5); float edge = max(e.x, e.y);
      if (edge > 0.494 || c.z > 0.999) continue;
      vec2 tile = vec2(float(i & 1), float(i >> 1)); float r = uShadowK.z * uShadowK.w;
      vec4 o = vec4(-1.0, 1.0, 0.36, -0.36) * r;
      float s = shadowTap(tile, c) * 0.2
        + (shadowTap(tile, c + vec3(o.x, o.w, 0.0)) + shadowTap(tile, c + vec3(o.z, o.x, 0.0)) + shadowTap(tile, c + vec3(o.y, o.z, 0.0)) + shadowTap(tile, c + vec3(o.w, o.y, 0.0))) * 0.12
        + (shadowTap(tile, c + vec3(o.x, o.y, 0.0) * 0.62) + shadowTap(tile, c + vec3(o.y, o.x, 0.0) * 0.62) + shadowTap(tile, c + vec3(o.x, o.x, 0.0) * 0.62) + shadowTap(tile, c + vec3(o.y, o.y, 0.0) * 0.62)) * 0.08;
      float last = i == maps - 1 ? smoothstep(0.40, 0.49, edge) : 0.0; // the widest map fades out at its rim
      lit = mix(s, 1.0, last); break;
    }
    return mix(1.0, lit, uShadowK.y);
  }`;

/** Haze between the eye and a point v metres away (a vector in world directions). far: where the world ends. */
export const AIR = `
  uniform vec4 uAir; uniform vec3 uAirSun;
  float hazeOver(vec3 v, float eye, float far) {
    float d = length(v), k = uAir.y, dy = v.y * k;
    float thin = abs(dy) < 1e-3 ? 1.0 : (1.0 - exp(-dy)) / dy;
    float f = 1.0 - exp(-uAir.x * d * thin * exp(-max(eye, 0.0) * k));
    // the ground ends at far and must be hidden there; what stands tall behind it may show through the haze
    return max(f, smoothstep(far * 0.66, far * 0.985, length(v.xz)) * pow(1.0 - smoothstep(4.0, 150.0, eye + v.y), 0.6));
  }
  vec3 airColour(vec3 v) {
    vec3 r = normalize(v); float s = max(dot(r, uSunW), 0.0);
    vec3 far = skyAt(normalize(vec3(r.x, max(r.y, 0.0) + 0.012, r.z)), 3.0) * uAir.z;
    return far + uAirSun * (0.10 * s * s + 0.42 * pow(s, 9.0));
  }`;

const C = THREE.ShaderChunk;
const swap = (chunk, from, to) => { if (!C[chunk].includes(from)) throw new Error('shade.js: three.js changed ' + chunk); C[chunk] = C[chunk].replace(from, to); };

// ---- the vector from the eye to the point, for haze and shadows
C.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vAir;\n#endif';
C.fog_vertex = '#ifdef USE_FOG\n vFogDepth = -mvPosition.z; vAir = (vec4(mvPosition.xyz, 0.0) * viewMatrix).xyz;\n#endif';
C.fog_pars_fragment = `#ifdef USE_FOG
  uniform vec3 fogColor; uniform float fogNear, fogFar; varying float vFogDepth; varying vec3 vAir;
  uniform vec3 uSunW, uSide;
  ${SKY_AT} ${AIR} ${SHADOW}
  uniform sampler2D uLB, uLS, uLR; uniform highp sampler2D uLG; uniform vec4 uLK;
  float sunLit = 1.0; // how much of the sun reaches this point, once the lights have been added up
  vec4 lbLight = vec4(0.0); float lbSun = 1.0, lbOn = 0.0; vec4 lbMirror = vec4(0.0);
  vec3 unfold(vec2 e) { vec3 v = vec3(e, 1.0 - abs(e.x) - abs(e.y)); if (v.z < 0.0) v.xy = (1.0 - abs(v.yx)) * vec2(v.x >= 0.0 ? 1.0 : -1.0, v.y >= 0.0 ? 1.0 : -1.0); return normalize(v); }
  /** Read this frame's traced light from the half-size pictures, taking only samples that lie on the same surface. */
  void readLight(vec3 n, float depth) {
    if (uLK.x < 0.5) return;
    depth = max(depth, 0.05); // at the edge of a triangle MSAA reads it from just outside, where it can fall behind the eye
    vec2 size = vec2(textureSize(uLG, 0)), at = gl_FragCoord.xy * uLK.zw * size - 0.5, b = floor(at), f = at - b;
    float sum = 0.0, best = -1.0; ivec2 pick = ivec2(b);
    for (int i = 0; i < 4; i++) {
      ivec2 o = ivec2(i & 1, i >> 1), q = clamp(ivec2(b) + o, ivec2(0), ivec2(size) - 1);
      vec4 g = texelFetch(uLG, q, 0);
      vec2 w2 = mix(1.0 - f, f, vec2(o)); float w = w2.x * w2.y + 0.02;
      w *= exp(-abs(g.w - depth) / (0.012 * depth + 0.02)) * pow(clamp(dot(unfold(g.xy), n), 0.0, 1.0), 6.0) + 1e-5;
      lbLight += texelFetch(uLB, q, 0) * w; lbSun += (texelFetch(uLS, q, 0).r - lbSun) * w / (sum + w);
      if (uLK.y > 0.5) lbMirror += texelFetch(uLR, q, 0) * w;
      sum += w;
    }
    lbLight /= sum; lbMirror /= sum; lbOn = smoothstep(2e-5, 4e-3, sum);
  }
#endif`;
// Haze goes on before the film curve, in light rather than in screen colour. Every lit material has this piece.
C.fog_fragment = '';
C.tonemapping_fragment = `
  #ifdef USE_FOG
    gl_FragColor.rgb = mix(gl_FragColor.rgb, airColour(vAir), hazeOver(vAir, cameraPosition.y, fogFar) * uAir.w);
  #endif
  gl_FragColor = clamp(gl_FragColor, 0.0, 6e4); // one pixel that is not a number would grow into a black square in the glow (film.js: BROKEN is the net below)
  #if defined( TONE_MAPPING )
    gl_FragColor.rgb = toneMapping(gl_FragColor.rgb);
  #endif`;
swap('tonemapping_pars_fragment', 'vec3 CustomToneMapping( vec3 color ) { return color; }', `${FILM}\nvec3 CustomToneMapping( vec3 color ) { return film(color); }`);

// ---- the sun: the first directional light, shaded by the maps above or by traced rays
{
  const from = C.lights_fragment_begin, a = from.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), b = from.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )');
  if (a < 0 || b < 0) throw new Error('shade.js: three.js changed lights_fragment_begin');
  C.lights_fragment_begin = from.slice(0, a) + `
  #ifdef USE_FOG
    vec3 worldN = inverseTransformDirection(geometryNormal, viewMatrix);
    #ifdef OPAQUE
      readLight(worldN, vFogDepth);
    #endif
  #endif
  #if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
    DirectionalLight directionalLight;
    #pragma unroll_loop_start
    for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
      directionalLight = directionalLights[ i ];
      getDirectionalLightInfo( directionalLight, directLight );
      #if defined( USE_FOG ) && UNROLLED_LOOP_INDEX == 0
        { float s = sunShade(cameraPosition + vAir, worldN); sunLit = mix(s, min(s + 0.35, lbSun), lbOn * step(1.5, uLK.x)); directLight.color *= sunLit; }
      #endif
      RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
    }
    #pragma unroll_loop_end
  #endif
  ` + from.slice(b);
  // sky light: brighter from the side the sun is on, and shut out of corners when we know them
  swap('lights_fragment_begin', '#if defined( RE_IndirectSpecular )', `
  #if defined( USE_FOG ) && defined( RE_IndirectDiffuse )
    { float q = 0.5 + 0.5 * dot(worldN, normalize(vec3(uSunW.x, 0.25, uSunW.z))); irradiance += uSide * q * q; }
    #ifdef OPAQUE
      if (uLK.x > 1.5) irradiance = mix(irradiance, lbLight.rgb, lbOn);
      else if (uLK.x > 0.5) irradiance *= mix(1.0, lbLight.a, lbOn);
    #endif
  #endif
  #if defined( RE_IndirectSpecular )`);
}
// shine can overshoot by thousands on the rim of a small thing, where it is worked out just outside its triangle
swap('opaque_fragment', 'gl_FragColor = vec4( outgoingLight, diffuseColor.a );', 'gl_FragColor = vec4( min( outgoingLight, vec3( 48.0 ) ), diffuseColor.a );');
// traced reflections take the place of the sky picture on smooth surfaces
swap('lights_fragment_maps', 'radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );', `radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
		#if defined( USE_FOG ) && defined( OPAQUE )
			if (uLK.y > 0.5) radiance = mix(radiance, lbMirror.rgb, lbOn * lbMirror.a * (1.0 - smoothstep(0.55, 0.86, material.roughness)));
			else if (uLK.x > 0.5) radiance *= mix(1.0, lbLight.a, lbOn * 0.7);
		#endif`);
swap('lights_fragment_maps', 'clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );', `clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
		#if defined( USE_FOG ) && defined( OPAQUE )
			if (uLK.y > 0.5) clearcoatRadiance = mix(clearcoatRadiance, lbMirror.rgb, lbOn * lbMirror.a);
		#endif`);

// ---- hand the shared values to every material, also to those with their own onBeforeCompile
function share(shader) {
  for (const k in light) shader.uniforms[k] = light[k];
  // hand-written materials that only had haze: give them the piece that carries it now
  if (shader.fragmentShader.includes('#include <fog_fragment>') && !shader.fragmentShader.includes('#include <tonemapping_fragment>')) {
    const at = shader.fragmentShader.includes('#include <colorspace_fragment>') ? '#include <colorspace_fragment>' : '#include <fog_fragment>';
    shader.fragmentShader = shader.fragmentShader.replace(at, '#include <tonemapping_fragment>\n' + at);
  }
}
const base = function (shader) { share(shader); }, OWN = Symbol('own shader patch');
Object.defineProperty(THREE.Material.prototype, 'onBeforeCompile', {
  configurable: true,
  get() { return this[OWN] || base; },
  set(fn) {
    const both = function (shader, renderer) { share(shader); fn.call(this, shader, renderer); };
    both.toString = () => fn.toString(); // three.js tells materials apart by this text
    this[OWN] = both;
  },
});
