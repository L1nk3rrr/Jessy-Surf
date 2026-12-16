import test from "node:test";
import assert from "node:assert/strict";
import { Run, step } from "../src/game.ts";
function start() {
  const run = new Run(() => 0.5);
  run.phase = "running";
  return run;
}
function advance(run: Run, seconds: number) {
  for (let i = 0; i < Math.round(seconds / step); i++) run.tick();
}
test("clamp lanes, change in air, fast land, roll and pause", () => {
  const r = start();
  r.act("jump");
  r.act("left");
  r.act("left");
  advance(r, 0.25);
  assert.equal(r.x, -1);
  assert.ok(r.y > 1);
  r.act("roll");
  advance(r, 0.2);
  assert.equal(r.y, 0);
  r.act("roll");
  r.act("jump");
  r.phase = "paused";
  const state = JSON.stringify(r);
  advance(r, 1);
  assert.equal(JSON.stringify(r), state);
  r.phase = "running";
  advance(r, 0.6);
  assert.equal(r.rolling, 0);
  assert.equal(r.y, 0);
});
test("two hits end the run, one expires", () => {
  const r = start();
  advance(r, 2.9);
  assert.ok(r.gap < 3);
  advance(r, 3);
  assert.equal(r.phase, "caught");
  const s = start();
  advance(s, 3);
  s.act("right");
  advance(s, 5.5);
  assert.equal(s.danger, 0);
  assert.equal(s.gap, 3.2);
});
test("jump clears a hurdle", () => {
  const r = start();
  advance(r, 2.2);
  r.act("jump");
  advance(r, 0.5);
  assert.equal(r.danger, 0);
});
test("carry covers 60 m, clears pursuit and locks input until safe release", () => {
  const r = start();
  r.wait = 1;
  r.danger = 25;
  advance(r, step);
  const before = r.distance;
  r.act("right");
  r.act("jump");
  advance(r, 4);
  assert.equal(r.carry, 0);
  assert.ok(Math.abs(r.distance - before - 60) < 1e-6);
  assert.equal(r.x + r.y + r.danger, 0);
  assert.ok(r.barrier - r.distance >= 20);
  r.act("left");
  advance(r, 0.25);
  assert.equal(r.x, -1);
});
test("missing Anya starts another interval without penalty", () => {
  const r = start();
  r.wait = 1;
  r.anyaLane = -1;
  r.tick();
  assert.equal(r.carry, 0);
  assert.equal(r.wait * step, 50);
});
