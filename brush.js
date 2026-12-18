import { wallPoint, shotRadius, clearDistance } from "./geometry.js";
import { zones } from "./patterns.js";
// Closed, tapered brush strokes in screen space. Position and phase come from simulation ticks.
import { screen, cutHeight } from "./art";
import {
  skyCuts,
  grabHeight,
  grabFrames,
  thorStart,
  thorGap,
  armingTicks,
  budPosition,
  liftHeight,
  beamContact,
  beamTicks,
  lanceWindup,
  lanceGap,
  bubbleWarning,
  meteorWarning,
  affinity,
  ultimates,
  meleeHalfAngle,
  bladePose,
  throwPhase,
  hookPull,
  charms,
  areas,
  colors,
} from "./sim";
const pi = Math.PI,
  tau = pi * 2,
  { sin, cos } = Math;
const paper = "#fff4d9";
let g;
function local(x, y, angle, fn) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  fn();
  g.restore();
}
function oval(x, y, w, h, color, angle = 0) {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, Math.abs(w), Math.abs(h), angle, 0, tau);
  g.fill();
}
function glow(x, y, r, c) {
  if (r <= 0) return;
  const grad = g.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, c + "83");
  grad.addColorStop(0.42, c + "41");
  grad.addColorStop(1, c + "00");
  oval(x, y, r, r, grad);
}
function stroke(points, w, c, taper = 1) {
  // Two endpoints have no interior sample to carry a tapered stroke.
  if (points.length === 2) taper = 0;
  g.beginPath();
  for (const side of [1, -1]) {
    for (let k = 0; k < points.length; k++) {
      const i = side === 1 ? k : points.length - 1 - k;
      const [x, y] = points[i],
        a = points[Math.max(0, i - 1)],
        b = points[Math.min(points.length - 1, i + 1)];
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        thick =
          (w * (1 - taper + taper * sin((pi * i) / (points.length - 1)))) /
          (Math.hypot(dx, dy) || 1);
      g.lineTo(x - dy * thick * side, y + dx * thick * side);
    }
  }
  g.closePath();
  if (w > 2.4 && taper && points.length > 6) {
    g.strokeStyle = "#3c244934";
    g.lineWidth = Math.min(2.2, w * 0.19);
    g.stroke();
  }
  g.fillStyle = c;
  g.fill();
}
function curve(n, fn) {
  return Array.from({ length: n + 1 }, (_, i) => fn(i / n));
}
function swirl(x, y, r, squash, angle, width, c, span = 4.7) {
  stroke(
    curve(29, (k) => {
      const a = angle + k * span;
      return [x + r * cos(a), y + squash * r * sin(a)];
    }),
    width,
    c,
  );
}
function shard(x, y, r, angle, c) {
  local(x, y, angle, () => {
    g.beginPath();
    g.moveTo(-r, 0);
    g.lineTo(0, -r * 0.28);
    g.lineTo(r * 0.8, 0);
    g.lineTo(0, r * 0.28);
    g.closePath();
    g.fillStyle = c;
    g.fill();
    g.fillStyle = paper;
    g.beginPath();
    g.moveTo(-r, 0);
    g.lineTo(0, -r * 0.21);
    g.lineTo(r * 0.42, 0);
    g.fill();
  });
}
function fire(x, y, r, a, t, c = "#ff6924") {
  local(x, y, a, () => {
    glow(0, 0, r * 2.2, c);
    for (let j = 0; j < 3; j++) {
      const k = 1 - j * 0.26;
      const points = curve(16, (f) => [
        -r * k * 3.6 * f,
        r * k * f * (sin(f * 6 + t) * 0.5 - 0.16),
      ]);
      stroke(points, r * k * 0.6, [c, "#ffbc39", paper][j], 0.82);
      oval(0, 0, r * k, r * k * 0.83, [c, "#ffbc39", paper][j]);
    }
  });
}
function puff(x, y, r, c, t) {
  for (let j = 0; j < 7; j++) {
    const a = j * 2.4 + t * 0.3,
      d = r * 0.55;
    oval(x + cos(a) * d, y + sin(a) * d, r * 0.56, r * 0.48, c);
    oval(
      x + cos(a) * d,
      y + sin(a) * d - r * 0.19,
      r * 0.47,
      r * 0.33,
      "#fff8df66",
    );
  }
}
// Small ink drawings live in a 200-unit frame. Reuse the outlines, animate
// the joints, highlights and loose strokes in the spell's local coordinates.
const outlines = new Map();
function wash(d, fill, ink, width = 4) {
  if (!outlines.has(d)) outlines.set(d, new Path2D(d));
  const path = outlines.get(d);
  if (fill) {
    g.fillStyle = fill;
    g.fill(path);
  }
  if (ink) {
    g.strokeStyle = ink;
    g.lineWidth = width;
    g.lineJoin = "round";
    g.lineCap = "round";
    g.stroke(path);
  }
}
function cel(x, y, r, a, draw) {
  if (r < 0.22) return;
  local(x, y, a, () => {
    g.scale(r / 100, r / 100);
    draw();
  });
}
const pigments = [
  "#a4e5f0",
  "#efbf67",
  "#fff0b9",
  "#ff9466",
  "#c9a4ea",
  "#abd887",
  "#e7ad76",
  "#79c9e3",
  "#a5e4cb",
  "#e66c89",
  "#a8dfff",
  "#ffbad5",
  "#7de8a6",
  "#6ccfff",
  "#f7c276",
  "#8deaff",
];
const pigment = (e, fallback) =>
  pigments[e.ids?.find((id) => id !== fallback)] ||
  pigments[fallback] ||
  e.color;
function basalt(x, y, r, a, c, ice = false) {
  cel(x, y, r, a, () => {
    const ink = ice ? "#296790" : "#52364a";
    wash(
      "M-54 0L-68 -71L-35 -142L12 -157L50 -129L63 -54L46 2L-9 19Z",
      ice ? "#3faacd" : "#96584b",
      ink,
      7,
    );
    wash(
      "M-54 0L-68 -71L-35 -142L-14 -111L-9 -35L-9 19Z",
      ice ? "#b2faff" : "#d79461",
    );
    wash("M-35 -142L12 -157L50 -129L-14 -111Z", ice ? paper : "#ffe1a1");
    wash("M50 -129L63 -54L46 2L-9 19L22 -53Z", ice ? "#467da8" : "#613946");
    wash(
      "M-53 -98L-15 -110L21 -93L2 -62L28 -51L-20 -19L-8 -48L-21 -61L7 -91Z",
      c,
    );
    wash("M-59 -65L-30 -78M-57 -50L-44 -56M25 -123L41 -127", null, paper, 4);
    if (!ice) {
      wash(
        "M-59 -112Q-68 -145 -38 -148Q-16 -174 10 -153Q38 -155 43 -133Q25 -140 20 -123Q2 -135 -12 -113Q-30 -128 -59 -112Z",
        "#679254",
        "#44523e",
      );
      wash(
        "M-48 -137Q-32 -159 -19 -145Q-3 -164 11 -146Q-21 -146 -28 -132Z",
        "#cde675",
      );
    }
  });
}
// Paint a moving crest along the same normal and span used by the contact test.
function surge(e, age, u) {
  const wet = e.type === "tsunami",
    t = age * 0.17;
  const rise = Math.min(1, (age + 1) / 7, e.life / 9),
    dir = sin(e.angle) < 0 ? 1 : -1;
  const base = curve(28, (k) => screen(...wallPoint(e, k * 2 - 1)));
  stroke(base, u * 0.88, wet ? "#405d8f52" : "#8b445768");
  stroke(base, u * 0.55, wet ? "#84dcd9" : "#f58957");
  for (let j = -6; j <= 6; j++) {
    const k = (dir * j) / 6,
      [x, y] = screen(...wallPoint(e, k));
    const sway = sin(t + j * 0.86),
      h =
        u *
        rise *
        (0.83 + 0.24 * sway + 0.16 * cos(j * 2.5 - t * 0.43) - 0.21 * k * k);
    if (wet) {
      if (j % 3 === 0 || j === -4)
        cel(x, y, h * 1.33, 0.13 * sway, () => {
          g.scale(sin(e.angle) < 0 ? -1 : 1, 1);
          wash(
            "M-92 6Q-52 -8 -44 -58C-38 -154 76 -145 71 -65Q32 -98 25 -63Q12 -17 73 -5Q5 25 -92 6Z",
            "#528db7",
            "#476e96",
            3,
          );
          wash(
            "M-76 5Q-42 -4 -30 -72Q-11 -131 54 -99C5 -104 -18 -15 49 -7Q3 10 -34 6Q-10 -5 -11 -39Q-34 0 -76 5",
            "#83d6d7",
          );
          wash(
            "M-69 -10Q-53 -25 -46 -64C-32 -138 56 -157 76 -69Q61 -82 50 -73Q43 -93 21 -78Q23 -100 -5 -88Q-18 -88 -22 -62L-35 -53Q-35 -29 -69 -10",
            "#edffef",
          );
          wash("M-45 -5Q-15 -9 -9 -54Q-5 -8 -45 -5", paper);
        });
      else {
        puff(x, y - h * 0.3, u * rise * 0.43, "#bfefe8bc", sway);
        swirl(
          x,
          y - h * 0.27,
          u * 0.37,
          0.61,
          t * 0.67 + j,
          u * 0.066,
          paper,
          3.1,
        );
      }
      if (j === 3 || j === -3) koi(x, y - h * 0.65, u * 0.95 * rise, t + j);
    } else {
      flameCrest(x, y - h * 0.98, h * 0.85, pi / 2 + 0.15 * sway, t + j);
      flameCrest(
        x + u * 0.17,
        y - h * 0.47,
        h * 0.42,
        pi / 2 - 0.24 * sway,
        t * 1.4 - j,
      );
    }
    const f = (age * 0.036 + (j + 6) * 0.39) % 1;
    const px = x + u * (0.31 * sin(j + t) + 0.37 * f),
      py = y - h * (1.11 + f);
    if (wet)
      oval(
        px,
        py,
        h * 0.115 * sin(f * pi),
        h * 0.18 * sin(f * pi),
        paper,
        sway,
      );
    else cherryPetal(px, py, h * 0.21 * sin(f * pi), t + j, sway, "#ffdc94");
  }
  stroke(base, u * 0.085, paper);
}
function wall(e, age, u) {
  const c = pigment(e, 6),
    ice = e.ids?.includes(0);
  const half = Math.ceil(e.size / 0.84),
    facing = sin(e.angle) > 0 ? -1 : 1;
  const span = e.size - 0.28;
  for (let j = -half; j <= half; j++) {
    const k = (facing * j) / half;
    const [px, py] = screen(...wallPoint(e, (k * span) / e.size));
    const f = Math.min(
      1,
      Math.max(0, (age - Math.abs(j) * 1.7 + 1) / 9),
      e.life / 13,
    );
    const rise = 1 - (1 - f) ** 3 + 0.09 * sin(pi * f);
    const h =
      u * (0.78 + 0.12 * cos(j * 2.56) + 0.08 * (1 - Math.abs(k))) * rise;
    oval(px, py, u * 0.53 * rise, u * 0.28 * rise, "#40284766");
    if (e.ids?.includes(5)) {
      for (const side of [-1, 1]) {
        const stem = curve(14, (l) => [
          px + side * h * 0.45 * sin(l * 4 + age * 0.05),
          py - h * l * 1.67,
        ]);
        stroke(stem, h * 0.19, "#5c6150", 0.68);
        stroke(stem, h * 0.118, "#99be68");
        petal(...stem[9], h * 0.53, side * 0.76, "#b6db80");
        sakura(...stem[14], h * 0.34, tau * k + age * 0.01, rise);
      }
      continue;
    }
    basalt(px, py, h, k * 0.08, c, ice);
    const damage = 1 - e.hp / e.maxHP;
    if (damage > 0 && Math.abs(j) <= Math.ceil(half * damage)) {
      const crack = [
        [px - h * 0.12, py - h * 1.44],
        [px + h * 0.16, py - h * 1.1],
        [px - h * 0.14, py - h * 0.72],
        [px + h * 0.08, py - h * 0.18],
      ];
      stroke(crack, h * 0.085, "#482a33");
      stroke(crack, h * 0.038, "#ffdf93");
    }
    if (f < 1) puff(px, py, u * 0.48 * sin(pi * f), "#f2cf97a0", j);
    else if (j % 2)
      petal(
        px,
        py - h * (1.85 + 0.21 * sin(j + age * 0.12)),
        u * 0.14,
        j + age * 0.1,
        c,
      );
  }
  if (e.hp < e.maxHP) {
    const [x, y] = screen(e.x, e.y),
      width = u * 1.65;
    const top = y - u * (1.88 + 0.76 * Math.abs(sin(e.angle)) * e.size);
    g.fillStyle = "#37283a";
    g.fillRect(x - width / 2 - 1, top - 1, width + 2, 5);
    g.fillStyle = e.hp < e.maxHP / 3 ? "#ff9360" : "#ffda83";
    g.fillRect(x - width / 2, top, (width * e.hp) / e.maxHP, 3);
  }
}
// Travelling, branching discharges. Rebuild at cel cadence while the light
// envelope and moving front interpolate on every frame.
function thunder(x, y, len, a, u, t, c, seed = 0) {
  local(x, y, a, () => {
    const frame = t / 4 + seed,
      n = Math.min(162, Math.max(8, Math.ceil((len / u) * 3)));
    const path = curve(n, (k) => [
      k * len,
      u *
        (0.19 * sin(k * n * 8.2 + frame * 5) +
          0.34 * sin(k * n * 1.7 + seed + t * 0.3)) *
        sin(k * pi) ** 0.45,
    ]);
    stroke(path, 0.34 * u, "#9c4aff28", 0.36);
    stroke(path, 0.18 * u, "#96518f", 0.32);
    stroke(path, 0.13 * u, c, 0.28);
    stroke(path, 0.066 * u, paper, 0.22);
    for (let j = 3; j < n; j += 7) {
      const [px, py] = path[j],
        side = j % 2 ? 1 : -1;
      const fork = curve(7, (k) => [
        px + Math.min(len - px, u * 1.65) * k,
        py +
          side * u * (k * 1.18 + 0.24 * sin(42 * k + frame + j) * sin(k * pi)),
      ]);
      stroke(fork, 0.073 * u, c);
      stroke(fork, 0.032 * u, paper);
      if (j % 3 === 0) starBloom(px, py, u * (0.22 + 0.11 * sin(t + j)));
    }
    for (let j = 0; j < 3; j++) {
      const k = (t * 0.059 + j / 3) % 1,
        [px, py] = path[Math.floor(k * n)];
      glow(px, py, u * 0.92, c);
      shard(px, py, u * 0.65, 0, paper);
    }
  });
}
// Each ridge is a single moving waterline. Break it into foam only at
// the leading edge, leaving the interior clear enough to see a target.
function tideJet(radius, u, f, t, double) {
  const reach = radius * (0.52 + 0.48 * (1 - (1 - Math.min(1, f * 3.8)) ** 3));
  function point(k, d) {
    const a = (k - 0.5) * 1.16;
    const h =
      reach *
      d *
      (0.963 + 0.019 * sin(13 * k + t) + 0.015 * sin(22 * k - t * 0.72));
    return [h * cos(a), h * sin(a)];
  }
  const pool = g.createLinearGradient(0, 0, reach, 0);
  pool.addColorStop(0, "#65e6ff12");
  pool.addColorStop(0.6, "#219fca40");
  pool.addColorStop(1, "#088eae96");
  g.beginPath();
  g.moveTo(0, 0);
  for (let i = 0; i <= 48; i++) g.lineTo(...point(i / 48, 1));
  g.closePath();
  g.fillStyle = pool;
  g.fill();
  for (let i = 0; i < 6; i++) {
    const k = i / 5;
    const flow = curve(24, (h) =>
      point(k + 0.145 * sin(k * 6 + h * 8 - t) * sin(pi * k), h),
    );
    stroke(flow, u * (i % 2 ? 0.29 : 0.11), i % 2 ? "#48cbbf88" : "#bdffffab");
    if (i % 2) stroke(flow, u * 0.066, "#c8fff5a8");
  }
  if (double) {
    const d = 0.34 + 0.5 * (1 - (1 - f) ** 2);
    const swim = (k) => point(0.5 + 0.17 * sin(7 * k - t), d - 0.31 * k);
    const body = curve(18, swim);
    stroke(body, u * 0.25, "#27658a");
    stroke(body, u * 0.207, "#fff4d9");
    stroke(body.slice(4, 10), u * 0.17, "#ed8756");
    oval(...body[1], u * 0.15, u * 0.15, paper);
    for (const side of [-1, 1])
      petal(...body.at(-1), u * 0.24, pi + side * 0.48 + 0.31 * cos(t), paper);
  }
  for (let i = 0; i < (double ? 3 : 2); i++) {
    const d = i === 0 ? 1 : 0.25 + 0.66 * ((f * 1.52 + i * 0.5) % 1);
    const ridge = curve(48, (k) => point(k, d));
    stroke(ridge, u * (i ? 0.11 : 0.32), i ? "#67eee8a9" : "#207fa8", 0.8);
    stroke(ridge, u * (i ? 0.032 : 0.21), i ? "#e5fff8" : "#54dbda", 0.75);
    if (i) continue;
    stroke(
      curve(48, (k) => point(k, 1.014 + 0.015 * cos(k * 42 - t))),
      u * 0.09,
      "#e3fff3",
      0.74,
    );
    for (let j = 0; j < 5; j++) {
      const k = 0.1 + j * 0.2 + 0.024 * sin(t + j);
      const [x, y] = point(k, 0.99);
      local(x, y, (k - 0.5) * 1.16, () => {
        const size = u * (0.34 + 0.19 * sin(k * pi) + 0.055 * sin(t + j));
        const path = curve(24, (q) => {
          const a = q * 5.4 + 0.38 * sin(t + k * 8),
            r = size * (1 - q * 0.88);
          return [(cos(a) * r - size) * 0.85, sin(a) * r];
        });
        stroke(path, size * 0.32, "#137d9f");
        stroke(path, size * 0.19, "#ecfff6");
        for (let m = 0; m < 5; m++) {
          const p = (f * 1.6 + j * 0.34 + m * 0.2) % 1;
          const w = size * (0.21 + 0.09 * cos(j + m)) * sin(pi * p);
          oval(
            size * (0.07 + 0.75 * sin(p * pi)),
            size * ((m - 2) * 0.46 + p * 0.56),
            w * 1.34,
            w,
            "#eefff5",
            p,
          );
        }
      });
    }
  }
}
function swift(x, y, r, a, t) {
  cel(x, y, r, a, () => {
    const beat = 0.75 + 0.34 * sin(t);
    for (const side of [-1, 1]) {
      g.save();
      g.scale(1, side * beat);
      wash("M39 5Q0 -72 -106 -83Q-49 -48 -36 5Z", "#77b6aa", "#275964", 4);
      wash("M35 0Q-11 -72 -106 -83L-20 -23Z", "#fff4cf");
      g.restore();
    }
    wash(
      "M87 0L55 -8Q42 -28 4 -14L-98 -39L-49 0L-98 39L4 14Q42 28 55 8Z",
      "#e4ffe9",
      "#30576a",
      4,
    );
    wash("M-91 33L-36 1L48 1L-5 12Z", "#4e978b");
    oval(40, -6, 5, 5, "#25394a");
  });
}
function flameCrest(x, y, r, a, t) {
  cel(x, y, r, a, () => {
    g.scale(1, 1 + 0.15 * cos(t));
    wash(
      "M-160 14Q-96 34 -86 -19Q-97 -54 -153 -69Q-66 -78 -25 -45Q-10 -64 -57 -95Q36 -89 68 -45C125 16 53 98 -23 64Q-67 43 -93 74Q-85 39 -36 43Q-62 20 -160 14",
      "#e7664a",
      "#99404c",
      5,
    );
    wash(
      "M-115 -59Q-15 -43 -30 -7Q11 -17 4 -56C99 -17 58 62 -10 37Q-54 17 -92 25Q-12 6 -115 -59",
      "#ffb75e",
    );
    wash("M-44 -25C18 10 30 -44 46 0Q45 47 -44 -25", paper);
  });
}
// A cut-paper feather. The vane folds while the quill stays on the path.
function plume(x, y, size, a, fold, ink) {
  cel(x, y, size, a, () => {
    g.scale(1, fold);
    wash(
      "M-102 4 Q-36 -62 42 -34 L25 -22 Q65 -33 92 -4 Q38 39 -10 26 L3 15 Q-36 32 -102 4Z",
      "#fff5d8",
      ink,
      5,
    );
    wash("M-91 3 Q15 -14 84 -4 Q38 18 -5 18 L11 9 Q-34 20 -91 3Z", ink);
    wash("M-114 8 Q-13 -12 71 -5", null, "#fffef1", 6);
  });
}
function gleam(x, y, size, angle, ink) {
  cel(x, y, size, angle, () => {
    wash(
      "M0 -108 Q8 -12 73 0 Q8 10 0 108 Q-9 11 -73 0 Q-9 -12 0 -108Z",
      "#fffef3",
      ink,
      7,
    );
  });
}
// Use the simulation's clipped endpoints. Keep the animation clock continuous
// across damage pulses, including when a held beam sweeps over a wall.
function dawn(s, e, u, sub) {
  const xdir = sin(e.angle),
    ydir = cos(e.angle);
  const [x, y] = screen(e.x, e.y, 1.04);
  const [ex, ey] = screen(e.x + xdir * e.size, e.y + ydir * e.size, 1.04);
  const L = Math.hypot(ex - x, ey - y);
  if (L < 1) return;
  const a = Math.atan2(ey - y, ex - x),
    clock = s.t + sub,
    t = clock * 0.095;
  const age = clock - e.born;
  const angel = s.cats[e.owner]?.form;
  const pulse = Math.max(0, 1 - age / beamTicks);
  const w =
    ((u * 0.79) / Math.hypot(xdir, ydir * 0.79)) *
    (1 + 0.15 * pulse + (angel ? 0.13 : 0));
  const start = Math.min(L * 0.48, u * 1.22),
    len = L - start;
  const hue = angel ? "#ee97a7" : "#e88945";
  if (!e.held)
    g.globalAlpha *= Math.min(1, Math.max(0, (beamTicks - age + 2) / 4));
  local(x, y, a, () => {
    const haze = g.createLinearGradient(0, -w * 1.8, 0, w * 1.8);
    ["#ffd87200", "#ffab495e", "#fff49399", "#ffb67152", "#fff1ac00"].forEach(
      (c, i) => haze.addColorStop(i / 4, c),
    );
    g.fillStyle = haze;
    g.fillRect(start, -w * 1.8, len, 3.6 * w);
    const n = Math.min(156, Math.ceil((len / u) * 2) + 9);
    // Long translucent washes with a thin, unbroken line of white light.
    for (const side of [-1, 1]) {
      const path = curve(n, (k) => {
        const d = (len * k) / u;
        return [
          start + k * len,
          side *
            w *
            (0.37 + 0.23 * sin(0.9 * d - t + side) + 0.12 * cos(1.35 * d - t)),
        ];
      });
      stroke(path, w * 0.32, side < 0 ? "#ffe489a8" : "#ffad8b88", 0.32);
      stroke(path, w * 0.056, side < 0 ? "#ffffda" : "#ffdda4", 0.3);
    }
    const spine = curve(n, (k) => [
      start + k * len,
      w * 0.06 * sin(((k * len) / u) * 1.72 - t * 1.5),
    ]);
    stroke(spine, w * 0.24, "#ffc454db", 0.2);
    stroke(spine, w * 0.123, "#ffffee", 0.12);
    for (let j = 0; j < 2; j++) {
      const path = curve(n, (k) => {
        const d = (k * len) / u;
        return [
          start + k * len,
          w * (0.92 + 0.24 * sin(0.54 * d - t)) * sin(d * 0.67 - t + j * pi),
        ];
      });
      stroke(path, w * 0.075, j ? "#ffbf64" : "#fffbde", 0.62);
    }
    // A fixed spacing keeps each feather in flight when cover changes the range.
    const travel = clock * 0.151;
    for (let j = -Math.floor(travel / 2.2); travel + j * 2.2 < len / u; j++) {
      const d = travel + j * 2.2,
        side = j % 2 ? 1 : -1;
      const px = start + d * u,
        py = side * w * (1 + 0.43 * cos(d * 0.81 - t + j));
      const size = u * Math.min(1, d, (L - px) / u) * (0.44 + 0.1 * cos(t + j));
      if (j % 3 === 0)
        plume(
          px,
          py,
          size * 1.42,
          0.36 * sin(t + j),
          side * (0.74 + 0.22 * cos(t + j)),
          hue,
        );
      else gleam(px, py, size, -a + 0.12 * sin(t + j), hue);
    }
    const r = Math.min(start * 0.68, u * (0.58 + 0.11 * pulse));
    glow(start, 0, r * 2.2, "#ffbc54");
    for (const side of [-1, 1]) {
      for (let j = 0; j < 3; j++)
        plume(
          start - r * 0.15,
          side * r * (0.72 + j * 0.26),
          r * (0.91 - 0.17 * j),
          side * (2.36 - 0.51 * j + 0.16 * sin(t - j * 0.45)),
          side,
          hue,
        );
    }
    gleam(start, 0, r * 1.28, 0, hue);
    gleam(L, 0, 0.49 * u, -a, hue);
  });
  for (const cat of s.cats) {
    if (!(e.touched & (1 << cat.seat)) || !beamContact(s, e, cat) || cat.dodge)
      continue;
    const ally = cat.team === e.team,
      heal = ally && cat.healTime && 24 - cat.healTime <= age;
    const [px, py] = screen(cat.x, cat.y, 0.28);
    const tone = heal ? "#5ef7bb" : ally ? "#ffefb5" : "#ffa34c";
    const radius = u * (1.04 + 0.28 * (1 - pulse));
    for (const side of [-1, 1]) {
      swirl(px, py, radius, 0.54, t + side * pi * 0.5, u * 0.104, tone, 2.64);
      const h = py - u * (0.7 + (1 - pulse) * 0.85);
      const bx = px + side * radius * 0.92;
      if (heal) {
        cel(bx, h, 0.31 * u, 0, () =>
          wash(
            "M-25 -80H25V-25H80V25H25V80H-25V25H-80V-25H-25Z",
            "#afffd8",
            "#258970",
            10,
          ),
        );
      } else gleam(bx, h, 0.36 * u, 0.16 * side, tone);
    }
  }
}
function torrent(e, u, age) {
  const [x, y] = screen(e.x, e.y, 0.94),
    dx = sin(e.angle),
    dy = cos(e.angle) * 0.79;
  const t = age * 0.226,
    f = age / e.total,
    L = Math.hypot(dx, dy) * u * e.size;
  const bolt = e.type === "bolt",
    beam = e.type === "beam",
    dark = e.ids.includes(4),
    wind = e.type === "gust",
    steam = e.type === "steam",
    flame = e.ids.includes(3) && !steam;
  const c = steam
    ? "#fff0c6"
    : pigment(e, bolt ? 1 : beam ? (dark ? 4 : 2) : wind ? 8 : flame ? 3 : 7);
  const strength =
    beam && e.held
      ? 1
      : beam && e.line && age >= beamTicks
        ? 0.27 * (1 - f)
        : Math.min(1, (1 - f) * 2.1);
  g.globalAlpha *= strength;
  local(x, y, Math.atan2(dy, dx), () => {
    if (bolt) thunder(0, 0, L, 0, u, age, c);
    else if (beam) {
      const n = Math.ceil((L / u) * 2) + 8;
      const width =
        u * (e.line ? 0.75 + 0.08 * sin(pi * f) : 0.32 + 0.16 * sin(pi * f));
      const path = curve(n, (k) => [
        L * k,
        u * 0.07 * sin(((k * L) / u) * 1.9 - t),
      ]);
      stroke(path, width * 1.6, c + "55", 0.3);
      stroke(path, width, dark ? "#47345c" : "#e4a35c", 0.22);
      stroke(path, width * 0.62, dark ? "#9060aa" : paper, 0.12);
      for (let j = 0; j < 3; j++) {
        const ribbon = curve(n, (k) => [
          k * L,
          width * 1.12 * sin((k * L) / u - t + j * 2.094),
        ]);
        stroke(ribbon, u * (j === 1 ? 0.082 : 0.043), j ? c : paper, 0.55);
      }
      for (let d = u * (1.4 + (t % 3)); d < L; d += u * 3) {
        if (dark) {
          swirl(d, 0, u * 0.47, 1, t + d, u * 0.14, "#201637", 4);
          petal(d, u * 0.66 * sin(d), u * 0.28, t + d, "#fcaaff");
        } else starBloom(d, u * 0.26 * cos(d), u * 0.36);
      }
      if (dark) vortex(u, 0, u * 0.62, t * 0.3, c, true);
      else sunwheel(u, 0, u * 0.46, t * 0.35);
    } else {
      // Undo screen rotation so the painted wave follows the projected cone.
      g.rotate(-Math.atan2(dy, dx));
      g.scale(1, 0.79);
      g.rotate(pi / 2 - e.angle);
      const radius = u * e.size,
        reach = Math.min(1, 0.3 + f * 4);
      if (!steam && !wind && !flame)
        return tideJet(
          radius,
          u,
          f,
          t,
          e.ids.filter((id) => id === 7).length > 1,
        );
      for (let j = -3; j <= 3; j++) {
        const a = j * 0.166,
          len = radius * reach * (0.94 + 0.055 * cos(j + t));
        const path = curve(28, (k) => [
          len * k * cos(a),
          len * k * (sin(a) + 0.035 * sin(k * 7 - t + j)),
        ]);
        stroke(
          path,
          u * 0.43,
          (steam
            ? "#efddcd"
            : wind
              ? "#85dabe"
              : flame
                ? "#f74b1b"
                : "#2299cd") + "7a",
        );
        stroke(path, u * 0.22, c + "b5");
        stroke(path, u * 0.035, paper);
        const [px, py] = path.at(-1),
          r = u * (0.65 + 0.13 * sin(t + j));
        if (steam) puff(px, py, r, "#e7f7ffac", t + j);
        else if (wind) {
          swirl(px - r * 0.56, py, r, 0.75, -t + j, u * 0.14, "#65d7b0");
          swirl(px - r * 0.56, py, r * 0.9, 0.75, -t + j, u * 0.07, paper);
          petal(px, py, r * 0.52, a + t, c);
        } else if (flame) flameCrest(px, py, r, a, t + j);

        for (let q = 0; q < 3; q++) {
          const k = (age * 0.055 + q / 3 + 0.146 * (j + 3)) % 1;
          const [sx, sy] = path[Math.floor(k * 28)];
          petal(
            sx,
            sy + r * 0.42 * cos(q + j + t),
            r * 0.27,
            a + 0.4 * sin(t + q),
            q ? paper : c,
          );
        }
      }
    }
    glow(0, 0, u * 1.3, c);
  });
}
function flower(x, y, r, t, kind) {
  const lotus = kind === "lotus",
    grove = kind === "grove";
  for (let j = 0; j < 7; j++) {
    const a = t * 0.15 + (j * tau) / 7;
    petal(
      x + cos(a) * r * 0.49,
      y + sin(a) * r * 0.32,
      r * 0.59,
      a,
      lotus ? "#55b9bc" : "#418957",
    );
  }
  const h = r * (grove ? 1.65 : 0.72);
  if (!lotus) {
    stroke(
      [
        [x, y],
        [x + r * 0.21, y - h * 0.47],
        [x, y - h],
      ],
      r * 0.13,
      grove ? "#704442" : "#26564a",
      0.35,
    );
    for (const side of [-1, 1])
      petal(x + side * r * 0.35, y - h * 0.48, r * 0.4, side * 0.5, "#b1e36a");
  }
  for (let i = 0; i < 8; i++) {
    const a = -pi / 2 + (i - 3.5) * 0.44;
    petal(
      x + r * 0.44 * cos(a),
      y - h + r * 0.45 * sin(a),
      r * 0.47,
      a,
      grove ? (i % 2 ? "#ffd383" : "#fff4c5") : i % 2 ? "#ff89ad" : "#ffe5da",
    );
  }
  starBloom(x, y - h, r * 0.33);
}
function fieldArt(e, age, u) {
  const phase = age % 24,
    f = phase / 24,
    fall = Math.max(0, 1 - phase / 18);
  const impact = Math.max(0, 1 - Math.abs(phase - 18) / 6);
  const t = age * 0.105,
    kind = e.type;
  const [cx, cy] = screen(e.x, e.y);
  const span = e.size * u;
  if (kind === "copse") {
    const rise = Math.min(1, age / 15, e.life / 16);
    if (age < 49) swirl(cx, cy, span, 0.79, t, 0.065 * u, "#afffbd", tau);
    else
      for (let k = 0; k < 14; k++) {
        const a = (k * tau) / 14 + t * 0.035;
        petal(
          cx + span * cos(a),
          cy + span * 0.79 * sin(a),
          u * 0.17 * rise,
          a + pi / 2,
          k % 2 ? "#ffdee9" : "#daf5a6",
        );
      }
    for (const side of [-1, 1]) {
      const b = budPosition(e, side),
        [x, y] = screen(b.x, b.y);
      const charging = e.side === side && e.aim != null;
      const q = charging ? (age - e.aimAge) / 12 : 0;
      const h = u * rise * (1.56 + 0.09 * sin(t + side) + 0.18 * q);
      if (charging) {
        const end = screen(
          b.x + Math.sin(e.aim) * e.budRange,
          b.y + Math.cos(e.aim) * e.budRange,
        );
        stroke([[x, y], end], u * 0.1, "#59353977");
        stroke([[x, y], end], u * 0.055, "#fff4ad");
        starBloom(
          x + (end[0] - x) * 0.22,
          y + (end[1] - y) * 0.22,
          u * (0.1 + 0.19 * q),
        );
      }
      oval(x, y, h * 0.52, h * 0.17, "#24483d66");
      glow(x, y - h * 0.54, h * 0.82, charging ? "#fffba3" : "#93e9a2");
      cel(x, y, h, 0.09 * sin(t + side), () => {
        for (const dir of [-1, 1]) {
          oval(25 * dir, -15, 29, 12, "#24594a", -0.46 * dir);
          oval(25 * dir, -19, 26, 9, "#85c96d", -0.46 * dir);
        }
        wash(
          "M-21 -9 Q-14 -30 -27 -47 L25 -47 Q13 -28 22 -9 Q0 2 -21 -9Z",
          "#be8150",
          "#543b38",
          3,
        );
        for (let k = 0; k < 7; k++) {
          const a = (k * tau) / 7 + 0.12 * sin(t);
          oval(cos(a) * 33, -63 + sin(a) * 33, 21, 16, "#873f4b", a);
          oval(
            cos(a) * 33,
            -65 + sin(a) * 33,
            19,
            14,
            charging ? "#fff3a6" : side < 0 ? "#ff9fa7" : "#ffcd80",
            a,
          );
        }
        wash(
          "M-30 -68 L-29 -98 L-9 -85 Q0 -88 10 -85 L30 -98 L30 -68 Q35 -35 0 -34 Q-36 -36 -30 -68Z",
          "#ffefba",
          "#76453e",
          3,
        );
        for (const dir of [-1, 1]) {
          oval(dir * 14, -62, 4, charging ? 3 : 7, "#372633");
          oval(dir * 20, -51, 6, 3, "#ee9579");
        }
        oval(0, -55, 4, 3, "#a34c46");
        stroke(
          [
            [-7, -48],
            [0, -52],
            [7, -48],
          ],
          2,
          "#713e3d",
        );
      });
    }
    return;
  }
  const nodes = zones(e, age).sort((a, b) => a.y - b.y);
  if (kind === "lotus" || kind === "rain") koi(cx, cy, span * 0.73, t);
  if (kind === "halo" || kind === "sun")
    sunwheel(cx, cy - u * 1.48, u * (0.76 + 0.18 * impact), t);
  if (kind === "storm" || kind === "fork") {
    const c = kind === "fork" ? "#ff9275" : "#ffcf56";
    const path = zones(e, age).map((n) => screen(n.x, n.y));
    stroke(path, u * 0.12, c);
    stroke(path, u * 0.05, paper);
  }
  nodes.forEach((node, i) => {
    const [x, y] = screen(node.x, node.y),
      r = node.size * u,
      a = t + i * 2.4;
    if (
      x < -r * 2 ||
      y < -r * 2 ||
      x > innerWidth + r * 2 ||
      y > innerHeight + u * 9
    )
      return;
    const bloom =
      0.25 +
      0.75 * Math.min(1, Math.max(0, (age - i * 0.54) / 13), e.life / 14);
    if (impact) glow(x, y, r * 1.23 * impact, e.color);
    if (phase >= 18)
      swirl(
        x,
        y,
        r * Math.sqrt((phase - 18) / 6),
        0.79,
        a,
        u * 0.07,
        paper,
        5.6,
      );
    switch (kind) {
      case "carmine": {
        const d = r * (0.32 + 0.12 * sin(a));
        const h = y - u * fall * 5;
        stroke(
          [
            [x + u * fall, y - u * fall * 9],
            [x + 0.1 * u, h - 0.3 * u],
            [x, h],
          ],
          d * 0.62,
          "#f1789ac4",
        );
        oval(x, h, d * 0.65, d, "#a7355f", 0.16);
        oval(x - d * 0.17, h - d * 0.3, d * 0.21, d * 0.36, "#ffdaaf", 0.25);
        if (impact) swirl(x, y, r * impact, 0.72, a, u * 0.12, "#ff7190");
        break;
      }
      case "caldera":
      case "meteor": {
        const px = x + u * fall * 2.8,
          py = y - u * fall * 6;
        if (kind === "caldera")
          basalt(x, y, r * (0.32 + impact * 0.32), 0.15 * cos(a), "#ff824d");
        if (fall) {
          fire(px, py, r * 0.29, 2, t * 3 + i);
          flameCrest(px, py, r * 0.5, 2, t * 3 + i);
        } else burst(x, y, r, (phase - 18) / 6, "#ffa344");
        break;
      }
      case "storm":
      case "fork": {
        const h = u * (3 + 0.82 * cos(i) + impact);
        const c = kind === "fork" ? "#ff8156" : "#ffc849";
        puff(x + u * 0.55, y - h, r * 0.67, "#544574cb", a);
        thunder(x, y, h, -1.43, u * 0.73, age, c, i);
        starBloom(x, y, u * (0.29 + 0.34 * impact));
        break;
      }
      case "crag": {
        const rise =
          bloom * (0.7 + 0.35 * sin(f * tau - 1 - i * 0.5) + impact * 0.4);
        oval(x, y, r * 0.88, r * 0.36, "#472e4066");
        basalt(x, y, r * rise, 0.26 * sin(i * 4), "#ffb733");
        for (let j = 0; j < 3; j++) {
          const k = (f + j / 3) % 1;
          basalt(
            x + r * 0.72 * sin(j * 4 + i),
            y - r * k * 1.72,
            r * 0.185 * (1 - k),
            a + k * 5,
            "#ffbc66",
          );
        }
        if (impact) puff(x, y, r * 0.65 * impact, "#f8deb17d", a);
        break;
      }
      case "prism":
      case "blizzard": {
        const h = r * (0.54 + 0.25 * impact + 0.1 * cos(a));
        if (kind === "prism") basalt(x, y, h, 0.32 * cos(i), "#e5acff", true);
        else
          for (let j = -1; j <= 1; j++)
            shard(
              x + j * r * 0.33,
              y - h * 0.46,
              h * (1 - 0.34 * Math.abs(j)),
              pi / 2 + j * 0.65,
              "#41cfff",
            );
        swirl(x, y - r * 0.42, r * 0.9, 0.48, a, u * 0.056, "#ceffff");
        for (let j = 0; j < 3; j++)
          shard(
            x + r * 0.6 * sin(a),
            y - r * (0.8 + ((f + i * 0.175) % 1)),
            u * 0.22,
            a + (j * pi) / 3,
            "#cefcff",
          );
        break;
      }
      case "cyclone": {
        for (let j = 0; j < 8; j++) {
          const d = r * (0.2 + 0.118 * j),
            px = x + r * 0.22 * sin(a + j * 0.4),
            py = y - j * u * 0.38;
          swirl(
            px,
            py,
            d,
            0.45,
            a * 2 + j,
            u * 0.11,
            j % 2 ? paper : "#7bf3d6",
          );
          petal(
            px + d * cos(a * 2 + j),
            py + d * 0.45 * sin(a * 2 + j),
            u * 0.24,
            j + a,
            j % 2 ? "#ffbb65" : "#99f168",
          );
        }
        break;
      }
      case "rain": {
        const mist = g.createRadialGradient(x, y, 0, x, y, r);
        mist.addColorStop(0, "#227fcf62");
        mist.addColorStop(1, "#209aca00");
        oval(x, y, r, r * 0.79, mist);
        swirl(
          x,
          y,
          r * (0.76 + 0.08 * cos(a)),
          0.58,
          a * 0.48,
          u * 0.04,
          "#c5fdf6b5",
          2.7,
        );
        for (let j = 0; j < 4; j++) {
          const k = (age / 27 + j * 0.25 + i * 0.213) % 1;
          const px = x + r * 0.69 * cos(j * 5 + i),
            py = y + r * 0.5 * sin(7 * j + i);
          if (k < 0.72) {
            const fall = 1 - (k / 0.72) ** 1.5;
            const sx = px + u * 0.94 * fall,
              sy = py - u * 4.6 * fall;
            stroke(
              [
                [sx + u * 0.16, sy - u * 0.91],
                [sx + 0.04 * u, sy - u * 0.35],
                [sx, sy],
              ],
              u * 0.075,
              "#78e6ff",
            );
            oval(sx, sy, 0.064 * u, 0.14 * u, "#eeffff", 0.19);
          } else {
            const p = (k - 0.72) / 0.28;
            swirl(
              px,
              py,
              p * r * 0.6,
              0.48,
              a,
              u * 0.046 * (1 - p),
              paper,
              5.75,
            );
          }
        }
        if (phase >= 16) {
          const p = (phase - 16) / 8;
          for (let j = 0; j < 5; j++) {
            const a = j * 1.256 + i;
            const px = x + cos(a) * r * p,
              py = y + sin(a) * r * p * 0.64 - u * 0.67 * sin(p * pi);
            oval(px, py, u * 0.1 * (1 - p), u * 0.17 * (1 - p), "#c8ffff", a);
          }
        }
        break;
      }
      case "sun":
      case "halo": {
        const grad = g.createLinearGradient(x, y - u * 5, x, y);
        grad.addColorStop(0, "#ffe18a00");
        grad.addColorStop(1, "#ffed83ce");
        stroke(
          [
            [x + u, y - u * 5],
            [x, y],
          ],
          r * (0.24 + 0.18 * impact),
          grad,
          0.1,
        );
        starBloom(x, y - r * 0.38, r * (0.43 + 0.22 * impact));
        for (let j = 0; j < 3; j++)
          petal(
            x + r * 0.56 * sin(a + j * 2),
            y - r * ((f + j / 3) % 1) * 2,
            u * 0.23,
            a + j,
            j ? paper : "#ffd665",
          );
        break;
      }
      case "scythe": {
        for (let j = 0; j < 3; j++)
          swirl(
            x,
            y,
            r * (1 - 0.12 * j),
            0.76,
            a,
            u * (0.24 - 0.09 * j),
            ["#371847", "#ae58ed", "#fff1f9"][j],
            3.6,
          );
        petal(
          x + r * cos(a),
          y + r * 0.73 * sin(a),
          u * 0.4,
          a + 1.5,
          "#291531",
        );
        break;
      }
      case "lotus":
      case "garden":
      case "grove":
        flower(
          x,
          y,
          r * bloom * (0.68 + 0.12 * cos(a) + impact * 0.17),
          a,
          kind,
        );
        petal(x + r * sin(a), y - r * (0.75 + f), u * 0.22, a, "#ffd4dd");
        break;
    }
  });
}
function burst(x, y, r, phase, c) {
  if (phase < 0 || phase >= 1) return;
  const p = Math.sqrt(phase);
  glow(x, y, r * (1 - p) * 1.4, c);
  swirl(x, y, r * p, 0.69, p * 3, r * 0.09 * (1 - phase), paper, 5.9);
  for (let j = 0; j < 14; j++) {
    const a = j * 2.4,
      d = p * r * (0.6 + 0.55 * sin(j * 24));
    shard(
      x + cos(a) * d,
      y + sin(a) * d * 0.81 - r * 0.42 * sin(pi * p),
      r * 0.26 * (1 - phase),
      a,
      c,
    );
  }
}
function vortex(x, y, r, t, c, dark) {
  glow(x, y, r * 1.5, c);
  oval(x, y, r * 0.58, r * 0.58, dark ? "#211339" : "#417acb");
  for (let j = 0; j < 7; j++) {
    const points = curve(33, (k) => {
      const a = t + j * 2.4 + k * 4,
        d = r * (1.32 - k) * (j % 2 ? 0.78 : 1);
      return [x + cos(a) * d, y + sin(a) * d * 0.78];
    });
    stroke(
      points,
      r * (j % 2 ? 0.145 : 0.07),
      [c, paper, "#7343c6", "#fa99fa"][j % 4],
    );
  }
  oval(x, y, r * 0.32, r * 0.32, dark ? "#170f2e" : paper);
  swirl(x, y, r * 0.34, 1, t, r * 0.05, paper);
}
function scatter(x, y, r, f, ids) {
  if (f < 0 || f >= 1 || !ids?.length) return;
  for (let j = 0; j < 13; j++) {
    const id = ids[j % ids.length],
      a = j * 2.4 + f * 0.43,
      d = r * (1 - (1 - f) ** 3) * (0.68 + 0.31 * sin(j * 8));
    const px = x + d * cos(a),
      py = y + d * sin(a) * 0.79 - r * 0.36 * sin(pi * f);
    const w = Math.min(r * 0.22, 15) * (1 - f * 0.86),
      c = pigments[id];
    if (id === 6) basalt(px, py, w, a + f * 4, c);
    else if (id === 1)
      stroke(
        [
          [px, py],
          [px + w, py - w],
          [px + w * 0.47, py - w * 0.84],
          [px + w * 1.6, py - w * 2.5],
        ],
        w * 0.27,
        c,
      );
    else if (id === 3) flameCrest(px, py, w, a, f * 6);
    else if (id === 2) starBloom(px, py, w);
    else if (id === 4) swirl(px, py, w, 0.82, a, w * 0.29, "#53216c", 3.9);
    else if (id === 7) {
      oval(px, py, w * 0.74, w, c, a);
      oval(px - w * 0.18, py - w * 0.45, w * 0.27, w * 0.23, paper);
    } else if (!id) shard(px, py, w * 1.6, a, c);
    else petal(px, py, w * 1.4, a + f * 3, j % 3 ? c : paper);
  }
}
function wave(e, x, y, r, u, f, t, actor) {
  const ids = e.ids || [2],
    id = ids[0],
    c = pigments[id],
    d = r * (1 - (1 - f) ** 3);
  if (e.type === "veil") {
    const h = y - u * 0.72;
    const water = g.createRadialGradient(x, h, d * 0.38, x, h, d);
    water.addColorStop(0, "#77ccef00");
    water.addColorStop(0.81, "#4cdaff39");
    water.addColorStop(1, "#a8fff2a3");
    oval(x, h, d, d, water);
    swirl(x, h, d, 0.99, t, u * 0.046, "#bcffff", 5.6);
    swirl(x, h, d * 0.88, 1, 3.6 + t * 0.18, u * 0.097, paper, 0.94);
    for (let j = 0; j < 9; j++) {
      const a = j * 2.4 + t * 0.5;
      oval(x + d * cos(a), h + d * sin(a), u * 0.078, u * 0.094, "#eeffff");
    }
    return;
  }
  if (e.type === "dash") {
    const [ex, ey] = screen(actor.x, actor.y),
      len = Math.hypot(ex - x, ey - y);
    if (len < 0.05 * u) return;
    local(x, y, Math.atan2(ey - y, ex - x), () => {
      const tint = pigments[affinity[actor.skin]];
      g.globalAlpha *= 1 - f * f;
      for (const side of [-1, 1]) {
        const path = curve(25, (k) => [
          len * k,
          side * u * (0.4 + 0.27 * sin(k * 6 - t)) * sin(pi * k),
        ]);
        stroke(path, u * 0.58, tint + "66");
        stroke(path, u * 0.23, tint);
        stroke(path.slice(5, 22), u * 0.065, paper);
        for (let j = 0; j < 3; j++) {
          const [a, b] = path[4 + j * 8];
          const h = b + side * u * f * (0.72 + j * 0.14),
            w = u * (0.13 + 0.11 * sin(f * pi));
          if (actor.skin === 0) koi(a, h, u * 0.56, t + side * j);
          else if (actor.skin === 1) flameCrest(a, h, w, 0, t + j);
          else if (actor.skin === 4) swift(a, h, w * 1.55, 0, t + j);
          else if (actor.skin === 8) shard(a, h, w * 1.6, pi + t, tint);
          else if (actor.skin === 3) nightWings(a, h, w * 0.69, t + j);
          else if (actor.skin === 2) starBloom(a, h, w * 1.5);
          else if (actor.skin === 5) basalt(a, h, w * 1.42, t + j, "#df995a");
          else if (actor.skin === 7)
            petal(a, h, w * 1.55, 0.2 + side * 0.3, "#ff5e81");
          else sakura(a, h, w * 1.43, t + j, 0.88);
        }
      }
    });
    return;
  }
  for (let i = 0; i < 8; i++) {
    const a = t * 0.35 + (i * pi) / 4,
      px = x + d * cos(a),
      py = y + 0.79 * d * sin(a);
    if (e.type === "heal") {
      petal(px, py - u * f, u * 0.54, a + t, i % 2 ? paper : "#ffa8bc");
      starBloom(px, py - u * f * 2, u * 0.26);
    } else if (id === 1)
      thunder(
        x,
        y,
        Math.hypot(px - x, py - y),
        Math.atan2(py - y, px - x),
        u * 0.4,
        t * 8,
        c,
        i,
      );
    else if (id === 3) flameCrest(px, py, u * 0.5, a, t);
    else if (id === 5) flower(px, py, u * 0.58, t + i, "garden");
    else if (id === 4)
      swirl(px, py, u * 0.65, 0.83, a + t, u * 0.13, "#44204a", 3.8);
    else
      for (let j = -1; j <= 1; j++)
        shard(px, py, u * 0.55, a + (j * pi) / 3, c);
  }
  swirl(x, y, d, 0.79, t, u * 0.074, paper);
  swirl(x, y, d * 0.91, 0.79, t + pi, u * 0.14, e.color);
  scatter(x, y, r, f, ids);
}
function quaver(x, y, r, angle, tone) {
  cel(x, y, r, angle, () => {
    wash(
      "M8 26V-82Q25-65 56-56Q77-46 65-14Q57-35 25-39V31C25 68-48 80-53 48Q-55 16 8 26Z",
      tone,
      "#673759",
      8,
    );
    oval(-25, 39, 14, 6, paper, -0.34);
    stroke(
      [
        [15, 16],
        [15, -65],
        [41, -51],
      ],
      5,
      paper,
    );
  });
}
function forkBolt(x, y, u, n, h = 7) {
  const path = curve(12, (k) => [
    x + u * (sin(k * 37 + n) * 0.46 + sin(k * 17 + n) * 0.38) * Math.sqrt(k),
    y - h * u * k,
  ]);
  stroke(path, u * 0.42, "#a882ef99");
  stroke(path, u * 0.23, "#ffdd69");
  stroke(path, u * 0.085, paper);
  const [a, b] = path[5];
  stroke(
    [
      [a, b],
      [a + 0.68 * u, b + 0.17 * u],
      [a + 0.57 * u, b + 0.57 * u],
      [a + u, b + 0.95 * u],
    ],
    u * 0.09,
    "#fff5ad",
  );
  starBloom(x, y, 0.57 * u);
}
export function projectile(ctx, p, u, time) {
  g = ctx;
  const [x, y] = screen(p.x, p.y, 0.72),
    angle = Math.atan2(p.dy * 0.79, p.dx);
  local(x, y, angle, () => {
    const t = time * (p.type === "orb" ? 15 : 11);
    glow(0, 0, u * 1.7, p.color);
    if (p.type === "note" || p.type === "jigNote") {
      for (const k of [-1, 1])
        stroke(
          curve(10, (f) => [
            -f * 2.55 * u,
            (0.15 * k + 0.14 * sin(f * 6 + t)) * u,
          ]),
          0.065 * u,
          k === 1 ? "#ffedbc" : "#89f4dd",
        );
      quaver(0, 0, u * 0.85, 0.26 + 0.16 * sin(t + p.beat) - angle, p.color);
      return;
    }
    if (p.type === "missile" && p.ids[0] === 1) {
      stroke(
        curve(9, (f) => [-3 * u * f, 0.28 * u * sin(f * 23 + t * 3) * f]),
        u * 0.19,
        "#cfbaff",
      );
      cel(0, 0, u, 0.13, () =>
        wash("M90 -17L-9 9L8 -11L-94 16L-8 -42L-17 -22Z", "#ffd13b", paper, 6),
      );
      return;
    }
    if (p.type === "snowball") {
      const r = u * (p.size ?? shotRadius(p.type));
      g.globalAlpha *= 0.91;
      for (let j = 0; j < 6; j++) {
        const f = (time * 1.65 + j / 6) % 1;
        oval(
          -r * (0.6 + 1.8 * f),
          r * sin(j * 4) * (1 - f),
          r * 0.42 * (1 - f),
          r * 0.18 * (1 - f),
          "#c1edffac",
        );
      }
      oval(0, 0, r, r, "#5488ae");
      oval(0, -0.05 * r, r * 0.94, r * 0.93, "#abe6fb");
      oval(-r * 0.12, -r * 0.21, r * 0.78, r * 0.69, "#f3fcff");
      for (let j = 0; j < 7; j++) {
        const a = time * 6 + (j * tau) / 7,
          d = r * (0.52 + 0.26 * sin(j * 3));
        shard(d * cos(a), d * sin(a), r * 0.19, a, "#89cde6");
        starBloom(r * 0.95 * cos(a), r * 0.95 * sin(a), r * 0.12);
      }
      return;
    }
    if (p.type === "missile") {
      const r = u * (p.finisher ? 0.54 : 0.4);
      for (const side of [-1, 1])
        stroke(
          curve(14, (k) => [
            -k * u * 2.35,
            side * r * (1 - k) * sin(k * 6 + t),
          ]),
          r * 0.38,
          side > 0 ? "#7127a8" : "#e486fc",
        );
      // Little dusk bats fold their scalloped wings on the downstroke.
      for (const side of [-1, 1])
        cel(0, 0, r, 0.13 * sin(t), () => {
          g.scale(1, side * (0.86 + 0.4 * sin(t * 1.44)));
          wash(
            "M18 28Q-1 154 -147 164Q-101 111 -142 79Q-81 111 -78 54Q-31 78 -36 23Z",
            "#764290",
            "#422251",
            8,
          );
          wash(
            "M6 36Q-25 133 -126 153Q-65 104 -68 83Q-32 91 -32 47Z",
            "#d494ee",
          );
        });
      oval(0, 0, r * 1.3, r, "#391952");
      oval(0, 0, r, r * 0.74, "#eeb2ff");
      oval(-r * 0.32, -r * 0.12, r * 0.92, r * 0.64, "#552883");
      oval(r * 0.64, 0, r * 0.29, r * 0.23, paper);
      return;
    }
    if (p.type === "gustshot") {
      for (const side of [-1, 1]) {
        const wake = curve(17, (k) => [
          -u * k * 3,
          side * u * (0.35 + 0.34 * sin(5 * k - t) * k),
        ]);
        stroke(wake, 0.105 * u, "#5ebebc");
        stroke(wake, 0.046 * u, paper);
      }
      swift(0, 0, u * 0.85, 0, t * 1.42);
      return;
    }
    if (p.type === "tornado") {
      local(0, 0, -angle, () => {
        const lean = sin(t * 0.46) * 0.55;
        cel(u * lean * 0.28, -u * 0.68, u, 0, () => {
          g.transform(1, 0, -lean * 0.25, 1 + 0.08 * cos(t), 0, 0);
          wash(
            "M-107 -112 C-77 -8 -17 -47 0 121 Q53 76 32 20 Q25 -14 110 -110 Q20 -65 -107 -112Z",
            "#80dbc398",
            "#519da495",
            4,
          );
          wash(
            "M-91 -99Q-21 -54 81 -88Q52 -41 -71 -63M-41 -28 Q38 -22 61 -50Q16 4 -19 -4M-11 23Q14 30 30 18L12 44Z",
            "#fffbc2c9",
          );
        });
        for (let k = 0; k < 4; k++) {
          const a = t * 0.85 + (k * pi) / 2;
          const px = u * (lean * 0.54 + cos(a) * 0.83),
            py = u * (-1.92 + 0.22 * sin(a));
          puff(px, py, u * 0.41, "#d6fff0af", a);
        }
        for (let k = 0; k < 5; k++) {
          const f = k / 4,
            a = t + k * 0.6,
            w = u * (0.32 + f * 0.91);
          swirl(
            0.18 * u * sin(a),
            u * (0.5 - 2.65 * f),
            w,
            0.33,
            a,
            u * 0.092,
            k % 3 ? "#adffe6cc" : "#fffedc",
            4.2,
          );
          petal(cos(a) * w, -u * f * 2, u * 0.27, a, "#80c686");
        }
      });
      return;
    }

    if (p.type === "moon") {
      const r = u * 1.16;
      glow(0, 0, r * 2.4, "#be80ff");
      oval(0, 0, r, r, "#45235d");
      cel(0, 0, r, 0.34 * sin(t), () =>
        wash(
          "M-56 -83 A100 100 0 1 0 93 37 Q-43 59 -56 -83Z",
          "#f7dfff",
          paper,
          4,
        ),
      );
      swirl(0, 0, 1.25 * r, 0.47, t, 2, paper);
      starBloom(0.6 * r, -0.56 * r, r * 0.34);
      return;
    }

    for (const side of [-1, 1]) {
      const trail = curve(18, (k) => [
        -k * u * 3.2,
        side * u * (0.12 + 0.22 * sin(t - k * 7)) * k,
      ]);
      stroke(trail, u * 0.075, p.color);
      stroke(trail, u * 0.028, paper);
    }
    if (p.type !== "orb") {
      for (let j = 0; j < 4; j++) {
        const f = (t * 0.067 + j / 4) % 1;
        petal(
          -u * 3 * f,
          u * f * 0.59 * sin(t * 0.5 + j),
          u * (1 - f) * 0.27,
          pi + 0.36 * cos(t + j),
          j % 2 ? paper : pigment(p, p.ids[0]),
        );
      }
    }
    if (p.type === "orb" && p.blast) {
      const scale = 1 + 0.11 * sin(t);
      g.scale(scale, 1 / scale);
      glow(0, 0, u, "#66dafa");
      for (let j = 0; j < 3; j++) {
        const f = (time * 2.5 + j / 3) % 1;
        gleam(
          -u * (0.64 + 2.16 * f),
          u * 0.62 * f * sin(t * 0.3 + j * 4),
          u * 0.35 * (1 - f),
          -angle,
          "#67c6f3",
        );
      }
      oval(0, 0, u * 0.53, u * 0.53, "#4e9fdc");
      for (let j = 0; j < 6; j++) {
        const a = (j * pi) / 3 + t * 0.16;
        shard(u * 0.28 * cos(a), u * 0.28 * sin(a), u * 0.44, a, "#a0ffff");
      }
      starBloom(0, 0, u * 0.34);
    } else if (p.type === "fireball") {
      if (p.infused) {
        for (const side of [-1, 1])
          flameCrest(
            -u * 0.63,
            u * side * 0.41,
            u * 0.71,
            side * -0.44,
            t + side,
          );
        starBloom(0, 0, u * 0.92);
      }
      for (let j = 0; j < 4; j++) {
        const f = (time * 2.7 + j * 0.25) % 1;
        oval(
          -u * (1 + f * 2.2),
          u * f * 0.64 * sin(t * 0.4 + j * 4),
          u * (1 - f) * 0.37,
          u * (1 - f) * 0.16,
          j % 2 ? "#ff9254" : "#ffec91",
          0.28 * sin(t + j),
        );
      }
      const stretch = 1.13 + 0.14 * sin(t * 0.73);
      g.scale(stretch, 1 / stretch);
      fire(0, 0, u * 0.52, 0, t);
      flameCrest(0, 0, u * 0.82, 0, t * 0.52);
      cel(0, 0, u * 0.65, 0, () => {
        wash(
          "M-51 -21L-45 -80L-8 -52L34 -51L72 -76L60 -6Q58 40 6 40Q-60 30 -51 -21Z",
          "#ffe883",
          "#e16d32",
          4,
        );
        wash(
          "M-31 -21L-5 -13Q-16 16 -31 -21M52 -23L31 -12Q46 13 52 -23Z",
          "#7d3741",
        );
        oval(13, 5, 6, 4, "#c75439");
      });
    } else if (p.type === "orb" && p.ids[0] === 6) {
      local(0, 0, t * 0.54, () => basalt(0, u * 0.31, u * 0.44, 0, "#ffce66"));
      for (let j = 0; j < 3; j++)
        shard(
          -u * (0.6 + j * 0.39),
          u * 0.18 * sin(t + j * 3),
          u * (0.2 - j * 0.04),
          pi,
          "#e7a767",
        );
    } else if (p.type === "shards" && p.ids[0] === 8) {
      swift(0, 0, u * 0.67, 0, t);
      if (p.turnAt === 0)
        cherryPetal(-u * 0.64, u * 0.2 * sin(t), u * 0.31, t * 0.28, cos(t));
      swirl(0, 0, u * 0.59, 0.45, t * 0.3, u * 0.056, paper, 3.6);
    } else if (p.type === "shards") {
      shard(0, 0, u * 0.69, pi, "#3baced");
      shard(-u * 0.21, u * 0.08, u * 0.36, pi + 0.45, "#80ffff");
      starBloom(u * 0.15, 0, u * 0.17);
    } else if (p.type === "thorn") {
      for (let k = 0; k < 3; k++) {
        const f = (time * 2.3 + k / 3) % 1;
        cherryPetal(
          -u * (0.5 + f * 2.1),
          u * 0.45 * sin(t * 0.38 + k * 3) * f,
          u * (1 - f) * 0.35,
          t * 0.4 + k,
          cos(t + k),
        );
      }
      glow(0, 0, u * 0.54, "#ceff79");
      for (const side of [-1, 1])
        petal(-0.21 * u, side * 0.09 * u, 0.37 * u, pi + side * 0.5, "#f99aad");
      shard(0, 0, u * 0.46, 0, "#f5ff9c");
    } else if (p.type === "root") {
      for (let i = 0; i < 4; i++)
        petal(
          -u * 0.21,
          u * 0.22 * sin(t + i),
          u * 0.48,
          pi + 0.6 * sin(t + i),
          i % 2 ? "#b3eb54" : "#538548",
        );
      for (const side of [-1, 1]) {
        const a = side * (0.51 + 0.34 * sin(t));
        cel(-0.12 * u, 0, u * 0.62, a, () => {
          g.scale(1, side);
          wash("M15 0Q-45 -65 -119 -10Q-60 40 15 0Z", "#93cf6a", "#35785c", 5);
          wash("M0 0Q-41 -14 -108 -9", null, "#fff1ad", 5);
        });
      }
      sakura(0, 0, u * 0.59, t * 0.23, 0.92);
    } else {
      glow(0, 0, u * 0.76, p.color);
      shard(0, 0, u * 0.53, pi, p.color);
      swirl(0, 0, u * 0.39, 0.69, t * 0.34, u * 0.038, paper);
    }
  });
}
// The rim closes as a trap arms. Its footprint stays fixed while petals unfold.
function spellGarden(e, age, x, y, r, u) {
  const ready = armingTicks[e.type],
    grow = Math.min(1, age / ready);
  const frost = e.type === "icebud",
    stone = e.type === "tremor",
    t = age * 0.075;
  const tint = frost ? "#9de8fa" : stone ? "#fac984" : "#b2e79a";
  g.save();
  g.globalAlpha *= Math.min(1, e.life / 12);
  oval(x, y, r, 0.79 * r, tint + "2b");
  const rim = curve(40, (k) => [
    x + r * cos(k * tau - pi / 2),
    y + 0.79 * r * sin(k * tau - pi / 2),
  ]);
  stroke(rim, u * 0.035, tint + "bd", 0);
  stroke(
    curve(36, (k) => [
      x + r * cos(k * tau * grow - pi / 2),
      y + 0.79 * r * sin(k * tau * grow - pi / 2),
    ]),
    u * 0.045,
    paper,
    0.28,
  );
  for (let j = 0; j < 8; j++) {
    const a = (tau * j) / 8;
    if (stone) {
      const d = r * (age < ready ? 0.48 * grow : 1);
      const vein = curve(8, (k) => [
        x + d * k * cos(a) + u * 0.08 * sin(k * 17),
        y + 0.79 * d * k * sin(a),
      ]);
      stroke(vein, u * 0.094, "#694455");
      stroke(vein, u * 0.045, "#ffe3ab");
      if (age >= ready) basalt(...vein[8], u * 0.39, a, tint);
    } else {
      const b = a + t * 0.15,
        h = 0.54 + 0.21 * sin(t + j);
      const px = x + cos(b) * r * h,
        py = y + 0.79 * sin(b) * r * h;
      if (frost) shard(px, py, u * (0.19 + 0.38 * grow), b + pi, tint);
      else {
        const vine = curve(15, (k) => [
          x + (px - x) * k + u * 0.24 * sin(k * pi),
          y + (py - y) * k - u * 0.15 * sin(k * tau),
        ]);
        stroke(vine, u * 0.073, "#50836b");
        petal(px, py, u * 0.46, b, tint);
        if (j % 2) sakura(px, py, u * 0.22, b, grow);
      }
    }
  }
  if (!stone) {
    if (frost) {
      glow(x, y, u * 0.9, tint);
      starBloom(x, y - u * 0.18, u * (0.24 + 0.4 * grow));
    } else sakura(x, y - u * 0.13, u * 0.68, t * 0.18, grow);
  }
  g.restore();
}
function votive(x, y, u, r, t) {
  const h = y - u * (1.1 + 0.12 * sin(t));
  glow(x, h, r, "#ffd774");
  oval(x, y, r, r * 0.79, "#ffdf942c");
  swirl(x, y, r, 0.79, t * 0.3, u * 0.05, paper, 5.8);
  cel(x, h, u * 0.71, 0.08 * sin(t), () => {
    wash("M-63 -50Q-94 0 -54 64L54 64Q94 0 63 -50Z", "#ffcf75", "#965343", 5);
    wash("M-32 -47Q-58 13 -22 64L20 64Q55 9 31 -46Z", "#fff2bc");
    wash(
      "M-87 -47L-36 -76L0 -104L39 -74L87 -47Z M-57 60H57L32 79H-32Z",
      "#985455",
      "#754655",
      5,
    );
    wash("M0 -43Q4 -5 36 0Q4 6 0 45Q-6 5 -35 0Q-4 -3 0 -43", paper);
  });
  cherryPetal(
    x + u * 0.14 * cos(t),
    h + u * 0.76,
    u * 0.19,
    1.4 + 0.3 * sin(t),
    1,
  );
}
function soap(x, y, r, t) {
  oval(x, y, r, r, "#88e9ff39");
  for (let j = 0; j < 3; j++)
    swirl(
      x,
      y,
      r * (1 + 0.015 * sin(t)),
      1,
      t * 0.3 + (j * tau) / 3,
      r * 0.046,
      ["#fff8de", "#72d6ff", "#ffcddd"][j],
      2.5,
    );
  oval(x - r * 0.37, y - r * 0.64, r * 0.27, r * 0.092, paper, -0.56);
  starBloom(x + r * 0.63, y + r * 0.5, r * 0.14);
}
function barrage(s, e, age, u) {
  const c = s.cats[e.owner],
    target = s.cats[e.target],
    ice = e.ids[0] === 0;
  if (!e.released && c.channelEnd !== e.release) return;
  const [x, y] = screen(c.x, c.y),
    [tx, ty] = screen(target.x, target.y);
  const tone = e.ids[0] === 1 ? "#ffe06b" : ice ? "#74dfff" : "#ff904e";
  if (age < lanceWindup) {
    const a = age / lanceWindup;
    swirl(x, y, u * 1.5, 0.79, -pi / 2, u * 0.09, tone, tau * a);
    swirl(x, y, u * 1.5, 0.79, -pi / 2, u * 0.032, paper, tau * a);
    for (let j = 0; j < 5; j++) {
      const b = age * 0.055 + (tau * j) / 5;
      const q = Math.max(0, Math.min(1, a * 5 - j));
      const dx = tx + cos(b) * u * (2 - a * 0.6),
        dy = ty + 0.79 * sin(b) * u * (2 - a * 0.6);
      shard(dx, dy, u * (0.12 + 0.25 * q), b + pi / 2, tone);
      if (q === 1) starBloom(dx, dy, u * 0.12);
    }
    swirl(tx, ty, u * (2 - a), 0.79, age * 0.16, u * 0.08, tone);
    for (let j = 0; j < 5; j++) {
      const b = (j - 2) * 0.48;
      starBloom(
        x + u * 1.55 * sin(b),
        y - u * (1.2 + 1.47 * cos(b)),
        u * (a * 5 > j ? 0.23 : 0.07),
      );
    }
  }
  for (let j = 0; j < 5; j++) {
    const dt = age - lanceWindup - j * lanceGap;
    if (dt < -10 || dt >= 7) continue;
    const h = Math.max(0, -dt / 10) ** 1.6,
      side = (j - 2) * 0.25;
    const px = tx + u * side * (1 + 3 * h),
      py = ty - u * (0.32 + 8 * h);
    g.save();
    g.globalAlpha *= Math.min(1, (10 + dt) / 3, (7 - dt) / 6);
    if (dt >= 0 && !(e.landed & (1 << j))) {
      g.restore();
      continue;
    }
    if (e.ids[0] === 1) {
      forkBolt(px, py, u, j * 2 + Math.floor(age / 3));
      g.restore();
      continue;
    }
    const length = u * (j === 4 ? 1.48 : 1.14);
    glow(px, py - u * 0.6, length * 1.1, tone);
    for (const side of [-1, 1]) {
      const stream = curve(16, (k) => [
        px + side * u * (0.12 + k * 0.52) * sin(age * 0.51 + k * 4),
        py - k * length * 3.2,
      ]);
      stroke(stream, u * 0.11, ice ? "#7bdaffbd" : "#ff6428d9");
      stroke(stream, u * 0.036, paper);
    }
    cel(px, py, length, -side * 0.38, () => {
      wash(
        "M0 27L-25 -49L-9 -41L-5 -217L6 -241L10 -41L25 -49Z",
        tone,
        ice ? "#497cb4" : "#a23f44",
        3,
      );
      wash("M0 18L-13 -36L-3 -26L2 -217L6 -28L17 -36Z", paper);
      wash(
        "M-7 -55Q-47 -84 -28 -128Q-25 -91 0 -84Q27 -90 36 -150Q44 -79 5 -56Z",
        ice ? "#cffaff" : "#ffb535",
      );
    });
    if (dt >= 0) starBloom(px, py, u * (1 - dt / 7));
    g.restore();
  }
}
function weatherArt(e, age, x, y, u, r) {
  const t = age * 0.075,
    f = age / e.total;
  if (e.type === "lightstrike") {
    glow(x, y, r * 1.2, "#b2ebff");
    thunder(x, y, u * 15, -pi / 2, u, t, "#9beaff");
    swirl(x, y, r, 0.79, t, 3, paper, tau);
    return;
  }
  if (e.electric && e.type === "comet") {
    if (age < meteorWarning) {
      oval(x, y, r, r * 0.79, "#5f88c44d");
      swirl(x, y, r, 0.79, t, 3, "#bdffff", tau);
      swirl(x, y, r * (1 - age / meteorWarning), 0.79, -t, 2, "#ffe4aa", tau);
      starBloom(x, y, 0.32 * u);
    }
    return;
  }
  if (e.type === "comet" && age < meteorWarning) {
    const a = age / meteorWarning,
      h = 1 - a * a;
    oval(x, y, r, r * 0.79, "#b637343c");
    swirl(x, y, r, 0.79, t, u * 0.09, "#ff864c", tau);
    swirl(x, y, r * h, 0.79, -t, u * 0.064, "#fff1aa", tau);
    const px = x + u * h * 5,
      py = y - u * h * 11;
    fire(px, py, u * 0.9, 2, t * 4);
    local(px, py, t * 2, () => basalt(0, u * 0.53, u * 0.76, 0, "#914443"));
    swirl(px, py, u * 0.84, 1, t * 3, u * 0.11, "#ffd557");
  }
  if (e.type === "whiteout") {
    const a = ((age + 18) % 42) / 42;
    oval(x, y, r, r * 0.79, "#85dcff23");
    for (let j = 0; j < 6; j++) {
      swirl(x, y, r, 0.79, t * 0.2 + (j * pi) / 3, u * 0.11, "#c2fdff", 1.16);
      const b = t * 0.2 + (j * pi) / 3;
      shard(x + r * cos(b), y + r * 0.79 * sin(b), u * 0.57, b, "#83c8ff");
    }
    swirl(x, y, r * (1 - a), 0.79, t, u * 0.13, "#e4ffffaa", tau);
    for (let j = 0; j < 60; j++) {
      const b = j * 2.4 + t * 0.23,
        d = r * Math.sqrt((j + 0.5) / 60);
      const px = x + d * cos(b),
        py = y + 0.79 * d * sin(b) - u * ((j * 0.37 + t) % 2);
      shard(px, py, u * (0.1 + 0.17 * (j % 3)), b + pi / 2, "#b3eaff");
    }
  }
  if (e.type === "bubble" || e.type === "fountain") {
    const well = e.type === "fountain",
      a = well ? ((age + 15) % 30) / 30 : Math.min(1, age / bubbleWarning);
    oval(x, y, r, r * 0.79, well ? "#52ddcb48" : "#54aee362");
    for (let j = 0; j < 3; j++)
      swirl(x, y, r, 0.79, t + (j * tau) / 3, u * 0.091, paper, 2.32);
    swirl(x, y, r * (well ? a : 1 - a), 0.79, -t, u * 0.087, "#87f8ff", tau);
    if (well) {
      for (let j = 0; j < 6; j++) {
        const b = t * 0.36 + (j * pi) / 3;
        const arc = curve(16, (k) => [
          x + cos(b) * u * 1.4 * k,
          y + sin(b) * u * 1.1 * k - u * 2.6 * sin(pi * k),
        ]);
        stroke(arc, u * 0.129, "#509ac0");
        stroke(arc, u * 0.071, "#caffff");
        const [px, py] = arc[Math.floor(((t + j * 0.33) % 1) * 16)];
        oval(px, py, 0.1 * u, 0.16 * u, paper);
      }
      flower(x, y, u * 0.92, t, "lotus");
      koi(x + r * 0.72 * cos(t), y + r * 0.57 * sin(t), u, t);
    } else {
      const burst = Math.max(0, (age - bubbleWarning) / 17);
      if (!burst) {
        for (const side of [-1, 1]) {
          const b = a * 4.4 + (side < 0 ? pi : 0),
            d = r * (0.82 - 0.54 * a * a);
          const px = x + cos(b) * d,
            py = y + sin(b) * d * 0.79;
          cel(
            px,
            py,
            u * (0.88 + 0.18 * a),
            Math.atan2(0.79 * cos(b), -sin(b)),
            () => {
              const ink = side > 0 ? "#ef8356" : "#408fbb";
              local(-36, 0, sin(t * 2) * 0.48, () => {
                wash(
                  "M5 0Q-26 -24 -74 -37Q-63 -9 -42 0Q-66 13 -74 39Q-39 29 5 0Z",
                  "#fff9de",
                  "#497e99",
                  4,
                );
                wash("M-6 0L-60 -23L-33 -2L-64 25Z", ink);
              });
              wash(
                "M-49 0 C-12 -30 52 -52 80 -7 Q89 17 61 24 Q17 44 -49 0Z",
                "#fffaeb",
                "#46778a",
                5,
              );
              wash(
                "M-41 0Q-2 -25 16 -20Q37 0 7 19Q-14 19 -41 0M37 -27Q50 -34 69 -16Q52 7 37 -27",
                ink,
              );
              for (const side of [-1, 1]) oval(57, 14 * side, 5, 5, "#243354");
            },
          );
        }
      } else {
        for (let j = 0; j < 10; j++) {
          const b = (j * tau) / 10,
            d = r * (0.32 + 0.65 * burst);
          const px = x + d * cos(b),
            py = y + d * 0.79 * sin(b) - u * 1.8 * sin(pi * burst);
          oval(
            px,
            py,
            u * 0.17 * (1 - burst),
            u * 0.42 * (1 - burst),
            "#88e6f9",
            b + pi * 0.5,
          );
          oval(
            px,
            py,
            u * 0.07 * (1 - burst),
            u * 0.29 * (1 - burst),
            paper,
            b + pi * 0.5,
          );
        }
      }
      for (let j = 0; j < 8; j++) {
        const b = t + (j * pi) / 4;
        soap(
          x + cos(b) * r * 0.74,
          y + sin(b) * r * 0.58 - u * a,
          u * (0.19 + 0.27 * a),
          t,
        );
      }
    }
  }
  if (e.type === "iceburst" || e.type === "tremorArt") {
    const ice = e.type === "iceburst";
    if (!ice && e.size === 5) {
      // Mountain Drop lifts dust off the ground. Leave the centre clear.
      g.save();
      const spread = 1 - (1 - f) ** 3;
      g.globalAlpha *= (1 - f) ** 1.35;
      for (let j = 0; j < 20; j++) {
        const a = (j * tau) / 20 + 0.09 * sin(j * 7);
        const d = r * (0.2 + 0.66 * spread) * (0.93 + 0.1 * cos(j * 4));
        const w = u * (0.47 + 0.18 * sin(5 * j) + 0.49 * spread);
        const px = x + d * cos(a),
          py = y + 0.79 * d * sin(a) - u * f * (0.69 + 0.32 * sin(j * 3));
        oval(px, py, w * 1.11, w * 0.46, "#95664866");
        oval(px, py - w * 0.19, w, w * 0.54, "#e2b681db");
        oval(px - w * 0.19, py - w * 0.45, w * 0.6, w * 0.46, "#ffdfabc9");
        oval(px + w * 0.41, py - w * 0.29, w * 0.48, w * 0.36, "#ffeacaad");
        oval(
          px + w * 0.74 * cos(j),
          py - w * (1.04 + 0.53 * sin(j)),
          w * 0.085,
          w * 0.07,
          "#fff0ce",
        );
      }
      g.restore();
      return;
    }
    for (let j = 0; j < 12; j++) {
      const b = (j * pi) / 6,
        d = r * (1 - (1 - f) ** 3);
      const px = x + cos(b) * d,
        py = y + 0.79 * sin(b) * d - u * sin(pi * f);
      if (ice) shard(px, py, u * 0.75 * (1 - f), b, "#78cfff");
      else basalt(px, py, u * 0.45 * (1 - f), b + t, "#de9e5d");
    }
    swirl(x, y, r * f, 0.79, t, u * 0.09, paper, tau);
  }
}

export function paintMagic(ctx, s, e, u, sub) {
  g = ctx;
  const age = e.total - e.life + sub,
    f = age / e.total,
    c = e.color,
    t = age * 0.13,
    r = u * e.size;
  const [x, y] = screen(e.x, e.y);
  if (e.type === "sword") return;
  if (e.type === "resonanceHit") {
    const k = e.school,
      ink = pigments[affinity[k]],
      d = r * (0.35 + 0.82 * (1 - (1 - f) ** 3)),
      h = y - r * (0.28 + 0.54 * f);
    g.save();
    g.globalAlpha *= Math.max(0, Math.min(1, (age + 1) / 3, (1 - f) * 1.7));
    glow(x, h, d, ink);
    swirl(x, y, d, 0.54, t * 0.7, 0.065 * r, ink, 5.1);
    swirl(x, y, d, 0.54, t * 0.7 + 0.16, 0.022 * r, paper, 3.3);
    if (k === 2) wings(x, h, d * 0.52, t, false, 0.15 * d);
    else if (k === 6) flower(x, h, d * 0.54, t, "lotus");
    else if (k === 3) {
      oval(x, h, d * 0.49, d * 0.49, "#392a60cd");
      swirl(x, h, d * 0.51, 1, t, 0.1 * r, "#e6bdff", 5.2);
    } else if (k === 7) {
      for (let j = -1; j <= 1; j++) {
        const cut = curve(12, (v) => [
          x + d * (v * 1.38 - 0.7 + j * 0.24),
          h + d * (0.77 - 1.46 * v - 0.24 * sin(v * pi) + j * 0.08),
        ]);
        stroke(cut, 0.14 * r, "#c33960");
        stroke(cut, 0.047 * r, paper);
      }
    } else if (k === 9) {
      for (const sign of [-1, 1]) shard(x, h, d * 0.98, sign * 0.8, "#fff4b8");
      starBloom(x, h, d * 0.54);
    }
    const n = [2, 6, 4, 3, 3, 6, 7, 3, 7, 5][k];
    for (let j = 0; j < n; j++) {
      const a = t * (k === 4 ? 1.5 : 0.82) + (tau * j) / n,
        px = x + d * cos(a),
        py = h + d * 0.56 * sin(a);
      if (k === 0) koi(px, py, 0.35 * r, a);
      else if (k === 1) flameCrest(px, py, 0.36 * r, a, t);
      else if (k === 4) swift(px, py, 0.33 * r, a, t);
      else if (k === 5) basalt(px, py, 0.27 * r, a, ink);
      else if (k === 6) sakura(px, py, 0.21 * r, a, 1);
      else if (k === 8) shard(px, py, 0.43 * r, a, "#c3f7ff");
      else starBloom(px, py, 0.14 * r);
    }
    g.restore();
    return;
  }
  if (["trill", "jig", "chargeUp"].includes(e.type)) return;
  if (e.type === "thor" || e.type === "reel") {
    const storm = e.type === "thor",
      a = age * 0.032,
      beat = (age - thorStart) / thorGap,
      phase = beat % 1;
    g.save();
    g.globalAlpha *= Math.min(1, age / 9, (e.life + 1) / 12);
    oval(x, y, r, 0.79 * r, storm ? "#5840a552" : "#4a948449");
    for (let k = 0; k < (storm ? 2 : 5); k++) {
      const d = r * (1 - 0.062 * k);
      swirl(
        x,
        y,
        d,
        0.79,
        a + k,
        0.054 * u,
        k === 0 ? paper : storm ? "#ffdf79" : "#ffd3ce96",
        tau,
      );
    }
    for (let j = 0; j < 9; j++) {
      const b = a + (j * tau) / 9,
        d = r * 0.89;
      const px = x + cos(b) * d,
        py = y + sin(b) * d * 0.79;
      if (storm) {
        starBloom(px, py, u * 0.24);
        if (beat >= 0 && j === (Math.floor(beat) * 5) % 9) {
          g.save();
          g.globalAlpha *= 0.76 - phase * 0.55;
          forkBolt(
            x + (px - x) * 0.72,
            y + (py - y) * 0.72,
            u * 1.04,
            j + Math.floor(beat),
          );
          g.restore();
        }
      } else
        quaver(
          px,
          py - u * (0.28 + 0.32 * sin(t + j)),
          0.69 * u,
          0.3 * sin(b),
          j % 2 ? "#ffb2db" : "#9bf7de",
        );
    }
    if (storm) {
      if (beat < 0)
        swirl(x, y, (r * age) / thorStart, 0.79, 0, 0.1 * u, "#ffe5a2", tau);
      else {
        const pulse = (beat % 4) / 4;
        g.globalAlpha *= 1 - pulse;
        forkBolt(x, y, 1.7 * u, Math.floor(age / 3));
        swirl(x, y, r * (0.16 + 0.84 * pulse), 0.79, a, 0.17 * u, paper, tau);
      }
    } else
      swirl(
        x,
        y,
        (r * ((age + 12) % 30)) / 30,
        0.79,
        a,
        0.09 * u,
        "#ffdfb08c",
        tau,
      );
    g.restore();
    return;
  }
  if (e.type === "salvo" || e.cancelled) return;
  if (e.type === "hook") {
    const holder = s.cats[e.owner];
    if (!holder.hp || !holder.hookAt) return;
    const [ox, oy] = screen(holder.x, holder.y);
    const t = s.cats[holder.hookTarget];
    if (!t?.hp) return;
    const [tx, ty] = screen(t.x, t.y);
    swirl(tx, ty, u * (1.45 - 0.48 * f), 0.68, 5 * f, 0.09 * u, "#ffc877", 5.7);
    const path = curve(22, (k) => [
      ox + (tx - ox) * k * f,
      oy + (ty - oy) * k * f - u * (0.45 + 0.55 * sin(k * pi)),
    ]);
    stroke(path, 0.12 * u, "#905638");
    stroke(path, 0.061 * u, "#ffe4a1");
    for (let j = 2; j < path.length; j += 4)
      basalt(...path[j], u * 0.23, f + j, "#f5bd67");
    glow(ox, oy - u, u * 1.6 * f, "#ffc673");
    return;
  }
  if (e.spin) {
    const dir = e.swing === 2 ? -1 : 1;
    const a = e.angle + dir * tau * f;
    const [cx, cy] = screen(s.cats[e.owner].x, s.cats[e.owner].y);
    g.save();
    g.globalAlpha *= Math.min(1, (1 - f) * 5);
    swirl(cx, cy, r, 0.79, 0, u * 0.055, "#ffd8868c", tau);
    for (let j = 0; j < 3; j++) {
      const path = curve(44, (k) => {
        const theta = a - dir * k * (3.9 - j * 0.46),
          d = r * (1 - 0.085 * j - 0.08 * k);
        return [
          cx + sin(theta) * d,
          cy + cos(theta) * 0.79 * d - u * 0.56 * (1 - k),
        ];
      });
      stroke(path, u * (0.32 - j * 0.07), j === 1 ? paper : "#e89644cb");
    }
    for (let j = 0; j < 9; j++) {
      const b = (j * tau) / 9,
        d = r * (0.76 + 0.24 * f);
      if (j % 3 === 0) {
        const fume = sin(pi * f);
        puff(
          cx + sin(b) * d,
          cy + cos(b) * d * 0.79 - u * f * 0.66,
          u * 0.53 * fume,
          "#f6cf998c",
          t + j,
        );
      }
      basalt(
        cx + sin(b) * d,
        cy + cos(b) * 0.79 * d - u * sin(pi * f) * 0.6,
        u * 0.27 * sin(pi * f),
        b + f * 4,
        "#f4bb70",
      );
    }
    g.restore();
    return;
  }
  if (e.type === "lanceHit") {
    const ice = e.ids[0] === 0,
      tone = e.ids[0] === 1 ? "#ffe280" : ice ? "#61cfff" : "#ff8234";
    g.save();
    g.globalAlpha *= 1 - f;
    const d = r * Math.sqrt(f);
    swirl(x, y, d, 0.68, t, u * 0.15, tone, tau);
    swirl(x, y, d * 0.89, 0.68, t, u * 0.055, paper, tau);
    for (let j = 0; j < (e.last ? 12 : 7); j++) {
      const a = j * 2.4,
        h = u * (0.6 + sin(j) * 0.36) * sin(pi * f);
      if (ice)
        shard(
          x + d * cos(a),
          y + d * sin(a) * 0.72 - h,
          u * 0.38 * (1 - f),
          a + pi / 2,
          "#bdfaff",
        );
      else
        fire(
          x + d * cos(a),
          y + d * sin(a) * 0.72 - h,
          u * 0.19 * (1 - f),
          a,
          t + j,
        );
    }
    starBloom(x, y - u * 0.4, r * 0.65 * (1 - f));
    g.restore();
    return;
  }
  if (e.type === "rake" || (e.type === "crush" && e.swing === 3)) {
    if (e.drainSeat != null) {
      const owner = s.cats[e.drainSeat];
      const [tx, ty] = screen(owner.x, owner.y, 1.4);
      for (const side of [-1, 1]) {
        const arc = curve(15, (k) => {
          const p = f * (0.4 + 0.6 * k);
          return [
            x + (tx - x) * p + side * u * 0.77 * sin(pi * p),
            y - u + (ty - y + u) * p - u * 1.33 * sin(pi * p),
          ];
        });
        stroke(arc, u * 0.115 * (1 - f), "#a4084a");
        stroke(arc, u * 0.053 * (1 - f), "#ff928c");
        gleam(...arc.at(-1), u * 0.21 * (1 - f), t, "#ffcbac");
      }
      if (e.swing === 7) {
        glow(x, y - u, u * 2.65 * (1 - f), "#ff0852");
        for (const side of [-1, 1]) {
          const cut = curve(14, (k) => [
            x + side * (k - 0.5) * u * 3.2,
            y - u + (k - 0.5) * u * 3.5,
          ]);
          stroke(cut, u * 0.41 * (1 - f), "#b7164a");
          stroke(cut, u * 0.16 * (1 - f), paper);
        }
      }
    }
    const slam = e.type === "crush";
    for (let j = 0; j < 3; j++) {
      const path = curve(34, (k) => {
        const z = Math.min(1, age / 7) * k;
        const a =
          e.angle + (slam ? 0 : (e.swing % 2 ? 1 : -1) * (z * 2 - 1) * 1.1);
        const d = r * (1 - j * 0.075) * (slam ? z : 1);
        return [
          x + d * sin(a),
          y + d * 0.79 * cos(a) - u * (slam ? 2.2 * (1 - z) : 0.7 + j * 0.25),
        ];
      });
      stroke(path, u * 0.34 * (1 - f), slam ? "#ffbe6599" : "#ff477d99");
      stroke(path, u * 0.105 * (1 - f), paper);
    }
    if (slam)
      swirl(
        x + sin(e.angle) * r * 0.8,
        y + cos(e.angle) * r * 0.63,
        u * 2 * f,
        0.79,
        t,
        3,
        "#ffcf80",
        tau,
      );
    return;
  }
  if (
    ["leap", "parry", "landing", "moonburst", "bloodburst"].includes(e.type)
  ) {
    const warning = e.type === "leap",
      d = warning ? r : r * (1 - (1 - f) ** 3);
    glow(x, y, d, e.color);
    swirl(x, y, d, 0.79, t, 3, e.color, tau);
    swirl(x, y, d * 0.95, 0.79, -t, 1.5, paper, 4);
    if (!warning) scatter(x, y, r, f, e.ids);
    return;
  }
  if (e.type === "lances") {
    g.save();
    barrage(s, e, age, u);
    g.restore();
    return;
  }
  if (e.type === "starfall") return;
  if (
    !["beam", "bolt", "cone", "gust", "steam", "mark"].includes(e.type) &&
    (x < -3 * r ||
      x > innerWidth + 3 * r ||
      y < -3 * r ||
      y > innerHeight + 3 * r + u * 8)
  )
    return;
  g.save();
  g.globalAlpha =
    (0.96 - 0.1 * Number(areas.includes(e.type))) * Math.min(1, (1 - f) * 5);
  if (e.type === "beam" && e.line && e.heals) {
    if (e.held) g.globalAlpha = e.life === 1 ? 0.35 : 0.96;
    dawn(s, e, u, sub);
  } else if (["bolt", "beam", "cone", "steam", "gust"].includes(e.type))
    torrent(e, u, age);
  if (areas.includes(e.type) && !["sphere", "void"].includes(e.type))
    fieldArt(e, age, u);
  weatherArt(e, age, x, y, u, r);
  if (armingTicks[e.type]) spellGarden(e, age, x, y, r, u);
  if (e.fork || (e.anchored && !e.refracted)) {
    const phase = (s.t + sub) * 0.08;
    for (let j = 0; j < 5; j++) {
      const a = phase + (tau * j) / 5,
        d = u * (e.fork ? 0.4 + f : 1.22);
      const px = x + cos(a) * d,
        py = y - u + sin(a) * d * 0.62;
      petal(px, py, u * 0.38, a + pi / 2, e.color);
      starBloom(px, py, u * 0.09);
    }
  }
  if (e.type === "flower") {
    const open = sin(pi * f);
    for (let j = 0; j < 5; j++) {
      const a = (tau * j) / 5 + f * 0.4;
      sakura(
        x + r * 0.68 * cos(a),
        y + r * 0.48 * sin(a),
        u * 0.54 * open,
        a,
        open,
      );
    }
    sakura(x, y - u * 0.59 * open, u * 0.91 * open, t * 0.21, open);
  }
  if (e.type === "wall") wall(e, age, u);
  if (["tsunami", "firewall"].includes(e.type)) surge(e, age, u);
  if (e.type === "clash") {
    const ids = e.elements || [
      colors.indexOf(e.color),
      colors.indexOf(e.second),
    ];
    scatter(x, y - u * 0.6, r, f, ids);
    g.save();
    g.globalAlpha *= 1 - f;
    if (e.pierceColor && f < 0.6) {
      // Two short brush strokes point along the surviving projectile.
      g.save();
      g.translate(x, y - u * 0.6);
      g.rotate(e.pierceAngle);
      const fade = 1 - f / 0.6;
      for (const side of [-1, 1]) {
        const tip = r * (0.45 + f * 1.45);
        const path = [
          [tip - r * 0.75, side * r * 0.32],
          [tip - r * 0.35, side * r * 0.15],
          [tip, 0],
        ];
        stroke(path, u * 0.21 * fade, e.pierceColor);
        stroke(path, u * 0.07 * fade, paper);
      }
      g.restore();
    }
    if (e.vapor) {
      for (let j = -2; j <= 2; j++)
        puff(
          x + j * r * 0.3 * f,
          y - r * (0.3 + f * 0.9) + u * sin(j * 2),
          r * (0.24 + f * 0.33),
          "#effffff0",
          t + j,
        );
    } else if (ids.includes(8)) {
      for (let j = 0; j < 4; j++) {
        const a = t * 2 + (j * pi) / 2;
        swirl(
          x,
          y - r * f * 0.75,
          r * (0.4 + f * 0.58),
          0.63,
          a,
          u * 0.14,
          j % 2 ? paper : colors[ids[0]],
          2.3,
        );
        if (ids.includes(3))
          fire(
            x + r * cos(a) * f,
            y + r * sin(a) * 0.6 * f,
            u * 0.26,
            a + pi / 2,
            t,
          );
      }
    } else if (ids.includes(4)) {
      const d = r * (1 - f);
      oval(x, y - d * 0.25, d * 0.46, d * 0.4, "#362454cc");
      for (let j = 0; j < 7; j++)
        starBloom(
          x + d * cos(j * 2.4 + t),
          y + d * sin(j * 2.4 + t) * 0.72,
          u * 0.26,
        );
    } else if (ids.includes(5)) {
      for (let j = 0; j < 10; j++) {
        const a = j * 2.4 + f,
          d = r * Math.sqrt(f);
        petal(
          x + cos(a) * d,
          y + sin(a) * d * 0.72 - u * sin(pi * f),
          u * 0.42,
          a,
          ids.includes(3) ? "#ffb047" : "#e2ef94",
        );
      }
    } else if (ids.includes(0)) {
      for (let j = 0; j < 8; j++) {
        const a = (j * pi) / 4;
        shard(
          x + cos(a) * r * f,
          y + sin(a) * r * f * 0.79,
          u * 0.52,
          a + pi / 2,
          "#a6edff",
        );
      }
    } else if (ids.includes(3)) fire(x, y - u * f, u * 0.72, -pi / 2, t);
    g.restore();
    for (let i = 0; i < 2; i++)
      swirl(
        x,
        y - u * 0.6,
        r * Math.sqrt(f),
        0.68,
        t + i * pi,
        u * 0.19,
        i ? e.color : e.second,
        3.3,
      );
  }
  if (e.type === "claw") {
    for (let j = -1; j <= 1; j++) {
      const path = curve(22, (k) => {
        k *= 1 - (1 - Math.min(1, (f + 0.1) * 2.1)) ** 3;
        const a =
          e.angle + (e.swing === 2 ? -1 : 1) * meleeHalfAngle * (2 * k - 1);
        const d = r * (0.78 + j * 0.1 + 0.09 * sin(f * pi));
        return [
          x + sin(a) * d,
          y +
            cos(a) * d * 0.79 -
            u *
              (0.5 +
                sin(pi * k) * 0.66 +
                (e.swing === 3 ? j * (2 * k - 1) * 0.8 : (k - 0.5) * 0.5)),
        ];
      });
      const [tipX, tipY] = path[22];
      gleam(tipX, tipY, u * 0.38 * (1 - f), e.angle, "#fe7187");
      stroke(path, u * 0.16 * (1 - f), "#893451");
      stroke(path, u * 0.105 * (1 - f), "#eb7390");
      stroke(path, u * 0.034 * (1 - f), paper);
      petal(
        ...path[Math.min(22, Math.floor(22 * Math.sqrt(f)))],
        u * 0.3 * (1 - f),
        t + j,
        "#ffbdad",
      );
    }
  }
  if (e.type === "detonate") {
    for (let j = 0; j < 7; j++) {
      const a = (j * tau) / 7;
      flameCrest(
        x + cos(a) * r * f,
        y + sin(a) * r * f * 0.79,
        r * 0.45 * (1 - f),
        a,
        t,
      );
    }
  }
  if (e.type === "spark") {
    glow(x, y, r * (1 - f), c);
    scatter(x, y - u * 0.4, r, f, e.ids);
  }
  if (e.type === "nova" && e.ids?.includes(9)) {
    for (let j = 0; j < 7; j++) {
      const path = curve(17, (k) => {
        const b = (tau * j) / 7 + 0.7 * k,
          d = r * (1 - 0.88 * k) * (1 - 0.62 * f);
        return [x + d * cos(b), y + 0.79 * d * sin(b) - k * 0.63 * u];
      });
      stroke(path, u * 0.105, "#b1385e");
      stroke(path, u * 0.04, "#ffc6bf");
      cherryPetal(
        ...path[Math.floor(16 * f)],
        u * 0.22,
        t + j,
        sin(t),
        "#ef7991",
      );
    }
  } else if (["nova", "heal", "veil", "dash"].includes(e.type))
    wave(e, x, y, r, u, f, t, s.cats[e.owner]);
  if (e.anchored) votive(x, y, u, r, t);
  else if (e.type === "sphere") {
    const a = e.angle ?? Math.atan2(e.dx, e.dy);
    for (let j = 1; j <= 4; j++) {
      const trail = curve(24, (k) => [
        x - u * 4 * sin(a) * k + u * 0.56 * cos(t + j * 1.6 - k * 9),
        y - u - u * 3.16 * cos(a) * k + u * 0.43 * sin(t + j * 1.6 - k * 9),
      ]);
      stroke(trail, 0.13 * u, j % 2 ? c : paper);
    }
    if (e.ids.includes(4)) vortex(x, y - u, r * 0.69, t, c, true);
    else sunwheel(x, y - u, r * 0.57, t);
    for (let j = 0; j < 6; j++) {
      const a = (j * pi) / 3 + t;
      petal(
        x + r * 0.9 * cos(a),
        y - u + r * 0.66 * sin(a),
        u * 0.26,
        a + pi / 2,
        pigment(e, e.ids.includes(4) ? 4 : 2),
      );
    }
  }
  if (e.type === "void") {
    const field = g.createRadialGradient(x, y, 0, x, y, r);
    field.addColorStop(0, "#2c1347b8");
    field.addColorStop(0.64, "#6b39947c");
    field.addColorStop(1, "#a461d200");
    oval(x, y, r, r * 0.79, field);
    for (let j = 0; j < 3; j++) {
      const trail = curve(32, (k) => {
        const b = t * 0.46 + (j * tau) / 3 + k * 3.7,
          d = r * (0.98 - 0.76 * k);
        return [x + d * cos(b), y + d * sin(b) * 0.79];
      });
      stroke(trail, u * 0.25, "#543476af");
      stroke(trail, u * 0.095, j === 1 ? "#ffd6c6" : "#d7a1ff");
      const b = t * 0.46 + (j * tau) / 3;
      gleam(
        x + r * 0.93 * cos(b),
        y + r * 0.73 * sin(b),
        0.42 * u,
        b,
        "#b86ae0",
      );
    }
    for (let j = 0; j < 11; j++) {
      const k = 1 - ((age / 42 + j / 11) % 1),
        a = t + j * 2.4;
      petal(
        x + r * k * cos(a),
        y + r * k * 0.79 * sin(a),
        u * 0.34 * k,
        a + pi / 2,
        j % 2 ? "#34163f" : "#e6aaff",
      );
    }
  }
  if (e.type === "mark") homing(s, e, age, u);
  if (e.type === "crush") {
    const swing = Math.min(1, age / 11);
    if (e.swing === 3)
      swirl(x, y, r * swing, 0.79, t, u * 0.14, "#ffdb86", tau);
    for (let j = -3; j <= 3; j++) {
      const a = e.angle + j * 0.31;
      basalt(
        x + sin(a) * r * 0.79,
        y + cos(a) * r * 0.62,
        u * 0.6 * sin(pi * f),
        0.5 * sin(a),
        "#efbd74",
      );
    }
    for (let j = 0; j < 4; j++) {
      const path = curve(38, (k) => {
        const a =
            e.angle +
            (e.swing === 2 ? -1 : 1) * meleeHalfAngle * (2 * k * swing - 1),
          d = r * (1 - j * 0.09);
        return [x + sin(a) * d, y + cos(a) * d * 0.79 - u * 0.4 * sin(pi * k)];
      });
      stroke(path, u * (0.16 - j * 0.023), j % 2 ? paper : "#eaaa57");
    }
    for (let j = 0; j < 9; j++) {
      const a = e.angle + (j - 4) * 0.255,
        d = r * (0.45 + 0.55 * f);
      shard(
        x + sin(a) * d,
        y + cos(a) * d * 0.79 - u * sin(pi * f),
        u * 0.29,
        j + f * 3,
        "#84432d",
      );
    }
  }
  g.restore();
}
export function drawItems(ctx, s, u) {
  g = ctx;
  for (const item of s.items) {
    const [x, y] = screen(item.x, item.y),
      color = charms[item.kind][2],
      t = s.t / 28;
    const h = y - u * (1 + 0.15 * sin(t * 2));
    swirl(x, y, u, 0.66, t, 2.3, color);
    if (item.ready > s.t) continue;
    glow(x, h, u * 1.25, color);
    if (item.kind === 8) {
      const f = Math.min(1, (item.expires - s.t) / 60);
      const r = u * (0.44 + 0.06 * sin(t * 4)) * f;
      for (const side of [-1, 1])
        petal(
          x + side * r * 0.95,
          h - r * 0.29,
          r * 0.9,
          side === 1 ? -0.6 + 0.36 * sin(t * 8) : pi + 0.6 - 0.36 * sin(t * 8),
          "#a9ffe9",
        );
      starBloom(x, h, r);
      swirl(x, h, r * 1.55, 0.6, t * 2, u * 0.032, color);
    } else if (item.kind === 7) {
      for (let j = 0; j < 3; j++)
        swirl(
          x,
          h,
          u * (0.77 + j * 0.18),
          0.82,
          t + j * 2,
          u * 0.058,
          j === 1 ? "#fff3af" : "#ebbeff",
        );
      oval(x, h, u * 0.56, u * 0.56, "#fff9bd");
      oval(x + u * 0.18, h - u * 0.11, u * 0.46, u * 0.46, "#635497");
      for (let j = 0; j < 6; j++)
        shard(
          x + u * cos(t + (j * pi) / 3),
          h + u * 0.82 * sin(t + (j * pi) / 3),
          u * 0.18,
          t + j,
          paper,
        );
    } else if (item.kind >= 4) {
      oval(x, h, u * 0.5, u * 0.5, "#30243f");
      swirl(x, h, u * 0.48, 1, t, u * 0.047, color, 5.75);
      if (item.kind === 4) {
        for (let i = 0; i < 3; i++)
          petal(x + (i - 1) * u * 0.11, h, u * 0.38, -1.38 + i * 0.46, color);
      } else if (item.kind === 5)
        basalt(x, h + u * 0.31, u * 0.39, 0, color, true);
      else starBloom(x, h, u * 0.38);
    } else if (item.kind === 3) {
      local(x, h, 0, () => {
        g.fillStyle = color;
        g.beginPath();
        g.moveTo(0, u * 0.45);
        g.bezierCurveTo(-u, -u * 0.2, -u * 0.29, -u * 0.64, 0, -u * 0.23);
        g.bezierCurveTo(u * 0.29, -u * 0.64, u, -u * 0.2, 0, u * 0.45);
        g.fill();
      });
    } else
      cel(x, h, u * 0.57, sin(t) * 0.15, () => {
        wash("M-72 -21L-39 -74H40L73 -21L0 95Z", color, "#50344e", 7);
        wash("M-72 -21H73L0 95Z", "#28204355");
        wash("M-32 -21L0 -74L33 -21L0 95Z", color);
        wash("M-66 -23L-37 -68H28M-33 -21L0 77", null, paper, 6);
      });
    swirl(x, h, u * 0.62, 0.36, t, 1.6, paper);
  }
}
// A wing is a fan of individually flexing feathers anchored to a curved shoulder.
function wings(x, y, size, t, firebird, gap = 0) {
  local(x, y, 0, () => {
    const outer = firebird ? "#ed4622" : "#ffd478",
      inner = firebird ? "#ffac27" : "#fffbea";
    if (!gap) glow(0, 0, size * 0.78, outer);
    for (const side of [-1, 1]) {
      g.save();
      g.scale(side, 1);
      g.translate(gap, 0);
      for (let j = 0; j < 9; j++) {
        const spread = j / 9,
          flap = sin(t - j * 0.105),
          extent = size * (1 - spread * 0.58);
        const path = curve(16, (k) => [
          size * 0.034 + extent * (k + 0.12 * sin(k * pi)),
          size *
            (-0.46 * sin(k * pi * 0.9) +
              k * (0.74 * spread - 0.34 + flap * 0.33) +
              0.06 * sin(k * 6 + t) * k),
        ]);
        stroke(path, size * 0.091, outer);
        stroke(
          path.map(([px, py]) => [px * 0.92, py - size * 0.018]),
          size * 0.067,
          inner,
        );
        stroke(
          path.map(([px, py]) => [px * 0.73, py - size * 0.028]),
          size * 0.036,
          paper,
        );
      }
      g.restore();
    }
    if (firebird) {
      for (let i = -2; i <= 2; i++)
        stroke(
          curve(19, (k) => [
            size * (i * k * 0.23 + 0.09 * sin(t + k * 6) * k),
            size * k * (1 - 0.14 * Math.abs(i)),
          ]),
          size * 0.06,
          i % 2 ? inner : outer,
        );
      oval(0, 0, size * 0.112, size * 0.27, inner);
      oval(0, -size * 0.19, size * 0.084, size * 0.096, paper);
      shard(0, -size * 0.28, size * 0.09, -pi / 2, outer);
    } else if (!gap) starBloom(0, 0, size * 0.23);
  });
}
function starBloom(x, y, r) {
  for (let k = 0; k < 8; k++) {
    const a = (k * pi) / 4;
    oval(
      x + cos(a) * r * 0.46,
      y + sin(a) * r * 0.46,
      r * 0.53,
      r * 0.14,
      "#fffaba",
      a,
    );
  }
  oval(x, y, r * 0.25, r * 0.25, "#ffae39");
}
function koi(x, y, r, t) {
  const pos = (k) => {
    const a = t - k * 1.37,
      d = r * (1 + 0.06 * sin(t * 4 - k * 7));
    return [x + cos(a) * d, y + sin(a) * d * 0.58];
  };
  const spine = curve(26, pos);
  stroke(spine, r * 0.135, "#277eb4");
  stroke(spine, r * 0.106, "#c3fff9");
  stroke(spine.slice(3, 13), r * 0.084, "#46bdf6");
  const head = pos(0.08);
  oval(...head, r * 0.099, r * 0.099, paper);
  oval(...pos(0.22), r * 0.069, r * 0.085, "#f68350");
  oval(...pos(0.53), r * 0.076, r * 0.09, "#ffbb73");
  for (const side of [-1, 1]) {
    oval(
      head[0] + side * r * 0.058 * cos(t),
      head[1] + side * r * 0.058 * sin(t),
      r * 0.018,
      r * 0.018,
      "#183449",
    );
  }
  for (const side of [-1, 1]) {
    const a = t - 1.37;
    stroke(
      curve(10, (k) => {
        const [x0, y0] = pos(0.94 + k * 0.37);
        return [
          x0 + side * k * r * 0.17 * cos(a),
          y0 + side * k * r * 0.17 * sin(a),
        ];
      }),
      r * 0.065,
      "#9dfff4",
    );
  }
}
function petal(x, y, r, a, color) {
  local(x, y, a, () => {
    g.beginPath();
    g.moveTo(-r, 0);
    g.bezierCurveTo(-0.2 * r, -0.68 * r, r, -0.53 * r, 0.94 * r, -0.16 * r);
    g.lineTo(0.69 * r, 0);
    g.quadraticCurveTo(r, 0.5 * r, -0.12 * r, 0.31 * r);
    g.closePath();
    g.fillStyle = color;
    g.fill();
    stroke(
      [
        [-r, 0],
        [0.12 * r, -0.06 * r],
        [0.66 * r, -0.04 * r],
      ],
      r * 0.063,
      "#fff8dbbb",
    );
  });
}
function sunwheel(x, y, r, t) {
  glow(x, y, r * 2.4, "#ffb449");
  for (let i = 0; i < 16; i++) {
    const a = t * 0.42 + (tau * i) / 16;
    petal(
      x + r * cos(a),
      y + r * sin(a),
      r * (0.53 + 0.11 * sin(t + i)),
      a,
      i % 2 ? "#ffb22a" : "#ffe890",
    );
  }
  oval(x, y, r * 0.75, r * 0.75, "#fff7bb");
  swirl(x, y, r * 0.83, 1, -t, r * 0.058, paper, 5.7);
  starBloom(x, y, r * 0.67);
}
export function sky(ctx, s, u, sub) {
  g = ctx;
  const w = innerWidth,
    h = innerHeight;
  for (const id of [0, 1, 4, 6]) {
    const owner = s.cats.find((c) => c.hp && c.form && c.skin === id);
    if (!owner) continue;
    const elapsed = ultimates[id][4] - owner.form + sub,
      t = (s.t + sub) / 60;
    g.save();
    g.globalAlpha = 0.74 * Math.min(1, elapsed / 30, owner.form / 36);
    if (id === 6) {
      g.fillStyle = "#ff89b41f";
      g.fillRect(0, 0, w, h);
      for (let j = 0; j < 114; j++) {
        const f = (j * 0.617 + t * (0.09 + 0.035 * sin(j))) % 1;
        cherryPetal(
          w * f + 42 * sin(t + j),
          h * ((j * 0.417 + t * 0.11) % 1) + 24 * cos(j + t * 2),
          4 + (j % 8),
          t * 2 + j,
          cos(t * 3 + j),
          j % 2 ? "#ffc8db" : "#fff1da",
        );
      }
    } else if (id === 0) {
      g.fillStyle = "#16386e42";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 93; i++) {
        const f = (t * (0.76 + 0.34 * sin(i * 61)) + i * 0.347) % 1,
          x = ((i * 0.618) % 1) * (w + 150) - 150 * f,
          y = f * h;
        stroke(
          [
            [x + 10, y - 38],
            [x + 5, y - 18],
            [x, y],
          ],
          0.8 + (i % 3) * 0.22,
          "#c2f3ffa8",
          0.75,
        );
        if (f > 0.83)
          swirl(x, y * 0.77, 65 * (f - 0.83), 0.38, i, 1, "#e5ffffaa", 5.7);
      }
    } else if (id === 1) {
      const x = w * 0.79,
        y = h * 0.19;
      const light = g.createRadialGradient(x, y, 0, x, y, w * 0.86);
      light.addColorStop(0, "#fff49aa3");
      light.addColorStop(0.43, "#ff882c40");
      light.addColorStop(1, "#cc352f50");
      g.fillStyle = light;
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 8; i++) {
        const d = w * (0.12 + i * 0.055 + 0.03 * sin(i + t));
        stroke(
          [
            [x, y],
            [x - d * 0.4, y + h * 0.42],
            [x - d, y + h],
          ],
          w * 0.03,
          "#ffefa62d",
          0.85,
        );
      }
      sunwheel(x, y, u * 1.25, t);
      for (let i = 0; i < 28; i++)
        petal(
          w * ((i * 0.38) % 1) + 20 * sin(i + t * 2),
          h * (1 - ((t * 0.22 + i * 0.715) % 1)),
          u * 0.105,
          t + i,
          "#ffce57",
        );
    } else {
      for (let i = 0; i < 7; i++) {
        const f = (i * 0.417 + t * 0.23) % 1;
        const x = f * (w + 440) - 200,
          y = h * (0.07 + i * 0.136) + 29 * sin(i + t * 2);
        const path = curve(28, (k) => [
          x + k * 220 - 190,
          y + 16 * sin(i + k * 5 + t) + 10 * cos(k * 7),
        ]);
        stroke(path, 1.32, "#f3ffeeb8");
        const [px, py] = path[27];
        if (i % 3 === 0) swift(px, py, u * 0.49, -0.17 * cos(i + t), t * 9 + i);
        else petal(px, py, u * 0.19, i + t * 3, i % 2 ? "#aaefb4" : "#ffe39d");
      }
    }
    g.restore();
  }
}
function nightWings(x, y, u, t) {
  for (const side of [-1, 1])
    local(x + side * u * 0.49, y, side * 0.11 * sin(t), () => {
      g.scale(side * u, u);
      const tip = -1.24 + 0.39 * sin(t);
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(0.63, -1.76, 1.25, tip - 0.32);
      g.quadraticCurveTo(2.01, tip - 0.71, 2.7, tip);
      g.quadraticCurveTo(2.32, tip + 0.2, 2.48, 0.48 + 0.23 * sin(t));
      g.quadraticCurveTo(1.77, -0.25, 1.48, 0.79);
      g.quadraticCurveTo(0.84, 0.15, 0.65, 0.94);
      g.closePath();
      const paint = g.createLinearGradient(0, tip, 0, 1);
      paint.addColorStop(0, "#321338");
      paint.addColorStop(0.67, "#742151");
      paint.addColorStop(1, "#fe775c");
      g.fillStyle = paint;
      g.fill();
      g.strokeStyle = "#32133d";
      g.lineWidth = 0.069;
      g.stroke();
      for (const [px, py] of [
        [2.48, 0.48 + 0.23 * sin(t)],
        [1.48, 0.79],
        [0.65, 0.94],
      ]) {
        const vein = curve(12, (k) => [
          1.25 + (px - 1.25) * k + 0.18 * sin(k * pi),
          tip - 0.32 + (py - tip + 0.32) * k,
        ]);
        stroke(vein, 0.064, "#361238", 0.42);
        stroke(vein, 0.018, "#ffb572");
      }
      shard(1.25, tip - 0.33, 0.38, 2.1, "#ff7866");
    });
}
function blossomRay(c, x, y, u, age) {
  const a = c.beamAngle,
    dx = sin(a),
    dy = cos(a) * 0.79;
  const reach = Math.min(72 * u, Math.hypot(innerHeight, innerWidth) * 1.4),
    charge = Math.min(1, age / 24);
  const r = u * (0.06 + 0.94 * charge ** 3);
  const sx = x + dx * u * 1.92,
    sy = y + dy * u * 1.92;
  local(sx, sy, Math.atan2(dy, dx), () => {
    const width = (r * 0.79) / Math.hypot(dx, dy);
    for (const [size, color] of [
      [1.38, "#7dff9834"],
      [1.12, "#ffc35cba"],
      [0.65, "#fff093"],
      [0.28, "#fff5d8"],
    ]) {
      const ribbon = curve(45, (k) => [
        k * reach,
        sin(k * 35 - age * 0.19) * r * 0.06,
      ]);
      stroke(ribbon, width * size, color, 0.15);
    }
    for (let j = 0; j < 3; j++)
      stroke(
        curve(54, (k) => [
          reach * k,
          width *
            (1.1 + 0.21 * sin(k * 31)) *
            sin(k * 38 - age * 0.15 + j * 2.09),
        ]),
        u * 0.081,
        ["#ff9892", "#fffbe3", "#48bc85"][j],
      );
    for (let i = 0; i < 28; i++) {
      const p = (age * 0.007 + i * 0.618) % 1,
        b = i + age * 0.105;
      petal(
        p * reach,
        width * (1.46 + 0.39 * cos(i)) * sin(b + p * 14),
        u * (0.13 + 0.09 * sin(i)),
        b,
        i % 3 ? "#ffd5d9" : "#ff817f",
      );
    }
  });
  sunwheel(sx, sy, u * (0.43 + 0.52 * charge), age * 0.075);
}
function incarnation(c, u, sub) {
  const [x, y] = screen(c.x, c.y, 1.25);
  if (c.shatter) scatter(x, y, u * 3, 1 - c.shatter / 28, [6]);
  if (c.snare)
    for (let j = 0; j < 3; j++)
      swirl(
        x,
        y + u * (0.47 - j * 0.26),
        u * 0.86,
        0.45,
        c.snare * 0.12 + j,
        u * 0.064,
        j % 2 ? paper : "#88e39a",
      );
  if (!c.form && !c.armor) return;
  const age = c.armor ? 60 + sub : ultimates[c.skin][4] - c.form + sub,
    t = age * 0.072;
  const f = Math.min(1, age / 22, c.armor ? 1 : c.form / 22),
    rise = f * f * (3 - 2 * f);
  g.save();
  g.globalAlpha = rise * 0.9;
  const color = ultimates[c.skin][3];
  const id = affinity[c.skin];
  if (age < 34) scatter(x, y, u * 3.2, age / 34, [id]);
  for (let j = 0; j < 8; j++) {
    const k = (j * 0.375 + (c.armor ? age / 90 : age / 87)) % 1,
      a = j * 2.4 + t * 0.4;
    const px = x + cos(a) * u * (1.6 + k),
      py = y + u * (0.8 - 2.3 * k + 0.57 * sin(a));
    const d = u * 0.19 * sin(pi * k);
    if (id === 6) basalt(px, py, d, a, color);
    else if (id === 3) flameCrest(px, py, d, -pi / 2, t);
    else petal(px, py, d * 1.45, a + t, j % 2 ? paper : pigments[id]);
  }
  swirl(x, y + u * 0.68, u * 1.17, 0.62, t, u * 0.056, color);
  if (c.skin === 0) {
    for (const a of [t, t + pi]) koi(x, y + u * 0.29, 1.7 * u, a);
  } else if (c.skin === 1) {
    for (let i = 0; i < 6; i++)
      fire(
        x + u * 1.25 * cos(t + i * 1.047),
        y + u * 0.78 * sin(t + i * 1.047),
        u * 0.125,
        pi / 2,
        t + i,
      );
  } else if (c.skin === 2) {
    wings(x, y - u * 0.42, u * 2.95 * rise, t, false, u * 0.65);
    for (let i = 0; i < 13; i++)
      petal(
        x + u * 2.63 * sin(i + t * 0.52),
        y + u * (3 * ((i * 0.716 + t * 0.13) % 1) - 2),
        u * 0.176,
        i + t,
        paper,
      );
  } else if (c.skin === 3) {
    nightWings(x, y - u * 0.36, u * rise, t);
  } else if (c.skin === 4) {
    for (let j = 0; j < 2; j++) {
      const a = t * 0.86 + j * pi,
        d = u * (1.92 + 0.18 * sin(t + j));
      const point = (k) => [x + d * cos(k), y + d * 0.53 * sin(k) - u * 0.24];
      const tail = curve(26, (k) => point(a - 2.4 * (1 - k)));
      stroke(tail, u * 0.067, "#7cdab4");
      stroke(tail, u * 0.029, paper);
      swift(
        ...point(a),
        u * 0.52,
        Math.atan2(0.53 * cos(a), -sin(a)),
        t * 2.5 + j,
      );
    }
  } else if (c.skin === 5) {
    for (let i = 0; i < Math.ceil(c.armor / 15); i++)
      shard(
        x + u * 1.52 * cos(i * 1.047),
        y + u * 0.99 * sin(i * 1.047),
        u * 0.22,
        pi / 2,
        "#ffac42",
      );
  } else if (c.skin === 6) flower(x, y, u * 1.6, t, "sakura");
  else if (c.skin === 7) {
    for (let j = 0; j < 3; j++) {
      const a = t * 1.6 + (tau * j) / 3;
      swirl(x, y, u * 1.7, 0.65, a, u * 0.09, "#9d1846", 1.8);
      petal(
        x + u * 1.7 * cos(a),
        y + u * 1.1 * sin(a),
        u * 0.48,
        a + pi / 2,
        "#ff527b",
      );
    }
  } else if (c.skin === 8) {
    for (let j = 0; j < 6; j++) {
      const a = t * 0.32 + (j * pi) / 3;
      shard(
        x + u * 1.45 * cos(a),
        y + u * 0.84 * sin(a),
        u * (0.4 + 0.12 * sin(t + j)),
        a,
        color,
      );
    }
  }
  g.restore();
}
function homing(s, e, age, u) {
  const target = s.cats[e.target],
    [x, y] = screen(e.x, e.y, 1.1),
    [tx, ty] = screen(target.x, target.y, 1);
  const point = (k) => [
    x + (tx - x) * k,
    y + (ty - y) * k - u * 2.1 * sin(k * pi),
  ];
  const p = Math.min(1, age / 14);
  if (age < 14) {
    for (let j = 0; j < 2; j++) {
      const trail = curve(25, (k) => point(Math.max(0, p - 0.62 * (1 - k))));
      stroke(trail, u * (j ? 0.061 : 0.2), j ? paper : e.color);
    }
    const [px, py] = point(p);
    const id = affinity[s.cats[e.owner].skin],
      color = pigments[id];
    for (let i = 1; i <= 5; i++)
      petal(
        ...point(Math.max(0, p - 0.065 * i)),
        u * 0.18,
        age * 0.26 + i,
        color,
      );
    if (e.root) flower(px, py + u * 0.37, u * 0.66, age * 0.24, "lotus");
    else if (id === 0)
      shard(px, py, u * 0.74, Math.atan2(ty - y, tx - x) + pi, color);
    else if (id === 4) nightWings(px, py, u * 0.4, age * 0.26);
    else if (id === 6)
      basalt(px, py + u * 0.42, u * 0.57, age * 0.31, "#ff6935");
    else if (id === 2) sunwheel(px, py, u * 0.43, age * 0.2);
    else if (id === 5 || id === 8) {
      const a = Math.atan2(ty - y, tx - x);
      local(px, py, a, () => {
        for (const sign of [-1, 1])
          petal(
            -u * 0.16,
            u * 0.24 * sign,
            u * 0.64,
            pi + sign * (0.83 + 0.48 * cos(age * 0.82)),
            id === 5 ? "#ff9eab" : "#8efbea",
          );
        shard(0, 0, u * 0.52, pi, "#20737e");
        oval(u * 0.1, -u * 0.052, u * 0.064, u * 0.064, paper);
      });
    } else wings(px, py, u * 0.73, age * 0.48, true);
  } else scatter(tx, ty, u * 2, (age - 14) / 12, e.ids);
}

// A short brush flourish anchored to the caster. Petals fan forward on
// attacks, circle on protection and lift off the ground on ultimates.
function castBloom(c, x, y, u, sub) {
  const life = [13, 23, 29, 35, 54][c.skill];
  if (
    !life ||
    !Number.isFinite(sub) ||
    sub < 0 ||
    sub >= life ||
    (c.action === "dash" && !c.casting)
  )
    return;
  const phase = sub / life;
  const lift = Math.sin(phase * pi);
  const id = affinity[c.skin],
    ink = pigments[id];
  const count = c.skill === 4 ? 9 : 3 + c.skill;
  const ring = c.skill >= 2;
  const facing = Math.atan2(Math.cos(c.angle) * 0.79, Math.sin(c.angle));
  g.save();
  g.globalAlpha = 0.85 * lift;
  const radius =
    u * (0.46 + (c.skill === 4 ? 2.18 : 1.08) * (1 - (1 - phase) ** 3));
  const turn = phase * 1.6;
  const sweep = curve(22, (k) => {
    const a = facing + (k - 0.5) * (ring ? 4.9 : 1.95) + turn - 0.72;
    const d = radius * (0.66 + 0.23 * k + 0.12 * sin(k * pi));
    return [x + cos(a) * d, y + 0.63 * sin(a) * d - u * phase * 0.46];
  });
  stroke(sweep, u * 0.34, ink + "4a");
  stroke(sweep, u * 0.12, ink);
  stroke(sweep.slice(6, 19), u * 0.052, paper);
  if (c.skill > 0) {
    for (let j = 0; j < 4; j++) {
      const [a, b] = sweep[3 + 5 * j];
      const size = u * (0.1 + 0.19 * lift);
      if (c.skin === 0)
        oval(a, b, size * 0.71, size * 0.48, "#ccfcff", turn + j);
      else if (c.skin === 1) fire(a, b, size, turn + j, turn);
      else if (c.skin === 2 || c.skin === 9) starBloom(a, b, size);
      else if (c.skin === 3)
        swirl(a, b, size, 0.86, turn + j, size * 0.3, "#e7baff", 3.7);
      else if (c.skin === 4) swift(a, b, size, turn + j, turn);
      else if (c.skin === 5) basalt(a, b, size, turn + j, ink);
      else if (c.skin === 7 || c.skin === 8)
        shard(a, b, size * 1.27, turn + j, ink);
      else if (id === 5) sakura(a, b, size * 1.6, turn + j, lift);
      else
        cherryPetal(
          a,
          b + u * phase * 0.5,
          size,
          turn * 2 + j,
          sin(turn * 3 + j),
          j % 2 ? paper : ink,
        );
    }
  }
  for (let j = 0; j < count; j++) {
    const a =
      facing +
      (ring ? turn + (tau * j) / count : (j / (count - 1) - 0.5) * 1.84);
    const px = x + radius * cos(a),
      py =
        y + radius * 0.72 * sin(a) - u * phase * (c.skill === 4 ? 1.96 : 0.45);
    const w = u * (0.16 + 0.09 * lift);
    const strokeInk = j % 3 ? ink : paper;
    if (id === 0) shard(px, py, w * 1.55, a, strokeInk);
    else if (id === 3) flameCrest(px, py, w, a, phase * 5);
    else if (id === 2) starBloom(px, py, w);
    else if (id === 6) basalt(px, py, w, a + turn, strokeInk);
    else if (id === 4)
      swirl(px, py, w, 0.8, a + turn, u * 0.058, strokeInk, 4.1);
    else if (id === 8) swift(px, py, w, a, turn * 3);
    else if (id === 7) {
      oval(px, py, w * 0.62, w, ink, a);
      oval(px - w * 0.16, py - w * 0.38, w * 0.2, w * 0.23, paper);
    } else petal(px, py, w * 1.48, a + turn, strokeInk);
  }
  if (ring) swirl(x, y + u * 0.6, radius, 0.52, turn, u * 0.057, ink, 5.4);
  g.restore();
}
function moonPrint(c, u, t, echo) {
  const [x, y] = screen(echo ? c.echoX : c.shadeX, echo ? c.echoY : c.shadeY);
  const time = echo ? c.echo : c.shade;
  const tone = echo ? "#ffd786" : "#d6a5ff";
  const r = u * (echo ? 1.3 : 0.96);
  g.save();
  g.globalAlpha = Math.min(0.94, time / 14);
  oval(x, y, r, r * 0.79, echo ? "#93552870" : "#38235691");
  swirl(
    x,
    y,
    r,
    0.79,
    -pi / 2,
    u * 0.068,
    tone,
    (tau * time) / (echo ? 240 : 120),
  );
  const h = y - u * (0.46 + 0.12 * sin(t * 0.12));
  glow(x, h, u * 0.88, tone);
  if (echo) {
    stroke(
      curve(24, (k) => [
        x + u * 0.45 * cos(pi * k - 0.27),
        h + u * 0.45 * sin(pi * k - 0.27),
      ]),
      u * 0.17,
      paper,
    );
    starBloom(x - u * 0.11, h - u * 0.1, 0.23 * u);
  } else {
    nightWings(x, h, u * 0.55, t * 0.1);
  }
  for (let j = 0; j < 3; j++) {
    const a = t * 0.04 + (j * tau) / 3;
    starBloom(x + r * cos(a), y + r * 0.79 * sin(a), u * 0.13);
  }
  g.restore();
}
// A narrow glint follows the tip, with a rising gold accent on the launcher.
function royalCut(c, time, u) {
  const pose = bladePose(c, time);
  if (!pose || pose.spin) return;
  const age = time - c.cutAt,
    stage = c.cutIndex;
  const ink = stage === 3 ? "#ffbf58" : "#72dfff";
  const at = (k, offset = 0) =>
    screen(
      c.x + sin(pose.angle) * pose.reach * k + cos(pose.angle) * offset,
      c.y + cos(pose.angle) * pose.reach * k - sin(pose.angle) * offset,
      1 + (cutHeight(stage, age) - 1) * k,
    );
  const tip = at(1);
  g.save();
  g.globalAlpha *= Math.min(1, (9 - age) / 4);
  stroke([at(0.24), tip], u * 0.2, ink + "80");
  stroke([at(0.34), tip], u * 0.075, paper);
  for (const sign of [-1, 1]) {
    const trail = curve(14, (k) =>
      at(0.2 + 0.8 * k, sign * 0.35 * sin(pi * k)),
    );
    stroke(trail, 0.046 * u, ink);
  }
  glow(...tip, u * 0.54, ink);
  gleam(...tip, u * (stage === 3 ? 0.41 : 0.26), age * 0.17, ink);
  g.restore();
}
// Five strokes draw a star in the air. Each tip follows the same clock as damage.
function constellation(s, c, u, sub) {
  const t = s.cats[c.grabbing],
    age = s.t + sub - c.grabStart;
  const [x, y] = screen(t.x, t.y, grabHeight(t, sub) + 1.05);
  const [gx, gy] = screen(t.x, t.y);
  const r = u * (2.08 + 0.22 * sin(Math.PI * Math.min(1, age / 55)));
  const node = (i) => [
    x + cos(i * tau * 0.4 - pi / 2) * r,
    y + sin(i * tau * 0.4 - pi / 2) * r,
  ];
  g.save();
  const rise = Math.min(1, age / 14),
    fade = Math.min(1, (69 - age) / 12);
  g.globalAlpha *= Math.max(0, fade * rise);
  for (const side of [-1, 1]) {
    swirl(
      gx,
      gy,
      1.55 * u,
      0.79,
      age * 0.067 + (side * pi) / 2,
      u * 0.065,
      "#ffe39b",
      2.9,
    );
    const lift = curve(14, (k) => [
      x + side * u * (0.82 + 0.47 * sin(pi * k)),
      gy + (y - gy) * k,
    ]);
    stroke(lift, 0.072 * u, "#c0ecff91");
  }
  for (let i = 0; i < 5; i++) {
    const [ax, ay] = node(i),
      [bx, by] = node(i + 1),
      dt = age - skyCuts[i];
    const gold = i === 4 || age >= 55;
    gleam(
      ax,
      ay,
      u * (dt >= 0 ? 0.29 : 0.16),
      0.35,
      gold ? "#efa330" : "#86cde5",
    );
    if (dt < -3) continue;
    const f = Math.min(1, (dt + 3) / 6),
      bright = Math.max(0, 1 - Math.abs(dt) / 9);
    const path = curve(18, (k) => [
      ax + (bx - ax) * k * f,
      ay + (by - ay) * k * f,
    ]);
    stroke(
      path,
      u * (0.042 + bright * 0.21),
      gold ? "#f5a142" : "#3a8fce",
      0.45,
    );
    stroke(
      path,
      u * (0.024 + bright * 0.126),
      gold ? "#fff2a0" : "#edfff9",
      0.41,
    );
    if (bright > 0)
      gleam(...path.at(-1), u * bright * 0.71, age * 0.12, "#ffce62");
  }
  // Draw the light into the blade during the fourth cut, release on the fifth.
  const charge = Math.max(0, Math.min(1, (age - 43) / 12));
  if (charge) {
    const blast = Math.max(0, (age - 55) / 14);
    const energy = charge * (1 - blast);
    glow(x, y, u * energy * 3.15, "#ffbd43");
    for (let i = 0; i < 8; i++) {
      const a = (i * pi) / 4 + 0.14 * charge;
      const d = u * (0.52 + 2.83 * (1 - charge) + blast * 4.2);
      gleam(x + d * cos(a), y + d * sin(a), energy * u * 0.34, a, "#ffd450");
    }
    if (age >= 55) {
      for (const dir of [-1, 1]) {
        const cut = curve(22, (k) => {
          const q = (k - 0.5) * u * (7 + blast * 3);
          return [x + q, y + dir * q * 0.71 - u * 0.42 * sin(k * pi)];
        });
        stroke(cut, energy * u * 0.67, "#0a4167ae");
        stroke(cut, energy * u * 0.41, dir === 1 ? "#ffaf35" : "#62d6ff");
        stroke(cut, energy * u * 0.18, paper);
      }
      gleam(x, y - 0.4 * u, energy * u * 1.15, age * 0.07, "#ffba52");
    }
  }
  if (age >= 55) {
    const p = (age - 55) / 14;
    swirl(x, y, u * (1 + 2.3 * p), 0.92, age * 0.063, 0.17 * u, "#fff1b6", tau);
    for (let i = 0; i < 10; i++) {
      const a = (i * tau) / 10,
        d = u * (1.45 + 1.9 * p);
      shard(
        x + d * cos(a),
        y + d * sin(a),
        u * (0.32 + 0.16 * sin(i)),
        a,
        i % 2 ? "#85cffa" : "#ffc357",
      );
    }
  }
  g.restore();
}
function swordLight(c, time, u) {
  const edge = bladePose(c, time),
    tint = "#89e9ff";
  g.save();
  if (!edge?.spin) royalCut(c, time, u);
  else {
    const age = time - c.spinStart;
    const tail = Math.min(age, 6.8);
    const at = (pose, k) =>
      screen(
        c.x + sin(pose.angle) * pose.reach * k,
        c.y + cos(pose.angle) * pose.reach * k,
        1 + 0.56 * k * sin(pose.angle * 2),
      );
    const tip = at(edge, 1);
    if (tail > 0) {
      const rim = curve(30, (k) =>
        at(bladePose(c, time - tail * (1 - k)) ?? edge, k * 0.1 + 0.9),
      );
      const fold = curve(30, (k) =>
        at(bladePose(c, time - tail * (1 - k)) ?? edge, 0.9 - 0.48 * k),
      );
      const wash = g.createLinearGradient(...rim[0], ...tip);
      wash.addColorStop(0, tint + "00");
      wash.addColorStop(0.6, tint + "5b");
      wash.addColorStop(1, tint + "9f");
      g.beginPath();
      for (const [px, py] of [...rim, ...fold.reverse()]) g.lineTo(px, py);
      g.closePath();
      g.fillStyle = wash;
      g.fill();
      stroke(rim, 0.108 * u, tint);
      stroke(rim, 0.04 * u, paper);
      for (let i = 4; i < 29; i += 6)
        starBloom(...rim[i], u * (0.06 + 0.09 * sin(i + time * 0.4) ** 2));
    }
    const blade = curve(12, (k) => at(edge, 0.19 + 0.81 * k));
    stroke(blade, u * 0.12, tint + "a2");
    stroke(blade, u * 0.054, paper);
    glow(...tip, u * 0.72, tint);
    starBloom(...tip, u * 0.22);
  }
  g.restore();
}
export function accents(ctx, s, u, sub) {
  g = ctx;
  for (const e of s.effects) {
    const age = e.total - e.life + sub,
      t = age * 0.18,
      [x, y] = screen(e.x, e.y),
      r = e.size * u;
    g.save();
    g.globalAlpha = 0.81 * Math.min(1, age / 7, e.life / 14);
    if (e.type === "meteor" && age < 38) {
      g.globalAlpha *= 1 - age / 38;
      wings(x, y - r * 0.65, r * 0.87, t, true);
    }
    if (e.type === "blessing" || e.type === "sun") {
      wings(x, y - u * 1.5, r * 0.88, t * 0.6, false);
      if (e.type === "sun") {
        const h = y - u * (1.8 + 0.16 * sin(t));
        glow(x, h, 2.4 * u, "#ffdd89");
        cel(x, h, u, 0, () => {
          wash(
            "M0 -8 Q30 0 39 48 L76 95 Q0 135 -76 95 Q-41 65 -32 30Z",
            "#fff4d5",
            "#d79859",
            5,
          );
          wash(
            "M-44 -16 L-51 -73 L-18 -52 Q0 -58 18 -52 L51 -73 L44 -16 Q39 27 0 27 Q-39 27 -44 -16Z",
            "#fff9e6",
            "#c78754",
            4,
          );
          for (const i of [-1, 1])
            oval(18 * i, -13, 8, 3, "#754e50", -0.19 * i);
          swirl(0, -91, 49, 0.28, 0.04, 5, "#ffe99a", tau);
          starBloom(0, 48, 21);
        });
      }
    }
    if (e.type === "veil") {
      koi(x, y - u, r, t * 0.68);
    }
    if ((e.type === "sphere" && e.ids.includes(4)) || e.type === "void") {
      const h = y - (e.type === "sphere" ? u : 0);
      const iris = r * (e.type === "sphere" ? 0.4 : 0.52);
      for (let j = 0; j < 5; j++) {
        const a = (j * tau) / 5 - t * 0.52;
        stroke(
          curve(18, (k) => [
            x + iris * (1 + k * 1.7) * cos(a + k * 2),
            h + iris * (1 + k * 1.7) * sin(a + k * 2) * 0.67,
          ]),
          u * 0.085,
          j % 2 ? "#422562" : "#f5a3ff",
        );
      }
      const blink = 1 - 0.96 * Math.pow(Math.max(0, cos(age * 0.11 - 3)), 36);
      cel(x, h, iris * 0.86, 0, () => {
        g.scale(1, blink);
        wash("M-102 0Q-4 -93 102 0Q0 93 -102 0Z", "#452056", "#c891f2", 5);
        wash("M-83 0Q0 -60 83 0Q0 59 -83 0Z", "#ffccdc");
        oval(0, 0, 29, 29, "#e483ae");
        oval(0, 0, 11, 29, "#2c1543");
        oval(-9, -12, 6, 6, paper);
      });
    }
    g.restore();
  }
  for (const c of s.cats) {
    if (!c.hp) continue;
    const [x, y] = screen(c.x, c.y, 1);
    if (c.fury) {
      const phase = (s.t + sub) * 0.095;
      for (const dir of [-1, 1]) {
        swirl(
          x,
          y + u * 0.5,
          u * 1.12,
          0.48,
          phase + dir * pi * 0.5,
          0.09 * u,
          "#fc7a9a",
          2.15,
        );
        petal(
          x + dir * cos(phase) * u * 1.12,
          y + u * (0.5 + dir * sin(phase) * 0.52),
          u * 0.18,
          phase,
          "#ffe2c2",
        );
      }
    }
    if (c.wind) {
      for (let k = 0; k < 4; k++)
        swirl(
          x,
          y + k * u * 0.26,
          u * (2 - k * 0.23),
          0.68,
          (s.t + sub) * 0.32 + k,
          0.14 * u,
          k % 2 ? paper : "#74efca",
          3.8,
        );
    }
    if (c.tethered && c.grabbing != null) {
      const target = s.cats[c.grabbing],
        progress = (s.t + sub - c.grabStart) / hookPull;
      const phase = throwPhase(s.t + sub - c.grabStart);
      if (phase > 0) {
        const arc = curve(20, (k) => {
          const a = pi * phase * k;
          return screen(
            c.x + 1.8 * cos(a) * sin(c.angle),
            c.y + 1.8 * cos(a) * cos(c.angle),
            0.8 + 2.85 * sin(a),
          );
        });
        stroke(arc, u * 0.24, "#e9975088");
        stroke(arc, u * 0.072, "#ffe7ae");
      }
      const points = curve(20, (k) =>
        screen(
          c.x + (target.x - c.x) * k,
          c.y + (target.y - c.y) * k,
          0.95 + 0.25 * sin(k * 7 + progress * 4) + k * 2.85 * sin(pi * phase),
        ),
      );
      stroke(points, u * 0.17, "#8f5b37");
      stroke(points, u * 0.08, "#ffdf95");
      for (let j = 1; j < points.length; j += 3)
        basalt(...points[j], u * 0.24, j + progress, "#ffdb93");
    }
    if (c.tempo || (c.skin === 10 && c.form) || c.electric) {
      const [ox, oy] = screen(c.x, c.y, 1),
        a = (s.t + sub) * 0.082;
      for (let j = 0; j < 3; j++) {
        const b = a + (j * tau) / 3,
          px = ox + u * cos(b) * 1.3,
          py = oy + u * sin(b) * 0.75;
        if (c.electric) {
          stroke(
            curve(9, (f) => [
              ox + u * cos(b + f) * 1.2,
              oy + u * (sin(b + f) * 0.78 + 0.17 * sin(f * 34 + a)),
            ]),
            u * 0.108,
            "#ffe77c",
          );
          starBloom(px, py, 0.22 * u);
        } else
          quaver(
            px,
            py,
            0.51 * u,
            0.35 * sin(b),
            j % 2 ? "#ffbbce" : "#adffe3",
          );
      }
    }
    if (c.aerial && !c.shadowAir && !c.staffAir && c.grabbing != null)
      constellation(s, c, u, sub);
    else if (c.skin === 9) swordLight(c, s.t + sub, u);
    const finishAge = s.t + sub - c.finishAt;
    if (finishAge >= 0 && finishAge < 16 && !c.windup) {
      g.save();
      const f = finishAge / 16;
      g.globalAlpha *= 1 - f;
      for (let k = 0; k < 3; k++) {
        const a = (k * tau) / 3 + f * 1.8;
        const r = (0.72 + 0.62 * f) * u;
        swirl(x, y, r, 0.68, a, 1.8, "#ffe3a2", 0.78);
        starBloom(x + cos(a) * r, y + sin(a) * r * 0.68, u * 0.15);
      }
      g.restore();
    }
    if (c.counterUntil > s.t) {
      const a = (s.t + sub) * 0.085;
      for (const d of [-1, 1]) {
        swirl(
          x,
          y,
          u * 1.15,
          0.72,
          a + (d * pi) / 2,
          u * 0.06,
          "#ffefad",
          1.35,
        );
        starBloom(
          x - d * sin(a) * u * 1.15,
          y + d * cos(a) * u * 0.83,
          u * 0.23,
        );
      }
    }
    if (c.echo) moonPrint(c, u, s.t + sub, true);
    if (c.shade) moonPrint(c, u, s.t + sub, false);
    if (c.flare) {
      const f = 1 - c.flare / 25;
      g.save();
      g.globalAlpha = 1 - f;
      for (let j = 0; j < 7; j++) {
        const a = (j * tau) / 7 + f;
        starBloom(
          x + u * (0.6 + f) * cos(a),
          y + u * ((0.6 + f) * sin(a) - f),
          u * 0.25,
        );
      }
      g.restore();
    }
    if (c.rolling && c.skin === 2)
      wings(x, y, u * 1.55, s.t * 0.32, false, u * 0.25);
    if (c.skin !== 9) castBloom(c, x, y, u, s.t + sub - c.castTick);
    incarnation(c, u, c.armor ? s.t + sub : sub);
    if (c.reactionTime > 20) {
      const f = 1 - c.reactionTime / 40;
      if (c.reaction === "Vapor")
        puff(x, y - u * f * 2, u * 0.86, "#dfffffa0", f * 4);
      else if (c.reaction === "Estilhaço")
        for (let i = 0; i < 10; i++)
          shard(
            x + u * 4 * f * cos(i * 2.4),
            y + u * 4 * f * sin(i * 2.4),
            u * 0.35,
            i * 2.4,
            "#80dfff",
          );
      else swirl(x, y, u * 4 * f, 0.7, tau * f, 3, paper);
    }
    if (c.burn)
      for (let j = 0; j < 4; j++)
        fire(
          x + u * 0.45 * sin(j * 2),
          y + u * 0.6,
          u * 0.096,
          -pi / 2,
          s.t * 0.3 + j,
        );
    if (c.scent)
      for (let j = 0; j < 3; j++) {
        const a = (s.t + sub) * 0.105 + (tau * j) / 3;
        petal(
          x + cos(a) * u * 1.19,
          y + sin(a) * u * 0.69,
          u * 0.48,
          a + pi / 2,
          "#ec4564",
        );
      }
    if (c.eclipse) nightWings(x, y - u * 1.32, u * 0.36, s.t * 0.14);
    if (c.lift && c.twister) {
      for (let k = 0; k < 6; k++) {
        const a = k * 0.87 + (s.t + sub) * 0.29,
          r = u * (0.48 + 0.14 * k);
        swirl(
          x,
          y - k * u * 0.42,
          r,
          0.35,
          a,
          u * 0.068,
          k % 2 ? paper : "#8ef5d5",
          4.1,
        );
        petal(
          x + r * cos(a),
          y - k * u * 0.42 + r * 0.35 * sin(a),
          u * 0.2,
          a,
          "#c5ee99",
        );
      }
    } else if (c.lift && c.uppercut) {
      const [px, py] = screen(c.x, c.y);
      const h = u * liftHeight(c.lift, false, true);
      for (const side of [-1, 1]) {
        const line = curve(12, (k) => [
          px + side * u * (0.8 + 0.26 * sin(pi * k)),
          py - h * k - u * 0.36,
        ]);
        stroke(line, 0.078 * u, "#ffe4a5");
      }
    } else if (c.lift) {
      const a = s.t + sub,
        h = y - u * liftHeight(c.lift, c.twister, c.uppercut);
      const squash =
        1 +
        0.16 *
          Math.exp(-Math.max(0, 91 - c.lift) / 18) *
          cos((91 - c.lift) * 0.48) +
        0.036 * sin(a * 0.21);
      local(x, h, 0, () => {
        g.scale(squash, 1 / squash);
        soap(0, 0, u * 1.43, a * 0.1);
        swirl(0, 0, u * 1.32, 1, 0.56, u * 0.099, "#7be7e693", 1.84);
      });
    }
    if (c.stun)
      for (let j = 0; j < 3; j++) {
        const a = s.t * 0.19 + (tau * j) / 3;
        starBloom(
          x + cos(a) * u * 0.77,
          y - u * (1.35 + 0.22 * sin(a)),
          u * 0.18,
        );
      }
    if (c.skin === 5 && c.grabbing != null && !c.tethered) {
      const target = s.cats[c.grabbing];
      const age = s.t + sub - c.grabStart;
      const f = Math.max(0, Math.min(1, (age - 10) / (grabFrames - 10)));
      const [gx, gy] = screen(target.x, target.y);
      const [hx, hy] = screen(
        (target.x + c.x) / 2,
        (target.y + c.y) / 2,
        grabHeight(c, sub) + 1.5,
      );
      const turn = f * tau * 1.4;
      // A ground seal keeps the landing point readable under the airborne pair.
      swirl(gx, gy, u * 1.75, 0.79, turn, 0.096 * u, "#ffe4a4", tau);
      swirl(
        gx,
        gy,
        u * 2.02,
        0.79,
        -turn,
        0.065 * u,
        "#ffb449",
        tau * Math.min(1, age / grabFrames),
      );
      if (f > 0) {
        const lift = sin(pi * f);
        for (let j = 0; j < 8; j++) {
          const a = (j * pi) / 4 + turn;
          const px = hx + u * 1.74 * cos(a),
            py = hy + u * 0.89 * sin(a);
          basalt(px, py, u * (0.12 + 0.16 * lift), a, "#d99657");
          if (f > 0.68) {
            const length = u * (f - 0.68) * 14;
            stroke(
              [
                [px, py],
                [px, py - length * 0.4],
                [px, py - length],
              ],
              0.067 * u,
              j % 2 ? paper : "#ffcc63",
            );
          }
        }
        for (const sign of [-1, 1]) {
          const path = curve(28, (k) => {
            const theta = turn + (sign * pi) / 2 - 4 * k;
            return [
              hx + u * 1.84 * cos(theta),
              hy + u * (0.62 * sin(theta) + k * (f < 0.65 ? 2.8 : -2.8)),
            ];
          });
          stroke(path, u * 0.14 * lift, "#ffbc4fa3");
          stroke(path, u * 0.055 * lift, paper);
        }
        if (f > 0.4 && f < 0.74)
          starBloom(hx, hy - 1.84 * u, u * 0.55 * sin((pi * (f - 0.4)) / 0.34));
      }
    } else if (c.skin === 5 && (c.grabbing != null || c.guard)) {
      const charge =
        c.grabbing != null ? Math.min(1, (s.t - c.grabStart + sub) / 51) : 0;
      for (let j = 0; j < 6; j++) {
        const a = s.t * 0.083 + (j * pi) / 3;
        basalt(
          x + cos(a) * u,
          y + sin(a) * u * 0.57,
          u * (0.25 + 0.18 * charge),
          sin(a) * 0.4,
          "#cf9356",
        );
      }
      if (charge)
        swirl(
          x,
          y + u * 0.52,
          u * 1.56,
          0.79,
          -pi / 2,
          u * 0.11,
          "#ffdf86",
          tau * charge,
        );
    }
    if (c.wet) swirl(x, y + u * 0.48, u * 0.74, 0.4, s.t * 0.11, 2, "#50dafa");
    if (c.guard || c.freeze) {
      const t = (s.t + sub) * 0.071;
      cel(x, y + u * 0.05, u * (1.18 + 0.035 * sin(t)), 0, () => {
        wash(
          "M-99 -8A99 99 0 1 0 99 -8Q86 69 22 72Q-64 79 -99 -8",
          "#6776ad54",
        );
        wash(
          "M-99 0A99 99 0 1 0 99 0A99 99 0 1 0 -99 0",
          (c.wardColor || "#94ddf6") + "18",
          paper + "ad",
          2.7,
        );
        wash("M-90 -20Q-80 -80 -24 -87Q-66 -62 -71 -32Z", paper + "c4");
        wash("M17 91Q84 80 88 20Q72 71 17 91", paper);
      });
      if (c.freeze || c.skin === 5 || c.skin === 8) {
        for (let j = 0; j < 5; j++) {
          const a = t + (j * tau) / 5;
          basalt(
            x + u * 1.07 * cos(a),
            y + u * (0.46 + 0.54 * sin(a)),
            u * 0.34,
            0.2 * cos(a),
            c.wardColor || "#ffbe5a",
            !!c.freeze || c.skin === 8,
          );
        }
      } else if (c.waterVeil) koi(x, y, 1.18 * u, t);
      swirl(x, y, u * 1.13, 0.64, t, u * 0.05, paper);
    }
    if (c.casting && c.skin !== 9) {
      const f = 1 - c.casting / 20;
      const path = curve(20, (k) => {
        const a = c.angle + (k - 0.5) * 2.45 + f * 2 - 1;
        return [
          x + sin(a) * u * (0.78 + f),
          y + cos(a) * u * (0.78 + f) * 0.79,
        ];
      });
      stroke(path, 0.15 * u * sin(f * pi), c.glow);
      stroke(path, 0.064 * u * sin(f * pi), paper);
    }
  }
}
// Split tips, a cool fold and a narrow rim of reflected sunlight.
function cherryPetal(x, y, r, a, fold, blush = "#ffc2cd") {
  cel(x, y, r, a, () => {
    g.scale(1, 0.23 + 0.77 * Math.abs(fold));
    wash(
      "M-92 0C-48 -50 28 -91 92 -34Q103 -17 73 -4L99 13C67 65 3 61 -92 0Z",
      blush,
      "#98546c88",
      5,
    );
    wash(
      "M-92 0Q-4 17 74 -5L98 13Q44 77 -92 0",
      fold < 0 ? "#dd839e" : "#f198ac",
    );
    wash("M-67 -8Q11 -79 78 -38Q4 -52 -67 -8", paper);
    wash("M-81 0Q-25 -9 37 -3Q-30 -4 -81 0", "#fff2de");
  });
}
function sakura(x, y, r, a, open) {
  if (r < 1) return;
  local(x, y, a, () => {
    g.scale(1, 0.68 + 0.3 * open);
    for (let j = 0; j < 5; j++) {
      const b = (tau * j) / 5,
        d = r * 0.47 * open;
      cherryPetal(
        cos(b) * d,
        sin(b) * d,
        r * (0.35 + 0.28 * open),
        b,
        0.45 + 0.52 * open,
        j % 2 ? "#ffdfdb" : "#fff1df",
      );
    }
    oval(0, 0, r * 0.21, r * 0.21, "#b95972");
    for (let j = 0; j < 5; j++)
      oval(
        r * 0.16 * cos(j * 1.257),
        r * 0.16 * sin(j * 1.257),
        r * 0.06,
        r * 0.064,
        "#ffe8a4",
      );
  });
}
// The blossom bough sits in front of the sky, behind the selection panel.
let branchLayer;
function bough(time) {
  const k = Math.min(innerWidth * 0.25, innerHeight * 0.4) / 720;
  if (!branchLayer) {
    branchLayer = document.createElement("canvas");
    branchLayer.width = 820;
    branchLayer.height = 450;
    const target = g;
    g = branchLayer.getContext("2d");
    paintBough(0);
    g = target;
  }
  local(innerWidth, 0, 0.013 * sin(time * 0.92), () =>
    g.drawImage(branchLayer, -800 * k, -36 * k, 820 * k, 450 * k),
  );
}
function paintBough(time) {
  cel(800, 36, 720, 0, () => {
    wash(
      "M12 4Q-10 13 -31 12L-49 25Q-72 35 -107 32Q-69 30 -54 23L-35 8L-3 -3Z",
      "#684554",
      "#563846",
      1,
    );
    wash("M-5 3L-32 10L-53 25L-34 7Z", "#ba806f");
    wash(
      "M-30 9Q-53 1 -75 8Q-86 13 -96 9Q-83 11 -76 6Q-52 -1 -27 7Z",
      "#6e4d55",
    );
    wash("M-17 9Q-18 38 -42 51Q-22 36 -21 8Z", "#684554");
    for (const [x, y, n] of [
      [-13, 9, 10],
      [-32, 10, 7],
      [-47, 25, 6],
      [-72, 30, 5],
      [-91, 32, 4],
      [-65, 6, 6],
      [-82, 10, 4],
      [-24, 36, 6],
      [-38, 49, 3],
    ]) {
      for (let j = n; j >= 0; j--) {
        const a = j * 2.4 + x,
          d = 2.9 * Math.sqrt(j);
        const px = x + d * cos(a),
          py = y + d * sin(a) + 0.48 * sin(x + time * 1.33);
        if (j % 4 === 2) petal(px, py, 5, a + 0.24 * sin(time + j), "#6c8a79");
        else
          sakura(
            px,
            py,
            3.7 + (j % 3) * 0.95,
            a + 0.07 * sin(time + j),
            0.83 + 0.14 * cos(a),
          );
      }
    }
  });
}
export function cherryWind(ctx, t, menu, season) {
  g = ctx;
  if (menu) bough(t);
  const amount = menu ? 39 : season === 0 ? 32 : 10;
  for (let i = 0; i < amount; i++) {
    const z = 0.5 + 0.5 * cos(i * 7.3),
      phase = i + t * (0.74 + z * 0.34);
    const y =
      ((i * 0.382 + t * (0.024 + 0.032 * z)) % 1) * (innerHeight + 60) - 30;
    const x =
      ((i * 0.619 + t * (0.016 + z * 0.01)) % 1) * (innerWidth + 180) -
      90 +
      48 * sin(phase) +
      17 * cos(phase * 2.1);
    if (menu && x < innerWidth * 0.45) continue;
    const r = (2.4 + z * z * 5.6) * (menu ? 1.36 : 1);
    g.save();
    g.globalAlpha =
      (menu ? 0.94 : 0.76) * Math.min(1, Math.max(0, (innerHeight - y) / 85));
    cherryPetal(
      x,
      y,
      r,
      0.28 + sin(phase) * 0.9 + phase * 0.22,
      cos(phase * 1.72),
      i % 2 ? "#ffe1d9" : "#ffc4d5",
    );
    g.restore();
  }
}
