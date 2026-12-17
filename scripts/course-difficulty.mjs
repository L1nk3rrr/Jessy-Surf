import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const source = resolve(process.argv[2] ?? "src");
const { seeded, Trail, createCourse, exits } = await import(
  pathToFileURL(resolve(source, "course.ts"))
);
const { Run, step } = await import(pathToFileURL(resolve(source, "game.ts")));

const seeds = 100;
const bands = [0, 1000, 3000, 6000, 9000];
const lanes = [-1, 0, 1];
const mean = (total) => Math.round((total * 10) / seeds) / 10;
const percentile = (samples, fraction) =>
  Math.round(samples.sort((a, b) => a - b)[Math.ceil(samples.length * fraction) - 1]);

function route(start, seed) {
  const trail = new Trail();
  trail.last = start;
  const row = createCourse()[0];
  const random = seeded(seed);
  const stats = { rows: 0, twoLaneBlocks: 0, timedGates: 0, abruptCrossings: 0 };
  let previous = lanes;
  while (trail.last < start + 1000) {
    trail.next(row, random);
    if (row.at >= start + 1000) break;
    const blocks = row.items.filter(({ kind }) =>
      ["tall", "cart", "monster"].includes(kind),
    );
    const options = exits(row, lanes, 2);
    stats.rows++;
    if (blocks.length >= 2) stats.twoLaneBlocks++;
    if (lanes.every((lane) => row.items.some((item) => item.lane === lane))) stats.timedGates++;
    if (
      previous.length === 1 && options.length === 1 &&
      Math.abs(previous[0] - options[0]) === 2
    ) stats.abruptCrossings++;
    previous = options;
  }
  return stats;
}

function nearPassive(start, seed) {
  const run = new Run(seeded(seed));
  // Start generated bands with a clean practice loadout and comparable pace.
  // Leave the opening band on the shipped starter course.
  if (start > 0) {
    run.distance = start;
    run.elapsed = Math.min(130, 30 + start / 35);
    run.trail.last = start + 12;
    for (const row of run.rows) row.at = -100;
    for (const patch of run.patches) patch.at = -100;
  }
  run.phase = "running";
  for (let frame = 0; frame < 180 / step && run.distance < start + 1000; frame++) {
    // Imprecise reaction with no route awareness or lateral steering.
    if (frame % (5 / step) === 0) {
      run.act(frame % (10 / step) === 0 ? "jump" : "slide");
    }
    run.tick();
    if (run.phase === "caught") break;
  }
  return Math.min(1000, run.distance - start);
}

const results = [];
for (const start of bands) {
  const totals = {};
  const survival = [];
  for (let seed = 0; seed < seeds; seed++) {
    for (const [key, count] of Object.entries(route(start, seed)))
      totals[key] = (totals[key] ?? 0) + count;
    survival.push(nearPassive(start, seed));
  }
  results.push({
    start,
    ...Object.fromEntries(Object.entries(totals).map(([key, total]) => [key, mean(total)])),
    medianSurvival: percentile(survival, 0.5),
    p90Survival: percentile(survival, 0.9),
  });
}
console.table(results);
