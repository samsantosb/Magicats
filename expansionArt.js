import {
  yinRange,
  grabHeight,
  staffPass,
  staffCuts,
  potionColors,
  spraying,
  echoPoint,
  sandHeight,
} from "./sim.js";
const { sin, cos, PI } = Math,
  tau = PI * 2;
const honey = "#ffdc87",
  milk = "#fff9d5",
  ochre = "#bb6138",
  ice = "#85efff";
export function drawNew(g, s, u, t, sub, screen, timeSource) {
  let echoMask = 0;
  const sy = (screen(0, 1)[1] - screen(0, 0)[1]) / u,
    now = s.t + sub;
  function local(x, y, draw) {
    g.save();
    g.translate(x, y);
    g.scale(u, u);
    g.lineCap = "round";
    g.lineJoin = "round";
    draw();
    g.restore();
  }
  function oval(x, y, r, h, col, w = 0, angle = 0, start = 0, end = tau) {
    g.beginPath();
    g.ellipse(x, y, r, h, angle, start, end);
    if (w) {
      g.lineWidth = w;
      g.strokeStyle = col;
      g.stroke();
    } else {
      g.fillStyle = col;
      g.fill();
    }
  }
  function line(pts, col, w) {
    g.beginPath();
    for (const [x, y] of pts) g.lineTo(x, y);
    g.strokeStyle = col;
    g.lineWidth = w;
    g.stroke();
  }
  // Painted curls have a shaded belly and a sunlit lip. Keep the core clear.
  function duneCurl(x, y, size, angle, alpha) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.scale(size, size);
    g.globalAlpha *= alpha;
    g.beginPath();
    g.moveTo(-1.8, 0.21);
    g.bezierCurveTo(-0.6, 0.33, -0.61, -0.8, 0.29, -0.69);
    g.bezierCurveTo(1.18, -0.61, 1.28, 0.31, 0.44, 0.48);
    g.quadraticCurveTo(-0.27, 0.61, -1.8, 0.21);
    g.fillStyle = "#b16037";
    g.fill();
    g.beginPath();
    g.moveTo(-1.8, 0.21);
    g.bezierCurveTo(-0.59, 0.04, -0.61, -0.89, 0.36, -0.72);
    g.bezierCurveTo(1.19, -0.58, 0.95, 0.46, 0.26, 0.28);
    g.bezierCurveTo(-0.16, 0.18, 0.02, -0.33, 0.44, -0.19);
    g.quadraticCurveTo(0.17, -0.52, -0.23, -0.1);
    g.quadraticCurveTo(-0.61, 0.36, -1.8, 0.21);
    g.fillStyle = "#edab56";
    g.fill();
    g.strokeStyle = honey;
    g.lineWidth = 0.055;
    g.stroke();
    g.restore();
  }
  function simoom(radius, phase, force) {
    for (let j = 0; j < 3; j++) {
      const a = phase + (j * tau) / 3;
      for (let i = 0; i < 23; i++) {
        const q = i / 22,
          theta = a - q * 2.65,
          d = radius * (0.57 + 0.44 * q);
        const dx = cos(theta) * d,
          dy = sy * sin(theta) * d - (1 - q) * 2.53 * force;
        const rot = Math.atan2(sy * cos(theta), -sin(theta));
        const size = (0.1 + 0.47 * (1 - q)) * force;
        oval(dx, dy, size * 1.55, size * 0.65, "#c679323d", 0, rot);
        oval(dx, dy - 0.23 * size, size * 1.14, 0.043, honey, 0, rot);
        oval(
          dx + 0.29 * sin(i * 32),
          dy - 0.28 * cos(i * 16),
          0.071,
          0.046,
          i % 2 ? milk : ochre,
        );
        if (i % 9 === 0) duneCurl(dx, dy, size * 1.36, rot, 0.72);
      }
    }
  }
  // The fish lead with the head. Each joint follows the bend of the pond
  // with a delayed lateral stroke, all sampled from the rollback clock.
  function koi(f, light) {
    const beat = f * 0.155 + (light ? 1.1 : 0),
      sway = sin(beat),
      tail = sin(beat - 1.4);
    const rim = light ? "#99644e" : "#102739",
      spot = light ? "#e85834" : "#ffe8ab";
    const fin = light ? "#ffe7bddf" : "#456092e8",
      vein = light ? "#df9467" : "#8dcad6";
    const back = g.createLinearGradient(-0.49, 0, 0.49, 0);
    back.addColorStop(0, light ? "#edb989" : "#315879");
    back.addColorStop(0.38, light ? "#fffef0" : "#253953");
    back.addColorStop(0.78, light ? "#fff4cd" : "#141e39");
    back.addColorStop(1, light ? "#e3a271" : "#436482");
    function paint(color, stroke = rim, width = 0.026) {
      g.fillStyle = color;
      g.fill();
      if (stroke) {
        g.strokeStyle = stroke;
        g.lineWidth = width;
        g.stroke();
      }
    }
    g.save();
    g.translate(3.04 + 0.08 * sin(f * 0.091), 0);
    g.rotate(0.08 * sway);
    oval(-0.09, 0.12, 0.57, 1.36, "#0b384532", 0, -0.07);
    // Forked silk tail, with fine rays that follow the tip.
    const joint = -0.19 + 0.16 * sin(beat - 0.72);
    g.save();
    g.translate(joint, -0.91);
    g.rotate(-0.36 + 0.36 * tail);
    for (const side of [-1, 1]) {
      g.save();
      g.scale(side, 1);
      g.beginPath();
      g.moveTo(-0.095, 0.18);
      g.bezierCurveTo(-0.24, -0.35, 0.17, -0.48, 0.62, -1.14);
      g.bezierCurveTo(0.71, -0.61, 0.46, -0.38, 0.38, -0.19);
      g.quadraticCurveTo(0.24, 0.08, 0.07, 0.18);
      paint(fin);
      for (let k = 0; k < 3; k++) {
        g.beginPath();
        g.moveTo(0.01, 0.04);
        g.quadraticCurveTo(
          0.01 + 0.14 * k,
          -0.39,
          0.52 - 0.074 * k,
          -0.88 + 0.16 * k,
        );
        g.strokeStyle = k === 0 ? milk : vein;
        g.lineWidth = 0.023;
        g.stroke();
      }
      g.restore();
    }
    g.restore();
    for (const side of [-1, 1]) {
      g.save();
      g.scale(side, 1);
      g.translate(0.29, 0.42);
      g.rotate(0.2 * sin(beat + 0.53 * side));
      g.beginPath();
      g.moveTo(0, 0.12);
      g.bezierCurveTo(0.38, 0.2, 0.49, -0.22, 0.57, -0.54);
      g.quadraticCurveTo(0.1, -0.51, -0.1, -0.18);
      paint(fin);
      for (let i = 0; i < 3; i++)
        line(
          [
            [0, 0.04],
            [0.18 + 0.088 * i, -0.12],
            [0.24 + i * 0.12, -0.36 - 0.04 * i],
          ],
          i === 2 ? milk : vein,
          0.018,
        );
      g.restore();
    }
    g.beginPath();
    g.moveTo(0, 1.35);
    g.bezierCurveTo(-0.39, 1.32, -0.51, 0.67, -0.43, 0.12);
    g.bezierCurveTo(-0.4, -0.36, joint - 0.11, -0.61, joint - 0.105, -1);
    g.quadraticCurveTo(joint, -1.08, joint + 0.105, -1);
    g.bezierCurveTo(joint + 0.13, -0.55, 0.47, -0.46, 0.45, 0.34);
    g.bezierCurveTo(0.45, 0.87, 0.35, 1.34, 0, 1.35);
    paint(back);
    g.save();
    g.clip();
    oval(-0.33, 0.27, 0.23, 0.31, spot, 0, 0.39);
    oval(0.24, -0.24, 0.27, 0.29, spot, 0, -0.49);
    oval(joint * 0.68, -0.76, 0.16, 0.12, spot, 0, 0.27);
    oval(0.16, 0.48, 0.12, 0.11, light ? "#ff9853" : "#6698b2");
    for (let n = 0; n < 4; n++)
      for (let k = -1; k <= 1; k++) {
        const x = k * 0.18 + joint * n * n * 0.045;
        oval(
          x,
          0.38 - n * 0.21 - 0.08 * (k % 2),
          0.105,
          0.098,
          light ? "#cf974e92" : "#b5e7ed83",
          0.019,
          0,
          0.32,
          PI - 0.32,
        );
      }
    g.restore();
    // Opposite-colour moon on each brow, like the dots in a taijitu.
    oval(0, 0.89, 0.225, 0.23, light ? "#22304a" : "#fff5cc");
    oval(-0.07, 0.96, 0.064, 0.041, "#ffffffa8");
    for (const side of [-1, 1]) {
      oval(side * 0.314, 0.87, 0.077, 0.1, honey);
      oval(side * 0.315, 0.88, 0.051, 0.072, "#15152b");
      oval(side * 0.305, 0.915, 0.021, 0.025, "white");
      g.beginPath();
      g.moveTo(0.14 * side, 1.29);
      g.quadraticCurveTo(0.4 * side, 1.36, (0.52 + 0.06 * sway) * side, 1.09);
      g.strokeStyle = honey;
      g.lineWidth = 0.029;
      g.stroke();
    }
    line(
      [
        [0.02, 0.53],
        [0.03, 0.02],
        [joint * 0.5, -0.52],
      ],
      light ? "#fff" : "#86cccd",
      0.043,
    );
    g.restore();
  }
  function pond(f) {
    g.scale(1, sy);
    g.globalAlpha *= Math.min(1, (360 - f) / 18);
    const pulse = (f % 60) / 60;
    const wash = g.createRadialGradient(0, 0, 1.25, 0, 0, yinRange);
    wash.addColorStop(0, "#348d9408");
    wash.addColorStop(0.81, "#258b9947");
    wash.addColorStop(1, "#99ffe12d");
    oval(0, 0, yinRange, yinRange, wash);
    oval(0, 0, yinRange, yinRange, "#aaffdfda", 0.046);
    oval(
      0,
      0,
      yinRange * pulse,
      yinRange * pulse,
      "#fff9d97a",
      0.056 * (1 - pulse),
    );
    for (let i = 0; i < 13; i++) {
      const age = ((f + i * 33) % 84) / 84;
      const a = i * 2.4 + f * 0.007,
        r = 2.24 + 0.98 * sin(i * 13) + 0.52 * age;
      g.save();
      g.globalAlpha *= sin(age * PI);
      g.translate(r * cos(a), r * sin(a));
      if (i % 3 === 0) {
        oval(0, 0, 0.07 + 0.28 * age, 0.07 + 0.28 * age, "#fffbd8a3", 0.027);
        oval(0.04, -0.05, 0.044, 0.044, milk);
      } else {
        g.rotate(a + f * 0.04);
        oval(0, 0, 0.148, 0.068, "#ffb6ad");
        oval(0.034, 0.018, 0.104, 0.039, "#ffe4d2");
      }
      g.restore();
    }
    g.rotate(f * 0.033 + 0.083 * sin(f * 0.059));
    for (const light of [false, true]) {
      g.rotate(PI);
      const h = light ? "#fff0ba" : "#9afcf4";
      for (const side of [-1, 1]) {
        const r = 3.02 + side * 0.68;
        oval(0, 0, r, r, h + "b3", 0.04, 0, -1.78 + side * 0.2, 0.22);
        oval(0, 0, r + 0.1, r + 0.1, milk + "91", 0.026, 0, -1.05, -0.17);
      }
      for (let j = 0; j < 9; j++) {
        const k = (f * 0.021 + j / 9) % 1,
          a = -0.53 - 1.67 * k;
        const r = 3 + 0.56 * sin(13 * j + 3 * k),
          w = 0.074 * (1 - k) + 0.013;
        oval(r * cos(a), r * sin(a), w, w, h);
      }
      koi(f, light);
    }
  }
  function dial(r, ink, clock = false) {
    g.save();
    g.scale(1, sy);
    oval(0, 0, r, r, ink + "30");
    oval(0, 0, r, r, ink, 0.065);
    oval(0, 0, r * 0.92, r * 0.92, milk, 0.027, 0, t * 2, t * 2 + 4.7);
    g.rotate(clock ? 0 : -t * 0.4);
    for (let j = 0; j < 12; j++) {
      g.rotate(PI / 6);
      line(
        [
          [0, -r * 0.97],
          [0, -r * (j % 3 ? 0.89 : 0.76)],
        ],
        milk,
        0.06,
      );
    }
    if (clock) {
      g.rotate(t * 4);
      line(
        [
          [0, -r * 0.69],
          [0, 0],
          [r * 0.4, 0],
        ],
        milk,
        0.08,
      );
    }
    g.restore();
  }
  function dust(r, f, col) {
    for (let j = 0; j < 26; j++) {
      const a = j * 2.4,
        k = ((j * 13) % 19) / 19,
        d = r * (0.36 + k * 0.64) * Math.sqrt(f);
      oval(
        cos(a) * d,
        sin(a) * sy * d - r * 0.45 * sin(f * PI) * (1 - k),
        (0.08 + 0.19 * k) * (1 - f),
        (0.16 + 0.27 * k) * (1 - f),
        j % 3 ? col : milk,
        0,
        a + f * 4,
      );
    }
  }
  function bottle(col) {
    oval(0, 0, 0.38, 0.39, "#203040");
    oval(0, -0.02, 0.32, 0.33, col);
    line(
      [
        [0, -0.25],
        [0, -0.5],
      ],
      "#263643",
      0.31,
    );
    line(
      [
        [0, -0.25],
        [0, -0.51],
      ],
      col,
      0.18,
    );
    line(
      [
        [-0.13, -0.51],
        [0.13, -0.51],
      ],
      milk,
      0.1,
    );
    oval(-0.12, -0.084, 0.064, 0.1, "white", 0, 0.5);
    oval(0.09, 0.14, 0.12, 0.05, milk, 0, -0.63);
  }
  function stream(r, a, ink, progress) {
    for (let j = 0; j < 7; j++) {
      const b = a + j * 0.7;
      oval(
        0,
        -j * 0.17,
        r * (1 - j * 0.045),
        r * 0.32,
        ink + "bb",
        0.105,
        0,
        b,
        b + 3.4 * progress,
      );
    }
  }
  for (const e of s.effects) {
    const { type: k, size: r } = e,
      age = e.total - e.life + sub,
      f = Math.min(1, age / e.total),
      at = screen(e.x, e.y, 0);
    if (e.line && e.ids?.[0] === 13) {
      const echo = k === "echoRay",
        bit = 1 << e.owner;
      // Echoes are emitted in pairs, left then right, for each caster.
      const side = echo ? (echoMask & bit ? 1 : -1) : 0;
      if (echo) echoMask ^= bit;
      const [x, y] = screen(e.x, e.y, 1),
        [xx, yy] = screen(e.x + r * sin(e.angle), e.y + r * cos(e.angle), 1),
        [sx, sy] = timeSource(e.owner, side) ?? [x, y],
        angle = Math.atan2(yy - y, xx - x),
        dx = (sx - x) / u,
        dy = (sy - y) / u,
        ox = dx * cos(angle) + dy * sin(angle),
        oy = dy * cos(angle) - dx * sin(angle),
        d = Math.hypot(xx - x, yy - y) / u;
      if (d < 0.15) continue;
      local(x, y, () => {
        g.rotate(angle);
        const weight = echo ? 0.58 : 1,
          phase = now * 0.095 + side * 1.8,
          join = Math.min(d, Math.max(2.6, ox + 1.45)),
          steady = s.cats[e.owner]?.rayHeld && s.cats[e.owner]?.hp;
        g.globalAlpha =
          (echo ? 0.69 : 1) * (steady ? 1 : Math.min(1, e.life / 4));
        // The first few metres curve from the animated hourglass to the combat line.
        g.beginPath();
        g.moveTo(ox, oy);
        g.bezierCurveTo(ox + (join - ox) * 0.42, oy, join - 0.65, 0, join, 0);
        g.lineTo(d, 0);
        for (const [width, color] of [
          [1.05, "#465cdd38"],
          [0.66, "#1351bd88"],
          [0.43, "#1d91ef"],
          [0.29, "#59efff"],
          [0.136, "#f1ffff"],
        ]) {
          g.lineWidth = width * weight * (1 + 0.042 * sin(phase * 2));
          g.strokeStyle = color;
          g.stroke();
        }
        const end = Math.min(d, Math.hypot(innerWidth, innerHeight) / u + 6);
        for (const sign of [-1, 1]) {
          g.beginPath();
          g.moveTo(ox, oy);
          g.bezierCurveTo(
            ox + 0.55,
            oy + sign * 0.52 * weight,
            join - 0.9,
            sign * 0.23 * weight,
            join,
            0,
          );
          for (let a = join + 0.18; a < end; a += 0.18)
            g.lineTo(
              a,
              sign *
                weight *
                0.31 *
                sin((a - join) * 1.55 - phase) *
                Math.min(1, a - join),
            );
          g.strokeStyle = sign > 0 ? "#e0ffffaa" : "#85dfffcc";
          g.lineWidth = 0.041;
          g.stroke();
        }
        for (let j = 0; j < 3; j++) {
          for (
            let a = join + ((now * 0.16 + j * 2.4) % 7.2);
            a < end;
            a += 7.2
          ) {
            const h = weight * (j === 1 ? -0.32 : 0.33) * sin(a * 0.8 + phase);
            oval(a, h, 0.28, 0.044, j === 1 ? honey : milk);
            if (j === 1) oval(a, h, 0.035, 0.14, milk);
          }
        }
        g.translate(ox, oy);
        g.scale(weight, weight);
        const glow = g.createRadialGradient(0, 0, 0, 0, 0, 1.12);
        glow.addColorStop(0, "#faffff");
        glow.addColorStop(0.26, "#72faffce");
        glow.addColorStop(1, "#18a8ff00");
        oval(0, 0, 1.12, 1.12, glow);
        g.save();
        g.scale(0.57, 1);
        g.rotate(phase * 0.37);
        oval(0, 0, 0.68, 0.68, "#244c9ba1", 0.086);
        oval(0, 0, 0.68, 0.68, honey, 0.039);
        oval(0, 0, 0.51, 0.51, ice, 0.046, 0, 0, PI * 1.44);
        for (let i = 0; i < 12; i++) {
          g.rotate(PI / 6);
          line(
            [
              [0, 0.7],
              [0, i % 3 ? 0.76 : 0.89],
            ],
            i % 3 ? milk : honey,
            i % 3 ? 0.035 : 0.073,
          );
        }
        g.restore();
        oval(0, 0, 0.178, 0.178, "white");
        oval(0, 0, 0.67, 0.051, milk);
        oval(0, 0, 0.04, 0.46, milk);
      });
      continue;
    }
    if (k === "tsunami" && e.ids?.[0] === 14)
      local(...at, () => {
        g.scale(1, sy);
        g.rotate(-e.angle);
        if (e.gathered) {
          for (let j = 0; j < 36; j++) {
            const a = t * 6 + j * 2.4;
            oval(
              r * cos(a),
              sin(a) * 0.76,
              0.16,
              0.06,
              j % 3 ? milk : honey,
              0,
              a,
            );
          }
        }
        for (let j = -9; j <= 9; j++) {
          const v = j / 9;
          const z = sin(t * 10 + j * 0.76);
          oval(v * r, 0.2 * z, 0.61, 0.66 - 0.32 * v * v, ochre);
          oval(v * r, 0.2 * z - 0.15, 0.57, 0.57 - 0.26 * v * v, honey);
          oval(
            v * r,
            0.16 * z,
            0.32,
            0.26,
            milk,
            0.08,
            0,
            t * 6 + j,
            t * 6 + j + 4,
          );
          oval(v * r + 0.22, -0.98 + 0.4 * z, 0.11, 0.14, honey);
        }
      });
    if (
      ["splash", "elixir", "sandBurst"].includes(k) ||
      (k === "bomb" && age >= 30)
    )
      local(...at, () => {
        const q = k === "bomb" ? (age - 30) / 19 : f,
          col =
            k === "sandBurst"
              ? honey
              : k === "elixir"
                ? "#87ff91"
                : k === "bomb"
                  ? "#ff9951"
                  : e.color;
        g.globalAlpha = 1 - q;
        oval(0, 0, r * Math.sqrt(q), r * sy * Math.sqrt(q), col + "8a");
        oval(
          0,
          0,
          r * Math.sqrt(q),
          r * sy * Math.sqrt(q),
          milk,
          0.25 * (1 - q) + 0.02,
        );
        dust(r * 1.36, q, col);
        if (k === "sandBurst") {
          for (let j = 0; j < 16; j++) {
            const a = (j * tau) / 16 + 0.21 * q,
              d = r * (0.18 + 0.89 * Math.sqrt(q));
            duneCurl(
              cos(a) * d,
              sy * sin(a) * d - 1.31 * sin(PI * q),
              (0.64 + 0.21 * sin(j * 31)) * Math.sin(PI * Math.sqrt(q)),
              a + 0.39,
              0.91,
            );
          }
        }
      });
    if (k === "bomb" && age < 30) {
      const q = age / 30;
      local(...at, () => dial(r, "#ff944d"));
      local(
        ...screen(
          e.fromX + (e.x - e.fromX) * q,
          e.fromY + (e.y - e.fromY) * q,
          1 - q + 5 * sin(PI * q),
        ),
        () => {
          g.rotate(q * 8);
          oval(0, 0, 0.6, 0.6, "#41354d");
          oval(0, 0, 0.5, 0.53, "#804664");
          oval(0, 0, 0.49, 0.46, honey, 0.1);
          line(
            [
              [0, -0.46],
              [0, -0.74],
              [0.18, -0.91],
            ],
            ochre,
            0.13,
          );
          oval(0.18, -0.91, 0.18, 0.18, milk);
          line(
            [
              [-0.15, 0.15],
              [0.15, -0.15],
            ],
            milk,
            0.1,
          );
          line(
            [
              [0.15, 0.15],
              [-0.15, -0.15],
            ],
            milk,
            0.1,
          );
        },
      );
    }
    if (k === "portal" || k === "cage")
      local(...at, () => {
        g.globalAlpha = k === "portal" ? 1 - f : 1;
        dial(r, ice, true);
        stream(r, now * 0.17, ice, f);
      });
    if (k === "sandstorm" || k === "coffin" || k === "sandMeteor") {
      local(...at, () => {
        g.globalAlpha = e.lockAt ? 0.42 : 1;
        dial(r, honey);
        stream(r, t * 5, honey, 1);
        if (k === "sandstorm" || (k === "sandMeteor" && !e.lockAt)) {
          simoom(r, now * 0.066, k === "sandstorm" ? 0.64 : 0.34);
        }
        if (k === "sandstorm")
          for (let j = 0; j < 50; j++) {
            const a = t * 3 + j * 2.4,
              d = r * (0.4 + (j % 13) / 21);
            oval(
              d * cos(a),
              sy * d * sin(a) - (j % 5) * 0.4,
              0.23,
              0.075,
              j % 2 ? honey : milk,
              0,
              cos(a) * -0.5,
            );
          }
      });
      if (k === "sandMeteor" && e.lockAt) {
        const b = s.cats[e.target],
          n = now - e.lockAt,
          q = Math.min(1, Math.max(0, (n - 76) / 22)),
          size = 0.22 + 2.54 * Math.min(1, n / 67);
        const center = screen(
          e.fromX + (b.x - e.fromX) * q,
          e.fromY + (b.y - e.fromY) * q,
          5.9 - 4.9 * q + 2.3 * sin(PI * q),
        );
        const ground = screen(b.x, b.y);
        local(...ground, () => {
          simoom(r * (0.97 - 0.55 * q), n * 0.105, Math.min(1, 0.5 + n / 28));
          // Sand streams drawn into the sun above Duna's paws.
          const dx = (center[0] - ground[0]) / u,
            dy = (center[1] - ground[1]) / u;
          for (let j = 0; j < 3; j++) {
            const strand = [];
            for (let i = 0; i <= 32; i++) {
              const p = i / 32,
                theta = (j * tau) / 3 + p * 2.2 + n * 0.065,
                d = (1 - p) ** 2 * r * 0.54;
              const px = dx * p + d * cos(theta),
                py =
                  dy * p + sy * d * sin(theta) - (1.4 + j * 0.47) * sin(PI * p);
              strand.push([px, py]);
              if (i % 4 === 0)
                oval(px, py - 0.25 * sin(i + n * 0.23), 0.09, 0.059, milk);
            }
            line(strand, "#c0773b40", 0.2);
            line(strand, "#ffe3a2c4", 0.057);
          }
        });
        local(...center, () => {
          for (let i = 0; i < 8; i++) {
            const a = (i * tau) / 8 + n * 0.042;
            duneCurl(
              cos(a) * size,
              sin(a) * size,
              0.28 * size,
              a + PI / 2,
              0.8,
            );
          }
        });
        local(...center, () => {
          g.scale(size, size);
          const fill = g.createRadialGradient(-0.4, -0.55, 0.01, 0, 0, 1);
          for (const [p, color] of [
            [0, milk],
            [0.42, honey],
            [0.79, "#dd8c38"],
            [1, "#9c4230"],
          ])
            fill.addColorStop(p, color);
          oval(0, 0, 1, 1, fill);
          oval(0, 0, 1, 1, honey, 0.046);
          for (let j = 0; j < 9; j++) {
            const a = t * 3 + j * 0.72;
            oval(
              0,
              (j - 4) * 0.13,
              1.08 - 0.018 * (j - 4) ** 2,
              0.24,
              j % 3 ? honey : milk,
              0.03,
              -0.38,
              a,
              a + 4,
            );
          }
          dust(1.6, 0.64, honey);
        });
      }
    }
  }
  for (const p of s.shots)
    if (p.type === "flask")
      local(
        ...screen(p.x, p.y, 1 + 0.63 * Math.abs(sin((now - p.born) * 0.17))),
        () => {
          g.rotate((now - p.born) * 0.31);
          bottle(p.color);
        },
      );
  for (const c of s.cats) {
    if (!c.hp || (c.dummy && !c.cage && !c.sandHold)) continue;
    if (c.skin === 15) {
      const jade = "#69ffcb",
        f = now - c.yinStart;
      if (f >= 0 && f < 360) local(...screen(c.x, c.y, 0), () => pond(f));
      if (c.mistUntil > now || c.rushing)
        local(...screen(c.x, c.y, 0.7), () => {
          const ready = now >= c.evadeReady;
          g.rotate(-c.angle);
          for (const sign of [-1, 1])
            for (let j = 0; j < 3; j++) {
              const d = (now * 0.055 + j / 3) % 1;
              g.globalAlpha = (ready || c.rushing ? 0.85 : 0.35) * (1 - d);
              const x = sign * (0.7 + d * 0.62),
                y = 0.18 - d * (c.rushing ? 4 : 2);
              line(
                [
                  [x, y],
                  [x + 0.12 * sign, y - 0.44],
                  [x - 0.14 * sign, y - 1.11],
                ],
                j === 1 ? milk : jade,
                0.073,
              );
            }
        });
      const flying = c.staffAir && c.grabbing != null,
        age = now - c.castTick;
      if (flying || (c.action === "staff" && age >= 0 && age < 11)) {
        const elapsed = now - c.grabStart;
        const victim = s.cats[c.grabbing];
        const point = (delay) => {
          const d = staffPass(c, victim, elapsed - delay);
          return screen(
            c.x + d.x,
            c.y + d.z,
            grabHeight(c, sub - delay) + 1.05 + d.h,
          );
        };
        if (flying && elapsed > 12 && elapsed < staffCuts.at(-1) + 6) {
          const ink = "#162238";
          for (let j = 3; j >= 1; j--) {
            const [px, py] = point(j * 1.34),
              [nx, ny] = point((j - 1) * 1.34);
            local(px, py, () => {
              g.globalAlpha *= 0.64 - j * 0.14;
              const dx = (nx - px) / u,
                dy = (ny - py) / u;
              line(
                [
                  [0, 0],
                  [dx, dy],
                ],
                ink,
                0.58,
              );
              line(
                [
                  [0, -0.08],
                  [dx, dy - 0.08],
                ],
                jade,
                0.075,
              );
              g.rotate(dx * 0.18);
              oval(0, 0.25, 0.42, 0.59, ink);
              oval(0, -0.22, 0.56, 0.46, ink);
              g.fillStyle = ink;
              g.beginPath();
              g.moveTo(-0.96, -0.35);
              g.lineTo(0, -1.1);
              g.lineTo(0.96, -0.35);
              g.fill();
              oval(0, -0.35, 0.98, 0.17, ink);
              for (const side of [-1, 1])
                oval(0.19 * side, -0.11, 0.095, 0.038, jade);
              line(
                [
                  [-0.84, 0.88],
                  [0.94, -0.36],
                ],
                honey,
                0.066,
              );
            });
          }
        }
        const anchor = flying
          ? point(0)
          : screen(c.x, c.y, grabHeight(c, sub) + 1.05);
        local(...anchor, () => {
          const a = flying ? ((now - c.grabStart - 11.5) * tau) / 9 : age / 11;
          g.scale(1, sy);
          g.rotate(flying ? a : PI / 2 - c.angle);
          if (!flying && c.chain % 2) g.scale(1, -1);
          if (!flying) g.globalAlpha = Math.sin(PI * a);
          const r = flying ? 2.32 : 3.96;
          for (let j = 0; j < (flying ? 2 : 1); j++) {
            const end = flying ? 0 : a * 2.2 - 1.1;
            for (let k = 0; k < 12; k++) {
              const angle = end - 0.115 * k;
              oval(
                0,
                0,
                r,
                r,
                k < 3 ? milk : j ? honey : jade,
                0.19 * (1 - k / 12),
                0,
                angle - 0.125,
                angle,
              );
            }
            oval(r * cos(end), r * sin(end), 0.145, 0.145, honey);
            g.rotate(PI);
          }
        });
      }
    }
    if (c.skin === 12) {
      if (!c.form)
        local(...screen(c.x, c.y, 3.5), () => {
          g.translate(0.99, -0.2 + 0.08 * sin(t * 5));
          bottle(c.hidden ? "#6fff87" : potionColors[c.potion || 0]);
        });
      if (c.hidden)
        local(...screen(c.x, c.y, 0), () => stream(1.1, t * 4, "#66ffbb", 1));
      if (spraying(c))
        local(...screen(c.x, c.y, 1), () => {
          g.scale(1, sy);
          g.rotate(-c.angle);
          for (let j = 0; j < 42; j++) {
            let q = (now * 0.042 + j * 0.618) % 1,
              a = 0.55 * sin(j * 32 + Math.floor(now * 0.042 + j * 0.618)),
              r = 0.37 + q * 0.86;
            const x = (1 + q * 9) * sin(a),
              y = (1 + q * 9) * cos(a);
            g.globalAlpha = 0.88 * (1 - q ** 3);
            oval(
              x,
              y,
              r * 0.78,
              r * 1.65,
              j % 2 ? "#ff8539" : "#9dea33",
              0,
              -a,
            );
            oval(
              x,
              y - 0.24,
              r * 0.48,
              r * 0.96,
              j % 2 ? honey : "#edff80",
              0,
              -a,
            );
            oval(x, y - 0.47, r * 0.23, r * 0.63, milk, 0, -a);
          }
        });
    }
    if (c.skin === 13 && c.form) {
      local(...screen(c.x, c.y, 3.42), () => {
        oval(0, 0, 0.95, 0.31, honey, 0.165);
        oval(0, 0, 0.95, 0.31, milk, 0.049);
        for (let j = 0; j < 12; j++)
          oval(
            1.1 * cos((j * PI) / 6 + t),
            0.43 * sin((j * PI) / 6 + t),
            0.038,
            0.084,
            honey,
          );
      });
      for (const side of [-1, 1]) {
        const p = echoPoint(s, c, side);
        local(...screen(p.x, p.y, 0), () => dial(1, ice, true));
      }
    }
    if (c.cage)
      local(...screen(c.x, c.y, 0), () => {
        dial(1.25, ice, true);
        for (let j = 0; j < 8; j++) {
          const a = (j * PI) / 4 + t;
          line(
            [
              [cos(a), sy * sin(a)],
              [cos(a), sy * sin(a) - 1.72],
              [0, -2.41],
            ],
            ice + "c4",
            0.066,
          );
        }
      });
    if (c.sandHold)
      local(...screen(c.x, c.y, sandHeight(c, sub)), () => {
        stream(1.28, t * 7, honey, 1);
        for (let j = 0; j < 15; j++)
          oval(
            1.1 * cos(t * 6 + j),
            j * 0.16 - 1.7,
            0.17,
            0.08,
            j % 2 ? honey : ochre,
            0,
            -0.32,
          );
      });
  }
}
