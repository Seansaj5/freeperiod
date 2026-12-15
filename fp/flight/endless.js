import { HEIGHT, LOOKAHEAD } from './engine.js';

export const SHIELD_CHAIN = 6;
export const distance = run => Math.floor(run.tick / 2);

// A star trail threads each opening. Keep a short rolling slice of the world,
// including enough history to draw a pickup burst after a star passes the plane.
function extend(run) {
  const previous = run.gates.at(-1);
  const n = previous ? previous.number + 1 : 1;
  const difficulty = Math.min(1, (n - 1) / 24);
  const span = previous ? Math.round(124 - difficulty * 48) : 195;
  const tick = (previous?.tick || 0) + span;
  const radius = Math.round(340 - 170 * Math.sqrt(difficulty));
  const start = previous?.y ?? 500;
  // After the opening slalom, mix in pairs on the same side so the pilot
  // has to read the trail instead of repeating a fixed up/down rhythm.
  const reverse = n <= 5 || n % 2 === 1 || run.random() > .44;
  const side = (start > 500 ? -1 : 1) * (reverse ? 1 : -1);
  const swing = (500 - radius) * (.38 + .59 * run.random());
  const y = n === 1 ? 500 : Math.round(500 + side * swing);
  run.gates.push({ tick, y, radius, number: n });

  const count = n === 1 ? 5 : 3;
  for (let i = 1; i <= count; i++) {
    const f = i / count;
    run.stars.push({
      tick: tick - Math.round((1 - f) * span),
      y: Math.round(start + (y - start) * f * f * (3 - 2 * f)),
    });
  }
}

export function newEndless(random = Math.random) {
  const run = {
    random, tick: 0, y: HEIGHT / 2, v: 0, score: 0, combo: 0, longest: 0, passed: 0,
    charge: 0, shield: false, crashed: false, stars: [], gates: [], trail: new Uint16Array(64),
  };
  extend(run);
  return run;
}

export function soar(run, held) {
  if (run.crashed) return;
  run.tick++;
  // Start with a level glide. As soon as the pilot takes over, the same
  // drag applies on both strokes so short presses make small corrections.
  if (held || run.tick > 74 || run.y !== 500 || run.v !== 0) {
    run.v = (run.v * 9 + (held ? -154 : 154)) / 10;
    run.y = Math.min(HEIGHT, Math.max(0, run.y + run.v / 10));
    if (!run.y || run.y === HEIGHT) run.v = 0;
  }
  run.trail[run.tick % run.trail.length] = Math.round(run.y);
  if (run.gates.at(-1).tick < run.tick + LOOKAHEAD + 40) extend(run);
  if (run.gates[0].tick < run.tick - 72) run.gates.shift();
  if (run.stars[0].tick < run.tick - 72) run.stars.shift();

  for (const s of run.stars) {
    const dt = run.tick - s.tick;
    if (dt < -10) break;
    if (s.hit || s.missed) continue;
    if (dt > 10) {
      s.missed = true;
      run.combo = run.charge = 0;
    } else if ((dt / 10) ** 2 + ((run.y - s.y) / 94) ** 2 <= 1) {
      s.hit = run.tick;
      run.pickup = run.tick;
      run.score++;
      run.longest = Math.max(run.longest, ++run.combo);
      if (!run.shield && ++run.charge === SHIELD_CHAIN) {
        run.shield = true;
        run.charged = run.tick;
      }
    }
  }

  for (const g of run.gates) {
    const dt = run.tick - g.tick;
    if (dt < -8) break;
    if (dt > 8) continue;
    // The fold at the center of the plane counts. Allow the tips to graze.
    if (!g.broken && Math.abs(run.y - g.y) > g.radius - 12) {
      if (!run.shield) {
        run.crashed = true;
        return;
      }
      g.broken = run.tick;
      run.saved = run.tick;
      run.shield = false;
      run.combo = run.charge = 0;
    }
    if (dt === 8) run.passed++;
  }
}
