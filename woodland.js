import * as T from "three";
import { trunks } from "./geometry.js";

// Paint once in world coordinates. Red is the canopy, green is the
// broken edge of the sun patches, blue holds small marks of foliage.
export function woodland() {
  const surface = document.createElement("canvas"),
    size = 2048;
  surface.width = surface.height = size;
  const g = surface.getContext("2d");
  let seed = 1789;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const turn = Math.PI * 2;
  function dab(x, y, w, h, a, c) {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x, y, w, h, a, 0, turn);
    g.fill();
  }
  g.fillStyle = "black";
  g.fillRect(0, 0, size, size);
  g.scale(size / 88, size / 88);
  g.translate(44, 44);
  g.globalCompositeOperation = "lighter";
  for (const { x, y } of trunks) {
    const a = -0.64;
    dab(x + 1.5, y - 1, 3.8, 1.22, a, "#520000");
    dab(x + 0.3, y - 0.25, 1.9, 1.18, a, "#780000");
    for (let j = 0; j < 26; j++) {
      const t = turn * next(),
        d = 3.5 * Math.sqrt(next()),
        px = x + 2.5 + d * Math.sin(t),
        py = y - 2 + d * Math.cos(t) * 0.82;
      dab(px, py, 1.1 + next(), 0.6 + next(), a, "#210000");
      for (let k = 0; k < 32; k++) {
        const b = turn * next(),
          r = next() * 2.25;
        dab(
          px + r * Math.sin(b),
          py + r * Math.cos(b),
          0.13 + 0.41 * next(),
          0.08 + 0.14 * next(),
          a + next() * 1.6,
          "#290000",
        );
      }
    }
  }
  for (let j = 0; j < 470; j++) {
    const x = next() * 88 - 44,
      y = next() * 88 - 44;
    for (let k = 0; k < 54; k++) {
      const b = turn * next(),
        d = next() * 2.4,
        rx = d * Math.sin(b);
      dab(
        x + rx,
        y + d * Math.cos(b) * 0.69 - rx * 0.62,
        0.09 + next() * 0.47,
        0.045 + next() * 0.15,
        -0.93 + next() * 0.68,
        "#003200",
      );
    }
  }
  for (let j = 0; j < 3000; j++) {
    const x = next() * 88 - 44,
      y = next() * 88 - 44;
    for (let k = -2; k < 3; k++)
      dab(
        x + k * 0.064,
        y + 0.06 * Math.abs(k),
        0.034,
        0.08 + 0.14 * next(),
        0.22 + k * 0.47,
        "#000075",
      );
  }
  const mask = new T.CanvasTexture(surface);
  return mask;
}

// One transparent sheet for the small plants growing between the roots.
// Curved brush tips, dark undersides and facets of warm reflected light.
export function understory() {
  const sheet = document.createElement("canvas");
  sheet.width = 2048;
  sheet.height = 512;
  const g = sheet.getContext("2d");
  let seed = 763;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function path(d, color) {
    g.fillStyle = color;
    g.fill(new Path2D(d));
  }
  function dab(x, y, w, h, a, c) {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x, y, w, h, a, 0, 6.284);
    g.fill();
  }
  for (let v = 0; v < 4; v++) {
    g.save();
    g.translate(v * 512 + 256, 342);
    dab(0, 4, 202, 39, 0, "#102f4055");
    for (let j = 0; j < 27; j++) {
      const x = next() * 318 - 159,
        y = next() * 49 - 34,
        r = next() * 35 + 16;
      dab(x, y, r, r * 0.69, 0.1, "#1c4244");
      dab(x - 3, y - 9, r * 0.96, r * 0.62, 0.15, "#437154");
      dab(x - r * 0.18, y - 18, r * 0.72, r * 0.37, 0.12, "#8eac58");
    }
    for (let j = 0; j < 90; j++) {
      const x = next() * 368 - 184,
        y = next() * 85 - 42;
      g.save();
      g.translate(x, y);
      g.rotate(x * 0.004 + next() * 1.95 - 0.94);
      const k = 0.28 + next() * 0.82;
      g.scale(k, k);
      path(
        "M0 0 Q-33 -31 7 -83 Q30 -39 0 0",
        ["#214946", "#2b6252", "#507d4f"][j % 3],
      );
      path(
        "M0 -4 Q-29 -31 7 -83 Q-5 -38 0 -4",
        ["#5f985e", "#85b351", "#b5c963"][j % 3],
      );
      path("M-10 -43 Q-4 -71 7 -83 L-4 -50Z", "#e9dd87");
      g.restore();
    }
    if (v % 2 === 0)
      for (const [x, y, k] of [
        [-107, 15, 0.87],
        [-60, 32, 0.57],
        [128, 8, 0.48],
      ]) {
        g.save();
        g.translate(x, y);
        g.scale(k, k);
        path("M-13 0Q3 -24 -10 -53L13 -48 Q22 -12 9 0Z", "#ffe2ab");
        dab(0, -49, 44, 13, -0.11, "#8c4041");
        path(
          "M-46 -46 Q-30 -125 14 -95 Q30 -84 46 -55 Q-4 -38 -46 -46",
          "#df5338",
        );
        path("M-43 -54 Q-20 -114 12 -93L-5 -85L-18 -65Z", "#ff9650");
        for (const [u, w] of [
          [-19, -72],
          [4, -89],
          [18, -63],
          [-3, -58],
        ])
          dab(u, w, 6, 4, -0.4, "#ffebaf");
        g.restore();
      }
    for (let j = 0; j < 13; j++) {
      const x = next() * 360 - 180,
        y = next() * 95 - 84,
        r = 4 + next() * 7;
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257;
        dab(
          x + Math.cos(a) * r,
          y + Math.sin(a) * r,
          r,
          r * 0.68,
          a,
          v % 2 ? "#ffd4c2" : "#fbefc3",
        );
      }
      dab(x, y, r * 0.58, r * 0.6, 0, "#f89e42");
    }
    for (let j = 0; j < 45; j++) {
      const x = next() * 408 - 204,
        y = next() * 57 + 23;
      dab(
        x,
        y,
        5 + next() * 12,
        3 + next() * 5,
        0.77 * Math.sin(j),
        ["#365f4f", "#83ad61", "#bed575", "#f7d48c"][j % 4],
      );
    }
    g.restore();
  }
  const map = new T.CanvasTexture(sheet);
  map.colorSpace = T.SRGBColorSpace;
  const positions = [],
    uv = [],
    indices = [];
  trunks.forEach(({ x, y }, i) => {
    const w = 1.58 + (i % 3) * 0.13,
      off = i * 4;
    for (let k = 0; k < 4; k++) {
      const dx = k % 2,
        dy = k >> 1;
      positions.push(
        x + (dx * 2 - 1) * w,
        0.03 + dy * w * 1.23,
        y + 1.65 - dy * w * 1.58,
      );
      uv.push((((i * 3 + Math.floor(i / 3)) % 4) + dx) / 4, dy);
    }
    indices.push(off, off + 1, off + 2, off + 1, off + 3, off + 2);
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  return new T.Mesh(
    geo,
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  );
}
