import { Flag, Handshake, AlertTriangle } from "lucide-react";
import { data as d } from "../data/schema";
import {
  getDeferredRevenue,
  economics,
  techMinimum,
  money,
  explain,
} from "../lib/calc";
import { useCase, setCase } from "../lib/store";
import { contractStatus } from "../lib/brief";
import {
  Panel,
  Metric,
  Readiness,
  Rich,
  Table,
  ChartTable,
  Chips,
  useUI,
} from "../components/ui";
const c = d.contract,
  percent = (n: number) => (n / c.simulator.max) * 100 + "%";
export default function Deal() {
  const s = useCase(),
    day = s.fullScope,
    u = useUI(),
    r = getDeferredRevenue({ fullScopeDay: day }),
    e = economics();
  return (
    <div className="stack">
      <div className="ask-first">
        {c.askFirst.map((q, i) => (
          <div key={q}>
            <code>Q{String(i + 1).padStart(2, "0")}</code>
            <Rich text={q} sources={i === 1 ? ["X4", "A3"] : ["X4"]} />
          </div>
        ))}
      </div>
      <div className="two-col wide-left">
        <Panel
          title="Full-scope launch window"
          id="readiness-timeline"
          action={<Flag size={18} />}
          sub="Move the full-scope date to test the commercial cost and delivery exposure."
        >
          <div
            className="launch-track"
            role="group"
            aria-label="Launch window from day zero to day 150"
          >
            {c.positions.map((p, i) => (
              <div className={"launch-row color" + i} key={p.party}>
                <span>{p.party}</span>
                <i className="launch-rail" />
                <button
                  onClick={() => u.source(i === 0 ? "A3" : "X4")}
                  title={p.position}
                  className={
                    "launch-marker " + (p.unverified ? "unverified" : "")
                  }
                  style={{
                    left: percent(p.day ?? p.dayFrom!),
                    width: p.dayTo ? percent(p.dayTo - p.dayFrom!) : undefined,
                  }}
                >
                  {p.day ?? p.dayFrom}
                  {p.dayTo ? "–" + p.dayTo : ""}
                </button>
              </div>
            ))}
            <div className="launch-row">
              <span>Internal target</span>
              <b
                className="launch-marker"
                style={{
                  left: percent(c.offerDays.internalTargetFrom),
                  width: percent(
                    c.offerDays.internalTargetTo -
                      c.offerDays.internalTargetFrom,
                  ),
                }}
              >
                {c.offerDays.internalTargetFrom}–{c.offerDays.internalTargetTo}
              </b>
            </div>
            <div className="scope-beam" style={{ left: percent(day) }} />
            <div className="zones">
              <i style={{ width: percent(techMinimum) }} />
              <i
                style={{
                  width: percent(c.offerDays.internalTargetFrom - techMinimum),
                }}
              />
              <i
                style={{
                  width: percent(
                    c.offerDays.contractualFullScope -
                      c.offerDays.internalTargetFrom,
                  ),
                }}
              />
            </div>
            <div className="axis-label">
              <span>Day 0</span>
              <span>Day {c.simulator.max}</span>
            </div>
          </div>
          <div className="insight-row">
            <span>Pilot · day {c.offerDays.pilot}</span>
            <span>
              Internal target · {c.offerDays.internalTargetFrom}–
              {c.offerDays.internalTargetTo}
            </span>
            <span>Competitor · unverified</span>
          </div>
          <label className="range-label launch-slider">
            Simulated full scope <b>Day {day}</b>
            <input
              aria-label="Full-scope day"
              type="range"
              min={c.simulator.min}
              max={c.simulator.max}
              value={day}
              onChange={(e) => setCase({ fullScope: +e.target.value })}
            />
          </label>
          <div className="stat-pair">
            <div>
              <strong>
                <Metric m={r.deferred} />
              </strong>
              <small>First-year revenue deferred</small>
            </div>
            <div>
              <strong>
                <Metric
                  m={explain(
                    r.testing,
                    r.testing + " days",
                    "Time for testing after Technology’s minimum.",
                    "max(0, " + day + " − " + techMinimum + ")",
                    ["X4"],
                  )}
                />
              </strong>
              <small>Testing after integrations</small>
            </div>
          </div>
          <span className={"chip " + r.tone}>
            <Flag size={13} />
            {r.flagText}
          </span>
          <ChartTable
            heads={["Party", "Position"]}
            rows={c.positions.map((p) => [
              p.party,
              p.position + (p.unverified ? " · Unverified" : ""),
            ])}
          />
        </Panel>
        <Panel title="Commercial exposure" action={<Handshake size={18} />}>
          <div className="big-result">
            <Metric
              m={explain(
                e.capHigh,
                money(e.capLow / 1e6, 0) + "–" + money(e.capHigh / 1e6, 0),
                "Liability at typical outsourcing caps. Actual terms must be negotiated.",
                c.liabilityCapMonths.low +
                  "–" +
                  c.liabilityCapMonths.high +
                  " months × " +
                  money(e.monthly / 1e6, 2),
                ["X4", "E12"],
              )}
            />
            <small>Liability at typical caps</small>
          </div>
          <p>Against {money(c.annualValue / 1e6, 0)} annual contract value.</p>
          <hr />
          <dl className="kv">
            <div>
              <dt>Revenue per day</dt>
              <dd>
                <Metric
                  m={explain(
                    r.daily,
                    "about $" +
                      (Math.round(r.daily / 1000) * 1000).toLocaleString(
                        "en-GB",
                      ),
                    "Annual value spread across a year.",
                    c.annualValue + " / 365",
                    ["X4"],
                  )}
                />
              </dd>
            </div>
            <div>
              <dt>Revenue per month</dt>
              <dd>{money(e.monthly / 1e6, 2)}</dd>
            </div>
            <div>
              <dt>Revenue per FTE</dt>
              <dd>
                <Metric
                  m={explain(
                    e.perFte,
                    "about $" +
                      (Math.floor(e.perFte / 1000) * 1000).toLocaleString(
                        "en-GB",
                      ),
                    "Annual contract value per trained FTE.",
                    c.annualValue + " / " + c.fte,
                    ["X4"],
                  )}
                />
              </dd>
            </div>
          </dl>
          <Chips ids={["X4", "A3", "E12"]} />
        </Panel>
      </div>
      <Panel title="Commercial options" id="options">
        <div className="option-grid">
          {c.options.map((o) => (
            <article
              key={o.id}
              data-node={o.id}
              className={"option " + (o.recommended ? "recommended" : "")}
            >
              <div className="between">
                <code>{o.id}</code>
                {o.recommended && (
                  <span className="chip good">Recommended</span>
                )}
              </div>
              <h3>{o.name}</h3>
              <p>{o.revenueTiming}</p>
              <p>
                {o.recommended
                  ? "The pilot needs redeployed staff and manual workarounds. Name the services and volume in the offer."
                  : o.exposure}
              </p>
              {!o.recommended && <b>{o.verdict}</b>}
            </article>
          ))}
        </div>
      </Panel>
      <Panel
        title="Terms of the counter-offer"
        action={
          <button
            className="secondary tiny"
            onClick={() => u.ask("Draft the counter-offer note")}
          >
            Draft client note
          </button>
        }
      >
        <Table
          heads={["Term", "Proposal"]}
          rows={c.offer.map((o) => [
            <b className={o.critical ? "critical-text" : ""}>{o.term}</b>,
            <Rich text={o.proposal} sources={["K2", "X4"]} />,
          ])}
        />
        <Chips ids={[c.precedent]} />
      </Panel>
      <Panel title="Client readiness review" sub={contractStatus(s)}>
        <Readiness />
      </Panel>
      <Panel title="Why dates move" action={<AlertTriangle size={18} />}>
        <ul>
          {c.whyDatesMove.map((w) => (
            <li key={w.text}>
              <Rich
                text={w.text}
                sources={w.evidence.length ? w.evidence : ["X4"]}
              />{" "}
              <Chips ids={w.evidence} />
            </li>
          ))}
        </ul>
        <p>
          Failed-start precedents <Chips ids={c.failedStarts} />
        </p>
      </Panel>
    </div>
  );
}
