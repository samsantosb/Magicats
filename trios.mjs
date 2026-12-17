// Round robin of trios with one mage per role. Alternate sides and seasons.
import {
  builds,
  playable,
  classes,
  teamRoles,
  start,
  equip,
  step,
  bot,
} from "./sim.js";
const [tanks, damage, supports] = teamRoles.map((role) =>
  builds.flatMap((b, i) =>
    playable.includes(i) && b.role === role ? [i] : [],
  ),
);
const trios = tanks.flatMap((t) =>
  damage.flatMap((d) => supports.map((s) => [t, d, s])),
);
const records = classes.map(([name]) => ({
  name,
  wins: 0,
  games: 0,
  heal: 0,
  block: 0,
  damage: 0,
}));
const times = [];
let draws = 0;
for (const [i, x] of trios.entries())
  for (const [j, y] of trios.entries()) {
    if (i === j) continue;
    const ids = x.flatMap((id, k) => [id, y[k]]);
    const s = equip(start(4, ids, (i + j) % 4));
    while (!s.end)
      step(
        s,
        s.cats.map((_, k) => bot(s, k)),
      );
    times.push(s.t / 60);
    if (s.end < 0) draws++;
    for (const c of s.cats) {
      const row = records[c.skin];
      row.games++;
      if (c.team + 1 === s.end) row.wins++;
      row.heal += c.allyHealing;
      row.block += c.blocked;
      row.damage += c.dealt;
    }
  }
times.sort((a, b) => a - b);
console.log({ games: times.length, draws, median: times[times.length / 2] });
console.table(
  playable
    .map((id) => records[id])
    .map(({ name, games, wins, heal, block, damage }) => ({
      name,
      games,
      winPct: Math.round((wins * 1000) / games) / 10,
      heal: Math.round(heal / games),
      block: Math.round(block / games),
      damage: Math.round(damage / games),
    })),
);
