import test from "node:test";
import assert from "node:assert/strict";
import { bearing, aimScore, cameraAnchor } from "./touch.js";
import { leadTarget, arenaSpell } from "./sim.js";
test("Mobile stick has a dead zone and eight network-safe movement directions", () => {
  assert.deepEqual(bearing(3, -4), [0, 0]);
  const angles = new Set();
  for (let deg = 0; deg < 360; deg++) {
    const a = (deg * Math.PI) / 180;
    const v = bearing(Math.cos(a) * 40, Math.sin(a) * 40);
    assert.ok(v.every((n) => Number.isInteger(n) && Math.abs(n) <= 1));
    angles.add(v.join(","));
  }
  assert.equal(angles.size, 8);
  assert.deepEqual(bearing(32, -29), [1, -1]);
});
test("Tap chooses the closest rival and drag favors the intended lane without turning shots around", () => {
  const origin = [150, 200],
    near = [175, 250],
    far = [320, 201];
  const score = (target, point, d) => aimScore(origin, target, point, false, d);
  assert.ok(score(near, null, 3) < score(far, null, 10));
  assert.ok(score(near, [290, 196], 3) > score(far, [290, 196], 10));
  assert.equal(score(far, [50, 200], 10), Infinity);
  assert.equal(score(far, [150, 165], 10), Infinity);
  assert.equal(aimScore(origin, far, [20, 100], true, 10), Infinity);
});
test("Touch lead follows strafing on waves and shots, skips teleports and keeps desktop lead unchanged", () => {
  const c = { x: 0, y: 0, skin: 0, fixed: true },
    t = { x: 12, y: 0 },
    prev = { x: 12, y: -0.12 };
  const wave = arenaSpell(0, 3);
  assert.deepEqual(leadTarget(c, t, prev, wave), t);
  for (const p of [
    wave,
    arenaSpell(16, 2),
    arenaSpell(1, 1),
    arenaSpell(8, 1),
  ]) {
    const aim = leadTarget(c, t, prev, p, true);
    assert.ok(aim.y > 1.2 && aim.y <= 2.5);
    assert.deepEqual(leadTarget(c, t, { x: 4, y: 0 }, p, true), t);
  }
});

test("Touch camera holds through footwork, tracks long runs and stays put on reversal", () => {
  let anchor;
  const positions = [-5, -3, -6, -2, 0, 2, 1, -4, -6].map(
    (x) => (anchor = cameraAnchor(anchor, x, 3)),
  );
  assert.deepEqual(positions, [-5, -5, -5, -5, -3, -1, -1, -1, -3]);
});
