// Step 3 of bake.py, run inside the game: photographs every model that js/horizon shows from afar, from four sides and from above,
// and lays the pictures out on one sheet. Three passes: a colours, b lights at night, c what is there, glass, and what takes paint.
import * as THREE from 'three';
import { model, want } from '../../js/assets.js';
import { light } from '../../js/shade.js';
import { surfaceMaterial } from '../../js/surface.js';
import { FILE_NAME, MODELS, TREES } from '../../js/horizon/models.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms)), half = THREE.DataUtils.fromHalfFloat, enc = (v) => Math.round(255 * Math.min(1, v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055));
const PASS = {
  a: 'gl_FragColor = vec4(mix(diffuseColor.rgb * mix(0.62, 1.0, hush), vec3(0.075, 0.10, 0.125), step(0.75, isGlass)), 1.0);',
  b: 'gl_FragColor = vec4(kind == 11 || kind <= 6 ? vec3(0.0) : glowOwn, 1.0);',
  c: 'gl_FragColor = vec4(step(0.75, isGlass), clamp((cameraPosition.y + vAir.y) / 200.0, 0.0, 1.0), vAux.y, 1.0);',
};
const SS = 4, WIDE = 4096, PAD = 4; // samples a pixel each way; width of the sheet (every phone can load 4096); empty border round a picture

export async function run(files) {
  const W = window.__cc.world, R = W.renderer; for (const f of files) await want(f); await wait(500);
  const fine = new Map(await (await fetch(new URL('kinds.json', import.meta.url))).json()); // how sharp a picture has to be
  for (const [k, m] of Object.entries(MODELS)) fine.set(m[0] + '/' + (FILE_NAME[k] || k), 1); for (const k of TREES) fine.set('plants/' + k, 1);
  const mats = {}; for (const side of [THREE.FrontSide, THREE.DoubleSide]) for (const p in PASS) {
    const m = surfaceMaterial(W.scenery.look, { side }), base = m.onBeforeCompile; m.fog = true; mats[p + side] = m;
    m.onBeforeCompile = (s, r) => { base(s, r); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', PASS[p]).replace('#include <tonemapping_fragment>', '').replace('#include <colorspace_fragment>', ''); }; m.customProgramCacheKey = () => 'pic' + p + side;
  }
  const scene = new THREE.Scene(), mesh = new THREE.Mesh(new THREE.BufferGeometry(), mats.a0), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 900); scene.fog = W.scene.fog; scene.add(W.hemi.clone(), new THREE.DirectionalLight(0xffffff, 1)); mesh.frustumCulled = false; scene.add(mesh);
  const rt = new THREE.WebGLRenderTarget(2048, 2048, { type: THREE.HalfFloatType, samples: 0 });
  const shoot = (pass, w, h, both) => {
    mesh.material = mats[pass + (both ? 2 : 0)]; const v = [w * SS, h * SS]; rt.viewport.set(0, 0, ...v); rt.scissor.set(0, 0, ...v); rt.scissorTest = true;
    const was = R.getRenderTarget(), tone = R.toneMapping, auto = R.autoClear, col = R.getClearColor(new THREE.Color()), al = R.getClearAlpha(), hour = light.uHour.value.clone(); light.uHour.value.z = pass === 'b' ? 1 : 0; light.uHour.value.w = 0;
    R.toneMapping = THREE.NoToneMapping; R.setRenderTarget(rt); R.setClearColor(0, 0); R.autoClear = true; R.clear(); R.render(scene, cam); const buf = new Uint16Array(v[0] * v[1] * 4); R.readRenderTargetPixels(rt, 0, 0, ...v, buf);
    R.setRenderTarget(was); R.toneMapping = tone; R.autoClear = auto; R.setClearColor(col, al); light.uHour.value.copy(hour); return buf;
  };

  // ---- how large each picture is
  const out = [], jobs = [], none = [];
  for (const [name, sharp] of [...fine].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    const [f, k] = name.split('/'), plant = f === 'plants', g = model(f, k, 1) || model(f, k, 0); if (!g) { none.push(name); continue; }
    g.computeBoundingBox(); const b = g.boundingBox, X = b.max.x - b.min.x, Z = b.max.z - b.min.z, y0 = Math.max(b.min.y, -1), H = b.max.y - y0, big = Math.max(X, H, Z);
    const full = plant ? Math.min(11, 110 / big) : big < 34 ? 4 : big < 70 ? 2.6 : big < 130 ? 1.75 : 1.35, res = Math.min(full, Math.max(full * sharp, sharp < 1 ? (H > 60 ? 1.1 : 0.95) : H > 60 ? 1.35 : 1.1));
    const rec = { name, lo: [b.min.x, y0, b.min.z], hi: [b.max.x, b.max.y, b.max.z], top: b.max.y, rects: [] }; out.push(rec);
    for (const [v, wm, hm] of plant ? [[0, X, H], [1, Z, H]] : [[0, X, H], [1, Z, H], [2, X, H], [3, Z, H], [4, X, Z]]) jobs.push({ rec, g, v, wm, hm, y0, w: Math.max(6, Math.min(420, Math.ceil(wm * res))), h: Math.max(4, Math.min(500, Math.ceil(hm * res))) });
  }
  let n = 0;
  for (const job of jobs) {
    const { rec, g, v, wm, hm, y0, w: pw, h: ph } = job;
    const b = g.boundingBox, cx = (b.min.x + b.max.x) / 2, cy = (y0 + b.max.y) / 2, cz = (b.min.z + b.max.z) / 2, a = (v * Math.PI) / 2, D = 400, both = g.userData.both; mesh.geometry = g;
    cam.left = -wm / 2; cam.right = wm / 2; cam.top = hm / 2; cam.bottom = -hm / 2; cam.updateProjectionMatrix();
    if (v < 4) { cam.up.set(0, 1, 0); cam.position.set(cx + Math.sin(a) * D, cy, cz + Math.cos(a) * D); cam.lookAt(cx, cy, cz); } else { cam.up.set(0, 0, -1); cam.position.set(cx, b.max.y + 200, cz); cam.lookAt(cx, 0, cz); } cam.updateMatrixWorld(true);
    const q = ['a', 'b', 'c'].map((p) => shoot(p, pw, ph, both)), cell = new Float32Array(pw * ph * 8), paint = new Float32Array(pw * ph); let hs = 0, hn = 0;
    for (let j = 0; j < ph; j++) for (let i = 0; i < pw; i++) {
      let hit = 0; const s = [0, 0, 0, 0, 0, 0, 0, 0];
      for (let r = 0; r < SS; r++) for (let c = 0; c < SS; c++) { const o = ((j * SS + r) * pw * SS + i * SS + c) * 4; if (half(q[0][o + 3]) < 0.5) continue; hit++; for (let k = 0; k < 3; k++) { s[k] += Math.min(4, half(q[0][o + k])); s[3 + k] += Math.min(6, half(q[1][o + k])); } s[6] += half(q[2][o]); s[7] += half(q[2][o + 2]); if (v === 4) { hs += half(q[2][o + 1]) * 200; hn++; } }
      const e = (j * pw + i) * 8; for (let k = 0; k < 7; k++) cell[e + k] = hit ? s[k] / hit : 0; cell[e + 7] = hit / (SS * SS); paint[j * pw + i] = hit ? s[7] / hit : 0;
    }
    if (v === 4 && hn) rec.top = Math.min(b.max.y, hs / hn); // where the roof is
    // colour runs on past the outline, so that no dark rim shows when the picture is drawn small
    for (let it = 0; it < PAD + 3; it++) { const next = cell.slice(); for (let j = 0; j < ph; j++) for (let i = 0; i < pw; i++) { const e = (j * pw + i) * 8; if (cell[e + 7] > 0 || cell[e] + cell[e + 1] + cell[e + 2] > 0) continue; let m = 0; const s = [0, 0, 0]; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const px = i + dx, py = j + dy; if (px < 0 || py < 0 || px >= pw || py >= ph) continue; const o = (py * pw + px) * 8; if (cell[o] + cell[o + 1] + cell[o + 2] > 0) { m++; for (let c = 0; c < 3; c++) s[c] += cell[o + c]; } } if (m) for (let c = 0; c < 3; c++) next[e + c] = s[c] / m; } cell.set(next); }
    const PW = pw + 2 * PAD, px = (job.px = [0, 1, 2].map(() => new Uint8Array(PW * (ph + 2 * PAD) * 3)));
    for (let j = -PAD; j < ph + PAD; j++) for (let i = -PAD; i < pw + PAD; i++) {
      const ci = Math.max(0, Math.min(pw - 1, i)), cj = Math.max(0, Math.min(ph - 1, j)), e = (cj * pw + ci) * 8, inside = i === ci && j === cj, o = ((PAD + j) * PW + PAD + i) * 3;
      for (let c = 0; c < 3; c++) { px[0][o + c] = enc(cell[e + c]); px[1][o + c] = Math.round(255 * Math.min(1, Math.sqrt(cell[e + 3 + c] / 4))); }
      px[2][o] = Math.round(255 * cell[e + 7] * (inside || j < 0 ? 1 : 0)); px[2][o + 1] = Math.round(255 * cell[e + 6]); px[2][o + 2] = Math.round(255 * paint[cj * pw + ci]);
    }
    // many a building looks the same from opposite sides: one picture does for both
    job.same = jobs.find((o) => o.rec === rec && o !== job && o.px && !o.same && o.w === pw && o.h === ph && o.px.every((p, k) => { let d = 0; for (let i = 0; i < p.length; i++) d += Math.abs(p[i] - px[k][i]); return d / p.length < 1.5; })); if (job.same) job.px = null;
    if (++n % 24 === 0) await wait(0);
  }

  // ---- the place of each on the sheet: the tallest first, in rows
  const own = jobs.filter((j) => !j.same); let x = PAD, y = PAD, row = 0; for (const j of [...own].sort((a, b) => b.h - a.h || b.w - a.w)) { if (x + j.w + PAD > WIDE) { x = PAD; y += row + PAD * 2; row = 0; } j.x = x; j.y = y; x += j.w + PAD * 2; row = Math.max(row, j.h); }
  const high = Math.ceil((y + row + PAD) / 64) * 64, sheets = [0, 1, 2].map(() => new Uint8Array(WIDE * high * 3)); if (high > 4096) console.warn('the sheet is taller than 4096: some phones cannot load it. Lower the sharpness in pack.mjs');
  for (const j of own) for (let r = 0; r < j.h + 2 * PAD; r++) for (let k = 0; k < 3; k++) { const l = (j.w + 2 * PAD) * 3; sheets[k].set(j.px[k].subarray(r * l, (r + 1) * l), ((j.y - PAD + r) * WIDE + j.x - PAD) * 3); }
  for (const j of jobs) { const o = j.same || j; j.rec.rects.push([o.x, o.y, j.w, j.h]); }
  for (const [i, p] of ['a', 'b', 'c'].entries()) await fetch(`/bake/pictures-${p}.rgb`, { method: 'POST', body: new Blob([sheets[i]]) });
  await fetch('/bake/pictures.json', { method: 'POST', body: JSON.stringify({ w: WIDE, h: high, models: out }) }); console.warn(`${out.length} models, ${own.length} pictures (${jobs.length - own.length} more look the same), ${WIDE} x ${high}` + (none.length ? ', not found: ' + none : ''));
}
