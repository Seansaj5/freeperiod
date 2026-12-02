// Gavin EATS: every number in the game lives here, shared by the browser (solo) and the server (online).
export const NET = { MAX_PEOPLE: 8, TICK: 30 };

/** Round timing (seconds). Seek time grows a little with more food on the floor. */
export const ROUND = {
  INTRO: 4,            // "Round 2: Sam is Gavin" before the hide phase starts
  HIDE: 30,            // Gavin is shut in the office, blind
  SEEK: 180,           // base seek time
  SEEK_PER_FOOD: 12,   // + this for every food past 4
  SEEK_MAX: 240,
  END: 9,              // round end screen
  BOTS: 6,             // a room is filled with bots up to this many players
};
export const seekTime = (foods) => Math.min(ROUND.SEEK_MAX, ROUND.SEEK + Math.max(0, foods - 4) * ROUND.SEEK_PER_FOOD);

export const GAVIN = {
  R: 0.75, H: 3.0,      // 1.5x a normal player: a big round body and a cube head (hair on top is extra)
  SPEED: 6.0, JUMP: 4.2,
  BITE_RANGE: 2.4,      // from Gavin's centre to the edge of the food
  BITE_CONE: 1.25,      // radians either side of where he faces
  BITE_CD: 0.75,
  // biting something that is not a player: a bellyache (meter) and a short slowdown
  WRONG_ACHE: 25, WRONG_SLOW: 1.6, SLOW_MUL: 0.55,
  ACHE_DRAIN: 3.5,      // per second
  ACHE_EAT: -40,        // eating a real hider settles his stomach
  COMA: 4,              // ache reaches 100: a food coma (stunned) for this long, then the meter resets
  HAIR: 4,              // hair stages: 0 full mop ... 4 a buzz cut
};

export const SCISSORS = {
  AMMO: 3, MAX: 3, REGEN: 22,   // a new pair every 22 s, up to 3
  CD: 1.1,                      // between throws
  SPEED: 21, GRAV: 7, LIFE: 1.6,
  STUN: 2.6, IMMUNE: 6,         // a hit stuns Gavin for 2.6 s, then scissors bounce off for 6 s
  HIT_R: 0.35,                  // scissors radius against Gavin's body
  REVEAL: 2.2,                  // a thrower is marked for Gavin this long
};

export const FOOD = { SPEED: 5.4, JUMP: 4.7, TAUNT_CD: 8, DISGUISE_RANGE: 5 };

export const SCORE = { SURVIVE: 100, ALIVE_10S: 3, SNIP: 25, TAUNT: 5, EAT: 50, GAVIN_WIN: 100 };

/**
 * The foods. Each is a prop you can be (and decor all over the restaurant). r = collision radius, h = height (metres).
 * The restaurant is built for a 2.7 m Gavin, so the food is cartoon-big.
 */
export const FOODS = [
  { id: 'burger', name: 'Burger', r: 0.42, h: 0.58 },
  { id: 'fries', name: 'Fries', r: 0.3, h: 0.72 },
  { id: 'soda', name: 'Soda Cup', r: 0.27, h: 0.82 },
  { id: 'hotdog', name: 'Hot Dog', r: 0.42, h: 0.3 },
  { id: 'nuggets', name: 'Nuggets', r: 0.33, h: 0.42 },
  { id: 'pizza', name: 'Pizza Slice', r: 0.44, h: 0.16 },
  { id: 'taco', name: 'Taco', r: 0.38, h: 0.36 },
  { id: 'shake', name: 'Milkshake', r: 0.25, h: 0.9 },
  { id: 'ketchup', name: 'Ketchup', r: 0.2, h: 0.74 },
  { id: 'mustard', name: 'Mustard', r: 0.2, h: 0.74 },
  { id: 'donut', name: 'Donut', r: 0.38, h: 0.22 },
  { id: 'cone', name: 'Ice Cream', r: 0.22, h: 0.78 },
  { id: 'drumstick', name: 'Drumstick', r: 0.36, h: 0.3 },
  { id: 'rings', name: 'Onion Rings', r: 0.36, h: 0.3 },
];
export const FK = Object.fromEntries(FOODS.map((f, i) => [f.id, i]));

// player flags packed into one number in snapshots
export const PF = { GAVIN: 1, ALIVE: 2, STUN: 4, IMMUNE: 8, SLOW: 16, MOVE: 32, BOT: 64, SPEC: 128, REVEAL: 256, BITE: 512, AIR: 1024, OWN: 2048 };

export const PHASES = ['intro', 'hide', 'seek', 'end'];
