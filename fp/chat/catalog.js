// The chat service retains its original channels and FAQ. Keep archived titles out of
// public navigation and highlights without editing any messages or server records.
const archived = /\b(?:bing[\s-]*ball|horror[\s.-]*exe|brielle[\s-]*battle[\s-]*royale?|five[\s-]*nights[\s-]*at[\s-]*bing['’]?s|gavin[\s-]*eats|omar[\s-]*study[\s-]*6)\b/i;
export const mentionsArchivedGame = (text) => archived.test(String(text || ''));
export const publicChannel = (channel) => !!channel && !mentionsArchivedGame(channel.name);
export const publicFaq = (rows) => rows.filter((row) => !mentionsArchivedGame(row.question) && !mentionsArchivedGame(row.answer));

// Keep old messages readable while avoiding links to retired game pages.
export function archivedGameLink(url) {
  if (url.hostname === 'bing-ball.onrender.com') return url.pathname === '/';
  if (![globalThis.location?.hostname, 'freeperiod.seansaj.net', 'seansaj5.github.io'].includes(url.hostname)) return false;
  if (url.pathname.endsWith('/play.html')) return mentionsArchivedGame(url.searchParams.get('g'));
  return mentionsArchivedGame(url.pathname.match(/\/games\/([^/]+)/)?.[1]);
}
