// What art/horizon.bin.gz holds: which ground is taken, and what the districts have built along their roads. Written by
// art/horizon/pack.mjs: a header in JSON, two bit maps of the ground, and then the columns, one byte for each item in each.
/** The survey: taken(x, z), green(x, z) where only plants may be added, and what stands along the roads as columns of numbers. */
export function survey(buffer) {
  const b = new Uint8Array(buffer), n = new DataView(buffer).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))), { nx, nz, x0, z0, cell } = head.grid, size = (nx * nz) / 8, planes = [0, 1].map((k) => b.subarray(4 + n + k * size, 4 + n + (k + 1) * size)), A = b.subarray(4 + n + 2 * size), N = head.count;
  const bit = (bits) => (x, z) => { const i = Math.floor((x - x0) / cell), j = Math.floor((z - z0) / cell); if (i < 0 || j < 0 || i >= nx || j >= nz) return false; const k = j * nx + i; return ((bits[k >> 3] >> (k & 7)) & 1) === 1; };
  const C = Array.from({ length: 15 }, (_, c) => A.subarray(c * N, (c + 1) * N)), [k0, k1, xl, xh, zl, zh, zt, yl, yh, turn, wide, high] = C;
  return {
    taken: bit(planes[0]), green: bit(planes[1]), kinds: head.kinds, runs: head.runs, fixed: head.fixed, count: N, // runs: [road * 1000 + chunk, first item], or [-1 - which of fixed, first item, metres] for what a district keeps standing by itself and draws up to that distance
    kind: (i) => k0[i] | (k1[i] << 8), x: (i) => (((xl[i] | (xh[i] << 8)) << 16) >> 16) / 4, z: (i) => (zl[i] | (zh[i] << 8) | (zt[i] << 16)) / 4 + z0, y: (i) => (yl[i] | (yh[i] << 8)) / 10 - 8,
    turn: (i) => (turn[i] / 256) * Math.PI * 2, wide: (i) => wide[i] / 50, high: (i) => high[i] / 50, tint: (i, k) => C[12 + k][i] / 255,
  };
}
