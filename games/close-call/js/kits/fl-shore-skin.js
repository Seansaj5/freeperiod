// What the glass and walls of Fort Lauderdale Beach do beyond js/surface.js: windows show the colour of their glass by day, and walls
// carry the light of the tubes near them by night (baked into aux.w by art/city_beach_kit.py, wash()).
import { S } from '../surface.js';

const WASH = [[1, 0.62, 0.30], [1, 0.10, 0.42], [0.08, 0.70, 1], [0.42, 0.18, 1], [0.10, 1, 0.55], [1, 0.34, 0.05], [0.95, 0.90, 0.85], [1, 0.06, 0.05]];

/** Teach the material of a Stock (west-stock.js). ctx: the Scenery. */
export function shoreSkin(m, ctx) {
  const base = m.onBeforeCompile, key = m.customProgramCacheKey(), rays = !!ctx.graphics.rays;
  m.onBeforeCompile = (sh, r) => {
    base(sh, r);
    sh.vertexShader = sh.vertexShader.replace('vAux.w = fract(aux.w + dot(floor(B[3]', `if (abs(vPaint.a - ${S.ROOM}.0) < 0.5) vAux.w = fract(aux.w + dot(floor(B[3]`);
    sh.fragmentShader = sh.fragmentShader.replace('totalEmissiveRadiance += glowOwn;', `
      if (kind < ${S.ROOM} || kind == ${S.FABRIC} || kind == ${S.TILES} || kind == ${S.LEAF} || kind == ${S.BARK} || kind >= ${S.RUBBER} && kind != ${S.POOL}) {
        const vec3 WASH[8] = vec3[](${WASH.map((c) => `vec3(${c.map((v) => v.toFixed(3)).join(',')})`).join(',')});
        float w = vAux.w * 255.0 + 0.004, h = floor(w / 32.0), k = clamp((w - h * 32.0) / 30.0, 0.0, 1.0);
        glowOwn += (diffuseColor.rgb + 0.012) * WASH[int(min(h, 7.0))] * k * k * eve * ${rays ? '1.1' : ctx.hi ? '1.8' : '1.1'};
      }
      if (kind == ${S.ROOM}) {
        ${ctx.hi ? `if (vAux.y > 0.5) { // from afar a wall of windows is one face: floors, the walls between the rooms, rooms that are dark
          vec2 f = fract(vRun), cell = floor(vRun); float b = hs(cell * 1.7 + 7.0 + vAux.w * 13.0), pane = step(0.09, min(f.x, 1.0 - f.x)) * step(0.16, f.y);
          glowOwn *= mix(pane, 0.6, clamp((fwidth(vRun.x) + fwidth(vRun.y)) * 1.2 - 0.25, 0.0, 1.0)) * mix(1.0, smoothstep(0.30, 1.0, b), eve); }` : `vec2 f = fract(vRun), cell = floor(vRun); float b = hs(cell * 1.7 + 7.0 + vAux.w * 13.0), blur = clamp(fwidth(vRun.x) * 3.0, 0.0, 1.0), pane = mix(step(0.07, min(f.x, 1.0 - f.x)) * step(0.10, f.y), 0.8, blur);
          glowOwn = mix(vec3(0.05, 0.07, 0.09), mix(vec3(1.0, 0.60, 0.28), vec3(0.72, 0.80, 0.92), step(0.82, b)) * (0.16 + 0.5 * b * b) * step(0.55, hs(cell + vAux.w * 91.0)), eve) * pane;`}
        glowOwn += vPaint.rgb * uHour.x * (0.42 + 0.30 * smoothstep(-0.2, 1.0, vFace.x + vFace.z)); // the tint of the glass with the sky in it
      }
      totalEmissiveRadiance += glowOwn;`);
  };
  m.customProgramCacheKey = () => key + 'shore' + rays;
  m.needsUpdate = true;
}
