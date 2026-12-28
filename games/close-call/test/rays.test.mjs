// The search tree behind the ray tracer must find exactly what trying every triangle finds.
import test from 'node:test';
import assert from 'node:assert/strict';
import { block, half, tree } from '../js/rt/build.js';

let seed = 7;
const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const soup = (n) => { const pos = new Float32Array(n * 9); for (let i = 0; i < n; i++) { const c = [R() * 200, R() * 40, R() * 200]; for (let k = 0; k < 9; k++) pos[i * 9 + k] = c[k % 3] + R() * 2; } return { pos, count: n * 3, idx: Uint32Array.from({ length: n * 3 }, (_, i) => i), col: null }; };

function hit(f, i, o, d) {
  const q = i * 16, a = [f[q + 4], f[q + 5], f[q + 6]], b = [f[q + 8], f[q + 9], f[q + 10]], p = [d[1] * b[2] - d[2] * b[1], d[2] * b[0] - d[0] * b[2], d[0] * b[1] - d[1] * b[0]], det = a[0] * p[0] + a[1] * p[1] + a[2] * p[2];
  if (Math.abs(det) < 1e-12) return 1e9;
  const s = [o[0] - f[q], o[1] - f[q + 1], o[2] - f[q + 2]], u = (s[0] * p[0] + s[1] * p[1] + s[2] * p[2]) / det, c = [s[1] * a[2] - s[2] * a[1], s[2] * a[0] - s[0] * a[2], s[0] * a[1] - s[1] * a[0]], v = (d[0] * c[0] + d[1] * c[1] + d[2] * c[2]) / det, t = (b[0] * c[0] + b[1] * c[1] + b[2] * c[2]) / det;
  return u < 0 || v < 0 || u + v > 1 || t < 1e-4 ? 1e9 : t;
}
function search({ nodes: N, tris }, o, d) {
  const f = new Float32Array(tris.buffer), todo = [0]; let best = 1e9, deep = 0;
  while (todo.length) {
    const n = todo.pop(); deep = Math.max(deep, todo.length);
    for (const c of [0, 1]) {
      const q = n * 16 + c * 8; let a = 0, z = best;
      for (let k = 0; k < 3; k++) { const x = (N[q + k] - o[k]) / d[k], y = (N[q + 4 + k] - o[k]) / d[k]; a = Math.max(a, Math.min(x, y)); z = Math.min(z, Math.max(x, y)); }
      if (a > z) continue;
      const link = N[n * 16 + 3 + c * 4];
      if (link >= 0) todo.push(link); else for (let i = 0; i < -link % 8; i++) best = Math.min(best, hit(f, Math.floor(-link / 8) + i, o, d));
    }
  }
  return [best, deep];
}

test('rays find the nearest triangle, as if every one had been tried', () => {
  const b = block([soup(4000)], [0, 0, 0]), f = new Float32Array(b.tris.buffer);
  assert.equal(b.count, 4000);
  for (let r = 0; r < 300; r++) {
    const o = [R() * 200, R() * 40, R() * 200]; let d = [R() - 0.5, R() - 0.5, R() - 0.5]; const l = Math.hypot(...d); d = d.map((v) => v / l);
    let all = 1e9; for (let i = 0; i < b.count; i++) all = Math.min(all, hit(f, i, o, d));
    const [found, deep] = search(b, o, d);
    assert.ok(Math.abs(found - all) < 1e-3, `ray ${r}: ${found} instead of ${all}`);
    assert.ok(deep < 30, 'the shader keeps at most 30 places to come back to');
  }
});
test('copies are placed by their matrix and too many triangles are thinned out evenly', () => {
  const one = { pos: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), count: 3, idx: new Uint32Array([0, 1, 2]), col: null }, at = (x) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, 5, 0, 1];
  const b = block([{ ...one, mats: new Float32Array([...at(10), ...at(20)]) }], [0, 0, 0]), f = new Float32Array(b.tris.buffer);
  assert.deepEqual([f[0], f[16]].sort((p, q) => p - q), [10, 20]); assert.equal(f[1], 5);
  const thin = block([soup(1000)], [0, 0, 0], 250); assert.ok(thin.count > 200 && thin.count <= 250);
});
test('small and empty scenes still make a tree', () => {
  for (const n of [0, 1, 4, 5]) { const b = block([soup(n)], [0, 0, 0]); assert.equal(b.count, n); assert.ok(b.nodes.length >= 16); }
  assert.equal(tree(new Float32Array(0), 0).nodes.length, 16);
  assert.equal(half(1), 0x3c00); assert.equal(half(-2), 0xc000); assert.equal(half(0), 0);
});
