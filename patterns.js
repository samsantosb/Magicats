import { bodyRadius } from "./geometry.js";
// Shared by hit tests, ground telegraphs and aim preview. Coordinates are
// local to the target. Each node is [lateral, forward, radius] in field units.
export const hybrids = {
  256: ["grove", "Bosque sagrado"],
  "017": ["prism", "Prisma polar"],
  137: ["fork", "Tridente de plasma"],
  "027": ["halo", "Coroa da aurora"],
  134: ["scythe", "Foice do eclipse"],
  257: ["lotus", "Lótus das marés"],
  357: ["caldera", "Caldeira viva"],
};
const sequence = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const ring = (n, d, r, a = 0) =>
  sequence(n, (i) => [
    Math.cos(a + (i * 2 * Math.PI) / n) * d,
    Math.sin(a + (i * 2 * Math.PI) / n) * d,
    r,
  ]);
const core = [0, 0, 0.36];
export function footprint(type, age = 0) {
  const t = age / 96;
  switch (type) {
    case "carmine":
      return ring(7, 1.08 - t, 0.47, t * 2.6);
    case "blizzard":
      return [core, ...ring(6, 0.66, 0.38, t * 1.6)];
    case "storm":
      return sequence(7, (i) => [(i % 2) * 0.46 - 0.23, (i - 3) * 0.46, 0.4]);
    case "sun":
      return [core, ...ring(4, 0.49, 0.38), ...ring(4, 1, 0.34)];
    case "meteor":
      return [core, ...ring(3, 0.78, 0.54, t * 2)];
    case "void":
      return [[0, 0, 1]];
    case "garden":
      return [core, ...ring(5, 0.72, 0.54)];
    case "crag":
      return sequence(7, (i) => [0, (i - 3) * 0.56, 0.44]);
    case "rain":
      return sequence(7, (i) => [
        (i - 3) * 0.48,
        0.12 * (i - 3) ** 2 - 0.32,
        0.47,
      ]);
    case "cyclone":
      return [core, ...ring(2, 0.8, 0.52, t * 6)];
    case "prism":
      return [core, ...ring(3, 0.53, 0.33), ...ring(3, 1.13, 0.42)];
    case "fork":
      return sequence(9, (i) => [
        ((i % 3) - 1) * (0.5 + 0.28 * Math.floor(i / 3)),
        (Math.floor(i / 3) - 1) * 0.7,
        0.42,
      ]);
    case "halo":
      return ring(9, 1, 0.43, t);
    case "scythe":
      return sequence(9, (i) => [
        1.42 * Math.sin((i - 4) * 0.37),
        1.42 * (Math.cos((i - 4) * 0.37) - 1),
        0.36,
      ]);
    case "grove":
      return [core, ...ring(3, 0.48, 0.4), ...ring(3, 0.95, 0.46, Math.PI / 3)];
    case "lotus":
      return [
        core,
        ...ring(6, 0.53, 0.39),
        ...ring(6, 1.04, 0.37, Math.PI / 6),
      ];
    case "caldera":
      return [[0, 0, 0.53], ...ring(7, 1.3 - t, 0.4, t * 2)];
    default:
      return [[0, 0, 1]];
  }
}
export function zones(e, age) {
  const a = e.angle || 0,
    s = Math.sin(a) * e.size,
    c = Math.cos(a) * e.size;
  return footprint(e.type, age).map(([x, y, r]) => ({
    x: e.x + x * c + y * s,
    y: e.y - x * s + y * c,
    size: r * e.size,
  }));
}

// A cat is hit when its feet are inside this expanded silhouette.
// Only collision and the painted outline use this margin, never the VFX.
export function contactZones(e, age) {
  return zones(e, age).map((z) => ({ ...z, size: z.size + bodyRadius }));
}
