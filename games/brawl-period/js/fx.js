// Visual effects: hit sparks, energy, dust, KO blasts. Everything is drawn with the pixel helpers in R so it stays
// on the pixel grid. Particle counts follow the Effects quality setting.
import { CHARS } from './chars/index.js';
import { rng } from './util.js';
import { drawText } from './font.js';

const rand = rng(1234567);
const R0 = () => rand();
const RS = (a) => (R0() - 0.5) * 2 * a;

const PLAYER_COLORS = ['#ff4d5e', '#3d8bff', '#ffc93c', '#36d97b'];
export { PLAYER_COLORS };

function palColor(charId, pal, key = 'energy') {
  const c = CHARS[charId];
  const p = c?.palettes?.[pal % (c?.palettes?.length || 1)];
  return (p && (p[key] || p.web || p.accent)) || '#ffffff';
}

export class FX {
  constructor() { this.parts = []; this.fx = []; this.mul = 1; this.glow = true; }
  setQuality(q, glow) { this.mul = q === 'low' ? 0.35 : q === 'medium' ? 0.65 : 1; this.glow = glow; }
  clear() { this.parts.length = 0; this.fx.length = 0; }

  part(o) {
    if (this.parts.length > 900) this.parts.shift();
    this.parts.push({ x: 0, y: 0, vx: 0, vy: 0, g: 0, drag: 1, life: 20, t: 0, size: 1, c: '#fff', c2: null, front: true, kind: 'px', ...o });
  }
  add(o) { this.fx.push({ t: 0, life: 20, front: true, ...o }); }
  n(k) { return Math.max(1, Math.round(k * this.mul)); }

  spawn(name, x, y, o = {}) {
    const n = (k) => this.n(k);
    switch (name) {
      case 'dust': {
        const k = o.n || 3;
        for (let i = 0; i < n(k); i++) this.part({ x: x + RS(6), y: y - 1, vx: (o.dir || RS(1)) * (0.4 + R0() * 1.2) + RS(0.4), vy: -0.2 - R0() * 0.7, drag: 0.92, life: 16 + R0() * 12, size: 2 + R0() * 2.5, c: '#d8d2e6', c2: '#8d86a3', kind: 'puff' });
        break;
      }
      case 'djump': {
        if (o.char === 'mantis') {
          this.spawn('leaf', x, y - 6, { n: 8, dir: 0, pal: o.pal });
          this.add({ kind: 'ring', x, y: y + 3, r0: 4, r1: 20, life: 12, c: palColor('mantis', o.pal ?? 0, 'wing'), flat: true });
        } else if (o.char === 'drevil') {
          for (let i = 0; i < n(10); i++) this.part({ x: x + RS(5), y: y + 2, vx: RS(0.8), vy: 2 + R0() * 2.5, drag: 0.9, life: 14 + R0() * 8, size: 2 + R0() * 2, c: '#ffe27a', c2: palColor('drevil', o.pal), kind: 'flame' });
          this.add({ kind: 'ring', x, y: y + 2, r0: 4, r1: 18, life: 12, c: palColor('drevil', o.pal), flat: true });
        } else {
          this.add({ kind: 'ring', x, y: y + 4, r0: 3, r1: 16, life: 12, c: '#ffffff', flat: true });
          for (let i = 0; i < n(5); i++) this.part({ x: x + RS(6), y: y + 4, vx: RS(1.2), vy: 0.5 + R0(), drag: 0.9, life: 12, size: 1.5, c: '#ffffff', kind: 'px' });
        }
        break;
      }
      case 'dashburst': {
        const d = o.dir || 1, c = palColor(o.char, o.pal ?? 0, o.char === 'mantis' ? 'wing' : o.char === 'drevil' ? 'energy' : 'accent');
        for (let i = 0; i < n(7); i++) this.part({ x: x - d * R0() * 10, y: y - (o.air ? RS(18) : 4 + R0() * 40), vx: -d * (2 + R0() * 3), vy: RS(0.3), drag: 0.9, life: 10 + R0() * 8, size: 1.5 + R0() * 1.5, c: '#ffffff', c2: c, kind: 'px' });
        if (!o.air) this.spawn('dust', x, y, { n: 6, dir: -d });
        this.add({ kind: 'ring', x, y: y - (o.air ? 0 : 24), r0: 5, r1: 22, life: 10, c });
        break;
      }
      case 'ffspark': this.add({ kind: 'star', x, y, life: 8, r: 6, c: '#ffffff' }); break;
      case 'charge': {
        for (let i = 0; i < n(3); i++) this.part({ x: x + RS(22), y: y + RS(26), vx: 0, vy: -0.4, life: 12, size: 1.5, c: '#ffffff', kind: 'twinkle' });
        break;
      }
      case 'spark': case 'spark_elec': case 'spark_fire': case 'spark_web': case 'spark_plasma': {
        const tier = o.tier ?? 1;
        const c = name === 'spark_elec' ? '#7ff6ff' : name === 'spark_fire' ? '#ffb02e' : name === 'spark_web' ? '#f4fbff' : name === 'spark_plasma' ? '#ff5cf4' : (o.c || '#ffe36b');
        const size = [7, 11, 16, 22][tier];
        this.add({ kind: 'burst', x, y, life: 8 + tier * 2, r: size, c, rays: tier >= 2 ? 8 : 4, ang: o.ang || 0 });
        if (tier >= 1) this.add({ kind: 'ring', x, y, r0: size * 0.4, r1: size * 1.8, life: 10 + tier * 2, c });
        if (tier >= 2) this.add({ kind: 'slash', x, y, life: 10, ang: o.ang || 0, len: 34 + tier * 10, c: '#ffffff' });
        const np = [3, 6, 10, 16][tier];
        for (let i = 0; i < n(np); i++) {
          const a = (o.ang || 0) + RS(1.2), sp = 2 + R0() * (2 + tier * 1.5);
          this.part({ x, y, vx: Math.cos(a) * sp * (o.dir || 1) * (R0() < 0.3 ? -1 : 1), vy: -Math.sin(a) * sp + RS(1), drag: 0.86, g: 0.08, life: 10 + R0() * 10, size: 1 + R0() * (tier > 1 ? 2 : 1), c, c2: '#ffffff', kind: 'px' });
        }
        if (name === 'spark_elec') for (let i = 0; i < n(2 + tier); i++) this.add({ kind: 'bolt', x, y, life: 7, len: 12 + tier * 8, ang: R0() * 6.28, c: '#b8fbff', seed: R0() * 1e6 });
        if (name === 'spark_fire') for (let i = 0; i < n(6 + tier * 3); i++) this.part({ x: x + RS(6), y: y + RS(6), vx: RS(1.5), vy: -1 - R0() * 2, drag: 0.92, life: 16 + R0() * 10, size: 2 + R0() * 2, c: '#fff1a8', c2: '#ff5a1f', kind: 'flame' });
        if (name === 'spark_web') this.spawn('webburst', x, y, { dir: o.dir || 1, small: tier < 2 });
        break;
      }
      case 'shieldspark': this.add({ kind: 'ring', x, y, r0: 6, r1: 16, life: 8, c: PLAYER_COLORS[o.s ?? 0] }); for (let i = 0; i < n(4); i++) this.part({ x, y, vx: RS(3), vy: RS(3), drag: 0.85, life: 10, size: 1.5, c: '#ffffff' }); break;
      case 'shieldbreak':
        this.add({ kind: 'ring', x, y, r0: 10, r1: 60, life: 22, c: PLAYER_COLORS[o.s ?? 0] });
        this.add({ kind: 'burst', x, y, life: 16, r: 30, c: '#ffffff', rays: 8, ang: 0 });
        for (let i = 0; i < n(24); i++) { const a = R0() * 6.28, sp = 2 + R0() * 4; this.part({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 0.15, drag: 0.95, life: 30 + R0() * 20, size: 2 + R0() * 2, c: PLAYER_COLORS[o.s ?? 0], c2: '#ffffff', kind: 'shard' }); }
        break;
      case 'grabspark': this.add({ kind: 'star', x, y, life: 8, r: 7, c: '#ffffff' }); break;
      case 'armor': this.add({ kind: 'ring', x, y, r0: 6, r1: 20, life: 8, c: '#ffd34d' }); break;
      case 'clank': this.add({ kind: 'burst', x, y, life: 8, r: 10, c: '#ffffff', rays: 4, ang: 0.78 }); break;
      case 'poof': for (let i = 0; i < n(5); i++) this.part({ x, y, vx: RS(1.5), vy: RS(1.5), drag: 0.9, life: 14, size: 2, c: o.c || '#ffffff', kind: 'puff' }); break;
      case 'parry': {
        const c = PLAYER_COLORS[o.s ?? 0];
        this.add({ kind: 'hex', x, y, life: 16, r: 22, c: '#ffffff' }); this.add({ kind: 'ring', x, y, r0: 6, r1: 44, life: 14, c });
        this.add({ kind: 'burst', x, y, life: 14, r: 24, c, rays: 8, ang: 0.4 });
        this.add({ kind: 'text', x, y: y - 34, life: 38, text: 'PARRY!', c });
        break;
      }
      case 'burst': {
        const c = PLAYER_COLORS[o.s ?? 0];
        this.add({ kind: 'ring', x, y, r0: 10, r1: 84, life: 18, c }); this.add({ kind: 'ring', x, y, r0: 4, r1: 60, life: 14, c: '#ffffff' });
        this.add({ kind: 'burst', x, y, life: 18, r: 40, c, rays: 12, ang: 0 });
        this.add({ kind: 'text', x, y: y - 44, life: 40, text: 'BURST!', c });
        for (let i = 0; i < n(22); i++) { const a = R0() * 6.28, sp = 3 + R0() * 5; this.part({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 0.9, life: 20 + R0() * 12, size: 1.5 + R0() * 2, c, c2: '#ffffff', kind: 'shard' }); }
        break;
      }
      case 'arc': this.add({ kind: 'arc', x, y, life: o.life || 10, r: o.r || 24, a0: o.a0 ?? -1, a1: o.a1 ?? 1, w: o.w || 9, flat: o.flat || 1, c: o.c || '#ffffff' }); break;
      case 'cutline': this.add({ kind: 'cut', x, y, x1: o.x1 ?? x, y1: o.y1 ?? y, life: 13, c: o.c || '#ffffff' }); break;
      case 'leaf': {
        const c = palColor('mantis', o.pal ?? 0, 'wing'), c2 = palColor('mantis', o.pal ?? 0, 'jade');
        for (let i = 0; i < n(o.n || 4); i++) this.part({ x: x + RS(8), y: y + RS(8), vx: -(o.dir ?? 1) * R0() * 1.6 + RS(1), vy: -0.6 - R0() * 1.6, g: 0.05, drag: 0.95, life: 22 + R0() * 16, size: 1.5 + R0() * 1.5, c, c2, kind: 'shard' });
        break;
      }
      case 'reflect': this.add({ kind: 'hex', x, y, life: 12, r: 14, c: '#ffffff' }); break;
      case 'wallhit': this.spawn('dust', x, y, { n: 4 }); this.add({ kind: 'star', x, y, life: 8, r: 8, c: '#ffffff' }); break;
      case 'tech': this.add({ kind: 'ring', x, y, r0: 6, r1: 26, life: 12, c: '#ffffff' }); this.add({ kind: 'star', x, y, life: 10, r: 14, c: '#ffffff' }); break;
      case 'ledgeflash': this.add({ kind: 'star', x, y, life: 10, r: 6, c: '#ffffff' }); break;
      case 'respawn':
        this.add({ kind: 'beam', x, y, life: 40, w: 26, c: PLAYER_COLORS[o.s ?? 0] });
        for (let i = 0; i < n(14); i++) this.part({ x: x + RS(18), y: y - R0() * 60, vx: 0, vy: 0.5 + R0(), life: 26, size: 1.5, c: '#ffffff', kind: 'twinkle' });
        break;
      case 'webburst': {
        const web = palColor('webdude', o.pal ?? 0, 'web');
        this.add({ kind: 'web', x, y, life: o.small ? 14 : 22, r: o.small ? 12 : 24, dir: o.dir || 0, c: web, seed: R0() * 1e6 });
        for (let i = 0; i < n(o.small ? 4 : 9); i++) this.part({ x, y, vx: (o.dir || RS(1)) * (1 + R0() * 3) + RS(1), vy: RS(2.2), drag: 0.88, life: 14 + R0() * 8, size: 1.5, c: web, kind: 'px' });
        break;
      }
      case 'speedline': this.add({ kind: 'speed', x, y, life: 8, ang: o.a || 0, c: '#ffffff' }); break;
      case 'plasmapop': {
        const c = palColor('drevil', o.pal ?? 0);
        const r = o.r || 10;
        this.add({ kind: 'glowburst', x, y, life: 12, r, c });
        this.add({ kind: 'ring', x, y, r0: r * 0.4, r1: r * 1.5, life: 10, c });
        for (let i = 0; i < n(5); i++) { const a = R0() * 6.28, sp = 1 + R0() * 2.5; this.part({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 0.9, life: 12, size: 1.5, c, c2: '#ffffff' }); }
        break;
      }
      case 'blast': this.add({ kind: 'blast', x, y, life: 12, dir: o.dir || 1, len: o.len || 30, c: palColor('drevil', o.pal ?? 0) }); break;
      case 'gather': {
        const c = palColor('drevil', o.pal ?? 0);
        for (let i = 0; i < n(o.big ? 6 : 3); i++) { const a = R0() * 6.28, d = 18 + R0() * (o.big ? 40 : 16); this.part({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, tx: x, ty: y, life: 14, size: 1.5, c, c2: '#ffffff', kind: 'home' }); }
        if (this.glow) this.add({ kind: 'glowburst', x, y, life: 6, r: o.big ? 12 : 6, c });
        break;
      }
      case 'pillar': this.add({ kind: 'pillar', x, y, life: o.small ? 12 : 18, h: o.small ? 70 : 120, c: palColor('drevil', o.pal ?? 0), seed: R0() * 1e6 }); break;
      case 'quake': {
        const c = palColor('drevil', o.pal ?? 0);
        this.add({ kind: 'quake', x, y, life: 18, c, w: o.small ? 30 : 60 });
        for (let i = 0; i < n(o.small ? 6 : 14); i++) this.part({ x: x + RS(o.small ? 20 : 50), y: y - 1, vx: RS(2), vy: -1.5 - R0() * 3, g: 0.25, life: 24 + R0() * 10, size: 1.5 + R0() * 2, c: '#9b93ad', c2: '#5a536b', kind: 'rock' });
        break;
      }
      case 'field': this.add({ kind: 'field', x, y, life: 14, r: o.r || 16, c: palColor('drevil', o.pal ?? 0), seed: R0() * 1e6 }); break;
      case 'jetfire': {
        const c = palColor('drevil', o.pal ?? 0);
        for (let i = 0; i < n(o.n || 2); i++) this.part({ x: x + RS(3), y: y + R0() * 3, vx: RS(0.6), vy: 2.5 + R0() * 2.5, drag: 0.9, life: 10 + R0() * 8, size: 2 + R0() * 2, c: '#fff3a0', c2: c, kind: 'flame' });
        break;
      }
      case 'swipe': this.add({ kind: 'speed', x, y, life: 8, ang: o.dir > 0 ? 0 : Math.PI, c: o.c || '#ffffff' }); break;
      case 'ko': {
        const c = PLAYER_COLORS[o.s ?? 0];
        this.add({ kind: 'ko', x, y, life: 50, ang: o.ang, c });
        for (let i = 0; i < n(40); i++) { const a = o.ang + RS(0.7), sp = 3 + R0() * 9; this.part({ x, y, vx: Math.cos(a) * sp, vy: -Math.sin(a) * sp, drag: 0.93, life: 30 + R0() * 30, size: 2 + R0() * 3, c, c2: '#ffffff', kind: 'shard' }); }
        break;
      }
      case 'kohit':
        this.add({ kind: 'burst', x, y, life: 20, r: 36, c: '#ffffff', rays: 12, ang: o.a || 0 });
        this.add({ kind: 'ring', x, y, r0: 10, r1: 70, life: 18, c: '#ffffff' });
        break;
      default: break;
    }
  }

  update() {
    for (const p of this.parts) {
      p.t++;
      if (p.kind === 'home') { p.x += (p.tx - p.x) * 0.18; p.y += (p.ty - p.y) * 0.18; continue; }
      p.vx *= p.drag; p.vy = p.vy * p.drag + p.g;
      p.x += p.vx; p.y += p.vy;
    }
    this.parts = this.parts.filter((p) => p.t < p.life);
    for (const f of this.fx) f.t++;
    this.fx = this.fx.filter((f) => f.t < f.life);
  }

  draw(R) {
    const ctx = R.ctx;
    for (const f of this.fx) drawFx(R, f, this.glow);
    for (const p of this.parts) {
      const k = p.t / p.life;
      const c = p.c2 && k > 0.5 ? p.c2 : p.c;
      let sz = p.size;
      if (p.kind === 'puff') sz = p.size * (1 + k * 1.2);
      if (p.kind === 'flame') sz = p.size * (1 - k * 0.7);
      if (p.kind === 'twinkle') { if ((p.t >> 2) % 2) continue; R.cross(p.x, p.y, 2.5, c); continue; }
      if (p.kind === 'puff') { ctx.globalAlpha = 1 - k; R.disc(p.x, p.y, sz, c); ctx.globalAlpha = 1; continue; }
      const s = Math.max(1, Math.round(sz * R.s));
      ctx.fillStyle = c;
      ctx.fillRect(R.X(p.x) - (s >> 1), R.Y(p.y) - (s >> 1), s, s);
    }
  }
}

function drawFx(R, f, glow) {
  const k = f.t / f.life, ctx = R.ctx;
  switch (f.kind) {
    case 'ring': {
      const r = f.r0 + (f.r1 - f.r0) * (1 - (1 - k) * (1 - k));
      if (f.flat) R.ellipseRing(f.x, f.y, r, r * 0.3, Math.max(1, 2 * (1 - k)), f.c);
      else R.ring(f.x, f.y, r, Math.max(1, 3 * (1 - k)), f.c);
      break;
    }
    case 'burst': {
      const r = f.r * (k < 0.3 ? k / 0.3 : 1 - (k - 0.3) * 0.6);
      if (glow) R.glow(f.x, f.y, f.r * 1.6, f.c, 0.6 * (1 - k));
      for (let i = 0; i < f.rays; i++) {
        const a = f.ang + i * (Math.PI * 2 / f.rays);
        const len = r * (i % 2 ? 0.6 : 1);
        R.wedge(f.x, f.y, a, len, Math.max(1.2, r * 0.22 * (1 - k)), i % 2 ? f.c : '#ffffff');
      }
      if (k < 0.4) R.disc(f.x, f.y, r * 0.35, '#ffffff');
      break;
    }
    case 'star': {
      const r = f.r * (1 - k);
      R.wedge(f.x, f.y, 0, r, 1.5, f.c); R.wedge(f.x, f.y, Math.PI, r, 1.5, f.c);
      R.wedge(f.x, f.y, Math.PI / 2, r, 1.5, f.c); R.wedge(f.x, f.y, -Math.PI / 2, r, 1.5, f.c);
      break;
    }
    case 'slash': {
      const L = f.len * (k < 0.3 ? k / 0.3 : 1), w = 3.5 * (1 - k);
      const dx = Math.cos(f.ang), dy = -Math.sin(f.ang);
      R.thickLine(f.x - dx * L * 0.5, f.y - dy * L * 0.5, f.x + dx * L * 0.5, f.y + dy * L * 0.5, w, f.c);
      break;
    }
    case 'bolt': {
      const r = rng(f.seed | 0);
      let x = f.x, y = f.y;
      const n = 4;
      for (let i = 0; i < n; i++) {
        const a = f.ang + (r() - 0.5) * 1.2, l = f.len / n;
        const nx = x + Math.cos(a) * l, ny = y + Math.sin(a) * l;
        R.line(x, y, nx, ny, i === 0 ? '#ffffff' : f.c, 1);
        x = nx; y = ny;
      }
      break;
    }
    case 'arc': {
      // a crescent that sweeps out quickly and thins as it fades
      const p = Math.min(1, (f.t + 1) / (f.life * 0.35)), fade = 1 - k, N = 12, out = [], inn = [];
      for (let i = 0; i <= N; i++) {
        const u = i / N, a = f.a0 + (f.a1 - f.a0) * u * p, w = f.w * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.1)) * fade;
        const r = f.r * (1 + k * 0.12);
        out.push(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r * f.flat);
        inn.unshift(f.x + Math.cos(a) * (r - w), f.y + Math.sin(a) * (r - w) * f.flat);
      }
      ctx.globalAlpha = 0.75 * fade + 0.1; R.poly([...out, ...inn], f.c);
      ctx.globalAlpha = fade;
      for (let i = 0; i < N; i++) R.thickLine(out[i * 2], out[i * 2 + 1], out[i * 2 + 2], out[i * 2 + 3], 1.8 * fade + 0.4, '#ffffff');
      ctx.globalAlpha = 1;
      break;
    }
    case 'cut': {
      const w = 5 * (1 - k) * (1 - k), mx = (f.x + f.x1) / 2, my = (f.y + f.y1) / 2, L = Math.hypot(f.x1 - f.x, f.y1 - f.y) || 1, nx = -(f.y1 - f.y) / L * w, ny = (f.x1 - f.x) / L * w;
      if (glow) R.glow(mx, my, Math.min(70, L * 0.4), f.c, 0.5 * (1 - k));
      R.poly([f.x, f.y, mx + nx, my + ny, f.x1, f.y1, mx - nx, my - ny], f.c);
      R.poly([f.x, f.y, mx + nx * 0.4, my + ny * 0.4, f.x1, f.y1, mx - nx * 0.4, my - ny * 0.4], '#ffffff');
      break;
    }
    case 'text': drawText(ctx, f.text, R.X(f.x), R.Y(f.y - 10 * Math.min(1, k * 3)), { scale: Math.max(1, Math.round(2 * R.s * (f.t < 4 ? 1.4 : 1))), colors: ['#ffffff', f.c], outline: '#0c0818', align: 'center', alpha: Math.min(1, (1 - k) * 3) }); break;
    case 'hex': R.poly(hexPts(f.x, f.y, f.r * (0.6 + k * 0.6)), null, f.c, 1.5); break;
    case 'beam': {
      const a = 1 - k;
      ctx.globalAlpha = a * 0.7;
      R.rect(f.x - f.w * 0.5 * a, f.y - 300, f.w * a, 300, f.c);
      ctx.globalAlpha = a;
      R.rect(f.x - f.w * 0.15 * a, f.y - 300, f.w * 0.3 * a, 300, '#ffffff');
      ctx.globalAlpha = 1;
      break;
    }
    case 'web': {
      const r = f.r * Math.min(1, k * 3), a0 = f.dir ? (f.dir > 0 ? 0 : Math.PI) : 0, spread = f.dir ? 1.2 : Math.PI;
      const n = f.dir ? 5 : 8;
      const pts = [];
      for (let i = 0; i < n; i++) {
        const a = f.dir ? a0 - spread / 2 + spread * i / (n - 1) : i * Math.PI * 2 / n;
        const ex = f.x + Math.cos(a) * r, ey = f.y + Math.sin(a) * r * 0.85;
        R.line(f.x, f.y, ex, ey, f.c, 1);
        pts.push([f.x + Math.cos(a) * r * 0.55, f.y + Math.sin(a) * r * 0.55 * 0.85]);
      }
      for (let i = 0; i < pts.length - (f.dir ? 1 : 0); i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; R.line(p[0], p[1], q[0], q[1], f.c, 1); }
      break;
    }
    case 'speed': {
      const dx = Math.cos(f.ang), dy = Math.sin(f.ang), a = 1 - k;
      for (let i = -1; i <= 1; i++) {
        const ox = -dy * i * 8, oy = dx * i * 8;
        R.line(f.x + ox - dx * 20, f.y + oy - dy * 20, f.x + ox - dx * (20 + 26 * a), f.y + oy - dy * (20 + 26 * a), f.c, 1);
      }
      break;
    }
    case 'glowburst': {
      const r = f.r * (0.6 + k * 0.8);
      if (glow) R.glow(f.x, f.y, r * 2.2, f.c, 0.7 * (1 - k));
      if (k < 0.5) R.disc(f.x, f.y, r * (1 - k), '#ffffff');
      break;
    }
    case 'blast': {
      const a = 1 - k, L = f.len * (0.6 + k * 0.6), h = 12 * a;
      const x0 = f.x - f.dir * 8, x1 = f.x + f.dir * L;
      if (glow) R.glow((x0 + x1) / 2, f.y, L * 0.8, f.c, 0.6 * a);
      R.rect(Math.min(x0, x1), f.y - h / 2, Math.abs(x1 - x0), h, f.c);
      R.rect(Math.min(x0, x1), f.y - h / 5, Math.abs(x1 - x0), h / 2.5, '#ffffff');
      break;
    }
    case 'pillar': {
      const a = 1 - k, r = rng((f.seed | 0) + (f.t >> 1));
      if (glow) R.glow(f.x, f.y - f.h * 0.5, f.h * 0.7, f.c, 0.5 * a);
      let x = f.x;
      const segs = 8;
      for (let i = 0; i < segs; i++) {
        const y0 = f.y - f.h * i / segs, y1 = f.y - f.h * (i + 1) / segs, nx = f.x + (r() - 0.5) * 18;
        R.thickLine(x, y0, nx, y1, 3 * a + 1, f.c); R.line(x, y0, nx, y1, '#ffffff', 1);
        x = nx;
      }
      break;
    }
    case 'quake': {
      const a = 1 - k, d = f.w * (0.3 + k * 1.2);
      for (const s of [-1, 1]) {
        R.rect(f.x + s * d - 6, f.y - 10 * a, 12, 10 * a, f.c);
        R.rect(f.x + s * d - 3, f.y - 16 * a, 6, 6 * a, '#ffffff');
      }
      if (glow) R.glow(f.x, f.y - 4, f.w, f.c, 0.4 * a);
      break;
    }
    case 'field': {
      const r = f.r * (0.7 + k * 0.5), rr = rng((f.seed | 0) + f.t);
      if (glow) R.glow(f.x, f.y, r * 2, f.c, 0.5 * (1 - k));
      R.ring(f.x, f.y, r, 1.5, f.c);
      for (let i = 0; i < 6; i++) { const a = rr() * 6.28; R.line(f.x + Math.cos(a) * r * 0.4, f.y + Math.sin(a) * r * 0.4, f.x + Math.cos(a + 0.3) * r * 1.1, f.y + Math.sin(a + 0.3) * r * 1.1, '#ffffff', 1); }
      break;
    }
    case 'ko': {
      // a column of light shooting from the blast zone back into the arena
      const a = Math.max(0, 1 - k * 1.1), len = 360 * Math.min(1, k * 4), w = 60 * a + 6;
      const dx = Math.cos(f.ang), dy = -Math.sin(f.ang);
      const nx = -dy, ny = dx;
      const ex = f.x + dx * len, ey = f.y + dy * len;
      ctx.globalAlpha = a;
      R.poly([f.x + nx * w, f.y + ny * w, ex + nx * w * 0.25, ey + ny * w * 0.25, ex - nx * w * 0.25, ey - ny * w * 0.25, f.x - nx * w, f.y - ny * w], f.c);
      R.poly([f.x + nx * w * 0.4, f.y + ny * w * 0.4, ex, ey, f.x - nx * w * 0.4, f.y - ny * w * 0.4], '#ffffff');
      ctx.globalAlpha = 1;
      if (glow) R.glow(f.x, f.y, 90, f.c, 0.8 * a);
      break;
    }
    default: break;
  }
}

function hexPts(x, y, r) { const p = []; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; p.push(x + Math.cos(a) * r, y + Math.sin(a) * r); } return p; }
