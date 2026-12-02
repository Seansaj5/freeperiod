// Big Chomp in 3D: the restaurant from the shared map (boxes merged into a few meshes), floors and signs painted on
// canvases, warm lights, the decor food (one instanced mesh per food), the ball pit and the sky outside.
import * as THREE from 'three';
import { getMap, WALL_H } from '../shared/map.js';
import { FOODS } from '../shared/rules.js';
import { foodGeo, foodMat, gavinFace } from './models.js';

const COL = {
  wall: 0xf3e2c4, wall2: 0xf0dcc0, tileWall: 0xe9f1f2, freezerWall: 0xc9d6de, wainscot: 0xb8322a, trim: 0x2a1a14, door: 0x8a5a34,
  glass: 0x9fd0ff, counter: 0xd8352b, steel: 0xc6ccd4, steelD: 0x6b727c, tableTop: 0xf2ede4, booth: 0xd6332b, chair: 0xffb322,
  wood: 0xb07a45, woodD: 0x7a4f2c, bin: 0x5b3d2a, black: 0x1c1d22, machine: 0xd8dce2, register: 0x2b2f36, pot: 0x9a5a3a, leaf: 0x3f9e4a,
  yellow: 0xffcf33, grill: 0x3a3d44, hood: 0xb9c0c8, fryer: 0xa9b0b8, crate: 0xc79a62, shelf: 0x8b98a6, shelfCold: 0xaab9c6, ice: 0xd8f2ff,
  locker: 0x4a6a8a, couch: 0x4b6b5a, safe: 0x3f4650, stall: 0x5f8fb0, porcelain: 0xf7f7f4, pB: 0x2f7be0, pY: 0xffd02e, pR: 0xe8412e, pG: 0x3fbf5a,
  hedge: 0x3f7f3a, concrete: 0xb8b4ac, planter: 0x8a8378, carR: 0xc8302a, carB: 0x2b5fb0, carW: 0xe8e8ea, carY: 0xf2c21c, paint: 0xf4f4f0,
  speaker: 0x2b2f36, prop: 0xffffff,
};
const GLOW = { screen: 0x7ff0ff, lamp: 0xffa040, lampOut: 0xfff0c8, machineFace: 0xff5a4a, oil: 0xe6b030, sink: 0x9ab0c0, grillTop: 0x2a2a2e, slide: 0xff7a2b };

// ---------------------------------------------------------------- canvas textures
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return t;
}
function noise(x, w, h, n, a, cols) { for (let i = 0; i < n; i++) { x.globalAlpha = a * Math.random(); x.fillStyle = cols[i % cols.length]; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); } x.globalAlpha = 1; }
const FLOORS = {
  checker: { tile: 1.2, tex: () => canvasTex(128, 128, (x) => { x.fillStyle = '#f4efe6'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#1d1d22'; x.fillRect(0, 0, 64, 64); x.fillRect(64, 64, 64, 64); noise(x, 128, 128, 400, 0.08, ['#000', '#fff']); }, true) },
  quarry: { tile: 0.9, tex: () => canvasTex(128, 128, (x) => { x.fillStyle = '#7a5040'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { x.fillStyle = ['#b9573a', '#ad5034', '#c25e40', '#b35538'][i * 2 + j]; x.fillRect(i * 64 + 3, j * 64 + 3, 58, 58); } noise(x, 128, 128, 500, 0.12, ['#000', '#fff']); }, true) },
  carpet: { tile: 2, tex: () => canvasTex(128, 128, (x) => { x.fillStyle = '#4a5878'; x.fillRect(0, 0, 128, 128); noise(x, 128, 128, 3000, 0.3, ['#2e3a55', '#6a7aa0']); }, true) },
  bathtile: { tile: 0.8, tex: () => canvasTex(128, 128, (x) => { x.fillStyle = '#9fb2bd'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 3 ? '#e4f0f4' : '#bfe3ee'; x.fillRect(i * 32 + 2, j * 32 + 2, 28, 28); } }, true) },
  rubber: { tile: 3, tex: () => canvasTex(256, 256, (x) => { x.fillStyle = '#2f6fd8'; x.fillRect(0, 0, 256, 256); const c = ['#ffd02e', '#e8412e', '#3fbf5a', '#ffffff']; for (let i = 0; i < 70; i++) { x.fillStyle = c[i % 4]; x.beginPath(); x.arc(Math.random() * 256, Math.random() * 256, 3 + Math.random() * 7, 0, 7); x.fill(); } }, true) },
  sidewalk: { tile: 1.5, tex: () => canvasTex(128, 128, (x) => { x.fillStyle = '#b9b5ad'; x.fillRect(0, 0, 128, 128); noise(x, 128, 128, 1500, 0.2, ['#8a867e', '#d8d4cc']); x.fillStyle = '#7d7a73'; x.fillRect(0, 0, 128, 2); x.fillRect(0, 0, 2, 128); }, true) },
  asphalt: { tile: 4, tex: () => canvasTex(256, 256, (x) => { x.fillStyle = '#3a3b3f'; x.fillRect(0, 0, 256, 256); noise(x, 256, 256, 9000, 0.35, ['#222326', '#55575c', '#4a4b50']); }, true) },
  plate: { tile: 1, tex: () => canvasTex(128, 128, (x) => { x.fillStyle = '#9aa3ad'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#c3cad2'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.save(); x.translate(i * 16 + 8, j * 16 + 8); x.rotate((i + j) % 2 ? 0.78 : -0.78); x.fillRect(-6, -1.5, 12, 3); x.restore(); } }, true) },
};

const MENU_A = [['BURGERS', ''], ['The Big Chomp', '5.49'], ['Double Chomp', '6.99'], ['Cheesy Stack', '4.79'], ["Gavin's Triple", '8.99'], ['Dog Day Hot Dog', '3.29']];
const MENU_B = [['SIDES + DRINKS', ''], ['Fry Mountain', '2.49'], ['Onion Halos', '2.99'], ['Cluck Nuggets', '3.99'], ['Shake Attack', '3.49'], ['Fizz Cup', '1.99']];
function menuBoard(x, w, h, rows) {
  x.fillStyle = '#1c1612'; x.fillRect(0, 0, w, h); x.strokeStyle = '#ffcf33'; x.lineWidth = 8; x.strokeRect(6, 6, w - 12, h - 12);
  x.textBaseline = 'middle';
  rows.forEach(([a, b], i) => {
    const y = 40 + i * ((h - 60) / rows.length);
    if (!b) { x.fillStyle = '#ffcf33'; x.font = '40px Bungee, Impact, sans-serif'; x.textAlign = 'center'; x.fillText(a, w / 2, y); return; }
    x.fillStyle = '#fff6e4'; x.font = '600 30px Outfit, sans-serif'; x.textAlign = 'left'; x.fillText(a, 34, y);
    x.fillStyle = '#ff8a4a'; x.font = '30px Bungee, Impact, sans-serif'; x.textAlign = 'right'; x.fillText(b, w - 34, y);
  });
}
function logo(x, w, h, sub = true) {
  x.fillStyle = '#d8352b'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#ffcf33'; x.fillRect(0, h - 14, w, 14); x.fillRect(0, 0, w, 8);
  // a burger with a bite out of it
  const cx = h * 0.62, cy = h * 0.5, r = h * 0.34;
  x.fillStyle = '#ffb347'; x.beginPath(); x.arc(cx, cy - r * 0.15, r, Math.PI, 0); x.fill();
  x.fillStyle = '#6b3a1f'; x.fillRect(cx - r, cy - r * 0.05, r * 2, r * 0.32);
  x.fillStyle = '#5bc24a'; x.fillRect(cx - r * 1.05, cy - r * 0.15, r * 2.1, r * 0.12);
  x.fillStyle = '#ffb347'; x.fillRect(cx - r * 0.95, cy + r * 0.3, r * 1.9, r * 0.3);
  x.fillStyle = '#d8352b'; for (const [dx, dy] of [[0.8, -0.6], [1.05, -0.2], [0.95, 0.25]]) { x.beginPath(); x.arc(cx + r * dx, cy + r * dy, r * 0.28, 0, 7); x.fill(); }
  x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'left';
  const fs = Math.min(h * 0.46, (w - h * 1.2) / 5.4);
  x.font = `${fs}px Bungee, Impact, sans-serif`; x.fillText('BIG CHOMP', h * 1.12, sub ? h * 0.42 : h * 0.52);
  if (sub) { x.fillStyle = '#ffe9a8'; x.font = `700 ${fs * 0.32}px Outfit, sans-serif`; x.fillText('BURGERS  ·  FRIES  ·  SHAKES', h * 1.14, h * 0.76); }
}
const SIGNS = {
  menu: (x, w, h) => menuBoard(x, w, h, MENU_A),
  menu2: (x, w, h) => menuBoard(x, w, h, MENU_B),
  logo: (x, w, h) => logo(x, w, h, false),
  logoBig: (x, w, h) => logo(x, w, h, true),
  specials: (x, w, h) => { x.fillStyle = '#fff6e4'; x.fillRect(0, 0, w, h); x.strokeStyle = '#d8352b'; x.lineWidth = 14; x.strokeRect(7, 7, w - 14, h - 14); x.fillStyle = '#d8352b'; x.textAlign = 'center'; x.font = '44px Bungee, Impact, sans-serif'; x.fillText('TODAY', w / 2, h * 0.24); x.fillStyle = '#2a1200'; x.font = '800 40px Outfit, sans-serif'; x.fillText('ALL YOU', w / 2, h * 0.46); x.fillText('CAN EAT*', w / 2, h * 0.62); x.font = '600 24px Outfit, sans-serif'; x.fillText('*Gavin only', w / 2, h * 0.84); },
  restA: (x, w, h) => restroom(x, w, h, 'A'),
  restB: (x, w, h) => restroom(x, w, h, 'B'),
  dtmenu: (x, w, h) => { menuBoard(x, w, h * 0.78, [['DRIVE-THRU', ''], ['The Big Chomp', '5.49'], ['Fry Mountain', '2.49'], ['Shake Attack', '3.49']]); x.fillStyle = '#d8352b'; x.fillRect(0, h * 0.78, w, h * 0.22); x.fillStyle = '#fff'; x.font = '34px Bungee, Impact, sans-serif'; x.textAlign = 'center'; x.fillText('ORDER HERE', w / 2, h * 0.89); },
  eotm: (x, w, h, img) => {
    x.fillStyle = '#7a4f2c'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffcf33'; x.fillRect(12, 12, w - 24, h - 24); x.fillStyle = '#fff6e4'; x.fillRect(22, 22, w - 44, h - 44);
    x.fillStyle = '#d8352b'; x.textAlign = 'center'; x.font = '30px Bungee, Impact, sans-serif'; x.fillText('EMPLOYEE', w / 2, 62); x.fillText('OF THE MONTH', w / 2, 98);
    if (img && img.complete && img.naturalWidth) x.drawImage(img, 46, 120, w - 92, w - 92);
    x.fillStyle = '#2a1200'; x.font = '26px Bungee, Impact, sans-serif'; x.fillText('GAVIN', w / 2, h - 44);
  },
};
function restroom(x, w, h, l) { x.fillStyle = '#2f5f8a'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `${h * 0.22}px Bungee, Impact, sans-serif`; x.fillText('RESTROOM', w / 2, h * 0.3); x.font = `${h * 0.42}px Bungee, Impact, sans-serif`; x.fillText(l, w / 2, h * 0.66); }

// ---------------------------------------------------------------- box geometry with vertex colours
function boxInto(arr, b, color, shade = true) {
  const g = new THREE.BoxGeometry(b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0).toNonIndexed();
  g.translate((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2);
  const c = new THREE.Color(color), n = g.attributes.position.count, col = new Float32Array(n * 3), nor = g.attributes.normal.array, pos = g.attributes.position.array;
  for (let i = 0; i < n; i++) {
    // fake ambient occlusion: darker near the floor and on downward faces
    let k = 1;
    if (shade) { k = 0.78 + 0.22 * Math.min(1, pos[i * 3 + 1] / 1.6); if (nor[i * 3 + 1] < -0.5) k *= 0.7; if (nor[i * 3 + 1] > 0.5) k *= 1.04; }
    col[i * 3] = c.r * k; col[i * 3 + 1] = c.g * k; col[i * 3 + 2] = c.b * k;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.deleteAttribute('uv');
  arr.push(g);
}
function mergeAll(gs) {
  let n = 0; for (const g of gs) n += g.attributes.position.count;
  const out = new THREE.BufferGeometry(), names = ['position', 'normal', 'color'];
  for (const name of names) {
    const a = new Float32Array(n * 3); let o = 0;
    for (const g of gs) { a.set(g.attributes[name].array, o); o += g.attributes[name].array.length; }
    out.setAttribute(name, new THREE.BufferAttribute(a, 3));
  }
  out.computeBoundingSphere();
  return out;
}

export class Restaurant {
  constructor(canvas, quality = 'med') {
    this.map = getMap();
    this.q = quality;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: quality !== 'low', powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.12;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x2a2140);
    this.scene.fog = new THREE.Fog(0x3a2c48, 60, 160);
    this.camera = new THREE.PerspectiveCamera(70, 1, 0.08, 260);
    this.wobbles = [];
    this.build();
    this.setQuality(quality);
    this.resize();
  }

  setQuality(q) {
    this.q = q;
    const dpr = Math.min(window.devicePixelRatio || 1, q === 'high' ? 1.75 : q === 'med' ? 1.25 : 0.85);
    this.renderer.setPixelRatio(dpr);
    for (const L of this.points) L.visible = L.userData.pri === 0 || q !== 'low';
    this.hemi.intensity = q === 'low' ? 2.3 : 1.55;
    this.resize();
  }
  resize() {
    const w = innerWidth, h = innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }

  build() {
    const M = this.map, S = this.scene;
    // lights
    this.hemi = new THREE.HemisphereLight(0xfff0dc, 0x8a6a52, 1.55); S.add(this.hemi);
    const sun = new THREE.DirectionalLight(0xffc89a, 0.9); sun.position.set(-30, 40, 50); S.add(sun);
    this.points = [];
    for (const l of M.lights) {
      const L = new THREE.PointLight(l.c, l.i * 2.4, l.d * 1.6, 1.6); L.position.set(l.x, l.y, l.z); L.userData.pri = l.pri; S.add(L); this.points.push(L);
    }
    // sky dome: dusk outside the windows
    const skyGeo = new THREE.SphereGeometry(200, 24, 12), sc = [], top = new THREE.Color(0x1d2a5a), mid = new THREE.Color(0xff8a5a), low = new THREE.Color(0xffc27a);
    for (let i = 0; i < skyGeo.attributes.position.count; i++) { const y = skyGeo.attributes.position.getY(i) / 200, c = y > 0.15 ? mid.clone().lerp(top, Math.min(1, (y - 0.15) / 0.5)) : low.clone().lerp(mid, Math.max(0, (y + 0.1) / 0.25)); sc.push(c.r, c.g, c.b); }
    skyGeo.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
    const sky = new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false })); S.add(sky);
    // ground beyond the lot, and a row of far buildings and trees
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), new THREE.MeshLambertMaterial({ color: 0x4a6a3a })); grass.rotation.x = -Math.PI / 2; grass.position.y = -0.02; S.add(grass);
    const far = [];
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2, r = 70 + (i % 3) * 14, x = Math.cos(a) * r, z = Math.sin(a) * r, w = 8 + (i % 4) * 4, h = 6 + ((i * 7) % 5) * 4;
      boxInto(far, { x0: x - w / 2, x1: x + w / 2, y0: 0, y1: h, z0: z - 5, z1: z + 5 }, [0x5a4a6a, 0x6a5070, 0x4a4060][i % 3], false);
    }
    S.add(new THREE.Mesh(mergeAll(far), new THREE.MeshLambertMaterial({ vertexColors: true })));

    // floors
    for (const f of M.floors) {
      const F = FLOORS[f.m], t = F.tex(), w = f.x1 - f.x0, d = f.z1 - f.z0;
      t.repeat.set(w / F.tile, d / F.tile);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ map: t }));
      m.rotation.x = -Math.PI / 2; m.position.set((f.x0 + f.x1) / 2, 0.001, (f.z0 + f.z1) / 2); S.add(m);
    }
    // ceiling and roof
    const ceilTex = canvasTex(128, 128, (x) => { x.fillStyle = '#f2ede2'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#cfc6b6'; x.fillRect(0, 0, 128, 3); x.fillRect(0, 0, 3, 128); noise(x, 128, 128, 600, 0.1, ['#000']); }, true);
    ceilTex.repeat.set(48 / 1.2, 36 / 1.2);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(48, 36), new THREE.MeshLambertMaterial({ map: ceilTex })); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, WALL_H, 0); S.add(ceil);
    const shell = [];
    boxInto(shell, { x0: -24.3, x1: 24.3, y0: WALL_H + 0.02, y1: WALL_H + 0.35, z0: -18.3, z1: 18.3 }, 0x3a3236, false);
    boxInto(shell, { x0: -24.4, x1: 24.4, y0: WALL_H - 0.5, y1: WALL_H + 0.5, z0: 18.15, z1: 18.4 }, 0xd8352b, false);
    boxInto(shell, { x0: 24.15, x1: 24.4, y0: WALL_H - 0.5, y1: WALL_H + 0.5, z0: -18.4, z1: 18.4 }, 0xd8352b, false);

    // solid boxes: walls get a red wainscot and a dark trim line; glass is see-through; props are drawn by the decor
    const opaque = [...shell], glass = [];
    for (const b of M.boxes) {
      if (b.m === 'prop' || b.gate) continue;
      if (b.m === 'glass') { boxInto(glass, b, COL.glass, false); continue; }
      if ((b.m === 'wall' || b.m === 'wall2' || b.m === 'tileWall') && b.y0 === 0 && b.y1 > 3) {
        boxInto(opaque, { ...b, y1: 1.1 }, b.m === 'tileWall' ? 0x5f8fb0 : COL.wainscot);
        boxInto(opaque, { ...b, y0: 1.1, y1: 1.2 }, COL.trim);
        boxInto(opaque, { ...b, y0: 1.2 }, COL[b.m]);
        continue;
      }
      boxInto(opaque, b, COL[b.m] ?? 0xff00ff);
    }
    const glow = new Map();
    for (const v of M.vis) {
      if (v.ramp) {
        // the slide: a slab sloping from the tower top down to the floor
        const len = Math.hypot(v.z1 - v.z0, v.y1), g = new THREE.BoxGeometry(v.x1 - v.x0, 0.1, len);
        const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: GLOW.slide }));
        m.position.set((v.x0 + v.x1) / 2, v.y1 / 2, (v.z0 + v.z1) / 2); m.rotation.x = Math.atan2(v.y1, v.z1 - v.z0); S.add(m);
        for (const s of [-1, 1]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.3, len), new THREE.MeshLambertMaterial({ color: 0xffd02e })); rail.position.copy(m.position); rail.position.x += s * (v.x1 - v.x0) / 2; rail.position.y += 0.12; rail.rotation.x = m.rotation.x; S.add(rail); }
        continue;
      }
      if (GLOW[v.m] !== undefined && !COL[v.m]) { if (!glow.has(v.m)) glow.set(v.m, []); boxInto(glow.get(v.m), v, GLOW[v.m], false); continue; }
      boxInto(opaque, v, COL[v.m] ?? 0xff00ff);
    }
    // ceiling light panels
    for (const l of M.lights) if (Math.abs(l.x) < 24 && Math.abs(l.z) < 18) { if (!glow.has('panel')) glow.set('panel', []); boxInto(glow.get('panel'), { x0: l.x - 0.9, x1: l.x + 0.9, y0: WALL_H - 0.06, y1: WALL_H - 0.01, z0: l.z - 0.5, z1: l.z + 0.5 }, 0xfff4dc, false); }
    this.walls = new THREE.Mesh(mergeAll(opaque), new THREE.MeshLambertMaterial({ vertexColors: true })); S.add(this.walls);
    const gm = new THREE.Mesh(mergeAll(glass), new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.22, depthWrite: false, emissive: 0x203040 }));
    gm.renderOrder = 2; S.add(gm);
    for (const [k, gs] of glow) S.add(new THREE.Mesh(mergeAll(gs), new THREE.MeshBasicMaterial({ vertexColors: true })));

    // signs
    this.signMats = [];
    const faceImg = new Image(); faceImg.src = gavinFace().image?.src || new URL('../assets/gavin-face.jpg', import.meta.url).href;
    for (const s of M.signs) {
      const px = 160, cw = Math.round(s.w * px), ch = Math.round(s.h * px);
      const c = document.createElement('canvas'); c.width = cw; c.height = ch;
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      const draw = () => { const x = c.getContext('2d'); x.clearRect(0, 0, cw, ch); SIGNS[s.kind](x, cw, ch, faceImg); t.needsUpdate = true; };
      draw(); this.signMats.push(draw);
      if (s.kind === 'eotm') faceImg.addEventListener('load', draw);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h), new THREE.MeshBasicMaterial({ map: t, color: s.kind === 'eotm' || s.kind.startsWith('rest') ? 0xdddddd : 0xffffff }));
      m.position.set(s.x, s.y, s.z); m.rotation.y = s.ry; S.add(m);
    }
    if (document.fonts) document.fonts.ready.then(() => { for (const d of this.signMats) d(); });

    // ball pit balls
    const ballCols = [0xe8412e, 0xffd02e, 0x2f7be0, 0x3fbf5a, 0xff7ad0];
    const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshLambertMaterial(), M.balls.length);
    const mm = new THREE.Matrix4(), cc = new THREE.Color();
    M.balls.forEach((b, i) => { mm.makeTranslation(b[0], b[1], b[2]); balls.setMatrixAt(i, mm); balls.setColorAt(i, cc.set(ballCols[b[3]])); });
    S.add(balls);

    // decor food: one instanced mesh per kind
    this.decor = [];
    this.propSlot = [];
    const byKind = FOODS.map(() => []);
    M.props.forEach((p, i) => byKind[p.k].push(i));
    byKind.forEach((list, k) => {
      if (!list.length) return;
      const im = new THREE.InstancedMesh(foodGeo(k), foodMat, list.length);
      list.forEach((pi, j) => { this.propSlot[pi] = { im, j }; this.setProp(pi, 1); });
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      S.add(im); this.decor.push(im);
    });
    this.makeGate();
  }

  /** The office door: shut while the food hides (Gavin is behind it), swung open for the hunt. */
  makeGate() {
    const b = this.map.gate, g = new THREE.Group();
    g.position.set((b.x0 + b.x1) / 2, 0, b.z0);       // hinge at the north end
    const w = b.z1 - b.z0, door = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.3, w), new THREE.MeshLambertMaterial({ color: COL.door }));
    door.position.set(0, 1.65, w / 2); g.add(door);
    const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d');
    x.fillStyle = '#2a1a14'; x.fillRect(0, 0, 256, 96); x.fillStyle = '#ffcf33'; x.font = '30px Bungee, Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('MANAGER', 128, 34); x.font = '700 22px Outfit, sans-serif'; x.fillStyle = '#fff'; x.fillText('staff only', 128, 70);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.45), new THREE.MeshBasicMaterial({ map: t }));
    plate.position.set(0.07, 2.2, w / 2); plate.rotation.y = Math.PI / 2; g.add(plate);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshLambertMaterial({ color: 0xffd24a })); knob.position.set(0.1, 1.2, w - 0.25); g.add(knob);
    this.scene.add(g); this.gate = g; this.gateA = 0;
  }
  setGate(closed, dt) { const want = closed ? 0 : -1.75; this.gateA += (want - this.gateA) * Math.min(1, dt * 4); this.gate.rotation.y = this.gateA; }

  setProp(i, sy = 1, sxz = 1) {
    const p = this.map.props[i], s = this.propSlot[i];
    const m = new THREE.Matrix4().compose(new THREE.Vector3(p.x, p.y, p.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, p.ry, 0)), new THREE.Vector3(sxz, sy, sxz));
    s.im.setMatrixAt(s.j, m); s.im.instanceMatrix.needsUpdate = true;
  }
  /** A decor food Gavin bit by mistake squishes and springs back. */
  wobble(i) { if (this.propSlot[i]) this.wobbles.push({ i, t: 0 }); }
  update(dt) {
    for (let k = this.wobbles.length - 1; k >= 0; k--) {
      const w = this.wobbles[k]; w.t += dt;
      const a = Math.max(0, 1 - w.t / 0.6), s = Math.sin(w.t * 30) * 0.25 * a;
      this.setProp(w.i, 1 - s, 1 + s * 0.6);
      if (w.t > 0.6) { this.setProp(w.i, 1, 1); this.wobbles.splice(k, 1); }
    }
  }
  render() { this.renderer.render(this.scene, this.camera); }
}
