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
    bus.gain.value = enabled ? 0.46 : 0;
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
    gain,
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
  for (const event of ["pointerdown", "keydown"])
    addEventListener(event, wake, { capture: true });
  button.onclick = () => {
    enabled = !enabled;
    if (bus)
      bus.gain.setTargetAtTime(enabled ? 0.46 : 0, ac.currentTime, 0.012);
    button.textContent = enabled ? "Som ligado" : "Sem som";
    button.setAttribute("aria-pressed", String(enabled));
  };
  addEventListener("click", (e) => {
    if (e.target.closest("button")) voice(630, 970, 0.13, 0.14);
  });
  addEventListener("keydown", (e) => {
    if (
      !e.repeat &&
      /^[1-4]$/.test(e.key) &&
      !document.querySelector("dialog[open]") &&
      !document.getElementById("hud").hidden
    )
      voice(410 + e.key * 41, 530 + e.key * 57, 0.16, 0.092);
  });
}
export function resetSounds() {
  seen = [];
  lastTick = -1;
  ended = false;
  notes([392, 523, 784]);
}
function cast(kind, pan) {
  const v = (a, b, d, g, w = "sine", offset = 0) =>
    voice(a, b, d, g, w, offset, pan);
  if (["mirror", "leap", "whirlwind"].includes(kind)) {
    notes([523, 784, 1046], 0.09, 0.04);
    v(900, 180, 0.23, 0.13, "triangle");
    return;
  }
  v(550, 95, 0.26, 0.18, "noise");
  if (
    [
      "aurora",
      "heal",
      "sun",
      "angel",
      "veil",
      "monsoon",
      "ward",
      "bloom",
    ].includes(kind)
  ) {
    notes([659, 988, 1318, 1568]);
    return;
  }
  if (kind === "lances") {
    v(235, 940, 0.75, 0.09, "triangle");
    return;
  }
  if (kind === "fountain" || kind === "bubble") {
    notes([370, 554, 740, 1108], 0.1, 0.06);
    return;
  }
  if (kind === "claw" || kind === "crimson") {
    v(880, 110, 0.14, 0.22, "noise");
    v(190, 48, 0.25, 0.26, "triangle", 0.06);
    if (kind === "crimson") v(112, 49, 0.41, 0.28, "triangle", 0.3);
    return;
  }
  if (kind === "winter") {
    notes([1175, 1568, 1976, 2349]);
    v(3000, 590, 0.84, 0.2, "noise");
    return;
  }
  if (["moon", "demon", "void", "beam", "sphere"].includes(kind)) {
    v(290, 39, 0.84, 0.22, "triangle");
    v(96, 430, 0.48, 0.115);
    v(2200, 240, 0.52, 0.21, "noise");
    return;
  }
  if (
    ["crush", "colossus", "wall", "boulder", "root", "garden"].includes(kind)
  ) {
    for (let i = 0; i < 5; i++) {
      v(134, 37, 0.25, 0.19, "triangle", i * 0.078);
      v(870, 130, 0.25, 0.4, "noise", i * 0.078);
    }
    return;
  }
  if (["bolt", "shards", "orb", "blizzard"].includes(kind)) {
    v(3700, 280, 0.22, 0.28, "noise");
    notes(kind === "bolt" ? [1550, 550, 230] : [1120, 1500, 2240], 0.08, 0.036);
    return;
  }
  if (["gale", "gust", "dash"].includes(kind)) {
    v(380, 2200, 0.43, 0.42, "noise");
    v(1720, 270, 0.62, 0.4, "noise", 0.2);
    return;
  }
  v(2000, 140, 0.65, 0.42, "noise");
  v(192, 53, 0.36, 0.16);
  if (["solstice", "rain", "meteor"].includes(kind))
    for (let i = 0; i < 6; i++)
      v(2400, 240, 0.42, 0.31, "noise", 0.14 * i + 0.14);
}
export function sounds(s, me, finished) {
  if (finished && !ended) {
    ended = true;
    notes(
      s.end === s.cats[me].team + 1
        ? [392, 523, 659, 784, 1047]
        : [440, 392, 293],
      0.2,
      0.122,
    );
  }
  if (s.t <= lastTick) return;
  if (s.effects.some((e) => e.type === "clash" && e.born > lastTick)) {
    notes([1318, 988, 392], 0.11, 0.045);
    cast("gust", 0);
  }
  if (
    s.effects.some(
      (e) => e.type === "detonate" && s.t - e.total + e.life > lastTick,
    )
  )
    voice(154, 48, 0.27, 0.14, "triangle");
  lastTick = s.t;
  s.cats.forEach((c, i) => {
    const old = seen[i] ?? { cast: -1, hits: 0, pickups: 0 };
    const pan = Math.max(-0.85, Math.min(0.85, (c.x - s.cats[me].x) / 18));
    if (c.castTick > old.cast) {
      if (c.skill === 0 && c.action !== "dash") {
        // Short, school-specific notes leave space between rapid attacks.
        const melee = [5, 7, 9].includes(c.skin);
        const tone =
          [420, 196, 988, 147, 698, 92, 523, 233, 1175, 784][c.skin] *
          (melee ? (c.windup ? 0.6 : 1 + (c.chain - 1) * 0.12) : 1);
        voice(
          tone,
          tone * ([0, 2, 4, 6, 8].includes(c.skin) ? 1.45 : 0.48),
          0.125,
          0.095,
          "triangle",
          0,
          pan,
        );
        voice(tone * 2, tone * 0.74, 0.11, 0.09, "noise", 0.015, pan);
      } else cast(c.action, pan);
      old.cast = c.castTick;
    }
    if (c.hits > old.hits) {
      voice(156, 46, 0.2, 0.23, "sine", 0, pan);
      voice(2600, 280, 0.14, 0.36, "noise", 0, pan);
      old.hits = c.hits;
    }
    if (c.pickups > old.pickups && i === me) {
      notes([784, 988, 1318]);
      old.pickups = c.pickups;
    }
    seen[i] = old;
  });
}
