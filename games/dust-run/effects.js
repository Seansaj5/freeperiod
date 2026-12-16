import * as T from '../../lib/three.module.min.js';

function softDisc() {
  const c=document.createElement('canvas');
  c.width=c.height=64;
  const ctx=c.getContext('2d');
  const g=ctx.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'white');
  g.addColorStop(.62,'#ffffffdd');
  g.addColorStop(1,'#ffffff00');
  ctx.fillStyle=g;
  ctx.fillRect(0,0,64,64);
  return new T.CanvasTexture(c);
}

export function effects(scene,mobile) {
  const mask=softDisc();
  const shadows=Array.from({length:8},()=>{
    const mesh=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
      map:mask,transparent:true,depthWrite:false,color:0x552424,opacity:.48,polygonOffset:true,polygonOffsetFactor:-4
    }));
    const anchor=new T.Group();
    mesh.rotation.x=-Math.PI*.5;
    mesh.scale.set(1.9,3.95,1);
    anchor.add(mesh);
    anchor.material=mesh.material;
    scene.add(anchor);
    return anchor;
  });

  // Pool billowing clumps. The whole field renders in one batch.
  const count=mobile?94:178;
  const dust=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    color:0xffcd8c,map:mask,transparent:true,depthWrite:false,opacity:.31
  }),count);
  dust.frustumCulled=false;
  dust.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(dust);
  const point=new T.Object3D();
  const motes=Array.from({length:count},()=>({life:0}));
  let index=0;
  function puff(pos,b){
    const m=motes[index++%count],side=(Math.random()-.5)*.58;
    m.x=pos.x+.88*Math.sin(pos.yaw)+side;
    m.z=pos.z+.88*Math.cos(pos.yaw);
    m.y=pos.y+.15;
    m.dx=side*3;
    m.dy=.3+Math.random()*.72;
    m.size=(b.id?.54:.74)*(.75+Math.random()*.47);
    m.life=1;
  }
  function update(dt,camera,title) {
    let active=0;
    point.quaternion.copy(camera.quaternion);
    for(const m of motes){
      m.life=title?0:m.life-dt*1.65;
      if(m.life<=0) continue;
      m.x+=m.dx*dt;
      m.y+=m.dy*dt;
      point.position.set(m.x,m.y,m.z);
      point.scale.setScalar(m.size*Math.sin(2.85*m.life));
      point.updateMatrix();
      dust.setMatrixAt(active++,point.matrix);
    }
    dust.count=active;
    dust.instanceMatrix.needsUpdate=true;
  }
  return {shadows,puff,update};
}
