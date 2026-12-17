import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { seeded } from "../src/course.ts";
import { Run } from "../src/game.ts";

const required = process.argv.includes("--fence-only") ? ["fence"] : ["boardwalk", "fence"];
const bypass = process.argv.includes("--boardwalk-bypass");
const under = process.argv.includes("--boardwalk-under");
const ridesDeck = !bypass && !under;
const output = process.env.ROUTE_QA_DIR || "/tmp/jessy-route-qa";
const url = new URL(process.env.GAME_URL || "http://127.0.0.1:4173/Jessy-Surf/");
url.searchParams.set("seed", "21");
const keys = { left: "Left", right: "Right", jump: "Up", slide: "Down" };
const deltas = {
  left: [-80, 0],
  right: [80, 0],
  jump: [0, -80],
  slide: [0, 80],
};

// Generate a deterministic input recording using the normal game controls.
// Replay it in the production bundle through keyboard or real touch events.
function record() {
  const run = new Run(seeded(21));
  run.phase = "running";
  const inputs = [];
  const found = new Set();
  const captures = [];
  const verticalUsed = new Set();
  const exited = new Set();
  const startingSnacks = new Map();
  let encounter;
  let previous;
  let end = Infinity;
  for (let frame = 0; frame < 3600 && run.distance < end; frame++) {
    const rows = run.carry ? run.sprint : run.rows;
    const target = rows
      .filter((row) => !row.skipped && row.at + (row.section?.end ?? 0) - run.distance >= -1.35)
      .sort((a, b) => a.at - b.at)[0];
    const section = target?.section;
    const apply = (action) => {
      run.act(action);
      inputs.push({ frame, action });
    };

    if (encounter && !exited.has(encounter.section.kind) &&
        found.has(encounter.section.kind) &&
        run.distance >= encounter.at + encounter.section.end - 3) {
      captures.push({ frame, name: encounter.section.kind + "-exit", at: encounter.at, distance: run.distance, snacks: run.snacks });
      if (encounter.section.kind === "boardwalk")
        assert.equal(run.snacks - startingSnacks.get(encounter.section.kind), ridesDeck ? 4 : 0, "deck reward line");
      exited.add(encounter.section.kind);
    }
    if (section) encounter = { row: target, at: target.at, section };
    if (encounter && (encounter.at !== encounter.row.at || encounter.row.skipped ||
        run.distance > encounter.at + encounter.section.end + 1.35)) encounter = undefined;
    const event = run.events.find(
      (event) => !event.resolved && event.at - run.distance < 10 &&
        (event.kind === "salo" || event.kind === "scooter" && event.targetLane !== undefined),
    );
    if (!run.flying && !run.carry && event) {
      const dodgeLane = event.kind === "salo" || event.targetLane !== 0 ? 0 : -1;
      if (dodgeLane !== run.lane && run.x === run.lane)
        apply(dodgeLane < run.lane ? "left" : "right");
    } else if (!run.flying && target) {
      const current = encounter?.section;
      let lane;
      if (current) {
        const entersLate = under && run.distance < encounter.at - 5;
        lane = current.kind === "fence" || bypass || entersLate ? 0 : current.lane;
      }
      else {
        const choices = [-1, 0, 1]
          .map((candidate) => ({
            candidate,
            obstacle: target.items.find((item) => item.lane === candidate)?.kind,
          }))
          .filter(({ obstacle }) => !["wall", "cart", "monster", "tall"].includes(obstacle))
          .sort((a, b) => Math.abs(a.candidate - run.lane) - Math.abs(b.candidate - run.lane));
        lane = choices[0]?.candidate;
      }
      if (lane !== undefined && lane !== run.lane && run.x === run.lane)
        apply(lane < run.lane ? "left" : "right");
      const obstacle = target.items.find((item) => item.lane === lane)?.kind;
      if (!current && ["log", "low", "beam"].includes(obstacle) &&
          !verticalUsed.has(target.at) &&
          target.at - run.distance <= (obstacle === "beam" ? 0.30 : 0.42) * run.pace * run.speedFactor) {
        apply(obstacle === "beam" ? "slide" : "jump");
        verticalUsed.add(target.at);
      }
    }

    if (encounter && !run.carry && !run.flying) {
      const { at, section } = encounter;
      if (!found.has(section.kind) && previous !== at && run.distance >= at + section.start - 20) {
        captures.push({ frame, name: section.kind + "-approach", at, distance: run.distance, snacks: run.snacks });
        previous = at;
        startingSnacks.set(section.kind, run.snacks);
      }
      if (!found.has(section.kind) && run.distance >= at - 2) {
        captures.push({ frame, name: section.kind + "-inside", at, distance: run.distance, snacks: run.snacks });
        if (section.kind === "boardwalk")
          assert.equal(run.groundHeight, ridesDeck ? section.height : 0, "boardwalk support");
        found.add(section.kind);
        if (required.every((kind) => found.has(kind))) end = at + section.end + 28;
      }
    }
    for (let tick = 0; tick < 15; tick++) run.tick();
    inputs.push({ frame: frame + 1, distance: Math.floor(run.distance + 1e-8), snacks: run.snacks });
    assert.equal(run.danger, 0, "input recording hit at " + run.distance + " approaching " + JSON.stringify(target));
  }
  assert.deepEqual([...found].sort(), required);
  return { inputs, captures };
}

await mkdir(output, { recursive: true });
const recording = record();
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const mobile of [false, true]) {
    const device = (mobile ? "touch" : "desktop") + (bypass ? "-bypass" : under ? "-under" : "");
    const page = await browser.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 960, height: 600 },
      hasTouch: mobile,
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.addInitScript(() => {
      let now = 1000;
      performance.now = () => now;
      const queue = [];
      window.requestAnimationFrame = (callback) => queue.push(callback);
      window.advanceRoute = (frames) => {
        for (let i = 0; i < frames; i++) {
          now += 125;
          for (const callback of queue.splice(0)) callback(now);
        }
      };
    });
    await page.goto(url.href);
    await page.waitForSelector("body[data-anya=loaded][data-jessie=loaded][data-slavik=loaded]");
    if (mobile) await page.tap("section button");
    else await page.keyboard.press("Enter");
    const cdp = await page.context().newCDPSession(page);
    let frame = 0;
    async function seek(next) {
      if (next !== frame) await page.evaluate((n) => window.advanceRoute(n), next - frame);
      frame = next;
    }
    const captures = new Map(recording.captures.map((entry) => [entry.frame, entry]));
    for (const input of recording.inputs) {
      if (input.action || captures.has(input.frame) || input === recording.inputs.at(-1))
        await seek(input.frame);
      if (input.action) {
        if (mobile) {
          const [dx, dy] = deltas[input.action];
          await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 190, y: 560 }] });
          await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 190 + dx, y: 560 + dy }] });
          await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
        } else await page.keyboard.press("Arrow" + keys[input.action]);
      }
      const capture = captures.get(frame);
      if (capture) {
        assert.ok(Math.abs(parseInt(await page.textContent("#meters")) - capture.distance) < 2);
        assert.match(await page.textContent("#points"), new RegExp("💩 " + capture.snacks + " +×"));
        await page.screenshot({ path: output + "/" + device + "-" + capture.name + "-" + capture.at + ".png" });
        captures.delete(frame);
      }
    }
    assert.equal(await page.getAttribute("body", "data-phase"), "running");
    assert.ok(Math.abs(parseInt(await page.textContent("#meters")) - recording.inputs.at(-1).distance) <= 1);
    assert.match(await page.textContent("#points"), new RegExp("💩 " + recording.inputs.at(-1).snacks + " +×"));
    assert.deepEqual(errors, []);
    console.log(device, recording.captures, "final distance", recording.inputs.at(-1).distance);
    await page.close();
  }
} finally {
  await browser.close();
}
