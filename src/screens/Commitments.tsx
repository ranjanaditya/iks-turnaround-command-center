import { useState } from "react";
import { ChevronDown, ShieldCheck } from "lucide-react";
import { data as d } from "../data/schema";
import {
  getTrailingAttrition,
  attritionAsk,
  attritionBaseline,
  ebitdaAverage,
  explain,
  trajectory,
} from "../lib/calc";
import { useCase, setCase } from "../lib/store";
import {
  Panel,
  Metric,
  Rich,
  Chips,
  Illustrative,
  ChartTable,
  useUI,
} from "../components/ui";
export default function Commitments() {
  const s = useCase(),
    u = useUI(),
    [row, set] = useState(""),
    [month, selMonth] = useState(6),
    point = getTrailingAttrition({ runRate: s.runRate, month }),
    o = d.outcomes[2];
  const rates = Array.from({ length: 13 }, (_, month) =>
      getTrailingAttrition({ runRate: s.runRate, month }),
    ),
    x = (i: number) => 24 + i * 39,
    y = (n: number) => 130 - (n - 5) * 5;
  return (
    <div className="stack">
      <Panel
        id="commitment-ledger"
        title="Commitment rails"
        sub="Compare the baseline, the original ask and the terms the BU Head can own."
      >
        <div className="commit-row column-label">
          <span>Commitment</span>
          <span>Current</span>
          <span>Asked</span>
          <span>Decision</span>
        </div>
        {d.commitments.map((c) => (
          <div key={c.id} data-node={c.id} className="commit-item">
            <button
              className="commit-row"
              aria-expanded={row === c.id}
              onClick={() => set(row === c.id ? "" : c.id)}
              onFocus={() => u.setTrace(c.id)}
              onBlur={() => u.setTrace("")}
            >
              <b>
                <code>{c.id}</code>
                {c.name}
                {c.protected && (
                  <ShieldCheck size={14} aria-label="Protected outcome" />
                )}
              </b>
              <span className="rail-mark">{c.current}</span>
              <span className="rail-mark ask">{c.ask}</span>
              <span>
                <i
                  className={
                    "chip " +
                    (c.verdict === "renegotiate" ? "illustrative" : "good")
                  }
                >
                  {d.verdicts[c.verdict as keyof typeof d.verdicts]}
                </i>
                <ChevronDown size={14} />
              </span>
            </button>
            {row === c.id && (
              <div className="detail">
                <p>
                  <Rich text={c.newTerms} sources={[c.id, ...c.evidence]} />
                </p>
                <b>Judged at day {d.meta.horizonDays}</b>
                <p>{c.judgedOn}</p>
                <Chips ids={[c.id, ...c.evidence]} />
              </div>
            )}
          </div>
        ))}
      </Panel>
      <div className="two-col">
        <Panel
          title="Trailing attrition window"
          id="attrition-calculator"
          action={<Chips ids={["C4", "A1", "E4"]} />}
        >
          <label className="range-label">
            New annualised run-rate from month one <b>{s.runRate}%</b>
            <input
              type="range"
              min="5"
              max="25"
              value={s.runRate}
              onChange={(e) => setCase({ runRate: +e.target.value })}
            />
          </label>
          <div className="month-strip">
            {Array.from({ length: 12 }, (_, i) => (
              <span
                key={i}
                className={i < 12 - month ? "old" : ""}
                title={i < 12 - month ? "Prior rate" : "New rate"}
              >
                {i < 12 - month ? attritionBaseline : s.runRate}%
              </span>
            ))}
          </div>
          <svg
            className="lineplot"
            viewBox="0 0 516 154"
            role="img"
            aria-label="Trailing rate by month. Select a month to inspect the rolling average."
            onPointerMove={(e) => {
              const b = e.currentTarget.getBoundingClientRect();
              selMonth(
                Math.max(
                  0,
                  Math.min(
                    12,
                    Math.round(
                      (((e.clientX - b.left) / b.width) * 516 - 24) / 39,
                    ),
                  ),
                ),
              );
            }}
          >
            <line
              x1="24"
              x2="492"
              y1={y(attritionAsk)}
              y2={y(attritionAsk)}
              stroke="var(--amber)"
              strokeDasharray="5 5"
            />
            <text x="26" y={y(attritionAsk) - 6}>
              Asked: below {attritionAsk}%
            </text>
            <path
              d={rates
                .map(
                  (r, i) => (i ? "L" : "M") + x(i) + " " + y(Number(r.value)),
                )
                .join(" ")}
              stroke="var(--mint)"
              strokeWidth="3"
              fill="none"
            />
            <line
              x1={x(month)}
              x2={x(month)}
              y1="7"
              y2="134"
              stroke="var(--cyan)"
              strokeDasharray="3 4"
            />
            {rates.map((r, i) => (
              <circle
                key={i}
                cx={x(i)}
                cy={y(Number(r.value))}
                r={i === month ? 6 : 3}
                fill="var(--mint)"
              >
                <title>
                  Month {i} · {r.display}
                </title>
              </circle>
            ))}
            <text x="24" y="149">
              Month 0
            </text>
            <text x="447" y="149">
              Month 12
            </text>
          </svg>
          <label className="range-label">
            Inspect month <b>{month}</b>
            <input
              aria-label="Inspect attrition month"
              type="range"
              min="0"
              max="12"
              value={month}
              onChange={(e) => selMonth(+e.target.value)}
            />
          </label>
          <div className="big-result">
            <Metric m={point} />
            <small>Trailing rate at month {month}</small>
          </div>
          <p>
            At month six, a 13% run-rate reads{" "}
            <Metric m={getTrailingAttrition({ runRate: 13 })} />. A 19% run-rate
            still reads <Metric m={getTrailingAttrition({ runRate: 19 })} />.
          </p>
          <ChartTable
            heads={["Month", "Trailing rate"]}
            rows={rates.map((r, i) => [i, <Metric m={r} />])}
          />
        </Panel>
        <div className="stack">
          <Panel title="EBITDA exit run-rate" action={<Illustrative />}>
            <div className="trajectory">
              <svg
                viewBox="0 0 360 110"
                role="img"
                aria-label="Straight-line illustrative EBITDA ramp"
              >
                <path d="M12 92L342 12L342 100H12Z" fill="var(--tint)" />
                <path
                  d="M12 92L342 12"
                  fill="none"
                  stroke="var(--mint)"
                  strokeWidth="3"
                />
                <circle
                  cx={12 + (s.day / d.meta.horizonDays) * 330}
                  cy={92 - (s.day / d.meta.horizonDays) * 80}
                  r="5"
                  fill="var(--cyan)"
                />
              </svg>
            </div>
            <div className="stat-pair">
              <div>
                <strong>
                  <Metric
                    m={explain(
                      ebitdaAverage(),
                      ebitdaAverage().toFixed(1) + "%",
                      "Illustrative in-period average.",
                      "(" + o.current + " + " + o.target + ") / 2",
                      ["C2", "E1"],
                      true,
                    )}
                  />
                </strong>
                <small>In-period average</small>
              </div>
              <div>
                <strong>
                  <Metric
                    m={explain(
                      o.target,
                      o.target + "%",
                      o.framing,
                      "Month-six target",
                      ["C2"],
                    )}
                  />
                </strong>
                <small>Exit run-rate</small>
              </div>
            </div>
            <Chips ids={["C2", "E1"]} />
            <ChartTable
              heads={["Day", "Illustrative margin"]}
              rows={o.trajectory.map((p) => [p.day, p.value + "%"])}
            />
          </Panel>
          <Panel
            title="Recommended outcomes at the scrubber day"
            action={<Illustrative />}
          >
            {d.outcomes.map((o) => (
              <p className="between" key={o.id}>
                <b>{o.name}</b>
                <Metric
                  m={explain(
                    trajectory(o, s.day),
                    trajectory(o, s.day).toFixed(o.unit === "days" ? 0 : 1) +
                      (o.unit === "days" ? " days" : "%"),
                    "Illustrative trajectory at day " + s.day,
                    "Linear interpolation between adjacent case milestones",
                    [o.id, o.commitment],
                    true,
                  )}
                />
              </p>
            ))}
          </Panel>
        </div>
      </div>
    </div>
  );
}
