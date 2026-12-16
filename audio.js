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
    start + Math.min(0.025, duration * 0.14),
  );
  env.gain.exponentialRampToValueAtTime(0.0001, end);
  env.connect(panner).connect(bus);
  src.start(start);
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
  switch (kind) {
    case "warning":
      v(680, 920, 0.16, 0.16);
      v(940, 1160, 0.14, 0.11, "sine", 0.07);
      break;
    case "ultimate":
      v(enemy ? 330 : 220, enemy ? 110 : 440, 0.48, 0.2, "triangle");
      v(hz, hz * (enemy ? 0.67 : 1.5), 0.55, 0.15, "sine", 0.08);
      v(1700, 240, 0.39, 0.12, "noise");
      break;
    case "pickup":
      v(587, 588, 0.24, 0.1);
      v(880, 881, 0.3, 0.1, "sine", 0.075);
      break;
    case "hurt":
      v(136, 44, 0.18, 0.22);
      v(850, 210, 0.12, 0.16, "noise");
      break;
    case "landed":
      v(2200, 510, 0.075, 0.13, "noise");
      v(980, 690, 0.07, 0.067, "triangle");
      v(290, 91, 0.13, 0.15);
      break;
    case "block":
      v(870, 650, 0.19, 0.085, "triangle");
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
    case "basic": {
      const tone = hz * (1 + Math.max(0, (c.chain || 1) - 1) * 0.09);
      v(tone, tone * 0.66, 0.14, 0.085, "triangle");
      if (!enemy) v(1330, 320, 0.1, 0.07, "noise");
      break;
    }
    case "skill":
      if (["boulder", "wall", "crag", "ward"].includes(c.action)) {
        v(143, 40, 0.36, 0.21, "triangle");
        v(750, 98, 0.31, 0.23, "noise");
      } else if (
        ["fountain", "aurora", "sun", "bubble", "mirror"].includes(c.action)
      ) {
        v(510, 520, 0.36, 0.1);
        v(765, 775, 0.26, 0.075, "sine", 0.075);
      } else if (c.action === "lances") v(220, 760, 0.56, 0.115, "triangle");
      else if (["moon", "void", "bloodball"].includes(c.action)) {
        v(260, 65, 0.38, 0.16, "triangle");
        v(1300, 240, 0.28, 0.15, "noise");
      } else {
        v(460, 1600, 0.29, 0.17, "noise");
        v(hz, hz * 0.5, 0.25, 0.09);
      }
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
    if (c.hits > old.hits && c.impactAt > lastTick) {
      const own = c.impactSource === me;
      if (self) cue("hurt", c, 8, 15, c.impactHeavy ? 1 : 0.79);
      else if (own) cue("landed", c, 5, 14, c.impactHeavy ? 1 : 0.85);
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
    if (event.rank < 5 && (gates.get("quiet") ?? -1) > s.t) continue;
    if (event.rank >= 8) gates.set("quiet", s.t + 10);
    gates.set(event.key, s.t + event.gap);
    play(event);
  }
}
