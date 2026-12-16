import { meteorWarning, leapTicks, meleeReach, meleeHalfAngle } from "./sim.js";
import { bodyRadius, clearDistance } from "./geometry.js";
// Only visible windups that threaten the current position. Do not predict inputs.
export function imminent(s, me) {
  const c = s.cats[me];
  if (!c?.hp || s.end) return;
  let best;
  const warn = (name, remaining, owner, x) => {
    if (remaining > 0 && (!best || remaining < best.remaining))
      best = { name, remaining, x, id: owner + "-" + (s.t + remaining) };
  };
  for (const e of s.effects) {
    const attacker = s.cats[e.owner];
    if (!attacker || attacker.team === c.team) continue;
    const age = e.total - e.life;
    if (
      e.type === "lances" &&
      e.target === me &&
      attacker.channelEnd === e.release
    )
      warn("Lanças", e.release - s.t, e.owner, attacker.x);
    if (
      !["comet", "bubble", "leap"].includes(e.type) ||
      Math.hypot(e.x - c.x, e.y - c.y) > e.size + bodyRadius
    )
      continue;
    if (e.type === "comet")
      warn(e.electric ? "Raio" : "Meteoro", meteorWarning - age, e.owner, e.x);
    if (e.type === "bubble") warn("Bolha", 27 - age, e.owner, e.x);
    if (e.type === "leap") warn("Salto", leapTicks - age, e.owner, attacker.x);
  }
  for (const a of s.cats) {
    if (!a.windup || !a.hp || a.team === c.team) continue;
    const dx = c.x - a.x,
      dy = c.y - a.y,
      d = Math.hypot(dx, dy);
    if (
      d <= meleeReach &&
      dx * Math.sin(a.strikeAngle) + dy * Math.cos(a.strikeAngle) >=
        d * Math.cos(meleeHalfAngle) &&
      clearDistance(s, a, Math.atan2(dx, dy), d) >= d
    )
      warn("Finalizador", a.windup, a.seat, a.x);
  }
  return best;
}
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
export function placePlates(points, me, width) {
  const placed = [];
  const order = points.map((p, i) => i).filter((i) => points[i]);
  order.sort((a, b) => Number(b === me) - Number(a === me) || a - b);
  for (const i of order) {
    const [x, y] = points[i];
    const side = x < points[me]?.[0] ? -1 : 1;
    const options = [
      [0, 0],
      [side * 142, 0],
      [-side * 142, 0],
      [0, -76],
      [side * 142, -76],
      [-side * 142, -76],
      [0, -152],
    ];
    let best = Infinity;
    for (const [dx, dy] of options) {
      const tx = Math.min(width - 80, Math.max(80, x + dx)),
        ty = Math.max(54, y + dy);
      const overlap = placed.some(
        (p) => p && Math.abs(tx - p[0]) < 138 && Math.abs(ty - p[1]) < 74,
      );
      const cost =
        (overlap ? 500 : 0) + Math.abs(tx - x) + Math.abs(ty - y) * 2;
      if (cost < best) {
        best = cost;
        placed[i] = [tx, ty];
      }
      if (!cost) break;
    }
  }
  return placed;
}
