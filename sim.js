export const elements = [
  "Gelo",
  "Raio",
  "Luz",
  "Fogo",
  "Sombra",
  "Folha",
  "Escudo",
  "Água",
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
];
export const classes = [
  ["Blue", "#398ac6", "#99cbea", [0, 1, 2, 6, 7]],
  ["Red", "#bf4939", "#fc9953", [3, 1, 4, 6, 7]],
  ["White", "#f6e7c8", "#fffbef", [2, 0, 5, 6, 7]],
  ["Dark", "#654793", "#51456b", [4, 0, 3, 6, 7]],
  ["Wild", "#398669", "#edb77c", [5, 3, 2, 6, 7]],
];
export const modes = ["1v1", "FFA · 3", "FFA · 4", "2v2"];
export const count = (m) => [2, 3, 4, 4][m];
export const idle = [0, 0, 0, 0, 0];
export const radius = 22;
const opposite = { 0: 3, 3: 0, 2: 4, 4: 2, 6: 6 };
export function combine(skin, queue, key) {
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
    shots: [],
    effects: [],
    cats: skins.map((skin, i) => {
      const a = (Math.PI * 2 * i) / skins.length + Math.PI;
      return {
        skin,
        x: 9 * Math.cos(a),
        y: 9 * Math.sin(a),
        team: mode === 3 ? i % 2 : i,
        hp: 100,
        cd: 0,
        slow: 0,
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
export const signatures = [
  "Nevasca lunar",
  "Chuva de cometas",
  "Santuário solar",
  "Buraco negro",
  "Jardim de espinhos",
];
const rites = ["blizzard", "meteor", "sun", "void", "garden"];
export const areas = [...rites, "rain", "sphere"];
export function aim(x, y, ax, ay) {
  const angle = Math.atan2(ax, ay),
    d = Math.min(15, Math.hypot(ax, ay));
  x += Math.sin(angle) * d;
  y += Math.cos(angle) * d;
  const k = Math.max(1, Math.hypot(x, y) / radius);
  return { x: x / k, y: y / k };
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
  for (const t of s.cats) {
    if (!t.hp) continue;
    const dx = e.x - t.x,
      dy = e.y - t.y,
      d = Math.hypot(dx, dy);
    if (d > e.size) continue;
    if (t.team === owner.team) {
      if (e.type === "sun" && age % 24 === 18) t.hp = Math.min(100, t.hp + 5);
      continue;
    }
    if (e.type === "void" && d > 0.25) {
      t.x += (dx * 0.088) / d;
      t.y += (dy * 0.088) / d;
    }
    if (e.type === "sphere") {
      if (e.life % 12 === 0) hit(owner, t, { ids: e.ids, damage: 8 });
      continue;
    }
    if (age % 24 !== 18) continue;
    hit(owner, t, {
      ids: e.ids,
      damage: { meteor: 10, sun: 5, garden: 7, void: 6, rain: 5, blizzard: 7 }[
        e.type
      ],
    });
    if (e.type === "garden") t.freeze = 11;
  }
}

export function spell(skin, code) {
  const self = code < 0,
    ids = [...String(Math.abs(code))]
      .map((k) => classes[skin][3][k - 1])
      .sort((a, b) => a - b);
  const has = (n) => ids.includes(n),
    n = ids.length;
  const steam = has(7) && has(3),
    ice = has(7) && has(0);
  const special = {
    111: [
      rites[skin],
      signatures[skin],
      ["#64edff", "#ff7037", "#fff290", "#b775ff", "#73ff99"][skin],
    ],
    222: ["cone", "Leque astral", colors[ids[0]]],
    333: ["sphere", "Esfera pulsante", colors[ids[0]]],
    555: ["rain", "Chuva de marés", "#4dbaff"],
  }[code];
  if (special)
    return {
      ids,
      type: special[0],
      name: special[1],
      color: special[2],
      damage: 25,
      range: 6,
    };
  const type = has(6)
    ? self
      ? "ward"
      : "wall"
    : self
      ? has(2)
        ? "heal"
        : "nova"
      : ice
        ? "shards"
        : steam
          ? "steam"
          : has(1)
            ? "bolt"
            : has(4) || has(2)
              ? "beam"
              : has(5)
                ? "root"
                : has(3) || has(7)
                  ? "cone"
                  : "orb";
  const name = {
    ward: "Égide",
    wall: "Muralha",
    heal: "Cura em área",
    nova: "Onda",
    shards: "Estilhaços",
    steam: "Vapor",
    bolt: "Relâmpago",
    beam: has(4) ? "Feixe sombrio" : "Feixe solar",
    root: "Semente",
    cone: has(3) ? "Labareda" : "Jato",
    orb: "Orbe glacial",
  }[type];
  const color = steam
    ? "#ffd6ad"
    : ice
      ? "#a2faff"
      : colors[
          { bolt: 1, root: 5, heal: 2 }[type] ?? ids.find((i) => i !== 6) ?? 6
        ];
  return { ids, name, color, type, damage: 7 + n * 5, range: 3 + n * 0.66 };
}
function effect(s, c, p, type, size, life = 17) {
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
  if (!t.hp || c.team === t.team) return;
  const has = (n) => p.ids.includes(n);
  let damage = p.damage;
  if (t.guard && t.resist.some(has)) damage = Math.ceil(damage / 2);
  if (t.wet && has(1)) {
    damage += 10;
    t.wet = 0;
  }
  if (t.guard) {
    const blocked = Math.min(t.guard, damage);
    t.guard -= blocked;
    damage -= blocked;
    if (!damage) return;
  }
  if (has(7) || has(0)) t.burn = 0;
  if (has(7) && !has(3) && !has(0)) t.wet = 180;
  if (has(0)) {
    if (t.wet) {
      t.freeze = 44;
      t.wet = 0;
    }
    t.slow = 65;
  }
  if (has(5)) t.slow = 98;
  if (has(3)) {
    t.freeze = t.slow = 0;
    if (!t.wet && !has(7)) t.burn = 90;
    t.wet = 0;
  }
  if (has(4) && c.hp) c.hp = Math.min(100, c.hp + 4);
  t.hp = Math.max(0, t.hp - damage);
  t.hit = 8;
}
function blocked(s, c, x, y) {
  return s.effects.some(
    (w) =>
      w.type === "wall" &&
      w.team !== c.team &&
      Math.hypot(w.x - x, w.y - y) < w.size,
  );
}
function launch(s, c, i, p, ax, ay) {
  const dx = Math.sin(c.angle),
    dy = Math.cos(c.angle),
    n = p.ids.length;
  c.casting = 19;
  if (areas.includes(p.type)) {
    const moving = p.type === "sphere";
    const target = moving ? c : aim(c.x, c.y, ax, ay);
    effect(s, target, p, p.type, moving ? 1.85 : 4.2, moving ? 84 : 96);
    Object.assign(s.effects.at(-1), {
      owner: i,
      dx: dx * 0.24,
      dy: dy * 0.24,
      ids: p.ids,
    });
    c.cd = moving ? 68 : 100;
    return;
  }
  c.cd = 16 + 8 * n;
  if (p.type === "ward") {
    c.resist = p.ids.filter((n) => n !== 6);
    c.guard = 8 + 6 * n;
    c.ward = 150;
    c.cd = 90;
    return;
  }
  if (p.type === "wall") {
    effect(
      s,
      { x: c.x + dx * 2.6, y: c.y + dy * 2.6, angle: c.angle },
      p,
      "wall",
      1.25 + n * 0.38,
      134,
    );
    s.effects.at(-1).team = c.team;
    c.cd = 75;
    return;
  }
  if (["orb", "root", "shards"].includes(p.type)) {
    const fan = p.type === "shards";
    for (const offset of fan ? [-0.19, 0, 0.19] : [0]) {
      const speed = fan ? 0.46 : 0.34;
      s.shots.push({
        ...p,
        damage: fan ? Math.ceil(p.damage * 0.48) : p.damage,
        x: c.x,
        y: c.y,
        dx: Math.sin(c.angle + offset) * speed,
        dy: Math.cos(c.angle + offset) * speed,
        i,
        life: Math.floor(21 / speed),
      });
    }
    return;
  }
  const line = ["bolt", "beam"].includes(p.type),
    cone = ["cone", "steam"].includes(p.type);
  let range = line ? 16 : cone ? p.range * 1.65 : p.range;
  if (line || cone)
    for (let r = 0.2; r < range; r += 0.2)
      if (blocked(s, c, c.x + dx * r, c.y + dy * r)) {
        range = r;
        break;
      }
  effect(s, c, p, p.type, range);
  for (const t of s.cats) {
    const x = t.x - c.x,
      y = t.y - c.y,
      d = Math.hypot(x, y),
      front = x * dx + y * dy;
    if (!t.hp || d > range) continue;
    if (line && (front < 0 || Math.abs(x * dy - y * dx) > 0.7 + 0.1 * n))
      continue;
    if (cone && front < 0.83 * d) continue;
    if (p.type === "heal") {
      if (t.team === c.team) {
        t.hp = Math.min(100, t.hp + 5 + n * 4);
        t.burn = 0;
      }
      c.cd = 85;
    } else if (t.team === c.team && t !== c && p.ids.includes(2))
      t.hp = Math.min(100, t.hp + 10);
    else hit(c, t, p);
  }
}
export function step(s, inputs) {
  if (s.end) return;
  s.t++;
  s.effects = s.effects.filter((e) => --e.life > 0);
  for (const e of s.effects) if (areas.includes(e.type)) pulse(s, e);
  s.cats.forEach((c, i) => {
    if (!c.hp) return;
    for (const k of ["cd", "hit", "slow", "wet", "freeze", "burn", "ward"])
      if (c[k]) c[k]--;
    if (!c.ward) c.guard = 0;
    if (c.burn && c.burn % 22 === 0) c.hp--;
    c.casting = Math.max(0, (c.casting || 0) - 1);
    c.moving = false;
    if (!c.hp || c.freeze) return;
    const [x, y, ax, ay, cast] = inputs[i];
    const v = (c.slow ? 0.075 : 0.145) / Math.max(1, Math.hypot(x, y));
    c.moving = !!(x || y);
    c.x += x * v;
    c.y += y * v;
    const d = Math.max(1, Math.hypot(c.x, c.y) / radius);
    c.x /= d;
    c.y /= d;
    if (ax || ay) c.angle = Math.atan2(ax, ay);
    if (cast && !c.cd && /^-?[12345]{1,3}$/.test(cast))
      launch(s, c, i, spell(c.skin, cast), ax, ay);
  });
  s.shots = s.shots.filter((p) => {
    p.x += p.dx;
    p.y += p.dy;
    const c = s.cats[p.i];
    if (blocked(s, c, p.x, p.y)) {
      effect(s, p, p, "spark", 0.8);
      return false;
    }
    const target = s.cats.find(
      (t) =>
        t.hp && t.team !== c.team && Math.hypot(t.x - p.x, t.y - p.y) < 0.89,
    );
    if (!target) return --p.life > 0 && Math.hypot(p.x, p.y) < radius + 1;
    if (p.type === "root") {
      for (const t of s.cats)
        if (Math.hypot(t.x - p.x, t.y - p.y) < 2.7) hit(c, t, p);
      effect(s, p, p, "spark", 2.7);
    } else {
      hit(c, target, p);
      effect(s, p, p, "spark", 1);
    }
    return false;
  });
  const alive = new Set(s.cats.filter((c) => c.hp).map((c) => c.team));
  if (alive.size <= 1 || s.t >= 5400)
    s.end = alive.size === 1 ? [...alive][0] + 1 : -1;
}
export function bot(s, i) {
  let c = s.cats[i],
    dist = (b) => Math.hypot(b.x - c.x, b.y - c.y);
  let b = s.cats
    .filter((b) => b.team !== c.team && b.hp)
    .sort((a, b) => dist(a) - dist(b))[0];
  if (!b) return idle;
  let x = b.x - c.x,
    y = b.y - c.y,
    d = dist(b) || 1,
    k = d > 6 ? 1 : d < 3 ? -1 : 0,
    r = Math.sin(s.t / 50 + i) * 0.58;
  return [
    (x * k - y * r) / d,
    (y * k + x * r) / d,
    x,
    y,
    (s.t + 13 * i) % 76 === 0
      ? [5, 111, 333, 51, -4, 222, 555][
          (Math.floor((s.t + 13 * i) / 76) + i) % 7
        ]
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
