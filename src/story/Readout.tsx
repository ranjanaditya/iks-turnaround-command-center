import { data as d } from "../data/schema";
import { useCase } from "../lib/store";
import { getBenefits, money, trajectory, dayText } from "../lib/calc";
export function Readout() {
  const s = useCase(),
    b = getBenefits(),
    pins = s.pins.filter((p) => !p.startsWith("CEO readout, fortnight to day"));
  return (
    <article className="print-readout">
      <header>
        <b>IKS Health</b>
        <span>Director, PMO · Interview case</span>
      </header>
      <h1>Fortnightly CEO readout</h1>
      <p>
        Day {dayText(s.day)} of {d.meta.horizonDays} ·{" "}
        {s.scenario === "as-is" ? "As-is" : "Recommended"} scenario ·{" "}
        {Object.keys(s.decided).length} of {d.decisions.length} decisions
        recorded
      </p>
      <h2>Protected outcomes</h2>
      <table>
        <thead>
          <tr>
            <th>Measure</th>
            <th>Day {s.day} · illustrative</th>
            <th>Day {d.meta.horizonDays} terms</th>
          </tr>
        </thead>
        <tbody>
          {d.outcomes.map((o) => (
            <tr key={o.id}>
              <td>{o.name}</td>
              <td>
                {trajectory(o, s.day).toFixed(o.unit === "days" ? 0 : 1)}{" "}
                {o.unit}
              </td>
              <td>
                {o.target} {o.unit} · {o.framing}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>Portfolio and commercial position</h2>
      <p>
        {money(b.continuing)} claimed for the continuing portfolio on{" "}
        {money(b.spend)} spend. Finance tests recurring, incremental and net of
        cost by day {d.benefits.financeTestsDue}. The counter-offer is a
        controlled pilot on day {d.contract.offerDays.pilot} and contractual
        full scope at about day {d.contract.offerDays.contractualFullScope}.
      </p>
      <h2>Decisions and owners</h2>
      {d.decisions.map((v) => (
        <p key={v.id}>
          <b>
            {v.id} · {v.short}
          </b>{" "}
          — {v.deciderShort} ·{" "}
          {v.id in s.decided
            ? "Decided day " + dayText(s.decided[v.id])
            : "Open"}
        </p>
      ))}
      <h2>Risks and escalation</h2>
      <p>
        {s.inject >= 2 || s.squad
          ? "T5 tripped. Technology is at 9 to 10 FTE against 23 demanded."
          : "The CTO must confirm squad order."}{" "}
        Verify quality’s self-reported status by day{" "}
        {d.benefits.financeTestsDue}.
      </p>
      {pins.length > 0 && (
        <>
          <h2>Pinned notes</h2>
          {pins.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </>
      )}
      <footer>{d.meta.disclaimer}</footer>
    </article>
  );
}
