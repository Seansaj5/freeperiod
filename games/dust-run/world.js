import * as T from '../../lib/three.module.min.js';
import {arrival} from './world/camp.js';
import {breakable} from './world/sabotage.js';
import {obstacles,LENGTH,bridgeStart,bridgeEnd,targets} from './world/course.js';
import {Batch} from './world/batch.js';
import {fairground} from './world/festival.js';
import {settlement} from './world/settlement.js';
import {atmosphere} from './world/sky.js';
import {landscape} from './world/land.js';
import {flora,mesas,island,hazard,boat} from './world/props.js';
export {sample,terrain,obstacles,LENGTH,CAMP,targets,routeLane,checkpoints,split,bridgeStart,bridgeEnd} from './world/course.js';

function randomFor(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
}

export function createWorld(scene,{mobile=false,quality=1}={}){
  scene.background=new T.Color(0xffcda0);
  scene.fog=new T.Fog(0xffd1a6,18,245);
  const sun=new T.DirectionalLight(0xffe5c1,2.15);
  sun.position.set(-50,65,-30);
  scene.add(new T.HemisphereLight(0xfff7ee,0xf3bbcd,2.25),sun);
  const sky=atmosphere(scene,randomFor(11),mobile);
  const blocks=new Map(),camp=arrival(scene,randomFor(88));
  const boats=[[-23,-63,1.4],[54,-55,1.8],[48,-79,1.14],[108,-49,1.15],[156,-104,2.1],[307,-47,1.4]];
  function build(start){
    const rand=randomFor(672884+start);
    const chunk=new T.Group();
    const b=new Batch(), details=new Batch();
    const end=start+80;
    for(let s=start;s<end;s+=2){
      landscape(b,s,rand);
      if(s<bridgeStart||s>=bridgeEnd)flora(details,s,rand);
      if(s%6===0)island(b,s,rand);
      if(s%16===0)mesas(b,s,rand);
      fairground(chunk,details,s,rand);
      settlement(b,s,rand);
    }
    for(const o of obstacles)if(o.s>=start&&o.s<end)hazard(b,o);
    for(const v of boats)if(v[0]>=start&&v[0]<end)boat(b,...v);
    chunk.add(b.mesh());
    const near=details.mesh();
    chunk.add(near);
    const props=targets.filter(t=>t.s>=start&&t.s<end).map(t=>breakable(chunk,t));
    blocks.set(start,{chunk,near,props});
    scene.add(chunk);
  }
  function update(s,time,camera,broken=0,atCamp=false){
    camp(atCamp,time);
    sky(s,time);
    const start=Math.floor((s-125)/80)*80;
    for(let n=start;n<=Math.min(LENGTH+225,s+330);n+=80)if(!blocks.has(n))build(n);
    for(const [n,{chunk,near,props}] of blocks){
      // Keep a bounded stretch in memory even after a complete run. Only the
      // textured signs own their material; the vertex-color material is shared.
      if(n<start-80||n>s+420){
        scene.remove(chunk);
        for(const mesh of chunk.children){
          mesh.geometry.dispose();
          if(mesh.material.map){
            mesh.material.map.dispose();
            mesh.material.dispose();
          }
        }
        blocks.delete(n);
        continue;
      }
      for(const draw of props)draw(broken,time);
      chunk.visible=n+80>s-125&&n<s+290&&(!atCamp||n<0);
      near.visible=n+80>s-90&&n<s+(mobile||quality<.55?151:195);
    }
  }
  update(0,0);
  return {update};
}
