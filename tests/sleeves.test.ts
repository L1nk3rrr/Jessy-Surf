import test from "node:test";
import assert from "node:assert/strict";
import { Group } from "three";
import { dress } from "../src/outfit.ts";
import { sleeves } from "../src/sleeves.ts";
import { Run } from "../src/game.ts";

function fixture() {
  const model = new Group();
  for (const name of ["head", "spine"]) {
    const joint = new Group();
    joint.name = name;
    model.add(joint);
  }
  const wear = dress(model);
  wear({ body: "slasher" });
  const update = sleeves(model);
  const run = new Run(() => 0.5);
  run.phase = "running";
  return { model, run, update, wear };
}
test("gloves follow their sleeves, flex independently and stay still during pause", () => {
  const { model, run, update } = fixture();
  const left = model.getObjectByName("sleeve-1")!;
  const right = model.getObjectByName("sleeve1")!;
  const glove = model.getObjectByName("cuff-1")!;
  assert.equal(glove.parent, left);
  const swing: number[] = [],
    bend: number[] = [],
    opposition: number[] = [];
  for (let frame = 1; frame <= 120; frame++) {
    run.tick();
    update((frame * 1000) / 60, run);
    swing.push(left.rotation.z);
    bend.push(glove.rotation.z);
    opposition.push(left.rotation.z + right.rotation.z);
  }
  for (const values of [swing, bend, opposition])
    assert.ok(Math.max(...values) - Math.min(...values) > 0.16);
  const pose = glove.quaternion.clone();
  run.phase = "paused";
  update(3500, run);
  assert.ok(glove.quaternion.equals(pose));
});
test("pose is stable across frame rates and the fitting room moves separately", () => {
  const a = fixture(),
    b = fixture();
  for (const [sample, fps] of [
    [a, 30],
    [b, 120],
  ] as const) {
    for (let i = 1; i <= fps; i++) sample.update((i * 1000) / fps, sample.run);
  }
  const joint = (model: Group) => model.getObjectByName("cuff1")!;
  assert.ok(
    joint(a.model).quaternion.angleTo(joint(b.model).quaternion) < 0.05,
  );
  const clone = a.model.clone(true);
  const tryOn = sleeves(clone);
  const pose = joint(a.model).quaternion.clone();
  for (let i = 1; i <= 40; i++) tryOn(i * 16);
  assert.ok(joint(a.model).quaternion.equals(pose));
  assert.ok(!joint(clone).quaternion.equals(pose));
});
