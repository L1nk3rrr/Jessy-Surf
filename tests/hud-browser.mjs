import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const url = process.env.GAME_URL || "http://127.0.0.1:4173/Jessy-Surf/";
const output = process.env.HUD_QA_DIR || "/tmp/jessy-hud-qa";
const screens = [
  ["small-phone", 320, 568, true],
  ["phone", 390, 844, true],
  ["wide-phone", 430, 932, true],
  ["compact-landscape", 480, 320, true],
  ["short-landscape", 568, 320, true],
  ["landscape", 844, 390, true],
  ["wide-landscape", 932, 430, true],
  ["desktop", 960, 600, false],
  ["wide-desktop", 1440, 900, false],
];
const controls = ["header h1", "#meters", "#charge", "#music", "#effects", "section button", "#salo", "#message"];

await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const failures = [];
try {
  for (const [name, width, height, hasTouch] of screens) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch });
    try {
      // Deliver one frame so the HUD updates while Jessie stays still.
      await page.addInitScript(() => {
        const callbacks = [];
        performance.now = () => 1000;
        requestAnimationFrame = (callback) => callbacks.push(callback);
        window.drawHud = () => {
          for (const callback of callbacks.splice(0)) callback(1000);
        };
      });
      const target = new URL(url);
      target.searchParams.set("seed", "21");
      await page.goto(target.href);
      const pause = page.locator("section button");
      const toggle = () => hasTouch ? pause.tap() : pause.click();
      await toggle();
      await page.evaluate(() => window.drawHud());
      await page.waitForFunction(() => document.querySelector("#salo").textContent.includes("0/5"));
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.getAttribute("body", "data-phase"), "running");
      async function checkBoxes(selectors) {
        const boxes = await Promise.all(selectors.map((selector) => page.locator(selector).boundingBox()));
        for (const [index, a] of boxes.entries()) {
          const label = name + " " + selectors[index];
          assert.ok(a && a.width > 0 && a.height > 0, label + " is visible");
          const inside = a.x >= 0 && a.y >= 0 && a.x + a.width <= width && a.y + a.height <= height;
          if (!inside) failures.push(label + " extends beyond the viewport");
          for (let j = index + 1; j < boxes.length; j++) {
            const b = boxes[j];
            const overlapX = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
            const overlapY = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
            if (overlapX > 0 && overlapY > 0)
              failures.push(label + " overlaps " + selectors[j] + " by " + overlapX + "×" + overlapY + " px");
          }
        }
      }
      await checkBoxes(controls);
      await page.screenshot({ path: output + "/" + name + ".png" });
      // Exercise simultaneous status and action sizing without simulating a chase.
      await page.evaluate(() => {
        document.querySelector("#meters").textContent = "10000 м";
        document.querySelector("#message").textContent = "Славік поруч! Залиш купку";
        document.querySelector("#poop-action").hidden = false;
      });
      await checkBoxes([...controls, "#poop-action"]);
      await toggle();
      assert.equal(await page.getAttribute("body", "data-phase"), "paused");
      assert.equal(await page.locator("#salo").isVisible(), false);
      await toggle();
      assert.equal(await page.getAttribute("body", "data-phase"), "running");
      assert.equal(await page.locator("#salo").isVisible(), true);
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}
assert.deepEqual(failures, [], "running HUD elements must not overlap");
console.log("HUD spacing and pause/resume passed at " + screens.length + " viewports");
