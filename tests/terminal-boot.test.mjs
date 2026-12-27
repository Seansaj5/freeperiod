// The play page's boot screen (fp/terminal-boot.js): the pixel title, the typed command, the device lines, and the steps
// with effects off (everything at once, the game never held back). A small fake document stands in for the browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

class Node {
  constructor(tag) {
    this.tag = tag; this.children = []; this.dataset = {}; this.attrs = {}; this.own = ''; this.className = '';
    this.style = { setProperty() {} };
    const names = new Set();
    this.classList = { add: (...n) => n.forEach((x) => names.add(x)), remove: (...n) => n.forEach((x) => names.delete(x)), contains: (n) => names.has(n) };
  }
  set textContent(v) { this.children = []; this.own = String(v); }
  get textContent() { return this.own + this.children.map((c) => (typeof c === 'string' ? c : c.textContent)).join(''); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  append(...n) { this.children.push(...n); }
  replaceChildren(...n) { this.own = ''; this.children = n; }
  all(cls) { return this.children.flatMap((c) => (typeof c === 'string' ? [] : [...(c.className.split(' ').includes(cls) ? [c] : []), ...c.all(cls)])); }
}
globalThis.document = { hidden: false, documentElement: { dataset: { fx: 'off' } }, createElement: (t) => new Node(t), createElementNS: (_, t) => new Node(t) };
globalThis.matchMedia = () => ({ matches: false });
globalThis.innerWidth = 1280; globalThis.innerHeight = 720;
const { pixelTitle, programName, deviceLines, startBoot } = await import('../fp/terminal-boot.js');

const box = { window: {} };
new Function('window', readFileSync(new URL('../games.js', import.meta.url), 'utf8'))(box.window);
const GAMES = box.window.GAMES;

test('every game on the site has a pixel title and a command name', () => {
  assert.ok(GAMES.length);
  for (const g of GAMES) {
    const art = pixelTitle(g.title);
    assert.ok(art, g.title);
    assert.equal(art.rows.length, 5);
    assert.ok(Math.max(...art.rows.flat()) < art.width, g.title);
    assert.match(programName(g), /^[a-z0-9][a-z0-9._-]*$/);
  }
});

test('every glyph is five rows of one width, and an unknown character falls back to plain text', () => {
  for (const ch of "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.-'!&: ") {
    const art = pixelTitle('I' + ch + 'I');
    assert.ok(art, ch);
    // the closing I is whole on every row, so no row of ch was short or long
    assert.deepEqual(art.rows.map((r) => r.at(-1)), [0, 1, 1, 1, 0].map((d) => art.width - 1 - d), ch);
  }
  assert.equal(pixelTitle('Pokémon'), null);
  assert.equal(pixelTitle(''), null);
  assert.equal(programName({ title: 'Omar Study 6' }), 'omar-study-6');
  assert.equal(programName({}), 'game');
});

test('device lines say what this device reports, and nothing it does not', () => {
  const win = (fine, coarse, nav = {}) => ({ innerWidth: 390, innerHeight: 844, devicePixelRatio: 3, navigator: nav,
    matchMedia: (q) => ({ matches: q.includes('fine') ? fine : coarse }) });
  assert.deepEqual(deviceLines(win(false, true, { hardwareConcurrency: 6 })), ['Display 390x844 @3x, 6 CPU cores', 'Input touch']);
  assert.deepEqual(deviceLines(win(true, false, { getGamepads: () => [null, {}] })), ['Display 390x844 @3x', 'Input keyboard and mouse, gamepad']);
  assert.deepEqual(deviceLines(win(false, false, { getGamepads() { throw new Error('blocked'); } })), ['Display 390x844 @3x']);
});

test('steps: one line each, OK or WARN when done, the wait counted without being announced', async () => {
  const host = new Node('div');
  const boot = startBoot(host, GAMES[0], { user: 'sean' });
  assert.equal(host.all('tb-prompt')[0].textContent, 'sean@freeperiod:~$ ./close-call');
  const lines = () => host.all('tb-line').map((n) => [n.dataset.tag, n.all('tb-text')[0].textContent]);
  const before = lines().length;
  boot.step('Finding your friend’s room');
  boot.done('That room isn’t open', false);
  boot.step('Loading Close Call');
  boot.note('Still loading Close Call', 5);
  assert.deepEqual(lines().slice(before), [['warn', 'That room isn’t open'], ['busy', 'Still loading Close Call 5s']]);
  assert.equal(host.all('tb-sr')[0].textContent, 'Still loading Close Call');
  boot.done('Close Call loaded in 5.2s');
  assert.deepEqual(lines().at(-1), ['ok', 'Close Call loaded in 5.2s']);
  const t = Date.now();
  await boot.finish();
  assert.ok(Date.now() - t < 100, 'effects off: the game is not held back');
  assert.equal(host.children.length, 0);
  assert.equal(host.classList.contains('off'), false);
  boot.step('late'); boot.note('late'); boot.done('late');      // a reload destroyed it: nothing comes back
  assert.equal(host.children.length, 0);
});

test('a guest is a guest', () => {
  const host = new Node('div');
  startBoot(host, GAMES[0]);
  assert.match(host.all('tb-prompt')[0].textContent, /^guest@freeperiod/);
});
