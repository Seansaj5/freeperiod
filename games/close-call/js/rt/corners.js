// Soft shadows in corners, under cars and between leaves, for the setting just below the ray tracer. Worked out from what the camera
// sees: the more of a surface's surroundings stand in front of it, the less light from the sky it gets.
import * as THREE from 'three';
import { light } from '../shade.js';
import { Facts, U, UNFOLD, flat, pass } from './view.js';

const PLACE = `precision highp float; in vec2 vUv; out vec4 o; uniform highp sampler2D uG; uniform vec3 uRight, uUp, uAhead; ${UNFOLD}
  vec3 placeAt(vec2 uv, float z) { vec2 c = uv * 2.0 - 1.0; return (uAhead + uRight * c.x + uUp * c.y) * z; }`;
const LOOK = `${PLACE} uniform float uSpan;
  void main() {
    ivec2 size = textureSize(uG, 0), at = ivec2(gl_FragCoord.xy); vec4 g = texelFetch(uG, at, 0); o = vec4(1.0); if (g.w <= 0.0 || g.w > 400.0) return;
    vec3 n = oct(g.xy), p = placeAt(vUv, g.w); float turn = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), sum = 0.0;
    for (int i = 0; i < 14; i++) {
      float reach = i < 7 ? 0.55 : 2.6, k = (float(i % 7) + 0.6) / 7.0, a = turn + float(i) * 2.39996, r = min(k * reach * uSpan / g.w, 0.22); vec2 uv = vUv + vec2(cos(a), sin(a) * float(size.x) / float(size.y)) * r; if (uv != clamp(uv, 0.0, 1.0)) continue;
      float z = texelFetch(uG, ivec2(uv * vec2(size)), 0).w; if (z <= 0.0) continue; vec3 v = placeAt(uv, z) - p; float d2 = dot(v, v), l = sqrt(d2);
      sum += max(dot(v, n) / max(l, 1e-3) - 0.10, 0.0) * smoothstep(reach * 1.6, reach * 0.4, l); }
    o = vec4(pow(clamp(1.0 - sum / 14.0 * 2.1, 0.0, 1.0), 1.25)); }`;
const BLUR = `${PLACE} uniform sampler2D uNew; uniform vec2 uStep;
  void main() { ivec2 at = ivec2(gl_FragCoord.xy), top = textureSize(uG, 0) - 1; vec4 g = texelFetch(uG, at, 0); float s = texelFetch(uNew, at, 0).a, w = 1.0; vec3 n = oct(g.xy);
    for (int i = -3; i <= 3; i++) { if (i == 0) continue; ivec2 t = clamp(at + ivec2(uStep) * i, ivec2(0), top); vec4 q = texelFetch(uG, t, 0); float k = exp(-abs(q.w - g.w) / (0.015 * g.w + 0.02)) * pow(max(dot(oct(q.xy), n), 0.0), 8.0); s += texelFetch(uNew, t, 0).a * k; w += k; } o = vec4(s / w); }`;

export class Corners {
  constructor(renderer, world) {
    this.r = renderer; this.facts = new Facts(world); this.size = new THREE.Vector2(); const V = this.V = { uG: U(), uRight: U(new THREE.Vector3()), uUp: U(new THREE.Vector3()), uAhead: U(new THREE.Vector3()) };
    this.look = pass({ ...V, uSpan: U(1) }, LOOK); this.blur = pass({ ...V, uNew: U(), uStep: U(new THREE.Vector2()) }, BLUR);
  }
  update(cam) {
    const { r, V } = this; if (this.picture) this.size.set(this.picture.width, this.picture.height); else r.getDrawingBufferSize(this.size); const W = Math.round(this.size.x / 2), H = Math.round(this.size.y / 2), K = light.uLK.value; K.set(0, 0, 1 / this.size.x, 1 / this.size.y);
    if (W !== this.W || H !== this.H) { this.W = W; this.H = H; for (const t of [this.g, this.a, this.b]) t?.dispose(); const rt = (type, depthBuffer) => new THREE.WebGLRenderTarget(W, H, { type, depthBuffer, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.g = rt(THREE.HalfFloatType, true); this.a = rt(THREE.UnsignedByteType, false); this.b = rt(THREE.UnsignedByteType, false); }
    this.facts.draw(r, cam, this.g); const t = Math.tan((cam.fov * Math.PI) / 360) / cam.zoom, e = cam.matrixWorld.elements, was = r.getRenderTarget(), tone = r.toneMapping; r.toneMapping = THREE.NoToneMapping;
    V.uG.value = this.g.texture; V.uRight.value.set(e[0], e[1], e[2]).multiplyScalar(t * cam.aspect); V.uUp.value.set(e[4], e[5], e[6]).multiplyScalar(t); V.uAhead.value.set(-e[8], -e[9], -e[10]); this.look.u.uSpan.value = 0.5 / (t * cam.aspect);
    const run = (p, to) => { r.setRenderTarget(to); r.render(p.s, flat); }; run(this.look, this.a); const b = this.blur.u; b.uNew.value = this.a.texture; b.uStep.value.set(1, 0); run(this.blur, this.b); b.uNew.value = this.b.texture; b.uStep.value.set(0, 1); run(this.blur, this.a);
    light.uLB.value = this.a.texture; light.uLS.value = this.a.texture; light.uLG.value = this.g.texture; K.x = 1; r.toneMapping = tone; r.setRenderTarget(was);
  }
  remember() {}
  off() { light.uLK.value.x = 0; }
}
