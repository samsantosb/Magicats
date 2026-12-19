import { touchControls, aimScore } from "./touch.js";
import { arenaSize, cityCover } from "./geometry.js";
import { energyMax, isRay } from "./sim.js";
import {
  openLane,
  unpack,
  RenderClock,
  deliver,
  drain,
  Reconciliation,
  sampleFacing,
  HostClock,
  InputRecovery,
} from "./netplay.js";
import {
  breeds,
  identities,
  mageLooks,
  portrait,
  signatureCats,
  magePortrait,
} from "./breeds.js";
import { delivery, clearDistance, bodyRadius } from "./geometry.js";
import {
  exchange,
  recentLoss,
  imminent,
  rollWait,
  placePlates,
} from "./awareness.js";
import { setupAudio, resetSounds, sounds } from "./audio";
import {
  seasons,
  seasonAt,
  seasonTicks,
  sanctuaries,
  canMark,
  grabbable,
  canPursue,
  canAutoClaw,
  meleeCode,
  reachFor,
  leapHeight,
  grabHeight,
  matchMvp,
  castState,
  liftHeight,
  mobilityE,
  pounceRange,
  rollCode,
  rollCooldown,
  affinity,
  safeRadius,
  builds,
  damagePercent,
  passives,
  techniques,
  routes,
  ultimates,
  specialScore,
  finishers,
  chainSize,
  practice,
  charms,
} from "./sim";
import { setupMusic } from "./music";
import { flourish } from "./flourish";

import Peer from "peerjs";
import {
  locked,
  classes,
  elements,
  colors,
  modes,
  teamMode,
  botRoster,
  playable,
  isPlayable,
  validRoster,
  woundThreshold,
  staffRange,
  ninjaRange,
  teamRoles,
  count,
  start,
  arenaSpell as spell,
  selectTarget,
  kits,
  skies,
  skyCode,
  echoReady,
  leadTarget,
  assistBasic,
  equip,
  closeAt,
  endAtTick,
  Rollback,
} from "./sim";
import { preview, turnHero, salute, arena, draw, screen, track } from "./art";
const $ = (id) => document.getElementById(id);
const catsByMage = signatureCats;
let breed = catsByMage[0];
const roleIcon = { DPS: "✦", Support: "✚", Tank: "◆" };
const levels = ["", "Fácil", "Intermediário", "Difícil"];
function paintMage(button, id) {
  const [name, coat, fur] = classes[id],
    kind = catsByMage[id];
  const { role, style } = builds[id];
  button.title =
    identities[id][0] +
    " · " +
    name +
    (id >= 15 ? " · " : " Mage · ") +
    role +
    " · " +
    style +
    " · " +
    breeds[kind].name;
  button.dataset.level = levels[builds[id].difficulty];
  button.title += " · " + button.dataset.level;
  button.dataset.role = role;
  if (id >= 16) button.dataset.special = "true";
  button.dataset.icon = roleIcon[role];
  button.setAttribute("aria-label", button.title);
  button.style.setProperty("--aura", colors[affinity[id]]);
  button.innerHTML =
    magePortrait(
      kind,
      coat,
      fur,
      id >= 16 ? skillIcon(id, 0) : glyph(affinity[id]),
    ) +
    "<span>" +
    identities[id][0] +
    "</span>";
  button.setAttribute("aria-pressed", "false");
  button.onpointerenter = (e) => {
    if (e.pointerType === "mouse") compareMage(id);
  };
  button.onpointerleave = button.onblur = () => compareMage(skin);
  button.onfocus = () => compareMage(id);
}
function showCat() {
  breed = catsByMage[skin];
  const [name, trait] = identities[skin];
  $("catPicker").querySelector("legend").textContent = breeds[breed].name;
  $("heroName").textContent = name;
  $("lobby").style.setProperty("--aura", colors[affinity[skin]]);
  $("breedName").textContent = trait;
  preview(skin, breed);
}
let skin = 0,
  mode = 0,
  game,
  me = 0,
  pendingAim,
  eDown = null,
  selected = 0,
  cast = 0,
  mouse,
  peer,
  host = false,
  links = [],
  players = [],
  ready = [],
  running = false,
  code = "",
  finished = false;
const status = (m) => ($("msg").textContent = m);
let localSeason = Math.floor(Math.random() * 4);
let round = 0,
  roomRound = 0,
  returnTimer,
  rematch = new Set(),
  roomRequested = false;
let renderClock, recovery, hostClock, smoothing, loading, startAt, loadedAt;
function syncStart() {
  if (!host || !loading || loading.size !== players.length) return;
  for (const link of links)
    link.send({ round, startIn: Math.max(100, 650 - (link.rtt || 0) / 2) });
  startAt = performance.now() + 650;
  loading = null;
}
function nextRound() {
  // Ship the committed roster with the round so a late menu update cannot desync combat.
  links.forEach((c) =>
    c.send({
      go: c.slot,
      round: round + 1,
      roster: players,
      mode,
    }),
  );
  launch(
    players,
    players.map((_, i) => i),
    0,
  );
}
function returnToRoom() {
  if (!finished || !peer) return;
  clearTimeout(returnTimer);
  labPaused = false;
  game = null;
  finished = false;
  $("result").hidden = true;
  $("lobby").hidden = false;
  preview(skin, breed);
  room();
}
function chooseResult(restart) {
  if (!peer || !finished) return;
  if (host) resolveResult(0, restart);
  else send({ round, restart });
}
function resolveResult(slot, restart) {
  if (!finished || !host) return;
  if (!restart) {
    send({ round, back: true });
    returnToRoom();
    return;
  }
  rematch.add(slot);
  if (rematch.size === players.length) return nextRound();
  send({ round, votes: rematch.size });
  showVotes(rematch.size);
}
function showVotes(n) {
  $("votes").textContent = n + " de " + players.length + " querem revanche";
}
$("restart").onclick = () => {
  $("restart").disabled = true;
  chooseResult(true);
};
function offerReturn() {
  if (!finished || !peer || returnTimer) return;
  if (roomRequested) return returnToRoom();
  if (!host && roomRound !== round) {
    $("again").disabled = $("restart").disabled = true;
    $("votes").textContent = "Aguardando a sala…";
    return;
  }
  $("again").disabled = $("restart").disabled = false;
  $("votes").textContent =
    "Revanche por unanimidade ou retorno à sala em 12 s.";
  if (host) returnTimer = setTimeout(() => chooseResult(false), 12000);
  else returnTimer = setTimeout(() => chooseResult(false), 14000);
}
$("again").onclick = () => {
  if (!finished) return;
  if (peer) chooseResult(false);
  else $("play").click();
};
let endAt, mvp;
function results(s) {
  mobile.reset();
  touchLock = undefined;
  endAt = performance.now();
  mvp = matchMvp(s);
  heldBasic = false;
  repeat = null;
  eDown = null;
  running = false;
  score("alvorada");
  finished = true;
  drain(links);
  const win = s.end === s.cats[me].team + 1;
  $("hud").hidden = true;
  $("result").hidden = false;
  $("outcome").textContent =
    s.end < 0 ? "Empate" : win ? "Vitória!" : "Derrota";
  $("crest").textContent = s.end < 0 ? "◇" : win ? "♛" : "☾";
  if (mvp) $("crest").textContent = "✦ MVP · " + identities[mvp.skin][0] + " ✦";
  $("summary").textContent =
    modes[mode] +
    (s.mode === 4 ? " · Belaflora" : "") +
    "　✦　" +
    Math.ceil(s.t / 60) +
    " s　✦　" +
    (peer ? "Sala " + code : "Contra bots");
  const table = document.createElement("table");
  const header = table.createTHead().insertRow();
  for (const title of [
    "Gato",
    "Abates",
    "Dano causado",
    "Dano recebido",
    "CURA",
    "Absorvido",
    "HP final",
  ]) {
    const cell = document.createElement("th");
    cell.scope = "col";
    cell.textContent = title;
    header.append(cell);
  }
  const body = table.createTBody();
  const teams = teamMode(mode) && !s.practice;
  for (const c of [...s.cats].sort(
    (a, b) =>
      (teams ? a.team - b.team : 0) ||
      Number(b.hp > 0) - Number(a.hp > 0) ||
      (b.kills || 0) - (a.kills || 0) ||
      b.dealt - a.dealt,
  )) {
    const row = body.insertRow();
    row.classList.toggle("self", c.seat === me);
    if (teams) row.dataset.team = c.team;
    const label = document.createElement("th");
    label.scope = "row";
    label.textContent =
      (teams ? (c.team ? "B · " : "A · ") : "") +
      (c.dummy ? "Espantalho" : identities[c.skin][0]) +
      (c.seat === me ? " · Você" : "");
    if (c.seat === mvp?.seat) label.textContent += " ★";
    const detail = document.createElement("small");
    detail.textContent = classes[c.skin][0] + " · " + builds[c.skin].role;
    label.append(detail);
    row.append(label);
    for (const value of [
      c.kills || 0,
      c.dealt,
      c.taken,
      c.allyHealing + c.selfHealing,
      c.blocked,
      c.hp,
    ])
      row.insertCell().textContent = value;
    row.cells[4].title = `Autocura: ${c.selfHealing} · Aliados: ${c.allyHealing}`;
  }
  $("scores").replaceChildren(table);
  $("crest").title =
    "MVP do time vencedor por dano causado, cura aliada e dano absorvido.";
  $("again").textContent = peer ? "Voltar à sala" : "Jogar de novo";
  $("again").disabled = false;
  $("restart").hidden = !peer;
  $("result").querySelector(".exit").hidden = !!peer;
  $("votes").textContent = "";
  if (host) {
    ready.fill(false);
    publishRoom();
  }
  offerReturn();
  const curtain = $("result");
  curtain.inert = matchMedia("(prefers-reduced-motion: no-preference)").matches;
  const stamp = endAt;
  setTimeout(
    () => {
      if (stamp !== endAt || curtain.hidden) return;
      curtain.inert = false;
      $("again").focus();
    },
    curtain.inert ? 1500 : 0,
  );
}

function buttons(id, data, select) {
  data.forEach((item, index) => {
    const i = id === "skins" ? item : index;
    let b = document.createElement("button");
    b.onclick = () => {
      if (peer && (game || !players.length || id !== "skins" || i === skin))
        return;
      for (let x of $(id).children) {
        x.classList.toggle("on", x === b);
        x.setAttribute("aria-pressed", String(x === b));
      }
      select(i);
      if (peer) chooseInRoom(false);
    };
    if (id === "skins") paintMage(b, i);
    else b.textContent = item;
    $(id).append(b);
    if (!i) b.click();
  });
}
const score = setupMusic($, setupAudio($("audio")));
// Only the most recent button repeats. Replays receive ordinary one-tick casts.
let repeat = null,
  heldBasic = false;
function glyph(id) {
  const d = [
    "M20 3V37M5 12L35 28M5 28L35 12M14 7L20 12L26 7M14 33L20 28L26 33M6 18L12 16L11 10M29 30L28 24L34 22M6 22L12 24L11 30M29 10L28 16L34 18",
    "M24 3L8 23H19L15 37L33 15H22Z",
    "M20 2Q22 18 37 20Q22 22 20 38Q18 22 3 20Q18 18 20 2ZM7 7L12 12M33 7L28 12M7 33L12 28M33 33L28 28",
    "M18 3C23 18 7 15 9 27C11 37 29 38 32 26Q34 20 29 13L26 21Q27 10 18 3ZM19 34Q11 29 22 21Q29 32 19 34Z",
    "M25 4A16 16 0 1 0 36 26Q14 31 25 4ZM31 9L33 14L38 16L33 18L31 23L29 18L24 16L29 14Z",
    "M34 4Q4 7 8 25Q18 40 31 24Q36 16 34 4ZM4 36L28 12M15 25V17M19 21H27",
    "M4 25L12 10L24 5L32 12L37 27L23 34L11 32ZM12 10L18 17L32 12M18 17L11 32M18 17L23 34",
    "M20 3C15 12 7 19 9 26C12 39 30 38 32 24Q32 18 20 3ZM14 24Q14 29 20 30",
    "M5 15H20C32 14 23 1 18 10M3 21H30C40 21 35 8 30 14M8 27H23C33 28 25 39 20 33",
    "M20 3Q31 18 31 24A11 11 0 1 1 9 24Q9 18 20 3ZM14 25Q15 30 20 30",
    "M5 35L22 18L32 5L35 4L34 14L12 36ZM7 17L24 34",
    "M13 29V10L32 5V25M13 29a5 4 0 1 1-10 0a5 4 0 1 1 10 0M32 25a5 4 0 1 1-10 0a5 4 0 1 1 10 0",
    "M13 5H27M16 6V15L6 31Q5 35 10 35H30Q35 35 34 31L24 15V6M13 21Q20 18 28 22M16 28H17M23 25H24",
    "M20 4A16 16 0 1 0 20 36A16 16 0 1 0 20 4M20 8V20L28 24M8 20H10M30 20H32M20 30V32",
    "M4 30Q20 15 35 28M5 23Q15 12 29 19M8 33H34M21 10A5 5 0 1 1 31 12",
    "M20 3a17 17 0 1 0 0 34a17 17 0 1 0 0-34M20 3a8.5 8.5 0 0 1 0 17a8.5 8.5 0 0 0 0 17M20 10v2M20 28v2",
  ][id];
  return `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="${d}" fill="${[0, 8].includes(id) ? "none" : "#ffffff44"}" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}
// Small painted emblems share the same element order as the recipe book.
function emblem(id) {
  if (id >= 16) return skillIcon(id, 0);
  if (id === 15)
    return '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 36V4L12 13M20 4L28 13M32 14C47 25 3 35 4 24Q4 20 10 18M9 28L33 21M11 33L30 28" stroke="#ffe4ae" fill="none" stroke-width="2.6" stroke-linecap="round"/></svg>';
  if (id >= 12) return glyph(id);
  const drawing = [
    '<path fill="#7ce1ed" d="M20 2L29 19L20 36L11 19Z"/><path fill="#508bc6" d="M20 36L29 19L20 14Z"/><path fill="#e6ffff" d="M20 2L20 14L11 19Z"/><path fill="#a2eaff" d="M4 16L12 21L16 33L7 28ZM36 16L28 21L24 33L33 28Z"/>',
    '<path fill="#ed8c3d" d="M23 3L7 23L17 24L12 38L34 14H23Z"/><path fill="#fff8ad" d="M23 3L7 21L21 19L12 38L31 15H20Z"/>',
    '<path fill="#ffc255" d="M20 1L24 11L33 7L29 16L39 20L29 24L33 33L24 29L20 39L16 29L7 33L11 24L1 20L11 16L7 7L16 11Z"/><circle cx="20" cy="20" r="9" fill="#fffaca"/>',
    '<path fill="#fa653e" d="M17 2C25 18 3 16 9 30C14 40 34 36 33 22Q32 16 28 12L26 21Q25 7 17 2Z"/><path fill="#ffc454" d="M21 13C22 22 8 22 15 32Q29 41 28 23L24 27Z"/><path fill="#fff6b0" d="M21 24Q12 33 21 35Q26 32 21 24"/>',
    '<path fill="#c086ed" d="M25 4A16 16 0 1 0 36 26Q14 31 25 4Z"/><path fill="#f9d7fb" d="M25 4Q2 18 23 35Q-7 24 25 4Z"/><path fill="#fff2bc" d="M30 7L32 13L38 15L32 17L30 23L28 17L22 15L28 13Z"/>',
    '<path fill="#a9d760" d="M35 4Q6 6 9 27Q36 41 35 4Z"/><path fill="#3d9b6a" d="M9 27Q36 41 35 4Q22 22 9 27Z"/><path fill="none" stroke-width="2" d="M4 34Q16 22 29 14M15 24L15 16M18 22L26 23"/>',
    '<path fill="#d28a55" d="M5 27L10 12L25 5L35 14L33 30L20 35Z"/><path fill="#815247" d="M19 18L35 14L33 30L20 35Z"/><path fill="#ffdd8b" d="M10 12L25 5L35 14L19 18Z"/><path fill="#94c766" d="M8 13Q9 7 15 8Q20 1 26 6L30 9L19 13Z"/>',
    '<path fill="#3fa7d5" d="M19 2C19 12 3 18 10 30Q18 40 29 32Q40 21 19 2Z"/><path fill="#71e0dc" d="M8 25Q10 11 23 19Q30 25 32 18Q35 32 22 33Q13 34 8 25"/><path fill="#fff9de" d="M10 20Q17 10 24 20Q29 27 32 18Q32 28 25 25Q16 15 10 20"/>',
    '<path fill="#97e5ba" d="M3 24Q28 21 32 5Q33 18 26 22L32 20Q27 28 16 27L22 30L8 29Z"/><path fill="#fff4d9" d="M4 18Q16 4 36 4Q29 12 18 14L21 15L8 19Z"/><path fill="none" d="M4 33Q18 27 28 32Q35 35 35 28"/>',
    '<path d="M20 3Q33 20 31 26A11 11 0 1 1 9 24Q9 18 20 3Z" fill="#ff4566"/><path d="M14 23Q14 30 21 30" fill="none" stroke="#fff4d8" stroke-width="3"/>',
    '<path fill="#daefff" d="M4 34L24 14L35 4L32 16L9 38ZM7 17L24 34"/>',
    '<path fill="#ffd888" d="M12 10L33 5V27H29V13L16 16V30H12Z"/><ellipse fill="#ffacc6" cx="10" cy="30" rx="7" ry="5"/><ellipse fill="#94f9dd" cx="27" cy="27" rx="7" ry="5"/>',
    "M20 3a17 17 0 1 0 0 34a17 17 0 1 0 0-34M20 3a8.5 8.5 0 0 1 0 17a8.5 8.5 0 0 0 0 17M20 10v2M20 28v2",
  ][id];
  return `<svg viewBox="0 0 40 40" aria-hidden="true" stroke="#ffeec2" stroke-width=".82" stroke-linecap="round" stroke-linejoin="round">${drawing}<path fill="#fff9cf" stroke="none" d="M8 4L9 8L12 9L9 10L8 14L7 10L4 9L7 8Z"/></svg>`;
}
const aimedE = (id) => mobilityE(id, kits[id][2].code);
const altKey = (id) =>
  [5, 7, 12, 13, 14, 15].includes(id) || aimedE(id) ? "Shift+E" : "Segure E";
const keyLabel = ["M1", "M2", "E"];
// Painted element on the primary, silhouettes of the actual actions on M2 and E.
const signs = {
  bamboo:
    "M4 33L32 4L36 8L8 37ZM9 28L13 32M27 9L31 13M4 16Q8 7 18 6M22 34Q32 32 36 21",
  mist: "M5 14H22Q31 14 29 6Q25 1 21 8M3 20H31Q40 20 36 13M7 26H24Q32 28 28 34Q24 38 21 32",

  tempo: "M18 7V17H8V24H18V34H25V24H35V17H25V7ZM3 9H11M3 30H11",
  song: "M4 25Q20 14 36 25Q20 38 4 25ZM23 23V6L31 11M23 23a4 3 0 1 1-8 0a4 3 0 1 1 8 0",
  strikes: "M16 5L6 20H13L9 33L22 15H15ZM32 5L22 20H29L25 33L38 15H31Z",
  volts: "M20 4A16 16 0 1 1 19 4ZM22 9L13 22H19L17 31L28 17H22Z",

  frenzy:
    "M20 35C15 29 4 23 4 13Q6 3 15 7L20 12L25 7Q34 3 36 13C36 23 25 29 20 35ZM4 20H13L17 13L22 26L26 20H36",
  tree: "M20 3L8 16H13L4 28H17V36H23V28H36L27 16H32Z",
  orbBlood: "M20 3Q-6 32 20 36Q46 32 20 3ZM13 24Q12 29 19 30",
  leap: "M5 29Q14 -12 32 22L35 13M32 22L23 19M4 33H36",

  lamp: "M7 12L20 4L33 12ZM9 15Q5 21 11 29H29Q35 21 31 15ZM20 16L24 22L20 27L16 22ZM15 32H25M20 33V37",
  returning:
    "M7 29C-3 11 22 1 31 15L36 10L35 25L21 22L27 18Q12 9 7 29ZM13 32Q24 31 28 26Q26 34 13 32",
  crystal:
    "M20 3L26 17L20 31L14 17ZM5 11L12 16L15 29L8 25ZM35 11L28 16L25 29L32 25ZM10 34H30",

  tidal:
    "M2 30C14 27 10 8 24 7Q36 6 36 20Q29 13 24 19Q18 27 37 29Q22 36 14 30L4 34",
  dash: "M4 13H19L17 6L36 20L17 34L19 27H5L24 20Z",
  rain: "M6 18C0 10 10 7 14 10C19 0 31 5 31 12Q39 12 35 18ZM10 23L6 30M20 23L16 33M30 23L26 30",
  bubble:
    "M7 19A12 12 0 1 1 31 19A12 12 0 1 1 7 19M12 16Q14 11 19 11M28 31A4 4 0 1 0 36 31A4 4 0 1 0 28 31",
  fountain:
    "M4 25Q20 33 36 25Q31 38 9 33ZM20 26Q8 1 5 17M20 26Q32 1 35 17M20 26V5M16 9L20 4L24 9",
  lances:
    "M8 5V29L4 23M8 29L12 23M20 3V37L15 29M20 37L25 29M32 5V29L28 23M32 29L36 23",
  rock: "M4 21L13 7L26 5L36 15L32 30L18 36L6 29ZM13 7L19 17L36 15M19 17L15 32",
  staff: "M5 32L28 5L35 11L11 37ZM20 15L26 21M13 23L19 29M26 8L32 14",
  comet: "M4 7L22 12A11 11 0 1 1 13 24L3 18L15 17ZM20 25Q26 32 31 24",
  blaze:
    "M4 32Q1 22 10 13Q9 22 15 21Q23 14 18 4Q30 12 25 23L34 14Q38 23 33 32ZM7 35H33",
  orbit: "M10 20A10 10 0 1 0 30 20A10 10 0 1 0 10 20M7 8C-9 39 45 17 33 31",
  heal: "M15 5H25V15H35V25H25V35H15V25H5V15H15Z",
  shrine:
    "M20 3L23 12L32 15L23 18L20 26L17 18L8 15L17 12ZM10 23Q-6 32 20 34Q46 32 30 23",
  mark: "M20 6A14 14 0 1 1 19.9 6M20 2V12M20 28V38M2 20H12M28 20H38M16 20L20 15L24 20L20 25Z",
  whirl: "M35 21C38 2 8 1 6 18C3 37 30 39 30 22C30 11 15 10 14 20Q14 28 22 25",
  fan: "M18 31L15 14L20 3L25 14L22 31ZM13 32L4 23L3 13L12 20ZM27 32L36 23L37 13L28 20Z",
  storm:
    "M4 10Q19 3 36 10Q20 18 4 13M8 18Q24 23 31 16M12 24Q25 27 27 21M15 29L23 28L17 36",
  wall: "M4 30V13L12 9V30ZM16 30V7L24 5V30ZM28 30V11L36 15V30Z",
  hook: "M9 4V23Q9 36 21 36Q33 36 33 21L36 23L33 12L24 20L29 19Q29 31 21 31Q14 31 14 22V4Z",
  sword:
    "M6 34L14 26M9 20L20 31M14 22L29 5L36 4L35 11L18 26ZM17 5Q5 6 4 17M23 35Q34 33 36 22",
  shield: "M20 4L34 10Q34 29 20 36Q6 29 6 10ZM20 9V30L29 14Z",
  fault: "M3 29L11 16L16 24L22 6L29 24L34 17L37 29ZM12 35L20 30L26 34",
  vine: "M18 35Q2 22 10 7Q20 12 18 21M20 31Q40 21 32 7Q23 10 22 20M20 36V17",
  bloom:
    "M20 15C6 -3 2 18 14 20C-6 31 19 40 20 25C23 40 45 30 26 20C40 16 31 -4 20 15Z",
  fang: "M5 9Q20 13 35 9L28 32L24 17H16L12 32Z",
  pulse: "M3 20H11L16 8L23 32L29 18H37M8 11Q20 -2 32 11M8 29Q20 42 32 29",
  snowball:
    "M24 7A13 13 0 1 0 24 33A13 13 0 1 0 24 7M17 19Q17 13 24 13M2 12H9M4 20H7M1 28H10",
  bomb: "M17 12A12 12 0 1 0 25 14L29 9L23 6ZM27 7Q31 1 34 6M11 24L15 19",
  vial: "M14 5H26V12Q39 22 28 32Q20 39 12 32Q1 22 14 12ZM10 22H30M20 17V29",
  cage: "M5 34H35M7 32V16Q20 -6 33 16V32M14 32V13L20 6L26 13V32M5 19H35",
  coffin: "M20 3L31 12L27 34H13L9 12ZM4 24Q13 17 35 17M5 29L35 23",
  snow: "M20 5V35M7 12L33 28M7 28L33 12M12 4L20 10L28 4M12 36L20 30L28 36M4 17L10 20L4 23M36 17L30 20L36 23",
};
const signsByMage = [
  "bubble fountain",
  "lances blaze",
  "shield shrine",
  "orbit whirl",
  "whirl dash",
  "hook shield",
  "mark tree",
  "fang frenzy",
  "lances snowball",
  "whirl leap",
  "tempo song",
  "strikes volts",
  "bomb vial",
  "dash cage",
  "coffin whirl",
  "mist yin",
].map((row) => row.split(" "));
function skillIcon(id, i) {
  if (id >= 18) {
    const path = [
      "M7 7l9 8M19 4l6 6M4 20l6 6M14 23a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M28 8l6 6",
      id === 19
        ? "M6 24L28 4L36 12L16 34A7 7 0 0 1 6 24M18 23L32 8"
        : "M5 21A15 15 0 1 0 35 21A15 15 0 1 0 5 21M12 16L27 27M13 27L27 13",
      "M5 12L14 18L20 3L26 18L35 12L30 32H10ZM15 25L20 21L25 25L20 29Z",
      id === 18
        ? "M3 33L31 3L29 15L37 10L33 30L11 37ZM8 32L28 20"
        : "M7 15A13 13 0 1 0 33 15A13 13 0 1 0 7 15M3 23Q20 48 37 23M12 14Q13 8 21 7",
    ][i];
    return `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="${path}" fill="${id === 18 ? "#c17838" : "#2888b5"}" stroke="#ffefbd" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
  }
  if (id >= 16) {
    const d = (
      id === 16
        ? [
            "M7 33L17 23L13 19L36 4L21 27L17 23M4 31A4 4 0 1 0 10 37A4 4 0 1 0 4 31",
            "M4 7Q39 9 35 26A12 12 0 1 1 11 22ZM18 21L30 29L26 17",
            "M32 3L10 17L19 19L4 36L31 18L23 15Z",
            "M20 36Q3 34 9 12L15 20L24 3Q24 15 33 19Q39 35 20 36ZM20 30L23 18Q11 26 20 30Z",
          ]
        : [
            "M20 3L25 15L37 20L25 25L20 37L15 25L3 20L15 15ZM18 20H22",
            "M3 4L20 13L36 4L27 20L36 36L20 27L4 36L13 20ZM17 20H23",
            "M4 21A16 16 0 1 0 17 4C1 8 7 31 21 29S30 10 20 13Q13 18 21 22",
            "M3 24L12 15L9 27L17 32ZM37 24L28 15L31 27L23 32ZM20 3L25 10L20 23L15 10Z",
          ]
    )[i];
    return `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="${d}" stroke="#fff4c9" stroke-width="2.4" stroke-linejoin="round" fill="${id === 16 ? "#a8395b" : "#129da4"}"/></svg>`;
  }

  if (id === 15 && i === 2) return glyph(15);
  const first = {
    3: "comet",
    0: "tidal",
    1: "comet",
    5: "whirl",
    8: "snow",
    9: "sword",
    15: "bamboo",
  }[id];
  if (!i && !first) return emblem(affinity[id]);
  const path = signs[i ? signsByMage[id][i - 1] : first];
  return `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="${path}" stroke="#ffefc8" fill="var(--ink)" fill-opacity=".56" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.4"/></svg>`;
}
function powers(id) {
  const [ultimate, seconds, description] = ultimates[id];
  const moves = [...kits[id], { name: ultimate, seconds, description }];

  const show = (i) => {
    const info = $("skillInfo");
    const m = moves[i];
    const title = document.createElement("b");
    title.textContent = m ? m.name : passives[id][0];
    let detail = m ? m.description : passives[id][1];
    if (i === 2 && aimedE(id))
      detail += document.documentElement.classList.contains("touch")
        ? " Arraste E e solte para lançar."
        : " Confirme com M1.";
    if (i === 2 && skies[id].name !== m.name)
      detail +=
        " " +
        altKey(id) +
        " · " +
        skies[id].name +
        " (" +
        skies[id].seconds +
        " s).";
    if (i === 0) detail += " " + finishers[id][1];
    info.replaceChildren(title, " · " + detail);
  };
  const buttons = moves.map(({ name, seconds }, i) => {
    const el = document.createElement("button");
    el.style.setProperty("--ink", colors[affinity[id]]);
    el.innerHTML =
      (i === 3 && id < 16 ? emblem(affinity[id]) : skillIcon(id, i)) +
      "<span>" +
      (keyLabel[i] || "R") +
      " · " +
      (id === 9 && i === 1 ? "Energia" : seconds + "s") +
      "</span><strong>" +
      name +
      "</strong>";
    el.setAttribute(
      "aria-label",
      (keyLabel[i] || "R") + " " + name + " " + seconds + " segundos",
    );
    el.onmouseenter = el.onfocus = () => show(i);
    el.onclick = () => {
      show(i);
      salute(i === 3);
    };
    el.onmouseleave = el.onblur = () => show(-1);
    return el;
  });
  $("powers").replaceChildren(...buttons);
  show(-1);
}
function visibleCats() {
  return Array.from($("skins").children).filter((b) => !b.hidden);
}
function cycleCat(step) {
  const list = visibleCats(),
    current = list.indexOf($("skins").children[playable.indexOf(skin)]);
  if (list.length)
    list[
      current < 0
        ? step > 0
          ? 0
          : list.length - 1
        : (current + step + list.length) % list.length
    ].click();
}
$("prevCat").onclick = () => cycleCat(-1);
$("nextCat").onclick = () => cycleCat(1);
$("shuffle").onclick = () => {
  const choices = visibleCats().filter((b) => !b.classList.contains("on"));
  choices[Math.floor(Math.random() * choices.length)]?.click();
};
$("lobby").addEventListener("keydown", navigateCats);
function navigateCats(e) {
  if (
    e.altKey ||
    e.ctrlKey ||
    e.metaKey ||
    e.target.closest("select,input,dialog") ||
    document.querySelector("dialog[open]")
  )
    return;
  const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (!step) return;
  e.preventDefault();
  cycleCat(step);
  if (e.target.closest("#skins"))
    $("skins").children[playable.indexOf(skin)].focus({ preventScroll: true });
}
let spin = null;
const stage = $("turntable");
stage.onpointerdown = (e) => {
  if (e.button !== 0 || spin) return;
  stage.setPointerCapture(e.pointerId);
  spin = { id: e.pointerId, start: e.clientX, x: e.clientX };
};
stage.onpointermove = (e) => {
  if (spin?.id !== e.pointerId) return;
  turnHero(((e.clientX - spin.x) * Math.PI * 2) / stage.clientWidth);
  spin.x = e.clientX;
};
stage.onpointerup = (e) => {
  if (spin?.id === e.pointerId && Math.abs(e.clientX - spin.start) < 5)
    salute(true);
};
stage.onlostpointercapture = () => {
  spin = null;
};
const ratings = (i) => [
  Math.round((builds[i].power * damagePercent(i)) / 100),
  builds[i].hp,
  builds[i].def,
  builds[i].speed,
  specialScore(i),
];
function compareMage(i) {
  const base = ratings(skin),
    other = ratings(i);
  const traits = $("traits");
  if (i === skin) {
    const route = routes[skin];
    traits.innerHTML = route
      ? "<b>" + route[0] + " · " + route[1] + "</b> · " + route[2]
      : "<b>" + builds[skin].style + "</b> · " + builds[skin].plan;
  } else {
    traits.innerHTML =
      '<b class="comparison">' +
      identities[i][0] +
      " · " +
      classes[i][0] +
      (i >= 15 ? "</b> · " : " Mage</b> · ") +
      builds[i].style +
      " · " +
      levels[builds[i].difficulty];
  }
  Array.from($("stats").children).forEach((el, j) => {
    const diff = other[j] - base[j],
      delta = el.querySelector("em");
    delta.textContent = diff ? (diff > 0 ? "+" : "") + diff : "";
    delta.classList.toggle("less", diff < 0);
  });
}
function filterMages() {
  const role = $("roles").querySelector("[aria-pressed=true]").dataset.role;
  const level = $("difficulty").value;
  for (const el of $("skins").children)
    el.hidden =
      (role === "Especiais"
        ? !el.dataset.special
        : role !== "Todos" && el.dataset.role !== role) ||
      (level !== "" && el.dataset.level !== level);
  compareMage(skin);
  const list = visibleCats();
  $("shuffle").disabled =
    $("prevCat").disabled =
    $("nextCat").disabled =
      list.length < 2 &&
      list.includes($("skins").children[playable.indexOf(skin)]);
  // Browsing in a room must never revoke Ready or change the confirmed roster.
  if (!peer && $("skins").children[playable.indexOf(skin)].hidden)
    $("skins").querySelector("button:not([hidden])")?.click();
}
$("difficulty").onchange = filterMages;
for (const role of ["Todos", "DPS", "Support", "Tank", "Especiais"]) {
  const btn = document.createElement("button");
  btn.dataset.role = role;
  btn.setAttribute("aria-pressed", String(role === "Todos"));
  btn.textContent = roleIcon[role] ? roleIcon[role] + " " + role : role;
  btn.onclick = () => {
    for (const el of $("roles").children)
      el.setAttribute("aria-pressed", String(btn === el));
    filterMages();
  };
  $("roles").append(btn);
}
buttons("skins", playable, (i) => {
  skin = i;
  showCat();
  const b = builds[i],
    u = ultimates[i];
  const [move, tip] = techniques[i];

  $("stats").innerHTML = [
    ["Dano", ratings(i)[0], 120, "%", "#ff9572"],
    ["Vida", b.hp, 310, "", "#f36b82"],
    ["Defesa", b.def, 20, "%", "#8dcfff"],
    ["Movimento", b.speed, 120, "%", "#91edbc"],
    ["Especial", specialScore(i), 10, "/10", "#ffe090"],
  ]
    .map(
      ([name, v, max, unit, col]) =>
        `<div><small>${name}</small><b>${v}${unit}</b><em></em><i style="--score:${(100 * v) / max}%;--ink:${col}"></i></div>`,
    )
    .join("");
  compareMage(i);
  $("shuffle").disabled =
    $("prevCat").disabled =
    $("nextCat").disabled =
      visibleCats().length < 2;
  $("stats").lastElementChild.title =
    "Cada ponto reduz em 1 s a recarga base de 37 s.";
  $("title").innerHTML =
    `${i >= 16 ? b.style : i === 15 ? "Monge de jade" : classes[i][0] + " Mage"} <span class="level" data-rank="${b.difficulty}" aria-label="Dificuldade de uso · ${levels[b.difficulty]}"><i aria-hidden="true"></i>${levels[b.difficulty]}</span><span data-role="${b.role}">${roleIcon[b.role]} ${b.role}</span>`;
  powers(i);
  const sky = skies[i];
  $("recipes").textContent =
    "Afinidade · " +
    elements[affinity[i]] +
    " +15%\n" +
    u[0] +
    " · " +
    u[2] +
    "\n" +
    move +
    " · " +
    tip +
    "\n" +
    kits[i]
      .map(
        ({ name, description, seconds }, k) =>
          `${keyLabel[k]} · ${name} (${seconds}s) — ${description}`,
      )
      .join("\n");
  $("recipes").textContent += "\nM1 · " + finishers[i].join(" — ");
  if (aimedE(i))
    $("recipes").textContent += "\nE · Mire e confirme com M1. C cancela.";
  if (sky.name !== kits[i][2].name)
    $("recipes").textContent +=
      "\n" + altKey(i) + " · " + sky.name + " — " + sky.description;
  $("spellKeys").textContent =
    classes[i][0] +
    (i >= 15 ? " · R " : " Mage · R ") +
    u[0] +
    " · " +
    u[1] +
    "s";
});
filterMages();
function modeGuide() {
  document.body.classList.toggle("belaflora", mode === 4);
  $("mapName").textContent = mode === 4 ? "✦　Belaflora" : "✦　Bosque do Sol";
  $("modeGuide").hidden = mode !== 4;
}
buttons("modes", modes, (i) => {
  mode = i;
  modeGuide();
});
$("help").onclick = () => document.querySelector("dialog").showModal();
$("close").onclick = () => document.querySelector("dialog").close();
document.querySelectorAll(".exit").forEach((b) => (b.onclick = () => leave()));
function leave(reason = "") {
  mobile.reset();
  touchLock = undefined;
  modeGuide();
  $("result").hidden = true;
  roomRound = round = 0;
  clearTimeout(returnTimer);
  returnTimer = undefined;
  let p = peer;
  peer = null;
  p?.destroy();
  links = [];
  players = [];
  ready = [];
  $("modes").hidden = false;
  $("lobby").classList.remove("inRoom");
  labPaused = false;
  game = null;
  heldBasic = false;
  repeat = null;
  eDown = null;
  running = false;
  score("alvorada");
  finished = false;
  host = false;
  me = 0;
  $("hud").hidden = $("room").hidden = true;
  $("lobby").hidden = $("training").hidden = $("online").hidden = false;
  preview(skin, breed);
  status(reason);
}
function launch(skins, humans, index, training = false) {
  mobile.reset();
  touchLock = undefined;
  if (!validRoster(skins)) return;
  noteUntil = -1;
  resetSounds();
  round++;
  rematch.clear();
  roomRequested = false;
  clearTimeout(returnTimer);
  returnTimer = undefined;
  outbound.length = 0;
  recovery = new InputRecovery();
  hostClock = new HostClock();
  smoothing = new Reconciliation();
  renderClock = new RenderClock();
  loading = peer ? new Set() : null;
  startAt = peer ? Infinity : 0;
  loadedAt = performance.now();
  $("result").hidden = true;
  me = index;
  const opening = peer ? (parseInt(code, 36) + round - 1) % 4 : localSeason;
  if (!peer && !training) localSeason = (localSeason + 1) % 4;
  renderedCats = null;
  game = new Rollback(
    equip(training ? practice(skin) : start(mode, skins, opening)),
    humans,
    !peer,
    24,
  );
  arena(game.s, me, mageLooks(skins));
  track(game.s);
  $("radar").classList.toggle("city", game.s.mode === 4);
  $("radar").dataset.pickups = "";
  $("radar").innerHTML = skins.map(() => "<i></i>").join("");

  eDown = null;
  directions.clear();
  rollAim = null;
  heldBasic = false;
  repeat = null;
  armed = null;
  $("reset").hidden = $("lab").hidden = !training;
  setLab(training && !$("frameData").hidden);
  selected = 0;
  cast = 0;
  mouse = null;
  pendingAim = null;
  finished = false;
  running = true;
  score("corrida");
  last = performance.now();
  acc = 0;
  showDetails(false);
  $("areaCast").hidden = skin >= 16 || skin === 9;
  $("hud").hidden = false;
  $("lobby").hidden = true;
  $("keys").innerHTML = kits[skin]
    .map(
      ({ icon, name, seconds, description }, i) =>
        `<div title="${description} · ${seconds}s" class="rune" style="--ink:${colors[icon]}"><div class="jewel">${skillIcon(skin, i)}<strong></strong><kbd>${keyLabel[i]}</kbd></div><label>${name}</label></div>`,
    )
    .join("");
  const primary = $("keys").firstElementChild;
  primary.insertAdjacentHTML(
    "beforeend",
    '<span class="rhythm" aria-hidden="true">' +
      "<i></i>".repeat([7, 10].includes(skin) ? 0 : chainSize(skin)) +
      "</span>",
  );

  if (skin === 9)
    $("keys").children[1].insertAdjacentHTML(
      "beforeend",
      '<span class="rhythm energy" aria-hidden="true"></span>',
    );
  if ([2, 13].includes(skin))
    primary.querySelector(".rhythm").classList.add("energy");
  $("moveHint").textContent =
    skin >= 18
      ? skin === 19
        ? "Segure M2 · Guie com o cursor"
        : "R · Guie com o cursor"
      : skin >= 16
        ? "Segure E até 1 s · Solte para avançar"
        : skin >= 12
          ? "E · " + kits[skin][2].name
          : skin === 11
            ? "E · Sobrecarga"
            : skin === 10
              ? "E · Roda encantada"
              : skin === 5
                ? "M2 · Tombo · E · Couraça"
                : skin === 7
                  ? "E · Caçada · Shift+E → M1"
                  : skin === 9
                    ? "M2 · Segure para girar · E → M1"
                    : aimedE(skin)
                      ? "E → M1" + (skin === 9 ? "" : " · Shift+E → M1")
                      : "Segure E · Área";
  if (aimedE(skin))
    $("keys").lastElementChild.title += " · E e M1 para confirmar";
  if (skin !== 9 && skin < 16)
    $("keys").lastElementChild.title +=
      " · " +
      altKey(skin) +
      " para " +
      skies[skin].name +
      " (" +
      skies[skin].seconds +
      "s)";
  $("special").title = ultimates[skin][2];
  $("timer").textContent = "";
  $("special").style.setProperty("--ink", ultimates[skins[me]][3]);
  $("bars").innerHTML = skins
    .map(
      () =>
        '<div class="bar"><small></small><span></span><div><i></i></div><em></em></div>',
    )
    .join("");
}
$("dummy").onclick = $("reset").onclick = () => launch([skin, 0], [0], 0, true);
$("play").onclick = () => launch(botRoster(mode, skin), [0], 0);
function send(m, skip) {
  links.forEach((c) => {
    if (c !== skip && c.open) c.send(m);
  });
}
function allReady() {
  return (
    players.length === count(mode) &&
    ready.length === players.length &&
    ready.every(Boolean)
  );
}
function room() {
  $("lobby").classList.add("inRoom");
  $("training").hidden = $("online").hidden = $("modes").hidden = true;
  $("room").hidden = false;
  $("begin").hidden = !host;
  $("code").textContent =
    "SALA " +
    code +
    " · " +
    modes[mode] +
    " · " +
    players.length +
    "/" +
    count(mode);
  $("modeGuide").hidden = true;
  $("members").replaceChildren();
  $("lineup").hidden = !teamMode(mode);
  if (teamMode(mode)) {
    const allies = players
      .filter((_, i) => i % 2 === me % 2)
      .map((id) => builds[id].role);
    $("lineup").innerHTML =
      "Time " +
      (me % 2 ? "B" : "A") +
      "　" +
      teamRoles
        .map(
          (role) =>
            '<span data-role="' +
            role +
            '">' +
            roleIcon[role] +
            " " +
            role +
            " " +
            allies.filter((r) => r === role).length +
            "</span>",
        )
        .join("　");
  }
  for (let i = 0; i < count(mode); i++) {
    const row = document.createElement("div");
    if (i < players.length) {
      const team = teamMode(mode) ? (i % 2 ? "B · " : "A · ") : "";
      row.classList.toggle("ready", ready[i]);
      row.innerHTML =
        portrait(signatureCats[players[i]]) +
        `<span><b>${team}${identities[players[i]][0]} · ${classes[players[i]][0]}${i === me ? " · você" : ""}</b><small data-role="${builds[players[i]].role}">${roleIcon[builds[players[i]].role]} ${builds[players[i]].role} · ${breeds[signatureCats[players[i]]].name}</small></span><em>${ready[i] ? "✓ Pronto" : "Escolhendo"}</em>`;
    } else
      row.textContent =
        (teamMode(mode) ? (i % 2 ? "B · " : "A · ") : "") +
        "Aguardando jogador";
    $("members").append(row);
  }
  $("ready").textContent = ready[me] ? "Cancelar pronto" : "Estou pronto";
  $("ready").setAttribute("aria-pressed", String(!!ready[me]));
  $("begin").disabled = !allReady();
  const missing = count(mode) - players.length;
  status(
    missing
      ? "Aguardando " +
          missing +
          (missing === 1 ? " jogador" : " jogadores") +
          " · Compartilhe o código"
      : allReady()
        ? host
          ? "Todos prontos!"
          : "Aguardando o anfitrião…"
        : !ready[me]
          ? "Confirme em “Estou pronto” para jogar."
          : "Aguardando os outros jogadores confirmarem.",
  );
}
function publishRoom() {
  room();
  for (const link of links)
    if (link.open && link.slot)
      link.send({ players, ready, mode, round, slot: link.slot });
}
function chooseInRoom(ok) {
  if (!peer || game || !players.length) return;
  if (!host) {
    send({ skin, ready: ok, round });
    return;
  }
  players[0] = skin;
  ready[0] = ok;
  publishRoom();
}
$("ready").onclick = () => chooseInRoom(!ready[me]);
function removePlayer(c, p) {
  if (peer !== p || !links.includes(c)) return;
  if (host && finished) chooseResult(false);
  if (!host || (game && !finished))
    return leave("Um jogador saiu. Sala encerrada.");
  links = links.filter((l) => l !== c);
  if (!c.slot) {
    room();
    return;
  }
  for (const list of [players, ready]) list.splice(c.slot, 1);
  for (const link of links) if (link.slot > c.slot) link.slot--;
  if (teamMode(mode)) ready.fill(false);
  publishRoom();
}
function listen(c, p) {
  // A connection event can reach the lobby before either side sees "open".
  // Enroll only once and keep announcing the guest until the host confirms.
  if (host && !game && players.length < count(mode))
    status("Jogador conectando…");
  const enroll = () => {
    if (links.includes(c) || !c.open) return;
    if (peer !== p) return;
    if (host && (game || links.length >= count(mode) - 1)) {
      c.send({ full: true });
      setTimeout(() => c.close(), 500);
      return;
    }
    links.push(c);
    openLane(c, (m) => {
      if (peer === p && links.includes(c)) receiveInputs(c, m);
    });
    c.sentAt = performance.now();
    c.send({ ping: c.sentAt });
    if (!host) {
      status("Conectado. Aguardando confirmação da sala…");
      const announce = () => {
        if (p !== peer || !c.open || players.length || game) return;
        c.send({ skin });
        setTimeout(announce, 800);
      };
      announce();
    } else if (!game) status("Recebendo o gato do jogador…");
  };
  c.on("open", enroll);
  if (c.open) enroll();
  setTimeout(() => {
    if (p !== peer || game || !host || c.slot) return;
    removePlayer(c, p);
    c.close();
    if (players.length < count(mode))
      status("Entrada não confirmada. Peça para o jogador entrar de novo.");
  }, 15000);
  c.on("data", (m) => {
    if (p !== peer || !m) return;
    enroll();
    if (!links.includes(c)) return;
    if (m.fastReady) {
      c.fastReady = true;
      return;
    }
    if (game && m.round === round) {
      if (m.repair !== undefined) {
        recovery.reply(game, me, c, round, m, performance.now());
        return;
      }
      if (loading && host && m.loaded && c.slot) {
        loading.add(c.slot);
        syncStart();
        return;
      }
      if (loading && !host && Number.isFinite(m.startIn)) {
        startAt = performance.now() + Math.max(0, Math.min(650, m.startIn));
        loading = null;
        return;
      }
      if (host && typeof m.restart === "boolean")
        return resolveResult(c.slot, m.restart);
      if (!host && m.back) {
        roomRequested = true;
        return returnToRoom();
      }
      if (!host && m.votes) return showVotes(m.votes);
    }
    if (Number.isFinite(m.ping)) {
      c.send({ pong: m.ping });
      return;
    }
    if (Number.isFinite(m.pong) && m.pong === c.sentAt) {
      const sample = Math.max(1, performance.now() - m.pong);
      c.rtt = Math.round(c.rtt ? c.rtt * 0.72 + sample * 0.28 : sample);
      return;
    }
    if (
      host &&
      (!game || finished) &&
      (m.round === round || !c.slot) &&
      isPlayable(m.skin)
    ) {
      if (c.slot && m.ready === undefined) {
        publishRoom();
        return;
      }
      if (!c.slot) c.slot = players.length;
      const id = c.slot;
      const changed = players[id] !== m.skin;
      players[id] = m.skin;
      ready[id] = !changed && m.ready === true;
      publishRoom();
    } else if (!host && m.full) leave("Sala cheia ou em jogo.");
    else if (
      !host &&
      validRoster(m.players) &&
      m.slot &&
      (!players.length || m.round === round)
    ) {
      if (!players.length) round = m.round;
      roomRound = m.round;
      players = m.players;
      ready = m.ready;
      mode = m.mode;
      modeGuide();
      me = m.slot;
      [...$("modes").children].forEach((b, i) =>
        b.classList.toggle("on", i === mode),
      );
      room();
      offerReturn();
    } else if (
      !host &&
      (!game || finished) &&
      m.go === me &&
      m.round === round + 1
    ) {
      // An edit can cross the start message. Use the last confirmed roster.
      if (!validRoster(m.roster) || m.roster.length !== count(m.mode)) return;
      players = m.roster;
      mode = m.mode;
      skin = players[me];
      breed = signatureCats[skin];
      launch(
        players,
        players.map((_, i) => i),
        me,
      );
    } else {
      if (Array.isArray(m.inputs) && m.inputs.length <= 16) unpack(m.inputs);
      receiveInputs(c, m);
    }
  });
  c.on("close", () => removePlayer(c, p));
  c.on("error", () => removePlayer(c, p));
  enroll();
}
function receiveInputs(c, m) {
  if (
    !game ||
    finished ||
    m.round !== round ||
    !Array.isArray(m.inputs) ||
    m.inputs.length > 16
  )
    return;
  const i = host ? c.slot : m.i;
  if (i === me || !game.humans.includes(i)) return;
  const accepted = m.inputs.filter(
    (row) => Array.isArray(row) && game.enqueue(row[0], i, row[1]),
  );
  if (!accepted.length) return;
  if (!host && i === 0) hostClock.observe(accepted);
  if (host)
    for (const other of links)
      if (other !== c && other.open) deliver(other, round, i, accepted);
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
  let id = "magicats-sam-v79-" + code,
    p = (peer = create ? new Peer(id) : new Peer());
  // Signalling is needed for new seats only. Keep established P2P matches
  // alive and never re-initialize the roster on a second server "open".
  let initialized = false,
    retry;
  p.on("disconnected", () => {
    clearTimeout(retry);
    if (peer !== p || !initialized) return;
    retry = setTimeout(() => {
      if (peer === p && !p.destroyed && p.disconnected) p.reconnect();
    }, 2500);
  });
  p.on("error", (err) => {
    if (peer !== p) return;
    if (
      initialized &&
      ["network", "server-error", "socket-error", "socket-closed"].includes(
        err.type,
      )
    ) {
      if (!game) status("Reconectando ao servidor de salas…");
      return;
    }
    if (links.some((link) => link.open) && err.type === "peer-unavailable")
      return;
    leave("Não foi possível conectar. Confira a rede e o código.");
  });
  p.on("connection", (c) => {
    if (create && peer === p) listen(c, p);
    else c.close();
  });
  p.on("open", () => {
    if (peer !== p) return;
    if (initialized) {
      if (!game) room();
      return;
    }
    initialized = true;
    if (create) {
      players = [skin];
      ready = [false];
      room();
    } else {
      status("Ligando à sala " + code + "…");
      listen(p.connect(id, { reliable: true }), p);
    }
  });
  setTimeout(() => {
    if (peer === p && !players.length)
      leave(
        "A conexão não foi confirmada. Atualizem o jogo e tentem outra sala.",
      );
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
  if (!host || game || !allReady()) return;
  nextRound();
};
const directions = new Set();
let rollAim = null,
  rollUntil = 0;
const direction = () =>
  mobile.direction() ?? [
    Number(directions.has("KeyD")) - Number(directions.has("KeyA")),
    Number(directions.has("KeyS")) - Number(directions.has("KeyW")),
  ];
const skyRepeatMs = 650;
// 200 ms at 60 Hz. Holding a button must never reserve the next recovery.
const tapBuffer = 12;
let noteUntil = -1,
  inputNote = "";
function blocked(text) {
  inputNote = text;
  noteUntil = game.s.t + 36;
}
const skyAiming = () =>
  armed === skyCode ||
  (skin < 16 && eDown !== null && performance.now() - eDown >= 220);
const activeSkill = () =>
  skyAiming() || repeat?.source === "KeyE" ? skies[skin] : kits[skin][selected];
let labPaused = false;
function setLab(open) {
  labPaused = false;
  $("inspect").setAttribute("aria-pressed", String(open));
  $("frameData").hidden = $("frameTools").hidden = !open;
  $("pauseLab").textContent = "Pausar";
  $("stepLab").disabled = true;
}
$("pauseLab").onclick = () => {
  labPaused = !labPaused;
  $("pauseLab").textContent = labPaused ? "Retomar" : "Pausar";
  $("stepLab").disabled = !labPaused;
};
$("stepLab").onclick = () => {
  if (labPaused && running && game?.s.practice) tick();
};
$("inspect").onclick = () => setLab($("frameData").hidden);
function showDetails(open) {
  $("hud").classList.toggle("detailed", open);
  lastHud = null;
}
onkeydown = (e) => {
  if (document.querySelector("dialog[open]")) return;
  if (finished && e.code === "Escape")
    return peer ? chooseResult(false) : leave();
  if (!running && !$("lobby").hidden && !$("lobby").contains(e.target))
    navigateCats(e);
  if (!running || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === "Tab" && !e.shiftKey) {
    e.preventDefault();
    if (!e.repeat) showDetails(true);
    return;
  }
  if (e.code === "Space") e.preventDefault();
  if (e.repeat) return;
  if (game.s.practice) {
    if (e.code === "KeyF") return $("inspect").click();
    if (!$("frameData").hidden) {
      if (e.code === "KeyP") {
        $("pauseLab").click();
        return;
      }
      if (e.code === "Period" && labPaused) {
        tick();
        return;
      }
    }
  }
  if (["KeyW", "KeyA", "KeyS", "KeyD"].includes(e.code)) {
    directions.add(e.code);
    return;
  }
  if (e.code === "Space") {
    requestRoll();
    return;
  }

  if (e.code === "KeyE") {
    e.preventDefault();
    cancelBasic();
    if (!cast) {
      selected = 2;
      if (skin >= 16) {
        castAbility(2, null);
        if (skin < 18 && cast === 3) eDown = performance.now();
        selected = 0;
      } else if ([5, 7, 12, 13, 14, 15].includes(skin) && !e.shiftKey) {
        castAbility(2, null);
        selected = 0;
      } else if ([5, 7, 12, 13, 14, 15].includes(skin) || aimedE(skin)) {
        const c = game.s.cats[me];
        eDown = null;
        armed = null;
        if (!c.hp || c.slots[2].lock > tapBuffer || (skin === 9 && c.form))
          return;
        armed = e.shiftKey && skin !== 9 ? skyCode : 2;
      } else {
        armed = null;
        eDown = performance.now();
      }
    }
    return;
  }
  const slot = { KeyR: 3 }[e.code];
  if (slot) {
    e.preventDefault();
    castAbility(slot, e.code);
    return;
  }
  if (e.code === "KeyC") {
    rollAim = null;
    eDown = null;
    armed = null;
    cast = 0;
    pendingAim = null;
    selected = 0;
    heldBasic = false;
    repeat = null;
  }
  if (e.code === "Escape") leave();
};
let armed = null;
function cancelBasic() {
  repeat = null;
  if (cast === kits[skin][0].code || cast === meleeCode) {
    cast = 0;
    pendingAim = null;
  }
}
function castAbility(slot, source) {
  eDown = null;
  armed = null;
  cancelBasic();
  if (cast) {
    // A quick E/R → M2 can arrive between two simulation ticks.
    // Attach a single follow-up to that aim so cancelling clears both.
    if (
      slot === 1 &&
      (cast === 10 || cast === skyCode || cast === kits[skin][2].code)
    ) {
      const c = game.s.cats[me];
      if (c.slots[1].lock > tapBuffer) return blocked("M2 · Em recarga");
      const previous = selected;
      selected = 1;
      const point = spellTarget();
      selected = previous;
      if (
        spell(skin, kits[skin][1].code).type === "mark" &&
        point.id === undefined
      )
        return blocked("Sem alvo disponível");
      pendingAim = { ...pendingAim, follow: point };
      if (source) repeat = { slot, source };
    }
    return;
  }
  selected = slot === 3 ? 0 : slot;
  repeat = source ? { slot, source } : null;
  requestSpell(slot);
}
function world() {
  if (!mouse) return { x: 0, y: 0 };
  const [x, y] = screen(0, 0),
    dx = (mouse[0] - x) / (screen(1, 0)[0] - x),
    dy = (mouse[1] - y) / (screen(0, 1)[1] - y);
  return { x: dx, y: dy };
}
let renderedCats;
function cursorTarget(range, hook = false, aerial = false) {
  const s = game.s,
    c = s.cats[me];
  if (!mouse) return world();
  const visible = (t, p) =>
    (!c.ninjaCharge || Math.hypot(t.x - c.x, t.y - c.y) <= ninjaRange) &&
    (!hook || grabbable(t)) &&
    (!aerial || canPursue(c, t) || (c.cd <= 1 && grabbable(t))) &&
    p.x >= 0 &&
    p.x < innerWidth &&
    p.y >= 0 &&
    p.y < innerHeight;
  const project = (t) => {
    const v = renderedCats?.[t.seat] ?? t;
    const h =
      1.34 +
      grabHeight(v) +
      leapHeight(v.leap) +
      (v.lift ? liftHeight(v.lift, v.twister, v.uppercut) : 0);
    const [x, y] = screen(v.x, v.y, h);
    return { x, y };
  };
  const target = selectTarget(
    s,
    c,
    { x: mouse[0], y: mouse[1] },
    range,
    visible,
    project,
  );
  return target.id === undefined ? world() : target;
}
// A cursor over a visible model refers to its feet on the ground plane.
function spellTarget() {
  const ground = world();
  if (skin !== 9 && (skyAiming() || repeat?.source === "KeyE")) return ground;

  const s = game.s,
    u = screen(1, 0)[0] - screen(0, 0)[0];
  const skill = spell(skin, activeSkill().code);
  if (skill.type === "mark") return cursorTarget(skill.range, skill.hook);
  if (
    touchLock != null &&
    selected < 2 &&
    armed !== 3 &&
    skill.type !== "snowball"
  ) {
    const t = s.cats[touchLock];
    if (t?.hp && !t.hidden)
      return aimedAt(s, { x: t.x, y: t.y, id: touchLock, touch: true }, skill);
  }
  if (skin >= 12 && !skill.basic && !s.cats[me].kiBeam) return ground;
  if (skill.type === "snowball") return cursorTarget();
  let best = 1,
    point = ground;
  if (mouse)
    for (const cat of s.cats) {
      if (
        !cat.hp ||
        cat.hidden ||
        cat === s.cats[me] ||
        (cat.team === s.cats[me].team && !(skin === 2 && skill.basic))
      )
        continue;
      const [x, y] = screen(cat.x, cat.y, 1.34);
      const score =
        ((mouse[0] - x) / (0.98 * u)) ** 2 + ((mouse[1] - y) / (1.23 * u)) ** 2;
      if (score < best) {
        best = score;
        point = { x: cat.x, y: cat.y, id: s.cats.indexOf(cat) };
      }
    }

  if (mouse && skill.basic && point.id === undefined && !armed && !skyAiming())
    point = assistBasic(s, s.cats[me], ground);
  return point.id !== undefined ? aimedAt(s, point, skill) : point;
}
function aimedAt(s, point, skill) {
  const t = s.cats[point.id];
  if (!t?.hp) return point;
  const prev = game.history.get(s.t - 1)?.before.cats[point.id];
  const { x, y } = leadTarget(s.cats[me], t, prev, skill, point.touch);
  return { x, y, id: point.id, touch: point.touch };
}
function requestSpell(index, automatic = false) {
  const c = game.s.cats[me];
  if (
    c.kiBeam ||
    c.spirit ||
    c.sandHold ||
    c.sandCast ||
    (c.skin === 12 && c.form) ||
    c.captive != null ||
    c.grabbing != null ||
    cast ||
    !c.hp ||
    c.freeze > 13
  )
    return;
  if (skin === 9 && index === 1 && c.exhausted) return;
  const remaining = index === 3 ? c.ultimate : c.slots[index].lock;
  if (remaining > (automatic ? 1 : tapBuffer)) {
    if (!automatic)
      blocked(
        (keyLabel[index] || "R") +
          " · Recarga " +
          (Math.ceil(remaining / 6) / 10).toFixed(1) +
          "s",
      );
    return;
  }
  if (index === 3) {
    if (c.armor || c.form || c.spirit || c.kiBeam) return;
    cast = 10;
    pendingAim =
      skin === 10
        ? cursorTarget()
        : skin === 9
          ? world()
          : [8, 11].includes(skin)
            ? world()
            : spellTarget();
    return;
  }
  if (skin === 9 && index === 2 && c.form) return;
  const cmd = kits[skin][index].code;
  const magic = spell(skin, cmd);
  if (
    mobilityE(skin, cmd) &&
    (c.snare > 9 || c.push > 9 || (skin === 9 && c.form))
  )
    return;
  const point = spellTarget();
  if (
    automatic &&
    index === 0 &&
    skin === 7 &&
    !canAutoClaw(game.s, c, point.x - c.x, point.y - c.y)
  )
    return;
  if (
    magic.type === "mark" &&
    !canMark(game.s, c, game.s.cats[point.id], magic.range)
  ) {
    if (!automatic) blocked("Sem alvo disponível");
    return;
  }
  cast = index === 0 && c.armor ? meleeCode : cmd;
  pendingAim = point;
}
function repeatReady(c) {
  if (
    !repeat ||
    c.kiBeam ||
    c.spirit ||
    c.sandHold ||
    c.sandCast ||
    (c.skin === 12 && c.form) ||
    cast ||
    !c.hp ||
    c.rolling ||
    c.pouncing ||
    c.freeze ||
    c.lift ||
    c.stun ||
    c.cd > 1
  )
    return;
  const { slot, source } = repeat;
  // Simulation ticks down cooldowns before applying the command.
  if (slot !== 3 && c.slots[slot].lock > 1) return;
  selected = slot === 3 ? 0 : slot;
  if (source === "KeyE") {
    cast = skyCode;
    pendingAim = skin === 9 ? spellTarget() : world();
  } else requestSpell(slot, true);
}
onkeyup = (e) => {
  if (e.code === "Tab") showDetails(false);
  directions.delete(e.code);
  if (repeat?.source === e.code) {
    repeat = null;
    if (e.code === "KeyE") eDown = null;
    return;
  }
  if (e.code === "KeyE" && eDown !== null) releaseE();
};
function releaseE() {
  if (skin >= 16) {
    eDown = null;
    return;
  }
  const sky = skyAiming();
  eDown = null;
  if (!running || finished || !game || cast) return;
  if (!sky) return castAbility(2, null);
  const c = game.s.cats[me];
  if (!c.hp || c.freeze > 13 || c.slots[2].lock > tapBuffer) return;
  cast = skyCode;
  pendingAim = skin === 9 ? spellTarget() : world();
}
function requestRoll() {
  eDown = null;
  const c = game.s.cats[me];
  if (
    c.hp &&
    c.captive == null &&
    c.grabbing == null &&
    !c.hookAt &&
    rollWait(c) <= tapBuffer
  ) {
    // Cancel earlier attacks here, so a later click in this same frame survives.
    cast = 0;
    repeat = pendingAim = armed = null;
    noteUntil = -1;
    rollUntil = game.s.t + tapBuffer;
    const [x, y] = direction(),
      point = world();
    rollAim = x || y ? [x, y] : mouse ? [point.x - c.x, point.y - c.y] : [0, 0];
  }
}
let touchLock;
function touchAim({ direct, point }) {
  const s = game.s,
    c = s.cats[me];
  const origin = screen(c.x, c.y);
  const gain = Math.min(innerWidth, innerHeight) / 148;
  const aim = direct
    ? point
    : point && [origin[0] + point[0] * gain, origin[1] + point[1] * gain];
  let best = Infinity;
  touchLock = undefined;
  mouse = aim;
  for (const t of s.cats) {
    if (!canMark(s, c, t, arenaSize(s) * 2)) continue;
    const p = screen(t.x, t.y);
    if (p[0] < 0 || p[0] >= innerWidth || p[1] < 0 || p[1] >= innerHeight)
      continue;
    const d = Math.hypot(t.x - c.x, t.y - c.y);
    const score = aimScore(
      origin,
      direct ? screen(t.x, t.y, 1.25) : p,
      aim,
      direct,
      d,
    );
    if (score < best) {
      best = score;
      mouse = p;
      touchLock = t.seat;
    }
  }
  if (!mouse) {
    const [dx, dy] = direction();
    mouse = screen(
      c.x + 10 * (dx || dy ? dx : Math.sin(c.angle)),
      c.y + 10 * (dx || dy ? dy : Math.cos(c.angle)),
    );
  }
}
const mobile = touchControls($("hud"), {
  active: () => running && !finished && game,
  aim: touchAim,
  roll: requestRoll,
  start(slot) {
    if (slot === 0) {
      heldBasic = true;
      castAbility(0, "mouse");
    } else if (slot === 1 && (skin === 9 || skin === 19)) {
      castAbility(1, "secondary");
    } else if (slot === 2 && (skin === 16 || skin === 17)) {
      castAbility(2, null);
      if (cast === 3) eDown = performance.now();
    } else if (slot === 3 && skin === 18) {
      castAbility(3, null);
    } else {
      cancelBasic();
      selected = slot === 3 ? 0 : Math.min(slot, 2);
      armed = slot === 4 ? skyCode : slot;
    }
  },
  end(slot, cancel) {
    if (slot === 0) heldBasic = false;
    if (repeat?.source === "mouse" || repeat?.source === "secondary")
      repeat = null;
    eDown = null;
    const queued = armed;
    armed = null;
    if (!cancel && queued !== null && running && !finished) {
      if (queued === skyCode) {
        const c = game.s.cats[me];
        if (!cast && c.hp && c.slots[2].lock <= tapBuffer) {
          cast = skyCode;
          pendingAim = world();
        }
      } else castAbility(slot, null);
    }
    selected = 0;
    touchLock = undefined;
  },
});
onblur = () => {
  mobile.reset();
  touchLock = undefined;
  showDetails(false);
  armed = null;
  eDown = null;
  heldBasic = false;
  repeat = null;
  directions.clear();
  rollAim = null;
  pendingAim = null;
  cast = 0;
};
onmouseup = (e) => {
  if (e.button === 0) heldBasic = false;
  if (
    (e.button === 0 && repeat?.source === "mouse") ||
    (e.button === 2 && repeat?.source === "secondary")
  )
    repeat = null;
};
onpointermove = (e) => {
  if (e.pointerType === "touch") return;
  touchLock = undefined;
  mouse = [e.clientX, e.clientY];
};
$("hud").oncontextmenu = (e) => e.preventDefault();
// Mouse events report the second button even while the first is held.
$("hud").onmousedown = (e) => {
  if (!running || e.target.closest("button")) return;
  mouse = [e.clientX, e.clientY];
  if (eDown !== null && e.button === 0) return releaseE();
  const rune = e.target.closest(".rune");
  if (e.target.closest("footer")) {
    repeat = null;
    if (e.button === 0 && (rune || e.target.closest("#special"))) {
      const i = rune ? [...$("keys").children].indexOf(rune) : 3;
      cancelBasic();
      if ([5, 7, 12, 13, 14, 15, 16, 17].includes(skin) && i === 2) {
        castAbility(2, null);
        selected = 0;
        return;
      }
      armed = i;
      selected = i === 3 ? 0 : i;
    }
    return;
  }
  if (e.button === 2 && (armed === skyCode || (armed === 2 && aimedE(skin)))) {
    armed = null;
    selected = 0;
    return;
  }
  if (e.button === 2) armed = null;
  if (e.button === 0 && armed !== null) {
    const i = armed;
    if (i === skyCode || (i === 2 && aimedE(skin))) {
      const c = game.s.cats[me];
      heldBasic = false;
      if (
        cast ||
        !c.hp ||
        c.freeze > 13 ||
        c.slots[2].lock > tapBuffer ||
        (i === 2 && (c.snare > 9 || c.push > 9 || (skin === 9 && c.form)))
      )
        return;
      pendingAim = spellTarget();
      cast = i === skyCode ? skyCode : kits[skin][2].code;
      armed = null;
      selected = 0;
      return;
    }
    armed = null;
    heldBasic = i === 0;
    castAbility(i, "mouse");
    return;
  }
  if (e.button === 2) castAbility(1, "secondary");
  if (e.button === 0) {
    heldBasic = true;
    if (!repeat) castAbility(0, "mouse");
    else if (!cast && repeat.slot > 0) {
      const previous = selected;
      selected = 0;
      requestSpell(0);
      selected = previous;
    }
  }
};
// Send all ticks produced by this frame together. No extra frame of delay.
const outbound = [];
function flushInputs() {
  if (!outbound.length) return;
  const rows = outbound.splice(0);
  for (const link of links) if (link.open) deliver(link, round, me, rows);
}
function tick() {
  let { s } = game,
    t = s.t,
    c = s.cats[me];
  if (s.end) {
    flushInputs();
    if (Math.min(...game.last) >= t - 1) {
      results(s);
    }
    return;
  }
  if (!game.frames.get(t)?.[me]) {
    if (
      skin < 16 &&
      eDown !== null &&
      performance.now() - eDown >= skyRepeatMs
    ) {
      repeat = { slot: 2, source: "KeyE" };
      eDown = null;
    }
    mobile.track();
    if (rollAim && t > rollUntil) rollAim = null;
    if (!rollAim) repeatReady(c);
    if (
      !cast &&
      heldBasic &&
      armed === null &&
      !rollAim &&
      !c.rolling &&
      !c.pouncing &&
      !c.leap &&
      c.cd <= 1 &&
      c.slots[0].lock <= 1 &&
      eDown === null
    ) {
      const previous = selected;
      selected = 0;
      requestSpell(0, true);
      if (repeat?.slot > 0) selected = previous;
    }
    // Keep mobility queued through the tail of rolls, impacts and recovery.
    const mobility = mobilityE(skin, cast);
    if (mobility && (c.snare > 9 || c.push > 9 || (skin === 9 && c.form))) {
      cast = 0;
      pendingAim = null;
    }
    const queuedSlot = cast
      ? kits[skin].findIndex((move) => move.code === cast)
      : -1;
    const basic = cast === meleeCode || cast === kits[skin][0].code;
    const fire =
      !c.kiBeam &&
      !c.spirit &&
      !c.ninjaCharge &&
      !c.ninjaDash &&
      !rollAim &&
      !c.rolling &&
      !c.pouncing &&
      !c.leap &&
      !c.windup &&
      c.captive == null &&
      c.grabbing == null &&
      (cast !== 10 || c.ultimate <= 1) &&
      (queuedSlot < 0 || c.slots[queuedSlot].lock <= 1) &&
      (cast !== skyCode || c.slots[2].lock <= 1) &&
      (!mobility ||
        (!c.leap && !c.snare && !c.push && !c.dodge && c.slots[2].lock <= 1)) &&
      cast &&
      !(c.freeze > 1) &&
      !(c.lift > 1) &&
      !(c.stun > 1) &&
      (c.cd <= 1 ||
        (skin === 9 && cast === 10 && c.airLink > t + 1) ||
        (skin === 7 && cast === kits[skin][2].code && !c.form)) &&
      (!basic || c.slots[0].lock <= 1);
    // Homing casts sample the displayed bodies at release, including queued
    // clicks and held M1 while another skill is selected.
    const magic = fire && queuedSlot >= 0 ? spell(skin, cast) : null;
    const target = fire
      ? cast === 10 && skin === 16
        ? cursorTarget(40)
        : cast === 10 && [15, 17].includes(skin)
          ? cursorTarget(staffRange, true)
          : cast === 10 && skin === 9
            ? cursorTarget(reachFor(9), false, true)
            : magic?.type === "mark"
              ? cursorTarget(magic.range, magic.hook)
              : magic?.type === "snowball" || (cast === 10 && skin === 10)
                ? cursorTarget()
                : basic && pendingAim?.id !== undefined
                  ? aimedAt(s, pendingAim, spell(skin, kits[skin][0].code))
                  : pendingAim
      : heldBasic && isRay(c) && selected === 0
        ? spellTarget()
        : world();
    const v = [...direction(), target.x - c.x, target.y - c.y, fire ? cast : 0];
    if (
      rollAim &&
      rollWait(c) <= 1 &&
      !c.push &&
      !c.dodge &&
      !c.leap &&
      c.captive == null &&
      c.grabbing == null &&
      !c.hookAt
    ) {
      v[2] = rollAim[0];
      v[3] = rollAim[1];
      v[4] = rollCode;
      rollAim = null;
    } else if (c.rolling) v[4] = 0;
    if (fire) {
      noteUntil = -1;
      if (magic?.type === "mark") {
        if (canMark(s, c, s.cats[target.id], magic.range)) v.push(target.id);
        else {
          v[4] = 0;
          blocked("Alvo fora de alcance ou protegido");
        }
      }
      pendingAim = pendingAim?.follow ?? null;
      cast = pendingAim ? kits[skin][1].code : 0;
      if (cast) selected = 1;
    }
    if (heldBasic && isRay(c) && !c.rolling && v[4] !== rollCode) v[5] = -1;
    if (c.kiBeam) {
      const aim = spellTarget();
      v[2] = aim.x - c.x;
      v[3] = aim.y - c.y;
      v[4] = 0;
      if (repeat?.source === "secondary" || repeat?.slot === 1) v[5] = -2;
    }
    if (c.ninjaCharge) {
      const aim = cursorTarget(ninjaRange);
      v[2] = aim.x - c.x;
      v[3] = aim.y - c.y;
      v[4] = eDown !== null ? 3 : 0;
    }
    // Release is a zero-button input but still needs the exact cursor distance.
    const input =
      peer && !c.kiBeam && !c.ninjaCharge
        ? sampleFacing(v, t, game.frames.get(t - 1)?.[me])
        : v;
    game.put(t, me, input);
    if (peer) outbound.push([t, input]);
  }
  game.advance();
}
let lastHud,
  lastSelected,
  hudTime = 0;
function hud(s, now, aimPoint) {
  const radius = arenaSize(s);
  const detailed = $("hud").classList.contains("detailed");
  const update =
    lastHud !== game ||
    lastSelected !== selected ||
    now - hudTime >= 48 ||
    s.end;
  if (update) {
    lastHud = game;
    lastSelected = selected;
    hudTime = now;
  }

  const c = s.cats[me];
  if (update) {
    $("clock").textContent = finished
      ? (s.end < 0 ? "Empate" : s.end === c.team + 1 ? "Vitória!" : "Derrota") +
        " · Sair para voltar"
      : game.waiting
        ? "Recuperando comandos…"
        : modes[mode] + "　" + Math.ceil((endAtTick(s) - s.t) / 60) + "s";
    if (peer && !game.waiting && !s.end) {
      const ping = Math.max(...links.map((l) => l.rtt || 0));
      if (ping) $("clock").textContent += " · " + ping + " ms";
    }
    if (peer && now < startAt)
      $("clock").textContent = loading ? "Sincronizando arena…" : "Prepare-se!";
    if (s.end && !finished) $("clock").textContent = "Confirmando resultado…";
    const u = ultimates[c.skin];
    const index = seasonAt(s.t, s.opening),
      [season, ids, tone] = seasons[index],
      next = Math.ceil((seasonTicks - (s.t % seasonTicks)) / 60);
    $("season").style.color = tone;
    $("belt").parentElement.dataset.season = index;
    $("season").textContent = season + " · " + next + "s";
    $("seasonEffect").textContent =
      next <= 4 && (s.t < 3 * seasonTicks || s.practice)
        ? "Em breve · " + seasons[(index + 1) % 4][0]
        : ids.map((id) => elements[id]).join(" · ") + " +12%";
    $("health").style.setProperty("--level", (100 * c.hp) / c.max + "%");
    $("health").classList.toggle("critical", c.hp / c.max < 0.25);
    exchange(s, me).forEach((row, side) => {
      const line = $("exchange").children[side];
      line.hidden = !row || finished;
      if (line.hidden) return;
      const other = s.cats[row.other],
        name = !other
          ? "Arena"
          : other.dummy
            ? "Espantalho"
            : classes[other.skin][0];
      line.querySelector("b").textContent = (side ? "−" : "") + row.amount;
      line.querySelector("span").textContent =
        name + (row.count > 1 ? " · " + row.count + " hits" : "");
      line.style.opacity = Math.min(1, (90 - s.t + row.tick) / 18);
    });
    $("vital").textContent = c.hp + " / " + c.max;
    const wait = rollWait(c);
    $("roll").textContent = document.documentElement.classList.contains("touch")
      ? wait
        ? (Math.ceil(wait / 6) / 10).toFixed(1) + "s"
        : "Rolar"
      : rollAim
        ? "Esquiva na fila"
        : wait
          ? "Espaço · " + (Math.ceil(wait / 6) / 10).toFixed(1) + "s"
          : "Espaço · Rolar";
    $("roll").style.setProperty(
      "--fill",
      100 * Math.max(0, 1 - wait / rollCooldown) + "%",
    );
    if (c.ultimate || c.armor || c.form)
      $("timer").textContent = c.ultimate
        ? (Math.ceil(c.ultimate / 6) / 10).toFixed(1) + "s"
        : c.armor
          ? "◆ " + c.armor
          : c.form
            ? "Ativa"
            : "✦";
    else if (!$("timer").firstElementChild)
      $("timer").innerHTML =
        c.skin >= 16
          ? skillIcon(c.skin, 3)
          : c.skin === 15
            ? emblem(15)
            : glyph(affinity[c.skin]);
    $("special").classList.toggle(
      "ready",
      !c.ultimate && !c.armor && !c.form && !c.cd,
    );
    $("special").style.setProperty(
      "--level",
      100 * (1 - c.ultimate / (60 * u[1])) + "%",
    );
    $("ult").textContent = u[0] + (c.ultimate || c.cd ? "" : " · PRONTA");
    $("ult").style.color = c.ultimate ? "#bdc4c7" : u[3];
    const skill =
      selected === 2 && c.skyCast && c.slots[2].lock
        ? skies[c.skin]
        : activeSkill();
    $("quick").textContent = skill.description;
    if (pounceRange[c.skin])
      $("roll").textContent +=
        " · Bote " +
        (c.pounceCD ? (Math.ceil(c.pounceCD / 6) / 10).toFixed(1) + "s" : "✓");
    if (c.armor || c.form) {
      $("ult").textContent =
        u[0] +
        "　" +
        (c.armor
          ? "◆ " + c.armor + " / 65"
          : (Math.ceil(c.form / 6) / 10).toFixed(1) + "s");
      $("ult").style.color = u[3];
      $("quick").textContent = [
        "Time +4 HP/s · Água, raio e gelo +25%",
        "Seis ondas · Saia dos círculos",
        "Cura ampliada · Recarga aliada +50%",
        "Luas 0,9 s · Mísseis rápidos · Dano +10%",
        "Seis ondas · Desvie dos raios",
        "Queda da Montanha",
        "Cerejeiras · Recarga +33% · Plantas 13 m",
        "Frenesi · Sete cortes com dreno",
        "Três acertos congelam por 1,5 s",
        "Constelação · Cinco cortes",
        "18 notas · Busque cobertura",
        "Trovoadas · Cegueira",
      ][c.skin];
    }
    const warning = s.cats
      .filter((b) => b.form && b.hp && [0, 1, 4, 6].includes(b.skin))
      .map((b) => ultimates[b.skin][0] + " " + Math.ceil(b.form / 60) + "s")
      .join(" · ");
    $("notice").textContent = warning
      ? warning
      : c.buffTime
        ? charms[c.buff][1] + " · " + Math.ceil(c.buffTime / 60) + " s"
        : c.haste
          ? "Velocidade ↑"
          : !detailed
            ? ""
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
      if (s.t >= closeAt(s) - 300 && s.t < closeAt(s))
        $("notice").textContent =
          "Arena fecha em " + Math.ceil((closeAt(s) - s.t) / 60) + "s";
      if (s.t >= closeAt(s))
        $("notice").textContent =
          Math.hypot(c.x, c.y) > safeRadius(s)
            ? "⚠ Volte para o centro!"
            : "O círculo está fechando";
      $("radar").style.setProperty(
        "--safe",
        (94 * safeRadius(s)) / radius + "%",
      );
      $("radar").classList.toggle("closing", s.t >= closeAt(s));
    } else $("radar").classList.remove("closing");

    if (echoReady(s, c))
      $("notice").textContent = "☾ Nona Vida · role para deixar um eco";
    if (c.echo)
      $("notice").textContent =
        "☾ " +
        (c.echo / 60).toFixed(1) +
        "s · Acerte M1 para drenar ou volte ao eco para recuperar E";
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
    if (!s.practice && detailed) {
      const dps = (c.dealt * 60) / Math.max(60, s.t - (c.damageSince ?? s.t));
      $("clock").textContent +=
        " · " +
        c.dealt +
        " dano · " +
        dps.toFixed(1) +
        " DPS" +
        (c.absorbed ? " · " + c.absorbed + " escudo" : "");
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
        el.textContent = ["◆", "◆", "◆", "♥", "➤", "⬟", "✚", "☾", "✦"][d.kind];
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
      el.textContent = a.contested
        ? "!"
        : a.progress
          ? "◔"
          : sanctuaries[i].icon;
    });
    const active = sanctuaries
      .filter((a) => c.boons & a.bit)
      .map((a) => a.icon + " " + a.label)
      .join("\n");
    if ($("boons").textContent !== active) $("boons").textContent = active;
    const radar = $("radar");
    const rhythm = $("keys").querySelector(".rhythm");
    if (c.energy != null) {
      const meter = $("keys").querySelector(".energy");
      meter.style.setProperty(
        "--energy",
        (100 * c.energy) / energyMax(c) + "%",
      );
      meter.classList.toggle("empty", !!c.exhausted);
    }
    rhythm.classList.toggle("spent", c.chain === chainSize(c.skin));
    rhythm.classList.toggle("ready", c.chain === chainSize(c.skin) - 1);
    if (s.practice && !$("frameData").hidden) {
      const [hero, dummy] = game.s.cats;
      $("frameData").textContent = [
        "60 Hz · Quadro " + s.t,
        document.documentElement.classList.contains("touch")
          ? labPaused
            ? "Pausado"
            : "Em tempo real"
          : labPaused
            ? "P · Retomar   . · +1 f"
            : "P · Pausar e avançar",
        "Preparo       " + (s.startup || 0) + " f",
        "Recuperação   " + (s.recovery || 0) + " f",
        "Hitstun¹      " + (dummy.lastStun || 0) + " f",
        "AGORA  ·  FRAMES RESTANTES",
        "M1            " + hero.slots[0].lock,
        "M2 / E        " + hero.slots[1].lock + " / " + hero.slots[2].lock,
        "Trava geral   " + hero.cd,
        "Rolagem       " + rollWait(hero),
        dummy.lift
          ? "Alvo no ar    " + dummy.lift
          : "Stun do alvo  " + (dummy.stun || 0),
        "Gelo do alvo  " + (dummy.freeze || 0),
        "¹ Último impacto direto",
        "Azul · corpo   Ouro · M1",
        "Coral · outras magias",
        "Traço · impacto anterior",
      ].join("\n");
    }
    rhythm
      .querySelectorAll("i")
      .forEach((node, i) => node.classList.toggle("lit", i < (c.chain || 0)));
    c.slots.forEach(({ lock, total }, i) => {
      const node = $("keys").children[i];
      if ((isRay(c) && i === 0) || (c.skin === 9 && i === 1)) lock = 0;
      node.classList.toggle("locked", !!lock);
      node.style.setProperty("--fill", (lock ? (100 * lock) / total : 0) + "%");
      node.classList.toggle("selected", selected === i);
      node.querySelector("strong").textContent = lock
        ? (Math.ceil(lock / 6) / 10).toFixed(1) + "s"
        : "";
    });
    if (!$("areaCast").hidden) {
      const lock = c.slots[2].lock;
      $("areaCast").textContent = lock
        ? (Math.ceil(lock / 6) / 10).toFixed(1) + "s"
        : "Área";
      $("areaCast").classList.toggle("locked", !!lock);
    }
    $("slots").textContent =
      c.armor && !selected
        ? "Esmagar · 0.9s"
        : skin === 9 && selected === 1
          ? "Whirlwind · " + Math.round((100 * c.energy) / energyMax(c)) + "%"
          : skill.name + " · " + skill.seconds + "s";
    const focus = spell(c.skin, activeSkill().code);
    const shape = delivery(focus);
    const route =
      radar.querySelector("canvas") ||
      radar.appendChild(document.createElement("canvas"));
    if (!route.width || route.width !== 280) route.width = route.height = 280;
    const pen = route.getContext("2d");
    pen.clearRect(0, 0, 280, 280);
    if (s.mode === 4) {
      const k = 131.6 / radius;
      for (const { x, y, size, monument } of cityCover) {
        pen.fillStyle =
          monument === "fountain"
            ? "#84e9ef"
            : monument === "shop"
              ? "#ffd18c"
              : "#07262bce";
        pen.beginPath();
        pen.arc(140 + k * x, 140 + k * y, size * k, 0, 2 * Math.PI);
        pen.fill();
      }
    }
    if (
      mouse &&
      c.hp &&
      focus.type !== "snowball" &&
      (shape.line || shape.shot || shape.sphere)
    ) {
      const target = aimPoint,
        angle = Math.atan2(target.x - c.x, target.y - c.y);
      const d = clearDistance(
        s,
        c,
        angle,
        focus.returnAfter
          ? focus.returnAfter * 0.53 * (c.buff === 2 ? 1.25 : 1)
          : shape.range,
      );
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
      const target = s.cats[aimPoint.id];
      $("quick").textContent = canMark(s, c, target, focus.range)
        ? "Alvo na mira"
        : target
          ? "Fora de alcance ou sem visão"
          : "Aponte sobre um inimigo";
    }
    if (!selected && mouse && c.hp) {
      const t = s.cats[aimPoint.id];
      if (t) {
        const dx = t.x - c.x,
          dy = t.y - c.y,
          d = Math.hypot(dx, dy);
        const melee = !!pounceRange[c.skin];
        const reach = melee
          ? c.pounceCD || c.snare
            ? reachFor(c.skin)
            : pounceRange[c.skin]
          : focus.guided || focus.homingWind
            ? focus.range * (c.buff === 2 ? 1.25 : 1)
            : delivery(focus, c.buff === 2 ? 1.25 : 1).range +
              (shape.cone ? bodyRadius : 0);
        if (t.dodge) $("quick").textContent = "Esquivando";
        else if (d > reach)
          $("quick").textContent = "Fora de alcance · aproxime-se";
        else if (clearDistance(s, c, Math.atan2(dx, dy), d) < d)
          $("quick").textContent = "Alvo atrás de cobertura";
        else if (t.team === c.team && c.skin === 2)
          $("quick").textContent = "Cura aliada · " + (c.form ? 4 : 2) + " HP";
        else if (t.guard)
          $("quick").textContent = "Escudo inimigo · " + t.guard;
      }
    }
    const eButton = $("keys").lastElementChild;
    eButton.classList.toggle("aiming", skyAiming() || armed === 2);
    eButton.querySelector("label").textContent =
      skyAiming() || repeat?.source === "KeyE" || (c.skyCast && c.slots[2].lock)
        ? skies[skin].name
        : kits[skin][2].name;
    if (skyAiming() || repeat?.source === "KeyE")
      $("quick").textContent = skies[skin].description;
    $("combo").textContent = skyAiming()
      ? "Solte E ou segure para repetir · C cancela"
      : armed !== null
        ? "Clique para lançar · C cancela"
        : !c.hp
          ? "Espectador"
          : c.cd && !locked(c, skill.code)
            ? "Recuperando · " + (Math.ceil(c.cd / 6) / 10).toFixed(1) + "s"
            : locked(c, skill.code)
              ? (!selected && c.chain === chainSize(c.skin)
                  ? "Fôlego · "
                  : "Recarga · ") +
                (Math.ceil(c.slots[selected].lock / 6) / 10).toFixed(1) +
                "s"
              : (document.documentElement.classList.contains("touch")
                  ? keyLabel[selected]
                  : ["Clique esquerdo", "Clique direito", "Tecla E"][
                      selected
                    ]) + " · Pronta";
    if (repeat) {
      const remaining =
        repeat.slot === 3 ? c.ultimate : c.slots[repeat.slot].lock;
      const key = repeat.slot === 3 ? "R" : keyLabel[repeat.slot];
      $("combo").textContent =
        "↻ Auto · " +
        key +
        (remaining
          ? " · " + (Math.ceil(remaining / 6) / 10).toFixed(1) + "s"
          : "");
    }
  }
  if (c.energy != null && !selected)
    $("combo").textContent =
      (c.exhausted ? "Recarregando · " : "Energia · ") +
      Math.round((100 * c.energy) / energyMax(c)) +
      "%";
  if (c.skin === 3 && c.form) $("combo").textContent = "Mísseis · 0,15 s";
  if (c.hidden || c.cage || c.delay || c.exposed || c.poison)
    $("quick").textContent =
      (c.hidden
        ? "Invisível"
        : c.cage
          ? "Prisão do Tempo"
          : c.delay
            ? "Recarga +25%"
            : c.exposed
              ? "Dano recebido +20%"
              : "Veneno") +
      " · " +
      ((c.hidden || c.cage || c.delay || c.exposed || c.poison) / 60).toFixed(
        1,
      ) +
      "s";
  if (c.electric || c.tempo)
    $("quick").textContent =
      (c.electric ? "Sobrecarga · M1 0,18 s" : "Passo ligeiro · +30%") +
      " · " +
      ((c.electric || c.tempo) / 60).toFixed(1) +
      "s";
  if (c.cuirassUntil > s.t)
    $("combo").textContent =
      "Couraça · +30% · " + ((c.cuirassUntil - s.t) / 60).toFixed(1) + "s";
  if (c.whirl)
    $("combo").textContent =
      "Whirlwind · " + Math.round((100 * c.energy) / energyMax(c)) + "%";
  if (c.fury && !armed && !c.form)
    $("quick").textContent =
      "Caçada · " + (c.fury / 60).toFixed(1) + "s · Velocidade ↑ · Dreno 35%";
  if (
    !selected &&
    armed === null &&
    c.chain &&
    !c.channelEnd &&
    !(c.skin === 9 && c.form)
  ) {
    const n = chainSize(c.skin);
    const tag =
      c.chain === n - 1 && c.linkUntil >= s.t
        ? "Elo · M2 ou E"
        : c.chain >= n - 1
          ? finishers[c.skin][0]
          : "M1";
    $("combo").textContent =
      (c.energy != null ? $("combo").textContent + " · " : "") +
      c.chain +
      "/" +
      n +
      " · " +
      tag;
  }
  if (c.skin === 9 && c.airLink > s.t && !c.ultimate)
    $("quick").textContent = "R · Agarre no ar!";
  if (castState(c))
    $("combo").textContent =
      castState(c) +
      (c.aerial && c.grabbing != null
        ? " · " + c.airHits + (c.shadowAir ? "/6" : c.staffAir ? "/10" : "/5")
        : "");
  if (c.ninjaCharge) {
    const range = ninjaRange;
    $("combo").textContent =
      kits[skin][2].name +
      " · Superarmadura · " +
      Math.round((100 * c.ninjaCharge) / 60) +
      "%";
    $("quick").textContent =
      cursorTarget(range).id != null
        ? "Solte E para avançar"
        : `Sem alvo em ${range} m`;
  }
  if (c.ninjaDash)
    $("combo").textContent = kits[skin][2].name + " · Perseguindo";
  if (c.goldTime)
    $("quick").textContent =
      "Forma dourada · " + (c.goldTime / 60).toFixed(1) + "s";
  if (c.kiBeam) {
    const wait = c.kiBeam - c.beamDuration + c.beamPrep;
    $("combo").textContent =
      "Superarmadura · " +
      (wait > 0
        ? "Preparando · " + (wait / 60).toFixed(1) + "s"
        : "Guie o raio · " + (c.kiBeam / 60).toFixed(1) + "s");
  }
  if (armed === skyCode || (armed === 2 && aimedE(skin))) {
    $("combo").textContent = "M1 confirma · M2 ou C cancela";
    $("quick").textContent =
      armed === 2 && (c.snare || c.push)
        ? "Movimento bloqueado"
        : activeSkill().name + " · Mire na arena";
  } else if (mobilityE(skin, cast))
    $("combo").textContent = "Movimento na fila";
  if (armed !== null && document.documentElement.classList.contains("touch"))
    $("combo").textContent = "Arraste para mirar · Solte para lançar";
  if (c.channelEnd)
    $("combo").textContent =
      castState(c) + " · " + ((c.channelEnd - s.t) / 60).toFixed(1) + "s";
  const feedback =
    c.hp &&
    armed === null &&
    !castState(c) &&
    !skyAiming() &&
    (cast || s.t < noteUntil);
  if (feedback)
    $("combo").textContent = cast
      ? (cast === 10
          ? "R"
          : cast === skyCode
            ? "E"
            : (keyLabel[kits[skin].findIndex((k) => k.code === cast)] ??
              "M1")) + " · Na fila"
      : inputNote;
  const comboCue =
    c.hp &&
    s.t - c.routeAt < 40 &&
    routes[c.skin] &&
    !feedback &&
    armed === null &&
    !skyAiming() &&
    !castState(c);
  if (comboCue)
    $("combo").textContent =
      "✦ " + routes[c.skin][0] + " · " + routes[c.skin][1];
  const anchors = s.cats.map((b) => {
    if (!b.hp) return;
    const pos = screen(
      b.x,
      b.y,
      3.19 +
        grabHeight(b) +
        leapHeight(b.leap) +
        (b.lift ? liftHeight(b.lift, b.twister, b.uppercut) : 0),
    );
    if (
      pos[0] < -30 ||
      pos[0] > innerWidth + 30 ||
      screen(b.x, b.y)[1] < -12 ||
      pos[1] > innerHeight + 32
    )
      return;
    return pos;
  });
  // Compare projected bodies against the HUD without forcing a DOM layout.
  const bodies = s.cats.map((cat) => {
    if (!cat.hp) return null;
    return screen(
      cat.x,
      cat.y,
      1.45 +
        grabHeight(cat) +
        leapHeight(cat.leap) +
        (cat.lift ? liftHeight(cat.lift, cat.twister, cat.uppercut) : 0),
    );
  });
  const w = innerWidth,
    h = innerHeight;
  const near = (id, check) =>
    $(id).classList.toggle(
      "yielding",
      !detailed && bodies.some((p) => p && check(...p)),
    );
  near("belt", (x, y) => Math.abs(x - w / 2) < 215 && y > h - 132);
  near("radar", (x, y) => x < 140 && y < 150);
  near("exchange", (x, y) => x > w - 195 && y > h - (w <= 925 ? 283 : 133));
  near("clock", (x, y) => Math.abs(x - w / 2) < 145 && y < 98);
  $("hud").classList.toggle(
    "cue",
    !!(
      c.whirl ||
      c.aerial ||
      c.airLink > s.t ||
      feedback ||
      comboCue ||
      armed !== null ||
      skyAiming() ||
      castState(c) ||
      c.form ||
      c.cuirassUntil > s.t ||
      mobilityE(skin, cast) ||
      !c.hp
    ),
  );
  const plates = placePlates(anchors, me, innerWidth, detailed ? null : bodies);
  s.cats.forEach((b, i) => {
    const bar = $("bars").children[i];
    const dot = $("radar").children[i];
    const obscured =
      c.hp &&
      c.blind &&
      b.team !== c.team &&
      Math.hypot(c.x - b.x, c.y - b.y) > 5;
    dot.hidden = !b.hp || obscured;
    dot.style.left = 50 + (47 * b.x) / radius + "%";
    dot.style.top = 50 + (47 * b.y) / radius + "%";
    dot.style.background =
      i === me ? "#fff79a" : b.team === c.team ? "#6dffff" : "#ff5858";
    bar.hidden = b.hiddenGhost || !plates[i] || obscured;
    if (bar.hidden) return;
    bar.classList.toggle(
      "marked",
      !!mouse && c.hp > 0 && i === aimPoint.id && b.team !== c.team,
    );
    const hitAge = s.t - b.impactAt;
    const direct = hitAge >= 0 && hitAge < 14;
    bar.classList.toggle("struck", direct && b.impactSource === me);
    bar.classList.toggle("hurt", direct && i === me);
    bar.classList.toggle(
      "absorbed",
      b.blockKind === "shield" &&
        s.t - b.blockAt < 14 &&
        (i === me || b.blockSource === me),
    );
    const [x, y] = plates[i],
      dx = anchors[i][0] - x,
      dy = anchors[i][1] - y;
    const length = Math.hypot(dx, dy);
    bar.style.setProperty("--link", length > 20 ? length + "px" : "0px");
    bar.style.setProperty("--angle", Math.atan2(dy, dx) + "rad");
    bar.style.transform =
      "translate3d(" + x + "px," + y + "px,0) translate(-50%,-100%)";
    bar.style.setProperty(
      "--recovery",
      String(b.recovery ? b.cd / b.recovery : 0),
    );
    // Reflect confirmed damage or shielding immediately, even between HUD refreshes.
    if (
      !update &&
      bar.dataset.hp === String(b.hp) &&
      bar.dataset.guard === String(b.guard)
    )
      return;
    bar.dataset.hp = b.hp;
    bar.dataset.guard = b.guard;
    const timers = [
      ["snare", "Raiz"],
      ["confuse", "Confusão"],
      ["freeze", "Gelo"],
      ["lift", "Suspenso"],
      [
        "stun",
        b.staggerAt + b.staggerFrames >= s.t && b.stun <= b.staggerFrames
          ? "Hitstun"
          : "Atordoado",
      ],
      ["burn", "Queima"],
      ["slow", "Lento"],
      ["wet", "Molhado"],
    ]
      .filter(([k]) => b[k])
      .map(([k, name]) => name + " " + Math.ceil(b[k] / 6) / 10 + "s");
    if (b.counterUntil > s.t)
      timers.unshift(
        "Riposta M1 · " + ((b.counterUntil - s.t) / 60).toFixed(1) + "s",
      );
    if (b.mistUntil > s.t)
      timers.unshift(
        (b.evadeReady > s.t ? "Névoa" : "Esquiva") +
          " · " +
          ((b.mistUntil - s.t) / 60).toFixed(1) +
          "s",
      );
    if (b.yinStart && s.t - b.yinStart < 360)
      timers.push(
        "Yin-Yang · " + Math.ceil((360 + b.yinStart - s.t) / 60) + "s",
      );
    if (b.bleeds) {
      const wounds = Object.values(b.bleeds);
      const marks = Math.max(
        0,
        ...wounds.filter((w) => !w.next).map((w) => w.marks),
      );
      if (b.bleed)
        timers.unshift(
          "Sangrando · " +
            (
              Math.max(
                ...wounds.filter((w) => w.next).map((w) => w.until - s.t),
              ) / 60
            ).toFixed(1) +
            "s",
        );
      else if (marks) timers.unshift("Cortes " + marks + "/" + woundThreshold);
    }
    if (b.wind) timers.push("Ventania " + (b.wind / 60).toFixed(1) + "s");
    if (b.blessed) timers.push("Aurora · recarga +50%");
    if (b.blind) timers.unshift("Cegueira");
    if (b.resonance && !b.brittle) timers.push("DEF −20%");
    if (b.brittle) timers.push("DEF −30%");
    if (b.whirl) timers.push("Whirlwind");
    if (b.uppercut && b.lift) timers.unshift("No ar");
    if (b.fury) timers.push("Caçada " + (b.fury / 60).toFixed(1) + "s");
    if (b.echo) timers.push("☾ Eco " + (b.echo / 60).toFixed(1) + "s");
    if (b.instinct) timers.push("Instinto +" + b.instinct);
    if (b.blessing)
      timers.push("Defesa +15 · " + (b.blessing / 60).toFixed(1) + "s");
    if (b.aurora)
      timers.push("Regeneração · " + (b.aurora / 60).toFixed(1) + "s");
    if (b.scent) timers.push("Presa " + (b.scent / 60).toFixed(1) + "s");
    if (castState(b)) timers.push(castState(b));
    for (const field of s.effects)
      if (field.type === "whiteout" && field["hit" + i])
        timers.push("❄ " + field["hit" + i] + "/3");
    if (b.armor) timers.push("◆ " + b.armor);
    if (b.scorched) timers.push("Def −20%");
    if (b.stormDrag) timers.push("Vento −18%");
    if (!b.dummy && i !== me) {
      if (b.form)
        timers.push(ultimates[b.skin][0] + " " + Math.ceil(b.form / 60) + "s");
    }
    const status = bar.querySelector("small");
    const warning = i === me ? imminent(s, me) : null;
    status.classList.toggle("threat", !!warning);
    status.textContent = warning
      ? "⚠ " +
        warning.name +
        " · " +
        (Math.ceil(warning.remaining / 6) / 10).toFixed(1) +
        "s"
      : detailed
        ? timers.slice(0, 2).join(" · ")
        : castState(b) || timers[0] || "";
    const readiness = bar.querySelector("em");
    readiness.hidden = !detailed || b.dummy || i === me;
    if (!readiness.hidden) {
      const display = (key, ticks) =>
        key + (ticks ? " " + Math.ceil(ticks / 60) : " ✓");
      readiness.textContent = [
        display("↝", b.rollCD),
        display("M2", b.slots[1].lock),
        display("E", b.slots[2].lock),
        display("R", b.ultimate),
      ].join("  ");
    }
    bar.style.setProperty(
      "--guard",
      Math.min(100, (b.guard / Math.max(1, b.max)) * 100) + "%",
    );
    bar.querySelector("span").textContent =
      (detailed && teamMode(mode) && !s.practice
        ? roleIcon[builds[b.skin].role] + " "
        : "") +
      (b.dummy ? "Espantalho" : i === me ? "Você" : classes[b.skin][0]) +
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
    bar.style.setProperty(
      "--trail",
      ((b.hp + recentLoss(b, s.t)) * 100) / b.max + "%",
    );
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
        windup:
          c.windup && old.windup > c.windup
            ? mix(old.windup, c.windup)
            : c.windup,
        leap: old.leap > c.leap ? mix(old.leap, c.leap) : c.leap,
        glide: old.glide > c.glide ? mix(old.glide, c.glide) : c.glide,
        dodge: old.dodge > c.dodge ? mix(old.dodge, c.dodge) : c.dodge,
        rolling:
          old.rolling > c.rolling ? mix(old.rolling, c.rolling) : c.rolling,
        beamAngle:
          old.form && c.beamAngle != null
            ? mix(old.beamAngle, c.beamAngle)
            : c.beamAngle,
        x: c.blinkAt === s.t ? c.x : mix(old.x, c.x),
        y: c.blinkAt === s.t ? c.y : mix(old.y, c.y),
        casting:
          c.casting && old.casting > c.casting
            ? mix(old.casting, c.casting)
            : c.casting,
      };
    }),
    effects: s.effects.map((e) =>
      !["sphere", "tsunami"].includes(e.type) || e.life === e.total
        ? e
        : { ...e, x: e.x - e.dx * (1 - alpha), y: e.y - e.dy * (1 - alpha) },
    ),
    shots: s.shots.map((p) => ({
      ...p,
      x: p.x - p.dx * (1 - alpha),
      y: p.y - p.dy * (1 - alpha),
    })),
  };
}
// Wake between renders on slow displays so WebGL frame pacing doesn't
// dictate packet cadence. Both paths share one monotonic accumulator.
let wake,
  renderedAt = performance.now();
function pump(now) {
  clearTimeout(wake);
  if (peer && game && !finished) {
    smoothing.correct(game, me);
    if (
      loading
        ? now - loadedAt > 15000
        : recovery.poll(game, me, links, round, now)
    ) {
      leave(
        loading
          ? "A arena não carregou para todos os jogadores."
          : "A partida perdeu a conexão por 15 s. Entre em uma nova sala.",
      );
      return;
    }
    for (const link of links)
      if (link.open && (!link.sentAt || now - link.sentAt > 2000)) {
        link.sentAt = performance.now();
        link.send({ ping: link.sentAt });
      }
  }
  const elapsed = Math.max(
    0,
    Math.min(250, now - (peer && game ? Math.max(startAt, last) : last)),
  );
  const rate =
    peer && game && !host && !finished
      ? hostClock.update(game.s.t, links[0]?.rtt, elapsed)
      : 1;
  if (peer && game && now < startAt) acc = 0;
  else acc += elapsed * rate;
  last = now;
  while (acc >= 1000 / 60) {
    acc -= 1000 / 60;
    if (running && !labPaused) tick();
  }
  flushInputs();
  if (peer && game && running && !loading) {
    wake = setTimeout(
      () => pump(performance.now()),
      Math.max(2, Math.ceil((1000 / 60 - acc) / rate)),
    );
  }
}
function loop() {
  // One exceptional effect or audio frame must not kill the render loop.
  requestAnimationFrame(loop);
  const now = performance.now(),
    dt = Math.max(0, now - renderedAt);
  renderedAt = now;
  pump(now);
  const fraction = (acc * 60) / 1000;
  const alpha = labPaused
    ? 0
    : peer && game
      ? renderClock.sample(game.s.t, fraction, game.waiting)
      : fraction;
  let view =
    finished && game
      ? {
          ...game.s,
          showTick: game.s.t + Math.max(0, now - endAt) * 0.06,
          mvp: mvp?.seat,
        }
      : labPaused && game
        ? game.s
        : game && interpolate(game, alpha);
  if (view?.cats.some((c) => c.hidden))
    view = {
      ...view,
      cats: view.cats.map((c) =>
        c.hidden && c.hp && c.team !== view.cats[me].team
          ? { ...c, hp: 0, hiddenGhost: true, fellAt: undefined }
          : c,
      ),
    };
  if (finished && view) track(view);
  if (peer && game && !finished && view !== game.s) {
    smoothing.apply(view, dt);
    smoothing.face(view, me, dt);
  }
  let aimPoint;
  if (game && !finished) {
    renderedCats = view.cats;
    track(view, alpha);
    aimPoint = spellTarget();
    hud(view, now, aimPoint);
  }
  if (game) sounds(game.s, me, finished);
  draw(view, now / 1000, alpha);
  flourish(
    view,
    now / 1000,
    me,
    aimPoint &&
      mouse &&
      !view.cats[me]?.kiBeam &&
      !view.cats[me]?.spirit &&
      !view.cats[me]?.ninjaCharge
      ? aimPoint
      : null,
    spell(skin, activeSkill().code),
    alpha,
    game?.s.practice && !$("frameData").hidden ? game.s : null,
  );
  if (peer && game && !finished) {
    if (loading && !loading.has(me)) {
      // Acknowledge after the first render, including shader compilation.
      loading.add(me);
      if (host) syncStart();
      else send({ round, loaded: true });
    }
  }
}
requestAnimationFrame(loop);
