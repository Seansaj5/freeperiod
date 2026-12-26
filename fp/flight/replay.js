import { newEndless, soar, distance } from './endless.js';

// Keep the same course on both sides without changing the game's physics.
export function seededFlight(seed) {
  return newEndless(() => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  });
}

export function replayDistance({ seed, inputs }) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff ||
      typeof inputs !== 'string' || inputs.length > 216000 || /[^01]/.test(inputs)) return 0;
  const run = seededFlight(seed);
  for (const bit of inputs) {
    if (run.crashed) return 0;
    soar(run, bit === '1');
  }
  return run.crashed ? distance(run) : 0;
}
