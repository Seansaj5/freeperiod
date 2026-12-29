// The lightweight geometry is always available, even on a slow connection.
// Blender meshes are shared across all scene chunks and arrive asynchronously.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const library = new Map();
export const loaded = load().catch(error => {
  console.warn('Using the lightweight scenery library.',error);
  return false;
});

async function load() {
  const response = await fetch(new URL('../art/miami.glb.gz?v=props1',import.meta.url));
  if (!response.ok) throw Error('Scenery HTTP '+response.status);
  let bytes = await response.arrayBuffer();
  // Some static hosts already remove gzip content encoding.
  if (new Uint8Array(bytes)[0] === 31) {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    bytes = await new Response(stream).arrayBuffer();
  }
  const { scene } = await new GLTFLoader().parseAsync(bytes,'');
  scene.traverse(obj => {
    if (!obj.isMesh) return;
    const geo = obj.geometry;
    if (!geo.index || geo.attributes.color?.itemSize !== 4) throw Error('Invalid prop '+obj.name);
    geo.computeBoundingSphere();
    library.set(obj.name,geo);
    obj.material.dispose();
  });
  return true;
}

// Blender exports linear vertex colour with one spare channel. Separate
// glass, painted surfaces and LEDs without splitting meshes into draw calls.
export function propMaterial({ uTop, uGlow }) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors:true,side:THREE.DoubleSide });
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { uTop, uGlow });
    shader.fragmentShader = 'uniform vec3 uTop, uGlow;\n' + shader.fragmentShader.replace('#include <opaque_fragment>',`
      if ( vColor.a < 0.25 ) {
        outgoingLight = diffuseColor.rgb * 1.72;
      } else if ( vColor.a < 0.75 ) {
        vec3 reflected = inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
        float rim = pow(max(1.0-abs(dot(normal,normalize(vViewPosition))),0.0),3.0);
        vec3 sky = mix(uTop, uGlow,exp(-abs(reflected.y-0.04)*8.0));
        outgoingLight = diffuseColor.rgb * 0.78 + sky*(0.42+0.54*rim);
      } else {
        outgoingLight += diffuseColor.rgb * 0.125;
      }
      diffuseColor.a = 1.0;
      #include <opaque_fragment>`);
  };
  return mat;
}
