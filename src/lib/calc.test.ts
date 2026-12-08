import { describe, expect, it } from "vitest";
import {
  getCapacity,
  getBenefits,
  getDeferredRevenue,
  getTrailingAttrition,
  ownership,
  economics,
  ebitdaAverage,
  trajectory,
  incidentKpis,
  phaseAt,
  getEntity,
} from "./calc";
import { data as d, validation } from "../data/schema";
describe("Exhibit 3 and the capacity proxy", () => {
  it("preserves the five as-is demand ratios and original total", () => {
    const c = getCapacity();
    expect(c.rows.map((r) => r.ratio.toFixed(2))).toEqual([
      "1.69",
      "1.64",
      "1.80",
      "1.60",
      "1.71",
    ]);
    expect([c.demanded, c.high, c.ratio.toFixed(2)]).toEqual([79, 47, "1.68"]);
  });
  it("uses the portfolio average without inventing functional releases", () => {
    const c = getCapacity({ scenario: "recommended" });
    expect(c.proxy.toFixed(1)).toBe("6.6");
    expect(c.releases).toEqual([18, 8]);
    expect([c.released, c.demanded, c.gapHigh]).toEqual([26, 53, 6]);
    expect(c.rows[0].demanded).toBe(27);
    expect(c.demand.illustrative).toBe(true);
  });
  it.each([
    [1, 9, 10, 13, 14],
    [2, 4, 6, 17, 19],
  ])(
    "withdraws %i squad(s) as a range",
    (squadsWithdrawn, low, high, gapLow, gapHigh) => {
      expect(getCapacity({ squadsWithdrawn }).rows[1]).toMatchObject({
        low,
        high,
        gapLow,
        gapHigh,
      });
    },
  );
});
describe("Claimed benefits and contract economics", () => {
  it("reconciles both claimed ceilings, continuing spend, and illustrative ranges", () => {
    const b = getBenefits();
    expect([
      b.steps[0].value,
      b.afterOverlap,
      b.continuing,
      b.steps[0].spend,
      b.spend,
    ]).toEqual([28, 22, 13.8, 12, 8]);
    expect(
      [b.low, b.high, b.fullLow, b.fullHigh].map((v) => v.toFixed(1)),
    ).toEqual(["5.1", "9.2", "8.1", "14.7"]);
    expect(b.range).toBe("$5M to $9M");
    expect(getBenefits({ scenario: "as-is" }).claimed).toBe(28);
  });
  it.each([
    [60, "$0.0M", 0, "critical"],
    [75, "$0.66M", 0, "critical"],
    [90, "$1.3M", 0, "warning"],
    [99, "$1.7M", 9, "warning"],
    [100, "$1.8M", 10, "good"],
    [120, "$2.6M", 30, "good"],
    [140, "$3.5M", 50, "neutral"],
  ])("calculates launch day %i", (day, cost, testing, tone) => {
    const r = getDeferredRevenue({ fullScopeDay: Number(day) });
    expect([r.deferred.display, r.testing, r.tone]).toEqual([
      cost,
      testing,
      tone,
    ]);
    expect(Math.round(r.daily)).toBe(43836);
  });
  it("reconciles monthly fees, liability limits and revenue per FTE", () => {
    const e = economics();
    expect(e.monthly / 1e6).toBeCloseTo(1.33, 2);
    expect([e.capLow, e.capHigh, Math.floor(e.perFte / 1000) * 1000]).toEqual([
      24000000, 48000000, 355000,
    ]);
  });
});
describe("Outcomes, governance and the live inject", () => {
  it.each([
    [13, 6, "19.0%"],
    [19, 6, "22.0%"],
    [13, 0, "25.0%"],
    [13, 12, "13.0%"],
  ])("computes the trailing window", (r, m, display) =>
    expect(
      getTrailingAttrition({ runRate: Number(r), month: Number(m) }).display,
    ).toBe(display),
  );
  it("distinguishes average margin from exit margin and interpolates milestones", () => {
    expect(ebitdaAverage()).toBe(18);
    expect(trajectory(d.outcomes[2], 180)).toBe(19.5);
    expect(trajectory(d.outcomes[0], 45)).toBe(91);
  });
  it("calculates ownership time and phase boundaries", () => {
    const h = ownership();
    expect([h.needed, h.available, h.perProgramme.toFixed(1)]).toEqual([
      65,
      4,
      "0.6",
    ]);
    expect([30, 31, 60, 61, 90, 91].map((v) => phaseAt(v).id)).toEqual([
      "PH1",
      "PH2",
      "PH2",
      "PH3",
      "PH3",
      "PH4",
    ]);
  });
  it("applies each shock cumulatively and defers continuing benefit until the answer", () => {
    expect(incidentKpis(0)).toEqual(d.inject.kpiStart);
    expect(incidentKpis(1).claimed).toBe("$22.0M");
    expect(incidentKpis(2).technology).toBe("9 to 10 FTE");
    expect(incidentKpis(4).claimed).toBe("$22.0M");
    expect(incidentKpis(5).claimed).toBe("$13.8M");
  });
  it("validates the seed and resolves answer citations", () => {
    expect(validation.success).toBe(true);
    for (const a of [...d.copilot.demoAnswers, ...d.copilot.whatIfs])
      for (const id of a.sources) expect(getEntity(id), id).toBeTruthy();
  });
});
