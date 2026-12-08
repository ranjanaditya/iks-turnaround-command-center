import { useState } from "react";
import { Layers3 } from "lucide-react";
import { data as d } from "../data/schema";
import { getCapacity, range, explain, money, removed } from "../lib/calc";
import { useCase, setCase } from "../lib/store";
import {
  Panel,
  Metric,
  Toggle,
  Illustrative,
  Chips,
  Table,
  ChartTable,
  Fold,
  Rich,
  useUI,
} from "../components/ui";
import { related } from "../lib/relations";
export function Cells({
  lit,
  end,
  ghost = 0,
  band = 0,
}: {
  lit: number;
  end: number;
  ghost?: number;
  band?: number;
}) {
  return (
    <span className="cells" aria-hidden="true">
      {Array.from({ length: end + ghost }, (_, i) => (
        <i
          key={i}
          className={
            i < lit
              ? "lit"
              : i < lit + band
                ? "band"
                : i < end
                  ? "gap"
                  : "ghost"
          }
        />
      ))}
    </span>
  );
}
export default function Portfolio() {
  const u = useUI(),
    s = useCase(),
    rec = s.scenario === "recommended",
    squad = s.squad || s.inject >= 2,
    c = getCapacity({ scenario: s.scenario, squadsWithdrawn: squad ? 1 : 0 }),
    links = related(u.trace),
    [selected, select] = useState("");
  const trace = (id: string) => ({
    onFocus: () => u.setTrace(id),
    onBlur: () => u.setTrace(""),
    onMouseEnter: () => u.setTrace(id),
    onMouseLeave: () => u.setTrace(""),
  });
  const dim = (id: string) => (u.trace && !links.has(id) ? " dim" : "");
  return (
    <div className="stack">
      <Panel
        title="Capacity, one cell per person"
        id="capacity"
        className="capacity-panel"
        action={
          <div className="actions">
            <Toggle
              label="Apply pause and stop"
              on={rec}
              act={() => setCase({ scenario: rec ? "as-is" : "recommended" })}
            />
            <Toggle
              label={
                s.inject >= 2
                  ? "Squad withdrawn in inject"
                  : "CTO withdraws a squad"
              }
              on={squad}
              act={() =>
                s.inject >= 2
                  ? u.toast(
                      "The CTO withdrew the squad during the stress test. Restart the inject to clear it.",
                    )
                  : setCase({ squad: !s.squad })
              }
            />
          </div>
        }
        sub="Lit cells are available programme FTE. Hatched cells are demand with nobody to do it."
      >
        <div className="fte-rows">
          {c.rows.map((f) => (
            <div
              key={f.id}
              data-node={f.id}
              {...trace(f.id)}
              className={"fte-row" + dim(f.id)}
            >
              <button
                className="text-button"
                onClick={() => select(selected === f.id ? "" : f.id)}
              >
                {f.id}{" "}
                {f.binding && <span className="chip critical">Binding</span>}
              </button>
              <Cells lit={f.low} band={f.high - f.low} end={f.demanded} />
              <Metric
                m={explain(
                  f.gapLow,
                  range(f.low, f.high) +
                    " of " +
                    f.demanded +
                    ", gap " +
                    range(f.gapLow, f.gapHigh),
                  f.issue,
                  f.demanded + " − " + range(f.low, f.high),
                  ["X3", ...(squad && f.id === "Technology" ? ["A8"] : [])],
                )}
              />
              <Metric
                m={explain(
                  f.demanded / f.high,
                  (f.demanded / f.high).toFixed(2) +
                    (f.low !== f.high
                      ? "–" + (f.demanded / f.low).toFixed(2)
                      : "") +
                    "×",
                  "Demand divided by available people.",
                  f.demanded + " / " + range(f.low, f.high),
                  ["X3"],
                )}
              />
              <span className="chip">Relief {f.reliefFromPauseAndStop}</span>
            </div>
          ))}
        </div>
        {selected && (
          <p className="inline-note">
            {c.rows.find((f) => f.id === selected)?.issue}
          </p>
        )}
        <div className="fte-total">
          <b>All functions</b>
          <Cells
            lit={c.low}
            band={c.high - c.low}
            end={c.demanded}
            ghost={rec ? c.released : 0}
          />
          <span>
            <Metric m={c.demand} /> against {range(c.low, c.high)} available{" "}
            {rec && <Illustrative />}
          </span>
        </div>
        <div className="insight-row">
          {rec ? (
            <>
              <span>
                Pause <b>≈{c.releases[0]} FTE</b>
              </span>
              <span>
                Stop <b>≈{c.releases[1]} FTE</b>
              </span>
              <span>
                Still over <b>≈{range(c.gapLow, c.gapHigh)} FTE</b>
              </span>
              <Metric
                m={explain(
                  c.proxy,
                  "≈" + c.proxy.toFixed(1) + " FTE per $1M",
                  d.capacity.fteProxyPerMillion.basis,
                  d.capacity.totalDemanded + " / " + d.benefits.steps[0].spend,
                  ["X3", "X2", "A6"],
                  true,
                )}
              />
              <Illustrative />
            </>
          ) : (
            <span>
              Baseline demand exceeds available capacity in every function.
            </span>
          )}
        </div>
        <ChartTable
          heads={["Function", "Available", "Demand", "Gap"]}
          rows={c.rows.map((f) => [
            f.id,
            range(f.low, f.high),
            f.demanded,
            range(f.gapLow, f.gapHigh),
          ])}
        />
      </Panel>
      <Panel
        title="Where each programme draws its people"
        id="draws-heatmap"
        sub="Select a programme to inspect its decision. Focus a row to trace the functions it needs."
      >
        <div
          className="draws-matrix"
          role="table"
          aria-label="Functional demand"
        >
          <div className="matrix-line" role="row">
            <span role="columnheader">Programme</span>
            {d.functions.map((f) => (
              <b role="columnheader" key={f.id}>
                {f.id}
              </b>
            ))}
          </div>
          {[...d.programmes, d.newDemand].map((p) => (
            <div
              key={p.id}
              {...trace(p.id)}
              data-node={p.id}
              className={
                "matrix-line " +
                (p.id === d.newDemand.id ? "new-demand " : "") +
                (rec && removed.some((r) => r.id === p.id)
                  ? "muted-row "
                  : "") +
                dim(p.id)
              }
              role="row"
            >
              <span role="cell" className="matrix-name">
                <button onClick={() => u.source(p.id)}>
                  <code>{p.id}</code>
                  {"short" in p ? p.short : p.name}
                </button>
              </span>
              {d.functions.map((f) => {
                const draw = (p.draws as Record<string, string>)[f.id];
                return (
                  <span
                    role="cell"
                    key={f.id}
                    className={"heat " + (draw ?? "empty")}
                  >
                    {draw ?? "—"}
                  </span>
                );
              })}
            </div>
          ))}
        </div>
        <p>{d.capacity.note}</p>
        <small>
          Baseline excludes {d.capacity.notYetCounted.join(", ").toLowerCase()}.
        </small>
      </Panel>
      <Panel title="Programme decisions" action={<Layers3 size={18} />}>
        <div className="programme-list">
          {d.programmes.map((p) => (
            <Fold
              key={p.id}
              title={
                <>
                  <code>{p.id}</code>
                  <b>{p.name}</b>
                  <span className="chip">
                    {
                      d.decisionTypes[
                        p.decision as keyof typeof d.decisionTypes
                      ].label
                    }
                  </span>
                </>
              }
            >
              <div className="chips">
                <span className="chip">{p.status}</span>
                {p.flag && <span className="chip illustrative">{p.flag}</span>}
                {p.inOverlap && <span className="chip">In CFO overlap</span>}
              </div>
              <div className="insight-row">
                <span>
                  Spend <Rich text={money(p.spend)} sources={[p.id, "X2"]} />
                </span>
                <span>
                  Claimed{" "}
                  <Rich
                    text={
                      money(p.claimed) + " · " + p.claimedRatio.toFixed(1) + "×"
                    }
                    sources={[p.id, "X2"]}
                  />
                </span>
                <span>Owner · {p.owner}</span>
              </div>
              <p>{p.reason}</p>
              <p>{p.condition}</p>
              <Chips ids={[p.id, ...(p.evidence ?? [])]} />
            </Fold>
          ))}
        </div>
      </Panel>
      <Panel title="Sequencing rules">
        <ol>
          {d.sequencingRules.map((r, i) => (
            <li key={r}>
              <Rich text={r} sources={i === 0 ? ["D5", "R1"] : ["X3"]} />
            </li>
          ))}
        </ol>
      </Panel>
    </div>
  );
}
