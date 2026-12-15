// Drawing helpers shared by the fighters.
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
export const lerpP = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export const norm = (v) => { const m = Math.hypot(v[0], v[1]) || 1; return [v[0] / m, v[1] / m]; };
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
export const perp = (v) => [-v[1], v[0]];

// Frames of reference from the solved joints (already mirrored by facing)
export function frames(J) {
  const f = J.facing;
  const t = J.angT, h = J.angH;
  return {
    f,
    up: [Math.sin(t) * f, -Math.cos(t)],        // torso up
    fw: [Math.cos(t) * f, Math.sin(t)],         // torso forward
    hu: [Math.sin(h) * f, -Math.cos(h)],        // head up
    hf: [Math.cos(h) * f, Math.sin(h)],         // head forward
  };
}

// A hand: closed fist or open palm pointing along the forearm
export function hand(buf, el, ha, open, r, m, group) {
  const d = norm(sub(ha, el));
  if (open > 0.5) {
    const c = add(ha, d, r * 0.55);
    buf.ellipse(c[0], c[1], r * 1.25, r * 0.78, Math.atan2(d[1], d[0]), m, { group });
  } else {
    const c = add(ha, d, r * 0.35);
    buf.ellipse(c[0], c[1], r, r * 0.92, Math.atan2(d[1], d[0]), m, { group });
  }
}

// Tapered strip through chain points (local units): widths per point. Returns polygon points.
export function strip(pts, widths, side = 1) {
  const L = [], R = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const d = norm(sub(b, a)), n = perp(d), w = widths[i] * 0.5;
    L.push(pts[i][0] + n[0] * w * side, pts[i][1] + n[1] * w * side);
    R.push(pts[i][0] - n[0] * w * side, pts[i][1] - n[1] * w * side);
  }
  const out = L.slice();
  for (let i = R.length - 2; i >= 0; i -= 2) out.push(R[i], R[i + 1]);
  return out;
}

export const rot = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];
