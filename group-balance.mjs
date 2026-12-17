import {
  equip,
  start,
  step,
  bot,
  playable,
  classes,
  modes,
  count,
} from "./sim.js";
function* lineups(size, roster = [], first = 0) {
  if (roster.length === size) {
    yield roster;
    return;
  }
  for (const i of playable)
    if (i >= first) yield* lineups(size, [...roster, i], i + 1);
}
// Every trio/quartet plays in all four seasons. For teams, cycle through
// all three possible partners. Rotate seats so no class always acts first.
for (const mode of [1, 2, 3]) {
  const results = classes.map(([name]) => ({ name, wins: 0, games: 0 }));
  let games = 0;
  for (const players of lineups(count(mode))) {
    const [a, b, c, d] = players;
    for (const roster of mode === 3
      ? [
          [a, b, c, d],
          [a, c, b, d],
          [a, b, d, c],
        ]
      : [players]) {
      for (let opening = 0; opening < 4; opening++)
        for (let seat = 0; seat < (mode === 3 ? 1 : players.length); seat++) {
          const shift = games++ % players.length;
          const ids = roster.slice(shift).concat(roster.slice(0, shift));
          const s = equip(start(mode, ids, opening));
          s.seed += games * 137;
          while (!s.end)
            step(
              s,
              ids.map((_, i) => bot(s, i)),
            );
          for (const cat of s.cats) {
            const row = results[cat.skin];
            row.games++;
            if (cat.team + 1 === s.end) row.wins++;
          }
        }
    }
  }
  console.log(modes[mode], games);
  console.table(
    playable
      .map((id) => results[id])
      .map((r) => ({ ...r, pct: +((100 * r.wins) / r.games).toFixed(1) })),
  );
}
