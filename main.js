import { delivery, clearDistance, walkable, steer } from "./geometry.js";
import { setupAudio, resetSounds, sounds } from "./audio";
import {
  seasons,
  seasonAt,
  seasonTicks,
  canMark,
  meleeCode,
  transformed,
  affinity,
  stab,
  safeRadius,
  builds,
  passives,
  ultimates,
  practice,
  charms,
} from "./sim";
import { setupMusic } from "./music";
import { flourish } from "./flourish";

import Peer from "peerjs";
import {
  heatLimit,
  lockTicks,
  locked,
  classes,
  elements,
  colors,
  modes,
  count,
  start,
  spell,
  combine,
  radius,
  Rollback,
} from "./sim";
import { preview, arena, draw, screen, track } from "./art";
const $ = (id) => document.getElementById(id);
let skin = 0,
  mode = 0,
  game,
  me = 0,
  destination,
  steering = false,
  pendingAim,
  queue = "",
  cast = 0,
  mouse,
  peer,
  host = false,
  links = [],
  players = [],
  running = false,
  code = "",
  finished = false;
const status = (m) => ($("msg").textContent = m);
let round = 0,
  votes = new Set(),
  pendingSince = 0;
function nextRound() {
  links.forEach((c) => c.send({ go: c.slot, round: round + 1 }));
  launch(
    players,
    players.map((_, i) => i),
    0,
  );
}
function voted(i) {
  votes.add(i);
  $("votes").textContent =
    votes.size + " de " + players.length + " querem revanche";
  if (host) {
    send({ voters: [...votes], round });
    if (votes.size === players.length && finished) nextRound();
  }
}
$("again").onclick = () => {
  if (!finished) return;
  if (!peer) return $("play").click();
  $("again").disabled = true;
  $("again").textContent = "Aguardando o grupo…";
  if (host) voted(0);
  else send({ again: true, round });
};
function results(s) {
  running = false;
  finished = true;
  const win = s.end === s.cats[me].team + 1;
  $("hud").hidden = true;
  $("result").hidden = false;
  $("outcome").textContent =
    s.end < 0 ? "Empate" : win ? "Vitória!" : "Derrota";
  $("crest").textContent = s.end < 0 ? "◇" : win ? "♛" : "☾";
  $("summary").textContent =
    modes[mode] +
    "　✦　" +
    Math.ceil(s.t / 60) +
    " s　✦　" +
    (peer ? "Sala " + code : "Treino");
  $("scores").replaceChildren();
  s.cats
    .map((c, i) => ({ ...c, i }))
    .sort((a, b) => b.hp - a.hp)
    .forEach((c) => {
      const row = document.createElement("div"),
        hp = document.createElement("b");
      row.textContent =
        (c.team + 1 === s.end ? "★ " : "") +
        (mode === 3 ? (c.team ? "B · " : "A · ") : "") +
        classes[c.skin][0] +
        " Mage" +
        (c.i === me ? " (você)" : "");
      hp.textContent = c.hp + " HP";
      row.append(hp);
      $("scores").append(row);
    });
  $("again").textContent = peer ? "Pedir revanche" : "Jogar de novo";
  $("again").disabled = false;
  $("again").focus();
  $("votes").textContent = peer
    ? votes.size + " de " + players.length + " querem revanche"
    : "";
}

function buttons(id, data, select) {
  data.forEach((item, i) => {
    let b = document.createElement("button");
    b.onclick = () => {
      if (peer) return;
      for (let x of $(id).children) x.classList.toggle("on", x === b);
      select(i);
    };
    if (id === "skins") {
      let [name, c, f] = item;
      b.title = name + " Mage";
      b.innerHTML =
        '<svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="29" fill="' +
        c +
        '"/><path d="M10 15L23 23Q30 20 37 23L50 15L49 39Q30 60 11 39Z" fill="' +
        f +
        '"/><path d="M21 31v5M39 31v5M29 38h2" stroke="#30253b" stroke-width="4" stroke-linecap="round"/><path d="M12 24L29 5L46 24Z" fill="' +
        c +
        '" stroke="#ffdd90" stroke-width="2"/><path d="M30 11l4 6-4 5-4-5" fill="#ffe391"/></svg>';
    } else b.textContent = item;
    $(id).append(b);
    if (!i) b.click();
  });
}
setupAudio($("audio"));
setupMusic($);
let held = 0;
function powers(id) {
  return classes[id][3]
    .map(
      (n, k) =>
        '<b style="color:' +
        colors[n] +
        '">' +
        (k + 1) +
        " · " +
        elements[n] +
        (affinity[id] === n ? " ✦" : "") +
        "</b>",
    )

    .join("");
}
buttons("skins", classes, (i) => {
  skin = i;
  preview(i);
  const b = builds[i],
    p = passives[i],
    u = ultimates[i];
  $("signature").textContent = u[0] + " · " + u[1] + " s";
  $("traits").innerHTML =
    u[2] +
    "<br><b>" +
    p[0] +
    "</b> · " +
    p[1] +
    "<p>" +
    b.hp +
    " HP　" +
    b.def +
    "% defesa　" +
    b.speed +
    "% ritmo　" +
    b.power +
    "% dano · ✦ " +
    elements[affinity[i]] +
    " +15%</p>";
  $("title").textContent = classes[i][0] + " Mage";
  $("powers").innerHTML = powers(i);
  $("recipes").textContent = [
    11, 22, 33, 44, 12, 13, 14, 23, 24, 34, 123, 111, 222, 333, 444,
  ]
    .filter(
      (code) =>
        [...String(code)].reduce((q, k) => combine(i, q, k), "") ===
        String(code),
    )
    .map((code) => code + " " + spell(i, code).name)
    .join(" · ");
  $("spellKeys").textContent = classes[i][3]
    .map((n, k) => k + 1 + " " + elements[n])
    .join(" · ");
});
buttons("modes", modes, (i) => (mode = i));
$("help").onclick = () => document.querySelector("dialog").showModal();
$("close").onclick = () => document.querySelector("dialog").close();
document.querySelectorAll(".exit").forEach((b) => (b.onclick = () => leave()));
function leave(reason = "") {
  $("result").hidden = true;
  round = 0;
  votes.clear();
  let p = peer;
  peer = null;
  p?.destroy();
  links = [];
  players = [];
  game = null;
  running = false;
  finished = false;
  host = false;
  me = 0;
  $("hud").hidden = $("room").hidden = true;
  $("lobby").hidden = $("training").hidden = $("online").hidden = false;
  preview(skin);
  status(reason);
}
function launch(skins, humans, index, training = false) {
  resetSounds();
  round++;
  votes.clear();
  pendingSince = 0;
  $("result").hidden = true;
  me = index;
  game = new Rollback(training ? practice(skin) : start(mode, skins), humans);
  arena(game.s, me);
  track(game.s);
  $("radar").dataset.pickups = "";
  $("radar").innerHTML = skins.map(() => "<i></i>").join("");

  held = 0;
  $("reset").hidden = !training;
  queue = "";
  cast = 0;
  mouse = null;
  destination = pendingAim = null;
  steering = false;
  finished = false;
  running = true;
  last = performance.now();
  acc = 0;
  $("hud").hidden = false;
  $("lobby").hidden = true;
  $("keys").innerHTML = powers(skins[me]);
  $("bars").innerHTML = skins
    .map(
      () =>
        '<div class="bar"><small></small><span></span><div><i></i></div></div>',
    )
    .join("");
}
$("dummy").onclick = $("reset").onclick = () => launch([skin, 0], [0], 0, true);
$("play").onclick = () =>
  launch(
    Array.from({ length: count(mode) }, (_, i) => (skin + i) % classes.length),
    [0],
    0,
  );
function send(m, skip) {
  links.forEach((c) => {
    if (c !== skip && c.open) c.send(m);
  });
}
function room() {
  $("training").hidden = $("online").hidden = true;
  $("room").hidden = false;
  $("begin").hidden = !host;
  $("code").textContent = "SALA " + code + " · " + modes[mode];
  $("members").textContent =
    players
      .map((n, i) => (mode === 3 ? (i % 2 ? "B " : "A ") : "") + classes[n][0])
      .join(" • ") +
    " (" +
    players.length +
    "/" +
    count(mode) +
    ")";
  $("begin").disabled = players.length !== count(mode);
  status(
    host ? "Compartilhe o código com os amigos." : "Aguardando o anfitrião…",
  );
}
function listen(c, p) {
  c.on("open", () => {
    if (peer !== p) return;
    if (host && (game || links.length >= count(mode) - 1)) {
      c.send({ full: true });
      setTimeout(() => c.close(), 500);
      return;
    }
    links.push(c);
    if (!host) c.send({ skin });
  });
  c.on("data", (m) => {
    if (p !== peer || !links.includes(c) || !m) return;
    if (m.round === round && game) {
      if (host && m.again) {
        voted(c.slot);
        return;
      }
      if (!host && m.voters) {
        votes = new Set(m.voters);
        $("votes").textContent =
          votes.size + " de " + players.length + " querem revanche";
        return;
      }
    }
    if (
      host &&
      !game &&
      Number.isInteger(m.skin) &&
      classes[m.skin] &&
      !c.slot
    ) {
      c.slot = players.length;
      players.push(m.skin);
      room();
      send({ players, mode });
    } else if (!host && m.full) leave("Sala cheia ou em jogo.");
    else if (!host && !game && m.players) {
      players = m.players;
      mode = m.mode;
      [...$("modes").children].forEach((b, i) =>
        b.classList.toggle("on", i === mode),
      );
      room();
    } else if (!host && (!game || finished) && m.go && m.round === round + 1)
      launch(
        players,
        players.map((_, i) => i),
        m.go,
      );
    else if (game && m.round === round && Number.isInteger(m.t)) {
      const i = host ? c.slot : m.i;
      if (host) send({ round, t: m.t, i, v: m.v }, c);
      game.put(m.t, i, m.v);
    }
  });
  c.on("close", () => {
    if (peer === p && links.includes(c))
      leave("Um jogador saiu. Sala encerrada.");
  });
  c.on("error", () => {
    if (peer === p) leave("Falha na conexão entre jogadores.");
  });
}
function connect(create) {
  if (peer) return;
  code = create
    ? crypto
        .getRandomValues(new Uint32Array(1))[0]
        .toString(36)
        .toUpperCase()
        .padStart(6, "0")
        .slice(-6)
    : $("pin").value.trim().toUpperCase();
  if (!code) return;
  if (!/^[A-Z0-9]{6}$/.test(code))
    return status("Use o código de seis caracteres.");
  host = create;
  status("Conectando…");
  $("training").hidden = $("online").hidden = true;
  let id = "magicats-sam-v9-" + code,
    p = (peer = create ? new Peer(id) : new Peer());
  p.on("error", () => {
    if (peer === p)
      leave("Não foi possível conectar. Confira a rede e o código.");
  });
  p.on("connection", (c) => {
    if (create && peer === p) listen(c, p);
    else c.close();
  });
  p.on("open", () => {
    if (peer !== p) return;
    if (create) {
      players = [skin];
      room();
    } else listen(p.connect(id, { reliable: true }), p);
  });
  setTimeout(() => {
    if (peer === p && !players.length)
      leave("Conexão expirou. Tente novamente.");
  }, 15000);
}
$("create").onclick = () => connect(true);
$("join").onclick = () => {
  $("pin").value = "";
  $("joinBox").showModal();
};
$("enter").onsubmit = (e) => {
  e.preventDefault();
  $("joinBox").close();
  connect(false);
};
$("cancel").onclick = () => $("joinBox").close();
$("begin").onclick = () => {
  if (!host || players.length !== count(mode)) return;
  nextRound();
};
onkeydown = (e) => {
  if (document.querySelector("dialog[open]")) return;
  if (finished && e.code === "Escape") return leave();
  if (!running || e.repeat) return;
  if (e.code === "KeyQ") requestSpell(1, "KeyQ");
  if (e.code === "KeyE") requestSpell(-1);
  if (e.code === "KeyS") {
    destination = null;
    steering = false;
  }
  if (/^[1-4]$/.test(e.key)) {
    held = 0;
    if (!locked(game.s.cats[me], e.key)) queue = combine(skin, queue, e.key);
  }
  if (e.code === "KeyC") {
    cast = 0;
    pendingAim = null;
    queue = "";
    held = 0;
  }
  if (e.code === "Space") {
    held = 0;
    if (
      !game.s.cats[me].ultimate &&
      !game.s.cats[me].armor &&
      !game.s.cats[me].form
    ) {
      cast = 10;
      pendingAim = spellTarget();
    }
    e.preventDefault();
  }
  if (e.code === "Escape") leave();
};
let channel;
function world() {
  if (!mouse) return { x: 0, y: 0 };
  const [x, y] = screen(0, 0),
    dx = (mouse[0] - x) / (screen(1, 0)[0] - x),
    dy = (mouse[1] - y) / (screen(0, 1)[1] - y);
  return { x: dx, y: dy };
}
// A cursor over a visible model refers to its feet on the ground plane.
// Movement deliberately ignores this correction.
function spellTarget() {
  const ground = world();
  if (!mouse) return ground;
  const s = game.s,
    u = screen(1, 0)[0] - screen(0, 0)[0];
  let best = 1,
    point = ground;
  for (const cat of s.cats) {
    if (!cat.hp || cat.team === s.cats[me].team) continue;
    const [x, y] = screen(cat.x, cat.y, 1.25);
    const score =
      ((mouse[0] - x) / (0.82 * u)) ** 2 + ((mouse[1] - y) / (1.05 * u)) ** 2;
    if (score < best) {
      best = score;
      point = { x: cat.x, y: cat.y, id: s.cats.indexOf(cat) };
    }
  }
  return point;
}
function move(onMap = false) {
  let { x, y } = world();
  if (onMap) {
    const rect = $("radar").getBoundingClientRect();
    x = (((mouse[0] - rect.left) / rect.width - 0.5) * radius) / 0.47;
    y = (((mouse[1] - rect.top) / rect.height - 0.5) * radius) / 0.47;
  }
  const d = Math.max(1, Math.hypot(x, y) / radius);
  destination = walkable({ x: x / d, y: y / d });
}
function requestSpell(sign, source) {
  const c = game.s.cats[me],
    cmd = Number(queue || builds[skin].basic);
  if (c.armor && source === "mouse") {
    if (!cast) {
      cast = held = meleeCode;
      pendingAim = spellTarget();
      channel = source;
    }
    return;
  }
  if (c.cd > 10 || c.freeze > 10 || locked(c, cmd) || cast) return;
  const magic = spell(skin, sign * cmd);
  const point = spellTarget();
  if (
    magic.type === "mark" &&
    !canMark(game.s, c, game.s.cats[point.id], magic.range)
  )
    return;
  cast = sign * cmd;
  pendingAim = point;
  channel = source;
  held =
    sign > 0 &&
    ["cone", "beam", "steam", "gust"].includes(spell(skin, cast).type)
      ? cast
      : 0;
  queue = "";
}
onkeyup = (e) => {
  if (channel === e.code) held = 0;
};
onblur = () => {
  destination = pendingAim = null;
  steering = false;
  held = cast = 0;
};
onpointerup = (e) => {
  if (e.button === 2) steering = false;
  if (e.button === 0 && channel === "mouse") held = 0;
};
onpointermove = (e) => {
  mouse = [e.clientX, e.clientY];
  if (steering && !(e.buttons & 2)) steering = false;
};
$("hud").oncontextmenu = (e) => e.preventDefault();
$("hud").onpointerdown = (e) => {
  if (!running || e.target.closest("button")) return;
  mouse = [e.clientX, e.clientY];
  if (e.button === 2) {
    const onMap = !!e.target.closest("#radar");
    steering = onMap ? false : performance.now() + 120;
    move(onMap);
  }
  if (e.button === 0) requestSpell(1, "mouse");
};
function tick() {
  let { s } = game,
    t = s.t,
    c = s.cats[me];
  if (s.end) {
    if (Math.min(...game.last) >= t - 1) {
      results(s);
    }
    if (!finished) {
      pendingSince ||= performance.now();
      if (performance.now() - pendingSince > 12000)
        leave("Conexão interrompida ao confirmar o resultado.");
    }
    return;
  }
  pendingSince = 0;
  if (!game.frames.get(t)?.[me]) {
    const following = steering && performance.now() >= steering;
    if (following) move();
    const dx = destination ? destination.x - c.x : 0,
      dy = destination ? destination.y - c.y : 0,
      d = Math.hypot(dx, dy);
    if (d < (following ? 0.63 : 0.12)) destination = null;
    const fire = cast && !c.freeze && (cast === 10 || c.cd <= 1);
    const target = fire
      ? pendingAim
      : held || (c.skin === 6 && c.form)
        ? spellTarget()
        : world();
    const v = [
      ...(destination ? steer(c, dx, dy, s.cats) : [0, 0]),
      target.x - c.x,
      target.y - c.y,
      fire ? cast : cast ? 0 : held,
    ];
    if (fire && target.id !== undefined && [12, 21, 24, 42].includes(cast))
      v.push(target.id);
    if (fire) {
      cast = 0;
      pendingAim = null;
    }
    game.put(t, me, v);
    send({ round, t, i: me, v });
  }
  game.advance();
}
let lastHud,
  lastQueue,
  hudTime = 0;
function hud(s, now) {
  const update =
    lastHud !== game || lastQueue !== queue || now - hudTime >= 48 || s.end;
  if (update) {
    lastHud = game;
    lastQueue = queue;
    hudTime = now;
  }

  const c = s.cats[me];
  if (update) {
    $("clock").textContent = finished
      ? (s.end < 0 ? "Empate" : s.end === c.team + 1 ? "Vitória!" : "Derrota") +
        " · Sair para voltar"
      : s.t - Math.min(...game.last) > 89
        ? "Aguardando rede…"
        : modes[mode] + "　" + Math.ceil((5400 - s.t) / 60) + "s";
    if (s.end && !finished) $("clock").textContent = "Confirmando resultado…";
    const u = ultimates[c.skin],
      b = builds[c.skin];
    const index = seasonAt(s.t),
      [season, ids, tone] = seasons[index],
      next = Math.ceil((seasonTicks - (s.t % seasonTicks)) / 60);
    $("season").style.color = tone;
    $("season").textContent = season + " · " + next + "s";
    $("seasonEffect").textContent =
      next <= 4 && (index !== 3 || s.practice)
        ? "Em breve · " + seasons[(index + 1) % 4][0]
        : ids.map((id) => elements[id]).join(" · ") + " +12%";
    $("life").max = c.max;
    $("life").value = c.hp;
    $("vital").textContent = classes[c.skin][0] + " · " + c.hp + " / " + c.max;
    $("ult").textContent =
      "ESPAÇO　" +
      u[0] +
      "　" +
      (c.ultimate ? Math.ceil(c.ultimate / 60) + " s" : "PRONTA");
    $("ult").style.color = c.ultimate ? "#bdc4c7" : u[3];
    $("quick").textContent =
      "11 " +
      spell(c.skin, 11).name +
      "　·　123 " +
      spell(c.skin, 123).name +
      "　·　111 " +
      spell(c.skin, 111).name;
    if (c.armor || c.form) {
      $("ult").textContent =
        u[0] +
        "　" +
        (c.armor
          ? "◆ " + c.armor + " / 90"
          : (Math.ceil(c.form / 6) / 10).toFixed(1) + "s");
      $("ult").style.color = u[3];
      $("quick").textContent = [
        "+6 HP/s · Água e raio +25%",
        "Queimadura · Defesa −20%",
        "Roubo de vida 35% · Recarga −70%",
        "Ataque −5 HP · Dano +45%",
        "Rajadas · Ar e raio +25%",
        "Clique esquerdo · Esmagar　Q · Magia",
        "Siga com a mira · Dreno 40%",
      ][c.skin];
    }
    const warning = s.cats
      .filter((b) => b.form && b.hp && [0, 1, 4].includes(b.skin))
      .map((b) => ultimates[b.skin][0] + " " + Math.ceil(b.form / 60) + "s")
      .join(" · ");
    $("notice").textContent = warning
      ? warning
      : c.buffTime
        ? charms[c.buff][1] + " · " + Math.ceil(c.buffTime / 60) + " s"
        : c.haste
          ? "Velocidade ↑"
          : s.items
              .map(
                (d) =>
                  charms[d.kind][0] +
                  (d.ready > s.t ? " surgindo" : " no mapa"),
              )
              .join(" · ");
    if (!s.practice) {
      const moon = s.items.find((d) => d.kind === 7);
      if (moon)
        $("notice").textContent =
          moon.ready > s.t
            ? "☾ Lua cheia no centro em " +
              Math.ceil((moon.ready - s.t) / 60) +
              "s"
            : "☾ Relíquia no centro · restaura recargas";
      if (c.moon)
        $("notice").textContent = "☾ Lua cheia · recargas restauradas";
      if (s.t >= 3300 && s.t < 3600)
        $("notice").textContent =
          "Arena fecha em " + Math.ceil((3600 - s.t) / 60) + "s";
      if (s.t >= 3600)
        $("notice").textContent =
          Math.hypot(c.x, c.y) > safeRadius(s)
            ? "⚠ Volte para o centro!"
            : "O círculo está fechando";
      $("radar").style.setProperty(
        "--safe",
        (94 * safeRadius(s)) / radius + "%",
      );
      $("radar").classList.toggle("closing", s.t >= 3600);
    } else $("radar").classList.remove("closing");
    if (s.practice) {
      const t = s.cats[1];
      $("clock").textContent =
        t.taken +
        " dano　·　" +
        t.hits +
        (t.hits === 1 ? " acerto" : " acertos") +
        "　·　" +
        ((t.taken * 60) / Math.max(60, (s.last || 0) - (s.first || 0))).toFixed(
          1,
        ) +
        " DPS";
    }
    const pickupKey = s.items.map((d) => d.ready).join("-");
    if ($("radar").dataset.pickups !== pickupKey) {
      $("radar").dataset.pickups = pickupKey;
      $("radar")
        .querySelectorAll("em")
        .forEach((el) => el.remove());
      for (const d of s.items) {
        const el = document.createElement("em");
        el.style.cssText =
          "left:" +
          (50 + (47 * d.x) / radius) +
          "%;top:" +
          (50 + (47 * d.y) / radius) +
          "%;color:" +
          charms[d.kind][2];
        el.textContent = ["◆", "◆", "◆", "♥", "➤", "⬟", "✚", "☾"][d.kind];
        $("radar").append(el);
      }
    }
    s.shrines.forEach((a, i) => {
      const el =
        $("radar").querySelectorAll("strong")[i] ||
        $("radar").appendChild(document.createElement("strong"));
      el.style.left = 50 + (47 * a.x) / radius + "%";
      el.style.top = 50 + (47 * a.y) / radius + "%";
      el.style.color = a.contested
        ? "white"
        : a.owner < 0
          ? "#ffdc88"
          : a.owner === c.team
            ? "#56ffcc"
            : "#ff796a";
      el.textContent = a.contested ? "⚔" : a.progress ? "◔" : "◎";
    });
    if (c.shrines) $("vital").textContent += " · +" + c.shrines * 5 + "% dano";
    const radar = $("radar");
    radar.classList.toggle("route", !!destination);
    if (destination) {
      radar.style.setProperty(
        "--goal-x",
        50 + (47 * destination.x) / radius + "%",
      );
      radar.style.setProperty(
        "--goal-y",
        50 + (47 * destination.y) / radius + "%",
      );
    }
    if (held && (held === meleeCode ? !c.armor : locked(c, held))) held = 0;
    queue = [...queue].filter((k) => !locked(c, k)).join("");
    c.slots.forEach(({ lock, uses }, i) => {
      const node = $("keys").children[i];
      node.classList.toggle("locked", !!lock);
      node.style.setProperty(
        "--fill",
        100 * (lock ? lock / lockTicks : uses.length / heatLimit) + "%",
      );
      node.dataset.heat = lock
        ? (Math.ceil(lock / (transformed(c) ? 24 : 6)) / 10).toFixed(1) + "s"
        : uses.length + "/" + heatLimit;
    });
    const cmd = Number(queue || builds[skin].basic);
    $("slots").textContent =
      [0, 1, 2]
        .map((k) =>
          queue[k] ? elements[classes[c.skin][3][queue[k] - 1]] : "◇",
        )
        .join("  ·  ") +
      (stab(c.skin, spell(c.skin, cmd).ids) > 1 ? "　✦ STAB +15%" : "");
    const focus = spell(c.skin, cmd);
    const shape = delivery(focus);
    const route =
      radar.querySelector("canvas") ||
      radar.appendChild(document.createElement("canvas"));
    if (!route.width || route.width !== 280) route.width = route.height = 280;
    const pen = route.getContext("2d");
    pen.clearRect(0, 0, 280, 280);
    if (
      mouse &&
      c.hp &&
      (shape.line || shape.shot || shape.sphere || (c.skin === 6 && c.form))
    ) {
      const target = spellTarget(),
        angle =
          c.skin === 6 && c.form
            ? c.beamAngle
            : Math.atan2(target.x - c.x, target.y - c.y);
      const d =
        c.skin === 6 && c.form ? 72 : clearDistance(s, c, angle, shape.range);
      const k = 131.6 / radius;
      pen.beginPath();
      pen.moveTo(140 + c.x * k, 140 + c.y * k);
      pen.lineTo(
        140 + (c.x + Math.sin(angle) * d) * k,
        140 + (c.y + Math.cos(angle) * d) * k,
      );
      pen.lineWidth = 3;
      pen.strokeStyle = focus.color;
      pen.stroke();
    }
    if (focus.type === "mark") {
      const target = s.cats[spellTarget().id];
      $("quick").textContent = canMark(s, c, target, focus.range)
        ? "✦ Alvo marcado · Q ou clique para lançar"
        : target
          ? "Fora de alcance ou sem visão"
          : "Aponte para um inimigo";
    } else if (!c.form && !c.armor)
      $("quick").textContent =
        "12 Alvo direto　·　24 Laço　·　111 " + spell(c.skin, 111).name;
    $("combo").textContent = !c.hp
      ? "Espectador"
      : locked(c, cmd)
        ? "Escolha outro elemento"
        : (c.armor ? "Q · " : "Q / Esq. ") +
          spell(c.skin, cmd).name +
          "　|　E · " +
          spell(c.skin, -cmd).name +
          (c.cd ? " • " + (Math.ceil(c.cd / 6) / 10).toFixed(1) + "s" : "");
  }
  s.cats.forEach((b, i) => {
    let bar = $("bars").children[i],
      [x, y] = screen(b.x, b.y, 2.88);
    const dot = $("radar").children[i];
    dot.hidden = !b.hp;
    dot.style.left = 50 + (47 * b.x) / radius + "%";
    dot.style.top = 50 + (47 * b.y) / radius + "%";
    dot.style.background =
      i === me ? "#fff79a" : b.team === c.team ? "#6dffff" : "#ff5858";
    bar.hidden = !b.hp;
    bar.style.transform =
      "translate3d(" + x + "px," + y + "px,0) translate(-50%,-100%)";
    if (!update) return;
    const timers = [
      ["snare", "Raiz"],
      ["confuse", "Confusão"],
      ["freeze", "Gelo"],
      ["burn", "Queima"],
      ["slow", "Lento"],
      ["wet", "Molhado"],
    ]
      .filter(([k]) => b[k])
      .map(([k, name]) => name + " " + Math.ceil(b[k] / 6) / 10 + "s");
    if (b.armor) timers.push("◆ " + b.armor);
    if (b.scorched) timers.push("Def −20%");
    if (b.stormDrag) timers.push("Vento");
    if (!b.dummy && i !== me) {
      if (b.form)
        timers.push(ultimates[b.skin][0] + " " + Math.ceil(b.form / 60) + "s");

      if (!b.form && b.ultimate)
        timers.push("★ " + Math.ceil(b.ultimate / 60) + "s");
      b.slots.forEach(({ lock }, j) => {
        if (lock)
          timers.push(
            elements[classes[b.skin][3][j]] +
              " " +
              Math.ceil(lock / (transformed(b) ? 240 : 60)) +
              "s",
          );
      });
    }
    bar.querySelector("small").textContent = timers.join(" · ");
    bar.querySelector("span").textContent =
      (b.dummy ? "Espantalho" : i === me ? "Você" : classes[b.skin][0]) +
      " · " +
      b.hp +
      (b.cd ? " · " + (Math.ceil(b.cd / 6) / 10).toFixed(1) + "s" : "") +
      (b.guard
        ? " +" + b.guard
        : b.freeze
          ? " ❄"
          : b.wet
            ? " 💧"
            : b.burn
              ? " 🔥"
              : b.slow
                ? " ↓"
                : "");
    bar.querySelector("i").style.cssText =
      "width:" +
      (b.hp * 100) / b.max +
      "%;background:" +
      (b.team === c.team ? "#82efba" : "#ff886b");
  });
}
let last = performance.now(),
  acc = 0;
// Share one render pose across the camera, actors, plates and particles.
function interpolate({ s, history }, alpha) {
  const prev = history.get(s.t - 1)?.before;
  if (!prev || s.end) return s;
  const mix = (a, b) => a + (b - a) * alpha;
  return {
    ...s,
    cats: s.cats.map((c, i) => {
      const old = prev.cats[i];
      return {
        ...c,
        beamAngle:
          old.form && c.beamAngle != null
            ? mix(old.beamAngle, c.beamAngle)
            : c.beamAngle,
        x: mix(old.x, c.x),
        y: mix(old.y, c.y),
        casting:
          c.casting && old.casting > c.casting
            ? mix(old.casting, c.casting)
            : c.casting,
      };
    }),
    shots: s.shots.map((p) => ({
      ...p,
      x: p.x - p.dx * (1 - alpha),
      y: p.y - p.dy * (1 - alpha),
    })),
  };
}
function loop(now) {
  acc += Math.min(250, now - last);
  last = now;
  while (acc >= 1000 / 60) {
    if (running) tick();
    acc -= 1000 / 60;
  }
  const alpha = (acc * 60) / 1000;
  const view = game && interpolate(game, alpha);
  if (game && !finished) {
    track(view);
    hud(view, now);
  }
  if (game) sounds(game.s, me, finished);
  draw(view, now / 1000);
  flourish(
    view,
    now / 1000,
    me,
    !game || finished || !mouse ? null : spellTarget(),
    spell(skin, Number(queue || builds[skin].basic)),
    alpha,
    destination,
  );
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
