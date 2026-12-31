// What's new: recent updates across Free Period and the games, newest first. To add one, put a line at the TOP:
//   id     short unique name, never reused (it is how "seen" is remembered)
//   date   YYYY-MM-DD (the day it went up)
//   game   'free-period' or a games.js id (its accent and poster dress the line)
//   title  a few words; text: one short sentence; href: optional link (a page or play.html?g=<id>)
// The home sheet shows only the latest date, on demand. Add an action key for a launcher shortcut.
import * as store from './store.js';

export const WHATS_NEW = Object.freeze([
  { id: 'cc-new-cars', date: '2026-12-31', game: 'close-call', title: 'Close Call: three new cars',
    text: 'The GT2 RS is the fastest car, the GT3 RS grips best, and nitro makes the steel Tempo 88 fly over traffic.',
    href: 'play.html?g=close-call' },
  { id: 'cc-interiors', date: '2026-12-29', game: 'close-call', title: 'Close Call: new interiors',
    text: 'Nine cars have rebuilt cabins with moving needles, live screens and their own special feature. Press C.',
    href: 'play.html?g=close-call' },
  { id: 'cc-fort-lauderdale', date: '2026-12-29', game: 'close-call', title: 'Close Call: drive to Fort Lauderdale',
    text: 'Take I-95 or A1A north from Miami to a whole second city, with its own beach, Las Olas, Riverwalk and port.',
    href: 'play.html?g=close-call' },
  { id: 'cc-streets-alive', date: '2026-12-29', game: 'close-call', title: 'Close Call: the streets come alive',
    text: 'People jog, skate and dance along the streets, fairy lights are back, and top graphics run far smoother.',
    href: 'play.html?g=close-call' },
  { id: 'cc-horizon', date: '2026-12-29', game: 'close-call', title: 'Close Call: a city to the horizon',
    text: 'Miami fills in: 13,000 new buildings between the roads, and you can now see the whole city for miles, day and night.',
    href: 'play.html?g=close-call' },
  { id: 'cc-all-cars', date: '2026-12-29', game: 'close-call', title: 'Close Call: ten cars, rebuilt',
    text: 'Every other car is remade inside and out, each with its own cabin. Lift off the gas to hear the new pops and flames.',
    href: 'play.html?g=close-call' },
  { id: 'cc-r8', date: '2026-12-28', game: 'close-call', title: 'Close Call: the R8, rebuilt',
    text: 'New from nose to tail: a V10 under glass, honeycomb with real depth, and a stitched leather cabin with live dials.',
    href: 'play.html?g=close-call' },
  { id: 'cc-city-remade', date: '2026-12-28', game: 'close-call', title: 'Close Call: Miami, rebuilt',
    text: 'Every street is remade in Blender, with new skies, water and people. Ray tracing is on in the top graphics setting.',
    href: 'play.html?g=close-call' },
  { id: 'cc-solstice-r', date: '2026-12-28', game: 'close-call', title: 'Close Call: a new Solstice R',
    text: 'The Solstice R is rebuilt from scratch, inside and out, with an open engine bay, live dials and a sunset touchscreen.',
    href: 'play.html?g=close-call' },
  { id: 'cc-open-city', date: '2026-12-27', game: 'close-call', title: 'Close Call: the whole city',
    text: 'Drive 71 km of Miami, from Ocean Drive to the Everglades and the Keys. Take any exit: get close and it pulls you in.',
    href: 'play.html?g=close-call' },
  { id: 'cc-vorsa', date: '2026-12-27', game: 'close-call', title: 'Close Call: four new cars',
    text: 'Drive the Vorsa RS3, RS5, RS7 and the R8, the new best car in the game. Each has its own detailed interior.',
    href: 'play.html?g=close-call' },
  { id: 'os6-return', date: '2026-12-17', game: 'omar-study-6', title: 'Omar Study 6 is back',
    text: 'Port Omar returns with new people, cars and city graphics. Play solo or online with a crew.',
    href: 'play.html?g=omar-study-6' },
  { id: 'dust-run-posse', date: '2026-12-17', game: 'dust-run', title: 'Dust Run',
    text: 'Meet at the Race Desk for a 60 km race with friends or bots. Find hidden trails and hit red targets to close them.',
    href: 'play.html?g=dust-run' },
  { id: 'dust-run-outlaws', date: '2026-12-16', game: 'dust-run', title: 'Dust Run',
    text: 'Steer through bends, take shortcuts and dismount to fight outlaws for extra boost time.',
    href: 'play.html?g=dust-run' },
  { id: 'dust-run-launch', date: '2026-12-15', game: 'dust-run', title: 'Dust Run',
    text: 'Saddle up for a race in San Diego. Jump obstacles and save a sprint for the climb to the finish.',
    href: 'play.html?g=dust-run' },
  { id: 'fp-paper-flight', date: '2026-12-15', game: 'paper-flight', action: 'flight', title: 'Paper Flight',
    text: 'Fly as far as you can in Endless, or race a friend’s ghost on the daily course. Catch stars to unlock new planes.',
    href: 'play.html?g=paper-flight' },
  { id: 'fp-play-together', date: '2026-12-15', game: 'free-period', action: 'rooms', title: 'Play together',
    text: 'Host or join with a code. Copy a room or ghost link, or choose a friend and review it before sending in Messages.' },
  { id: 'fp-start-game', date: '2026-12-15', game: 'free-period', action: 'themes', title: 'Make Games your own',
    text: 'Choose your starting game in Themes, or open straight to a background like Sunset skyline.' },
  { id: 'bp-combat', date: '2026-12-15', game: 'brawl-period', title: 'Brawl Period: new combat',
    text: 'Faster fights, long dashes, easy combos and stages that grow with more players. Plus Jade Mantis.', href: 'play.html?g=brawl-period' },
  { id: 'bp-launch', date: '2026-12-14', game: 'brawl-period', title: 'Brawl Period is out', text: 'A pixel platform fighter: Web Dude vs Dr. Evil. Fight bots, friends on one keyboard, or online with a room code.', href: 'play.html?g=brawl-period' },
  { id: 'cc-sky-plaza', date: '2026-12-14', game: 'close-call', title: 'Close Call takes to the sky', text: 'Hit the ramps in Sky Plaza with eight cars to choose from.', href: 'play.html?g=close-call' },
  { id: 'fp-redesign', date: '2026-12-14', game: 'free-period', title: 'A new look for Free Period', text: 'Jump straight into Close Call or Nova Party from the redesigned home page.' },
  { id: 'cc-neon-keys', date: '2026-11-23', game: 'close-call', title: 'Close Call: Neon Keys', text: "A new road: a neon beach city at dusk with palms, flamingos and causeways. Plus a clean view from every driver's seat.", href: 'play.html?g=close-call' },
  { id: 'nova-rematch', date: '2026-11-20', game: 'nova-party', title: 'Nova Party: play again', text: 'Rooms get Play again and win crowns. A life bar earns hearts (max 5), plus shouts, awards and a reverse twist.', href: 'play.html?g=nova-party' },
  { id: 'nova-launch', date: '2026-11-16', game: 'nova-party', title: 'Nova Party is out', text: 'A pixel party game: name an answer and pass the nova before it blows. Rare answers score big.', href: 'play.html?g=nova-party' },
  { id: 'cc-cockpit', date: '2026-11-12', game: 'close-call', title: "Close Call: the driver's seat", text: 'Shift by hand, tune seven parts and hear the turbo spool from the cockpit.', href: 'play.html?g=close-call' },
  { id: 'fp-trophies', date: '2026-11-10', game: 'free-period', title: 'Trophies, profiles and themes', text: 'Earn trophies, show off a player card, and pick your accent color from the account menu.', href: 'trophies.html' },
  { id: 'fp-leaderboards', date: '2026-11-10', game: 'free-period', title: 'Leaderboards', text: 'See the best Close Call combos and longest Free Period streaks.', href: 'leaderboards.html' },
  { id: 'fp-friends-now', date: '2026-11-10', game: 'free-period', title: 'Friends playing now', text: 'See which friends are in a game and jump straight into their room.' },
  { id: 'chat-symbiote', date: '2026-11-10', game: 'free-period', title: 'Symbiote flair', text: 'Living black goo for your chat name, avatar frame and profile.', href: 'chat.html' },
  { id: 'fp-streaks', date: '2026-11-10', game: 'free-period', title: 'Daily streaks', text: 'Open Free Period every day to grow your streak: badges at 3, 7, 14 and 30 days, plus flair you earn.' },
  { id: 'chat-commands', date: '2026-11-10', game: 'free-period', title: 'Slash commands', text: 'Type / in chat for commands, @ to ping someone.', href: 'chat.html' },
  { id: 'cc-two-lives', date: '2026-11-10', game: 'close-call', title: 'Close Call: two lives', text: 'Crash twice and your car blows up. 1.5x cash for the brave.', href: 'play.html?g=close-call' },
  { id: 'chat-live', date: '2026-11-10', game: 'free-period', title: 'Messages', text: 'Catch up with friends in channels and DMs, share GIFs and customize your profile.', href: 'chat.html' },
  { id: 'fp-accounts', date: '2026-11-09', game: 'free-period', title: 'Accounts and cloud saves', text: 'Sign in to keep your favorites, play time and saves across devices.' },
]);

export const latestUpdates = WHATS_NEW.filter(item => item.date === WHATS_NEW[0].date);

const KEY = 'fp.whatsnew.seen';
const DAY = 864e5;
export const FIRST_VISIT_DAYS = 3;
export const FIRST_VISIT_MAX = 5;

/** The day a line went up, as a time (noon UTC, so it is the same date everywhere in the US). NaN when unreadable. */
export const dayTime = (date) => (/^\d{4}-\d{2}-\d{2}$/.test(date || '') ? Date.parse(date + 'T12:00:00Z') : NaN);

/**
 * Ids of the lines that count as new (the list is newest first). seen: the stored list of ids (null = never visited:
 * the newest FIRST_VISIT_MAX lines of the last FIRST_VISIT_DAYS days). Pure: tested.
 */
export function newIds(list, seen, now = Date.now()) {
  const out = new Set();
  const known = Array.isArray(seen) ? new Set(seen.filter((x) => typeof x === 'string')) : null;
  for (const item of Array.isArray(list) ? list : []) {
    if (!item || typeof item.id !== 'string') continue;
    if (known) { if (!known.has(item.id)) out.add(item.id); }
    else if (out.size < FIRST_VISIT_MAX && now - dayTime(item.date) <= FIRST_VISIT_DAYS * DAY) out.add(item.id);
  }
  return out;
}
/** What to store after a visit: every id in the list (old ids that left the list are dropped). Pure: tested. */
export const seenAfter = (list) => (Array.isArray(list) ? list.map((x) => x && x.id).filter((x) => typeof x === 'string') : []);

export function readSeen() { const v = store.json(KEY, null); return Array.isArray(v) ? v : null; }
export function markSeen(list = WHATS_NEW) { store.setJson(KEY, seenAfter(list)); }

/** "Today", "Yesterday", "Nov 8". */
export function dayLabel(date, now = Date.now()) {
  const t = dayTime(date);
  if (!Number.isFinite(t)) return '';
  const fmt = (ms) => new Date(ms).toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
  if (fmt(now) === date) return 'Today';
  if (fmt(now - DAY) === date) return 'Yesterday';
  return new Date(t).toLocaleDateString([], { month: 'short', day: 'numeric', timeZone: 'UTC' });
}
