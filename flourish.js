import { zones } from "./patterns.js";
import { paintMagic, drawItems, accents } from "./brush";
import { areas, aim, captureTicks, shrineRadius } from "./sim";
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

  for (let i = 0; i < 35; i++) {
    const f = (t * 1.95 + i * 0.371) % 1,
      a = i * 2.4 + t * 0.6,
      d = r * (Math.sqrt((i * 0.731) % 1) * 0.95);
    let px = x + d * Math.cos(a),
      py = y + d * 0.79 * Math.sin(a);
    if (["blizzard", "rain"].includes(e.type)) {
      const tail = 21;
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
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + tail * 0.32, py - tail);
      ctx.stroke();
      halo(px, py, 16, c);
      star(px, py, 4, "#fffafa");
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
function paintField(e, u, age, preview = false) {
  const nodes = zones(e, age),
    c = e.color;
  ctx.save();
  const pulse = 1 - Math.abs((age % 24) - 18) / 18;
  ctx.lineWidth = preview ? 1.5 : 2.5;
  ctx.strokeStyle = c;
  ctx.fillStyle = c + (preview ? "25" : "48");
  ctx.globalAlpha = preview ? 0.85 : Math.min(1, e.life / 10);
  ctx.beginPath();
  for (const node of nodes) {
    const [x, y] = screen(node.x, node.y),
      r = u * node.size;
    ctx.moveTo(x + r, y);
    ctx.ellipse(x, y, r, r * 0.79, 0, 0, tau);
  }
  ctx.fill();
  ctx.stroke();
  if (!preview)
    nodes.forEach((node, i) => {
      const [x, y] = screen(node.x, node.y),
        r = u * node.size;
      const a = age * 0.1 + i * 2.4;
      halo(x, y, r * (0.48 + pulse * 0.6), c);
      star(
        x + Math.cos(a) * r * 0.58,
        y + Math.sin(a) * r * 0.46,
        3 + pulse * 5,
        "#fff9df",
      );
    });
  ctx.restore();
}
export function flourish(s, t, me, mouse, magic, sub = 0, destination) {
  if (layer.width !== innerWidth || layer.height !== innerHeight) {
    layer.width = innerWidth;
    layer.height = innerHeight;
  }
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  const u = screen(1, 0)[0] - screen(0, 0)[0];
  if (s) {
    const color = (team) =>
      team < 0 ? "#ffe39a" : team === s.cats[me].team ? "#45ffde" : "#ff685e";
    for (const a of s.shrines) {
      const [x, y] = screen(a.x, a.y),
        r = u * shrineRadius;
      if (x < -r || x > innerWidth + r || y < -r || y > innerHeight + r)
        continue;
      seal(x, y, r, a.contested ? "#fff" : color(a.owner), t * 0.4);
      if (a.progress) {
        ctx.save();
        ctx.strokeStyle = color(a.challenger);
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.ellipse(
          x,
          y,
          r,
          r * 0.79,
          0,
          -tau / 4,
          -tau / 4 + (tau * a.progress) / captureTicks,
        );
        ctx.stroke();
        ctx.restore();
      }
    }
    if (destination && s.cats[me].hp && !s.end) {
      const [x, y] = screen(destination.x, destination.y);
      ctx.save();
      ctx.shadowColor = "#134337";
      ctx.shadowBlur = 5;
      ctx.strokeStyle = "#a2ffe0";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(x, y, u * 0.48, u * 0.24, 0, 0, tau);
      ctx.stroke();
      star(x, y - u * (0.44 + 0.08 * Math.sin(t * 7)), u * 0.23, "#fffada");
      ctx.restore();
    }
    drawItems(ctx, s, u);
    for (const e of s.effects) {
      if (areas.includes(e.type) && e.type !== "sphere")
        paintField(e, u, e.total - e.life + sub);
      if (e.type === "clash") {
        const [x, y] = screen(e.x, e.y, 0.75),
          f = (e.total - e.life + sub) / e.total,
          r = u * e.size * (1 - (1 - f) ** 3);
        ctx.save();
        ctx.globalAlpha = 1 - f;
        halo(x, y, u * (2.2 - f), "#fffce8");
        for (let j = 0; j < 2; j++) {
          const color = j ? e.color : e.second;
          ctx.strokeStyle = color;
          ctx.lineWidth = u * 0.13 * (1 - f);
          ctx.beginPath();
          ctx.ellipse(x, y, r, r * 0.51, j ? -0.47 : 0.47, 0, tau);
          ctx.stroke();
          for (let k = 0; k < 10; k++) {
            const a = ((k + j * 0.5) * tau) / 10 + f * 0.4,
              dx = Math.cos(a) * r,
              dy = Math.sin(a) * r * 0.76;
            star(x + dx, y + dy, u * 0.23 * (1 - f), color);
            if (e.vapor)
              halo(
                x + dx * 0.65,
                y + dy * 0.42 - u * f * 2,
                u * 0.69,
                "#e5f5ff",
              );
          }
        }
        star(x, y, u * 1.65 * (1 - f) ** 4, "#ffffff");
        ctx.restore();
      }
      if (e.type === "detonate") {
        const [x, y] = screen(e.x, e.y),
          f = 1 - e.life / e.total;
        ctx.save();
        ctx.globalAlpha = 1 - f;
        halo(x, y, u * 3, "#ff7234");
        for (let j = 0; j < 14; j++) {
          const a = (tau * j) / 14;
          star(
            x + Math.cos(a) * u * 2.7 * f,
            y + Math.sin(a) * u * 2.1 * f,
            u * 0.5 * (1 - f),
            j % 2 ? "#ffdf72" : "#ff763d",
          );
        }
        ctx.restore();
      }
      if (["blizzard", "garden", "sun", "rain"].includes(e.type)) spellFX(e, u);
      paintMagic(ctx, s, e, u, sub);
    }
    for (const p of s.shots) {
      const [x, y] = screen(p.x, p.y, 0.72);
      for (let k = 1; k <= 9; k++) {
        const [px, py] = screen(
          p.x - p.dx * k * 0.6,
          p.y - p.dy * k * 0.6,
          0.72,
        );
        disc(
          px + Math.sin(t * 12 + k) * 3,
          py + Math.cos(t * 12 + k) * 3,
          (10 - k) * 0.76,
          p.color + "99",
        );
      }
      if (p.type === "fireball") {
        halo(x, y, u, p.color);
        disc(x, y, u * 0.36, "#ff6d32");
        disc(x, y, u * 0.24, "#fff4a1");
      }
      halo(x, y, 22, p.color);
      star(x, y, 8, "#ffffff");
    }
    accents(ctx, s, u, sub);
    for (const cat of s.cats) {
      if (!cat.hp) continue;
      const [x, y] = screen(cat.x, cat.y, 1);
      if (cat.casting) halo(x, y - u, cat.casting * 1.8, cat.glow);
      if (cat.hit > 0) {
        ctx.save();
        ctx.font = "bold 18px system-ui";
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#402333";
        ctx.fillStyle = "#fff3c2";
        const py = y - u * (2.8 - cat.hit * 0.11);
        ctx.strokeText("-" + cat.lastDamage, x + 15, py);
        ctx.fillText("-" + cat.lastDamage, x + 15, py);
        ctx.restore();
      }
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
        paintField(
          {
            ...dest,
            type: magic.type,
            color: magic.color,
            size: 4.2 * (c.buff === 2 ? 1.25 : 1),
            angle: Math.atan2(dest.x - c.x, dest.y - c.y),
          },
          u,
          18,
          true,
        );
      } else {
        const cone = ["cone", "gust", "steam"].includes(magic.type),
          line = [
            "beam",
            "bolt",
            "chain",
            "sphere",
            "fireball",
            "shards",
            "root",
            "orb",
          ].includes(magic.type);
        if (cone || line) {
          const angle = Math.atan2((mouse[1] - y) * 1.274, mouse[0] - x);
          const range =
            u *
            (cone
              ? magic.range * 1.65
              : ["sphere", "fireball", "shards", "root", "orb"].includes(
                    magic.type,
                  )
                ? 21
                : 16) *
            (c.buff === 2 ? 1.25 : 1);
          ctx.save();
          ctx.translate(x, y);
          ctx.scale(1, 0.79);
          ctx.rotate(angle);
          ctx.fillStyle = magic.color + "23";
          ctx.strokeStyle = magic.color + "ac";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          if (cone) {
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, range, -Math.acos(0.83), Math.acos(0.83));
            ctx.closePath();
          } else {
            const w =
              u *
              (magic.type === "sphere" ? 1.85 : 0.7 + 0.1 * magic.ids.length) *
              (magic.type === "sphere" && c.buff === 2 ? 1.25 : 1);
            if (magic.type === "shards") {
              for (const a of [-0.19, 0, 0.19]) {
                ctx.save();
                ctx.rotate(a);
                ctx.rect(0, -u * 0.24, range, u * 0.48);
                ctx.restore();
              }
            } else ctx.rect(0, -w, range, 2 * w);
          }
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        star(...mouse, 9, magic.color);
      }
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
