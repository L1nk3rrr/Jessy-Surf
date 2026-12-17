import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1000, height: 650 },
      hasTouch: mobile,
    });
    const errors = [];
    page.on("pageerror", (err) => {
      errors.push(err.message);
      console.error(err.message);
    });
    page.on("console", (msg) => {
      if (msg.type() === "error") console.error(msg.text());
    });
    const url = process.env.GAME_URL || "http://127.0.0.1:4173/Jessy-Surf/";
    const click = async (selector) =>
      mobile ? page.tap(selector) : page.click(selector);
    const shot = async (label) => {
      await page.waitForTimeout(300);
      await page.screenshot({
        path: "/tmp/shop-" + label + (mobile ? "-mobile" : "") + ".png",
      });
    };
    await page.goto(url);
    await page.waitForSelector("body[data-jessie=loaded]", { timeout: 10000 });
    await shot("home");
    await click("#shop-open");
    await shot("empty");
    assert.ok(await page.isDisabled("#purchase"));
    for (const [id, price] of Object.entries({
      visor: 5000,
      shades: 12500,
      swirl: 25000,
      slasher: 50000,
    })) {
      assert.equal(
        Number(
          (await page.textContent("#item-" + id + " em")).replace(/\D/g, ""),
        ),
        price,
      );
    }
    await page.keyboard.press("Escape");
    await page.waitForSelector("#shop", { state: "hidden" });
    assert.equal(await page.getAttribute("body", "data-phase"), "ready");
    await page.evaluate(() =>
      localStorage.setItem(
        "jessie.wardrobe.v1",
        JSON.stringify({ points: 93_362 }),
      ),
    );
    await click("#shop-open");
    for (const id of ["visor", "shades", "slasher", "swirl"]) {
      await click("#item-" + id);
      await click("#purchase");
      await shot(id);
    }
    const wallet = () =>
      page.evaluate(() =>
        JSON.parse(localStorage.getItem("jessie.wardrobe.v1")),
      );
    assert.equal((await wallet()).points, 862);
    await click("#shop-close");
    await shot("worn");
    await page.reload();
    await page.waitForSelector("body[data-jessie=loaded]");
    await click("#shop-open");
    await click("#purchase");
    assert.equal((await wallet()).points, 862);
    assert.equal((await wallet()).wear.head, "visor");
    await click("#purchase");
    assert.equal((await wallet()).wear.head, undefined);
    await click("#shop-close");
    await click("section button");
    await page.waitForSelector("body[data-phase=caught]", { timeout: 30000 });
    const after = (await wallet()).points;
    assert.ok(after > 862);
    await click("#shop-open");
    await click("#shop-close");
    assert.equal((await wallet()).points, after);
    const direct = new URL(url);
    direct.searchParams.set("shop", "swirl");
    await page.goto(direct.href);
    await page.waitForSelector("body[data-jessie=loaded] #shop[open] canvas");
    assert.equal(
      await page.getAttribute("#item-swirl", "aria-pressed"),
      "true",
    );
    await click("#right-turn");
    await shot("rotated");
    await click("#shop-close");
    assert.equal((await wallet()).wear.head, undefined);
    await click("section button");
    await click("section button");
    assert.equal(await page.getAttribute("body", "data-phase"), "paused");
    await click("#shop-open");
    await click("#item-swirl");
    await click("#purchase");
    await click("#shop-close");
    assert.equal((await wallet()).points, after);
    assert.equal((await wallet()).wear.head, "swirl");
    assert.equal(await page.getAttribute("body", "data-phase"), "paused");
    assert.deepEqual(errors, []);
    console.log(mobile ? "touch" : "desktop", "shop passed", after);
    await page.close();
  }
} finally {
  await browser.close();
}
