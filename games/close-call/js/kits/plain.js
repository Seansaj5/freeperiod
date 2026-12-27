// The fallback: palms along the road and not much else.
export class Plain {
  static kits = [];
  constructor(ctx) { this.x = ctx; }
  fill(c) {
    const { x } = this, p = {};
    for (let s = c.s0 + 8; s < c.s1; s += 20) for (const side of [-1, 1]) {
      if (c.road.isDeck(s) || !c.free(s, side, 3.4, 1, 4)) continue;
      const h = c.rnd(), k = 0.8 + h * 0.4;
      c.spot(s, side, 3.4, p); x.palms.add(c.slot, p.x, p.y - 0.15, p.z, h * 6.28, k, k, k);
    }
  }
}
