import { data as d } from "../data/schema";
import {
  getCapacity,
  getBenefits,
  getTrailingAttrition,
  getDeferredRevenue,
  ownership,
  money,
  range,
  attritionAsk,
} from "../lib/calc";
import type { Stored } from "../lib/store";
import { caseBrief } from "../lib/brief";
export type Trace = { name: string; input: string; result: string; ms: number };
export type Answer = {
  q: string;
  text: string;
  sources: string[];
  trust: string;
  tools: Trace[];
  draft?: boolean;
  notice?: string;
};
export const guard = (s: string) => {
  const normal = (v: string) => v.toLowerCase().replace(/[’‘]/g, "'");
  return d.claimGuard.find(
    (g) =>
      normal(s).includes(normal(g.avoid)) ||
      g.match.some((m) => normal(s).includes(normal(m))),
  );
};
function fill(template: string, context: Record<string, string | number>) {
  return template.replace(/{{([\w.]+)}}/g, (_, key) =>
    String(context[key] ?? ""),
  );
}
export function ask(
  q: string,
  state: Stored,
  screen = "answer",
  direct?: string,
): Answer {
  const traces: Trace[] = [];
  function run<T>(
    name: string,
    input: object,
    fn: () => T,
    describe: (t: T) => string,
  ) {
    const start = performance.now();
    const result = fn();
    traces.push({
      name,
      input: JSON.stringify(input),
      result: describe(result),
      ms: Math.max(0.01, performance.now() - start),
    });
    return result;
  }
  const result = (
    text: string,
    sources: string[],
    trust = "From the recommendation",
    draft = false,
  ): Answer => ({ q, text, sources, trust, tools: traces, draft });
  const lower = q.trim().toLowerCase();
  direct ??= d.copilot.suggested.find(
    (v) => v.q.toLowerCase() === lower,
  )?.answer;
  const guarded = guard(q);
  const simulatingLaunch =
    guarded?.id === "G3" &&
    (/^what if\b/i.test(lower) || /^full[- ]scope\b.*\?$/.test(lower)) &&
    d.copilot.whatIfs.some(
      (w) => w.id === "W1" && new RegExp(w.pattern, "i").test(q),
    );
  if (guarded && !simulatingLaunch)
    return result(
      guarded.sayInstead,
      [
        ["A6", "X3"],
        ["B5", "A5"],
        ["K2"],
        ["X4"],
        ["C1"],
        ["C3", "P3"],
        ["C4", "A1"],
        ["P5"],
        ["X5", "E11"],
      ][d.claimGuard.indexOf(guarded)],
      "Claim corrected",
    );
  if (!direct)
    for (const w of d.copilot.whatIfs) {
      const match = q.match(new RegExp(w.pattern, "i"));
      if (!match) continue;
      const n = Number(w.value ?? match[1]);
      let vars: Record<string, string | number> = {};
      if (w.id === "W1") {
        if (n < d.contract.simulator.min || n > d.contract.simulator.max)
          return result(
            "Choose a full-scope day within the launch window, " +
              d.contract.simulator.min +
              " to " +
              d.contract.simulator.max +
              ".",
            w.sources,
            "Not in the case data",
          );
        const r = run(
          w.tool,
          { fullScopeDay: n },
          () => getDeferredRevenue({ fullScopeDay: n }),
          (v) => v.deferred.display,
        );
        vars = {
          fullScopeDay: n,
          deferred: r.deferred.display,
          daysLate: r.daysLate,
          flagText: r.flagText,
        };
      }
      if (w.id === "W2") {
        if (
          !/what if|run[- ]?rate|runs? at/i.test(q) &&
          /reach|target|below/i.test(q)
        )
          continue;
        const r = run(
          w.tool,
          { runRate: n, month: 6 },
          () => getTrailingAttrition({ runRate: n }),
          (v) => v.display,
        );
        vars = {
          runRate: n,
          ttm: Number(r.value).toFixed(1),
          verdict:
            Number(r.value) < attritionAsk
              ? "That meets the below-19% target on paper."
              : Number(r.value) === attritionAsk
                ? "That reaches 19% exactly. The original target requires a rate below 19%."
                : "That misses the below-19% target. Commit to a 2 to 3 point trailing improvement.",
        };
      }
      if (w.id === "W3") {
        if (n > 100)
          return result(
            "Choose a realisation rate from 0% to 100%.",
            w.sources,
            "Not in the case data",
          );
        const b = run(
          w.tool,
          { realisationLow: n / 100, realisationHigh: n / 100 },
          () =>
            getBenefits({ realisationLow: n / 100, realisationHigh: n / 100 }),
          (v) => money(v.low),
        );
        vars = { realisation: n, planned: money(b.low) };
      }
      if (w.id === "W4") {
        const t = run(
          w.tool,
          { squadsWithdrawn: n },
          () =>
            getCapacity({ squadsWithdrawn: n }).rows.find(
              (r) => r.id === "Technology",
            )!,
          (v) => range(v.low, v.high) + " FTE",
        );
        vars = { techLow: t.low, techHigh: t.high };
      }
      const template =
        w.id === "W2"
          ? "A {{runRate}}% annualised run-rate from month one gives a trailing-12-month rate of {{ttm}}% at month six. {{verdict}}"
          : w.template;
      return result(fill(template, vars), w.sources, w.trust);
    }
  if (direct === "screen" || lower === "explain this screen") {
    const sc = d.screens.find((s) => s.id === screen)!,
      beat = d.tour.find((t) => t.screen === screen)!;
    const sources = [
      ["D1", "O1", "O2", "O3"],
      ["C3", "C4"],
      ["X3", "A6"],
      ["R1", "R2"],
      ["X3", "T5"],
      ["X4", "K2"],
      ["D5", "D6"],
      ["B5", "X5"],
    ][sc.n - 1];
    return result([sc.headline, ...beat.points].join("\n• "), sources);
  }
  if (direct === "risks" || /risk radar|flagged risks/.test(lower))
    return result(d.riskRadar.map((r) => r.flag + "\n" + r.why).join("\n\n"), [
      ...new Set(d.riskRadar.flatMap((r) => r.sources)),
    ]);
  const memo = q.match(/(?:decision|memo)\s*(?:for\s*)?(D[1-6])/i);
  if (memo) {
    const v = d.decisions.find((x) => x.id === memo[1].toUpperCase())!;
    return result(
      v.title + "\nDecider: " + v.decider + "\nIf deferred: " + v.consequence,
      [v.id, ...v.programmes],
      "Judgement",
      true,
    );
  }
  if (/(?:draft|note).*counter.?offer|counter.?offer.*(?:draft|note)/i.test(q))
    return result(
      "We propose a controlled pilot wave, followed by contractual full scope once the integrations and staffing gates are met.\n\n" +
        d.contract.offer
          .filter((t) => !t.critical && t.term !== "Line for Sales")
          .map(
            (t) =>
              t.term +
              " — " +
              (t.term === "Day " + d.contract.offerDays.contractualFullScope
                ? "Contractual full scope, with an incentive for early delivery."
                : t.proposal),
          )
          .join("\n\n"),
      ["X4", "K2", "A3"],
      "Judgement",
      true,
    );
  const ordered = d.copilot.demoAnswers
    .map((a) => ({
      a,
      score: a.intent.filter((i) => lower.includes(i)).length,
    }))
    .sort((a, b) => b.score - a.score);
  const answer = direct
    ? d.copilot.demoAnswers.find((a) => a.id === direct)
    : ordered[0].score
      ? ordered[0].a
      : undefined;
  if (!answer)
    return result(
      d.copilot.fallback +
        "\n" +
        d.copilot.suggested
          .slice(0, 3)
          .map((s) => "• " + s.q)
          .join("\n"),
      [],
      "Not in the case data",
    );
  const vars: Record<string, string | number> = {};
  for (const tool of answer.tools) {
    const input = tool.input;
    if (tool.tool === "getCapacity") {
      const c = run(
        tool.tool,
        input,
        () => getCapacity(),
        (v) => v.demand.display,
      );
      Object.assign(vars, {
        "capacity.demanded": c.demanded,
        "capacity.available": c.high,
        "capacity.opsGap": c.rows[0].gapHigh,
        "capacity.techGap": c.rows[1].gapHigh,
      });
    }
    if (tool.tool === "getBenefits") {
      const b = run(
        tool.tool,
        input,
        () => getBenefits(),
        (v) => v.benefit.display,
      );
      Object.assign(vars, {
        "benefits.continuing": money(b.continuing),
        "benefits.spend": money(b.spend),
        "benefits.range": b.range,
      });
    }
    if (tool.tool === "getTrailingAttrition") {
      const rate = "runRate" in input ? input.runRate! : 13;
      const r = run(
        tool.tool,
        input,
        () => getTrailingAttrition({ runRate: rate }),
        (v) => v.display,
      );
      vars["attrition.at" + rate] = Number(r.value).toFixed(1);
    }
    if (tool.tool === "getDeferredRevenue") {
      const r = run(
        tool.tool,
        input,
        () =>
          getDeferredRevenue({
            fullScopeDay: d.contract.offerDays.contractualFullScope,
          }),
        (v) => v.deferred.display,
      );
      vars["revenue.deferred120"] = r.deferred.display;
    }
  }
  if (answer.id === "Q9") {
    const c = run("ownership", {}, ownership, (v) => v.needed + " hours");
    vars["ceo.hoursNeeded"] = c.needed;
    vars["ceo.hoursAvailable"] = c.available;
  }
  if (answer.id === "Q7") {
    const brief = caseBrief(state);
    return result(
      [
        "CEO readout, fortnight to day " + state.day,
        brief.portfolio +
          " " +
          Object.keys(state.decided).length +
          " of " +
          d.decisions.length +
          " decisions recorded.",
        brief.outcomeBasis +
          ": " +
          brief.outcomes.map((o) => o.name + " " + o.display).join(", ") +
          ". Day-180 terms are 96% SLA, 75 days for non-integration starts and a Finance-certified 19.5% EBITDA exit run-rate.",
        brief.finance,
        brief.terms + " " + brief.approval,
        brief.risk +
          " Verify the quality programme’s self-reported status by day " +
          d.benefits.financeTestsDue +
          ".",
      ].join("\n\n"),
      [...answer.sources, "X3", "A8", "T5"],
      answer.trust,
      true,
    );
  }
  if (answer.id === "Q4")
    return result(
      fill(answer.answer, vars) +
        "\nA 13% run-rate reaches exactly 19.0%. To finish below 19%, the new run-rate must be lower than 13%.",
      answer.sources,
      answer.trust,
    );
  return result(
    fill(answer.answer, vars),
    answer.sources,
    answer.trust,
    answer.draft,
  );
}
