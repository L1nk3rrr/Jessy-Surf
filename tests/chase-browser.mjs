import test from "node:test";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

// Use a separate preview of `vite build --minify false`. Add one getter to
// the served bundle so the fixtures can reach rare states without adding a
// game debug API. Browser inputs still use real clicks, taps and actions.
const url = process.env.GAME_URL || "http://127.0.0.1:4174/Jessy-Surf/";
const output = process.env.CHASE_QA_DIR || "/tmp/jessy-chase-qa";
await mkdir(output, { recursive: true });

for (const mobile of [false, true]) {
  const device = mobile ? "touch" : "desktop";
  test(device + " chase fixtures and controls", async () => {
    const browser = await chromium.launch({
      channel: "chrome",
      args: ["--enable-unsafe-swiftshader"],
    });
    try {
      const page = await browser.newPage({
        viewport: mobile ? { width: 390, height: 844 } : { width: 960, height: 600 },
        hasTouch: mobile,
      });
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.route(/\/assets\/index-[^/]+\.js$/, async (route) => {
        const response = await route.fetch();
        const body = await response.text();
        const marker = "var run = newRun();";
        assert.ok(body.includes(marker), "use a build with minification disabled");
        await route.fulfill({
          response,
          body: body.replace(marker, marker + "\nwindow.chaseQA = () => run;"),
        });
      });
      await page.addInitScript(() => {
        let now = 1000;
        const callbacks = [];
        performance.now = () => now;
        requestAnimationFrame = (callback) => callbacks.push(callback);
        window.advanceChase = (milliseconds) => {
          do {
            const delta = Math.min(125, milliseconds);
            now += delta;
            milliseconds -= delta;
            for (const callback of callbacks.splice(0)) callback(now);
          } while (milliseconds > 0);
        };
      });
      await page.goto(url + "?seed=21");
      await page.waitForSelector("body[data-anya=loaded][data-jessie=loaded][data-slavik=loaded]");
      const advance = (ms = 0) => page.evaluate((delta) => window.advanceChase(delta), ms);
      const click = (id) => mobile ? page.tap(id) : page.click(id);
      const phase = () => page.getAttribute("body", "data-phase");
      const screenshot = (name) => page.screenshot({ path: output + "/" + device + "-" + name + ".png" });
      const patch = (fields) => page.evaluate((fields) => Object.assign(window.chaseQA(), fields), fields);
      const read = (field) => page.evaluate((name) => window.chaseQA()[name], field);
      await click("section button");
      await page.evaluate(() => {
        const run = window.chaseQA();
        run.distance = 100;
        for (const row of run.visibleRows) {
          row.at = 1e6;
          row.skipped = true;
        }
        for (const patch of run.patches) patch.at = 1e6;
      });
      async function event(kind, lane, offset) {
        await page.evaluate(({ kind, lane, offset }) => {
          const run = window.chaseQA();
          run.events.push({ kind, lane, at: run.distance + offset, resolved: false });
        }, { kind, lane, offset });
      }
      await patch({ charges: 3 });
      await advance(125);
      await screenshot("flies");
      await patch({ charges: 0 });
      await event("salo", 0, 12);
      await advance(0);
      await screenshot("salo-trucks");
      await advance(1200);
      assert.equal(await read("salo"), 1);
      await patch({ salo: 5 });
      await advance(0);
      assert.equal(await page.locator("#poop-action").isVisible(), false);
      await patch({ danger: 600 });
      await advance(500);
      assert.equal(await page.locator("#poop-action").isVisible(), true);
      await screenshot("poop-offer");
      await click("#poop-action");
      await advance(125);
      assert.equal(await read("salo"), 0);
      assert.ok(await read("cleanup"));
      await screenshot("poop-cleanup");
      await advance(4000);

      await patch({ carry: 120 });
      await event("ball", 0, 1.5);
      await advance(125);
      assert.ok(await read("carry"));
      assert.equal(await page.locator("#ball-action").isVisible(), true);
      await screenshot("ball-offer");
      await click("section button");
      const offer = await read("ballOffer");
      await advance(500);
      assert.equal(await read("ballOffer"), offer);
      await click("section button");
      await advance(0);
      await click("#ball-action");
      await advance(250);
      assert.ok(await read("carry"));
      assert.ok(await read("ballBoost"));
      await screenshot("ball-launch");
      await advance(7000);
      assert.equal(await read("ballBoost"), 0);

      await event("fish", 0, 12);
      await advance(0);
      await screenshot("fish-pickup");
      await advance(1400);
      assert.ok(await read("fishPause"));
      await screenshot("fish-eating");
      await advance(4700);
      await screenshot("fish-away");
      await advance(5500);
      assert.equal(await read("fishPause"), 0);

      const skies = [];
      for (const points of [9999, 10000, 11000, 21000, 31000, 41000, 51000]) {
        await patch({ points });
        await advance();
        const canvas = await page.locator("canvas").screenshot({
          path: output + "/" + device + "-weather-" + points + ".png",
          style: "body > :not(canvas) { visibility: hidden !important; }",
        });
        skies.push(canvas);
      }
      assert.ok(skies[0].equals(skies[1]), "the blend starts from the previous lighting");
      for (let i = 2; i < skies.length; i++)
        assert.ok(!skies[i - 1].equals(skies[i]), "each milestone introduces a different condition");

      await event("scooter", 1, 21);
      await advance(250);
      assert.equal(await read("lane"), 1);
      await screenshot("scooter");
      await advance(2100);
      assert.equal(await phase(), "caught");
      assert.notEqual(await page.getAttribute("body", "data-washing"), null);
      await advance(1100);
      await screenshot("lake-entry");
      await advance(700);
      await screenshot("lake-bath");
      await advance(1800);
      assert.equal(await page.getAttribute("body", "data-washing"), null);
      await click("section button");
      await advance();
      assert.equal(await phase(), "running");
      assert.equal(await page.textContent("#meters"), "0 м");
      assert.equal(await read("salo"), 0);
      assert.deepEqual(errors, []);
    } finally {
      await browser.close();
    }
  });
}
