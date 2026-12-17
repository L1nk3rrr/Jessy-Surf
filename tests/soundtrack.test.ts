import test from "node:test";
import assert from "node:assert/strict";
import { Run, step } from "../src/game.ts";
import { Soundtrack, type Cue } from "../src/soundtrack.ts";
function setup() {
  const r = new Run(() => 0.5);
  r.phase = "running";
  const log: Cue[] = [];
  const sound = new Soundtrack((name) => log.push(name));
  const advance = (duration: number) => {
    for (let i = 0; i < Math.round(duration / step); i++) {
      r.tick();
      if (i % 2 === 0) sound.update(r);
    }
  };
  return { r, log, advance, sound };
}
test("a wet crossing sounds once and jumping clears it silently", () => {
  for (const jump of [false, true]) {
    const { r, log, advance } = setup();
    r.x = r.lane = 1;
    advance(2.14);
    if (jump) r.act("jump");
    advance(1.1);
    assert.equal(log.filter((c) => c === "water").length, jump ? 0 : 1);
    assert.equal(log.includes("land"), jump);
    assert.ok(log.some((c) => c.startsWith("paw")));
  }
});
test("flight has wind, pitched pickups and no grounded steps until landing", () => {
  const { r, log, advance } = setup();
  r.distance = 155;
  r.lane = r.x = -1;
  r.rows.length = 0;
  r.patches.length = 0;
  r.bones.push({ at: 155.6, lane: -1, end: 250, used: false, eaten: 0 });
  advance(6);
  assert.equal(log.filter((c) => c === "flight").length, 1);
  assert.ok(log.filter((c) => c === "wind").length > 1);
  assert.equal(log.filter((c) => c === "snack").length, r.snacks);
  assert.ok(r.snacks >= 6);
  assert.ok(!log.slice(log.indexOf("flight")).some((c) => c.startsWith("paw")));
  advance(4.5);
  assert.equal(log.filter((c) => c === "land").length, 1);
});
test("sound edges do not repeat while paused or during a slide", () => {
  const { r, log, advance } = setup();
  advance(1);
  r.act("slide");
  advance(0.24);
  r.phase = "paused";
  const before = log.slice();
  advance(1);
  assert.deepEqual(log, before);
  r.phase = "running";
  advance(0.44);
  assert.equal(log.filter((c) => c === "mud").length, 1);
  assert.equal(log.filter((c) => c === "slide").length, 1);
});
test("monster warning precedes fear and shield break", () => {
  const { r, log, advance } = setup();
  r.distance = 72;
  r.charges = 3;
  advance(2);
  assert.ok(log.includes("warning"));
  assert.ok(log.indexOf("fright") > log.indexOf("warning"));
  assert.ok(log.includes("break"));
  assert.ok(!log.includes("thud"));
});
test("Anya takes over footsteps and hands control back", () => {
  const { r, log, advance } = setup();
  r.rows.length = 0;
  r.patches.length = 0;
  Object.assign(r, { plannedAnya: { at: 0.6, lane: 0 } });
  advance(3.95);
  assert.ok(log.includes("anya") && log.includes("shoe"));
  assert.ok(!log.some((c) => c.startsWith("paw")));
  advance(0.5);
  assert.ok(log.includes("release"));
  assert.ok(log.some((c) => c.startsWith("paw")));
});
