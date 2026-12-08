import { useState } from "react";
import { Route, Layers, AlertTriangle } from "lucide-react";
import { data as d } from "../data/schema";
import { phaseAt, dayText } from "../lib/calc";
import { useCase, setCase } from "../lib/store";
import {
  Panel,
  Chips,
  ChartTable,
  Illustrative,
  Rich,
  Table,
} from "../components/ui";
import { related } from "../lib/relations";
const cp = d.criticalPath,
  rm = d.roadmap;
const nodes = cp.lanes.flatMap((l, lane) =>
  l.nodes.map((n) => ({ ...n, lane })),
);
const xy = (n: (typeof nodes)[number]) => [
  70 + (n.day / d.meta.horizonDays) * 810,
  58 + n.lane * 77 + (n.id === "N3" ? 27 : 0),
];
const short = [
  "Baseline",
  "Redesign pilot",
  "Client pilot",
  "Integrations",
  "Full scope",
  "Plan run-rate",
  "Standardise",
  "Automation",
  "Wave two",
  "Certify exit",
  "Verify quality",
  "SLA checkpoint",
  "SLA checkpoint",
  "Protect renewals",
];
export default function Roadmap() {
  const day = useCase((s) => s.day),
    [sel, set] = useState("N2"),
    [hover, enter] = useState(""),
    active = hover || sel,
    n = nodes.find((n) => n.id === active)!,
    links = related(active),
    phase = phaseAt(day),
    now = 70 + (day / d.meta.horizonDays) * 810;
  return (
    <div className="stack">
      <Panel
        title="Critical path transit map"
        id="critical-path"
        action={
          <span className="chip good">
            <Route size={13} />
            {phase.name}
          </span>
        }
        sub={cp.dayNote}
      >
        <div className="transit-legend">
          {cp.lanes.map((l, i) => (
            <span key={l.id}>
              <i className={"lane-key k" + i} />
              {l.name}
            </span>
          ))}
          <Illustrative />
        </div>
        <div className="transit-canvas">
          <svg
            viewBox="0 0 960 270"
            role="group"
            aria-label="Three critical path lanes with dependencies, resource gates and a day marker"
          >
            <defs>
              <pattern
                id="buffer"
                width="6"
                height="6"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M-2 2L2 -2M0 6L6 0M4 8L8 4"
                  stroke="var(--amber)"
                  opacity=".65"
                />
              </pattern>
            </defs>
            {rm.phases.map((p) => (
              <g key={p.id}>
                <line
                  x1={70 + p.to * 4.5}
                  x2={70 + p.to * 4.5}
                  y1="25"
                  y2="245"
                  stroke="var(--line)"
                  strokeDasharray="3 5"
                />
                <text x={70 + p.to * 4.5} y="16" textAnchor="middle">
                  Day {p.to}
                </text>
              </g>
            ))}
            {cp.edges.map(([a, b]) => {
              const n1 = nodes.find((n) => n.id === a)!,
                n2 = nodes.find((n) => n.id === b)!,
                [ax, ay] = xy(n1),
                [bx, by] = xy(n2);
              return (
                <path
                  key={a + b}
                  className={"lane-path lane" + n2.lane}
                  d={
                    "M" +
                    ax +
                    " " +
                    ay +
                    " C " +
                    (ax + bx) / 2 +
                    " " +
                    ay +
                    " " +
                    (ax + bx) / 2 +
                    " " +
                    by +
                    " " +
                    bx +
                    " " +
                    by
                  }
                  opacity={links.has(a) && links.has(b) ? 1 : 0.25}
                />
              );
            })}
            <line x1={now} x2={now} y1="22" y2="244" className="now-line" />
            <text x={now} y="264" textAnchor="middle">
              Day {dayText(day)}
            </text>
            {nodes.map((node, i) => {
              const [x, y] = xy(node);
              return (
                <g
                  role="button"
                  tabIndex={0}
                  aria-label={node.label + ", day " + node.day}
                  onFocus={() => enter(node.id)}
                  onBlur={() => enter("")}
                  onMouseEnter={() => enter(node.id)}
                  onMouseLeave={() => enter("")}
                  onClick={() => set(node.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      set(node.id);
                    }
                  }}
                  key={node.id}
                  className={"station " + (links.has(node.id) ? "" : "dim")}
                >
                  <title>
                    {node.label} · day {node.day}
                  </title>
                  {"critical" in node && node.critical && (
                    <rect
                      x={x + 4}
                      y={y + 5}
                      width={cp.bufferWeeks * 7 * 4.5}
                      height="5"
                      fill="url(#buffer)"
                    />
                  )}
                  <circle cx={x} cy={y} r="15" fill="transparent" />
                  <circle
                    cx={x}
                    cy={y}
                    r={node.id === active ? 9 : 6}
                    fill={day >= node.day ? "var(--mint)" : "var(--panel)"}
                    stroke="var(--mint)"
                    strokeWidth="2"
                  />
                  <text
                    textAnchor="middle"
                    x={x}
                    y={y + (node.id === "N3" ? 18 : -15)}
                  >
                    {short[i]}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
        <label className="range-label">
          Review day{" "}
          <b>
            {dayText(day)} / {d.meta.horizonDays}
          </b>
          <input
            type="range"
            min={0}
            max={d.meta.horizonDays}
            value={day}
            onChange={(e) => setCase({ day: +e.target.value })}
          />
        </label>
        <div className="detail">
          <div className="between">
            <b>{n.label}</b>
            <span className="chip">
              {day >= n.day ? "Due by this day" : "Upcoming"}
            </span>
          </div>
          <p>
            Day {n.day} <Illustrative /> · {cp.lanes[n.lane].name}
          </p>
          <Chips
            ids={[n.id, ...("resources" in n ? (n.resources ?? []) : [])]}
          />
        </div>
        <ChartTable
          heads={["Lane", "Station", "Planning day", "Needs"]}
          rows={nodes.map((n) => [
            cp.lanes[n.lane].name,
            n.label,
            n.day,
            "resources" in n ? n.resources?.join(", ") : "—",
          ])}
        />
      </Panel>
      <div className="two-col">
        {cp.scarceResources.map((r) => (
          <Panel
            key={r.id}
            title={r.name}
            className={"resource-panel " + (links.has(r.id) ? "selected" : "")}
            action={<Layers size={18} />}
          >
            <ol>
              {r.orderOfCall.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
            <Chips ids={[r.id, "E7"]} />
          </Panel>
        ))}
      </div>
      <Panel title="Four layers of delivery" sub={rm.illustrativeNote}>
        <Table
          heads={[
            "Layer",
            ...rm.phases.map((p) => p.name + " · " + p.from + "–" + p.to),
          ]}
          rows={rm.layers.map((layer) => [
            <b>{layer}</b>,
            ...rm.phases.map((p) => (
              <div className={phase.id === p.id ? "phase-current" : ""}>
                {layer === "Realised outcomes" && <Illustrative />}
                <ul>
                  {(rm.cells as Record<string, Record<string, string[]>>)[p.id][
                    layer
                  ].map((v) => (
                    <li key={v}>{v}</li>
                  ))}
                </ul>
              </div>
            )),
          ])}
        />
      </Panel>
      <div className="two-col">
        <Panel title={"Judged at day " + d.meta.horizonDays}>
          <Table
            heads={["Measure", "Judged on"]}
            rows={rm.judgedAtDay180.map((r) => [r.measure, r.on])}
          />
        </Panel>
        <Panel title="Delivery risks" action={<AlertTriangle size={18} />}>
          <ul>
            {rm.risks.map((r) => (
              <li key={r}>
                <Rich text={r} sources={["X4", "E7"]} />
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
