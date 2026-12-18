import test from "node:test";
import assert from "node:assert/strict";
import {
  Rollback,
  start,
  idle,
  step,
  count,
  modes,
  botRoster,
  playable,
  validRoster,
  teamRoles,
} from "./sim.js";
for (let mode = 0; mode < modes.length; mode++)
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
    step(s, [[0, 0, 13, 0, i ? 0 : 123], idle, idle, idle]);
  assert.equal(s.cats[2].hp, s.cats[2].max);
  assert.ok(s.cats[1].hp < s.cats[1].max);
});
import { combine, spell, radius } from "./sim.js";
const duel = () => {
  let s = start(0, [0, 1]);
  s.cats[0].x = 0;
  s.cats[1].x = 3;
  return s;
};
const cast = (s, k) => step(s, [[0, 0, 1, 0, k], idle]);
test("opposites cancel before slot limit and stone can stack", () => {
  assert.equal(combine(3, "124", "3"), "12");
  assert.equal(combine(0, "41", "4"), "414");
  assert.equal(combine(0, "123", "2"), "123");
});
test("same ingredients, different delivery", () => {
  assert.deepEqual(spell(0, 31), spell(0, 13));
  assert.equal(spell(0, 31).type, "shards");
  assert.equal(spell(0, -31).type, "veil");
  assert.equal(spell(1, 31).type, "steam");
  let s = duel();
  cast(s, 31);
  assert.equal(s.shots.length, 3);
});
test("wet then frost freezes, wet then lightning amplifies damage", () => {
  for (let k of [1, 2]) {
    let s = duel(),
      t = s.cats[1];
    cast(s, 3);
    assert.ok(t.wet);
    for (let i = 0; i < 28; i++) cast(s, 0);
    cast(s, k);
    for (let i = 0; i < 12; i++) cast(s, 0);
    assert.equal(t.wet, 0);
    if (k === 1) assert.ok(t.freeze);
    else assert.equal(t.hp, t.max - 32);
  }
});
test("barrier stops enemy beams and expires", () => {
  let s = duel();
  cast(s, 4);
  step(s, [idle, [0, 0, -1, 0, 2]]);
  assert.equal(s.cats[0].hp, s.cats[0].max);
  for (let i = 0; i < 135; i++) cast(s, 0);
  step(s, [idle, [0, 0, -1, 0, 2]]);
  assert.equal(
    s.cats[0].hp,
    s.cats[0].max - Math.round(((15 * builds[1].power) / 100) * 0.85),
  );
});
test("personal shield resists matching element", () => {
  let s = duel();
  cast(s, -42);
  step(s, [idle, [0, 0, -1, 0, 2]]);
  assert.equal(
    s.cats[0].guard,
    20 - Math.ceil(Math.round(((15 * builds[1].power) / 100) * 0.85) / 2),
  );
});
test("healing nova affects only friends", () => {
  let s = duel();
  s.cats.forEach((c) => (c.hp = 50));
  s.cats[0].skin = 4;
  cast(s, -222);
  assert.deepEqual(
    s.cats.map((c) => c.hp),
    [67, 50],
  );
});
test("movement stays within expanded clearing", () => {
  let s = duel();
  s.cats[1].y = 6;
  for (let i = 0; i < 240; i++) step(s, [[1, 0, 1, 0, 0], idle]);
  assert.equal(s.cats[0].x, radius);
});
test("late ice command restores freeze and effect history", () => {
  let a = new Rollback(duel(), [0, 1]),
    b = new Rollback(duel(), [0, 1]);
  for (let i = 0; i < 47; i++) {
    for (let game of [a, b]) {
      if (game === a || i !== 30)
        game.put(i, 0, [0, 0, 1, 0, i === 0 ? 3 : i === 30 ? 1 : 0]);
      game.put(i, 1, idle);
      game.advance();
    }
  }
  b.put(30, 0, [0, 0, 1, 0, 1]);
  assert.ok(b.s.cats[1].freeze);
  assert.deepEqual(b.s, a.s);
});
import { classes, builds, practice, allowed, ultimates } from "./sim.js";
test("distinct specials and four allowed elements per class", () => {
  assert.equal(new Set(ultimates.map((u) => u[0])).size, classes.length);
  for (const [id, b] of builds.entries()) {
    assert.equal(new Set(classes[id][3]).size, 4);
    assert.ok(allowed(id, b.rite));
    assert.ok(allowed(id, b.basic));
    for (let k = 1; k <= 9; k++)
      assert.equal(combine(id, "", String(k)), k <= 4 ? String(k) : "");
  }
});
test("rain telegraphs before damage, then expires", () => {
  const s = duel();
  step(s, [[0, 0, 3, 0, 333], idle]);
  assert.equal(s.cats[1].hp, s.cats[1].max);
  for (let i = 0; i < 97; i++) cast(s, 0);
  assert.equal(s.cats[1].hp, s.cats[1].max - 20);
  assert.equal(s.effects.length, 0);
});
test("delayed signature casts roll back consistently", () => {
  for (let i = 0; i < builds.length; i++) {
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
  for (let i = 0; i < 600; i++) cast(s, 1);
  assert.ok(s.cats[1].taken > 100);
  assert.equal(s.cats[1].x, 2);
  assert.ok(!s.end);
});
test("R consumes independent cooldown, preserves rollback with late command", () => {
  for (let id = 0; id < builds.length; id++) {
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
  s.cats[0].skin = 1;
  cast(s, 4);
  cast(s, 0);
  assert.ok(s.cats[1].x > 3);
  const b = duel();
  b.cats[0].skin = 1;
  cast(b, -4);
  cast(b, 0);
  assert.ok(b.cats[0].x > 0 && b.cats[0].dodge);
  const c = duel();
  c.cats[0].skin = 2;
  cast(c, -1);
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
test("number keys resolve to the current mage and never accept legacy slots", () => {
  const expected = [
    "rain",
    "meteor",
    "sun",
    "void",
    "cyclone",
    "crag",
    "garden",
    "void",
    "blizzard",
    "crag",
    "sun",
    "storm",
    "garden",
    "sun",
    "crag",
    "garden",
    "crag",
    "garden",
    "sun",
    "sun",
  ];
  for (const [i, b] of builds.entries()) {
    assert.equal(classes[i][3].length, 4);
    assert.equal(spell(i, b.rite).type, expected[i]);
    for (const code of [5, 6, 7, 8, 9, 15, -56, 555, 777, 888])
      assert.equal(spell(i, code), null);
  }
  assert.equal(spell(5, 222).type, "meteor");
  assert.equal(spell(3, 333).type, "meteor");
  assert.equal(spell(2, 111).type, "sun");
  assert.equal(spell(0, 333).type, "rain");
});
test("all valid queue permutations use the same shape and recipe", () => {
  for (let id = 0; id < builds.length; id++) {
    for (let a = 1; a <= 4; a++) {
      assert.ok(spell(id, a * 11).type);
      assert.ok(areas.includes(spell(id, a * 111).type));
      for (let b = 1; b <= 4; b++)
        for (let c = 1; c <= 4; c++) {
          const q = [a, b, c].reduce((q, k) => combine(id, q, String(k)), "");
          if (q.length !== 3) continue;
          const n = new Set(q).size;
          const p = spell(id, Number(q));
          if (n === 2)
            assert.equal(p.type, spell(id, Number([...q].sort()[1]) * 11).type);
          assert.deepEqual(p, spell(id, Number([c, a, b].join(""))));
        }
    }
  }
});
import { areas } from "./sim.js";
test("six uses lock only that element for three seconds, including held casts", () => {
  const s = practice(0),
    c = s.cats[0];
  cast(s, 111);
  assert.equal(c.slots[0].uses.length, 3);
  for (let i = 0; i < 18; i++) cast(s, 111);
  assert.equal(c.slots[0].lock, 180);
  for (let i = 0; i < 100; i++) cast(s, 1);
  assert.equal(c.cd, 0);
  cast(s, -12);
  assert.equal(c.cd, 0);
  cast(s, 2);
  assert.ok(c.cd);
  cast(s, 10);
  assert.ok(c.ultimate);
  while (c.slots[0].lock > 1) cast(s, 0);
  cast(s, 1);
  assert.equal(c.slots[0].uses.length, 1);
});
test("expired uses, mixed casts and rollback of overheat", () => {
  const s = practice(0);
  cast(s, 112);
  for (let i = 0; i < 240; i++) cast(s, 0);
  assert.ok(s.cats[0].slots.every((slot) => !slot.uses.length));
  const a = new Rollback(practice(0), [0]),
    b = new Rollback(practice(0), [0]);
  for (let t = 0; t < 120; t++)
    for (const g of [a, b]) {
      if (g === a || t !== 101)
        g.put(t, 0, t === 0 || t === 101 ? [0, 0, 1, 0, 111] : idle);
      g.advance();
    }
  b.put(101, 0, [0, 0, 1, 0, 111]);
  assert.ok(b.s.cats[0].slots[0].lock);
  assert.deepEqual(a.s, b.s);
});
import { footprint } from "./patterns.js";
test("nine different triple footprints and ten distinct 123 recipes", () => {
  const pure = new Set(),
    mixed = new Set();
  for (let i = 0; i < builds.length; i++) {
    mixed.add(spell(i, 123).type);
    for (let k = 1; k <= 4; k++)
      pure.add(JSON.stringify(footprint(spell(i, k * 111).type, 18)));
  }
  assert.equal(pure.size, 9);
  assert.equal(mixed.size, 10);
});
test("crown has an empty center and overlapping petals hit only once", () => {
  const s = practice(2);
  cast(s, 0);
  step(s, [[0, 0, 7, 0, 123], idle]);
  for (let i = 0; i < 18; i++) cast(s, 0);
  assert.equal(s.cats[1].hits, 0);
  s.cats[1].x += 4.2;
  for (let i = 0; i < 24; i++) cast(s, 0);
  assert.equal(s.cats[1].hits, 1);
});
test("opposing ice and fire disappear in steam, even after rollback", () => {
  const a = new Rollback(duel(), [0, 1]),
    b = new Rollback(duel(), [0, 1]);
  for (let t = 0; t < 10; t++)
    for (const g of [a, b]) {
      g.put(t, 0, t ? idle : [0, 0, 1, 0, 1]);
      if (t || g === a) g.put(t, 1, t ? idle : [0, 0, -1, 0, 11]);
      g.advance();
    }
  b.put(0, 1, [0, 0, -1, 0, 11]);
  assert.deepEqual(a.s, b.s);
  assert.ok(b.s.effects.some((e) => e.type === "clash" && e.vapor));
  assert.equal(b.s.items.filter((d) => d.kind === 8).length, 1);
  assert.equal(b.s.shots.length, 0);
  assert.ok(b.s.cats.every((c) => !c.hits));
});
test("capture grants bonus until contested", () => {
  const s = duel(),
    a = s.shrines[0];
  s.cats[0].y = a.y;
  for (let t = 0; t < 120; t++) cast(s, 0);
  assert.equal(s.cats[0].boons, 1);
  s.cats[1].y = a.y;
  cast(s, 0);
  assert.equal(s.cats[0].boons, 0);
  assert.ok(a.contested);
});
test("shadow reverses movement temporarily", () => {
  const s = start(0, [3, 0]);
  s.cats[0].x = 0;
  s.cats[1].x = 5;
  cast(s, 1);
  assert.equal(s.cats[1].confuse, 47);
  step(s, [idle, [1, 0, 0, 0, 0]]);
  assert.ok(s.cats[1].x < 5);
  for (let i = 0; i < 48; i++) cast(s, 0);
  assert.equal(s.cats[1].confuse, 0);
});
test("lightning jumps to nearby enemies", () => {
  const s = start(1, [0, 1, 3]);
  s.cats.forEach((c, i) => {
    c.x = i * 4;
    c.y = i === 2 ? 3 : 0;
  });
  step(s, [[0, 0, 1, 0, 22], idle, idle]);
  assert.ok(s.cats.slice(1).every((c) => c.hits === 1));
});
test("a second spell lands while the first field keeps pulsing", () => {
  const s = practice(0),
    t = s.cats[1];
  step(s, [[0, 0, 7, 0, 111], idle]);
  for (let i = 1; i < 18; i++) cast(s, 0);
  cast(s, 2);
  assert.equal(s.cats[0].action, "bolt");
  assert.equal(t.hits, 2);
  for (let i = 0; i < 24; i++) cast(s, 0);
  assert.equal(t.hits, 3);
});
import { safeRadius, affinity, stab } from "./sim.js";
import {
  steer,
  firstContact,
  trunks,
  delivery,
  directedHit,
} from "./geometry.js";
test("STAB applies once, including mixed recipes and multi-hit fields", () => {
  for (const [i, id] of affinity.entries()) {
    assert.equal(stab(i, [id, id, id]), 1.15);
    assert.equal(stab(i, [id, (id + 1) % 9]), 1.15);
    assert.equal(stab(i, [(id + 2) % 9]), 1);
    assert.ok(classes[i][3].includes(id));
  }
  const s = practice(3);
  cast(s, 1);
  assert.equal(
    s.cats[1].taken,
    Math.round(((15 * builds[3].power) / 100) * 1.15),
  );
});
test("light heals caster and teammate, hurts enemy on same tick", () => {
  const s = start(3, [2, 1, 0, 3]);
  s.cats.forEach((c, i) => Object.assign(c, { hp: 60, x: i - 1, y: 0 }));
  for (let i = 0; i <= 18; i++)
    step(s, [[0, 0, 1, 0, i ? 0 : 111], idle, idle, idle]);
  assert.equal(s.cats[0].hp, 69);
  assert.equal(s.cats[2].hp, 69);
  assert.ok(s.cats[1].hp < 60);
});
test("rain puts out friendly fire and wets enemies; stone shatters frozen targets", () => {
  const s = duel();
  s.cats[0].burn = 70;
  s.cats[1].x = 1.25;
  step(s, [[0, 0, 1, 0, 333], idle]);
  for (let i = 0; i < 18; i++) cast(s, 0);
  assert.equal(s.cats[0].burn, 0);
  assert.ok(s.cats[1].wet);
  s.cats[1].freeze = 40;
  cast(s, -4);
  s.cats[0].cd = 0;
  step(s, [[0, 0, 3, 0, 444], idle]);
  for (let i = 0; i < 18; i++) cast(s, 0);
  assert.equal(s.cats[1].reaction, "Estilhaço");
});
test("wind fans burning targets and water creates steam", () => {
  const s = duel();
  s.cats[0].skin = 1;
  cast(s, 1);
  s.cats[0].cd = 0;
  cast(s, 4);
  assert.equal(s.cats[1].reaction, "Labareda");
  s.cats[0].cd = 0;
  cast(s, 3);
  assert.equal(s.cats[1].reaction, "Vapor");
  assert.equal(s.cats[1].burn, 0);
});
test("motion does not displace ground cast; beam and shard edges respect width", () => {
  const s = duel();
  step(s, [[0, 1, 6, 2, 111], idle]);
  const e = s.effects[0];
  assert.ok(Math.hypot(e.x - 6, e.y - 2) < 1e-8);
  const line = delivery(spell(0, 2));
  assert.ok(directedHit(line, 18, 0.79, line.range));
  assert.ok(!directedHit(line, 18, 0.81, line.range));
  const p = { type: "shards", x: 5, y: 0, dx: 5, dy: 0 },
    b = { team: 1, hp: 100, x: 2, y: 0.7 };
  assert.equal(firstContact([{ ...b, x: 4 }, b], 0, p).target, b);
  assert.equal(firstContact([{ ...b, y: 0.72 }], 0, p), undefined);
});
test("tree blocks missiles and beams but allows ground spells behind cover", () => {
  for (const code of [1, 2, 22, 111]) {
    const s = duel();
    Object.assign(s.cats[0], { x: 8, y: 8 });
    Object.assign(s.cats[1], { x: 16, y: 8 });
    step(s, [[0, 0, 8, 0, code], idle]);
    for (let i = 0; i < 40; i++) cast(s, 0);
    assert.equal(!!s.cats[1].hits, code === 111);
  }
});
test("walk around a trunk and a dummy, stop at destination", () => {
  const s = practice(0),
    c = s.cats[0];
  Object.assign(c, { x: 7, y: 8 });
  Object.assign(s.cats[1], { x: 16, y: 8 });
  for (let i = 0; i < 150; i++) {
    step(s, [[...steer(c, 20 - c.x, 8 - c.y, s.cats), 0, 0, 0], idle]);
    assert.ok(trunks.every((t) => Math.hypot(c.x - t.x, c.y - t.y) >= 1.449));
    assert.ok(Math.hypot(c.x - 16, c.y - 8) >= 0.999);
  }
  assert.ok(Math.hypot(20 - c.x, 8 - c.y) < 0.12);
});
test("relic restores charges, circle closes and hurts only outside of practice", () => {
  const s = duel(),
    c = s.cats[0];
  s.t = 1799;
  cast(s, 0);
  assert.ok(s.items.some((d) => d.kind === 7));
  s.t = 2099;
  c.ultimate = 900;
  c.slots[0].lock = 100;
  cast(s, 0);
  assert.equal(c.ultimate, 0);
  assert.equal(c.slots[0].lock, 0);
  s.t = 4799;
  c.x = 29;
  cast(s, 0);
  assert.ok(safeRadius(s) < 29);
  assert.ok(c.hp < c.max);
  const t = practice(1);
  t.t = 4799;
  t.cats[0].x = 29;
  cast(t, 0);
  assert.equal(t.cats[0].hp, t.cats[0].max);
});
import { meleeCode, seasonAt, seasonBoost } from "./sim.js";
test("weather affects the whole arena with class exemptions", () => {
  for (const id of [0, 1, 4]) {
    const s = start(0, [id, 2]),
      [c, t] = s.cats;
    c.hp -= 60;
    cast(s, 10);
    for (let i = 0; i < 60; i++) cast(s, 0);
    if (id === 0) {
      assert.equal(c.hp, c.max - 54);
      assert.ok(t.slow && !c.slow);
    }
    if (id === 1) {
      assert.ok(t.scorched && t.hp < t.max && t.burn);
      assert.ok(!c.scorched);
    }
    if (id === 4) {
      assert.ok(t.stormDrag && !c.stormDrag);
      step(s, [idle, [0, 0, 1, 0, 1]]);
      assert.equal(t.cd, 18);
    }
    for (let i = 0; i < 420; i++) cast(s, 0);
    assert.equal(t.weather, 0);
    assert.ok(!t.stormDrag && !t.scorched);
  }
});
test("angel steals life, demon attacks freely even at low health", () => {
  const a = practice(2),
    b = practice(3);
  for (const s of [a, b]) {
    s.cats[0].hp = 70;
    cast(s, 10);
    cast(s, 1);
    assert.equal(s.cats[0].cd, s === a ? 4 : 3);
  }
  assert.ok(a.cats[0].hp > 70);
  assert.equal(b.cats[0].hp, 70);
  assert.ok(b.cats[1].taken > a.cats[1].taken);
  b.cats[0].hp = 5;
  b.cats[0].cd = 0;
  cast(b, 1);
  assert.equal(b.cats[1].hits, 2);
  assert.equal(b.cats[0].hp, 5);
});
test("armor lasts until destroyed and melee does not charge elements", () => {
  const s = start(0, [5, 3]),
    [c, t] = s.cats;
  c.x = 0;
  t.x = 3;
  cast(s, 10);
  assert.equal(c.max, builds[5].hp + 65);
  cast(s, meleeCode);
  assert.equal(
    t.taken,
    Math.round(((50 * 1.15 * builds[5].power) / 100) * (1 - t.def / 100)),
  );
  assert.ok(c.slots.every((slot) => !slot.uses.length));
  for (let i = 0; i < 100; i++) step(s, [idle, [0, 0, -1, 0, 1]]);
  assert.equal(c.armor, 0);
  assert.equal(c.max, builds[5].hp);
  assert.ok(c.hp <= builds[5].hp);
});
test("map-length spells reach a far target and bloom pierces trees", () => {
  for (const [id, cmd] of [
    [0, 1],
    [0, 2],
    [3, 11],
    [6, 10],
  ]) {
    const s = practice(id),
      [c, t] = s.cats;
    c.x = -32;
    t.x = 32;
    c.hp -= 50;
    if (id === 6) c.y = t.y = 8;
    cast(s, cmd);
    for (let i = 0; i < 240; i++) cast(s, 0);
    assert.ok(t.taken > 0, id + " / " + cmd);
    if (id === 6) assert.ok(c.hp > c.max - 50);
  }
});
test("targeted casts follow a moving target, reject invalid marks, root, and roll back", () => {
  const a = new Rollback(duel(), [0, 1]),
    b = new Rollback(duel(), [0, 1]);
  for (let t = 0; t < 20; t++)
    for (const g of [a, b]) {
      if (g === a || t) g.put(t, 0, t ? idle : [0, 0, 1, 0, 24, 1]);
      g.put(t, 1, [0, 1, 0, 1, 0]);
      g.advance();
    }
  b.put(0, 0, [0, 0, 1, 0, 24, 1]);
  assert.deepEqual(a.s, b.s);
  assert.ok(b.s.cats[1].snare);
  assert.ok(b.s.cats[1].y > 1);
  const s = duel();
  cast(s, 12);
  assert.equal(s.cats[0].cd, 0);
  assert.equal(s.effects.length, 0);
});
test("four seasonal boosts change on exact simulation ticks and never double", () => {
  for (const [index, ids] of [
    [0, [5, 2]],
    [1, [3, 1]],
    [2, [6, 4, 8]],
    [3, [0, 7]],
  ]) {
    assert.equal(seasonAt(index * 1350), index);
    assert.equal(seasonBoost(index, ids), 1.12);
    assert.equal(seasonBoost((index + 1) % 4, ids), 1);
  }
});

import { specialScore } from "./sim.js";
test("selection ratings match movement, health, special recovery and damage in a duel", () => {
  for (const [skin, b] of builds.entries()) {
    const s = start(0, [skin, skin]),
      [c, t] = s.cats;
    Object.assign(c, { x: -5, y: 0 });
    Object.assign(t, { x: 2, y: 0 });
    assert.equal(c.hp, b.hp);
    assert.equal(c.max, b.hp);
    step(s, [[1, 0, 1, 0, 0], idle]);
    assert.ok(Math.abs(c.x + 5 - (0.17 * b.speed) / 100) < 1e-8);
    // Neutral test shot with neither seasonal bonus nor affinity.
    s.shots.push({
      i: 0,
      x: 1.08,
      y: 0,
      dx: 0.42,
      dy: 0,
      remaining: 10,
      life: 20,
      type: "orb",
      ids: [affinity[skin] === 1 ? 11 : 1],
      damage: 100,
      color: "#f7d458",
    });
    step(s, [idle, idle]);
    assert.equal(t.hp, b.hp - Math.round((b.power * (100 - b.def)) / 100));
    cast(s, 10);
    assert.equal(c.ultimate, (37 - specialScore(skin)) * 60);
  }
});

test("Wind Mage slows movement by 18% and gusts cannot drag stationary or rooted cats", () => {
  const s = start(0, [4, 2]),
    [wind, other] = s.cats;
  Object.assign(wind, { x: -5, y: 0 });
  Object.assign(other, { x: 4, y: 0 });
  cast(s, 10);
  for (let i = 0; i < 40; i++) step(s, [idle, idle]);
  assert.equal(other.x, 4);
  assert.equal(other.y, 0);
  const walk = [1, 0, 1, 0, 0];
  step(s, [walk, walk]);
  assert.ok(Math.abs(wind.x + 5 - (0.17 * builds[4].speed) / 100) < 1e-8);
  assert.ok(
    Math.abs(
      other.x -
        4 -
        ((0.17 * builds[2].speed) / 100) * 0.82 -
        0.032 * Math.sin(s.t / 33),
    ) < 1e-8,
  );
  assert.ok(Math.abs(other.y - 0.022 * Math.cos(s.t / 33)) < 1e-8);
  const pos = [other.x, other.y];
  other.snare = 12;
  step(s, [idle, walk]);
  assert.deepEqual([other.x, other.y], pos);
});

import {
  appearance,
  breeds,
  mageLooks,
  identities,
  portrait,
} from "./breeds.js";
test("bots and players share fixed portraits, names and traits", () => {
  assert.equal(new Set(breeds.map((b) => b.name)).size, breeds.length);
  for (let i = 0; i < breeds.length; i++) {
    assert.equal(mageLooks([i, i])[1], signatureCats[i]);
    assert.ok(identities[i][0] && identities[i][1]);
    assert.doesNotMatch(portrait(i), /undefined|NaN/);
  }
  for (const bad of [null, undefined, NaN, 1.5, -1, breeds.length, "2"])
    assert.equal(appearance(bad), 0);
});
test("spark clears heat and ordinary cooldown once, preserving ultimate", () => {
  const s = practice(0),
    c = s.cats[0];
  c.ultimate = 400;
  c.cd = 21;
  c.slots[0].lock = 41;
  c.slots[1].uses = [0];
  s.items.push(
    { kind: 8, x: c.x, y: c.y, ready: 1, expires: 241 },
    { kind: 8, x: 4, y: 4, ready: 0, expires: 1 },
  );
  step(s, [idle, idle]);
  assert.equal(c.ultimate, 399);
  assert.equal(c.cd, 0);
  assert.ok(c.slots.every((slot) => !slot.lock && !slot.uses.length));
  assert.equal(c.pickups, 1);
  assert.equal(s.items.length, 0);
});
test("local play preserves full rollback simulation with one render frame", () => {
  const a = new Rollback(start(0, [0, 1], 2), [0], true),
    b = new Rollback(start(0, [0, 1], 2), [0]);
  for (let t = 0; t < 160; t++) {
    for (const g of [a, b]) {
      g.put(t, 0, [1, 0, 1, 0, t % 20 ? 0 : 1]);
      assert.ok(g.advance());
    }
  }
  assert.deepEqual(a.s, b.s);
  assert.equal(a.history.size, 1);
  assert.equal(a.frames.size, 0);
  assert.equal(seasonAt(0, 2), 2);
  assert.equal(seasonAt(2700, 2), 0);
});
import { wallEntry, wallPoint, clearDistance } from "./geometry.js";
import { signatureCats } from "./breeds.js";
test("mages start with distinct valid appearances", () => {
  assert.equal(new Set(signatureCats).size, classes.length);
  assert.ok(signatureCats.every((k) => appearance(k) === k));
});
test("stone wall has straight ends and blocks enemy fire only", () => {
  const s = practice(0);
  cast(s, 4);
  const w = s.effects.find((e) => e.type === "wall");
  const c = s.cats[0];
  assert.ok(w);
  assert.ok(Math.abs(w.x - c.x - 2.6) < 1e-8);
  for (const angle of [0, Math.PI / 2, Math.PI / 4]) {
    w.angle = angle;
    const dx = Math.sin(angle),
      dy = Math.cos(angle);
    for (const k of [0, -0.98, 0.98, 1.02, -1.02]) {
      const [x, y] = wallPoint(w, k);
      const start = { x: x - 2 * dx, y: y - 2 * dy, team: 1 - w.team };
      const distance = wallEntry(w, start, dx, dy);
      if (Math.abs(k) > 1) assert.equal(distance, Infinity);
      else {
        assert.ok(Math.abs(distance - 1.6) < 1e-8);
        assert.ok(Math.abs(clearDistance(s, start, angle, 4) - 1.6) < 1e-8);
        assert.equal(clearDistance(s, { ...start, team: w.team }, angle, 4), 4);
      }
    }
  }
});
test("demon's shadow beam overheats only after twelve shots", () => {
  const s = practice(3),
    c = s.cats[0];
  cast(s, 10);
  for (let i = 0; i < 12; i++) {
    while (c.cd > 0) cast(s, 0);
    assert.equal(c.slots[0].lock, 0);
    cast(s, 1);
  }
  assert.ok(c.slots[0].lock);
  assert.equal(c.hp, c.max);
});
import { rollCode, rollTicks, rollCooldown } from "./sim.js";
test("roll travels on a fixed diagonal, ignores spell heat and recharges independently", () => {
  const s = practice(4),
    c = s.cats[0];
  c.slots[0].lock = 120;
  c.cd = 32;
  c.ultimate = 240;
  const roll = [0, 0, 1, -1, rollCode];
  step(s, [roll, idle]);
  assert.equal(c.rollCD, rollCooldown);
  for (let t = 1; t < rollTicks; t++) step(s, [[0, 1, 0, 1, 0], idle]);
  assert.ok(Math.abs(c.x + 5 - rollDistance / Math.sqrt(2)) < 1e-6);
  assert.ok(Math.abs(c.y + rollDistance / Math.sqrt(2)) < 1e-6);
  assert.equal(c.rolling, 0);
  assert.equal(c.dodge, 0);
  assert.equal(c.cd, 32 - rollTicks);
  assert.equal(c.ultimate, 240 - rollTicks);
  assert.equal(c.slots[0].lock, 120 - rollTicks);
  for (let t = rollTicks; t < rollCooldown; t++) step(s, [roll, idle]);
  assert.equal(c.rollCD, 1);
  step(s, [roll, idle]);
  assert.equal(c.rollCD, rollCooldown);
});
test("roll cannot escape roots or freeze and a late roll replays exactly once", () => {
  for (const k of ["snare", "freeze"]) {
    const s = practice(0);
    s.cats[0][k] = 10;
    cast(s, rollCode);
    assert.equal(s.cats[0].rollCD, 0);
  }
  const a = new Rollback(duel(), [0, 1]),
    b = new Rollback(duel(), [0, 1]),
    roll = [0, 0, 0, 1, rollCode];
  for (let t = 0; t < 25; t++)
    for (const game of [a, b]) {
      if (game === a || t !== 2) game.put(t, 0, t === 2 ? roll : idle);
      game.put(t, 1, idle);
      game.advance();
    }
  b.put(2, 0, roll);
  assert.deepEqual(b.s, a.s);
  assert.equal(b.corrections, 1);
});
import { primaryCode, affinity as primaryElements } from "./sim.js";
test("each unqueued spell uses the mage affinity and Terra keeps its wall", () => {
  const names = new Set();
  for (const [id, b] of builds.entries()) {
    const p = spell(id, primaryCode(id));
    assert.deepEqual(p.ids, [primaryElements[id]]);
    assert.ok(spell(id, -primaryCode(id)));
    names.add(p.name);
    assert.deepEqual(spell(id, b.rite).ids, Array(3).fill(primaryElements[id]));
  }
  assert.equal(names.size, classes.length);
  const s = practice(5),
    c = s.cats[0];
  cast(s, primaryCode(5));
  assert.equal(s.shots[0].name, "Seixo lunar");
  assert.equal(c.slots[3].uses.length, 1);
  c.cd = 0;
  cast(s, 4);
  assert.ok(s.effects.some((e) => e.type === "wall"));
  assert.equal(c.slots[3].uses.length, 2);
  c.cd = 0;
  cast(s, -primaryCode(5));
  assert.ok(c.guard > 0);
});
import { wallOverlap } from "./geometry.js";
test("raising a wall repels nearby foes once and blocks bodies from both sides", () => {
  const s = duel(),
    [a, b] = s.cats;
  cast(s, 4);
  const wall = s.effects.find((e) => e.type === "wall");
  assert.ok(b.push > 0);
  for (let k = 0; k < 10; k++) cast(s, 0);
  assert.ok(b.x > 5);
  for (let k = 0; k < 50; k++)
    step(s, [
      [1, 0, 1, 0, 0],
      [-1, 0, -1, 0, 0],
    ]);
  assert.ok(a.x <= wall.x - 0.899 && b.x >= wall.x + 0.899);
  assert.equal(b.push, 0);
  for (let k = 0; k < 18; k++)
    step(s, [
      [0, 0, 1, 0, k ? 0 : rollCode],
      [0, 0, -1, 0, k ? 0 : -4],
    ]);
  assert.ok(a.x < wall.x && b.x > wall.x);
  assert.ok(s.cats.every((c) => !wallOverlap(wall, c)));
  while (s.effects.includes(wall)) cast(s, 0);
  for (let k = 0; k < 10; k++) step(s, [[1, 0, 1, 0, 0], idle]);
  assert.ok(a.x > wall.x);
});
test("MOBA navigation walks around an end and the longer air dash travels 7.5 units", () => {
  const s = practice(0),
    c = s.cats[0];
  cast(s, 4);
  for (let i = 0; i < 76; i++) {
    const [dx, dy] = steer(c, -c.x, -c.y, [], s.effects);
    step(s, [[dx, dy, 1, 0, 0], idle]);
    assert.ok(!wallOverlap(s.effects[0], c));
  }
  assert.ok(Math.hypot(c.x, c.y) < 0.01);
  const air = practice(4);
  air.cats[1].y = 5;
  cast(air, -4);
  for (let i = 0; i < 11; i++) cast(air, 0);
  assert.ok(Math.abs(air.cats[0].x - 2.5) < 1e-7);
});
test("stone absorbs three enemy bolts, breaks on the third and allows the fourth through", () => {
  const s = duel(),
    [a, b] = s.cats;
  b.x = 7;
  cast(s, 4);
  const w = s.effects.find((e) => e.type === "wall");
  for (let i = 0; i < 3; i++) {
    b.cd = 0;
    step(s, [idle, [0, 0, -1, 0, 2]]);
    assert.equal(a.hp, a.max);
    assert.equal(w.hp, 30 - i * 15);
  }
  assert.ok(!s.effects.includes(w));
  b.cd = 0;
  step(s, [idle, [0, 0, -1, 0, 2]]);
  assert.ok(a.hp < a.max);
});
test("hostile orbs impact the wall, friendly orbs pass it", () => {
  const s = start(0, [5, 0]),
    [a, b] = s.cats;
  Object.assign(a, { x: 0, y: 0 });
  Object.assign(b, { x: 7, y: 0 });
  cast(s, 4);
  const w = s.effects[0];
  step(s, [idle, [0, 0, -1, 0, 1]]);
  for (let i = 0; i < 17; i++) cast(s, 0);
  assert.equal(w.hp, 33);
  assert.equal(a.hp, a.max);
  assert.equal(s.shots.length, 0);
  a.cd = 0;
  cast(s, primaryCode(5));
  for (let i = 0; i < 18; i++) cast(s, 0);
  assert.ok(b.hp < b.max);
  assert.equal(w.hp, 33);
});
test("four peers converge after a reversed burst of delayed movement, wall and roll commands", () => {
  const ids = [0, 1, 2, 3],
    a = new Rollback(start(2, ids), ids),
    b = new Rollback(start(2, ids), ids, false, 24);
  const pending = [];
  for (let t = 0; t < 24; t++) {
    for (const i of ids) {
      const input = [
        i % 2,
        1,
        1,
        1,
        t === 1 && i === 0 ? 4 : t === 6 ? rollCode : 0,
      ];
      a.put(t, i, input);
      if (i === 3) b.put(t, i, input);
      else pending.push([t, i, input]);
    }
    a.advance();
    b.advance();
  }
  assert.equal(b.advance(), false);
  for (const args of pending.reverse().slice(0, -1)) b.enqueue(...args);
  assert.equal(b.last[0], -1);
  assert.ok(b.waiting);
  b.enqueue(...pending.at(-1));
  b.flush();
  assert.equal(b.corrections, 1);
  assert.deepEqual(a.s, b.s);
  assert.equal(b.waiting, false);
  assert.equal(b.enqueue(3, 2, idle), undefined);
});
test("a wall rising against the arena boundary leaves a legal landing", () => {
  const s = duel();
  s.cats[0].x = 33.1;
  s.cats[1].x = 36;
  cast(s, 4);
  const w = s.effects.find((e) => e.type === "wall");
  assert.ok(Math.hypot(s.cats[1].x, s.cats[1].y) <= radius);
  assert.ok(!wallOverlap(w, s.cats[1]));
});

import { kits, equip, locked } from "./sim.js";
function arenaDuel(id) {
  const s = equip(start(0, [id, 1]));
  s.cats[0].x = -3;
  s.cats[1].x = 3;
  s.cats[0].y = s.cats[1].y = 0;
  return s;
}
test("every arena kit has three independent skills plus R", () => {
  for (let i = 0; i < classes.length; i++) {
    const kit = kits[i];
    assert.equal(new Set(kit.map((k) => k.code)).size, 3);
    for (const [key, { code, ticks }] of kit.entries()) {
      const s = arenaDuel(i),
        c = s.cats[0];
      if (key === 0) s.cats[1].x = -1;
      if (i === 19) c.ultimate = 0;
      step(s, [[0, 0, 6, 0, code, 1], idle]);
      assert.equal(c.slots[key].lock, ticks, i + " slot " + key);
      assert.ok(locked(c, code));
      assert.equal(c.slots.filter((slot) => slot.lock).length, 1);
      step(s, [[0, 0, 6, 0, 10], idle]);
      if (key === 0 && [2, 13].includes(i)) {
        assert.equal(c.ultimate, ultimates[i][1] * 60);
        continue;
      }
      assert.equal(c.ultimate, 0);
      while (
        c.kiBeam ||
        c.ninjaDash ||
        c.grabbing != null ||
        c.hookAt ||
        c.sandCast
      )
        advanceDuel(s, 1);
      advanceDuel(s, c.cd - 1);
      if (i === 5 || i === 9) s.cats[1].x = 0;
      step(s, [[0, 0, 6, 0, 10], idle]);
      assert.equal(c.ultimate, ultimates[i][1] * 60);
    }
    const s = arenaDuel(i);
    step(s, [[0, 0, 6, 0, 222], idle]);
    assert.equal(s.cats[0].cd, 0);
  }
});
test("arena movements retreat, engage or bolster allies without consuming roll", () => {
  for (const [id, key, direction] of [
    [4, 2, 1],

    [6, 1, -1],
  ]) {
    const s = arenaDuel(id),
      c = s.cats[0];
    step(s, [[0, 0, 6, 0, kits[id][key].code, 1], idle]);
    for (let j = 0; j < 16; j++) step(s, [idle, idle]);
    assert.ok((c.x + 3) * direction > 1, "motion " + id);
    assert.equal(c.rollCD, 0);

    if (id === 6) assert.ok(s.cats[1].snare);
  }
  const s = arenaDuel(2);
  fireSlot(s, 1);
  assert.equal(s.cats[0].guard, 16);
});
test("delayed fixed skill inputs preserve cooldowns, movement and snapshots", () => {
  const online = new Rollback(arenaDuel(0), [0, 1]),
    direct = arenaDuel(0);
  const commands = [];
  for (let t = 0; t < 90; t++) {
    const input = [
      0,
      0,
      -6,
      0,
      t === 2 ? 1 : t === 26 ? 11 : t === 46 ? 111 : 0,
    ];
    commands.push(input);
    step(direct, [idle, input]);
    online.put(t, 0, idle);
    if (t >= 8) online.enqueue(t - 8, 1, commands[t - 8]);
    online.advance();
  }
  for (let t = 82; t < 90; t++) online.enqueue(t, 1, commands[t]);
  online.flush();
  assert.deepEqual(online.s, direct);
  const first = online.history.get(0).before;
  assert.deepEqual(first, arenaDuel(0));
});
import { selectTarget } from "./sim.js";
test("assisted attacks pick a visible foe, never a teammate or dodging cat", () => {
  const s = equip(start(3, [3, 7, 2, 6]));
  s.cats.forEach((c, i) => Object.assign(c, { x: i * 2, y: 0 }));
  const point = { x: 4.9, y: 0, id: 2 };
  assert.equal(selectTarget(s, s.cats[0], point, 12).id, 3);
  s.cats[3].dodge = 1;
  assert.equal(selectTarget(s, s.cats[0], point, 12).id, 1);
});
test("Blood heals only on contact and Terra cannot hit distant enemies with a swing", () => {
  for (const id of [5, 7]) {
    const s = arenaDuel(id),
      [c, t] = s.cats;
    c.hp -= 50;
    const attack = [0, 0, 6, 0, kits[id][0].code];
    step(s, [attack, idle]);
    assert.equal(t.hp, t.max);
    assert.equal(c.hp, c.max - 50);
    for (let i = 0; i < 45; i++) step(s, [idle, idle]);
    t.x = -1;
    step(s, [attack, idle]);
    assert.ok(t.hp < t.max);
    if (id === 7) assert.ok(c.hp > c.max - 50);
  }
});
test("Blizzard freezes after three actual contacts", () => {
  const s = arenaDuel(8),
    t = s.cats[1];
  step(s, [[0, 0, 6, 0, 10], idle]);
  advanceDuel(s, 66);
  assert.equal(t.hits, 2);
  assert.ok(!t.freeze);
  t.x = 20;
  advanceDuel(s, 42);
  assert.equal(t.hits, 2);
  t.x = 3;
  advanceDuel(s, 42);
  assert.equal(t.hits, 3);
  assert.equal(t.freeze, 90);
});

import { arenaSpell } from "./sim.js";
const fireSlot = (s, index, x = 6, y = 0) =>
  step(s, [[0, 0, x, y, kits[s.cats[0].skin][index].code, 1], idle]);
const advanceDuel = (s, n) => {
  for (let i = 0; i < n; i++) step(s, [idle, idle]);
};

test("arena skills use the native school and M1 is repeatable without spending a second slot", () => {
  for (const [id, kit] of kits.entries()) {
    for (const move of kit) {
      const school = id === 16 && move.code === 2 ? 3 : affinity[id];
      assert.equal(move.icon, school);
      assert.deepEqual([...new Set(arenaSpell(id, move.code).ids)], [school]);
    }
    assert.equal(arenaSpell(id, 222), null);
    const s = arenaDuel(id);
    s.cats[1].x = -1;
    const interval = kit[0].ticks;
    if (id === 14) assert.equal(interval, 57);
    else assert.ok(interval >= 12 && interval <= 51);
    for (let i = 0; i <= interval * 2; i++) {
      fireSlot(s, 0);
      const frame = [5, 7, 9, 15].includes(id)
        ? 1 +
          [0, interval, { 5: 39, 7: 2 * interval, 9: 24, 15: 24 }[id]]
            .filter((frame) => frame <= i)
            .at(-1)
        : 1 +
          [
            0,
            interval,
            2 * interval - ([2, 3, 10, 11, 12, 13].includes(id) ? 0 : 6),
          ]
            .filter((frame) => frame <= i)
            .at(-1);
      assert.equal(s.cats[0].castTick, frame, id + " at " + i);
    }
    assert.ok(s.cats[0].slots.slice(1).every((slot) => slot.lock === 0));
  }
});
test("Tsunami pushes once, bubble suspends after the warning", () => {
  const s = arenaDuel(0),
    t = s.cats[1];
  fireSlot(s, 0);
  advanceDuel(s, 36);
  assert.ok(t.x > 4 && t.wet);
  assert.equal(t.hits, 1);
  fireSlot(s, 1, t.x + 3);
  advanceDuel(s, 35);
  assert.ok(!t.lift);
  advanceDuel(s, 1);
  assert.equal(t.lift, 90);
  assert.equal(t.hits, 2);
});
test("Red ignites and repels enemies and forges a passing fireball only once", () => {
  const s = arenaDuel(1),
    t = s.cats[1];
  t.x = -0.5;
  fireSlot(s, 2);
  advanceDuel(s, 6);
  assert.ok(t.burn && t.push);
  advanceDuel(s, 29);
  t.x = 10;
  fireSlot(s, 0);
  advanceDuel(s, 9);
  assert.equal(s.shots[0].damage, 15);
});
test("Aurora shields and regenerates the whole team over four seconds", () => {
  const s = teamFight(2),
    [c, t, a] = s.cats;
  playTeam(s, 11);
  assert.equal(c.guard, 16);
  assert.equal(a.guard, 7);
  playTeam(s, 0, 240);
  assert.equal(c.hp, c.max - 28);
  assert.equal(a.hp, a.max - 32);
  assert.equal(t.hp, t.max - 40);
});
test("Vortex pulls into the lunar combo but rolling can escape", () => {
  for (const evade of [true, false]) {
    const s = arenaDuel(3),
      t = s.cats[1];
    t.y = 3;
    fireSlot(s, 2);
    advanceDuel(s, 34);
    assert.ok(t.y < 2 && t.hits === 1);
    fireSlot(s, 1);
    step(s, [idle, evade ? [0, 1, 0, 1, rollCode] : idle]);
    advanceDuel(s, 74);
    if (evade) assert.ok(t.hits < 7 && t.y > 4);
    else assert.equal(t.hits, 7);
  }
});
test("Wind ride steers and displaces a victim only once", () => {
  const s = arenaDuel(4),
    [c, t] = s.cats;
  fireSlot(s, 2);
  advanceDuel(s, 14);
  assert.ok(c.wind && t.push);
  for (let k = 0; k < 32; k++) step(s, [[0, 1, 0, 1, 0], idle]);
  assert.ok(c.y > 9);
  assert.equal(t.hits, 1);
});
test("Terra repairs a damaged ward only on melee contact", () => {
  const s = arenaDuel(5),
    c = s.cats[0];
  fireSlot(s, 2);
  advanceDuel(s, 28);
  s.cats[1].x = -1;
  c.guard = 8;
  fireSlot(s, 0);
  assert.equal(c.guard, 12);
});
test("Forest storm damages foes and heals the caster across the map", () => {
  const s = arenaDuel(6),
    [c, t] = s.cats;
  t.x = 28;
  c.hp -= 60;
  step(s, [[0, 0, 6, 0, 10], idle]);
  advanceDuel(s, 420);
  assert.equal(t.hits, 7);
  assert.ok(c.hp > c.max - 60);
  assert.ok(!c.form && !c.beamAngle);
});
test("Blood blinks behind a visible foe with damage, drain and slow", () => {
  const s = arenaDuel(7),
    [c, t] = s.cats;
  c.hp = 10;
  t.angle = Math.PI / 2;
  fireSlot(s, 1);
  assert.ok(Math.abs(c.x - t.x + 1.55) < 0.01 && Math.abs(c.y - t.y) < 0.01);
  assert.ok(c.hp > 10 && t.slow >= 89 && t.hits === 1);
  for (const reason of ["tree", "dodge", "root"]) {
    const a = arenaDuel(7),
      [x, y] = a.cats;
    if (reason === "tree") x.y = y.y = 16;
    if (reason === "dodge") y.dodge = 3;
    if (reason === "root") x.snare = 20;
    fireSlot(a, 1);
    assert.equal(x.slots[1].lock, 0, reason);
  }
});
test("Frost ball slows and the lances hit five times after windup", () => {
  const s = arenaDuel(8),
    t = s.cats[1];
  fireSlot(s, 0);
  advanceDuel(s, 22);
  assert.ok(t.slow);
  fireSlot(s, 1);
  advanceDuel(s, 44);
  assert.equal(t.hits, 1);
  advanceDuel(s, 1);
  assert.equal(t.hits, 2);
  advanceDuel(s, 46);
  assert.equal(t.hits, 6);
});
test("new wave and curtain contacts survive late rollback", () => {
  const s = arenaDuel(0),
    net = new Rollback(arenaDuel(0), [0, 1]);
  for (let t = 0; t < 80; t++) {
    const a = [0, 0, 6, 0, t === 0 ? 3 : t === 24 ? -3 : 0],
      b = [0, 0, -6, 0, t === 1 ? 111 : 0];
    step(s, [a, b]);
    net.put(t, 0, a);
    if (t !== 1) net.put(t, 1, b);
    net.advance();
  }
  net.put(1, 1, [0, 0, -6, 0, 111]);
  assert.deepEqual(net.s, s);
});
test("a missed non-channel basic exposes the attacker before roll becomes available", () => {
  for (const id of [0, 1, 4, 5, 6, 7, 8, 9]) {
    const s = arenaDuel(id),
      c = s.cats[0];
    fireSlot(s, 0, -6);
    assert.ok(c.cd >= 12);
    for (let n = 0; n < 11; n++) fireSlot(s, 1);
    assert.equal(c.skill, 0);
    assert.equal(c.slots[1].lock, 0);
    const d = arenaDuel(id);
    fireSlot(d, 0, -6);
    step(d, [[0, 0, 0, 1, rollCode], idle]);
    assert.ok(!d.cats[0].rolling);
    advanceDuel(d, 6);
    step(d, [[0, 0, 0, 1, rollCode], idle]);
    assert.ok(d.cats[0].rolling);
  }
});
test("haste and transformed passives cannot bypass the M1 floor", () => {
  for (const id of [2, 3]) {
    const s = arenaDuel(id),
      c = s.cats[0];
    c.buff = 1;
    c.buffTime = 600;
    step(s, [[0, 0, 6, 0, 10], idle]);
    advanceDuel(s, 22);
    fireSlot(s, 0);
    assert.equal(c.slots[0].lock, id === 3 ? 9 : beamTicks);
    assert.equal(c.cd, id === 3 ? 4 : 0);
  }
});
test("Three lunar skill shots travel on the cast heading and can miss", () => {
  for (const miss of [true, false]) {
    const s = arenaDuel(3),
      t = s.cats[1];
    fireSlot(s, 1);
    t.y = miss ? 3 : 1.5;
    assert.equal(s.shots[0].type, "moon");
    advanceDuel(s, 9);
    assert.equal(t.hits, 0);
    advanceDuel(s, 35);
    assert.equal(t.hits, miss ? 0 : 3);
  }
});
test("Wind primary travels and M2 fans out into three tornadoes", () => {
  const s = arenaDuel(4);
  fireSlot(s, 0);
  assert.equal(s.shots[0].type, "gustshot");
  advanceDuel(s, 25);
  fireSlot(s, 1);
  assert.equal(s.shots.length, 3);
  assert.equal(new Set(s.shots.map((p) => p.dy)).size, 3);
});
import { grabHeight, castState, grabFrames } from "./sim.js";
test("Mountain Drop carries, resists CC and hits on landing", () => {
  const s = arenaDuel(5),
    [c, t] = s.cats;
  t.x = 0;
  step(s, [[0, 0, 3, 0, 10], idle]);
  c.stun = 120;
  assert.equal(castState(c), "Superarmadura");
  assert.equal(castState(t), "Agarrado");
  for (let i = 0; i < 25; i++) step(s, [idle, [1, 0, 1, 0, rollCode]]);
  assert.ok(
    grabHeight(c) > 3 && grabHeight(t) > 4 && !c.stun && !t.hits && !t.dodge,
  );
  advanceDuel(s, grabFrames - 25);
  assert.ok(t.taken > 60 && t.stun >= 35 && !grabHeight(c) && !grabHeight(t));
});
test("Mountain Drop cannot take an armored rival and releases on death", () => {
  for (const armor of [true, false]) {
    const s = arenaDuel(5),
      [c, t] = s.cats;
    t.x = 0;
    if (armor) t.channelEnd = 30;
    step(s, [[0, 0, 3, 0, 10], idle]);
    if (armor) assert.ok(!c.ultimate);
    else {
      c.hp = 0;
      advanceDuel(s, 1);
      assert.ok(t.captive == null && !t.hits);
    }
  }
});
test("Forest trees hit in pulses and slow without trapping", () => {
  const s = arenaDuel(6),
    t = s.cats[1];
  fireSlot(s, 2);
  advanceDuel(s, 17);
  assert.equal(t.hits, 0);
  advanceDuel(s, 80);
  assert.equal(t.hits, 4);
  assert.ok(t.slow && !t.snare);
});
test("Snowball wins projectile clashes in both seat orders and weakens the victim", () => {
  for (const i of [0, 1]) {
    const s = equip(start(0, i ? [1, 8] : [8, 1]));
    const c = s.cats[i],
      t = s.cats[1 - i];
    Object.assign(c, { x: -4, y: 0 });
    Object.assign(t, { x: 4, y: 0 });
    const inputs = [
      [0, 0, 8, 0, -4],
      [0, 0, -8, 0, 1],
    ];
    step(s, i ? inputs.reverse() : inputs);
    advanceDuel(s, 15);
    assert.deepEqual(
      s.shots.map((p) => p.type),
      ["snowball"],
    );
    assert.ok(s.effects.some((e) => e.type === "clash"));
    advanceDuel(s, 38);
    assert.ok(!t.stun && t.heavySlow && t.brittle);
    assert.equal(c.taken, 0);
    advanceDuel(s, 240);
    assert.equal(t.brittle, 0);
  }
});
test("removed abilities cannot be cast by stale clients", () => {
  for (const [id, code] of [
    333, -4, 111, 111, 444, 444, 111, -1, 111,
  ].entries()) {
    const s = arenaDuel(id);
    assert.equal(s.cats[0].slots.length, 3);
    step(s, [[0, 0, 5, 0, code], idle]);
    assert.equal(s.cats[0].cd, 0);
    assert.equal(arenaSpell(id, code), null);
  }
});
test("third fire M1 costs 72 extra ticks, recovery still allows a different spell", () => {
  for (const repeat of [false, true]) {
    const s = arenaDuel(1),
      c = s.cats[0];
    for (let t = 0; t <= 78; t++) fireSlot(s, 0, -6);
    assert.equal(c.chain, 3);
    assert.equal(c.cd, 27);
    assert.equal(c.slots[0].lock, 114);
    if (repeat) {
      for (let i = 0; i < 113; i++) fireSlot(s, 0, -6);
      assert.equal(c.chain, 3);
      fireSlot(s, 0, -6);
      assert.equal(c.chain, 1);
      advanceDuel(s, 87);
      assert.equal(c.chain, 0);
    } else {
      advanceDuel(s, 32);
      fireSlot(s, 1);
      assert.ok(c.slots[1].lock && c.slots[0].lock);
    }
  }
});
test("automated approach commits to a direction and strikes only on arrival", () => {
  for (const id of [5, 7]) {
    const s = arenaDuel(id),
      [c, t] = s.cats;
    fireSlot(s, 0);
    assert.equal(c.pounceCD, id === 5 ? 240 : 180);
    advanceDuel(s, 9);
    assert.equal(t.hp, t.max);
    step(s, [[0, 0, -6, 0, 0], idle]);
    assert.ok(t.hp < t.max);
    assert.ok(c.x > 0 && c.slots[0].lock);
    t.x = c.x + 6;
    advanceDuel(s, 55);
    const before = c.x;
    fireSlot(s, 0);
    assert.equal(c.x, before);
  }
});
test("pounce respects cover, roots and aim, and can be dodged or cancelled", () => {
  for (const scenario of [
    "tree",
    "wall",
    "snare",
    "miss",
    "roll",
    "sidestep",
    "freeze",
  ]) {
    const s = arenaDuel(7),
      [c, t] = s.cats;
    if (scenario === "tree") {
      c.y = t.y = 16;
    }
    if (scenario === "wall")
      s.effects.push({
        type: "wall",
        angle: Math.PI / 2,
        x: 0,
        y: 0,
        team: 1,
        size: 4,
        life: 99,
      });
    if (scenario === "snare") c.snare = 30;
    fireSlot(s, 0, scenario === "miss" ? -6 : 6);
    if (["tree", "wall", "snare", "miss"].includes(scenario))
      assert.ok(!c.pounceCD);
    if (scenario === "roll") step(s, [[0, 0, -6, 0, rollCode], idle]);
    if (scenario === "sidestep") t.y += 5;
    if (scenario === "freeze") c.freeze = 5;
    advanceDuel(s, 16);
    assert.equal(t.hp, t.max, scenario);
    assert.ok(!c.pouncing);
  }
});
test("Angel and demon refresh all spells and shorten subsequent cooldowns", () => {
  for (const id of [2, 3]) {
    const s = arenaDuel(id),
      c = s.cats[0];
    for (const slot of c.slots) slot.lock = 180;
    step(s, [[0, 0, 6, 0, 10], idle]);
    assert.equal(c.form, 240);
    assert.ok(c.slots.every((slot) => !slot.lock));
    advanceDuel(s, 24);
    c.hp -= 30;
    fireSlot(s, 1);
    assert.ok(c.slots[1].lock <= kits[id][1].ticks * 0.5);
    if (id === 2) assert.equal(c.hp, c.max - 25);
  }
});
test("rollback reproduces a late pounce and three-hit recovery", () => {
  for (const id of [5, 7]) {
    const s = arenaDuel(id),
      net = new Rollback(arenaDuel(id), [0, 1]);
    const attack = [0, 0, 6, 0, kits[id][0].code];
    const last = 10 + (id === 5 ? 40 : 42);
    for (let t = 0; t <= last; t++) {
      const input =
        t === 0 || t === last || t === 10 + kits[id][0].ticks ? attack : idle;
      step(s, [input, idle]);
      net.put(t, 1, idle);
      if (t !== 0) net.put(t, 0, input);
      net.advance();
      if (t === 14) net.put(0, 0, attack);
    }
    assert.equal(s.cats[0].chain || 0, id === 7 ? 0 : 3);
    assert.deepEqual(net.s, s);
  }
});
import { skies, skyCode, rollDistance, waveReach, echoReady } from "./sim.js";
import { contactZones } from "./patterns.js";
test("both E branches share a lock and Metal leaps", () => {
  for (const [id, sky] of skies.entries()) {
    const s = arenaDuel(id),
      c = s.cats[0];
    step(s, [[0, 0, 6, 0, skyCode], idle]);
    assert.equal(c.slots[2].lock, sky.ticks);
    if (id >= 18) assert.equal(c.goldTime, 420);
    else if (id >= 16) assert.equal(c.ninjaCharge, 1);
    else assert.ok(s.effects.some((e) => e.sky && e.type === sky.type));
    if (id === 9) assert.ok(c.leap);
    else assert.ok(!c.dodge && !c.glide && !c.shade);
    advanceDuel(s, 24);
    fireSlot(s, 2);
    assert.equal(c.castTick, 1);
    const other = arenaDuel(id);
    fireSlot(other, 2);
    advanceDuel(other, 24);
    step(other, [[0, 0, 6, 0, skyCode], idle]);
    assert.ok(!other.effects.some((e) => e.sky));
  }
});
test("all field edges match the first pulse within .01 units", () => {
  for (const [id, sky] of skies.entries()) {
    if (id >= 16) continue; // Charged dashes have no ground field.
    for (const inside of [false, true]) {
      const s = arenaDuel(id),
        t = s.cats[1];
      t.dummy = true;
      step(s, [[0, 0, 6, 0, skyCode], idle]);
      if (id === 12) {
        assert.equal(s.cats[0].hidden, 180);
        continue;
      }
      if (id === 15) {
        t.x = s.cats[0].x + 4.5 + (inside ? -0.01 : 0.01);
        advanceDuel(s, 60);
        assert.equal(t.hits, Number(inside), sky.name);
        continue;
      }
      if (id >= 13) {
        const field = s.effects.find((e) => e.sky);
        t.x = field.x + field.size + 0.5 + (inside ? -0.01 : 0.01);
        t.y = field.y;
        advanceDuel(s, id === 13 ? 24 : 6);
        if (id === 13) {
          assert.equal(Boolean(t.cage), inside);
          assert.equal(t.hits, 0);
        } else assert.equal(t.hits, Number(inside), sky.name);
        continue;
      }
      if (sky.type === "chargeUp") {
        assert.ok(s.cats[0].electric);
        assert.equal(t.hits, 0);
        continue;
      }
      const e = s.effects.find((e) => e.sky);
      const z = contactZones(e, 18).sort(
        (a, b) => b.x + b.size - (a.x + a.size),
      )[0];
      t.x = z.x + z.size + (inside ? -0.01 : 0.01);
      t.y = z.y;
      advanceDuel(s, id === 9 ? 22 : 17);
      assert.equal(t.hits, 0, sky.name);
      advanceDuel(s, 1);
      assert.equal(t.hits, Number(inside), sky.name);
    }
  }
});
test("the tsunami centre travels the exact displayed distance", () => {
  const s = arenaDuel(0);
  s.cats[1].y = 7;
  s.cats[0].x = -35;
  fireSlot(s, 0);
  const wave = s.effects.find((e) => e.type === "tsunami");
  advanceDuel(s, wave.total - 1);
  assert.equal(delivery(arenaSpell(0, 3)).range, waveReach);
  assert.ok(Math.abs(wave.x + 35 - waveReach) < 1e-6);
});
test("distinct roll curves preserve full travel and lockout", () => {
  const starts = [];
  for (const [id] of kits.entries()) {
    const s = arenaDuel(id),
      c = s.cats[0];
    step(s, [[0, 0, 0, 1, rollCode], idle]);
    starts.push(c.y);
    advanceDuel(s, rollTicks - 1);
    assert.ok(Math.abs(c.y - rollDistance) < 1e-6);
    assert.equal(c.rolling, 0);
  }
  assert.equal(new Set(starts).size, classes.length);
});
test("Forest sidesteps and Wind banks in flight", () => {
  for (const id of [6, 4]) {
    const s = arenaDuel(id);
    step(s, [[0, 1, 6, 0, kits[id][id === 6 ? 1 : 2].code, 1], idle]);
    for (let i = 0; i < 11; i++) step(s, [[0, 1, 6, 0, 0], idle]);
    assert.ok(s.cats[0].y > 2);
  }
});
test("Blood and Terra buff in place and Terra runs faster even after losing guard", () => {
  const b = arenaDuel(7);
  fireSlot(b, 2);
  advanceDuel(b, 11);
  assert.equal(b.cats[0].x, -3);
  assert.equal(b.cats[0].fury, 349);
  const t = arenaDuel(5);
  fireSlot(t, 2);
  advanceDuel(t, 10);
  const hero = t.cats[0];
  assert.equal(hero.x, -3);
  assert.equal(hero.guard, 44);
  hero.guard = 0;
  step(t, [[1, 0, 6, 0, 0], idle]);
  assert.ok(Math.abs(hero.x + 3 - 0.85 * 0.17 * 0.96 * 1.3) < 1e-6);
  advanceDuel(t, 170);
  const startX = hero.x;
  step(t, [[1, 0, 6, 0, 0], idle]);
  assert.ok(Math.abs(hero.x - startX - 0.85 * 0.17 * 0.96) < 1e-6);
});
test("Ninth Life consumes exactly one choice and only in duels", () => {
  for (const attack of [true, false]) {
    const s = arenaDuel(2),
      c = s.cats[0];
    c.hp = 50;
    c.slots[2].lock = 200;
    step(s, [[0, 0, 0, 1, rollCode], idle]);
    advanceDuel(s, 15);
    assert.ok(c.echo);
    if (attack) {
      fireSlot(s, 0, 6, -rollDistance);
      assert.equal(c.hp, 66);
      assert.ok(c.slots[2].lock);
    } else {
      c.x = c.echoX;
      c.y = c.echoY;
      c.slow = 80;
      advanceDuel(s, 25);
      assert.equal(c.slots[2].lock, 0);
      assert.equal(c.slow, 0);
      assert.equal(c.hp, 50);
    }
    assert.equal(c.echo, 0);
    assert.ok(!echoReady(s, c));
  }
  const s = equip(start(1, [0, 2, 3]));
  s.cats[0].hp = 10;
  assert.ok(!echoReady(s, s.cats[0]));
});
test("late release of a sky spell and a Ninth Life roll converge with direct play", () => {
  const setup = () => {
    const s = arenaDuel(8);
    s.cats[0].hp = 50;
    return s;
  };
  const direct = setup(),
    net = new Rollback(setup(), [0, 1]);
  const cmd = (t) => [0, 0, 6, 0, t === 2 ? skyCode : t === 16 ? rollCode : 0];
  for (let t = 0; t < 110; t++) {
    step(direct, [cmd(t), idle]);
    net.put(t, 1, idle);
    if (![2, 16].includes(t)) net.put(t, 0, cmd(t));
    net.advance();
    if (t === 30) {
      net.enqueue(16, 0, cmd(16));
      net.enqueue(2, 0, cmd(2));
      net.flush();
    }
  }
  assert.ok(direct.cats[0].echoUsed);
  assert.deepEqual(net.s, direct);
});
import { leadTarget } from "./sim.js";
test("M1 lowers real opponent HP for all kits in local bot mode", () => {
  for (const id of kits.keys()) {
    const state = arenaDuel(id),
      [c, t] = state.cats;
    t.x = -1.5;
    t.cd = 60;
    const match = new Rollback(state, [0], true, 24);
    for (let n = 0; n < 11; n++) {
      match.put(n, 0, [
        0,
        0,
        t.x - c.x,
        t.y - c.y,
        n === 0 ? kits[id][0].code : 0,
        1,
      ]);
      match.advance();
    }
    assert.ok(t.hp < t.max, classes[id][0]);
    assert.equal(c.dealt, t.max - t.hp);
    assert.equal(
      t.numbers.reduce((sum, n) => sum + n.amount, 0),
      c.dealt,
    );
  }
});
test("blocked hits show absorption, partial damage and evades separately", () => {
  for (const shield of [20, 1, 0]) {
    const s = arenaDuel(2),
      [c, t] = s.cats;
    t.guard = shield;
    t.ward = 60;
    if (!shield) t.dodge = 5;
    fireSlot(s, 0);
    assert.equal(t.blockKind, shield ? "shield" : "evade");
    assert.equal(c.absorbed, shield - t.guard);
    assert.equal(c.dealt, t.max - t.hp);
    assert.equal(c.dealt > 0, shield === 1);
  }
});
test("moving cat lead compensates lateral travel without following after launch", () => {
  for (const [lead, dodge] of [
    [false, false],
    [true, false],
    [true, true],
  ]) {
    const s = arenaDuel(6),
      [c, t] = s.cats;
    const point = lead
      ? leadTarget(c, t, { x: t.x, y: -0.12 }, arenaSpell(6, 1))
      : t;
    fireSlot(s, 0, point.x - c.x, point.y - c.y);
    for (let n = 0; n < 19; n++)
      step(s, [idle, [0, dodge ? -0.68 : 0.68, 0, 0, 0]]);
    assert.equal(t.taken > 0, lead && !dodge);
  }
});
test("burn damage credited to caster survives rollback, arena damage excluded", () => {
  const s = arenaDuel(1),
    net = new Rollback(arenaDuel(1), [0, 1]);
  for (let n = 0; n < 58; n++) {
    const input = n === 1 ? [0, 0, 6, 0, 1] : idle;
    step(s, [input, idle]);
    net.put(n, 1, idle);
    if (n !== 1) net.put(n, 0, input);
    net.advance();
  }
  net.put(1, 0, [0, 0, 6, 0, 1]);
  assert.deepEqual(net.s, s);
  assert.ok(s.cats[1].hits > 1);
  assert.equal(s.cats[0].dealt, s.cats[1].taken);
});
import { beamTicks } from "./sim.js";
test("Light registers a crossing on the bright frames once, not on the afterimage", () => {
  for (const id of [2])
    for (const dt of [0, beamTicks - 1, beamTicks]) {
      const s = arenaDuel(id),
        [c, t] = s.cats;
      t.y = dt ? 1.56 : 0;
      fireSlot(s, 0);
      if (dt) {
        advanceDuel(s, dt - 1);
        t.y = 0.79;
      }
      advanceDuel(s, 13);
      assert.equal(t.hits, Number(dt < beamTicks));
      assert.equal(t.taken, c.dealt);
    }
});
test("beams respect cover, evade frames and do not hit again after breaking a shield", () => {
  for (const id of [2])
    for (const type of ["tree", "wall", "evade", "shield"]) {
      const s = arenaDuel(id),
        [c, t] = s.cats;
      if (type === "tree") c.y = t.y = 16;
      if (type === "wall")
        s.effects.push({
          type: "wall",
          angle: Math.PI / 2,
          x: 0,
          y: 0,
          team: 1,
          size: 4,
          life: 99,
          hp: 5,
          ids: [6],
        });
      if (type === "evade") t.dodge = 1;
      if (type === "shield") {
        t.ward = 30;
        t.guard = 20;
      }
      fireSlot(s, 0);
      advanceDuel(s, 12);
      assert.equal(t.hp, t.max, type);
      assert.equal(c.dealt, 0);
      if (type === "shield") assert.equal(t.guard, 20 - c.absorbed);
    }
});

import { meleeReach, pounceRange } from "./sim.js";
test("extended melee tips graze, pounces still need an in-range target", () => {
  for (const id of [5, 7]) {
    const swing = (d) => {
      const s = arenaDuel(id),
        [c, t] = s.cats;
      t.x = c.x + d;
      fireSlot(s, 0, d);
      return [t.max - t.hp, c.pounceCD || 0];
    };
    assert.equal(meleeReach, 4.7);
    const [tip] = swing(meleeReach);
    assert.ok(tip > 0 && tip < swing(3)[0]);
    assert.ok(swing(pounceRange[id])[1]);
    assert.deepEqual(swing(pounceRange[id] + 0.01), [0, 0]);
  }
});
test("Monsoon and fountain heal allies while rain slows only enemies", () => {
  const s = teamFight(0),
    [c, t, a] = s.cats;
  playTeam(s, -3);
  playTeam(s, 0, 34);
  assert.equal(c.hp, c.max - 36);
  assert.equal(a.hp, a.max - 36);
  playTeam(s, 10);
  playTeam(s, 0);
  assert.ok(!a.slow && t.slow && a.weather & 1);
  assert.equal(a.hp, a.max - 32);
  assert.equal(t.hp, t.max - 40);
});
test("Light beam and water wave cross an ally and an enemy exactly once", () => {
  for (const id of [2, 0]) {
    const s = teamFight(id),
      [c, t, a] = s.cats;
    playTeam(s, kits[id][0].code);
    playTeam(s, 0, 30);
    assert.equal(a.hp, a.max - 40 + (id === 2 ? 2 : 4));
    assert.equal(t.hits, 1);
    assert.equal(c.hp, c.max - 40);
  }
});
test("Dark vortex and late guided missile replay identically", () => {
  const s = arenaDuel(3),
    net = new Rollback(arenaDuel(3), [0, 1]);
  for (let i = 0; i < 48; i++) {
    const cmd =
      i === 0 ? [0, 0, 6, 0, 12, 1] : i === 34 ? [0, 0, 2, 0, 1, 1] : idle;
    step(s, [cmd, idle]);
    net.put(i, 1, idle);
    if (i !== 34) net.put(i, 0, cmd);
    net.advance();
    if (i === 40) net.put(34, 0, [0, 0, 2, 0, 1, 1]);
  }
  assert.deepEqual(net.s, s);
  assert.equal(s.cats[1].hits, 3);
  assert.ok(s.effects.some((e) => e.type === "void"));
});
test("Lightning targets the map and does not apply the old weather debuff", () => {
  const s = arenaDuel(4);
  s.cats[1].x = 23;
  step(s, [[0, 0, 1, 0, 10], idle]);
  assert.ok(s.effects.some((e) => e.electric));
  advanceDuel(s, 42);
  assert.ok(s.cats[1].taken && !s.cats[1].stormDrag);
});
test("Broto creates one healing flower through its own trees", () => {
  const s = arenaDuel(6);
  fireSlot(s, 2);
  advanceDuel(s, 34);
  fireSlot(s, 0);
  advanceDuel(s, 8);
  assert.equal(s.effects.filter((e) => e.type === "flower").length, 1);
});
test("Blood rush chains seven contacts or misses entirely", () => {
  for (const miss of [true, false]) {
    const s = arenaDuel(7),
      [c, t] = s.cats;
    c.hp -= 60;
    if (miss) t.y = 15;
    else t.x = -7;
    step(s, [[0, 0, 6, 0, 10], idle]);
    advanceDuel(s, 85);
    assert.equal(t.hits, miss ? 0 : 7);
    assert.equal(c.hp > c.max - 60, !miss);
    assert.ok(!c.form);
  }
});
test("Ice lances share Fire super armor throughout the cast", () => {
  for (const control of ["stun", "freeze", "lift", "push"]) {
    const s = arenaDuel(8);
    fireSlot(s, 1);
    assert.ok(s.cats[0].channelEnd);
    assert.equal(castState(s.cats[0]), "Superarmadura");
    s.cats[0][control] = 8;
    advanceDuel(s, 90);
    assert.equal(s.cats[1].hits, 5, control);
    assert.equal(s.cats[0].channelEnd, 0);
  }
});

test("Fire and Ice resist direct hits, rolling cancels both", () => {
  for (const id of [1, 8])
    for (const roll of [true, false]) {
      const s = arenaDuel(id),
        [c, t] = s.cats;
      fireSlot(s, 1);
      assert.ok(c.channelEnd);
      step(s, roll ? [[0, 1, 0, 1, rollCode], idle] : [idle, [0, 0, -6, 0, 1]]);
      advanceDuel(s, 90);
      assert.ok(!c.channelEnd && c.slots[1].lock);
      if (!roll) assert.ok(c.taken > 0);
      assert.equal(
        (t.numbers || []).filter((n) => n.amount > 1).length,
        !roll ? 5 : 0,
      );
    }
});

test("diagonal beam grazing the training dummy deals one hit at 14 HP and counts lethal damage", () => {
  for (const id of [2]) {
    const s = equip(practice(id)),
      [c, t] = s.cats;
    // Reconstructed screen delta at 36px/unit and the arena camera pitch.
    Object.assign(c, { x: t.x - 490 / 36, y: 290 / 36 / 0.79 });
    t.hp = 14;
    fireSlot(s, 0, 490 / 36, -327 / 36 / 0.79);
    advanceDuel(s, beamTicks);
    assert.equal(t.hits, 1);
    if (c.dealt >= 14) {
      assert.equal(t.hp, t.max);
      assert.equal(t.reaction, "HP reiniciado");
      assert.equal(t.numbers[0].amount, c.dealt);
      assert.equal(t.taken, c.dealt);
      continue;
    }
    assert.ok(t.hp > 0 && t.hp < 14);
    assert.equal(14 - t.hp, c.dealt);
    assert.equal(t.numbers[0].amount, c.dealt);
    assert.equal(c.missAt, undefined);
    advanceDuel(s, 50);
    t.hp = 1;
    fireSlot(s, 0, t.x - c.x, t.y - c.y);
    assert.equal(t.hits, 2);
    assert.equal(t.taken, c.dealt);
    assert.equal(t.hp, t.max);
    assert.equal(t.reaction, "HP reiniciado");
  }
});
test("a beam just outside the footprint reports a miss after its last live frame", () => {
  for (const id of [2]) {
    const s = arenaDuel(id),
      [c, t] = s.cats;
    t.y = 1.56;
    fireSlot(s, 0);
    advanceDuel(s, beamTicks - 1);
    assert.equal(c.missAt, undefined);
    advanceDuel(s, 1);
    assert.equal(c.missAt, s.t);
    assert.equal(t.hp, t.max);
  }
});

import { assistBasic, bot } from "./sim.js";
test("M1 helps near the moving target but respects manual aim, cover and rolls", () => {
  const s = arenaDuel(2),
    [c, t] = s.cats;
  t.x = 7;
  const near = { x: 7, y: 1.4 };
  assert.equal(assistBasic(s, c, near).id, t.seat);
  assert.equal(assistBasic(s, c, { x: 7, y: 2 }).id, undefined);
  assert.equal(assistBasic(s, c, { x: 5, y: 0 }).id, undefined);
  t.dodge = 3;
  assert.equal(assistBasic(s, c, near), near);
  t.dodge = 0;
  t.y = c.y = 16;
  assert.equal(assistBasic(s, c, { x: 7, y: 16 }).id, undefined);
});
test("Light bots can miss a lateral dodge and use the same damage rules as human inputs", () => {
  for (const id of [2]) {
    let attempts = 0,
      misses = 0;
    for (let n = 0; n < 24; n++) {
      const s = arenaDuel(id),
        [a, b] = s.cats;
      a.x = -5;
      b.x = 5;
      b.y = -1.5;
      s.seed += n * 12;
      a.slots[1].lock = a.slots[2].lock = 600;
      for (let j = 0; j < 150; j++) {
        const k = bot(s, 0);
        if (k[4] === 1) attempts++;
        step(s, [
          [0, 0, ...k.slice(2)],
          [0, (j + n) % 48 >= 24 ? 1 : -1, 0, 0, 0],
        ]);
      }
      misses -= b.hits;
      assert.equal(a.dealt, b.max - b.hp);
    }
    misses += attempts;
    assert.ok(misses > 0 && misses < attempts);
  }
});

function teamFight(id) {
  const s = equip(start(3, [id, 1, 8, 5]));
  s.cats.forEach((b, i) => {
    b.x = [-3, 3, 0, 12][i];
    b.y = 0;
    b.hp -= 40;
  });
  return s;
}
function playTeam(s, key, n = 1) {
  for (let i = 0; i < n; i++) step(s, [[0, 0, 6, 0, key], idle, idle, idle]);
}
test("Sanctuary damages enemies and protects allies within its footprint", () => {
  const s = teamFight(2),
    [c, t, a] = s.cats;
  playTeam(s, -1);
  playTeam(s, 0, 18);
  assert.ok(a.blessing && t.hits && !t.blessing);
  assert.ok(c.blessing);
  a.y = 14;
  playTeam(s, 0, 182);
  assert.ok(!a.blessing);
});
test("Meteor warnings lock on distant enemies and can be sidestepped", () => {
  for (const escape of [true, false]) {
    const s = arenaDuel(1),
      t = s.cats[1];
    t.x = 22;
    step(s, [[0, 0, 6, 0, 10], idle]);
    if (escape) t.y = 10;
    advanceDuel(s, 42);
    assert.equal(!!t.stun, !escape);
    assert.equal(!!t.taken, !escape);
  }
});

test("Fire wall absorbs one projectile or a single beam contact", () => {
  for (const id of [1, 2]) {
    const s = arenaDuel(1),
      [c, t] = s.cats;
    t.skin = id;
    if (id === 2) t.energy = 180;
    fireSlot(s, 2);
    const wall = s.effects.find((e) => e.type === "firewall");
    step(s, [idle, [0, 0, -6, 0, 1]]);
    advanceDuel(s, 18);
    assert.equal(c.taken, 0);
    assert.equal(wall.hp, 45 - arenaSpell(id, 1).damage);
  }
});
test("Matabi combo escalates hit stun, slam hits only the aimed opponent", () => {
  const s = arenaDuel(5),
    [c, t] = s.cats;
  t.x = 0;
  let prev = 0;
  for (let i = 1; i <= 3; i++) {
    fireSlot(s, 0);
    if (i === 3) advanceDuel(s, 12);
    assert.equal(t.hits, i);
    assert.ok(t.stun >= (i === 3 ? 10 : 4));
    assert.ok(t.lastDamage > prev);
    prev = t.lastDamage;
    advanceDuel(s, c.slots[0].lock - 1);
  }
  const m = teamFight(5);
  m.cats[1].x = 2;
  m.cats[3].x = 0;
  m.cats[3].y = 2;
  playTeam(m, 10);
  playTeam(m, 0, grabFrames);
  assert.equal(m.cats[1].hits, 1);
  assert.equal(m.cats[3].hits, 0);
});

import { matchMvp } from "./sim.js";
test("Metal hitstun leaves room to act between swings", () => {
  const s = arenaDuel(9),
    [, t] = s.cats;
  t.x = 0;
  const locks = [];
  let gaps = 0;
  for (let i = 0; i < 60; i++) {
    const h = t.hits;
    fireSlot(s, 0);
    if (t.hits > h) locks.push(t.stun);
    if (t.hits && !t.stun) gaps++;
  }
  assert.equal(locks.length, 3);
  assert.ok(locks.every((x) => x > 0) && gaps > 10);
});
test("Knight lifts on the third strike with hitstun and no horizontal push or slow", () => {
  const s = arenaDuel(9),
    [c, t] = s.cats;
  t.x = 0;
  for (let i = 0; i < 25; i++) fireSlot(s, 0);
  assert.ok(c.windup && c.chain === 3 && t.hits === 2);
  const x = t.x;
  advanceDuel(s, 14);
  assert.equal(t.hits, 3);
  assert.ok(t.uppercut && t.lift && t.stun && !t.slow && !t.push);
  advanceDuel(s, 30);
  assert.equal(t.x, x);
  assert.ok(!t.uppercut && !t.lift);
});
test("Whirlwind deals low direct damage, refreshes a single wound, only staggers on entry, drains in three seconds and recharges", () => {
  const s = arenaDuel(9),
    [c, t] = s.cats;
  for (let n = 0; n < 180; n++) {
    fireSlot(s, 1);
    if (!n) assert.ok(t.stun);
    if (n > 5) assert.ok(!t.stun);
  }
  assert.ok(c.exhausted && !c.energy && t.bleed === 1);
  const h = t.hits;
  fireSlot(s, 1);
  assert.equal(t.bleed, 1);
  assert.ok(t.hits <= h + 1);
  advanceDuel(s, 300);
  assert.equal(t.taken, Math.round(36 * 0.75 * 0.8) + 8 * 5);
  assert.equal(t.bleed, 0);
  assert.equal(c.energy, 180);
  assert.ok(!c.exhausted);
});
test("Held rays drain, recharge and support a simultaneous M2 with rollback", () => {
  for (const id of [2]) {
    const s = arenaDuel(id),
      net = new Rollback(arenaDuel(id), [0, 1]);
    const cmd = (t) => [0, 0, 6, 0, t === 20 ? 11 : 0, -1];
    for (let t = 0; t < 217; t++) {
      step(s, [cmd(t), idle]);
      net.put(t, 1, idle);
      if (t !== 20) net.put(t, 0, cmd(t));
      net.advance();
      if (t === 27) net.put(20, 0, cmd(20));
    }
    assert.deepEqual(s, net.s);
    const [c, b] = s.cats;
    assert.ok(c.slots[1].lock && c.exhausted && b.hits === 19);
    advanceDuel(s, 280);
    assert.equal(c.energy, 180);
    assert.ok(!c.exhausted);
  }
});
test("Dark follows lateral movement and rolls break homing", () => {
  for (const dodge of [false, true]) {
    const s = arenaDuel(3),
      [c, t] = s.cats;
    fireSlot(s, 0);
    assert.equal(c.slots[0].lock, 21);
    assert.equal(s.shots[0].target, 1);
    for (let i = 0; i < 22; i++)
      step(s, [idle, [0, 1, 0, 1, dodge && i === 3 ? rollCode : 0]]);
    assert.equal(t.hits, dodge ? 0 : 1);
    assert.equal(s.shots.length, 0);
  }
});
test("Demon fires every nine ticks and recasts lunar volleys", () => {
  const s = arenaDuel(3),
    c = s.cats[0];
  step(s, [[0, 0, 6, 0, 10], idle]);
  advanceDuel(s, 24);
  const frames = [];
  for (let i = 0; i < 30; i++) {
    fireSlot(s, 0);
    if (c.castTick === s.t) frames.push(i);
  }
  assert.deepEqual(frames, [0, 9, 18, 27]);
  assert.equal(c.energy, undefined);
  assert.ok(s.cats[1].hits >= 2);
  advanceDuel(s, 1);
  fireSlot(s, 1);
  assert.equal(c.slots[1].lock, 54);
  advanceDuel(s, 53);
  fireSlot(s, 1);
  assert.equal(c.slots[1].lock, 54);
});
for (const [id, times, delay, knock] of [
  [5, [0, 18, 39], 12, 3.6],

  [9, [0, 12, 24], 7, 0],
]) {
  const opener = () => {
    const s = arenaDuel(id);
    s.cats[1].x = 0;
    for (let frame = 0; frame <= times.at(-1); frame++) {
      fireSlot(s, 0);
      if (times.includes(frame)) assert.equal(s.cats[0].castTick, frame + 1);
    }
    assert.equal(s.cats[0].windup, delay);
    assert.equal(s.cats[1].hits, times.length - 1);
    return s;
  };
  test(
    classes[id][0] +
      " attack follows contact, then controls the opponent and leaves recovery",
    () => {
      const s = opener(),
        [c, t] = s.cats;
      assert.ok(c.x > -3);
      const x = t.x;
      advanceDuel(s, delay);
      assert.equal(t.hits, times.length);
      if (id === 9) assert.ok(t.lift && t.x === x);
      else assert.ok(t.stun && t.x > x);
      advanceDuel(s, t.push);
      assert.ok(Math.abs(t.x - x - knock) < 0.001);
      assert.ok(c.cd > 0);
    },
  );
  test(classes[id][0] + " finisher can be rolled or interrupted", () => {
    const s = opener(),
      t = s.cats[1];
    step(s, [idle, [0, 1, 0, 1, rollCode]]);
    assert.ok(t.rolling);
    advanceDuel(s, delay);
    assert.equal(t.hits, times.length - 1);
    const m = opener();
    m.cats[0].stun = 4;
    advanceDuel(m, delay + 1);
    assert.equal(m.cats[1].hits, times.length - 1);
    assert.equal(m.cats[0].windup, 0);
  });
  test(classes[id][0] + " late dodge rolls back a predicted finisher", () => {
    const s = opener(),
      net = new Rollback(opener(), [0, 1]);
    const first = s.t,
      dodge = [0, 1, 0, 1, rollCode];
    for (let k = 0; k < delay + 2; k++) {
      net.put(s.t, 0, idle);
      if (k) net.put(s.t, 1, idle);
      step(s, [idle, k ? idle : dodge]);
      net.advance();
    }
    assert.ok(net.s.cats[1].hits > s.cats[1].hits);
    net.put(first, 1, dodge);
    net.put(s.t, 0, idle);
    net.put(s.t, 1, idle);
    net.advance();
    step(s, [idle, idle]);
    assert.deepEqual(net.s, s);
  });
}

import { leapTicks, leapPoint } from "./sim.js";
test("Heroic Leap crosses a wall in continuous steps and lands at the preview", () => {
  const s = arenaDuel(9),
    [c, t] = s.cats;
  c.x = -5;
  t.x = 6;
  const w = {
    type: "wall",
    angle: Math.PI / 2,
    x: 0,
    y: 0,
    size: 3,
    life: 100,
    total: 100,
    hp: 40,
    ids: [6],
    team: 1,
    builder: 1,
  };
  s.effects.push(w);
  const dest = leapPoint(c, 10, 0, s);
  fireSlot(s, 2, 10);
  for (let n = 1; n <= leapTicks; n++) {
    advanceDuel(s, 1);
    assert.ok(Math.abs(c.x - (-5 + (10 * n) / leapTicks)) < 0.00001);
    if (n < leapTicks) assert.equal(t.hits, 0);
  }
  assert.equal(c.x, dest.x);
  assert.ok(t.slow && t.hits === 1 && !c.dodge);
});
test("Heroic Leap previews a safe landing inside range at walls and trunks", () => {
  const s = arenaDuel(9),
    [c, t] = s.cats;
  c.x = 0;
  c.y = 8;
  t.x = -9;
  const tree = leapPoint(c, 12, 0, s);
  assert.ok(Math.hypot(tree.x, tree.y - 8) <= 15);
  assert.ok(Math.hypot(tree.x - 12, tree.y - 8) >= 1.45 - 1e-6);
  const w = {
    type: "wall",
    angle: Math.PI / 2,
    x: 4,
    y: 8,
    size: 3,
    life: 100,
    total: 100,
    hp: 40,
    ids: [6],
    team: 1,
    builder: 1,
  };
  s.effects.push(w);
  const dest = leapPoint(c, 4, 0, s);
  assert.ok(!wallOverlap(w, dest));
  fireSlot(s, 2, 4);
  advanceDuel(s, leapTicks);
  assert.ok(Math.hypot(c.x - dest.x, c.y - dest.y) < 0.0001);
});
test("blocked movement does not spend E or grant a stationary shield", () => {
  for (const id of [4]) {
    const s = arenaDuel(id),
      c = s.cats[0];
    c.snare = 20;
    fireSlot(s, 2);
    assert.equal(c.slots[2].lock, 0);
    assert.ok(!c.wind && !c.guard && !c.dodge && !c.glide);
  }
});
test("full screen marks respect visibility and cover", () => {
  for (const id of [1, 8, 4, 3]) {
    const s = arenaDuel(id),
      [c, t] = s.cats;
    c.x = -9;
    t.x = 9;
    const i = id === 3 || id === 4 ? 0 : 1,
      p = arenaSpell(id, kits[id][i].code);
    assert.equal(
      selectTarget(s, c, { x: 0, y: 0 }, p.range, () => false).id,
      undefined,
    );
    assert.equal(selectTarget(s, c, { x: 0, y: 0 }, p.range, () => true).id, 1);
    fireSlot(s, i, 18);
    assert.ok(c.slots[i].lock);
    c.y = t.y = 16;
    assert.equal(selectTarget(s, c, { x: 0, y: 0 }, p.range).id, undefined);
  }
});
test("Tornado suspends and spins on contact", () => {
  const s = arenaDuel(4),
    t = s.cats[1];
  fireSlot(s, 1);
  for (let i = 0; i < 28 && !t.lift; i++) advanceDuel(s, 1);
  assert.ok(t.twister);
  assert.equal(t.lift, 60);
  advanceDuel(s, 60);
  assert.ok(!t.lift);
});
test("Aurora accelerates allied secondary spells only while active", () => {
  const s = teamFight(2);
  playTeam(s, 10);
  for (const c of s.cats.slice(1)) for (const slot of c.slots) slot.lock = 200;
  playTeam(s, 0, 60);
  assert.deepEqual(
    s.cats[2].slots.map((a) => a.lock),
    [140, 110, 110],
  );
  assert.equal(s.cats[1].slots[2].lock, 140);
  playTeam(s, 0, 181);
  assert.ok(!s.cats[2].blessed);
});
test("Three consecutive contacts open a wound that ticks four times after escape", () => {
  const s = arenaDuel(9),
    [c, t] = s.cats;
  for (let i = 0; i < 30; i++) fireSlot(s, 1);
  assert.equal(t.bleeds[0].marks, 2);
  assert.ok(!t.bleed);
  fireSlot(s, 1);
  assert.equal(t.bleed, 1);
  const hp = t.hp,
    score = c.dealt;
  t.x = 13;
  for (let i = 1; i <= 4; i++) {
    advanceDuel(s, 30);
    assert.equal(t.hp, hp - 5 * i);
  }
  assert.equal(c.dealt, score + 20);
  assert.equal(t.bleed, 0);
  assert.ok(!t.stun);
});
test("Leaving before the third spin resets the marks", () => {
  const s = arenaDuel(9),
    t = s.cats[1];
  for (let i = 0; i < 30; i++) fireSlot(s, 1);
  t.x = 15;
  for (let i = 0; i < 15; i++) fireSlot(s, 1);
  t.x = 2;
  fireSlot(s, 1);
  assert.equal(t.bleeds[0].marks, 1);
  assert.ok(!t.bleed);
});
test("absorbed cuts do not cause bleeding", () => {
  const s = arenaDuel(9),
    t = s.cats[1];
  t.guard = t.guardCap = 50;
  t.ward = 120;
  step(s, [[0, 0, 6, 0, 2], idle]);
  advanceDuel(s, 16);
  assert.ok(t.guard < 50 && !t.bleed);
});
test("late roll replays spinning cuts without duplicating bleed", () => {
  const s = arenaDuel(9),
    net = new Rollback(arenaDuel(9), [0, 1]);
  for (let n = 0; n < 160; n++) {
    const a = n < 46 ? [0, 0, 6, 0, 2] : idle,
      b = n === 29 ? [1, 0, 1, 0, rollCode] : idle;
    step(s, [a, b]);
    net.put(n, 0, a);
    if (n !== 29) net.put(n, 1, b);
    if (n === 85) net.put(29, 1, [1, 0, 1, 0, rollCode]);
    net.advance();
    if (n === 80) {
      assert.equal(net.s.cats[1].bleed, 1);
      assert.ok(!s.cats[1].bleed);
    }
  }
  assert.deepEqual(net.s, s);
});
test("Granite hook cannot lock through cover or waste cooldown", () => {
  const s = arenaDuel(5),
    t = s.cats[1];
  t.x = 1;
  const w = {
    type: "wall",
    angle: Math.PI / 2,
    x: 0,
    y: 0,
    size: 3,
    life: 100,
    total: 100,
    hp: 40,
    ids: [6],
    team: 1,
    builder: 1,
  };
  s.effects.push(w);
  fireSlot(s, 1);
  advanceDuel(s, 54);
  assert.equal(t.hits, 0);
  assert.equal(w.hp, 40);
  assert.equal(s.cats[0].slots[1].lock, 0);
});

test("Fire lances resist stun", () => {
  const s = arenaDuel(1),
    [c, t] = s.cats;
  fireSlot(s, 1);
  c.stun = 100;
  advanceDuel(s, 74);
  assert.ok(!c.stun && !c.channelEnd);
  assert.equal(t.numbers.filter((n) => n.amount > 1).length, 5);
});
test("losing caster or target cancels protected fire lances before release", () => {
  for (const seat of [0, 1]) {
    const s = arenaDuel(1);
    fireSlot(s, 1);
    s.cats[seat].hp = 0;
    advanceDuel(s, 80);
    assert.equal(s.cats[1].hits, 0);
  }
});

test("Blood can weave E during recovery without moving or cancelling the next claw", () => {
  const s = arenaDuel(7),
    [c, t] = s.cats;
  t.x = -1.5;
  c.hp -= 80;
  fireSlot(s, 0);
  const cd = c.cd,
    x = c.x;
  fireSlot(s, 2);
  assert.equal(c.cd, cd - 1);
  assert.equal(c.x, x);
  assert.equal(c.fury, 360);
  assert.equal(c.slots[2].lock, 840);
  advanceDuel(s, c.slots[0].lock - 1);
  const before = c.hp;
  fireSlot(s, 0);
  assert.equal(c.slots[0].lock, 18);
  assert.equal(c.hp - before, Math.round(0.35 * t.lastDamage));
  advanceDuel(s, 360);
  assert.equal(c.fury, 0);
});
test("Blood assisted R catches lateral movement but respects dodge and cover", () => {
  for (const kind of ["run", "roll", "wall"]) {
    const s = arenaDuel(7),
      [c, t] = s.cats;
    c.x = -5;
    t.x = 5;
    t.y = 2;
    if (kind === "wall")
      s.effects.push({
        type: "wall",
        x: 0,
        y: 1,
        angle: Math.PI / 2,
        size: 4,
        hp: 50,
        team: 1,
        life: 110,
        total: 110,
        ids: [6],
        builder: 1,
      });
    for (let n = 0; n < 86; n++)
      step(s, [
        [0, 0, 10, 0, n ? 0 : 10],
        [0, 1, 0, 1, kind === "roll" && n === 6 ? rollCode : 0],
      ]);
    assert.equal(t.hits, kind === "run" ? 7 : 0, kind);
  }
});
test("Forest guardians telegraph, alternate and fight beyond the grove", () => {
  const s = arenaDuel(6),
    [c, t] = s.cats;
  fireSlot(s, 2);
  t.y = 6;
  advanceDuel(s, 22);
  const grove = s.effects.find((e) => e.type === "copse");
  assert.equal(grove.focus, 1);
  assert.equal(grove.side, -1);
  assert.ok(Number.isFinite(grove.aim));
  assert.equal(t.hp, t.max);
  advanceDuel(s, 12);
  assert.equal(s.shots[0].type, "thorn");
  assert.equal(s.shots[0].basic, undefined);
  advanceDuel(s, 24);
  assert.equal(grove.side, 1);
  assert.ok(t.hp < t.max);
  assert.equal(t.slow || 0, 0);
  advanceDuel(s, 210);
  assert.ok(!s.effects.some((e) => e.type === "copse"));
  assert.equal(t.hits, 6);
});
test("Guardians respect the marked enemy and cannot home after locking", () => {
  const s = equip(start(1, [6, 1, 2]));
  const [c, t, r] = s.cats;
  Object.assign(c, { x: -3, y: 0 });
  Object.assign(t, { x: 3, y: 0 });
  Object.assign(r, { x: 1, y: 3 });
  const run = (key = 0) => step(s, [[0, 0, 6, 0, key, 1], idle, idle]);
  run(1);
  for (let n = 0; n < 49; n++) run();
  assert.equal(c.budMark, 1);
  t.x = 8;
  run(13);
  for (let n = 0; n < 22; n++) run();
  const g = s.effects.find((e) => e.type === "copse");
  assert.equal(g.focus, 1);
  t.y = 6;
  for (let n = 0; n < 12; n++) run();
  assert.ok(Math.abs(s.shots[0].dy) < 0.001);
});
test("Dodge a passing shot, then redeem exactly one counter on a new basic", () => {
  const s = arenaDuel(1),
    [c, t] = s.cats;
  fireSlot(s, 0);
  advanceDuel(s, 2);
  step(s, [idle, [0, 0, 0, 1, rollCode]]);
  advanceDuel(s, 20);
  assert.ok(t.counterUntil > s.t);
  assert.equal(t.hp, t.max);
  t.slots[2].lock = 180;
  step(s, [idle, [0, 0, c.x - t.x, c.y - t.y, 1]]);
  advanceDuel(s, 26);
  assert.equal(t.counterUntil, 0);
  assert.equal(t.slots[2].lock, 93);
  assert.ok(c.max - c.hp >= 15);
});
test("Empty rolls and shots well after the timing window grant no counter", () => {
  const s = arenaDuel(1);
  s.cats[0].x = -12;
  step(s, [
    [0, 0, 15, 0, 1],
    [0, 0, 0, 1, rollCode],
  ]);
  advanceDuel(s, 35);
  assert.ok(!s.cats[1].counterUntil);
});
test("Late dodge through guardian thorn replays a single riposte window", () => {
  const s = arenaDuel(6),
    net = new Rollback(arenaDuel(6), [0, 1]);
  const roll = [0, 0, 0, 1, rollCode];
  for (let i = 0; i < 55; i++) {
    const cmd = i === 0 ? [0, 0, 6, 0, 13, 1] : idle;
    step(s, [cmd, i === 33 ? roll : idle]);
    net.put(i, 0, cmd);
    if (i !== 33) net.put(i, 1, idle);
    net.advance();
    if (i === 43) net.put(33, 1, roll);
  }
  assert.ok(s.cats[1].counterUntil > s.t);
  assert.deepEqual(net.s, s);
});

import { beamContact, chainSize, finishers } from "./sim.js";
test("Blood maintains claw pressure without a finisher", () => {
  for (const gap of [21, 18]) {
    const s = equip(practice(7)),
      [c, t] = s.cats;
    t.x = -3;
    if (gap === 18) c.fury = 300;
    for (let i = 0; i < gap * 8; i++) {
      fireSlot(s, 0);
      assert.equal(t.hits, 1 + Math.floor(i / gap));
      assert.ok(!c.finishAt && !c.windup);
    }
  }
});
test("held M1 strings expose their real startup, recovery and impact in training", () => {
  for (const id of kits.keys()) {
    if ([7, 10, 12].includes(id)) continue;
    const s = equip(practice(id)),
      [c, t] = s.cats;
    c.hp -= 50;
    t.x = -3;
    if (id === 3) c.slots[1].lock = 300;
    for (let i = 0; i < 140 && !c.finishAt; i++) fireSlot(s, 0);
    assert.ok(c.finishAt, finishers[id][0]);
    assert.equal(c.chain, chainSize(id));
    const startup = { 5: 12, 7: 8, 9: 7, 15: 8 }[id] || 0;
    assert.equal(s.startup, startup);
    assert.equal(
      s.recovery,
      [
        27, 27, 0, 8, 27, 26, 27, 23, 27, 31, 20, 8, 0, 0, 27, 30, 27, 27, 27,
        27,
      ][id],
    );
    if (startup) {
      const n = t.hits;
      advanceDuel(s, startup - 1);
      assert.equal(t.hits, n);
      advanceDuel(s, 1);
      assert.equal(t.hits, n + 1);
      if (id === 9) assert.ok(t.uppercut && t.lift && t.stun);
      else assert.equal(t.lastStun, { 5: 18, 7: 11, 15: 12 }[id]);
    } else if (id === 11) {
      advanceDuel(s, 4);
      assert.equal(t.lastStun, 0);
    } else if (id === 13) {
      assert.equal(c.hp, c.max - 50);
      assert.ok(t.hits);
    } else if (id === 2 || id === 3) {
      if (id === 3) advanceDuel(s, 4);
      assert.equal(c.lastPulseBonus, c.finishAt);
      assert.equal(t.lastStun, 0);
      if (id === 3) assert.equal(c.slots[1].lock, 300 - s.t - 21 - 18);
      else assert.ok(c.hp >= c.max - 48);
    } else {
      const n = t.hits;
      advanceDuel(s, 3);
      assert.ok(t.hits > n, id);
      if (id === 8) assert.ok(t.freeze);
      if (id === 6) assert.ok(t.snare);
      if (id === 4) assert.ok(c.proc);
    }
  }
});
test("confirmed second fireball links into wall and back into ignition, miss pays full recovery", () => {
  for (const confirmed of [true, false]) {
    const s = arenaDuel(1),
      [c] = s.cats;
    for (let i = 0; i < 43; i++) fireSlot(s, 0, confirmed ? 6 : -6);
    advanceDuel(s, 19);
    assert.equal(!!c.linkUntil, confirmed);
    fireSlot(s, 2);
    assert.equal(c.cd, confirmed ? 22 : 30);
    assert.equal(c.linkUntil, 0);
    advanceDuel(s, 33);
    fireSlot(s, 0);
    assert.equal(c.finishAt, s.t);
  }
});
test("contact frames and resistance last equally long in either seat", () => {
  for (const i of [0, 1]) {
    const s = equip(start(0, [5, 5])),
      c = s.cats[i],
      t = s.cats[1 - i];
    Object.assign(c, { x: -1, y: 0 });
    Object.assign(t, { x: 1, y: 0 });
    const inputs = [idle, idle];
    inputs[i] = [0, 0, 2, 0, kits[5][0].code];
    step(s, inputs);
    assert.equal(t.stun, 9);
    assert.equal(t.poise, 43);
    advanceDuel(s, 9);
    assert.equal(t.stun, 0);
    assert.equal(t.poise, 34);
  }
});
test("the beam side edge includes a tangent body but cannot clip through a trunk", () => {
  const s = arenaDuel(2),
    [c, t] = s.cats;
  fireSlot(s, 0);
  const ray = s.effects.find((e) => e.line);
  t.y = ray.width - 1e-7;
  assert.ok(beamContact(s, ray, t));
  t.y += 2e-7;
  assert.ok(!beamContact(s, ray, t));
  Object.assign(ray, { x: 8, y: 6.7, angle: Math.PI / 2, size: 9 });
  Object.assign(t, { x: 14, y: 8.1 });
  assert.ok(!beamContact(s, ray, t));
});
test("earth armor shields nearby allies and leaves distant allies untouched", () => {
  for (const d of [16, 17]) {
    const s = teamFight(5),
      [c, t, a] = s.cats;
    a.y = d;
    a.x = c.x;
    playTeam(s, kits[5][2].code);
    assert.equal(c.guard, 44);
    assert.equal(a.guard, d === 16 ? 18 : 0);
    assert.equal(t.guard, 0);
  }
});
test("late penultimate input and woven E converge through the third ice projectile", () => {
  const direct = arenaDuel(8),
    net = new Rollback(arenaDuel(8), [0, 1]);
  for (let i = 0; i < 115; i++) {
    const cmd = [
      0,
      0,
      6,
      0,
      i === 62
        ? kits[8][2].code
        : [0, 42, 90].includes(i)
          ? kits[8][0].code
          : 0,
    ];
    step(direct, [cmd, idle]);
    net.put(i, 1, idle);
    if (i !== 42) net.put(i, 0, cmd);
    net.advance();
    if (i === 66) {
      net.enqueue(42, 0, [0, 0, 6, 0, kits[8][0].code]);
      net.flush();
    }
  }
  assert.ok(direct.cats[0].finishAt);
  assert.deepEqual(net.s, direct);
});

test("retired Chrono is absent from every bot draw and rejected in rooms, Sand keeps its ID", () => {
  assert.equal(playable.length, 19);
  assert.equal(classes[14][0], "Sand");
  assert.ok(validRoster([14, 0, 14, 1, 4, 2]));
  for (const ids of [[0, 13], [13], [14, "13"], [14, , 1], [20], []])
    assert.equal(validRoster(ids), false);
  const draws = playable.map(
    (_, i) => botRoster(0, 14, () => (i + 0.5) / playable.length)[1],
  );
  assert.deepEqual(draws, [...Array(13).keys(), 14, 15, 16, 17, 18, 19]);
});
test("every local bot seat draws independently, including mirrors and allies", () => {
  for (const mode of [0, 1, 2, 3, 4]) {
    let draws = 0;
    const ids = botRoster(mode, 0, () => (draws++ % 2 ? 0.9999 : 0));
    assert.equal(draws, count(mode) - 1);
    assert.deepEqual(
      ids,
      [0, 0, classes.length - 1, 0, classes.length - 1, 0].slice(
        0,
        count(mode),
      ),
    );
  }
});
test("3v3 formations deploy tanks in front when present", () => {
  assert.equal(count(4), 6);
  for (const id of builds.keys())
    for (let n = 0; n < 6; n++) {
      const ids = Array.from({ length: 6 }, (_, i) => {
        const pool = builds.flatMap((b, j) =>
          b.role === teamRoles[(Math.floor(i / 2) + n) % 3] ? [j] : [],
        );
        return pool[(id + i) % pool.length];
      });
      const s = equip(start(4, ids));
      for (const team of [0, 1]) {
        const trio = s.cats
          .filter((c) => c.team === team)
          .sort((a, b) => Math.abs(a.x) - Math.abs(b.x));
        assert.deepEqual(
          trio.map((c) => builds[c.skin].role),
          teamRoles,
        );
        for (const c of trio) {
          assert.equal(c.x > 0, !!team);
          assert.ok(
            coverFor(s).every(
              (t) => Math.hypot(t.x - c.x, t.y - c.y) > t.size + 0.5,
            ),
          );
        }
      }
    }
});
test("free compositions can win with just the final seat alive", () => {
  const s = equip(start(4, [7, 7, 7, 7, 7, 7]));
  const input = Array(6).fill(idle);
  for (const c of s.cats.slice(0, 4)) c.hp = 0;
  step(s, input);
  assert.ok(!s.end);
  s.cats[4].hp = 0;
  step(s, input);
  assert.equal(s.end, 2);
});
test("3v3 credits only effective allied healing and records shield absorption on its wearer", () => {
  const s = equip(start(4, [2, 3, 7, 7, 9, 9])),
    [light, dark, ally] = s.cats;
  Object.assign(light, { x: -5, y: 0 });
  Object.assign(ally, { x: -2, y: 0, hp: ally.hp - 1 });
  Object.assign(dark, { x: 2, y: 0 });
  light.hp -= 20;
  const cmd = Array(6).fill(idle);
  cmd[0] = [0, 0, 6, 0, 1];
  step(s, cmd);
  assert.equal(light.allyHealing, 1);
  assert.equal(ally.selfHealing, 0);
  assert.equal(light.selfHealing, light.hp - (light.max - 20));
  assert.equal(ally.hp, ally.max);
  cmd[0] = [0, 0, 6, 0, 11];
  step(s, cmd);
  assert.equal(ally.guard, 7);
  cmd[0] = idle;
  cmd[1] = [0, 0, -6, 0, 1, 2];
  for (let i = 0; i < 15; i++) step(s, cmd);
  assert.ok(ally.blocked > 0);
  assert.equal(dark.blocked, 0);
});
test("Blood claws convert an ally's opening into extra damage", () => {
  const strike = (mark) => {
    const s = equip(start(4, [7, 5, 1, 8, 2, 3])),
      [blood, target] = s.cats;
    Object.assign(blood, { x: 0, y: 0 });
    Object.assign(target, { x: 2, y: 0 });
    if (mark)
      Object.assign(target, { assistAt: 0, assistTeam: 0, assistSeat: 2 });
    step(s, [[0, 0, 2, 0, 1], idle, idle, idle, idle, idle]);
    return target.taken;
  };
  assert.equal(strike(true), strike(false) + 3);
});
test("Constellation locks one opponent for five airborne cuts, resists CC and releases", () => {
  const s = arenaDuel(9),
    [c, t] = s.cats;
  step(s, [[0, 0, 6, 0, 10], idle]);
  assert.ok(!c.ultimate);
  t.x = 1;
  step(s, [[0, 0, 4, 0, 10], idle]);
  const hits = [];
  for (let i = 1; i <= 70; i++) {
    if (i === 8) c.stun = 60;
    const h = t.hits;
    advanceDuel(s, 1);
    if (h !== t.hits) {
      assert.ok(grabHeight(c) > 0 && grabHeight(t) > 0 && !c.stun);
      hits.push(i);
    }
  }
  assert.deepEqual(hits, [16, 25, 34, 43, 55]);
  assert.ok(c.grabbing == null && t.captive == null && !t.aerial && !c.aerial);
});
test("Metal falling in combat releases its captive early", () => {
  const s = arenaDuel(9),
    [c, t] = s.cats;
  t.x = 1;
  step(s, [[0, 0, 4, 0, 10], idle]);
  advanceDuel(s, 17);
  c.hp = 0;
  advanceDuel(s, 1);
  assert.ok(t.captive == null && !t.aerial);
  assert.equal(t.hits, 1);
});
test("contact poses distinguish the three melee attacks and periodic damage preserves a direct hit", () => {
  for (const [id, kind] of [
    [5, "stone"],
    [7, "claw"],
    [9, "slash"],
    [1, "magic"],
    [2, "beam"],
  ]) {
    const s = equip(practice(id)),
      [c, t] = s.cats;
    c.x = t.x - 2;
    fireSlot(s, 0);
    advanceDuel(s, 14);
    assert.equal(t.impactKind, kind, String(id));
    assert.equal(t.impactSource, 0);
    assert.equal(t.numbers[0].periodic, false);
    if (id === 1) {
      const at = t.impactAt;
      advanceDuel(s, 24);
      assert.ok(t.numbers.some((n) => n.periodic));
      assert.equal(at, t.impactAt);
    }
  }
});

test("Granite tracks a sidestep, throws over the shoulder with armor and misses a retreat", () => {
  for (const miss of [true, false]) {
    const s = arenaDuel(5),
      [c, t] = s.cats;
    fireSlot(s, 1);
    c.stun = 15;
    c.freeze = 10;
    assert.equal(castState(c), "Superarmadura");
    t.y = 2;
    if (miss) t.x += 3;
    advanceDuel(s, 18);
    assert.equal(c.grabbing != null, !miss);
    advanceDuel(s, 20);
    if (!miss) {
      assert.ok(grabHeight(t) > 2.6);
      assert.equal(grabHeight(c), 0);
      assert.equal(t.hits, 0);
      assert.equal(castState(c), "Superarmadura");
    }
    advanceDuel(s, 9);
    assert.equal(t.hits, miss ? 0 : 1);
    assert.ok(c.grabbing == null && t.captive == null);
    if (!miss) assert.ok(t.stun && t.x < c.x && t.taken < 35);
  }
});
test("Matabi checks rear contact throughout the swing without double hitting", () => {
  for (let frame = 0; frame <= 16; frame++) {
    const s = arenaDuel(5),
      [c, t] = s.cats;
    c.pounceCD = 80;
    t.x = -12;
    if (frame === 0) t.x = -6;
    fireSlot(s, 0);
    if (frame) advanceDuel(s, frame - 1);
    t.x = -6;
    advanceDuel(s, 17 - frame);
    assert.equal(t.hits, frame === 16 ? 0 : 1);
  }
});
test("Wind steers after a moving target and a roll breaks lock", () => {
  const s = arenaDuel(4),
    t = s.cats[1];
  fireSlot(s, 0);
  t.y = 3;
  advanceDuel(s, 1);
  assert.ok(s.shots[0].dy > 0);
  step(s, [idle, [0, 1, 0, 1, rollCode]]);
  assert.equal(s.shots.length, 0);
});
test("Cherry storm accelerates M1 and extends the guardians' lane", () => {
  const s = arenaDuel(6),
    [c, t] = s.cats;
  c.form = 300;
  fireSlot(s, 2);
  t.x = 13;
  advanceDuel(s, 22);
  const grove = s.effects.find((e) => e.type === "copse");
  assert.equal(grove.budRange, 13);
  assert.ok(Number.isFinite(grove.aim));
  advanceDuel(s, 12);
  assert.ok(s.shots.some((p) => p.type === "thorn" && p.remaining > 12));
  advanceDuel(s, 18);
  assert.equal(grove.side, 1);
  fireSlot(s, 0);
  advanceDuel(s, 34);
  assert.equal(c.slots[0].lock, 0);
});
test("Blood loses 30 percent of claw base damage", () =>
  assert.equal(arenaSpell(7, 1).damage, 5.6));

test("each shrine needs 120 ticks, affects the whole team and changes hands", () => {
  const s = equip(start(3, [1, 2, 4, 5])),
    [c, enemy, ally] = s.cats;
  const tick = (n) => {
    while (n--) step(s, [idle, idle, idle, idle]);
  };
  for (const a of s.shrines) {
    c.x = a.x;
    c.y = a.y;
    tick(119);
    assert.equal(a.owner, -1);
    tick(1);
    assert.equal(a.owner, c.team);
    assert.ok(ally.boons & a.bit);
  }
  assert.equal(ally.boons, 15);
  assert.equal(enemy.boons, 0);
  ally.hp -= 10;
  for (const slot of ally.slots) slot.lock = 200;
  tick(60);
  assert.equal(ally.hp, ally.max - 8);
  assert.deepEqual(
    ally.slots.slice(0, 3).map((slot) => slot.lock),
    [140, 128, 128],
  );
  enemy.x = c.x;
  enemy.y = c.y;
  tick(60);
  assert.equal(ally.hp, ally.max - 8);
  c.y = 0;
  tick(120);
  assert.equal(ally.boons, 7);
  assert.equal(enemy.boons, 8);
});
test("damage and defense shrine change actual HP loss in opposite directions", () => {
  function taken(owner, index) {
    const s = arenaDuel(1);
    s.shrines[index].owner = owner;
    advanceDuel(s, 1);
    fireSlot(s, 0);
    advanceDuel(s, 12);
    return s.cats[1].taken;
  }
  const base = taken(-1, 0);
  assert.ok(taken(0, 0) > base);
  assert.ok(taken(1, 1) < base);
});

import { canAutoClaw } from "./sim.js";
test("Blood waits for a reachable auto attack while preserving aimed manual swings", () => {
  const s = arenaDuel(7),
    [c, t] = s.cats;
  assert.equal(canAutoClaw(s, c, 6, 0), true);
  c.pounceCD = 50;
  assert.equal(canAutoClaw(s, c, 6, 0), false);
  t.x = -1;
  assert.equal(canAutoClaw(s, c, 6, 0), true);
  assert.equal(canAutoClaw(s, c, -6, 0), false);
  t.dodge = 2;
  assert.equal(canAutoClaw(s, c, 6, 0), false);
  t.dodge = 0;
  c.x = -2;
  t.x = 2;
  c.y = t.y = 16;
  assert.equal(canAutoClaw(s, c, 6, 0), false);
});
test("Blood bot does not claw at a distant target while waiting for a pounce", () => {
  const s = arenaDuel(7),
    [c] = s.cats;
  c.pounceCD = 99;
  c.slots[1].lock = c.slots[2].lock = 300;
  for (let i = 0; i < 240; i++) {
    s.t = i;
    assert.notEqual(bot(s, 0)[4], kits[7][0].code);
  }
});

test("every role offers all three menu difficulty levels", () => {
  for (const role of ["DPS", "Tank", "Support"]) {
    const values = builds
      .filter((b) => b.role === role)
      .map((b) => b.difficulty);
    assert.deepEqual(new Set(values), new Set([1, 2, 3]));
  }
});

test("duel support healing scales across small pulses, practice remains full", () => {
  for (const [id, index, full] of [
    [0, 2, 32],
    [2, 1, 12],
    [6, 3, 56],
  ]) {
    for (const training of [true, false]) {
      const s = training ? equip(practice(id)) : arenaDuel(id),
        c = s.cats[0];
      c.hp -= 90;
      step(s, [[0, 0, 2, 0, index === 3 ? 10 : kits[id][index].code], idle]);
      advanceDuel(s, 430);
      assert.equal(
        90 + c.hp - c.max,
        training ? full : Math.round(0.88 * full),
      );
    }
  }
});
test("successive claws respect hitstun immunity and do not erase movement", () => {
  const s = arenaDuel(7),
    [c, t] = s.cats;
  t.x = -1;
  fireSlot(s, 0);
  assert.ok(t.stun && !t.push);
  advanceDuel(s, c.slots[0].lock - 1);
  assert.ok(t.poise && !t.stun);
  fireSlot(s, 0);
  assert.equal(t.hits, 2);
  assert.ok(!t.stun && !t.push);
});
test("Blood loses the frenzy latch on escape, with no further damage or drain", () => {
  const s = arenaDuel(7),
    [c, t] = s.cats;
  c.hp -= 100;
  step(s, [[0, 0, 6, 0, 10], idle]);
  advanceDuel(s, 12);
  assert.ok(c.frenzy && t.hits === 1);
  const hp = c.hp;
  t.x = 18;
  advanceDuel(s, 65);
  assert.equal(c.hp, hp);
  assert.equal(t.hits, 1);
  assert.ok(!c.frenzy && !c.form);
});

test("Ice can walk immediately behind snowball without passing it", () => {
  const s = arenaDuel(8),
    [c, t] = s.cats;
  c.x = -9;
  t.x = 17;
  fireSlot(s, 2);
  for (let i = 0; i < 100; i++) {
    step(s, [[1, 0, 10, 0, 0], idle]);
    const distance = s.shots[0].x - c.x;
    assert.ok(distance > 0 && distance < 1.5);
  }
});

test("A late retreat cancels the predicted hook and restores both seats", () => {
  const s = arenaDuel(5),
    net = new Rollback(arenaDuel(5), [0, 1]);
  const cmd = [0, 0, 6, 0, 4, 1],
    walk = [1, 0, 1, 0, 0];
  for (let frame = 0; frame < 26; frame++) {
    const a = frame === 0 ? cmd : idle,
      b = frame < 15 ? walk : idle;
    step(s, [a, b]);
    net.put(frame, 0, a);
    if (frame >= 15) net.put(frame, 1, b);
    net.advance();
  }
  assert.equal(net.s.cats[0].grabbing, 1);
  for (let frame = 0; frame < 15; frame++) net.put(frame, 1, walk);
  net.put(26, 0, idle);
  net.put(26, 1, idle);
  net.advance();
  step(s, [idle, idle]);
  assert.ok(s.cats[1].captive == null);
  assert.deepEqual(net.s, s);
});

test("Wind lightning leaves a longer escape window than Fire meteors", () => {
  for (const [id, damage, stun] of [
    [4, 11, 15],
    [1, 13, 21],
  ]) {
    const s = arenaDuel(id);
    step(s, [[0, 0, 6, 0, 10], idle]);
    const drop = s.effects.find((e) => e.type === "comet");
    assert.equal(drop.damage, damage);
    advanceDuel(s, 42);
    assert.equal(s.cats[1].stun, stun);
    advanceDuel(s, stun);
    assert.equal(s.cats[1].stun, 0);
  }
});

test("Three reset snowballs grow independently and each hits once", () => {
  const s = arenaDuel(8),
    [c, t] = s.cats;
  c.x = -30;
  t.x = 30;
  for (let i = 0; i < 3; i++) {
    if (i) advanceDuel(s, 36);
    c.slots[2].lock = 0;
    fireSlot(s, 2, 60);
  }
  assert.equal(s.shots.length, 3);
  const [a, b, d] = s.shots;
  assert.ok(a.size > b.size && b.size > d.size);
  const initial = d.size;
  advanceDuel(s, 290);
  assert.equal(s.shots.length, 3);
  assert.equal(a.size, 2 * initial);
  advanceDuel(s, 140);
  assert.equal(t.hits, 3);
  assert.equal(s.shots.length, 0);
});

test("Snowball follows a moving rival beyond its old lifetime and survives dodge", () => {
  const s = arenaDuel(8),
    [c, t] = s.cats;
  c.x = 0;
  t.x = 24;
  fireSlot(s, 2, 24);
  for (let i = 0; i < 650; i++) {
    t.x = 24 * Math.cos(i * 0.016);
    t.y = 24 * Math.sin(i * 0.016);
    step(s, [idle, idle]);
  }
  assert.equal(s.shots.length, 1);
  const ball = s.shots[0];
  t.x = ball.x;
  t.y = ball.y;
  step(s, [idle, [0, 1, 0, 1, rollCode]]);
  assert.ok(t.dodge);
  advanceDuel(s, 2);
  assert.equal(s.shots.length, 1);
  advanceDuel(s, 140);
  assert.equal(t.hits, 1);
  assert.equal(s.shots.length, 0);
});

test("Snowball navigates around a tree", () => {
  const s = arenaDuel(8),
    [c, t] = s.cats;
  c.x = -6;
  t.x = 6;
  c.y = t.y = 16;
  fireSlot(s, 2, 12);
  advanceDuel(s, 36);
  assert.ok(Math.abs(s.shots[0].y - 16) > 1);
  advanceDuel(s, 80);
  assert.equal(t.hits, 1);
});
test("Snowball locks by cursor then finds another enemy after a knockout", () => {
  const s = equip(start(3, [8, 1, 2, 4]));
  s.cats.forEach((c, i) => Object.assign(c, { x: [-10, 2, 8, 10][i], y: 0 }));
  step(s, [[0, 0, 20, 0, -4], idle, idle, idle]);
  assert.equal(s.shots[0].target, 3);
  s.cats[3].hp = 0;
  step(s, [idle, idle, idle, idle]);
  assert.equal(s.shots[0].target, 1);
});

test("Snowball slows even wet opponents without stunning or stopping movement", () => {
  const s = arenaDuel(8),
    t = s.cats[1];
  const move = [0, 1, 0, 1, 0];
  const y = t.y;
  step(s, [idle, move]);
  const stride = t.y - y;
  t.wet = 120;
  fireSlot(s, 2);
  assert.equal(s.shots[0].damage, 10);
  for (let i = 0; i < 60 && !t.hits; i++) step(s, [idle, idle]);
  assert.equal(t.heavySlow, 150);
  assert.ok(!t.stun && !t.freeze && !t.poise);
  const startY = t.y;
  step(s, [idle, move]);
  assert.ok(Math.abs(t.y - startY - stride * 0.35) < 1e-6);
  advanceDuel(s, 149);
  assert.equal(t.heavySlow, 0);
  assert.ok(t.brittle);
});

test("Bard plays five notes and marks defense, then heals and accelerates", () => {
  const s = arenaDuel(10),
    [c, t] = s.cats;
  fireSlot(s, 0);
  advanceDuel(s, 45);
  assert.equal(t.hits, 5);
  assert.ok(t.resonance && !t.stun);
  c.hp -= 40;
  const hp = c.hp;
  fireSlot(s, 1);
  assert.ok(c.hp > hp);
  assert.equal(c.tempo, 180);
  const x = c.x;
  step(s, [[1, 0, 0, 1, 0], idle]);
  assert.ok(Math.abs(c.x - x - 0.17 * 0.85 * 1.05 * 1.3) < 1e-6);
  advanceDuel(s, 181);
  assert.ok(!t.resonance && !c.tempo);
});
test("Bard field reverses opponents, damages periodically and leaves allies alone", () => {
  const s = equip(start(3, [10, 1, 2, 4]));
  s.cats.forEach((c, i) => Object.assign(c, { x: [-3, 3, 5, 19][i], y: 0 }));
  step(s, [[0, 0, 6, 0, 3], idle, idle, idle]);
  step(s, [idle, [1, 0, 1, 0, 0], idle, idle]);
  assert.ok(s.cats[1].x < 3);
  for (let i = 0; i < 237; i++) step(s, [idle, idle, idle, idle]);
  assert.deepEqual(
    s.cats.map((c) => c.hits),
    [0, 8, 0, 0],
  );
});
test("Bard -5% and Mountain Drop +10% scale independently across defenses", () => {
  for (const opponent of classes.keys()) {
    const totals = [5, 10].map((id) => {
      const s = equip(start(0, [id, opponent])),
        [c, t] = s.cats;
      c.x = -1;
      t.x = 1;
      c.y = t.y = 0;
      step(s, [[0, 0, 2, 0, 10], idle]);
      advanceDuel(s, 220);
      assert.equal(t.hits, id === 5 ? 1 : 18);
      return t.taken;
    });
    assert.ok(Math.abs((totals[0] / 1.1) * 0.8 * 0.95 - totals[1]) <= 1.3);
  }
});
test("Jig tracks through rolls while trees and barriers absorb its notes", () => {
  for (const obstacle of ["roll", "tree", "wall"]) {
    const s = arenaDuel(10),
      [c, t] = s.cats;
    c.x = -6;
    t.x = 6;
    if (obstacle === "tree") c.y = t.y = 16;
    if (obstacle === "wall")
      s.effects.push({
        x: 0,
        y: 0,
        life: 350,
        total: 350,
        type: "wall",
        angle: Math.PI / 2,
        team: t.team,
        size: 6,
        hp: 500,
        ids: [6],
      });
    step(s, [[0, 0, 12, 0, 10], idle]);
    for (let j = 0; j < 240; j++)
      step(s, [
        idle,
        obstacle === "roll" && j === 12 ? [0, 1, 0, 1, rollCode] : idle,
      ]);
    assert.equal(t.hits, obstacle === "roll" ? 18 : 0, obstacle);
  }
});
test("Thunder can overcharge its missiles and land all five lightning strikes", () => {
  const s = arenaDuel(11),
    [c, t] = s.cats;
  fireSlot(s, 0);
  assert.equal(c.slots[0].lock, 33);
  advanceDuel(s, 10);
  fireSlot(s, 2);
  assert.equal(c.electric, 210);
  advanceDuel(s, 6);
  fireSlot(s, 0);
  assert.equal(c.slots[0].lock, 11);
  advanceDuel(s, 11);
  fireSlot(s, 0);
  advanceDuel(s, 21);
  assert.equal(t.hits, 3);
  assert.ok(c.slots[2].lock < 540);
  fireSlot(s, 1);
  assert.equal(castState(c), "Superarmadura");
  advanceDuel(s, 95);
  assert.equal(t.hits, 8);
});
test("Thor warns then pulses 16 times, slows without locking inputs and expires", () => {
  const s = arenaDuel(11),
    t = s.cats[1];
  step(s, [[0, 0, 6, 0, 10], idle]);
  advanceDuel(s, 35);
  assert.ok(!t.hits && !t.blind);
  advanceDuel(s, 1);
  assert.equal(t.hits, 1);
  assert.ok(t.blind);
  for (let i = 1; i <= 15; i++) {
    advanceDuel(s, 4);
    assert.equal(t.hits, i);
    advanceDuel(s, 1);
    assert.equal(t.hits, i + 1);
    assert.ok(t.slow && t.blind && !t.stun);
  }
  advanceDuel(s, 17);
  assert.ok(!t.slow && t.blind);
  assert.equal(t.hits, 16);
  advanceDuel(s, 80);
  assert.ok(!t.blind);
});
test("Late music and lightning commands replay exactly", () => {
  const play = (late) => {
    const g = new Rollback(equip(start(0, [10, 11])), [0, 1]);
    for (let i = 0; i < 110; i++) {
      for (const id of [0, 1])
        if (!late || i !== 4)
          g.put(i, id, i === 4 ? [0, 0, id ? -15 : 15, 0, 10] : idle);
      if (late && i === 73)
        for (const id of [0, 1]) g.put(4, id, [0, 0, id ? -15 : 15, 0, 10]);
      g.advance();
    }
    return g.s;
  };
  assert.deepEqual(play(true), play(false));
});

for (const [id, name, run] of [
  [
    0,
    "Ressaca",
    (s, c) => {
      c.hp -= 40;
      fireSlot(s, 1);
      advanceDuel(s, 38);
      fireSlot(s, 0);
      advanceDuel(s, 16);
    },
  ],
  [
    1,
    "Combustão",
    (s) => {
      fireSlot(s, 0);
      advanceDuel(s, 20);
      fireSlot(s, 1);
      advanceDuel(s, 75);
    },
  ],
  [
    2,
    "Prisma",
    (s, c) => {
      c.slots[2].lock = 240;
      fireSlot(s, 1);
      advanceDuel(s, 10);
      for (let j = 0; j < 27; j++) step(s, [[0, 0, 6, 0, 0, -1], idle]);
      assert.ok(c.slots[2].lock < 190);
    },
  ],
  [
    3,
    "Eclipse",
    (s) => {
      fireSlot(s, 2);
      advanceDuel(s, 21);
      fireSlot(s, 1);
      advanceDuel(s, 12);
    },
  ],
  [
    4,
    "Corrente de ar",
    (s, c, t) => {
      t.x = 25;
      fireSlot(s, 1, 28);
      advanceDuel(s, 23);
      c.rollCD = 160;
      fireSlot(s, 2, 28);
      for (let i = 0; i < 40; i++) step(s, [[1, 0, 20, 0, 0], idle]);
      assert.ok(c.rollCD < 100);
    },
  ],
  [
    5,
    "Quebra-rocha",
    (s, c) => {
      fireSlot(s, 2);
      advanceDuel(s, 15);
      c.slots[0].lock = 90;
      fireSlot(s, 1);
      advanceDuel(s, 20);
      assert.equal(c.slots[0].lock, 0);
    },
  ],
  [
    6,
    "Rebento",
    (s) => {
      fireSlot(s, 2);
      advanceDuel(s, 35);
      fireSlot(s, 0);
      advanceDuel(s, 16);
    },
  ],
  [
    7,
    "Emboscada",
    (s, c) => {
      c.hp -= 50;
      fireSlot(s, 1);
      advanceDuel(s, 18);
      fireSlot(s, 0, -6);
      advanceDuel(s, 12);
    },
  ],
  [
    8,
    "Cristal",
    (s, c) => {
      fireSlot(s, 2);
      advanceDuel(s, 35);
      fireSlot(s, 0);
      advanceDuel(s, 10);
      assert.equal(c.guard, 8);
    },
  ],
  [
    9,
    "Perseguição",
    (s, c, t) => {
      t.x = 0;
      for (let n = 0; n < 58; n++) fireSlot(s, 0);
      step(s, [[0, 0, 2, 0, 10], idle]);
      assert.equal(c.grabbing, 1);
      assert.ok(c.airHits === 0);
    },
  ],
])
  test("skill link " + name, () => {
    const s = arenaDuel(id);
    run(s, ...s.cats);
    assert.ok(s.cats[0].routeAt > 0);
  });

test("cursor distance beats prior aim assist, angle, caster proximity and seat order", () => {
  for (const count of [6, 8]) {
    const s = equip(start(4, Array(count).fill(3)));
    s.cats.forEach((c, i) => Object.assign(c, { x: i, y: 0 }));
    const c = s.cats[0],
      project = (t) => ({ x: 100 + 30 * t.seat, y: 210 });
    const pick = (x) =>
      selectTarget(s, c, { x, y: 210, id: 1 }, 30, (_, p) => p.x < 300, project)
        .id;
    assert.equal(pick(251), 5);
    assert.equal(pick(194), 3);
    assert.equal(pick(129), 1);
    s.cats[3].dodge = 1;
    assert.equal(pick(193), 5);
    s.cats[5].hp = 0;
    assert.equal(pick(251), 1);
  }
});
test("targeting uses rendered height and ignores allies, not floor distance", () => {
  const s = equip(start(4, [11, 3, 0, 7, 8, 2]));
  s.cats.forEach((c, i) => Object.assign(c, { x: i, y: 0 }));
  const project = (t) => ({ x: 80, y: [0, 45, 100, 95, 0, 190][t.seat] });
  const point = { x: 80, y: 100, id: 5 };
  assert.equal(selectTarget(s, s.cats[0], point, 30, undefined, project).id, 3);
  s.cats[3].dodge = 1;
  assert.equal(selectTarget(s, s.cats[0], point, 30, undefined, project).id, 1);
  assert.equal(
    selectTarget(s, s.cats[0], point, null, undefined, project).id,
    3,
  );
});
test("Bento M2 locks a chosen seat through the crowd, E remains armor", () => {
  const s = equip(start(4, [5, 0, 1, 7, 2, 3])),
    [c, near, , chosen] = s.cats;
  s.cats.forEach((t, i) =>
    Object.assign(t, { x: [-2, 0, 3, 3, 1, 6][i], y: [0, 0, 2, 1, 3, -1][i] }),
  );
  const go = (slot) =>
    step(s, [
      [0, 0, 5, 1, slot == null ? 0 : kits[5][slot].code, 3],
      ...Array(5).fill(idle),
    ]);
  go(2);
  assert.equal(c.guard, 44);
  for (let i = 0; i < 14; i++) go();
  go(1);
  assert.equal(c.slots[1].lock, 9 * 60);
  assert.equal(c.hookTarget, 3);
  for (let i = 0; i < 48; i++) go();
  assert.equal(near.hits, 0);
  assert.equal(chosen.hits, 1);
  assert.ok(chosen.x < c.x);
});
test("Damage adjustments apply to the full volleys, including the charged missile", () => {
  for (const [id, slot, before, scale] of [
    [5, 3, 78, 1.1],
    [10, 0, 20, 0.95],
    [10, 2, 35, 0.95],
    [10, 3, 62, 0.95],
    [11, 0, 6, 0.85 * 1.05],
    [11, 1, 30, 0.85 * 1.05],
    [11, 3, 48, 0.85 * 1.05],
    [11, 2, 5, 0.85 * 1.05],
  ]) {
    const s = arenaDuel(id),
      [c, t] = s.cats;
    c.x = -1;
    t.x = 1;
    step(s, [[0, 0, 2, 0, slot === 3 ? 10 : kits[id][slot].code, 1], idle]);
    if (id === 11 && slot === 2) {
      advanceDuel(s, 16);
      fireSlot(s, 0, 2);
    }
    advanceDuel(s, 220);
    assert.equal(t.taken, Math.round(before * scale), id + " slot " + slot);
  }
});

test("a finishing strike awards the killer once and MVP only to the winning side", () => {
  const s = arenaDuel(9),
    [c, t] = s.cats;
  t.x = 0;
  t.hp = 1;
  t.dealt = 888;
  fireSlot(s, 0);
  assert.equal(t.fellAt, s.t);
  assert.equal(t.killer, 0);
  assert.equal(c.kills, 1);
  assert.equal(matchMvp(s), c);
  assert.equal(matchMvp({ ...s, end: -1 }), undefined);
  const team = equip(start(4, [1, 2, 3, 4, 5, 6]));
  team.end = 1;
  team.cats[4].blocked = 31;
  team.cats[2].allyHealing = 32;
  team.cats[1].dealt = 77;
  assert.equal(matchMvp(team).seat, 2);
});

test("Thor lets targets leave between pulses and a shield absorbs the slow", () => {
  const s = arenaDuel(11),
    t = s.cats[1];
  step(s, [[0, 0, 6, 0, 10], idle]);
  advanceDuel(s, 35);
  t.guard = 18;
  advanceDuel(s, 1);
  assert.ok(t.blocked > 0 && !t.slow && !t.blind);
  t.guard = 0;
  advanceDuel(s, 5);
  assert.ok(t.slow && t.blind);
  t.x = 15;
  advanceDuel(s, 22);
  assert.ok(!t.slow && t.blind);
  assert.equal(t.hits, 1);
  t.x = 3;
  advanceDuel(s, 4);
  assert.ok(t.slow && t.hits === 2);
});

test("Rollback replays a late aerial grab with exactly five hits", () => {
  const play = (late) => {
    const s = arenaDuel(9);
    s.cats[1].x = 1;
    const net = new Rollback(s, [0, 1]),
      r = [0, 0, 4, 0, 10];
    for (let n = 0; n < 90; n++) {
      net.put(n, 1, idle);
      if (!late || n !== 3) net.put(n, 0, n === 3 ? r : idle);
      if (late && n === 40) net.put(3, 0, r);
      net.advance();
    }
    return net.s;
  };
  const expected = play(false);
  assert.equal(expected.cats[1].hits, 5);
  assert.deepEqual(play(true), expected);
});

test("Opening M1 hitstun for all kits, including zero on guided and continuous hits", () => {
  const opening = [6, 8, 0, 0, 0, 9, 0, 4, 5, 5, 0, 0, 0, 0, 6, 5, 5, 0, 0, 0];
  for (const id of kits.keys()) {
    const s = arenaDuel(id),
      t = s.cats[1];
    t.x = 0;
    for (let n = 0; n < 45 && !t.hits; n++) fireSlot(s, 0);
    assert.ok(t.hits, id);
    assert.equal(t.stun || 0, opening[id], classes[id][0]);
  }
});
test("A beam can damage a preparing opponent without cancelling the swing", () => {
  const s = arenaDuel(2),
    t = s.cats[1];
  t.windup = t.casting = 10;
  fireSlot(s, 0);
  assert.ok(t.taken && !t.stun && t.windup === 9);
});
test("Splash damages a second rival without staggering both", () => {
  const s = teamFight(1),
    [c, t, , near] = s.cats;
  near.x = t.x;
  near.y = t.y + 2.1;
  playTeam(s, 1, 14);
  assert.ok(t.taken && near.taken);
  assert.ok(t.poise && !near.poise);
});
test("Two different melee attackers cannot extend ordinary hitstun by alternating", () => {
  const s = equip(start(3, [9, 1, 5, 1]));
  s.cats.forEach((c, i) => Object.assign(c, { x: [-3, 0, 3, 12][i], y: 0 }));
  const t = s.cats[1];
  step(s, [[0, 0, 3, 0, 1], idle, idle, idle]);
  playTeam(s, 0, 4);
  step(s, [idle, idle, [0, 0, -3, 0, kits[5][0].code], idle]);
  assert.equal(t.hits, 2);
  assert.equal(t.stun, 0);
});
test("Rebite heals once per thrust and never on a blocked swing", () => {
  for (const scenario of ["miss", "guard", "dodge", "double", "cap", "kill"]) {
    const s = teamFight(9),
      [c, t, ally, other] = s.cats;
    ally.y = 12;
    t.x = 0;
    other.x = 15;
    for (let i = 0; i < 25; i++) playTeam(s, 1);
    assert.equal(c.windup, 7);
    assert.equal(c.hp, c.max - 32);
    if (scenario === "miss") t.x = 15;
    if (scenario === "dodge") t.dodge = 20;
    if (scenario === "guard") {
      t.guard = 60;
      t.ward = 60;
    }
    if (scenario === "double") {
      other.x = 2;
      other.y = 0;
    }
    if (scenario === "kill") t.hp = 1;
    if (scenario === "cap") c.hp = c.max - 1;
    const before = c.hp;
    playTeam(s, 0, 14);
    if (scenario === "double") assert.ok(t.lift && other.lift);
    const heal = ["double", "cap", "kill"].includes(scenario) ? 10 : 0;
    assert.equal(c.hp, Math.min(c.max, before + heal), scenario);
  }
});
test("Only the final four startup frames of heavy melee strings have armor", () => {
  for (const id of [5, 9]) {
    const s = arenaDuel(id),
      [c, t] = s.cats;
    t.x = 0;
    while (!c.windup && s.t < 60) fireSlot(s, 0);
    advanceDuel(s, c.windup - 5);
    assert.equal(castState(c), "Interrompível");
    advanceDuel(s, 1);
    assert.equal(castState(c), "Superarmadura");
    c.stun = 12;
    advanceDuel(s, 4);
    assert.equal(t.hits, 3);
    assert.ok(!c.stun && !castState(c));
  }
});

import { canMark, superArmor, energyMax } from "./sim.js";
test("Rebite misses lateral targets with M1 and cannot heal by stabbing air", () => {
  const s = arenaDuel(9),
    [c, t] = s.cats;
  t.x = 0;
  t.y = 2;
  c.hp -= 40;
  for (let i = 0; i < 40; i++) fireSlot(s, 0);
  assert.equal(c.hp, c.max - 40);
  assert.equal(t.hits, 0);
});
test("Piche alternates full volleys and applies one status per burst", () => {
  const s = arenaDuel(12),
    [a, b] = s.cats;
  for (const [i, key] of ["delay", "exposed", "stun"].entries()) {
    step(s, [[0, 0, 6, 0, 1], idle]);
    assert.equal(a.potion, (i + 1) % 3);
    advanceDuel(s, 25);
    assert.equal(b.hits, 3 * (i + 1));
    assert.ok(b[key] > 0, key);
    advanceDuel(s, 27);
  }
});
test("Piche can vanish and break stealth to scorch and poison in a cone", () => {
  const s = arenaDuel(12),
    [a, b] = s.cats;
  step(s, [[0, 0, 6, 0, 3], idle]);
  assert.equal(a.hidden, 180);
  assert.equal(canMark(s, b, a, 20), false);
  advanceDuel(s, 40);
  step(s, [[0, 0, 6, 0, 10], idle]);
  assert.equal(a.hidden, 0);
  assert.ok(b.burn && b.poison);
  const n = b.hits;
  advanceDuel(s, 31);
  assert.ok(b.hits > n + 2);
});
test("Tique gains two untargetable laser echoes, not extra seats or ally healing", () => {
  const s = teamFight(13),
    [a, b, ally] = s.cats;
  const hp = ally.hp;
  assert.equal(energyMax(a), 288);
  playTeam(s, 10);
  playTeam(s, 0, 24);
  playTeam(s, 1);
  assert.equal(energyMax(a), 576);
  assert.equal(s.cats.length, 4);
  assert.equal(ally.hp, hp);
  assert.equal(s.effects.filter((e) => e.type === "echoRay").length, 2);
  assert.equal(b.hits, 3);
});
test("Duna pins both players through the throw but still takes damage", () => {
  const s = teamFight(14),
    [a, b, ally, foe] = s.cats;
  ally.y = 12;
  foe.x = -7;
  foe.y = 0;
  foe.skin = 1;
  playTeam(s, 10);
  playTeam(s, 0, 32);
  assert.ok(!b.sandHold);
  playTeam(s, 0);
  assert.ok(superArmor(a) && b.sandHold);
  const hp = a.hp;
  const pos = [a.x, a.y, b.x, b.y];
  for (let n = 0; n < 97; n++)
    step(s, [
      [1, 1, 0, 1, rollCode],
      [-1, -1, 0, 1, rollCode],
      idle,
      [0, 0, 4, 0, n ? 0 : 1],
    ]);
  assert.deepEqual([a.x, a.y, b.x, b.y], pos);
  assert.ok(a.hp < hp);
  assert.equal(b.hits, 0);
  playTeam(s, 0);
  assert.equal(b.hits, 1);
  assert.ok(!superArmor(a) && !b.sandHold);
});
test("Killing Duna before release frees the victim and cancels the blast", () => {
  const s = teamFight(14),
    [a, b] = s.cats;
  playTeam(s, 10);
  playTeam(s, 0, 38);
  assert.ok(b.sandHold);
  a.hp = 0;
  playTeam(s, 0, 100);
  assert.equal(b.hits, 0);
  assert.ok(!b.sandHold);
});
test("The sand meteor deals 80% of Mountain Drop against the same defense", () => {
  const damage = (id) => {
    const s = arenaDuel(id),
      b = s.cats[1];
    b.x = 0;
    const old = b.hp;
    step(s, [[0, 0, 3, 0, 10], idle]);
    advanceDuel(s, 140);
    return old - b.hp;
  };
  const rock = damage(5);
  assert.ok(rock > 60);
  assert.ok(Math.abs(damage(14) - rock * 0.8) < 1);
});
test("Duna's coffin lifts every rival in range and misses allies", () => {
  const s = teamFight(14),
    [a, b, ally, d] = s.cats;
  d.x = 4;
  d.y = 1;
  playTeam(s, 2);
  playTeam(s, 0, 26);
  assert.ok(superArmor(a) && b.sandHold && d.sandHold && !ally.sandHold);
  playTeam(s, 0, 40);
  assert.equal(b.hits, 1);
  assert.equal(d.hits, 1);
  assert.equal(ally.hits, 0);
});
test("Late volleys, laser echoes and sand captures converge under rollback", () => {
  for (const id of [12, 13, 14]) {
    const play = (late) => {
      const net = new Rollback(arenaDuel(id), [0, 1]);
      for (let n = 0; n < 145; n++) {
        const cmd = [
          0,
          0,
          6,
          0,
          n === 4 ? (id === 12 ? 1 : 10) : id === 13 && n === 34 ? 1 : 0,
        ];
        net.put(n, 1, idle);
        if (!late || n !== 4) net.put(n, 0, cmd);
        if (late && n === 44) net.put(4, 0, [0, 0, 6, 0, id === 12 ? 1 : 10]);
        net.advance();
      }
      return net.s;
    };
    const expected = play(false);
    assert.ok(expected.cats[1].hits > 0);
    assert.deepEqual(play(true), expected);
  }
});
test("Rebite can only launch opponents aligned with the last thrust in 3v3", () => {
  const s = equip(start(4, [9, 1, 12, 3, 14, 8]));
  const [a] = s.cats;
  a.hp -= 120;
  const play = (key) =>
    step(s, [[0, 0, 5, 0, key], idle, idle, idle, idle, idle]);
  for (let i = 0; i < 25; i++) play(1);
  s.cats.forEach((c, i) => {
    c.x = [0, 4, 2, -4, -2, 0][i];
    c.y = [0, 0, 0, 0, 0, 4][i];
  });
  const hp = a.hp;
  for (let i = 0; i < 7; i++) play(0);
  assert.equal(a.hp - hp, 10);
  for (const c of s.cats.slice(1)) assert.equal(!!c.lift, c.seat === 1);
});
test("Tique hits at 60% and the pair of echoes doubles the new output", () => {
  for (const ult of [false, true]) {
    const s = arenaDuel(13);
    const target = s.cats[1];
    if (ult) step(s, [[0, 0, 6, 0, 10], idle]);
    for (let n = 0; n < 60; n++) step(s, [[0, 0, 6, 0, 0, -1], idle]);
    assert.equal(target.hits, ult ? 15 : 5);
    assert.equal(target.taken, ult ? 24 : 12);
  }
});
test("Sand travels slower than water with the same reach and a longer recovery between waves", () => {
  const waves = [0, 14].map((id) => {
    const s = arenaDuel(id);
    fireSlot(s, 0);
    const wave = s.effects.find((e) => e.type === "tsunami");
    const speed = Math.hypot(wave.dx, wave.dy);
    assert.ok(Math.abs(speed * (wave.total - 1) - 72) < 1e-6);
    return { speed, lock: s.cats[0].slots[0].lock };
  });
  assert.ok(waves[1].speed < waves[0].speed);
  assert.equal(waves[1].lock, 57);
});
test("Duna repeats three complete wave strings without a nonfinite cooldown", () => {
  const s = arenaDuel(14),
    c = s.cats[0],
    stages = [];
  for (let i = 0; i < 630; i++) {
    fireSlot(s, 0);
    if (c.castTick === s.t) stages.push(c.chain);
    assert.ok(
      Number.isFinite(c.slots[0].lock) && Number.isFinite(c.resetChain),
    );
  }
  assert.deepEqual(stages, [1, 2, 3, 1, 2, 3, 1, 2, 3]);
});
test("A wave through Duna's own storm widens and refunds the coffin only once", () => {
  const s = teamFight(14),
    [c, t, ally, other] = s.cats;
  ally.y = 10;
  other.x = 4;
  other.y = 1;
  c.slots[1].lock = 300;
  playTeam(s, 3);
  playTeam(s, 0, 24);
  playTeam(s, 1);
  const wave = s.effects.find((e) => e.type === "tsunami"),
    width = wave.size;
  playTeam(s, 0, 18);
  assert.equal(wave.size, width * 1.35);
  assert.equal(c.slots[1].lock, 300 - s.t - 60);
  assert.ok(t.hits && other.hits);
});
test("Piche can link a red flask to a bomb for a single elixir refund", () => {
  const s = arenaDuel(12),
    [a, t] = s.cats;
  a.slots[2].lock = 420;
  a.potion = 1;
  fireSlot(s, 0);
  advanceDuel(s, 25);
  assert.ok(t.exposed);
  fireSlot(s, 1);
  advanceDuel(s, 32);
  assert.equal(a.slots[2].lock, 420 - s.t - 120);
});
test("Ordinary fireball hitstun does not extinguish Piche, yellow potion does", () => {
  for (const enemy of [1, 12]) {
    const s = equip(start(0, [12, enemy])),
      [a, b] = s.cats;
    a.x = -3;
    b.x = 3;
    a.y = b.y = 0;
    b.potion = 2;
    step(s, [
      [0, 0, 6, 0, 10],
      [0, 0, -6, 0, 1],
    ]);
    for (let i = 0; i < 20 && !a.hits; i++) step(s, [idle, idle]);
    assert.ok(a.hits && a.stun);
    assert.equal(Boolean(a.form), enemy === 1);
    const hits = b.hits;
    advanceDuel(s, 26);
    if (enemy === 1) assert.ok(b.hits >= hits + 2);
  }
});
test("Temporal prison roots without damaging the target or changing laser damage", () => {
  for (const trap of [true, false]) {
    const s = arenaDuel(13),
      [a, b] = s.cats;
    b.def = 35;
    if (trap) fireSlot(s, 2);
    advanceDuel(s, 30);
    assert.equal(b.taken, 0);
    if (trap) {
      const x = b.x;
      step(s, [idle, [1, 0, 6, 0, 0]]);
      assert.equal(b.x, x);
      assert.ok(b.cage && b.snare);
    }
    for (let j = 0; j < 60; j++) step(s, [[0, 0, 6, 0, 0, -1], idle]);
    assert.equal(b.taken, 9);
    advanceDuel(s, 70);
    assert.ok(!b.cage && !b.snare);
  }
});

test("Sakat follows with five separate staff contacts, all with hitstun", () => {
  const s = arenaDuel(15),
    [a, t] = s.cats;
  t.x = 0;
  const contacts = [];
  for (let n = 0; n < 80; n++) {
    const before = t.hits;
    fireSlot(s, 0);
    if (t.hits !== before) contacts.push([n, t.stun]);
  }
  assert.deepEqual(contacts, [
    [0, 5],
    [12, 5],
    [24, 6],
    [36, 6],
    [56, 12],
  ]);
  assert.ok(a.x > -3);
});
test("Mist speeds up walking and evades one strike without blocking the next", () => {
  const s = equip(start(0, [15, 9])),
    [a, t] = s.cats;
  a.x = -2;
  t.x = 1;
  a.y = t.y = 0;
  fireSlot(s, 1);
  assert.equal(a.mistUntil - s.t, 300);
  const x = a.x;
  step(s, [
    [1, 0, 1, 0, 0],
    [0, 0, -3, 0, 1],
  ]);
  assert.ok(a.x - x > 0.19);
  assert.equal(a.hits, 0);
  assert.equal(a.blockKind, "evade");
  advanceDuel(s, 11);
  step(s, [idle, [0, 0, -3, 0, 1]]);
  assert.equal(a.hits, 1);
  advanceDuel(s, 300);
  assert.ok(a.mistUntil < s.t);
});
test("Yin-Yang follows Sakat, drains real damage, excludes allies and expires after six pulses", () => {
  const s = teamFight(15),
    [a, t, ally, other] = s.cats;
  other.x = 14;
  playTeam(s, 3);
  assert.equal(t.hits, 0);
  t.x = 0;
  playTeam(s, 0, 1);
  assert.ok(t.slow);
  playTeam(s, 0, 59);
  assert.equal(t.hits, 1);
  playTeam(s, 0, 316);
  assert.equal(t.hits, 6);
  assert.equal(ally.hits + other.hits, 0);
  assert.equal(a.hp, a.max - 40 + Math.floor(t.taken / 2));
});
test("Sakat targets the closest rival to the cursor, not the nearest body, and hits ten times", () => {
  const s = teamFight(15),
    [a, b, ally, t] = s.cats;
  b.x = -3;
  b.y = 3;
  t.x = 6;
  ally.y = 9;
  playTeam(s, 10);
  assert.ok(a.rushing && superArmor(a));
  playTeam(s, 0, 13);
  assert.equal(a.grabbing, 3);
  assert.equal(t.captive, 0);
  assert.ok(superArmor(a));
  playTeam(s, 0, 125);
  assert.equal(t.hits, 10);
  assert.equal(b.hits, 0);
  assert.equal(a.grabbing, null);
  assert.equal(t.captive, null);
  assert.ok(!superArmor(a));
});
test("Staff rush spends R only on a valid attempt and misses a sideways roll under rollback", () => {
  const s = arenaDuel(15);
  s.cats[1].x = 15;
  step(s, [[0, 0, 18, 0, 10], idle]);
  assert.ok(!s.cats[0].ultimate);
  const direct = arenaDuel(15),
    net = new Rollback(arenaDuel(15), [0, 1]);
  const roll = [0, 1, 0, 1, rollCode];
  for (let n = 0; n < 125; n++) {
    const a = n === 0 ? [0, 0, 6, 0, 10] : idle;
    step(direct, [a, n === 2 ? roll : idle]);
    net.put(n, 0, a);
    if (n !== 2) net.put(n, 1, idle);
    if (n === 32) net.put(2, 1, roll);
    net.advance();
  }
  assert.ok(direct.cats[0].ultimate > 0);
  assert.equal(direct.cats[1].hits, 0);
  assert.deepEqual(net.s, direct);
});
test("Both air seats can take outside damage, killing Sakat releases his target", () => {
  const s = equip(start(3, [15, 1, 9, 9])),
    [a, t, ally, enemy] = s.cats;
  s.cats.forEach((c, i) =>
    Object.assign(c, { x: [-3, 1, 1, 0][i], y: [0, 0, 3, -3][i] }),
  );
  playTeam(s, 10);
  playTeam(s, 0, 12);
  assert.equal(t.captive, 0);
  const strike = [idle, idle, [0, 0, 0, -3, 1], [0, 0, 0, 3, 1]];
  step(s, strike);
  assert.ok(a.taken && t.taken);
  assert.ok(superArmor(a) && !a.stun);
  a.hp = 1;
  ally.x = 14; // Keep the allied blade out of reach of the enemy rescuer.
  playTeam(s, 0, 11);
  step(s, strike);
  assert.equal(a.hp, 0);
  assert.equal(t.captive, null);
});

test("Scoreboard credits effective self healing from drains, hearts and regeneration once", () => {
  const s = arenaDuel(15),
    [a, t] = s.cats;
  t.x = 0;
  a.hp -= 2;
  fireSlot(s, 2);
  assert.equal(a.selfHealing, 2);
  assert.equal(a.allyHealing, 0);
  advanceDuel(s, 61);
  assert.equal(a.selfHealing, 2);
  a.hp -= 12;
  s.items.push({ x: a.x, y: a.y, ready: s.t, kind: 3, expires: s.t + 50 });
  advanceDuel(s, 1);
  assert.equal(a.selfHealing, 14);
  a.hp -= 3;
  a.buff = 6;
  a.buffTime = 60;
  advanceDuel(s, 1);
  assert.equal(a.selfHealing, 17);
});
test("Rollback removes predicted self healing from a missed staff-range drain", () => {
  const setup = () => {
    const s = arenaDuel(15);
    s.cats[1].x = 0;
    s.cats[0].hp -= 30;
    return s;
  };
  const s = setup(),
    net = new Rollback(setup(), [0, 1]);
  for (let n = 0; n < 45; n++) {
    const a = n === 3 ? [0, 0, 3, 0, 3] : idle,
      b = n === 0 ? [1, 0, 1, 0, rollCode] : idle;
    step(s, [a, b]);
    net.put(n, 0, a);
    if (n) net.put(n, 1, b);
    if (n === 24) {
      assert.ok(net.s.cats[0].selfHealing > 0);
      net.put(0, 1, [1, 0, 1, 0, rollCode]);
    }
    net.advance();
  }
  assert.equal(s.cats[0].selfHealing, 0);
  assert.deepEqual(net.s, s);
});

import { arenaSize, coverFor, cityCover } from "./geometry.js";
import { closeAt, endAtTick, aim } from "./sim.js";
const cityMatch = () => equip(start(4, [9, 5, 15, 1, 0, 2]));
test("Belaflora is exclusive to 3v3 and keeps its own edge and closing schedule", () => {
  const city = cityMatch();
  for (let mode = 0; mode < 4; mode++) {
    const s = start(mode, Array(count(mode)).fill(1));
    assert.equal(arenaSize(s), 36);
    assert.equal(coverFor(s), trunks);
    assert.equal(closeAt(s), 3600);
    assert.equal(endAtTick(s), 5400);
  }
  assert.equal(safeRadius(city), 60);
  assert.equal(closeAt(city), 4500);
  assert.equal(endAtTick(city), 7200);
  city.t = closeAt(city);
  assert.equal(safeRadius(city), 60);
  city.t += 1320;
  assert.equal(safeRadius(city), 31);
  city.t = endAtTick(city) - 60;
  assert.equal(safeRadius(city), 2);
});
test("Belaflora has symmetric cover and four accessible shrines", () => {
  const s = cityMatch();
  assert.equal(coverFor(s), cityCover);
  assert.equal(s.shrines.length, 4);
  for (const p of cityCover) {
    assert.ok(Math.hypot(p.x, p.y) + p.size < 60);
    assert.ok(
      cityCover.some((q) => q.x === -p.x && q.y === -p.y && q.size === p.size),
    );
    for (const a of s.shrines)
      assert.ok(Math.hypot(p.x - a.x, p.y - a.y) > p.size + 4.7);
  }
  assert.ok(
    Math.abs(clearDistance(s, { x: 31, y: 9 }, Math.PI / 2, 24) - 7.35) < 0.001,
  );
  assert.equal(clearDistance(s, { x: 31, y: 0 }, Math.PI / 2, 40), 29);
});
test("The outer boulevard accepts spells, leaps and movement past the forest boundary", () => {
  const s = cityMatch(),
    c = s.cats[0];
  Object.assign(c, { x: 39, y: 0 });
  assert.equal(aim(c.x, c.y, 14, 0, 1, s).x, 53);
  assert.equal(leapPoint(c, 13, 0, s).x, 52);
  for (let i = 0; i < 180; i++)
    step(s, [[1, 0, 1, 0, 0], idle, idle, idle, idle, idle]);
  assert.ok(Math.abs(c.x - 60) < 1e-6);
  assert.ok(!c.taken);
});
test("3v3 rollback replays a late dash beyond the old radius", () => {
  const setup = () => {
    const s = cityMatch();
    Object.assign(s.cats[0], { x: 42, y: 0 });
    return s;
  };
  const direct = setup(),
    net = new Rollback(setup(), [0, 1, 2, 3, 4, 5]);
  const dash = [1, 0, 1, 0, rollCode];
  for (let i = 0; i < 60; i++) {
    const commands = [i === 2 ? dash : idle, idle, idle, idle, idle, idle];
    step(direct, commands);
    commands.forEach((cmd, seat) => {
      if (i !== 2 || seat) net.put(i, seat, cmd);
    });
    if (i === 26) net.put(2, 0, dash);
    net.advance();
  }
  assert.ok(direct.cats[0].x > 51);
  assert.deepEqual(net.s, direct);
});
test("Bento rises over ten metres and slams on frame 51 only", () => {
  const s = arenaDuel(5),
    [c, t] = s.cats;
  t.x = 0;
  step(s, [[0, 0, 3, 0, 10], idle]);
  const hp = t.hp;
  advanceDuel(s, 33);
  assert.ok(grabHeight(c) > 10.5 && grabHeight(t) > 12);
  advanceDuel(s, 17);
  assert.equal(t.hp, hp);
  assert.ok(grabHeight(c) > 0 && grabHeight(c) < 2);
  advanceDuel(s, 1);
  assert.ok(t.hp < hp && t.stun >= 35);
  assert.equal(grabHeight(c) + grabHeight(t), 0);
});
import { staffPass, staffCuts } from "./sim.js";
test("Sakat's shadow passes cross the target on every hit and return to the original seat", () => {
  const c = { x: 1, y: 2 },
    t = { x: 2.32, y: 2 };
  for (const frame of staffCuts) {
    const d = staffPass(c, t, frame);
    assert.ok(Math.abs(c.x + d.x - t.x) < 1e-6);
    assert.ok(
      staffPass(c, t, frame - 3).sweep * staffPass(c, t, frame + 3).sweep < 0,
    );
  }
  const d = staffPass(c, t, staffCuts.at(-1) + 10);
  assert.equal(Math.hypot(d.x, d.z, d.h), 0);
});
test("Frenzy adds one contact over 72 frames and drains on the finisher", () => {
  const s = arenaDuel(7),
    [c, t] = s.cats;
  c.hp -= 100;
  const hits = [];
  step(s, [[0, 0, 6, 0, 10], idle]);
  for (let frame = 0; frame < 96; frame++) {
    const before = t.hits,
      hp = c.hp;
    step(s, [idle, idle]);
    if (t.hits > before) {
      hits.push(frame);
      assert.ok(c.hp > hp);
    }
  }
  assert.deepEqual(
    hits.map((n) => n - hits[0]),
    [0, 12, 24, 36, 48, 60, 72],
  );
  assert.ok(!c.form && !c.frenzy);
});
test("Desert Sun locks three enemies together, spares allies and explodes once at the marked centre", () => {
  const s = equip(start(4, [14, 1, 2, 3, 4, 5]));
  s.cats.forEach((c, i) =>
    Object.assign(c, { x: [-3, 1, 3, 6, 4, 3][i], y: [0, 0, 0, 0, -2, 3][i] }),
  );
  const tick = (key = 0) =>
    step(s, [[0, 0, 6, 0, key], idle, idle, idle, idle, idle]);
  tick(10);
  for (let i = 0; i < 33; i++) tick();
  assert.deepEqual(
    s.cats.map((c) => !!c.sandHold),
    [false, true, false, true, false, true],
  );
  for (let i = 0; i < 98; i++) tick();
  assert.deepEqual(
    s.cats.map((c) => c.hits),
    [0, 1, 0, 1, 0, 1],
  );
  assert.ok(s.cats.every((c) => !c.sandHold && !c.sandCast));
  const bursts = s.effects.filter((e) => e.type === "sandBurst");
  assert.equal(bursts.length, 1);
  assert.equal(bursts[0].size, 4.5);
  assert.ok(Math.hypot(bursts[0].x - 3, bursts[0].y) < 1e-8);
});
test("Desert Sun rechecks the impact circle even when the original victim dies", () => {
  for (const [x, expected] of [
    [6, 1],
    [8.1, 0],
  ]) {
    const s = teamFight(14),
      [a, b, ally, d] = s.cats;
    playTeam(s, 10);
    playTeam(s, 0, 40);
    assert.ok(b.sandHold && !d.sandHold);
    b.hp = 0;
    d.x = x;
    playTeam(s, 0, 93);
    assert.equal(d.hits, expected);
    assert.ok(!a.sandCast && !b.sandHold && !ally.hits);
  }
});
test("Duna dying before launch releases the entire group", () => {
  const s = teamFight(14),
    [a, b, , d] = s.cats;
  d.x = 6;
  playTeam(s, 10);
  playTeam(s, 0, 40);
  assert.ok(b.sandHold && d.sandHold);
  a.hp = 0;
  playTeam(s, 0, 98);
  assert.ok(!b.sandHold && !d.sandHold && !b.hits && !d.hits);
});
test("Belaflora landmarks leave both boulevards and all six arrivals clear", () => {
  const s = cityMatch();
  assert.equal(cityCover.filter((p) => p.monument === "fountain").length, 4);
  assert.ok(cityCover.length <= 28);
  for (const p of cityCover) {
    assert.ok(Math.hypot(p.x, p.y) - p.size > 14);
    assert.ok(Math.min(Math.abs(p.x), Math.abs(p.y)) - p.size > 7);
    for (const cat of s.cats)
      assert.ok(Math.hypot(p.x - cat.x, p.y - cat.y) > p.size + 2);
    for (const q of cityCover)
      if (q !== p)
        assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > p.size + q.size + 8);
  }
});

test("special volleys emit 3/4/5/5 distinct projectiles and refresh a single wound", () => {
  for (const [id, count] of [
    [16, 3],
    [17, 4],
    [18, 5],
    [19, 5],
  ]) {
    const s = arenaDuel(id),
      t = s.cats[1];
    fireSlot(s, 0);
    advanceDuel(s, 30);
    assert.equal(t.hits, count);
    assert.equal(t.bleed || 0, id < 18 ? 1 : 0);
    if (id < 18) {
      advanceDuel(s, 100);
      assert.equal(t.bleed, 0);
      assert.equal(t.hits, count + 3);
    }
  }
});
test("fire jutsu ignites, Big Bang splashes, Fuma locks and cuts nearby enemies", () => {
  for (const id of [16, 17, 18]) {
    const s = equip(start(3, [id, 0, 1, 4]));
    s.cats.forEach((c, i) => {
      c.x = i ? 3 : -3;
      c.y = [0, 0, -1, 1][i];
    });
    step(s, [[0, 0, 6, 0, 2, 1], idle, idle, idle]);
    for (let i = 0; i < 27; i++) step(s, [idle, idle, idle, idle]);
    const [, t, ally, b] = s.cats;
    assert.equal(ally.taken, 0);
    assert.ok(b.taken && t.taken);
    if (id === 16) assert.ok(t.burn);
    if (id === 17) assert.ok(t.stun && t.bleed && t.hits >= 3);
  }
});
test("ninja releases scale with charge, respect trees and dodge and respect individual reach", () => {
  for (const id of [16, 17]) {
    const damage = [];
    for (const hold of [1, 30, 60]) {
      const s = arenaDuel(id),
        [c, t] = s.cats;
      for (let i = 0; i < hold; i++) fireSlot(s, 2);
      assert.ok(superArmor(c));
      assert.equal(t.hits, 0);
      advanceDuel(s, 8);
      assert.ok(t.stun);
      assert.equal(superArmor(c), id === 17);
      advanceDuel(s, 65);
      assert.ok(!superArmor(c));
      assert.equal(t.hits, id === 16 ? 1 : 6);
      assert.ok(id === 16 ? t.x === 3 : t.x > 8);
      damage.push(t.taken);
    }
    assert.ok(damage[0] < damage[1] && damage[1] < damage[2]);
    for (const [x, y, d, dodge] of [
      [-3, 0, 22.2, 0],
      [9, 8, 6, 0],
      [-3, 0, 6, 12],
    ]) {
      const s = arenaDuel(id),
        [c, t] = s.cats;
      c.x = x;
      t.x = x + d;
      t.y = c.y = y;
      t.dodge = dodge;
      fireSlot(s, 2);
      advanceDuel(s, 50);
      assert.equal(t.taken, 0);
      assert.equal(c.x, x);
    }
  }
});
test("eight independent Amaterasu pulses match Duna and leave the caster free", () => {
  const s = arenaDuel(16),
    d = arenaDuel(14),
    [c, t] = s.cats;
  for (const g of [s, d]) step(g, [[0, 0, 6, 0, 10], idle]);
  advanceDuel(s, 22);
  assert.equal(t.taken, 0);
  for (let i = 0; i < 12; i++) step(s, [[0, 1, 0, 1, 0], idle]);
  assert.ok(c.y > 0);
  assert.ok(!c.cd);
  for (let i = 0; i < 224; i++) {
    t.burn = 0;
    step(s, [idle, idle]);
  }
  advanceDuel(d, 265);
  assert.equal(t.hits, 8);
  assert.equal(t.taken, d.cats[1].taken);
});
test("Batuto launches, strikes with four shadows and lands after the kick", () => {
  const s = arenaDuel(17),
    [c, t] = s.cats;
  step(s, [[0, 0, 6, 0, 10], idle]);
  advanceDuel(s, 35);
  assert.ok(c.shadowAir && t.shadowAir && t.captive === 0 && superArmor(c));
  advanceDuel(s, 63);
  assert.equal(t.hits, 6);
  assert.equal(t.captive, null);
  assert.ok(t.stun);
});
test("solar form accelerates attacks, increases damage and mobility without accelerating its own timer", () => {
  for (const id of [18, 19]) {
    const s = arenaDuel(id),
      base = arenaDuel(id);
    fireSlot(s, 2);
    advanceDuel(s, s.cats[0].cd);
    for (const g of [base, s]) {
      fireSlot(g, 0);
      advanceDuel(g, 22);
      for (let i = 0; i < 6; i++) step(g, [[0, 1, 0, 0, 0], idle]);
    }
    const c = s.cats[0],
      b = base.cats[0];
    assert.ok(c.y > b.y);
    assert.ok(c.dealt > b.dealt);
    assert.ok(c.slots[0].lock < b.slots[0].lock);
    assert.equal(c.slots[2].lock, 1320 - s.t + 1);
  }
});
test("Charged ninja attacks and Boku's beam resist control without preventing damage", () => {
  for (const id of [16, 17, 19]) {
    const s = arenaDuel(id),
      [c, t] = s.cats;
    const beam = id === 19;
    fireSlot(s, beam ? 1 : 2);
    const hp = c.hp;
    for (let i = 0; i < (beam ? 60 : 12); i++) {
      assert.ok(superArmor(c));
      Object.assign(c, {
        stun: 9,
        freeze: 10,
        lift: 7,
        push: 6,
        burn: 23,
        burnOwner: 1,
      });
      step(s, [[0, 0, 6, 0, beam ? 0 : 3, beam ? -2 : 1], idle]);
      assert.equal(c.stun + c.freeze + c.lift + c.push, 0);
    }
    assert.ok(c.hp < hp);
    if (beam) assert.ok(t.hits > 0);
    advanceDuel(s, 48);
    assert.ok(!superArmor(c));
    assert.ok(t.hits > 0);
  }
});
test("Kamehameha needs continuous hold, fires earlier in gold and Final Flash can turn", () => {
  for (const gold of [0, 300]) {
    const s = arenaDuel(19),
      [c, t] = s.cats;
    c.goldTime = gold;
    fireSlot(s, 1);
    const hold = () => step(s, [[0, 0, 6, 0, 0, -2], idle]);
    for (let i = 0; i < (gold ? 21 : 42); i++) hold();
    assert.equal(t.taken, 0);
    hold();
    assert.equal(t.hits, 1);
    advanceDuel(s, 35);
    assert.equal(t.hits, 1);
    assert.equal(c.kiBeam, 0);
  }
  const s = arenaDuel(18),
    [c, t] = s.cats;
  step(s, [[0, 0, 0, 6, 10], idle]);
  advanceDuel(s, 25);
  assert.equal(t.taken, 0);
  for (let i = 0; i < 180; i++) step(s, [[0, 0, 6, 0, 0], idle]);
  assert.ok(t.hits > 10);
  assert.equal(c.kiBeam, 0);
});
test("Boku starts gated, survives sustained damage and hits both enemies only", () => {
  for (const damage of [0, 65, 180]) {
    const s = equip(start(3, [19, 1, 4, 1])),
      [c, t, ally, b] = s.cats;
    assert.equal(c.ultimate, 360);
    c.ultimate = 0;
    s.cats.forEach((a, i) => {
      a.x = i ? 3 : -3;
      a.y = [0, 0, 2, -2][i];
    });
    step(s, [[0, 0, 6, 0, 10], idle, idle, idle]);
    assert.ok(superArmor(c));
    for (let i = 0; i < 299; i++) {
      if (i < damage) {
        c.burn = 23;
        c.burnOwner = 1;
      }
      step(s, [[0, 1, 1, 0, 1], idle, idle, idle]);
    }
    assert.equal(c.taken, damage);
    assert.equal(t.taken, 0);
    assert.equal(c.spirit, 1);
    assert.equal(c.y, 0);
    for (let i = 0; i < 55; i++) step(s, [idle, idle, idle, idle]);
    assert.equal(ally.taken, 0);
    assert.equal(t.taken, b.taken);
    const d = arenaDuel(5);
    d.cats[1].x = 0;
    step(d, [[0, 0, 3, 0, 10], idle]);
    advanceDuel(d, 60);
    assert.ok(Math.abs(t.taken - 1.5 * d.cats[1].taken) <= 1);
  }
});
test("A lethal burn on the final charge frame prevents the sphere from launching", () => {
  const s = equip(start(3, [19, 1, 4, 1])),
    c = s.cats[0];
  c.ultimate = 0;
  step(s, [[0, 0, 6, 0, 10], idle, idle, idle]);
  for (let i = 0; i < 299; i++) step(s, [idle, idle, idle, idle]);
  assert.equal(c.spirit, 1);
  Object.assign(c, { hp: 1, burn: 23, burnOwner: 1 });
  step(s, [idle, idle, idle, idle]);
  assert.equal(c.hp, 0);
  assert.equal(c.spirit, 0);
  assert.ok(!s.effects.some((e) => e.type === "spiritFall"));
});
test("delayed ninja releases, shadow grabs, beams and spirit channels converge", () => {
  for (const [id, code] of [
    [16, 2],
    [16, 3],
    [17, 3],
    [16, 10],
    [17, 10],
    [18, 10],
    [19, 2],
    [19, 10],
  ]) {
    const create = () => {
      const s = arenaDuel(id);
      s.cats[0].ultimate = 0;
      return new Rollback(s, [0, 1]);
    };
    const a = create(),
      b = create();
    const input = (t) => [
      0,
      0,
      6,
      0,
      !t || (code === 3 && t < 39) ? code : 0,
      code === 2 ? -2 : 0,
    ];
    for (let t = 0; t < 360; t++) {
      a.put(t, 0, input(t));
      b.put(t, 1, idle);
      a.put(t, 1, idle);
      if (t >= 6) b.put(t - 6, 0, input(t - 6));
      a.advance();
      b.advance();
    }
    for (let i = 354; i < 360; i++) b.put(i, 0, input(i));
    assert.deepEqual(a.s, b.s);
  }
});

test("Saruske's M2 travels slowly, hits at its edge and respects tree cover", () => {
  for (const [x, y, dx, dy, hit] of [
    [-6, 0, 12, 2.84, true],
    [-6, 0, 12, 2.86, false],
    [8, 8, 7, 0, false],
  ]) {
    const s = arenaDuel(16),
      [c, t] = s.cats;
    c.x = x;
    c.y = y;
    t.x = x + dx;
    t.y = y + dy;
    fireSlot(s, 1, 12, 0);
    assert.equal(s.shots[0].size, 2.35);
    assert.equal(s.shots[0].blast, 3);
    assert.equal(s.shots[0].dx, 0.34);
    advanceDuel(s, 41);
    assert.equal(t.taken > 0, hit);
  }
  const s = arenaDuel(1);
  fireSlot(s, 0);
  advanceDuel(s, 15);
  assert.ok(!s.effects.some((e) => e.type === "cinderPath"));
});
test("Saruske's wake remains after flight and burns only enemies crossing it", () => {
  const s = equip(start(3, [16, 1, 1, 1]));
  const [c, t, ally, b] = s.cats;
  for (const [i, a] of s.cats.entries()) {
    a.x = i ? 0 : -6;
    a.y = i ? 6 + i : 0;
  }
  const wait = (n) => {
    while (n-- > 0) step(s, [idle, idle, idle, idle]);
  };
  step(s, [[0, 0, 12, 0, 2], idle, idle, idle]);
  const first = s.effects.find((e) => e.type === "cinderPath");
  wait(35);
  t.y = 0;
  ally.y = 0.8;
  wait(4);
  assert.equal(t.burnOwner, 0);
  assert.ok(t.burn);
  assert.equal(ally.burn, 0);
  t.y = 5;
  wait(36);
  assert.equal(first.life, 1);
  assert.ok(s.effects.includes(first));
  wait(1);
  assert.ok(!s.effects.includes(first));
  wait(12);
  assert.equal(t.taken, 2);
  assert.equal(c.dealt, 2);
  wait(80);
  b.y = 0;
  wait(6);
  assert.ok(!b.burn);
  assert.equal(s.shots.length, 0);
  const remaining = s.effects.filter((e) => e.type === "cinderPath");
  assert.ok(remaining.every((e) => e.x > 20));
  wait(76);
  assert.ok(!s.effects.some((e) => e.type === "cinderPath"));
});
test("Genki Dama tripled area matches the new visible boundary", () => {
  const r = 11 * Math.sqrt(3);
  const s = equip(start(3, [19, 1, 1, 1]));
  const [c, t, ally, b] = s.cats;
  c.ultimate = 0;
  c.x = -3;
  c.y = t.y = b.y = 0;
  t.x = r + 0.49;
  b.x = -r - 0.51;
  ally.x = 0;
  ally.y = 3;
  step(s, [[0, 0, 3, 0, 10], idle, idle, idle]);
  for (let i = 0; i < 300; i++) step(s, [idle, idle, idle, idle]);
  assert.equal(s.effects.find((e) => e.type === "spiritFall").size, r);
  for (let i = 0; i < 48; i++) step(s, [idle, idle, idle, idle]);
  assert.ok(t.taken > 100);
  assert.equal(b.taken, 0);
  assert.equal(ally.taken, 0);
});

test("golden ki concentrates the old boosted five shots into four even when the form expires in flight", () => {
  for (const id of [18, 19])
    for (const def of [0, 9, 16, 25]) {
      const plain = arenaDuel(id),
        gold = arenaDuel(id);
      for (const g of [plain, gold]) {
        const [c, t] = g.cats;
        t.def = def;
        if (g === gold) c.goldTime = 3;
        fireSlot(g, 0);
        advanceDuel(g, 40);
      }
      assert.equal(plain.cats[1].hits, 5);
      assert.equal(gold.cats[1].hits, 4);
      assert.equal(gold.cats[1].taken, Math.round(plain.cats[1].taken * 1.18));
    }
});

test("Both ninja attacks connect at the full 22 m acquisition range", () => {
  for (const id of [16, 17]) {
    const s = arenaDuel(id),
      [a, b] = s.cats;
    const range = 22;
    assert.equal(arenaSpell(id, 3).range, range);
    a.x = -range / 2;
    b.x = range / 2;
    fireSlot(s, 2, range);
    advanceDuel(s, 30);
    assert.ok(b.hits);
  }
});
function crossfire(left, right, slot, otherSlot, reverse) {
  const s = equip(start(0, reverse ? [right, left] : [left, right]));
  const i = Number(reverse),
    a = s.cats[i],
    b = s.cats[1 - i];
  Object.assign(a, { x: -7, y: 0 });
  Object.assign(b, { x: 7, y: 0 });
  const inputs = [
    [0, 0, 14, 0, slot === 3 ? 10 : kits[left][slot].code, 1 - i],
    [0, 0, -14, 0, otherSlot === 3 ? 10 : kits[right][otherSlot].code, i],
  ];
  step(s, reverse ? inputs.reverse() : inputs);
  let clash = false;
  for (let j = 0; j < 50; j++) {
    advanceDuel(s, 1);
    if (s.effects.some((e) => e.type === "clash")) clash = true;
  }
  return { a, b, clash, s };
}
test("Saruske M2 breaks every ranged projectile basic including fans, homing missiles and waves in either seat", () => {
  for (const id of [0, 1, 3, 4, 6, 8, 10, 11, 12, 14, 16, 17, 18, 19]) {
    for (const reverse of [false, true]) {
      const { a, b, clash } = crossfire(16, id, 1, 0, reverse);
      assert.ok(
        clash && a.taken === 0 && b.taken > 0,
        JSON.stringify({ id, reverse, clash, taken: a.taken, dealt: b.taken }),
      );
    }
  }
});
test("Matching skill shots cancel and snowball breaks a secondary shot", () => {
  for (const reverse of [false, true]) {
    const tie = crossfire(16, 18, 1, 1, reverse);
    assert.ok(tie.clash && !tie.a.taken && !tie.b.taken);
    const ice = crossfire(8, 16, 2, 1, reverse);
    assert.ok(
      ice.clash &&
        ice.s.shots.some((p) => p.type === "snowball") &&
        !ice.a.taken,
    );
  }
});
test("Every kit ranks M1 below M2 below E by slot", () => {
  for (const [id, kit] of kits.entries())
    assert.deepEqual(
      kit.map((k) => arenaSpell(id, k.code).clashRank),
      [1, 2, 3],
    );
});
test("Both projectile ultimates pierce E in either seat", () => {
  for (const id of [10, 16])
    for (const reverse of [true, false]) {
      const { a, b, clash, s } = crossfire(id, 8, 3, 2, reverse);
      assert.ok(
        clash && !a.taken && !s.shots.some((p) => p.type === "snowball"),
      );
      advanceDuel(s, 30);
      assert.ok(b.taken);
    }
});
test("Final Flash pierces cover while Kamehameha still stops at trees and walls", () => {
  for (const obstacle of ["tree", "wall"]) {
    for (const id of [18, 19]) {
      const s = arenaDuel(id),
        [c, t] = s.cats;
      c.x = -6;
      t.x = 6;
      if (obstacle === "tree") c.y = t.y = 16;
      else
        s.effects.push({
          type: "wall",
          x: 0,
          y: 0,
          angle: Math.PI / 2,
          size: 6,
          life: 350,
          total: 350,
          team: t.team,
          hp: 500,
          ids: [6],
        });
      step(s, [[0, 0, 12, 0, id === 18 ? 10 : 2], idle]);
      for (let j = 0; j < 65; j++) step(s, [[0, 0, 12, 0, 0, -2], idle]);
      assert.ok(id === 18 ? c.beamRange === 44 : c.beamRange < 12);
      assert.equal(t.hits > 0, id === 18);
    }
  }
});
test("Benedita resists control from preparation through the last pulse but takes damage", () => {
  const s = arenaDuel(18),
    [c, t] = s.cats;
  step(s, [[0, 0, 6, 0, 10], idle]);
  for (let j = 0; j < 198; j++) {
    assert.ok(superArmor(c));
    Object.assign(c, { stun: 10, freeze: 12, lift: 9, push: 8 });
    if (j === 30) Object.assign(c, { burn: 23, burnOwner: 1 });
    step(s, [idle, idle]);
    assert.equal(c.stun + c.freeze + c.lift + c.push, 0);
  }
  assert.equal(t.hits, 20);
  assert.equal(c.taken, 1);
  assert.ok(!superArmor(c));
});

test("Charged attacks pursue a running rival beyond the original lock range, even through a roll", () => {
  for (const id of [16, 17]) {
    for (const roll of [true, false]) {
      const s = arenaDuel(id),
        [a, b] = s.cats;
      a.x = -11;
      b.x = 11;
      for (let frame = 0; frame < 60; frame++) fireSlot(s, 2, 22);
      for (let frame = 0; frame < 85; frame++) {
        step(s, [idle, [1, 0, 1, 0, roll && frame === 3 ? rollCode : 0]]);
      }
      assert.ok(b.x > 11);
      assert.ok(a.x > 11);
      assert.equal(b.hits, id === 16 ? 1 : 6);
      assert.equal(a.ninjaDash, 0);
    }
  }
});
test("Ninjas route around a tree when their locked target changes direction", () => {
  for (const id of [16, 17]) {
    const s = arenaDuel(id),
      [a, b] = s.cats;
    a.x = -8;
    b.x = 8;
    a.y = b.y = 14;
    fireSlot(s, 2, 16);
    advanceDuel(s, 1);
    assert.ok(a.ninjaDash);
    b.y = 18;
    advanceDuel(s, 65);
    assert.equal(b.hits, id === 16 ? 1 : 6);
    assert.equal(a.ninjaDash, 0);
  }
});
test("Fuma follows the chosen seat through a turn and a roll without attaching to a closer enemy", () => {
  const s = equip(start(3, [17, 1, 9, 4]));
  const [c, near, ally, t] = s.cats;
  s.cats.forEach((p, i) =>
    Object.assign(p, { x: [-9, -6, 0, 7][i], y: i === 2 ? -5 : 0 }),
  );
  step(s, [[0, 0, 16, 0, 2, 3], idle, idle, idle]);
  assert.equal(s.shots[0].target, 3);
  for (let j = 0; j < 100; j++)
    step(s, [idle, idle, idle, j === 10 ? [0, 1, 0, 1, rollCode] : idle]);
  assert.ok(t.y > 5);
  assert.equal(near.taken, 0);
  assert.equal(ally.taken, 0);
  assert.ok(t.hits >= 6 && t.bleed);
});
test("Fuma requires a visible enemy and never spends cooldown on an invalid target", () => {
  const s = arenaDuel(17),
    [c, t] = s.cats;
  c.y = t.y = 16;
  fireSlot(s, 1);
  assert.equal(c.slots[1].lock, 0);
  assert.equal(s.shots.length, 0);
});
