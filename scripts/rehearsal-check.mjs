import { chromium } from "@playwright/test";
import { writeFile, mkdir } from "node:fs/promises";
const browser = await chromium.launch({ channel: "chrome" });
const out = process.env.CHECK_OUTPUT || "test-results";
await mkdir(out, { recursive: true });
const measures = {};
try {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "no-preference",
  });
  const page = await ctx.newPage();
  await page.goto(process.env.PREVIEW_URL || "http://127.0.0.1:4187/");
  await page.waitForSelector(".engine");
  await page.waitForFunction(() => !document.querySelector(".app.boot"));
  measures.bootMs = await page.evaluate(() => Math.round(performance.now()));
  await page
    .getByRole("button", { name: "Effects and presenter tools" })
    .click();
  await page.getByRole("button", { name: /^Full/ }).click();
  await page.waitForTimeout(250);
  measures.animation = await page.evaluate(
    () =>
      new Promise((resolve) => {
        let start, last;
        const frames = [];
        function sample(t) {
          start ??= t;
          if (last) frames.push(t - last);
          last = t;
          if (t - start >= 3000) {
            frames.sort((a, b) => a - b);
            resolve({
              averageFps: +((frames.length * 1000) / (t - start)).toFixed(1),
              medianFrameMs: +frames[Math.floor(frames.length / 2)].toFixed(2),
              p95FrameMs: +frames[Math.floor(frames.length * 0.95)].toFixed(2),
            });
          } else requestAnimationFrame(sample);
        }
        requestAnimationFrame(sample);
      }),
  );
  await page.getByRole("slider", { name: "Turnaround day" }).fill("34");
  await page.locator(".decision-row").first().click();
  await page.reload();
  if (!(await page.locator(".decision-row.taken").first().isVisible()))
    throw Error("Decision did not persist");
  await page.clock.install();
  await page.getByRole("button", { name: "Start the 3-minute tour" }).click();
  await page
    .locator("[data-tour]")
    .getByRole("button", { name: "Auto-play" })
    .click();
  for (let i = 0; i < 8; i++) {
    await page.clock.fastForward("00:20");
    await page.waitForFunction(
      (i) =>
        i === 7
          ? !document.querySelector("[data-tour]")
          : document
              .querySelector("[data-tour] .meta")
              .textContent.includes(i + 2 + " of 8"),
      i,
    );
  }
  console.log("Verified all eight timed tour stops");
  measures.tourAutoplaySeconds = 160;
  await page.getByRole("button", { name: "Run the live inject" }).click();
  await page.getByRole("button", { name: "Auto-play", exact: true }).click();
  for (let i = 0; i < 4; i++) {
    await page.clock.fastForward(3000);
  }
  await page.locator(".answer-card").waitFor();
  measures.injectAutoplaySeconds = 12;
  await page.keyboard.press("t");
  await page.getByRole("button", { name: /Pause timer/ }).waitFor();
  await page.clock.runFor(260);
  await page.clock.fastForward("01:05");
  await page.clock.runFor(250);
  if (!(await page.locator(".countdown").innerText()).includes("3:55"))
    throw Error(
      "Script timer drift: " + (await page.locator(".countdown").innerText()),
    );
  await page.keyboard.press("t");
  await page.getByRole("button", { name: /Start timer/ }).waitFor();
  await page.clock.fastForward("00:15");
  if (!(await page.locator(".countdown").innerText()).includes("3:55"))
    throw Error("Pause did not hold");
  await page.keyboard.press("t");
  await page.getByRole("button", { name: /Pause timer/ }).waitFor();
  await page.clock.runFor(260);
  await page.clock.fastForward("03:55");
  await page.clock.runFor(250);
  await page.waitForFunction(() =>
    document.querySelector(".countdown").innerText.includes("0:00"),
  );
  measures.rehearsalSeconds = 300;
  await page.emulateMedia({ media: "print" });
  await page.setViewportSize({ width: 688, height: 1032 });
  measures.readoutHeightPx = await page
    .locator(".print-readout")
    .evaluate((el) => el.getBoundingClientRect().height);
  if (measures.readoutHeightPx > 1032)
    throw Error("Base readout exceeds A4 printable area");
  await page
    .locator(".print-readout")
    .screenshot({ path: out + "/ceo-readout-print.png" });
  await writeFile(out + "/rehearsal.json", JSON.stringify(measures, null, 2));
  console.log(measures);
} finally {
  await browser.close();
}
