// Moving a body (food or Gavin) through the restaurant: walls push you out, low things can be stepped onto, you can
// stand on tables, counters and other food. Shared by the browser (your own movement) and the bots.
import { boxesNear } from './map.js';

export const G = 15;          // gravity
export const STEP = 0.42;     // what you can walk up onto without jumping

/** A fresh body. r, h: size; speed, jump: from the rules. */
export function newBody(x, z, r, h, speed, jump) { return { x, y: 0, z, vy: 0, r, h, speed, jump, ground: true, hit: false }; }

const near = [];
/**
 * One step. mx, mz: wanted direction in world space (length 0..1). gateOpen: the office door is open.
 * skipBox: a box to ignore (the prop a player is disguised as never blocks itself; unused for decor).
 */
export function stepBody(map, b, mx, mz, jump, dt, gateOpen = true, speedMul = 1) {
  const m = Math.hypot(mx, mz); if (m > 1) { mx /= m; mz /= m; }
  const sp = b.speed * speedMul;
  b.hit = false;
  // up to 3 sub-steps so fast moves never skip through a thin wall
  const n = Math.max(1, Math.ceil((sp * dt) / 0.25));
  const sdt = dt / n;
  for (let i = 0; i < n; i++) {
    b.x += mx * sp * sdt; pushOut(map, b, gateOpen);
    b.z += mz * sp * sdt; pushOut(map, b, gateOpen);
  }
  if (jump && b.ground) { b.vy = b.jump; b.ground = false; }
  b.vy -= G * dt;
  let ny = b.y + b.vy * dt;
  const floor = floorUnder(map, b, gateOpen);
  if (b.vy > 0) {
    // bump your head
    const ceil = ceilingOver(map, b, gateOpen);
    if (ny + b.h > ceil) { ny = Math.max(b.y, ceil - b.h); b.vy = 0; }
  }
  if (ny <= floor) { ny = floor; b.vy = 0; b.ground = true; } else if (ny > floor + 0.02) b.ground = false;
  b.y = ny;
  return b;
}

function blocks(bx, b, gateOpen) {
  if (bx.gate && gateOpen) return false;
  if (bx.y1 <= b.y + STEP) return false;            // low enough to step onto
  if (bx.y0 >= b.y + b.h - 0.02) return false;      // over your head
  return true;
}

/** Pushes the body's circle out of every blocking box. */
export function pushOut(map, b, gateOpen = true) {
  boxesNear(map, b.x - b.r, b.z - b.r, b.x + b.r, b.z + b.r, near);
  for (let pass = 0; pass < 2; pass++) {
    for (const bx of near) {
      if (!blocks(bx, b, gateOpen)) continue;
      const cx = Math.max(bx.x0, Math.min(b.x, bx.x1)), cz = Math.max(bx.z0, Math.min(b.z, bx.z1));
      let dx = b.x - cx, dz = b.z - cz; const d2 = dx * dx + dz * dz;
      if (d2 >= b.r * b.r) continue;
      b.hit = true;
      if (d2 > 1e-10) { const d = Math.sqrt(d2), k = (b.r - d) / d; b.x += dx * k; b.z += dz * k; continue; }
      // centre inside the box: leave by the nearest side
      const l = b.x - bx.x0, r = bx.x1 - b.x, u = b.z - bx.z0, w = bx.z1 - b.z, mn = Math.min(l, r, u, w);
      if (mn === l) b.x = bx.x0 - b.r; else if (mn === r) b.x = bx.x1 + b.r; else if (mn === u) b.z = bx.z0 - b.r; else b.z = bx.z1 + b.r;
      dx = dz = 0;
    }
  }
}

const touches = (bx, b, pad = 0) => b.x + b.r * 0.7 + pad > bx.x0 && b.x - b.r * 0.7 - pad < bx.x1 && b.z + b.r * 0.7 + pad > bx.z0 && b.z - b.r * 0.7 - pad < bx.z1;

/** Height of what the body stands on (0 = the floor). */
export function floorUnder(map, b, gateOpen = true) {
  boxesNear(map, b.x - b.r, b.z - b.r, b.x + b.r, b.z + b.r, near);
  let f = 0;
  for (const bx of near) {
    if (bx.gate && gateOpen) continue;
    if (bx.y1 <= b.y + STEP && bx.y1 > f && touches(bx, b)) f = bx.y1;
  }
  return f;
}

function ceilingOver(map, b, gateOpen) {
  let c = Infinity;
  for (const bx of near) {
    if (bx.gate && gateOpen) continue;
    if (bx.y0 >= b.y + b.h - 0.05 && bx.y0 < c && touches(bx, b)) c = bx.y0;
  }
  return c;
}

/** Would a body of radius r and height h fit at x, y, z? */
export function fits(map, x, y, z, r, h, gateOpen = true) {
  const b = { x, y, z, r, h };
  boxesNear(map, x - r, z - r, x + r, z + r, near);
  for (const bx of near) {
    if (!blocks(bx, b, gateOpen)) continue;
    const cx = Math.max(bx.x0, Math.min(x, bx.x1)), cz = Math.max(bx.z0, Math.min(z, bx.z1));
    if ((x - cx) ** 2 + (z - cz) ** 2 < r * r - 1e-6) return false;
  }
  return true;
}
