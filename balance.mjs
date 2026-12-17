import { equip, start, step, bot, playable, classes } from "./sim.js";
const validate = process.argv.includes("--validate");
const results = classes.map(([name]) => ({
  name,
  w: 0,
  l: 0,
  tie: 0,
  dmg: 0,
  secs: 0,
}));
for (const i of playable)
  for (const j of playable)
    if (i !== j)
      for (let k = 0; k < 16; k++) {
        const s = equip(start(0, [i, j], Math.floor(k / 4)));
        s.seed += k * 23423 + (validate ? 71717 : 0);
        s.cats.forEach((c, m) => {
          c.x =
            (m ? 13 : -13) *
            Math.cos((((k % 4) + (validate ? 0.5 : 0)) * Math.PI) / 4);
          c.y =
            (m ? 13 : -13) *
            Math.sin((((k % 4) + (validate ? 0.5 : 0)) * Math.PI) / 4);
        });
        while (!s.end && s.t < 5401) step(s, [bot(s, 0), bot(s, 1)]);
        for (const [m, id] of [i, j].entries()) {
          const row = results[id];
          row[s.end === -1 ? "tie" : s.end === m + 1 ? "w" : "l"]++;
          row.dmg += s.cats[1 - m].taken;
          row.secs += s.t / 60;
        }
      }
for (let r of results) {
  const games = r.w + r.l + r.tie;
  r.winPct = +((100 * r.w) / games).toFixed(1);
  r.dmg = Math.round(r.dmg / games);
  r.secs = Math.round(r.secs / games);
}
console.table(playable.map((id) => results[id]));
