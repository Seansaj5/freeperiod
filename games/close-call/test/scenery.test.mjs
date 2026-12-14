// Run against the same Three.js and the same asset as the deployed game.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { gunzipSync } from 'node:zlib';

registerHooks({resolve(spec,ctx,next) {
  return spec==='three' ? {url:new URL('../../../lib/three.module.min.js',import.meta.url).href, shortCircuit:true} : next(spec,ctx);
}});
const THREE=await import('three');
const {GLTFLoader}=await import('../../../lib/addons/loaders/GLTFLoader.js');
const {Pool}=await import('../js/gfx.js');
const {building}=await import('../js/architecture.js');

const { GRAPHICS, qualityId, renderScale } = await import('../js/graphics.js');

test('the Graphics buttons expose every render preset in increasing order', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const ids = [...html.matchAll(/data-q="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(ids, ['low', 'medium', 'high', 'extreme', 'blackwell']);
  assert.deepEqual(ids, Object.keys(GRAPHICS));
  for (const [i, id] of ids.entries()) {
    const preset = GRAPHICS[id];
    assert.equal(qualityId(id, true), id);
    assert.equal(renderScale(preset, 3, 1280, 720), preset.maxScale);
    if (i === 0) continue;
    const previous = GRAPHICS[ids[i - 1]];
    assert.ok(preset.trafficDistance > previous.trafficDistance);
    assert.ok(preset.sceneryScale > previous.sceneryScale);
    assert.ok(preset.mirrorHeight > previous.mirrorHeight);
  }
  assert.equal(qualityId('unsupported', true), 'low');
  assert.equal(qualityId(undefined, false), 'high');
  assert.equal(renderScale(GRAPHICS.blackwell, 2, 3840, 2160), 1);
});

function checkBuffer(geo,name) {
  const {position,normal,color}=geo.attributes;
  assert.ok(position.count>0 && normal.count===position.count && color.count===position.count,name);
  assert.ok(geo.index.count>0 && geo.index.count%3===0,name);
  for (const attr of Object.values(geo.attributes)) assert.ok(attr.array.every(Number.isFinite),name);
  assert.ok(geo.index.array.every(i=>i<position.count),name);
}

test('Blender scenery exports all shared meshes with normals, indexed triangles and surface classes',async()=>{
  const packed=readFileSync(new URL('../art/miami.glb.gz',import.meta.url));
  const glb=gunzipSync(packed);
  const {scene}=await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.length),'');
  const names=['Bench','Bollard','Cab','Crane','Flamingo','Lamp','Launch','Lifeguard','Liner',
    'Metromover','Palm','Parasol','Planter','Rim','Signals','Tender','Villa','Yacht'];
  const found=[],classes=new Set();
  scene.traverse(obj=>{
    if (!obj.isMesh) return;
    const g=obj.geometry;
    checkBuffer(g,obj.name);
    found.push(obj.name);
    const color=g.attributes.color;
    assert.equal(color.itemSize,4);
    for (let i=0;i<color.count;i++) classes.add(Math.round(2*color.getW(i)));
  });
  assert.deepEqual(found.sort(),names.sort());
  assert.deepEqual(classes,new Set([0,1,2]));
});

test('both hotel profiles and all three towers have distinct shells and aligned surface data',()=>{
  const sizes=new Set();
  for (const hotel of [true,false]) for (let style=0;style<(hotel?2:3);style++) {
    const [shell,lit]=building(style,hotel);
    checkBuffer(shell,'facade');
    checkBuffer(lit,'neon');
    sizes.add(shell.index.count);
    const {uv,position}=shell.attributes;
    assert.equal(uv.count,position.count);
    assert.ok(uv.array.some(x=>x<0));
    assert.ok(uv.array.some(x=>x>0));
  }
  assert.equal(sizes.size,5);
});

test('the scenery pools compact empty slots and preserve per-instance tints across detail changes',()=>{
  const group=new THREE.Group(), material=new THREE.MeshBasicMaterial();
  const pool=new Pool(group,new THREE.BoxGeometry(),material,3,true);
  const origin=new THREE.Vector3(), forward=new THREE.Vector3(0,0,1);
  pool.add(2,0,0,33,0,1,1,1,0,0xff0000);
  pool.add(4,0,0,90,0,1,1,1,0,0x00ff00);
  pool.update(origin,forward);
  assert.equal(pool.m.count,2);
  pool.detail(new THREE.SphereGeometry(),material,50);
  pool.update(origin,forward);
  assert.equal(pool.m.count,1);
  assert.equal(pool.near.count,1);
  const tint=new THREE.Color();
  pool.near.getColorAt(0,tint);
  assert.equal(tint.getHex(),0xff0000);
  pool.clear(2);
  pool.update(origin,forward);
  assert.equal(pool.near.count,0);
  assert.equal(pool.m.count,1);
  pool.update(new THREE.Vector3(0,0,71),forward);
  assert.equal(pool.near.count,1);
  assert.equal(pool.m.count,0);
  pool.near.getColorAt(0,tint);
  assert.equal(tint.getHex(),0x00ff00);
  pool.dispose();
  assert.equal(group.children.length,0);
});

test('the waterfront has solid facades, roofs and room coordinates for three silhouettes',async()=>{
  const {waterfrontBlock}=await import('../js/waterfront.js');
  const shapes=new Set();
  for (let style=0;style<3;style++) {
    const geo=waterfrontBlock(style);
    geo.computeBoundingBox();
    assert.ok(geo.boundingBox.min.y<0 && geo.boundingBox.max.y>60);
    shapes.add(geo.boundingBox.max.y+geo.attributes.position.count);
    for(const a of Object.values(geo.attributes)) assert.ok(a.array.every(Number.isFinite));
    assert.equal(geo.attributes.uv.count,geo.attributes.position.count);
    assert.ok(geo.attributes.uv.array.some(x=>x>1));
    geo.dispose();
  }
  assert.equal(shapes.size,3);
});

test('every traffic type has a rolling chassis, glass, paint and functioning lights',async()=>{
  const {trafficGeometry,distantGeometry}=await import('../js/models.js');
  const {KINDS}=await import('../js/traffic.js');
  for(const kind of KINDS) {
    const car=trafficGeometry(kind.id,true);
    assert.equal(car.wheel.at.length,({moto:2,truck:6,semi:10})[kind.id] || 4,kind.id);
    for (const [x,y,z] of car.wheel.at) {
      assert.ok(Math.abs(x)<kind.hw && Math.abs(z)<kind.hl);
      assert.equal(y,car.wheel.r);
    }
    for(const g of [...car.parts,car.head,car.tail,car.wheel.geometry]) {
      assert.ok(g && g.attributes.position.count>0,kind.id);
      for(const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite),kind.id);
    }
  }
  for (const profile of ['low','tall','box','bike']) {
    const {body,lights}=distantGeometry(profile);
    assert.ok(body.attributes.position.count>100 && lights.attributes.position.count>0);
  }
});
