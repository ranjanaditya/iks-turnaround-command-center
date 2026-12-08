import { chromium } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const localFile of [false, true]) {
    const ctx = await browser.newContext(),
      page = await ctx.newPage();
    page.on("console", (m) => {
      if (m.type() === "error") console.log("console", m.text().slice(0, 250));
    });
    page.on("pageerror", (e) => console.log("page error", e.message));
    page.on("requestfailed", (r) =>
      console.log("request failed", r.url().slice(0, 200), r.failure()),
    );
    const url = localFile
      ? pathToFileURL(resolve("dist/Turnaround Command Center.html")).href
      : "http://127.0.0.1:4187/";
    if (localFile) await ctx.setOffline(true);
    await page.goto(url);
    await page.locator(".engine").waitFor();
    if (!localFile) {
      await page.evaluate(() => navigator.serviceWorker.ready);
      await page.waitForFunction(() => !!navigator.serviceWorker.controller);
      await ctx.setOffline(true);
      await page.reload({ waitUntil: "domcontentloaded" });
    }
    for (const selector of [
      ".gate-ring .metric",
      ".out-label .metric",
      ".fact:nth-child(1) .metric",
      ".fact:nth-child(2) .metric",
      ".fact:nth-child(3) .metric",
    ]) {
      await page.locator(selector).first().click();
      const readout = page.getByLabel("Explain value");
      await readout.waitFor();
      if (
        !(await readout.locator("code").innerText()).trim() ||
        !(await readout.locator(".chip.source").count())
      )
        throw Error("Missing formula or citation");
      await page.keyboard.press("Escape");
    }
    await page.getByRole("button", { name: "Evidence", exact: true }).click();
    await page.getByPlaceholder("Search by ID, claim or source").fill("E12");
    await page.locator("#src-E12 a").waitFor();
    await page.keyboard.press("Escape");
    console.log(
      "Offline formula readouts and evidence lookup passed:",
      localFile ? "standalone" : "cached site",
    );
    await page
      .getByRole("button", { name: "8 Stress test", exact: true })
      .click({ timeout: 3500 });
    await page.getByRole("button", { name: "Run the live inject" }).click();
    console.log("Offline incident running", localFile);
    await ctx.close();
  }
} finally {
  await browser.close();
}
