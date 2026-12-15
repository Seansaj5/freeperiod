import { surface, rect, glow, scenery } from './scenery.js?v=pf2';
import { distance } from './endless.js';
import { HEIGHT, LOOKAHEAD, TICKS } from './engine.js';

const ink = '#2b184b';
const glyphs = {
  P: ['######.', '#######', '##...##', '##...##', '#######', '######.', '##.....', '##.....', '##.....'],
  A: ['.#####.', '#######', '##...##', '##...##', '#######', '#######', '##...##', '##...##', '##...##'],
  E: ['#######', '#######', '##.....', '######.', '######.', '##.....', '##.....', '#######', '#######'],
  R: ['######.', '#######', '##...##', '##...##', '#######', '#####..', '##.###.', '##..###', '##...##'],
  F: ['#######', '#######', '##.....', '######.', '######.', '##.....', '##.....', '##.....', '##.....'],
  L: ['##.....', '##.....', '##.....', '##.....', '##.....', '##.....', '##.....', '#######', '#######'],
  I: ['####', '####', '.##.', '.##.', '.##.', '.##.', '.##.', '####', '####'],
  G: ['.######', '#######', '##.....', '##.....', '##.####', '##.####', '##...##', '#######', '.######'],
  H: ['##...##', '##...##', '##...##', '#######', '#######', '##...##', '##...##', '##...##', '##...##'],
  T: ['########', '########', '...##...', '...##...', '...##...', '...##...', '...##...', '...##...', '...##...'],
};

function titleWord(word, colors) {
  let width = 0;
  const rows = [];
  for (const letter of word) {
    glyphs[letter].forEach((line, y) => {
      for (let j = 0; j < 2; j++) {
        for (const m of line.matchAll(/#+/g)) {
          rows.push([width + m.index * 2 + Math.floor((17 - y * 2 - j) / 4), y * 2 + j, m[0].length * 2]);
        }
      }
    });
    width += glyphs[letter][0].length * 2 + 2;
  }
  const c = surface(width + 7, 26);
  for (const [x, y, w] of rows) rect(c, ink, x, y, w + 4, 8);
  for (const [x, y, w] of rows) rect(c, colors[3], x + 2, y + 2, w, 4);
  for (const [x, y, w] of rows) rect(c, colors[y === 0 ? 0 : y < 9 ? 1 : 2], x + 2, y + 2, w);
  return c.canvas;
}

// Rasterize the folds a row at a time, preserving solid outlines at low resolutions.
export const liveries = [
  { name: 'Classic', threshold: -1, colors: [ink, '#fffced', '#7950a5', '#c8b7f7', '#ffffff', '#ff687b'], trail: '#fff9dc' },
  { name: 'Rose', threshold: 0, colors: [ink, '#ff89b3', '#9e356f', '#ff5895', '#ffd3d9', '#fff4ad'], trail: '#ff95b6' },
  { name: 'Lemon', threshold: 20, colors: [ink, '#fff36e', '#d76637', '#ffa538', '#fffdd3', '#f25869'], trail: '#ffe865' },
  { name: 'Aurora', threshold: 30, colors: [ink, '#afff9c', '#7048aa', '#6fdaae', '#f6ffb1', '#9969ff'], trail: '#baffab' },
];
const ghostColors = ['#153954', '#9bffff', '#3193bd', '#3dd6e6', '#ddffff', '#52f8ff'];
export function planeSprite(palette) {
  const c = surface(51, 29);
  function fold(index, ...points) {
    for (let y = 0; y < 29; y++) {
      const xs = [];
      for (let i = 0; i < points.length; i++) {
        const [x1, y1] = points[i], [x2, y2] = points[(i + 1) % points.length];
        if (y >= Math.min(y1, y2) && y < Math.max(y1, y2)) xs.push(x1 + (x2 - x1) * (y - y1) / (y2 - y1));
      }
      if (xs.length) rect(c, palette[index], Math.min(...xs), y, Math.max(...xs) - Math.min(...xs) + 1);
    }
  }
  fold(0, [0, 1], [50, 11], [50, 14], [16, 28], [15, 21], [1, 23], [10, 13]);
  fold(1, [4, 3], [45, 12], [12, 12]);
  fold(2, [12, 13], [44, 13], [17, 25]);
  fold(3, [11, 14], [44, 13], [4, 21]);
  fold(4, [12, 14], [45, 13], [9, 17]);
  fold(3, [17, 21], [43, 14], [17, 25]);
  fold(5, [8, 5], [11, 5], [17, 11], [14, 11]);
  fold(5, [14, 14], [17, 14], [12, 19], [9, 19]);
  return c.canvas;
}

function starSprite() {
  const c = surface(17, 17);
  const colors = { o: '#753054', a: '#ff952b', b: '#ffdd35', c: '#fff57c', d: '#ffffff' };
  [
    '.......ooo.......', '......oocoo......', '......ocdco......', '.....ocddbao.....',
    '.....occcbao.....', '.oooooccbbaooooo.', 'oocddccbbbbbbbaoo', '.occcbbbbbbbbbao.',
    '..oacbbbbbbbbao..', '...oabbbbbbaao...', '....obbbbbbao....', '...ocbbbabbao....',
    '...ocbbaoaabao...', '..ocbaooo.oaao...', '..oaoo.....ooo...', '..oo.............',
  ].forEach((row, y) => [...row].forEach((v, x) => { if (colors[v]) rect(c, colors[v], x, y); }));
  return c.canvas;
}

function glint(c, x, y, size) {
  rect(c, '#fff7bd', x - size, y, size * 2 + 1);
  rect(c, '#fff7bd', x, y - size - 1, 1, size * 2 + 3);
  rect(c, '#fff', x - 1, y - 1, 3, 3);
}

// The same beacon and striped beam face the gap on both halves of a gate.
// Open trusses leave the city visible behind the obstacles.
function tower(c, x, edge, up, width, phase) {
  c.save();
  c.translate(Math.round(x), Math.round(edge));
  if (up) c.scale(1, -1);
  const half = Math.max(6, Math.round(width / 2));
  const leg = Math.round(half * .62);
  const height = up ? edge : c.canvas.height - edge;
  const red = '#e53961', shadow = '#7b285a';
  for (let y = 6; y < height; y += leg * 2) {
    for (let i = 0; i < leg * 2; i++) {
      const start = y % (leg * 4) < leg * 2 ? -leg + i : leg - i;
      rect(c, ink, start - 2, y + i, 5);
      rect(c, shadow, start - 1, y + i, 2);
    }
    rect(c, ink, -leg, y, leg * 2, 3);
  }
  for (const side of [-leg, leg]) {
    rect(c, ink, side - 2, 6, 5, height);
    rect(c, shadow, side - 1, 6, 3, height);
    rect(c, '#fa5771', side - 1, 6, 1, height);
    for (let i = 15; i < height; i += 20) rect(c, '#ffc9ab', side - 1, i, 2, 4);
  }
  const depth = Math.max(6, Math.round(half * .7));
  rect(c, ink, -half, 0, half * 2, depth + 5);
  rect(c, shadow, -half + 1, 2, half * 2 - 2, depth + 2);
  rect(c, red, -half + 1, 1, half * 2 - 2, depth);
  for (let row = 0; row < depth - 2; row++) {
    for (let j = -half + 1; j < half - 1; j++) {
      if ((j + half + row) % 8 < 4) rect(c, '#fff2cc', j, row + 2);
    }
  }
  rect(c, '#ffad8e', -half + 1, 1, half * 2 - 2);
  rect(c, ink, -4, -3, 8, 5);
  rect(c, '#ff3860', -3, -2, 6, 3);
  if (Math.cos(phase) > -.45) {
    glow(c, '#ff0f41ed', 0, -2, 10);
    rect(c, '#fff7ba', -2, -2, 4, 2);
  }
  c.restore();
}

export function renderer(canvas) {
  const w = canvas.width, h = canvas.height, c = canvas.getContext('2d');
  c.imageSmoothingEnabled = false;
  const narrow = w < h;
  const ghostPlane = planeSprite(ghostColors), star = starSprite();
  let plane, trail;
  function select(livery) {
    plane = planeSprite(livery.colors);
    trail = livery.trail;
  }
  select(liveries[0]);
  const paper = titleWord('PAPER', ['#ffffff', '#fffced', '#efe4ff', '#a670cb']);
  const flight = titleWord('FLIGHT', ['#fffeda', '#ffef79', '#ffcf52', '#ed7666']);
  const background = scenery(w, h).bind(null, c);

  function sprite(img, x, y, width, angle = 0) {
    const height = Math.round(width * img.height / img.width);
    c.save();
    c.translate(Math.round(x), Math.round(y));
    if (angle) c.rotate(angle);
    c.drawImage(img, -Math.floor(width / 2), -Math.floor(height / 2), Math.round(width), height);
    c.restore();
  }
  function pickup(x, y, size, phase, fx) {
    glow(c, '#ffeb708a', x, y, size * 1.18);
    sprite(star, x, y, size);
    if (fx && Math.sin(phase) > .78) glint(c, x - size * .32, y - size * .28, 2);
  }
  function ready(t) {
    background(t * .48);
    const y = .228 * h;
    const size = narrow ? Math.min(w * .0062, h * .0041) : Math.min(w * .0037, h * .0062);
    const split = narrow ? h * .049 : 0;
    const x1 = w * .5 - (narrow ? 0 : size * 50);
    const x2 = w * .5 + (narrow ? 0 : size * 45);
    sprite(paper, x1, y - split, paper.width * size);
    sprite(flight, x2, y + split, flight.width * size);
    glint(c, x1 - size * 43, y - split - size * 10, 3);
    glint(c, x2 + size * 45, y + split + size * 6, 2);
    // Dotted paper contrail looping back out of the left edge.
    const px = w * (narrow ? .369 : Math.min(.425, .348 + .047 * w / h)), py = h * (narrow ? .484 : .483) + 3 * Math.sin(t * 2.6);
    const pw = Math.min(w * .29, h * .288);
    const radius = Math.min(.046 * w, .058 * h);
    const cx = .154 * w, cy = py + radius * .33;
    for (let i = -6; i <= cx; i += 6) rect(c, trail, i, cy + radius * Math.cos((cx - i) / cx * 3), 3, 1);
    for (let i = 0; i < 14; i++) {
      const a = Math.PI * i / 7;
      rect(c, trail, cx + radius * .92 * Math.sin(a), cy + radius * Math.cos(a), 2, 1);
    }
    for (let i = cx; i < px - pw * .28; i += 6) {
      rect(c, trail, i, cy + radius * (1 - ((i - cx) / (px - cx)) ** 2 * 1.5), 3, 1);
    }
    sprite(plane, px, py, pw, -.235 + .035 * Math.sin(t * 2.6 + 1.2));
    for (let i = 0; i < 3; i++) {
      const f = narrow ? [.587, .738, .884] : [.566, .659, .752];
      const sy = h * ([.465, .411, .39][i]) + Math.sin(t * 2.6 - i * .9) * 2;
      pickup(w * f[i], sy, Math.min(w * .083, h * .081), t * 3 - i * 2, true);
    }
  }

  function play(run, ghost, time, fx, safe) {
    background(fx ? time : 0, run.gates ? distance(run) : 0);
    const px = Math.round(.22 * w);
    const field = h - safe.top - safe.bottom;
    const at = y => safe.top + field * y / HEIGHT;
    const dx = (w - px) / LOOKAHEAD;
    const planeW = Math.round(Math.min(w * .15, h * .145));
    const starW = Math.round(Math.min(.084 * w, .077 * h));
    function fly(pilot, other) {
      const y = at(pilot.y);
      for (let i = 4; i < 60 && i < pilot.tick; i += 2) {
        if (other && i % 6 === 0) continue;
        c.globalAlpha = (1 - i / 60) * (other ? .84 : 1);
        const ty = at(pilot.trail[(pilot.tick - i) % pilot.trail.length]);
        rect(c, other ? '#136481' : '#894681', px - i * dx, ty - .5, dx * 2.4, 3);
        rect(c, other ? '#8cffff' : trail, px - i * dx, ty - 1, dx * 2.4, 2);
      }
      c.globalAlpha = 1;
      if (pilot.shield) {
        const radius = planeW * .58;
        glow(c, '#8effffba', px, y, radius * 1.25);
        c.beginPath();
        c.arc(px, y, radius, 0, 2 * Math.PI);
        c.lineWidth = 2;
        c.strokeStyle = '#48f4fc';
        c.stroke();
        c.beginPath();
        c.arc(px, y, radius - 2, 3.6, 4.4);
        c.strokeStyle = '#ffffff';
        c.stroke();
      }
      c.globalAlpha = other ? .85 : 1;
      sprite(other ? ghostPlane : plane, px, y, planeW, pilot.v * .0024 - .045);
      c.globalAlpha = 1;
    }
    if (ghost) fly(ghost, true);
    for (const g of run.gates || []) {
      const x = px + (g.tick - run.tick) * dx;
      if (x > w + 20) break;
      const width = Math.min(w * .103, h * .114);
      const phase = time * 6;
      if (g.broken) c.globalAlpha = .25;
      tower(c, x, at(g.y - g.radius), true, width, phase);
      tower(c, x, at(g.y + g.radius), false, width, phase);
      c.globalAlpha = 1;
    }
    for (let i = run.gates ? 0 : Math.max(0, run.next - 1); i < run.stars.length; i++) {
      const s = run.stars[i];
      const x = px + (s.tick - run.tick) * dx;
      if (x > w + starW) break;
      const y = at(s.y);
      const hit = s.hit || run.hits?.[i];
      if (hit) {
        const u = (run.tick - hit) / 33;
        if (fx && u < 1) {
          c.globalAlpha = 1 - u;
          for (let j = 0; j < 9; j++) {
            const a = 2 * Math.PI * j / 9;
            const r = (.25 + Math.sqrt(u) * 1.4) * starW;
            rect(c, j % 2 ? '#ffed56' : '#fff', x + r * Math.cos(a), y + r * Math.sin(a), 2, 2);
          }
          c.globalAlpha = 1;
        }
      } else {
        c.globalAlpha = s.missed || i < run.next ? .4 : 1;
        pickup(x, y, starW, time * 4 + i, fx);
        c.globalAlpha = 1;
      }
    }
    const finishX = Math.round(px + (TICKS - run.tick) * dx);
    if (!run.gates && finishX < w) {
      for (let y = safe.top; y < h - safe.bottom; y += 4) {
        rect(c, ink, finishX, y, 8, 4);
        rect(c, '#fff8d9', finishX + ((y - safe.top) % 8 ? 4 : 0), y, 4, 4);
      }
    }
    fly(run, false);
    if (fx && run.tick - run.saved < 30) {
      const u = (run.tick - run.saved) / 30;
      c.globalAlpha = 1 - u;
      for (let i = 0; i < 14; i++) {
        const a = i * Math.PI / 7;
        const r = planeW * (.5 + u * 1.4);
        glint(c, px + r * Math.cos(a), at(run.y) + r * Math.sin(a), 2);
      }
      c.globalAlpha = 1;
    }
  }
  return { select, ready, play, background: t => background(t * .48) };
}
