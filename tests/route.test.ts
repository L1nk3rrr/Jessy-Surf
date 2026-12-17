import test from "node:test";
import assert from "node:assert/strict";
import {
  boardwalkHeight,
  createCourse,
  seeded,
  touches,
  treats,
  type Row,
} from "../src/course.ts";
import { Run, step } from "../src/game.ts";

function fixture(distance: number, lane: number) {
  const run = new Run(seeded(21));
  run.phase = "running";
  run.distance = distance;
  run.x = run.lane = lane;
  run.rows.forEach((row) => (row.skipped = true));
  const row = run.rows[0];
  Object.assign(row, {
    at: 100,
    items: [],
    section: { kind: "fence", lane: -1, start: -12, end: 12, width: 2 },
    skipped: false,
  });
  return { run, row };
}

function advance(run: Run, seconds: number) {
  for (let i = 0; i < Math.round(seconds / step); i++) run.tick();
}

test("fence footprint includes both ends and rejects jump, slide and adjacent lanes", () => {
  const { row } = fixture(85, -1);
  for (const at of [88, 100, 112]) {
    assert.ok(touches(row, at, -1, 0));
    assert.ok(touches(row, at, -1, 1.65));
    assert.ok(touches(row, at, -1, 0, 1));
    for (const lane of [0, 1]) assert.equal(touches(row, at, lane, 0), false);
  }
  assert.equal(touches(row, 87, -1, 0), false);
  assert.equal(touches(row, 113, -1, 0), false);
});

test("late fence entry hits once, while flight and shields retain precedence", () => {
  for (const protection of ["none", "shield", "flight"]) {
    const { run, row } = fixture(108, 0);
    if (protection === "shield") run.charges = 3;
    if (protection === "flight") run.activeBone = { at: 92, end: 160, lane: 0, used: true, eaten: 0 };
    run.act("left");
    advance(run, 0.6);
    assert.equal(run.phase, "running");
    assert.equal(row.hit, protection !== "flight");
    assert.equal(run.danger > 0, protection === "none");
    assert.equal(run.charges, 0);
    assert.equal(run.shieldBreak > 0, protection === "shield");
  }
});

test("fence reward line pays once per pickup and keeps the bypass open", () => {
  const { run, row } = fixture(85, 0);
  const trail = treats(row);
  assert.ok(trail.length >= 2);
  assert.ok(
    trail.every(({ lane, offset }) => lane === 0 && offset >= -12 && offset <= 12),
  );
  advance(run, 4);
  assert.equal(run.snacks, trail.length);
  assert.equal(run.danger, 0);
  assert.equal(row.hit, false);
});

function route(seed: number) {
  const run = new Run(seeded(seed), true);
  run.phase = "running";
  const seen = new Map<number, NonNullable<Row["section"]>>();
  while (run.distance < 10_000) {
    for (const row of run.rows) {
      if (row.section) seen.set(row.at, { ...row.section });
    }
    run.tick();
    if (run.phase === "caught") {
      run.phase = "running";
      run.danger = 0;
    }
  }
  return seen;
}

test("seeded sections recur, are reproducible and never overlap", () => {
  const first = route(21);
  assert.deepEqual(first, route(21));
  assert.notDeepEqual(first, route(22));
  for (const kind of ["fence", "boardwalk"]) {
    assert.ok([...first.values()].filter((section) => section.kind === kind).length >= 2);
  }
  const ordered = [...first].sort(([a], [b]) => a - b);
  for (const [i, [at, section]] of ordered.entries()) {
    assert.ok(at > 278);
    assert.ok([-1, 1].includes(section.lane));
    assert.ok(section.start < section.end);
    if (i) {
      const [previousAt, previous] = ordered[i - 1];
      assert.ok(previousAt + previous.end < at + section.start);
    }
  }
  assert.ok(createCourse().every((row) => !row.section));
});

function boardwalk(distance: number, lane: number) {
  const { run, row } = fixture(distance, lane);
  const section = {
    kind: "boardwalk" as const,
    lane: -1 as const,
    start: -12,
    end: 12,
    width: 1.92,
    ramp: 6,
    height: 1.9,
  };
  row.section = section;
  return { run, row, section };
}

test("boardwalk follows both ramps, collects each deck reward and recycles after the tail", () => {
  const { run, row, section } = boardwalk(85, -1);
  while (run.distance < 119) {
    run.tick();
    const expected = boardwalkHeight(section, run.distance - row.at);
    assert.ok(
      Math.abs(run.y - expected) < 1e-8,
      "height " + run.y + " at " + run.distance + ", expected " + expected,
    );
    assert.equal(run.groundHeight, run.y);
    assert.equal(row.section, section);
  }
  assert.equal(run.y, 0);
  assert.equal(run.snacks, treats(row).length);
  assert.equal(run.danger, 0);
  advance(run, 0.3);
  assert.notEqual(row.section, section);
  const restart = new Run(seeded(21));
  assert.equal(restart.groundHeight, 0);
  assert.equal(restart.snacks, 0);
  assert.ok(restart.rows.every((item) => !item.section));
});

test("lateral entry below a high deck neither lifts the player nor pays its rewards", () => {
  const { run } = boardwalk(96, 0);
  run.act("left");
  advance(run, 1);
  assert.equal(run.x, -1);
  assert.equal(run.y, 0);
  assert.equal(run.snacks, 0);
  assert.equal(run.danger, 0);
});

test("a deck jump lands on the deck and lateral departure falls to the trail", () => {
  const { run, section } = boardwalk(85, -1);
  advance(run, 1);
  assert.equal(run.y, section.height);
  run.act("jump");
  advance(run, 0.25);
  assert.ok(run.y > section.height + 1);
  advance(run, 0.6);
  assert.equal(run.y, section.height);
  run.act("right");
  advance(run, 0.15);
  assert.ok(run.y > 0 && run.y < section.height);
  advance(run, 0.45);
  assert.equal(run.groundHeight, 0);
  assert.equal(run.y, 0);
});

test("Anya follows the boardwalk ramps and flight leaves the deck available", () => {
  for (const mode of ["carry", "flight"]) {
    const { run, row, section } = boardwalk(85, -1);
    if (mode === "carry") run.carry = Math.round(2 / step);
    else run.activeBone = { at: 70, end: 180, lane: -1, used: true, eaten: 0 };
    advance(run, 1.25);
    assert.equal(run.snacks, mode === "carry" ? treats(row).length : 0);
    assert.equal(run.groundHeight, mode === "carry" ? section.height : 0);
    assert.equal(run.danger, 0);
    assert.equal(row.skipped, false);
  }
});
