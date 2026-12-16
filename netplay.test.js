import test from "node:test";
import assert from "node:assert/strict";
import {
  pack,
  unpack,
  sampleFacing,
  HostClock,
  InputStream,
  facing,
  deliver,
  drain,
  clockRate,
  Reconciliation,
} from "./netplay.js";
import { equip, start, step, Rollback, idle, rollCode } from "./sim.js";

test("repeated packets and reliable tail survive four drops, reordering and a missing final packet", () => {
  const seen = new Map(),
    fast = [],
    backup = [];
  const stream = new InputStream(
    (rows) => {
      fast.push(rows);
      return true;
    },
    (rows) => backup.push(rows),
  );
  for (let t = 0; t < 9; t++)
    stream.push([[t, [0, 0, 1, 0, t === 3 ? rollCode : 0]]]);
  stream.flush();
  for (const k of [2, 7]) for (const [t, v] of fast[k]) seen.set(t, v);
  assert.equal(seen.size, 8);
  assert.equal(seen.get(3)[4], rollCode);
  assert.deepEqual(
    backup.map((r) => r.length),
    [6, 3],
  );
  for (const [t, v] of backup.flat()) seen.set(t, v);
  assert.equal(seen.size, 9);
});
test("reliable delivery is immediate without a fast lane, on overflow and after send fails", () => {
  const sent = [],
    link = { open: true, send: (p) => sent.push(p), fastReady: true };
  deliver(link, 1, 0, [[0, idle]]);
  link.fast = {
    readyState: "open",
    bufferedAmount: 9000,
    send() {
      throw Error();
    },
  };
  deliver(link, 1, 0, [[1, idle]]);
  link.fast.bufferedAmount = 0;
  deliver(link, 2, 0, [[0, idle]]);
  assert.deepEqual(
    sent.map((p) => [p.round, p.inputs[0][0]]),
    [
      [1, 0],
      [1, 1],
      [2, 0],
    ],
  );
});
test("idle facing coalesces drift and preserves actual spell coordinates and ray state", () => {
  assert.deepEqual(facing([1, 0, 7, 0.02, 0]), facing([1, 0, 7, 0.01, 0]));
  for (const v of [[1, 0, 1, 0.12, 1], [0, 0, 1.1, 0.02, 0, -1], idle])
    assert.equal(facing(v), v);
  assert.equal(clockRate(100, 96, 100), 1);
  assert.ok(clockRate(100, 110, 100) > 1 && clockRate(100, 85, 100) < 1);
});
test("correction is visual only and decays without dragging rolls", () => {
  const net = new Rollback(equip(start(0, [1, 2])), [0, 1]),
    fx = new Reconciliation();
  net.put(0, 0, idle);
  net.advance();
  net.enqueue(0, 1, [1, 0, 1, 0, 0]);
  fx.correct(net, 0);
  const state = structuredClone(net.s);
  const gap = () =>
    Math.abs(fx.apply(structuredClone(net.s), 17).cats[1].x - net.s.cats[1].x);
  const initial = gap();
  assert.ok(initial > 0 && gap() < initial);
  assert.deepEqual(net.s, state);
  net.s.cats[1].dodge = 1;
  assert.equal(gap(), 0);
});
test("four seats converge with relayed, duplicate, delayed and lost inputs", () => {
  const make = () => equip(start(3, [1, 3, 5, 6]));
  const net = new Rollback(make(), [0, 1, 2, 3], false, 24),
    ref = make();
  const inbound = [],
    links = [1, 2, 3].map((i) => ({
      open: true,
      fastReady: true,
      fast: {
        readyState: "open",
        bufferedAmount: 0,
        send(data) {
          const m = JSON.parse(data);
          unpack(m.inputs);
          const t = m.inputs.at(-1)[0];
          if (t % 31 < 8) return;
          inbound.push([t + (i === 1 ? 2 : 5) + (t % 4), m]);
        },
      },
      send(m) {
        inbound.push([m.inputs.at(-1)[0] + 11, m]);
      },
    }));
  const receive = (t) => {
    for (let k = inbound.length - 1; k >= 0; k--)
      if (inbound[k][0] <= t) {
        const [, m] = inbound.splice(k, 1)[0];
        for (const [frame, input] of m.inputs) net.enqueue(frame, m.i, input);
      }
    net.flush();
  };
  for (let t = 0; t < 600; t++) {
    const commands = ref.cats.map((c, i) =>
      facing([
        Math.sign(Math.sin((t + i * 6) / 24)),
        0,
        -c.x,
        -c.y,
        t % 127 === 2 ? rollCode : t % 43 === 1 ? 1 : 0,
      ]),
    );
    step(ref, commands);
    for (let i = 1; i < 4; i++) deliver(links[i - 1], 1, i, [[t, commands[i]]]);
    receive(t);
    net.put(t, 0, commands[0]);
    assert.ok(net.advance());
  }
  drain(links);
  receive(Infinity);
  assert.deepEqual(net.last, [599, 599, 599, 599]);
  assert.deepEqual(net.s, ref);
});

test("packet compression is independent, exact and preserves every skill target", () => {
  const a = [1, 0, 0.234, 2, 0],
    b = [1, 0, 0.234, 2, 0, -1],
    c = [1, 0, 0.234, 2, 1, 0];
  const rows = [
    a,
    a,
    a,
    b,
    b,
    c,
    c,
    a,
    ...Array.from({ length: 128 }, (_, i) =>
      facing([1, -1, Math.cos(i), Math.sin(i), 0]),
    ),
  ].map((v, t) => [t, v]);
  for (let n = 0; n < rows.length; n++) {
    const chunk = rows.slice(n),
      packed = pack(chunk);
    assert.ok(Array.isArray(packed[0]));
    assert.deepEqual(unpack(JSON.parse(JSON.stringify(packed))), chunk);
  }
});
test("clock tracks newest tick despite gaps and eases drift", () => {
  const clock = new HostClock();
  clock.observe([
    [98, idle],
    [94, idle],
  ]);
  assert.equal(clock.update(102, 100, 16), 1);
  const r = clock.update(99, 100, 16);
  assert.ok(r > 1 && r < clockRate(99, 98, 100));
});
test("subtle facing changes coalesce, movement and committed aim never wait", () => {
  const prev = facing([0, 0, 10, 0, 0]);
  assert.deepEqual(sampleFacing([1, 1, 10, 0.6, 0], 1, prev), [
    1,
    1,
    ...prev.slice(2),
  ]);
  for (const v of [
    [1, 0, 1, 1, 1, 0],
    [0, 1, 2, 1, rollCode],
    [0, 0, 1, 0.04, 0, -1],
    [0, 0, 0, 1, 0],
  ])
    assert.deepEqual(sampleFacing(v, 1, prev), facing(v));
  const v = [0, 0, 10, 0.8, 0];
  assert.deepEqual(sampleFacing(v, 3, prev), facing(v));
});
test("idle remote turns use the short arc and snap to exact facing for skills", () => {
  const a = new Reconciliation(),
    s = {
      cats: [
        { hp: 1, angle: 0 },
        { hp: 1, angle: 3.12 },
      ],
      t: 2,
    };
  a.face(s, 0, 16);
  s.cats[0].angle = 1;
  s.cats[1].angle = -3.12;
  a.face(s, 0, 16);
  assert.equal(s.cats[0].angle, 1);
  assert.ok(s.cats[1].angle > 3.12);
  s.cats[1].casting = 1;
  s.cats[1].angle = 0;
  a.face(s, 0, 16);
  assert.equal(s.cats[1].angle, 0);
});
