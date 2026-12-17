import test from "node:test";
import assert from "node:assert/strict";
import { equip, start, idle, step, meteorWarning, leapTicks } from "./sim.js";
import { imminent, rollWait } from "./awareness.js";
import { setupAudio, resetSounds, sounds } from "./audio.js";
test("warnings only show the next hostile impact over the player", () => {
  const s = equip(start(3, [1, 9, 0, 7]));
  const c = s.cats[0];
  const threat = (type, owner, age) => ({
    type,
    owner,
    x: c.x,
    y: c.y,
    size: 3,
    total: 47,
    life: 47 - age,
  });
  s.effects = [
    threat("comet", 2, 30),
    threat("comet", 1, meteorWarning),
    { ...threat("leap", 3, 10), x: c.x + 5 },
  ];
  assert.equal(imminent(s, 0), undefined);
  s.effects.push(threat("comet", 1, 4), threat("leap", 1, 12));
  assert.equal(imminent(s, 0).remaining, leapTicks - 12);
  c.x += 10;
  assert.equal(imminent(s, 0), undefined);
});
test("targeted lances stop warning after an interrupt", () => {
  const s = equip(start(0, [1, 1]));
  const [a, b] = s.cats;
  a.x = 0;
  b.x = 5;
  a.y = b.y = 0;
  step(s, [idle, [0, 0, -5, 0, 11, 0]]);
  assert.equal(imminent(s, 0).name, "Lanças");
  b.channelEnd = 0;
  assert.equal(imminent(s, 0), undefined);
});
test("roll waits for the longest active lock and ignores ordinary cast recovery", () => {
  assert.equal(rollWait({ stun: 4, rollCD: 6, cd: 30 }), 6);
  assert.equal(rollWait({ skin: 7, form: 20 }), 20);
  assert.equal(rollWait({ cd: 30 }), 0);
});
test("held rays do not restart the sound each pulse, warning survives a busy mix", () => {
  let time = 0,
    starts = 0;
  const param = { setValueAtTime() {}, exponentialRampToValueAtTime() {} };
  const node = () => ({
    gain: param,
    frequency: param,
    Q: {},
    pan: {},
    connect: (n) => n,
    start() {
      starts++;
    },
    stop() {},
  });
  globalThis.window = globalThis;
  globalThis.AudioContext = class {
    constructor() {
      return {
        createGain: node,
        createStereoPanner: node,
        createOscillator: node,
        createBufferSource: node,
        createBiquadFilter: node,
        createDynamicsCompressor: node,
        createBuffer: () => ({ getChannelData: () => [] }),
        state: "running",
        get currentTime() {
          return time;
        },
      };
    }
  };
  globalThis.addEventListener = (type, fn) => {
    if (type === "pointerdown") fn();
  };
  setupAudio({});
  resetSounds();
  const s = equip(start(0, [3, 2]));
  const baseline = starts;
  for (let i = 1; i <= 5; i++) {
    s.t = 12 * i;
    time = 1 + s.t / 60;
    Object.assign(s.cats[0], { action: "beam", skill: 0, castTick: s.t });
    sounds(s, 0, false);
    sounds(s, 0, false);
  }
  assert.equal(starts - baseline, 1);
  resetSounds();
  const after = starts;
  s.t++;
  s.effects = [
    {
      type: "comet",
      owner: 1,
      x: s.cats[0].x,
      y: s.cats[0].y,
      size: 3,
      total: 47,
      life: 47,
    },
  ];
  sounds(s, 0, false);
  assert.equal(starts - after, 1);
  s.t++;
  s.effects[0].life--;
  sounds(s, 0, false);
  assert.equal(starts - after, 1);
  time += 1;
  const contact = starts;
  Object.assign(s.cats[1], { impactSource: 0, impactAt: s.t - 6, hits: 1 });
  s.t++;
  sounds(s, 0, false);
  assert.equal(starts - contact, 1);
  s.t += 20;
  time += 1;
  sounds(s, 0, false);
  assert.equal(starts - contact, 1);
});
import { placePlates } from "./awareness.js";
test("overlapping duel and team health bars keep the local anchor and separate", () => {
  const points = [
    [320, 240],
    [325, 245],
    [312, 245],
    [330, 230],
  ];
  const plates = placePlates(points, 1, 720);
  assert.deepEqual(plates[1], points[1]);
  for (let i = 0; i < 4; i++)
    for (let j = i + 1; j < 4; j++) {
      assert.ok(
        Math.abs(plates[i][0] - plates[j][0]) >= 138 ||
          Math.abs(plates[i][1] - plates[j][1]) >= 74,
      );
    }
});

import { exchange, recentLoss } from "./awareness.js";
test("personal HP feedback separates trades from unrelated hits and rewinds cleanly", () => {
  const s = equip(start(3, [1, 2, 4, 5]));
  const [me, other, ally] = s.cats;
  s.t = 100;
  me.hp -= 15;
  me.numbers = [
    { source: 1, tick: 91, amount: 10 },
    { source: 1, tick: 97, amount: 5 },
  ];
  other.numbers = [
    { source: 0, tick: 90, amount: 11 },
    { source: 2, tick: 94, amount: 24 },
  ];
  ally.numbers = [{ source: 1, tick: 98, amount: 12 }];
  const [dealt, taken] = exchange(s, 0);
  assert.deepEqual([dealt.amount, taken.amount, taken.count], [11, 15, 2]);
  assert.equal(recentLoss(me, s.t), 15);
  me.numbers = [];
  assert.equal(exchange(s, 0)[1], null);
  s.t += 90;
  assert.deepEqual(exchange(s, 0), [null, null]);
});
import { incomingShot } from "./awareness.js";
test("incoming warnings ignore outgoing, friendly, short and occluded missiles", () => {
  const s = equip(start(0, [0, 1])),
    c = s.cats[0];
  c.x = 3;
  c.y = 0;
  const p = {
    i: 1,
    x: -3,
    y: 0,
    dx: 0.4,
    dy: 0,
    life: 90,
    remaining: 35,
    type: "fireball",
  };
  assert.equal(incomingShot(s, 0, p), true);
  for (const changes of [
    { dx: -0.4 },
    { i: 0 },
    { life: 1 },
    { remaining: 2 },
    { y: 4 },
  ])
    assert.equal(incomingShot(s, 0, { ...p, ...changes }), false);
  p.y = c.y = 16;
  assert.equal(incomingShot(s, 0, p), false);
});

test("compact plates clear bodies and remain readable when six cats converge", () => {
  const points = [
    [400, 260],
    [402, 261],
    [398, 265],
    [401, 264],
    [404, 263],
    [399, 262],
  ];
  const bodies = points.map(([x, y]) => [x, y + 28]);
  const plates = placePlates(points, 0, 800, bodies);
  for (const [i, [x, y]] of plates.entries()) {
    assert.ok(
      bodies.every(
        ([bx, by]) => Math.abs(x - bx) >= 76 || y <= by - 34 || y >= by + 68,
      ),
    );
    assert.ok(
      plates.every(
        ([px, py], j) =>
          i === j || Math.abs(x - px) >= 99 || Math.abs(y - py) >= 42,
      ),
    );
  }
});
import { synthesize } from "./timbres.js";
test("every class has distinct normalized cast and contact audio with silent tails", () => {
  const sounds = new Set();
  for (let id = 0; id < 15; id++)
    for (const slot of [-1, 0, 1, 2, 4]) {
      const samples = synthesize(id, slot < 0, Math.max(0, slot));
      assert.ok(samples.every((n) => Number.isFinite(n) && Math.abs(n) <= 1));
      assert.ok(samples.some((n) => Math.abs(n) > 0.8));
      assert.equal(samples.at(-1), 0);
      sounds.add(Buffer.from(samples.buffer).toString("base64"));
    }
  assert.equal(sounds.size, 75);
});
