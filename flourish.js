import { areas, aim } from "./sim";
import { screen } from "./art";
const layer = document.createElement("canvas"),
  ctx = layer.getContext("2d");
layer.id = "particles";
document.body.insertBefore(layer, document.querySelector("main"));
const tau = Math.PI * 2;
function disc(x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, tau);
  ctx.fill();
}
function halo(x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color + "dd");
  g.addColorStop(1, color + "00");
  disc(x, y, r, g);
}
function star(x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let j = 0; j < 8; j++) {
    const a = (j * tau) / 8,
      d = j % 2 ? r * 0.23 : r;
    ctx.lineTo(x + d * Math.cos(a), y + d * Math.sin(a) * 1.3);
  }
  ctx.fill();
}
function seal(x, y, r, color, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, 0.79);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.shadowBlur = 9;
  ctx.shadowColor = color;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, tau);
  ctx.stroke();
  ctx.rotate(t);
  ctx.setLineDash([r * 0.24, r * 0.085]);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.9, 0, tau);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    ctx.rotate(tau / 8);
    star(0, r, 6, "#fff7d1");
  }
  ctx.restore();
}
function spellFX(e, u) {
  const [x, y] = screen(e.x, e.y),
    r = u * e.size,
    c = e.color,
    t = (e.total - e.life) / 60;
  ctx.save();
  ctx.globalAlpha = Math.min(1, e.life / 11);
  const ball = e.type === "sphere",
    voidFX = e.type === "void";
  seal(x, y, r, c, t);
  if (ball || voidFX) {
    const h = y - (ball ? u : 5),
      size = r * (ball ? 0.74 : 0.4) * (1 + 0.08 * Math.sin(t * 16));
    halo(x, h, size * 1.6, c);
    disc(x, h, size, voidFX ? "#271141" : c + "aa");
    halo(x - size * 0.35, h - size * 0.36, size * 0.64, "#ffffff");
    for (let j = 0; j < 3; j++) {
      ctx.beginPath();
      ctx.strokeStyle = j ? "#fffbea" : c;
      ctx.lineWidth = 2;
      ctx.ellipse(x, h, size * 1.35, size * 0.36, t * 3 + j * 2, 0, tau);
      ctx.stroke();
    }
  }
  for (let i = 0; i < 35; i++) {
    const f = (t * 1.95 + i * 0.371) % 1,
      a = i * 2.4 + t * 0.6,
      d = r * (voidFX ? 1 - f : Math.sqrt((i * 0.731) % 1) * 0.95);
    let px = x + d * Math.cos(a),
      py = y + d * 0.79 * Math.sin(a);
    if (["meteor", "blizzard", "rain"].includes(e.type)) {
      const tail = e.type === "meteor" ? 46 : 21;
      px += u * 1.5 * (1 - f);
      py -= u * 5 * (1 - f);
      const grad = ctx.createLinearGradient(
        px,
        py,
        px + tail * 0.32,
        py - tail,
      );
      grad.addColorStop(0, c);
      grad.addColorStop(1, c + "00");
      ctx.strokeStyle = grad;
      ctx.lineWidth = e.type === "meteor" ? 7 : 3;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + tail * 0.32, py - tail);
      ctx.stroke();
      halo(px, py, 16, c);
      star(px, py, e.type === "meteor" ? 7 : 4, "#fffafa");
    } else if (e.type === "garden") {
      ctx.strokeStyle = "#236657";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px, py);
      py -= u * (0.6 + 0.5 * Math.sin(i + t * 6));
      ctx.lineTo(px + 6, py);
      ctx.stroke();
      for (let j = 0; j < 5; j++)
        disc(
          px + 6 + 5 * Math.sin(t + j * 1.257),
          py + 5 * Math.cos(t + j * 1.257),
          4,
          i % 2 ? "#ff94bd" : "#fff4cf",
        );
      disc(px + 6, py, 3, "#ffd343");
    } else {
      if (e.type === "sun") py -= f * 80;
      halo(px, py, 13, c);
      star(px, py, 5, "#fff9d0");
    }
  }
  ctx.restore();
}
export function flourish(s, t, me, mouse, magic) {
  if (layer.width !== innerWidth || layer.height !== innerHeight) {
    layer.width = innerWidth;
    layer.height = innerHeight;
  }
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  const u = screen(1, 0)[0] - screen(0, 0)[0];
  if (s) {
    for (const e of s.effects) {
      if (areas.includes(e.type)) spellFX(e, u);
      if (["cone", "steam", "beam", "bolt"].includes(e.type)) {
        const f = 1 - e.life / e.total;
        for (let j = 0; j < 40; j++) {
          const a =
              e.angle +
              (e.type === "cone" || e.type === "steam"
                ? Math.sin(j * 4) * 0.57
                : 0),
            d = e.size * ((j * 0.163 + f) % 1);
          const [x, y] = screen(
            e.x + Math.sin(a) * d,
            e.y + Math.cos(a) * d,
            0.8,
          );
          halo(x, y, 16, e.color);
          star(x, y, 4, "#fffbee");
        }
      }
    }
    for (const p of s.shots) {
      const [x, y] = screen(p.x, p.y, 0.72);
      halo(x, y, 22, p.color);
      star(x, y, 8, "#ffffff");
    }
    for (const cat of s.cats) {
      if (!cat.hp) continue;
      const [x, y] = screen(cat.x, cat.y, 1);
      if (cat.hit > 0)
        for (let i = 0; i < 12; i++) {
          const d = (10 - cat.hit) * u * 0.24;
          star(
            x + d * Math.cos(i * 2.4),
            y + d * Math.sin(i * 2.4),
            cat.hit,
            "#fff0a0",
          );
        }
      if (cat.moving)
        for (let i = 0; i < 4; i++) {
          const f = (i / 4 + t * 2) % 1;
          disc(
            x + Math.sin(i * 3.6) * u * f,
            y + u * 0.65 - f * 9,
            4 * f,
            "#fff8bf77",
          );
        }
    }
    const c = s.cats[me];
    if (mouse && c.hp && !s.end) {
      const [x, y] = screen(c.x, c.y);
      if (areas.includes(magic.type) && magic.type !== "sphere") {
        const dest = aim(
          c.x,
          c.y,
          (mouse[0] - x) / u,
          ((mouse[1] - y) * 1.274) / u,
        );
        seal(...screen(dest.x, dest.y), u * 4.2, magic.color, -t);
      } else star(...mouse, 9, magic.color);
    }
  }
  // Drifting petals and paired butterfly wings
  for (let i = 0; i < 48; i++) {
    const x = ((i * 0.618 + t * 0.019) % 1) * innerWidth + Math.sin(i + t) * 30,
      y = ((i * 0.374 + t * 0.042) % 1) * innerHeight;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(i + t * 1.7);
    ctx.fillStyle = i % 2 ? "#ffcf68bd" : "#fff0aeaa";
    ctx.beginPath();
    ctx.ellipse(0, 0, 2, 5, 0, 0, tau);
    ctx.fill();
    ctx.restore();
  }
  for (let i = 0; i < 9; i++) {
    const [x, y] = s
      ? screen(
          15 * Math.cos(i * 7 + t * 0.09) + Math.sin(t + i),
          12 * Math.sin(i * 4 + t * 0.12),
          1.5 + Math.sin(t * 3 + i) * 0.4,
        )
      : [
          innerWidth * (0.62 + 0.24 * Math.sin(t * 0.23 + i * 5)),
          innerHeight * (0.52 + 0.32 * Math.cos(t * 0.5 + i)),
        ];
    ctx.fillStyle = i % 2 ? "#8bfbff" : "#ffb645";
    ctx.strokeStyle = "#4b495a";
    for (let k of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(
        x + k * 4,
        y,
        1 + 4 * Math.abs(Math.sin(t * 12 + i)),
        6,
        k * 0.55,
        0,
        tau,
      );
      ctx.fill();
      ctx.stroke();
    }
  }
}
