export { imminent } from "./sim.js";
export const rollWait = (c) =>
  Math.max(
    0,
    ...[
      "rollCD",
      "recoil",
      "leap",
      "freeze",
      "stun",
      "lift",
      "snare",
      "push",
      "dodge",
    ].map((k) => c[k] || 0),
    c.skin === 7 ? c.form || 0 : 0,
  );

// Anchor local HP first. Move nearby plates sideways before adding another row.
export function placePlates(points, me, width, bodies = null) {
  const gap = bodies ? 102 : 142,
    row = bodies ? 44 : 76;
  const placed = [];
  const order = points.map((p, i) => i).filter((i) => points[i]);
  order.sort((a, b) => Number(b === me) - Number(a === me) || a - b);
  for (const i of order) {
    const [x, y] = points[i];
    const side = x < points[me]?.[0] ? -1 : 1;
    const options = [
      [0, 0],
      [side * gap, 0],
      [-side * gap, 0],
      [0, -row],
      [side * gap, -row],
      [-side * gap, -row],
      [0, -2 * row],
      ...(bodies
        ? [
            [2 * side * gap, 0],
            [-2 * side * gap, 0],
            [side * gap, -2 * row],
            [-side * gap, -2 * row],
          ]
        : []),
    ];
    let best = Infinity;
    for (const [dx, dy] of options) {
      const tx = Math.min(width - gap / 2, Math.max(gap / 2, x + dx)),
        ty = Math.max(bodies ? 41 : 54, y + dy);
      const overlap = placed.some(
        (p) =>
          p && Math.abs(tx - p[0]) < gap - 3 && Math.abs(ty - p[1]) < row - 2,
      );
      const covers = bodies?.some(
        (p) =>
          p && Math.abs(p[0] - tx) < 76 && ty > p[1] - 34 && ty < p[1] + 68,
      );
      const cost =
        (covers ? 750 : 0) +
        (overlap ? 500 : 0) +
        Math.abs(tx - x) +
        Math.abs(ty - y) * 2;
      if (cost < best) {
        best = cost;
        placed[i] = [tx, ty];
      }
      if (!cost) break;
    }
  }
  return placed;
}

// Derived from the current rollback snapshot. Do not accumulate hits in the UI.
export function exchange(s, me) {
  const rows = [null, null];
  for (const target of s.cats) {
    const taken = target.seat === me;
    let row;
    for (const n of target.numbers || []) {
      if ((!taken && n.source !== me) || s.t - n.tick >= 90) continue;
      const other = taken ? n.source : target.seat;
      if (!row || row.other !== other || n.tick - row.tick > 30)
        row = { other, amount: 0, count: 0 };
      row.tick = n.tick;
      row.amount += n.amount;
      row.count++;
    }
    const side = Number(taken);
    if (
      row &&
      (!rows[side] ||
        row.tick > rows[side].tick ||
        (row.tick === rows[side].tick && row.amount > rows[side].amount))
    )
      rows[side] = row;
  }
  return rows;
}
export function recentLoss(c, t) {
  let lost = 0;
  for (const n of c.numbers || []) {
    const age = t - n.tick;
    if (age >= 0 && age < 38) lost += n.amount * Math.min(1, (38 - age) / 22);
  }
  return Math.min(c.max - c.hp, lost);
}

import { bodyRadius, shotRadius, clearDistance } from "./geometry.js";
// Only highlight an incoming line that reaches the current footprint before cover.
export function incomingShot(s, me, p) {
  const c = s.cats[me],
    caster = s.cats[p.i];
  if (!c.hp || !caster || caster.team === c.team || p.life <= 0) return false;
  const dx = c.x - p.x,
    dy = c.y - p.y,
    speed = Math.hypot(p.dx, p.dy);
  if (!speed) return false;
  const distance = (p.dx * dx + p.dy * dy) / speed,
    r = (p.size ?? shotRadius(p.type)) + bodyRadius;
  if (
    distance <= 0 ||
    distance >
      Math.min(p.remaining ?? Infinity, speed * Math.min(p.life, 48)) + r ||
    Math.abs(dx * p.dy - dy * p.dx) > speed * r
  )
    return false;
  return (
    clearDistance(
      s,
      { x: p.x, y: p.y, team: caster.team },
      Math.atan2(p.dx, p.dy),
      distance,
    ) >=
    distance - r
  );
}
