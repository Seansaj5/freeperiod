import { getToken, getUser, userKey } from '../session.js';

export async function flightRequest(path, body, timeout = 75000) {
  const headers = {};
  if (body || getUser()?.role === 'owner') {
    const token = getToken();
    if (!token) throw new Error('Sign in to save your flight.');
    headers.Authorization = 'Bearer ' + token;
  }
  if (body) headers['Content-Type'] = 'application/json';
  const response = await fetch('https://freeperiod-flight.seansaj.workers.dev/' + path, {
    method: body ? 'POST' : 'GET', headers, body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeout), redirect: 'error',
  });
  if (!response.ok) throw new Error('Paper Flight standings are unavailable. Try again shortly.');
  return response.json();
}

export function flightBoard(names, timeout) {
  return flightRequest('board?' + new URLSearchParams({
    me: userKey(), names: (names || []).slice(0, 100).join(','),
  }), undefined, timeout);
}
