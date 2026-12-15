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
import { combine, spell, radius } from "./sim.js";
const duel = () => {
  let s = start(0, [0, 1]);
  s.cats[0].x = 0;
  s.cats[1].x = 3;
  return s;
};
const cast = (s, k) => step(s, [[0, 0, 1, 0, k], idle]);
test("opposites cancel before slot limit and shield toggles", () => {
  assert.equal(combine(3, "125", "3"), "15");
  assert.equal(combine(0, "41", "4"), "1");
  assert.equal(combine(0, "123", "5"), "123");
});
test("same ingredients, different delivery", () => {
  assert.deepEqual(spell(0, 51), spell(0, 15));
  assert.equal(spell(0, 51).type, "shards");
  assert.equal(spell(0, -51).type, "nova");
  assert.equal(spell(1, 51).type, "steam");
  let s = duel();
  cast(s, 51);
  assert.equal(s.shots.length, 3);
});
test("wet then frost freezes, wet then lightning amplifies damage", () => {
  for (let k of [1, 2]) {
    let s = duel(),
      t = s.cats[1];
    cast(s, 5);
    assert.ok(t.wet);
    for (let i = 0; i < 28; i++) cast(s, 0);
    cast(s, k);
    for (let i = 0; i < 12; i++) cast(s, 0);
    assert.equal(t.wet, 0);
    if (k === 1) assert.ok(t.freeze);
    else assert.equal(t.hp, 66);
  }
});
test("barrier stops enemy beams and expires", () => {
  let s = duel();
  cast(s, 4);
  step(s, [idle, [0, 0, -1, 0, 2]]);
  assert.equal(s.cats[0].hp, 100);
  for (let i = 0; i < 135; i++) cast(s, 0);
  step(s, [idle, [0, 0, -1, 0, 2]]);
  assert.equal(s.cats[0].hp, 88);
});
test("personal shield resists matching element", () => {
  let s = duel();
  cast(s, -42);
  step(s, [idle, [0, 0, -1, 0, 2]]);
  assert.equal(s.cats[0].guard, 14);
});
test("healing nova affects only friends", () => {
  let s = duel();
  s.cats.forEach((c) => (c.hp = 50));
  cast(s, -333);
  assert.deepEqual(
    s.cats.map((c) => c.hp),
    [67, 50],
  );
});
test("movement stays within expanded clearing", () => {
  let s = duel();
  for (let i = 0; i < 240; i++) step(s, [[1, 0, 1, 0, 0], idle]);
  assert.equal(s.cats[0].x, radius);
});
test("late ice command restores freeze and effect history", () => {
  let a = new Rollback(duel(), [0, 1]),
    b = new Rollback(duel(), [0, 1]);
  for (let i = 0; i < 47; i++) {
    for (let game of [a, b]) {
      if (game === a || i !== 30)
        game.put(i, 0, [0, 0, 1, 0, i === 0 ? 5 : i === 30 ? 1 : 0]);
      game.put(i, 1, idle);
      game.advance();
    }
  }
  b.put(30, 0, [0, 0, 1, 0, 1]);
  assert.ok(b.s.cats[1].freeze);
  assert.deepEqual(b.s, a.s);
});
import { signatures } from "./sim.js";
test("each mage has a distinct signature and shared triplets", () => {
  assert.equal(new Set(signatures).size, 5);
  for (let i = 0; i < 5; i++) {
    assert.equal(spell(i, 111).name, signatures[i]);
    assert.equal(spell(i, 222).type, "cone");
    assert.equal(spell(i, 333).type, "sphere");
    assert.equal(spell(i, 555).type, "rain");
  }
});
test("rain telegraphs before damage, then expires", () => {
  const s = duel();
  step(s, [[0, 0, 3, 0, 555], idle]);
  assert.equal(s.cats[1].hp, 100);
  for (let i = 0; i < 97; i++) cast(s, 0);
  assert.equal(s.cats[1].hp, 80);
  assert.equal(s.effects.length, 0);
});
test("delayed signature casts roll back consistently", () => {
  for (let i = 0; i < 5; i++) {
    const a = new Rollback(start(0, [i, 0]), [0, 1]),
      b = new Rollback(start(0, [i, 0]), [0, 1]);
    for (let t = 0; t < 60; t++) {
      for (const g of [a, b]) {
        if (g === a || t !== 1)
          g.put(t, 0, t === 1 ? [0, 0, 15, 0, 111] : idle);
        g.put(t, 1, idle);
        g.advance();
      }
    }
    b.put(1, 0, [0, 0, 15, 0, 111]);
    assert.deepEqual(b.s, a.s);
  }
});
test("end state survives extra ticks and fresh matches reset", () => {
  for (const end of [1, 2, -1]) {
    const s = duel();
    if (end === -1) s.t = 5399;
    else s.cats[2 - end].hp = 0;
    cast(s, 0);
    assert.equal(s.end, end);
    const frozen = structuredClone(s);
    cast(s, 111);
    assert.deepEqual(s, frozen);
    assert.equal(duel().end, undefined);
  }
});
