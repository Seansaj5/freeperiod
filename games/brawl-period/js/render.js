// The renderer: a low-resolution internal canvas, a camera that pans and zooms out (up to the stage's `view`) to keep
// everyone in frame, fighters rasterized pixel by pixel every frame, effects, then an upscale to the screen with the HUD on top
// ("sharp" = nearest-neighbour to an integer multiple, then a smooth downscale, so pixels stay square and crisp).
import { PixBuf } from './raster.js';
import { fighterJoints } from './anim.js';
import { Chain, solve, ZERO } from './rig.js';
import { createStageArt } from './stage-art.js';
import { RES, settings } from './settings.js';
import { makeCanvas, hexToRgb, clamp, bayer } from './util.js';
import { PLAYER_COLORS } from './fx.js';
import { drawText } from './font.js';
import { CHARS } from './chars/index.js';
import { hurtbox } from './game.js';

const glowCache = new Map();
function glowSprite(color, rpx) {
  const r = Math.max(2, Math.min(160, Math.round(rpx / 2) * 2));
  const key = color + r;
  let c = glowCache.get(key);
  if (c) return c;
  const [cv, ctx] = makeCanvas(r * 2, r * 2);
  const img = ctx.createImageData(r * 2, r * 2);
  const [R, G, B] = hexToRgb(color);
  for (let y = 0; y < r * 2; y++) for (let x = 0; x < r * 2; x++) {
    const d = Math.hypot(x + 0.5 - r, y + 0.5 - r) / r;
    if (d >= 1) continue;
    let a = (1 - d) * (1 - d);
    a = Math.floor(a * 4 + bayer(x, y) * 0.999) / 4; // 4 dithered steps
    const i = (y * r * 2 + x) * 4;
    img.data[i] = R; img.data[i + 1] = G; img.data[i + 2] = B; img.data[i + 3] = Math.round(a * 255);
  }
  ctx.putImageData(img, 0, 0);
  if (glowCache.size > 300) glowCache.delete(glowCache.keys().next().value);
  glowCache.set(key, cv);
  return cv;
}

export class Renderer {
  constructor(display) {
    this.display = display;
    this.dctx = display.getContext('2d');
    this.cam = { x: 0, y: -60, W: 640, H: 360, scale: 1 };
    this.camT = { x: 0, y: -60 };
    this.shakeA = 0; this.shakeX = 0; this.shakeY = 0;
    this.flashA = 0; this.flashC = '#ffffff';
    this.zoomPunch = 0; this.zoomAt = null;
    this.vis = new Map(); // per-fighter visual state (chains, trails)
    this.stage = null; this.stageKey = ''; this.art = null;
    this.t = 0;
    this.darken = 0;
    this.setRes(settings.gfx.res);
  }

  setRes(key) {
    const r = RES[key] || RES.hd;
    this.resKey = key;
    this.W0 = r.w; this.H0 = r.h; this.W = r.w; this.H = r.h; this.s = r.w / 640;
    this.zoom = this.zoom || 1;
    this.sizeCanvas(this.stage ? this.stage.def.view : 1.5);
    this.cam.scale = this.s;
    const [hc, hx] = makeCanvas(this.W0, this.H0);
    this.hudCanvas = hc;
    // what the HUD draws on: always the zoom-1 view, so it never changes size
    this.hudView = { ctx: hx, s: this.s, W: this.W0, H: this.H0, portrait: (...a) => this.portrait(...a) };
    const bw = Math.ceil(190 * this.s), bh = Math.ceil(170 * this.s);
    this.bufs = [0, 1, 2, 3].map(() => new PixBuf(bw, bh));
    this.portraitCache = new Map();
    if (this.stage) { this.stageKey = ''; this.setStage(this.stage); }
    this.sharp = null; this.hudSharp = null;
  }
  sizeCanvas(view) {
    this.zoomMax = view;
    this.WM = Math.ceil(this.W0 * view / 2) * 2; this.HM = Math.ceil(this.H0 * view / 2) * 2;
    if (this.canvas && this.canvas.width === this.WM && this.canvas.height === this.HM) return;
    [this.canvas, this.ctx] = makeCanvas(this.WM, this.HM);
  }
  // stage: a match's stage (id, size and geometry)
  setStage(stage) {
    const key = stage.id + stage.def.size + settings.gfx.fx + this.W0;
    if (this.stageKey === key && this.art) return;
    if (this.art && this.art.dispose) this.art.dispose();
    this.stageKey = key; this.stage = stage;
    this.sizeCanvas(stage.def.view);
    this.art = createStageArt(stage.def, this.W0, this.H0, settings.gfx.fx);
  }
  resetVisuals() { this.vis.clear(); this.camT = null; }

  // ---- pixel helpers (world coordinates) ----
  X(x) { return Math.round((x - this.cam.x) * this.s + this.W / 2 + this.shakeX); }
  Y(y) { return Math.round((y - this.cam.y) * this.s + this.H / 2 + this.shakeY); }
  rect(x, y, w, h, c) { const ctx = this.ctx; ctx.fillStyle = c; const X = this.X(x), Y = this.Y(y); ctx.fillRect(X, Y, Math.max(1, this.X(x + w) - X), Math.max(1, this.Y(y + h) - Y)); }
  disc(x, y, r, c) {
    const ctx = this.ctx, R = Math.max(0.5, r * this.s), cx = (x - this.cam.x) * this.s + this.W / 2 + this.shakeX, cy = (y - this.cam.y) * this.s + this.H / 2 + this.shakeY;
    ctx.fillStyle = c;
    const y0 = Math.floor(cy - R), y1 = Math.ceil(cy + R);
    for (let py = y0; py <= y1; py++) {
      const dy = py + 0.5 - cy;
      if (Math.abs(dy) > R) continue;
      const hw = Math.sqrt(R * R - dy * dy);
      const a = Math.round(cx - hw), b = Math.round(cx + hw);
      if (b > a) ctx.fillRect(a, py, b - a, 1);
    }
  }
  ring(x, y, r, th, c) { this.ellipseRing(x, y, r, r, th, c); }
  ellipseRing(x, y, rx, ry, th, c) {
    const ctx = this.ctx, Rx = rx * this.s, Ry = ry * this.s, T = Math.max(1, th * this.s);
    const cx = (x - this.cam.x) * this.s + this.W / 2 + this.shakeX, cy = (y - this.cam.y) * this.s + this.H / 2 + this.shakeY;
    ctx.fillStyle = c;
    const y0 = Math.floor(cy - Ry), y1 = Math.ceil(cy + Ry);
    const iRx = Math.max(0, Rx - T), iRy = Math.max(0, Ry - T);
    for (let py = y0; py <= y1; py++) {
      const dy = py + 0.5 - cy;
      if (Math.abs(dy) > Ry) continue;
      const ho = Rx * Math.sqrt(1 - (dy * dy) / (Ry * Ry));
      const hi = Math.abs(dy) < iRy ? iRx * Math.sqrt(1 - (dy * dy) / (iRy * iRy)) : 0;
      const a = Math.round(cx - ho), b = Math.round(cx - hi), c2 = Math.round(cx + hi), d = Math.round(cx + ho);
      if (hi > 0) { if (b > a) ctx.fillRect(a, py, b - a, 1); if (d > c2) ctx.fillRect(c2, py, d - c2, 1); }
      else if (d > a) ctx.fillRect(a, py, d - a, 1);
    }
  }
  line(x0, y0, x1, y1, c, th = 1) {
    const ctx = this.ctx; ctx.fillStyle = c;
    let ax = this.X(x0), ay = this.Y(y0); const bx = this.X(x1), by = this.Y(y1);
    const w = Math.max(1, Math.round(th * this.s)), o = w >> 1;
    const dx = Math.abs(bx - ax), dy = -Math.abs(by - ay), sx = ax < bx ? 1 : -1, sy = ay < by ? 1 : -1;
    let err = dx + dy, n = 0;
    for (;;) {
      ctx.fillRect(ax - o, ay - o, w, w);
      if ((ax === bx && ay === by) || ++n > 2000) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; ax += sx; }
      if (e2 <= dx) { err += dx; ay += sy; }
    }
  }
  thickLine(x0, y0, x1, y1, w, c) {
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L * w / 2, ny = dx / L * w / 2;
    this.poly([x0 + nx, y0 + ny, x1 + nx, y1 + ny, x1 - nx, y1 - ny, x0 - nx, y0 - ny], c);
  }
  wedge(x, y, a, len, w, c) {
    const dx = Math.cos(a), dy = Math.sin(a), nx = -dy * w, ny = dx * w;
    this.poly([x + nx, y + ny, x + dx * len, y + dy * len, x - nx, y - ny], c);
  }
  cross(x, y, r, c) { this.line(x - r, y, x + r, y, c, 1); this.line(x, y - r, x, y + r, c, 1); }
  // filled polygon (world points) with optional outline
  poly(pts, fill, stroke = null, sw = 1) {
    const ctx = this.ctx, n = pts.length / 2, P = [];
    for (let i = 0; i < n; i++) P.push((pts[i * 2] - this.cam.x) * this.s + this.W / 2 + this.shakeX, (pts[i * 2 + 1] - this.cam.y) * this.s + this.H / 2 + this.shakeY);
    if (fill) {
      let y0 = 1e9, y1 = -1e9;
      for (let i = 0; i < n; i++) { y0 = Math.min(y0, P[i * 2 + 1]); y1 = Math.max(y1, P[i * 2 + 1]); }
      y0 = Math.max(0, Math.floor(y0)); y1 = Math.min(this.H, Math.ceil(y1));
      ctx.fillStyle = fill;
      const xs = [];
      for (let py = y0; py < y1; py++) {
        const cy = py + 0.5; xs.length = 0;
        for (let i = 0, j = n - 1; i < n; j = i++) {
          const yi = P[i * 2 + 1], yj = P[j * 2 + 1];
          if ((yi > cy) !== (yj > cy)) xs.push(P[i * 2] + (cy - yi) * (P[j * 2] - P[i * 2]) / (yj - yi));
        }
        xs.sort((a, b) => a - b);
        for (let k = 0; k + 1 < xs.length; k += 2) { const a = Math.round(xs[k]), b = Math.round(xs[k + 1]); if (b > a) ctx.fillRect(a, py, b - a, 1); }
      }
    }
    if (stroke) for (let i = 0, j = n - 1; i < n; j = i++) this.line(pts[j * 2], pts[j * 2 + 1], pts[i * 2], pts[i * 2 + 1], stroke, sw);
  }
  glow(x, y, r, c, a = 0.6) {
    if (!settings.gfx.glow || a <= 0.01) return;
    const R = r * this.s, spr = glowSprite(c, R * 2);
    const ctx = this.ctx, prev = ctx.globalCompositeOperation;
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = clamp(a, 0, 1);
    ctx.drawImage(spr, Math.round(this.X(x) - spr.width / 2), Math.round(this.Y(y) - spr.height / 2));
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = prev;
  }

  // ---- camera ----
  updateCamera(match, dt = 1) {
    const st = match.stage, b = st.blast;
    const alive = match.fighters.filter((f) => !f.dead && f.state !== 'out');
    let tx = 0, ty = -60, tz = 1;
    if (alive.length) {
      // frame everyone: the middle of the group, zoomed out just enough; people matter more than bots once it's full
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, sx = 0, sy = 0, wsum = 0;
      for (const f of alive) {
        const w = f.human ? 1.8 : 1, fx = clamp(f.x + (f.vx + f.kbx) * 6, b.l + 110, b.r - 110), fy = clamp(f.y, b.t + 150, b.b - 60);
        x0 = Math.min(x0, fx); x1 = Math.max(x1, fx); y0 = Math.min(y0, fy); y1 = Math.max(y1, fy);
        sx += fx * w; sy += fy * w; wsum += w;
      }
      const need = Math.max((x1 - x0 + 250) / 640, (y1 - y0 + 215) / 360);
      tz = clamp(need, 1, this.zoomMax);
      const over = clamp((need - this.zoomMax) / 0.4, 0, 1);
      tx = (x0 + x1) / 2 * (1 - over) + sx / wsum * over;
      ty = ((y0 + y1) / 2 * (1 - over) + sy / wsum * over) - 62;
    }
    if (match.cine) { const F = match.fighter(match.cine.s); if (F) { tx = F.x; ty = F.y - 60; tz = 1; } }
    // zoom out quickly, back in gently, and hold still for small changes so the pixels don't swim
    if (!this.camT) this.zoom = this.zoomT = tz;
    if (tz > this.zoomT + 0.02 || tz < this.zoomT - 0.1 || match.cine) this.zoomT = tz;
    const dz = this.zoomT - this.zoom;
    this.zoom = Math.abs(dz) < 0.004 ? this.zoomT : this.zoom + dz * (1 - Math.pow(1 - (dz > 0 ? 0.11 : match.cine ? 0.14 : 0.035), dt));
    const hw = 320 * this.zoom, hh = 180 * this.zoom;
    tx = clamp(tx, b.l + hw - 40, b.r - hw + 40);
    ty = clamp(ty, b.t + hh - 30, b.b - hh + 30);
    if (!this.camT) { this.camT = { x: tx, y: ty }; this.cam.x = tx; this.cam.y = ty; }
    const k = 1 - Math.pow(1 - 0.1, dt);
    this.cam.x += (tx - this.cam.x) * k; this.cam.y += (ty - this.cam.y) * k * 0.85;
  }

  shake(a) { this.shakeA = Math.min(14, Math.max(this.shakeA, a * settings.gfx.shake)); }
  flash(a, c = '#ffffff') { if (!settings.gfx.flash) return; this.flashA = Math.max(this.flashA, a); this.flashC = c; }

  // ---- frame ----
  render(match, fx, hud, extra = {}) {
    this.t++;
    const ctx = this.ctx;
    const t = this.t;
    // screen shake (integer pixels)
    if (this.shakeA > 0.2) {
      this.shakeX = Math.round((Math.random() - 0.5) * this.shakeA * this.s);
      this.shakeY = Math.round((Math.random() - 0.5) * this.shakeA * this.s);
      this.shakeA *= 0.84;
    } else { this.shakeX = this.shakeY = 0; this.shakeA = 0; }
    // how much of the canvas this frame uses
    this.W = Math.min(this.WM, Math.round(this.W0 * this.zoom / 2) * 2); this.H = Math.min(this.HM, Math.round(this.H0 * this.zoom / 2) * 2);
    this.cam.W = this.W; this.cam.H = this.H;
    this.art.view(this.W, this.H);
    const camSave = { x: this.cam.x, y: this.cam.y };
    this.cam.x = Math.round(this.cam.x * this.s) / this.s; this.cam.y = Math.round(this.cam.y * this.s) / this.s;
    const scam = { ...this.cam, x: this.cam.x - this.shakeX / this.s, y: this.cam.y - this.shakeY / this.s };
    ctx.imageSmoothingEnabled = false;
    this.art.drawBack(ctx, scam, t);
    if (this.darken > 0.01 || match.cine) {
      const d = match.cine ? 0.55 : this.darken;
      ctx.fillStyle = `rgba(8,4,20,${d})`; ctx.fillRect(0, 0, this.W, this.H);
    }
    this.art.drawStage(ctx, scam, t);
    // respawn platforms + shadows
    for (const F of match.fighters) {
      if (F.state === 'respawn') this.drawRespawnPad(F, t);
      else if (!F.dead && F.state !== 'out') this.drawShadow(F, match);
    }
    // projectiles
    for (const p of match.projs) {
      const def = CHARS[p.ch]?.projectiles?.[p.type];
      if (def && def.draw) def.draw(this, p);
    }
    // fighters: the one who acted last is drawn on top
    const order = [...match.fighters].sort((a, b) => (a.state === 'attack') - (b.state === 'attack'));
    for (const F of order) this.drawFighter(F, match, t);
    fx.draw(this);
    this.art.drawFront(ctx, scam, t);
    if (extra.training) this.drawTraining(match, extra.training);
    // offscreen bubbles + tags
    if (!extra.noTags) for (const F of match.fighters) this.drawTag(F, match);
    this.hudOn = !!hud;
    if (hud) { this.hudView.ctx.clearRect(0, 0, this.W0, this.H0); hud.draw(this.hudView, match, t); }
    if (this.flashA > 0.02) {
      ctx.globalAlpha = Math.min(1, this.flashA); ctx.fillStyle = this.flashC; ctx.fillRect(0, 0, this.W, this.H); ctx.globalAlpha = 1;
      this.flashA *= 0.78;
    }
    if (settings.gfx.scanlines) {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      for (let y = 0; y < this.H; y += 2) ctx.fillRect(0, y, this.W, 1);
    }
    this.cam.x = camSave.x; this.cam.y = camSave.y;
    if (this.zoomPunch > 0.002) this.zoomPunch *= 0.9; else this.zoomPunch = 0;
  }

  drawShadow(F, match) {
    const st = match.stage;
    let py = null;
    const cand = [st.main, ...st.plats];
    for (const P of cand) {
      if (F.x < P.x1 || F.x > P.x2) continue;
      if (P.y < F.y - 2) continue;
      if (py === null || P.y < py) py = P.y;
    }
    if (py === null) return;
    const d = py - F.y;
    if (d > 160) return;
    const w = F.S.width * (1.1 - d / 220);
    this.ctx.globalAlpha = 0.35 * (1 - d / 170);
    this.disc(F.x, py, 0, '#000');
    this.ellipseFill(F.x, py, w, Math.max(1.5, w * 0.22), '#05030c');
    this.ctx.globalAlpha = 1;
  }
  ellipseFill(x, y, rx, ry, c) {
    const ctx = this.ctx, Rx = rx * this.s, Ry = Math.max(0.6, ry * this.s);
    const cx = (x - this.cam.x) * this.s + this.W / 2 + this.shakeX, cy = (y - this.cam.y) * this.s + this.H / 2 + this.shakeY;
    ctx.fillStyle = c;
    for (let py = Math.floor(cy - Ry); py <= Math.ceil(cy + Ry); py++) {
      const dy = (py + 0.5 - cy) / Ry; if (Math.abs(dy) > 1) continue;
      const hw = Rx * Math.sqrt(1 - dy * dy); const a = Math.round(cx - hw), b = Math.round(cx + hw);
      if (b > a) ctx.fillRect(a, py, b - a, 1);
    }
  }

  drawRespawnPad(F, t) {
    const c = PLAYER_COLORS[F.slot % 4];
    const y = F.y + 2;
    this.glow(F.x, y, 30, c, 0.5 + Math.sin(t * 0.2) * 0.1);
    this.rect(F.x - 24, y, 48, 4, '#1a1530');
    this.rect(F.x - 24, y, 48, 1, c);
    this.rect(F.x - 18, y + 4, 36, 2, '#0e0b1c');
    for (let i = 0; i < 3; i++) this.rect(F.x - 14 + i * 12 + ((t >> 2) % 3), y + 6 + i, 2, 2, c);
  }

  visFor(F) {
    let v = this.vis.get(F.slot);
    if (!v || v.char !== F.char.id) {
      const ch = F.char.chain;
      v = { char: F.char.id, chain: ch ? new Chain(ch.n, ch.seg) : null, trail: [], glows: [] };
      this.vis.set(F.slot, v);
    }
    return v;
  }

  drawFighter(F, match, t) {
    if (F.dead || F.state === 'out') return;
    const v = this.visFor(F);
    const { J, pose } = fighterJoints(F, t, v);
    const C = F.char;
    // cape / scarf chain in world space
    if (v.chain) {
      const ch = C.chain;
      let ax, ay;
      if (ch.anchor === 'shoulders') { ax = F.x + (J.shB[0] + J.shF[0]) / 2 - F.facing * 3; ay = F.y + (J.shB[1] + J.shF[1]) / 2 - 1; }
      else { ax = F.x + J.neck[0] - F.facing * 2.5; ay = F.y + J.neck[1] + 1; }
      const mv = F.vx + F.kbx;
      let wind = -mv * 0.22 - F.facing * 0.18 + Math.sin(t * 0.07 + F.slot) * 0.08;
      if (F.capeWhip > 0) { wind -= F.facing * 1.2; F.capeWhip--; }
      if (F.hitlag <= 0) v.chain.step(ax, ay, wind, ch.grav, 0.9);
      v.local = v.chain.p.map((q) => [q[0] - F.x, q[1] - F.y]);
    }
    const buf = this.bufs[F.slot % 4];
    const ox = Math.floor(buf.w / 2), oy = buf.h - Math.ceil(30 * this.s);
    buf.begin(this.s, ox, oy);
    v.glows.length = 0;
    C.draw(buf, J, pose, { chain: v.local, glows: v.glows }, F.pal);
    // tint/flash effects
    let fxo = null;
    if (F.flash > 0 && (F.state === 'hitstun' || F.state === 'attack')) fxo = { flash: Math.min(0.85, F.flash / 9) };
    else if (F.state === 'helpless') fxo = { dark: 0.4 };
    else if (F.state === 'respawn' || (F.invuln > 0 && F.state !== 'ledge')) fxo = ((t >> 2) & 1) ? { tint: [255, 255, 255, 0.45] } : null;
    else if (F.intangible && (F.state === 'roll' || F.state === 'spot' || F.state === 'airdodge' || F.state === 'tech')) fxo = { tint: [200, 230, 255, 0.35], alpha: 0.75 };
    else if (F.state === 'dizzy') fxo = { tint: [255, 230, 120, 0.15 + Math.sin(t * 0.3) * 0.12] };
    else if (F.webbed > 0 || F.state === 'trapped') fxo = { tint: [235, 245, 255, 0.28] };
    else if (F.state === 'attack' && F.charge > 0) fxo = ((t >> 1) & 1) ? { tint: [255, 255, 255, 0.35] } : null;
    else if (F.state === 'attack' && F.move && F.move.armor && F.mf >= F.move.armor.f[0] && F.mf <= F.move.armor.f[1]) fxo = ((t >> 2) & 1) ? { tint: [255, 214, 120, 0.25] } : null;
    buf.finish(fxo);
    let sx = this.X(F.x) - ox, sy = this.Y(F.y) - oy;
    if (F.hitlag > 0 && F.state === 'hitstun') sx += ((t & 1) ? 1 : -1) * Math.max(1, Math.round(this.s * Math.min(4, 1 + F.hitlag * 0.22)));
    if (F.state === 'attack' && F.charge > 0) sx += ((t & 2) ? 1 : -1);
    // dashes leave afterimages
    const dashing = F.state === 'roll' || (F.state === 'airdodge' && F.data?.dir) || (F.moveId === 'dashattack' && Math.abs(F.vx) > 6);
    if (!v.ghosts) v.ghosts = [];
    if (dashing && settings.gfx.trails && !buf.empty && (t & 1)) {
      const [gc, gx] = v.ghosts.length >= 4 ? v.ghosts.shift().cv : makeCanvas(buf.w, buf.h);
      gx.clearRect(0, 0, buf.w, buf.h); gx.globalCompositeOperation = 'source-over'; gx.drawImage(buf.canvas, 0, 0);
      gx.globalCompositeOperation = 'source-atop'; gx.fillStyle = C.hitColor; gx.globalAlpha = 0.7; gx.fillRect(0, 0, buf.w, buf.h); gx.globalAlpha = 1;
      v.ghosts.push({ cv: [gc, gx], x: F.x, y: F.y, a: 0.5 });
    }
    for (const g of v.ghosts) { if (g.a > 0.03) { this.ctx.globalAlpha = g.a; this.ctx.drawImage(g.cv[0], this.X(g.x) - ox, this.Y(g.y) - oy); g.a -= 0.045; } }
    this.ctx.globalAlpha = 1;
    if (!buf.empty) this.ctx.drawImage(buf.canvas, sx, sy);
    for (const g of v.glows) this.glow(F.x + g[0], F.y + g[1], g[2], g[3], g[4]);
    // attack trail (swoosh)
    const m = F.move;
    if (settings.gfx.trails && F.state === 'attack' && m && m.trail && F.mf >= m.trail.f[0] - 1 && F.mf <= m.trail.f[1] + 2) {
      if (v.trailMf !== F.mf) {
        // sample in between frames too, so fast swings leave a smooth arc
        const base = { haF: 'elF', haB: 'elB', toF: 'knF', toB: 'knB', blF: 'haF', blB: 'haB' }[m.trail.j];
        for (const back of [0.66, 0.33, 0]) {
          let Q = J;
          if (back) { const G2 = Object.create(F); G2.mf = Math.max(0, F.mf - back); Q = fighterJoints(G2, t).J; }
          const p = Q[m.trail.j], q = Q[base], bx = F.x - F.vx * back, by = F.y - F.vy * back;
          v.trail.push([bx + p[0], by + p[1], bx + q[0], by + q[1]]);
        }
        v.trailMf = F.mf;
        while (v.trail.length > 13) v.trail.shift();
      }
      this.drawTrail(v.trail, m.trail.energy ? C.energy : C.hitColor, F);
    } else { v.trail.length = 0; v.trailMf = -1; }
    // web / tether line
    if (F.line) {
      const [x0, y0, x1, y1] = F.line;
      const wc = C.palettes[F.pal % C.palettes.length].web || '#ffffff';
      this.line(x0, y0 + 0.5, x1, y1 + 0.5, '#2a2f55', 1);
      this.line(x0, y0, x1, y1, wc, 1);
    }
    // shield bubble
    if (F.state === 'shield' || F.state === 'shieldstun') {
      const k = clamp(F.shieldHP / 50, 0, 1);
      const r = F.S.shieldR * (0.45 + 0.55 * k);
      const cy = F.y - F.S.height * 0.5;
      const c = PLAYER_COLORS[F.slot % 4];
      this.ctx.globalAlpha = 0.28 + (F.state === 'shieldstun' ? 0.2 : 0);
      this.disc(F.x, cy, r, c);
      this.ctx.globalAlpha = 1;
      this.ring(F.x, cy, r, 1.4, c);
      this.ring(F.x - r * 0.3, cy - r * 0.35, r * 0.28, 1, '#ffffff');
    }
    // dizzy stars
    if (F.state === 'dizzy' || F.state === 'trapped') {
      const hy = F.y - F.S.height - 6;
      for (let i = 0; i < 3; i++) { const a = t * 0.12 + i * 2.09; this.cross(F.x + Math.cos(a) * 12, hy + Math.sin(a) * 3, 2, i === 1 ? '#ffe36b' : '#ffffff'); }
    }
    // DR. EVIL super beam
    if (F.moveId === 'super' && F.char.id === 'drevil' && F.mf >= 24 && F.mf <= 90) this.drawBeam(F, t);
    if (F.state === 'trapped' || (F.state === 'captured' && match.fighters.some((o) => o.moveId === 'super' && o.char.id === 'webdude' && o.data?.victim === F))) this.drawWebWrap(F, t);
  }

  drawTrail(tr, c, F) {
    if (tr.length < 2) return;
    // a crescent: thin and faint at its tail, wide and bright at the limb or blade that made it
    const n = tr.length - 1, inner = (p, k) => [p[0] + (p[2] - p[0]) * k, p[1] + (p[3] - p[1]) * k];
    for (let i = 1; i <= n; i++) {
      const a = tr[i - 1], b = tr[i], ka = (i - 1) / n, kb = i / n;
      const a1 = inner(a, ka * 0.75), b1 = inner(b, kb * 0.75);
      this.ctx.globalAlpha = 0.12 + 0.4 * kb;
      this.poly([a[0], a[1], b[0], b[1], b1[0], b1[1], a1[0], a1[1]], c);
      this.ctx.globalAlpha = 0.3 + 0.65 * kb;
      this.thickLine(a[0], a[1], b[0], b[1], 0.8 + kb * 1.8, '#ffffff');
    }
    this.ctx.globalAlpha = 1;
    void F;
  }

  drawBeam(F, t) {
    const pal = F.char.palettes[F.pal % F.char.palettes.length];
    const c = pal.energy;
    const k = F.mf < 30 ? (F.mf - 24) / 6 : F.mf > 84 ? Math.max(0, 1 - (F.mf - 84) / 6) : 1;
    const x0 = F.x + F.facing * 26, x1 = F.x + F.facing * 900, y = F.y - 44;
    const h = (34 + Math.sin(t * 0.8) * 3) * k + (F.mf >= 86 && F.mf <= 88 ? 14 : 0);
    const L = Math.min(x0, x1), Wd = Math.abs(x1 - x0);
    this.glow(F.x + F.facing * 60, y, 70, c, 0.7 * k);
    this.rect(L, y - h / 2 - 3, Wd, h + 6, '#2a0830');
    this.rect(L, y - h / 2, Wd, h, c);
    this.rect(L, y - h / 3.2, Wd, h / 1.6, '#ffb8f8');
    this.rect(L, y - h / 7, Wd, h / 3.5, '#ffffff');
    for (let i = 0; i < 6; i++) {
      const px = F.x + F.facing * (40 + ((t * 9 + i * 137) % 820));
      this.rect(px, y - h / 2 - 2 + ((i * 13) % Math.max(1, h)), 10, 1, '#ffffff');
    }
    this.disc(x0, y, h * 0.6, '#ffffff');
  }

  drawWebWrap(F, t) {
    const H = F.S.height, wc = '#eef8ff';
    for (let i = 0; i < 5; i++) {
      const y = F.y - H * (0.15 + i * 0.17);
      const w = F.S.width * 0.75 + (i % 2) * 2;
      this.line(F.x - w, y + 2, F.x + w, y - 2, wc, 1);
    }
    this.line(F.x - 4, F.y - H, F.x + 3, F.y, wc, 1);
    void t;
  }

  drawTag(F, match) {
    if (F.dead || F.state === 'out') return;
    const c = PLAYER_COLORS[F.slot % 4];
    const label = F.cpu ? 'CPU' : 'P' + (F.slot + 1);
    const hx = this.X(F.x), hy = this.Y(F.y - F.S.height - 14);
    const offscreen = hx < 4 || hx > this.W - 4 || hy < 4 || this.Y(F.y) > this.H - 4;
    const sc = Math.max(1, Math.round(this.s));
    if (!offscreen) {
      if (match.fighters.length > 1 && F.state !== 'respawn') {
        drawText(this.ctx, label, hx, hy - 4 * sc, { scale: sc, colors: [c], outline: '#0b0716', align: 'center' });
        const ay = hy + 5 * sc;
        this.ctx.fillStyle = c; this.ctx.fillRect(hx - sc, ay, sc * 3, sc); this.ctx.fillRect(hx, ay + sc, sc, sc);
      }
      return;
    }
    // bubble at the screen edge pointing at an offscreen fighter
    const R = 13 * this.s;
    const bx = clamp(hx, R + 4, this.W - R - 4), by = clamp(this.Y(F.y - F.S.height * 0.5), R + 4, this.H - R - 52 * this.s * this.zoom);
    const ctx = this.ctx;
    const save = { x: this.cam.x, y: this.cam.y, sx: this.shakeX, sy: this.shakeY };
    this.shakeX = this.shakeY = 0;
    const wx = (bx - this.W / 2) / this.s + this.cam.x, wy = (by - this.H / 2) / this.s + this.cam.y;
    this.disc(wx, wy, 13.5, '#0b0716');
    this.disc(wx, wy, 12, c);
    this.disc(wx, wy, 10, '#1b1530');
    const por = this.portrait(F.char, F.pal, Math.round(18 * this.s));
    ctx.drawImage(por, Math.round(bx - por.width / 2), Math.round(by - por.height / 2));
    drawText(ctx, label, bx, by + R + 2, { scale: sc, colors: [c], outline: '#0b0716', align: 'center' });
    Object.assign(this, { shakeX: save.sx, shakeY: save.sy });
  }

  // head-and-shoulders portrait of a character (cached canvas)
  portrait(char, pal, size) {
    const key = char.id + pal + ':' + size;
    let c = this.portraitCache.get(key);
    if (c) return c;
    c = renderPortrait(char, pal, size);
    this.portraitCache.set(key, c);
    return c;
  }

  drawTraining(match, tr) {
    const ctx = this.ctx;
    if (tr.hitboxes) {
      for (const F of match.fighters) {
        if (F.dead) continue;
        const H = hurtbox(F);
        ctx.globalAlpha = 0.35;
        this.thickLine(H.x1, H.y1, H.x2, H.y2, H.r * 2, F.intangible ? '#5af2ff' : '#ffd34d');
        this.disc(H.x1, H.y1, H.r, F.intangible ? '#5af2ff' : '#ffd34d'); this.disc(H.x2, H.y2, H.r, F.intangible ? '#5af2ff' : '#ffd34d');
        ctx.globalAlpha = 1;
        for (const b of match.activeHitboxes(F)) {
          ctx.globalAlpha = 0.55;
          this.disc(b.x, b.y, b.h.r, b.h.grab || b.h.cmd ? '#b04dff' : '#ff3048');
          ctx.globalAlpha = 1;
          this.ring(b.x, b.y, b.h.r, 1, '#ffffff');
        }
      }
      for (const p of match.projs) { ctx.globalAlpha = 0.5; this.disc(p.x, p.y, p.r, '#ff3048'); ctx.globalAlpha = 1; }
      for (const L of match.stage.ledges) this.rect(L.x - 2, L.y - 2, 4, 4, L.occupant ? '#ff3048' : '#5af2ff');
    }
    if (tr.trajectory && match.lastHit && match.lastHit.path) {
      const p = match.lastHit.path;
      for (let i = 0; i + 1 < p.length; i += 4) this.rect(p[i] - 1, p[i + 1] - 1, 2, 2, '#ffffff');
    }
  }

  // ---- present to the screen ----
  present() {
    const d = this.display, dctx = this.dctx;
    const dw = d.width, dh = d.height;
    // letterbox 16:9
    let w = dw, h = Math.round(dw * 9 / 16);
    if (h > dh) { h = dh; w = Math.round(dh * 16 / 9); }
    const filter = settings.gfx.filter;
    let x = Math.floor((dw - w) / 2), y = Math.floor((dh - h) / 2);
    if (filter === 'integer') {
      const k = Math.max(1, Math.floor(Math.min(dw / this.W0, dh / this.H0)));
      w = this.W0 * k; h = this.H0 * k; x = Math.floor((dw - w) / 2); y = Math.floor((dh - h) / 2);
    }
    dctx.fillStyle = '#05030a';
    if (x > 0) { dctx.fillRect(0, 0, x, dh); dctx.fillRect(x + w, 0, dw - x - w, dh); }
    if (y > 0) { dctx.fillRect(0, 0, dw, y); dctx.fillRect(0, y + h, dw, dh - y - h); }
    let src = this.canvas;
    const zp = this.zoomPunch;
    let sx = 0, sy = 0, sw = this.W, sh = this.H;
    if (zp > 0.002) { const z = 1 + zp; sw = this.W / z; sh = this.H / z; const fx = this.zoomAt ? this.zoomAt[0] : this.W / 2, fy = this.zoomAt ? this.zoomAt[1] : this.H / 2; sx = clamp(fx - sw / 2, 0, this.W - sw); sy = clamp(fy - sh / 2, 0, this.H - sh); }
    if (filter === 'sharp' && (w % this.W !== 0 || zp > 0.002)) {
      const k = Math.max(1, Math.ceil(w / this.W)), mw = w + this.WM, mh = h + this.HM;
      if (!this.sharp || this.sharp.width !== mw || this.sharp.height !== mh) [this.sharp, this.sharpCtx] = makeCanvas(mw, mh);
      this.sharpCtx.imageSmoothingEnabled = false;
      this.sharpCtx.drawImage(src, 0, 0, this.W, this.H, 0, 0, this.W * k, this.H * k);
      dctx.imageSmoothingEnabled = true; dctx.imageSmoothingQuality = 'high';
      dctx.drawImage(this.sharp, sx * k, sy * k, sw * k, sh * k, x, y, w, h);
    } else {
      dctx.imageSmoothingEnabled = filter === 'smooth';
      dctx.drawImage(src, sx, sy, sw, sh, x, y, w, h);
    }
    if (this.hudOn) {
      const k = Math.max(1, Math.ceil(w / this.W0));
      if (filter === 'sharp' && w % this.W0 !== 0) {
        if (!this.hudSharp || this.hudSharp.width !== this.W0 * k) { [this.hudSharp, this.hudSharpCtx] = makeCanvas(this.W0 * k, this.H0 * k); }
        this.hudSharpCtx.imageSmoothingEnabled = false;
        this.hudSharpCtx.clearRect(0, 0, this.W0 * k, this.H0 * k);
        this.hudSharpCtx.drawImage(this.hudCanvas, 0, 0, this.W0 * k, this.H0 * k);
        dctx.imageSmoothingEnabled = true; dctx.imageSmoothingQuality = 'high';
        dctx.drawImage(this.hudSharp, x, y, w, h);
      } else { dctx.imageSmoothingEnabled = filter === 'smooth'; dctx.drawImage(this.hudCanvas, x, y, w, h); }
    }
    this.viewRect = { x, y, w, h };
  }
}

export function renderPortrait(char, pal, size, kind = 'bust') {
  // draw the idle pose into a buffer at a scale that fits a head-and-shoulders crop
  const H = char.stats.height;
  const scale = kind === 'bust' ? size / (H * 0.55) : size / (H * 1.25);
  const bw = Math.ceil(size * (kind === 'bust' ? 1.6 : 1.4)), bh = Math.ceil(size * (kind === 'bust' ? 1.9 : 1.35));
  const buf = new PixBuf(bw, bh);
  const oy = kind === 'bust' ? Math.round(bh * 0.5 + H * 0.66 * scale) : Math.round(bh - 4 * scale);
  buf.begin(scale, Math.floor(bw / 2), oy);
  const pose = kind === 'victory' ? char.anims.victory(0) : { ...char.anims.idle(0) };
  drawStatic(char, pose, buf, pal);
  buf.finish();
  const [c, ctx] = makeCanvas(kind === 'bust' ? size : bw, kind === 'bust' ? size : bh);
  if (kind === 'bust') ctx.drawImage(buf.canvas, Math.round((size - bw) / 2), Math.round(size * 0.5 - bh * 0.5 + size * 0.12));
  else ctx.drawImage(buf.canvas, 0, 0);
  return c;
}
function drawStatic(char, pose0, buf, pal) {
  const pose = { ...ZERO, ...(char.base || {}), ...pose0 };
  const J = solve(pose, char.dims, 1, true);
  const glows = [];
  // a settled cape/scarf hanging behind
  let chain = null;
  if (char.chain) {
    const a = char.chain.anchor === 'shoulders' ? [(J.shB[0] + J.shF[0]) / 2 - 3, (J.shB[1] + J.shF[1]) / 2 - 1] : [J.neck[0] - 2.5, J.neck[1] + 1];
    chain = [];
    for (let i = 0; i < char.chain.n; i++) chain.push([a[0] - i * char.chain.seg * 0.35, a[1] + i * char.chain.seg * 0.9]);
  }
  char.draw(buf, J, pose, { chain, glows }, pal);
}
