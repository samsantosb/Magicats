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
  leapPoint,
  liftHeight,
  leapHeight,
  beamTicks,
  meteorWarning,
  airDistance,
  canMark,
  beamContact,
  waveWidth,
  bandMargin,
  meleeCore,
  meleeReach,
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
  const duration = cat.impactHeavy ? 21 : cat.impactKind === "beam" ? 10 : 16;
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
      u * (cat.impactHeavy ? 1.85 : cat.impactKind === "beam" ? 0.95 : 1.32);
    ctx.save();
    if (hurt) {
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
    ctx.translate(cx, cy);
    ctx.globalAlpha = (1 - f) ** 0.72;
    halo(0, 0, r * (1.25 + f), tone);
    ctx.rotate(angle);
    const blade = cat.impactKind === "slash",
      claws = cat.impactKind === "claw",
      stone = cat.impactKind === "stone";
    if (stone || cat.impactHeavy || cat.impactKind === "beam") {
      ctx.beginPath();
      ctx.arc(0, 0, r * (0.28 + ease), 0, tau);
      ctx.strokeStyle = tone;
      ctx.lineWidth = r * 0.15 * (1 - f);
      ctx.stroke();
      ctx.strokeStyle = light;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    for (let j = 0; j < (cat.impactHeavy ? 13 : 8); j++) {
      const d = r * (0.28 + ease * (0.78 + (j % 3) * 0.24));
      ctx.save();
      ctx.rotate(j * 2.4 + 0.24 * f);
      ctx.translate(d, 0);
      ctx.fillStyle = j % 2 ? tone : light;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (stone || cat.impactSkin === 8) {
        ctx.moveTo(-r * 0.38, 0);
        ctx.lineTo(-r * 0.12, -r * 0.14);
        ctx.lineTo(r * 0.08, 0);
        ctx.lineTo(-r * 0.09, r * 0.07);
      } else {
        ctx.moveTo(-r * 0.51, 0);
        ctx.quadraticCurveTo(-r * 0.24, -r * 0.21, 0, 0);
        ctx.quadraticCurveTo(-r * 0.22, r * 0.05, -r * 0.51, 0);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
      ctx.restore();
    }
    if (blade || claws) {
      ctx.save();
      ctx.rotate((cat.impactSwing % 2 ? 1 : -1) * (0.7 + ease * 0.38));
      const span = r * (0.7 + ease * 0.87);
      for (let j = claws ? -1 : 0; j <= (claws ? 1 : 0); j++) {
        const h = j * r * 0.34 + (ease - 0.5) * r * 0.54;
        ctx.beginPath();
        ctx.moveTo(-span, h + r * 0.38);
        ctx.quadraticCurveTo(0, h - r * 0.76, span, h + 0.12 * r);
        ctx.quadraticCurveTo(
          0,
          h - r * (claws ? 0.32 : 0.06),
          -span,
          h + r * 0.38,
        );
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
    star(0, 0, r * 0.64 * (1 - f), "#fffff4");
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
    const p = dt / (n.periodic ? 33 : 53),
      mine = n.source === me;
    if (p >= 1) continue;
    const side = x > innerWidth - 203 ? -1 : 1;
    const lane = n.seq % 3;
    const size = n.periodic ? 16 : (mine ? 31 : 24) + (n.heavy ? 7 : 0);
    const pop = 1 + 0.33 * Math.sin(Math.PI * Math.min(1, dt / 12));
    const xx =
      x + side * (Math.max(40, 1.3 * u) + Math.min(1, p * 4) * 42 + lane * 39);
    const yy = Math.max(28, y + 10 - 65 * Math.sqrt(p) - lane * 6);

    ctx.save();
    ctx.translate(xx, yy);
    ctx.transform(pop, 0, -0.15, pop, 0, 0);
    ctx.globalAlpha = Math.min(1, (1 - p) * 4);
    ctx.font = "1000 " + size + "px Arial, sans-serif";
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = "#361728";
    ctx.shadowColor = "#281726aa";
    ctx.shadowOffsetY = 3;
    const digits = String(n.amount);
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
  if (block >= 0 && block < 30) {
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
    disc(p, shotRadius(p.type), p.basic ? gold : "#ff9371");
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
        ? 27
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
      if (areas.includes(e.type) && e.type !== "sphere")
        paintField(e, u, e.total - e.life + sub);
      if (e.type === "rockAim") {
        const owner = s.cats[e.owner];
        if (!owner.hp) continue;
        const [x, y] = screen(e.x, e.y),
          length = clearDistance(
            s,
            { ...e, team: owner.team },
            e.angle,
            e.size,
          );
        const f = Math.min(1, (e.total - e.life + sub) / 24);
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(u, 0.79 * u);
        ctx.rotate(Math.PI / 2 - e.angle);
        ctx.fillStyle =
          owner.team === s.cats[me].team ? "#f8df9040" : "#ef624e54";
        ctx.fillRect(0, -2.1, length, 4.2);
        ctx.strokeStyle = "#fff3c5";
        ctx.lineWidth = 0.08;
        for (let j = 0; j < length - 1; j += 2.1) {
          const k = j + f;
          ctx.beginPath();
          ctx.moveTo(k, -0.52);
          ctx.lineTo(k + 0.35, 0);
          ctx.lineTo(k, 0.52);
          ctx.stroke();
        }
        ctx.restore();
        continue;
      }
      paintMagic(ctx, s, e, u, sub);
    }
    for (const p of s.shots) projectile(ctx, p, u, t);
    accents(ctx, s, u, sub);
    for (const cat of s.cats) {
      const [x, y] = screen(
        cat.x,
        cat.y,
        1 + leapHeight(cat.leap) + (cat.lift ? liftHeight(cat.lift) : 0),
      );
      contactArt(cat, x, y, u, s.t + sub, me);
      // A long roll can carry a duelist beyond the viewport in one quarter second.
      if (
        cat.hp &&
        cat.seat !== me &&
        s.cats.length === 2 &&
        !s.practice &&
        (x < 0 || x > innerWidth || y < 0 || y > innerHeight)
      ) {
        const dx = x - innerWidth / 2,
          dy = y - innerHeight / 2;
        const k = Math.min(
          (innerWidth / 2 - 25) / Math.abs(dx),
          (innerHeight / 2 - 33) / Math.abs(dy),
        );
        ctx.save();
        ctx.translate(innerWidth / 2 + dx * k, innerHeight / 2 + dy * k);
        ctx.rotate(Math.atan2(dy, dx));
        ctx.beginPath();
        ctx.moveTo(13, 0);
        ctx.lineTo(-7, -9);
        ctx.lineTo(-3, 0);
        ctx.lineTo(-7, 9);
        ctx.closePath();
        ctx.strokeStyle = "#402038";
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.fillStyle = "#ff907b";
        ctx.fill();
        ctx.restore();
      }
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
      if (cat.windup) {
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
          ctx.arc(0, 0, meleeReach * u, end, end * (1 - a), sign > 0);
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
    if (mouse && c.hp && !c.windup && !c.leap && !s.end) {
      const [x, y] = screen(c.x, c.y),
        ax = mouse.x - c.x,
        ay = mouse.y - c.y;
      const angle = Math.atan2(ax, ay),
        scale = c.buff === 2 ? 1.25 : 1;
      const ratio = (screen(0, 1)[1] - screen(0, 0)[1]) / u;
      const shape = delivery(magic, scale);
      if (magic.type === "dash") {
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
      } else if (["leap", "mirror", "windride"].includes(magic.type)) {
        const dest = magic.type === "leap" ? leapPoint(c, ax, ay, s) : c;
        const [px, py] = screen(dest.x, dest.y);
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(1, ratio);
        ctx.rotate(Math.PI / 2 - angle);
        ctx.beginPath();
        if (magic.type === "leap") ctx.arc(0, 0, 4.1 * u, 0, tau);
        else if (magic.type === "windride") ctx.arc(0, 0, 2.3 * u, 0, tau);
        else ctx.arc(0, 0, 2 * u, -Math.PI / 3, Math.PI / 3);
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
      } else if (["crush", "claw", "sword"].includes(magic.type)) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1, ratio);
        ctx.rotate(Math.PI / 2 - angle);
        ctx.beginPath();
        ctx.arc(
          0,
          0,
          (c.matabi ? 6 : meleeReach) * u,
          -meleeHalfAngle,
          meleeHalfAngle,
        );
        ctx.strokeStyle = magic.type === "claw" ? "#ff6485aa" : "#ffd268af";
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.lineWidth = 1.2;
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.arc(0, 0, meleeCore * u, -meleeHalfAngle, meleeHalfAngle);
        ctx.stroke();
        if (
          !c.matabi &&
          !c.pounceCD &&
          !c.snare &&
          !c.dodge &&
          !c.glide &&
          !c.push
        ) {
          const reach = clearDistance(s, c, angle, pounceRange[c.skin]);
          if (reach > meleeReach) {
            const tone = magic.type === "claw" ? "#ff96ad" : "#ffda87";
            for (let j = 0; j < 3; j++) {
              const d = (meleeReach + ((reach - meleeReach) * (j + 1)) / 3) * u;
              star(d, 0, j === 2 ? 6 : 2.5, tone);
            }
          }
        }
        ctx.restore();
      } else if (magic.type === "bubble" || magic.type === "fountain") {
        const well = magic.type === "fountain",
          point = well ? c : aim(c.x, c.y, ax, ay, scale);
        const [px, py] = screen(point.x, point.y),
          r = (well ? 4.6 : 4.5) * scale * u;
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(px, py, r, r * ratio, 0, 0, tau);
        ctx.fillStyle = "#55dcff2a";
        ctx.fill();
        ctx.strokeStyle = "#bcf3ff";
        ctx.lineWidth = 2;
        ctx.stroke();
        star(px, py, 7, "#e6ffff");
        ctx.restore();
      } else if (magic.type === "mark") {
        const target = s.cats[mouse.id];
        if (target) {
          const [px, py] = screen(target.x, target.y),
            tone = canMark(s, c, target, magic.range) ? magic.color : "#ff765d";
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
}
