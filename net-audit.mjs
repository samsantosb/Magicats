// Synthetic packet delivery, no browser or public signaling service required.
// Compare first usable arrival, not the time of the reliable backup.
import { InputStream } from "./netplay.js";
import assert from "node:assert/strict";
const frames = 3600;
for (const [rtt, jitter, loss] of [
  [40, 5, 0],
  [100, 20, 0.05],
  [160, 35, 0.1],
]) {
  let seed = 73;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const schedule = Array.from({ length: frames }, (_, t) => ({
    at: (t * 1000) / 60 + rtt / 2 + (random() * 2 - 1) * jitter,
    lost: random() < loss,
  }));
  let ordered = 0,
    backup = 0,
    t = 0;
  const base = [],
    fast = Array(frames).fill(Infinity);
  const put = (rows, at) => {
    for (const [i] of rows) fast[i] = Math.min(fast[i], at);
  };
  const transport = new InputStream(
    (rows) => {
      if (!schedule[t].lost) put(rows, schedule[t].at);
      return true;
    },
    (rows) => {
      const { at, lost } = schedule[t];
      backup = Math.max(backup, at + (lost ? rtt : 0));
      put(rows, backup);
    },
  );
  for (; t < frames; t++) {
    const { at, lost } = schedule[t];
    ordered = Math.max(ordered, at + (lost ? rtt : 0));
    base.push(ordered);
    transport.push([[t, [0, 0, 1, 0, 0]]]);
  }
  assert.ok(fast.every(Number.isFinite));
  const p95 = (arr) =>
    Math.round(
      arr.map((at, i) => at - (i * 1000) / 60).sort((a, b) => a - b)[
        Math.floor(frames * 0.95)
      ],
    );
  console.log({
    rtt,
    jitter,
    loss,
    orderedP95ms: p95(base),
    dualP95ms: p95(fast),
  });
}

// Same six-seat camera trace through both encoders. Relays reorder inputs
// with four consecutive drops. Count only actual replays, never predictions.
import { sampleFacing, pack, unpack, facing } from "./netplay.js";
import { Rollback, start, step, equip, rollCode } from "./sim.js";
for (const improved of [false, true]) {
  const make = () => equip(start(4, [1, 5, 3, 7, 9, 2]));
  const ref = make(),
    net = new Rollback(make(), [0, 1, 2, 3, 4, 5], false, 24);
  let prev = [],
    bytes = 0,
    waiting = 0,
    replayed = 0;
  const future = new Map(),
    last = [],
    packets = [];
  const streams = net.humans.map(
    (i) =>
      new InputStream(
        (rows) => {
          packets[i] = pack(rows);
          return true;
        },
        () => {},
      ),
  );
  const schedule = (tick, i, rows) => {
    if (!future.has(tick)) future.set(tick, []);
    future.get(tick).push([i, rows]);
  };
  function receive(t) {
    for (const [i, rows] of future.get(t) || [])
      for (const [k, v] of rows) net.enqueue(k, i, v);
    if (net.dirty !== Infinity) replayed += net.s.t - net.dirty;
    net.flush();
  }
  for (let t = 0; t < 1200; t++) {
    const cmds = net.humans.map((i) => {
      const a = 1.3 * Math.sin((t + 19 * i) / 53);
      const v = [
        Math.sign(Math.sin((t + i * 3) / 28)),
        Math.sign(Math.cos((t + i * 7) / 36)),
        8 * Math.cos(a),
        8 * Math.sin(a),
        t % 167 === i ? rollCode : t % 47 === i ? 1 : 0,
      ];
      return improved ? sampleFacing(v, t, prev[i]) : facing(v);
    });
    prev = cmds;
    step(ref, cmds);
    for (let i = 1; i < 6; i++) {
      const row = [t, cmds[i]];
      if (improved) streams[i].push([row]);
      else last[i] = [...(last[i] || []), row].slice(-3);
      const inputs = improved ? packets[i] : last[i];
      const data = JSON.stringify({ round: 1, i, inputs });
      bytes += data.length;
      if ((t + i * 13) % 67 >= 4)
        schedule(
          t + 3 + ((t * 7 + i * 13) % 4),
          i,
          unpack(JSON.parse(data).inputs),
        );
      schedule(t + 13, i, [row]);
    }
    receive(t);
    net.put(t, 0, cmds[0]);
    if (!net.advance()) waiting++;
  }
  for (let t = 1200; t < 1220; t++) receive(t);
  for (const stream of streams) stream.flush();
  assert.deepEqual(net.s, ref);
  console.log({
    improved,
    bytes,
    corrections: net.corrections,
    replayed,
    waiting,
  });
}
