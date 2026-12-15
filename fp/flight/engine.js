import { STAR_COUNT, flightDay, validDay } from './status.js';

// Replay format 1. Keep simulation math independent of screen size, frame rate and artwork.
export const HZ = 60;
export const COURSE_METRES = 900;
export const TICKS = COURSE_METRES * 2; // Half a metre per input in the original replay format.
export const LOOKAHEAD = 160;
export const HEIGHT = 1000;
const WINDOW = 9;
const REACH = 95;

// Short arcs between alternating high and low waypoints. A middle opening on every route
// lets the pilot find the controls. Later turns are tighter, with a few long sweeping glides.
export function course(day) {
  let seed = Number(day.replaceAll('-', ''));
  function roll(n) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return Math.floor(seed * n / 4294967296);
  }
  const stars = [];
  let y = 500, up = true;
  function add(y) {
    stars.push({ tick: 78 + Math.floor(stars.length * 1680 / (STAR_COUNT - 1)), y });
  }
  add(y);
  while (stars.length < STAR_COUNT) {
    const n = stars.length < 10 ? 4 : 2 + roll(3);
    const target = up ? 130 + roll(190) : 680 + roll(190);
    for (let i = 1; i <= n && stars.length < STAR_COUNT; i++) {
      const t = i / n;
      add(Math.round(y + (target - y) * t * t * (3 - 2 * t)));
    }
    up = !up;
    y = target;
  }
  return stars;
}

export function newFlight(stars) {
  return {
    stars, tick: 0, y: HEIGHT / 2, v: 0, score: 0, next: 0, combo: 0, longest: 0,
    trail: new Uint16Array(TICKS + 1), hits: new Uint16Array(STAR_COUNT),
    input: new Uint8Array(TICKS),
  };
}

// One integer tick per recorded button state. The first second starts level until the
// pilot takes control. At each edge the plane glides until the pilot steers away.
export function advance(run, held) {
  if (run.tick >= TICKS) return;
  run.input[run.tick] = held ? 1 : 0;
  run.tick++;
  if (held || run.tick > HZ || run.y !== HEIGHT / 2 || run.v !== 0) {
    run.v = Math.trunc((run.v * 11 + (held ? -180 : 180)) / 12);
    run.y = Math.min(HEIGHT, Math.max(0, run.y + run.v / 10));
    if (run.y === 0 || run.y === HEIGHT) run.v = 0;
  }
  run.trail[run.tick] = Math.round(run.y);
  const star = run.stars[run.next];
  if (!star) return;
  const dt = run.tick - star.tick;
  if (dt > WINDOW) {
    run.next++;
    run.combo = 0;
  } else if (dt >= -WINDOW && (dt / WINDOW) ** 2 + ((run.y - star.y) / REACH) ** 2 <= 1) {
    run.hits[run.next++] = run.tick;
    run.score++;
    run.longest = Math.max(run.longest, ++run.combo);
  }
}

// Input-only replay. Pack short runs of equal bits as one byte each (high bit = held).
// A dense alternating trace falls back to a fixed 225-byte bitset. The checksum detects
// broken/truncated links, not cheating. There is no submitted score or account data.
function pack(input) {
  const runs = [0];
  for (let i = 0; i < TICKS; ) {
    let end = i + 1;
    while (end < TICKS && end - i < 127 && input[end] === input[i]) end++;
    runs.push(input[i] * 128 + end - i);
    i = end;
  }
  if (runs.length < 1 + TICKS / 8) return runs;
  const bits = new Array(TICKS / 8 + 1).fill(0);
  bits[0] = 1;
  for (let i = 0; i < TICKS; i++) bits[1 + (i >> 3)] |= input[i] << (i & 7);
  return bits;
}

function checksum(day, bytes) {
  let hash = Number(day.replaceAll('-', ''));
  for (const b of bytes) hash = Math.imul(hash ^ b, 16777619);
  return [(hash >>> 8) & 255, hash & 255];
}

export function challengeHash(day, run) {
  if (!validDay(day) || run.tick !== TICKS) throw new Error('Incomplete flight');
  const bytes = pack(run.input);
  const raw = String.fromCharCode(...bytes, ...checksum(day, bytes));
  const code = btoa(raw).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
  return '#flight=1.' + day.replaceAll('-', '') + '.' + code;
}

export function readChallenge(hash, today = flightDay()) {
  if (typeof hash !== 'string' || hash.length > 330) return null;
  const m = /^#flight=1\.(20\d\d)(\d\d)(\d\d)\.([A-Za-z0-9_-]{24,304})$/.exec(hash);
  if (!m) return null;
  const day = m.slice(1, 4).join('-');
  if (!validDay(day) || day > today) return null;
  let bytes;
  try { bytes = Array.from(atob(m[4].replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0)); }
  catch { return null; }
  const check = bytes.splice(-2);
  if (checksum(day, bytes).some((b, i) => b !== check[i])) return null;
  const replay = newFlight(course(day));
  if (bytes[0] === 0) {
    for (const b of bytes.slice(1)) {
      const n = b & 127;
      if (!n || n + replay.tick > TICKS) return null;
      for (let i = 0; i < n; i++) advance(replay, b >= 128);
    }
  } else if (bytes[0] === 1 && bytes.length === 1 + TICKS / 8) {
    for (let i = 0; i < TICKS; i++) advance(replay, bytes[1 + (i >> 3)] & (1 << (i & 7)));
  } else return null;
  if (replay.tick !== TICKS || challengeHash(day, replay) !== hash) return null;
  return { day, replay };
}

// Local storage can be stale, unavailable or damaged. Only expose a personal race when
// the actual inputs still simulate to the saved best on that exact route.
export function bestChallenge(row, today = flightDay()) {
  if (!row?.ghost) return null;
  const challenge = readChallenge(row.ghost, today);
  return challenge && challenge.day === row.day && challenge.replay.score === row.best ? challenge : null;
}
