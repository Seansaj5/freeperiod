// The play page's loader: the screen boots like a terminal while the game loads behind it. Every line is something that
// really happened (this screen, the save sync, the room check, the load time); fp/play.js reports the steps.
// A game is same-origin, so it starts on this page's own thread and can block it for seconds while it builds its world.
// Anything a timer or requestAnimationFrame draws freezes then. So the lines are all in the page before the game starts,
// each with its moment written into one opacity or transform animation, and the compositor plays them through the block.
// (No animation-delay and no steps(): Safari runs both on the blocked thread.)
// Effects off or reduced motion: the same lines at once, nothing moves, and the game is never held back.
// The look is in play.html (.loader.term).

// ---------- the title: a five-row pixel font, drawn as one SVG path per row so the rows can scan in ----------
const GLYPHS = {
  A: '.##. #..# #### #..# #..#', B: '###. #..# ###. #..# ###.', C: '.### #... #... #... .###', D: '###. #..# #..# #..# ###.',
  E: '#### #... ###. #... ####', F: '#### #... ###. #... #...', G: '.### #... #.## #..# .###', H: '#..# #..# #### #..# #..#',
  I: '### .#. .#. .#. ###', J: '..## ...# ...# #..# .##.', K: '#..# #.#. ##.. #.#. #..#', L: '#... #... #... #... ####',
  M: '#...# ##.## #.#.# #...# #...#', N: '#...# ##..# #.#.# #..## #...#', O: '.##. #..# #..# #..# .##.', P: '###. #..# ###. #... #...',
  Q: '.##. #..# #..# #.#. .#.#', R: '###. #..# ###. #.#. #..#', S: '.### #... .##. ...# ###.', T: '##### ..#.. ..#.. ..#.. ..#..',
  U: '#..# #..# #..# #..# .##.', V: '#...# #...# #...# .#.#. ..#..', W: '#...# #...# #.#.# ##.## #...#', X: '#...# .#.#. ..#.. .#.#. #...#',
  Y: '#...# .#.#. ..#.. ..#.. ..#..', Z: '#### ...# .##. #... ####',
  0: '.##. #..# #..# #..# .##.', 1: '.#. ##. .#. .#. ###', 2: '###. ...# .##. #... ####', 3: '###. ...# .##. ...# ###.',
  4: '#..# #..# #### ...# ...#', 5: '#### #... ###. ...# ###.', 6: '.##. #... ###. #..# .##.', 7: '#### ...# ..#. .#.. .#..',
  8: '.##. #..# .##. #..# .##.', 9: '.##. #..# .### ...# .##.',
  '.': '. . . . #', '-': '... ... ### ... ...', "'": '# # . . .', '!': '# # # . #', '&': '.#.. #.#. .#.. #.## .##.', ':': '. # . # .', ' ': '.. .. .. .. ..',
};
const ROWS = 5;

/** The title as pixels: { width, rows: [[x, x, ...] x5] }, or null when it has a character the font lacks. */
export function pixelTitle(title) {
  const rows = Array.from({ length: ROWS }, () => []);
  let x = 0;
  for (const ch of String(title || '').trim().toUpperCase()) {
    const glyph = Object.hasOwn(GLYPHS, ch) ? GLYPHS[ch].split(' ') : null;
    if (!glyph) return null;
    glyph.forEach((line, y) => { for (let i = 0; i < line.length; i++) if (line[i] === '#') rows[y].push(x + i); });
    x += glyph[0].length + 1;
  }
  return x ? { width: x - 1, rows } : null;
}

/** 'Close Call' -> 'close-call': the program name typed at the prompt. */
export const programName = (game) => String((game && (game.id || game.title)) || 'game').toLowerCase().replace(/[^a-z0-9._]+/g, '-').replace(/^-+|-+$/g, '') || 'game';

/** What this device can say about itself without asking for anything. */
export function deviceLines(win = globalThis) {
  const nav = win.navigator || {}, mq = (q) => { try { return win.matchMedia(q).matches; } catch { return false; } };
  const dpr = Math.round((win.devicePixelRatio || 1) * 100) / 100;
  const input = [mq('(any-pointer: fine)') && 'keyboard and mouse', mq('(any-pointer: coarse)') && 'touch'];
  try { if ([...(nav.getGamepads?.() || [])].some(Boolean)) input.push('gamepad'); } catch { /* blocked */ }
  const inputs = input.filter(Boolean).join(', ');
  return [
    `Display ${win.innerWidth}x${win.innerHeight}${dpr !== 1 ? ` @${dpr}x` : ''}` + (nav.hardwareConcurrency ? `, ${nav.hardwareConcurrency} CPU cores` : ''),
    inputs && 'Input ' + inputs,
  ].filter(Boolean);
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const SVG = 'http://www.w3.org/2000/svg';
const LINE_MS = 60, TITLE_MS = 170, TYPE_MS = 220, READ_MS = 240, OFF_MS = 260;   // about 1.2 s in all when the game loads at once
const TAGS = { ok: '  OK  ', warn: ' WARN ' };

function el(cls, text, tag = 'div') {
  const node = document.createElement(tag);
  node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}

/** Shows node (or runs its keyframes) `after` ms from now: the wait is part of the animation itself. */
function reveal(node, after, frames = [{ opacity: 0 }, { opacity: 1 }], ms = 1) {
  const total = after + ms, from = Math.min(0.999, after / total);
  node.animate([{ ...frames[0], offset: 0 }, ...frames.map((f, i) => ({ ...f, offset: from + (1 - from) * (i / (frames.length - 1)) }))],
    { duration: total, fill: 'backwards' });
}

function titleNode(title) {
  const node = el('tb-title');
  node.setAttribute('role', 'heading');
  node.setAttribute('aria-level', '1');
  const art = pixelTitle(title);
  if (!art) { node.classList.add('plain'); node.textContent = title; return node; }
  node.setAttribute('aria-label', title);
  node.style.setProperty('--cols', art.width);
  art.rows.forEach((xs, y) => {      // one <svg> per row: a row can only be composited on its own if it is its own element
    const svg = document.createElementNS(SVG, 'svg'), path = document.createElementNS(SVG, 'path');
    svg.setAttribute('viewBox', `0 0 ${art.width} 1`);
    svg.setAttribute('aria-hidden', 'true');
    svg.style.setProperty('--row', y);
    path.setAttribute('d', xs.map((x) => `M${x} 0h.9v.86h-.9z`).join(''));
    svg.append(path);
    node.append(svg);
  });
  return node;
}

/**
 * Boots the terminal inside host (the .loader). Returns:
 *   step(text)           finish the line in progress and start a new one
 *   note(text, secs)     reword the line in progress (secs: a running count)
 *   done(text, ok=true)  finish the line in progress as OK or WARN
 *   why(text)            the explanation under it ('' clears it)
 *   painted()            resolves once the lines so far are on screen: start the game after this
 *   finish()             resolves when the screen has switched off and the game may show
 *   destroy()            stop at once and clear the screen
 */
export function startBoot(host, game, { user = '' } = {}) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const animated = () => !reduced.matches && document.documentElement.dataset.fx !== 'off' && !document.hidden;
  const accent = game.accent || '#ba87ff';
  host.style.setProperty('--launch', accent);
  host.style.setProperty('--launch-alt', game.secondary || accent);
  host.classList.remove('gone');
  host.classList.add('term');
  for (const a of host.getAnimations?.() || []) a.cancel();      // a reload: the last switch-off held the screen shut

  const screen = el('tb'), log = el('tb-log'), whyNode = el('tb-why'), flash = el('tb-flash');
  // Only the words of the step in progress are announced; the tags and the seconds are for the eye.
  const status = el('tb-sr');
  status.setAttribute('role', 'status');
  screen.append(log, whyNode, status);
  host.replaceChildren(screen, flash);

  let dead = false, active = null, next = performance.now();      // next: when the following line is due
  function print(node, hold = LINE_MS, show = reveal) {
    const now = performance.now(), at = Math.max(now, next);
    log.append(node);
    if (!animated()) return;
    show(node, at - now);
    next = at + hold;
  }
  function line(text, tag) {
    const node = el('tb-line'), mark = el('tb-tag', null, 'span'), words = el('tb-text', text, 'span');
    mark.setAttribute('aria-hidden', 'true');
    node.append(mark, words);
    const item = { node, mark, words };
    setTag(item, tag);
    return item;
  }
  function setTag(item, tag) {
    item.node.dataset.tag = tag;
    const mark = el('tb-mark', TAGS[tag] ?? ' ', 'b');
    if (tag === 'busy') mark.append(...[0, 1, 2, 3].map(() => el('tb-dot', '.', 'i')), ' ');
    item.mark.replaceChildren('[', mark, ']');
  }
  function write(item, text, secs) {
    item.words.textContent = text;
    if (secs != null) {
      const count = el('tb-secs', ` ${secs}s`, 'span');
      count.setAttribute('aria-hidden', 'true');
      item.words.append(count);
    }
    if (status.textContent !== text) status.textContent = text;
  }

  const api = {
    step(text) {
      if (dead) return;
      if (active) setTag(active, 'ok');
      active = line(text, 'busy');
      write(active, text);
      print(active.node);
    },
    note(text, secs) { if (!dead && active) write(active, text, secs); },
    done(text, ok = true) {
      if (dead || !active) return;
      write(active, text);
      setTag(active, ok ? 'ok' : 'warn');
      active = null;
    },
    why(text) { whyNode.textContent = text || ''; },
    painted() {
      if (!animated()) return Promise.resolve();
      // the second frame starts after the first one, with the animations in it, was handed to the compositor
      return Promise.race([new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))), wait(120)]);
    },
    async finish() {
      if (animated() && !dead) {
        await wait(Math.max(120, next + READ_MS - performance.now()));      // the lines still to come, and a beat to read the last
        if (dead) return;
        if (animated()) {
          // Switched off like an old screen: the picture folds to a bright line, then to nothing, with the game behind it.
          const hold = { duration: OFF_MS, fill: 'forwards' };
          flash.animate([{ opacity: 0 }, { opacity: 0, offset: 0.54 }, { opacity: 1, offset: 0.62 }, { opacity: 1 }], hold);      // bright only once it is a line
          host.animate([
            { transform: 'scale(1, 1)', easing: 'cubic-bezier(.6, 0, .85, .3)' },
            { transform: 'scale(1, .005)', offset: 0.62, easing: 'cubic-bezier(.3, 0, .7, 1)' },
            { transform: 'scale(0, .003)' },
          ], hold);
          await wait(OFF_MS);
        }
      }
      api.destroy();
    },
    destroy() {
      if (dead) return;
      dead = true;
      host.replaceChildren();
    },
  };

  print(el('tb-dim', 'Free Period OS'));
  print(titleNode(game.title), TITLE_MS, (node, after) => {
    if (!node.children.length) return reveal(node, after);
    [...node.children].forEach((row, y) => reveal(row, after + y * 28));
  });
  // The command is typed by a cover sliding off it a letter at a time; the cover's left edge is the cursor.
  const prompt = el('tb-prompt'), command = el('tb-cmd', './' + programName(game), 'span');
  prompt.append(el('tb-user', (user || 'guest') + '@freeperiod', 'span'), ':~$ ', command);
  print(prompt, TYPE_MS + LINE_MS, (node, after) => {
    const letters = command.textContent.length, cover = el('tb-cover', null, 'i');
    command.append(cover);
    reveal(node, after);
    const typed = [];
    for (let i = 0; i <= letters; i++) {
      const at = { transform: `translateX(${i < letters ? i : i + 2}ch)` };      // the last step takes the cursor right out of the box
      typed.push(at, at);
    }
    reveal(cover, after, typed, TYPE_MS);
  });
  for (const text of deviceLines()) print(line(text, 'ok').node);
  return api;
}
