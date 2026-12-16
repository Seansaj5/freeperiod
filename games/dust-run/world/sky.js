import * as T from '../../../lib/three.module.min.js';

// A panoramic cloud bank, painted once. The layers have a warm rim on the seaward side.
function panorama(random,mobile){
  const c=document.createElement('canvas');
  c.width=mobile?2048:4096;
  c.height=c.width/4;
  const ctx=c.getContext('2d');
  ctx.scale(c.width/4096,c.width/4096);
  const circle=(x,y,w,h,col)=>{
    ctx.fillStyle=col;
    ctx.beginPath(); ctx.ellipse(x,y,w,h,0,0,Math.PI*2); ctx.fill();
  };
  for (let layer=0;layer<3;layer++){
    for(let i=0;i<23-layer*6;i++){
      const x=random()*4096, y=741-43*layer-random()*(45+layer*118);
      const size=(.52+random()*.74)*(1+layer*.55);
      const puffs=[];
      for(let n=0;n<12;n++){
        const t=n/11;
        const h=3+random()*6+Math.pow(Math.sin(t*Math.PI),3)*(6+random()*17);
        puffs.push([t*112-56,-h*.7,h*.9+3,h]);
      }
      for(let wrap=-1; wrap<=1;wrap++){
        ctx.save();
        ctx.translate(x+wrap*4096,y); ctx.scale(size,size);
        circle(-12,1,90,2,'#fff7ddae');
        circle(31,4,51,1,'#fff7dddd');
        for(const [a,b,w,h] of puffs) circle(a,b,w,h,'#fff9db');
        for(const [a,b,w,h] of puffs) circle(a+3,b*.76,w*.98,h*.88,'#ffe9c1');
        for(const [a,b,w,h] of puffs) circle(a+4,b*.55,w*1.13,h*.7,'#efcbba');
        circle(7,-1,64,4,'#efcbba');
        ctx.restore();
      }
    }
  }
  const tex=new T.CanvasTexture(c);
  tex.wrapS=T.RepeatWrapping;
  return tex;
}

export function atmosphere(scene,random,mobile){
  const time={value:0};
  const dome=new T.Mesh(new T.SphereGeometry(1,36,22),new T.ShaderMaterial({
    uniforms:{cloud:{value:panorama(random,mobile)},time},
    side:T.BackSide,depthWrite:false,
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position.z=gl_Position.w;
      }`,
    fragmentShader:`
      varying vec3 ray;
      uniform sampler2D cloud;
      uniform float time;
      void main(){
        vec3 d=normalize(ray);
        float h=max(d.y,0.);
        vec3 sky=mix(vec3(1.,.819,.607),vec3(.31,.75,.854),smoothstep(-.07,.33,h));
        sky=mix(sky,vec3(.079,.38,.711),smoothstep(.18,.85,h));
        vec4 puff=texture2D(cloud,vec2(.5+atan(d.x,-d.z)*.159155+time*.00036,.25+h*.68));
        sky=mix(sky,puff.rgb,puff.a*smoothstep(.0,.1,h)*.9);
        float r=length(d-normalize(vec3(-.987,.171,-.16)));
        sky=mix(sky,vec3(1.,.817,.49),exp(-r*r*8.)*.72);
        sky+=vec3(.18,.127,.07)*exp(-r*r*31.)+vec3(.075,.062,.04)*(1.-smoothstep(.089,.091,r));
        sky=mix(sky,vec3(1.,1.,.874),1.-smoothstep(.068,.071,r));
        gl_FragColor=vec4(sky,1.);
      }`
  }));
  dome.frustumCulled=false;
  dome.renderOrder=-3;
  scene.add(dome);
  const sea=new T.Mesh(new T.PlaneGeometry(840,1220),new T.ShaderMaterial({
    uniforms:{time},
    vertexShader:`
      varying vec3 pos;
      void main(){
        vec4 world=modelMatrix*vec4(position,1.);
        pos=world.xyz; gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`
      varying vec3 pos;
      uniform float time;
      void main(){
        vec3 v=pos-cameraPosition;
        float dist=length(v);
        float x=pos.x+.28*sin(pos.z*1.3+time*1.64)+.5*sin(pos.z*.38+time);
        float b=.46*sin(x*2.84-time*1.9+sin(pos.z*3.1+time))+
                .27*sin(x*4.6+pos.z*1.48-time*2.)+.29*cos(pos.z*4.+x*.97+time);
        float t=smoothstep(7.,79.,-x+3.*b);
        vec3 water=mix(vec3(.176,.827,.763),vec3(.078,.46,.73),t);
        water+=vec3(.03,.08,.09)*step(.22,b);
        float sparkle=exp(-pow(abs(normalize(v).z+.16)*5.2,2.));
        water+=sparkle*vec3(.29,.2,.092);
        water=mix(water,vec3(1.,.998,.8),smoothstep(.8,.9,b+sparkle*.41));
        float shore=15.8*smoothstep(100.,210.,-pos.z)-14.*smoothstep(210.,328.,-pos.z)
          +29.*smoothstep(328.,426.,-pos.z)-16.;
        float crest=abs(x-shore+1.5+1.25*sin(time*1.63+pos.z*.36)+b*.32);
        water=mix(water,vec3(.90,1.,.93),.84*(1.-smoothstep(.21,.53,crest)));
        water=mix(water,vec3(1.,.856,.668),smoothstep(75.,290.,dist)*.94);
        gl_FragColor=vec4(water,1.);
      }`
  }));
  sea.rotation.x=-Math.PI/2;
  sea.position.set(-325,-.65,-100);
  scene.add(sea);
  return (s,t)=>{ time.value=t; sea.visible=s<660; };
}
