import { data as d } from "../data/schema";
import {
  dayText,
  getBenefits,
  getCapacity,
  money,
  range,
  removed,
  trajectory,
} from "./calc";
import type { Stored } from "./store";

export const signers = ["COO sign-off", "CTO sign-off"];
export const reviewItems = [...d.readinessReview.items, ...signers];
export const isSignedOff = (checks: string[]) =>
  reviewItems.every((item) => checks.includes(item));

export function contractStatus(state: Pick<Stored, "decided" | "readiness">) {
  const approved = "D6" in state.decided;
  const decision = approved
    ? "CEO approval recorded on day " + dayText(state.decided.D6) + ". "
    : "";
  if (!isSignedOff(state.readiness))
    return (
      decision +
      "COO and CTO readiness sign-off is pending. Hold the client offer."
    );
  return (
    decision +
    (approved
      ? "COO and CTO have signed off. The counter-offer is cleared for Sales."
      : "COO and CTO have signed off. The counter-offer awaits CEO approval.")
  );
}

export function caseBrief(state: Stored) {
  const recommended = state.scenario === "recommended";
  const benefits = getBenefits({ scenario: state.scenario });
  const lostSquad = state.squad || state.inject >= 2;
  const tech = getCapacity({ squadsWithdrawn: lostSquad ? 1 : 0 }).rows.find(
    (r) => r.id === "Technology",
  )!;
  const portfolio = recommended
    ? `The recommended portfolio has ${d.programmes.length - removed.length} continuing programmes, ${money(benefits.continuing)} claimed on ${money(benefits.spend)} spend.`
    : `The as-is portfolio has ${d.programmes.length} programmes, ${money(benefits.steps[0].value)} originally claimed on ${money(benefits.steps[0].spend!)} spend.` +
      (state.inject >= 1
        ? ` The CFO overlap reduces the ceiling to ${money(benefits.afterOverlap)} before any cuts.`
        : "");
  const risk =
    `Technology has ${range(tech.low, tech.high)} FTE against ${tech.demanded} demanded. ` +
    (lostSquad
      ? "T5 is tripped. Escalate the squad allocation."
      : "Confirm the squad allocation with the CTO.");
  const outcomes = d.outcomes.map((o) => ({
    ...o,
    display:
      (recommended ? trajectory(o, state.day) : o.current).toFixed(
        o.unit === "days" ? 0 : 1,
      ) + (o.unit === "days" ? " days" : "%"),
  }));
  return {
    portfolio,
    risk,
    outcomes,
    outcomeBasis: recommended
      ? "Illustrative plan at day " + state.day
      : "Exhibit baseline",
    finance: `Claims remain unvalidated. Finance tests recurring, incremental and net of cost by day ${d.benefits.financeTestsDue}.`,
    terms: `The client asks for full scope on day ${d.contract.clientAsk.startDay}. The counter-offer is a controlled pilot on day ${d.contract.offerDays.pilot} and contractual full scope at about day ${d.contract.offerDays.contractualFullScope}.`,
    approval: contractStatus(state),
  };
}
