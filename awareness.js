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
