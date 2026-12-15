// Input devices -> per-player controller frames { x, y (up = +1), jump, attack, special, shield, grab, smash, super, taunt,
// cx, cy (C-stick), ax, ay (aim from the trackpad pointer) }.
import { schemeKeys, settings } from './settings.js';

const PAD_DZ = 0.28;

export class Input {
  constructor(el) {
    this.el = el;
    this.keys = new Set();
    this.pressedQ = [];
    this.mouse = { x: 0, y: 0, b: [false, false, false], down: [0, 0, 0], inside: false, moved: 0, sweep: 0 };
    this.touch = { active: false, x: 0, y: 0, attack: false, special: false, jump: false, shield: false, grab: false, smash: false, super: false };
    this.onKey = null;
    this.listen();
  }
  listen() {
    const blockKeys = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Slash', 'Quote', 'Backquote']);
    addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) return;
      if (blockKeys.has(e.code)) e.preventDefault();
      if (!e.repeat) { this.keys.add(e.code); if (this.onKey) this.onKey(e); }
    });
    addEventListener('keyup', (e) => { this.keys.delete(e.code); });
    addEventListener('blur', () => { this.keys.clear(); this.mouse.b = [false, false, false]; });
    const el = this.el;
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') return;
      let b = e.button;
      if (b === 0 && e.ctrlKey) b = 2; // Mac: Ctrl+click = right click
      if (b > 2) return;
      this.mouse.b[b] = true; this.mouse.down[b]++;
      this.mouse.x = e.offsetX; this.mouse.y = e.offsetY;
      try { el.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      e.preventDefault();
    });
    addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') return; this.mouse.b = [false, false, false]; });
    el.addEventListener('pointermove', (e) => { 
      if (e.pointerType === 'touch') return;
      const M = this.mouse, now = performance.now();
      // `sweep` = how far the pointer travelled just now: a click only aims when you really moved to aim
      M.sweep = (now - M.moved > 350 ? 0 : M.sweep * Math.exp(-(now - M.moved) / 400)) + Math.hypot(e.offsetX - M.x, e.offsetY - M.y);
      M.x = e.offsetX; M.y = e.offsetY; M.inside = true; M.moved = now;
    });
    el.addEventListener('pointerleave', () => { this.mouse.inside = false; });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  pads() {
    const out = [];
    const list = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of list) if (p && p.connected) out.push(p);
    return out;
  }
}

function k(keys, set) { for (const c of set) if (keys.has(c)) return true; return false; }

// One local player's controller
export class Controller {
  constructor(kind, input, opts = {}) {
    this.kind = kind; this.input = input; this.opts = opts;
    this.lastDown = [0, 0, 0];
    this.aim = { x: 0, y: 0, t: 0 };
    this.mouseAttack = false; this.mouseSpecial = false;
  }
  // F = the fighter (for pointer aim), view = { toWorld(px, py) }
  read(F, view) {
    const I = this.input;
    const o = { x: 0, y: 0, jump: false, attack: false, special: false, shield: false, grab: false, smash: false, super: false, taunt: false, cx: 0, cy: 0, ax: 0, ay: 0, dig: !this.kind.startsWith('pad') };
    if (this.kind === 'solo' || this.kind === 'p1' || this.kind === 'p2') {
      const K = schemeKeys(this.kind), keys = I.keys;
      const mouse = I.mouse;
      const has = (act) => {
        const list = K[act] || [];
        for (const c of list) {
          if (c === 'Mouse0') { if (mouse.b[0]) return true; continue; }
          if (c === 'Mouse2') { if (mouse.b[2]) return true; continue; }
          if (keys.has(c)) return true;
        }
        return false;
      };
      o.x = (has('right') ? 1 : 0) - (has('left') ? 1 : 0);
      o.y = (has('up') ? 1 : 0) - (has('down') ? 1 : 0);
      o.jump = has('jump'); o.attack = has('attack'); o.special = has('special'); o.shield = has('shield');
      o.grab = has('grab'); o.smash = has('smash'); o.super = has('super'); o.taunt = has('taunt');
      o.cx = (has('cRight') ? 1 : 0) - (has('cLeft') ? 1 : 0);
      o.cy = (has('cUp') ? 1 : 0) - (has('cDown') ? 1 : 0);
      // trackpad / mouse aim: a click aims the attack (or special) at the pointer, relative to your fighter
      const usesMouse = (K.attack || []).includes('Mouse0') || (K.special || []).includes('Mouse2');
      if (usesMouse && F && view) {
        const clicked = mouse.down[0] !== this.lastDown[0] || mouse.down[2] !== this.lastDown[2];
        this.lastDown = [...mouse.down];
        if (clicked) {
          const aimed = performance.now() - mouse.moved < 450 && mouse.sweep > 24;
          const w = aimed ? view.toWorld(mouse.x, mouse.y) : null;
          if (!w) this.aim = { x: 0, y: 0, t: 0 };
          else {
            const dx = w[0] - F.x, dy = -(w[1] - (F.y - F.S.height * 0.5));
            const m = Math.hypot(dx, dy);
            if (m > 22) this.aim = { x: dx / m, y: dy / m, t: 12 };
            else this.aim = { x: 0, y: 0, t: 12 };
          }
        }
        if (this.aim.t > 0) { this.aim.t--; o.ax = this.aim.x; o.ay = this.aim.y; }
      }
    } else if (this.kind.startsWith('pad')) {
      const idx = +this.kind.slice(3);
      const pads = I.pads();
      const p = pads[idx];
      if (p) {
        const b = (i) => !!(p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.5));
        let lx = p.axes[0] || 0, ly = -(p.axes[1] || 0);
        if (Math.hypot(lx, ly) < (settings.controls.deadzone || PAD_DZ)) { lx = 0; ly = 0; }
        if (b(14)) lx = -1; if (b(15)) lx = 1; if (b(12)) ly = 1; if (b(13)) ly = -1;
        o.x = lx; o.y = ly;
        o.attack = b(0); o.special = b(1); o.jump = b(2) || b(3);
        o.grab = b(4); o.shield = b(5) || b(6) || b(7);
        const rx = p.axes[2] || 0, ry = -(p.axes[3] || 0);
        if (Math.hypot(rx, ry) > 0.6) { if (Math.abs(rx) > Math.abs(ry)) o.cx = Math.sign(rx); else o.cy = Math.sign(ry); }
        o.super = b(10) || b(11) || b(8);
      }
    } else if (this.kind === 'touch') {
      const T = I.touch;
      o.x = T.x; o.y = T.y; o.attack = T.attack; o.special = T.special; o.jump = T.jump; o.shield = T.shield; o.grab = T.grab; o.smash = T.smash; o.super = T.super;
    }
    return o;
  }
}

export const CONTROL_KINDS = [
  ['solo', 'Keyboard + trackpad'],
  ['p1', 'Keyboard left (WASD)'],
  ['p2', 'Keyboard right (arrows)'],
  ['pad0', 'Gamepad 1'], ['pad1', 'Gamepad 2'], ['pad2', 'Gamepad 3'], ['pad3', 'Gamepad 4'],
  ['touch', 'Touch screen'],
];

// pack/unpack for the network (guest -> host)
export function packInput(o) {
  let b = 0;
  if (o.jump) b |= 1; if (o.attack) b |= 2; if (o.special) b |= 4; if (o.shield) b |= 8; if (o.grab) b |= 16; if (o.smash) b |= 32; if (o.super) b |= 64; if (o.taunt) b |= 128; if (o.dig) b |= 256;
  return [b, Math.round(o.x * 100), Math.round(o.y * 100), o.cx, o.cy, Math.round(o.ax * 100), Math.round(o.ay * 100)];
}
export function unpackInput(a) {
  if (!Array.isArray(a)) return null;
  const b = a[0] | 0;
  return { jump: !!(b & 1), attack: !!(b & 2), special: !!(b & 4), shield: !!(b & 8), grab: !!(b & 16), smash: !!(b & 32), super: !!(b & 64), taunt: !!(b & 128), dig: !!(b & 256), x: (a[1] || 0) / 100, y: (a[2] || 0) / 100, cx: a[3] | 0, cy: a[4] | 0, ax: (a[5] || 0) / 100, ay: (a[6] || 0) / 100 };
}
