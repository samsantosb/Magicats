// Distances are in ground units. The preview includes the target's footprint.
export const arenaRadius = 36,
  bodyRadius = 0.5,
  halfCone = Math.acos(0.83),
  fanAngles = [-0.19, 0, 0.19];
export const shotTypes = [
  "kunai",
  "shuriken",
  "fuma",
  "blackSun",
  "ki",
  "bigBang",
  "flask",
  "missile",
  "note",
  "jigNote",
  "gustshot",
  "tornado",
  "moon",
  "shards",
  "root",
  "thorn",
  "orb",
  "snowball",
  "fireball",
];
export const cones = ["cone", "steam", "gust"];
export const shotRadius = (type) =>
  ({
    flask: 0.55,
    ki: 0.44,
    bigBang: 1.58,
    kunai: 0.48,
    shuriken: 0.46,
    fuma: 1.3,
    blackSun: 0.78,
    missile: 0.38,
    note: 0.55,
    jigNote: 0.4,
    gustshot: 0.65,
    tornado: 1.1,
    moon: 1.16,
    fireball: 0.7,
    shards: 0.21,
    root: 0.42,
    thorn: 0.36,
    orb: 0.64,
    snowball: 1.22,
  })[type];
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
        ? p.type === "snowball"
          ? p.range
          : arenaRadius * 2
        : scale * p.range * (cone ? 1.9 : p.type === "tsunami" ? 1 : 1.15),
    width: sphere
      ? 1.85 * scale + bodyRadius
      : shot
        ? (p.size ?? shotRadius(p.type)) + bodyRadius
        : p.basic && p.type === "beam"
          ? 1.05 + bodyRadius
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
export const cityRadius = 60;
export const arenaSize = (s) => (s?.mode === 4 ? cityRadius : arenaRadius);
export function edgeDistance(c, angle, radius = arenaRadius) {
  const projection = c.x * Math.sin(angle) + c.y * Math.cos(angle);
  return (
    Math.sqrt(
      Math.max(0, projection ** 2 + radius ** 2 - c.x ** 2 - c.y ** 2),
    ) - projection
  );
}
export function clearDistance(s, c, angle, range) {
  range = Math.min(range, edgeDistance(c, angle, arenaSize(s)));

  const dx = Math.sin(angle),
    dy = Math.cos(angle);
  for (const tree of coverFor(s))
    range = Math.min(
      range,
      entry(tree.x - c.x, tree.y - c.y, dx, dy, tree.size),
    );
  for (const w of s.effects)
    if ((w.type === "wall" || w.type === "firewall") && w.team !== c.team)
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
export function firstContact(cats, team, p, s) {
  const speed = Math.hypot(p.dx, p.dy);
  if (!speed && p.type !== "snowball") return;
  let distance = speed,
    contact;
  for (const t of cats) {
    if (!t.hp || t.dodge || t.team === team) continue;
    const hit = entry(
      t.x - p.x + p.dx,
      t.y - p.y + p.dy,
      speed ? p.dx / speed : 1,
      speed ? p.dy / speed : 0,
      bodyRadius + (p.size ?? shotRadius(p.type)),
    );
    if (hit <= distance) {
      if (s && (p.inferno || p.type === "snowball" || p.type === "fuma")) {
        const dx = t.x - p.x,
          dy = t.y - p.y,
          d = Math.hypot(dx, dy);
        if (
          clearDistance(s, { x: p.x, y: p.y, team }, Math.atan2(dx, dy), d) +
            1e-6 <
          d
        )
          continue;
      }
      distance = hit;
      contact = {
        target: t,
        x: p.x + p.dx * (hit / (speed || 1) - 1),
        y: p.y + p.dy * (hit / (speed || 1) - 1),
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
// Each pair of flanks has the same sightlines, with clear paths along
// both main boulevards. Artwork, combat and radar share each landmark footprint.
export const cityCover = [
  [12.5, 11.5, 2.1, "fountain"],
  [24, 10, 1.45, "guardian"],
  [40, 9, 1.65, "pillar"],
  [9, 31, 1.95, "cherry"],
  [31, 26, 2.6, "shop"],
  [44, 23, 1.8, "market"],
  [20, 40, 1.6, "bench"],
].flatMap(([x, y, size, monument]) =>
  [1, -1].flatMap((a) =>
    [1, -1].map((b) => ({ x: a * x, y: b * y, size, monument })),
  ),
);
export const coverFor = (s) => (s?.mode === 4 ? cityCover : trunks);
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
export function steer(
  c,
  dx,
  dy,
  cats = [],
  effects = [],
  projectileTeam,
  cover = trunks,
) {
  // Route click-to-move and bots toward the nearer end. A destination
  // inside the wall itself still stops at the near face.
  let closest = 1,
    waypoint;
  for (const w of effects) {
    if (projectileTeam != null && w.team === projectileTeam) continue;
    if (
      w.type !== "wall" &&
      !(projectileTeam != null && w.type === "firewall" && w.hp)
    )
      continue;
    const t = wallEntry(w, c, dx, dy, bodyRadius - 0.001);
    if (t >= closest || wallOverlap(w, { x: c.x + dx, y: c.y + dy })) continue;
    closest = t;
    const a = Math.sin(w.angle),
      b = Math.cos(w.angle);
    const front = (c.x - w.x) * a + (c.y - w.y) * b;
    const side = (c.x - w.x) * b - (c.y - w.y) * a;
    const end = side + t * (dx * b - dy * a) < 0 ? -1 : 1;
    const across = end * (w.size + bodyRadius + 0.18) - side;
    const farCorner = Math.abs(side) > w.size + bodyRadius + 0.05;
    const normal = farCorner
      ? Math.sign(front + (dx * a + dy * b)) * (wallDepth + bodyRadius + 0.09) -
        front
      : Math.abs(front) > wallDepth + bodyRadius - 0.01
        ? Math.sign(front) * (wallDepth + bodyRadius + 0.09) - front
        : 0;
    waypoint = [across * b + normal * a, normal * b - across * a];
  }
  if (waypoint) [dx, dy] = waypoint;
  const d = Math.hypot(dx, dy);
  if (!d) return [0, 0];
  const x = dx / d,
    y = dy / d;
  const obstacles = [...cover];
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
export function wallEntry(w, c, dx, dy, margin = 0) {
  const a = Math.sin(w.angle),
    b = Math.cos(w.angle),
    x = c.x - w.x,
    y = c.y - w.y;
  let near = 0,
    far = Infinity;
  for (const [start, speed, extent] of [
    [x * a + y * b, dx * a + dy * b, wallDepth + margin],
    [x * b - y * a, dx * b - dy * a, w.size + margin],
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

// Resolve a circular body against the finite stone row in wall-local space.
// Blunt faces stop a roll, rounded corners let the cat slide around the ends.
export function wallOverlap(w, c, r = bodyRadius) {
  const a = Math.sin(w.angle),
    b = Math.cos(w.angle),
    x = c.x - w.x,
    y = c.y - w.y;
  const front = x * a + y * b,
    side = x * b - y * a;
  const u = front - Math.max(-wallDepth, Math.min(wallDepth, front));
  const v = side - Math.max(-w.size, Math.min(w.size, side));
  const d = Math.hypot(u, v);
  if (d >= r - 1e-8) return null;
  if (!d) {
    const sign = front < -1e-8 ? -1 : 1;
    return {
      nx: a * sign,
      ny: b * sign,
      depth: wallDepth + r - Math.abs(front),
    };
  }
  return { nx: (a * u + b * v) / d, ny: (b * u - a * v) / d, depth: r - d };
}
export function resolveWalls(s, c) {
  if (!c.hp || c.dummy) return;
  for (let pass = 0; pass < 5; pass++) {
    let moved = false;
    for (const w of s.effects) {
      if (w.type !== "wall") continue;
      const contact = wallOverlap(w, c);
      if (!contact) continue;
      c.x += contact.nx * contact.depth;
      c.y += contact.ny * contact.depth;
      moved = true;
    }
    if (!moved) return;
    for (const t of coverFor(s)) separate(c, t);
    const k = Math.max(1, Math.hypot(c.x, c.y) / arenaSize(s));
    c.x /= k;
    c.y /= k;
  }

  // A newly raised wall may squeeze a cat against a trunk or the boundary.
  // Look for the closest free pocket only if simple projection did not fit.
  const walls = s.effects.filter((e) => e.type === "wall");
  if (!walls.some((w) => wallOverlap(w, c))) return;
  for (let ring = 1; ring <= 20; ring++)
    for (let j = 0; j < 24; j++) {
      const a = (j * Math.PI) / 12,
        x = c.x + 0.2 * ring * Math.cos(a),
        y = c.y + 0.2 * ring * Math.sin(a);
      if (
        Math.hypot(x, y) > arenaSize(s) ||
        coverFor(s).some(
          (t) => Math.hypot(x - t.x, y - t.y) < t.size + bodyRadius,
        ) ||
        walls.some((w) => wallOverlap(w, { x, y }))
      )
        continue;
      c.x = x;
      c.y = y;
      return;
    }
}
