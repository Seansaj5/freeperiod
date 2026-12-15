import test from 'node:test';
import assert from 'node:assert/strict';
import { pitchSections, pitchText } from '../fp/inbox.js';

test('old text, incomplete records and unrelated suggestions use the existing reader', () => {
  assert.equal(pitchSections({ category: 'fp-newgame', text: 'More games' }), null);
  assert.equal(pitchSections({ category: 'fp-newgame', pitch: { title: 'Run' } }), null);
  assert.equal(pitchSections({ category: 'fp-site', pitch: { title: 'Run', gameplay: 'Jump a wall' } }), null);
});

test('copy and display share all filled game fields in reading order', () => {
  const pitch = { title: 'Run', gameplay: 'Jump a wall.\nClimb higher.', players: 'Solo', length: '1 min', genre: 'Arcade',
    style: 'Neon', twist: 'Reverse gravity', controls: 'Tap', goal: 'Reach the sky', extra: 'More levels', unknown: 'Ignore' };
  const s = { category: 'fp-newgame', pitch };
  const { title, facts, details } = pitchSections(s);
  assert.equal(title, 'Run');
  assert.deepEqual(facts.map(f => f.value), ['Arcade', 'Solo', '1 min']);
  assert.deepEqual(details.map(f => f.value), [pitch.gameplay, pitch.goal, pitch.controls, pitch.style, pitch.twist, pitch.extra]);
  pitch.genre = '  ';
  pitch.controls = {};
  const text = pitchText(pitchSections(s));
  assert.match(text, /^Run\n\nPlayers: Solo/);
  assert.match(text, /How to play: Jump a wall\.\nClimb higher\./);
  assert.doesNotMatch(text, /Genre|Controls|Ignore|object Object/);
});
