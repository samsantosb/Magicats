import { flourish } from "./flourish";
import { signatures } from "./sim";
import Peer from "peerjs";
import {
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
  keys = {},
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
        "</b>",
    )
    .join("");
}
buttons("skins", classes, (i) => {
  skin = i;
  preview(i);
  $("signature").textContent = "1 1 1　✦　" + signatures[i];
  $("title").textContent = classes[i][0] + " Mage";
  $("powers").innerHTML = powers(i);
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
  $("lobby").hidden = $("play").hidden = $("online").hidden = false;
  preview(skin);
  status(reason);
}
function launch(skins, humans, index) {
  round++;
  votes.clear();
  pendingSince = 0;
  $("result").hidden = true;
  me = index;
  game = new Rollback(start(mode, skins), humans);
  arena(game.s, me);
  track(game.s);
  $("radar").innerHTML = skins.map(() => "<i></i>").join("");

  queue = "";
  cast = 0;
  mouse = null;
  keys = {};
  finished = false;
  running = true;
  last = performance.now();
  acc = 0;
  $("hud").hidden = false;
  $("lobby").hidden = true;
  $("keys").innerHTML = powers(skins[me]);
  $("bars").innerHTML = skins
    .map(() => '<div class="bar"><span></span><div><i></i></div></div>')
    .join("");
}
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
  $("play").hidden = $("online").hidden = true;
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
  $("play").hidden = $("online").hidden = true;
  let id = "magicats-sam-v3-" + code,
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
  if (finished && e.code === "Escape") return leave();
  if (!running || e.repeat) return;
  keys[e.code] = 1;
  if (/^[12345]$/.test(e.key)) queue = combine(skin, queue, e.key);
  if (e.code === "Space") {
    queue = "";
    e.preventDefault();
  }
  if (e.code === "Escape") leave();
};
onkeyup = (e) => (keys[e.code] = 0);
onblur = () => (keys = {});
onpointermove = (e) => (mouse = [e.clientX, e.clientY]);
$("hud").oncontextmenu = (e) => e.preventDefault();
$("hud").onpointerdown = (e) => {
  if (!running || e.target.tagName === "BUTTON" || ![0, 2].includes(e.button))
    return;
  mouse = [e.clientX, e.clientY];
  if (!game.s.cats[me].cd) {
    cast = Number(queue || 1) * (e.button === 2 ? -1 : 1);
    queue = "";
  }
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
    let [x, y] = screen(c.x, c.y),
      [mx, my] = mouse || screen(0, 0);
    let v = [
      (keys.KeyD || 0) - (keys.KeyA || 0),
      (keys.KeyS || 0) - (keys.KeyW || 0),
      (mx - x) / (screen(1, 0)[0] - screen(0, 0)[0]),
      ((my - y) * 1.274) / (screen(1, 0)[0] - screen(0, 0)[0]),
      cast,
    ];
    cast = 0;
    game.put(t, me, v);
    send({ round, t, i: me, v });
  }
  game.advance();
}
function hud() {
  let { s } = game,
    c = s.cats[me];
  $("clock").textContent = finished
    ? (s.end < 0 ? "Empate" : s.end === c.team + 1 ? "Vitória!" : "Derrota") +
      " · Sair para voltar"
    : s.t - Math.min(...game.last) > 89
      ? "Aguardando rede…"
      : modes[mode] + "　" + Math.ceil((5400 - s.t) / 60) + "s";
  if (s.end && !finished) $("clock").textContent = "Confirmando resultado…";
  $("vital").textContent = classes[c.skin][0] + "  ·  " + c.hp + " / 100";
  $("life").value = c.hp;
  $("quick").textContent =
    "111  " +
    signatures[c.skin] +
    "　·　222  Leque　·　333  Esfera　·　555  Chuva";
  const cmd = Number(queue || 1);
  $("slots").textContent = [0, 1, 2]
    .map((k) => (queue[k] ? elements[classes[c.skin][3][queue[k] - 1]] : "◇"))
    .join("  ·  ");
  $("combo").textContent = !c.hp
    ? "Espectador"
    : "Esq. " +
      spell(c.skin, cmd).name +
      "　|　Dir. " +
      spell(c.skin, -cmd).name +
      (c.cd ? " • " + (c.cd / 60).toFixed(1) + "s" : "");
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
    bar.style.left = x + "px";
    bar.style.top = y + "px";
    bar.querySelector("span").textContent =
      (i === me ? "Você" : classes[b.skin][0]) +
      " · " +
      b.hp +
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
      b.hp +
      "%;background:" +
      (b.team === c.team ? "#82efba" : "#ff886b");
  });
}
let last = performance.now(),
  acc = 0;
function loop(now) {
  acc += Math.min(250, now - last);
  last = now;
  while (acc >= 1000 / 60) {
    if (running) tick();
    acc -= 1000 / 60;
  }
  if (game && !finished) {
    track(game.s);
    hud();
  }
  draw(game?.s, now / 1000);
  flourish(
    game?.s,
    now / 1000,
    me,
    finished ? null : mouse,
    spell(skin, Number(queue || 1)),
  );
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
