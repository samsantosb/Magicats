import { imminent } from "./awareness.js";
let pending = [],
  volume = 0.64;
const gates = new Map();
let scale = 1,
  priority = 0;
// Audio lives outside rollback. Track cast ticks and damage counters, never object identity.
let ac,
  bus,
  noise,
  enabled = true,
  seen = [],
  lastTick = -1,
  ended = false;
function wake() {
  if (!window.AudioContext) return;
  if (!ac) {
    ac = new AudioContext();
    bus = ac.createGain();
    bus.gain.value = enabled ? volume * 0.65 : 0;
    const limiter = ac.createDynamicsCompressor();
    bus.connect(limiter).connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (ac.state === "suspended") ac.resume().catch(() => {});
}
function voice(a, b, duration, gain, type = "sine", delay = 0, pan = 0) {
  if (!enabled || !ac || ac.state !== "running") return;
  // Leave room for threats even if several ults overlap.
  pending = pending.filter((t) => t > ac.currentTime);
  if (
    pending.length >=
    (priority >= 10 ? 12 : priority >= 8 ? 10 : priority >= 5 ? 8 : 6)
  )
    return;
  pending.push(ac.currentTime + delay + duration + 0.01);
  const start = ac.currentTime + delay,
    end = start + duration,
    env = ac.createGain(),
    panner = ac.createStereoPanner();
  panner.pan.value = pan;
  let src, control;
  if (type === "noise") {
    src = ac.createBufferSource();
    src.buffer = noise;
    const eq = ac.createBiquadFilter();
    eq.type = "bandpass";
    eq.Q.value = 1.2;
    src.connect(eq).connect(env);
    control = eq.frequency;
  } else {
    src = ac.createOscillator();
    src.type = type;
    src.connect(env);
    control = src.frequency;
  }
  control.setValueAtTime(a, start);
  control.exponentialRampToValueAtTime(b, end);
  env.gain.setValueAtTime(0.0001, start);
  env.gain.exponentialRampToValueAtTime(
    gain * scale,
    start + Math.min(type === "noise" ? 0.005 : 0.016, duration * 0.095),
  );
  env.gain.exponentialRampToValueAtTime(0.0001, end);
  env.connect(panner).connect(bus);
  if (type === "noise") src.start(start, Math.random());
  else src.start(start);
  src.stop(end + 0.01);
}
function notes(seq, gain = 0.12, step = 0.065) {
  seq.forEach((hz, i) => {
    voice(hz, hz * 1.005, 0.55, gain, "sine", i * step);
    voice(hz * 2, hz * 2, 0.16, gain * 0.28, "triangle", i * step);
  });
}
export function setupAudio(button) {
  const slider = globalThis.document?.getElementById("effectsVolume");
  if (slider) {
    try {
      volume = Number(localStorage.getItem("magicats-volume") ?? 64) / 100;
    } catch {}
    if (!Number.isFinite(volume) || volume < 0 || volume > 1) volume = 0.64;
    slider.value = Math.round(volume * 100);
    slider.oninput = () => {
      volume = Number(slider.value) / 100;
      if (bus && enabled)
        bus.gain.setTargetAtTime(volume * 0.65, ac.currentTime, 0.018);
      try {
        localStorage.setItem("magicats-volume", slider.value);
      } catch {}
    };
  }
  for (const event of ["pointerdown", "keydown"])
    addEventListener(event, wake, { capture: true });
  button.onclick = () => {
    enabled = !enabled;
    if (bus)
      bus.gain.setTargetAtTime(
        enabled ? volume * 0.65 : 0,
        ac.currentTime,
        0.012,
      );
    button.textContent = enabled ? "Som ligado" : "Sem som";
    button.setAttribute("aria-pressed", String(enabled));
  };
  addEventListener("click", (e) => {
    if (e.target.closest("button")) voice(630, 970, 0.13, 0.14);
  });
  return () => ac;
}
export function resetSounds() {
  seen = [];
  lastTick = -1;
  ended = false;
  gates.clear();
  notes([392, 587], 0.08, 0.1);
}
const pitch = [330, 196, 660, 147, 494, 110, 392, 247, 554, 440];
function play({ kind, pan, level, rank, c, enemy }) {
  scale = level;
  priority = rank;
  const v = (a, b, d, g, w = "sine", delay = 0) =>
    voice(a, b, d, g, w, delay, pan);
  const hz = pitch[c.skin];
  // Separate attack, material and contact. Alternate accents within a phrase.
  const ratio =
    [1, 1.059, 0.944, 1.122][
      ((c.castTick || 0) + (c.paw || c.chain || 0)) % 4
    ] || 1;
  function color(id, amp, length, shift = 1) {
    const tone = (a, b, d, g, w = "sine", delay = 0) =>
      v(a * shift, b * shift, d * length, g * amp, w, delay);
    switch (id) {
      case 0:
        tone(620, 190, 0.22, 0.15, "noise");
        tone(265, 710, 0.165, 0.091);
        tone(416, 806, 0.13, 0.067, "sine", 0.053);
        break;
      case 1:
        tone(185, 42, 0.24, 0.16);
        tone(1900, 125, 0.225, 0.26, "noise");
        tone(3600, 780, 0.09, 0.17, "noise", 0.05);
        break;
      case 2:
        tone(784, 780, 0.43, 0.08);
        tone(1176, 1173, 0.31, 0.058, "sine", 0.045);
        tone(1568, 1566, 0.28, 0.047, "sine", 0.09);
        break;
      case 3:
        tone(210, 60, 0.23, 0.12, "triangle");
        tone(1050, 265, 0.16, 0.105, "noise");
        tone(125, 150, 0.24, 0.07, "sine", 0.043);
        break;
      case 4:
        tone(810, 3040, 0.21, 0.25, "noise");
        tone(2210, 390, 0.23, 0.165, "noise", 0.05);
        tone(640, 1150, 0.22, 0.04);
        break;
      case 5:
        tone(154, 41, 0.25, 0.18);
        tone(530, 104, 0.16, 0.3, "noise");
        tone(850, 266, 0.14, 0.21, "noise", 0.052);
        break;
      case 6:
        tone(462, 363, 0.14, 0.12, "triangle");
        tone(1400, 680, 0.12, 0.12, "noise");
        tone(699, 680, 0.23, 0.064, "sine", 0.069);
        break;
      case 7:
        tone(2950, 410, 0.13, 0.21, "noise");
        tone(1060, 242, 0.1, 0.17, "noise", 0.027);
        break;
      case 8:
        tone(3800, 990, 0.12, 0.16, "noise");
        tone(1330, 1320, 0.29, 0.061);
        tone(1980, 1972, 0.22, 0.044, "sine", 0.039);
        break;
      case 9:
        tone(470, 3190, 0.135, 0.21, "noise");
        tone(1100, 926, 0.27, 0.052, "triangle", 0.038);
        tone(2110, 2070, 0.21, 0.036, "sine", 0.044);
        break;
    }
  }
  switch (kind) {
    case "warning":
      v(680, 920, 0.16, 0.16);
      v(940, 1160, 0.14, 0.11, "sine", 0.07);
      break;
    case "ultimate":
      color(c.skin, 1.16, 1.9, 0.75);
      v(enemy ? 153 : 120, 44, 0.45, 0.17);
      v(hz, hz * (enemy ? 0.67 : 1.5), 0.55, 0.15, "sine", 0.08);

      break;
    case "pickup":
      v(587, 588, 0.24, 0.1);
      v(880, 881, 0.3, 0.1, "sine", 0.075);
      break;
    case "slam":
      v(108, 32, 0.52, 0.29);
      v(680, 80, 0.34, 0.37, "noise");
      v(2050, 120, 0.31, 0.185, "noise", 0.079);
      break;
    case "hurt":
    case "landed": {
      const hurt = kind === "hurt",
        heavy = c.impactHeavy,
        body = hurt ? 142 : 228;
      v(
        body,
        hurt ? 40 : 73,
        heavy ? 0.225 : 0.119,
        heavy ? 0.26 : hurt ? 0.19 : 0.14,
      );
      v(hurt ? 805 : 2380, 290, heavy ? 0.165 : 0.079, 0.195, "noise");
      if (c.impactKind === "slash") v(1550, 1470, 0.2, 0.071, "triangle");
      else if (c.impactKind === "claw")
        v(3500, 860, 0.072, 0.19, "noise", 0.022);
      else if (c.impactKind === "stone")
        v(540, 141, 0.19, 0.32, "noise", 0.038);
      else if (c.impactKind !== "beam") color(c.impactSkin, 0.5, 0.69, 1.17);
      break;
    }
    case "block":
      v(3200, 580, 0.1, 0.24, "noise");
      v(1030, 1028, 0.29, 0.093);
      v(1535, 1534, 0.24, 0.053);
      break;
    case "perfect":
      v(780, 1170, 0.18, 0.08);
      v(1170, 1560, 0.24, 0.045);
      break;
    case "roll":
      v(320, 1520, 0.23, 0.18, "noise");
      break;
    case "clash":
      v(1430, 370, 0.22, 0.12, "noise");
      v(660, 659, 0.24, 0.08);
      break;
    case "beam":
      v(hz * 0.75, hz, 0.41, 0.1);
      v(hz * 2, hz * 1.5, 0.35, 0.07, "noise");
      break;
    case "basic":
      color(c.skin, enemy ? 0.51 : 0.73, 0.84, ratio);
      break;
    case "skill":
      if (c.action === "bloodstep") {
        v(190, 1600, 0.13, 0.29, "noise");
        v(240, 47, 0.26, 0.17, "triangle", 0.07);
      } else if (c.action === "lances")
        v(hz * 0.65, hz * 2, 0.69, 0.086, "triangle");
      else if (c.action === "mirror") v(740, 740, 0.45, 0.08);
      else v(hz, hz * 0.48, 0.29, 0.091);
      color(c.skin, 1.04, 1.35, c.skill === 2 ? 0.8 : 1.18);
      break;
  }
  priority = 0;
  scale = 1;
}
export function sounds(s, me, finished) {
  if (finished && !ended) {
    ended = true;
    priority = 10;
    notes(
      s.end === s.cats[me].team + 1 ? [392, 523, 784] : [392, 294],
      0.13,
      0.12,
    );
    priority = 0;
  }
  if (ended || s.t <= lastTick) return;
  const player = s.cats[me],
    queue = [];
  function cue(kind, c, rank, gap, level, key = kind, x = c.x) {
    if (level <= 0) return;
    queue.push({
      kind,
      c,
      rank,
      gap,
      level,
      key,
      enemy: c.team !== player.team,
      pan: Math.max(-0.8, Math.min(0.8, (x - player.x) / 16)),
    });
  }
  const danger = imminent(s, me);
  if (danger && danger.id !== seen[me]?.danger && danger.remaining >= 5)
    cue("warning", player, 10, 46, 1, "warning", danger.x);
  const clash = s.effects.find(
    (e) =>
      e.type === "clash" &&
      e.born > lastTick &&
      Math.hypot(e.x - player.x, e.y - player.y) < 10,
  );
  if (clash) cue("clash", player, 3, 30, 0.5, "clash", clash.x);
  s.cats.forEach((c, i) => {
    const old = seen[i] ?? { cast: -1, hits: 0, pickups: 0 };
    const self = i === me,
      ally = !self && c.team === player.team;
    const distance = Math.hypot(c.x - player.x, c.y - player.y);
    const near = self
      ? 1
      : Math.max(0, 1 - distance / 22) * (ally ? 0.42 : 0.82);
    if (c.castTick > old.cast && c.action && c.action !== "prepare") {
      const ray = c.skill === 0 && c.action === "beam";
      if (c.action === "dash" || c.action === "windride")
        cue("roll", c, self ? 6 : 4, 12, near);
      else if (c.skill === 4)
        cue(
          "ultimate",
          c,
          9,
          14,
          self ? 0.83 : ally ? 0.32 : Math.max(0.55, near),
        );
      else if (ray) {
        if (c.castTick - (old.rayAt ?? -100) > 15) cue("beam", c, 4, 22, near);
        old.rayAt = c.castTick;
      } else if (c.skill === 0) {
        if (!ally && distance < 13)
          cue(
            "basic",
            c,
            self ? 4 : 1,
            self ? 12 : 22,
            near,
            self ? "local" : "remote",
          );
      } else cue("skill", c, self ? 6 : 4, 9, near);
    }
    if (c.slamAt > lastTick) cue("slam", c, 9, 18, near);
    if (c.hits > old.hits && c.impactAt > lastTick) {
      const own = c.impactSource === me;
      if (self) cue("hurt", c, 8, 15, c.impactHeavy ? 1 : 0.79);
      else if (own)
        cue(
          "landed",
          c,
          5,
          c.impactKind === "claw" ? 11 : 14,
          c.impactHeavy ? 1 : 0.85,
        );
    }
    if (self && c.blockAt > lastTick) cue("block", c, 5, 21, 0.85);
    if (self && c.pickups > old.pickups) cue("pickup", c, 7, 18, 0.9);
    old.hits = Math.max(old.hits, c.hits);
    old.cast = Math.max(old.cast, c.castTick ?? -1);
    old.pickups = c.pickups;
    if (self && danger) old.danger = danger.id;
    seen[i] = old;
  });
  if (player.perfectAt > lastTick) cue("perfect", player, 9, 30, 1);
  lastTick = s.t;
  queue.sort((a, b) => b.rank - a.rank || b.level - a.level);
  for (const event of queue) {
    if ((gates.get(event.key) ?? -1) > s.t) continue;
    if (
      event.kind === "basic" &&
      queue.some(
        (e) => e.kind === "landed" && e.c.impactSource === event.c.seat,
      )
    )
      continue;
    if (event.rank < 5 && (gates.get("quiet") ?? -1) > s.t) continue;
    if (event.rank >= 8) gates.set("quiet", s.t + 10);
    gates.set(event.key, s.t + event.gap);
    play(event);
  }
}
