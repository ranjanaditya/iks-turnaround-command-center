import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
const require = createRequire(import.meta.url);
const url = process.env.PREVIEW_URL || "http://127.0.0.1:4187";
const out = process.env.CHECK_OUTPUT || "test-results";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  reducedMotion: "reduce",
});
const page = await context.newPage();
const errors = [],
  layout = [],
  access = [],
  screens = [
    "answer",
    "commitments",
    "portfolio",
    "roadmap",
    "operating-system",
    "deal",
    "stakeholders",
    "stress-test",
  ];
page.on("pageerror", (e) => errors.push(e.message));
const goto = async (i) => {
  await page
    .getByRole("navigation", { name: "Case screens" })
    .getByRole("button")
    .nth(i)
    .click();
  await page
    .locator(".screen-" + screens[i] + " .panel")
    .first()
    .waitFor();
};
try {
  await page.goto(url);
  await page.waitForSelector(".engine");
  await page.evaluate(() => document.fonts.ready);
  for (const theme of ["Command", "Board"]) {
    if (theme === "Board")
      await page.getByRole("button", { name: "Switch to Board theme" }).click();
    for (const [width, height] of [
      [1440, 900],
      [1280, 720],
      [1920, 1080],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      for (let i = 0; i < screens.length; i++) {
        await goto(i);
        await page.mouse.move(0, 0);
        const details = await page.evaluate(() => {
          const title = document.querySelector("h1"),
            rect = title.getBoundingClientRect(),
            lh = parseFloat(getComputedStyle(title).lineHeight);
          return {
            width: document.documentElement.scrollWidth,
            headlineLines: Math.round(rect.height / lh),
          };
        });
        layout.push({
          theme,
          width,
          height,
          screen: screens[i],
          ...details,
          viewport: width,
        });
        if (width === 1440) {
          await page.screenshot({
            path: path.join(
              out,
              theme.toLowerCase() + "-" + screens[i] + ".png",
            ),
          });
          await page.addScriptTag({
            path: require.resolve("axe-core/axe.min.js"),
          });
          const report = await page.evaluate(() =>
            window.axe.run(document, {
              runOnly: {
                type: "tag",
                values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"],
              },
            }),
          );
          access.push({
            theme,
            screen: screens[i],
            violations: report.violations.map((v) => ({
              id: v.id,
              count: v.nodes.length,
              sample: v.nodes
                .slice(0, 3)
                .map((n) => ({ target: n.target, summary: n.failureSummary })),
            })),
          });
        }
      }
    }
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole("button", { name: "Switch to Command theme" }).click();
  await goto(0);
  await page.locator(".decision-row").first().click();
  await goto(4);
  if (
    !(await page
      .getByText("Pause the new service launch", { exact: true })
      .isVisible())
  )
    throw Error("Decision log missing");
  await goto(7);
  await page.getByText("Run the live inject", { exact: true }).click();
  await page.getByText("Log response", { exact: true }).click();
  await page.screenshot({ path: path.join(out, "incident-shock-two.png") });
  await goto(4);
  if (
    !(await page
      .locator(".sensor.tripped")
      .getByText("Scope", { exact: true })
      .isVisible())
  )
    throw Error("T5 did not trip");
  await goto(7);
  await page.getByText("Log response", { exact: true }).click();
  await page.getByText("Log response", { exact: true }).click();
  await page.getByText("Reveal recommendation", { exact: true }).click();
  if (!(await page.locator(".answer-card").isVisible()))
    throw Error("Inject did not resolve");
  await goto(5);
  await page.getByRole("slider", { name: "Full-scope day" }).fill("140");
  if (!(await page.locator(".stat-pair").first().innerText()).includes("$3.5M"))
    throw Error("Deal simulator mismatch");
  await goto(2);
  await page.getByTitle("Ask PMO Copilot", { exact: true }).click();
  await page
    .getByRole("button", { name: "Why is this a constraint problem?" })
    .click();
  await page.locator(".agent-answer").waitFor();
  await page.screenshot({ path: path.join(out, "portfolio-copilot.png") });
  await page
    .getByRole("textbox", { name: "Ask PMO Copilot" })
    .fill("What if full scope moves to day 140?");
  await page.getByRole("button", { name: "Send question" }).click();
  await page.getByText(/Full scope at day 140 defers about/).waitFor();
  await page.keyboard.press("Escape");
  await goto(0);
  await page.getByRole("button", { name: "Start the 3-minute tour" }).click();
  for (let i = 1; i < 8; i++) {
    await page.keyboard.press("ArrowRight");
    await page.locator(".screen-" + screens[i]).waitFor();
  }
  await page.keyboard.press("ArrowRight");
  if (await page.locator("[data-tour]").count())
    throw Error("Tour did not finish");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await goto(1);
  await page.getByRole("slider", { name: /New annualised/ }).fill("19");
  await goto(7);
  await page.getByText("Restart inject", { exact: true }).click();
  await page.getByText("Run the live inject", { exact: true }).click();
  await page.keyboard.press("t");
  await page.getByText("Pause timer", { exact: false }).waitFor();
  await goto(0);
  await page.getByRole("button", { name: "Start the 3-minute tour" }).click();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Escape");
  await page.getByTitle("Ask PMO Copilot", { exact: true }).click();
  await page
    .getByRole("textbox", { name: "Ask PMO Copilot" })
    .fill("Tell me about the weather");
  await page.getByRole("button", { name: "Send question" }).click();
  await page
    .locator(".agent-answer")
    .filter({ hasText: "That isn't in the case data" })
    .waitFor();
  await page.keyboard.press("Escape");
  await page.emulateMedia({ media: "print" });
  await page.setViewportSize({ width: 688, height: 1032 });
  await page
    .locator(".print-readout")
    .screenshot({ path: path.join(out, "ceo-readout-print.png") });
  console.log(
    "Verified decision log, T5, four shocks, contract day 140, copilot tools, keyboard tour, timer, offline reload and print layout.",
  );
} finally {
  await writeFile(
    path.join(out, "checks.json"),
    JSON.stringify({ errors, layout, access }, null, 2),
  );
  await browser.close();
}
console.log(
  JSON.stringify(
    {
      errors,
      overflow: layout.filter((c) => c.width > c.viewport),
      longHeadlines: layout.filter(
        (c) => c.viewport >= 1024 && c.headlineLines > 2,
      ),
      axe: access
        .filter((a) => a.violations.length)
        .map((a) => [a.theme, a.screen, a.violations.map((v) => v.id)]),
    },
    null,
    2,
  ),
);
