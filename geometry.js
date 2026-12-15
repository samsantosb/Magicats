// Distances are in ground units. The preview includes the target's footprint.
export const arenaRadius = 36,
  bodyRadius = 0.5,
  halfCone = Math.acos(0.83),
  fanAngles = [-0.19, 0, 0.19];
export const shotTypes = ["shards", "root", "orb", "fireball"];
export const cones = ["cone", "steam", "gust"];
export const shotRadius = (type) =>
  ({ fireball: 0.42, shards: 0.21, root: 0.33, orb: 0.3 })[type];
export function delivery(p, scale = 1) {
  const shot = shotTypes.includes(p.type),
    cone = cones.includes(p.type),
    sphere = p.type === "sphere";
  const line = ["bolt", "beam", "chain"].includes(p.type);
  return {
    shot,
    cone,
    line,
    sphere,
    range:
      shot || line || sphere
        ? arenaRadius * 2
        : scale * (cone ? p.range * 1.9 : p.range * 1.15),
    width: sphere
      ? 1.85 * scale + bodyRadius
      : shot
        ? shotRadius(p.type) + bodyRadius
        : p.type === "chain"
          ? 1
          : 0.7 + 0.1 * p.ids.length,
  };
}
// First point of entry, measured along a unit direction.
export function entry(x, y, dx, dy, r) {
  const along = x * dx + y * dy,
    cross = x * dy - y * dx,
    disc = r * r - cross * cross;
  if (disc < 0) return Infinity;
  const h = Math.sqrt(disc);
  return along + h < 0 ? Infinity : Math.max(0, along - h);
}
export function edgeDistance(c, angle) {
  const projection = c.x * Math.sin(angle) + c.y * Math.cos(angle);
  return (
    Math.sqrt(
      Math.max(0, projection ** 2 + arenaRadius ** 2 - c.x ** 2 - c.y ** 2),
    ) - projection
  );
}
export function clearDistance(s, c, angle, range) {
  range = Math.min(range, edgeDistance(c, angle));

  const dx = Math.sin(angle),
    dy = Math.cos(angle);
  for (const tree of trunks)
    range = Math.min(
      range,
      entry(tree.x - c.x, tree.y - c.y, dx, dy, tree.size),
    );
  for (const w of s.effects)
    if (w.type === "wall" && w.team !== c.team)
      range = Math.min(range, wallEntry(w, c, dx, dy));
  return range;
}
export function directedHit(shape, front, side, range) {
  if (shape.line)
    return front >= 0 && front <= range && Math.abs(side) <= shape.width;
  const d = Math.hypot(front, side);
  if (!shape.cone) return d <= range + bodyRadius;
  if (front < 0 || d > range + bodyRadius) return false;
  return (
    Math.abs(side) * Math.cos(halfCone) - front * Math.sin(halfCone) <=
    bodyRadius
  );
}
export function firstContact(cats, team, p) {
  const speed = Math.hypot(p.dx, p.dy);
  if (!speed) return;
  let distance = speed,
    contact;
  for (const t of cats) {
    if (!t.hp || t.dodge || t.team === team) continue;
    const hit = entry(
      t.x - p.x + p.dx,
      t.y - p.y + p.dy,
      p.dx / speed,
      p.dy / speed,
      bodyRadius + shotRadius(p.type),
    );
    if (hit <= distance) {
      distance = hit;
      contact = {
        target: t,
        x: p.x + p.dx * (hit / speed - 1),
        y: p.y + p.dy * (hit / speed - 1),
      };
    }
  }
  return contact;
}

export const trunks = [
  [-12, -8],
  [12, 8],
  [-12, 8],
  [12, -8],
  [0, -16],
  [0, 16],
  [-26, -12],
  [26, -12],
  [-12, 24],
  [12, 24],
  [0, 30],
  [-30, 2],
  [30, 2],
  [-11, -24],
  [11, -24],
  [-18, -4],
  [18, 4],
].map(([x, y]) => ({ x, y, size: 0.95 }));
export function separate(point, obstacle, margin = bodyRadius) {
  const x = point.x - obstacle.x,
    y = point.y - obstacle.y,
    d = Math.hypot(x, y),
    r = obstacle.size + margin;
  if (d >= r) return;
  point.x = obstacle.x + (d ? x / d : 1) * r;
  point.y = obstacle.y + (d ? y / d : 0) * r;
}
export function walkable(p) {
  for (const tree of trunks) separate(p, tree, 0.56);
  return p;
}
// Follow the nearest tangent when a trunk cuts the direct route.
export function steer(c, dx, dy, cats = []) {
  const d = Math.hypot(dx, dy);
  if (!d) return [0, 0];
  const x = dx / d,
    y = dy / d;
  const obstacles = [...trunks];
  for (const other of cats) {
    if (c === other || !other.hp || other.dodge) continue;
    if (Math.hypot(c.x + dx - other.x, c.y + dy - other.y) < bodyRadius * 2) {
      if (Math.hypot(c.x - other.x, c.y - other.y) < bodyRadius * 2 + 0.12)
        return [0, 0];
      continue;
    }
    obstacles.push({ x: other.x, y: other.y, size: bodyRadius });
  }
  let nearest = d,
    turn = 0;
  for (const tree of obstacles) {
    const tx = tree.x - c.x,
      ty = tree.y - c.y,
      r = tree.size + bodyRadius + 0.025;
    if (tx * x + ty * y <= 0) continue;
    const hit = entry(tx, ty, x, y, r);
    if (hit >= nearest) continue;
    nearest = hit;
    const side = tx * y - ty * x;
    turn =
      Math.atan2(ty, tx) +
      (side >= 0 ? 1 : -1) *
        Math.asin(Math.min(1, (r + 0.065) / Math.hypot(tx, ty)));
  }
  return nearest < d
    ? [Math.cos(turn), Math.sin(turn)]
    : [dx / Math.max(0.22, d), dy / Math.max(0.22, d)];
}
export function daylight(t) {
  const phase = (2 * Math.PI * t) / 5400;
  return {
    night: (1 - Math.cos(phase)) * 0.5,
    dusk: Math.max(0, Math.sin(phase)) ** 4,
  };
}

// The long axis follows the caster's right vector. Use the same finite
// rectangle for targeting, movement of projectiles and the painted stones.
export const wallDepth = 0.4;
export function wallShape(c, angle, n, scale) {
  return {
    x: c.x + 2.6 * Math.sin(angle),
    y: c.y + 2.6 * Math.cos(angle),
    angle,
    size: (1.25 + n * 0.38) * scale,
  };
}
export function wallPoint(w, k) {
  return [
    w.x + k * w.size * Math.cos(w.angle),
    w.y - k * w.size * Math.sin(w.angle),
  ];
}
export function wallEntry(w, c, dx, dy) {
  const a = Math.sin(w.angle),
    b = Math.cos(w.angle),
    x = c.x - w.x,
    y = c.y - w.y;
  let near = 0,
    far = Infinity;
  for (const [start, speed, extent] of [
    [x * a + y * b, dx * a + dy * b, wallDepth],
    [x * b - y * a, dx * b - dy * a, w.size],
  ]) {
    if (Math.abs(speed) < 1e-10) {
      if (Math.abs(start) > extent) return Infinity;
      continue;
    }
    const mid = -start / speed,
      half = extent / Math.abs(speed);
    near = Math.max(near, mid - half);
    far = Math.min(far, mid + half);
  }
  return near <= far ? near : Infinity;
}
