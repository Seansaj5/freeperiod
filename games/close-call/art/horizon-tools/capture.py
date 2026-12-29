"""Build every chunk of the map once and write down what stands on it: copies of models, and a picture of the ground taken."""
import json,subprocess,sys,os
S=os.environ['WORK'].rstrip('/')+'/' # a folder for the work in between, see README.md
road=sys.argv[1]
js='''if(!window.__cc)return 'no start';const C=__cc,w=ms=>new Promise(r=>setTimeout(r,ms));window.__err=[];addEventListener('error',e=>__err.push(e.message));C.save.settings.vol=0;C.startSolo();await w(300);
(async()=>{const W=C.world,T=await import('three'),A=await import('./js/assets.js'),{RayScene}=await import('./js/rt/scene.js');
for(const f of ['plants','street','west','beach','downtown','keys'])await A.want(f);
for(let i=0;i<8;i++){while(W.scenery.prepare());await w(400);}
const kits=[...W.scenery.kits.values()];for(const k of kits)if(k.part)for(const p of ['havana','airport','suburb','glades','farms'])k.part(p);await w(2500);
const known=new Map();for(const f of ['plants','street','west','beach','downtown','keys'])for(const n of A.names(f))for(const l of [0,1,2]){const g=A.model(f,n,l);if(g&&!known.has(g.attributes.position.array))known.set(g.attributes.position.array,f+'/'+n);}
const R=Object.create(RayScene.prototype);R.w=W;R.shapes=new Map();let byId=new Map();R.sendShape=function(s){return s.id;};
const shape=R.shape;R.shape=function(g){const s=shape.call(R,g);if(s)byId.set(s.id,g);return s;};
const roads=W.city.roads.filter(r=>'%s'==='links'?!['beach','downtown','west','keys'].includes(r.id):r.id==='%s');
const CELL=4,X0=-4500,Z0=-7400,NX=2784,NZ=2684,H=new Uint8Array(NX*NZ);
const mark=(x0,z0,x1,z1,x2,z2,y)=>{ // a triangle seen from above
 const a=Math.max(0,Math.floor((Math.min(x0,x1,x2)-X0)/CELL)),b=Math.min(NX-1,Math.floor((Math.max(x0,x1,x2)-X0)/CELL)),c=Math.max(0,Math.floor((Math.min(z0,z1,z2)-Z0)/CELL)),d=Math.min(NZ-1,Math.floor((Math.max(z0,z1,z2)-Z0)/CELL));
 if(b-a>300||d-c>300)return;const D=(x1-x0)*(z2-z0)-(x2-x0)*(z1-z0);const v=Math.max(1,Math.min(255,Math.round((y+6)*1.5)));
 for(let j=c;j<=d;j++)for(let i=a;i<=b;i++){const x=X0+(i+.5)*CELL,z=Z0+(j+.5)*CELL;let ok=(b-a<2&&d-c<2);if(!ok&&Math.abs(D)>1e-6){const u=((x-x0)*(z2-z0)-(x2-x0)*(z-z0))/D,q=((x1-x0)*(z-z0)-(x-x0)*(z1-z0))/D;ok=u>=-.12&&q>=-.12&&u+q<=1.12;}if(ok){const k=j*NX+i;if(H[k]<v)H[k]=v;}}};
const items=[],odd={};let n=0;const M=new T.Matrix4(),V=new T.Vector3();
for(const r of roads){for(let i=0;i*160<r.len;i++){const slotsBefore=W.slots.length;if(!W.slots.length){for(const [k,c] of W.chunks){W.freeChunk(c);W.chunks.delete(k);}}
 const c=W.makeChunk({road:r.index,i});for(const m of c.meshes)W.scene.remove(m);
 const {parts,base}=R.chunkParts(c);
 for(const p of parts){
  if(p.shape){const g=byId.get(p.shape),name=known.get(g.attributes.position.array)||known.get(g.attributes.position.array.buffer&&g.attributes.position.array),pos=g.attributes.position.array,k=p.mats.length/16;
   if(!g.boundingBox)g.computeBoundingBox();const bb=g.boundingBox;
   if(!name){const id=pos.length+':'+[bb.max.x-bb.min.x,bb.max.y-bb.min.y,bb.max.z-bb.min.z].map(v=>v.toFixed(1)).join('x');odd[id]=(odd[id]||0)+k;}
   for(let q=0;q<k;q++){M.fromArray(p.mats,q*16);const e=M.elements;
    if(name){const sx=Math.hypot(e[0],e[1],e[2]),sy=Math.hypot(e[4],e[5],e[6]),sz=Math.hypot(e[8],e[9],e[10]);items.push([name,+e[12].toFixed(1),+e[13].toFixed(1),+e[14].toFixed(1),+Math.atan2(e[8],e[10]).toFixed(3),+sx.toFixed(3),+sy.toFixed(3),+sz.toFixed(3),p.tints?[0,1,2].map(j=>+p.tints[q*3+j].toFixed(3)):0,r.index,i]);}
    const c4=[[bb.min.x,bb.min.z],[bb.max.x,bb.min.z],[bb.max.x,bb.max.z],[bb.min.x,bb.max.z]].map(([x,z])=>{V.set(x,0,z).applyMatrix4(M);return [V.x,V.z];}),y=e[13]+bb.max.y*Math.hypot(e[4],e[5],e[6]);
    if(!(name||'').startsWith('plants')||/hammock|banyan/.test(name)){mark(...c4[0],...c4[1],...c4[2],y);mark(...c4[0],...c4[2],...c4[3],y);}else mark(e[12]-1.5,e[14]-1.5,e[12]+1.5,e[14]-1.5,e[12],e[14]+1.5,4.5);}
  }else if(p.pos){const a=p.pos,ix=p.idx,b=p.base||base;for(let q=0;q+2<ix.length;q+=3){const u=ix[q]*3,v=ix[q+1]*3,t=ix[q+2]*3;mark(a[u]+base[0],a[u+2]+base[2],a[v]+base[0],a[v+2]+base[2],a[t]+base[0],a[t+2]+base[2],Math.max(a[u+1],a[v+1],a[t+1]));}}
 }
 for(const m of c.meshes)m.geometry.dispose();W.freeChunk(c);
 if(++n%%8===0){window.__at=n;await w(0);}
}}
const send=(name,b)=>fetch('http://127.0.0.1:8137/'+name,{method:'POST',body:b});
await send('hz-items-%s.png',new Blob([JSON.stringify({items,odd})]));await send('hz-taken-%s.png',new Blob([H]));
window.__out={n,items:items.length,odd:Object.entries(odd).sort((a,b)=>b[1]-a[1]).slice(0,12),names:Object.entries(items.reduce((o,i)=>(o[i[0]]=(o[i[0]]||0)+1,o),{})).sort((a,b)=>b[1]-a[1]).slice(0,60)};window.__done=1;})().catch(e=>{window.__out=String(e.stack||e);window.__done=1;});return 'go';'''%(road,road,road,road)
st=[{"at":60,"until":"(window.__cc&&__cc.mode==='menu')||performance.now()>14000","js":js},{"at":5,"until":"window.__done||performance.now()>56000","js":"return JSON.stringify([window.__at,window.__err.slice(0,4),window.__out])"}]
f=S+'hz/.cap-%s.json'%road; json.dump(st,open(f,'w'))
p=subprocess.run([S+'wk/shot','http://127.0.0.1:8131/games/close-call/?q=blackwell','800x500',S+'hz',f],capture_output=True,text=True,timeout=80)
print(road,'\n'.join(l[:2600] for l in p.stdout.splitlines() if not l.startswith('win') and l!='js: go'))
