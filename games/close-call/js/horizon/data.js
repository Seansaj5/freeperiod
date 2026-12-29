// What the far view needs from the server: which ground is taken, what the districts have built (art/horizon.bin.gz, made by
// surveying the finished map), and one sheet of small pictures of every model from all sides (art/horizon-*.webp).
import * as THREE from 'three';
import { survey } from './survey.js';

const V = 'h4', at = (f) => new URL(`../../art/${f}?v=${V}`, import.meta.url);

async function bytes(url) {
  const r = await fetch(url); if (!r.ok) throw Error('HTTP ' + r.status);
  let b = await r.arrayBuffer(); if (new Uint8Array(b)[0] === 31) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  return b;
}
export const loadSurvey = () => bytes(at('horizon.bin.gz')).then(survey);

/** The sheet as two textures: colours with what is there in alpha; lights with paint (below 0.5) or glass (above) in alpha. */
export async function loadPictures(renderer, half) {
  const frame = () => new Promise((r) => requestAnimationFrame(r)), plain = typeof createImageBitmap === 'function';
  const image = async (k) => { // unpacked beside the game where the browser can, not when it is first drawn
    const url = at(`horizon-${k}.webp`).href, t = plain ? new THREE.Texture(await fetch(url).then((r) => { if (!r.ok) throw Error('HTTP ' + r.status); return r.blob(); }).then((b) => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }))) : await new THREE.TextureLoader().loadAsync(url);
    t.needsUpdate = true; t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace; return t; };
  const [info, a, b, c] = await Promise.all([fetch(at('horizon.json')).then((r) => { if (!r.ok) throw Error('HTTP ' + r.status); return r.json(); }), image('a'), image('b'), image('c')]);
  for (const t of [a, b, c]) { await frame(); renderer.initTexture(t); }
  const k = half ? 0.5 : 1, quad = new THREE.PlaneGeometry(2, 2), cam = new THREE.Camera();
  const merge = async (code) => {
    await frame(); const was = renderer.getRenderTarget(), tone = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping;
    const rt = new THREE.WebGLRenderTarget(info.w * k, info.h * k, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: Math.min(4, renderer.capabilities.getMaxAnisotropy()) });
    const mat = new THREE.ShaderMaterial({ depthTest: false, uniforms: { a: { value: a }, b: { value: b }, c: { value: c } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: `uniform sampler2D a, b, c; varying vec2 v; void main(){ vec3 m = texture2D(c, v).rgb; gl_FragColor = ${code}; }` });
    renderer.setRenderTarget(rt); renderer.render(new THREE.Scene().add(new THREE.Mesh(quad, mat)), cam); mat.dispose(); renderer.setRenderTarget(was); renderer.toneMapping = tone; return rt;
  };
  const day = await merge('vec4(texture2D(a, v).rgb, m.r)'), night = await merge('vec4(texture2D(b, v).rgb, m.g > 0.5 ? 0.5 + 0.5 * m.g : 0.48 * m.b)');
  quad.dispose(); for (const t of [a, b, c]) { t.dispose(); t.image.close?.(); }
  return { day, night, w: info.w, h: info.h, models: info.models };
}
