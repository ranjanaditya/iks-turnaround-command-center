import { data as d } from "../data/schema";
import { useCase } from "../lib/store";
import { dayText } from "../lib/calc";
import { caseBrief } from "../lib/brief";
export function Readout() {
  const s = useCase(),
    brief = caseBrief(s);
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
            <th>{brief.outcomeBasis}</th>
            <th>Day {d.meta.horizonDays} terms</th>
          </tr>
        </thead>
        <tbody>
          {brief.outcomes.map((o) => (
            <tr key={o.id}>
              <td>{o.name}</td>
              <td>{o.display}</td>
              <td>
                {o.target} {o.unit} · {o.framing}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>Portfolio and commercial position</h2>
      <p>
        {brief.portfolio} {brief.finance}
      </p>
      <p>
        {brief.terms} {brief.approval}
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
        {brief.risk} Verify quality’s self-reported status by day{" "}
        {d.benefits.financeTestsDue}.
      </p>
      {s.pins.length > 0 && (
        <>
          <h2>Pinned notes</h2>
          {s.pins.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </>
      )}
      <footer>{d.meta.disclaimer}</footer>
    </article>
  );
}
