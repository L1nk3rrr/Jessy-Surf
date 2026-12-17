import { chromium } from "playwright";
import cues from "../src/cues.json" with { type: "json" };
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
        : { width: 960, height: 600 },
      hasTouch: mobile,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    // Control frame delivery only. The built game's input, simulation and
    // renderer run unchanged, independent of host GPU speed.
    await page.addInitScript(() => {
      const play = AudioBufferSourceNode.prototype.start;
      window.sounds = [];
      AudioBufferSourceNode.prototype.start = function (...args) {
        window.ctx = this.context;
        window.sounds.push(this.loop ? "music" : args[1]);
        if (this.loop) {
          window.loop = this;
          const analyser = this.context.createAnalyser();
          this.connect(analyser);
          window.level = () => {
            const data = new Float32Array(analyser.fftSize);
            analyser.getFloatTimeDomainData(data);
            return data.some((x) => Math.abs(x) > 0.01);
          };
        }
        return play.apply(this, args);
      };
      let now = 1000;
      // Use the same time origin for game startup and synthetic frame delivery.
      // A slow network can otherwise put the first frame before the initial sample.
      performance.now = () => now;
      const callbacks = [];
      window.requestAnimationFrame = (cb) => callbacks.push(cb);
      window.advance = (ms) => {
        do {
          const delta = Math.min(200, ms);
          now += delta;
          ms -= delta;
          for (const cb of callbacks.splice(0)) cb(now);
        } while (ms > 0);
      };
    });
    const url = process.env.GAME_URL || "http://127.0.0.1:4173/Jessy-Surf/";
    const target = new URL(url);
    target.searchParams.set("seed", "1975");
    await page.goto(target.href);
    if (!url.includes("markers"))
      await page.waitForSelector(
        "body[data-anya=loaded][data-jessie=loaded][data-slavik=loaded]",
        { timeout: 10000 },
      );
    const advance = (ms) => page.evaluate((delta) => window.advance(delta), ms);
    const phase = () => page.getAttribute("body", "data-phase");
    const score = () => page.textContent("#meters");
    async function finishBath() {
      assert.equal(await phase(), "caught");
      await advance(3300);
      assert.equal(await page.getAttribute("body", "data-washing"), null);
    }
    async function until(metres) {
      for (let i = 0; i < 80; i++) {
        const left = metres - parseInt(await score());
        if (left <= 0) return;
        await advance(Math.min(500, left * 50));
      }
      assert.fail("Did not reach " + metres + " m");
    }
    await advance(0);
    assert.equal(await phase(), "ready");
    const click = () =>
      mobile ? page.tap("section button") : page.keyboard.press("Enter");
    const cdp = await page.context().newCDPSession(page);
    async function move(direction) {
      if (!mobile) return page.keyboard.press("Arrow" + direction);
      const [dx, dy] = {
        Left: [-80, 0],
        Right: [80, 0],
        Up: [0, -80],
        Down: [0, 80],
      }[direction];
      for (const [type, touchPoints] of [
        ["touchStart", [{ x: 190, y: 560 }]],
        ["touchMove", [{ x: 190 + dx, y: 560 + dy }]],
        ["touchEnd", []],
      ])
        await cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    }
    const charges = () => page.getAttribute("#charge", "data-charges");
    const screenshot = (name) =>
      page.screenshot({
        path:
          "/tmp/stage2-" + name + (mobile ? "-mobile" : "-desktop") + ".png",
      });
    const tap = (id) => (mobile ? page.tap(id) : page.click(id));
    const waitAudio = (fn) =>
      page.waitForFunction(fn, null, { polling: 50, timeout: 15000 });
    const heard = async (name) =>
      assert.ok(
        await page.evaluate(
          (offset) => window.sounds.includes(offset),
          cues[name][0],
        ),
        name,
      );
    assert.deepEqual(await page.evaluate(() => window.sounds), []);
    await click();
    await waitAudio(
      () =>
        window.ctx?.state === "running" &&
        window.level?.() &&
        window.sounds.length >= 2,
    );
    await heard("start");
    await advance(550);
    await screenshot("patch");
    assert.equal(await page.locator("#word .next").count(), 1);
    await advance(450);
    await move("Down");
    await advance(250);
    await screenshot("slide");
    await heard("mud");
    await heard("slide");
    await click();
    await waitAudio(() => window.ctx.state === "suspended");
    await click();
    await waitAudio(() => window.ctx.state === "running");
    assert.equal(
      await page.evaluate(
        () => window.sounds.filter((x) => x === "music").length,
      ),
      1,
    );
    assert.equal(await charges(), "1");
    await advance(900);
    await move("Up");
    await advance(1850);
    assert.equal(await page.locator("#word .found").count(), 1);
    await move("Down");
    await advance(300);
    assert.equal(await charges(), "2");
    await advance(1800);
    await move("Right");
    await advance(1000);
    await move("Down");
    await advance(250);
    assert.equal(await charges(), "3");
    await advance(350);
    await screenshot("shield");
    for (const cue of ["shield", "jump", "land", "letter", "turn"])
      await heard(cue);
    await move("Left");
    await advance(1200);
    assert.match(await page.textContent("#message"), /Щит поглинув/);
    assert.equal(await charges(), "0");
    assert.equal(await phase(), "running");
    await advance(350);
    await move("Right");
    await advance(550);
    await move("Down");
    await advance(4800);
    assert.equal(await phase(), "caught");
    assert.match(await page.textContent("#mudHint"), /4$/);
    await finishBath();
    await click();
    await advance(0);
    assert.equal(await charges(), "0");
    console.log("Slide, shield, protected hit, results and reset passed");
    await advance(2700);
    assert.match(await page.textContent("#message"), /Славік/);
    await click();
    const paused = await score();
    await advance(500);
    assert.equal(await score(), paused);
    await click();
    await advance(2650);
    await move("Up");
    await advance(2450);
    assert.doesNotMatch(await page.textContent("#message"), /Славік/);
    await advance(1200);
    assert.match(await page.textContent("#message"), /Славік/);
    await advance(2700);
    assert.equal(await phase(), "caught");
    await finishBath();
    await click();
    await advance(0);
    assert.equal(await score(), "0 м");
    let time = 0;
    for (const [at, key] of [
      [2150, "Up"],
      [5350, "Up"],
      [7000, "Right"],
      [13950, "Up"],
    ]) {
      await advance(at - time);
      time = at;
      assert.equal(await phase(), "running");
      assert.doesNotMatch(await page.textContent("#message"), /Славік/);
      if (at === 7000)
        await page.screenshot({
          path: mobile ? "/tmp/stage1-mobile.png" : "/tmp/stage1-desktop.png",
        });
      if (key) await move(key);
    }
    await until(300);
    assert.equal(await score(), "300 м");
    await move("Left");
    await until(355);
    assert.match(await page.textContent("#message"), /×1,5/);
    await screenshot("carry");
    await move("Right");
    await advance(1020);
    await move("Left");
    await advance(1100);
    await move("Left");
    await advance(1880);
    assert.equal(await phase(), "running");
    assert.doesNotMatch(await page.textContent("#message"), /×1,5/);
    assert.deepEqual(errors, []);
    console.log(
      mobile ? "Touch" : "Keyboard",
      "recovery, capture, restart and clean 300 m passed",
    );
    if (!mobile) {
      await page.reload();
      await advance(0);
      assert.match(await page.textContent("#record"), /142 м/);
      for (let i = 0; i < 20; i++) {
        if (await phase() === "caught") await finishBath();
        await click();
        await advance(0);
        assert.equal(await score(), "0 м");
        await advance(6000);
        assert.equal(await phase(), "caught");
      }
      assert.equal(await page.locator("canvas").count(), 1);
      assert.equal(await page.locator("#foam i").count(), 36);
      assert.deepEqual(errors, []);
      console.log("Record reload and 20 restarts passed");
    }
    // Isolate a fully dressed run in this disposable browser profile.
    await page.evaluate(() =>
      localStorage.setItem(
        "jessie.wardrobe.v1",
        JSON.stringify({
          points: 0,
          owned: ["shades", "slasher", "swirl"],
          wear: { head: "swirl", eyes: "shades", body: "slasher" },
        }),
      ),
    );
    await page.reload();
    await click();
    await advance(500);
    await move("Right");
    await advance(1550);
    await screenshot("shore");
    await advance(550);
    assert.match(await page.textContent("#message"), /Вода/);
    await screenshot("water");
    await move("Down");
    await advance(220);
    await screenshot("outfit-slide");
    await page.reload();
    await click();
    await advance(500);
    for (let i = 0; i < 3; i++) {
      await advance(120);
      await screenshot("stride-" + i);
    }
    await advance(1290);
    await move("Up");
    await advance(3200);
    await move("Up");
    await advance(2820);
    assert.match(await page.textContent("#message"), /Дуля.*←/);
    await screenshot("monster");
    await move("Right");
    await advance(5780);
    await move("Up");
    await advance(700);
    await move("Left");
    await advance(320);
    await move("Left");
    await until(169);
    assert.match(await page.textContent("#message"), /Політ/);
    assert.match(await page.textContent("#points"), /×4/);
    await move("Right");
    await until(179);
    await screenshot("rainbow");
    assert.match(await page.textContent("#points"), /×5/);
    await move("Left");
    await until(228);
    assert.match(await page.textContent("#message"), /Політ/);
    await until(255);
    assert.doesNotMatch(await page.textContent("#message"), /Політ/);
    assert.equal(await phase(), "running");
    assert.deepEqual(errors, []);
    console.log(
      "Pond, monster, bone flight, rainbow pickup path and landing passed",
    );
    target.searchParams.set("practice", "anya");
    await page.goto(target.href);
    await advance(0);
    await click();
    await advance(2350);
    for (let i = 0; i < 4; i++) {
      const hint = await page.textContent("#message");
      assert.match(hint, /×1,5.*[←→]/);
      await move(hint.includes("←") ? "Left" : "Right");
      await advance(860);
    }
    await advance(300);
    assert.equal(await phase(), "running");
    assert.doesNotMatch(await page.textContent("#message"), /Славік|×1,5/);
    target.searchParams.set("practice", "5000");
    target.searchParams.set("seed", "73");
    await page.goto(target.href);
    if (!url.includes("markers"))
      await page.waitForSelector("body[data-jessie=loaded]");
    await advance(0);
    await click();
    await until(5020);
    await screenshot("cart");
    assert.match(await page.textContent("#message"), /Візок/);
    await move("Left");
    await until(5032);
    await move("Right");
    await until(5047);
    await move("Right");
    await until(5066);
    assert.equal(await phase(), "running");
    assert.doesNotMatch(await page.textContent("#message"), /Славік/);
    target.searchParams.set("seed", "66");
    await page.goto(target.href);
    if (!url.includes("markers"))
      await page.waitForSelector("body[data-jessie=loaded]");
    await advance(0);
    await click();
    await advance(550);
    await move("Left");
    await until(5034);
    await move("Right");
    await until(5039);
    await screenshot("late");
    await until(5044);
    await move("Down");
    await advance(500);
    await move("Right");
    await until(5070);
    assert.equal(await phase(), "running");
    assert.doesNotMatch(await page.textContent("#message"), /Славік/);
    assert.match(await score(), /5070/);
    assert.deepEqual(errors, []);
    await waitAudio(() => window.level?.());
    await tap("#music");
    await tap("#effects");
    assert.equal(await phase(), "running");
    await page.reload();
    await advance(0);
    for (const id of ["#music", "#effects"])
      assert.equal(await page.getAttribute(id, "aria-pressed"), "false");
    await click();
    await advance(500);
    assert.deepEqual(await page.evaluate(() => window.sounds), []);
    await tap("#effects");
    await waitAudio(() => window.sounds.length > 0);
    assert.equal(
      await page.evaluate(() => window.sounds.includes("music")),
      false,
    );
    await tap("#music");
    await waitAudio(() => window.level?.());
    assert.deepEqual(errors, []);
    console.log(
      "Audio decoding, loop, effects, pause, independent mutes and reload passed",
    );
    await page.close();
  }
} finally {
  await browser.close();
}
