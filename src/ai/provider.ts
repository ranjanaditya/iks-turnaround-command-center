import { ask, guard, type Answer } from "./demo";
import type { Stored } from "../lib/store";
export async function answerQuestion(
  q: string,
  s: Stored,
  screen: string,
  direct?: string,
): Promise<Answer> {
  const local = ask(q, s, screen, direct);
  if (
    import.meta.env.VITE_LIVE_COPILOT !== "true" ||
    !navigator.onLine ||
    direct ||
    guard(q) ||
    local.trust === "Calculated" ||
    local.draft
  )
    return local;
  try {
    const response = await fetch("/api/copilot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question: q,
        day: s.day,
        screen,
        decisions: Object.keys(s.decided),
        scenario: s.scenario,
        inject: s.inject,
        squad: s.squad,
        runRate: s.runRate,
        fullScope: s.fullScope,
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error("offline");
    const payload = await response.json();
    if (typeof payload.text !== "string" || guard(payload.text))
      throw new Error("ungrounded");
    return {
      ...local,
      text: payload.text,
      sources: payload.sources,
      trust: payload.trust,
      tools: payload.tools,
      notice: "Live",
    };
  } catch {
    return {
      ...local,
      notice: "Live service unavailable. Answered from the offline case.",
    };
  }
}
