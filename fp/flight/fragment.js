// Only pass single, bounded flight fragments between the launcher and player.
// A malformed challenge still opens the game's invalid-link screen. The game
// validates the date, replay and checksum before displaying a ghost.
export function flightFragment(hash) {
  if (hash === '#flight') return hash;
  if (!hash?.startsWith('#flight=') || /[&?]/.test(hash)) return '';
  return hash.length <= 330 && /^#flight=[A-Za-z0-9._-]*$/.test(hash) ? hash : '#flight=';
}
