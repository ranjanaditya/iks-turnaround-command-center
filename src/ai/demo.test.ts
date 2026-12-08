import { expect, it } from "vitest";
import { data as d } from "../data/schema";
import { ask } from "./demo";
import type { Stored } from "../lib/store";
const state = { day: 60, decided: { D1: 12, D2: 12 } } as unknown as Stored;
it.each(d.claimGuard.map((g) => [g.avoid, g.sayInstead]))(
  "guards %s",
  (q, expected) => expect(ask(q, state).text).toBe(expected),
);
it.each(d.copilot.suggested)("answers the suggested question $q", (v) => {
  const a = ask(v.q, state, "answer", v.answer);
  expect(a.sources.length).toBeGreaterThan(0);
  expect(a.text).not.toContain("{{");
  expect(a.text).not.toContain("undefined");
});
it.each([
  ["What if full scope moves to day 140?", "$3.5M"],
  ["What if attrition runs at 13%?", "19.0%"],
  ["What if we lose another squad?", "4 to 6 FTE"],
  ["What if we realise 50%?", "$6.9M"],
])("calculates %s", (q, value) => {
  const a = ask(q, state);
  expect(a.text).toContain(value);
  expect(a.tools).toHaveLength(1);
  expect(a.trust).toBe("Calculated");
});
it("uses the fallback for off-case questions", () =>
  expect(ask("Tell me about the weather", state).trust).toBe(
    "Not in the case data",
  ));
it("grounds every case answer and decision memo", () => {
  for (const a of d.copilot.demoAnswers) {
    const r = ask("Explain", state, "answer", a.id);
    expect(r.text).not.toMatch(/{{|undefined/);
  }
  for (const dec of d.decisions) {
    const a = ask("Draft decision " + dec.id, state);
    expect(a.draft).toBe(true);
    expect(a.text).toContain(dec.decider);
  }
});
