import { useState } from "react";
import {
  FastForward,
  Play,
  Sprout,
  Crop,
  Pause,
  Square,
  ShieldCheck,
  Route,
  TrendingUp,
  Check,
  Sparkles,
} from "lucide-react";
import { data as d } from "../data/schema";
import {
  getCapacity,
  getBenefits,
  money,
  dayText,
  explain,
  range,
  removed,
} from "../lib/calc";
import { useCase, markDecision } from "../lib/store";
import {
  Panel,
  Metric,
  ChartTable,
  LED,
  Orb,
  Readiness,
  useUI,
} from "../components/ui";
import { contractStatus, isSignedOff } from "../lib/brief";
import { Particles } from "../components/Atmosphere";
import { related } from "../lib/relations";
const icons = {
  accelerate: FastForward,
  continue: Play,
  "start-small": Sprout,
  "re-scope": Crop,
  pause: Pause,
  stop: Square,
};
const order = ["P1", "P3", "P2", "P4", "P5", "P6", "P7"];
const outcomeNames = ["Client SLA", "Onboarding", "EBITDA exit run-rate"];
const gateNames = ["Operations senior managers", "Technology squads"];
const gyroY = [29, 69],
  outY = [12, 46, 80],
  py = (i: number) => 8 + i * 13;
function Engine() {
  const u = useUI(),
    s = useCase(),
    c = getCapacity({ squadsWithdrawn: s.squad || s.inject >= 2 ? 1 : 0 }),
    links = related(u.trace);
  const hot = (id: string) => !u.trace || links.has(id);
  const track = (id: string) => ({
    onMouseEnter: () => u.setTrace(id),
    onMouseLeave: () => u.setTrace(""),
    onFocus: () => u.setTrace(id),
    onBlur: () => u.setTrace(""),
  });
  const paths: {
    path: string;
    from: string;
    to: string;
    width: number;
    off: boolean;
    dash: boolean;
  }[] = [];
  order.forEach((id, i) => {
    const p = d.programmes.find((p) => p.id === id)!;
    const off = s.scenario === "recommended" && removed.includes(p);
    c.rows.slice(0, 2).forEach((f, j) => {
      if (Object.hasOwn(p.draws, f.id))
        paths.push({
          path:
            "M 246 " +
            py(i) * 4 +
            " C 369 " +
            py(i) * 4 +
            " 390 " +
            gyroY[j] * 4 +
            " 512 " +
            gyroY[j] * 4,
          from: id,
          to: f.id,
          width: 1.2 + p.spend,
          off,
          dash: off,
        });
    });
    if (id === "P5")
      paths.push({
        path:
          "M 246 " +
          py(i) * 4 +
          " C 350 " +
          py(i) * 4 +
          " 328 382 465 382 S 676 405 812 320",
        from: id,
        to: "O3",
        width: 1.6,
        off: false,
        dash: true,
      });
  });
  c.rows.slice(0, 2).forEach((f, i) =>
    d.outcomes.forEach((o, j) => {
      if (i === 1 && j === 0) return;
      paths.push({
        path:
          "M 558 " +
          gyroY[i] * 4 +
          " C 685 " +
          gyroY[i] * 4 +
          " 694 " +
          outY[j] * 4 +
          " 826 " +
          outY[j] * 4,
        from: f.id,
        to: o.id,
        width: 3,
        off: false,
        dash: false,
      });
    }),
  );
  return (
    <Panel
      title="Constraint engine"
      className="engine-panel"
      action={
        <span className="meta live">
          <LED />
          Live
        </span>
      }
      sub="Seven programmes compete for two scarce resources. Ribbon width shows programme spend."
    >
      <div className="legend">
        <span>
          <i />
          Continuing
        </span>
        <span>
          <i className="dashed" />
          Paused or stopped
        </span>
        <span>
          <i className="red" />
          Over capacity
        </span>
      </div>
      <div
        className="engine"
        role="group"
        aria-label="Programme demand flows through Operations and Technology to three protected outcomes"
      >
        <svg
          className="wiring"
          viewBox="0 0 1000 400"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="journey">
              <stop stopColor="#4cbfa6" />
              <stop offset=".52" stopColor="#8bf9df" />
              <stop offset="1" stopColor="#62ddea" />
            </linearGradient>
            <filter id="bloom" x="-30%" y="-50%" width="160%" height="200%">
              <feGaussianBlur stdDeviation="3" />
            </filter>
          </defs>
          {paths.map((p, i) => {
            const opacity = !u.trace
              ? p.off
                ? 0.22
                : 1
              : hot(p.from) && hot(p.to)
                ? 1
                : 0.25;
            return (
              <g key={i} opacity={opacity} className="flow">
                <path
                  d={p.path}
                  fill="none"
                  stroke={p.off ? "var(--muted)" : "url(#journey)"}
                  strokeWidth={p.width + 3}
                  opacity=".35"
                  filter="url(#bloom)"
                />
                <path
                  d={p.path}
                  fill="none"
                  stroke={p.off ? "var(--muted)" : "url(#journey)"}
                  strokeWidth={p.width}
                  strokeDasharray={p.dash ? "4 5" : undefined}
                />
                {!p.off && (
                  <path
                    d={p.path}
                    className="signal"
                    fill="none"
                    stroke="#defff8"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeDasharray="1 52"
                    style={{ animationDelay: -i * 0.45 + "s" }}
                  />
                )}
              </g>
            );
          })}
        </svg>
        <Particles />
        {order.map((id, i) => {
          const p = d.programmes.find((p) => p.id === id)!,
            k = p.decision as keyof typeof icons,
            I = icons[k];
          return (
            <button
              key={id}
              data-node={id}
              {...track(id)}
              onClick={() => u.source(id)}
              style={{ top: py(i) + "%" }}
              className={
                "programme-node " +
                k +
                (s.scenario === "recommended" && removed.includes(p)
                  ? " inactive"
                  : "") +
                (!hot(id) ? " dim" : "")
              }
            >
              <I size={17} />
              <span>
                <b>{p.short}</b>
                <small>{d.decisionTypes[k].label}</small>
              </span>
              <code>{id}</code>
            </button>
          );
        })}
        {c.rows.slice(0, 2).map((f, i) => (
          <div
            key={f.id}
            data-node={f.id}
            className={"gate entity " + (!hot(f.id) ? "dim" : "")}
            style={{ top: gyroY[i] + "%" }}
            {...track(f.id)}
          >
            <div className="gate-ring">
              <Metric
                m={explain(
                  f.demanded / f.high,
                  f.low === f.high
                    ? (f.demanded / f.high).toFixed(2) + "×"
                    : (f.demanded / f.high).toFixed(2) +
                        "–" +
                        (f.demanded / f.low).toFixed(2) +
                        "×",
                  "Demand per available " + f.id + " FTE.",
                  f.demanded + " / " + range(f.low, f.high),
                  ["X3", ...(f.low === f.high ? [] : ["A8"])],
                )}
              />
            </div>
            <div className="gate-label">
              <b>{gateNames[i]}</b>
              <small>
                {range(f.low, f.high)} available, {f.demanded} demanded
              </small>
            </div>
          </div>
        ))}
        {d.outcomes.map((o, i) => {
          const Icon = [ShieldCheck, Route, TrendingUp][i];
          return (
            <div
              key={o.id}
              data-node={o.id}
              {...track(o.id)}
              className={"outcome " + (!hot(o.id) ? "dim" : "")}
              style={{ top: outY[i] + "%" }}
            >
              <button
                className="outcome-orb"
                aria-label={o.name + " evidence"}
                onClick={() => u.source(o.id)}
              >
                <Icon size={24} />
              </button>
              <div className="out-label">
                <b>{outcomeNames[i]}</b>
                <Metric
                  m={explain(
                    o.target,
                    o.current +
                      (o.unit === "%" ? "%" : "") +
                      " → " +
                      o.target +
                      (o.unit === "%" ? "%" : " days"),
                    o.framing,
                    "Case baseline → protected target",
                    [o.id, o.commitment],
                  )}
                />
              </div>
            </div>
          );
        })}
      </div>
      <div className="engine-footer">
        <ChartTable
          heads={["Programme", "Resource demand"]}
          rows={d.programmes.map((p) => [
            p.short,
            Object.entries(p.draws)
              .map(([k, v]) => k + " · " + v)
              .join(", "),
          ])}
        />
        <button
          className="risk-chip"
          onClick={() => u.ask("What risks are flagged here?", "risks")}
        >
          <Sparkles size={13} />
          Copilot flagged {d.riskRadar.length} risks on this view
        </button>
      </div>
    </Panel>
  );
}
function Decisions() {
  const u = useUI(),
    s = useCase(),
    [review, showReview] = useState(false),
    count = Object.keys(s.decided).length;
  return (
    <Panel
      title="Six decisions today"
      id="decisions-panel"
      className="offset decisions"
      action={
        <div className="progress-count">
          <code>
            {count} of {d.decisions.length}
          </code>
          <span>
            {d.decisions.map((d, i) => (
              <i className={i < count ? "filled" : ""} key={d.id} />
            ))}
          </span>
        </div>
      }
      sub="One decider each. Mark a decision to add it to the log."
    >
      {d.decisions.map((v) => {
        const taken = v.id in s.decided;
        const needsReview =
          v.id === "D6" && !taken && !isSignedOff(s.readiness);
        return (
          <button
            key={v.id}
            className={"decision-row " + (taken ? "taken" : "")}
            aria-pressed={taken}
            data-node={v.id}
            onMouseEnter={() => u.setTrace(v.id)}
            onMouseLeave={() => u.setTrace("")}
            onFocus={() => u.setTrace(v.id)}
            onBlur={() => u.setTrace("")}
            onClick={() =>
              needsReview ? showReview(true) : markDecision(v.id)
            }
          >
            <span className="round-check">{taken && <Check size={13} />}</span>
            <code>{v.id}</code>
            <span className="decision-content">
              <b>{v.short}</b>
              <span>
                <small>{v.deciderShort}</small>
                <em>
                  {taken
                    ? "decided day " + dayText(s.decided[v.id])
                    : needsReview
                      ? "Review readiness"
                      : "Mark decided"}
                </em>
              </span>
            </span>
          </button>
        );
      })}
      {(review || "D6" in s.decided) && (
        <div className="detail" aria-label="Contract readiness">
          <b>Contract readiness</b>
          <p role="status">{contractStatus(s)}</p>
          {review && <Readiness />}
        </div>
      )}
    </Panel>
  );
}
function Facts() {
  const s = useCase(),
    rec = s.scenario === "recommended",
    b = getBenefits({ scenario: s.scenario }),
    cap = getCapacity(),
    f = d.answer.facts;
  const values = [
    explain(
      rec ? d.programmes.length - removed.length : d.programmes.length,
      rec ? f[0].from + " → " + f[0].to : String(f[0].from),
      "Concurrent programmes in the selected scenario.",
      rec
        ? d.programmes.length +
            " − " +
            removed.length +
            " = " +
            (d.programmes.length - removed.length)
        : "All " + d.programmes.length + " exhibit programmes",
      ["X2", "D1", "D2"],
    ),
    b.benefit,
    explain(
      cap.demanded,
      cap.demanded + " / " + cap.high,
      "Exhibit baseline: programme FTE demanded against available.",
      "Σ function demand / Σ function availability",
      ["X3"],
    ),
    explain(
      rec
        ? d.contract.offerDays.contractualFullScope
        : d.contract.clientAsk.startDay,
      rec
        ? d.contract.offerDays.pilot +
            " → ~" +
            d.contract.offerDays.contractualFullScope
        : String(d.contract.clientAsk.startDay),
      rec
        ? "Pilot wave, then contractual full scope."
        : "Requested full-scope start.",
      "Contract positions and negotiated offer",
      ["X4", "K2"],
    ),
  ];
  const captions = [
    rec ? "One paused, one stopped" : "Concurrent programmes today",
    !rec && s.inject >= 1
      ? "Original claim. After the CFO overlap: " + money(b.afterOverlap)
      : f[1].note,
    "Demanded / available at baseline",
    rec ? "Pilot wave → full scope (days)" : "Requested start (days)",
  ];
  return (
    <div className="fact-grid" id="outcome-tiles">
      {f.map((v, i) => (
        <div className="fact panel" key={v.id}>
          <span>{v.label}</span>
          <strong key={values[i].display}>
            <Metric m={values[i]} />
          </strong>
          <small>{captions[i]}</small>
        </div>
      ))}
    </div>
  );
}
export default function Answer() {
  const u = useUI();
  return (
    <div className="answer-grid">
      <div className="answer-main">
        <div className="screen-head">
          <h1>{d.screens[0].headline}</h1>
          <p>{d.screens[0].subhead}</p>
          <div className="actions">
            <button className="primary" onClick={u.tour}>
              <Play size={14} fill="currentColor" />
              Start the 3-minute tour
            </button>
            <button
              className="secondary"
              onClick={() => u.ask(d.copilot.suggested[1].q, "Q2")}
            >
              <Orb />
              Ask the copilot why
            </button>
          </div>
        </div>
        <Engine />
      </div>
      <div className="answer-aside">
        <Decisions />
        <Facts />
      </div>
    </div>
  );
}
