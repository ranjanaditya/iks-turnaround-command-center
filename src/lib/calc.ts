import { data as d, type Scenario } from "../data/schema";
export { getEntity } from "../data/schema";
export type Explained = {
  value: number | string;
  display: string;
  meaning: string;
  formula: string;
  inputs: string[];
  sources: string[];
  illustrative: boolean;
};
export const explain = (
  value: number | string,
  display: string,
  meaning: string,
  formula: string,
  sources: string[],
  illustrative = false,
  inputs: string[] = [],
): Explained => ({
  value,
  display,
  meaning,
  formula,
  inputs,
  sources,
  illustrative,
});
export const money = (millions: number, decimals = 1) =>
  "$" + millions.toFixed(decimals) + "M";
export const dayText = (day: number) => String(day).padStart(3, "0");
export const removed = d.programmes.filter(
  (p) => p.decision === "pause" || p.decision === "stop",
);
export const base = d.benefits.steps[0],
  overlap = d.benefits.steps[1];
export const totalSpend = d.programmes.reduce((acc, p) => acc + p.spend, 0);
const round = (n: number) => Math.round(n * 1e8) / 1e8;
export function getCapacity({
  scenario = "as-is",
  squadsWithdrawn = 0,
}: { scenario?: Scenario; squadsWithdrawn?: number } = {}) {
  const proxy = d.capacity.totalDemanded / totalSpend;
  const releases = removed.map((p) => Math.round(p.spend * proxy));
  const released = releases.reduce((a, b) => a + b, 0);
  const demanded =
    d.capacity.totalDemanded - (scenario === "recommended" ? released : 0);
  const rows = d.functions.map((f) => {
    const n = f.id === "Technology" ? squadsWithdrawn : 0;
    const low = Math.max(0, f.available - n * d.capacity.squadSize.high),
      high = Math.max(0, f.available - n * d.capacity.squadSize.low);
    return {
      ...f,
      low,
      high,
      gapLow: f.demanded - high,
      gapHigh: f.demanded - low,
      ratio: f.demanded / f.available,
    };
  });
  const low = rows.reduce((a, r) => a + r.low, 0),
    high = rows.reduce((a, r) => a + r.high, 0);
  return {
    rows,
    proxy,
    releases,
    released,
    demanded,
    low,
    high,
    gapLow: demanded - high,
    gapHigh: demanded - low,
    ratio: demanded / high,
    demand: explain(
      demanded,
      (scenario === "recommended" ? "about " : "") + demanded + " FTE",
      "Total demand before further re-scoping. Functional allocations require the baseline review.",
      scenario === "recommended"
        ? d.capacity.totalDemanded +
            " − (" +
            releases.join(" + ") +
            ") ≈ " +
            demanded
        : "Σ exhibit demand = " + demanded,
      ["X3", "X2", "A6"],
      scenario === "recommended",
    ),
  };
}
export function getBenefits({
  scenario = "recommended",
  realisationLow = d.benefits.planningRange.realisationLow,
  realisationHigh = d.benefits.planningRange.realisationHigh,
}: {
  scenario?: Scenario;
  realisationLow?: number;
  realisationHigh?: number;
} = {}) {
  const afterOverlap = round(base.value + overlap.value),
    continuing = round(
      afterOverlap - removed.reduce((s, p) => s + p.claimed, 0),
    ),
    spend = round(totalSpend - removed.reduce((s, p) => s + p.spend, 0));
  const claimed = scenario === "recommended" ? continuing : base.value,
    low = continuing * realisationLow,
    high = continuing * realisationHigh;
  return {
    steps: d.benefits.steps,
    afterOverlap,
    continuing,
    spend,
    claimed,
    low,
    high,
    fullLow: afterOverlap * realisationLow,
    fullHigh: afterOverlap * realisationHigh,
    range: money(Math.round(low), 0) + " to " + money(Math.round(high), 0),
    benefit: explain(
      claimed,
      money(claimed),
      "Claimed 12-month benefit. Finance tests recurring, incremental and net of cost.",
      scenario === "recommended"
        ? [
            base.value,
            Math.abs(overlap.value),
            ...removed.map((p) => p.claimed),
          ].join(" − ") +
            " = " +
            continuing
        : "Σ programme claims = " + base.value,
      ["B0", "B1", "B3", "B4", "B5", "A5"],
    ),
  };
}
const c = d.contract;
export const techMinimum = c.positions.find((p) => p.minimum)!.day!;
export function getDeferredRevenue({ fullScopeDay }: { fullScopeDay: number }) {
  const daily = c.annualValue / 365,
    daysLate = Math.max(0, fullScopeDay - c.clientAsk.startDay),
    amount = daysLate * daily,
    testing = Math.max(0, fullScopeDay - techMinimum);
  const tone =
    fullScopeDay < techMinimum
      ? "critical"
      : fullScopeDay < c.offerDays.internalTargetFrom
        ? "warning"
        : fullScopeDay <= c.offerDays.contractualFullScope
          ? "good"
          : "neutral";
  const flagText = {
    critical: "Inside Technology’s minimum",
    warning: "Under 10 days of testing",
    good: "Inside Operations’ safe range",
    neutral: "Later than the offer",
  }[tone];
  const display = money(amount / 1e6, amount > 0 && amount < 1e6 ? 2 : 1);
  return {
    daily,
    daysLate,
    amount,
    testing,
    tone,
    flagText,
    deferred: explain(
      amount,
      display,
      "First-year revenue deferred against the requested start, before pilot billings.",
      "(" +
        fullScopeDay +
        " − " +
        c.clientAsk.startDay +
        ") × " +
        c.annualValue.toLocaleString("en-GB") +
        " / 365",
      ["X4", "K2"],
    ),
  };
}
export const economics = () => ({
  monthly: c.annualValue / 12,
  capLow: (c.annualValue * c.liabilityCapMonths.low) / 12,
  capHigh: (c.annualValue * c.liabilityCapMonths.high) / 12,
  perFte: c.annualValue / c.fte,
});
export const attritionBaseline = parseFloat(
  d.commitments.find((c) => c.id === "C4")!.current,
);
export const attritionAsk = Number(
  d.commitments.find((c) => c.id === "C4")!.ask.match(/[\d.]+/)![0],
);
export function getTrailingAttrition({
  runRate,
  month = 6,
}: {
  runRate: number;
  month?: number;
}) {
  const m = Math.min(12, Math.max(0, month));
  const value = ((12 - m) * attritionBaseline + m * runRate) / 12;
  return explain(
    value,
    value.toFixed(1) + "%",
    "Trailing voluntary attrition at month " +
      m +
      " with the new rate from month one.",
    "((" +
      (12 - m) +
      " × " +
      attritionBaseline +
      ") + (" +
      m +
      " × " +
      runRate +
      ")) / 12",
    ["C4", "A1", "E4"],
  );
}
export function trajectory(outcome: (typeof d.outcomes)[number], day: number) {
  const t = outcome.trajectory;
  const i = t.findIndex((p) => p.day >= day);
  if (i <= 0) return i === 0 ? t[0].value : t.at(-1)!.value;
  const a = t[i - 1],
    b = t[i];
  return a.value + ((b.value - a.value) * (day - a.day)) / (b.day - a.day);
}
export const ebitdaAverage = () => {
  const o = d.outcomes.find((o) => o.id === "O3")!;
  return (o.current + o.target) / 2;
};
export const ownership = () => ({
  needed: d.ceoReframe.redProgrammes * d.ceoReframe.hoursPerProject,
  available: d.ceoReframe.hoursAvailable,
  perProgramme: d.ceoReframe.hoursAvailable / d.programmes.length,
});
export function incidentKpis(step: number, squadWithdrawn = false) {
  return Object.assign(
    {},
    d.inject.kpiStart,
    squadWithdrawn ? { technology: d.inject.shocks[1].kpi.technology } : {},
    ...d.inject.shocks.slice(0, Math.max(0, step)).map((s) => s.kpi),
    step > d.inject.shocks.length ? d.inject.kpiAfterAnswer : {},
  ) as typeof d.inject.kpiStart;
}
export const range = (low: number, high: number) =>
  low === high ? String(low) : low + " to " + high;
export const phaseAt = (day: number) =>
  d.roadmap.phases.find((p) => day >= p.from && day <= p.to) ??
  d.roadmap.phases[0];
