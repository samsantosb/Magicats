import {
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
import { hybrids, zones } from "./patterns.js";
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
];

export const affinity = [0, 3, 2, 4, 8, 6];
export const stab = (skin, ids) => (ids.includes(affinity[skin]) ? 1.15 : 1);
export const builds = [
  {
    hp: 177,
    def: 14,
    speed: 94,
    power: 94,
    basic: 1,
    rite: 111,
  },
  {
    hp: 146,
    def: 4,
    speed: 103,
    power: 114,
    basic: 1,
    rite: 111,
  },
  {
    hp: 169,
    def: 10,
    speed: 98,
    power: 88,
    basic: 1,
    rite: 111,
  },
  {
    hp: 154,
    def: 6,
    speed: 100,
    power: 108,
    basic: 1,
    rite: 111,
  },
  {
    hp: 139,
    def: 2,
    speed: 113,
    power: 100,
    basic: 1,
    rite: 111,
  },
  {
    hp: 200,
    def: 18,
    speed: 82,
    power: 92,
    basic: 1,
    rite: 111,
  },
];
export const allowed = (skin, code) =>
  !!builds[skin] && /^-?[1-4]{1,3}$/.test(code);
export const passives = [
  ["Maré fria", "Frio e congelamento duram metade do tempo em você."],
  ["Brasa viva", "Acertos em alvos em chamas causam +3 de dano."],
  ["Aurora", "Toda cura de luz restaura mais 4 HP."],
  ["Pacto lunar", "Recupera 3 HP ao acertar, uma vez por segundo."],
  ["Patas leves", "Corre 25% mais rápido por 1 s após lançar magia."],
  ["Basalto", "Recebe 6 pontos extras de proteção ao criar uma égide."],
];
export const charms = [
  ["Rubi", "Dano direto +30%", "#ff6959"],
  ["Safira", "Recarga −30%", "#56dbff"],
  ["Âmbar", "Alcance e área +25%", "#ffe46c"],
  ["Coração", "Cura 30 HP", "#ff6283"],
  ["Jade", "Movimento +25%", "#5affb0"],
  ["Ametista", "Dano recebido −30%", "#db93ff"],
  ["Pérola", "Regenera 4 HP/s", "#fff9d6"],
  ["Lua cheia", "Especial e elementos prontos", "#fff4ab"],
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
function hurt(t, damage) {
  if (t.buff === 5) damage = Math.max(1, Math.round(damage * 0.7));
  const dealt = t.dummy ? damage : Math.min(t.hp, damage);
  t.hp = Math.max(0, t.hp - dealt);
  if (t.dummy && t.hp === 0) t.hp = 100;
  t.taken += dealt;
  t.lastDamage = dealt;
  t.hits++;
  t.hit = 8;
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
    if (drop.kind === 7) {
      c.ultimate = c.cd = 0;
      for (const slot of c.slots) {
        slot.uses = [];
        slot.lock = 0;
      }
      c.moon = 120;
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
  ["Wild", "#398669", "#edb77c", [5, 2, 7, 8]],
  ["Terra", "#ac693e", "#dab983", [5, 3, 7, 6]],
];
export const modes = ["1v1", "FFA · 3", "FFA · 4", "2v2"];
export const count = (m) => [2, 3, 4, 4][m];
export const idle = [0, 0, 0, 0, 0];
export const radius = 36;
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
export function start(mode, skins) {
  return {
    t: 0,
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
        x: 13 * Math.cos(a),
        y: 13 * Math.sin(a),
        team: mode === 3 ? i % 2 : i,
        slots: Array.from({ length: 4 }, () => ({ uses: [], lock: 0 })),
        ultimate: 0,
        pickups: 0,
        bubble: 0,
        bless: 0,
        hp: builds[skin].hp,
        max: builds[skin].hp,
        def: builds[skin].def,
        haste: 0,
        dodge: 0,
        taken: 0,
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
    "Bolha da maré",
    19,
    "Absorve 38 de dano e recupera até 24 HP em 6 s.",
    "#50daff",
  ],
  [
    "Dilúvio de brasas",
    28,
    "Incendeia o mapa por 4 s após um aviso de 1 s.",
    "#ff743d",
  ],
  [
    "Bênção solar",
    24,
    "Cura 25 HP do time e aumenta dano e velocidade por 6 s.",
    "#ffe58b",
  ],
  [
    "Shadow Ball",
    15,
    "Dispara um orbe sombrio que explode ao contato.",
    "#c084ff",
  ],
  [
    "Dança dos ventos",
    23,
    "Três tornados atravessam a arena e puxam inimigos.",
    "#94ffdd",
  ],
  [
    "Maré de pedra",
    20,
    "Uma frente de rocha causa dano e empurra inimigos.",
    "#ffbc6a",
  ],
];
export const specialTypes = [
  "bubble",
  "firefall",
  "blessing",
  "shadow",
  "twister",
  "quake",
];
function special(s, c, i) {
  const [name, seconds, , color] = ultimates[c.skin],
    type = specialTypes[c.skin];
  c.ultimate = seconds * 60;
  c.castTick = s.t;
  c.casting = 19;
  c.glow = color;
  c.action = type;
  function emit(origin, size, life, angle = c.angle) {
    effect(s, origin, { color }, type, size, life);
    Object.assign(s.effects.at(-1), { owner: i, angle, struck: [] });
  }
  if (type === "bubble") {
    c.burn = 0;
    c.ward = 360;
    c.guard = 38;
    c.resist = [];
    c.bubble = 360;
    emit(c, 1.6, 360);
  } else if (type === "blessing") {
    for (const t of s.cats)
      if (t.team === c.team && t.hp) {
        t.hp = Math.min(t.max, t.hp + 25);
        t.haste = t.bless = 360;
        t.burn = 0;
        emit(t, 2.4, 60);
        s.effects.at(-1).target = s.cats.indexOf(t);
      }
  } else if (type === "firefall") emit({ x: 0, y: 0 }, radius, 300);
  else if (type === "twister") {
    for (let j = -1; j <= 1; j++) emit(c, 2.65, 270, c.angle + j * 0.63);
  } else if (type === "shadow") emit(c, 1.6, 100);
  else emit(c, 6, 96);
}
function resolveSpecial(s, e) {
  const c = s.cats[e.owner],
    age = e.total - e.life,
    dx = Math.sin(e.angle),
    dy = Math.cos(e.angle);
  if (e.type === "bubble" || e.type === "blessing") {
    const t = s.cats[e.target ?? e.owner];
    e.x = t.x;
    e.y = t.y;
    if (!t.hp || (e.type === "bubble" && !t.bubble)) e.life = 1;
    return;
  }
  if (e.type === "twister") {
    e.x += dx * 0.17 + dy * 0.08 * Math.sin(age * 0.075);
    e.y += dy * 0.17 - dx * 0.08 * Math.sin(age * 0.075);
    if (Math.hypot(e.x, e.y) > radius) {
      e.angle += Math.PI * 0.89;
    }
  }
  if (e.type === "shadow" || e.type === "quake") {
    const speed = e.type === "shadow" ? 0.4 : age < 14 ? 0 : 0.36;
    e.x += dx * speed;
    e.y += dy * speed;
    if (Math.hypot(e.x, e.y) > radius + 2) e.life = 1;
  }
  const targets = s.cats.filter((t) => t.hp && t.team !== c.team);
  const dist = (t) => Math.hypot(t.x - e.x, t.y - e.y);
  if (e.type === "shadow") {
    if (blocked(s, c, e.x, e.y)) {
      e.life = 1;
      return;
    }
    if (!targets.some((t) => dist(t) < 1.75) && e.life > 1) return;
    e.life = 1;
    effect(s, e, e, "spark", 3.8, 26);
    for (const t of targets)
      if (dist(t) < 3.8) hit(c, t, { ids: [4], damage: 35 });
    return;
  }
  for (const t of targets) {
    if (e.type === "firefall" && age >= 60 && age % 60 === 0)
      hit(c, t, { ids: [3], damage: 4 });
    if (e.type === "twister" && dist(t) < e.size && !t.dodge) {
      if (!t.dummy) {
        t.x += (e.x - t.x) * 0.08;
        t.y += (e.y - t.y) * 0.08;
      }
      if (age % 20 === 0) hit(c, t, { ids: [8], damage: 7 });
    }
    if (
      e.type === "quake" &&
      age >= 14 &&
      !e.struck.includes(s.cats.indexOf(t)) &&
      !t.dodge
    ) {
      const x = t.x - e.x,
        y = t.y - e.y;
      if (
        Math.abs(dx * x + dy * y) < 1.3 &&
        Math.abs(x * dy - y * dx) < e.size
      ) {
        e.struck.push(s.cats.indexOf(t));
        hit(c, t, { ids: [6], damage: 31 });
        if (!t.dummy) {
          t.vx = dx * 0.38;
          t.vy = dy * 0.38;
          t.push = 12;
        }
      }
    }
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
  if (e.type === "sphere") {
    e.x += e.dx;
    e.y += e.dy;
    if (blocked(s, owner, e.x, e.y) || Math.hypot(e.x, e.y) > radius + 1) {
      e.life = 1;
      return;
    }
  }
  if (e.type !== "sphere" && e.type !== "void" && age % 24 !== 18) return;
  const patches = zones(e, age);
  for (const t of s.cats) {
    if (!t.hp) continue;
    const dx = e.x - t.x,
      dy = e.y - t.y,
      d = Math.hypot(dx, dy);
    if (
      !patches.some(
        (z) => Math.hypot(z.x - t.x, z.y - t.y) <= z.size + bodyRadius,
      )
    )
      continue;
    if (t.team === owner.team) {
      if (e.type === "sphere" && e.ids.includes(2) && e.life % 12 === 0)
        restore(t, 6);

      if (e.type !== "sphere" && age % 24 === 18) {
        if (e.ids.includes(2)) {
          restore(t, 5 + (owner.skin === 2 ? 4 : 0));
          t.confuse = 0;
        }
        if (e.ids.includes(7)) t.burn = 0;
      }
      continue;
    }
    if (!t.dummy && !t.dodge && e.type === "void" && d > 0.25) {
      t.x += (dx * 0.088) / d;
      t.y += (dy * 0.088) / d;
    }
    if (e.type === "sphere") {
      if (e.life % 12 === 0) hit(owner, t, { ids: e.ids, damage: 8 });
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
          storm: 8,
          crag: 7,
          cyclone: 6,
          meteor: 10,
          sun: 5,
          garden: 7,
          void: 6,
          rain: 5,
          blizzard: 7,
        }[e.type] ?? 9,
    });
    if (e.type === "garden") t.freeze = 11;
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
export function spell(skin, code) {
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
      (type === "gust" || (type === "cone" && has(7)) ? 5 : 0),
  };
}
function effect(s, c, p, type, size, life = 27) {
  s.effects.push({
    x: c.x,
    y: c.y,
    angle: c.angle,
    color: p.color,
    type,
    size,
    life,
    total: life,
  });
}
function hit(c, t, p) {
  if (!t.hp || t.dodge || c.team === t.team) return;
  const has = (n) => p.ids.includes(n);
  let damage =
    Math.round(p.damage * (1 + c.shrines * 0.05) * (c.buff === 0 ? 1.3 : 1)) +
    (c.skin === 1 && t.burn ? 3 : 0);
  damage = Math.max(
    1,
    Math.round(
      (((damage *
        stab(c.skin, p.ids) *
        (c.bless ? 1.2 : 1) *
        builds[c.skin].power) /
        100) *
        (100 - t.def)) /
        100,
    ),
  );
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
  if (has(0)) {
    if (t.wet) {
      t.freeze = t.skin === 0 ? 22 : 44;
      t.wet = 0;
    }
    t.slow = t.skin === 0 ? 33 : 65;
  }
  if (has(6)) t.slow = 40;
  if (has(5)) t.slow = 98;
  if (has(3)) {
    t.freeze = t.slow = 0;
    if (!t.wet && !has(7)) t.burn = 90;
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
    t.confuse = 42;
    t.clarity = 180;
  }
  if (has(4) && c.hp) restore(c, 4);
  if (c.hp && c.skin === 3 && !c.proc) {
    c.hp = Math.min(c.max, c.hp + 3);
    c.proc = 60;
  }
  hurt(t, damage);
  t.tint = p.color || colors[p.ids[0]];
}
function blocked(s, c, x, y) {
  return (
    trunks.some((t) => Math.hypot(x - t.x, y - t.y) <= t.size) ||
    s.effects.some(
      (w) =>
        w.type === "wall" &&
        w.team !== c.team &&
        Math.hypot(w.x - x, w.y - y) < w.size,
    )
  );
}
function launch(s, c, i, p, ax, ay) {
  const dx = Math.sin(c.angle),
    dy = Math.cos(c.angle),
    n = p.ids.length;
  c.castTick = s.t;
  c.casting = 19;
  c.action = p.type;
  c.glow = p.color;
  if (c.skin === 4) c.proc = 60;
  const scale = c.buff === 2 ? 1.25 : 1;
  if (p.type === "dash") {
    c.dodge = 11;
    c.vx = dx * 0.45;
    c.vy = dy * 0.45;
    c.cd = 30;
    effect(s, c, p, "dash", 2, 15);
    return;
  }
  if (p.type === "veil") {
    c.burn = 0;
    c.slow = 0;
    c.guard = 6 + 4 * n;
    c.resist = [3];
    c.ward = 120;
    c.cd = 30;
    effect(s, c, p, "veil", 1.6, 23);
    return;
  }
  if (areas.includes(p.type)) {
    const moving = p.type === "sphere";
    const target = moving ? c : aim(c.x, c.y, ax, ay, scale);
    effect(
      s,
      target,
      p,
      p.type,
      (moving ? 1.85 : 4.2) * scale,
      moving ? 84 : 96,
    );
    Object.assign(s.effects.at(-1), {
      owner: i,
      angle: c.angle,
      dx: dx * 0.28 * scale,
      dy: dy * 0.28 * scale,
      ids: p.ids,
    });
    c.cd = moving ? 16 : 18;
    return;
  }
  c.cd = 9 + 3 * n;
  if (p.type === "ward") {
    c.resist = p.ids.filter((n) => n !== 6);
    c.guard = 8 + 6 * n + (c.skin === 5 ? 6 : 0);
    c.ward = 150;
    c.cd = 36;
    return;
  }
  if (p.type === "wall") {
    effect(
      s,
      { x: c.x + dx * 2.6, y: c.y + dy * 2.6, angle: c.angle },
      p,
      "wall",
      (1.25 + n * 0.38) * scale,
      134,
    );
    s.effects.at(-1).team = c.team;
    c.cd = 28;
    return;
  }
  const shape = delivery(p, scale);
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
        let clear = true;
        for (let k = 0.2; k < d; k += 0.2)
          if (blocked(s, c, origin.x + (x * k) / d, origin.y + (y * k) / d)) {
            clear = false;
            break;
          }
        if (clear) {
          target = t;
          range = d;
        }
      }
      if (!target) {
        if (!bounce)
          effect(s, c, p, "bolt", clearDistance(s, c, c.angle, range));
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
      const speed = fan ? 0.46 : 0.34;
      s.shots.push({
        ...p,
        damage: fan ? Math.ceil(p.damage * 0.48) : p.damage,
        x: c.x,
        y: c.y,
        dx: Math.sin(c.angle + offset) * speed,
        dy: Math.cos(c.angle + offset) * speed,
        i,
        remaining: shape.range,
        life: Math.ceil(shape.range / speed),
      });
    }
    return;
  }
  const range =
    shape.line || shape.cone
      ? clearDistance(s, c, c.angle, shape.range)
      : shape.range;
  effect(s, c, p, p.type, range);
  for (const t of s.cats) {
    const x = t.x - c.x,
      y = t.y - c.y,
      d = Math.hypot(x, y),
      front = x * dx + y * dy;
    if (!t.hp || !directedHit(shape, front, x * dy - y * dx, range)) continue;
    if (shape.cone && clearDistance(s, c, Math.atan2(x, y), d) < d) continue;
    if (p.ids.includes(8) && !t.dummy && t.team !== c.team && !t.dodge) {
      t.vx = dx * 0.36;
      t.vy = dy * 0.36;
      t.push = 10;
    }
    if (p.type === "heal") {
      if (t.team === c.team) {
        restore(t, 5 + n * 4 + (c.skin === 2 ? 4 : 0));
        t.burn = t.confuse = 0;
        t.haste = 150;
      }
      c.cd = 33;
    } else if (t.team === c.team && t !== c && p.ids.includes(2))
      restore(t, 10 + (c.skin === 2 ? 4 : 0));
    else hit(c, t, p);
  }
}
export const heatLimit = 6,
  heatWindow = 4 * 60,
  lockTicks = 3 * 60;
export function locked(c, code) {
  return [...String(Math.abs(code))].some((k) => c.slots[k - 1]?.lock > 0);
}
function cool(c, t) {
  for (const slot of c.slots) {
    if (slot.lock) slot.lock--;
    while (slot.uses.length && slot.uses[0] <= t - heatWindow)
      slot.uses.shift();
  }
}
function charge(c, cast, t) {
  for (const key of String(Math.abs(cast))) {
    const slot = c.slots[key - 1];
    if (slot.lock) continue;
    slot.uses.push(t);
    if (slot.uses.length >= heatLimit) {
      slot.lock = lockTicks;
      slot.uses.length = 0;
    }
  }
}
export function step(s, inputs) {
  if (s.end) return;
  s.t++;
  spawn(s);
  s.effects = s.effects.filter((e) => --e.life > 0);
  for (const e of [...s.effects]) {
    if (areas.includes(e.type)) pulse(s, e);
    if (specialTypes.includes(e.type)) resolveSpecial(s, e);
  }
  s.cats.forEach((c, i) => {
    if (!c.hp) return;
    for (const k of [
      "moon",
      "reactionTime",
      "healTime",
      "ultimate",
      "bubble",
      "bless",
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
    if (c.bubble && c.bubble % 60 === 59) c.hp = Math.min(c.max, c.hp + 4);
    if (!c.ward) c.guard = 0;
    if (c.burn && c.burn % 22 === 0) hurt(c, 1);
    c.casting = Math.max(0, (c.casting || 0) - 1);
    c.moving = false;
    if (c.dummy) return;
    cool(c, s.t);
    collect(s, c);
    if (!c.hp || c.freeze) return;
    const [x, y, aimX, aimY, cast] = inputs[i],
      originX = c.x,
      originY = c.y;
    const v =
      ((builds[c.skin].speed / 100) *
        (c.confuse ? -1 : 1) *
        (c.haste ? 1.18 : 1) *
        (c.buff === 4 ? 1.25 : 1) *
        (c.skin === 4 && c.proc ? 1.25 : 1) *
        (c.slow ? 0.088 : 0.17)) /
      Math.max(1, Math.hypot(x, y));
    c.moving = !!(x || y);
    if (c.dodge || c.push) {
      c.x += c.vx;
      c.y += c.vy;
      if (c.dodge) c.dodge--;
      else c.push--;
    } else {
      c.x += x * v;
      c.y += y * v;
    }
    for (const tree of trunks) separate(c, tree);
    const d = Math.max(1, Math.hypot(c.x, c.y) / radius);
    c.x /= d;
    c.y /= d;
    const ax = aimX - (c.x - originX),
      ay = aimY - (c.y - originY);
    if (c.moving && !cast && !c.casting) c.angle = Math.atan2(x * v, y * v);
    else if (ax || ay) c.angle = Math.atan2(ax, ay);
    if (cast === 10 && !c.ultimate) {
      special(s, c, i);
      return;
    }
    if (
      cast &&
      !c.cd &&
      allowed(c.skin, cast) &&
      !locked(c, cast) &&
      [...String(Math.abs(cast))].reduce(
        (q, k) => combine(c.skin, q, k),
        "",
      ) === String(Math.abs(cast))
    ) {
      launch(s, c, i, spell(c.skin, cast), ax, ay);
      charge(c, cast, s.t);
      if (c.buff === 1) c.cd = Math.ceil(c.cd * 0.7);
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
  s.shots = s.shots.filter((p) => {
    const speed = Math.hypot(p.dx, p.dy);
    if (p.remaining < speed) {
      p.dx *= p.remaining / speed;
      p.dy *= p.remaining / speed;
    }
    p.remaining -= speed;
    p.x += p.dx;
    p.y += p.dy;
    const c = s.cats[p.i];
    if (blocked(s, c, p.x, p.y)) {
      effect(s, p, p, "spark", 0.8);
      return false;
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
        if (Math.hypot(t.x - p.x, t.y - p.y) <= 2.7 + bodyRadius) hit(c, t, p);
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
export function bot(s, i) {
  if (s.cats[i].dummy) return idle;
  let c = s.cats[i],
    dist = (b) => Math.hypot(b.x - c.x, b.y - c.y);
  let b = s.cats
    .filter((b) => b.team !== c.team && b.hp)
    .sort((a, b) => dist(a) - dist(b))[0];
  if (!b) return idle;
  if (s.t > 3600 && Math.hypot(c.x, c.y) > safeRadius(s) - 0.8)
    return [...steer(c, -c.x, -c.y), b.x - c.x, b.y - c.y, 0];
  if (
    s.items.some((d) => d.kind === 7) &&
    Math.hypot(c.x, c.y) > 1.1 &&
    dist(b) > 6
  )
    return [...steer(c, -c.x, -c.y), b.x - c.x, b.y - c.y, 0];
  if (dist(b) > 15 && s.t < 900 && !c.shrines) {
    const a = s.shrines
      .filter((a) => a.owner !== c.team)
      .sort((a, b) => dist(a) - dist(b))[0];
    if (a && dist(a) < 16)
      return dist(a) < 3
        ? idle
        : [...steer(c, a.x - c.x, a.y - c.y), b.x - c.x, b.y - c.y, 0];
  }
  let x = b.x - c.x,
    y = b.y - c.y,
    d = dist(b) || 1,
    k = d > 6 ? 1 : d < 3 ? -1 : 0,
    r = Math.sin(s.t / 50 + i) * 0.58;
  return [
    ...(d > 8 ? steer(c, x, y) : [(x * k - y * r) / d, (y * k + x * r) / d]),
    x,
    y,
    s.t > 300 && !c.ultimate && (s.t + 53 * i) % 180 === 0
      ? 10
      : (s.t + 13 * i) % 76 === 0
        ? [
            3,
            builds[c.skin].rite,
            builds[c.skin].basic,
            builds[c.skin].basic * 11,
            c.skin === 3 ? -1 : -4,
            builds[c.skin].rite,
            333,
          ][(Math.floor((s.t + 13 * i) / 76) + i) % 7]
        : 0,
  ];
}
// Frame n is the state before input n. Never predict a repeated cast.
export class Rollback {
  constructor(state, humans) {
    this.s = state;
    this.humans = humans;
    this.frames = new Map();
    this.history = new Map();
    this.last = humans.map(() => -1);
    this.corrections = 0;
  }
  put(t, i, input) {
    if (
      t < this.s.t - 120 ||
      t > this.s.t + 120 ||
      !this.humans.includes(i) ||
      !Array.isArray(input) ||
      input.length !== 5 ||
      !input.every(Number.isFinite)
    )
      return;
    const row = this.frames.get(t) || [];
    if (row[i]) return;
    row[i] = input;
    this.frames.set(t, row);
    this.last[i] = Math.max(this.last[i], t);
    if (t < this.s.t) {
      let old = this.history.get(t);
      if (old && input.some((n, j) => n !== old.used[i][j])) {
        const end = this.s.t;
        this.s = structuredClone(old.before);
        this.corrections++;
        while (this.s.t < end && !this.s.end) this.advance();
      }
    }
  }
  advance() {
    const t = this.s.t;
    if (this.s.end || t - Math.min(...this.last) > 90) return false;
    const used = this.s.cats.map((_, i) => {
      if (!this.humans.includes(i)) return bot(this.s, i);
      let predicted = [...(this.history.get(t - 1)?.used[i] || idle)];
      predicted[4] = 0;
      return this.frames.get(t)?.[i] || predicted;
    });
    this.history.set(t, { before: structuredClone(this.s), used });
    step(this.s, used);
    this.history.delete(t - 121);
    this.frames.delete(t - 121);
    return true;
  }
}
