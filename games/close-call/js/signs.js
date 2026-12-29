// Everything with words on it: exit gantries, street signs, welcome arches, route shields and warning boards.
// All of it shares one drawn atlas and one material; posts and frames go into the road's own mesh.
import * as THREE from 'three';
import { LANE_W, mapPlan } from './city.js';
import { box, crossings, frameAt, LAMP_GAP, PLAIN, CAST, pt } from './roadway.js';
import { block, footing, girder, tube } from './street.js';
import { hash, lerp } from './util.js';

const STEEL = [0.52, 0.55, 0.58], DARK = [0.17, 0.19, 0.21], BACK = [0.40, 0.43, 0.45], RIB = [0.30, 0.32, 0.34], WOOD = [0.44, 0.33, 0.24];
const HIGHWAY = new Set(['express', 'airport', 'keys', 'farms', 'glades', 'overseas', 'causeway', 'interchange', 'port', 'islands', 'suburb', 'broward', 'ftport', 'i95', 'inlet']); // these get a full gantry
const ARCH = { ocean: [[1, 0.62, 0.68], [0.2, 1, 0.92]], belle: [[0.98, 0.86, 0.66], [1, 0.3, 0.62]], marina: [[0.72, 0.90, 0.92], [0.2, 0.9, 1]], resort: [[0.98, 0.80, 0.70], [1, 0.5, 0.3]], downtown: [[0.72, 0.76, 0.86], [0.3, 0.7, 1]],
  arts: [[0.80, 0.70, 0.90], [0.8, 0.35, 1]], wynwood: [[0.98, 0.74, 0.40], [1, 0.25, 0.55]], brickell: [[0.76, 0.84, 0.86], [0.2, 1, 0.85]], havana: [[0.98, 0.72, 0.50], [1, 0.75, 0.2]], keywest: [[0.70, 0.90, 0.82], [1, 0.45, 0.6]],
  ftbeach: [[0.96, 0.95, 0.92], [0.2, 0.75, 1]], olas: [[0.96, 0.86, 0.70], [1, 0.72, 0.35]], isles: [[0.94, 0.90, 0.82], [0.3, 0.9, 0.95]], riverwalk: [[0.74, 0.80, 0.86], [0.25, 0.8, 1]], a1a: [[0.98, 0.84, 0.72], [1, 0.45, 0.55]] };
// welcome boards: [sky top, sky bottom, sun, letters]
const ART = { ocean: ['#ff5fa2', '#ffc27a', '#fff0b8', '#fff'], belle: ['#3fb8c9', '#ffd9a0', '#fff4c8', '#fff'], marina: ['#1f6fa8', '#7fe0dc', '#ffe9b0', '#fff'], resort: ['#ff8a5c', '#ffd58a', '#fff6d0', '#fff'], downtown: ['#1c2a6b', '#b04fc4', '#ffb26b', '#fff'],
  arts: ['#5b2a9c', '#ff6fae', '#ffd76b', '#fff'], wynwood: ['#0fa3a3', '#ff7a45', '#ffe14d', '#fff'], express: ['#23418f', '#ff9470', '#ffe6a3', '#fff'], brickell: ['#0f3b5e', '#3fc8c0', '#ffd98a', '#fff'], havana: ['#c22f3d', '#ffb347', '#ffe9a8', '#fff'], airport: ['#2d6fd2', '#a9dcff', '#fff0c0', '#fff'],
  suburb: ['#3b9a5f', '#d8eca0', '#fff2b0', '#fff'], glades: ['#2f5d3a', '#e8a552', '#ffdf94', '#fff'], farms: ['#7a4a24', '#f0b85a', '#fff0b8', '#fff'], keywest: ['#ff6b8a', '#7fdcd0', '#fff0b0', '#fff'], keys: ['#0f86b5', '#8fe8d8', '#fff2b8', '#fff'],
  overseas: ['#0a5fa0', '#59d0dc', '#fff0b0', '#fff'], causeway: ['#224a9c', '#ff8fb0', '#ffe2a0', '#fff'], islands: ['#1590a8', '#ffd0a0', '#fff2c0', '#fff'], port: ['#22406b', '#f08a5a', '#ffd890', '#fff'], interchange: ['#27406f', '#8fb4e0', '#ffe6b0', '#fff'],
  ftbeach: ['#0c7fc0', '#8fe6e0', '#fff3c0', '#fff'], isles: ['#127a96', '#ffd9a8', '#fff2c4', '#fff'], olas: ['#b5476b', '#ffc27a', '#fff0c0', '#fff'], riverwalk: ['#1b3f78', '#f28a6a', '#ffdf9a', '#fff'], broward: ['#23418f', '#7fc4e8', '#ffe9b0', '#fff'],
  ftport: ['#1d4a78', '#f0a070', '#ffe0a0', '#fff'], i95: ['#23418f', '#ffa070', '#ffe6a3', '#fff'], a1a: ['#ff6f7f', '#ffd08a', '#fff2c4', '#fff'], inlet: ['#0a5fa0', '#7fdcdc', '#fff0b0', '#fff'] };
// made-up route numbers: [kind, number]
const ROUTE = { beach: ['sr', '817'], downtown: ['us', '9'], west: ['us', '47'], keys: ['us', '15'], macarthur: ['sr', '841'], venetian: ['sr', '22'], dolphin: ['toll', '838'], flagler: ['sr', '68'], rickenbacker: ['sr', '917'], overtown: ['sr', '71'], fisher: ['toll', '88'], overseas: ['us', '15'], cardsound: ['sr', '906'], krome: ['sr', '197'], lauderdale: ['sr', '842'], i95n: ['i', '95'], i95s: ['i', '95'], a1an: ['sr', '1A'], a1as: ['sr', '1A'] };
const STREETS = ['Flamingo St', 'Hibiscus Ave', '5th St', 'Pelican Ave', 'Mango St', '9th St', 'Coral St', 'Royal Palm Ave', 'Conch St', '14th St', 'Tarpon Ave', 'Seagrape St', 'Domino Ave', '21st St', 'Marlin Ave', 'Papaya St'];
const TITLE = (z) => ({ ocean: 'South Beach', belle: 'South Pointe', marina: 'Sunset Harbour', resort: 'Mid Beach', downtown: 'Downtown Miami', arts: 'Edgewater', wynwood: 'Wynwood', brickell: 'Brickell', havana: 'Little Havana', airport: 'Miami Airport', suburb: 'Hialeah', glades: 'The Everglades', farms: 'The Redland', keywest: 'Key West',
  ftbeach: 'Fort Lauderdale', isles: 'Las Olas Isles', olas: 'Las Olas', riverwalk: 'Downtown Fort Lauderdale', broward: 'Broward', ftport: 'Port Everglades' }[z.kit] || z.name);

export class Signs {
  constructor(roadway) {
    this.rw = roadway;
    const k = roadway.w.hi ? 1 : 0.5;
    this.atlas = new Atlas(2048, k);
    this.draw();
    const tex = (this.tex = this.atlas.texture(roadway.w.aniso));
    this.mat = new THREE.MeshBasicMaterial({ map: tex, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
    this.mat.onBeforeCompile = (s) => { // lit by the sky by day, by its own lamps and your headlights by night
      s.uniforms.uNight = roadway.uniforms.uNight;
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= mix(0.92, 0.80, uNight);');
    };
    // the display face may still be on its way: draw the boards again when it is here
    if (typeof document !== 'undefined' && document.fonts?.load) Promise.all([document.fonts.load('40px Bungee'), document.fonts.load('700 40px Outfit')]).then(() => { this.atlas.again(); tex.needsUpdate = true; }).catch(() => {});
  }

  /** Lay out every board on the map once. */
  draw() {
    const A = this.atlas, { roads } = mapPlan();
    this.exits = new Map(); this.through = new Map(); this.welcome = new Map();
    for (const r of roads) if (r.loop) for (const [i, j] of r.junctions.entries()) if (j.kind === 'exit') {
      const ramp = roads[j.ramp], no = `EXIT ${Math.max(1, Math.round(j.at / 400))}`;
      this.exits.set(ramp.id, { big: A.cell(672, 278, (x) => exitBoard(x, 672, 278, ROUTE[ramp.id], j.name, j.to)), tab: A.cell(184, 62, (x) => { plate(x, 184, 62, '#0a6b3c', 12, 4); type(x, no, 92, 33, 40, 160); }) });
      const next = zoneAfter(r, j.at + 60);
      this.through.set(`${r.id}:${i}`, A.cell(448, 200, (x) => throughBoard(x, 448, 200, ROUTE[r.id], next.name)));
    } else this.through.set(`${r.id}:${i}`, null);
    for (const r of roads) if (!r.loop) { const m = roads.find((q) => q.loop && q.junctions.some((j) => j.kind === 'merge' && j.ramp === r.index)), z = zoneAfter(m, m.junctions.find((j) => j.ramp === r.index && j.kind === 'merge').at); this.through.set(r.id, A.cell(448, 200, (x) => throughBoard(x, 448, 200, ROUTE[m.id], z.name))); }
    for (const r of roads) for (const z of r.zones) this.welcome.set(z, A.cell(500, 176, (x) => welcomeBoard(x, 500, 176, z, r)));
    const band = (text, arrow) => A.cell(672, 62, (x) => { plate(x, 672, 62, '#ffc400', 8, 3, '#111'); x.fillStyle = '#111'; if (arrow === 'down') { type(x, 'EXIT', 200, 33, 50, 220, '#111'); type(x, 'ONLY', 472, 33, 50, 220, '#111'); arrowAt(x, 336, 31, 44, Math.PI); } else { type(x, text, 280, 33, 50, 420, '#111'); arrowAt(x, 580, 31, 44, Math.PI * 0.25); } });
    this.bands = { far: A.cell(672, 62, (x) => { plate(x, 672, 62, '#0a6b3c', 8, 3); type(x, 'RIGHT LANE   1500 FT', 336, 33, 46, 620); }), only: band('', 'down'), now: band('EXIT ONLY', 'right') };
    this.shields = new Map(roads.map((r) => [r.id, A.cell(128, 128, (x) => shield(x, 64, 64, 112, ROUTE[r.id]))]));
    this.blades = STREETS.map((n) => A.cell(248, 58, (x) => { plate(x, 248, 58, '#0a6b3c', 8, 3); type(x, n, 124, 31, 38, 224); }));
    const diamond = (fn) => A.cell(128, 128, (x) => { x.fillStyle = '#111'; poly(x, [[64, 0], [128, 64], [64, 128], [0, 64]]); x.fillStyle = '#ffc400'; poly(x, [[64, 5], [123, 64], [64, 123], [5, 64]]); x.fillStyle = x.strokeStyle = '#111'; fn(x); });
    this.small = {
      gore: A.cell(224, 176, (x) => { plate(x, 224, 176, '#0a6b3c', 16, 5); type(x, 'EXIT', 112, 48, 70, 190); arrowAt(x, 112, 118, 84, Math.PI * 0.25, '#fff'); }),
      split: A.cell(192, 128, (x) => { x.fillStyle = '#111'; x.fillRect(0, 0, 192, 128); x.strokeStyle = '#ffc400'; x.lineWidth = 17; for (let i = -1; i < 7; i++) { const y = i * 36 - 20; x.beginPath(); x.moveTo(0, y + 84); x.lineTo(96, y); x.lineTo(192, y + 84); x.stroke(); } }),
      left: A.cell(96, 128, (x) => chevronBoard(x, 1)), right: A.cell(96, 128, (x) => chevronBoard(x, -1)),
      merge: diamond((x) => { x.lineWidth = 11; x.beginPath(); x.moveTo(56, 104); x.lineTo(56, 42); x.moveTo(88, 100); x.quadraticCurveTo(86, 76, 58, 64); x.stroke(); poly(x, [[56, 20], [38, 46], [74, 46]]); }),
      ends: diamond((x) => { x.lineWidth = 9; x.beginPath(); x.moveTo(40, 100); x.lineTo(40, 30); x.moveTo(88, 100); x.lineTo(88, 78); x.lineTo(70, 56); x.lineTo(70, 30); x.stroke(); x.setLineDash([12, 9]); x.lineWidth = 6; x.beginPath(); x.moveTo(62, 100); x.lineTo(62, 66); x.stroke(); x.setLineDash([]); }),
      gator: diamond((x) => { type(x, 'GATOR', 64, 52, 27, 92, '#111'); type(x, 'XING', 64, 82, 27, 80, '#111'); }), deer: diamond((x) => { type(x, 'KEY DEER', 64, 52, 21, 92, '#111'); type(x, 'XING', 64, 82, 27, 80, '#111'); }),
      panther: diamond((x) => { type(x, 'PANTHER', 64, 52, 22, 92, '#111'); type(x, 'XING', 64, 82, 27, 80, '#111'); }),
      wake: A.cell(128, 128, (x) => { plate(x, 128, 128, '#f4f4f0', 10, 6, '#e0651a'); type(x, 'NO WAKE', 64, 40, 26, 104, '#111'); type(x, 'ZONE', 64, 68, 30, 104, '#111'); type(x, 'MANATEES', 64, 97, 22, 104, '#e0651a'); }),
      slow: diamond((x) => { x.lineWidth = 12; x.beginPath(); x.moveTo(52, 104); x.quadraticCurveTo(50, 66, 76, 44); x.stroke(); poly(x, [[92, 28], [62, 36], [86, 60]]); }),
      speed: A.cell(104, 128, (x) => { plate(x, 104, 128, '#f4f4f0', 8, 4, '#111'); type(x, 'SPEED', 52, 24, 24, 90, '#111'); type(x, 'LIMIT', 52, 46, 24, 90, '#111'); type(x, '55', 52, 92, 58, 92, '#111'); }),
      evac: A.cell(128, 128, (x) => { x.fillStyle = '#1257b5'; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 4; x.beginPath(); x.arc(64, 64, 56, 0, 7); x.stroke(); type(x, 'EVACUATION', 64, 50, 19, 100); type(x, 'ROUTE', 64, 74, 22, 90); arrowAt(x, 64, 98, 22, 0, '#fff'); }),
    };
    A.finish();
  }

  // ---------------------------------------------------------------- where they stand

  /** Every sign of a road, worked out once: [{ s, put, ... }]. */
  sites(road) {
    if (road.signs) return road.signs;
    const out = [], { city } = road, p = {}, traps = road.trapsIn(0, road.len - 1), wrap = (s) => (road.loop ? road.station(s) : s);
    const room = (s, side, out) => { road.toWorld(s, side * (road.wallAt(s, side) + out), p); return city.clear(p.x, p.z, 0.7, { skip: road }); }; // no post on or under another road
    const open = (s) => { road.toWorld(s, road.midAt(s), p); return city.clear(p.x, p.z, 3, { skip: road, low: p.y + 3, high: p.y + 16 }); };
    const free = (s) => traps.every((t) => Math.abs(road.near(t - s)) > 60) && out.every((q) => Math.abs(road.near(q.s - s)) > 22);
    /** The nearest good station to s: clear of traps, lamps, flyovers and other signs. sides: where posts will stand. */
    const find = (s, reach, sides, at = 1) => {
      for (let i = 0; i <= reach; i += 2) for (const k of i ? [-i, i] : [0]) {
        const q = wrap(s + k), l = q % LAMP_GAP;
        if (q < 4 || q > road.len - 4 || l < 5 || l > LAMP_GAP - 5) continue;
        if (free(q) && open(q) && sides.every((e) => room(q, e, at))) return q;
      }
      return null;
    };
    const add = (s, put, more = {}) => { if (s !== null) out.push({ s, put, ...more }); };
    if (road.loop) for (const [i, j] of road.junctions.entries()) {
      if (j.kind === 'exit') {
        const id = j.ramp.id, through = this.through.get(`${road.id}:${i}`);
        add(find(j.at - 9, 8, [1]), 'gantry', { id, through, band: 'now', at: j });
        add(find(j.at - 246, 40, [1]), 'gantry', { id, through, band: 'only', at: j });
        add(find(j.at - 462, 60, [1]), 'gantry', { id, through: null, band: 'far', at: j });
      } else {
        add(find(j.at + 40, 30, [1]), 'post', { cell: 'merge', w: 1.5, h: 1.5 });
        add(find(j.at + 150, 24, [1]), 'post', { cell: 'ends', w: 1.5, h: 1.5 });
      }
    } else {
      add(find(road.len - 300, 80, [1]), 'gantry', { through: this.through.get(road.id), to: road.into });
      add(find(road.len - 150, 40, [1]), 'post', { cell: 'merge', w: 1.4, h: 1.4 });
    }
    for (const z of road.zones) add(find(road.loop ? z.at + 14 : Math.max(130, z.at + 14), 120, ARCH[z.kit] && road.loop ? [-1, 1] : [1]), ARCH[z.kit] && road.loop ? 'arch' : 'roadside', { z });
    for (const s of crossings(road)) if (room(s + 5, 1, 0.8) && open(s + 5) && out.every((q) => q.put === 'post' || Math.abs(road.near(q.s - s)) > 60)) out.push({ s: s + 5, put: 'signal', name: Math.floor(hash(61, road.index, s) * STREETS.length) });
    for (let s = 400, last = ''; s < road.len - 200; s += 640) { // the odd small sign, so no road is without one
      const kit = road.districtAt(s).kit, wild = kit === 'glades' ? ['gator', 'gator'] : kit === 'keys' || kit === 'overseas' ? ['deer', 'evac'] : kit === 'causeway' || kit === 'islands' ? ['wake', 'evac'] : kit === 'farms' ? ['panther'] : [];
      const pick = ['route', 'speed', ...wild].filter((k) => k !== last), kind = (last = pick[Math.floor(hash(67, road.index, s) * pick.length)]);
      add(find(s + 60, 60, [1]), 'post', kind === 'route' ? { route: true, w: 1.2, h: 1.2 } : { cell: kind, w: kind === 'speed' ? 1.05 : 1.3, h: 1.3 });
    }
    return (road.signs = out);
  }

  begin(c, G, P) { this.c = c; this.G = G; this.P = P; this.q = { pos: [], uv: [], idx: [] }; }
  fill() {
    const { c } = this, { road } = c;
    for (const site of this.sites(road)) if (site.s >= c.s0 && site.s < c.s1) this[site.put](frameAt(c, site.s), site);
    this.bends(c);
    if (!this.q.idx.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.q.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.q.uv, 2)); g.setIndex(this.q.idx);
    c.meshes.push(new THREE.Mesh(g, this.mat));
  }

  /** One board facing the traffic: from d0 to d1 across and y0 to y1 up, `a` metres on from the frame. */
  face(f, d0, d1, y0, y1, cell, a = 0, turn = 0) {
    const { pos, uv, idx } = this.q, n = pos.length / 3, [u0, v0, u1, v1] = cell, t = Math.tan(turn);
    for (const [d, y, u, v] of [[d0, y0, u0, v1], [d1, y0, u1, v1], [d1, y1, u1, v0], [d0, y1, u0, v0]]) { pos.push(...pt(f, d, a + (d - (d0 + d1) / 2) * t, y)); uv.push(u, v); }
    idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  /** A board with its back and rim. */
  board(f, d0, d1, y0, y1, cell, a) {
    this.face(f, d0, d1, y0, y1, cell, a - 0.075); // clear of its own box, or the two flicker at a distance
    const { G } = this, w = d1 - d0, h = y1 - y0; box(G, f, (d0 + d1) / 2, a, y0 - 0.02, y1 + 0.02, w + 0.04, 0.09, BACK, PLAIN, 0.3, 1, true);
    if (w * h < 1.6) return;
    for (let i = 0, n = Math.max(2, Math.round(h / 0.8)); i < n; i++) box(G, f, (d0 + d1) / 2, a + 0.07, y0 + (h * (i + 0.5)) / n - 0.035, y0 + (h * (i + 0.5)) / n + 0.035, w - 0.1, 0.05, RIB, PLAIN, 0.35, 1, true); // stiffeners across its back
  }
  get fine() { return this.rw.w.hi; }
  /** How far below the road a post beside it has to reach. */
  foot(f, side, out) { const { road } = this.c; return road.isDeck(f.s) ? -0.9 : Math.min(0, this.c.ground(f.s, side, out) - f.y) - 0.3; }

  // ---------------------------------------------------------------- the big ones

  /** Exit gantry: a steel truss over the lanes, or on city streets a mast with an arm. */
  gantry(f, g) {
    const { G } = this, { road } = this.c, s = f.s, wide = HIGHWAY.has(road.districtAt(s).kit) || road.lanes > 3, R = road.wallAt(s, 1) + 1.0, edge = road.edgeAt(s, 1), L = road.wallAt(s, -1) + 1.0;
    const k = wide ? 1 : 0.84, W = 8.0 * k, H = 3.31 * k, B = 0.74 * k, y0 = 5.75, e = this.exits.get(g.id);
    let right = Math.min(R - 1.1, edge + 0.7), left = right;
    if (e) {
      const y = y0 + B; left = right - W;
      this.board(f, left, right, y, y + H, e.big, -0.62); this.board(f, left, right, y0, y - 0.03, this.bands[g.band], -0.62);
      this.board(f, right - 2.2 * k, right, y + H + 0.03, y + H + 0.03 + 0.74 * k, e.tab, -0.62);
    }
    const w2 = 5.6 * (wide ? 1 : 0.8), h2 = 2.5 * (wide ? 1 : 0.8);
    if (g.through) { const r2 = e ? left - 0.6 : right - 0.4, l2 = r2 - w2; if (l2 > -L + 1.2) { this.board(f, l2, r2, y0 + 0.5, y0 + 0.5 + h2, g.through, -0.62); left = l2; } }
    const lo = y0 + 0.95, hi = y0 + 2.35, base = this.foot(f, 1, 1), full = wide && left < 0 && this.leftPost(s);
    const end = full ? -L : left + 0.4;
    const n = this.fine ? 10 : 6, thin = { n: this.fine ? 5 : 3, shine: 0.4 };
    for (const d of full ? [R, -L] : [R]) {
      const bottom = d > 0 ? base : this.foot(f, -1, 1), y = bottom + 0.75, top = hi + 0.3;
      if (wide) { // two legs with lattice between them, on one plinth
        block(G, f, d, 0, bottom, y, 0.92, 1.76, [0.55, 0.53, 0.49], { r: 0.10, layer: CAST });
        for (const a of [-0.42, 0.42]) { tube(G, [pt(f, d, a, y), pt(f, d, a, top)], [0.165, 0.13], STEEL, { n: n + 2, cap: true }); footing(G, f, d, a, y - 0.02, y + 0.005, 0.165, STEEL, this.fine); }
        const m = Math.round((lo - y - 0.5) / 1.25), at = (i) => y + 0.4 + ((lo - y - 0.55) * i) / m;
        for (let i = 0; i <= m; i++) { tube(G, [pt(f, d, -0.42, at(i)), pt(f, d, 0.42, at(i))], 0.045, STEEL, thin); if (i < m) tube(G, [pt(f, d, i % 2 ? 0.42 : -0.42, at(i)), pt(f, d, i % 2 ? -0.42 : 0.42, at(i + 1))], 0.038, STEEL, thin); }
      } else {
        footing(G, f, d, 0, bottom, y - 0.35, 0.24, STEEL, this.fine); tube(G, [pt(f, d, 0, y - 0.35), pt(f, d, 0, top)], [0.235, 0.165], STEEL, { n: n + 2, cap: true });
        for (const q of [lo, hi]) tube(G, [pt(f, d, 0, q - 0.16), pt(f, d, 0, q + 0.16)], [0.215, 0.215], STEEL, { n: n + 2, cap: true });
      }
    }
    girder(G, f, end, R, wide ? 0.42 : 0, lo, hi, STEEL, { chord: wide ? 0.085 : 0.095, web: wide ? 0.036 : 0.045, n: this.fine ? 8 : 5 });
    const hang = (l, r, a, b) => { for (let i = 0, m = Math.max(2, Math.round((r - l) / 2.4)); i < m; i++) { const d = lerp(l, r, (i + 0.5) / m); box(G, f, d, -0.5, a, b, 0.07, 0.07, RIB, PLAIN, 0.35, 1, true); } }; // uprights that carry the boards
    if (e) hang(right - W, right, y0, y0 + B + H); if (g.through && left < right - (e ? W : 0) - 1) hang(left, left + w2, y0 + 0.5, y0 + 0.5 + h2);
    if (e && wide) { // a walkway under the big board, and the lamps that light it
      const l = right - W, y = y0 - 0.36, c = right - W / 2; box(G, f, c, -1.02, y, y + 0.045, W, 0.56, RIB, PLAIN, 0.3, 1, true);
      for (const t of [0.08, 0.36, 0.64, 0.92]) { const d = lerp(l, right, t); tube(G, [pt(f, d, -0.42, lo), pt(f, d, -0.50, y - 0.03), pt(f, d, -1.62, y - 0.03)], 0.034, STEEL, thin); }
      for (const t of [0.2, 0.5, 0.8]) { const d = lerp(l, right, t); block(G, f, d, -1.62, y - 0.02, y + 0.14, 0.62, 0.24, DARK, { r: 0.05, shine: 0.3 }); this.P.face(pt(f, d - 0.25, -1.70, y + 0.148), pt(f, d + 0.25, -1.70, y + 0.148), pt(f, d + 0.25, -1.55, y + 0.148), pt(f, d - 0.25, -1.55, y + 0.148), [0, 1, 0], [1, 0.94, 0.80], 0.9); }
    }
  }
  leftPost(s) { const { road } = this.c, p = road.toWorld(s, -(road.wallAt(s, -1) + 1), {}); return road.city.clear(p.x, p.z, 0.7, { skip: road }); }

  /** Welcome arch over a city street: two deco pylons and a beam with the name of the district. */
  arch(f, { z }) {
    const { G, P } = this, { road } = this.c, [col, neon] = ARCH[z.kit], L = -(road.wallAt(f.s, -1) + 1.0), R = road.wallAt(f.s, 1) + 1.0, mid = (L + R) / 2, w = 8.2, h = 2.89, y0 = 6.3, pale = col.map((v) => v * 0.5 + 0.5);
    for (const [d, side] of [[L, -1], [R, 1]]) {
      const y = this.foot(f, side, 1);
      block(G, f, d, 0, y, 0.55, 1.30, 1.66, pale, { r: 0.10, layer: CAST }); block(G, f, d, 0, 0.55, 0.9, 1.08, 1.42, pale, { r: 0.12, layer: CAST }); block(G, f, d, 0, 0.9, 7.4, 0.78, 1.1, col, { r: 0.14, layer: CAST, top: 0.88, round: 3 });
      for (const h of [6.55, 6.82, 7.09]) block(G, f, d, 0, h, h + 0.11, 0.84, 1.12, pale, { r: 0.16, layer: CAST, round: 3 }); // three brows
      block(G, f, d, 0, 7.4, 7.62, 0.94, 1.2, pale, { r: 0.16, layer: CAST, round: 3 }); block(G, f, d, 0, 7.62, 8.0, 0.62, 0.86, col, { r: 0.14, layer: CAST, round: 3 }); block(G, f, d, 0, 8.0, 8.3, 0.36, 0.52, pale, { r: 0.10, layer: CAST });
      tube(G, [pt(f, d, 0, 8.3), pt(f, d, 0, 8.55), pt(f, d, 0, 9.5)], [0.10, 0.075, 0.012], pale, { n: 8 });
      for (const o of [-0.24, 0, 0.24]) P.face(pt(f, d + o - 0.04, -0.57, 1.1), pt(f, d + o + 0.04, -0.57, 1.1), pt(f, d + o + 0.035, -0.50, 7.2), pt(f, d + o - 0.035, -0.50, 7.2), [-f.fx, 0, -f.fz], neon, 0.97);
    }
    const n = 10, arc = (t) => 6.6 + 0.9 * Math.sin(Math.PI * t); // a shallow bow between them
    for (const [y, r, c2] of [[0, 0.17, col], [0.62, 0.10, pale]]) tube(G, Array.from({ length: n + 1 }, (_, i) => pt(f, lerp(L, R, i / n), 0, arc(i / n) + y)), r, c2, { n: this.fine ? 10 : 6, shine: 0.1 });
    for (let i = 1; i < n * 2; i++) { const t = i / n / 2; tube(G, [pt(f, lerp(L, R, t), 0, arc(t)), pt(f, lerp(L, R, t), 0, arc(t) + 0.62)], 0.036, pale, { n: 4, shine: 0.1 }); }
    for (const t of [-0.38, -0.13, 0.13, 0.38]) box(G, f, mid + w * t, -0.24, y0 + 0.1, y0 + h, 0.08, 0.10, pale, PLAIN); // what the board hangs on
    this.board(f, mid - w / 2, mid + w / 2, y0, y0 + h, this.welcome.get(z), -0.35);
    const N = [-f.fx, 0, -f.fz], line = (d0, d1, a, b) => P.face(pt(f, d0, -0.45, a), pt(f, d1, -0.45, a), pt(f, d1, -0.45, b), pt(f, d0, -0.45, b), N, neon, 0.98);
    line(mid - w / 2 - 0.12, mid + w / 2 + 0.12, y0 - 0.14, y0 - 0.05); line(mid - w / 2 - 0.12, mid + w / 2 + 0.12, y0 + h + 0.05, y0 + h + 0.14); line(mid - w / 2 - 0.14, mid - w / 2 - 0.05, y0 - 0.14, y0 + h + 0.14); line(mid + w / 2 + 0.05, mid + w / 2 + 0.14, y0 - 0.14, y0 + h + 0.14);
  }

  /** The same words on a roadside board, where an arch would look silly. */
  roadside(f, { z }) {
    const { G } = this, R = this.c.road.wallAt(f.s, 1) + 0.75, w = 4.6, h = 1.62, y = 1.5, b = this.foot(f, 1, 1.4);
    for (const d of [R + 0.5, R + w - 0.5]) { tube(G, [pt(f, d, 0.12, b), pt(f, d, 0.12, y + h + 0.30)], [0.145, 0.125], WOOD, { n: 8, shine: 0, cap: true }); for (const q of [y + 0.3, y + h - 0.3]) tube(G, [pt(f, d, 0.12, q), pt(f, d, 0.12, q + 0.05)], 0.155, DARK, { n: 8, cap: true }); }
    this.board(f, R, R + w, y, y + h, this.welcome.get(z), -0.1); block(G, f, R + w / 2, -0.06, y - 0.15, y - 0.02, w + 0.34, 0.2, WOOD, { r: 0.03, round: 1 }); block(G, f, R + w / 2, -0.06, y + h + 0.02, y + h + 0.15, w + 0.34, 0.24, WOOD, { r: 0.03, round: 1 });
  }

  /** Traffic lights on an arm, always green, with the name of the cross street. */
  signal(f, { name }) {
    const { G, P } = this, { road } = this.c, R = road.wallAt(f.s, 1) + 0.8, y = 6.1, end = road.edgeAt(f.s, 1) - LANE_W * Math.min(2, road.lanes) + 0.6, N = [-f.fx, 0, -f.fz];
    const n = this.fine ? 12 : 7, arm = (t) => pt(f, lerp(R, end, t), 0, y - 0.1 + 0.55 * (1 - (1 - t) ** 2)), base = this.foot(f, 1, 0.8);
    footing(G, f, R, 0, base, base + 0.36, 0.18, DARK, this.fine); tube(G, [pt(f, R, 0, base + 0.36), pt(f, R, 0, base + 0.62), pt(f, R, 0, base + 0.66), pt(f, R, 0, y + 0.55)], [0.20, 0.19, 0.155, 0.105], DARK, { n, cap: true });
    tube(G, [pt(f, R, 0, y - 0.30), pt(f, R, 0, y + 0.10)], 0.155, DARK, { n, cap: true }); tube(G, [0, 0.2, 0.4, 0.6, 0.8, 1].map(arm), [0.095, 0.086, 0.077, 0.068, 0.058, 0.048], DARK, { n: n - 4, cap: true });
    for (let i = 0; i < Math.min(2, road.lanes); i++) {
      const d = road.edgeAt(f.s, 1) - LANE_W * (i + 0.5), top = y + 0.35;
      block(G, f, d, -0.18, top - 1.05, top, 0.36, 0.24, [0.045, 0.047, 0.05], { r: 0.05, shine: 0.25 }); box(G, f, d, -0.03, top - 1.17, top + 0.12, 0.62, 0.03, [0.035, 0.036, 0.04], PLAIN, 0.1, 1, true); tube(G, [pt(f, d, 0.02, top - 0.62), pt(f, d, 0.02, top + 0.02)], 0.045, DARK, { n: 6, cap: true });
      for (const [a, b, u, v] of [[-0.31, 0.31, 0.09, 0.12], [-0.31, 0.31, -1.17, -1.14], [-0.31, -0.28, -1.14, 0.09], [0.28, 0.31, -1.14, 0.09]]) this.G.face(pt(f, d + a, -0.05, top + u), pt(f, d + b, -0.05, top + u), pt(f, d + b, -0.05, top + v), pt(f, d + a, -0.05, top + v), N, [0.86, 0.56, 0.02], 0.2); // the yellow edge of the backboard
      const disc = (yy, col, glow) => {
        const r = 0.118, q = []; for (let a = 0; a < 8; a++) q.push(pt(f, d + r * Math.cos((a * Math.PI) / 4), -0.312, yy + r * Math.sin((a * Math.PI) / 4))); P.face(q[0], q[1], q[2], q[3], N, col, glow); P.face(q[0], q[3], q[4], q[7], N, col, glow); P.face(q[4], q[5], q[6], q[7], N, col, glow);
        if (!this.fine) return;
        let last = null; for (let k = 0; k <= 7; k++) { // the hood over it, seen from both sides
          const t = -0.45 + (k / 7) * (Math.PI + 0.9), c = Math.cos(t), v = Math.sin(t), a = pt(f, d + c * 0.135, -0.29, yy + v * 0.135), b = pt(f, d + c * 0.135, -0.36 - 0.14 * Math.max(0, v) ** 0.7, yy + v * 0.135), o = [f.rx * c, v, f.rz * c];
          if (last) { G.face(last[0], a, b, last[1], o, [0.04, 0.042, 0.045], 0.2); G.face(last[0], a, b, last[1], o.map((x) => -x), [0.02, 0.021, 0.022], 0); } last = [a, b];
        }
      };
      disc(top - 0.2, [0.16, 0.02, 0.02], 0); disc(top - 0.52, [0.16, 0.10, 0.01], 0); disc(top - 0.85, [0.1, 1, 0.55], 1);
    }
    this.board(f, R - 3.2, R - 0.5, y + 0.55, y + 1.18, this.blades[name], -0.05); for (const d of [2.7, 1.0]) tube(G, [pt(f, R - d, 0.02, y + 0.02), pt(f, R - d, 0.02, y + 1.0)], 0.028, DARK, { n: 5, cap: true });
  }

  /** One small sign on a post. */
  post(f, { cell, route, w, h }) {
    const { G } = this, { road } = this.c, d = road.wallAt(f.s, 1) + 0.55 + w / 2, y = 2.1;
    tube(G, [pt(f, d, 0.06, this.foot(f, 1, 1)), pt(f, d, 0.06, y + h - 0.1)], 0.038, STEEL, { n: this.fine ? 8 : 5, cap: true });
    if (route) { this.face(f, d - w / 2, d + w / 2, y, y + h, this.shields.get(road.id), -0.03); box(G, f, d, 0.01, y + 0.08, y + h - 0.08, w - 0.16, 0.02, BACK, PLAIN); } else this.plateFor(f, d, y, w, h, this.small[cell], cell);
  }
  plateFor(f, d, y, w, h, cell, name) {
    if (name === 'speed' || name === 'wake') { this.board(f, d - w / 2, d + w / 2, y, y + h, cell, 0); return; }
    this.face(f, d - w / 2, d + w / 2, y, y + h, cell, -0.03);
    const m = y + h / 2, k = 0.96; this.G.face(pt(f, d, 0.01, y + 0.02), pt(f, d + (w / 2) * k, 0.01, m), pt(f, d, 0.01, y + h - 0.02), pt(f, d - (w / 2) * k, 0.01, m), [f.fx, 0, f.fz], BACK, 0.35); // the bare back of the diamond
  }

  /** Black and yellow boards round the outside of a tight bend. */
  bends(c) {
    const { road } = c;
    for (let s = Math.ceil(c.s0 / 24) * 24; s < c.s1; s += 24) {
      const k = road.kappa(s); if (Math.abs(k) < 1 / 300 || (!road.loop && (s < 60 || s > road.len - 60))) continue;
      const side = k > 0 ? 1 : -1; if (road.openAt(s) || road.roomAt(s, side) < 1.6 || s % LAMP_GAP < 2) continue; // the bend goes left: boards on the right
      const f = frameAt(c, s), d = side * (road.wallAt(s, side) + 0.75);
      this.face(f, d - 0.42, d + 0.42, 1.25, 2.35, k > 0 ? this.small.left : this.small.right, -0.03);
      this.G.face(pt(f, d - 0.42, 0, 1.25), pt(f, d + 0.42, 0, 1.25), pt(f, d + 0.42, 0, 2.35), pt(f, d - 0.42, 0, 2.35), [f.fx, 0, f.fz], BACK, 0.35);
      tube(this.G, [pt(f, d, 0.04, this.foot(f, side, 0.75)), pt(f, d, 0.04, 2.3)], 0.034, STEEL, { n: this.fine ? 7 : 4, cap: true });
    }
  }
  /** The EXIT sign and chevrons at the point of the gore. */
  /** The striped face of the crash cushion at d0, and the EXIT board behind it at d. */
  nose(f, d0, d, half, a) {
    const { G } = this;
    this.face(f, d0 - half, d0 + half, 0.08, 0.96, this.small.split, -0.02);
    for (const o of [-0.55, 0.55]) tube(G, [pt(f, d + o, a + 0.12, 0.9), pt(f, d + o, a + 0.12, 3.8)], 0.05, STEEL, { n: this.fine ? 8 : 5, cap: true });
    this.board(f, d - 0.95, d + 0.95, 2.35, 3.84, this.small.gore, a);
  }
}

const zoneAfter = (r, s) => { const Z = r.zones, x = ((s % r.len) + r.len) % r.len; return Z.find((z) => z.at > x + 100) || Z[0]; };

// ---------------------------------------------------------------- drawing

/** A big canvas cut into cells, row by row. again() draws the same cells once more. */
class Atlas {
  constructor(w, k) { this.w = w; this.k = k; this.list = []; this.x = this.y = this.h = 0; }
  cell(w, h, draw) {
    const pad = 6;
    if (this.x + w + pad > this.w) { this.x = 0; this.y += this.h + pad; this.h = 0; }
    const q = { x: this.x, y: this.y, w, h, draw, uv: [0, 0, 1, 1] };
    this.x += w + pad; this.h = Math.max(this.h, h); this.list.push(q);
    return q.uv;
  }
  finish() {
    this.H = Math.ceil((this.y + this.h + 4) / 64) * 64;
    this.canvas = typeof document === 'undefined' ? null : document.createElement('canvas');
    for (const q of this.list) { const e = 1.2; q.uv[0] = (q.x + e) / this.w; q.uv[2] = (q.x + q.w - e) / this.w; q.uv[1] = 1 - (q.y + e) / this.H; q.uv[3] = 1 - (q.y + q.h - e) / this.H; }
    if (this.canvas) { this.canvas.width = this.w * this.k; this.canvas.height = this.H * this.k; this.again(); }
  }
  again() {
    const x = this.canvas.getContext('2d');
    x.setTransform(this.k, 0, 0, this.k, 0, 0); x.fillStyle = '#2b3034'; x.fillRect(0, 0, this.w, this.H);
    for (const q of this.list) { x.save(); x.translate(q.x, q.y); x.beginPath(); x.rect(-3, -3, q.w + 6, q.h + 6); x.clip(); q.draw(x); x.restore(); }
  }
  texture(aniso) { const t = new THREE.CanvasTexture(this.canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.max(4, aniso || 1); return t; }
}

const SANS = '"Helvetica Neue", Helvetica, Arial, "Liberation Sans", sans-serif';
/** One line of text, centred, shrunk to fit. */
function type(x, text, cx, cy, px, max, col = '#fff', font = SANS, weight = 700, align = 'center') {
  x.textAlign = align; x.textBaseline = 'middle'; x.fillStyle = col; x.font = `${weight} ${px}px ${font}`;
  const w = x.measureText(text).width, k = Math.min(1, max / w);
  x.save(); x.translate(cx, cy); x.scale(k, Math.max(k, 0.86)); x.fillText(text, 0, 0); x.restore();
  return w * k;
}
const poly = (x, pts) => { x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); };
/** A sheet with a rounded border line. */
function plate(x, w, h, col, r, line, edge = '#fff') { x.fillStyle = col; x.fillRect(-3, -3, w + 6, h + 6); x.strokeStyle = edge; x.lineWidth = line; x.beginPath(); x.roundRect(line * 1.3, line * 1.3, w - line * 2.6, h - line * 2.6, r); x.stroke(); }
/** A fat arrow of size z at (cx, cy); turn 0 points up, clockwise. */
function arrowAt(x, cx, cy, z, turn, col = '#111') { x.save(); x.translate(cx, cy); x.rotate(turn); x.scale(z / 100, z / 100); x.fillStyle = col; poly(x, [[0, -50], [40, -4], [22, 4], [11, -8], [11, 50], [-11, 50], [-11, -8], [-22, 4], [-40, -4]]); x.restore(); }

function shield(x, cx, cy, z, [kind, no]) {
  x.save(); x.translate(cx, cy); x.scale(z / 100, z / 100);
  const px = no.length > 2 ? 40 : 50;
  if (kind === 'i') { // interstate
    const p = new Path2D('M0,-48 C-14,-38 -30,-38 -40,-46 C-54,-20 -50,28 0,50 C50,28 54,-20 40,-46 C30,-38 14,-38 0,-48 Z');
    x.fillStyle = '#1b3f94'; x.fill(p); x.save(); x.clip(p); x.fillStyle = '#c6202c'; x.fillRect(-60, -60, 120, 36); x.fillStyle = '#fff'; x.fillRect(-60, -25, 120, 4); x.restore(); x.strokeStyle = '#fff'; x.lineWidth = 5; x.stroke(p); type(x, no, 0, 10, 50, 70);
  } else if (kind === 'us') {
    x.fillStyle = '#111'; x.fillRect(-50, -50, 100, 100); const p = new Path2D('M0,-42 C-10,-36 -24,-36 -34,-44 L-45,-30 C-36,-12 -48,4 -42,20 C-36,36 -12,32 0,46 C12,32 36,36 42,20 C48,4 36,-12 45,-30 L34,-44 C24,-36 10,-36 0,-42 Z'); x.fillStyle = '#fff'; x.fill(p); type(x, no, 0, -1, 52, 66, '#111');
  } else if (kind === 'toll') { x.fillStyle = '#5b2a86'; x.beginPath(); x.roundRect(-46, -46, 92, 92, 12); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.roundRect(-40, -22, 80, 62, 8); x.fill(); type(x, 'TOLL', 0, -33, 20, 70); type(x, no, 0, 10, px, 70, '#5b2a86'); }
  else { x.fillStyle = '#fff'; x.beginPath(); x.roundRect(-46, -46, 92, 92, 16); x.fill(); x.strokeStyle = '#111'; x.lineWidth = 5; x.beginPath(); x.roundRect(-41, -41, 82, 82, 13); x.stroke(); type(x, no, 0, 3, px, 70, '#111'); }
  x.restore();
}
function exitBoard(x, w, h, route, name, to) {
  plate(x, w, h, '#0a6b3c', 26, 6);
  shield(x, 92, 82, 112, route); type(x, name, 166, 84, 58, w - 200, '#fff', SANS, 700, 'left'); type(x, to, w / 2, 196, 116, w - 60);
}
function throughBoard(x, w, h, route, name) {
  plate(x, w, h, '#0a6b3c', 20, 5);
  shield(x, 66, 64, 86, route); type(x, name, 122, 66, 52, w - 146, '#fff', SANS, 700, 'left'); for (const k of [0.3, 0.7]) arrowAt(x, w * k, 148, 76, Math.PI, '#fff');
}
function chevronBoard(x, to) { x.fillStyle = '#ffc400'; x.fillRect(-3, -3, 102, 134); x.save(); x.translate(48, 64); x.scale(to, 1); x.fillStyle = '#111'; poly(x, [[-40, 0], [14, -58], [44, -58], [-8, 0], [44, 58], [14, 58]]); x.restore(); }
function welcomeBoard(x, w, h, z, r) {
  const [a, b, sun, ink] = ART[z.kit] || ART.keys, g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(-3, -3, w + 6, h + 6);
  x.save(); x.globalAlpha = 0.9; x.fillStyle = sun; x.beginPath(); x.arc(w * 0.5, h * 0.98, h * 0.72, Math.PI, 0); x.fill(); x.restore();
  x.fillStyle = b; for (let i = 0; i < 5; i++) x.fillRect(w * 0.2, h * (0.52 + i * 0.105), w * 0.6, 3 + i * 1.5); // the bars of a retro sun
  const palm = (px, k, lean) => { x.strokeStyle = x.fillStyle = 'rgba(20,16,44,0.88)'; x.lineWidth = 6 * k; x.beginPath(); x.moveTo(px, h + 4); x.quadraticCurveTo(px + lean * 0.4, h * 0.7, px + lean, h - 104 * k); x.stroke(); for (let i = 0; i < 7; i++) { const t = -Math.PI * (0.02 + i * 0.16), l = 50 * k, ex = px + lean + Math.cos(t) * l, ey = h - 104 * k + Math.sin(t) * l * 0.55 + 18 * k; x.beginPath(); x.moveTo(px + lean, h - 104 * k); x.quadraticCurveTo(px + lean + Math.cos(t) * l * 0.6, h - 104 * k + Math.sin(t) * l - 7 * k, ex, ey); x.quadraticCurveTo(px + lean + Math.cos(t) * l * 0.5, h - 104 * k + Math.sin(t) * l * 0.55 + 4, px + lean, h - 104 * k); x.fill(); } };
  palm(38, 1.15, 10); palm(74, 0.8, -8); palm(w - 40, 1.2, -12); palm(w - 78, 0.78, 9);
  x.fillStyle = 'rgba(24,12,58,0.34)'; x.beginPath(); x.roundRect(46, h * 0.12, w - 92, h * 0.72, 14); x.fill(); // a shade behind the words, so they read at speed
  x.shadowColor = 'rgba(20,10,50,0.9)'; x.shadowBlur = 5; x.shadowOffsetY = 3;
  type(x, r.loop ? 'WELCOME TO' : 'NOW ENTERING', w / 2, h * 0.26, 28, w * 0.6, ink, 'Outfit, ' + SANS); type(x, TITLE(z).toUpperCase(), w / 2, h * 0.58, 72, w - 112, ink, 'Bungee, Outfit, ' + SANS, 400);
  x.shadowBlur = 0; x.shadowOffsetY = 0; x.shadowColor = 'transparent';
  x.strokeStyle = 'rgba(255,255,255,0.85)'; x.lineWidth = 5; x.beginPath(); x.roundRect(8, 8, w - 16, h - 16, 16); x.stroke();
}
