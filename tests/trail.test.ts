import test from "node:test";
import assert from "node:assert/strict";
import {
  cartShift,
  touches,
  Trail,
  createCourse,
  seeded,
  exits,
  patterns,
  tier,
  isWall,
  type Row,
} from "../src/course.ts";
import { Run, step } from "../src/game.ts";

test("1,000 seeds keep routes open through 10 km even at 20 m/s", () => {
  for (let seed = 0; seed < 1000; seed++) {
    const random = seeded(seed),
      trail = new Trail(),
      row = createCourse()[0];
    let lanes = [-1, 0, 1];
    let previousEnd = 0;
    while (trail.last < 10000) {
      const before = trail.last;
      trail.next(row, random);
      const time =
        (row.at + (row.section?.start ?? 0) - before - previousEnd - 2) / 20;
      for (const lane of lanes) {
        assert.ok(
          exits(row, [lane], time).length,
          "seed " + seed + " at " + row.at + " from " + lane,
        );
      }
      lanes = exits(row, [-1, 0, 1], 2);
      previousEnd = row.section?.end ?? 0;
    }
  }
});

// An independent player uses real controls and collisions instead of the
// generator's exit function. No shields, no perfectly timed frame inputs.
function replay(seed: number, boost: boolean) {
  const r = new Run(seeded(seed));
  r.phase = "running";
  const lateMud = new Set<number>();
  const pool = new Set([...r.rows, ...r.patches]);
  const seen = new Map<number, string>();
  let fiveAt = 0;
  let target: Row | undefined,
    lane = 0,
    reactAt = 0,
    sent = false;
  for (let t = 0; t < 1200 / step && r.distance < 10500; t++) {
    if (boost) r.rainbow = 100;
    if (r.carry) {
      const gate = r.sprint.find(
        (row) => !row.skipped && row.at > r.distance + 2,
      );
      if (
        gate &&
        gate.at - r.distance < r.pace * 1.5 * 0.52 &&
        r.x === r.lane
      ) {
        const lane = [-1, 0, 1].find(
          (l) => !gate.items.some((o) => o.lane === l),
        )!;
        if (lane !== r.lane) r.act(lane < r.lane ? "left" : "right");
      }
      target = undefined;
    }
    if (
      !target ||
      target.skipped ||
      target.at + (target.section?.end ?? 0) < r.distance - 1
    ) {
      target = undefined;
      for (const row of r.rows) {
        if (
          !row.skipped &&
          row.at > r.distance + 1 &&
          (!target || row.at < target.at)
        )
          target = row;
      }
      reactAt = t + Math.round(0.3 / step);
      sent = false;
      if (target) {
        const choices = [-1, 0, 1].filter(
          (l) =>
            target!.section?.lane !== l &&
            !target!.items.some(
              (o) =>
                o.lane === l &&
                (o.kind === "monster" ||
                  o.kind === "cart" ||
                  o.kind === "tall"),
            ),
        );
        lane = choices.sort(
          (a, b) => Math.abs(a - r.lane) - Math.abs(b - r.lane),
        )[0];
      }
    }
    const event = r.events.find(
      (event) => !event.resolved && event.at - r.distance < 10 &&
        (event.kind === "salo" || event.kind === "scooter" && event.targetLane !== undefined),
    );
    if (event && !r.carry && !r.flying) {
      const dodgeLane = event.kind === "salo" || event.targetLane !== 0 ? 0 : -1;
      if (r.lane !== dodgeLane && r.x === r.lane)
        r.act(dodgeLane < r.lane ? "left" : "right");
    } else if (target && t >= reactAt && !r.carry && !r.flying) {
      if (r.lane !== lane && r.x === r.lane)
        r.act(lane < r.lane ? "left" : "right");
      const kind = target.items.find((o) => o.lane === lane)?.kind;
      if (
        !sent &&
        kind &&
        (target.at - r.distance) / (r.pace * r.speedFactor) <
          (kind === "beam" ? 0.26 : 0.35)
      ) {
        r.act(kind === "beam" ? "slide" : "jump");
        sent = true;
      }
    }
    r.tick();
    for (const candidate of r.events)
      if (!candidate.resolved && candidate.at - r.distance < 10)
        seen.set(candidate.at, candidate.kind);
    if (!fiveAt && r.salo === 5) fiveAt = Math.floor(r.distance);
    if (r.distance >= 5000 && r.distance <= 10000 && !r.carry && !r.flying)
      for (const patch of r.patches)
        if (!patch.skipped && Math.abs(patch.at - r.distance) < 0.2)
          lateMud.add(patch.at);
    if (r.danger || r.phase !== "running")
      assert.fail(
        "seed " +
          seed +
          " boost " +
          boost +
          " at " +
          r.distance +
          " lane " +
          r.x +
          " y " +
          r.y +
          " " +
          JSON.stringify({ target, event, events: r.events.slice(0, 3) }),
      );
  }
  assert.ok(lateMud.size >= 3, "Reserve mud for a late shield");
  assert.ok(r.distance >= 10500);
  assert.ok([...r.rows, ...r.patches].every((o) => pool.has(o)));
  assert.ok(fiveAt > 0 && fiveAt <= 6500, "Five salo by 6.5 km, seed " + seed);
  const counts = Object.fromEntries(
    ["scooter", "salo", "ball", "fish"].map((kind) =>
      [kind, [...seen.values()].filter((item) => item === kind).length],
    ),
  );
  for (const [kind, count] of Object.entries(counts)) {
    assert.ok(count >= 2, "Generated " + kind + " opportunities");
  }
  return { fiveAt, ...counts };
}
test("real input replay beyond 10 km with and without continuous rainbow", () => {
  const results = [];
  for (let seed = 0; seed < 32; seed++)
    for (const boost of [false, true]) results.push(replay(seed, boost));
  if (process.env.CHASE_QA_STATS)
    for (const key of ["fiveAt", "scooter", "salo", "ball", "fish"])
      console.info(key, Math.min(...results.map((r) => r[key])), Math.max(...results.map((r) => r[key])));

});
test("late sections are denser, varied and reserve takeoff and landing space", () => {
  const trail = new Trail(),
    random = seeded(81),
    row = createCourse()[0];
  const data = Array.from({ length: 7 }, () => ({
    length: 0,
    count: 0,
    types: new Set<number>(),
  }));
  let flight = false;
  while (trail.last < 12000) {
    const level = tier(trail.last);
    const gap = trail.next(row, random);
    if (flight || isWall(row)) assert.ok(gap >= 43);
    flight = isWall(row);
    data[level].count++;
    data[level].length += gap;
    data[level].types.add(row.pattern);
  }
  for (const level of [4, 5, 6]) {
    assert.ok(data[level].types.size >= 12);
    assert.ok(data[level].length / data[level].count < 25);
  }
  assert.ok(data[0].length / data[0].count > 32);
});
test("overhead panels require a timed slide, jumping hits them", () => {
  const gate = patterns.find(
    (p) => p.items.length === 3 && p.items.every((i) => i.kind === "beam"),
  )!;
  for (const action of ["jump", "slide"] as const) {
    const r = new Run(seeded(1));
    r.phase = "running";
    Object.assign(r.rows[0], gate, { at: 2.6 });
    r.act(action);
    for (let i = 0; i < 50; i++) r.tick();
    assert.equal(r.danger > 0, action === "jump");
  }
});

test("an approaching cart blocks a jumping dog in its own lane only", () => {
  const row = patterns.find((r) => r.items.some((o) => o.kind === "cart"))!;
  const lane = row.items.find((o) => o.kind === "cart")!.lane;
  assert.ok(cartShift(-10) < 0);
  assert.equal(cartShift(0), 0);
  assert.ok(touches(row, row.at, lane, 1.7));
  assert.ok(!touches(row, row.at, -1, 0));
  assert.ok(!touches(row, row.at - 2, lane, 0));
});
test("4 km sections require sharp lane changes and sustain obstacle density", () => {
  const trail = new Trail(),
    random = seeded(73),
    row = createCourse()[0];
  trail.last = 4000;
  let short = 0,
    carts = 0,
    forced = 0,
    prev: number[] = [];
  while (trail.last < 5000) {
    if (trail.next(row, random) <= 18) short++;
    if (row.items.some((o) => o.kind === "cart")) carts++;
    const lanes = exits(row, [-1, 0, 1], 2);
    if (
      lanes.length === 1 &&
      prev.length === 1 &&
      Math.abs(lanes[0] - prev[0]) === 2
    )
      forced++;
    prev = lanes;
  }
  assert.ok(short >= 20 && carts >= 10 && forced >= 2);
});
