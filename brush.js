import { zones } from "./patterns.js";
// Closed, tapered brush strokes in screen space. Position and phase come from simulation ticks.
import { screen } from "./art";
import { ultimates, meleeHalfAngle, charms } from "./sim";
const pi = Math.PI,
  tau = pi * 2,
  { sin, cos } = Math;
const paper = "#fffde2";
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
  grad.addColorStop(0, c + "b0");
  grad.addColorStop(0.42, c + "66");
  grad.addColorStop(1, c + "00");
  oval(x, y, r, r, grad);
}
function stroke(points, w, c, taper = 1) {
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
function torrent(e, u, age) {
  const [x, y] = screen(e.x, e.y, 0.94),
    a = e.angle,
    c = e.color,
    r = u * e.size;
  const dx = sin(a),
    dy = cos(a) * 0.79;
  const f = age / e.total,
    reach = Math.min(1, 0.75 + f * 4);
  const length = Math.hypot(dx, dy) * r;
  const t = age * 0.63;
  const directed = e.type === "bolt" || e.type === "beam";
  local(x, y, directed ? Math.atan2(dy, dx) : 0, () => {
    if (!directed) {
      g.scale(1, 0.79);
      g.rotate(pi / 2 - a);
    }
    g.globalAlpha *= Math.min(1, (1 - f) * 2.6);
    if (e.type === "bolt" || e.type === "beam") {
      const lightning = e.type === "bolt";
      const arc = curve(32, (k) => [
        length * k,
        lightning
          ? u *
            0.38 *
            sin(k * 119 + Math.floor(age / 3) * 13) *
            cos(67 * k) *
            sin(pi * k)
          : u * 0.11 * sin(k * 15 - t),
      ]);
      for (const [w, color] of [
        [0.44, c + "45"],
        [0.19, c],
        [0.073, paper],
      ])
        stroke(arc, u * w, color, 0.4);
      for (let j = 0; j < 6; j++) {
        const idx = j * 5 + 2,
          [x0, y0] = arc[idx];
        const sub = curve(14, (k) => [
          x0 + k * length * 0.18,
          y0 +
            (j % 2 ? 1 : -1) *
              u *
              (lightning
                ? k * (1.6 + 0.4 * sin(k * 23 + j + t))
                : sin(k * pi) * 0.42),
        ]);
        stroke(sub, u * 0.055, j % 2 ? paper : c);
      }
      glow(length, 0, u, c);
    } else {
      const flame = c.toLowerCase() === "#ff784d",
        steam = e.type === "steam";
      for (let j = 0; j < 15; j++) {
        const a = (j - 7) * 0.081;
        const len = r * reach * (0.89 + 0.105 * sin(j * 6.9 + t * 0.4));
        const path = curve(21, (k) => [
          len * k * cos(a),
          len * k * (sin(a) + 0.053 * sin(k * 8 - t + j)),
        ]);
        stroke(path, u * 0.58, c + "58");
        stroke(path, u * (0.13 + 0.12 * sin(j + t)), j % 3 ? c : paper);
        const [px, py] = path.at(-1);
        if (flame) fire(px, py, u * (0.22 + 0.14 * sin(j + t)), a, t + j);
        else if (steam) puff(px, py, u * 0.51, "#fff0da9a", t);
        else if (e.type === "gust")
          swirl(px, py, u * 0.45, 0.57, t + j, u * 0.063, paper);
        else shard(px, py, u * 0.37, a, c);
      }
    }
    glow(0, 0, u * 1.9, c);
    oval(0, 0, u * 0.24, u * 0.24, paper);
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
// Drive the brushwork from the very same lobes and impact ticks as damage.
function fieldArt(e, age, u) {
  const phase = age % 24,
    fall = Math.max(0, 1 - phase / 18),
    impact = Math.max(0, 1 - Math.abs(phase - 18) / 6);
  const nodes = zones(e, age),
    t = age * 0.12,
    c = e.color;
  nodes.forEach((node, i) => {
    const [x, y] = screen(node.x, node.y),
      r = node.size * u,
      a = t + i * 2.4;
    if (
      x < -2 * r ||
      x > innerWidth + 2 * r ||
      y < -r ||
      y > innerHeight + 8 * u
    )
      return;
    if (phase >= 18)
      swirl(
        x,
        y,
        r * Math.sqrt((phase - 18) / 6),
        0.79,
        a,
        u * 0.075,
        paper,
        6.1,
      );
    switch (e.type) {
      case "meteor":
      case "caldera":
        if (fall)
          fire(x + u * fall * 2.8, y - u * fall * 6, r * 0.32, 2, t * 3 + i);
        else burst(x, y, r, (phase - 18) / 6, "#ffa344");
        break;
      case "storm":
      case "fork": {
        const arc = curve(15, (k) => [
          x +
            u *
              (k * 0.7 +
                0.26 * sin(k * 52 + i + Math.floor(age / 3)) * sin(k * pi)),
          y - u * k * (3 + impact * 2),
        ]);
        stroke(arc, u * (0.06 + 0.19 * impact), c, 0.24);
        stroke(arc, u * 0.055, paper, 0.13);
        break;
      }
      case "crag":
      case "blizzard":
      case "prism": {
        const ice = e.type !== "crag";
        for (let j = -1; j <= 1; j++) {
          const h =
            r * (0.38 + 0.47 * impact + 0.15 * cos(a) - 0.09 * Math.abs(j));
          shard(
            x + j * r * 0.44,
            y - h * 0.54,
            h,
            pi / 2 + j * 0.38,
            ice ? "#45cffa" : "#915538",
          );
        }
        if (ice) swirl(x, y - r * 0.5, r, 0.46, a, u * 0.058, "#ceffff");
        break;
      }
      case "cyclone":
        for (let j = 0; j < 8; j++)
          swirl(
            x + r * 0.22 * sin(a + j * 0.4),
            y - j * u * 0.37,
            r * (0.24 + j * 0.1),
            0.42,
            a * 3 + j,
            u * 0.07,
            j % 2 ? paper : c,
          );
        break;
      case "rain":
        for (let j = 0; j < 3; j++) {
          const f = (age / 12 + j / 3 + i * 0.21) % 1;
          shard(
            x + r * (j - 1) * 0.46 + f * u * 0.6,
            y - u * 3 * f,
            u * 0.36,
            -1.36,
            "#44bcff",
          );
          swirl(x, y, r * f, 0.62, a, u * 0.06, paper);
        }
        break;
      case "sun":
      case "halo": {
        const grad = g.createLinearGradient(x, y - u * 5, x, y);
        grad.addColorStop(0, "#ffec7a00");
        grad.addColorStop(1, "#ffffa6d9");
        stroke(
          [
            [x + u, y - u * 5],
            [x, y],
          ],
          r * (0.2 + impact * 0.25),
          grad,
          0.1,
        );
        for (let j = 0; j < 4; j++)
          shard(x, y - r * 0.52, r * 0.55, a + (j * pi) / 2, "#ffcc52");
        break;
      }
      case "scythe":
        swirl(x, y, r, 0.7, a, u * 0.25, "#5b1779");
        swirl(x, y, r * 0.9, 0.7, a, u * 0.08, "#f7aaff");
        break;
      default:
        for (let j = 0; j < 5; j++) {
          const b = a * 0.4 + (j * tau) / 5;
          oval(
            x + cos(b) * r * 0.39,
            y + sin(b) * r * 0.33 - r * 0.38,
            r * 0.36,
            r * 0.14,
            j % 2 ? "#ffdfdb" : "#aaffbb",
            b,
          );
        }
        glow(x, y - r * 0.4, r * 0.6, "#fff279");
    }
  });
}
export function projectile(ctx, p, u, time) {
  g = ctx;
  const [x, y] = screen(p.x, p.y, 0.72),
    angle = Math.atan2(p.dy * 0.79, p.dx);
  local(x, y, angle, () => {
    const t = time * 15;
    for (const side of [-1, 1]) {
      const trail = curve(18, (k) => [
        -k * u * 3.2,
        side * u * (0.12 + 0.22 * sin(t - k * 7)) * k,
      ]);
      stroke(trail, u * 0.075, p.color);
      stroke(trail, u * 0.028, paper);
    }
    if (p.type === "fireball") fire(0, 0, u * 0.5, 0, t);
    else if (p.type === "root") {
      for (let i = 0; i < 4; i++)
        petal(
          -u * 0.21,
          u * 0.22 * sin(t + i),
          u * 0.48,
          pi + 0.6 * sin(t + i),
          i % 2 ? "#b3eb54" : "#538548",
        );
      starBloom(0, 0, u * 0.32);
    } else {
      glow(0, 0, u * 0.76, p.color);
      shard(0, 0, u * 0.53, pi, p.color);
      swirl(0, 0, u * 0.39, 0.69, t * 0.34, u * 0.038, paper);
    }
  });
}
export function paintMagic(ctx, s, e, u, sub) {
  g = ctx;
  const age = e.total - e.life + sub,
    f = age / e.total,
    c = e.color,
    t = age * 0.13,
    r = u * e.size;
  const [x, y] = screen(e.x, e.y);
  g.save();
  g.globalAlpha = Math.min(1, (1 - f) * 6);
  if (["bolt", "beam", "cone", "steam", "gust"].includes(e.type))
    torrent(e, u, age);
  if (e.ids && e.type !== "sphere" && e.type !== "void") fieldArt(e, age, u);
  if (e.type === "spark") burst(x, y - u * 0.4, r, f, c);
  if (["nova", "heal", "veil", "dash", "blessing"].includes(e.type)) {
    for (let j = 0; j < 5; j++) {
      const d = r * (0.36 + 0.64 * Math.sin(f * pi * 0.58)) * (1 - j * 0.085);
      swirl(
        x,
        y - u * f * j * 0.17,
        d,
        0.79,
        t + j * 1.3,
        u * 0.09,
        j % 2 ? paper : c,
      );
    }
    for (let j = 0; j < 18; j++) {
      const a = j * 2.4 + t * 0.33;
      shard(
        x + r * 0.76 * cos(a),
        y + r * 0.6 * sin(a) - u * f * 2,
        u * 0.16,
        a,
        c,
      );
    }
  }
  if (e.type === "shadow" || e.type === "sphere") {
    const a = e.angle ?? Math.atan2(e.dx, e.dy);
    for (let j = 1; j <= 4; j++) {
      const trail = curve(24, (k) => [
        x - u * 4 * sin(a) * k + u * 0.56 * cos(t + j * 1.6 - k * 9),
        y - u - u * 3.16 * cos(a) * k + u * 0.43 * sin(t + j * 1.6 - k * 9),
      ]);
      stroke(trail, 0.13 * u, j % 2 ? c : paper);
    }
    vortex(x, y - u, r * 0.65, t * 2, c, e.type === "shadow");
  }
  if (e.type === "void") vortex(x, y, r * 0.76, t, c, true);
  if (e.type === "mark") homing(s, e, age, u);
  if (e.type === "crush") {
    const swing = Math.min(1, age / 13);
    for (let j = 0; j < 4; j++) {
      const path = curve(38, (k) => {
        const a = e.angle + meleeHalfAngle * (2 * k * swing - 1),
          d = r * (1 - j * 0.09);
        return [x + sin(a) * d, y + cos(a) * d * 0.79 - u * 0.4 * sin(pi * k)];
      });
      stroke(path, u * (0.16 - j * 0.023), j % 2 ? paper : "#ff9e28");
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
    if (item.kind === 7) {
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
      oval(x, h, u * 0.47, u * 0.47, "#213944");
      g.save();
      g.fillStyle = color;
      g.textAlign = "center";
      g.font = "bold " + u * 0.73 + "px system-ui";
      g.fillText(["➤", "⬟", "✚"][item.kind - 4], x, h + u * 0.24);
      g.restore();
    } else if (item.kind === 3) {
      local(x, h, 0, () => {
        g.fillStyle = color;
        g.beginPath();
        g.moveTo(0, u * 0.45);
        g.bezierCurveTo(-u, -u * 0.2, -u * 0.29, -u * 0.64, 0, -u * 0.23);
        g.bezierCurveTo(u * 0.29, -u * 0.64, u, -u * 0.2, 0, u * 0.45);
        g.fill();
      });
    } else shard(x, h, u * 0.75, pi * 0.5, color);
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
  oval(...head, r * 0.09, r * 0.09, paper);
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
  for (const id of [0, 1, 4]) {
    const owner = s.cats.find((c) => c.hp && c.form && c.skin === id);
    if (!owner) continue;
    const elapsed = ultimates[id][4] - owner.form + sub,
      t = (s.t + sub) / 60;
    g.save();
    g.globalAlpha = Math.min(1, elapsed / 24, owner.form / 28);
    if (id === 0) {
      g.fillStyle = "#16386e42";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 145; i++) {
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
      for (let i = 0; i < 42; i++)
        petal(
          w * ((i * 0.38) % 1) + 20 * sin(i + t * 2),
          h * (1 - ((t * 0.22 + i * 0.715) % 1)),
          u * 0.105,
          t + i,
          "#ffce57",
        );
    } else {
      for (let i = 0; i < 12; i++) {
        const x = ((i * 0.417 + t * 0.48) % 1) * (w + 390) - 180,
          y = h * (0.053 + i * 0.081) + 19 * sin(t + i);
        const path = curve(25, (k) => [
          x + k * 246 - 123,
          y + 18 * sin(i + k * 5 + t) + 12 * cos(k * 7),
        ]);
        stroke(path, 2, "#e2fffcad");
        const [px, py] = path[17];
        petal(px, py, u * 0.24, i + t * 4, i % 3 ? "#8ae195" : "#ffe882");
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
      [1.6, "#7dff984f"],
      [1.12, "#ffc35cba"],
      [0.78, "#fff476"],
      [0.39, "#fffef0"],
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
    for (let i = 0; i < 42; i++) {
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
  if (c.shatter) burst(x, y, u * 3, 1 - c.shatter / 28, "#ffb547");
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
  const age = c.armor ? 60 : ultimates[c.skin][4] - c.form + sub,
    t = age * 0.072;
  const f = Math.min(1, age / 22, c.armor ? 1 : c.form / 22),
    rise = f * f * (3 - 2 * f);
  g.save();
  g.globalAlpha = rise;
  const color = ultimates[c.skin][3];
  if (age < 34) burst(x, y, u * 3.2, age / 34, color);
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
    for (let i = 0; i < 7; i++)
      swirl(
        x,
        y + u * (0.81 - i * 0.4),
        u * (1 + i * 0.18),
        0.37,
        t * 2.2 + i,
        u * 0.066,
        i % 2 ? "#97ffc5" : paper,
        3.68,
      );
  } else if (c.skin === 5) {
    for (let i = 0; i < Math.ceil(c.armor / 15); i++)
      shard(
        x + u * 1.52 * cos(i * 1.047),
        y + u * 0.99 * sin(i * 1.047),
        u * 0.22,
        pi / 2,
        "#ffac42",
      );
  } else blossomRay(c, x, y, u, age);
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
    if (e.root) starBloom(px, py, u * 0.54);
    else wings(px, py, u * 0.73, age * 0.48, true);
  } else burst(tx, ty, u * 1.94, (age - 14) / 12, e.color);
}

export function accents(ctx, s, u, sub) {
  g = ctx;
  for (const e of s.effects) {
    const age = e.total - e.life + sub,
      t = age * 0.18,
      [x, y] = screen(e.x, e.y),
      r = e.size * u;
    g.save();
    g.globalAlpha = Math.min(1, age / 5, e.life / 12);
    if (e.type === "meteor" && age < 38) {
      g.globalAlpha *= 1 - age / 38;
      wings(x, y - r * 0.65, r * 0.87, t, true);
    }
    if (e.type === "blessing" || e.type === "sun") {
      wings(x, y - u * 1.5, r * 0.88, t * 0.6, false);
    }
    if (e.type === "bubble" || e.type === "veil") {
      koi(x, y - u, r, t * 0.68);
      koi(x, y - u, r, t * 0.68 + pi);
    }
    if (e.type === "shadow" || e.type === "void") {
      const h = y - (e.type === "shadow" ? u : 0);
      const iris = r * (e.type === "shadow" ? 0.4 : 0.52);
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
      oval(x, h, iris * 0.65, iris * 0.32, "#ffc1ef");
      oval(x, h, iris * 0.16, iris * 0.31, "#2c1543");
    }
    g.restore();
  }
  for (const c of s.cats) {
    if (!c.hp) continue;
    const [x, y] = screen(c.x, c.y, 1);
    incarnation(c, u, sub);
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
    if (c.wet) swirl(x, y + u * 0.48, u * 0.74, 0.4, s.t * 0.11, 2, "#50dafa");
    if (c.hit) burst(x, y, u * 1.9, 1 - c.hit / 9, c.tint || "#ffce73");
    if (c.casting) {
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
