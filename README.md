# Free Period

Games made by us, for us. Live at https://freeperiod.seansaj.net/

## Run and test the launcher

Serve the repository root over HTTP. For example, run `python3 -m http.server 8000 --bind 127.0.0.1`
and open [Games](http://127.0.0.1:8000/). There is no build step. Run `node --test tests/*.test.mjs`
with Node 24 to check the hub and game integrations. For a browser smoke test, open
[What’s new](http://127.0.0.1:8000/#whats-new) or choose it in the Games footer. Try these features as a guest or sign in to test Messages.

- [**Dust Run**](http://127.0.0.1:8000/play.html?g=dust-run) is a 3D horse race in `games/dust-run/`.
  Walk to the gold circle at the Race Desk with WASD or press Enter. Pick Copper for balance,
  Ghost for speed or Domino for stamina. Choose **Race bots** to race seven rivals offline,
  or **Multiplayer** to host or join a room for up to four riders. Guests can play. Rooms use
  the existing Free Period Supabase Realtime service and a four-letter code. Race state is
  temporary and needs no database tables.
  The 60 km route from San Diego Beach to the hilltop chapel has eight branches. Look for
  turquoise feathers to find hidden trails. All routes rejoin before the finish.
  Steer with A/D or the arrow keys. Hold W or Shift to sprint, press S to ease off,
  Space to jump and F to boost. Use E to dismount or ride again. Press C to choose gear
  and J or click to use it. Hit red targets to drop rocks or close a shortcut for the race.
  Gear works on horseback and on foot. Racers take no damage from one another.
  Fight outlaws on foot with J for strikes, U to kick, K to dodge and L to guard.
  Defeat outlaws for extra boost time. On touchscreens, use the on-screen controls.
  Win to earn the Blue Ribbon trophy. Records stay in this browser for each account or guest.
- [**Paper Flight**](http://127.0.0.1:8000/play.html?g=paper-flight) opens in the game player.
  In **Endless**, steer through gates and see how far you can fly. Hold Space or press the screen
  to climb, release to dive and press P to pause. Catch six stars in a row to earn a shield.
  Finish a flight to unlock Rose, then catch 20 or 30 stars in one run to unlock Lemon or Aurora
  and their matching trophies.
- Choose **Daily course** or open [`#flight`](http://127.0.0.1:8000/#flight) for the same 40 stars
  everyone gets until midnight in New York. Choose **Copy ghost link** after finishing, then open
  the link in another tab to race your run. The link contains the course date and recorded controls.
  Choose **Race best** in the flight log to race a saved ghost from your seven most recent courses.
  Bests, streaks, colors, saved ghosts and trophy progress stay in this browser, with separate
  records for guests and each account.
- **Play together** works with Close Call, Nova Party, Brawl Period, Dust Run and Omar Study 6. Choose **Host a room**, follow the
  game’s steps, then choose **Invite** in the player. Test the invitation in a second browser window.
  The recipient confirms before entering the game. An invitation includes a room code anyone with the
  link can use while the room is open. The launcher clears the fragment and passes confirmed codes
  through short-lived tab storage. A standalone room or ghost link sent in Messages becomes a playable
  pass. Online rooms and Messages use the configured game and chat services.
- **Message a friend** appears when signed in, on a room invite or a completed or saved daily flight.
  Pick one accepted friend and review the username and link before pressing **Send**. The picker
  checks friendship and blocks again, then sends the link in a direct message. Browsing and reviewing
  leave existing conversations and drafts alone. You can still copy links without signing in.
  Run `node --test tests/share-pass.test.mjs` for local tests using mock friends and messages.
- **Themes** on Games lets you pick a starting game or open directly to a background. Click empty
  poster space to see the theme background or Sunset skyline. These choices stay in this browser.

The launcher dispatches links in `fp/launcher/index.js`. Paper Flight loads from
`games/paper-flight/` and `fp/flight/`. Room invites live in `fp/rooms/`. The opt-in updates sheet
shows the newest date from `fp/whatsnew.js`.

## Add a game
1. Put a 16:9 poster in `assets/<id>.jpg` (1280×720). You can also add a wide `assets/<id>-hero.jpg` (1920×820)
   and a short gameplay clip in WebM or MP4. The launcher loads the clip when a player chooses Preview.
2. Copy a public entry in `games.js`. Give it a unique `id`, a `title`, a `tagline`, a `url`, a `thumb` and an array of
   `tags`. Set `hero`, `preview` and `previewMp4` to the optional asset paths. List `controls` separated by ` · `.
   Use only the status, save and multiplayer settings your game supports.
3. Test Preview and Play now locally, then push to `main` to publish on GitHub Pages.

A game can run in a folder in this repo (for example, `url: 'games/my-game/'`) or on a site that allows embedding in a frame.

## Games
- **Bing Ball** runs on its own Render server (bing-ball.onrender.com) and is shown in a frame.
- **Close Call** lives in `games/close-call/` (static, served by GitHub Pages). Its multiplayer server is
  `games/close-call/server/`, deployed to Render by `render.yaml` (service `freeperiod-closecall`).
  Test locally: `node games/close-call/server/index.js` (port 8787) and open
  `games/close-call/?server=ws://localhost:8787`.
  Neon Keys is one fixed map of about 107 km: five one-way loops (Miami Beach, Downtown, the west and the Everglades, the
  Florida Keys, Fort Lauderdale) joined by fourteen causeways, flyovers, motorways and coast roads. I-95 and A1A, both ways, link
  Miami and Fort Lauderdale without a loading screen. `js/city.js` holds the whole map as points in metres; `js/road.js`
  is one road, `js/land.js` the coast and ground. Every exit is a real lane on the right: `CarSim.guide` in `js/physics.js`
  draws in a car that is in or touching it, steering left refuses, and `follow` moves the car onto the other road where they
  part. Around each loop merges and exits must alternate (traffic relies on it; `test/city.test.mjs` checks it).
  The choice of 2 to 5 (`LANE_MODES` in `js/maps.js`) picks the starting loop, 5 is Fort Lauderdale. Each district names a scenery
  kit in `js/kits/` (Fort Lauderdale's are `fl-*.js`; they are built, and their models fetched, when you come within a few
  kilometres). Online, the road number is packed into the position (`js/net.js`), so the server needs no map, and a road must keep
  its number for ever: new ones go at the end of `ORDER` in `js/city.js`.
  The buildings, plants, people, parked cars and street furniture are modelled in Blender by the `art/city_*.py` scripts (each one's
  first lines say how to run it; they share `art/mapkit.py`) and packed into `art/city-*.bin.gz`. `js/assets.js` loads them, the
  starting district first; after a rebuild raise `V` there. `js/surface.js` holds the materials, `js/shade.js` the haze and sky
  light, `js/sunlight.js` the shadows, `js/ground.js` and `js/lawn.js` the sea and the grass. The top graphics setting traces rays
  in its own shaders (`js/rt/`): a worker sorts the scene into a tree of boxes, then light, reflections and shadows are followed
  through it, gathered over a few frames and smoothed. It needs no ray tracing hardware. When frames come late the game shoots
  fewer rays and draws a slightly smaller picture (`js/pace.js` decides, `LEVELS` in `js/main.js` says what each step gives up).
  `js/warm.js` draws everything once behind the loading bar so nothing stutters on the road, and `js/thrift.js` leaves out sums
  that make no difference. A model without the `aux` data (see `js/surface.js`) needs a shader of its own: `BARE` in `js/sunlight.js`.
  The city between the roads and out to the horizon is `js/horizon/` (pictures and lists in `art/horizon*`, made with
  `art/horizon/bake.py`: run it again after changing roads or models, then raise `V` in `js/horizon/data.js`). The people are `js/crowd*.js`, their bodies `art/city_street_crowd.py`; a kit says where they may walk with
  `crowd.walk(...)`. Fairy lights are `js/fairy.js`, the blur at speed `js/rush.js` (it can be switched off in Settings).
  Everyone starts with all twelve cars, all modelled in Blender. Until a car's file has arrived, the car made in code stands in
  (`js/coachwork.js`; the four Vorsa cars: `js/vorsa.js`, `js/vorsa-cabin.js`, `js/vorsa-gauges.js`). The Solstice R came first:
  `art/solstice.py` builds and packs it (its first lines say how to run it) into `art/solstice.bin.gz`, and
  `js/studio.js`, `js/solstice.js` and `js/solstice-screens.js` load it, its cabin and its live screens. After a
  rebuild, raise the `?v=` in `js/studio.js`. The R8 is made the same
  way in several files (`art/r8.py`, `art/r8_*.py`; shared measurements in `art/r8_spec.py`; `js/r8.js`, `js/r8-screens.js`).
  It has a third, very fine version in `art/r8-best.bin.gz`, fetched last and only on the two top graphics settings. The other ten
  share one kit: `python3 art/car.py CAR` (needs Blender) builds `art/cars/CAR/` with `art/kit/` into three files and lists them in
  `js/studio-files.js`; `js/studio-cars.js` and `js/studio-cabin.js` show them. `js/flames.js` and `js/exhaust.js` are the fire and
  the pops, whose sounds `art/pops.py` makes. A new car id
  also goes in the `fleet` list in `server/index.js`, or other players online see a Marlin. The migration in
  `js/garage.js` keeps previous records, maps each old car to a successor and carries over the best stage
  for each part. The garage supports an orbit camera, three fixed angles and each car’s cockpit.
  Sounds are real CC0 recordings from Freesound in `games/close-call/sfx/`
  (credits in `sfx/CREDITS.md`; `sfx.json` lists the engine loops by RPM, the loops and the one-shots).
  Two lives mode (`js/wreck.js`): crash twice and the car blows up and flies; x1.5 cash, best run per route.
  Game modes (main.js GAME_MODES): free drive, two lives, hardcore (one life, x2), time attack (checkpoints add time),
  zen cruise (crashes keep the combo). Weather options include rain, snow and fog. Rain and snow
  reduce grip. Road works add cones you can knock flying. Hitboxes are exact turned boxes
  (`physics.js` boxGap, also used for near misses); traffic leans into lane changes and its box turns with it.
  Settings can show the hitboxes, pick the weather and the camera.
  Accounts (`js/account.js`): the menu shows your Free Period sign-in and saves to it (on its own page the game
  syncs itself; inside `play.html` the hub does). Only the owner gets the Admin panel. Online,
  the server checks the token with the account server before showing OWNER, and guests can't use the owner's names.

- **horror.exe** lives in `games/horror-exe/`: survivors vs EXE across five zones in two worlds (normal and corrupted,
  swapped through rift portals), with zone tasks and a disguising EXE. People do tasks through minigame windows
  (`js/tasks.js`: F near a task; the server checks reach and each game's shortest time, `TASK_MIN` in `shared/rules.js`);
  bots still do them by standing next to them. Survivors are jointed avatars built in `js/avatar.js`. The round rules,
  map and bots are in `games/horror-exe/shared/` and run in the browser for solo games and on the server
  (`games/horror-exe/server/`, Render service `freeperiod-horror`) for online rooms.
  Test locally: `node games/horror-exe/server/index.js` (port 8790) and open `games/horror-exe/?server=ws://localhost:8790`.
  Rule tests: `node --test games/horror-exe/test/`. Bot-only balance check: `node games/horror-exe/test/sim.mjs 40`.
  Accounts: the game reads the Free Period sign-in (`fp.token`/`fp.user`, same site), so your name is your account name.
  Online, the server checks the token with the Bing Ball server (`/api/me`, override with `ACCOUNTS_API`) and guests
  can't use the owner names (`OWNER_USERNAMES`, default Saj, Sean_0, Sean0). The owner (role `owner`) has everything
  unlocked, a gold name with an OWNER badge, and ADMIN.EXE (`` ` `` in a game, the pause menu, or Admin in the lobby):
  start/end the round, pick the next EXE, kick, announce, god mode, super speed, fly, no cooldowns, teleport, finish
  the tasks, change the clock, switch worlds. Test with a fake account server: `?api=http://localhost:PORT` (localhost only).
  Look: the pixel-art title screen (Dreamy Hills turning into horror.exe) is drawn in `js/title.js`; in game the 3D view
  renders at about 400 lines with a dithered 16-bit color pass (`RetroShader` in `js/fx.js`, Settings → Look switches it off).
  The pixel font is Press Start 2P (SIL Open Font License, `games/horror-exe/fonts/OFL.txt`).
  Boot: index.html shows a fake console with the real loading bar (`window.__boot`), `js/boot.js` ends it with a fake crash;
  add `?boot=0` to skip it (the headless tests do). Glitch.exe's TV face is three ChatGPT-made frames in `img/`
  (`drawGlitchFrame` in `js/rig.js`). Monster trails (afterimages, drips, voxels) are pooled per rig and aged by `tickRigFx`.

- **Gavin EATS** lives in `games/gavin-eats/`: a prop hunt at the Big Chomp (an original fast food restaurant). Everyone
  is food; one player is Gavin (a big round body, a cube head with his photo on every side, a mop of hair). Food turns
  into the food it looks at (E), locks rotation (R), taunts (T) and throws scissors (click, 3 pairs, one back every 22 s):
  a hit cuts his hair a stage and stuns him for 2.6 s, then scissors bounce off for 6 s. Gavin bites (click): a person is
  eaten, plain food gives a bellyache and a slowdown, a full bellyache is a 4 s food coma. 30 s hide (Gavin shut in the
  office), 3-4 min hunt; the food wins if anyone is left. Rules, map and bots are in `shared/` (numbers in `rules.js`),
  run in the browser for solo and on the server (`server/`, Render service `freeperiod-gavin`) for rooms.
  Test locally: `node games/gavin-eats/server/index.js` (port 8799) and open `games/gavin-eats/?server=ws://localhost:8799`.
  Rule tests: `node --test games/gavin-eats/test/`. Headless checks: `?nolock` and `window.__ge`.

- **Brawl Period** lives in `games/brawl-period/`: a 2D pixel platform fighter (damage %, knockback, stocks, ledges,
  shields, grabs, supers). Three original fighters: Web Dude (web-slinging acrobat), Dr. Evil (armored plasma tyrant) and Jade Mantis (blade duelist),
  each with a full moveset in `js/chars/`. Fighters are drawn every frame by a small software rasterizer (`js/raster.js`:
  shaded capsules and polygons, 4-tone ramps, dithering, outlines) from a 2D skeleton (`js/rig.js`); stages are
  pre-rendered parallax pixel art (`js/stage-art.js`); music and sounds are synthesized (`js/audio.js`).
  Modes: Vs Bots (CPU 1-9, `js/ai.js`), local Versus (2-4 players: keyboard halves, gamepads, touch), Training (dummy
  behaviors, speed, frame step, hitboxes, launch paths) and Online. Laptop controls: WASD + click / two-finger click, and a
  click with no direction held aims at the pointer. Settings (pixel resolution, upscaling, effects, key remapping) save in
  `brawlperiod.v1`. Online rooms run on a Cloudflare Worker + Durable Object (`server/worker.js`, deployed as
  `brawl-period` at https://brawl-period.seansaj.workers.dev): seat 0 hosts and runs the match, guests send their
  controller and draw the host's frames (`js/net.js`). Test against another server with `?server=<url>`.
  Headless checks: `window.__bp` (the app: `match`, `renderer`, `startMatch`).

- **Omar Study 6** lives in `games/omar-study-6/`: an open city (Port Omar) with cars, cops, shops and four heists, solo or
  online in cities of up to 12. The rules, city and heists are in `shared/` and run in the browser for solo games and on
  the server (`server/`, Render service `freeperiod-omar`) for online ones; anyone can join, signed in or as a guest.
  Everything on screen is built in code, with no model or texture files: people are one skinned mesh each (`js/body.js`
  builds the body, face, hair and clothes; `js/people.js` poses them with leg and arm IK), cars are lofted bodies
  (`js/carmodels.js`), street furniture is in `js/props.js`, and `js/scene.js` draws the city with shader-made surfaces
  (building fronts, roads, sea, sky). Quality (Low / Medium / High) drops by itself if the frame rate stays low.
  Test locally: `node games/omar-study-6/server/index.js` (port 8798) and open `games/omar-study-6/?server=ws://localhost:8798`.
  Rule tests: `node --test games/omar-study-6/test/`. Headless checks: `?nolock` and `window.__os`.
  `games/omar-study-6/dev/people.html` is a test bench for the people (`?who=o0,cop,swat&st=run&live=1`).

Shared libraries for games go in `lib/` (Three.js r170 is there, plus the post-processing addons it needs for bloom in `lib/addons/`, mapped as `three/addons/`).

## Files
- `index.html`, `fp/home.js` and `fp/home.css` run the launcher. Choose a game to see its art, preview and controls,
  or launch it directly from its tile. Press `/` to search. `fp/library.js` filters the public catalog by search,
  favorites and recent play.
- `fp/shell.js` connects the shared header to the account menu, Messages, themes and sound. Copy the
  `<header class="top">` block from `index.html` for new hub pages and mark the current link with `aria-current="page"`.
  `fp/theme-boot.js` applies saved settings before the first paint.
- `leaderboards.html`, `fp/leaderboards.js` and `leaderboards.css` show the podium, searchable standings and your
  position. Players can filter by friends or choose weekly totals for supported boards. `fp/boards.js` defines the
  boards and number formats. The Bing Ball server calculates ranks and handles the owner's hide controls.
- `trophies.html`, `fp/trophies-page.js` and `trophies.css` show progress and shareable trophy details.
  `fp/trophy-collection.js` filters the collection by category and unlock status and sorts by progress or date.
  `fp/trophies.js` defines the rules and `fp/trophy-data.js` tracks unlocks for each account on this device.
- `chat.html` and `fp/chat/app.js` run Messages, including dated conversations, search, wallpaper and message density.
  `fp/chat/overlay.js` opens Messages in a game. The profile editor in `fp/chat/views/profile-editor.js` uses
  `fp/chat/profile-art.js` for the built-in avatar and banner gallery.
- `profile.html?u=<name>` and `fp/profile-page.js` show the player's profile. `fp/chat-profile.js` reads chat profile
  details for hub pages without opening a Realtime socket.
- `chad.html` shows only the full `assets/chads.jpeg` photo, sized by `chad.css`.
- `play.html`: plays one game full-window in a frame, with Reload / New tab / Fullscreen. Every game starts behind the same
  terminal boot screen (`fp/terminal-boot.js`), which prints the real load steps in the game's `accent` and `secondary`.
  Games start on the page's own thread and can block it, so animate the boot screen only with opacity and transforms.
- `games.js`: the list of games (a plain script that sets `window.GAMES`)
- `fp/`: the hub's modules. `api.js` (Bing Ball server calls, `?api=` test override), `store.js` (safe localStorage),
  `session.js` (log in / out), `meta.js` (favorites, recent, play time), `saves.js` + `sync.js` (cloud saves),
  `status.js` (live server status), `ui.js` (elements, sheets, toasts), `account-ui.js`, `profile.js`, `inbox.js`, `suggest.js`
- `style.css` (page look), `ui.css` (account chip + card, sheets, suggest bar, toasts), `hub.css` (live strip, carousel,
  home panels, trophies, profile page, ambient background), `assets/`: pictures, fonts
  (Bungee + Outfit, both SIL Open Font License)
- `tests/`: `node --test tests/`
- `tools/posters/`: makes each game's card poster, banner poster and preview from real gameplay (see its README)

Accounts are Bing Ball accounts: the hub talks to `https://bing-ball.onrender.com/api/*`. To test against a local
Bing Ball server, open the hub with `?api=http://localhost:3100` (kept for the tab's session).
  Stages come in three sizes picked by player count (`stageFor()` in `js/stage-art.js`), and the camera zooms out to
  fit everyone; the HUD draws on its own canvas. `js/chars/index.js` squeezes the recovery of every normal attack.
