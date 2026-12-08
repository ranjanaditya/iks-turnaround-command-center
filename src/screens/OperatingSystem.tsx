import { useState } from "react";
import { Activity, Radio, Printer } from "lucide-react";
import { data as d } from "../data/schema";
import { useCase } from "../lib/store";
import { dayText, ownership, explain } from "../lib/calc";
import {
  Panel,
  Table,
  ChartTable,
  Chips,
  LED,
  Metric,
  Rich,
} from "../components/ui";
const os = d.operatingSystem;
const weeks = [1, 2, 3, 4];
const due = (frequency: string, w: number) =>
  frequency === "week" ||
  (frequency === "fortnight" ? w % 2 === 0 : w === weeks.length);
export default function OperatingSystem() {
  const s = useCase(),
    [active, set] = useState(0),
    f = os.cadence[active],
    week = (Math.floor(Math.max(0, s.day - 1) / 7) % weeks.length) + 1;
  return (
    <div className="stack">
      <div className="kpi-strip three">
        {[os.turnaround.today, os.turnaround.day30, os.turnaround.day60].map(
          (v, i) => (
            <div className="panel kpi" key={i}>
              <span>
                {
                  [
                    "Median turnaround today",
                    "Target by day 30",
                    "Target by day 60",
                  ][i]
                }
              </span>
              <strong>
                <Rich text={v} sources={["X3"]} />
              </strong>
            </div>
          ),
        )}
      </div>
      <div className="two-col wide-left">
        <Panel
          title="Forum sequencer"
          sub="Select a forum to see who decides and what belongs on its agenda."
          action={
            <span className="meta">
              <LED /> Week {week}
            </span>
          }
        >
          <div className="seq-line labels">
            <b>Forum</b>
            {weeks.map((w) => (
              <span key={w}>W{w}</span>
            ))}
          </div>
          {os.cadence.map((f, i) => (
            <button
              key={f.forum}
              className={"seq-line " + (i === active ? "selected" : "")}
              onClick={() => set(i)}
              onFocus={() => set(i)}
              onMouseEnter={() => set(i)}
            >
              <b>{f.forum}</b>
              {weeks.map((w) => (
                <span
                  key={w}
                  className={
                    (due(f.every, w) ? "on " : "") +
                    (week === w ? "current" : "")
                  }
                >
                  {due(f.every, w) ? "●" : "—"}
                </span>
              ))}
            </button>
          ))}
          <div className="detail">
            <b>{f.frequency}</b>
            <p>{f.who}</p>
            <small>{f.purpose}</small>
          </div>
          <ChartTable
            heads={["Forum", "Frequency", "Purpose"]}
            rows={os.cadence.map((f) => [f.forum, f.frequency, f.purpose])}
          />
        </Panel>
        <Panel title="BU Head time budget" action={<Activity size={18} />}>
          <div className="big-result">
            {os.buHeadHours.available} h<small>per week</small>
          </div>
          <div className="budget-bar">
            {os.buHeadHours.split.map((p, i) => (
              <span key={p.use} className={"k" + i} style={{ flex: p.hours }}>
                {p.hours} h
              </span>
            ))}
          </div>
          {os.buHeadHours.split.map((p) => (
            <p className="between" key={p.use}>
              {p.use}
              <b>{p.hours} h</b>
            </p>
          ))}
          <p>
            <Metric
              m={explain(
                ownership().perProgramme,
                os.buHeadHours.perProgramme,
                "Time if spread evenly across the original portfolio.",
                os.buHeadHours.available + " / " + d.programmes.length,
                ["X3"],
              )}
            />
          </p>
          <p>{os.buHeadHours.sponsorBenchmark}</p>
          <Chips ids={["X3", "E11"]} />
        </Panel>
      </div>
      <Panel id="tripwires" title="Escalation tripwires" sub={os.tripwireNote}>
        <div className="sensors">
          {os.tripwires.map((t) => {
            const trip = t.id === "T5" && (s.inject >= 2 || s.squad);
            return (
              <article
                key={t.id}
                data-node={t.id}
                className={"sensor " + (trip ? "tripped" : "")}
              >
                <div className="between">
                  <code>{t.id}</code>
                  <span className={"chip " + (trip ? "critical" : "good")}>
                    <LED tone={trip ? "red" : ""} />
                    {trip ? "Tripped" : "Armed"}
                  </span>
                </div>
                <h3>{t.dimension}</h3>
                <Rich text={t.trigger} sources={[t.id]} />
              </article>
            );
          })}
        </div>
      </Panel>
      <Panel id="rapid" title="RAPID decision rights">
        <Table
          heads={["Decision", "Recommends", "Agree / input", "Decides"]}
          rows={os.rapid.map((r) => [
            r.type,
            r.recommends,
            r.agree || "—",
            r.decides,
          ])}
        />
        <Chips ids={["E18"]} />
      </Panel>
      <div className="two-col">
        <Panel title="Benefits gates">
          <div className="gate-chain">
            {os.benefitGates.map((g, i) => (
              <span key={g}>
                <code>{String(i + 1).padStart(2, "0")}</code>
                {g}
              </span>
            ))}
          </div>
          <h3>Finance tests due day {d.benefits.financeTestsDue}</h3>
          <div className="chips">
            {d.benefits.financeTests.map((t) => (
              <span className="chip" key={t}>
                {t}
              </span>
            ))}
          </div>
          <p>{d.benefits.roles}</p>
        </Panel>
        <Panel
          title="Decision log"
          action={
            <button className="quiet tiny" onClick={() => window.print()}>
              <Printer size={14} />
              CEO readout
            </button>
          }
        >
          <p>
            Disagree and commit. Reopen a decision on material new information.
          </p>
          {Object.keys(s.decided).length ? (
            <Table
              heads={["Day", "Decision", "Decider"]}
              rows={Object.entries(s.decided)
                .sort((a, b) => a[1] - b[1])
                .map(([id, day]) => {
                  const v = d.decisions.find((v) => v.id === id)!;
                  return [dayText(day), v.short, v.deciderShort];
                })}
            />
          ) : (
            <div className="empty">
              <Radio size={20} />
              Mark a decision on the Answer screen to record its day and
              decider.
            </div>
          )}
        </Panel>
      </div>
      <Panel title="How governance changes">
        <Table
          heads={["Element", "Today", "Designed"]}
          rows={os.fromTo.map((r) => [r.element, r.today, r.designed])}
        />
      </Panel>
      <Panel title="RAID log" sub={os.raidSample.note}>
        <Table
          heads={["Type", "Item", "Owner", "Trigger"]}
          rows={os.raidSample.items.map((r) => [
            r.type,
            r.item,
            r.owner,
            r.trigger,
          ])}
        />
      </Panel>
    </div>
  );
}
