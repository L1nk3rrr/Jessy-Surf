import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 960, height: 600 },
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://127.0.0.1:4173/Jessy-Surf/");
  await page.waitForSelector("body[data-phase=ready]", { timeout: 5000 });
  assert.deepEqual(errors, []);
  await page.screenshot({ path: "/tmp/jessie-desktop.png" });
  await page.locator("button").click();
  await page.keyboard.press("ArrowLeft");
  await page.waitForTimeout(500);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "/tmp/jessie-mobile.png" });
  const canvas = page.locator("canvas");
  await canvas.dispatchEvent("pointerdown", {
    pointerId: 1,
    isPrimary: true,
    clientX: 120,
    clientY: 460,
  });
  await canvas.dispatchEvent("pointerup", {
    pointerId: 1,
    isPrimary: true,
    clientX: 220,
    clientY: 460,
  });
  await page.keyboard.press("Escape");
  const score = await page.locator("#meters").textContent();
  assert.notEqual(score, "0 м");
  await page.waitForTimeout(300);
  assert.equal(await page.locator("#meters").textContent(), score);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
