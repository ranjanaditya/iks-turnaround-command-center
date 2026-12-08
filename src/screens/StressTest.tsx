import { useEffect, useState } from "react";
import {
  Play,
  Pause,
  Radio,
  Check,
  RotateCcw,
  Clock,
  Flag,
} from "lucide-react";
import { data as d } from "../data/schema";
import { getBenefits, money, incidentKpis, explain } from "../lib/calc";
import { useCase, setCase, stepInject, timerText } from "../lib/store";
import {
  Panel,
  Metric,
  Rich,
  ChartTable,
  Illustrative,
  Chips,
  LED,
  Orb,
  Table,
} from "../components/ui";
const inject = d.inject,
  end = inject.shocks.length + 1;
const labels = [
  "Claimed",
  "CFO overlap",
  "After overlap",
  "Pause launch",
  "Stop redesign",
  "Continuing",
  "Planning range",
];
function Waterfall({ step }: { step: number }) {
  const b = getBenefits(),
    [sel, set] = useState<number | null>(null),
    max = b.steps[0].value;
  const low = [
      0,
      b.afterOverlap,
      0,
      b.afterOverlap - Number(-b.steps[3].value),
      b.continuing,
      0,
      b.low,
    ],
    high = [
      max,
      max,
      b.afterOverlap,
      b.afterOverlap,
      b.afterOverlap + b.steps[3].value,
      b.continuing,
      b.high,
    ];
  const values = [...b.steps.map((s) => s.value.toFixed(1)), b.range],
    meaning =
      sel === null
        ? ""
        : (b.steps[sel]?.label ?? d.benefits.planningRange.basis);
  return (
    <Panel
      title="Claimed benefit, 12 months"
      id="waterfall"
      action={
        <span className="meta">
          <LED /> $M
        </span>
      }
      sub="Each shock and each portfolio decision moves the bridge. Dashed bars show the remaining steps."
    >
      <div
        className="waterfall"
        role="group"
        aria-label="Claimed benefit bridge from 28 million to 13.8 million dollars, with an illustrative planning range"
      >
        {values.map((v, i) => {
          const active = i === 0 || (i <= 2 && step >= 1) || step >= end;
          return (
            <div
              key={i}
              className={"water-column " + (!active ? "future " : "")}
            >
              <button
                data-node={b.steps[i]?.id ?? "E2"}
                className={"water-bar b" + i}
                style={{
                  bottom: (low[i] / max) * 79 + "%",
                  height: Math.max(((high[i] - low[i]) / max) * 79, 1) + "%",
                }}
                title={labels[i] + " · " + v}
                aria-label={labels[i] + " " + v}
                onFocus={() => set(i)}
                onMouseEnter={() => set(i)}
                onMouseLeave={() => set(null)}
                onClick={() => set(sel === i ? null : i)}
              >
                <span>{v}</span>
              </button>
              <small>{labels[i]}</small>
            </div>
          );
        })}
      </div>
      <div className="narration">
        <Orb />
        {sel !== null
          ? meaning
          : step === 0
            ? "The portfolio opens with the programme teams’ unvalidated claims."
            : step === 1
              ? "The CFO retires the overlapping claim. Finance validates the remaining benefit."
              : step < end
                ? "The squad loss trips T5. Take the Technology priority order to the weekly decisions forum."
                : "The continuing portfolio still needs all three Finance tests."}
      </div>
      <div className="spend-comparison" aria-label="Portfolio spend">
        {[
          { label: "Original spend", value: b.steps[0].spend! },
          { label: "Continuing spend", value: b.spend },
        ].map((row) => (
          <div key={row.label}>
            <span>{row.label}</span>
            <i style={{ width: (row.value / b.steps[0].spend!) * 100 + "%" }} />
            <b>{money(row.value)}</b>
          </div>
        ))}
      </div>
      <div className="insight-row">
        <span>
          Planning range{" "}
          <b>
            <Metric
              m={explain(
                b.low,
                b.range,
                d.benefits.planningRange.basis,
                b.continuing +
                  " × " +
                  d.benefits.planningRange.realisationLow +
                  " to " +
                  d.benefits.planningRange.realisationHigh,
                ["B5", "E2"],
                true,
              )}
            />
          </b>
        </span>
        <Illustrative />
      </div>
      <ChartTable
        heads={["Step", "Claimed benefit ($M)"]}
        rows={labels.map((l, i) => [l, values[i]])}
      />
    </Panel>
  );
}
export default function StressTest() {
  const step = useCase((s) => s.inject),
    [auto, play] = useState(false),
    [running, run] = useState(false),
    [time, setTime] = useState(0),
    kpis = incidentKpis(step),
    active = step > 0 && step < end,
    done = step >= end,
    total = inject.script.length * 60;
  useEffect(() => {
    if (!auto || done) return;
    const t = setInterval(stepInject, 3000);
    return () => clearInterval(t);
  }, [auto, done]);
  useEffect(() => {
    if (!running) return;
    const end = Date.now() + (total - time) * 1000;
    const t = setInterval(() => {
      const next = Math.min(
        total,
        total - Math.max(0, Math.ceil((end - Date.now()) / 1000)),
      );
      setTime(next);
      if (next === total) run(false);
    }, 250);
    return () => clearInterval(t);
  }, [running]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        (e.target as HTMLElement).closest(
          "input,textarea,select,[role=dialog]",
        ) ||
        document.querySelector("[data-tour],[aria-modal=true]")
      )
        return;
      if (
        e.code === "Space" &&
        !(e.target as HTMLElement).closest("button,summary,a")
      ) {
        e.preventDefault();
        stepInject();
      }
      if (e.key.toLowerCase() === "t" && !e.metaKey && !e.ctrlKey) {
        if (time >= total) setTime(0);
        run(!running);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [running, time]);
  return (
    <div className="stack">
      <div
        className={"incident-bar " + (active ? "incident-on" : "")}
        id="inject"
      >
        <b>
          <LED tone={active ? "red" : ""} />
          {done
            ? "Responses logged"
            : active
              ? "Live inject · steering committee"
              : "Steering committee simulation"}
        </b>
        <span className="meta">
          {active
            ? "Shock " + step + " of " + inject.shocks.length
            : done
              ? "Complete"
              : "Ready"}
        </span>
        <div className="shock-progress">
          {inject.shocks.map((v, i) => (
            <i className={step > i ? "filled" : ""} key={v.id} />
          ))}
        </div>
        <div className="actions">
          {step === 0 ? (
            <button className="primary tiny" onClick={stepInject}>
              <Play size={13} />
              Run the live inject
            </button>
          ) : done ? (
            <button
              className="secondary tiny"
              onClick={() => {
                setCase({ inject: 0 });
                play(false);
              }}
            >
              <RotateCcw size={13} />
              Restart inject
            </button>
          ) : (
            <>
              <button className="secondary tiny" onClick={() => play(!auto)}>
                {auto ? <Pause size={13} /> : <Play size={13} />}{" "}
                {auto ? "Pause" : "Auto-play"}
              </button>
              <button
                className="quiet tiny"
                onClick={() => {
                  setCase({ inject: end });
                  play(false);
                }}
              >
                Skip to the answer
              </button>
            </>
          )}
        </div>
      </div>
      <div className="screen-head stress-heading">
        <h1>{d.screens.at(-1)!.headline}</h1>
        <p>{d.screens.at(-1)!.subhead}</p>
      </div>
      <div className="kpi-strip">
        {(Object.keys(kpis) as (keyof typeof kpis)[]).map((k, i) => (
          <div
            key={k}
            className={"panel kpi " + (i === step - 1 && active ? "hit" : "")}
          >
            <span>
              {
                [
                  "Claimed benefit",
                  "Technology FTE available",
                  "Release of " + d.contract.fte + " FTE",
                  "Contract start",
                  "Ownership model",
                ][i]
              }
            </span>
            <strong className={i > 1 ? "mini" : ""}>
              <Rich
                text={kpis[k]}
                sources={["X5", ...(k === "claimed" ? ["B5"] : [])]}
              />
            </strong>
          </div>
        ))}
      </div>
      <div className="two-col incident-grid">
        <Waterfall step={step} />
        <div className="stack shocks">
          {inject.shocks.map((v, i) => {
            const current = step === i + 1;
            return (
              <article
                className={
                  "shock " +
                  (current ? "current" : step > i + 1 ? "resolved" : "queued")
                }
                key={v.id}
              >
                <div className="between">
                  <b>
                    {step > i + 1 ? <Check size={15} /> : <Radio size={15} />}{" "}
                    {current ? "Incoming from the " + v.from : v.from}
                  </b>
                  <code>
                    {current ? "Receiving" : step > i + 1 ? "Logged" : "Queued"}
                  </code>
                </div>
                <h3>{v.event}</h3>
                {current && (
                  <>
                    <h4>What it changes</h4>
                    <p>{v.changes}</p>
                    <h4>Response</h4>
                    <p>{v.response}</p>
                    <div className="between">
                      {v.trips ? (
                        <span className="chip critical">
                          T5 tripped · scope
                        </span>
                      ) : (
                        <Chips ids={["X5"]} />
                      )}
                      <button className="primary tiny" onClick={stepInject}>
                        {step === inject.shocks.length
                          ? "Reveal recommendation"
                          : "Log response"}
                      </button>
                    </div>
                  </>
                )}
              </article>
            );
          })}
          {done && (
            <article className="answer-card">
              <Flag size={18} />
              <h3>{inject.privateQuestion}</h3>
              <p>{inject.answer}</p>
              <Chips ids={["D1", "D2", "D5"]} />
            </article>
          )}
        </div>
      </div>
      <Panel title="What is stopped and what it costs">
        <Table
          heads={["Choice", "Consequence accepted"]}
          rows={inject.costs.map((c) => [c.choice, c.consequence])}
        />
      </Panel>
      <Panel
        title="Five-minute rehearsal"
        action={
          <div className="actions">
            <button
              className="secondary tiny"
              onClick={() => {
                if (time >= total) setTime(0);
                run(!running);
              }}
            >
              {running ? <Pause size={13} /> : <Play size={13} />}{" "}
              {running ? "Pause timer" : "Start timer"} <kbd>T</kbd>
            </button>
            <button
              title="Reset timer"
              aria-label="Reset timer"
              className="iconbtn"
              onClick={() => {
                run(false);
                setTime(0);
              }}
            >
              <RotateCcw size={14} />
            </button>
          </div>
        }
      >
        <div className="script">
          <div
            className="countdown"
            style={
              {
                "--progress": (1 - time / total) * 100 + "%",
              } as React.CSSProperties
            }
          >
            <span>
              <Clock size={16} />
              {timerText(total - time)}
            </span>
          </div>
          <ol>
            {inject.script.map((p, i) => (
              <li
                key={p.minute}
                className={
                  Math.min(Math.floor(time / 60), inject.script.length - 1) ===
                  i
                    ? "selected"
                    : ""
                }
              >
                <b>{p.title}</b>
                <p>{p.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </Panel>
    </div>
  );
}
