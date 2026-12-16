// A high-accuracy four-second combo against every other class. This measures
// a damage ceiling and escape options, not win rates. Run with node dark-burst.mjs.
import {
  start,
  equip,
  step,
  kits,
  rollCode,
  classes,
  ultimates,
} from "./sim.js";
const dark = 3;
function trial(enemy, distance, season, dodge, track) {
  const s = equip(start(0, [dark, enemy], season)),
    [c, t] = s.cats;
  c.x = -3;
  t.x = distance - 3;
  c.y = t.y = 0;
  for (let frame = 0; frame < ultimates[dark][4] && !s.end; frame++) {
    const code =
      frame === 0
        ? 10
        : !c.slots[2].lock && frame < 35
          ? kits[dark][2].code
          : !c.slots[1].lock
            ? kits[dark][1].code
            : 0;
    step(s, [
      [0, 0, t.x - c.x, track ? t.y - c.y : 0, code, -1],
      [
        0,
        dodge ? 1 : 0,
        0,
        1,
        dodge && [40, 124, 202].includes(frame) ? rollCode : 0,
      ],
    ]);
  }
  return 100 * (1 - t.hp / t.max);
}
for (const [dodge, track] of [
  [false, true],
  [true, true],
  [true, false],
]) {
  const loss = [];
  for (const enemy of classes.keys())
    if (enemy !== dark)
      for (const distance of [5, 8, 11])
        for (let season = 0; season < 4; season++)
          loss.push(trial(enemy, distance, season, dodge, track));
  console.log({
    dodge,
    track,
    kills: loss.filter((x) => x === 100).length,
    games: loss.length,
    meanHpLostPct: +(loss.reduce((a, b) => a + b) / loss.length).toFixed(2),
  });
}
