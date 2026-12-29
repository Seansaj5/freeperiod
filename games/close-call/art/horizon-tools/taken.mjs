// the ground that is spoken for, as bits: from the survey, plus downtown and the beach
import {readFileSync,writeFileSync} from 'fs'; const S=process.argv[2]; const NX=2784,NZ=2684,X0=-4500,Z0=-7400,H=readFileSync(S+'/hz/raw/taken.raw'),F=JSON.parse(readFileSync(S+'/cover/raw/hz-fields.png','utf8'));
import {gunzipSync} from 'zlib'; const G=process.argv[3],b=gunzipSync(readFileSync(G+'/art/city-downtown.bin.gz')),n=b.readUInt32LE(0),dim={}; for(const m of JSON.parse(b.subarray(4,4+n)).mesh)if(!dim[m.name]||m.level===0)dim[m.name]=m;
const T=new Uint8Array(H.length); for(let i=0;i<H.length;i++)T[i]=H[i]?1:0; let used=0;
for(const [name,...m] of F.downtown){const d=dim[name];if(!d)continue;const nx=Math.ceil((d.hi[0]-d.lo[0])/3),nz=Math.ceil((d.hi[2]-d.lo[2])/3);for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){const a=d.lo[0]+(d.hi[0]-d.lo[0])*i/nx,c=d.lo[2]+(d.hi[2]-d.lo[2])*j/nz,x=m[0]*a+m[8]*c+m[12],z=m[2]*a+m[10]*c+m[14],q=Math.floor((x-X0)/4),r=Math.floor((z-Z0)/4);if(q>=0&&r>=0&&q<NX&&r<NZ){T[r*NX+q]=1;}}used++;}
// one cell of air round everything
const O=new Uint8Array(T); for(let j=1;j<NZ-1;j++)for(let i=1;i<NX-1;i++){const k=j*NX+i;if(!T[k]&&(T[k-1]||T[k+1]||T[k-NX]||T[k+NX]))O[k]=1;}
const bits=Buffer.alloc(NX*NZ/8); for(let i=0;i<O.length;i++)if(O[i])bits[i>>3]|=1<<(i&7); writeFileSync(S+'/hz/raw/taken.bits',bits); const {gzipSync}=await import('zlib'); console.log('downtown',used,'of',F.downtown.length,'packed',gzipSync(bits,{level:9}).length);
