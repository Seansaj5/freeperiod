import { webdude } from './webdude.js';
import { drevil } from './drevil.js';
import { mantis } from './mantis.js';

export const CHARS = { webdude, drevil, mantis };
export const CHAR_IDS = Object.keys(CHARS);

// Pace: every normal attack recovers faster than its keyframes were drawn for. Windup and active frames stay as
// authored (so moves still read); everything after the last hit frame is squeezed.
const QUICK = 0.68, LAND = 0.7;
const NORMALS = ['jab1', 'jab2', 'jab3', 'ftilt', 'utilt', 'dtilt', 'dashattack', 'fsmash', 'usmash', 'dsmash', 'nair', 'fair', 'bair', 'uair', 'dair'];
for (const ch of Object.values(CHARS)) for (const id of NORMALS) {
  const m = ch.moves[id];
  if (!m || !m.hit) continue;
  const last = Math.max(...m.hit.map((h) => h.f[1]));
  const q = (t) => (t <= last ? t : Math.round(last + (t - last) * QUICK));
  m.frames = q(m.frames);
  for (const k of ['iasa', 'ac1']) if (m[k]) m[k] = q(m[k]);
  if (m.land) m.land = Math.max(3, Math.round(m.land * LAND));
  if (m.chain) m.chain = { ...m.chain, to: m.frames - 1 };
  if (Array.isArray(m.anim)) { let prev = -1; m.anim = m.anim.map(([t, ...rest]) => { const u = Math.max(prev + 1, q(t)); prev = u; return [u, ...rest]; }); }
}
