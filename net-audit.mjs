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
