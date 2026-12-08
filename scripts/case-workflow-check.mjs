import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";

const url = process.env.PREVIEW_URL || "http://127.0.0.1:4187";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [1440, 390]) {
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      reducedMotion: "reduce",
    });
    const p = await context.newPage();
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const nav = (name) =>
      p
        .getByRole("navigation", { name: "Case screens" })
        .getByRole("button", { name })
        .click();
    const d6 = p.locator(".decision-row[data-node=D6]");
    const check = (name) => p.getByRole("checkbox", { name, exact: true });
    const print = p.locator(".print-readout");
    async function ask(q) {
      await p.getByRole("textbox", { name: "Ask PMO Copilot" }).fill(q);
      await p.getByRole("button", { name: "Send question" }).click();
      return p
        .locator(".exchange")
        .filter({ has: p.getByText(q, { exact: true }) })
        .last()
        .locator(".agent-answer");
    }
    assert.equal((await p.goto(url)).status(), 200);
    await expect(p.locator(".screen-answer h1")).toContainText(
      "renegotiate five commitments",
    );
    await expect(p.locator(".screen-answer .screen-head")).toContainText(
      "Pause the new service launch and stop the operating model redesign",
    );
    await p.getByRole("button", { name: "As-is", exact: true }).click();
    await p.getByRole("slider", { name: "Turnaround day" }).fill("30");
    await d6.click();
    await expect(d6).toHaveAttribute("aria-pressed", "false");
    await expect(check("COO sign-off")).toBeDisabled();
    await p.getByTitle("Ask PMO Copilot", { exact: true }).click();
    await expect(await ask("What if attrition runs at 13%?")).toContainText(
      "reaches 19% exactly",
    );
    await ask("Draft the fortnightly CEO readout");
    const draft = p.locator(".draft-text");
    await expect(draft).toContainText(
      "7 programmes, $28.0M originally claimed on $12.0M spend",
    );
    await expect(draft).toContainText("Technology has 14 FTE");
    await expect(draft).toContainText("readiness sign-off is pending");
    await p.keyboard.press("Escape");
    await p.keyboard.press("Escape");
    await expect(print).toContainText(
      "7 programmes, $28.0M originally claimed",
    );
    await nav("2 Commitments");
    await expect(p.locator(".commit-item")).toHaveCount(7);
    for (const item of await p.locator(".commit-item").all()) {
      await item.locator(".commit-row").click();
      await expect(item.locator(".detail")).toContainText("Judged at day 180");
      assert.ok(await item.locator(".detail .source").count());
    }
    await p.getByRole("slider", { name: /New annualised/ }).fill("19");
    await expect(p.locator("#attrition-calculator .big-result")).toContainText(
      "22.0%",
    );
    await nav("3 Portfolio");
    await expect(p.locator(".fte-total")).toContainText("79 FTE against 47");
    await p.getByRole("switch", { name: "Apply pause and stop" }).click();
    await expect(p.locator(".fte-total")).toContainText("53 FTE against 47");
    await p.getByRole("switch", { name: "CTO withdraws a squad" }).click();
    await nav("8 Stress test");
    await expect(p.locator(".kpi-strip")).toContainText("9 to 10 FTE");
    await nav("3 Portfolio");
    await p.getByRole("switch", { name: "CTO withdraws a squad" }).click();
    await nav("4 Roadmap");
    await p.getByRole("slider", { name: "Turnaround day" }).fill("90");
    await p
      .getByRole("button", {
        name: "Decision rights and Finance baseline, day 30",
      })
      .click();
    await expect(p.locator("#critical-path .detail")).toContainText(
      "Due by this day",
    );
    await expect(p.locator(".phase-current")).toHaveCount(4);
    await nav("6 $16M deal");
    const launch = p.getByRole("slider", { name: "Full-scope day" });
    for (const [day, deferred] of [
      [100, "$1.8M"],
      [120, "$2.6M"],
      [140, "$3.5M"],
    ]) {
      await launch.fill(String(day));
      await expect(p.locator("#readiness-timeline .stat-pair")).toContainText(
        deferred,
      );
    }
    await p.getByRole("button", { name: "Draft client note" }).click();
    await expect(draft).toContainText("Day 120");
    await expect(draft).not.toContainText("100 to 110");
    await expect(draft).not.toContainText("140");
    await expect(draft).toContainText(
      "two integrations and the new clinical workflow",
    );
    await p.keyboard.press("Escape");
    await p.keyboard.press("Escape");
    await check("Integrations").check();
    await check("Staffing").check();
    await expect(check("CTO sign-off")).toBeDisabled();
    await nav("7 Stakeholders");
    await expect(check("Staffing")).toBeChecked();
    await check("Client dependencies").check();
    await check("COO sign-off").check();
    await check("CTO sign-off").check();
    await p.reload();
    await expect(
      p.getByText("Readiness signed off", { exact: true }),
    ).toBeVisible();
    await nav("1 Answer");
    for (const decision of await p.locator(".decision-row").all())
      await decision.click();
    await expect(d6).toContainText("decided day 090");
    await nav("5 Operating system");
    const log = p
      .locator(".panel")
      .filter({ has: p.getByRole("heading", { name: "Decision log" }) });
    await expect(log.locator("tbody tr")).toHaveCount(6);
    await expect(log.locator("tbody tr").last()).toContainText("CEO");
    await nav("8 Stress test");
    await p.clock.install();
    await p.getByRole("button", { name: /Start timer/ }).click();
    await p.clock.fastForward(2000);
    await p.getByRole("button", { name: "Run the live inject" }).click();
    await expect(p.locator(".kpi-strip")).toContainText("$22.0M");
    await p.getByRole("button", { name: "Log response" }).click();
    await nav("5 Operating system");
    await expect(p.locator(".sensor.tripped")).toContainText("Scope");
    await p.clock.fastForward(5000);
    await nav("8 Stress test");
    await expect(p.getByRole("button", { name: /Pause timer/ })).toBeVisible();
    const clock = (await p.locator(".countdown").innerText()).match(
      /(\d+):(\d\d)/,
    );
    assert.ok(Number(clock[1]) * 60 + Number(clock[2]) <= 293);
    await p.getByRole("button", { name: "Log response" }).click();
    await expect(p.locator(".kpi-strip")).toContainText(
      "Staged against redesign milestones",
    );
    await p.getByRole("button", { name: "Log response" }).click();
    await expect(p.locator(".kpi-strip")).toContainText(
      "One owner each, weekly red review",
    );
    await p.getByRole("button", { name: "Reveal recommendation" }).click();
    await expect(p.locator(".kpi-strip")).toContainText("$13.8M");
    await expect(p.locator(".answer-card")).toContainText(/pause/i);
    await p.getByTitle("Ask PMO Copilot", { exact: true }).click();
    await ask("Draft the fortnightly CEO readout");
    for (const fact of [
      "5 continuing programmes, $13.8M claimed on $8.0M spend",
      "6 of 6 decisions recorded",
      "T5 is tripped",
      "CEO approval recorded on day 090",
      "cleared for Sales",
    ]) {
      await expect(draft).toContainText(fact);
    }
    await expect(print).toContainText("T5 is tripped");
    await expect(print).toContainText("cleared for Sales");
    await p.keyboard.press("Escape");
    await p.keyboard.press("Escape");
    await nav("6 $16M deal");
    await check("Staffing").uncheck();
    await expect(check("COO sign-off")).not.toBeChecked();
    await expect(check("CTO sign-off")).toBeDisabled();
    await expect(print).toContainText(
      "CEO approval recorded on day 090. COO and CTO readiness sign-off is pending",
    );
    assert.deepEqual(errors, []);
    await context.close();
    console.log("Passed the signed-out case workflow at " + width + " px.");
  }
} finally {
  await browser.close();
}
