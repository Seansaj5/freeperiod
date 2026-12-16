import test from 'node:test';
import assert from 'node:assert/strict';
import { TROPHIES, evaluate, mergeRecord, sourcesIn, progressText, playedGames } from '../fp/trophies.js';

const GAMES = ['nova-party', 'close-call'];
const at = (h, day = 10) => new Date(2026, 10, day, h, 0).getTime();      // local time, Nov 2026 (the 10th is a Tuesday)
const byId = (list) => Object.fromEntries(list.map((t) => [t.id, t]));

test('the list: 20 active trophies, unique ids, every one with a title, icon, tier and source', () => {
  assert.equal(TROPHIES.length, 20);
  const active = [...GAMES, 'brawl-period', 'paper-flight', 'dust-run'];
  assert.ok(TROPHIES.every((t) => !t.game || active.includes(t.game)));
  assert.equal(new Set(TROPHIES.map((t) => t.id)).size, TROPHIES.length);
  for (const t of TROPHIES) {
    assert.ok(t.title && t.desc && t.icon, t.id);
    assert.ok(['bronze', 'silver', 'gold'].includes(t.tier), t.id);
    assert.ok(['local', 'account', 'streak', 'chat'].includes(t.src), t.id);
  }
});

test('nothing played: nothing won, local trophies known at 0, account trophies unknown', () => {
  const r = byId(evaluate({ games: GAMES }));
  assert.equal(Object.values(r).filter((t) => t.done).length, 0);
  assert.equal(r['first-game'].known, true);
  assert.equal(r['first-game'].pct, 0);
  assert.equal(r['bb-win'], undefined);
  assert.equal(r['streak-7'].known, false);
  assert.equal(r['signed-in'].known, false);
  assert.equal(r['try-all'].title, 'Try All 2');
});

test('play time, try all, favorites and the time of day', () => {
  const f = { games: GAMES, play: { 'nova-party': 3000, 'close-call': 700, nope: 99999 }, recent: { 'close-call': at(22) }, favs: ['close-call'], times: [at(22), at(15)] };
  const r = byId(evaluate(f));
  assert.equal(r['first-game'].done, true);
  assert.equal(r['try-all'].done, true);                 // two distinct active games
  assert.equal(r['try-all'].have, 2);
  assert.equal(r['hour-1'].done, true);                  // 3000 + 700 s (the unknown game's time is not counted)
  assert.equal(r['hours-10'].done, false);
  assert.equal(r['hours-10'].pct, 10);
  assert.equal(r['main-game'].done, false);
  assert.equal(r.favorite.done, true);
  assert.equal(r['night-owl'].done, true);               // 10 pm
  assert.equal(r['early-bird'].done, false);
  assert.equal(r.weekend.done, false);                   // a Tuesday
  assert.equal(byId(evaluate({ games: GAMES, times: [at(6, 14)] }))['early-bird'].done, true);   // 6 am
  assert.equal(byId(evaluate({ games: GAMES, times: [at(6, 14)] })).weekend.done, true);         // the 14th is a Saturday
  assert.equal(byId(evaluate({ games: GAMES, times: [at(2)] }))['night-owl'].done, true);         // 2 am still counts
  assert.deepEqual([...playedGames({ games: GAMES, play: { x: 5 }, recent: { 'nova-party': 1 } })], ['nova-party']);
});

test('streak, saves and chat ignore archived stats', () => {
  const f = { games: GAMES, signedIn: true, streak: { days: 2, best: 8 }, bb: { wins: 1, goals: 49, mvps: 0, level: 10 },
    cc: { best: 25000, cars: 4 }, hx: { wins: 0, escapes: 7 }, chat: true };
  const r = byId(evaluate(f));
  assert.equal(r['signed-in'].done, true);
  assert.equal(r['streak-3'].done, true);                // the best streak counts, not only today's
  assert.equal(r['streak-7'].done, true);
  assert.equal(r['streak-30'].done, false);
  assert.equal(r['streak-30'].have, 8);
  assert.equal(r['cc-speed'].done, true);
  assert.equal(r['cc-garage'].done, false);
  assert.equal(r['hx-escape'], undefined);
  assert.equal(r['bb-level'], undefined);
  assert.equal(r.chatterbox.done, true);
  assert.equal(byId(evaluate({ ...f, chat: false })).chatterbox.done, false);
});

test('a won trophy stays won when today says less', () => {
  const r = byId(evaluate({ games: GAMES }, { 'cc-speed': 123, 'bb-win': 456 }));
  assert.equal(r['cc-speed'].done, true);
  assert.equal(r['cc-speed'].pct, 100);
  assert.equal(r['bb-win'], undefined);
  const old = { got: { 'bb-win': 456, 'hx-survivor': 789 }, src: { bb: 1 } };
  const { record, quiet, fresh } = mergeRecord(old, evaluate({ games: GAMES }, old.got));
  assert.deepEqual(record.got, old.got);
  assert.deepEqual([quiet, fresh], [[], []]);
});

test('mergeRecord: the first look at a source is quiet (one summary), later wins are fresh (a toast each)', () => {
  const f1 = { games: GAMES, play: { 'nova-party': 4000 }, favs: [] };
  const a = mergeRecord(null, evaluate(f1), f1, 1000);
  assert.deepEqual(a.fresh, []);
  assert.deepEqual(a.quiet.sort(), ['first-game', 'hour-1']);
  assert.equal(a.record.src.local, 1);
  assert.equal(a.record.unseen, 2);
  assert.equal(a.record.got['first-game'], 1000);
  // favorite a game: local is known now, so it is fresh
  const f2 = { ...f1, favs: ['nova-party'] };
  const b = mergeRecord(a.record, evaluate(f2, a.record.got), f2, 2000);
  assert.deepEqual(b.fresh, ['favorite']);
  assert.deepEqual(b.quiet, []);
  assert.equal(b.record.got['first-game'], 1000);        // the old date is kept
  // the streak arrives for the first time, then grows
  const f3 = { ...f2, streak: { days: 3 } };
  const c = mergeRecord(b.record, evaluate(f3, b.record.got), f3, 3000);
  assert.deepEqual(c.quiet, ['streak-3']);
  assert.deepEqual(c.fresh, []);
  const f4 = { ...f3, streak: { days: 7 } };
  const d = mergeRecord(c.record, evaluate(f4, c.record.got), f4, 4000);
  assert.deepEqual(d.fresh, ['streak-7']);
  // nothing new: nothing to celebrate, same record
  const e = mergeRecord(d.record, evaluate(f4, d.record.got), f4, 5000);
  assert.deepEqual([e.fresh, e.quiet], [[], []]);
  assert.deepEqual(e.record, d.record);
});

test('before the account\'s play time is in, what it unlocks is quiet (found, not just won)', () => {
  const f0 = { games: GAMES, signedIn: true, localReady: false };
  const a = mergeRecord(null, evaluate(f0), f0, 1);
  assert.deepEqual(a.quiet, ['signed-in']);
  assert.equal(a.record.src.local, undefined);
  // the cloud copy arrives: play time from before is found, not celebrated one by one
  const f1 = { ...f0, localReady: true, play: { 'nova-party': 4000 } };
  const b = mergeRecord(a.record, evaluate(f1, a.record.got), f1, 2);
  assert.deepEqual(b.fresh, []);
  assert.deepEqual(b.quiet.sort(), ['first-game', 'hour-1']);
  assert.equal(b.record.src.local, 1);
});

test('sourcesIn and progressText', () => {
  assert.deepEqual([...sourcesIn({})], ['local']);
  assert.deepEqual([...sourcesIn({ localReady: false })], []);
  assert.deepEqual([...sourcesIn({ signedIn: false, streak: { days: 1 }, bb: {}, chat: false })].sort(), ['account', 'chat', 'local', 'streak']);
  const r = byId(evaluate({ games: GAMES, play: { 'nova-party': 1500 }, streak: { days: 2, best: 2 }, cc: { best: 18400 } }));
  assert.equal(progressText(r['hour-1']), '25m / 1h');
  assert.equal(progressText(r['hours-10']), '25m / 10h');
  assert.equal(progressText(r['streak-7']), '2 / 7 days');
  assert.equal(progressText(r['cc-speed']), '18,400 / 25,000');
});

test('Paper Flight awards its three planes from saved flight progress', () => {
  const planes = TROPHIES.filter(t => t.group === 'Paper Flight');
  assert.deepEqual(planes.map(t => t.game), Array(3).fill('paper-flight'));
  const base = { games: GAMES, play: { 'nova-party': 2 } };
  const before = mergeRecord(null, evaluate(base), base, 100);
  const zero = { ...base, flight: { finished: true, best: 0 } };
  const first = mergeRecord(before.record, evaluate(zero), zero, 200);
  assert.deepEqual(first.fresh, ['flight-rose']);
  const silver = { ...base, flight: { finished: true, best: 20 } };
  const next = mergeRecord(first.record, evaluate(silver), silver, 300);
  assert.deepEqual(next.fresh, ['flight-lemon']);
  assert.equal(progressText(byId(evaluate(silver))['flight-aurora']), '20 / 30 stars');
  const gold = { ...base, flight: { finished: true, best: 30 } };
  const last = mergeRecord(next.record, evaluate(gold), gold, 400);
  assert.deepEqual(last.fresh, ['flight-aurora']);
  assert.equal(byId(evaluate(gold))['try-all'].have, 1);
  assert.equal(byId(evaluate(gold))['try-all'].need, 2);
  assert.deepEqual(mergeRecord(last.record, evaluate(gold), gold, 500).fresh, []);
  assert.equal(byId(evaluate({}, last.record.got))['flight-rose'].done, true);
  assert.equal(byId(evaluate({}))['flight-rose'].done, false);
});

test('Blue Ribbon requires a Dust Run win and remains unlocked if local race records are cleared', () => {
  const ribbon = (dustRun, got) => byId(evaluate({ dustRun }, got))['dust-ribbon'];
  assert.equal(ribbon({ races: 3, place: 2, wins: 0 }).done, false);
  assert.equal(ribbon({ wins: true }).done, false);
  assert.equal(ribbon({ wins: 1 }).done, true);
  assert.equal(ribbon(null, { 'dust-ribbon': 12 }).done, true);
});
