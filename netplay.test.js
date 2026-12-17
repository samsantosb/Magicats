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
  RenderClock,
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
    [4, 5],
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
        unpack(m.inputs);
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
  assert.deepEqual(sampleFacing(v, 6, prev), facing(v));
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

import { InputRecovery } from "./netplay.js";
test("a hole on both channels recovers after the prediction stop, including the missing cast", () => {
  const make = () => new Rollback(equip(start(0, [5, 1])), [0, 1], false, 24);
  const sender = make(),
    guest = make(),
    receiver = new InputRecovery(),
    source = new InputRecovery();
  const replies = [],
    requests = [];
  const toGuest = { slot: 1, open: true, send: (m) => replies.push(m) };
  const toHost = { open: true, send: (m) => requests.push(m) };
  for (let t = 0; t < 68; t++) {
    const v = t === 33 ? [1, 0, 6, 0, rollCode] : idle;
    sender.put(t, 0, v);
    sender.put(t, 1, idle);
    sender.advance();
    if (t < 33 || t > 40) guest.put(t, 0, v);
    guest.put(t, 1, idle);
    guest.advance();
  }
  assert.equal(guest.s.t, 57);
  assert.ok(guest.waiting);
  for (const now of [1000, 1050, 1200])
    receiver.poll(guest, 1, [toHost], 2, now);
  assert.deepEqual(requests, [
    { round: 2, i: 0, repair: 33 },
    { round: 2, i: 0, repair: 33 },
  ]);
  source.reply(sender, 0, toGuest, 2, requests[1], 1210);
  for (const [t, v] of replies[0].inputs) guest.enqueue(t, 0, v);
  guest.flush();
  while (guest.s.t < sender.s.t) assert.ok(guest.advance());
  assert.deepEqual(guest.s, sender.s);
});
test("the host supplies missing guest inputs to a different guest, never predictions or prior rounds", () => {
  const game = new Rollback(
    equip(start(3, [1, 2, 3, 4])),
    [0, 1, 2, 3],
    false,
    24,
  );
  const response = [],
    link = { open: true, slot: 3, send: (m) => response.push(m) };
  const recovery = new InputRecovery();
  game.put(0, 1, idle);
  game.advance();
  game.advance();
  for (const [i, round] of [
    [1, 0],
    [3, 1],
    [-1, 1],
    [1, 1],
    [1, 1],
  ])
    recovery.reply(game, 0, link, 1, { i, round, repair: 0 }, 100);
  assert.deepEqual(response, [{ round: 1, i: 1, inputs: [[0, idle]] }]);
});
test("a silent seat times out despite other traffic and progress resets the deadline", () => {
  const game = new Rollback(
    equip(start(3, [1, 2, 3, 4])),
    [0, 1, 2, 3],
    false,
    24,
  );
  const recovery = new InputRecovery(),
    requests = [];
  const links = [1, 2, 3].map((slot) => ({
    slot,
    open: true,
    send: (m) => requests.push([slot, m.i]),
  }));
  for (let t = 0; t < 24; t++) {
    for (const i of [0, 1, 3]) game.put(t, i, idle);
    game.advance();
  }
  assert.equal(recovery.poll(game, 0, links, 1, 0), false);
  assert.deepEqual(requests, [[2, 2]]);
  game.put(0, 2, idle);
  game.advance();
  assert.equal(recovery.poll(game, 0, links, 1, 14990), false);
  game.put(24, 3, idle);
  assert.equal(recovery.poll(game, 0, links, 1, 16000), false);
  assert.equal(recovery.poll(game, 0, links, 1, 30000), true);
});
test("request the last missing input even at a provisional victory", () => {
  const game = new Rollback(equip(start(0, [3, 5])), [0, 1], false, 24);
  const requests = [],
    recovery = new InputRecovery();
  game.put(0, 0, idle);
  game.advance();
  game.s.end = 1;
  recovery.poll(
    game,
    0,
    [{ open: true, slot: 1, send: (m) => requests.push(m) }],
    8,
    55,
  );
  assert.deepEqual(requests, [{ round: 8, repair: 0, i: 1 }]);
});

test("a prediction stall never rewinds the previous pose while inputs recover", () => {
  const clock = new RenderClock();
  assert.equal(clock.sample(33, 0.63, false), 0.63);
  for (const f of [0.05, 0.8, 0.12]) assert.equal(clock.sample(33, f, true), 1);
  assert.equal(clock.sample(33, 0.4, false), 1);
  assert.equal(clock.sample(34, 0.12, false), 0.12);
});
test("movement compression preserves all directions across holes, reordering, and repeats", () => {
  const rows = [];
  for (let x = -1; x <= 1; x++)
    for (let y = -1; y <= 1; y++)
      for (let i = 0; i < 128; i++) {
        const a = (i * Math.PI) / 64;
        const v = facing([x, y, Math.cos(a), Math.sin(a), 0]);
        rows.push([rows.length, v]);
      }
  rows.push([2500, idle], [2502, idle], [2501, [0, 0, 1, 1, 4, 0]]);
  assert.deepEqual(unpack(JSON.parse(JSON.stringify(pack(rows)))), rows);
  assert.deepEqual(unpack([-1]), []);
  assert.deepEqual(unpack([[4, 99999]]), []);
});
test("quick lane recovers a targeted cast even after seven consecutive lost packets", () => {
  const sent = [],
    stream = new InputStream(
      (rows) => {
        sent.push(pack(rows));
        return true;
      },
      () => {},
    );
  const target = [1, 0, 13.5, -3.5, 2, 1];
  for (let t = 0; t < 20; t++) stream.push([[t, t === 6 ? target : idle]]);
  stream.flush();
  for (const k of [13, 18]) {
    const recovered = unpack(sent[k]).find(([t]) => t === 6);
    assert.deepEqual(recovered, [6, target]);
  }
});
test("a repair also reaches the unordered lane when reliable traffic is queued", () => {
  const s = new Rollback(equip(start(0, [1, 7])), [0, 1]),
    recovery = new InputRecovery();
  const reliable = [],
    fast = [];
  for (let i = 0; i < 8; i++)
    s.put(i, 0, i === 3 ? [0, 1, 3, 4, rollCode] : idle);
  const link = {
    slot: 1,
    open: true,
    fastReady: true,
    send: (m) => reliable.push(m),
    fast: {
      readyState: "open",
      bufferedAmount: 0,
      send: (m) => fast.push(JSON.parse(m)),
    },
  };
  recovery.reply(s, 0, link, 5, { i: 0, round: 5, repair: 2 }, 100);
  assert.deepEqual(unpack(fast[0].inputs), reliable[0].inputs);
});
