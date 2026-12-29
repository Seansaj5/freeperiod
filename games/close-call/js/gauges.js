// Instrument clusters for the Neon Keys fleet (the four Vorsas have their own in vorsa-gauges.js). The centre display is separate.
import { VORSA_DIALS } from './vorsa-gauges.js';
import { SOLSTICE_DIALS } from './solstice-screens.js';
import { R8_DIALS } from './r8-screens.js';
const TAU = Math.PI * 2;
const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;
const rgba = (n, a) => `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
const font = (px, w = 700, f = 'Outfit') => `${w} ${px}px ${f}, system-ui, sans-serif`;

/** state: { rpm, red (redline), gear (text), speed, unit, max (dial top), nitro 0..1, boost, manual, limiter, t, sport } */
export function drawCluster(g, W, H, st, s) {
  const c = { bg: 0x05060a, face: 0x0b0d12, ink: 0xe8ecf5, dim: 0x5d667a, acc: 0xff3b30, glow: 0x3de0ff, ...st };
  g.fillStyle = hex(c.bg); g.fillRect(0, 0, W, H);
  const rf = Math.min(1.04, s.rpm / s.red), shiftNow = rf > 0.93 && s.gear !== 'D' && s.gear !== 'P';
  const draw = KINDS[c.kind] || KINDS.twin;
  draw(g, W, H, c, s, rf);
  if (SOLSTICE_DIALS[c.kind] || R8_DIALS[c.kind]) return; // these have it all in their own place
  // shared: nitro bar along the bottom, manual tag, shift flash
  g.fillStyle = rgba(c.dim, 0.35); g.fillRect(W * 0.3, H - 9, W * 0.4, 4);
  g.fillStyle = s.boost ? '#ffffff' : hex(c.glow); g.fillRect(W * 0.3, H - 9, W * 0.4 * s.nitro, 4);
  if (s.manual) { g.font = font(13, 800); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = hex(c.acc); g.fillText('MANUAL', 10, H - 8); }
  if (s.sport) { g.font = font(13, 800); g.textAlign = 'right'; g.textBaseline = 'alphabetic'; g.fillStyle = hex(c.acc); g.fillText('SPORT', W - 10, H - 8); }
  if (shiftNow && Math.floor(s.t * 14) % 2 === 0) { g.fillStyle = rgba(c.acc, 0.9); g.fillRect(0, 0, W, 7); }
}

/** A round analog dial. v 0..1 along the sweep; ticks: [count, label every n, label fn]. */
function dial(g, x, y, r, c, v, { a0 = Math.PI * 0.75, sweep = Math.PI * 1.5, ticks = 8, label = (i) => i, red = 2, face = c.face, ink = c.ink, small = false, ring = true } = {}) {
  const pale=face>0xaaaaaa;
  const facePaint=g.createRadialGradient(x,y,0,x,y,r);
  facePaint.addColorStop(0,hex(face)); facePaint.addColorStop(0.79,hex(face));
  facePaint.addColorStop(1,pale?'#b3a788':'#060a0e');
  g.fillStyle=facePaint; g.beginPath();g.arc(x,y,r,0,TAU);g.fill();
  for(let j=0;j<9;j++) arcBand(g,x,y,r*(0.11+j*0.031),0.65,0,TAU,pale?'#00000012':'#ffffff0f');
  if (ring) { g.strokeStyle = rgba(c.dim, 0.7); g.lineWidth = Math.max(1.5, r * 0.035); g.beginPath(); g.arc(x, y, r - 1, 0, TAU); g.stroke(); }
  if (red > 0) { g.strokeStyle = hex(c.acc); g.lineWidth = r * 0.07; g.beginPath(); g.arc(x, y, r * 0.86, a0 + sweep * (1 - red / ticks), a0 + sweep); g.stroke(); }
  g.strokeStyle = hex(ink); g.fillStyle = hex(ink); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = font(Math.max(8, r * (small ? 0.2 : 0.17)), 700);
  for (let i = 0; i <= ticks * 5; i++) {
    const a = a0 + (i / (ticks * 5)) * sweep, major = i % 5 === 0, r0 = r * (major ? 0.738 : 0.841), r1 = r * 0.9;
    g.lineWidth = major ? Math.max(2.0,r*0.032) : 1.35; g.beginPath(); g.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); g.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); g.stroke();
    if (major && !small) g.fillText(String(label(i / 5)), x + Math.cos(a) * r * 0.58, y + Math.sin(a) * r * 0.58);
  }
  const a = a0 + Math.max(0, Math.min(1.03, v)) * sweep;
  g.strokeStyle = hex(c.needle ?? c.acc); g.lineWidth = Math.max(2, r * 0.045); g.lineCap = 'round';
  g.beginPath(); g.moveTo(x - Math.cos(a) * r * 0.14, y - Math.sin(a) * r * 0.14); g.lineTo(x + Math.cos(a) * r * 0.84, y + Math.sin(a) * r * 0.84); g.stroke(); g.lineCap = 'butt';
  for(const [k,col] of [[0.11,'#05060b'],[0.08,'#979ba8'],[0.058,'#303445']]) {
    g.fillStyle=col;g.beginPath();g.arc(x,y,r*k,0,TAU);g.fill();
  }
  const glass=g.createLinearGradient(x,y-r,x,y+r);
  glass.addColorStop(0,'#dbe1ff28');glass.addColorStop(0.43,'#dbe1ff08');glass.addColorStop(0.45,'#00000000');glass.addColorStop(1,'#0a122022');
  g.fillStyle=glass;g.beginPath();g.arc(x,y,r*0.98,0,TAU);g.fill();
}
function text(g, str, x, y, px, col, { w = 700, f = 'Outfit', align = 'center', base = 'middle' } = {}) { g.font = font(px, w, f); g.textAlign = align; g.textBaseline = base; g.fillStyle = col; g.fillText(str, x, y); }
const spd = (s) => String(Math.round(s.speed));
const speedTicks = (s) => { const step = s.max > 320 ? 50 : s.max > 200 ? 40 : 20, n = Math.ceil(s.max / step); return { n, top: n * step, label: (i) => i * step }; };
function arcBand(g, x, y, r, w, a0, a1, col) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, a0, a1); g.stroke(); }

const KINDS = {
  ...VORSA_DIALS, ...SOLSTICE_DIALS, ...R8_DIALS,
  twin(g, W, H, c, s, rf) {
    const r = H * 0.44, T = speedTicks(s);
    dial(g, W * 0.25, H * 0.52, r, c, rf * 0.925, { ticks: 8, label: (i) => i, red: 1 });
    dial(g, W * 0.75, H * 0.52, r, c, s.speed / T.top, { ticks: T.n, label: T.label, red: 0 });
    g.fillStyle = '#0a0f14'; g.beginPath(); g.roundRect(W * 0.5 - 35, H * 0.246, 70, H * 0.55, 8); g.fill();
    text(g, s.gear, W * 0.5, H * 0.382, 34, hex(c.glow), { f: 'Bungee', w: 400 });
    text(g, spd(s), W * 0.5, H * 0.588, 34, hex(c.ink), { w:800 }); text(g, s.unit, W * 0.5, H * 0.708, 13, '#b6cad5');
    text(g, 'x1000', W * 0.25, H * 0.78, 9, hex(c.dim)); text(g, s.unit, W * 0.75, H * 0.78, 9, hex(c.dim));
  },
  tach(g, W, H, c, s, rf) {
    const T=speedTicks(s);
    const r=H*0.253;
    for(const side of [-1,1]) {
      const x=W*(0.5+side*0.318),y=H*0.47;
      const v=side<0?s.speed/T.top:s.nitro;
      arcBand(g,x,y,r,7,0.72*Math.PI,2.28*Math.PI,'#363f54');
      arcBand(g,x,y,r,7,0.72*Math.PI,(0.72+1.56*Math.min(1,v))*Math.PI,hex(side<0?c.glow:0x5ee3fc));
      text(g,side<0?spd(s):Math.round(v*100)+'%',x,y,side<0?33:25,hex(c.ink));
      text(g,side<0?s.unit:'NITRO',x,y+27,12,'#b3c0d4');
    }
    dial(g,W*0.5,H*0.5,H*0.46,c,rf*0.925,{ticks:8,red:1,face:c.tachFace,ink:c.tachInk});
    text(g,s.gear,W*0.5,H*0.70,31,hex(c.tachInk),{w:800});
  },
  retro(g, W, H, c, s, rf) {
    const T = speedTicks(s), face = c.tachFace ?? 0xe9e4d6, ink = c.tachInk ?? 0x17181c;
    dial(g, W * 0.26, H * 0.52, H * 0.45, c, s.speed / T.top, { ticks: T.n, label: T.label, red: 0, face, ink });
    dial(g, W * 0.74, H * 0.52, H * 0.45, c, rf * 0.925, { ticks: 8, red: 1.5, face, ink });
    text(g,spd(s),W*0.5,H*0.59,31,hex(c.ink),{w:800});
    text(g,s.unit,W*0.5,H*0.695,13,'#cad7ee');
    text(g, s.gear, W * 0.5, H * 0.385, 31, hex(c.glow), { f: 'Bungee', w: 400 });
    text(g, s.unit, W * 0.26, H * 0.78, 9, hex(ink)); text(g, 'RPM x1000', W * 0.74, H * 0.78, 9, hex(ink));
  },
  hex(g, W, H, c, s, rf) {
    const n = 20;
    g.save(); g.translate(W * 0.5, H * 0.62);
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1), a = Math.PI * (1.08 + u * 0.84), on = u < rf * 0.925, hot = u > 0.84;
      g.save(); g.rotate(a); g.fillStyle = on ? (hot ? hex(c.acc) : hex(c.glow)) : rgba(c.dim, 0.22); g.beginPath(); g.moveTo(H * 0.42, -7); g.lineTo(H * 0.56, -9); g.lineTo(H * 0.56, 9); g.lineTo(H * 0.42, 7); g.fill(); g.restore();
    }
    g.restore();
    g.strokeStyle = rgba(c.glow, 0.5); g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + Math.PI / 6; g.lineTo(W * 0.5 + Math.cos(a) * H * 0.3, H * 0.62 + Math.sin(a) * H * 0.3); } g.closePath(); g.stroke();
    text(g, s.gear, W * 0.5, H * 0.6, 70, hex(c.ink), { f: 'Bungee', w: 400 });
    text(g, spd(s), W * 0.19, H * 0.5, 39, hex(c.ink), { f: 'Bungee', w: 400 }); text(g, s.unit, W * 0.19, H * 0.7, 11, hex(c.dim));
    text(g, `${(s.rpm / 1000).toFixed(1)}`, W * 0.81, H * 0.5, 34, hex(c.ink)); text(g, 'x1000 RPM', W * 0.81, H * 0.7, 10, hex(c.dim));
  },
  ev(g, W, H, c, s) {
    text(g, spd(s), W * 0.5, H * 0.42, 96, hex(c.ink), { w: 600 }); text(g, s.unit, W * 0.5, H * 0.68, 14, hex(c.dim));
    const p = s.load ? Math.min(1, 0.25 + s.speed / s.max) : -0.3 * Math.min(1, s.speed / 80);
    g.fillStyle = rgba(c.dim, 0.3); g.fillRect(W * 0.2, H * 0.8, W * 0.6, 6);
    g.fillStyle = p > 0 ? hex(c.glow) : '#6dff8a'; g.fillRect(W * 0.5, H * 0.8, W * 0.3 * p, 6);
    text(g, s.gear, W * 0.1, H * 0.3, 26, hex(c.ink)); text(g, '82%', W * 0.9, H * 0.3, 18, '#6dff8a');
    g.strokeStyle = '#6dff8a'; g.lineWidth = 2; g.strokeRect(W * 0.86, H * 0.42, 38, 16); g.fillStyle = '#6dff8a'; g.fillRect(W * 0.86 + 3, H * 0.42 + 3, 26, 10);
  },
};

// Centre-stack display. The route card is a stylised view of the Keys. The
// performance panel updates from the car's instruments while driving.
export function drawScreen(g,W,H,kind,st,s) {
  const glow=hex(st.glow), fg='#edf3fa', muted='#91a2bc';
  const label=(val,x,y,size,col=fg,align='left')=>text(g,val,x,y,size,col,{align});
  const rect=(x,y,w,h,r,col)=>{g.fillStyle=col;g.beginPath();g.roundRect(x,y,w,h,r);g.fill();};
  function path(d,col,px=0){
    const p=new Path2D(d);
    if(px) {g.strokeStyle=col;g.lineWidth=px;g.stroke(p);}
    else {g.fillStyle=col;g.fill(p);}
  }
  const sky=g.createLinearGradient(0,0,0,H);
  sky.addColorStop(0,'#222b41'); sky.addColorStop(1,'#050811');
  rect(0,0,W,H,0,sky);
  if(kind==='radio') {
    rect(0,0,W,H,0,'#0e1c1c');
    for(let i=0;i<31;i++)rect(6+8*i,6,1,i%5?4:7,0,'#a9c7ad');
    rect(39,5,4,12,0,'#ffc885');
    label('88.5',23,40,42,'#b5ffbf');
    label('FM    ST',167,30,16,'#93cb99');
    label('KEYS',167,51,17,'#b5ffbf');
    return;
  }
  if(kind==='nav'||kind==='ev') {
    rect(0,0,W,H,0,'#122f43');
    path('M0 0 H322 Q326 31 293 45 L265 72 L305 110 L285 190 H0Z','#212838');
    path('M0 119 L116 54 L147 88 L67 135Z M258 18 L308 21 L272 60 L237 48Z','#233f3e');
    g.save();g.translate(174,108);g.rotate(-0.42);
    g.beginPath();g.rect(-248,-195,345,395);g.clip();
    for(let j=-9;j<8;j++){
      rect(-265,j*23,420,j%4===0?4:2,0,'#41475b');
      rect(j*36,-197,j%3===0?4:2,370,0,'#393f54');
    }
    g.restore();
    const rt='M188 199 L188 120 Q190 107 205 102 L243 83 Q253 76 243 62 L218 20';
    path('M40 190 L94 115 Q120 81 186 91 L384 112 M220 0 L284 113 L236 190','#616577',5);
    path(rt,'#091f32',14); path(rt,glow,7);
    path('M188 101 L173 136 L188 130 L203 136Z','#131b2d');
    path('M188 108 L178 131 L188 127 L198 131Z',fg);
    rect(9,30,145,49,8,'#0b121fec');
    path('M24 67 V51 H40 M33 44 L40 51 L33 58',glow,3);
    label('Neon Keys',54,46,16);
    label('OCEAN DRIVE',54,65,11,muted);
    label('THE BAY',307,75,10,'#6fabc6');
    rect(0,0,W,23,0,'#0b101c');
    rect(0,H-29,W,30,0,'#0b101cf7');
    label('21°',19,H-14,14,fg);
    for(const [x,icon] of [[116,'M-8 6 V-1 L0 -8 L8 -1 V6Z'],[167,'M-7 6 L0 -8 L7 6 L0 2Z'],[219,'M-5 6 V-5 L6 -8 V3 M-9 6 H-4 M2 3 H7'],[269,'M-7 -6 Q-6 6 7 6 L8 2 L3 0 M-8 -6 L-4 -8 L-2 -4']]){
      g.save();g.translate(x,H-14);path(icon,x===167?glow:fg,2);g.restore();
    }
    label('20°',343,H-14,14);
  } else if(kind==='media') {
    const gr=g.createLinearGradient(0,30,0,121);
    gr.addColorStop(0,'#4d287a'); gr.addColorStop(0.62,'#f74a79');gr.addColorStop(1,'#ffba60');
    rect(11,31,91,91,7,gr);
    g.fillStyle='#ffda88';g.beginPath();g.arc(57,78,23,0,TAU);g.fill();
    for(let i=0;i<4;i++) rect(32,77+i*5,50,i+1,0,'#f6726a');
    path('M11 111 L11 88 H17 V82 H28 V97 H36 V94 H45 V98 H75 V87 H83 V68 H93 V93 H102 V122 H11Z','#241937');
    path('M23 119 Q39 73 32 54 M32 54 Q20 46 17 54 M32 54 Q28 42 20 41 M32 54 Q42 38 50 46 M32 54 Q44 48 51 58 M32 54 Q19 53 18 66','#140f29',3);
    label('NEON KEYS   /   FM',121,42,12,glow);
    label('Night Drive',121,72,28); label('The Overpass',121,99,16,muted);
    for(let j=0;j<12;j++){
      const h=8+21*(0.5+0.5*Math.cos(j*1.8));rect(314+j*4,74-h/2,2,h,1,glow);
    }
    rect(14,135,W-28,3,1,'#49505d'); rect(14,135,138,3,1,glow);
    path('M184 153 L184 177 L203 165Z M127 154 H131 V176 H127Z M131 165 L146 154 V176Z M240 154 L255 165 L240 176 Z M255 154 H259 V176 H255Z',fg);
    label('1:21',16,164,13,muted); label('3:29',W-18,164,13,muted,'right');
  } else if(kind==='perf') {
    label('PERFORMANCE',14,46,16,glow);
    label('G',244,46,14,muted,'right');
    for(const r of [40,69]) arcBand(g,W/2,139,r,2,0,TAU,'#586076');
    rect(W/2-76,138,152,1,0,muted);rect(W/2,64,1,150,0,muted);
    g.fillStyle=glow;g.beginPath();
    g.arc(W/2+Math.max(-67,Math.min(67,(s?.gx||0)*60)),139+Math.max(-67,Math.min(67,(s?.gz||0)*35)),6,0,TAU);g.fill();
    for(const [j,[k,v]] of [['RPM',(s?.rpm||0)/7400],['THROTTLE',s?.load||0],['NITRO',s?.nitro||0]].entries()) {
      label(k,13,232+j*24,13);rect(100,227+j*24,144,9,2,'#343e51');
      rect(100,227+j*24,144*Math.min(1,Math.max(0,v)),9,2,j===2?'#59cbf6':glow);
    }
  }
  label(kind==='media'?'AUDIO':kind==='perf'?st.name??'SOLSTICE':'NAVIGATION',10,12,11,muted);
  label('9:41',W-12,12,13,fg,'right');
  const glass=g.createLinearGradient(W*0.2,0,W*0.6,H);
  glass.addColorStop(0,'#e1e6ff0a');glass.addColorStop(0.32,'#ffffff12');glass.addColorStop(0.335,'#ffffff04');glass.addColorStop(1,'#ffffff00');
  rect(0,0,W,H,0,glass);
}
