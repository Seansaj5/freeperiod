// Exterior view of the driver. Local +Z is forward, +X is the driver's side.
// Shell geometry disappears together with the glass in cockpit and hood view.
import { TRIM, pod, rail } from './surfaces.js';

const palettes = [
  [0xc78964,0x302137,0x246677], [0x926049,0x191825,0xdc673f],
  [0xe7b08a,0x6b4336,0x404b77], [0xb07853,0x231c24,0xedab46],
];
export function occupant(B,x,eye,z,reach,style,detail=false) {
  const [skin,hair,shirt]=palettes[style%palettes.length], n=detail?12:7;
  const p=(dx,dy,dz)=>[x+dx,eye+dy,z+dz];
  pod(B,TRIM,shirt,p(0,-0.33,-0.052),[0.217,0.206,0.131],n,0.75,0.037);
  pod(B,TRIM,skin,p(0,-0.023,0),[0.095,0.122,0.108],n,0.89);
  pod(B,TRIM,hair,p(0,0.051,-0.018),[0.105,0.074,0.113],n,0.72,0.018);
  pod(B,TRIM,hair,p(0,-0.008,-0.073),[0.092,0.088,0.053],n,0.8);
  B.box(x,eye, z+0.093,0.173,0.038,0.024,0x161924,TRIM);
  for (const s of [-1,1]) {
    const elbow=p(s*0.238,-0.375,reach*0.33), palm=p(s*0.147,-0.25,reach);
    rail(B,TRIM,shirt,[p(s*0.153,-0.228,0),elbow,palm],u=>0.067-0.033*u,n-2);
    pod(B,TRIM,skin,palm,[0.043,0.05,0.053],n);
    if (detail) {
      pod(B,TRIM,skin,p(s*0.091,-0.018,-0.013),[0.019,0.034,0.021],8);
      rail(B,TRIM,0x302f3c,[p(s*0.08,0,0.1),p(s*0.1,0.006,0)],0.006,4);
    }
  }
  rail(B,TRIM,0x272936,[p(0.18,-0.136,-0.013),p(0.085,-0.243,0.101),p(-0.178,-0.496,0.117)],0.021,4);
}
