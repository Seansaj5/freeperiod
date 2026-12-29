// art/horizon.bin.gz: the ground that is taken, and what the districts have built, for the far view
import {readFileSync,writeFileSync} from 'fs'; import {gzipSync,gunzipSync} from 'zlib'; const [,,S,G]=process.argv;
const dim={};for(const f of ['west','keys','plants','beach','street','downtown']){const b=gunzipSync(readFileSync(G+`/art/city-${f}.bin.gz`)),n=b.readUInt32LE(0);for(const m of JSON.parse(b.subarray(4,4+n)).mesh)if(!dim[f+'/'+m.name]||m.level===0)dim[f+'/'+m.name]=m;}
const items=[];for(const r of ['beach','downtown','west','keys','links'])items.push(...JSON.parse(readFileSync(S+'/cover/raw/hz-items-'+r+'.png','utf8')).items);
const TREE=new Set(['oak','royal','coconut','almond','poinciana','sabal','banyan','fan_palm','date_palm','pine','cypress','mangrove','sea_grape']),SKIP=/lamp_road|parked|bulbs|blade_box|pole$|line$|festoon|gator|heron|egret|person|boat_trailer|shed$|swing|hoop$|track|column|jack_sign|tree_sign|ranch_fence|gatewall|lilies/;
const keep=[],n={};for(const it of items){const [name,x,y,z,ry,sx,sy,sz,t,road,chunk]=it,[f,k]=name.split('/'),d=dim[name];if(!d)continue;if(f==='downtown')continue; // the field draws those itself, near and far
 if(f==='plants'){if(!TREE.has(k))continue;const h=Math.abs(Math.sin(x*12.9898+z*78.233)*43758.5453)%1;if((k==='sea_grape'||k==='mangrove')&&h>0.45)continue;if(k==='pine'&&h>0.7)continue;}
 else{if(SKIP.test(k))continue;const w=d.hi[0]-d.lo[0],l=d.hi[2]-d.lo[2],h=d.hi[1];if(!(h>3.2&&Math.max(w,l)>4.5)&&h<9)continue;}
 keep.push(it);n[name]=(n[name]||0)+1;}
const kinds=[...new Set(keep.map(i=>i[0]))].sort(),N=keep.length,A=Buffer.alloc(N*13),W=(o,v)=>A.writeInt16LE(Math.max(-32768,Math.min(32767,v)),o);
keep.sort((a,b)=>a[9]-b[9]||a[10]-b[10]||kinds.indexOf(a[0])-kinds.indexOf(b[0]));
const cl=v=>Math.max(0,Math.min(255,Math.round(v)));
keep.forEach(([name,x,y,z,ry,sx,sy,sz,t,road,chunk],i)=>{A[i]=kinds.indexOf(name);const X=Math.round(x*4)&65535,Z=Math.round(z*4)&65535;A[N+i]=X&255;A[2*N+i]=X>>8;A[3*N+i]=Z&255;A[4*N+i]=Z>>8;A[5*N+i]=cl(y*10);A[6*N+i]=cl(((ry/(2*Math.PI))%1+1)%1*256)&255;A[7*N+i]=cl((sx+sz)/2*50);A[8*N+i]=cl(sy*50);const c=t||[1,1,1];for(let k=0;k<3;k++)A[(9+k)*N+i]=cl(Math.sqrt(c[k])*255);A[12*N+i]=0;});
const runs=[];keep.forEach((it,i)=>{const k=it[9]*1000+it[10];if(!runs.length||runs.at(-1)[0]!==k)runs.push([k,i]);});
const bits=readFileSync(S+'/hz/raw/taken.bits'),raw=readFileSync(S+'/hz/raw/taken.raw'),green=Buffer.alloc(bits.length);
// the green between a road and its ramp: only roadside grass, so trees and flowers may grow there
const C=await import(G+'/js/city.js'),M=await import(G+'/js/maps.js'),L0=await import(G+'/js/land.js'),city=new C.City(1729,M.MAPS.keys),at={},NX=2784,cellOf=(x,z)=>Math.floor((z+7400)/4)*NX+Math.floor((x+4500)/4),busy=new Set();
for(const it of items)for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)busy.add(cellOf(it[1]+a*4,it[3]+b*4));
const roadAt=(x,z,not)=>{let hit=0;city.around(x,z,70,(r,s)=>{if(hit===2)return;const d=Math.hypot(r.xs[s]-x,r.zs[s]-z);if(d<Math.max(r.wallAt(s,1),r.wallAt(s,-1))+7)hit=r===not||(r.loop&&not.loop)?1:2;});return hit;};
let g=0;for(const r of city.roads)for(let s=0;s<r.len;s+=3){if(r.isDeck(s))continue;for(const side of [-1,1]){const walk=[];let end=0;for(let d=r.wallAt(s,side)+7;d<120;d+=3){r.toWorld(s,side*d,at);const h=roadAt(at.x,at.z,r);if(h===2){end=1;break;}if(!h)walk.push([at.x,at.z]);}if(end)for(const [x,z] of walk){const k=cellOf(x,z);if(busy.has(k)||raw[k]>19||L0.coastAt(x,z)<14||L0.marshAt(x,z)>0.05)continue;if(!(green[k>>3]>>(k&7)&1)){green[k>>3]|=1<<(k&7);g++;}}}}
console.log('green cells',g);
const head=Buffer.from(JSON.stringify({kinds,count:N,runs,grid:{nx:2784,nz:2684,x0:-4500,z0:-7400,cell:4}}));
const L=Buffer.alloc(4);L.writeUInt32LE(head.length);const z=gzipSync(Buffer.concat([L,head,bits,green,A.subarray(0,12*N)]),{level:9});writeFileSync(G+'/art/horizon.bin.gz',z);
console.log('kept',N,'of',items.length,'file',z.length);console.log(Object.entries(n).sort((a,b)=>b[1]-a[1]).map(e=>e.join(' ')).join(', '));writeFileSync(S+'/hz/raw/kinds.json',JSON.stringify(kinds));
