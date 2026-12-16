import test from "node:test";
import assert from "node:assert/strict";
import { Trail, createCourse, seeded, exits } from "../src/course.ts";
import { Run, step } from "../src/game.ts";

test("1,000 seeds keep routes open across speed tiers", () => {
  for (let seed = 0; seed < 1000; seed++) {
    const random = seeded(seed),
      trail = new Trail(),
      row = createCourse()[0];
    let lanes = [0];
    for (let i = 0; i < 100; i++) {
      const before = trail.last;
      trail.next(row, random);
      lanes = exits(row, lanes, (row.at - before - 2) / [10, 13, 16][i % 3]);
      assert.ok(lanes.length, "seed " + seed + " row " + i);
    }
  }
});
test("ten minutes at real simulation cadence with fixed pools", () => {
  const r = new Run(seeded(123));
  r.phase = "running";
  const pool = new Set([...r.rows, ...r.patches]);
  for (let t = 0; t < 600 / step; t++) {
    const next = r.rows.find(
      (row) =>
        !row.skipped &&
        row.at - r.distance > 0 &&
        row.at - r.distance < r.pace * 1.1,
    );
    if (next) {
      const open = [-1, 0, 1].find(
        (l) => !next.items.some((o) => o.lane === l),
      );
      if (open !== undefined && r.lane !== open)
        r.act(open < r.lane ? "left" : "right");
      if (open === undefined && next.at - r.distance < r.pace * 0.37)
        r.act("jump");
    }
    r.tick();
    assert.equal(r.phase, "running", "at " + r.distance);
  }
  assert.equal(r.pace, 16);
  assert.ok(r.distance > 9000);
  assert.ok([...r.rows, ...r.patches].every((o) => pool.has(o)));
});
