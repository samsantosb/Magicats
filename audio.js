import { synthesize, soundRate } from "./timbres.js";
import { thorStart, thorGap, jigBeat, lanceGap, lanceWindup } from "./sim.js";
import { imminent } from "./awareness.js";
let pending = [],
  volume = 0.64;
const gates = new Map();
let scale = 1,
  priority = 0;
// Audio lives outside rollback. Track cast ticks and damage counters, never object identity.
let palette,
  ac,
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
    if (ac.decodeAudioData)
      fetch("/combat.ogg")
        .then((r) => r.arrayBuffer())
        .then((data) => ac.decodeAudioData(data))
        .then((buffer) => {
          palette = buffer;
        })
        .catch(() => {
          /* use synthesized fallback */
        });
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
    if (e.target.closest("button")) sample(21, 0.17, 1, 0, 0.12);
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
// Each slot includes a silent guard; allow pitch variation without
// playing into its neighbour. Never allocate an audio graph during replay.
function sample(slot, gain, rate, pan, length = 0.775, delay = 0) {
  if (!enabled || !ac || ac.state !== "running") return;
  if (!palette) {
    const f =
      [
        440, 180, 610, 155, 830, 160, 320, 1320, 2100, 1220, 1230, 1330, 1530,
        220, 240, 250, 870, 560, 98, 660, 780, 370, 180,
      ][slot] || 340;
    voice(f, f * 0.68, Math.min(0.23, length), gain * 0.5, "noise", delay, pan);
    return;
  }
  const now = ac.currentTime;
  pending = pending.filter((t) => t > now);
  if (pending.length >= (priority >= 8 ? 11 : priority >= 5 ? 9 : 6)) return;
  const source = ac.createBufferSource(),
    env = ac.createGain(),
    panner = ac.createStereoPanner();
  const start = now + delay,
    end = start + length / rate;
  source.buffer = palette;
  source.playbackRate.value = rate;
  panner.pan.value = pan;
  env.gain.setValueAtTime(gain * scale, start);
  env.gain.setValueAtTime(gain * scale, end - Math.min(0.08, length * 0.3));
  env.gain.linearRampToValueAtTime(0, end);
  source.connect(env).connect(panner).connect(bus);
  source.start(start, slot * 0.85);
  source.stop(end);
  pending.push(end);
}
// Elemental resonances sit under the recorded attack. A rising E reads
// differently from the short M2 answer and the low opening of an ultimate.
const resonance = [
  [494, "sine"],
  [175, "triangle"],
  [784, "sine"],
  [147, "triangle"],
  [988, "sine"],
  [98, "sine"],
  [587, "triangle"],
  [196, "triangle"],
  [1175, "sine"],
  [740, "sine"],
  [659, "sine"],
  [932, "triangle"],
  [622, "sine"],
  [1047, "sine"],
  [123, "triangle"],
];
const bank = new Map();
function gesture(id, contact, level, pan, rate = 1) {
  if (
    !enabled ||
    ac?.state !== "running" ||
    !ac.sampleRate ||
    !Number.isInteger(id) ||
    id < 0 ||
    id > 14
  )
    return false;
  pending = pending.filter((t) => t > ac.currentTime);
  if (pending.length >= (priority >= 8 ? 11 : priority >= 5 ? 9 : 6))
    return true;
  const key = id * 2 + Number(contact);
  if (!bank.has(key)) {
    const data = synthesize(id, contact);
    const buffer = ac.createBuffer(1, data.length, soundRate);
    buffer.getChannelData(0).set(data);
    bank.set(key, buffer);
  }
  const source = ac.createBufferSource(),
    gain = ac.createGain(),
    panner = ac.createStereoPanner();
  source.buffer = bank.get(key);
  source.playbackRate.value = rate;
  gain.gain.value = level * scale;
  panner.pan.value = pan;
  source.connect(gain).connect(panner).connect(bus);
  source.start();
  pending.push(ac.currentTime + source.buffer.duration / rate);
  return true;
}
function spellTone(c, pan) {
  const [hz, wave] = resonance[c.skin];
  if (c.skill === 4) voice(hz / 2, hz, 0.42, 0.058, wave, 0.09, pan);
  else if (c.skill === 2)
    voice(hz * 0.75, hz * 1.5, 0.23, 0.057, wave, 0.025, pan);
  else voice(hz * 1.25, hz * 0.75, 0.14, 0.052, wave, 0, pan);
}
function play({ kind, pan, level, rank, c, enemy }) {
  scale = level;
  priority = rank;
  const variant = (c.hits || 0) % 3;
  const pitch = [0.98, 1.04, 0.94, 1.08, 1][
    Math.abs((c.castTick || 0) + (c.paw || c.chain || 0)) % 5
  ];
  const fire = (slot, gain, rate = 1, length, delay) =>
    sample(slot, gain, rate, pan, length, delay);
  if (c.skin === 10 && ["basic", "spell", "skill", "ultimate"].includes(kind)) {
    if (c.skill === 1) notes([523, 659, 784], 0.08);
    if (c.skill === 2) notes([587, 740, 880, 1175], 0.065, 0.1);
    scale = 1;
    priority = 0;
    return;
  }
  if (c.skin === 11 && ["basic", "spell", "skill", "ultimate"].includes(kind)) {
    voice(2200, 390, 0.12, 0.099, "noise", 0, pan);
    voice(880, 196, 0.134, 0.085, "triangle", 0, pan);
    if (c.skill === 4) voice(112, 42, 0.84, 0.22, "sine", 0, pan);
    else if (c.skill) spellTone(c, pan);
    scale = 1;
    priority = 0;
    return;
  }
  switch (kind) {
    case "route": {
      const root = [
        523, 392, 659, 294, 784, 196, 587, 330, 698, 440, 659, 932, 622, 1047,
        123,
      ][c.skin];
      voice(root * 0.93, root, 0.115, 0.083, "triangle", 0, pan);
      voice(root * 1.5, root * 1.5, 0.225, 0.084, "sine", 0.066, pan);
      break;
    }
    case "warning":
      fire(19, 0.41, 1, 0.37);
      break;
    case "ultimate":
      fire(22, 0.47, enemy ? 0.94 : 1, 0.7);
      gesture(c.skin, true, 0.48, pan, 0.77);
      spellTone(c, pan);
      break;
    case "perfect":
    case "pickup":
      fire(20, 0.23, kind === "perfect" ? 1.13 : 1, 0.57);
      break;
    case "fall":
      [784, 988, 1175].forEach((h, i) =>
        voice(h, h * 1.015, 0.48, 0.083, "sine", 0.12 + i * 0.108, pan),
      );
      break;
    case "airCut": {
      const hz = [440, 554, 659, 880, 1109][c.airHits - 1] ?? 440;
      voice(
        hz * 1.04,
        hz,
        c.airHits === 5 ? 0.24 : 0.105,
        0.065,
        "triangle",
        0,
        pan,
      );
      fire(9, c.airHits === 5 ? 0.29 : 0.14, hz / 1700 + 0.79, 0.21);
      break;
    }
    case "whirl":
      gesture(9, false, 0.41, pan, 0.76);
      break;
    case "slam":
      gesture(c.skin, true, 0.68, pan, 0.76);
      fire(18, 0.38, 0.91);
      break;
    case "hurt":
    case "landed": {
      const hurt = kind === "hurt",
        heavy = c.impactHeavy;
      if (c.impactKind === "shock") {
        voice(
          hurt ? 190 : 1175,
          hurt ? 74 : 784,
          0.09,
          0.091,
          "triangle",
          0,
          pan,
        );
        break;
      }
      const steel = c.impactKind === "slash",
        claw = c.impactKind === "claw";
      const rate =
        (steel
          ? ([1, 1.12, 0.82][c.impactSwing - 1] ?? 1)
          : claw
            ? 1 + variant * 0.07
            : heavy
              ? 0.84
              : 1) * (hurt ? 0.91 : 1);
      if (
        !gesture(
          c.impactSkin,
          true,
          heavy ? 0.74 : c.impactKind === "beam" ? 0.25 : 0.54,
          pan,
          rate,
        )
      )
        fire(
          (hurt ? 13 : 10) + variant,
          heavy ? 0.65 : 0.48,
          heavy ? 0.81 : 1,
          0.37,
        );
      if (hurt) voice(151, 52, 0.165, 0.115, "sine", 0, pan);
      break;
    }
    case "block":
      fire(16, 0.39, 1, 0.43);
      break;
    case "roll":
      fire(17, 0.28, pitch, 0.32);
      break;
    case "clash":
      fire(8, 0.24, 0.8, 0.29);
      break;
    case "beam":
      if (c.skin === 13) gesture(13, false, 0.31, pan);
      else fire(2, 0.2, 1, 0.54);
      break;
    case "basic":
      if (!gesture(c.skin, false, enemy ? 0.27 : 0.39, pan, pitch))
        fire(c.skin, 0.2, pitch, 0.29);
      break;
    case "skill":
      if (c.action === "bloodstep") fire(17, 0.28, 1.33, 0.24);
      else if (c.action === "leap") fire(17, 0.3, 1.21, 0.36);
      else if (
        !gesture(c.skin, c.skill === 2, 0.44, pan, c.skill === 2 ? 0.83 : 1.14)
      )
        fire(c.skin, 0.27, 1, 0.52);
      spellTone(c, pan);
      break;
  }
  priority = 0;
  scale = 1;
}
// Three bars of 6/8 in D mixolydian. Schedule by simulation beat, never by render FPS.
const jig = [
  587, 740, 880, 988, 880, 740, 659, 784, 988, 1047, 988, 784, 880, 740, 659,
  587, 440, 587,
];
function flute(hz, pan, level) {
  priority = 8;
  scale = level;
  voice(hz * 0.994, hz * 1.003, 0.225, 0.15, "sine", 0, pan);
  voice(hz * 2, hz * 2, 0.135, 0.031, "sine", 0, pan);
  voice(hz * 3, hz * 3, 0.064, 0.022, "noise", 0, pan);
  scale = 1;
  priority = 0;
}
export function sounds(s, me, finished) {
  // Catch a lethal contact even if the result panel opens on this frame.
  const finalFrame = finished && !ended;
  if (finalFrame) {
    ended = true;
    priority = 10;
    notes(
      s.end === s.cats[me].team + 1 ? [392, 523, 784] : [392, 294],
      0.13,
      0.12,
    );
    priority = 0;
  }
  if ((ended && !finalFrame) || s.t <= lastTick) return;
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
  for (const e of s.effects) {
    if (!["jig", "trill", "thor", "lances"].includes(e.type)) continue;
    const origin = s.cats[e.owner],
      age = e.total - e.life;
    const storm = e.type === "thor";
    if (!origin || (!origin.hp && !storm && !e.released)) continue;
    const at = storm ? e : e.type === "lances" ? s.cats[e.target] : origin;
    if (!at) continue;
    const level =
      origin === player || at === player
        ? 0.88
        : Math.max(0, 0.5 - Math.hypot(player.x - at.x, player.y - at.y) / 40);
    if (!level) continue;
    const pan = Math.max(-0.8, Math.min(0.8, (at.x - player.x) / 16));
    if (e.type === "jig" || e.type === "trill") {
      const solo = e.type === "jig",
        gap = solo ? jigBeat : 6,
        index = Math.floor((age - 1) / gap);
      if (index < 0 || s.t - age + 1 + index * gap <= lastTick) continue;
      flute(
        solo ? jig[index] : [440, 554, 659, 740, 880][index],
        pan,
        level * (solo ? (index % 3 ? 0.76 : 1) : 0.62),
      );
    } else {
      const start = storm ? thorStart : lanceWindup,
        gap = storm ? thorGap * 2 : lanceGap,
        beat = Math.floor((age - start) / gap);
      if (beat < 0 || s.t - ((age - start) % gap) <= lastTick) continue;
      if (storm) {
        voice(3800, 380, 0.085, 0.068 * level, "noise", 0, pan);
        if (!(beat % 2))
          voice(145 - beat * 5, 43, 0.29, 0.18 * level, "triangle", 0.01, pan);
      } else if (beat < 5) {
        const ice = origin.skin === 8,
          fire = origin.skin === 1;
        const hz = (ice ? 1568 : fire ? 415 : 2400) * (1 + beat * 0.07);
        voice(
          hz,
          ice ? hz * 1.5 : fire ? 90 : 260,
          ice ? 0.18 : 0.1,
          (beat === 4 ? 0.11 : 0.069) * level,
          ice ? "sine" : "noise",
          0,
          pan,
        );
      }
    }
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
    const old = seen[i] ?? { cast: -1, pickups: 0 };
    const self = i === me,
      ally = !self && c.team === player.team;
    const distance = Math.hypot(c.x - player.x, c.y - player.y);
    const near = self
      ? 1
      : Math.max(0, 1 - distance / 22) * (ally ? 0.24 : 0.58);
    if (!c.hp && c.fellAt > (old.fell ?? -1) && s.t - c.fellAt < 15)
      cue("fall", c, 9, 22, self || c.killer === me ? 1 : near);
    old.fell = Math.max(old.fell ?? -1, c.fellAt ?? -1);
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
          self ? 0.84 : ally ? 0.24 : Math.max(0.35, near),
        );
      else if (ray) {
        if (c.castTick - (old.rayAt ?? -100) > 15) cue("beam", c, 4, 22, near);
        old.rayAt = c.castTick;
      } else if (c.skill === 0) {
        if (!ally && distance < 10)
          cue(
            "basic",
            c,
            self ? 4 : 1,
            self ? 14 : 30,
            near,
            self ? "local" : "remote",
          );
      } else if (c.action === "whirlwind")
        cue("whirl", c, 3, 26, near, "whirl" + c.seat);
      else cue("skill", c, self ? 6 : 4, 9, near);
    }
    if (c.bombAt > lastTick && s.t - c.bombAt < 9) cue("slam", c, 7, 12, near);
    if (c.airCutAt > (old.cut ?? -1) && s.t - c.airCutAt < 9)
      cue("airCut", c, 8, 6, near, "airCut" + c.seat);
    old.cut = Math.max(old.cut ?? -1, c.airCutAt ?? -1);
    if (c.slamAt > (old.slam ?? -1) && s.t - c.slamAt < 12)
      cue("slam", c, 9, 18, near);
    old.slam = Math.max(old.slam ?? -1, c.slamAt ?? -1);
    // Replayed contacts can predate the previous presentation frame. Keep
    // per-seat high water marks so an old contact never plays twice.
    if (c.impactAt > (old.impact ?? -1) && s.t - c.impactAt <= 14) {
      const own = c.impactSource === me;
      if (self)
        cue(
          "hurt",
          c,
          8,
          15,
          c.impactHeavy ? 1 : 0.79,
          "hurt",
          s.cats[c.impactSource]?.x ?? c.x,
        );
      else if (own)
        cue(
          "landed",
          c,
          5,
          c.impactKind === "claw" ? 11 : 14,
          c.impactHeavy ? 1 : 0.85,
        );
    }
    if (self && c.routeAt > lastTick) cue("route", c, 7, 28, 0.75);
    if (
      self &&
      c.blockAt > (old.block ?? -1) &&
      s.t - c.blockAt <= 14 &&
      c.blockKind === "shield"
    )
      cue("block", c, 5, 21, 0.85);
    if (self && c.pickups > old.pickups) cue("pickup", c, 7, 18, 0.9);
    old.impact = Math.max(old.impact ?? -1, c.impactAt ?? -1);
    old.block = Math.max(old.block ?? -1, c.blockAt ?? -1);
    old.cast = Math.max(old.cast, c.castTick ?? -1);
    old.pickups = c.pickups;
    if (self && danger) old.danger = danger.id;
    seen[i] = old;
  });
  if (player.perfectAt > lastTick) cue("perfect", player, 9, 30, 1);
  lastTick = s.t;
  queue.sort((a, b) => b.rank - a.rank || b.level - a.level);
  let budget = 2;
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
    if (!--budget) break;
  }
}
