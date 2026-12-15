export const elements = ["Gelo", "Raio", "Luz", "Fogo", "Sombra", "Folha"];
export const colors = [
  "#70eaff",
  "#f7d458",
  "#fff5ce",
  "#ff784d",
  "#d399ff",
  "#87e686",
];
export const classes = [
  ["Blue", "#398ac6", "#99cbea", [0, 1, 2]],
  ["Red", "#bf4939", "#fc9953", [3, 1, 4]],
  ["White", "#f6e7c8", "#fffbef", [2, 0, 5]],
  ["Dark", "#654793", "#51456b", [4, 0, 3]],
  ["Wild", "#398669", "#edb77c", [5, 3, 2]],
];
export const modes = ["1v1", "FFA · 3", "FFA · 4", "2v2"];
export const count = (m) => [2, 3, 4, 4][m];
export const idle = [0, 0, 0, 0, 0];
export function start(mode, skins) {
  return {
    t: 0,
    shots: [],
    cats: skins.map((skin, i) => {
      const a = (Math.PI * 2 * i) / skins.length + Math.PI;
      return {
        skin,
        x: 5 * Math.cos(a),
        y: 5 * Math.sin(a),
        team: mode === 3 ? i % 2 : i,
        hp: 100,
        cd: 0,
        slow: 0,
        hit: 0,
        angle: -a - Math.PI / 2,
      };
    }),
  };
}
export function spell(skin, code) {
  const ids = [...String(code)].map((k) => classes[skin][3][+k - 1]);
  return {
    ids,
    name: ids.map((i) => elements[i]).join(" + "),
    color: colors[ids.at(-1)],
    damage: 10 + ids.length * 4 + ids.filter((i) => i === 3).length * 4,
  };
}
export function step(s, inputs) {
  if (s.end) return;
  s.t++;
  s.cats.forEach((c, i) => {
    if (!c.hp) return;
    const [x, y, ax, ay, cast] = inputs[i];
    c.cd = Math.max(0, c.cd - 1);
    c.hit--;
    c.slow--;
    const v = (c.slow > 0 ? 0.065 : 0.125) / Math.max(1, Math.hypot(x, y));
    c.x += x * v;
    c.y += y * v;
    const d = Math.max(1, Math.hypot(c.x, c.y) / 7.65);
    c.x /= d;
    c.y /= d;
    if (ax || ay) c.angle = Math.atan2(ax, ay);
    if (!cast || c.cd || !/^[123]{1,3}$/.test(cast)) return;
    const { ids, color, damage } = spell(c.skin, cast);
    c.cd = 18 + ids.length * 5;
    c.hp = Math.min(100, c.hp + ids.filter((n) => n === 2).length * 4);
    let speed = ids.includes(1) ? 0.49 : 0.32;
    s.shots.push({
      x: c.x,
      y: c.y,
      dx: Math.sin(c.angle) * speed,
      dy: Math.cos(c.angle) * speed,
      color,
      damage,
      ids,
      i,
    });
  });
  s.shots = s.shots.filter((p) => {
    p.x += p.dx;
    p.y += p.dy;
    const owner = s.cats[p.i];
    const target = s.cats.find(
      (c) =>
        c.hp &&
        c.team !== owner.team &&
        Math.hypot(c.x - p.x, c.y - p.y) < (p.ids.includes(5) ? 1.18 : 0.78),
    );
    if (!target) return Math.hypot(p.x, p.y) < 8.6;
    target.hp = Math.max(0, target.hp - p.damage);
    target.hit = 8;
    if (p.ids.includes(0)) target.slow = 42;
    if (p.ids.includes(4) && owner.hp) owner.hp = Math.min(100, owner.hp + 6);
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
    (s.t + 13 * i) % 76 === 0 ? (i % 2 ? 12 : 23) : 0,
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
