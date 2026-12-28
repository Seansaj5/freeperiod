// The last step of every frame on the settings that render in high dynamic range: film curve, colour, a hint of lens.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { FILM, light } from './shade.js';

export class FilmPass extends Pass {
  constructor(sharp = 0) {
    super();
    this.u = { tDiffuse: { value: null }, uFilm: light.uFilm, uSharp: { value: sharp }, uT: { value: 0 } };
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: this.u, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse; uniform float uSharp, uT; ${FILM}
        void main(){
          vec2 px = 1.0 / vec2(textureSize(tDiffuse, 0)), q = vUv - 0.5;
          vec3 c = film(texture2D(tDiffuse, vUv).rgb);
          if (uSharp > 0.0) { // bring back the crispness that smoothing takes, without halos
            vec3 a = film(texture2D(tDiffuse, vUv + vec2(px.x, 0.0)).rgb), b = film(texture2D(tDiffuse, vUv - vec2(px.x, 0.0)).rgb), d = film(texture2D(tDiffuse, vUv + vec2(0.0, px.y)).rgb), e = film(texture2D(tDiffuse, vUv - vec2(0.0, px.y)).rgb);
            vec3 lo = min(c, min(min(a, b), min(d, e))), hi = max(c, max(max(a, b), max(d, e)));
            vec3 k = sqrt(clamp(min(lo, 1.0 - hi) / max(hi, 1e-3), 0.0, 1.0)) * -0.125 * uSharp;
            c = clamp((c + (a + b + d + e) * k) / (1.0 + 4.0 * k), 0.0, 1.0);
          }
          c *= 1.0 - smoothstep(0.30, 0.95, length(q * vec2(1.05, 0.9))) * 0.20;
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
          gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy + uT * 5.588, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0; // no bands in the sky
        }`,
    }));
  }
  render(renderer, writeBuffer, readBuffer, dt) {
    this.u.tDiffuse.value = readBuffer.texture; this.u.uT.value = (this.u.uT.value + 1) % 64;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.quad.render(renderer);
  }
  dispose() { this.quad.material.dispose(); this.quad.dispose(); }
}
