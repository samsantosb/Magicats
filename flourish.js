import { drawNew } from "./expansionArt.js";
import { breeds, signatureCats } from "./breeds.js";
import {
  wallShape,
  wallDepth,
  daylight,
  delivery,
  clearDistance,
  fanAngles,
  halfCone,
  shotRadius,
  bodyRadius,
} from "./geometry.js";
import { contactZones } from "./patterns.js";
import {
  cherryWind,
  projectile,
  sky,
  paintMagic,
  drawItems,
  accents,
} from "./brush";
import {
  classes,
  grabHeight,
  spinFinishRadius,
  leapPoint,
  liftHeight,
  leapHeight,
  beamTicks,
  bubbleWarning,
  meteorWarning,
  airDistance,
  canMark,
  beamContact,
  affinity,
  colors,
  waveWidth,
  bandMargin,
  coreFor,
  reachFor,
  pounceRange,
  meleeHalfAngle,
  seasonAt,
  safeRadius,
  areas,
  aim,
  captureTicks,
  sanctuaries,
  shrineRadius,
} from "./sim";
import { incomingShot } from "./awareness.js";

import { screen, timeSource } from "./art";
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
// Trace only exposed arcs, so overlapping petals share one silhouette.
function rim(nodes, u, ratio) {
  ctx.beginPath();
  for (const a of nodes) {
    let arcs = [[0, tau]];
    for (const b of nodes) {
      if (a === b) continue;
      const dx = b.x - a.x,
        dy = b.y - a.y,
        d = Math.hypot(dx, dy);
      if (d + a.size <= b.size) {
        arcs = [];
        break;
      }
      if (d >= a.size + b.size || d + b.size <= a.size) continue;
      const center = Math.atan2(dy, dx),
        span = Math.acos(
          Math.min(
            1,
            Math.max(
              -1,
              (a.size * a.size + d * d - b.size * b.size) / (2 * a.size * d),
            ),
          ),
        );
      for (const offset of [0, tau]) {
        const l = center + offset - span,
          h = center + offset + span;
        arcs = arcs.flatMap(([i, j]) =>
          [
            [i, Math.min(j, l)],
            [Math.max(i, h), j],
          ].filter(([x, y]) => y > x),
        );
      }
    }
    const [x, y] = screen(a.x, a.y),
      r = a.size * u;
    for (const [i, j] of arcs) {
      ctx.moveTo(x + r * Math.cos(i), y + ratio * r * Math.sin(i));
      ctx.ellipse(x, y, r, r * ratio, 0, i, j);
    }
  }
  ctx.strokeStyle = "#fff9daaa";
  ctx.stroke();
}
function paintField(e, u, age, preview = false) {
  const ratio = (screen(0, 1)[1] - screen(0, 0)[1]) / u,
    nodes = contactZones(e, age),
    c = e.color;
  ctx.save();
  const pulse = 1 - Math.abs((age % 24) - 18) / 18;
  ctx.lineWidth = preview ? 1.6 : 1.25;
  ctx.strokeStyle = c + (preview ? "ca" : "80");
  ctx.fillStyle = c + (preview ? "28" : "21");
  ctx.globalAlpha = preview ? 0.85 : Math.min(1, e.life / 10);
  ctx.beginPath();
  for (const node of nodes) {
    const [x, y] = screen(node.x, node.y),
      r = u * node.size;
    ctx.moveTo(x + r, y);
    ctx.ellipse(x, y, r, r * ratio, 0, 0, tau);
  }
  ctx.fill();
  if (preview) rim(nodes, u, ratio);
  else {
    ctx.globalAlpha *= 0.38 + 0.25 * pulse;
    ctx.setLineDash([2, 6]);
    ctx.lineDashOffset = -age * 0.27;
    rim(nodes, u, ratio);
  }
  ctx.restore();
}
// The burst stays at contact. Text follows the target beside its plate,
// with a second lane for absorption so a partial block can show both.
function contactArt(cat, x, y, u, t, me) {
  const age = t - cat.impactAt,
    block = t - cat.blockAt;
  if (!(t - cat.numbers?.at(-1)?.tick < 53 || block < 30)) return;
  ctx.save();
  ctx.textAlign = "center";
  ctx.lineJoin = "round";
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#372036";
  const shock = cat.impactKind === "shock";
  const duration = shock
    ? 7
    : cat.impactHeavy
      ? 21
      : cat.impactKind === "beam"
        ? 10
        : 16;
  if (age >= 0 && age < duration) {
    const f = age / duration,
      ease = 1 - (1 - f) ** 3,
      own = cat.impactSource === me,
      hurt = cat.seat === me;
    const [cx, cy] = screen(cat.impactX, cat.impactY, 1.15);
    const tone = cat.impactColor,
      ink = hurt ? "#ad2541" : "#483047",
      light = own ? "#fff5a6" : "#fff6ee";
    const angle = Math.atan2(
      0.79 * Math.cos(cat.impactAngle),
      Math.sin(cat.impactAngle),
    );
    const r =
      u *
      (shock
        ? 0.91
        : cat.impactHeavy
          ? 1.85
          : cat.impactKind === "beam"
            ? 0.95
            : 1.32);
    ctx.save();
    if (hurt && !shock) {
      // A directional rim leaves the arena and aiming reticle unobstructed.
      const dx = -Math.cos(angle),
        dy = -Math.sin(angle);
      const distance =
        0.5 / Math.max(Math.abs(dx) / innerWidth, Math.abs(dy) / innerHeight);
      const ex = innerWidth * 0.5 + dx * distance,
        ey = innerHeight * 0.5 + dy * distance;
      const rim = ctx.createRadialGradient(
        ex,
        ey,
        0,
        ex,
        ey,
        Math.min(410, innerHeight * 0.48),
      );
      rim.addColorStop(0, "#ff274b");
      rim.addColorStop(1, "#ff274b00");
      ctx.globalAlpha = (1 - f) * (cat.impactHeavy ? 0.68 : 0.38);
      ctx.fillStyle = rim;
      ctx.fillRect(0, 0, innerWidth, innerHeight);
    }
    if (hurt) {
      // Point back along the incoming trajectory, not at the cursor.
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle + Math.PI);
      ctx.translate(Math.max(38, u * 1.6) + 10 * ease, 0);
      ctx.globalAlpha = 0.95 * (1 - f * f);
      ctx.fillStyle = "#ff5253";
      ctx.strokeStyle = "#fff2cf";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.lineTo(-5, 11);
      ctx.lineTo(-1, 0);
      ctx.lineTo(-5, -11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.translate(cx, cy);
    ctx.globalAlpha = (1 - f) ** 0.72;
    if (own && cat.impactKind !== "slash") {
      ctx.save();
      ctx.rotate(Math.PI / 4);
      for (let k = 0; k < 4; k++) {
        ctx.rotate(Math.PI / 2);
        const d = (cat.impactHeavy ? 15 : 10) + 10 * (1 - ease);
        ctx.beginPath();
        ctx.moveTo(d, 0);
        ctx.lineTo(d + (cat.impactHeavy ? 17 : 10), 0);
        ctx.strokeStyle = "#5e2c20";
        ctx.lineWidth = 6;
        ctx.stroke();
        ctx.strokeStyle = "#fff1a1";
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.restore();
    } else if (!hurt) ctx.globalAlpha *= 0.4;
    halo(0, 0, r * (1.25 + f), tone);
    ctx.rotate(angle);
    const blade = cat.impactKind === "slash",
      claws = cat.impactKind === "claw",
      stone = cat.impactKind === "stone";
    if (stone || (cat.impactHeavy && !blade) || cat.impactKind === "beam") {
      ctx.beginPath();
      ctx.arc(0, 0, r * (0.28 + ease), 0, tau);
      ctx.strokeStyle = tone;
      ctx.lineWidth = r * 0.15 * (1 - f);
      ctx.stroke();
      ctx.strokeStyle = light;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    for (
      let j = 0;
      j < (blade ? 5 : shock ? 4 : cat.impactHeavy ? 13 : 8);
      j++
    ) {
      const d = r * (0.28 + ease * (0.78 + (j % 3) * 0.24));
      ctx.save();
      ctx.rotate(j * 2.4 + 0.24 * f);
      ctx.translate(d, 0);
      ctx.fillStyle = j % 2 ? tone : light;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1;
      ctx.beginPath();
      // Reuse the impact burst so a full team fight keeps the same particle budget.
      ctx.scale(r, r);
      ctx.lineWidth = 1 / r;
      if (stone || cat.impactSkin === 8) {
        ctx.moveTo(-0.38, 0);
        ctx.lineTo(-0.12, -0.14);
        ctx.lineTo(0.08, 0);
        ctx.lineTo(-0.09, 0.07);
      } else if (cat.impactSkin === 11) {
        ctx.moveTo(-0.55, 0.05);
        ctx.lineTo(-0.2, -0.16);
        ctx.lineTo(-0.21, -0.04);
        ctx.lineTo(0.1, -0.12);
        ctx.lineTo(-0.31, 0.13);
        ctx.lineTo(-0.29, 0);
      } else if (cat.impactSkin === 10 && j % 2 === 0) {
        ctx.rotate(-angle - j * 2.4 - 0.24 * f + 0.3);
        ctx.ellipse(0, 0, 0.13, 0.09, -0.4, 0, tau);
        ctx.moveTo(0.07, 0);
        ctx.lineTo(0.07, -0.38);
        ctx.quadraticCurveTo(0.32, -0.32, 0.24, -0.16);
        ctx.lineTo(0.13, -0.25);
        ctx.lineTo(0.13, 0);
      } else if (cat.impactSkin === 2 || cat.impactSkin === 9) {
        for (let k = 0; k < 8; k++) {
          const d = k % 2 ? 0.055 : k % 4 ? 0.14 : 0.31;
          ctx.lineTo(d * Math.cos((k * tau) / 8), d * Math.sin((k * tau) / 8));
        }
      } else if (cat.impactSkin === 3 || cat.impactSkin === 4) {
        ctx.moveTo(-0.48, -0.22);
        ctx.quadraticCurveTo(0.2, 0, -0.45, 0.22);
        ctx.quadraticCurveTo(-0.1, 0, -0.48, -0.22);
      } else if (cat.impactSkin === 6) {
        ctx.moveTo(-0.4, 0);
        ctx.bezierCurveTo(-0.18, -0.22, 0.16, -0.14, -0.03, 0);
        ctx.bezierCurveTo(0.16, 0.12, -0.18, 0.21, -0.4, 0);
      } else if (cat.impactSkin === 0 || cat.impactSkin === 7) {
        ctx.moveTo(-0.43, 0);
        ctx.bezierCurveTo(0.2, -0.43, 0.2, 0.43, -0.43, 0);
      } else {
        ctx.moveTo(-0.51, 0);
        ctx.quadraticCurveTo(-0.24, -0.21, 0, 0);
        ctx.quadraticCurveTo(-0.22, 0.05, -0.51, 0);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
      ctx.restore();
    }
    if (blade) {
      ctx.save();
      ctx.rotate(
        cat.impactSwing === 3
          ? -Math.PI / 2 - angle
          : cat.impactSwing === 2
            ? -0.84
            : 0.84,
      );
      const span = r * (0.42 + 0.58 * ease);
      ctx.scale(span, span);
      ctx.beginPath();
      ctx.moveTo(-1, 0);
      ctx.lineTo(-0.03, -0.066);
      ctx.lineTo(0.12, -0.32);
      ctx.lineTo(0.19, -0.061);
      ctx.lineTo(1.18, 0);
      ctx.lineTo(0.19, 0.061);
      ctx.lineTo(0.12, 0.32);
      ctx.lineTo(-0.03, 0.066);
      ctx.closePath();
      ctx.fillStyle = "#fffbed";
      ctx.strokeStyle = cat.impactSwing === 3 ? "#ec9d48" : "#5495b7";
      ctx.lineWidth = 0.045;
      ctx.stroke();
      ctx.fill();
      ctx.restore();
    }
    if (claws) {
      ctx.save();
      ctx.rotate((cat.impactSwing % 2 ? 1 : -1) * (0.7 + ease * 0.38));
      const span = r * (0.7 + ease * 0.87);
      for (let j = -1; j <= 1; j++) {
        const h = j * r * 0.34 + (ease - 0.5) * r * 0.54;
        ctx.beginPath();
        ctx.moveTo(-span, h + r * 0.38);
        ctx.quadraticCurveTo(0, h - r * 0.76, span, h + 0.12 * r);
        ctx.quadraticCurveTo(0, h - r * 0.32, -span, h + r * 0.38);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 6;
        ctx.stroke();
        ctx.strokeStyle = tone;
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.fillStyle = "#fffef0";
        ctx.fill();
      }
      ctx.restore();
    }
    if (!blade) star(0, 0, r * 0.64 * (1 - f), "#fffff4");
    ctx.restore();
    if (own) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.PI / 4);
      ctx.globalAlpha = Math.min(1, (1 - f) * 2);
      for (let j = 0; j < 4; j++) {
        ctx.rotate(Math.PI / 2);
        const d = Math.max(12, u * 0.53) + 14 * (1 - ease);
        ctx.beginPath();
        ctx.moveTo(d, 0);
        ctx.lineTo(d + (cat.impactHeavy ? 16 : 10), 0);
        ctx.strokeStyle = "#462138";
        ctx.lineWidth = 6;
        ctx.stroke();
        ctx.strokeStyle = light;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  // High-contrast rising numerals. Simultaneous hits fan out in columns.

  for (const n of cat.numbers || []) {
    const dt = t - n.tick;
    if (dt < 0 || dt >= 53) continue;
    const p = dt / (n.micro ? 17 : n.periodic ? 33 : 53),
      mine = n.source === me;
    if (!mine && cat.seat !== me) continue;
    if (p >= 1) continue;
    const side = x > innerWidth - 195 ? -1 : x < 195 || mine ? 1 : -1;
    const lane = n.seq % 3;
    const size = n.micro
      ? 19
      : n.periodic
        ? 16
        : (mine ? 31 : 28) + (n.heavy ? 7 : 0);
    const pop = 1 + 0.33 * Math.sin(Math.PI * Math.min(1, dt / 12));
    const xx =
      x +
      side *
        (Math.max(40, 1.3 * u) +
          Math.min(1, p * 4) * 12 +
          lane * (n.micro ? 32 : 51));
    const yy = Math.max(28, y + 10 - 84 * Math.sqrt(p) - lane * 8);

    ctx.save();
    ctx.translate(xx, yy);
    ctx.transform(pop, 0, -0.15, pop, 0, 0);
    ctx.globalAlpha = Math.min(1, (1 - p) * 4);
    ctx.font = "1000 " + size + "px Arial, sans-serif";
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = "#361728";
    ctx.shadowColor = "#281726aa";
    ctx.shadowOffsetY = 3;
    const digits = mine ? String(n.amount) : "−" + n.amount;
    ctx.strokeText(digits, 0, 0);
    ctx.shadowOffsetY = 0;
    const fill = ctx.createLinearGradient(0, -size * 0.8, 0, 0);
    fill.addColorStop(0, "#ffffff");
    fill.addColorStop(0.44, mine ? "#fffbdc" : "#ffc5a4");
    fill.addColorStop(1, mine ? "#ffbe36" : "#ff665c");
    ctx.fillStyle = fill;
    ctx.fillText(digits, 0, 0);
    ctx.restore();
  }
  if (block >= 0 && block < 30 && (cat.seat === me || cat.blockSource === me)) {
    const shield = cat.blockKind === "shield",
      label = shield ? "Escudo " + cat.blockAmount : "Esquiva";
    ctx.globalAlpha = Math.min(1, (30 - block) / 12);
    ctx.fillStyle = shield ? "#a2f6ff" : "#fff3ce";
    ctx.font = "bold 14px system-ui";
    ctx.strokeText(label, x - 68, y + 2 - block * 0.72);
    ctx.fillText(label, x - 68, y + 2 - block * 0.72);
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = 2;
    ctx.beginPath();
    const a = Math.PI / 2 - cat.blockAngle;
    ctx.arc(x, y, u * (0.96 + block * 0.016), a - 1.22, a + 1.22);
    ctx.stroke();
  }
  ctx.restore();
}
// Translucent bands of sunlight on the forest edge, under combat cues.
function morningLight(time, night) {
  const w = innerWidth,
    h = innerHeight;
  ctx.save();
  ctx.globalAlpha = 0.58 * (1 - night * 0.86);
  const sun = ctx.createLinearGradient(0, 0, 0, h * 0.88);
  sun.addColorStop(0, "#fff9cc3a");
  sun.addColorStop(0.54, "#fff2b319");
  sun.addColorStop(1, "#ffe4bf00");
  ctx.fillStyle = sun;
  for (const [offset, width] of [
    [0.06, 0.14],
    [0.23, 0.024],
    [0.29, 0.06],
    [0.64, 0.036],
    [0.72, 0.18],
  ]) {
    const x = w * offset + Math.sin(time * 0.19 + offset * 7) * w * 0.025;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + w * width, 0);
    ctx.lineTo(x + h * (0.67 + width), h);
    ctx.lineTo(x + h * 0.59, h);
    ctx.fill();
  }
  ctx.restore();
}
const wing = new Path2D("M0 0Q4 -9 11 -7Q12 -2 6 1Q9 5 5 7Q1 7 0 0");
const wingInk = new Path2D("M1 0Q4 -6 9 -6Q8 -1 1 0M1 1Q8 1 5 6Q2 5 1 1");
// Use simulation coordinates, without interpolating contacts between ticks.
function collisionArt(s) {
  const [x, y] = screen(0, 0),
    [xx, xy] = screen(1, 0),
    [yx, yy] = screen(0, 1);
  const u = Math.hypot(xx - x, xy - y);
  ctx.save();
  ctx.transform(xx - x, xy - y, yx - x, yy - y, x, y);
  ctx.lineWidth = 1.6 / u;
  function paint(color, past = false) {
    ctx.setLineDash(past ? [5 / u, 3 / u] : []);
    ctx.strokeStyle = color;
    ctx.fillStyle = color + "25";
    ctx.fill();
    ctx.stroke();
  }
  function disc(p, r, color, past) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, 2 * Math.PI);
    paint(color, past);
  }
  const gold = "#ffdc70";
  for (const p of s.shots)
    disc(p, p.size ?? shotRadius(p.type), p.basic ? gold : "#ff9371");
  for (const e of s.effects) {
    const age = e.total - e.life;
    if (e.line && s.t - e.born < beamTicks) {
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.rotate(-e.angle);
      ctx.beginPath();
      ctx.rect(-e.width, 0, e.width * 2, e.size);
      paint(gold);
      ctx.restore();
    }
    if (e.type === "tsunami" || e.type === "firewall" || e.type === "wall") {
      const r = e.type === "wall" ? bodyRadius : bandMargin;
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.rotate(-e.angle);
      ctx.beginPath();
      ctx.roundRect(
        -e.size - r,
        -wallDepth - r,
        2 * (e.size + r),
        2 * (wallDepth + r),
        r,
      );
      paint(e.type === "tsunami" ? gold : "#ff9371");
      ctx.restore();
    }
    // Persistent fields can be visible for many frames between damage pulses.
    const pulseAge =
      e.type === "bubble"
        ? bubbleWarning
        : e.type === "comet"
          ? meteorWarning
          : e.type === "whiteout"
            ? 24 + 42 * Math.floor((age - 24) / 42)
            : -1;
    if (pulseAge >= 0 && age >= pulseAge && age - pulseAge < 7)
      disc(e, e.size, "#ff9371", age !== pulseAge);
    if (
      areas.includes(e.type) &&
      age % 24 === 18 &&
      (e.type !== "copse" || age <= 42)
    ) {
      for (const zone of contactZones(e, age))
        disc(zone, zone.size - bodyRadius, "#ff9371");
    }
    if (e.spin) {
      if (!e.cancelled) disc(e, e.size, gold, false);
      continue;
    }
    if (age > 10) continue;
    if (e.basicBlast) disc(e, e.size, gold, age > 0);
    if (e.swing) {
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      for (let i = 0; i <= 60; i++) {
        const a = e.angle + meleeHalfAngle * (i / 30 - 1);
        const d = clearDistance(s, e, a, e.size);
        ctx.lineTo(e.x + Math.sin(a) * d, e.y + Math.cos(a) * d);
      }
      ctx.closePath();
      paint(gold, age > 0);
    }
  }
  for (const c of s.cats)
    if (c.hp) disc(c, bodyRadius, c.dodge ? "#ffffff" : "#50ecff");
  ctx.restore();
}
function edgeWarnings(s, me) {
  const hero = s.cats[me];
  if (!hero?.hp || s.end) return;
  const w = innerWidth,
    h = innerHeight,
    used = [];
  function mark(obj, text, urgent, ally = false) {
    const [x, y] = screen(obj.x, obj.y, 1);
    if (x >= 0 && x < w && y >= 0 && y < h) return;
    const dx = x - w / 2,
      dy = y - h / 2;
    const k = Math.min(
      (w / 2 - 60) / Math.abs(dx),
      (h / 2 - 46) / Math.abs(dy),
    );
    let px = w / 2 + dx * k,
      py = h / 2 + dy * k;
    const side = px < 62 || px > w - 62;
    const floor = Math.max(80, h - (Math.abs(px - w / 2) < 300 ? 174 : 125));
    const top = px < 170 ? Math.min(h * 0.38, 218) : px > w - 316 ? 85 : 104;
    py = Math.max(top, Math.min(floor, py));
    const offset = [0, 1, -1, 2, -2, 3, -3].find((n) => {
      const a = px + (side ? 0 : n * 103),
        b = py + (side ? n * 29 : 0);
      return (
        a >= 54 &&
        a <= w - 54 &&
        b >= top &&
        b <= floor &&
        !used.some(
          ([cx, cy]) => Math.abs(cx - a) < 102 && Math.abs(cy - b) < 28,
        )
      );
    });
    if (offset == null) return;
    if (side) py += offset * 29;
    else px += offset * 103;
    used.push([px, py]);
    ctx.save();
    ctx.translate(px, py);
    ctx.fillStyle = urgent ? "#84213bee" : "#152b36e8";
    ctx.strokeStyle = urgent ? "#ffdd92" : ally ? "#97edd5" : "#ffb294";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-44, -11, 88, 22, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = urgent ? "#fff7d2" : "#fff5de";
    ctx.font = "bold 12px system-ui";
    ctx.textAlign = "center";
    ctx.fillText(text, 0, 4, 80);
    const angle = Math.atan2(y - py, x - px);
    ctx.rotate(angle);
    ctx.translate(
      Math.min(45 / Math.abs(Math.cos(angle)), 12 / Math.abs(Math.sin(angle))),
      0,
    );
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.lineTo(0, -5);
    ctx.lineTo(0, 5);
    ctx.closePath();
    ctx.fillStyle = ctx.strokeStyle;
    ctx.fill();
    ctx.restore();
  }
  for (const p of s.shots) {
    const [x, y] = screen(p.x, p.y, 1);
    if ((x < 0 || x > w || y < 0 || y > h) && incomingShot(s, me, p)) {
      mark(p, "⚠ Projétil", true);
      break;
    }
  }
  for (const ally of [false, true])
    for (const c of s.cats) {
      if (!c.hp || c.seat === me || (hero.team === c.team) !== ally) continue;
      const targeting =
        c.channelEnd &&
        s.effects.some(
          (e) =>
            e.type === "lances" &&
            e.owner === c.seat &&
            e.target === me &&
            e.release === c.channelEnd,
        );
      const label = c.dummy ? "Treino" : classes[c.skin][0];
      mark(
        c,
        (targeting ? "⚠ " : "") +
          label +
          " · " +
          Math.round(Math.hypot(hero.x - c.x, hero.y - c.y)) +
          "m",
        targeting,
        ally,
      );
    }
}
// Painted in world-anchored screen units. The marker is visual only.
function farewell(c, age, u) {
  const [x, y] = screen(c.x, c.y, 0),
    breed = breeds[signatureCats[c.skin]];
  const fur = signatureCats[c.skin] ? breed.fur : classes[c.skin][2];
  const gold = "#ffde81",
    ivory = "#fff9dc",
    ink = "#554457";
  const oval = (x, y, a, b, color, r = 0) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, a, b, r, 0, tau);
    ctx.fill();
  };
  const path = (d, fill, stroke, width = 0.04) => {
    const p = new Path2D(d);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(p);
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke(p);
    }
  };
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(u, u);
  ctx.lineJoin = ctx.lineCap = "round";
  if (age > 18) {
    ctx.save();
    const grow = Math.min(1, (age - 18) / 13);
    ctx.scale(0.94, grow + 0.13 * Math.sin(grow * Math.PI));
    oval(0, 0, 0.71, 0.21, "#3a313952");
    path(
      "M-.42 0L-.39 -.63C-.38 -1.12 .38 -1.12 .39 -.63L.42 0Z",
      "#99909a",
      ink,
      0.054,
    );
    path(
      "M-.34 -.04L-.32 -.63C-.32 -1.02 .26 -1.02 .28 -.63L.31 -.04Z",
      "#dad3c6",
      "#f9eccb",
      0.035,
    );
    oval(-0.02, -0.44, 0.125, 0.088, "#706777");
    for (let j = 0; j < 4; j++)
      oval(
        -0.19 + j * 0.11,
        -0.58 - 0.055 * Math.sin((j * Math.PI) / 3),
        0.044,
        0.057,
        "#706777",
        j * 0.32 - 0.48,
      );
    path("M-.54 -.13H.54L.59 .035H-.59Z", "#b4aaa3", ink);
    for (const k of [-1, 1]) {
      oval(0.46 * k, -0.1, 0.087, 0.22, "#6c925d", k * 0.71);
      for (let j = 0; j < 5; j++)
        oval(
          0.39 * k + 0.075 * Math.cos((j * tau) / 5),
          -0.12 + 0.075 * Math.sin((j * tau) / 5),
          0.06,
          0.06,
          k < 0 ? ivory : "#ffc2c1",
        );
      disc(0.39 * k, -0.12, 0.046, gold);
    }
    ctx.restore();
  }
  if (age >= 12 && age < 86) {
    const f = (age - 12) / 74,
      pulse = Math.sin(f * 31),
      s = Math.min(1, f * 6) * (1 - 0.35 * f * f);
    ctx.translate(
      0.63 * Math.sin(f * tau * 1.2),
      -1.16 - 1.95 * f - 3.7 * f * f - 0.08 * pulse,
    );
    ctx.scale(s, s);
    ctx.rotate(0.11 * Math.sin(f * 12));
    ctx.globalAlpha *= Math.min(1, (1 - f) * 5);
    halo(0, 0, 1.46, "#fff4b8");
    for (const k of [-1, 1]) {
      ctx.save();
      ctx.scale(k, 1);
      ctx.translate(0.31, 0.09);
      ctx.rotate(-0.45 - 0.5 * pulse);
      path(
        "M0 .18Q.25 -.45 1.14 -.54Q1.07 -.24 .8 -.12Q.92 -.1 1 -.14Q.88 .15 .58 .14Q.64 .21 .73 .22Q.33 .48 0 .18Z",
        "#fffdf1",
        "#ae927c",
      );
      path("M.1 .16Q.43 .04 .79 -.25M.17 .22L.59 .1", null, "#f6d7a5", 0.038);
      ctx.restore();
    }
    path(
      "M-.31 -.05Q-.59 .44 .09 .75Q.57 .94 .51 .49Q.32 .75 .29 .06Z",
      ivory,
      "#e1b993",
    );
    path(
      "M-.51 -.2L-.53 -.72L-.18 -.5Q0 -.55 .18 -.5L.53 -.72L.51 -.2C.73 .5 -.73 .5 -.51 -.2Z",
      fur,
      ivory,
      0.055,
    );
    oval(0, -0.15, 0.48, 0.32, "#fff8de44");
    for (const k of [-1, 1]) {
      ctx.save();
      ctx.scale(k, 1);
      path("M.12 -.09Q.22 .01 .32 -.11", null, ink, 0.052);
      oval(0.255, 0.06, 0.1, 0.052, "#ffb4ad");
      oval(0.24, 0.3, 0.12, 0.1, ivory);
      ctx.restore();
    }
    path("M-.05 0H.05L0 .06Z", ink);
    star(0, 0.41, 0.125, colors[affinity[c.skin]]);
    for (const [width, color] of [
      [0.098, "#f4aa41"],
      [0.052, "#fffad1"],
    ]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.ellipse(0, -0.91, 0.47, 0.112, -0.1, 0, tau);
      ctx.stroke();
    }
    star(0.4, -0.99, 0.105 + 0.035 * pulse, "#ffffff");
  }
  ctx.restore();
}

function tribute(s, me, u, sub) {
  const clock = s.showTick ?? s.t + sub;
  for (const c of s.cats) {
    const age = clock - c.fellAt;
    if (c.hp || !(age >= 0)) continue;
    if (age >= 69) {
      farewell(c, age, u);
      continue;
    }
    const f = age / 69,
      [x, y] = screen(c.x, c.y, 1);
    ctx.save();
    ctx.globalAlpha = Math.min(1, (1 - f) * 3);
    halo(x, y - u * f * 2, u * (1.6 + f), colors[affinity[c.skin]]);
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4 + f * 2,
        r = u * (0.35 + f * 2.15);
      const px = x + r * Math.cos(a),
        py = y + 0.53 * r * Math.sin(a) - f * u * (2 + (i % 4));
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(a + f * 4);
      if (i % 3) {
        ctx.fillStyle = i % 2 ? "#ffd4da" : "#fff4cc";
        ctx.beginPath();
        ctx.ellipse(0, 0, u * 0.08, u * 0.19, 0, 0, tau);
        ctx.fill();
      } else star(0, 0, u * 0.18, "#fff9d2");
      ctx.restore();
    }
    ctx.restore();
    farewell(c, age, u);
  }
  for (const c of s.cats) {
    const age = clock - c.killAt;
    if (!(age >= 0 && age < 55) || !c.hp) continue;
    const [x, y] = screen(c.x, c.y, 1),
      f = age / 55;
    ctx.save();
    ctx.globalAlpha = Math.min(1, 4 * (1 - f));
    for (let j = 0; j < 7; j++) {
      const a = (tau * j) / 7 + f * 1.4,
        r = u * (1 + 1.5 * f);
      star(
        x + r * Math.cos(a),
        y + 0.65 * r * Math.sin(a) - 1.6 * f * u,
        u * (0.09 + 0.12 * (1 - f)),
        "#ffe287",
      );
    }
    if (c.seat === me) {
      ctx.font = "bold 16px Georgia";
      ctx.textAlign = "center";
      ctx.strokeStyle = "#472438";
      ctx.lineWidth = 4;
      ctx.fillStyle = "#ffec98";
      const msg =
        "✦ " + (c.kills === 1 ? "Eliminação" : c.kills + " eliminações") + " ✦";
      const py = Math.max(26, y - u * 3.7 - 19 * f);
      ctx.strokeText(msg, x, py);
      ctx.fillText(msg, x, py);
    }
    ctx.restore();
  }
  if (s.mvp == null) return;
  const age = clock - s.t;
  if (age < 9 || age > 103) return;
  const c = s.cats[s.mvp],
    [x, y] = screen(c.x, c.y, 3.9),
    f = Math.min(1, (age - 9) / 18);
  const scale = 1 - (1 - f) ** 3 + Math.sin(f * Math.PI) * 0.28;
  ctx.save();
  ctx.translate(x, Math.max(67, y - 18 + 3 * Math.sin(age * 0.12)));
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.moveTo(-12, 20);
  ctx.lineTo(0, 35);
  ctx.lineTo(13, 20);
  ctx.bezierCurveTo(95, 18, 73, -30, 33, -26);
  ctx.bezierCurveTo(15, -42, -15, -42, -31, -26);
  ctx.bezierCurveTo(-77, -30, -91, 21, -12, 20);
  ctx.closePath();
  ctx.fillStyle = "#fff5cf";
  ctx.strokeStyle = "#512f38";
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#f6b944";
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.font = "bold italic 33px Georgia";
  ctx.fillStyle = "#b74b27";
  ctx.fillText("MVP", 0, 7);
  for (const side of [-1, 1]) star(side * 51, -5, 7, "#e69823");
  for (let j = 0; j < 12; j++) {
    const a = (j * tau) / 12 + 0.07 * age,
      r = 72 + 13 * Math.sin(age * 0.18 + j);
    star(r * Math.cos(a), r * 0.64 * Math.sin(a) - 6, 3 + (j % 4), "#ffe07a");
  }
  ctx.restore();
}
export function flourish(s, t, me, mouse, magic, sub = 0, lab = null) {
  const density = Math.min(
    1.65,
    devicePixelRatio || 1,
    Math.max(1, Math.sqrt(2400000 / (innerWidth * innerHeight))),
  );
  const width = Math.round(innerWidth * density),
    height = Math.round(innerHeight * density);
  if (layer.width !== width || layer.height !== height) {
    layer.width = width;
    layer.height = height;
    layer.style.width = innerWidth + "px";
    layer.style.height = innerHeight + "px";
    ctx.setTransform(width / innerWidth, 0, 0, height / innerHeight, 0, 0);
  }
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  const u = screen(1, 0)[0] - screen(0, 0)[0];
  if (s) {
    ctx.save();
    ctx.fillStyle = "rgba(29,44,115," + daylight(s.t).night * 0.34 + ")";
    ctx.fillRect(0, 0, innerWidth, innerHeight);
    ctx.restore();
    if (!s.practice && s.t >= 3300) {
      const [x, y] = screen(0, 0),
        r = u * safeRadius(s);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, innerWidth, innerHeight);
      ctx.moveTo(x + r, y);
      ctx.ellipse(x, y, r, r * 0.79, 0, 0, tau);
      ctx.fillStyle = "#63105278";
      ctx.fill("evenodd");
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.79, 0, 0, tau);
      ctx.shadowColor = "#ff3399";
      ctx.shadowBlur = 16;
      ctx.strokeStyle = "#ffcbe7";
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.setLineDash([9, 18]);
      ctx.lineDashOffset = -t * 48;
      ctx.strokeStyle = "#ff6da1";
      ctx.stroke();
      ctx.restore();
    }
    morningLight(t, daylight(s.t).night);
    const color = (team) =>
      team < 0 ? "#ffe39a" : team === s.cats[me].team ? "#45ffde" : "#ff685e";
    for (const [index, a] of s.shrines.entries()) {
      const [x, y] = screen(a.x, a.y),
        r = u * shrineRadius;
      if (x < -r || x > innerWidth + r || y < -r || y > innerHeight + r)
        continue;
      seal(x, y, r, a.contested ? "#fff" : color(a.owner), t * 0.4);
      const rune = sanctuaries[index];
      ctx.save();
      ctx.translate(x, y - r * 0.79);
      ctx.font = "bold 13px system-ui";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const title = a.contested ? "Em disputa" : rune.icon + " " + rune.label;
      const w = ctx.measureText(title).width + 20;
      ctx.fillStyle = "#262137ed";
      ctx.strokeStyle = color(a.owner);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -12, w, 24, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = rune.color;
      ctx.fillText(title, 0, 0);
      ctx.restore();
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
    const { night } = daylight(s.t);
    if (night > 0.04) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = night * 0.45;
      for (const cat of s.cats)
        if (cat.hp) halo(...screen(cat.x, cat.y), u * 3.3, "#ffcc77");
      for (let i = 0; i < 58; i++) {
        const [x, y] = screen(
          32 * Math.sin(i * 4.71 + 0.13 * i) + Math.sin(t + i),
          32 * Math.cos(i * 17.3) + Math.cos(t * 0.6 + i),
          1,
        );
        if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue;
        halo(x, y, 9 + 5 * Math.sin(t * 3 + i), "#ffe481");
        disc(x, y, 2, "#ffffd9");
      }
      ctx.restore();
    }
    sky(ctx, s, u, sub);
    drawItems(ctx, s, u);
    for (const e of s.effects) {
      if (e.extra || e.type === "echoRay" || e.ids?.[0] >= 12) continue;
      if (areas.includes(e.type) && e.type !== "sphere")
        paintField(e, u, e.total - e.life + sub);
      paintMagic(ctx, s, e, u, sub);
    }
    for (const p of s.shots) if (p.type !== "flask") projectile(ctx, p, u, t);
    accents(ctx, s, u, sub);
    drawNew(ctx, s, u, t, sub, screen, timeSource);
    edgeWarnings(s, me);
    for (const cat of s.cats) {
      const [x, y] = screen(
        cat.x,
        cat.y,
        1 +
          grabHeight(cat, sub) +
          leapHeight(cat.leap) +
          (cat.lift ? liftHeight(cat.lift, cat.twister, cat.uppercut) : 0),
      );
      if (cat.hiddenGhost) continue;
      contactArt(cat, x, y, u, s.showTick ?? s.t + sub, me);
      if (!cat.hp) continue;
      if (cat.reactionTime || cat.healTime) {
        ctx.save();
        ctx.font = "bold 15px system-ui";
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#142439";
        ctx.textAlign = "center";
        const healing = cat.healTime > 0,
          life = healing ? cat.healTime / 24 : cat.reactionTime / 40;
        const label = healing ? "+" + cat.healAmount : cat.reaction;
        ctx.globalAlpha = Math.min(1, life * 3);
        ctx.fillStyle = healing ? "#8effba" : "#ffef98";
        const yy = y - u * (3.55 - life);
        ctx.strokeText(label, x, yy);
        ctx.fillText(label, x, yy);
        ctx.restore();
      }
      if (cat.windup && cat.skin !== 9) {
        const a = 1 - cat.windup / cat.prepare;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1, (screen(0, 1)[1] - screen(0, 0)[1]) / u);
        ctx.rotate(Math.PI / 2 - cat.strikeAngle);
        ctx.strokeStyle = cat.glow;
        ctx.lineCap = "round";
        for (const sign of [-1, 1]) {
          ctx.beginPath();
          const end = sign * meleeHalfAngle;
          ctx.arc(0, 0, reachFor(cat.skin) * u, end, end * (1 - a), sign > 0);
          ctx.lineWidth = 3 + 4 * a;
          ctx.globalAlpha = 0.27 + a * 0.35;
          ctx.stroke();
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = "#fffadd";
          ctx.stroke();
          ctx.strokeStyle = cat.glow;
        }
        ctx.restore();
      }
      if (cat.casting) halo(x, y - u, cat.casting * 1.8, cat.glow);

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
    if (c.hp && s.t - c.missAt < 30) {
      const [mx, my] = screen(c.x, c.y, 2);
      ctx.save();
      ctx.globalAlpha = Math.min(1, (30 - s.t + c.missAt) / 10);
      ctx.font = "bold 16px system-ui";
      ctx.strokeStyle = "#362337";
      ctx.lineWidth = 4;
      ctx.fillStyle = "#ffefd0";
      ctx.strokeText("Errou", mx + u, my);
      ctx.fillText("Errou", mx + u, my);
      ctx.restore();
    }
    if (
      mouse &&
      c.hp &&
      !c.windup &&
      !c.leap &&
      !c.sandHold &&
      !c.sandCast &&
      !(c.skin === 12 && c.form) &&
      !s.end
    ) {
      const [x, y] = screen(c.x, c.y),
        ax = mouse.x - c.x,
        ay = mouse.y - c.y;
      const angle = Math.atan2(ax, ay),
        scale = c.buff === 2 ? 1.25 : 1;
      const ratio = (screen(0, 1)[1] - screen(0, 0)[1]) / u;
      const shape = delivery(magic, scale);
      if (magic.type === "sword" && c.chain === 2) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1, ratio);
        ctx.strokeStyle = "#ffda87ba";
        ctx.beginPath();
        ctx.arc(0, 0, u * spinFinishRadius, 0, tau);
        ctx.stroke();
        ctx.restore();
      } else if (
        ["bomb", "cage", "coffin", "sandstorm", "warp"].includes(magic.type)
      ) {
        const k = Math.max(1, Math.hypot(ax, ay) / 14),
          dest =
            magic.type === "warp"
              ? leapPoint(c, ax / k, ay / k, s)
              : aim(c.x, c.y, ax, ay);
        ctx.save();
        ctx.translate(...screen(dest.x, dest.y));
        ctx.scale(1, ratio);
        ctx.strokeStyle = magic.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(
          0,
          0,
          u *
            { bomb: 4, cage: 3.75, coffin: 3.7, sandstorm: 5.2, warp: 0.7 }[
              magic.type
            ],
          0,
          tau,
        );
        ctx.stroke();
        ctx.restore();
      } else if (magic.type === "dash") {
        const length = clearDistance(s, c, angle, airDistance);
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(u, u * ratio);
        ctx.rotate(Math.PI / 2 - angle);
        ctx.strokeStyle = magic.color;
        ctx.lineWidth = 0.1;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(length, 0);
        ctx.stroke();
        ctx.strokeStyle = "#fff9da";
        ctx.beginPath();
        ctx.moveTo(length - 0.56, -0.36);
        ctx.lineTo(length, 0);
        ctx.lineTo(length - 0.56, 0.36);
        ctx.stroke();
        ctx.restore();
      } else if (["leap", "whirlwind", "windride"].includes(magic.type)) {
        const dest = magic.type === "leap" ? leapPoint(c, ax, ay, s) : c;
        const [px, py] = screen(dest.x, dest.y);
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(1, ratio);
        ctx.rotate(Math.PI / 2 - angle);
        ctx.beginPath();
        if (magic.type === "leap") ctx.arc(0, 0, 4.1 * u, 0, tau);
        else if (magic.type === "windride") ctx.arc(0, 0, 2.3 * u, 0, tau);
        else ctx.arc(0, 0, magic.range * u, 0, tau);
        if (magic.type === "leap") {
          ctx.fillStyle = "#94dbff31";
          ctx.fill();
          ctx.moveTo(-0.27 * u, 0);
          ctx.lineTo(0.27 * u, 0);
          ctx.moveTo(0, -0.27 * u);
          ctx.lineTo(0, 0.27 * u);
        }
        if (magic.type === "windride") {
          ctx.moveTo(2.9 * u, -0.4 * u);
          ctx.lineTo(3.5 * u, 0);
          ctx.lineTo(2.9 * u, 0.4 * u);
        }
        ctx.strokeStyle = "#def8ff";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      } else if (
        ["crush", "claw", "sword"].includes(magic.type) &&
        !c.whirl &&
        !c.aerial
      ) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1, ratio);
        ctx.rotate(Math.PI / 2 - angle);
        ctx.beginPath();
        ctx.arc(
          0,
          0,
          reachFor(c.skin) * u,
          c.skin === 5 ? -Math.PI : -meleeHalfAngle,
          c.skin === 5 ? Math.PI : meleeHalfAngle,
        );
        ctx.strokeStyle = magic.type === "claw" ? "#ff6485aa" : "#ffd268af";
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.lineWidth = 1.2;
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.arc(
          0,
          0,
          coreFor(c.skin) * u,
          c.skin === 5 ? -Math.PI : -meleeHalfAngle,
          c.skin === 5 ? Math.PI : meleeHalfAngle,
        );
        ctx.stroke();
        if (!c.pounceCD && !c.snare && !c.dodge && !c.glide && !c.push) {
          const reach = clearDistance(s, c, angle, pounceRange[c.skin]);
          const meleeReach = reachFor(c.skin);
          if (reach > meleeReach) {
            const tone = magic.type === "claw" ? "#ff96ad" : "#ffda87";
            for (let j = 0; j < 3; j++) {
              const d = (meleeReach + ((reach - meleeReach) * (j + 1)) / 3) * u;
              star(d, 0, j === 2 ? 6 : 2.5, tone);
            }
          }
        }
        ctx.restore();
      } else if (["chargeUp", "tempo"].includes(magic.type)) {
        const [px, py] = screen(c.x, c.y);
        star(px, py - u * 2.65, u * 0.28, magic.color);
      } else if (
        magic.type === "reel" ||
        magic.type === "bubble" ||
        magic.type === "fountain"
      ) {
        const well = magic.type === "fountain",
          point = well
            ? c
            : aim(c.x, c.y, ax, ay, magic.type === "reel" ? 1 : scale);
        const [px, py] = screen(point.x, point.y),
          r = magic.type === "reel" ? 5 * u : (well ? 4.6 : 4.5) * scale * u;
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(px, py, r, r * ratio, 0, 0, tau);
        ctx.fillStyle = magic.type === "reel" ? "#ffb6cf2a" : "#55dcff2a";
        ctx.fill();
        ctx.strokeStyle = magic.type === "reel" ? magic.color : "#bcf3ff";
        ctx.lineWidth = 2;
        ctx.stroke();
        star(px, py, 7, "#e6ffff");
        ctx.restore();
      } else if (magic.type === "mark" || magic.type === "snowball") {
        const target = s.cats[mouse.id];
        if (target) {
          const [px, py] = screen(target.x, target.y),
            tone =
              magic.type === "snowball" || canMark(s, c, target, magic.range)
                ? magic.color
                : "#ff765d";
          ctx.save();
          ctx.strokeStyle = tone;
          ctx.lineWidth = 2.3;
          ctx.shadowBlur = 7;
          ctx.shadowColor = tone;
          for (let i = 0; i < 3; i++) {
            const a = t * 2 + (i * tau) / 3;
            ctx.beginPath();
            ctx.ellipse(px, py, u, u * 0.58, 0, a, a + 1.42);
            ctx.stroke();
          }
          star(px, py - u * (3.4 + 0.1 * Math.sin(t * 5)), u * 0.28, tone);
          ctx.restore();
        }
      } else if (magic.type === "aurora") {
        for (const ally of s.cats)
          if (ally.hp && ally.team === c.team) {
            const [px, py] = screen(ally.x, ally.y);
            star(px, py - u * 2.8, u * 0.25, "#ffe699");
          }
      } else if (areas.includes(magic.type) && !shape.sphere) {
        const dest = aim(c.x, c.y, ax, ay, scale);
        paintField(
          {
            ...dest,
            type: magic.type,
            color: magic.color,
            size: 4.5 * scale,
            angle,
          },
          u,
          18,
          true,
        );
      } else if (magic.type === "wall" || magic.type === "firewall") {
        const w = wallShape(c, angle, magic.ids.length, scale);
        if (magic.type === "firewall") w.size = 3.65 * scale;
        ctx.save();
        ctx.translate(...screen(w.x, w.y));
        ctx.scale(u, u * ratio);
        ctx.rotate(-angle);
        ctx.fillStyle = magic.color + "40";
        const edge = magic.type === "firewall" ? bandMargin : bodyRadius;
        ctx.beginPath();
        ctx.roundRect(
          -w.size - edge,
          -wallDepth - edge,
          2 * (w.size + edge),
          2 * (wallDepth + edge),
          edge,
        );
        ctx.fill();
        ctx.strokeStyle = "#fff1b5";
        ctx.lineWidth = 0.045;
        ctx.beginPath();
        ctx.moveTo(-w.size, 0);
        ctx.lineTo(w.size, 0);
        ctx.stroke();
        for (const k of [-1, 0, 1]) {
          ctx.beginPath();
          ctx.moveTo(k * w.size, -0.18);
          ctx.lineTo(k * w.size + 0.1, 0);
          ctx.lineTo(k * w.size, 0.18);
          ctx.lineTo(k * w.size - 0.1, 0);
          ctx.closePath();
          ctx.fillStyle = "#fff2b9";
          ctx.fill();
        }
        ctx.restore();
      } else {
        for (const offset of ["shards", "tornado"].includes(magic.type)
          ? fanAngles
          : [0]) {
          const a = angle + offset;
          const range = clearDistance(
            s,
            c,
            a,
            magic.returnAfter ? magic.returnAfter * 0.53 * scale : shape.range,
          );
          ctx.save();
          ctx.translate(x, y);
          ctx.scale(u, u * ratio);
          ctx.rotate(Math.PI / 2 - a);
          const ink = ctx.createLinearGradient(0, 0, range || 0.01, 0);
          ink.addColorStop(0, magic.color + "00");
          ink.addColorStop(0.14, magic.color + "6e");
          ink.addColorStop(1, magic.color + "22");
          ctx.fillStyle = ink;
          ctx.strokeStyle = magic.color + "b9";
          ctx.lineWidth = 1.45 / u;
          ctx.beginPath();
          if (magic.type === "tsunami") {
            const w = waveWidth * scale + bandMargin;
            ctx.roundRect(
              0,
              -w,
              range + wallDepth + bandMargin,
              w * 2,
              bandMargin,
            );
            ctx.fill();
            ctx.stroke();
          } else if (shape.cone) {
            // The side condition in directedHit is d*sin(|angle|-halfCone) <= bodyRadius.
            ctx.moveTo(0, -bodyRadius / Math.cos(halfCone));
            for (let j = 0; j <= 80; j++) {
              const b = (j / 80 - 0.5) * Math.PI;
              const edge = Math.abs(b) - halfCone;
              const limit =
                edge > 0
                  ? Math.min(range + bodyRadius, bodyRadius / Math.sin(edge))
                  : range + bodyRadius;
              const reach = clearDistance(s, c, a - b, limit);
              ctx.lineTo(reach * Math.cos(b), reach * Math.sin(b));
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          } else {
            // Draw the spell core. The target contributes the remaining radius.
            const w =
              magic.basic && magic.type === "beam"
                ? shape.width - bodyRadius
                : shape.width;
            ctx.rect(0, -w, range, 2 * w);
            ctx.save();
            ctx.globalAlpha = 0.38;
            ctx.stroke();
            ctx.restore();
            ctx.fill();
            for (let i = 1 + ((t * 3) % 3); i < range; i += 3) {
              ctx.beginPath();
              ctx.moveTo(i - 0.32, -0.125);
              ctx.lineTo(i, 0);
              ctx.lineTo(i - 0.32, 0.125);
              ctx.stroke();
            }
          }
          ctx.restore();
          if (magic.basic && magic.type === "beam") {
            const ray = {
              ...shape,
              x: c.x,
              y: c.y,
              angle: a,
              size: range,
              team: c.team,
              heals: c.skin === 2,
              owner: c.seat,
            };
            for (const target of s.cats) {
              if (!beamContact(s, ray, target)) continue;
              const [px, py] = screen(target.x, target.y);
              const ink =
                target.team === c.team
                  ? "#8bffca"
                  : target.dodge
                    ? "#aaa6b4"
                    : target.guard
                      ? "#92efff"
                      : "#ffe583";
              ctx.save();
              ctx.translate(px, py);
              ctx.scale(1, ratio);
              for (let j = 0; j < 4; j++) {
                const start = (j * tau) / 4 + t * 0.7;
                ctx.beginPath();
                ctx.arc(0, 0, u * 1.04, start, start + 1.04);
                ctx.strokeStyle = "#57354b99";
                ctx.lineWidth = 5;
                ctx.stroke();
                ctx.strokeStyle = ink;
                ctx.lineWidth = 2.5;
                ctx.stroke();
                star(
                  u * 1.04 * Math.cos(start),
                  u * 1.04 * Math.sin(start),
                  4,
                  ink,
                );
              }
              ctx.restore();
            }
          }
        }
        star(...screen(mouse.x, mouse.y), 8, magic.color);
      }
    }
  }
  if (lab) collisionArt(lab);
  const season = seasonAt(s?.t || 0, s?.opening);
  cherryWind(ctx, t, !s, season);
  for (let i = 0; s && season !== 0 && i < 32; i++) {
    const x = ((i * 0.618 + t * 0.019) % 1) * innerWidth + Math.sin(i + t) * 30,
      y = ((i * 0.374 + t * 0.042) % 1) * innerHeight;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(i + t * 1.7);
    ctx.fillStyle = [
      ["#ffd3e4dc", "#fff9eec9"],
      ["#ffcf68bd", "#fff0aeaa"],
      ["#e95323dc", "#ffae37ed"],
      ["#e3fefff5", "#ffffffd9"],
    ][season][i % 2];
    ctx.beginPath();
    if (season === 3) ctx.arc(0, 0, 1.4 + (i % 3), 0, tau);
    else if (season === 2) {
      ctx.moveTo(-7, 0);
      ctx.quadraticCurveTo(2, -8, 7, 0);
      ctx.quadraticCurveTo(0, 7, -7, 0);
    } else ctx.ellipse(0, 0, 2, 5, 0, 0, tau);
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
    if (
      !s &&
      Math.abs(x - innerWidth * (innerWidth < innerHeight ? 0.5 : 0.6975)) <
        innerHeight * 0.26
    )
      continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.6 * Math.sin(t * 1.1 + i) + i * 0.8);
    for (const k of [-1, 1]) {
      ctx.save();
      ctx.scale(k * (0.14 + 0.86 * Math.abs(Math.sin(t * 6 + i))), 1);
      ctx.fillStyle = "#37283d";
      ctx.fill(wing);
      ctx.fillStyle = i % 2 ? "#68ced5" : "#f59a46";
      ctx.fill(wingInk);
      disc(7, -4, 1, "#fff5cd");
      ctx.restore();
    }
    ctx.restore();
  }
  const player = s?.cats[me];
  if (player?.hp && player.blind) {
    const [x, y] = screen(player.x, player.y, 1);
    const shade = ctx.createRadialGradient(x, y, u * 2, x, y, u * 5.5);
    shade.addColorStop(0, "#37285c00");
    shade.addColorStop(0.7, "#201c3eda");
    shade.addColorStop(1, "#15142afc");
    ctx.save();
    ctx.globalAlpha *= Math.min(1, player.blind / 16);
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, innerWidth, innerHeight);
    ctx.restore();
  }
  if (s) tribute(s, me, u, sub);
}
