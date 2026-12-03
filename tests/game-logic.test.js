import test from "node:test";
import assert from "node:assert/strict";
import { clamp, formatTime, safeZoneRadius, distance2D } from "../src/game-logic.js";

test("clamp keeps values inside inclusive bounds", () => {
  assert.equal(clamp(4, 0, 3), 3);
  assert.equal(clamp(-2, 0, 3), 0);
  assert.equal(clamp(2, 0, 3), 2);
});
test("timer formatting rounds up and never goes negative", () => {
  assert.equal(formatTime(180), "03:00");
  assert.equal(formatTime(59.1), "01:00");
  assert.equal(formatTime(-4), "00:00");
});
test("safe zone shrinks smoothly and clamps at its endpoints", () => {
  assert.equal(safeZoneRadius(0), 46);
  assert.equal(safeZoneRadius(180), 13);
  assert.equal(safeZoneRadius(400), 13);
  assert.equal(safeZoneRadius(-5), 46);
});
test("2D distance ignores height and returns Euclidean distance", () => {
  assert.equal(distance2D({x:0,z:0},{x:3,z:4}), 5);
});
