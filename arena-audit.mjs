// Replay all modes with a silent Web Audio graph. Count sources, not perceived volume.
import { equip, start, count, modes, step, bot, rollCode } from "./sim.js";
const { sounds, setupAudio, resetSounds } = await import(
  process.argv[2] || "./audio.js"
);
let clock = 0,
  ends = [],
  peak = 0;
const param = {
  setValueAtTime() {},
  exponentialRampToValueAtTime() {},
  setTargetAtTime() {},
};
const node = () => ({
  gain: { ...param },
  frequency: param,
  Q: {},
  pan: {},
  connect: (n) => n,
  start(t) {
    this.begin = t;
  },
  stop(t) {
    ends.push([this.begin, 1], [t, -1]);
  },
});
const ac = {
  createGain: node,
  createOscillator: node,
  createBufferSource: node,
  createDynamicsCompressor: node,
  createBiquadFilter: node,
  createStereoPanner: node,
  createBuffer: () => ({ getChannelData: () => [] }),
  state: "running",
  get currentTime() {
    return clock;
  },
};
globalThis.window = globalThis;
globalThis.AudioContext = class {
  constructor() {
    return ac;
  }
};
globalThis.addEventListener = (type, fn) => {
  if (type === "pointerdown") fn();
};
setupAudio({});
const quantile = (a, q) => a.sort((x, y) => x - y)[Math.floor(a.length * q)];
for (let mode = 0; mode < modes.length; mode++) {
  const games = 60,
    times = [],
    rates = [],
    peaks = [];
  let rolls = 0,
    alive = 0,
    stunned = 0,
    swings = 0,
    closed = 0;
  for (let k = 0; k < games; k++) {
    const roster = Array.from(
      { length: count(mode) },
      (_, j) => (k + j * [1, 3, 7, 9][Math.floor(k / 10) % 4]) % 10,
    );
    const s = equip(start(mode, roster, k % 4));
    s.seed += k * 23423;
    clock += 2;
    resetSounds();
    ends = [];
    const origin = clock;
    let leader,
      changed = false;
    while (!s.end && s.t < 5500) {
      const commands = s.cats.map((_, i) => bot(s, i));
      step(s, commands);
      clock = origin + s.t / 60;
      sounds(s, 0, false);
      for (const c of s.cats) {
        if (!c.hp) continue;
        alive++;
        if (c.stun || c.lift || c.freeze) stunned++;
        if (c.castTick === s.t && commands[c.seat][4] === rollCode) rolls++;
      }
      if (!mode) {
        const [a, b] = s.cats,
          d = a.hp / a.max - b.hp / b.max;
        if (Math.abs(d) > 0.15) {
          if (leader && leader !== Math.sign(d)) changed = true;
          leader = Math.sign(d);
        }
      }
    }
    if (changed) swings++;
    if (s.end) closed++;
    times.push(s.t / 60);
    let active = 0;
    peak = 0;
    for (const [, change] of ends.sort((a, b) => a[0] - b[0] || a[1] - b[1])) {
      active += change;
      peak = Math.max(active, peak);
    }
    peaks.push(peak);
    rates.push(ends.length / 2 / (s.t / 60));
  }
  const mean = (a) => +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2);
  console.log(
    JSON.stringify({
      mode: modes[mode],
      games,
      closed,
      medianSec: +quantile(times, 0.5).toFixed(2),
      sourcesPerSec: mean(rates),
      p95PeakConcurrent: quantile(peaks, 0.95),
      rollsPerPlayer: +(rolls / games / count(mode)).toFixed(2),
      disabledPct: +((100 * stunned) / alive).toFixed(2),
      leadSwings: mode ? undefined : swings,
    }),
  );
}
