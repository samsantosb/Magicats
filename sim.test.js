import test from "node:test";
import assert from "node:assert/strict";
import { Rollback, start, idle, step, count } from "./sim.js";
for (let mode = 0; mode < 4; mode++)
  test("delayed inputs converge, mode " + mode, () => {
    let ids = Array.from({ length: count(mode) }, (_, i) => i);
    let a = new Rollback(start(mode, ids), ids),
      b = new Rollback(start(mode, ids), ids);
    function input(i, t) {
      return [
        0,
        Math.sign(Math.sin(t * 0.15 + i)),
        1,
        0,
        t % 40 === 0 ? 123 : 0,
      ];
    }
    for (let t = 0; t < 200; t++) {
      for (let i of ids) {
        a.put(t, i, input(i, t));
        if (t >= i * 5) b.put(t - i * 5, i, input(i, t - i * 5));
      }
      a.advance();
      b.advance();
    }
    for (let i of ids)
      for (let t = 200 - i * 5; t < 200; t++) b.put(t, i, input(i, t));
    assert.ok(b.corrections > 0);
    assert.deepEqual(b.s, a.s);
  });
test("allies immune, enemy takes damage", () => {
  let s = start(3, [0, 1, 2, 3]);
  s.cats[2].x = -3;
  s.cats[1].y = 0;
  for (let i = 0; i < 20; i++)
    step(s, [[0, 0, 1, 0, i ? 0 : 123], idle, idle, idle]);
  assert.equal(s.cats[2].hp, 100);
  assert.equal(s.cats[1].hp, 78);
});
