import test from "node:test";
import assert from "node:assert/strict";
import { equip, earnings, restore } from "../src/wardrobe.ts";
test("no overdraft, exact price, reusable wardrobe", () => {
  const w = restore(null);
  w.points = 249;
  assert.equal(equip(w, "visor"), false);
  assert.deepEqual(w.owned, []);
  w.points++;
  assert.equal(equip(w, "visor"), true);
  assert.equal(w.points, 0);
  assert.equal(w.wear.head, "visor");
  equip(w, "visor");
  assert.equal(w.wear.head, undefined);
  equip(w, "visor");
  assert.equal(w.points, 0);
  assert.deepEqual(w.owned, ["visor"]);
});
test("hats replace one another and preserve other slots across reloads", () => {
  const w = restore(null);
  w.points = 3138;
  equip(w, "visor");
  equip(w, "shades");
  equip(w, "slasher");
  equip(w, "swirl");
  assert.equal(w.points, 0);
  assert.deepEqual(restore(JSON.stringify(w)).wear, {
    head: "swirl",
    eyes: "shades",
    body: "slasher",
  });
});
test("practice is unbanked and damaged saves cannot unlock gear", () => {
  assert.equal(earnings(199.9, false), 199);
  assert.equal(earnings(199.9, true), 0);
  assert.deepEqual(restore("bad"), restore(null));
  const save = restore(
    JSON.stringify({
      points: -1,
      owned: ["fake", "visor"],
      wear: { head: "swirl", eyes: "visor" },
    }),
  );
  assert.deepEqual(save, { points: 0, owned: ["visor"], wear: {} });
});
