// AUBL's per-player endpoint may return the latest games even for a historical season.
// Only attach a row to a single season with a matching roster and a verified match day.
export function scopeLogs(dataset, rows) {
  const seasons = Object.entries(dataset.seasonData).map(([key, season]) => ({
    key,
    players: new Set(season.playerStats.map(row => row.playerId)),
    days: new Set(season.standings.flatMap(t => t.lastFive.map(g => g.date?.slice(0, 10))).filter(Boolean)),
  }));
  const bySeason = Object.fromEntries(seasons.map(({key}) => [key, {}]));
  let totalMatches = 0;
  let totalPlayers = 0;
  for (const [id, logs] of Object.entries(rows)) {
    let added = false;
    for (const game of logs) {
      const matches = seasons.filter(s => s.players.has(id) && s.days.has(game.fixtureDate?.slice(0, 10)));
      if (matches.length !== 1 || !game.fixtureId) continue;
      const list = bySeason[matches[0].key][id] ??= [];
      if (list.some(g => g.fixtureId === game.fixtureId)) continue;
      list.push(game);
      totalMatches++;
      added = true;
    }
    if (added) totalPlayers++;
  }
  return { syncedAt: dataset.syncedAt, totalPlayers, totalMatches, bySeason };
}
