import * as T from '../../lib/three.module.min.js';
import {createFighter} from './rider.js';

const {sin,cos,PI}=Math;
const outfits=[
  {seed:2,hat:0x442638,shirt:0xa33735,skin:0xd38b54,hair:0x512629,scarf:0xffb229},
  {seed:5,hat:0xb0544d,shirt:0x443365,skin:0xb97446,hair:0x25142b,scarf:0xff6331},
  {seed:4,hat:0x472023,shirt:0xcc6427,skin:0xf3af85,hair:0x9b4f2f,scarf:0xff3563},
];
const colors={
  win:[0xffc82b,0xff6e23,0xffffac],hit:[0xffecac,0xffb326,0xffffff],
  block:[0xa0ffff,0x26cadf,0xfffcda],hurt:[0xff712d,0xdc3222,0xffd181],
  miss:[0xfff4ce,0xffc65d],pop:[0x26ead4,0xff4a5f,0xffb82e,0xfffbd9,0x9959f6],
};

function batch(group,geometry,count,transparent=false){
  const mat=new T.MeshBasicMaterial({transparent,opacity:transparent?.31:1,depthWrite:!transparent});
  const mesh=new T.InstancedMesh(geometry,mat,count);
  mesh.frustumCulled=false;
  mesh.count=0;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  group.add(mesh);
  const node=new T.Object3D(),tint=new T.Color();
  return {
    reset(){mesh.count=0},
    add(x,y,z,sx,sy,sz,color,rx=0,ry=0,rz=0){
      if(mesh.count===count)return;
      node.position.set(x,y,z);
      node.rotation.set(rx,ry,rz,'YXZ');
      node.scale.set(sx,sy,sz);
      node.updateMatrix();
      mesh.setMatrixAt(mesh.count,node.matrix);
      mesh.setColorAt(mesh.count++,tint.setHex(color));
    },
    flush(){
      mesh.visible=mesh.count>0;
      if(!mesh.visible)return;
      mesh.instanceMatrix.needsUpdate=true;
      mesh.instanceColor.needsUpdate=true;
    },
    dispose(){mesh.dispose();geometry.dispose();mat.dispose()},
  };
}

// The four characters are pooled for the whole race. Each effect type shares
// its geometry, including the in-world health bars and their windup signals.
export function actionView(scene,stage,playerRig){
  const group=new T.Group();
  group.visible=false;
  scene.add(group);
  const player=createFighter(),crew=outfits.map(createFighter);
  for(const actor of [player,...crew])group.add(actor.root);
  const boxes=batch(group,new T.BoxGeometry(),280);
  const rings=batch(group,new T.RingGeometry(.925,1,32).rotateX(-PI/2),16);
  const shadows=batch(group,new T.CircleGeometry(1,20).rotateX(-PI/2),6,true);
  const effects=[];
  let phase=0,opacity=1;
  function ground(a){
    const point=stage.sample(a.s,a.lane);
    // Characters vault low hurdles automatically while the rider is on foot.
    for(const o of stage.obstacles){
      const gap=Math.abs(o.s-a.s);
      if(gap>1.47)continue;
      const edge=Math.abs(o.lane-a.lane)-o.w*.5;
      const t=Math.max(0,Math.min(1,1.47-gap,1.21-edge));
      point.y+=o.h*t*t*(3-2*t);
      break;
    }
    return point;
  }

  function burst(a,kind){
    const pos=ground(a);
    const length=kind==='pop'?.64:kind==='win'?.57:.3;
    effects.push({...pos,kind,length,time:0});
  }
  function trail(a,b,foot){
    const start=ground(a),end=ground(b);
    start.y+=foot?1.37:2.65;
    end.y+=b.y??1.37;
    effects.push({...start,end,kind:'trail',length:.17,time:0});
  }
  function particles(dt){
    for(let i=effects.length-1;i>=0;i--){
      const e=effects[i];
      const t=(e.time+=dt)/e.length;
      if(t>=1){effects.splice(i,1);continue}
      const {x,y,z,kind}=e;
      if(kind==='trail'){
        const dest=e.end;
        for(let j=0;j<28;j++){
          const f=(j+1)/28;
          const size=(1-t)*(.063+.046*(j%3));
          boxes.add(x+(dest.x-x)*f,y+(dest.y-y)*f,z+(dest.z-z)*f,
            size,size*1.27,size,j%3===2?0xfff9a2:0xffa323,0,t*3,.785);
        }
        continue;
      }
      const pop=kind==='pop',win=kind==='win';
      const palette=colors[kind];
      const n=pop?54:win?28:11;
      for(let j=0;j<n;j++){
        const a=2.4*j+t;
        const f=1-(1-t)*(1-t);
        const r=(.31+f*(pop?5.4:win?1.64:.84))*(.59+.14*(j%4));
        const h=(pop?.48:1.14)+(pop?3.1:win?2.32:1.12)*sin(PI*t)*(.26+.19*(j%6));
        const k=(pop?.22:win?.16:.139)*(1-t);
        boxes.add(x+r*cos(a),y+h,z+r*sin(a),k,k*(j%2?1:2.45),k,
          palette[j%palette.length],j+a*5,a,a);
      }
      if(pop||win||kind==='block'){
        const r=.48+(pop?5.36:1.35)*Math.sqrt(t);
        rings.add(x,y+.094,z,r,1,r,palette[0],e.pitch,e.yaw);
        if(pop)rings.add(x,y+.17,z,r*.92,1,r*.92,palette[2],e.pitch,e.yaw);
      }
    }
  }

  function marker(a,pos,yaw,foot){
    const {x,y,z,pitch}=pos;
    const wind=a.warning>0;
    const color=wind?0xff5129:a.guard?0x4dfcf1:a.hurt?0xfff2d1:0xffac28;
    if(!foot){
      boxes.add(x,y+2.54,z,.46,.46,.09,0x5c2332,0,yaw,.785);
      boxes.add(x,y+2.54,z,.305,.305,.116,0xffb32d,0,yaw,.785);
      return;
    }
    const fraction=a.hp/60,dx=(1-fraction)*-.505;
    boxes.add(x,y+2.48,z,1.12,.19,.09,0x401928,0,yaw);
    boxes.add(x+dx*cos(yaw),y+2.484,z-dx*sin(yaw),1.01*fraction,.106,.114,color,0,yaw);
    const r=wind?.96+.43*a.charge:.66;
    rings.add(x,y+.068,z,r,1,r,color,pitch,pos.yaw);
    if(wind){
      const h=y+2.77+.079*sin(a.charge*PI);
      boxes.add(x,h+.224,z,.146,.392,.11,color,0,yaw);
      boxes.add(x,h-.068,z,.139,.139,.111,color,0,yaw,.785);
    }
  }
  function update(dt,state,hero,horse,pop){
    const foot=state.onFoot;
    group.visible=foot||state.foes>0||effects.length>0||!!pop;
    if(!group.visible)return;
    const time=state.time;
    const origin=ground(hero);
    const yaw=origin.yaw;
    boxes.reset();
    rings.reset();
    shadows.reset();
    player.root.visible=foot;
    if(foot){
      const pos=ground(horse);
      playerRig.root.visible=true;
      playerRig.root.position.set(pos.x,pos.y+.035,pos.z);
      playerRig.root.rotation.set(pos.pitch,pos.yaw+horse.angle,0,'YXZ');
      phase=(phase+dt*horse.speed*1.85)%(2*PI);
      // At a sidestep the horse may briefly cross the chase camera. Fade the
      // horse and tuck its shadow away until it has cleared the player's lane.
      const clear=Math.abs(horse.lane-hero.lane);
      const target=state.seat>0 || horse.s>hero.s+1.1 ? 1 : Math.max(0,(clear-.48)/1.02);
      opacity=Math.min(1,opacity+dt*5.5,target);
      playerRig.update(dt,{empty:true,time,speed:horse.speed,phase,opacity});
      if(opacity>0) shadows.add(pos.x,pos.y+.067,pos.z,.86*opacity,1,1.72*opacity,0x481e19,pos.pitch,pos.yaw+horse.angle);
      const {x,y,z,pitch}=origin;
      const lift=state.seat+Math.sin(PI*state.seat)*.42;
      player.root.position.set(x,y+lift+.026,z);
      player.root.rotation.y=yaw+hero.angle;
      player.update(dt,{...hero,slot:state.slot,time,seat:state.seat});
      shadows.add(x,y+.066,z,.47,1,.46,0x481e19,pitch,yaw);
      const c=hero.guard?0x73ffff:hero.hurt?0xff3566:0xfff6c6;
      rings.add(x,y+.071,z,.613,1,.613,c,pitch,yaw);
      if(hero.guard){
        for(const d of [-1,1]) {
          const a=yaw+hero.angle;
          const shift=d*.35;
          boxes.add(x-.545*sin(a)+shift*cos(a),y+1.12,z-.545*cos(a)-shift*sin(a),
            .067,1.16,.067,0x8ffff4,.18,a,d*.22);
        }
      }
    }
    for(let i=0;i<crew.length;i++){
      const a=state.opponents[i],rig=crew[i];
      rig.root.visible=!!a&&(!!a.hp||a.fade>0);
      if(!rig.root.visible)continue;
      const pos=ground(a), {x,y,z}=pos;
      const fade=a.hp?1:Math.min(1,a.fade*2.8);
      rig.root.position.set(x,y+.03,z);
      rig.root.scale.setScalar(fade);
      rig.root.rotation.y=pos.yaw+(foot?a.angle:PI+.13*sin(time*2+i*3));
      rig.update(dt,{...a,time});
      shadows.add(x,y+.068,z,.5*fade,1,.49*fade,0x481e19,pos.pitch,pos.yaw);
      if(a.hp)marker(a,pos,foot?yaw:pos.yaw,foot);
    }
    if(pop){
      const t=pop.time/.54;
      const start=ground(pop.start),end=ground(pop);
      const x=start.x+(end.x-start.x)*t,y=start.y+(end.y-start.y)*t+(pop.foot?1.3:2.65)*(1-t)+sin(PI*t)*(pop.mark?4.8:2.68),z=start.z+(end.z-start.z)*t;
      boxes.add(x,y,z,.264,.585,.264,0xff3821,t*9,0,t*5);
      boxes.add(x,y,z,.28,.155,.28,0xfff5b0,t*9,0,t*5);
      rings.add(end.x,end.y+.092,end.z,1.1+t,1,1.1+t,0xff6227,end.pitch,end.yaw);
    }
    particles(dt);
    boxes.flush();
    shadows.flush();
    rings.flush();
  }
  function dispose(){
    scene.remove(group);
    for(const part of [...crew,player,boxes,rings,shadows])part.dispose();
  }
  return {burst,trail,update,dispose};
}
