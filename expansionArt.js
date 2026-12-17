import {
  yinRange,
  grabHeight,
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
        local(
          ...screen(
            e.fromX + (b.x - e.fromX) * q,
            e.fromY + (b.y - e.fromY) * q,
            5.9 - 4.9 * q + 2.3 * sin(PI * q),
          ),
          () => {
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
          },
        );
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
        ink = "#17283f",
        f = now - c.yinStart;
      if (f >= 0 && f < 360)
        local(...screen(c.x, c.y, 0), () => {
          g.scale(1, sy);
          g.globalAlpha = Math.min(1, (360 - f) / 15);
          oval(0, 0, yinRange, yinRange, "#3ecf9c21");
          oval(0, 0, yinRange, yinRange, jade, 0.048);
          const pulse = (f % 60) / 60;
          oval(
            0,
            0,
            yinRange * pulse,
            yinRange * pulse,
            "#fff7c855",
            0.05 * (1 - pulse),
          );
          g.rotate(f * 0.042);
          for (let j = 0; j < 2; j++) {
            const tone = j ? milk : ink;
            g.rotate(PI);
            for (let k = 0; k < 18; k++) {
              const a = k * 0.09,
                r = 0.39 * (1 - k / 18);
              oval(3.44 * cos(a), -3.44 * sin(a), r, r, tone);
            }
            oval(3.44, 0, 0.39, 0.39, jade, 0.04);
            oval(3.44, 0, 0.138, 0.138, j ? ink : milk);
          }
        });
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
        local(...screen(c.x, c.y, grabHeight(c, sub) + 1.05), () => {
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
