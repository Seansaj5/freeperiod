// where is dry land with nothing near it? 20 m cells, counted by part of town, and drawn
import {readFileSync,writeFileSync} from 'fs';import {gunzipSync} from 'zlib';const [,,S,G]=process.argv;
const {survey}=await import(G+'/js/horizon/survey.js'),{plan,partAt,MODELS}=await import(G+'/js/horizon/plan.js'),{coastAt,marshAt}=await import(G+'/js/land.js');
const z=gunzipSync(readFileSync(G+'/art/horizon.bin.gz')),sv=survey(z.buffer.slice(z.byteOffset,z.byteOffset+z.length));const g=plan(sv.taken,sv.green);let r;while(!(r=g.next()).done);const C=r.value;
const D=20,X0=-4500,Z0=-7400,W=560,H=720,on=new Uint8Array(W*H),hit=(x,z,q)=>{const i=Math.floor((x-X0)/D),j=Math.floor((z-Z0)/D);for(let a=-q;a<=q;a++)for(let b=-q;b<=q;b++){const u=i+a,v=j+b;if(u>=0&&v>=0&&u<W&&v<H&&a*a+b*b<=q*q+1)on[v*W+u]=1;}};
for(let i=0;i<C.things.length;i+=8){const m=MODELS[C.names[C.things[i]]];hit(C.things[i+1],C.things[i+3],1+Math.round(Math.max(m[2]-m[1],m[4]-m[3])/2/D));}
for(let i=0;i<sv.count;i++){const k=sv.kinds[sv.kind[i]];hit(sv.x(i),sv.z(i),k.startsWith('plants')?0:1);}
for(let i=0;i<C.trees.length;i+=6)hit(C.trees[i+1],C.trees[i+3],0);for(let i=0;i<C.ground.length;i+=6)for(let u=-C.ground[i+2];u<=C.ground[i+2];u+=D)for(let v=-C.ground[i+3];v<=C.ground[i+3];v+=D)hit(C.ground[i]+u,C.ground[i+1]+v,0);
for(let i=0;i<C.streets.length;i+=6){const [a,b,c,d]=C.streets.slice(i,i+4),n=Math.ceil(Math.hypot(c-a,d-b)/D);for(let k=0;k<=n;k++)hit(a+(c-a)*k/n,b+(d-b)*k/n,0);}
const df=JSON.parse(readFileSync(S+'/cover/raw/hz-fields.png','utf8')),L=df.downtown;for(const it of L)hit(it[13],it[15],1);
const n={},all={},px=Buffer.alloc(W*H*3);for(let j=0;j<H;j++)for(let i=0;i<W;i++){const x=X0+(i+.5)*D,z=Z0+(j+.5)*D,c=coastAt(x,z),o=((H-1-j)*W+(W-1-i))*3;if(c<8){px[o]=20;px[o+1]=50;px[o+2]=90;continue;}const p=partAt(x,z);all[p]=(all[p]||0)+1;let near=on[j*W+i],road=false;if(!near){n[p]=(n[p]||0)+1;}const t=sv.taken(x,z);px.set(near?[70,150,70]:t?[230,170,40]:marshAt(x,z)>.04?[110,110,60]:[230,40,40],o);}
console.log('things',C.things.length/8,'trees',C.trees.length/6);console.log(Object.entries(all).map(([k,v])=>`${k} ${(v*4e-4).toFixed(1)}km2 bare ${Math.round(100*(n[k]||0)/v)}%`).join(', '));writeFileSync(S+'/hz/bare.rgb',px);
