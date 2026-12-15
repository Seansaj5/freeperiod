// An original pixel panorama. Bake the expensive details into small, repeating strips
// on resize. Each frame then only moves the strips and lights a few individual pixels.
export function surface(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w);
  canvas.height = Math.round(h);
  const c = canvas.getContext('2d');
  c.imageSmoothingEnabled = false;
  return c;
}

export function rect(c, color, x, y, w = 1, h = 1) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function glow(c, color, x, y, radius) {
  const g = c.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + '00');
  rect(c, g, x - radius, y - radius, radius * 2, radius * 2);
}

function ramp(c, top, bottom, stops) {
  const g = c.createLinearGradient(0, top, 0, bottom);
  for (const [pos, color] of stops) g.addColorStop(pos, color);
  return g;
}

function sky(c, w, h, rand) {
  const x = Math.round(w * .745), y = Math.round(h * .59);
  const r = Math.round(Math.min(w * .18, h * .126));
  rect(c, ramp(c, 0, h, [
    [0, '#251653'], [.2, '#6847a1'], [.36, '#bc67b4'], [.50, '#ff8891'],
    [.64, '#ffbc82'], [.75, '#ffe298'], [1, '#db7192'],
  ]), 0, 0, w, h);
  glow(c, '#ffad5c91', x, y, r * 3.4);
  glow(c, '#fff894ad', x, y, r * 1.6);
  for (let i = 0; i < 64; i++) {
    const yy = h * (.31 + rand() * .39);
    rect(c, rand() < .5 ? '#fff9d521' : '#ffdb9b26', rand() * w, yy, rand() * w * .14 + 3);
  }
  const sun = ramp(c, y - r, y + r, [[0, '#fffdf0'], [.62, '#fff6ac'], [1, '#ffca71']]);
  for (let dy = -r; dy <= r; dy++) {
    const half = Math.round(Math.sqrt(r * r - dy * dy));
    if (dy < r * .42 || dy % 5 !== 0) rect(c, sun, x - half, y + dy, half * 2 + 1);
  }
  for (const f of [-.1, .2, .44]) {
    rect(c, '#fffad584', x - r * (1.6 + f), y + r * f, r * (2.9 + f));
  }
}

function nightSky(w, h) {
  const c = surface(w, h);
  rect(c, ramp(c, 0, h, [
    [0, '#10123b'], [.28, '#30357b'], [.58, '#706bcb'], [.73, '#fea2ab'], [1, '#653278'],
  ]), 0, 0, w, h);
  const x = Math.round(w * .76), y = Math.round(h * .33);
  const r = Math.round(Math.min(w * .13, h * .081));
  glow(c, '#a4bdffaf', x, y, r * 2.8);
  for (let dy = -r; dy <= r; dy++) {
    const half = Math.round(Math.sqrt(r * r - dy * dy));
    rect(c, '#fffbd8', x - half, y + dy, half * 2 + 1);
  }
  for (const [dx, dy, size] of [[-.46, -.24, .18], [-.25, .16, .1], [.3, .43, .21]]) {
    rect(c, '#efdafa', x + r * dx, y + r * dy, r * size * 1.3, r * size);
  }
  return c.canvas;
}

// Each cloud is a stack of scalloped silhouettes. Vary the width and the highlight
// between contours so that the lobes have sunlit ridges and cool pockets of shadow.
function cloud(c, rand, x, base, size, colors) {
  // Wrap every scanline, including highlights, in painter's order. Clipping a
  // cloud at the texture edge leaves a moving vertical cut across the sky.
  const period = c.canvas.width;
  function span(color, left, y, width) {
    rect(c, color, left, y, width);
    if (left < 0) rect(c, color, left + period, y, width);
    if (left + width > period) rect(c, color, left - period, y, width);
  }
  const lobes = [[0, 0, 1], [-1.01, .23, .64], [1.04, .16, .67], [1.72, .24, .34], [-1.75, .23, .38]];
  for (let i = 0; i < 12; i++) {
    const f = rand() * 3.6 - 1.8;
    lobes.push([f, .6 * Math.abs(f) - .54 + rand() * .24, .14 + rand() * .34]);
  }
  for (let k = 0; k < colors.length; k++) {
    const offset = Math.round(k * (.055 * size + .55));
    for (const [dx, dy, radius] of lobes) {
      const r = Math.max(1, Math.round(size * radius));
      const mid = Math.round(x + dx * size * 1.25 - offset * .65);
      const cy = Math.round(base + dy * size * .8 + offset - size * .24);
      for (let i = -r; i <= r; i++) {
        const side = Math.round(1.45 * Math.sqrt(r * r - i * i));
        if (cy + i <= base + k) span(colors[k], mid - side, cy + i, side * 2 + 1);
      }
    }
    span(colors[k], x - 3.8 * size, base + k, size * 7.7);
  }
  for (let i = 0; i < 13; i++) {
    span(colors[Math.floor(rand() * colors.length)], x + size * (rand() - .5) * 6,
      base + 1 + rand() * 4, size * (.23 + rand() * 1.2));
  }
}

function mountains(c, w, h, rand) {
  for (let layer = 0; layer < 3; layer++) {
    let noise = 0;
    for (let x = 0; x < w; x++) {
      noise = noise * .96 + rand() * 1.3 - .65;
      const t = 2 * Math.PI * x / w;
      const ridge = Math.sin(4 * t + layer * 3) + Math.sin(7 * t + layer) * .52 + Math.cos(13 * t) * .2;
      const y = h * (.71 + layer * .03 + ridge * .018) + noise;
      rect(c, ['#eb8b8b', '#ce7297', '#ab6195'][layer], x, y, 1, h);
    }
  }
}

function city(c, w, h, rand, front) {
  const main = front ? '#402862' : '#824685', side = front ? '#643670' : '#a45789';
  const top = front ? '#ac5382' : '#d97687';
  for (let x = 0; x < w;) {
    const width = Math.floor(7 + rand() * (front ? 24 : 13));
    const y = Math.round(h * ((front ? .92 : .82) - rand() * .139));
    const edge = Math.ceil(width * .25);
    if (rand() < .6) {
      rect(c, main, x + 2, y - 4, width - 5, 4);
      rect(c, side, x + width - 6, y - 4, 3, 4);
      if (rand() < .55) {
        const mast = Math.round(5 + rand() * 14);
        rect(c, main, x + 4, y - mast, 1, mast);
        rect(c, '#ffdfa1', x + 4, y - mast);
      }
    }
    rect(c, main, x, y, width, h);
    rect(c, side, x + width - edge, y, edge, h);
    rect(c, top, x, y, width);
    const strip = rand() < .26;
    for (let row = y + 3; row < h; row += front ? 5 : 4) {
      for (let dx = 2; dx <= width - 2; dx += 4) {
        const lit = rand() < .34;
        if (strip && !lit) break;
        rect(c, lit ? (rand() < .35 ? '#ffdda0' : '#ff9987') : side,
          x + dx, row, strip ? width - 3 : 2, front ? 2 : 1);
        if (strip) break;
      }
    }
    x += width + Math.floor(rand() * 3);
  }
}

function foreground(c, w, h, rand) {
  const ink = '#21183e', rail = Math.round(.914 * h);
  // Elevated railway, suspension braces and lit platform edges.
  rect(c, ink, 0, rail, w, h);
  rect(c, '#ff9182', 0, rail, w);
  rect(c, '#563068', 0, rail + 3, w, 3);
  for (let x = 0; x < w; x += 30) {
    rect(c, '#372052', x + 1, rail + 8, 26, h);
    rect(c, '#ff9c86', x + 2, rail + 8, 4);
    for (let i = 0; i < 12; i++) {
      rect(c, ink, x + i, rail + 6 + i, 3, 2);
      rect(c, ink, x + 26 - i, rail + 6 + i, 3, 2);
    }
  }
  // Narrow utility poles and two sagging wires at different heights.
  const spacing = Math.round(w / Math.max(2, Math.round(w / 114)));
  const anchor = rail - Math.min(32, h * .105);
  for (let group = 0; group < Math.round(w / spacing); group++) {
    const x = group * spacing + 8;
    rect(c, ink, x, anchor - 5, 2, rail - anchor + 5);
    rect(c, '#bc5c83', x + 2, anchor - 5, 1, rail - anchor + 4);
    rect(c, ink, x - 4, anchor, 11);
    rect(c, ink, x - 3, anchor - 2, 1, 2);
    rect(c, ink, x + 5, anchor - 2, 1, 2);
    rect(c, ink, x - 1, anchor + 6, 4, 8);
    for (let i = 0; i < spacing; i++) {
      const t = i / spacing, xx = (x + i) % w;
      rect(c, '#361e51', xx, anchor + t * (1 - t) * 31);
      rect(c, '#361e51', xx, anchor + 3 + t * (1 - t) * 41);
    }
    for (let i = 0; i < 11; i++) {
      const dx = Math.floor(rand() * 25 - 12);
      const size = Math.floor(rand() * 6 + 1);
      rect(c, ink, x + dx, rail - size, size, size);
    }
  }
}

function train(c) {
  for (let car = 0; car < 4; car++) {
    const x = 48 * car;
    rect(c, '#281943', x, 3, 47, 9);
    rect(c, '#ffd898', x + 1, 1, 45);
    rect(c, '#532c65', x + 2, 2, 45, 6);
    rect(c, '#ff737c', x + 1, 8, 46);
    rect(c, '#713968', x + 8, 0, 27);
    for (let i = 0; i < 7; i++) {
      rect(c, '#ffc883', x + 3 + i * 6, 4, 4, 3);
      rect(c, '#fffaaf', x + 3 + i * 6, 4, 4);
    }
    rect(c, '#30204c', x + 8, 3, 4, 8);
    rect(c, '#30204c', x + 35, 3, 4, 8);
  }
  rect(c, '#fff6cc', 0, 6, 3, 2);
}

export function scenery(w, h) {
  let seed = 147;
  const rand = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
  const skyLayer = surface(w, h);
  sky(skyLayer, w, h, rand);
  const sparkles = Array.from({ length: Math.floor(w * h / 1250) },
    () => [rand() * w, rand() * h * .4, rand() * 6.28]);
  const clouds = surface(w, h);
  const blush = ['#ffe29a', '#ffaf85', '#f08094', '#d6669b'];
  const dusk = ['#ffb28a', '#f3879c', '#b25ca3', '#86499a'];
  cloud(clouds, rand, w * .09, h * .64, Math.min(h * .131, w * .13), blush);
  cloud(clouds, rand, w * .29, h * .663, Math.min(h * .061, w * .074), blush);
  cloud(clouds, rand, w * .94, h * .626, Math.min(h * .071, w * .08), blush);
  cloud(clouds, rand, w * .985, h * .41, Math.min(h * .083, w * .095), dusk);
  cloud(clouds, rand, w * .085, h * .355, h * .029, dusk);
  const hills = surface(w, h), far = surface(w, h), near = surface(w, h);
  mountains(hills, w, h, rand);
  city(far, w, h, rand, false);
  city(near, w, h, rand, true);
  const bridge = surface(w, h), cars = surface(192, 12);
  foreground(bridge, w, h, rand);
  train(cars);

  let moon;
  return function draw(c, time, distance = 0) {
    function scroll(layer, velocity) {
      const x = -Math.floor(time * velocity) % w;
      c.drawImage(layer.canvas, x, 0);
      if (x) c.drawImage(layer.canvas, x + w, 0);
    }
    c.drawImage(skyLayer.canvas, 0, 0);
    // Dusk, moonrise, then dawn. Only allocate this layer for longer flights.
    const night = Math.max(0, Math.min(1, (480 - Math.abs(distance % 1440 - 720)) / 310));
    if (night) {
      moon ||= nightSky(w, h);
      c.globalAlpha = night;
      c.drawImage(moon, 0, 0);
      c.globalAlpha = 1;
    }
    for (const [x, y, phase] of sparkles) {
      const power = Math.sin(time * 2 + phase);
      c.globalAlpha = .63 + .33 * power;
      rect(c, '#fff9d9', x, y);
      if (power > .93 && phase < 4) {
        c.globalAlpha = (power - .93) * 9;
        rect(c, '#fff9d9', x - 1, y, 3);
        rect(c, '#fff9d9', x, y - 2, 1, 5);
      }
    }
    c.globalAlpha = 1;
    scroll(clouds, 1.9);
    scroll(hills, 3);
    scroll(far, 6);
    scroll(near, 14);
    if (night) {
      c.globalAlpha = night * .2;
      rect(c, '#171358', 0, 0, w, h);
      c.globalAlpha = 1;
    }
    const tx = w - Math.floor((time * 49 + w * .31) % (w + 270));
    c.drawImage(cars.canvas, tx, Math.round(.914 * h) - 12);
    glow(c, '#ffcc6dc0', tx, .914 * h - 5, 8);
    scroll(bridge, 29);
  };
}
