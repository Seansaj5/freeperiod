// What art/horizon.bin.gz holds: which ground is taken, and what the districts have built along their roads.
/** The survey: taken(x, z), green(x, z) where only plants may be added, and what stands along the roads as columns of numbers. */
export function survey(buffer) {
  const b = new Uint8Array(buffer), n = new DataView(buffer).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))), { nx, nz, x0, z0, cell } = head.grid, size = (nx * nz) / 8, planes = [0, 1].map((k) => b.subarray(4 + n + k * size, 4 + n + (k + 1) * size)), A = b.subarray(4 + n + 2 * size), N = head.count;
  const bit = (bits) => (x, z) => { const i = Math.floor((x - x0) / cell), j = Math.floor((z - z0) / cell); if (i < 0 || j < 0 || i >= nx || j >= nz) return false; const k = j * nx + i; return ((bits[k >> 3] >> (k & 7)) & 1) === 1; };
  const col = (c) => A.subarray(c * N, (c + 1) * N), lo = col(1), hi = col(2), l2 = col(3), h2 = col(4), wide = (a, b) => (((a | (b << 8)) << 16) >> 16) / 4;
  return { taken: bit(planes[0]), green: bit(planes[1]), kinds: head.kinds, runs: head.runs, count: N, kind: col(0), x: (i) => wide(lo[i], hi[i]), z: (i) => wide(l2[i], h2[i]), y: (i) => col(5)[i] / 10, turn: (i) => (col(6)[i] / 256) * Math.PI * 2, wide: (i) => col(7)[i] / 50, high: (i) => col(8)[i] / 50, tint: (i, k) => col(9 + k)[i] / 255 };
}
