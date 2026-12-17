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
test("clamp lanes, change in air, fast land, slide and pause", () => {
  const r = start();
  r.act("jump");
  r.act("left");
  r.act("left");
  advance(r, 0.25);
  assert.equal(r.x, -1);
  assert.ok(r.y > 1);
  r.act("slide");
  advance(r, 0.2);
  assert.equal(r.y, 0);
  r.act("slide");
  r.act("jump");
  r.phase = "paused";
  const state = JSON.stringify(r);
  advance(r, 1);
  assert.equal(JSON.stringify(r), state);
  r.phase = "running";
  advance(r, 0.6);
  assert.equal(r.sliding, 0);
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
function steer(r: Run, seconds: number) {
  for (let t = 0; t < Math.round(seconds / step); t++) {
    if (r.carry) {
      const gate = r.sprint.find(
        (row) => !row.skipped && row.at > r.distance - 1.6,
      );
      const lane =
        gate && [-1, 0, 1].find((l) => !gate.items.some((i) => i.lane === l));
      if (lane !== undefined && lane !== r.lane && r.x === r.lane)
        r.act(lane < r.lane ? "left" : "right");
    }
    r.tick();
  }
}
test("carry covers 60 m with three steerable gates and hands control back", () => {
  const r = start();
  r.wait = 1;
  r.danger = 25;
  advance(r, step);
  const before = r.distance;
  assert.equal(r.sprint.filter((row) => !row.skipped).length, 3);
  r.act("jump");
  assert.equal(r.velocity, 0);
  steer(r, 4);
  assert.equal(r.carry, 0);
  assert.ok(Math.abs(r.distance - before - 60) < 1e-6);
  assert.equal(r.danger, 0);
  assert.ok(r.rows.every((row) => row.skipped || row.at - r.distance >= 20));
  r.act("jump");
  advance(r, 0.25);
  assert.ok(r.y > 0);
});
test("missing Anya starts another interval without penalty", () => {
  const r = start();
  r.wait = 1;
  r.anyaLane = -1;
  r.tick();
  assert.equal(r.carry, 0);
  assert.equal(r.wait * step, 50);
});

test("finish the introductory stretch without a hit", () => {
  const r = start();
  r.anyaLane = -1;
  const rows = r.rows.slice();
  for (let lap = 0; lap < 1; lap++) {
    const actions = [
      [2.15, "jump"],
      [5.35, "jump"],
      [7, "right"],
      [13.95, "jump"],
    ] as const;
    let time = 0;
    for (const [at, action] of actions) {
      advance(r, at - time);
      assert.equal(r.danger, 0);
      r.act(action);
      time = at;
    }
    while (r.distance < 300 && r.phase === "running") r.tick();
    assert.equal(r.phase, "running");
    assert.ok(r.distance >= 300 && r.distance < 300.2);
    assert.ok(r.rows.every((row, i) => row === rows[i] && !row.hit));
  }
});
test("early landing and late launch clip the log, a centred jump clears it", () => {
  for (const [launch, hit] of [
    [1.86, true],
    [2.12, false],
    [2.4, true],
  ] as const) {
    const r = start();
    advance(r, launch);
    r.act("jump");
    advance(r, 2.7 - launch);
    assert.equal(r.rows[0].hit, hit);
    assert.equal(r.phase, "running");
  }
});
test("actual lateral position matters when changing lanes in midair at a tall bush", () => {
  for (const [time, hit] of [
    [8.5, false],
    [8.68, true],
  ] as const) {
    const r = start();
    r.distance = 83;
    r.act("jump");
    advance(r, time - 8.3);
    r.act("left");
    advance(r, 9 - time);
    assert.equal(r.rows[2].hit, hit);
  }
});
test("prolonged contact across adjacent bushes only counts once", () => {
  const r = start();
  r.distance = 170;
  advance(r, 0.06);
  const remaining = r.danger;
  assert.ok(remaining > 0);
  r.act("right");
  advance(r, 0.2);
  assert.equal(r.phase, "running");
  assert.equal(r.danger, remaining - 24);
});

test("earliest scheduled encounter reserves a full carry and a safe exit across the loop", () => {
  const r = new Run(() => 0);
  r.phase = "running";
  r.distance = 300;
  r.wait -= 30 / step;
  r.act("left");
  advance(r, 5);
  assert.equal(r.carry, 4 / step);
  steer(r, 6);
  assert.equal(r.carry, 0);
  assert.equal(r.phase, "running");
  assert.equal(r.danger, 0);
  assert.ok(Math.abs(r.distance - 430) < 1e-6);
  assert.equal(r.rows[4].skipped, false);
});

test("only sliding on a patch counts, at most once per lap", () => {
  const r = start();
  advance(r, 1.4);
  assert.equal(r.charges, 0);
  const s = start();
  s.act("left");
  advance(s, 1);
  s.act("slide");
  advance(s, 0.4);
  assert.equal(s.mudSlides, 0);
  const t = new Run(() => 0.35);
  t.phase = "running";
  advance(t, 1);
  t.act("slide");
  advance(t, 0.4);
  assert.equal(t.mudSlides, 1);
  assert.equal(t.charges, 1);
  advance(t, 2);
  t.distance = t.patches[0].at - 2;
  t.x = t.lane = t.patches[0].lane;
  t.act("slide");
  advance(t, 0.8);
  assert.equal(t.mudSlides, 2);
  assert.equal(t.charges, 2);
});
test("centre detour allows a slide before the log, right lane stays clear", () => {
  for (const detour of [false, true]) {
    const r = start();
    r.distance = 94;
    if (!detour) r.act("right");
    advance(r, 0.6);
    if (detour) r.act("slide");
    advance(r, 1.15);
    if (detour) r.act("jump");
    advance(r, 0.6);
    assert.equal(r.danger, 0);
    assert.equal(r.charges, Number(detour));
  }
});
test("full shield cannot stack and absorbs one hit before pursuit penalty", () => {
  const r = start();
  r.charges = 3;
  advance(r, 1);
  r.act("slide");
  advance(r, 0.5);
  assert.equal(r.charges, 3);
  assert.equal(r.mudSlides, 1);
  r.danger = 300;
  advance(r, 1.1);
  assert.equal(r.phase, "running");
  assert.equal(r.danger, 168);
  assert.equal(r.charges, 0);
  assert.ok(r.shieldBreak > 0);
  advance(r, 3.2);
  assert.equal(r.danger > 0, true);
  assert.equal(r.phase, "running");
  advance(r, 3.2);
  assert.equal(r.phase, "caught");
  const fresh = start();
  assert.equal(
    fresh.charges + fresh.mudSlides + fresh.shieldBreak + fresh.splash,
    0,
  );
});
test("Anya preserves charge and prevents pickups while carrying", () => {
  const r = start();
  r.charges = 2;
  r.wait = 1;
  r.tick();
  r.act("slide");
  steer(r, 4);
  assert.equal(r.charges, 2);
  assert.equal(r.mudSlides, 0);
});
test("slide stays grounded, holds a low pose and releases", () => {
  const r = start();
  r.act("slide");
  advance(r, 0.16);
  assert.equal(r.slideDepth, 1);
  assert.equal(r.y, 0);
  r.act("slide");
  advance(r, 0.4);
  assert.equal(r.slideDepth, 0);
  assert.ok(r.distance > 5);
});
test("a bone in every lane lifts Jessie over the full-width pile and lands safely", () => {
  for (const lane of [-1, 0, 1]) {
    const r = start();
    r.distance = 154;
    r.x = r.lane = lane;
    advance(r, 0.3);
    assert.ok(r.flying);
    r.act(lane === 1 ? "left" : "right");
    r.act("slide");
    advance(r, 1.4);
    assert.ok(r.y > 2.65);
    assert.notEqual(r.x, lane);
    assert.equal(r.danger, 0);
    advance(r, 3);
    assert.ok(r.flying);
    advance(r, 5.3);
    assert.equal(r.y, 0);
    assert.equal(r.flying, false);
  }
});
test("air pickups stack points and speed, freeze on pause and expire", () => {
  const r = start();
  r.distance = 154;
  r.x = r.lane = -1;
  advance(r, 1.6);
  assert.equal(r.snacks, 3);
  assert.equal(r.multiplier, 4);
  const left = r.rainbow;
  r.phase = "paused";
  advance(r, 5);
  assert.equal(r.rainbow, left);
  r.phase = "running";
  for (const action of [
    "right",
    "left",
    "right",
    "right",
    "left",
    "left",
  ] as const) {
    r.act(action);
    advance(r, 0.96);
  }
  assert.equal(r.snacks, 21);
  assert.equal(r.multiplier, 5);
  assert.equal(r.danger, 0);
  r.act("right");
  advance(r, 2.4);
  r.act("jump");
  advance(r, 1.7);
  assert.equal(r.speedFactor, 1);
  assert.equal(r.multiplier, 1);
  assert.ok(r.points > 130);
});
test("pond slows once without costing the shield, jumping avoids it", () => {
  for (const jump of [false, true]) {
    const r = start();
    r.x = r.lane = 1;
    r.charges = 3;
    advance(r, 2.14);
    if (jump) r.act("jump");
    advance(r, 0.71);
    assert.equal(r.slow > 0, !jump);
    assert.equal(r.speedFactor, jump ? 1 : 0.6);
    assert.ok(r.shielded);
    advance(r, 1.6);
    assert.equal(r.speedFactor, 1);
    assert.equal(r.danger, 0);
  }
});
test("monster blocks takeoff and forces an open lane even with protection", () => {
  for (const protectedRun of [false, true]) {
    const r = start();
    r.distance = 84.6;
    if (protectedRun) r.charges = 3;
    r.act("jump");
    advance(r, 0.38);
    assert.ok(r.fleeing);
    r.act("right");
    advance(r, 0.25);
    assert.equal(r.x, -1);
    assert.equal(r.danger > 0, !protectedRun);
    assert.equal(r.charges, 0);
  }
});
test("a ground pickup gives a single capped boost and never increases the metre count by the score multiplier", () => {
  const r = start();
  r.x = r.lane = -1;
  r.distance = 44;
  r.multiplier = 5;
  r.rainbow = 10;
  advance(r, 0.4);
  assert.equal(r.snacks, 1);
  assert.equal(r.multiplier, 5);
  assert.ok(Math.abs(r.distance - 49) < 1e-6);
  assert.ok(Math.abs(r.points - 25) < 1e-6);
});

test("daily letters retry on misses, pause, complete once and reset", () => {
  const r = start();
  advance(r, 0.2);
  assert.equal(r.hunt.at, 36);
  const word = r.hunt.word;
  r.distance = 37;
  r.tick();
  assert.equal(r.hunt.count, 0);
  assert.ok(r.hunt.at > 37);
  for (let i = 0; i < word.length; i++) {
    // Isolate collection from flight and encounters when advancing the test clock.
    r.rows.forEach((row) => (row.skipped = true));
    r.distance = r.hunt.at - 0.1;
    r.x = r.lane = r.hunt.lane;
    const before = r.points;
    r.phase = "paused";
    r.tick();
    assert.equal(r.hunt.count, i);
    r.phase = "running";
    r.tick();
    assert.equal(r.hunt.count, i + 1);
    assert.equal(
      Math.floor(r.points - before),
      i === word.length - 1 ? 1000 : 0,
    );
    if (i < word.length - 1) {
      const gate = { ...r.rows[0], at: r.distance + 80, skipped: false };
      r.hunt.update([gate], r.distance + 25, 0, 0, false);
      assert.ok(r.hunt.at);
    }
  }
  r.tick();
  assert.equal(r.hunt.at, 0);
  assert.equal(start().hunt.count, 0);
});

test("fig warning shows a double move when the next lane is blocked", () => {
  const r = start();
  r.distance = 98;
  r.lane = r.x = -1;
  assert.match(r.monsterWarning, /→→/);
  r.act("right");
  r.act("right");
  assert.equal(r.monsterWarning, "");
  advance(r, 2);
  assert.equal(r.danger, 0);
  assert.equal(r.fright, 0);
  const hit = start();
  hit.distance = 114;
  hit.x = hit.lane = -1;
  advance(hit, 0.3);
  assert.ok(hit.fright);
  assert.equal(hit.x, 1);
  assert.ok(hit.danger);
});

test("late carry has four gates and ignoring the route costs the run", () => {
  for (const steerable of [false, true]) {
    const r = new Run(() => 0.5, true);
    r.phase = "running";
    r.wait = 1;
    r.tick();
    assert.equal(r.sprint.filter((row) => !row.skipped).length, 4);
    if (steerable) steer(r, 4);
    else advance(r, 4);
    assert.equal(r.phase, steerable ? "running" : "caught");
  }
});
