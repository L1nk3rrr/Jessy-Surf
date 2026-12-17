import test from "node:test";
import assert from "node:assert/strict";
import { boneTrail, createCourse, seeded, type Bone } from "../src/course.ts";
import { Run, step } from "../src/game.ts";

function openRun(lane = 0) {
  const run = new Run(seeded(314));
  run.phase = "running";
  run.distance = 100;
  run.x = run.lane = lane;
  run.rows.length = 0;
  run.patches.length = 0;
  return run;
}

function advance(run: Run, seconds: number) {
  for (let frame = 0; frame < Math.round(seconds / step); frame++) run.tick();
}

function until(run: Run, distance: number) {
  for (let frame = 0; frame < 20 / step && run.distance < distance; frame++) run.tick();
  assert.ok(run.distance >= distance, "stopped at " + run.distance + " m");
}

function obstacle(run: Run, at: number, kind: "log" | "beam" | "tall") {
  const row = { ...createCourse()[0], at, items: [{ kind, lane: 0 as const }] };
  run.rows.push(row);
  return row;
}

test("Anya is optional in one lane and misses preserve upcoming obstacles", () => {
  const run = openRun(-1);
  Object.assign(run, { plannedAnya: { at: 103, lane: 0 } });
  const row = obstacle(run, 118, "log");
  until(run, 111);
  assert.equal(run.carry, 0);
  assert.equal(run.danger, 0);
  assert.equal(row.skipped, false);
  run.act("right");
  until(run, 119.5);
  assert.equal(row.hit, true, "missed detour leaves the normal log");
});

test("Anya's four-second carry accelerates and keeps ordinary jump and slide gates", () => {
  for (const react of [false, true]) {
    const run = openRun();
    Object.assign(run, { plannedAnya: { at: 103, lane: 0 } });
    const log = obstacle(run, 120, "log");
    const beam = obstacle(run, 138, "beam");
    until(run, 103);
    assert.ok(run.carry);
    const before = run.distance;
    advance(run, 0.25);
    assert.ok(Math.abs(run.distance - before - 3.75) < 1e-8);
    until(run, 114.2);
    if (react) run.act("jump");
    until(run, 121.5);
    assert.equal(log.hit, !react);
    until(run, 134.2);
    if (react) run.act("slide");
    if (react) {
      until(run, 161);
      assert.equal(beam.hit, false);
      assert.equal(run.carry > 0, true);
      until(run, 164);
      assert.equal(run.carry, 0);
      assert.equal(run.danger, 0);
    } else {
      advance(run, 0.5);
      assert.equal(beam.hit, true);
      assert.equal(run.phase, "caught");
    }
    assert.equal(log.skipped, false);
    assert.equal(beam.skipped, false);
  }
});

test("a bone only takes off from one lane and leaves the obstacle route intact", () => {
  for (const take of [false, true]) {
    const run = openRun(take ? -1 : 0);
    const bone: Bone = { at: 103, lane: -1, end: 173, used: false, eaten: 0 };
    run.bones.push(bone);
    const gate = obstacle(run, 123, "tall");
    const landingGate = obstacle(run, 190, "log");
    until(run, 105);
    assert.equal(run.flying, take);
    assert.equal(bone.used, true);
    if (take) {
      const firstSnack = boneTrail(bone)[0];
      until(run, firstSnack.at + 0.5);
      assert.ok(run.snacks > 0);
      assert.ok(run.rainbow);
      run.phase = "paused";
      const before = run.distance;
      const rainbow = run.rainbow;
      advance(run, 4);
      assert.equal(run.distance, before);
      assert.equal(run.rainbow, rainbow);
      run.phase = "running";
      run.act("right");
      until(run, 125);
      assert.ok(run.y > 3);
    } else {
      // Grounded bypass around the very same obstacle.
      run.act("left");
      until(run, 125);
      assert.equal(run.y, 0);
      assert.equal(bone.eaten, 0);
      run.act("right");
    }
    assert.equal(gate.hit, false);
    assert.equal(gate.skipped, false);
    until(run, 175);
    assert.equal(run.flying, false);
    assert.equal(run.y, 0);
    assert.equal(run.groundHeight, 0);
    assert.equal(landingGate.skipped, false);
    until(run, 192);
    assert.equal(landingGate.hit, true, "the first post-landing gate still collides");
  }
});

test("the ball remains clickable while Anya carries and armor survives her release", () => {
  const run = openRun();
  run.carry = Math.round(1 / step);
  run.events.push({ kind: "ball", lane: 0, at: run.distance + 1.5, resolved: false });
  advance(run, 0.1);
  assert.ok(run.ballOffer > 0);
  assert.ok(run.carry > 0);
  run.act("ball");
  assert.ok(run.ballLaunch);
  assert.equal(run.ballBoost, Math.round(7 / step));
  const before = run.distance;
  advance(run, 0.2);
  assert.ok(Math.abs(run.distance - before - 3) < 1e-8, "running boosts do not stack");
  advance(run, 0.7);
  assert.equal(run.carry, 0);
  assert.ok(run.shielded);
  advance(run, 6.1);
  assert.equal(run.ballBoost, 0);
});
