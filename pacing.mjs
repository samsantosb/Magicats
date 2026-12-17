// Deterministic stress test, not a model of human win rates.
// Rotate both starting sides, every pair of different mages and all seasons.
import {
  bot,
  classes,
  playable,
  equip,
  start,
  step,
  rollCode,
  pounceRange,
  reachFor,
} from "./sim.js";
import { wallOverlap } from "./geometry.js";
import { zones } from "./patterns.js";
const evasive = process.argv.includes("--dodge");
const aimLag = evasive || process.argv.includes("--aim-lag");
const extraRoll = evasive || process.argv.includes("--extra-roll");
const matchups = process.argv.includes("--matchups");
const standard = process.argv.includes("--standard");
const melee = (id) => pounceRange[id] > 0;
const names = classes.map(([name]) => name);
const records = names.map((name) => ({
  name,
  games: 0,
  wins: 0,
  alive: 0,
  casts: 0,
  basic: 0,
  rolls: 0,
  ult: 0,
}));
const results = [];
function threat(s, c, i) {
  const rival = s.cats[1 - i];
  if (
    melee(rival.skin) &&
    !melee(c.skin) &&
    Math.hypot(rival.x - c.x, rival.y - c.y) < 3.5 &&
    !rival.slots[0].lock
  )
    return true;
  for (const e of s.effects) {
    if (e.owner === i) continue;
    if (
      e.type === "tsunami" &&
      wallOverlap({ ...e, x: e.x + e.dx * 6, y: e.y + e.dy * 6 }, c)
    )
      return true;
    if (
      e.type === "sphere" &&
      Math.hypot(e.x + e.dx * 6 - c.x, e.y + e.dy * 6 - c.y) < e.size + 0.5
    )
      return true;
  }
  for (const p of s.shots) {
    if (p.i === i) continue;
    const dx = c.x - p.x,
      dy = c.y - p.y;
    const time = (p.dx * dx + p.dy * dy) / (p.dx ** 2 + p.dy ** 2);
    if (
      time > 1 &&
      time <= 8 &&
      Math.hypot(dx - time * p.dx, dy - time * p.dy) < 1.2
    )
      return true;
  }
  return s.effects.some(
    (e) =>
      e.owner !== i &&
      [
        "sun",
        "meteor",
        "crag",
        "garden",
        "blizzard",
        "rain",
        "void",
        "cyclone",
      ].includes(e.type) &&
      (e.total - e.life) % 24 === 10 &&
      zones(e, e.total - e.life + 8).some(
        (z) => Math.hypot(z.x - c.x, z.y - c.y) < z.size + 0.5,
      ),
  );
}
function input(s, i, history, seed) {
  const cmd = bot(s, i);
  const c = s.cats[i];
  if (!(aimLag || extraRoll) || !c.hp) return cmd;
  const [, , x, y, key] = cmd;
  // Read threats every six ticks. Sidestep perpendicular to the opponent.
  if (
    extraRoll &&
    (s.t + seed + i) % 6 === 0 &&
    !c.dodge &&
    !c.rollCD &&
    !c.freeze &&
    !c.snare &&
    !c.push &&
    Math.hypot(c.x, c.y) < 29 &&
    threat(s, c, i)
  ) {
    const side = (seed + i + Math.floor(s.t / 60)) % 2 ? 1 : -1;
    return [0, 0, side * y, -side * x, rollCode];
  }
  if (!aimLag || !key || key === 10 || key < 0 || cmd.length === 6) return cmd;
  // Aim at the last observed position 100 ms ago. A small angular offset
  // drifts at a fixed phase, so the same seed always produces the same replay.
  const old = history[0][1 - i],
    a = 0.075 * Math.sin(seed + i * 17 + s.t * 0.13);
  const dx = old.x - c.x,
    dy = old.y - c.y;
  return [
    cmd[0],
    cmd[1],
    dx * Math.cos(a) - dy * Math.sin(a),
    dy * Math.cos(a) + dx * Math.sin(a),
    key,
  ];
}
for (const a of playable)
  for (const b of playable)
    if (a !== b && (!matchups || melee(a) !== melee(b)))
      for (let k = 0; k < (standard ? 4 : 16); k++) {
        const s = equip(start(0, [a, b], standard ? k : Math.floor(k / 4)));
        const angle = (((k % 4) + 0.5) * Math.PI) / 4;
        if (!standard) {
          if (matchups)
            s.seed =
              317 + k * 23423 + (melee(a) ? a : b) * 100 + (melee(a) ? b : a);
          else s.seed += k * 23423 + 71717;
        }
        const seed = s.seed;
        if (!standard)
          s.cats.forEach((c, i) => {
            c.x = (i ? 13 : -13) * Math.cos(angle);
            c.y = (i ? 13 : -13) * Math.sin(angle);
          });
        let first,
          contact,
          rolls = 0;
        const history = [];
        while (!s.end) {
          if (aimLag) {
            history.push(s.cats.map(({ x, y }) => ({ x, y })));
            if (history.length > 7) history.shift();
          }
          const cmds = [input(s, 0, history, seed), input(s, 1, history, seed)];
          step(s, cmds);
          if (
            matchups &&
            !contact &&
            Math.hypot(s.cats[0].x - s.cats[1].x, s.cats[0].y - s.cats[1].y) <=
              reachFor(melee(a) ? a : b)
          )
            contact = s.t;

          for (const [i, c] of s.cats.entries()) {
            const row = records[c.skin];
            if (c.taken && first === undefined) first = s.t;
            if (c.hp) row.alive++;
            if (c.castTick !== s.t || c.action === "prepare") continue;
            if (cmds[i][4] === rollCode) {
              rolls++;
              row.rolls++;
              continue;
            }
            row.casts++;
            if (c.skill === 0) row.basic++;
            if (c.skill === 4) row.ult++;
          }
        }
        for (const c of s.cats) {
          const row = records[c.skin];
          row.games++;
          if (s.end === c.team + 1) row.wins++;
        }
        results.push({
          a,
          b,
          winner: s.end,
          contact,
          seconds: s.t / 60,
          combat: first == null ? null : (s.t - first) / 60,
          rolls,
        });
      }
const round = (n) => +n.toFixed(2);
const pct = (fn) => round((results.filter(fn).length * 100) / results.length);
const sum = (key) => records.reduce((n, r) => n + r[key], 0);
const distribution = (key) => {
  const data = results
    .map((g) => g[key])
    .filter((n) => n !== null)
    .sort((a, b) => a - b);
  return [0.1, 0.5, 0.9].map((q) => round(data[Math.floor(q * data.length)]));
};
console.log(
  JSON.stringify({
    extraRoll,
    aimLag,
    games: results.length,
    durationP10P50P90: distribution("seconds"),
    combatP10P50P90: distribution("combat"),
    below8Pct: pct((g) => g.seconds < 8),
    above30Pct: pct((g) => g.seconds > 30),
    tiesPct: pct((g) => g.winner === -1),
    withRollPct: pct((g) => g.rolls > 0),
    castsPerSec: round((sum("casts") * 60) / sum("alive")),
    basicPerSec: round((sum("basic") * 60) / sum("alive")),
  }),
);
console.table(
  playable
    .map((id) => records[id])
    .map((r) => ({
      mage: r.name,
      winPct: round((100 * r.wins) / r.games),
      castsPerSec: round((60 * r.casts) / r.alive),
      rollsPerGame: round(r.rolls / r.games),
      ultsPerGame: round(r.ult / r.games),
    })),
);

if (matchups) {
  const rows = results.map((g) => ({
    m: melee(g.a) ? g.a : g.b,
    r: melee(g.a) ? g.b : g.a,
    won: g.winner === (melee(g.a) ? 1 : 2),
    contact: g.contact,
  }));
  const rate = (games) =>
    round((100 * games.filter((x) => x.won).length) / games.length);
  const close = rows.filter((x) => x.contact);
  console.log({
    standard,
    extraRoll,
    aimLag,
    meleeWinPct: rate(rows),
    inReach: close.length,
    secondsToReach: round(
      close.reduce((sum, x) => sum + x.contact, 0) / close.length / 60,
    ),
  });
  console.table(
    names.flatMap((name, i) =>
      melee(i)
        ? [
            {
              name,
              ...Object.fromEntries(
                names.flatMap((enemy, j) =>
                  melee(j) || !playable.includes(j)
                    ? []
                    : [
                        [
                          enemy,
                          rate(rows.filter((x) => x.m === i && x.r === j)),
                        ],
                      ],
                ),
              ),
              overall: rate(rows.filter((x) => x.m === i)),
            },
          ]
        : [],
    ),
  );
}
