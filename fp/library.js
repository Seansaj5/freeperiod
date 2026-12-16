// Always start with the public catalog, even when an older save includes retired games.
export function libraryGames(games, { favs, recent }, scope, query) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = games.filter(game => {
    if (scope === 'Favorites' && !favs.includes(game.id)) return false;
    if (scope === 'Recent' && !recent[game.id]) return false;
    const text = [game.title, game.id, game.id.replaceAll('-', ''), game.tagline, game.keywords, ...game.tags].join(' ').toLowerCase();
    return terms.every(term => text.includes(term));
  });
  if (scope === 'Recent') matches.sort((a, b) => recent[b.id] - recent[a.id]);
  return matches;
}

// An explicit null keeps the backdrop open through filter changes. The arrow keys
// enter the shelf from either end, then wrap within the visible results.
export function shelfSelection(shown, active, { first = false, step = 0 } = {}) {
  if (!shown.length) return active;
  if (step) {
    const index = shown.indexOf(active);
    if (index < 0) return step < 0 ? shown.at(-1) : shown[0];
    return shown[(index + step + shown.length) % shown.length];
  }
  if (active === null) return null;
  return !first && shown.includes(active) ? active : shown[0];
}
