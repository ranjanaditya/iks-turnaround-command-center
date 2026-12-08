import {
  Children,
  cloneElement,
  isValidElement,
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  BookOpen,
  Check,
  ChevronDown,
  Table2,
  X,
  Pin,
  Sparkles,
  ExternalLink,
} from "lucide-react";
import { data as d, getEntity, labelFor } from "../data/schema";
import { explain, type Explained } from "../lib/calc";
import { provenance, quoted } from "./figures";
import { pin, useCase } from "../lib/store";

export type Inspect = { metric: Explained; rect: DOMRect; pinned: boolean };
export type UI = {
  navigate: (id: string) => void;
  ask: (q?: string, id?: string) => void;
  source: (id?: string) => void;
  inspect: (r: Inspect | null) => void;
  toast: (text: string) => void;
  trace: string;
  setTrace: (s: string) => void;
  tour: () => void;
};
export const UIContext = createContext<UI>(null!);
export const useUI = () => useContext(UIContext);
export function Metric({
  m,
  children,
}: {
  m: Explained;
  children?: ReactNode;
}) {
  const { inspect } = useUI(),
    timer = useRef<ReturnType<typeof setTimeout>>();
  const stop = () => clearTimeout(timer.current);
  useEffect(() => stop, []);
  return (
    <button
      className="metric"
      onPointerEnter={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        stop();
        timer.current = setTimeout(
          () => inspect({ metric: m, rect, pinned: false }),
          300,
        );
      }}
      onPointerLeave={stop}
      onFocus={(e) =>
        inspect({
          metric: m,
          rect: e.currentTarget.getBoundingClientRect(),
          pinned: false,
        })
      }
      onClick={(e) => {
        stop();
        inspect({
          metric: m,
          rect: e.currentTarget.getBoundingClientRect(),
          pinned: true,
        });
      }}
    >
      {children ?? m.display}
    </button>
  );
}
export function Rich({
  text,
  sources,
  meaning,
  illustrative = false,
}: {
  text: string;
  sources: string[];
  meaning?: string;
  illustrative?: boolean;
}) {
  return (
    <>
      {text
        .split(/(\$?[₹]?(?:\d+(?:,\d{3})*(?:\.\d+)?)(?:%|M|x|×)?)/g)
        .map((s, i) =>
          i % 2 ? (
            <Metric
              key={i}
              m={explain(
                s,
                s,
                meaning ?? text,
                "Case value as stated in " + sources.join(", "),
                sources,
                illustrative,
              )}
            />
          ) : (
            s
          ),
        )}
    </>
  );
}
export function Chips({ ids }: { ids: string[] }) {
  const u = useUI();
  return (
    <span className="chips">
      {ids.map((id) => (
        <button
          key={id}
          className="chip source"
          data-cite={id}
          title={labelFor(id)}
          onMouseEnter={() => u.setTrace(id)}
          onMouseLeave={() => u.setTrace("")}
          onFocus={() => u.setTrace(id)}
          onBlur={() => u.setTrace("")}
          onClick={() => u.source(id)}
        >
          {id}
        </button>
      ))}
    </span>
  );
}
export const Illustrative = () => (
  <span className="chip illustrative">Illustrative</span>
);
const panelTitle = createContext("");
function figures(node: ReactNode, title: string, screen: string): ReactNode {
  if (typeof node === "number" || typeof node === "string") {
    const v = String(node);
    if (!/\d/.test(v) || /^[A-Z]+\d+$/.test(v)) return node;
    const sources = provenance(v, screen);
    return (
      <>
        {v
          .split(
            /((?<![\w])(?:about |≈|~)?\$?\d+(?:,\d{3})*(?:\.\d+)?(?:%|M|×|x)?)/g,
          )
          .map((part, i) =>
            i % 2 ? (
              <Metric key={i} m={quoted(part, v, sources, title)} />
            ) : (
              part
            ),
          )}
      </>
    );
  }
  if (
    !isValidElement(node) ||
    typeof node.type !== "string" ||
    [
      "button",
      "label",
      "input",
      "select",
      "option",
      "svg",
      "code",
      "summary",
      "table",
      "canvas",
      "a",
      "h2",
      "h3",
    ].includes(node.type) ||
    node.props.className === "countdown" ||
    node.props.role === "button" ||
    node.props["aria-hidden"] ||
    !node.props.children
  )
    return node;
  return cloneElement(
    node,
    {},
    Children.map(node.props.children, (c) => figures(c, title, screen)),
  );
}
export function Panel({
  title,
  sub,
  action,
  children,
  id,
  className = "",
}: {
  title: string;
  sub?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  id?: string;
  className?: string;
}) {
  const screen = location.hash.slice(1) || "answer";
  return (
    <panelTitle.Provider value={title}>
      <section className={"panel " + className} id={id}>
        <div className="panel-head">
          <h2>{title}</h2>
          {action}
        </div>
        {sub && (
          <div className="panel-sub">
            {Children.map(sub, (n) => figures(n, title, screen))}
          </div>
        )}
        {Children.map(children, (n) => figures(n, title, screen))}
      </section>
    </panelTitle.Provider>
  );
}
export function Table({
  heads,
  rows,
}: {
  heads: string[];
  rows: ReactNode[][];
}) {
  const title = useContext(panelTitle),
    screen = location.hash.slice(1) || "answer";
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {heads.map((h, i) => (
              <th key={i}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j}>{figures(c, title, screen)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export function ChartTable({
  heads,
  rows,
}: {
  heads: string[];
  rows: ReactNode[][];
}) {
  const [open, set] = useState(false);
  return (
    <div className="chart-table">
      <button
        className="quiet tiny"
        aria-expanded={open}
        onClick={() => set(!open)}
      >
        <Table2 size={13} />
        {open ? "Hide table" : "View as table"}
      </button>
      {open && <Table heads={heads} rows={rows} />}
    </div>
  );
}
export function Toggle({
  label,
  on,
  act,
}: {
  label: string;
  on: boolean;
  act: () => void;
}) {
  return (
    <button className="toggle" role="switch" aria-checked={on} onClick={act}>
      <span className={"switch " + (on ? "on" : "")} />
      {label}
    </button>
  );
}
export const LED = ({ tone = "" }: { tone?: string }) => (
  <i aria-hidden="true" className={"led " + tone} />
);
export const Orb = () => <i aria-hidden="true" className="ai-orb" />;
export function Close({
  act,
  label = "Close",
}: {
  act: () => void;
  label?: string;
}) {
  return (
    <button className="iconbtn" title={label} aria-label={label} onClick={act}>
      <X size={17} />
    </button>
  );
}
export function Fold({
  title,
  children,
  open = false,
}: {
  title: ReactNode;
  children: ReactNode;
  open?: boolean;
}) {
  return (
    <details className="fold" open={open || undefined}>
      <summary>
        {title}
        <ChevronDown size={15} />
      </summary>
      <div className="fold-body">{children}</div>
    </details>
  );
}
export function ExplainReadout({
  r,
  close,
}: {
  r: Inspect;
  close: () => void;
}) {
  const u = useUI(),
    m = r.metric,
    ref = useRef<HTMLDivElement>(null),
    [height, size] = useState(230);
  useEffect(() => {
    if (ref.current) size(ref.current.offsetHeight);
  }, [r]);
  const top =
    r.rect.bottom + 10 + height < window.innerHeight
      ? r.rect.bottom + 8
      : Math.max(8, r.rect.top - height - 8);
  return (
    <aside
      ref={ref}
      className="explain overlay"
      aria-label="Explain value"
      style={{
        left: Math.max(8, Math.min(window.innerWidth - 324, r.rect.left)),
        top,
      }}
    >
      <div className="between">
        <span className="meta">
          {r.pinned ? "Pinned explanation" : "Explain value"}
        </span>
        <Close act={close} />
      </div>
      <strong>{m.display}</strong> {m.illustrative && <Illustrative />}
      <p>{m.meaning}</p>
      <code>{m.formula}</code>
      <Chips ids={m.sources} />
      <div className="actions">
        <button
          className="quiet tiny"
          onClick={() => {
            pin(m.display + " — " + m.meaning);
            u.toast("Added to CEO readout");
            close();
          }}
        >
          <Pin size={12} />
          Add to readout
        </button>
        <button
          className="quiet tiny"
          onClick={() => {
            close();
            u.ask(
              m.display +
                " — " +
                m.meaning +
                "\n" +
                m.formula +
                "\n" +
                m.sources.map((id) => "[" + id + "]").join(" "),
              "metric",
            );
          }}
        >
          <Sparkles size={12} />
          Ask Copilot
        </button>
      </div>
    </aside>
  );
}
export function Sources({
  selected,
  close,
}: {
  selected: string;
  close: () => void;
}) {
  const [filter, setFilter] = useState("");
  const entry = getEntity(selected);
  useEffect(() => {
    setFilter("");
    const t = setTimeout(
      () =>
        document
          .getElementById("src-" + selected)
          ?.scrollIntoView({ block: "nearest" }),
      80,
    );
    return () => clearTimeout(t);
  }, [selected]);
  const grouped = [
    {
      title: "Case assumptions",
      items: d.assumptions.map((s) => ({
        id: s.id,
        title: s.text,
        detail: s.why + " • If the assumption changes: " + s.ifWrong,
        url: "",
      })),
    },
    ...Array.from(new Set(d.evidence.map((e) => e.group))).map((group) => ({
      title: group,
      items: d.evidence
        .filter((e) => e.group === group)
        .map((e) => ({
          id: e.id,
          title: e.claim,
          detail: e.source,
          url: e.url ?? "",
        })),
    })),
  ];
  return (
    <aside
      className="drawer overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Evidence library"
    >
      <header>
        <BookOpen size={19} />
        <h2>Evidence library</h2>
        <Close act={close} />
      </header>
      <div className="drawer-body">
        <label className="input-label">
          Find a source
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Search by ID, claim or source"
          />
        </label>
        {entry && !/^[AEX]\d+$/.test(selected) && (
          <div className="source-entry selected">
            <span className="meta">{selected} · Case record</span>
            <h3>{labelFor(selected)}</h3>
            {Object.entries(entry)
              .filter(
                ([k, v]) =>
                  typeof v === "string" &&
                  !["id", "name", "short", "label", "icon", "tone"].includes(k),
              )
              .map(([k, v]) => (
                <p key={k}>
                  <b>{k.replace(/([A-Z])/g, " $1")} </b>
                  {String(v)}
                </p>
              ))}
          </div>
        )}
        {grouped.map((g) => {
          const items = g.items.filter((e) =>
            (e.id + " " + e.title + " " + e.detail)
              .toLowerCase()
              .includes(filter.toLowerCase()),
          );
          return (
            items.length > 0 && (
              <section key={g.title}>
                <h3>{g.title}</h3>
                {items.map((e) => (
                  <article
                    id={"src-" + e.id}
                    className={
                      "source-entry " + (selected === e.id ? "selected" : "")
                    }
                    key={e.id}
                  >
                    <span className="meta">{e.id}</span>
                    <b>{e.title}</b>
                    <p>{e.detail}</p>
                    {e.url && (
                      <a href={e.url} target="_blank" rel="noreferrer">
                        Open source <ExternalLink size={12} />
                      </a>
                    )}
                  </article>
                ))}
              </section>
            )
          );
        })}
      </div>
    </aside>
  );
}
export function Readiness() {
  const checks = useCase((s) => s.readiness);
  const [msg, set] = useState("");
  const items = [...d.readinessReview.items, "COO sign-off", "CTO sign-off"];
  return (
    <>
      <p>{d.readinessReview.signedBy}</p>
      {items.map((s, i) => (
        <label key={s} className="check-line">
          <input
            type="checkbox"
            checked={checks.includes(s)}
            disabled={
              i >= d.readinessReview.items.length &&
              !d.readinessReview.items.every((v) => checks.includes(v))
            }
            onChange={() => {
              let next = checks.includes(s)
                ? checks.filter((v) => v !== s)
                : [...checks, s];
              if (!d.readinessReview.items.every((v) => next.includes(v)))
                next = next.filter((v) => !v.endsWith("sign-off"));
              useCase.setState({ readiness: next });
              set(next.length === items.length ? "Readiness signed off" : "");
            }}
          />
          {s}
        </label>
      ))}
      {msg && (
        <span className="good">
          <Check size={14} />
          {msg}
        </span>
      )}
    </>
  );
}
