// Always start with the public catalog, even when an older save includes retired games.
export function libraryGames(games, { favs, recent }, scope, query) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = games.filter(game => {
    if (scope === 'Favorites' && !favs.includes(game.id)) return false;
    if (scope === 'Recent' && !recent[game.id]) return false;
    const text = [game.title, game.tagline, ...game.tags].join(' ').toLowerCase();
    return terms.every(term => text.includes(term));
  });
  if (scope === 'Recent') matches.sort((a, b) => recent[b.id] - recent[a.id]);
  return matches;
}
