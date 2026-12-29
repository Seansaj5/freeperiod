"""Photograph the models from all sides, by day and with the lights on, and pack the pictures into one sheet."""
import json,subprocess,os,struct
from PIL import Image
S=os.environ['WORK'].rstrip('/')+'/'; G=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))+'/'
kinds=json.load(open(S+'hz/raw/kinds.json'))
js='''if(!window.__cc)return 'no start';const C=__cc,w=ms=>new Promise(r=>setTimeout(r,ms));window.__err=[];C.save.settings.vol=0;
(async()=>{const W=C.world,T=await import('three'),A=await import('./js/assets.js'),{light}=await import('./js/shade.js'),{surfaceMaterial}=await import('./js/surface.js'),P=await import('./js/horizon/plan.js');
for(const f of ['plants','street','west','beach','downtown','keys'])await A.want(f);await w(500);
const names=[...new Set([...%s,...Object.entries(P.MODELS).map(([k,m])=>m[0]+'/'+(P.FILE_NAME[k]||k)),...P.TREES.map(t=>'plants/'+t)])].sort();
const R=W.renderer,look=W.scenery.look,PASS={
 a:'gl_FragColor=vec4(mix(diffuseColor.rgb*mix(0.62,1.0,hush),vec3(0.075,0.10,0.125),step(0.75,isGlass)),1.0);',
 b:'gl_FragColor=vec4(kind==LEAFK||kind==0||(kind<=6&&true)?vec3(0.0):glowOwn,1.0);',
 c:'gl_FragColor=vec4(step(0.75,isGlass),clamp((cameraPosition.y+vAir.y)/200.0,0.0,1.0),vAux.y,1.0);'};
const mats={};for(const side of [0,2])for(const p in PASS){const m=surfaceMaterial(look,{side}),base=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{base(s,r);s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',PASS[p].replace('LEAFK','11')).replace('#include <tonemapping_fragment>','').replace('#include <colorspace_fragment>','');};m.customProgramCacheKey=()=>'pic'+p+side;m.fog=true;mats[p+side]=m;}
const scene=new T.Scene();scene.fog=W.scene.fog;scene.add(W.hemi.clone(),new T.DirectionalLight(0xffffff,1));const mesh=new T.Mesh(new T.BufferGeometry(),mats.a0);mesh.frustumCulled=false;scene.add(mesh);const cam=new T.OrthographicCamera(-1,1,1,-1,0.1,900);
const SS=4,WID=2048,PAD=4;let sx=PAD,sy=PAD,row=0;const out=[],cells=[];
const shoot=(pass,w_,h_,both)=>{const rt=shoot.rt||=new T.WebGLRenderTarget(1024,2048,{type:T.HalfFloatType,samples:0});mesh.material=mats[pass+(both?2:0)];const v=[w_*SS,h_*SS];rt.viewport.set(0,0,...v);rt.scissor.set(0,0,...v);rt.scissorTest=true;const was=R.getRenderTarget(),tone=R.toneMapping,auto=R.autoClear,col=R.getClearColor(new T.Color()),al=R.getClearAlpha(),h=light.uHour.value.clone();light.uHour.value.z=pass==='b'?1:0;light.uHour.value.w=0;R.toneMapping=T.NoToneMapping;R.setRenderTarget(rt);R.setClearColor(0,0);R.autoClear=true;R.clear();R.render(scene,cam);const buf=new Uint16Array(v[0]*v[1]*4);R.readRenderTargetPixels(rt,0,0,...v,buf);R.setRenderTarget(was);R.toneMapping=tone;R.autoClear=auto;R.setClearColor(col,al);light.uHour.value.copy(h);return buf;};
const half=T.DataUtils.fromHalfFloat;
for(const n of names){const [f,k]=n.split('/'),plant=f==='plants',g=A.model(f,k,1)||A.model(f,k,0);if(!g){window.__err.push('none '+n);continue;}
 g.computeBoundingBox();const b=g.boundingBox,X=b.max.x-b.min.x,Y=b.max.y-Math.min(0,b.min.y>-1?b.min.y:0),Zz=b.max.z-b.min.z,y0=Math.max(b.min.y,-1),H=b.max.y-y0,big=Math.max(X,H,Zz),res=plant?Math.min(11,110/big):big<34?4:big<70?2.6:big<130?1.75:1.35;mesh.geometry=g;const both=g.userData.both,cx=(b.min.x+b.max.x)/2,cy=(y0+b.max.y)/2,cz=(b.min.z+b.max.z)/2;
 const views=plant?[[0,X,H],[1,Zz,H]]:[[0,X,H],[1,Zz,H],[2,X,H],[3,Zz,H],[4,X,Zz]],rec={name:n,lo:[b.min.x,y0,b.min.z],hi:[b.max.x,b.max.y,b.max.z],top:b.max.y,rects:[]};
 for(const [v,wm,hm] of views){const pw=Math.max(6,Math.min(250,Math.ceil(wm*res))),ph=Math.max(4,Math.min(500,Math.ceil(hm*res)));if(sx+pw+PAD>WID){sx=PAD;sy+=row+PAD*2;row=0;}
  cam.left=-wm/2;cam.right=wm/2;cam.top=hm/2;cam.bottom=-hm/2;cam.updateProjectionMatrix();const D=400,a=v*Math.PI/2;if(v<4){cam.up.set(0,1,0);cam.position.set(cx+Math.sin(a)*D,cy,cz+Math.cos(a)*D);cam.lookAt(cx,cy,cz);}else{cam.up.set(0,0,-1);cam.position.set(cx,b.max.y+200,cz);cam.lookAt(cx,0,cz);}cam.updateMatrixWorld(true);
  const q=['a','b','c'].map(p=>shoot(p,pw,ph,both)),cell=new Float32Array(pw*ph*8),paint=new Float32Array(pw*ph);let hs=0,hn=0;
  for(let j=0;j<ph;j++)for(let i=0;i<pw;i++){let A_=0,s=[0,0,0,0,0,0,0,0];for(let y=0;y<SS;y++)for(let x=0;x<SS;x++){const o=((j*SS+y)*pw*SS+i*SS+x)*4;if(half(q[0][o+3])<0.5)continue;A_++;for(let c=0;c<3;c++){s[c]+=Math.min(4,half(q[0][o+c]));s[3+c]+=Math.min(6,half(q[1][o+c]));}s[6]+=half(q[2][o]);s[7]+=half(q[2][o+2]);if(v===4){hs+=half(q[2][o+1])*200;hn++;}}const e=(j*pw+i)*8;for(let c=0;c<7;c++)cell[e+c]=A_?s[c]/A_:0;cell[e+7]=A_/(SS*SS);paint[j*pw+i]=A_?s[7]/A_:0;}
  if(v===4&&hn)rec.top=Math.min(b.max.y,hs/hn);
  for(let it=0;it<PAD+3;it++){const c2=cell.slice();for(let j=0;j<ph;j++)for(let i=0;i<pw;i++){const e=(j*pw+i)*8;if(cell[e+7]>0||cell[e]+cell[e+1]+cell[e+2]>0)continue;let m=0,s=[0,0,0];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=i+dx,y=j+dy;if(x<0||y<0||x>=pw||y>=ph)continue;const o=(y*pw+x)*8;if(cell[o]+cell[o+1]+cell[o+2]>0){m++;for(let c=0;c<3;c++)s[c]+=cell[o+c];}}if(m)for(let c=0;c<3;c++)c2[e+c]=s[c]/m;}cell.set(c2);}
  cells.push([sx,sy,pw,ph,cell,paint]);rec.rects.push([sx,sy,pw,ph]);sx+=pw+PAD*2;row=Math.max(row,ph);}
 out.push(rec);if(out.length%%8===0){window.__at=out.length;await w(0);}}
const HEI=Math.ceil((sy+row+PAD)/64)*64,S3=[0,1,2].map(()=>new Uint8Array(WID*HEI*3)),enc=v=>Math.round(255*Math.min(1,v<=.0031308?v*12.92:1.055*Math.pow(v,1/2.4)-.055));
for(const [x0,y0,pw,ph,cell,paint] of cells)for(let j=-PAD;j<ph+PAD;j++)for(let i=-PAD;i<pw+PAD;i++){const ci=Math.max(0,Math.min(pw-1,i)),cj=Math.max(0,Math.min(ph-1,j)),e=(cj*pw+ci)*8,inside=i===ci&&j===cj,o=((y0+j)*WID+x0+i)*3;if(o<0||x0+i<0||x0+i>=WID)continue;for(let c=0;c<3;c++){S3[0][o+c]=enc(cell[e+c]);S3[1][o+c]=Math.round(255*Math.min(1,Math.sqrt(cell[e+3+c]/4)));}S3[2][o]=Math.round(255*cell[e+7]*(inside||y0+j<y0?1:0));S3[2][o+1]=Math.round(255*cell[e+6]);S3[2][o+2]=Math.round(255*paint[cj*pw+ci]);}
for(const [i,p] of ['a','b','c'].entries())await fetch('http://127.0.0.1:8137/hz-pic-'+p+'.png',{method:'POST',body:new Blob([S3[i]])});await fetch('http://127.0.0.1:8137/hz-pic-json.png',{method:'POST',body:JSON.stringify({w:WID,h:HEI,models:out})});window.__out=[names.length,out.length,WID,HEI,window.__err.slice(0,8)];window.__done=1;})().catch(e=>{window.__out=[String(e.stack||e),window.__at];window.__done=1;});return 'go';'''%json.dumps(kinds)
json.dump([{"at":60,"until":"(window.__cc&&__cc.mode==='menu')||performance.now()>14000","js":js.replace('%%','%')},{"at":5,"until":"window.__done||performance.now()>56000","js":"return JSON.stringify([window.__out,window.__at,(window.__early||[]).slice(0,2)])"}],open(S+'hz/.pics.json','w'))
p=subprocess.run([S+'wk/shot','http://127.0.0.1:8131/games/close-call/?q=high','800x500',S+'hz',S+'hz/.pics.json'],capture_output=True,text=True,timeout=80); print(p.stdout[-1800:])
R=S+'cover/raw/hz-pic-'; M=json.load(open(R+'json.png'))
for p in 'abc': Image.frombytes('RGB',(M['w'],M['h']),open(R+p+'.png','rb').read()).save(S+'hz/pic-%s.png'%p)

# into the game: colours, lights, and a mask (what is there, glass, what takes the paint)
for p,q in (('a',84),('b',82),('c',88)): Image.open(S+'hz/pic-%s.png'%p).save(G+'art/horizon-%s.webp'%p,quality=q,method=6)
json.dump({'w':M['w'],'h':M['h'],'models':[[m['name'],[round(v,2) for v in m['lo']],[round(v,2) for v in m['hi']],round(m['top'],2),m['rects']] for m in M['models']]},open(G+'art/horizon.json','w'),separators=(',',':'))
import os; print({f:os.path.getsize(G+'art/'+f) for f in os.listdir(G+'art') if f.startswith('horizon')})
