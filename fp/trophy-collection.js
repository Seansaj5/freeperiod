// Views of the existing evaluation. The order in the trophy catalog breaks ties.
export function collection(results, got, { category = '', status = 'all', sort = 'group' } = {}) {
  const eligible = results.filter(t => !category || t.group === category);
  const won = eligible.filter(t => t.done).length;
  const shown = eligible.filter(t => status === 'all' || t.done === (status === 'won'));
  if (sort === 'closest') {
    const progress = t => t.done ? -2 : !t.known ? -1 : t.have / t.need;
    shown.sort((a, b) => progress(b) - progress(a));
  }
  if (sort === 'recent') {
    const stamp = t => t.done ? Number(got[t.id]) || 0 : -1;
    shown.sort((a, b) => stamp(b) - stamp(a));
  }
  const groups = sort === 'group' ? [...new Set(shown.map(t => t.group))].map(name => {
    const all = eligible.filter(t => t.group === name);
    return { name, won: all.filter(t => t.done).length, total: all.length, list: shown.filter(t => t.group === name) };
  }) : [{ name: sort === 'closest' ? 'Closest to unlock' : 'Most recent wins', won, total: eligible.length, list: shown }];
  return { groups, counts: { all: eligible.length, won, locked: eligible.length - won }, count: shown.length };
}
