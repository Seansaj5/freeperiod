// In-match HUD drawn into the internal canvas with the bitmap font: damage cards, stocks, super meters, timer,
// countdown, GAME!, and the training-mode readout.
import { drawText, textWidth } from './font.js';
import { PLAYER_COLORS } from './fx.js';
import { clamp, mixHex } from './util.js';

function pctColor(p) {
  const stops = [[0, '#ffffff'], [40, '#fff1a0'], [80, '#ffb347'], [120, '#ff6a3d'], [170, '#e8243c'], [230, '#8e0f26']];
  for (let i = 1; i < stops.length; i++) {
    if (p <= stops[i][0]) { const [a, ca] = stops[i - 1], [b, cb] = stops[i]; return mixHex(ca, cb, (p - a) / (b - a)); }
  }
  return stops[stops.length - 1][1];
}
const darker = (c) => mixHex(c, '#1a0a14', 0.45);

export class Hud {
  constructor() { this.st = new Map(); this.count = null; this.countT = 0; this.banner = null; this.bannerT = 0; this.msg = null; }
  reset() { this.st.clear(); this.count = null; this.banner = null; this.msg = null; }
  countdown(n) { this.count = n; this.countT = 0; }
  showBanner(text, color = '#ffffff', frames = 90) { this.banner = { text, color, frames }; this.bannerT = 0; }
  toast(text, frames = 120) { this.msg = { text, frames, t: 0 }; }

  draw(R, match, t) {
    const ctx = R.ctx, s = R.s, W = R.W, H = R.H;
    const u = (v) => Math.round(v * s);
    const fs = Math.max(1, Math.round(s));
    const n = match.fighters.length;
    const cw = u(136), ch = u(42), gap = u(8);
    const total = n * cw + (n - 1) * gap;
    let x0 = Math.round((W - total) / 2);
    const y0 = H - ch - u(6);
    // combo counters belong to whoever is landing the hits
    for (const B of match.fighters) {
      const A = B.lastHitBy, a = A && this.st.get(A.slot);
      if (a && B.combo >= 2 && B.comboTimer > 0) { if (!a.cb || a.cb.n !== B.combo) a.cbPop = 8; a.cb = { n: B.combo, d: B.comboDmg || 0 }; a.cbT = 60; }
    }
    for (const F of match.fighters) {
      let st = this.st.get(F.slot);
      if (!st) { st = { pct: F.percent, shake: 0, stocks: F.stocks, pop: 0 }; this.st.set(F.slot, st); }
      if (F.percent > st.pct + 0.05) st.shake = 14;
      if (F.stocks < st.stocks) st.pop = 40;
      st.pct = F.percent; st.stocks = F.stocks;
      if (st.shake > 0) st.shake--;
      if (st.pop > 0) st.pop--;
      const pc = PLAYER_COLORS[F.slot % 4];
      const out = F.state === 'out';
      // panel
      ctx.globalAlpha = out ? 0.45 : 0.86;
      ctx.fillStyle = '#0c0818'; ctx.fillRect(x0, y0, cw, ch);
      ctx.fillStyle = darker(pc); ctx.fillRect(x0, y0, cw, u(2));
      ctx.fillStyle = pc; ctx.fillRect(x0, y0, u(3), ch);
      ctx.fillStyle = '#ffffff22'; ctx.fillRect(x0 + u(3), y0 + u(2), cw - u(3), Math.max(1, u(1)));
      ctx.globalAlpha = 1;
      // portrait
      const ps = u(34);
      const por = R.portrait(F.char, F.pal, ps);
      ctx.fillStyle = mixHex(pc, '#0c0818', 0.72); ctx.fillRect(x0 + u(6), y0 + u(5), ps, ps);
      ctx.drawImage(por, x0 + u(6), y0 + u(5));
      // name + tag
      // the P1 / CPU tag sits on the portrait's lower edge so the whole name fits
      const tag = F.cpu ? 'CPU' + F.cpu : 'P' + (F.slot + 1);
      const th = 7 * fs + 2;
      ctx.fillStyle = 'rgba(12, 8, 24, 0.82)'; ctx.fillRect(x0 + u(6), y0 + u(5) + ps - th, ps, th);
      drawText(ctx, tag, x0 + u(6) + Math.round(ps / 2), y0 + u(5) + ps - th + 1, { scale: fs, colors: [pc], outline: '#0c0818', align: 'center' });
      const maxW = cw - u(48);
      let name = (F.name || F.char.name).toUpperCase().slice(0, 14);
      while (name.length > 3 && textWidth(name, fs) > maxW) name = name.slice(0, -1);
      drawText(ctx, name, x0 + u(44), y0 + u(5), { scale: fs, colors: ['#ffffff', '#c9c3dd'], outline: '#0c0818' });
      // damage
      if (!out) {
        const pct = Math.floor(F.percent);
        const col = pctColor(F.percent);
        const sh = st.shake > 0 ? Math.round((Math.random() - 0.5) * st.shake * 0.5 * s) : 0;
        const big = Math.max(2, Math.round(3 * s));
        const txt = String(pct);
        const tw = textWidth(txt, big);
        const px = x0 + u(46) + sh, py = y0 + u(14) + (st.shake > 10 ? -fs : 0);
        drawText(ctx, txt, px, py, { scale: big, colors: ['#ffffff', col, darker(col)], outline: '#0c0818', outlineW: Math.max(1, Math.round(s * 1.4)), shadow: '#00000099' });
        drawText(ctx, '%', px + tw + u(3), py + big * 3, { scale: Math.max(1, Math.round(big / 2)), colors: [col], outline: '#0c0818' });
      } else {
        drawText(ctx, 'OUT', x0 + u(50), y0 + u(17), { scale: Math.max(1, Math.round(2 * s)), colors: ['#8e8aa0'], outline: '#0c0818' });
      }
      if (st.cbT > 0) {
        st.cbT--; if (st.cbPop > 0) st.cbPop--;
        const n = st.cb.n, hot = n >= 8 ? '#ff5df2' : n >= 5 ? '#ff8a3d' : '#ffe36b', sc = Math.max(2, Math.round((2 + (st.cbPop > 4 ? 0.6 : 0)) * s));
        drawText(ctx, n + ' HITS', x0 + cw / 2, y0 - u(32), { scale: sc, colors: ['#ffffff', hot], outline: '#0c0818', align: 'center', alpha: Math.min(1, st.cbT / 14) });
        drawText(ctx, Math.round(st.cb.d) + '%', x0 + cw / 2, y0 - u(10), { scale: fs, colors: [hot], outline: '#0c0818', align: 'center', alpha: Math.min(1, st.cbT / 14) });
      }
      // stocks
      if (!match.training) {
        const sz = u(6);
        const sx = x0 + cw - u(6) - sz;
        for (let i = 0; i < Math.min(F.stocks, 6); i++) {
          const yy = y0 + u(15) + i * (sz + u(1));
          if (yy + sz > y0 + ch - u(6)) break;
          ctx.fillStyle = '#0c0818'; ctx.fillRect(sx - 1, yy - 1, sz + 2, sz + 2);
          ctx.fillStyle = pc; ctx.fillRect(sx, yy, sz, sz);
          ctx.fillStyle = '#ffffff99'; ctx.fillRect(sx, yy, sz, Math.max(1, u(1)));
        }
        if (F.stocks > 6) drawText(ctx, 'x' + F.stocks, sx - u(2), y0 + u(15), { scale: fs, colors: ['#ffffff'], outline: '#0c0818', align: 'right' });
        if (st.pop > 0) drawText(ctx, '-1', x0 + cw - u(14), y0 - u(10) - (40 - st.pop) * 0.3 * s, { scale: Math.max(1, Math.round(2 * s)), colors: ['#ff5d6c'], outline: '#0c0818', alpha: Math.min(1, st.pop / 15) });
      }
      // super meter
      if (match.rules.supers) {
        const bw = cw - u(50), bx = x0 + u(44), by = y0 + ch - u(6), bh = Math.max(2, u(3));
        ctx.fillStyle = '#05030a'; ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
        ctx.fillStyle = '#2a2340'; ctx.fillRect(bx, by, bw, bh);
        const full = F.meter >= 100;
        const fw = Math.round(bw * clamp(F.meter / 100, 0, 1));
        ctx.fillStyle = full ? ((t >> 2) & 1 ? '#ffffff' : F.char.hitColor) : F.char.hitColor;
        ctx.fillRect(bx, by, fw, bh);
        // the half mark: enough for a Burst
        ctx.fillStyle = F.meter >= 50 ? '#ffffff' : '#8d86a3'; ctx.fillRect(bx + (bw >> 1), by - 1, Math.max(1, u(1)), bh + 2);
        if (full) drawText(ctx, 'SUPER!', bx + bw, by - u(9), { scale: fs, colors: ['#ffffff', F.char.hitColor], outline: '#0c0818', align: 'right' });
      }
      x0 += cw + gap;
    }
    // timer
    if (match.rules.time && match.timeLeft >= 0) {
      const sec = Math.ceil(match.timeLeft / 60);
      const txt = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
      drawText(ctx, txt, W / 2, u(6), { scale: Math.max(2, Math.round(2 * s)), colors: sec <= 10 ? ['#ff8a8a', '#ff3048'] : ['#ffffff', '#cfc8e8'], outline: '#0c0818', align: 'center' });
    }
    // countdown
    if (this.count != null) {
      this.countT++;
      const k = this.countT;
      const txt = this.count > 0 ? String(this.count) : 'GO!';
      const sc = Math.max(3, Math.round((this.count > 0 ? 9 : 11) * s * (k < 6 ? 1.3 - k * 0.05 : 1)));
      const a = this.count > 0 ? 1 : clamp(1 - (k - 30) / 20, 0, 1);
      drawText(ctx, txt, W / 2, H / 2 - sc * 4, { scale: sc, colors: this.count > 0 ? ['#ffffff', '#ffe36b', '#ff8a3d'] : ['#ffffff', '#7cf5ff', '#3d8bff'], outline: '#0c0818', outlineW: Math.max(2, Math.round(s * 2)), shadow: '#000000aa', align: 'center', alpha: a });
      if ((this.count === 0 && k > 50) || k > 60) this.count = null;
    }
    if (this.banner) {
      this.bannerT++;
      const k = this.bannerT, b = this.banner;
      const sc = Math.max(3, Math.round(10 * s * (k < 8 ? 1.4 - k * 0.05 : 1)));
      const a = clamp((b.frames - k) / 20, 0, 1);
      ctx.globalAlpha = 0.5 * a; ctx.fillStyle = '#05030a'; ctx.fillRect(0, H / 2 - sc * 6, W, sc * 12); ctx.globalAlpha = 1;
      drawText(ctx, b.text, W / 2, H / 2 - sc * 3.5, { scale: sc, colors: ['#ffffff', b.color, darker(b.color)], outline: '#0c0818', outlineW: Math.max(2, Math.round(s * 2)), shadow: '#000000aa', align: 'center', alpha: a });
      if (k > b.frames) this.banner = null;
    }
    if (this.msg) {
      this.msg.t++;
      const a = clamp((this.msg.frames - this.msg.t) / 20, 0, 1);
      drawText(ctx, this.msg.text, W / 2, u(26), { scale: fs, colors: ['#ffffff'], outline: '#0c0818', align: 'center', alpha: a });
      if (this.msg.t > this.msg.frames) this.msg = null;
    }
    // super cut-in
    if (match.cine) {
      const F = match.fighter(match.cine.s);
      if (F) {
        const k = 1 - match.cine.t / match.cine.total;
        const bandH = u(70), by = Math.round(H * 0.3);
        const slide = Math.round((1 - Math.min(1, k * 4)) * W);
        ctx.fillStyle = '#05030a'; ctx.fillRect(slide, by - u(4), W, bandH + u(8));
        ctx.fillStyle = F.char.hitColor; ctx.fillRect(slide, by, W, bandH);
        ctx.fillStyle = '#0c0818'; ctx.fillRect(slide, by + u(6), W, bandH - u(12));
        for (let i = 0; i < 10; i++) { ctx.fillStyle = '#ffffff18'; ctx.fillRect(slide + ((i * 97 + t * 14) % W), by + u(8) + (i * 7) % (bandH - u(16)), u(40), Math.max(1, u(1))); }
        const por = R.portrait(F.char, F.pal, u(62));
        ctx.drawImage(por, slide + u(30), by + u(4));
        const name = F.char.moves.super.name.toUpperCase();
        drawText(ctx, name, slide + u(110), by + u(18), { scale: Math.max(2, Math.round(3 * s)), colors: ['#ffffff', F.char.hitColor], outline: '#05030a', shadow: '#000000aa' });
        drawText(ctx, (F.name || F.char.name).toUpperCase(), slide + u(112), by + u(46), { scale: fs, colors: ['#cfc8e8'], outline: '#05030a' });
      }
    }
  }

  drawTraining(R, match, tr, info) {
    const ctx = R.ctx, s = R.s, u = (v) => Math.round(v * s), fs = Math.max(1, Math.round(s));
    const lines = [];
    const L = match.lastHit;
    lines.push(['TRAINING', '#7cf5ff']);
    lines.push(['SPEED ' + (tr.speed === 1 ? '1X' : tr.speed === 0.5 ? '1/2' : tr.speed === 0.25 ? '1/4' : 'PAUSED'), '#ffffff']);
    if (L) {
      lines.push([String(L.move).toUpperCase(), '#ffe36b']);
      lines.push(['DMG ' + L.dmg + '%  KB ' + L.kb, '#ffffff']);
      lines.push(['HITSTUN ' + L.hitstun + 'F  ANGLE ' + L.ang, '#ffffff']);
      if (L.adv != null) lines.push(['ADVANTAGE ' + (L.adv >= 0 ? '+' : '') + L.adv + 'F  COMBO ' + L.comboDmg + '%', L.adv >= 0 ? '#9dff7c' : '#ff9d8a']);
      if (L.frames && L.frames.startup) lines.push(['STARTUP ' + L.frames.startup + 'F  TOTAL ' + L.frames.total + 'F', '#c9c3dd']);
    } else lines.push(['HIT THE DUMMY!', '#c9c3dd']);
    const dummy = match.fighters.find((f) => !f.human);
    if (dummy && dummy.combo >= 2) lines.push([dummy.combo + ' HIT COMBO!', '#ff8a3d']);
    if (info) for (const l of info) lines.push([l, '#8e8aa0']);
    const lh = u(10), w = u(178), h = lines.length * lh + u(8);
    ctx.globalAlpha = 0.8; ctx.fillStyle = '#0c0818'; ctx.fillRect(u(6), u(6), w, h); ctx.globalAlpha = 1;
    ctx.fillStyle = '#7cf5ff'; ctx.fillRect(u(6), u(6), w, Math.max(1, u(1)));
    lines.forEach(([txt, c], i) => drawText(ctx, txt, u(11), u(11) + i * lh, { scale: fs, colors: [c], outline: '#0c0818' }));
  }
}
