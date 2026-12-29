// The same picture for less work. shade.js says how light behaves; this file only leaves out sums whose result is nothing, or that
// a cheaper one gives just as well. Import it after shade.js has written its pieces and before anything is drawn.
import * as THREE from 'three';
import './shade.js';

const C = THREE.ShaderChunk;
const swap = (chunk, from, to) => { if (!C[chunk].includes(from)) throw new Error('thrift.js: ' + chunk + ' has changed'); C[chunk] = C[chunk].replaceAll(from, to); };

// ---- lamps that do not reach: seven of the nine lights stand somewhere else for most of the picture
swap('lights_pars_begin', 'light.color = pointLight.color;', 'if (pointLight.distance > 0.0 && lightDistance >= pointLight.distance) { light.color = vec3( 0.0 ); light.visible = false; return; }\n\t\tlight.color = pointLight.color;');
C.lights_fragment_begin = C.lights_fragment_begin.replace(/\n(\s*)RE_Direct\(/g, '\n$1if (directLight.visible) RE_Direct(');
swap('lights_physical_pars_fragment', 'vec3 irradiance = dotNL * directLight.color;', `vec3 irradiance = dotNL * directLight.color;
	#if !defined( USE_CLEARCOAT ) && !defined( USE_SHEEN )
		if (dotNL <= 0.0) return;
	#endif`);

// ---- the traced light: where all four samples lie on one surface, the chip's own filter mixes them in one go
swap('fog_pars_fragment', 'float sum = 0.0, best = -1.0; ivec2 pick = ivec2(b);', 'float sum = 0.0, least = 1.0;');
swap('fog_pars_fragment', `for (int i = 0; i < 4; i++) {
      ivec2 o = ivec2(i & 1, i >> 1), q = clamp(ivec2(b) + o, ivec2(0), ivec2(size) - 1);
      vec4 g = texelFetch(uLG, q, 0);
      vec2 w2 = mix(1.0 - f, f, vec2(o)); float w = w2.x * w2.y + 0.02;
      w *= exp(-abs(g.w - depth) / (0.012 * depth + 0.02)) * pow(clamp(dot(unfold(g.xy), n), 0.0, 1.0), 6.0) + 1e-5;`, `vec4 W = vec4((1.0 - f.x) * (1.0 - f.y), f.x * (1.0 - f.y), (1.0 - f.x) * f.y, f.x * f.y) + 0.02;
    for (int i = 0; i < 4; i++) {
      vec4 g = texelFetch(uLG, clamp(ivec2(b) + ivec2(i & 1, i >> 1), ivec2(0), ivec2(size) - 1), 0);
      float same = exp(-abs(g.w - depth) / (0.012 * depth + 0.02)) * pow(clamp(dot(unfold(g.xy), n), 0.0, 1.0), 6.0); least = min(least, same); W[i] *= same + 1e-5;
    }
    if (least > 0.55) { vec2 u = gl_FragCoord.xy * uLK.zw; lbLight = textureLod(uLB, u, 0.0); lbSun = textureLod(uLS, u, 0.0).r; if (uLK.y > 0.5) lbMirror = textureLod(uLR, u, 0.0); lbOn = 1.0; return; }
    for (int i = 0; i < 4; i++) {
      ivec2 q = clamp(ivec2(b) + ivec2(i & 1, i >> 1), ivec2(0), ivec2(size) - 1); float w = W[i];`);

// ---- reflections of the painted street behind the traced ones: only where the traced ones let them through
swap('lights_fragment_maps', 'radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );', `#if defined( USE_FOG ) && defined( OPAQUE )
			if (uLK.y < 0.5 || lbOn * lbMirror.a * (1.0 - smoothstep(0.55, 0.86, material.roughness)) < 0.996)
		#endif
		radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );`);
swap('lights_fragment_maps', 'clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );', `#if defined( USE_FOG ) && defined( OPAQUE )
			if (uLK.y < 0.5 || lbOn * lbMirror.a < 0.996)
		#endif
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );`);

// ---- shadows: five looks that all agree need no other four
swap('fog_pars_fragment', `float s = shadowTap(tile, c) * 0.2
        + (shadowTap(tile, c + vec3(o.x, o.w, 0.0)) + shadowTap(tile, c + vec3(o.z, o.x, 0.0)) + shadowTap(tile, c + vec3(o.y, o.z, 0.0)) + shadowTap(tile, c + vec3(o.w, o.y, 0.0))) * 0.12
        + (`, `float s = shadowTap(tile, c) * 0.2
        + (shadowTap(tile, c + vec3(o.x, o.w, 0.0)) + shadowTap(tile, c + vec3(o.z, o.x, 0.0)) + shadowTap(tile, c + vec3(o.y, o.z, 0.0)) + shadowTap(tile, c + vec3(o.w, o.y, 0.0))) * 0.12;
      if (s < 0.002 || s > 0.678) s /= 0.68; else s += (`);
