import { useState } from "react";
import { Users, ClipboardCheck } from "lucide-react";
import { data as d } from "../data/schema";
import { ownership, explain } from "../lib/calc";
import {
  Panel,
  Metric,
  Chips,
  Readiness,
  ChartTable,
  useUI,
} from "../components/ui";
export default function Stakeholders() {
  const [selected, set] = useState(0),
    [hover, over] = useState<number | null>(null),
    idx = hover ?? selected,
    r = d.stakeholders[idx],
    h = ownership(),
    u = useUI();
  const position = (i: number) => {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / d.stakeholders.length;
    return [50 + 34 * Math.cos(a), 50 + 35 * Math.sin(a)];
  };
  return (
    <div className="stack">
      <Panel
        id="influence-map"
        title="Executive constellation"
        sub="Select a role to see its trade and the decisions it owns."
      >
        <div className="constellation-grid">
          <div className="constellation">
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <ellipse
                cx="50"
                cy="50"
                rx="34"
                ry="35"
                fill="none"
                stroke="var(--line)"
                strokeDasharray="1 2"
              />
              {d.stakeholders.map((s, i) => {
                const [x, y] = position(i);
                return (
                  <line
                    key={s.role}
                    x1="50"
                    y1="50"
                    x2={x}
                    y2={y}
                    stroke={i === idx ? "var(--mint)" : "var(--line)"}
                    strokeWidth={i === idx ? 0.65 : 0.3}
                    strokeDasharray={i === idx ? "2 1" : undefined}
                  />
                );
              })}
            </svg>
            <div className="constellation-core">
              <Users size={22} />
              <b>Shared scorecard</b>
              <small>Finance-validated</small>
            </div>
            {d.stakeholders.map((s, i) => {
              const [x, y] = position(i);
              return (
                <button
                  key={s.role}
                  style={{ left: x + "%", top: y + "%" }}
                  className={"role-orb " + (idx === i ? "active" : "")}
                  data-node={s.role}
                  onMouseEnter={() => {
                    over(i);
                    u.setTrace(s.role);
                  }}
                  onMouseLeave={() => {
                    over(null);
                    u.setTrace("");
                  }}
                  onFocus={() => {
                    over(i);
                    u.setTrace(s.role);
                  }}
                  onBlur={() => {
                    over(null);
                    u.setTrace("");
                  }}
                  onClick={() => set(i)}
                  aria-pressed={selected === i}
                >
                  {s.role}
                </button>
              );
            })}
          </div>
          <article className="trade-card">
            <div className="between">
              <h3>{r.role}</h3>
              <span className="chip">Executive trade</span>
            </div>
            {(["wants", "offered", "asked"] as const).map((k) => (
              <div key={k}>
                <span className="meta">
                  {
                    {
                      wants: "What they want",
                      offered: "What we offer",
                      asked: "The commitment",
                    }[k]
                  }
                </span>
                <p>{r[k]}</p>
              </div>
            ))}
            <span className="meta">Decision rights</span>
            {r.decides.length ? (
              <Chips ids={r.decides} />
            ) : (
              <p>Provides input and owns functional delivery.</p>
            )}
          </article>
        </div>
        <ChartTable
          heads={["Role", "Wants", "Offered", "Asked", "Decisions"]}
          rows={d.stakeholders.map((r) => [
            r.role,
            r.wants,
            r.offered,
            r.asked,
            r.decides.join(", ") || "—",
          ])}
        />
      </Panel>
      <div className="two-col wide-left">
        <Panel
          id="ceo-reframe"
          title="The CEO ownership request"
          sub={d.ceoReframe.line}
        >
          <div className="stat-pair">
            <div>
              <strong>
                <Metric
                  m={explain(
                    h.needed,
                    h.needed + " h",
                    "Weekly sponsorship implied by personal ownership of every red programme.",
                    d.ceoReframe.redProgrammes +
                      " × " +
                      d.ceoReframe.hoursPerProject,
                    ["X5", "E11"],
                  )}
                />
              </strong>
              <small>Implied weekly load</small>
            </div>
            <div>
              <strong>{h.available} h</strong>
              <small>BU Head availability</small>
            </div>
          </div>
          <div className="hour-strip">
            {Array.from({ length: h.needed }, (_, i) => (
              <i key={i} className={i < h.available ? "available" : ""} />
            ))}
          </div>
          <p>{d.ceoReframe.reply}</p>
          <Chips ids={["X5", "E11"]} />
        </Panel>
        <Panel
          title="Client readiness review"
          action={<ClipboardCheck size={18} />}
        >
          <Readiness />
        </Panel>
      </div>
    </div>
  );
}
