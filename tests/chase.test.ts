import test from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../src/course.ts";
import { Run, step } from "../src/game.ts";

function openRun() {
  const run = new Run(seeded(314));
  run.phase = "running";
  run.distance = 100;
  run.rows.length = 0;
  run.patches.length = 0;
  run.events.length = 0;
  run.wait = Infinity;
  return run;
}

function until(run: Run, predicate: () => boolean) {
  for (let frame = 0; frame < 2 / step && !predicate(); frame++) run.tick();
  assert.ok(predicate(), "encounter did not resolve within two seconds");
}

function advance(run: Run, seconds: number) {
  for (let frame = 0; frame < Math.round(seconds / step); frame++) run.tick();
}

function offer(run: Run, kind: (typeof run.events)[number]["kind"], lane: -1 | 0 | 1 = 0, distance = 1) {
  const event: (typeof run.events)[number] = {
    kind,
    at: run.distance + distance,
    lane,
    resolved: false,
  };
  run.events.push(event);
  return event;
}

test("scooter steers Jessie once toward the courier's lane and can be dodged before impact", () => {
  for (const dodge of [false, true]) {
    const run = openRun();
    const event = offer(run, "scooter", 1, 21);
    run.tick();
    assert.equal(run.lane, 1);
    const targetLane = event.targetLane;
    assert.equal(targetLane, 1);
    if (dodge) run.act("left");
    advance(run, 2.1);
    assert.equal(event.resolved, true);
    assert.equal(event.targetLane, targetLane);
    assert.equal(run.lane, dodge ? 0 : 1);
    assert.equal(run.phase, dodge ? "running" : "caught");
  }
});

test("five center-lane salo pickups unlock one cleanup only when Slavik is close", () => {
  const run = openRun();
  run.act("right");
  advance(run, 0.25);
  offer(run, "salo");
  advance(run, 0.2);
  assert.equal(run.salo, 0, "truck lanes do not count as pickups");
  assert.ok(run.danger > 0, "the truck lane hits Jessie");
  run.danger = 0;
  run.act("left");
  advance(run, 0.25);
  for (let count = 1; count <= 5; count++) {
    offer(run, "salo");
    advance(run, 0.2);
    assert.equal(run.salo, count);
  }
  assert.equal(run.canPoop, false);
  run.act("poop");
  assert.equal(run.salo, 5);
  run.danger = 500;
  advance(run, 0.75);
  assert.equal(run.canPoop, true);
  run.act("poop");
  assert.equal(run.salo, 0);
  assert.ok(run.cleanup > 0);
  assert.equal(run.canPoop, false);
  const closeGap = run.gap;
  advance(run, 1);
  assert.ok(run.gap > closeGap, "cleanup lets Jessie pull away");
});

test("ball offer expires after three active seconds and activation gives seven seconds of armor", () => {
  const missed = openRun();
  offer(missed, "ball");
  until(missed, () => missed.ballOffer > 0);
  advance(missed, 3);
  assert.equal(missed.ballOffer, 0);
  missed.act("ball");
  assert.equal(missed.ballBoost, 0);

  const run = openRun();
  offer(run, "ball");
  until(run, () => run.ballOffer > 0);
  assert.equal(run.ballOffer, 3 / step);
  run.phase = "paused";
  const pausedDistance = run.distance;
  advance(run, 4);
  run.act("ball");
  assert.equal(run.distance, pausedDistance);
  assert.equal(run.ballOffer, 3 / step);
  assert.equal(run.ballBoost, 0);
  run.phase = "running";
  const regularSpeed = run.speedFactor;
  run.act("ball");
  assert.ok(run.ballLaunch);
  assert.equal(run.ballOffer, 0);
  assert.equal(run.ballBoost, 7 / step);
  assert.ok(run.speedFactor > regularSpeed);
  run.act("ball");
  assert.equal(run.ballBoost, 7 / step);

  run.rows.push({
    ...new Run().rows[0],
    at: run.distance + 2,
    items: [{ kind: "tall", lane: 0 }],
  });
  advance(run, 0.4);
  assert.equal(run.danger, 0);
  assert.equal(run.phase, "running");
  advance(run, 6.6);
  assert.equal(run.ballBoost, 0);
  assert.equal(run.speedFactor, regularSpeed);
});

test("dried fish sends Slavik behind Jessie for ten active seconds", () => {
  const run = openRun();
  run.danger = 500;
  offer(run, "fish");
  until(run, () => run.fishPause > 0);
  assert.equal(run.fishPause, 10 / step);
  const originalGap = run.gap;
  advance(run, 1.5);
  assert.ok(run.gap > originalGap);
  const remaining = run.fishPause;
  run.phase = "paused";
  advance(run, 12);
  assert.equal(run.fishPause, remaining);
  run.phase = "running";
  advance(run, 8.5);
  assert.equal(run.fishPause, 0);
  const distantGap = run.gap;
  advance(run, 2);
  assert.ok(run.gap < distantGap, "Slavik returns after eating");
});

test("a fresh run has no chase actions, armor or status carried over", () => {
  const run = new Run(seeded(1));
  assert.equal(run.phase, "ready");
  assert.equal(run.salo, 0);
  assert.equal(run.cleanup, 0);
  assert.equal(run.fishPause, 0);
  assert.equal(run.ballOffer, 0);
  assert.equal(run.ballBoost, 0);
  assert.equal(run.ballLaunch, undefined);
});

test("fish and ball remain usable during cleanup and expire independently", () => {
  const run = openRun();
  run.salo = 5;
  run.danger = 500;
  run.act("poop");
  assert.ok(run.cleanup);
  offer(run, "ball");
  until(run, () => run.ballOffer > 0);
  run.act("ball");
  offer(run, "fish");
  until(run, () => run.fishPause > 0);
  assert.ok(run.cleanup && run.fishPause && run.ballBoost);
  assert.equal(run.canPoop, false);
  advance(run, 4);
  assert.equal(run.cleanup, 0);
  assert.ok(run.ballBoost && run.fishPause);
  advance(run, 3);
  assert.equal(run.ballBoost, 0);
  assert.ok(run.fishPause);
  advance(run, 3);
  assert.equal(run.fishPause, 0);
});
