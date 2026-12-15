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
  assert.equal(s.cats[2].hp, 110);
  assert.equal(s.cats[1].hp, 72);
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
  assert.equal(combine(3, "125", "6"), "25");
  assert.equal(combine(0, "41", "4"), "1");
  assert.equal(combine(0, "123", "5"), "123");
});
test("same ingredients, different delivery", () => {
  assert.deepEqual(spell(0, 51), spell(0, 15));
  assert.equal(spell(0, 51).type, "shards");
  assert.equal(spell(0, -51).type, "veil");
  assert.equal(spell(1, 56).type, "steam");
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
    else assert.equal(t.hp, 65);
  }
});
test("barrier stops enemy beams and expires", () => {
  let s = duel();
  cast(s, 4);
  step(s, [idle, [0, 0, -1, 0, 2]]);
  assert.equal(s.cats[0].hp, 115);
  for (let i = 0; i < 135; i++) cast(s, 0);
  step(s, [idle, [0, 0, -1, 0, 2]]);
  assert.equal(s.cats[0].hp, 100);
});
test("personal shield resists matching element", () => {
  let s = duel();
  cast(s, -42);
  step(s, [idle, [0, 0, -1, 0, 2]]);
  assert.equal(s.cats[0].guard, 12);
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
import { builds, practice, allowed, ultimates } from "./sim.js";
test("six distinct specials and six allowed elements per class", () => {
  assert.equal(new Set(ultimates.map((u) => u[0])).size, 6);
  for (const [id, b] of builds.entries()) {
    assert.equal(new Set(b.keys).size, 6);
    assert.ok(allowed(id, b.rite));
    assert.ok(allowed(id, b.basic));
    for (let k = 1; k <= 9; k++)
      assert.equal(
        combine(id, "", String(k)),
        b.keys.includes(String(k)) ? String(k) : "",
      );
  }
});
test("rain telegraphs before damage, then expires", () => {
  const s = duel();
  step(s, [[0, 0, 3, 0, 555], idle]);
  assert.equal(s.cats[1].hp, 95);
  for (let i = 0; i < 97; i++) cast(s, 0);
  assert.equal(s.cats[1].hp, 75);
  assert.equal(s.effects.length, 0);
});
test("delayed signature casts roll back consistently", () => {
  for (let i = 0; i < 6; i++) {
    const a = new Rollback(start(0, [i, 0]), [0, 1]),
      b = new Rollback(start(0, [i, 0]), [0, 1]);
    for (let t = 0; t < 60; t++) {
      for (const g of [a, b]) {
        if (g === a || t !== 1)
          g.put(t, 0, t === 1 ? [0, 0, 15, 0, builds[i].rite] : idle);
        g.put(t, 1, idle);
        g.advance();
      }
    }
    b.put(1, 0, [0, 0, 15, 0, builds[i].rite]);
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
import { videoId } from "./music.js";
test("only recognized YouTube links become video identifiers", () => {
  for (const url of [
    "https://youtu.be/abcdefghijk?t=1",
    "youtube.com/watch?v=abcdefghijk",
    "https://music.youtube.com/watch?v=abcdefghijk",
  ])
    assert.equal(videoId(url), "abcdefghijk");
  for (const url of [
    "javascript:alert(1)",
    "https://youtube.com.example/watch?v=abcdefghijk",
    "bad",
  ])
    assert.equal(videoId(url), undefined);
});
test("dummy stays put, counts damage and never ends the match", () => {
  let s = practice(3);
  s.t = 5399;
  for (let i = 0; i < 600; i++) cast(s, 7);
  assert.ok(s.cats[1].taken > 100);
  assert.equal(s.cats[1].x, 2);
  assert.ok(!s.end);
});
test("Space consumes independent cooldown, preserves rollback with late command", () => {
  for (let id = 0; id < 6; id++) {
    const a = new Rollback(practice(id), [0]),
      b = new Rollback(practice(id), [0]);
    for (let t = 0; t < 82; t++)
      for (const g of [a, b]) {
        if (g === a || t !== 1)
          g.put(t, 0, t === 1 || t === 12 ? [0, 0, 1, 0, 10] : idle);
        g.advance();
      }
    b.put(1, 0, [0, 0, 1, 0, 10]);
    assert.deepEqual(a.s, b.s);
    assert.equal(a.s.cats[0].ultimate, ultimates[id][1] * 60 - 80);
  }
});
test("heart at full health is preserved, heals up to 30, then disappears", () => {
  const s = practice(4);
  s.t = 479;
  cast(s, 0);
  const heart = s.items[0];
  Object.assign(s.cats[0], { x: heart.x, y: heart.y });
  for (let i = 0; i < 91; i++) cast(s, 0);
  assert.equal(s.items.length, 1);
  s.cats[0].hp = 40;
  cast(s, 0);
  assert.equal(s.cats[0].hp, 70);
  assert.equal(s.items.length, 0);
});
test("air shoves or dodges and prayer improves speed", () => {
  const s = duel();
  cast(s, 9);
  cast(s, 0);
  assert.ok(s.cats[1].x > 3);
  const b = duel();
  cast(b, -9);
  cast(b, 0);
  assert.ok(b.cats[0].x > 0 && b.cats[0].dodge);
  const c = duel();
  cast(c, -3);
  assert.ok(c.cats[0].haste);
});
test("drop timing is identical after rollback", () => {
  const a = new Rollback(practice(0), [0]),
    b = new Rollback(practice(0), [0]);
  for (const g of [a, b]) {
    g.s.t = 710;
    g.last[0] = 709;
  }
  for (let t = 710; t < 745; t++)
    for (const g of [a, b]) {
      if (g === a || t !== 715) g.put(t, 0, t === 715 ? [1, 0, 0, 0, 0] : idle);
      g.advance();
    }
  b.put(715, 0, [1, 0, 0, 0, 0]);
  assert.deepEqual(a.s, b.s);
  assert.ok(a.s.items.length);
});
