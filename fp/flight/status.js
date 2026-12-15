// Runs stay on this device, separated by account.
import { userKey } from '../session.js';
import * as store from '../store.js';

const ny = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit',
});

export function flightDay(time = Date.now()) {
  const parts = Object.fromEntries(ny.formatToParts(time).map(p => [p.type, p.value]));
  return [parts.year, parts.month, parts.day].join('-');
}

export function validDay(day) {
  if (!/^20\d\d-\d\d-\d\d$/.test(day)) return false;
  const t = Date.parse(day + 'T00:00Z');
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === day;
}

export const STAR_COUNT = 40;
const key = () => 'fp.flight.1.' + (userKey() ? 'user.' + userKey() : 'guest');
const memory = new Map(); // private mode or full storage

const scoreOK = n => Number.isInteger(n) && n >= 0 && n <= STAR_COUNT;
function read() {
  const value = memory.get(key()) || store.json(key(), {});
  const rows = Array.isArray(value.rows) ? value.rows.slice(0, 90).filter(r =>
    r && typeof r.day === 'string' && validDay(r.day) && scoreOK(r.best)
    && Number.isSafeInteger(r.runs) && r.runs > 0 && typeof r.daily === 'boolean') : [];
  const best = Math.max(scoreOK(value.best) ? value.best : -1, ...rows.map(r => r.best));
  const last = typeof value.last === 'string' && validDay(value.last) ? value.last : null;
  const streak = last && Number.isSafeInteger(value.streak) && value.streak > 0 ? value.streak : 0;
  const metres = Number.isSafeInteger(value.metres) && value.metres > 0 ? value.metres : 0;
  const stars = Number.isSafeInteger(value.stars) && value.stars >= 0 ? value.stars : -1;
  return { rows, best, last, streak, metres, stars, paint: Number.isInteger(value.paint) ? value.paint : 0 };
}

function write(value) {
  const saved = store.setJson(key(), value);
  if (saved) memory.delete(key());
  else memory.set(key(), value);
  return saved;
}

export function flightLog() { return read().rows; }
export function flightProgress() {
  const { best, stars } = read();
  return { finished: best >= 0 || stars >= 0, best: Math.max(0, best, stars) };
}

export function flightStatus(today = flightDay()) {
  const { rows, last, streak } = read();
  const played = rows.find(r => r.day === today);
  const active = last === today || Date.parse(today) - Date.parse(last) === 864e5;
  return { played: !!played, best: played?.best ?? 0, streak: active ? streak : 0 };
}

export function flightPaint() { return read().paint; }
export function savePaint(paint) { write({ ...read(), paint }); }

// A replay of an old challenge can improve that day's record but cannot fill a missed day.
export function saveFlight(day, score, today = flightDay(), ghost) {
  if (!validDay(day) || !scoreOK(score) || day > today) throw new RangeError('Invalid flight');
  const state = read();
  const row = state.rows.find(r => r.day === day);
  const best = Math.max(row?.best ?? 0, score);
  const entry = { day, best, runs: (row?.runs || 0) + 1, daily: day === today || !!row?.daily };
  // Keep an input trace for the best only. A tie can restore an older score-only entry.
  if (best === score && typeof ghost === 'string' && ghost.length <= 330) entry.ghost = ghost;
  else if (best === row?.best && typeof row.ghost === 'string' && row.ghost.length <= 330) entry.ghost = row.ghost;
  state.rows = [entry, ...state.rows.filter(r => r.day !== day)].slice(0, 90);
  for (const older of state.rows.slice(7)) delete older.ghost;
  const previous = Math.max(state.best, state.stars);
  state.best = Math.max(score, state.best);
  if (day === today && day !== state.last) {
    state.streak = Date.parse(day) - Date.parse(state.last) === 864e5 ? state.streak + 1 : 1;
    state.last = day;
  }
  const saved = write(state);
  return { best, previous, record: !!row && score > row.best, saved };
}

// Endless flights share color unlocks with the daily log, but never change
// a daily score, streak or best replay.
export function endlessBest() { return read().metres; }

export function saveEndless(metres, score) {
  if (![metres, score].every(n => Number.isSafeInteger(n) && n >= 0)) throw new RangeError('Invalid flight');
  const state = read();
  const previous = Math.max(state.best, state.stars);
  const record = state.metres > 0 && metres > state.metres;
  state.metres = Math.max(state.metres, metres);
  state.stars = Math.max(state.stars, score);
  const saved = write(state);
  return { best: state.metres, record, previous, saved };
}
