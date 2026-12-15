// The deadline is authoritative, even if the browser suspends the page between ticks.
// While paused we store the unrounded remainder instead of a deadline.
const minute = 60_000;
export const reminderWindow = 30 * minute;
export const timerKey = 'fp.break.v1';

export function readTimer(value, now = Date.now()) {
  if (!value || !Number.isSafeInteger(value.duration) || value.duration <= 0) return null;
  const { duration, end, paused } = value;
  if (Number.isSafeInteger(end) && end > 0 && end > now - reminderWindow && paused == null) return { duration, end };
  if (Number.isSafeInteger(paused) && paused > 0 && paused <= duration && end == null) return { duration, paused };
  return null;
}

export function remaining(timer, now) {
  if (!timer) return 0;
  return timer.paused ?? Math.max(0, Math.min(timer.duration, timer.end - now));
}

export function changeTimer(timer, action, now, minutes) {
  if (action === 'start' && Number.isInteger(minutes) && minutes >= 1 && minutes <= 60) {
    const duration = minutes * minute;
    return { duration, end: now + duration };
  }
  if (!timer || action === 'stop') return null;
  const left = remaining(timer, now);
  if (action === 'pause' && left && !timer.paused) return { duration: timer.duration, paused: left };
  if (action === 'resume' && timer.paused) return { duration: timer.duration, end: now + left };
  if (action === 'extend') {
    const duration = (left ? timer.duration : 0) + 5 * minute;
    return timer.paused ? { duration, paused: left + 5 * minute } : { duration, end: now + left + 5 * minute };
  }
  return timer;
}

export function countdown(ms) {
  const s = Math.ceil(ms / 1000);
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}

// Offsets from the dial center. Ignore the middle so tapping the number doesn't move the hand.
export function dialMinute(x, y, radius) {
  if (Math.hypot(x, y) < .52 * radius) return null;
  const step = Math.round(Math.atan2(x, -y) * 30 / Math.PI);
  return step > 0 ? step : step + 60;
}
