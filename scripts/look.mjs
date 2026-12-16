import { chromium } from "playwright";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => console.log(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text());
  });
  await p.goto(process.argv[2] || "http://127.0.0.1:4173/Jessy-Surf/");
  await p.waitForSelector(
    "body[data-anya=loaded][data-jessie=loaded][data-slavik=loaded]",
    { timeout: 8000 },
  );
  for (const [width, height] of [
    [1152, 720],
    [390, 844],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(450);
    await p.screenshot({ path: "/tmp/look" + width + ".png" });
  }
  await p.keyboard.press("Enter");
  await p.waitForTimeout(600);
  await p.screenshot({ path: "/tmp/run.png" });
} finally {
  await b.close();
}
