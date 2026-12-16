import {
  wallOverlap,
  resolveWalls,
  wallShape,
  wallEntry,
  arenaRadius,
  trunks,
  separate,
  steer,
  bodyRadius,
  delivery,
  clearDistance,
  directedHit,
  firstContact,
  fanAngles,
  shotTypes,
  shotRadius,
} from "./geometry.js";
import { hybrids, zones, contactZones } from "./patterns.js";
export const elements = [
  "Gelo",
  "Raio",
  "Luz",
  "Fogo",
  "Sombra",
  "Folha",
  "Pedra",
  "Água",
  "Ar",
  "Sangue",
];
export const colors = [
  "#70eaff",
  "#f7d458",
  "#fff5ce",
  "#ff784d",
  "#d399ff",
  "#87e686",
  "#c6b5ff",
  "#63baff",
  "#b5ffe5",
  "#ff486a",
];

export const affinity = [7, 3, 2, 4, 8, 6, 5, 9, 0];
export const stab = (skin, ids) => (ids.includes(affinity[skin]) ? 1.15 : 1);
export const seasons = [
  ["✿ Primavera", [5, 2], "#ffd6df"],
  ["☀ Verão", [3, 1], "#ffdb7a"],
  ["❧ Outono", [6, 4, 8], "#ffab70"],
  ["❄ Inverno", [0, 7], "#b1ecff"],
];
export const seasonTicks = 1350;
export const seasonAt = (t, opening = 0) =>
  (Math.floor(t / seasonTicks) + opening) % 4;
export const seasonBoost = (season, ids) =>
  seasons[season][1].some((id) => ids.includes(id)) ? 1.12 : 1;
export const builds = [
  {
    hp: 216,
    def: 14,
    speed: 94,
    power: 101,
    basic: 3,
    rite: 333,
  },
  {
    hp: 217,
    def: 4,
    speed: 103,
    power: 109,
    basic: 1,
    rite: 111,
  },
  {
    hp: 233,
    def: 10,
    speed: 98,
    power: 96,
    basic: 1,
    rite: 111,
  },
  {
    hp: 181,
    def: 6,
    speed: 100,
    power: 106,
    basic: 1,
    rite: 111,
  },
  {
    hp: 209,
    def: 8,
    speed: 110,
    power: 108,
    basic: 4,
    rite: 444,
  },
  {
    hp: 231,
    def: 12,
    speed: 93,
    power: 90,
    basic: 4,
    rite: 444,
  },
  { hp: 209, def: 6, speed: 102, power: 100, basic: 1, rite: 111 },
  { hp: 251, def: 9, speed: 118, power: 102, basic: 1, rite: 111 },
  { hp: 208, def: 13, speed: 95, power: 96, basic: 1, rite: 111 },
];
export const allowed = (skin, code) =>
  !!builds[skin] && /^-?[1-4]{1,3}$/.test(code);
export const passives = [
  [
    "Correnteza",
    "Água reduz a velocidade dos rivais. A chuva de marés cura aliados.",
  ],
  ["Brasa viva", "Acertos em alvos em chamas causam +1 de dano."],
  ["Aurora", "Toda cura de luz restaura mais 4 HP."],
  [
    "Pacto lunar",
    "Acertos reduzem a recarga de M2 e E em 0,5 s uma vez por segundo.",
  ],
  ["Patas leves", "Corre 25% mais rápido por 1 s após usar M2 ou E."],
  ["Basalto", "Recebe 6 pontos extras de proteção ao criar uma égide."],
  [
    "Fotossíntese",
    "Cura 3 HP ao acertar com folha, uma vez por segundo, exceto no feixe solar.",
  ],
  ["Sede rubra", "Recupera 25% do dano que causa."],
  ["Pelagem polar", "Frio e congelamento duram metade do tempo em você."],
];
export const techniques = [
  ["Surf", "Mergulhe pela crista do tsunami para ganhar 15 de escudo."],
  ["Forja", "Atravesse a cortina com o bólido para dobrar seu dano."],
  [
    "Dueto",
    "A Lanterna estende a Cura a aliados distantes. As duas áreas não acumulam.",
  ],
  ["Eclipse", "Acerte o feixe até 2 s após a Marca para detoná-la."],
  ["Asa livre", "Salte pelo ciclone para recuperar o salto uma vez."],
  ["Fortaleza", "Cada malho que acerta sob a égide recompõe 4 de escudo."],
  ["Florada", "Ao atingir o jardim, o broto cria uma flor que cura aliados."],
  ["Faro", "A presa contra um rival abaixo de meia vida recupera a caçada."],
  ["Geada", "Dois orbes em 2 s preparam o leque para congelar o rival."],
];
export const charms = [
  ["Rubi", "Dano direto +30%", "#ff6959"],
  ["Safira", "Recarga −30%", "#56dbff"],
  ["Âmbar", "Alcance e área +25%", "#ffe46c"],
  ["Coração", "Cura 30 HP", "#ff6283"],
  ["Jade", "Movimento +25%", "#5affb0"],
  ["Ametista", "Dano recebido −30%", "#db93ff"],
  ["Pérola", "Regenera 4 HP/s", "#fff9d6"],
  ["Lua cheia", "Todas as habilidades prontas", "#fff4ab"],
  ["Fagulha", "Habilidades prontas", "#9bfff4"],
];
export function practice(skin) {
  const s = start(0, [skin, 0]);
  s.practice = true;
  s.shrines = [];
  Object.assign(s.cats[0], { x: -5, y: 0 });
  Object.assign(s.cats[1], {
    x: 2,
    y: 0,
    dummy: true,
    hp: 100,
    max: 100,
    def: 0,
  });
  return s;
}
// Scoring and the impact cue use actual HP lost, after shields and resistance.
// The simulation owns these counters so corrections cannot double count.
function impact(t, kind, amount, source) {
  if (kind === "damage") {
    // Copy on write: older rollback snapshots must keep the previous list.
    t.numbers = [
      ...(t.numbers || []).filter((n) => t.tick - n.tick < 53).slice(-11),
      { tick: t.tick, amount, seq: t.hits, source: source?.seat },
    ];
    t.impactDamage = amount;
    t.impactAt = t.tick;
    t.impactX = t.x;
    t.impactY = t.y;
    t.impactAngle = source ? Math.atan2(t.x - source.x, t.y - source.y) : 0;
    t.impactColor = source ? colors[affinity[source.skin]] : "#ffc580";
  } else {
    t.blockAt = t.tick;
    t.blockKind = kind;
    t.blockAmount = amount;
  }
}
function hurt(t, damage, source) {
  if (t.buff === 5) damage = Math.max(1, Math.round(damage * 0.7));
  const dealt = t.dummy ? damage : Math.min(t.hp, damage);
  t.hp = Math.max(0, t.hp - dealt);
  if (t.armor) {
    t.armor = Math.max(0, t.armor - dealt);
    if (!t.armor) {
      t.max = builds[t.skin].hp;
      t.hp = Math.min(t.max, t.hp);
      t.shatter = 28;
    }
  }
  if (t.dummy && t.hp === 0) {
    t.hp = t.max;
    signal(t, "HP reiniciado");
  }
  t.taken += dealt;
  if (dealt) {
    impact(t, "damage", dealt, source);
    if (source && source.team !== t.team) {
      source.dealt += dealt;
      source.damageSince ??= t.tick;
    }
  }
  t.lastDamage = dealt;
  t.hits++;
  t.hit = 8;
  return dealt;
}
export function safeRadius(s) {
  return s.practice
    ? radius
    : Math.max(2, radius - (34 * Math.max(0, s.t - 3600)) / 1740);
}
function spawn(s) {
  if (!s.practice && s.t === 1800)
    s.items.push({ kind: 7, x: 0, y: 0, ready: 2100, expires: 3300 });
  if (!s.practice && s.t >= 3600)
    s.items = s.items.filter((d) => Math.hypot(d.x, d.y) < safeRadius(s));

  s.items = s.items.filter((d) => d.expires > s.t);
  if (s.t === s.nextHeart) {
    const a = ((s.seed % 360) * Math.PI) / 180;
    s.items.push({
      x: 8 * Math.cos(a),
      y: 8 * Math.sin(a),
      kind: 3,
      ready: s.t + 90,
      expires: s.t + 690,
    });
    s.nextHeart += 1020 + (s.seed % 670);
  }
  if (s.t !== s.nextDrop) return;
  // The roll is part of the rollback snapshot, shared by every peer.
  const roll = () => (s.seed = (s.seed * 16807) % 2147483647) / 2147483647;
  const a = roll() * Math.PI * 2,
    d = 6 + roll() * 7;
  s.items.push({
    x: Math.cos(a) * d,
    y: Math.sin(a) * d,
    kind: [0, 1, 2, 4, 5, 6][Math.floor(roll() * 6)],
    ready: s.t + 120,
    expires: s.t + 660,
  });
  for (const tree of trunks) separate(s.items.at(-1), tree, 1.4);
  s.nextDrop += 1140 + Math.floor(roll() * 600);
}
function collect(s, c) {
  if (c.buff === 6 && c.buffTime % 60 === 0) c.hp = Math.min(c.max, c.hp + 4);
  if (c.buffTime && !--c.buffTime) c.buff = -1;
  for (const drop of [...s.items]) {
    if (s.t < drop.ready || Math.hypot(c.x - drop.x, c.y - drop.y) > 1.15)
      continue;
    if (drop.kind === 7 || drop.kind === 8) {
      if (drop.kind === 7) c.ultimate = 0;
      if (!c.fixed) c.cd = 0;
      else c.chain = 0;
      for (const slot of c.slots) {
        slot.uses = [];
        slot.lock = 0;
      }
      if (drop.kind === 7) c.moon = 120;
      else {
        c.reaction = "Fagulha";
        c.reactionTime = 40;
      }
    } else if (drop.kind === 3) {
      if (c.hp === c.max) continue;
      c.hp = Math.min(c.max, c.hp + 30);
    } else {
      c.buff = drop.kind;
      c.buffTime = 600;
    }
    c.pickups++;
    s.items.splice(s.items.indexOf(drop), 1);
    effect(s, c, { color: charms[drop.kind][2] }, "heal", 1.8, 24);
  }
}
export const classes = [
  ["Blue", "#398ac6", "#99cbea", [0, 1, 7, 6]],
  ["Red", "#bf4939", "#fc9953", [3, 1, 7, 8]],
  ["White", "#f6e7c8", "#fffbef", [2, 0, 7, 6]],
  ["Dark", "#654793", "#51456b", [4, 1, 3, 0]],
  ["Wind", "#398669", "#edb77c", [5, 2, 7, 8]],
  ["Terra", "#ac693e", "#dab983", [5, 3, 7, 6]],
  ["Forest", "#277462", "#ffd9b5", [5, 2, 6, 7]],
  ["Blood", "#a41e4b", "#46334b", [9, 1, 3, 8]],
  ["Ice", "#64bfd5", "#e4f6ff", [0, 1, 7, 6]],
];
export const modes = ["1v1", "FFA · 3", "FFA · 4", "2v2"];
export const count = (m) => [2, 3, 4, 4][m];
export const idle = [0, 0, 0, 0, 0];
export const radius = arenaRadius;
export const captureTicks = 120,
  shrineRadius = 4.7;
function capture(s) {
  for (const a of s.shrines) {
    const teams = new Set(
      s.cats
        .filter((c) => c.hp && Math.hypot(c.x - a.x, c.y - a.y) <= shrineRadius)
        .map((c) => c.team),
    );
    a.contested = teams.size > 1;
    if (a.contested) continue;
    const [team] = teams;
    if (team === undefined || team === a.owner) {
      a.progress = Math.max(0, a.progress - 2);
      continue;
    }
    if (a.challenger !== team) {
      a.challenger = team;
      a.progress = 0;
    }
    if (++a.progress >= captureTicks) {
      a.owner = team;
      a.progress = 0;
    }
  }
  for (const c of s.cats)
    c.shrines = s.shrines.filter(
      (a) => a.owner === c.team && !a.contested,
    ).length;
}

const opposite = { 0: 3, 3: 0, 2: 4, 4: 2 };
export function combine(skin, queue, key) {
  if (!/^[1-4]$/.test(key) || !allowed(skin, key)) return queue;
  const ids = classes[skin][3];
  const cancel = [...queue].findLastIndex(
    (k) => ids[k - 1] === opposite[ids[key - 1]],
  );
  if (cancel >= 0) return queue.slice(0, cancel) + queue.slice(cancel + 1);
  return queue.length < 3 ? queue + key : queue;
}
export function start(mode, skins, opening = 0) {
  return {
    t: 0,
    mode,
    opening,
    items: [],
    shrines: [
      [0, -25.25],
      [-21.55, 7.3],
      [21.2, 7.3],
    ].map(([x, y]) => ({
      x,
      y,
      owner: -1,
      challenger: -1,
      progress: 0,
      contested: false,
    })),
    nextHeart: 480,
    nextDrop: 720,
    seed: skins.reduce((a, b) => a * 7 + b + 1, mode + 17),
    shots: [],
    effects: [],
    cats: skins.map((skin, i) => {
      const a = (Math.PI * 2 * i) / skins.length + Math.PI;
      return {
        skin,
        seat: i,
        x: 13 * Math.cos(a),
        y: 13 * Math.sin(a),
        team: mode === 3 ? i % 2 : i,
        slots: Array.from({ length: 4 }, () => ({ uses: [], lock: 0 })),
        ultimate: 0,
        pickups: 0,
        form: 0,
        armor: 0,
        weather: 0,
        stormDrag: false,
        scorched: false,
        hp: builds[skin].hp,
        max: builds[skin].hp,
        def: builds[skin].def,
        haste: 0,
        dodge: 0,
        rollCD: 0,
        rolling: 0,
        taken: 0,
        dealt: 0,
        absorbed: 0,
        hits: 0,
        buff: -1,
        buffTime: 0,
        proc: 0,
        cd: 0,
        slow: 0,
        confuse: 0,
        clarity: 0,
        shrines: 0,
        hit: 0,
        wet: 0,
        freeze: 0,
        burn: 0,
        ward: 0,
        guard: 0,
        resist: [],
        angle: Math.atan2(-Math.cos(a), -Math.sin(a)),
      };
    }),
  };
}
export const areas = [
  ...Object.values(hybrids).map(([type]) => type),
  "blizzard",
  "carmine",
  "storm",
  "sun",
  "meteor",
  "void",
  "garden",
  "crag",
  "rain",
  "cyclone",
  "sphere",
];
export function aim(x, y, ax, ay, scale = 1) {
  const angle = Math.atan2(ax, ay),
    d = Math.min(17.5 * scale, Math.hypot(ax, ay));
  x += Math.sin(angle) * d;
  y += Math.cos(angle) * d;
  const k = Math.max(1, Math.hypot(x, y) / radius);
  return { x: x / k, y: y / k };
}
export const ultimates = [
  [
    "Cortejo das carpas",
    31,
    "Solta um tsunami e recupera o mergulho. Chuva por 7 s cura 6 HP/s, desacelera rivais e dá +25% à água.",
    "#82ebff",
    420,
  ],
  [
    "Festival das brasas",
    33,
    "Cometas caem na mira. Por 6 s, o sol queima os rivais e reduz a defesa deles em 20%.",
    "#ff9948",
    360,
  ],
  [
    "Asas da aurora",
    32,
    "Cura 18 HP em volta. Por 4 s, drena 20% do dano e reduz novas recargas de M2 e E em 60%. E não reinicia.",
    "#ffea96",
    240,
  ],
  [
    "Eclipse duplo",
    29,
    "Abre um vórtice na mira. Por 2 s, +45% de dano e −75% na recarga das habilidades.",
    "#eb83ff",
    120,
  ],
  [
    "Dança das garças",
    30,
    "Invoca um ciclone. Por 6 s, fortalece o vento e atrasa movimento e recargas rivais. Rolagem a cada 0,5 s.",
    "#aaffce",
    360,
  ],
  [
    "Guardião de âmbar",
    30,
    "Ergue uma falha na mira e ganha 65 HP de armadura. Até quebrar, o malho esmaga em arco.",
    "#ffbe61",
    0,
  ],
  [
    "Jardim celeste",
    31,
    "Faz um jardim curativo aos seus pés. Guie o feixe de pétalas por 4 s para drenar 30% do dano.",
    "#ffda81",
    240,
  ],
  [
    "Lua da caçada",
    29,
    "Salto pronto, velocidade +18% e dreno de 55% por 5 s. Cada garra certeira recupera 0,5 s do salto.",
    "#ff5472",
    300,
  ],
  [
    "Inverno de vidro",
    32,
    "Congela ao redor por 0,8 s e ganha 30 de escudo. Após 5 s, um segundo anel congela de novo.",
    "#bdf7ff",
    300,
  ],
];
// 1 point of special recovery removes one second from a 37 s baseline.
export const specialScore = (skin) => 37 - ultimates[skin][1];
export const specialTypes = [
  "monsoon",
  "solstice",
  "angel",
  "demon",
  "gale",
  "colossus",
  "bloom",
  "crimson",
  "winter",
];
export const rollCode = 30,
  rollDistance = 6.6,
  airDistance = 7.5,
  rollTicks = 15,
  rollCooldown = 60;
export const meleeCode = 20,
  meleeCore = 3.8,
  meleeReach = 4.7,
  meleeHalfAngle = 1.1;
export const transformed = (c) => !!c.form && (c.skin === 2 || c.skin === 3);
function special(s, c, i, ax, ay) {
  if (c.fixed) {
    const id = c.skin;
    const field = [
      "tsunami",
      "meteor",
      "heal",
      "void",
      "cyclone",
      "crag",
      "garden",
    ][id];
    if (field) {
      const element = affinity[id];
      launch(
        s,
        c,
        i,
        {
          type: field,
          ids: [element],
          color: colors[element],
          range: 5.2,
          damage: 18,
          healing: 18,
        },
        id === 6 ? 0 : ax,
        id === 6 ? 0 : ay,
      );
    }
    if (id === 0) c.slots[2].lock = 0;
    if (id === 4) c.rollCD = 0;
  }
  const [, seconds, , color, duration] = ultimates[c.skin];
  c.skill = 4;
  c.ultimate = seconds * 60;
  c.form = duration;
  c.castTick = s.t;
  c.casting = 19;
  c.glow = color;
  c.action = specialTypes[c.skin];
  if (c.skin === 5) {
    if (c.fixed) c.slots[0].lock = 0;
    c.armor = 65;
    c.hp += 65;
    c.max += 65;
    c.cd = 0;
  }
  if (transformed(c)) {
    c.cd = 0;
    for (const slot of c.slots) {
      if (c.fixed && c.skin === 2 && slot === c.slots[2]) continue;
      slot.lock = 0;
      slot.uses = [];
    }
  }
  if (c.skin === 7) {
    c.haste = duration;
    c.slots[2].lock = 0;
  }
  if (c.skin === 8) {
    c.guard = 30;
    c.ward = duration;
    c.resist = [0, 7];
    c.wardColor = color;
    frostPulse(s, c, true);
  }
  if (c.skin === 6) c.beamAngle = c.angle;
}
function frostPulse(s, c, first) {
  const ice = { ids: [0], damage: first ? 14 : 5, color: colors[0] };
  effect(s, c, ice, "nova", 5, 30);
  for (const t of s.cats) {
    const dx = t.x - c.x,
      dy = t.y - c.y,
      d = Math.hypot(dx, dy);
    if (
      t.team === c.team ||
      !t.hp ||
      t.dodge ||
      d > 5 ||
      clearDistance(s, c, Math.atan2(dx, dy), d) < d
    )
      continue;
    hit(c, t, ice);
    if (first) t.freeze = t.skin === 8 ? 24 : 48;
  }
}
// FFA only. Protection against two nearby attackers persists for two seconds.
const instinctDefense = {
  1: { 0: 18, 1: 4, 2: 15, 3: 46, 5: 42, 7: 54, 8: 18 },
  2: { 0: 23, 1: 3, 2: 10, 3: 49, 5: 23, 7: 31, 8: 19 },
};
// Snapshot global modifiers once per tick. Multiple copies do not stack.
function climate(s) {
  let mask = 0;
  for (const c of s.cats) {
    if (c.fixed && c.skin === 8 && c.form === 1 && c.hp) frostPulse(s, c, true);
    if (c.form && !--c.form && c.skin === 3)
      c.slots[0].uses = c.slots[0].uses.slice(-(heatLimit - 1));
    if (!c.hp) c.form = 0;
    if (c.form && [0, 1, 4].includes(c.skin)) mask |= 1 << c.skin;
  }
  for (const c of s.cats) {
    c.season = seasonAt(s.t, s.opening);
    // In teams, adverse weather only comes from opposing mages.
    const hostile =
      c.fixed && s.mode === 3
        ? s.cats.reduce(
            (m, r) =>
              r.team !== c.team && r.form && [0, 1, 4].includes(r.skin)
                ? m | (1 << r.skin)
                : m,
            0,
          )
        : mask;
    c.weather = mask;
    c.stormDrag = !!(hostile & 16) && c.skin !== 4;
    c.scorched = !!(hostile & 2) && !(c.skin === 1 && c.form);
    c.drizzle = !!(hostile & 1) && !(c.skin === 0 && c.form);
    // Frontliners can close a gap when two independent opponents surround them.
    if (
      c.fixed &&
      (s.mode === 1 || s.mode === 2) &&
      instinctDefense[s.mode][c.skin]
    ) {
      const crowded =
        s.cats.filter(
          (t) =>
            t.hp && t.team !== c.team && Math.hypot(t.x - c.x, t.y - c.y) < 12,
        ).length >= 2;
      c.instinctTicks = crowded ? 120 : Math.max(0, (c.instinctTicks || 0) - 1);
      c.instinct = c.instinctTicks ? instinctDefense[s.mode][c.skin] : 0;
      if (c.instinct && [5, 7].includes(c.skin) && c.slots[2].lock)
        c.slots[2].lock--;
    }
    if (!c.hp) continue;
    if (c.skin === 8 && c.form && c.form % 60 === 0) frostPulse(s, c, false);
    if (c.drizzle) c.slow = Math.max(c.slow, 2);
    if (c.skin === 0 && c.form && c.form % 60 === 59) restore(c, 6);
    if (c.scorched) {
      c.burn = Math.max(c.burn, 3);
      if (s.t % 30 === 0) {
        hurt(
          c,
          c.fixed ? 2 : 3,
          s.cats.find((b) => b.skin === 1 && b.form && b.team !== c.team),
        );
        c.tint = "#ff8041";
      }
    }
  }
}
function natureBeam(s, c, ax, ay) {
  const desired = ax || ay ? Math.atan2(ax, ay) : c.beamAngle;
  const delta = desired - c.beamAngle;
  c.beamAngle += Math.max(
    -0.09,
    Math.min(0.09, Math.atan2(Math.sin(delta), Math.cos(delta))),
  );
  c.angle = c.beamAngle;
  if (c.form > 216 || c.form % 16 !== 0) return;
  const dx = Math.sin(c.angle),
    dy = Math.cos(c.angle);
  for (const t of s.cats) {
    const x = t.x - c.x,
      y = t.y - c.y;
    if (x * dx + y * dy >= 0 && Math.abs(x * dy - y * dx) <= 1.35)
      hit(c, t, { ids: c.fixed ? [5] : [5, 2], damage: 4, beam: true });
  }
}
// A committed approach. Aim is sampled once and the strike checks contact
// only on landing, so a sidestep, roll or interruption can beat it.
export const pounceRange = [0, 0, 0, 0, 0, 8.5, 0, 9.5, 0];
function pounce(s, c, i, ax, ay) {
  const reach = pounceRange[c.skin];
  if (
    !reach ||
    c.pounceCD ||
    c.glide ||
    c.dodge ||
    c.snare ||
    c.push ||
    !(ax || ay)
  )
    return false;
  let best = Infinity,
    angle,
    distance;
  for (const t of s.cats) {
    if (!t.hp || t.team === c.team || t.dodge) continue;
    const x = t.x - c.x,
      y = t.y - c.y,
      d = Math.hypot(x, y);
    if (d > reach || x * ax + y * ay < 0.94 * d * Math.hypot(ax, ay)) continue;
    const score = Math.hypot(x - ax, y - ay);
    if (score >= best || !canMark(s, c, t, reach)) continue;
    if (
      s.effects.some(
        (w) => w.type === "wall" && wallEntry(w, c, x, y, bodyRadius) <= 1,
      )
    )
      continue;
    best = score;
    angle = Math.atan2(x, y);
    distance = d;
  }
  if (!distance || distance <= meleeReach) return false;
  c.angle = angle;
  c.pouncing = true;
  c.pounceCD = c.skin === 5 ? 240 : 180;
  c.glide = c.cd = c.recovery = 10;
  c.glideX = (Math.sin(angle) * (distance - 1.85)) / c.glide;
  c.glideY = (Math.cos(angle) * (distance - 1.85)) / c.glide;
  signal(c, "Bote");
  effect(
    s,
    c,
    { color: classes[c.skin][1], ids: [affinity[c.skin]] },
    "dash",
    2,
    12,
  );
  s.effects.at(-1).owner = i;
  return true;
}
function strikeWall(s, c) {
  if (!c.fixed || c.skin !== 5) return;
  const dx = Math.sin(c.angle),
    dy = Math.cos(c.angle);
  const reach = clearDistance(s, c, c.angle, meleeReach);
  for (const w of s.effects) {
    if (w.type !== "wall" || w.builder !== c.seat || w.resonated) continue;
    const d = wallEntry(w, c, dx, dy);
    if (d > reach) continue;
    w.resonated = true;
    effect(
      s,
      { x: c.x + dx * d, y: c.y + dy * d, angle: c.angle },
      w,
      "tremor",
      3.2,
      32,
    );
    s.effects.at(-1).owner = c.seat;
    signal(c, "Ressonância");
    break;
  }
}
function crush(s, c) {
  strikeWall(s, c);
  c.action = "crush";
  c.castTick = s.t;
  c.casting = 19;
  c.cd = 44;
  c.glow = "#ffae49";
  effect(s, c, { color: c.glow }, "crush", meleeReach, 24);
  const dx = Math.sin(c.angle),
    dy = Math.cos(c.angle);
  for (const t of s.cats) {
    const x = t.x - c.x,
      y = t.y - c.y,
      d = Math.hypot(x, y);
    if (
      d <= meleeReach &&
      x * dx + y * dy >= Math.cos(meleeHalfAngle) * d &&
      clearDistance(s, c, Math.atan2(x, y), d) >= d
    )
      hit(c, t, {
        ids: [6],
        basic: !!c.fixed,
        damage: c.fixed ? (d > meleeCore ? 16 : 26) : 50,
      });
  }
}

function restore(t, amount) {
  const healed = Math.min(t.max - t.hp, amount);
  if (healed <= 0 || !t.hp) return;
  t.hp += healed;
  t.healAmount = healed;
  t.healTime = 24;
}
function pulse(s, e) {
  const age = e.total - e.life,
    owner = s.cats[e.owner];
  if (e.type === "sphere" && !e.anchored) {
    e.x += e.dx;
    e.y += e.dy;
    if (stopMissile(s, owner, e) || Math.hypot(e.x, e.y) > radius + 1) {
      e.life = 1;
      return;
    }
  }
  if (e.anchorTick && age >= e.anchorTick) {
    if (!e.anchored) {
      e.anchored = true;
      e.dx = e.dy = 0;
      e.life = 61;
      e.total = age + e.life;
    }
    if ((age - e.anchorTick) % 30 !== 0) return;
  }
  if (e.type !== "sphere" && e.type !== "void" && age % 24 !== 18) return;
  const patches = contactZones(e, age);
  for (const t of s.cats) {
    if (!t.hp) continue;
    const dx = e.x - t.x,
      dy = e.y - t.y,
      d = Math.hypot(dx, dy);
    if (!patches.some((z) => Math.hypot(z.x - t.x, z.y - t.y) <= z.size))
      continue;
    if (t.team === owner.team) {
      if (
        e.type === "sphere" &&
        e.ids.includes(2) &&
        (e.anchored || e.life % 12 === 0)
      )
        restore(t, e.anchored ? 4 : 6);

      if (e.type !== "sphere" && age % 24 === 18) {
        if (e.ids.includes(2)) {
          restore(t, e.sky ? 4 : 5 + (owner.skin === 2 ? 4 : 0));
          t.confuse = 0;
        }
        if (e.ids.includes(7)) {
          t.burn = 0;
          if (owner.fixed && owner.skin === 0) restore(t, 5);
        }
        if (owner.fixed && owner.skin === 6 && e.type === "garden")
          restore(t, 3);
      }
      continue;
    }
    if (!t.dummy && !t.dodge && e.type === "void" && d > 0.25) {
      t.x += (dx * 0.088) / d;
      t.y += (dy * 0.088) / d;
    }
    if (e.type === "sphere") {
      if (intercept(s, owner.team, e, -dx, -dy)) continue;
      if (!e.lastPulse) e.lastPulse = {};
      const id = s.cats.indexOf(t);
      if (e.lastPulse[id] === undefined || s.t - e.lastPulse[id] >= 12) {
        hit(owner, t, { ids: e.ids, damage: e.anchored ? 6 : 8 });
        e.lastPulse[id] = s.t;
      }
      continue;
    }
    if (age % 24 !== 18) continue;
    if (e.type === "cyclone" && !t.dummy && !t.dodge) {
      t.push = 8;
      t.vx = -dx * 0.12;
      t.vy = -dy * 0.12;
    }
    if (e.type === "crag" && !t.dodge) t.slow = 36;
    hit(owner, t, {
      ids: e.ids,
      damage:
        {
          carmine: 8,
          storm: 8,
          crag: 7,
          cyclone: 6,
          meteor: e.sky ? 7 : 10,
          sun: 5,
          garden: 7,
          void: 6,
          rain: 5,
          blizzard: 7,
        }[e.type] ?? 9,
    });
    if (e.type === "garden" && !t.dodge) t.freeze = 7;
  }
}

// The repeated ingredient determines delivery. Exact three-way recipes override it.
const doubles = [
  ["shards", "Leque de agulhas"],
  ["chain", "Arco em cadeia"],
  ["sphere", "Sol peregrino"],
  ["fireball", "Bola de fogo"],
  ["sphere", "Esfera espectral"],
  ["root", "Fruto espinhoso"],
  ["wall", "Bastião"],
  ["cone", "Onda de maré"],
  ["gust", "Vendaval"],
  ["sphere", "Lua rubra"],
];

const fields = [
  ["blizzard", "Nevasca lunar"],
  ["storm", "Tempestade elétrica"],
  ["sun", "Santuário solar"],
  ["meteor", "Chuva de cometas"],
  ["void", "Buraco negro"],
  ["garden", "Jardim de espinhos"],
  ["crag", "Terremoto"],
  ["rain", "Chuva de marés"],
  ["cyclone", "Ciclone"],
  ["void", "Poço rubro"],
];
const reactions = {
  "01": ["bolt", "Raio glacial"],
  "02": ["beam", "Aurora gelada"],
  "04": ["beam", "Frio espectral"],
  "06": ["wall", "Muralha de gelo"],
  "07": ["shards", "Estilhaços"],
  13: ["bolt", "Plasma"],
  14: ["bolt", "Raio sombrio"],
  16: ["wall", "Muralha elétrica"],
  17: ["bolt", "Descarga"],
  18: ["gust", "Vendaval elétrico"],
  25: ["root", "Brotos de luz"],
  26: ["wall", "Muralha solar"],
  27: ["beam", "Fonte de luz"],
  28: ["gust", "Brisa vital"],
  34: ["beam", "Fogo espectral"],
  35: ["root", "Sementes de brasa"],
  36: ["wall", "Muralha de magma"],
  37: ["steam", "Vapor"],
  38: ["gust", "Sopro de fogo"],
  46: ["wall", "Muralha sombria"],
  47: ["beam", "Maré sombria"],
  56: ["wall", "Muralha de raízes"],
  57: ["root", "Raízes da maré"],
  58: ["gust", "Rajada de folhas"],
  67: ["wall", "Muralha de lama"],
  78: ["gust", "Rajada de chuva"],
};
const marks = [
  "Agulha boreal",
  "Fagulha real",
  "Lança da aurora",
  "Corvo astral",
  "Andorinha",
  "Semente de lava",
  "Beija-flor",
  "Presa",
  "Geada",
];
export function canMark(s, c, t, range) {
  if (!t?.hp || t.team === c.team || t.dodge) return false;
  const x = t.x - c.x,
    y = t.y - c.y,
    d = Math.hypot(x, y);
  return (
    d <= range * (c.buff === 2 ? 1.25 : 1) &&
    clearDistance(s, c, Math.atan2(x, y), d) >= d
  );
}
// An unqueued stone attack and an explicit 4 share the same heat slot.
// The wire code preserves the distinction during rollback.
const stoneCode = 40;
export const primaryCode = (skin) =>
  skin === 5 ? stoneCode : builds[skin].basic;
// Each row is a fixed loadout. Codes select existing spell physics and art,
// never a sequence of keys. The network only accepts the equipped moves.
export const kits = [
  [
    [
      3,
      "Maré",
      0.7,
      7,
      "Desacelera. Mire na crista para virar o Tsunami uma vez",
    ],
    [23, "Tsunami", 5, 7, "Onda larga que empurra e molha cada rival uma vez"],
    [
      -3,
      "Mergulho",
      6,
      7,
      "Guie a curva com WASD. Apaga fogo e remove lentidão",
    ],
  ],
  [
    [1, "Chama", 0.65, 3, "Incendeia em cone. Empurra sua Cortina para frente"],
    [
      11,
      "Bólido",
      3.5,
      3,
      "Explode no impacto. Segure para trás ao disparar para recuar",
    ],
    [111, "Cortina", 8, 3, "Parede de fogo que repele e queima quem encostar"],
  ],
  [
    [
      1,
      "Luz",
      0.7,
      2,
      "Mire na Lanterna parada. A luz desvia até outro rival ou dá escudo ao acertar",
    ],
    [11, "Lanterna", 4.5, 2, "Para na mira, pulsa luz e retransmite a Cura"],
    [
      -1,
      "Cura",
      7.5,
      2,
      "Cura e acelera. Ande em direção à Lanterna parada para voar até ela (até 5 m)",
    ],
  ],
  [
    [
      1,
      "Sombra",
      0.8,
      4,
      "Sua sombra repete o feixe na mira uma vez. Cada alvo só sofre um acerto",
    ],
    [11, "Espectro", 3.8, 4, "Esfera de sombra em movimento"],
    [
      12,
      "Marca",
      6,
      4,
      "Avança e deixa sombra por 2 s. Espaço sem WASD volta até 6,6 m",
    ],
  ],
  [
    [
      4,
      "Rajada",
      0.7,
      8,
      "Empurra. Rebata aves que voltam para lançá-las na direção da mira",
    ],
    [14, "Revoada", 4.5, 8, "Aves que erram voltam para sua posição na virada"],
    [-4, "Salto", 5, 8, "Salta e recupera a rolagem. Vire no ar com WASD"],
  ],
  [
    [
      40,
      "Malho",
      0.85,
      6,
      "Arco de 4,7 m. Bote até 8,5 m a cada 4 s. Bata no Muro para causar um abalo",
    ],
    [4, "Muro", 5.5, 6, "Repele e bloqueia inimigos e disparos"],
    [-4, "Égide", 7, 6, "Avança com armadura e empurra o primeiro rival"],
  ],
  [
    [
      1,
      "Broto",
      0.75,
      5,
      "Desacelera. Atravesse a Sarça para plantar espinhos do outro lado",
    ],
    [24, "Laço", 5, 5, "Prende e recua. Segure a lateral para saltar de lado"],
    [
      13,
      "Sarça",
      6,
      5,
      "Muro de raízes. Ao cair, deixa espinhos que prendem o primeiro invasor",
    ],
  ],
  [
    [1, "Garra", 0.65, 9, "Drena vida em 4,7 m. Bote até 9,5 m a cada 3 s"],
    [
      12,
      "Presa",
      4.5,
      9,
      "Drena e marca por 2 s. A próxima Garra puxa a presa",
    ],
    [
      -4,
      "Caçada",
      4.5,
      9,
      "Salta e freia perto da presa. Limpa lentidão e acelera por 1,25 s",
    ],
  ],
  [
    [1, "Orbe", 0.7, 0, "Projétil que desacelera"],
    [11, "Leque", 3.5, 0, "Dispara agulhas em arco"],
    [
      -4,
      "Miragem",
      7,
      0,
      "Recua e planta uma flor. Bloqueie nos primeiros 0,4 s para preparar Geada",
    ],
  ],
].map((row) =>
  row.map(([code, name, seconds, icon, description]) => ({
    code,
    name,
    seconds,
    icon,
    description,
    ticks: Math.round(seconds * 60),
  })),
);

// Held E uses the same resource and recovery as a tap. One wire command
// carries the release; aiming is local and never predicts another cast.
const waveSpeed = 0.215,
  waveLife = 92;
export const waveReach = (waveLife - 1) * waveSpeed;
export const waveWidth = 3.2;
export const bandMargin = bodyRadius + 0.16;
export const skyCode = 50;
export const skies = [
  ["rain", "Chuva", "Cura aliados e desacelera em arco", 7],
  ["meteor", "Chuva de brasas", "Cometas queimam em uma espiral", 8],
  ["sun", "Santuário", "Cura e purifica aliados, fere rivais", 8],
  ["void", "Vórtice", "Atrai rivais para o centro", 7],
  ["cyclone", "Ciclone", "Rajadas giratórias empurram rivais", 7],
  ["crag", "Abalo", "Fratura em linha, ativa seu Muro", 7],
  ["garden", "Jardim", "Pétalas curam e raízes prendem", 7],
  ["carmine", "Lua rubra", "Gotas drenam vida em um anel que se fecha", 7],
  ["blizzard", "Nevasca", "Cristais resfriam numa estrela de gelo", 7],
].map(([type, name, description, seconds], i) => ({
  type,
  name,
  description,
  seconds,
  ticks: seconds * 60,
  code: skyCode,
  ids: [affinity[i]],
  color: colors[affinity[i]],
  range: 17.5,
}));
export function arenaSpell(id, code) {
  if (code === skyCode) return skies[id];
  const index = kits[id]?.findIndex((k) => k.code === code);
  if (!(index >= 0)) return null;
  const base = spell(id, code),
    element = affinity[id];
  const p = {
    ...base,
    name: kits[id][index].name,
    ids: base.ids.map(() => element),
    color: colors[element],
  };
  if (index === 0) {
    const damage = [8, 8, 9, 8, 9, 16, 9, 10, 8][id];
    return {
      ...p,
      basic: true,
      damage,
      ...(id === 5 ? { type: "crush", range: meleeReach } : {}),
    };
  }
  if (id === 2 && index === 1) return { ...p, lantern: true };

  if (id === 3 && index === 2) return { ...p, damage: 14 };
  if (id === 0 && index === 1)
    return { ...p, type: "tsunami", damage: 18, range: waveReach };
  if (id === 0 && index === 2) return { ...p, type: "dash" };
  if (id === 1 && index === 2) return { ...p, type: "firewall", damage: 10 };
  if (id === 4 && index === 1)
    return { ...p, type: "shards", damage: 13, returnAfter: 24 };
  if (id === 7) return { ...p, damage: code === -1 ? 25 : 16 };
  return p;
}
export function selectTarget(s, c, point, range) {
  if (canMark(s, c, s.cats[point.id], range)) return point;
  let best = Infinity,
    choice = point;
  s.cats.forEach((t, id) => {
    if (!canMark(s, c, t, range)) return;
    const d = Math.hypot(point.x - t.x, point.y - t.y);
    if (d < best) {
      best = d;
      choice = { x: t.x, y: t.y, id };
    }
  });
  return choice;
}
export function equip(state) {
  for (const c of state.cats) {
    c.fixed = true;
    c.slots.length = kits[c.skin].length;
  }
  return state;
}
const skillIndex = (c, code) =>
  code === skyCode ? 2 : kits[c.skin].findIndex((skill) => skill.code === code);
export function spell(skin, code) {
  if (skin === 5 && code === stoneCode)
    return {
      ids: [6],
      type: "orb",
      name: "Seixo lunar",
      color: colors[6],
      damage: 12,
      range: 3.66,
    };
  if (skin === 5 && code === -stoneCode) code = -4;
  if (!allowed(skin, code)) return null;
  const ids = [...String(Math.abs(code))]
    .map((k) => classes[skin][3][k - 1])
    .sort((a, b) => a - b);
  const n = ids.length,
    has = (i) => ids.includes(i),
    unique = new Set(ids).size;
  const dominant = unique === 2 && n === 3 ? ids[1] : ids[0];
  const base = [
    ["orb", "Orbe glacial"],
    ["bolt", "Relâmpago"],
    ["beam", "Feixe solar"],
    ["cone", "Labareda"],
    ["beam", "Feixe sombrio"],
    ["root", "Semente"],
    ["wall", "Muralha"],
    ["cone", "Jato"],
    ["gust", "Rajada"],
    ["claw", "Garra rubra"],
  ];
  let [type, name] = base[dominant];
  if (code < 0) {
    [type, name] = has(6)
      ? ["ward", "Égide"]
      : has(2)
        ? ["heal", "Cura em área"]
        : has(8)
          ? ["dash", "Esquiva"]
          : has(7)
            ? ["veil", "Véu de água"]
            : ["nova", "Onda"];
  } else if (n === 2) {
    [type, name] =
      unique === 1
        ? doubles[dominant]
        : reactions[ids.join("")] || base[dominant];
  } else if (n === 3) {
    [type, name] =
      unique === 1
        ? fields[dominant]
        : unique === 2
          ? [
              doubles[dominant][0],
              doubles[dominant][1] +
                " + " +
                elements[ids.find((i) => i !== dominant)],
            ]
          : hybrids[ids.join("")] ||
            (has(6)
              ? ["wall", "Baluarte rúnico"]
              : has(8)
                ? ["gust", "Monção"]
                : ["beam", "Feixe prismático"]);
  }
  if ([12, 21, 24, 42].includes(code)) {
    const root = code === 24 || code === 42;
    return {
      ids,
      type: "mark",
      root,
      color: colors[root ? ids[1] : ids[0]],
      name: root ? "Laço de " + elements[ids[1]] : marks[skin],
      range: root ? 12 : 16,
      damage: root ? 11 : 19,
    };
  }
  const color =
    type === "steam"
      ? "#ffd6ad"
      : type === "heal"
        ? colors[2]
        : type === "gust"
          ? colors[8]
          : colors[dominant];
  return {
    ids,
    type,
    name,
    color,
    range: 3 + n * 0.66,
    damage:
      7 +
      n * 5 +
      (has(3) || has(4) || has(1) ? 3 : 0) -
      (type === "cone" && has(7) ? 5 : 0),
  };
}
function effect(s, c, p, type, size, life = 27) {
  s.effects.push({
    x: c.x,
    y: c.y,
    angle: c.angle,
    color: p.color,
    ids: p.ids,
    type,
    size,
    life,
    total: life,
  });
}
function signal(c, label) {
  c.reaction = label;
  c.reactionTime = 40;
}
function hit(c, t, p) {
  if (!t.hp || c.team === t.team) return;
  if (t.dodge) {
    impact(t, "evade", 0, c);
    return;
  }
  const has = (n) => p.ids.includes(n);
  let damage =
    Math.round(p.damage * (1 + c.shrines * 0.05) * (c.buff === 0 ? 1.3 : 1)) +
    (c.skin === 1 && t.burn ? (c.fixed ? 1 : 3) : 0);
  damage = Math.max(
    1,
    Math.round(
      (((damage *
        stab(c.skin, p.ids) *
        seasonBoost(c.season, p.ids) *
        (c.form && c.skin === 3 ? 1.45 : 1) *
        (c.weather & 1 && (has(7) || has(1)) ? 1.25 : 1) *
        (c.weather & 16 && (has(8) || has(1)) ? 1.25 : 1) *
        builds[c.skin].power) /
        100) *
        (100 - t.def * (t.scorched ? 0.8 : 1) - (t.instinct || 0))) /
        100,
    ),
  );
  if (
    c.fixed &&
    c.skin === 3 &&
    p.basic &&
    t.eclipse &&
    t.markedBy === c.seat
  ) {
    damage += 5;
    t.eclipse = 0;
    signal(t, "Eclipse");
  }
  if (t.guard && t.resist.some(has)) damage = Math.ceil(damage / 2);
  const reaction =
    t.freeze && has(6)
      ? "Estilhaço"
      : t.wet && has(1)
        ? "Condução"
        : t.wet && has(0)
          ? "Congelamento"
          : t.wet && has(6)
            ? "Lama"
            : t.burn && has(8)
              ? "Labareda"
              : (t.burn && has(7)) || (t.wet && has(3))
                ? "Vapor"
                : null;
  damage += { Estilhaço: 14, Condução: 10, Labareda: 8 }[reaction] || 0;
  if (t.guard) {
    const blocked = Math.min(t.guard, damage);
    t.guard -= blocked;
    if (t.parry && blocked && c.hp) {
      t.parry = 0;
      c.rimeCount = 2;
      c.rime = 120;
      c.chilledBy = t.seat;
      signal(c, "Geada pronta");
      signal(t, "Espelho");
    }
    c.absorbed += blocked;
    impact(t, "shield", blocked, c);
    damage -= blocked;
    if (!damage) return;
  }
  if (reaction) {
    t.reaction = reaction;
    t.reactionTime = 40;
    if (reaction === "Estilhaço") t.freeze = 0;
    if (reaction === "Condução") t.wet = 0;
  }
  if (has(7) || has(0)) t.burn = 0;
  if (has(7) && !has(3) && !has(0)) t.wet = 180;
  if (c.fixed && c.skin === 0 && has(7))
    t.slow = Math.max(t.slow, p.basic ? 16 : 36);
  if (has(0)) {
    if (t.wet) {
      t.freeze = t.skin === (c.fixed ? 8 : 0) ? 22 : 44;
      t.wet = 0;
    }
    t.slow = Math.max(
      t.slow,
      p.basic
        ? t.skin === 8
          ? 9
          : 18
        : t.skin === (c.fixed ? 8 : 0)
          ? 33
          : 65,
    );
  }
  if (has(6)) t.slow = Math.max(t.slow, p.basic ? 22 : 40);
  if (has(5)) t.slow = Math.max(t.slow, p.basic ? 18 : 98);
  if (has(3)) {
    t.freeze = t.slow = 0;
    if (!t.wet && !has(7)) {
      t.burn = 90;
      t.burnOwner = c.seat;
    }
    t.wet = 0;
  }
  if (reaction === "Lama") {
    t.wet = 0;
    t.slow = 120;
  }
  if (reaction === "Vapor") {
    t.burn = t.wet = 0;
    t.slow = Math.max(t.slow, 42);
  }
  if (reaction === "Labareda") t.burn = 135;
  if (has(4) && !t.clarity) {
    t.confuse = p.basic ? 15 : 42;
    t.clarity = 180;
  }
  if (!c.fixed && has(4) && c.hp && !(c.skin === 3 && c.form)) restore(c, 2);
  if (
    c.hp &&
    ((c.skin === 3 && !c.form) || (c.skin === 6 && has(5) && !p.beam)) &&
    !c.proc
  ) {
    if (c.fixed && c.skin === 3) {
      for (const slot of c.slots.slice(1))
        slot.lock = Math.max(0, slot.lock - 30);
    } else c.hp = Math.min(c.max, c.hp + 3);
    c.proc = 60;
  }
  if (c.fixed) {
    if (c.skin === 3 && p.type === "mark") {
      t.eclipse = 120;
      t.markedBy = c.seat;
    }
    if (c.skin === 5 && p.basic && c.guard) {
      c.guard = Math.min(20, c.guard + 4);
      signal(c, "Fortaleza");
    }
    if (c.skin === 7 && p.type === "mark") {
      t.scent = 120;
      t.huntedBy = c.seat;
      signal(t, "Presa");
    }
    if (c.skin === 7 && p.basic && t.scent && t.huntedBy === c.seat) {
      t.scent = 0;
      const d = Math.hypot(c.x - t.x, c.y - t.y);
      if (!t.dummy && d > 1.5) {
        t.push = 7;
        const speed = Math.min(2, d - 1.5) / (7 * d);
        t.vx = (c.x - t.x) * speed;
        t.vy = (c.y - t.y) * speed;
        signal(t, "Arrasto");
      }
    }
    if (c.skin === 7 && p.type === "mark" && t.hp < t.max / 2) {
      c.slots[2].lock = 0;
      signal(c, "Faro");
    }
    if (c.skin === 8) {
      if (p.basic) {
        t.rimeCount =
          t.rime && t.chilledBy === c.seat ? Math.min(2, t.rimeCount + 1) : 1;
        t.rime = 120;
        t.chilledBy = c.seat;
      }
      if (
        p.type === "shards" &&
        t.rime &&
        t.chilledBy === c.seat &&
        t.rimeCount === 2
      ) {
        t.freeze = t.skin === 8 ? 13 : 26;
        t.rime = 0;
        signal(t, "Geada");
      }
    }
  }
  if (
    c.echo &&
    p.basic &&
    c.hp &&
    !c.rolling &&
    (p.born == null || p.born > c.echoStart)
  ) {
    c.echo = 0;
    const drain = Math.min(16, t.hp);
    damage += drain;
    restore(c, drain);
    c.flare = 25;
    signal(c, "Revanche");
  }
  const dealt = hurt(t, damage, c);
  if (c.fixed && c.skin === 7 && c.form && p.type === "claw" && dealt)
    c.slots[2].lock = Math.max(0, c.slots[2].lock - 30);
  if (c.skin === 7) restore(c, Math.round(dealt * (c.form ? 0.55 : 0.25)));
  if ((c.form && c.skin === 2) || p.beam)
    restore(c, Math.round(dealt * (p.beam ? 0.3 : c.fixed ? 0.2 : 0.35)));
  t.tint = p.color || colors[p.ids[0]];
}
// Separate read-only targeting from real impacts. Only a committed spell
// spends durability, and the breaking hit is fully absorbed.
function intercept(s, team, from, dx, dy, limit = 1) {
  let found;
  for (const w of s.effects) {
    if (w.type !== "wall" || w.team === team) continue;
    const time = wallEntry(w, from, dx, dy);
    if (time > limit) continue;
    limit = time;
    found = { w, x: from.x + time * dx, y: from.y + time * dy };
  }
  return found;
}
function absorb(s, contact, damage) {
  const { w } = contact;
  w.hp = Math.max(0, w.hp - damage);

  effect(s, contact, w, "spark", w.hp ? 0.79 : 1.7, 16);
  if (!w.hp) {
    plantBriar(s, w);
    s.effects.splice(s.effects.indexOf(w), 1);
  }
}
function stopMissile(s, c, p) {
  const origin = { x: p.x - p.dx, y: p.y - p.dy };
  const contact = intercept(s, c.team, origin, p.dx, p.dy);
  if (contact) {
    absorb(s, contact, p.damage ?? 16);
    return true;
  }
  if (!trunks.some((t) => Math.hypot(p.x - t.x, p.y - t.y) <= t.size))
    return false;
  effect(s, p, p, "spark", 0.8);
  return true;
}
function plantBriar(s, wall) {
  if (
    wall.type !== "wall" ||
    wall.builder == null ||
    !wall.ids.includes(5) ||
    !s.cats[wall.builder].fixed
  )
    return;
  effect(s, wall, wall, "briar", wall.size, 121);
  s.effects.at(-1).owner = wall.builder;
}
function raiseWall(s, c, p, n, scale) {
  const shape = wallShape(c, c.angle, n, scale);
  effect(s, shape, p, "wall", shape.size, 134);
  const wall = s.effects.at(-1);
  wall.maxHP = wall.hp = 30 + 15 * n;
  wall.team = c.team;
  wall.builder = c.seat;
  for (const t of s.cats) {
    if (!t.hp || t.dummy) continue;
    const contact = wallOverlap(wall, t, bodyRadius + 0.38);
    if (!contact) continue;
    const { nx, ny } = contact;
    resolveWalls(s, t);
    if (t.team === c.team || t.dodge) continue;
    t.push = 9;
    t.vx = nx * 0.27;
    t.vy = ny * 0.27;
    t.reaction = "Repulsão";
    t.reactionTime = 32;
    effect(s, t, wall, "spark", 0.78, 14);
  }
}
// Short, interruptible movement. Unlike a roll, these steps do not
// grant invulnerability. The normal movement pass handles walls and trees.
function reposition(s, c, i, index, range, x, y) {
  if (c.snare || c.dodge || c.push || !index) return;
  const forward = Math.sin(c.angle),
    across = Math.cos(c.angle),
    input = Math.hypot(x, y);
  const dot = input ? (forward * x + across * y) / input : 0;
  let direction = c.angle,
    distance = 0;
  if (index === 1) {
    if (c.skin === 1 && dot < -0.55) distance = -2.65;
    if (c.skin === 6) {
      const side = input ? (x * across - y * forward) / input : 0;
      direction +=
        Math.PI - (Math.abs(side) > 0.58 ? Math.sign(side) * 1.22 : 0);
      distance = 3.4;
    }
  } else if (c.skin === 2 && input) {
    const lamp = s.effects.find(
      (e) => e.type === "sphere" && e.owner === i && e.anchored,
    );
    if (lamp) {
      const dx = lamp.x - c.x,
        dy = lamp.y - c.y,
        d = Math.hypot(dx, dy);
      if (d > 1 && dx * x + dy * y > 0.78 * d * input) {
        direction = Math.atan2(dx, dy);
        distance = Math.min(5, d);
      }
    }
  } else if (c.skin === 3) {
    distance = Math.min(4, Math.max(0, range - 2));
    if (distance) {
      c.copied = false;
      c.shade = 120;
      c.shadeX = c.x;
      c.shadeY = c.y;
    }
  } else if (c.skin === 5) {
    distance = 4.5;
    c.bash = true;
  } else if (c.skin === 8) {
    distance = -3.2;
    if (input && Math.abs(dot) < 0.65) {
      direction = Math.atan2(x, y);
      distance = 4.2;
    }
  }
  if (!distance) return;
  c.glide = 10;
  c.glideX = (Math.sin(direction) * distance) / c.glide;
  c.glideY = (Math.cos(direction) * distance) / c.glide;
  effect(
    s,
    c,
    { color: classes[c.skin][1], ids: [affinity[c.skin]] },
    "dash",
    2,
    15,
  );
  s.effects.at(-1).owner = i;
}
// The bright core persists briefly. One contact per seat (including a
// successful dodge), with cover checked again if a wall rises mid-cast.
export const beamTicks = 8;
// A fork shares its parent's hit mask, including during rollback replay.
function forkBeam(s, c, ray, ax, ay) {
  let origin, angle, range;
  if (c.skin === 3 && c.shade && !c.copied) {
    origin = { x: c.shadeX, y: c.shadeY };
    angle = Math.atan2(c.x + ax - origin.x, c.y + ay - origin.y);
    range = radius * 2;
    c.copied = true;
    signal(c, "Duplo");
  } else if (c.skin === 2) {
    const dx = Math.sin(ray.angle),
      dy = Math.cos(ray.angle);
    origin = s.effects.find((e) => {
      if (e.owner !== c.seat || !e.anchored || e.refracted) return false;
      const x = e.x - c.x,
        y = e.y - c.y;
      return directedHit(
        { ...ray, width: 1.35 },
        x * dx + y * dy,
        x * dy - y * dx,
        ray.size,
      );
    });
    if (!origin) return;
    range = 8;
    for (const t of s.cats) {
      if (
        ray.touched & (1 << t.seat) ||
        !canMark(s, { ...origin, team: c.team }, t, range)
      )
        continue;
      angle = Math.atan2(t.x - origin.x, t.y - origin.y);
      range = Math.hypot(t.x - origin.x, t.y - origin.y);
    }
    if (angle == null) {
      if (ray.touched && !c.guard) {
        origin.refracted = true;
        c.guard = 5;
        c.ward = 90;
        c.wardColor = colors[2];
        c.resist = [];
        signal(c, "Halo");
      }
      return;
    }
    origin.refracted = true;
    signal(c, "Prisma");
    range += 0.1;
  } else return;
  const fork = {
    ...ray,
    x: origin.x,
    y: origin.y,
    angle,
    size: range,
    damage: Math.ceil(ray.damage * 0.8),
    fork: true,
  };
  s.effects.push(fork);
  traceBeam(s, fork);
}
// Both the ground reticle and live rays test the same target footprint.
export function beamContact(s, ray, target) {
  const x = target.x - ray.x,
    y = target.y - ray.y;
  const dx = Math.sin(ray.angle),
    dy = Math.cos(ray.angle);
  return (
    !!target.hp &&
    target.team !== ray.team &&
    directedHit(ray, x * dx + y * dy, x * dy - y * dx, ray.size) &&
    !intercept(s, ray.team, ray, x, y)
  );
}
function traceBeam(s, e) {
  const caster = s.cats[e.owner];
  e.size = clearDistance(s, e, e.angle, e.size);
  for (const t of s.cats) {
    const bit = 1 << t.seat;
    if (e.touched & bit || !beamContact(s, e, t)) continue;
    for (const other of s.effects)
      if (
        other.type === "beam" &&
        other.owner === e.owner &&
        other.born === e.born
      )
        other.touched |= bit;
    hit(caster, t, e);
  }
}
function missileSpeed(c, p) {
  return (
    (c.fixed && c.skin === 8 ? 0.92 : p.type === "shards" ? 0.53 : 0.42) *
    (c.buff === 2 ? 1.25 : 1)
  );
}
export function assistBasic(s, c, ground) {
  const vx = ground.x - c.x,
    vy = ground.y - c.y,
    length = Math.hypot(vx, vy);
  if (length < 1) return ground;
  let best = 1.8,
    point = ground;
  for (const t of s.cats) {
    if (!t.hp || t.team === c.team || t.dodge) continue;
    const dx = t.x - c.x,
      dy = t.y - c.y,
      d = Math.hypot(dx, dy);
    const gap = Math.hypot(t.x - ground.x, t.y - ground.y);
    if (gap >= best || dx * vx + dy * vy < 0.985 * d * length) continue;
    if (clearDistance(s, c, Math.atan2(dx, dy), d) < d) continue;
    best = gap;
    point = { x: t.x, y: t.y, id: t.seat };
  }
  return point;
}
// Estimate travel once at launch. Projectiles never steer in flight.
export function leadTarget(c, t, prev, p) {
  if (!prev || !shotTypes.includes(p.type) || t.dodge || t.push || t.glide)
    return t;
  const dx = t.x - prev.x,
    dy = t.y - prev.y,
    v = Math.hypot(dx, dy);
  if (!v || v > 0.26) return t;
  const frames = Math.min(
    10,
    1.65 / v,
    Math.hypot(t.x - c.x, t.y - c.y) / missileSpeed(c, p),
  );
  return { x: t.x + dx * frames, y: t.y + dy * frames };
}
function redirect(s, c, shape, range, dx, dy) {
  const inside = (e) => {
    const x = e.x - c.x,
      y = e.y - c.y,
      d = Math.hypot(x, y);
    return (
      directedHit(shape, x * dx + y * dy, x * dy - y * dx, range) &&
      clearDistance(s, c, Math.atan2(x, y), d) >= d
    );
  };
  if (c.skin === 4) {
    for (const p of s.shots) {
      if (p.i !== c.seat || !p.returning || !inside(p)) continue;
      const speed = Math.hypot(p.dx, p.dy);
      p.returning = false;
      p.dx = dx * speed;
      p.dy = dy * speed;
      p.life = 32;
      p.remaining = 32 * speed;
      p.damage = Math.ceil(p.damage * 0.65);
      effect(s, p, p, "spark", 1, 12);
      signal(c, "Rebote");
    }
    return;
  }
  if (c.skin !== 0 && c.skin !== 1) return;
  for (const e of s.effects) {
    if (
      e.owner !== c.seat ||
      e.redirected ||
      e.type !== (c.skin ? "firewall" : "tsunami") ||
      !inside(e)
    )
      continue;
    e.redirected = true;
    if (c.skin === 0) {
      const speed = Math.hypot(e.dx, e.dy);
      e.dx = dx * speed;
      e.dy = dy * speed;
      e.angle = c.angle;
      signal(c, "Curva");
    } else {
      e.march = Math.min(24, e.life - 1);
      signal(c, "Incêndio");
    }
    effect(s, e, e, "spark", 1.4, 16);
    break;
  }
}
function launch(s, c, i, p, ax, ay) {
  const dx = Math.sin(c.angle),
    dy = Math.cos(c.angle),
    n = p.ids.length;
  c.castTick = s.t;
  c.casting = 19;
  c.action = p.type;
  c.glow = p.color;
  if (c.skin === 4 && (!c.fixed || !p.basic)) c.proc = 60;
  const scale = c.buff === 2 ? 1.25 : 1;
  if (p.type === "crush" || p.type === "claw") {
    strikeWall(s, c);
    effect(s, c, p, p.type, meleeReach, p.basic && c.skin === 7 ? 12 : 20);
    for (const t of s.cats) {
      const x = t.x - c.x,
        y = t.y - c.y,
        d = Math.hypot(x, y);
      if (
        d <= meleeReach &&
        x * dx + y * dy >= Math.cos(meleeHalfAngle) * d &&
        clearDistance(s, c, Math.atan2(x, y), d) >= d &&
        !intercept(s, c.team, c, x, y)
      )
        hit(
          c,
          t,
          c.fixed && d > meleeCore
            ? { ...p, damage: Math.round(p.damage * 0.6) }
            : p,
        );
    }
    return;
  }
  if (p.type === "tsunami" || p.type === "firewall") {
    const wave = p.type === "tsunami";
    const source = wave ? c : wallShape(c, c.angle, 3, scale);
    effect(
      s,
      source,
      p,
      p.type,
      (wave ? waveWidth : 3.65) * scale,
      wave ? waveLife : 181,
    );
    Object.assign(s.effects.at(-1), {
      owner: i,
      team: c.team,
      lastPulse: {},
      damage: p.damage,
      dx: dx * waveSpeed * scale,
      dy: dy * waveSpeed * scale,
    });
    return;
  }
  if (p.type === "dash") {
    if (c.fixed && c.skin === 0) c.slow = c.burn = 0;
    if (c.fixed && c.skin === 7) {
      c.haste = Math.max(c.haste, 75);
      c.slow = 0;
    }
    if (c.fixed && c.skin === 4) c.rollCD = 0;
    c.dodge = 11;
    c.vx = (dx * airDistance) / c.dodge;
    c.vy = (dy * airDistance) / c.dodge;
    c.cd = 30;
    effect(s, c, p, "dash", 2, 15);
    s.effects.at(-1).owner = i;
    return;
  }
  if (p.type === "veil") {
    c.burn = 0;
    c.slow = 0;
    c.guard = 6 + 4 * n;
    c.resist = [3];
    c.ward = 120;
    c.wardColor = colors[7];
    c.waterVeil = true;
    c.cd = 30;
    effect(s, c, p, "veil", 1.6, 23);
    return;
  }
  if (areas.includes(p.type)) {
    if (c.fixed && c.skin === 5 && p.type === "crag") {
      for (const wall of s.effects.filter(
        (w) => w.type === "wall" && w.builder === i && !w.resonated,
      )) {
        wall.resonated = true;
        effect(s, wall, p, "tremor", 3.2, 32);
        s.effects.at(-1).owner = i;
      }
    }
    const moving = p.type === "sphere";
    const target = moving ? c : aim(c.x, c.y, ax, ay, scale);
    effect(
      s,
      target,
      p,
      p.type,
      (moving ? 1.85 : 4.2) * scale,
      moving ? 1 + Math.ceil((2 * radius) / (0.28 * scale)) : 96,
    );
    Object.assign(s.effects.at(-1), {
      owner: i,
      sky: p.code === skyCode,
      angle: c.angle,
      dx: dx * 0.28 * scale,
      dy: dy * 0.28 * scale,
      anchorTick: p.lantern
        ? Math.max(
            1,
            Math.round(
              Math.min(Math.hypot(ax, ay), 17.5 * scale) / (0.28 * scale),
            ),
          )
        : undefined,
      ids: p.ids,
    });
    c.cd = moving ? 16 : 18;
    return;
  }
  c.cd = 9 + 3 * n;
  if (p.type === "ward") {
    c.resist = p.ids.filter((n) => n !== 6);
    c.guard = 8 + 6 * n + (c.skin === 5 ? 6 : 0);
    if (c.skin === 8) {
      if (c.fixed) {
        c.parry = 24;
        effect(s, c, p, "icebud", 1.85 * scale, 136);
        s.effects.at(-1).owner = i;
      }
      if (!c.fixed) c.guard += 6;
      c.slow = 0;
    }
    c.ward = 150;
    c.wardColor = colors[p.ids.find((id) => id !== 6) ?? 6];
    c.waterVeil = false;
    c.cd = 36;
    return;
  }
  if (p.type === "wall") {
    raiseWall(s, c, p, n, scale);
    c.cd = 28;
    return;
  }
  const shape = delivery(p, scale);
  if (c.fixed && c.skin === 2 && p.type === "heal" && !p.healing) {
    const lights = s.effects.filter(
      (e) => e.type === "sphere" && e.owner === i,
    );
    for (const sun of lights) effect(s, sun, p, "heal", 3.5, 24);
    for (const ally of s.cats) {
      if (!ally.hp || ally.team !== c.team || ally === c) continue;
      const x = ally.x - c.x,
        y = ally.y - c.y;
      if (directedHit(shape, x * dx + y * dy, x * dy - y * dx, shape.range))
        continue;
      if (
        lights.some((sun) => Math.hypot(sun.x - ally.x, sun.y - ally.y) <= 3.5)
      )
        restore(ally, 10);
    }
  }
  if (p.type === "chain") {
    let origin = c;
    const struck = new Set();
    for (let bounce = 0; bounce < 3; bounce++) {
      let target,
        range = bounce ? 7 * scale : shape.range;
      for (const t of s.cats) {
        if (!t.hp || t.team === c.team || t.dodge || struck.has(t)) continue;
        const x = t.x - origin.x,
          y = t.y - origin.y,
          d = Math.hypot(x, y);
        if (
          d > range ||
          (!bounce &&
            (x * dx + y * dy < 0 || Math.abs(x * dy - y * dx) > shape.width))
        )
          continue;
        if (
          clearDistance(
            s,
            { x: origin.x, y: origin.y, team: c.team },
            Math.atan2(x, y),
            d,
          ) >= d
        ) {
          target = t;
          range = d;
        }
      }
      if (!target) {
        if (!bounce) {
          const length = clearDistance(s, c, c.angle, range);
          effect(s, c, p, "bolt", length);
          const contact = intercept(s, c.team, c, dx, dy, length);
          if (contact) absorb(s, contact, p.damage);
        }
        break;
      }
      effect(
        s,
        {
          ...origin,
          angle: Math.atan2(target.x - origin.x, target.y - origin.y),
        },
        p,
        "bolt",
        range,
      );
      struck.add(target);
      hit(c, target, { ...p, damage: Math.round(p.damage * 0.75 ** bounce) });
      origin = target;
    }
    return;
  }
  if (shape.shot) {
    const fan = p.type === "shards";
    for (const offset of fan ? fanAngles : [0]) {
      const speed = missileSpeed(c, p);
      s.shots.push({
        ...p,
        born: s.t,
        damage: fan ? Math.ceil(p.damage * (c.fixed ? 0.72 : 0.48)) : p.damage,
        x: c.x,
        y: c.y,
        dx: Math.sin(c.angle + offset) * speed,
        dy: Math.cos(c.angle + offset) * speed,
        i,
        remaining: shape.range,
        turnAt: p.returnAfter
          ? Math.ceil(shape.range / speed) - p.returnAfter
          : undefined,
        life: Math.ceil(shape.range / speed),
      });
    }
    return;
  }
  const range =
    shape.line || shape.cone
      ? clearDistance(s, c, c.angle, shape.range)
      : shape.range;
  effect(s, c, p, p.type, range, p.basic ? 14 : 27);
  if (c.fixed && p.basic && shape.cone) redirect(s, c, shape, range, dx, dy);
  const beam = c.fixed && p.basic && p.type === "beam";
  if (beam) {
    const ray = s.effects.at(-1);
    Object.assign(ray, {
      team: c.team,
      owner: i,
      touched: 0,
      line: true,
      width: shape.width,
      basic: true,
      damage: p.damage,
      born: s.t,
    });
    traceBeam(s, ray);
    forkBeam(s, c, ray, ax, ay);
  }
  for (const t of s.cats) {
    const x = t.x - c.x,
      y = t.y - c.y,
      d = Math.hypot(x, y),
      front = x * dx + y * dy;
    if (beam && t.team !== c.team) continue;
    if (!t.hp || !directedHit(shape, front, x * dy - y * dx, range)) continue;
    if (shape.cone && clearDistance(s, c, Math.atan2(x, y), d) < d) continue;
    if (t.team !== c.team && intercept(s, c.team, c, x, y)) continue;
    if (p.ids.includes(8) && !t.dummy && t.team !== c.team && !t.dodge) {
      t.vx = dx * 0.36;
      t.vy = dy * 0.36;
      t.push = p.basic ? 4 : 10;
    }
    if (p.type === "heal") {
      if (t.team === c.team) {
        restore(t, p.healing ?? 5 + n * 4 + (c.skin === 2 ? 4 : 0));
        t.burn = t.confuse = 0;
        t.haste = 150;
      }
      c.cd = 33;
    } else if (t.team === c.team && t !== c && p.ids.includes(2))
      restore(t, p.basic ? 4 : 10 + (c.skin === 2 ? 4 : 0));
    else hit(c, t, p);
  }
  if (shape.line || shape.cone) {
    const contact = intercept(s, c.team, c, dx, dy, range);
    if (contact) absorb(s, contact, p.damage);
  }
}
export const heatLimit = 6,
  heatWindow = 4 * 60,
  lockTicks = 3 * 60;
export const capacity = (c, index) =>
  c.skin === 3 && c.form && index === 0 ? 12 : heatLimit;
export function locked(c, code) {
  if (c.fixed) return c.slots[skillIndex(c, code)]?.lock !== 0;
  if (c.skin === 5 && Math.abs(code) === stoneCode) code = 4;
  return [...String(Math.abs(code))].some((k) => c.slots[k - 1]?.lock > 0);
}
// A short break after the basic becomes ready preserves the next burst.
// Physical button releases do not reset the count. Rollback snapshots include it.
function basicRhythm(c, t) {
  const primary = c.slots[0];
  c.chain = (c.chain || 0) + 1;
  if (c.chain === 3) {
    primary.lock += 45;
    primary.total = primary.lock;
    c.cd = c.recovery = 30;
  }
  c.resetChain = t + primary.lock + (c.chain === 3 ? 0 : 21);
}
function cool(c, t) {
  if (c.chain && t >= c.resetChain) c.chain = 0;
  for (const slot of c.slots) {
    if (slot.lock)
      slot.lock = Math.max(0, slot.lock - (!c.fixed && transformed(c) ? 4 : 1));
    while (slot.uses.length && slot.uses[0] <= t - heatWindow)
      slot.uses.shift();
  }
}
function charge(c, cast, t) {
  for (const key of String(Math.abs(cast))) {
    const slot = c.slots[key - 1];
    if (slot.lock) continue;
    slot.uses.push(t);
    if (slot.uses.length >= capacity(c, key - 1)) {
      slot.lock = lockTicks;
      slot.uses.length = 0;
    }
  }
}
// Oriented bands share the wall geometry. A wave visits a target once,
// a curtain burns again only if the enemy comes back into contact.
function sweep(s, e) {
  const wave = e.type === "tsunami",
    owner = s.cats[e.owner];
  if (wave || e.march) {
    if (e.march) e.march--;
    if (stopMissile(s, owner, { ...e, x: e.x + e.dx, y: e.y + e.dy })) {
      e.life = 1;
      return;
    }
    e.x += e.dx;
    e.y += e.dy;
  }
  for (const [i, t] of s.cats.entries()) {
    if (
      !t.hp ||
      t.team === e.team ||
      t.dodge ||
      s.t - (e.lastPulse[i] ?? -1000) < (wave ? e.total : 36)
    )
      continue;
    const contact = wallOverlap(e, t, bandMargin);
    if (
      !contact ||
      clearDistance(
        s,
        e,
        Math.atan2(t.x - e.x, t.y - e.y),
        Math.hypot(t.x - e.x, t.y - e.y),
      ) +
        0.001 <
        Math.hypot(t.x - e.x, t.y - e.y)
    )
      continue;
    e.lastPulse[i] = s.t;
    hit(owner, t, e);
    if (!t.dummy) {
      t.push = wave ? 12 : 8;
      t.vx = wave ? e.dx : contact.nx * 0.36;
      t.vy = wave ? e.dy : contact.ny * 0.36;
    }
  }
}
export const armingTicks = { icebud: 30, briar: 15, tremor: 21 };
function trigger(s, e) {
  const age = e.total - e.life;
  if (e.triggered || age < armingTicks[e.type]) return;
  const owner = s.cats[e.owner],
    shock = e.type === "tremor";
  if (shock && age !== armingTicks.tremor) return;
  for (const t of s.cats) {
    if (!t.hp || t.dodge || t.team === owner.team) continue;
    const dx = t.x - e.x,
      dy = t.y - e.y,
      d = Math.hypot(dx, dy);
    if (
      d > e.size + bodyRadius ||
      clearDistance(
        s,
        { x: e.x, y: e.y, team: owner.team },
        Math.atan2(dx, dy),
        d,
      ) +
        0.001 <
        d
    )
      continue;
    hit(owner, t, { ...e, damage: shock ? 7 : e.type === "icebud" ? 3 : 6 });
    if (shock) continue;
    if (e.type === "icebud")
      t.freeze = Math.max(t.freeze, t.skin === 8 ? 9 : 18);
    else if (!t.snareResist) {
      t.snare = 36;
      t.snareResist = 180;
    }
    e.triggered = true;
    e.life = 1;
    effect(s, e, e, "spark", e.size, 18);
    break;
  }
}
export const echoTicks = 240;
export const echoReady = (s, c) =>
  s.mode === 0 &&
  !s.practice &&
  c.fixed &&
  !c.echoUsed &&
  c.hp > 0 &&
  c.hp <= c.max * 0.35;
function startRoll(s, c, x, y, ax, ay) {
  let angle = ax || ay ? Math.atan2(ax, ay) : c.angle,
    distance = rollDistance;
  if (c.shade && !x && !y) {
    const dx = c.shadeX - c.x,
      dy = c.shadeY - c.y;
    if (Math.hypot(dx, dy) > 0.5) {
      angle = Math.atan2(dx, dy);
      distance = Math.min(distance, Math.hypot(dx, dy));
      signal(c, "Retorno");
    }
  }
  c.shade = 0;
  if (echoReady(s, c)) {
    c.echoUsed = true;
    c.echoStart = s.t;
    c.echo = echoTicks;
    c.echoX = c.x;
    c.echoY = c.y;
    signal(c, "Nona Vida");
  }
  c.vx = (Math.sin(angle) * distance) / rollTicks;
  c.vy = (Math.cos(angle) * distance) / rollTicks;
  c.angle = angle;
}
function recoverEcho(s, c) {
  if (!c.echo || c.echo > echoTicks - 39 || c.rolling || !c.hp) return;
  const x = c.echoX - c.x,
    y = c.echoY - c.y;
  const d = Math.hypot(x, y);
  if (d > 1.3 || clearDistance(s, c, Math.atan2(x, y), d) < d) return;
  c.echo = 0;
  c.slots[2].lock = 0;
  c.burn = c.slow = c.confuse = c.wet = 0;
  c.flare = 25;
  signal(c, "Renovo");
}
// Branches modify the path, never the duration of invulnerability.
function stride(c, x, y) {
  if (!c.fixed) return 1;
  if (c.rolling) {
    const phase = (rollTicks - c.rolling + 0.5) / rollTicks;
    // Each curve averages one over the whole roll.
    return (
      1 +
      [0.26, 0.49, -0.18, 0.53, 0.35, -0.45, 0.18, 0.46, -0.32][c.skin] *
        (1 - 2 * phase)
    );
  }
  if (!c.dodge || !(x || y) || ![0, 4].includes(c.skin)) return 1;
  const a = Math.atan2(c.vx, c.vy),
    delta = Math.atan2(x, y) - a;
  const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
  const limit = c.skin === 4 ? 0.17 : 0.065;
  const heading = a + Math.max(-limit, Math.min(limit, turn));
  c.vx = (Math.sin(heading) * airDistance) / 11;
  c.vy = (Math.cos(heading) * airDistance) / 11;
  return 1;
}
function contactMove(s, c) {
  if (!c.fixed || c.rolling) return;
  if (c.skin === 7 && c.dodge) {
    for (const t of s.cats) {
      if (!canMark(s, c, t, 2.3)) continue;
      const dx = t.x - c.x,
        dy = t.y - c.y;
      if (dx * c.vx + dy * c.vy <= 0) continue;
      c.dodge = 0;
      signal(c, "Emboscada");
      return;
    }
  }
  if (c.bash) {
    for (const t of s.cats) {
      if (t.dummy || !canMark(s, c, t, 1.9)) continue;
      if ((t.x - c.x) * c.glideX + (t.y - c.y) * c.glideY <= 0) continue;
      t.push = 6;
      t.vx = c.glideX * 0.8;
      t.vy = c.glideY * 0.8;
      signal(t, "Encontrão");
      c.bash = false;
      effect(s, t, { color: colors[6], ids: [6] }, "spark", 1.1, 16);
      break;
    }
  }
}
export function step(s, inputs) {
  if (s.end) return;
  s.t++;
  for (const c of s.cats) {
    c.tick = s.t;
    // Two staggered samples keep bot vision 6–11 ticks behind movement.
    // Store scalar coordinates so rollback never mutates an older sample.
    if (c.fixed && (s.t - 1) % 6 === 0) {
      c.observedX = c.sampleX ?? c.x;
      c.observedY = c.sampleY ?? c.y;
      c.sampleX = c.x;
      c.sampleY = c.y;
    }
  }
  spawn(s);
  climate(s);
  for (const e of s.effects) if (e.life === 1) plantBriar(s, e);
  s.effects = s.effects.filter((e) => --e.life > 0);
  for (const e of [...s.effects]) {
    if (e.type === "beam" && e.line) {
      const age = s.t - e.born;
      if (age < beamTicks) traceBeam(s, e);
      if (age === beamTicks && !e.fork && !e.touched)
        s.cats[e.owner].missAt = s.t;
    }
    if (e.type === "tsunami" || e.type === "firewall") sweep(s, e);
    if (armingTicks[e.type]) trigger(s, e);
    if (areas.includes(e.type)) pulse(s, e);
    if (e.type === "mark" && e.life === 12) {
      const t = s.cats[e.target],
        owner = s.cats[e.owner];
      if (!t.hp || t.dodge) continue;
      const cover = intercept(
        s,
        owner.team,
        owner,
        t.x - owner.x,
        t.y - owner.y,
      );
      if (cover) {
        absorb(s, cover, e.damage);
        continue;
      }
      const before = t.hits;
      hit(owner, t, e);
      if (e.root && t.hits !== before && !t.snareResist) {
        t.snare = 39;
        t.snareResist = 180;
      }
    }
  }
  s.cats.forEach((c, i) => {
    if (!c.hp) return;
    for (const k of [
      "snare",
      "snareResist",
      "moon",
      "reactionTime",
      "healTime",
      "eclipse",
      "rime",
      "scent",
      "parry",
      "ultimate",
      "rollCD",
      "pounceCD",
      "shade",
      "echo",
      "flare",
      "shatter",
      "haste",
      "proc",
      "cd",
      "hit",
      "slow",
      "confuse",
      "clarity",
      "wet",
      "freeze",
      "burn",
      "ward",
    ])
      if (c[k]) c[k]--;

    if (!c.ward) c.guard = 0;
    if (c.burn && c.burn % 22 === 0) hurt(c, 1, s.cats[c.burnOwner]);
    c.casting = Math.max(0, (c.casting || 0) - 1);
    c.moving = false;
    if (c.dummy) return;
    cool(c, s.t);
    collect(s, c);
    if (c.bash && c.freeze) {
      c.bash = false;
      c.glide = 0;
    }
    if (c.pouncing && (c.freeze || c.push || c.snare || c.dodge)) {
      c.glide = 0;
      c.pouncing = false;
    }
    if (!c.hp || c.freeze) return;
    const [x, y, aimX, aimY, input] = inputs[i];
    const command =
        c.pouncing && input !== rollCode
          ? c.armor
            ? meleeCode
            : kits[c.skin][0].code
          : input,
      cast =
        c.skin === 5 && Math.abs(command) === stoneCode
          ? Math.sign(command) * 4
          : command,
      originX = c.x,
      originY = c.y;
    // Roll is a single input, just like a cast. Store the direction so a
    // late correction or a change in cursor position cannot bend the arc.
    if (cast === rollCode && !c.rollCD && !c.snare && !c.push && !c.dodge) {
      startRoll(s, c, x, y, aimX, aimY);
      c.rollCD = c.fixed && c.skin === 4 && c.form ? 30 : rollCooldown;
      c.rolling = rollTicks;
      c.dodge = rollTicks;

      c.castTick = s.t;
      c.casting = 0;
      c.action = "dash";
      effect(
        s,
        c,
        { color: classes[c.skin][1], ids: [8] },
        "dash",
        2,
        rollTicks,
      );
      s.effects.at(-1).owner = i;
    }
    const v =
      ((builds[c.skin].speed / 100) *
        (c.snare ? 0 : 1) *
        (c.stormDrag ? 0.82 : 1) *
        (c.confuse ? -1 : 1) *
        (c.haste ? 1.18 : 1) *
        (c.buff === 4 ? 1.25 : 1) *
        (c.skin === 4 && c.proc ? 1.25 : 1) *
        (c.slow ? (c.instinct ? 0.125 : 0.088) : 0.17)) /
      Math.max(1, Math.hypot(x, y));
    c.moving = !!(x || y);
    if (c.dodge || c.push || c.snare) {
      c.glide = 0;
      c.bash = false;
    }
    if (c.glide) {
      c.glide--;
      c.x += c.glideX;
      c.y += c.glideY;
      c.moving = true;
    } else if (c.dodge || c.push) {
      const speed = stride(c, x, y);
      c.x += c.vx * speed;
      c.y += c.vy * speed;
      if (c.dodge) c.dodge--;
      else c.push--;
    } else {
      if (c.stormDrag && c.moving && !c.snare) {
        c.x += 0.032 * Math.sin(s.t / 33);
        c.y += 0.022 * Math.cos(s.t / 33);
      }
      c.x += x * v;
      c.y += y * v;
    }
    for (const tree of trunks) separate(c, tree);
    const d = Math.max(1, Math.hypot(c.x, c.y) / radius);
    c.x /= d;
    c.y /= d;
    resolveWalls(s, c);
    contactMove(s, c);
    if (!c.glide) c.bash = false;
    recoverEcho(s, c);
    if (c.fixed && c.dodge && !c.rolling && (c.skin === 0 || c.skin === 4)) {
      for (const e of s.effects) {
        if (e.owner !== i || e.ridden) continue;
        if (e.type === "tsunami" && wallOverlap(e, c)) {
          e.ridden = true;
          c.guard = Math.max(c.guard, 15);
          c.ward = 150;
          c.resist = [3];
          c.wardColor = colors[7];
          c.waterVeil = true;
          signal(c, "Surf");
        }
        if (
          e.type === "cyclone" &&
          Math.hypot(e.x - c.x, e.y - c.y) <= e.size
        ) {
          e.ridden = true;
          c.slots[2].lock = 0;
          signal(c, "Asa livre");
        }
      }
    }
    if (c.rolling) {
      c.pouncing = false;
      c.rolling--;
      return;
    }
    const ax = aimX - (c.x - originX),
      ay = aimY - (c.y - originY);
    if (c.pouncing) {
      if (c.glide) return;
      c.pouncing = false;
    } else if (
      c.fixed &&
      !c.cd &&
      !c.slots[0].lock &&
      command === (c.armor ? meleeCode : kits[c.skin][0].code) &&
      pounce(s, c, i, ax, ay)
    )
      return;
    else if (c.moving && !cast && !c.casting && (!c.fixed || !(ax || ay)))
      c.angle = Math.atan2(x * v, y * v);
    else if (ax || ay) c.angle = Math.atan2(ax, ay);
    if (c.skin === 6 && c.form) natureBeam(s, c, ax, ay);
    if (
      cast === meleeCode &&
      c.armor &&
      !c.cd &&
      (!c.fixed || !c.slots[0].lock)
    ) {
      c.skill = 0;
      crush(s, c);
      if (c.fixed) {
        c.slots[0].lock = c.slots[0].total = 54;
        basicRhythm(c, s.t);
        if (c.chain !== 3) c.cd = c.recovery = 25;
      }
      return;
    }
    if (
      cast === 10 &&
      (!c.fixed || !c.cd) &&
      !c.ultimate &&
      !c.armor &&
      !c.form
    ) {
      special(s, c, i, ax, ay);
      if (c.fixed) {
        c.cd = c.recovery = 23;
        if (!c.slots[0].lock) c.chain = 0;
      }
      return;
    }
    if (
      cast &&
      !c.cd &&
      (allowed(c.skin, cast) || (c.fixed && cast === skyCode)) &&
      !locked(c, command) &&
      (c.fixed ||
        [...String(Math.abs(cast))].reduce(
          (q, k) => combine(c.skin, q, k),
          "",
        ) === String(Math.abs(cast)))
    ) {
      const magic = c.fixed
          ? arenaSpell(c.skin, command)
          : spell(c.skin, command),
        target = inputs[i][5];
      if (
        magic.type === "mark" &&
        (!Number.isInteger(target) ||
          !canMark(s, c, s.cats[target], magic.range))
      )
        return;
      if (magic.type === "dash" && (c.snare || c.push || c.dodge)) return;
      if (magic.type === "mark") {
        const t = s.cats[target];
        c.angle = Math.atan2(t.x - c.x, t.y - c.y);
        c.casting = 19;
        c.action = magic.root
          ? "root"
          : c.fixed
            ? c.skin === 3
              ? "demon"
              : "claw"
            : "bolt";
        c.castTick = s.t;
        c.glow = magic.color;
        c.cd = magic.root ? 50 : 27;
        effect(s, c, magic, "mark", 1, 26);
        Object.assign(s.effects.at(-1), {
          owner: i,
          target,
          root: magic.root,
          ids: magic.ids,
          damage: magic.damage,
        });
      } else launch(s, c, i, magic, ax, ay);
      if (c.fixed) {
        const index = skillIndex(c, command),
          slot = c.slots[index];
        c.skill = index;
        if (index === 2) c.skyCast = command === skyCode;
        if (command !== skyCode)
          reposition(s, c, i, index, Math.hypot(ax, ay), x, y);
        const scale =
          (c.buff === 1 ? 0.7 : 1) *
          (c.stormDrag ? 1.25 : 1) *
          (transformed(c)
            ? index === 0
              ? 0.72
              : c.skin === 3
                ? 0.25
                : 0.4
            : 1);
        // Recovery is shared across the kit. Haste never removes the response window.
        slot.lock = slot.total = Math.max(
          index === 0 ? 33 : 90,
          Math.ceil(
            (command === skyCode ? magic : kits[c.skin][index]).ticks * scale,
          ),
        );
        c.cd = c.recovery =
          index === 0 ? (c.skin === 5 ? 24 : 20) : transformed(c) ? 20 : 23;
        if (index === 0) basicRhythm(c, s.t);
        return;
      }
      charge(c, cast, s.t);
      c.cd = Math.ceil(
        c.cd *
          (c.buff === 1 ? 0.7 : 1) *
          (c.form && c.skin === 3 ? 0.2 : transformed(c) ? 0.3 : 1) *
          (c.stormDrag ? 1.5 : 1),
      );
    }
  });
  // Living bodies separate; dashes pass through, dummies stay anchored.
  for (let i = 0; i < s.cats.length; i++) {
    const a = s.cats[i];
    if (!a.hp || a.dodge) continue;
    for (const b of s.cats.slice(i + 1)) {
      if (!b.hp || b.dodge) continue;
      const dx = a.x - b.x,
        dy = a.y - b.y,
        d = Math.hypot(dx, dy);
      if (d >= 2 * bodyRadius) continue;
      const shift = (2 * bodyRadius - d) / (a.dummy || b.dummy ? 1 : 2);
      for (const [cat, dir] of [
        [a, 1],
        [b, -1],
      ]) {
        if (cat.dummy) continue;
        cat.x += dir * shift * (d ? dx / d : 1);
        cat.y += dir * shift * (d ? dy / d : 0);
        for (const tree of trunks) separate(cat, tree);
        const k = Math.max(1, Math.hypot(cat.x, cat.y) / radius);
        cat.x /= k;
        cat.y /= k;
      }
    }
  }
  for (const c of s.cats) resolveWalls(s, c);
  s.shots = s.shots.filter((p) => {
    const speed = Math.hypot(p.dx, p.dy);
    if (p.turnAt && p.life === p.turnAt) {
      const caster = s.cats[p.i],
        x = caster.x - p.x,
        y = caster.y - p.y,
        d = Math.hypot(x, y);
      if (d < 0.1) return false;
      p.dx = (speed * x) / d;
      p.dy = (speed * y) / d;
      p.remaining = d;
      p.life = Math.ceil(d / speed);
      p.turnAt = 0;
      p.returning = true;
    }
    if (p.remaining < speed) {
      p.dx *= p.remaining / speed;
      p.dy *= p.remaining / speed;
    }
    p.remaining -= speed;
    p.x += p.dx;
    p.y += p.dy;
    const c = s.cats[p.i];
    if (stopMissile(s, c, p)) return false;
    if (c.fixed && !p.infused && (p.type === "fireball" || p.type === "root")) {
      for (const e of s.effects) {
        if (
          p.type === "root" &&
          e.type === "wall" &&
          e.builder === p.i &&
          !e.seeded &&
          wallOverlap(e, p)
        ) {
          e.seeded = true;
          const angle = Math.atan2(p.dx, p.dy),
            d = clearDistance(s, { ...p, team: c.team }, angle, 2.8);
          effect(
            s,
            {
              x: p.x + Math.sin(angle) * d,
              y: p.y + Math.cos(angle) * d,
              angle,
            },
            p,
            "briar",
            1.7,
            96,
          );
          s.effects.at(-1).owner = p.i;
          signal(c, "Enxerto");
        }
        if (e.owner !== p.i) continue;
        if (
          p.type === "fireball" &&
          e.type === "firewall" &&
          wallOverlap(e, p)
        ) {
          p.infused = true;
          p.damage *= 2;
          signal(c, "Forja");
          break;
        }
        if (
          p.type === "root" &&
          e.type === "garden" &&
          zones(e, e.total - e.life).some(
            (z) => Math.hypot(z.x - p.x, z.y - p.y) <= z.size,
          )
        ) {
          p.infused = true;
          effect(s, p, p, "flower", 2.8, 38);
          for (const ally of s.cats)
            if (
              ally.hp &&
              ally.team === c.team &&
              Math.hypot(ally.x - p.x, ally.y - p.y) <= 2.8
            )
              restore(ally, 3);
          break;
        }
      }
    }
    return true;
  });
  // Sweep opposing projectiles over the tick so fast shards cannot tunnel.
  const flying = [
    ...s.shots,
    ...s.effects.filter((e) => e.type === "sphere" && e.life > 1),
  ];
  const spent = new Set();
  for (let i = 0; i < flying.length; i++) {
    const a = flying[i];
    if (spent.has(a)) continue;
    for (const b of flying.slice(i + 1)) {
      if (
        spent.has(b) ||
        s.cats[a.i ?? a.owner].team === s.cats[b.i ?? b.owner].team
      )
        continue;
      const vx = a.dx - b.dx,
        vy = a.dy - b.dy,
        x = a.x - b.x,
        y = a.y - b.y;
      const k = Math.min(
        1,
        Math.max(0, (x * vx + y * vy) / (vx * vx + vy * vy || 1)),
      );
      if (
        Math.hypot(x - vx * k, y - vy * k) >
        (a.size || shotRadius(a.type)) + (b.size || shotRadius(b.type))
      )
        continue;
      const vapor =
        (a.ids.includes(3) && b.ids.includes(0)) ||
        (a.ids.includes(0) && b.ids.includes(3));
      effect(
        s,
        {
          x: (a.x + b.x - k * (a.dx + b.dx)) / 2,
          y: (a.y + b.y - k * (a.dy + b.dy)) / 2,
        },
        a,
        "clash",
        2.8,
        32,
      );
      Object.assign(s.effects.at(-1), { second: b.color, vapor, born: s.t });
      // Only one contested spark at a time, even for crossing fans.
      if (
        s.t >= (s.nextSpark || 0) &&
        !s.items.some((item) => item.kind === 8)
      ) {
        const { x, y } = s.effects.at(-1);
        const spark = { x, y, kind: 8, ready: s.t + 24, expires: s.t + 264 };
        for (const tree of trunks) separate(spark, tree, 1.2);
        s.items.push(spark);
        s.nextSpark = s.t + 360;
      }
      spent.add(a);
      spent.add(b);
      break;
    }
  }
  if (spent.size) s.effects = s.effects.filter((e) => !spent.has(e));
  s.shots = s.shots.filter((p) => {
    if (spent.has(p)) return false;
    const c = s.cats[p.i];
    const contact = firstContact(s.cats, c.team, p);
    if (!contact) return --p.life > 0 && Math.hypot(p.x, p.y) < radius + 1;
    const { target } = contact;
    p.x = contact.x;
    p.y = contact.y;
    if (p.type === "root" || p.type === "fireball") {
      for (const t of s.cats)
        if (
          Math.hypot(t.x - p.x, t.y - p.y) <= 2.7 + bodyRadius &&
          !intercept(s, c.team, p, t.x - p.x, t.y - p.y)
        )
          hit(c, t, p);
      effect(s, p, p, "spark", 2.7);
      if (p.type === "fireball") effect(s, p, p, "detonate", 2.7, 22);
    } else {
      hit(c, target, p);
      effect(s, p, p, "spark", 1);
    }
    return false;
  });
  if (s.practice) {
    const t = s.cats[1];
    if (t.taken && !s.first) s.first = s.t;
    if (t.hit === 8) s.last = s.t;
    return;
  }
  if (s.t > 3600 && s.t % 30 === 0) {
    for (const c of s.cats)
      if (c.hp && Math.hypot(c.x, c.y) > safeRadius(s)) {
        hurt(c, Math.ceil(c.max * (s.t >= 5040 ? 0.12 : 0.055)));
        c.tint = "#ef7bff";
      }
  }
  capture(s);
  const alive = new Set(s.cats.filter((c) => c.hp).map((c) => c.team));
  if (alive.size <= 1 || s.t >= 5400)
    s.end = alive.size === 1 ? [...alive][0] + 1 : -1;
}
// Recipes use each mage’s four keys. Rotations are deterministic for rollback.
const botSpells = [
  [2, 3, 2, 11, 12, 111, 22],
  [11, 4, 111, 1, 12, 2, 114],
  [1, 3, 22, 12, -11, 111, 11],
  [1, 2, 33, 12, 111, 22, 4],
  [2, 14, 111, 12, 144, 11, 44],
  [1, 22, 444, 12, 2, 111, 3],
  [1, 11, 123, 12, 2, 111, -2],
];
// Leave room to dodge crossfire when more than two sides can attack.
const blueTeamSpells = [2, 111, 2, 11, 12, 111, 22];
const botSpacing = [
  [6, 4, 6, 6, 6, 6, 6],
  [6, 6.1, 6.1, 6.2, 6.15, 6.4, 6.15],
  [6.1, 6.2, 6, 6.25, 6.17, 6.28, 6.2],
  [6, 4, 6, 6, 6, 6, 6],
];
export function bot(s, i) {
  if (s.cats[i].dummy) return idle;
  let c = s.cats[i],
    dist = (b) => Math.hypot(b.x - c.x, b.y - c.y);
  let b = s.cats
    .filter((b) => b.team !== c.team && b.hp)
    .sort((a, b) => dist(a) - dist(b))[0];
  if (!b) return idle;
  if (s.t > 3600 && Math.hypot(c.x, c.y) > safeRadius(s) - 0.8)
    return [...steer(c, -c.x, -c.y, [], s.effects), b.x - c.x, b.y - c.y, 0];
  if (
    s.items.some((d) => d.kind === 7) &&
    Math.hypot(c.x, c.y) > 1.1 &&
    dist(b) > 6
  )
    return [...steer(c, -c.x, -c.y, [], s.effects), b.x - c.x, b.y - c.y, 0];
  const x = b.x - c.x,
    y = b.y - c.y,
    d = dist(b) || 1;
  const command = (key = 0, move = movement) => {
    if (c.fixed && (key === kits[c.skin][0].code || key === meleeCode)) {
      const dx = (b.observedX ?? b.x) - c.x,
        dy = (b.observedY ?? b.y) - c.y;
      // Small, repeatable hand drift. Neither rolls nor jukes retarget the shot.
      const drift = 0.065 * Math.sin(s.t * 0.13 + i * 17 + s.seed);
      return [
        ...move,
        dx * Math.cos(drift) - dy * Math.sin(drift),
        dy * Math.cos(drift) + dx * Math.sin(drift),
        key,
      ];
    }
    return [
      ...move,
      x,
      y,
      key,
      ...([12, 24].includes(key) ? [s.cats.indexOf(b)] : []),
    ];
  };
  const angle = Math.atan2(x, y),
    blockedLane = clearDistance(s, c, angle, d) < d;
  const nearEdge = Math.hypot(c.x, c.y) > safeRadius(s) - 3;
  const away = b.armor && !c.armor;
  const targetRange =
    c.armor || (c.fixed && [5, 7].includes(c.skin))
      ? 2
      : away
        ? 9
        : (botSpacing[s.mode][c.skin] ?? 6);
  const approach = Math.max(-1, Math.min(1, (d - targetRange) * 0.7));
  const side = Math.sin(s.t / 45 + i + (s.seed % 13)) * 0.71;
  let movement =
    d > targetRange + 2
      ? steer(c, x, y, [], s.effects)
      : [(x * approach - y * side) / d, (y * approach + x * side) / d];
  if (nearEdge) movement = steer(c, -c.x, -c.y, [], s.effects);
  else if (!c.armor && !away) {
    const prize = s.items.find(
      (item) =>
        item.ready <= s.t &&
        dist(item) < 4 &&
        (item.kind !== 3 || c.hp < c.max - 15),
    );
    if (prize) movement = steer(c, prize.x - c.x, prize.y - c.y, [], s.effects);
  }
  if (
    c.armor &&
    d < (c.fixed && !c.pounceCD ? pounceRange[c.skin] : meleeReach) &&
    !blockedLane &&
    (!c.fixed || !c.slots[0].lock)
  )
    return command(meleeCode);
  if (
    s.t > 300 &&
    (!c.fixed || !c.cd) &&
    !c.ultimate &&
    !c.form &&
    !c.armor &&
    (s.t + 53 * i) % 90 < (c.fixed ? 18 : 1)
  )
    return command(10);
  if (c.cd || c.freeze || c.dodge) return command();
  if (
    c.fixed &&
    c.skin === 7 &&
    d >= 5 &&
    d <= 10 &&
    !c.slots[2].lock &&
    !blockedLane
  )
    return command(-4);
  if (
    c.fixed &&
    c.skin === 5 &&
    d >= 4 &&
    d <= 8 &&
    !c.slots[2].lock &&
    !blockedLane
  )
    return command(-4);
  // Retry the decision briefly if a basic attack was still recovering.
  const interval = transformed(c)
    ? 32
    : Math.round(60 + (100 - builds[c.skin].speed) * 0.33);
  const beat = s.t + 13 * i + (s.seed % 23);
  if (beat % interval >= (c.fixed ? 20 : 1)) {
    if (
      c.fixed &&
      !blockedLane &&
      beat % 6 === 0 &&
      !c.slots[0].lock &&
      !c.armor &&
      (d < meleeReach ||
        (!c.pounceCD && d < pounceRange[c.skin]) ||
        (![5, 7].includes(c.skin) && d < 15))
    )
      return command(kits[c.skin][0].code);
    return command();
  }
  const n = Math.floor(beat / interval) + i + (Math.floor(s.seed / 13) % 7);
  if (c.fixed || c.skin > 6) {
    const kit = kits[c.skin];
    // Save close-range escapes unless an enemy commits or hides behind cover.
    if (
      c.fixed &&
      !c.slots[2].lock &&
      d <= 17.5 &&
      (blockedLane || b.snare || b.freeze || (d > 7 && d < 13 && n % 3 === 0))
    )
      return command(skyCode);
    for (const index of [2, 1, 0]) {
      const { code } = kit[index];
      if (locked(c, code)) continue;
      if ([12, 24].includes(code) && !canMark(s, c, b, code === 12 ? 16 : 12))
        continue;
      if (code === -1 && c.max - c.hp < 12) continue;
      if (code === -3 && c.skin === 0 && d < 6)
        return [...movement, -x, -y, code];
      if (code === -4 && c.skin === 4) {
        if (d > 4) continue;
        return [...movement, -x, -y, code];
      }
      if (c.skin === 7 && index === 2 && d < 5) continue;
      if (index === 2 && code < 0 && (d > 9 || (c.skin === 5 && d < 4)))
        continue;
      if (blockedLane && code > 0 && code !== 111) continue;
      return command(code);
    }
    return command();
  }
  if (away && d < 4.5) {
    if ([1, 4].includes(c.skin) && !locked(c, 4))
      return [...movement, -x, -y, -4];
    if (canMark(s, c, b, 12) && !locked(c, 24) && !b.snareResist)
      return command(24);
  }
  if (blockedLane) return command([111, 111, 111, 111, 444, 444, 123][c.skin]);
  const pattern =
    s.mode === 3 && c.skin === 0 ? blueTeamSpells : botSpells[c.skin];
  for (let j = 0; j < pattern.length; j++) {
    const code = pattern[(n + j) % pattern.length];
    if (locked(c, code)) continue;
    if ([12, 24].includes(code) && !canMark(s, c, b, code === 12 ? 16 : 12))
      continue;
    if (code < 0 && c.hp === c.max) continue;
    return command(code);
  }
  return command();
}
// Frame n is the state before input n. Never predict a repeated cast.
// Keep the rollback ring independent without serializing the world on every replay.
function snapshot(s) {
  const copy = (entity) => ({ ...entity });
  return {
    ...s,
    items: s.items.map(copy),
    shrines: s.shrines.map(copy),
    cats: s.cats.map((c) => ({
      ...c,
      resist: c.resist.slice(),
      slots: c.slots.map((slot) => ({ ...slot, uses: slot.uses.slice() })),
    })),
    shots: s.shots.map((p) => ({ ...p, ids: p.ids.slice() })),
    effects: s.effects.map((e) => {
      const effect = copy(e);
      if (e.ids) effect.ids = e.ids.slice();
      if (e.lastPulse) effect.lastPulse = copy(e.lastPulse);
      return effect;
    }),
  };
}
export class Rollback {
  constructor(state, humans, local = false, predictionLimit = 90) {
    this.predictionLimit = predictionLimit;
    this.local = local;
    this.s = state;
    this.humans = humans;
    this.frames = new Map();
    this.history = new Map();
    this.last = humans.map(() => -1);
    this.corrections = 0;
    this.dirty = Infinity;
  }
  put(t, i, input) {
    const accepted = this.enqueue(t, i, input);
    this.flush();
    return accepted;
  }
  // Queue all network arrivals between rendered frames, then replay once
  // from the earliest mismatch. Local commands still use put directly.
  enqueue(t, i, input) {
    if (
      !Number.isInteger(t) ||
      t < this.s.t - (this.local ? 0 : 120) ||
      t > this.s.t + 120 ||
      !this.humans.includes(i) ||
      !Array.isArray(input) ||
      (input.length !== 5 && input.length !== 6) ||
      !input.every(Number.isFinite)
    )
      return;
    const row = this.frames.get(t) || [];
    if (row[i]) return;
    row[i] = input;
    this.frames.set(t, row);
    // A later frame cannot confirm a missing earlier command.
    while (this.frames.get(this.last[i] + 1)?.[i]) this.last[i]++;
    if (t < this.s.t) {
      const prev = this.history.get(t)?.used[i];
      if (
        prev &&
        (prev.length !== input.length || input.some((n, j) => n !== prev[j]))
      )
        this.dirty = Math.min(this.dirty, t);
    }
    return true;
  }
  flush() {
    if (this.dirty === Infinity) return;
    const end = this.s.t;
    this.s = snapshot(this.history.get(this.dirty).before);
    this.dirty = Infinity;
    this.corrections++;
    while (this.s.t < end && this.advance()) {}
  }
  get waiting() {
    return this.s.t - Math.min(...this.last) > this.predictionLimit;
  }
  advance() {
    this.flush();
    const t = this.s.t;
    if (this.s.end || this.waiting) return false;
    const used = this.s.cats.map((_, i) => {
      if (!this.humans.includes(i)) return bot(this.s, i);
      const known = this.frames.get(t)?.[i];
      if (known) return known;
      const predicted = [...(this.history.get(t - 1)?.used[i] || idle)];
      predicted.length = 5;
      predicted[4] = 0;
      return predicted;
    });
    // Local opponents have no late frames. Keep just the previous render pose.
    if (this.local) {
      this.history.delete(t - 1);
      this.frames.delete(t);
      this.history.set(t, {
        used,
        before: {
          cats: this.s.cats.map(
            ({ x, y, casting, form, beamAngle, glide, dodge, rolling }) => ({
              glide,
              dodge,
              rolling,
              x,
              y,
              casting,
              form,
              beamAngle,
            }),
          ),
        },
      });
    } else this.history.set(t, { before: snapshot(this.s), used });
    step(this.s, used);
    this.history.delete(t - 121);
    this.frames.delete(t - 121);
    return true;
  }
}
