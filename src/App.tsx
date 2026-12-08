import {
  lazy,
  Suspense,
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  type CSSProperties,
} from "react";
import {
  Target,
  ListChecks,
  Layers3,
  Route,
  Cpu,
  FileCheck2,
  Users,
  Zap,
  Play,
  BookOpen,
  Sun,
  Moon,
  SlidersHorizontal,
  Pause,
  ChevronLeft,
  ChevronRight,
  Monitor,
  Printer,
  PanelLeftClose,
  Search,
} from "lucide-react";
import { data as d, validation } from "./data/schema";
import { useCase, setCase, timerText } from "./lib/store";
import { dayText, phaseAt } from "./lib/calc";
import { related } from "./lib/relations";
import {
  UIContext,
  ExplainReadout,
  Sources,
  Close,
  LED,
  Orb,
  type Inspect,
} from "./components/ui";
import Copilot, { type Request } from "./components/Copilot";
import { Readout } from "./story/Readout";
import Answer from "./screens/Answer";
const screens = [
  Answer,
  lazy(() => import("./screens/Commitments")),
  lazy(() => import("./screens/Portfolio")),
  lazy(() => import("./screens/Roadmap")),
  lazy(() => import("./screens/OperatingSystem")),
  lazy(() => import("./screens/Deal")),
  lazy(() => import("./screens/Stakeholders")),
  lazy(() => import("./screens/StressTest")),
];
const icons = [Target, ListChecks, Layers3, Route, Cpu, FileCheck2, Users, Zap];
const fromHash = () =>
  Math.max(
    0,
    d.screens.findIndex((s) => s.id === location.hash.slice(1)),
  );
function firstBoot() {
  try {
    if (sessionStorage.getItem("iks-boot")) return false;
    sessionStorage.setItem("iks-boot", "1");
    return true;
  } catch {
    return false;
  }
}
function Beams({ trace }: { trace: string }) {
  const [lines, set] = useState<string[]>([]);
  useLayoutEffect(() => {
    function draw() {
      if (!trace) {
        set([]);
        return;
      }
      const nodes = Array.from(
        document.querySelectorAll<HTMLElement>("[data-node],[data-cite]"),
      );
      const id = (n: HTMLElement) => n.dataset.node ?? n.dataset.cite ?? "";
      const from =
        nodes.find(
          (n) =>
            n.dataset.cite === trace &&
            (n.matches(":hover") || n === document.activeElement),
        ) ?? nodes.find((n) => n.dataset.node === trace);
      const links = related(trace);
      if (!from) {
        set([]);
        return;
      }
      const box = from.getBoundingClientRect(),
        x = box.left + box.width / 2,
        y = box.top + box.height / 2;
      set(
        nodes
          .filter(
            (n) =>
              n !== from && links.has(id(n)) && n.getClientRects().length > 0,
          )
          .map((n) => {
            const r = n.getBoundingClientRect(),
              xx = r.left + r.width / 2,
              yy = r.top + r.height / 2,
              mid = (x + xx) / 2;
            return (
              "M" +
              x +
              " " +
              y +
              " C" +
              mid +
              " " +
              y +
              " " +
              mid +
              " " +
              yy +
              " " +
              xx +
              " " +
              yy
            );
          }),
      );
    }
    draw();
    window.addEventListener("resize", draw);
    window.addEventListener("scroll", draw, true);
    return () => {
      window.removeEventListener("resize", draw);
      window.removeEventListener("scroll", draw, true);
    };
  }, [trace]);
  return lines.length > 0 ? (
    <svg className="trace-beams" aria-hidden="true">
      {lines.map((l, i) => (
        <path key={i} d={l} />
      ))}
    </svg>
  ) : null;
}
export default function App() {
  const s = useCase(),
    [index, select] = useState(fromHash),
    [drawer, open] = useState(""),
    [source, src] = useState(""),
    [trace, setTrace] = useState(""),
    [readout, inspect] = useState<Inspect | null>(null),
    [request, requestAnswer] = useState<Request | null>(null),
    [tour, showTour] = useState<number | null>(null),
    [auto, autoTour] = useState(false),
    [presenter, present] = useState(false),
    [elapsed, setElapsed] = useState(0),
    [effects, menu] = useState(false),
    [toast, setToast] = useState(""),
    [boot, setBoot] = useState(firstBoot),
    [query, querySet] = useState("");
  const ref = useRef<HTMLElement>(null),
    returnFocus = useRef<HTMLElement | null>(null),
    serial = useRef(0),
    toastTimer = useRef<ReturnType<typeof setTimeout>>(),
    sc = d.screens[index],
    Screen = screens[index],
    phase = phaseAt(s.day);
  const navigate = (id: string) => {
    const i = d.screens.findIndex((s) => s.id === id);
    if (i < 0) return;
    history.replaceState(null, "", "#" + id);
    select(i);
    setTrace("");
    inspect(null);
    menu(false);
    ref.current?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
  };
  function close() {
    open("");
    menu(false);
    inspect(null);
    setTrace("");
  }
  function ask(q?: string, direct?: string) {
    inspect(null);
    menu(false);
    open("copilot");
    if (q) requestAnswer({ seq: ++serial.current, q, direct });
    else requestAnswer(null);
  }
  function evidence(id = "") {
    inspect(null);
    setTrace("");
    menu(false);
    src(id);
    open("sources");
  }
  function tell(v: string) {
    setToast(v);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2400);
  }
  function tourTo(i: number) {
    if (i < 0) return;
    if (i >= d.tour.length) {
      showTour(null);
      autoTour(false);
      tell("Tour complete");
      return;
    }
    close();
    showTour(i);
    navigate(d.tour[i].screen);
  }
  useEffect(() => {
    document.documentElement.dataset.theme = s.theme;
    document.documentElement.dataset.effects = s.effects;
    document.documentElement.style.colorScheme =
      s.theme === "Board" ? "light" : "dark";
  }, [s.theme, s.effects]);
  useEffect(() => {
    const refresh = () => select(fromHash());
    window.addEventListener("hashchange", refresh);
    return () => window.removeEventListener("hashchange", refresh);
  }, []);
  useEffect(() => {
    if (!boot) return;
    const end = () => setBoot(false),
      t = setTimeout(end, 1200);
    window.addEventListener("keydown", end, { once: true });
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", end);
    };
  }, [boot]);
  useEffect(() => {
    if (!presenter) return;
    const start = Date.now(),
      t = setInterval(
        () => setElapsed(Math.floor((Date.now() - start) / 1000)),
        1000,
      );
    return () => clearInterval(t);
  }, [presenter]);
  useEffect(() => {
    if (tour === null || !auto) return;
    const id = setTimeout(() => tourTo(tour + 1), 20000);
    return () => clearTimeout(id);
  }, [tour, auto]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const t = setTimeout(() => {
      el.querySelectorAll(".spotlit").forEach((n) =>
        n.classList.remove("spotlit"),
      );
      if (tour !== null)
        for (const id of d.tour[tour].spotlight)
          document.getElementById(id)?.classList.add("spotlit");
    }, 140);
    return () => clearTimeout(t);
  }, [tour]);
  useEffect(() => {
    if (!drawer) return;
    returnFocus.current = document.activeElement as HTMLElement;
    const t = setTimeout(() => {
      const area = document.querySelector<HTMLElement>("[aria-modal=true]");
      (
        area?.querySelector<HTMLElement>("input") ??
        area?.querySelector<HTMLElement>("button")
      )?.focus();
    }, 70);
    return () => {
      clearTimeout(t);
      returnFocus.current?.focus({ preventScroll: true });
    };
  }, [drawer]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      if (e.key === "Escape") {
        if (readout) {
          inspect(null);
          return;
        }
        if (drawer || effects) {
          close();
          return;
        }
        if (tour !== null) {
          showTour(null);
          autoTour(false);
          return;
        }
        if (presenter) present(false);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (drawer === "palette") close();
        else {
          querySet("");
          open("palette");
        }
        return;
      }
      if (drawer) {
        if (e.key === "Tab") {
          const modals =
              document.querySelectorAll<HTMLElement>("[role=dialog]"),
            modal = modals[modals.length - 1],
            all = Array.from(
              modal?.querySelectorAll<HTMLElement>(
                'button:not([disabled]),input:not([disabled]),select,a[href],summary,[tabindex="0"]',
              ) ?? [],
            ).filter((n) => !!n.getClientRects().length),
            first = all[0],
            last = all.at(-1);
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last?.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first?.focus();
          }
        }
        return;
      }
      if (
        target.closest("input,select,textarea,[contenteditable=true]") ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey
      )
        return;
      if (
        tour !== null &&
        (e.key === "ArrowRight" || e.code === "Space" || e.key === "ArrowLeft")
      ) {
        e.preventDefault();
        tourTo(tour + (e.key === "ArrowLeft" ? -1 : 1));
        return;
      }
      if (/^[1-8]$/.test(e.key)) {
        showTour(null);
        autoTour(false);
        navigate(d.screens[Number(e.key) - 1].id);
      }
      if (e.key.toLowerCase() === "p") {
        close();
        setElapsed(0);
        present(!presenter);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [drawer, effects, tour, presenter, readout]);
  useEffect(() => {
    if (!readout) return;
    function outside(e: PointerEvent) {
      if (!(e.target as Element).closest(".metric,.explain")) inspect(null);
    }
    function away(e: PointerEvent) {
      if (
        !readout?.pinned &&
        !(e.target as Element).closest(".metric,.explain")
      )
        inspect(null);
    }
    window.addEventListener("pointerdown", outside);
    window.addEventListener("pointerover", away);
    return () => {
      window.removeEventListener("pointerdown", outside);
      window.removeEventListener("pointerover", away);
    };
  }, [readout]);
  useEffect(() => {
    const fn = () =>
      document.documentElement.classList.toggle("hidden-tab", document.hidden);
    document.addEventListener("visibilitychange", fn);
    return () => document.removeEventListener("visibilitychange", fn);
  }, []);
  if (!validation.success)
    return (
      <main role="alert">
        <h1>Case data could not be loaded</h1>
        <p>
          {validation.error.issues
            .map((e) => e.path.join(".") + " " + e.message)
            .join("; ")}
        </p>
      </main>
    );
  const trip = s.inject >= 2 || s.squad,
    incident =
      index === screens.length - 1 &&
      s.inject > 0 &&
      s.inject <= d.inject.shocks.length;
  return (
    <UIContext.Provider
      value={{
        navigate,
        ask,
        source: evidence,
        inspect: (r) =>
          inspect((prev) => (prev?.pinned && r && !r.pinned ? prev : r)),
        toast: tell,
        trace,
        setTrace,
        tour: () => tourTo(0),
      }}
    >
      <div
        className={
          "app " +
          (presenter ? "presenter " : "") +
          (boot ? "boot " : "") +
          (incident ? "incident " : "") +
          (drawer === "copilot" ? "with-console" : "")
        }
        onPointerMove={(e) => {
          if (s.effects !== "Full") return;
          const surface = e.currentTarget as HTMLElement;
          surface.style.setProperty("--cx", e.clientX + "px");
          surface.style.setProperty("--cy", e.clientY + "px");
          const el = (e.target as Element).closest<HTMLElement>(".panel");
          if (el) {
            const b = el.getBoundingClientRect();
            el.style.setProperty("--mx", e.clientX - b.left + "px");
            el.style.setProperty("--my", e.clientY - b.top + "px");
          }
        }}
      >
        <a href="#main-view" className="skip">
          Skip to screen content
        </a>
        <div className="atmosphere" aria-hidden="true" />
        <aside className="rail">
          <div className="glyph" title="Turnaround Command Center">
            <svg viewBox="0 0 44 36" aria-hidden="true">
              <path
                d="M4 28Q11 27 16 17T28 12L39 9"
                fill="none"
                stroke="var(--mint)"
                strokeDasharray="2 3"
              />
              {[
                [4, 28],
                [11, 24],
                [17, 16],
                [24, 10],
                [30, 12],
                [39, 9],
              ].map(([x, y], i) => (
                <circle
                  key={i}
                  cx={x}
                  cy={y}
                  r={i % 3 === 0 ? 3 : 2.4}
                  fill={i % 2 ? "var(--cyan)" : "var(--mint)"}
                />
              ))}
            </svg>
          </div>
          <nav aria-label="Case screens">
            {d.screens.map((v, i) => {
              const Icon = icons[i];
              return (
                <button
                  key={v.id}
                  aria-label={v.n + " " + v.nav}
                  aria-current={index === i ? "page" : undefined}
                  className={index === i ? "active" : ""}
                  onClick={() => {
                    close();
                    showTour(null);
                    autoTour(false);
                    navigate(v.id);
                  }}
                >
                  <Icon size={19} />
                  <code>{v.n}</code>
                  <span className="nav-tip">{v.nav}</span>
                </button>
              );
            })}
          </nav>
          <button
            className="rail-present"
            aria-label="Toggle presenter view"
            title="Presenter view (P)"
            onClick={() => {
              close();
              present(!presenter);
              setElapsed(0);
            }}
          >
            <Monitor size={17} />
          </button>
        </aside>
        <header className="command">
          <div className="brand">
            <b>IKS Health</b>
            <i />
            <span>{d.meta.product}</span>
            <small className="chip concept">Concept prototype</small>
          </div>
          <div className="scenario" aria-label="Scenario">
            {(["as-is", "recommended"] as const).map((v) => (
              <button
                key={v}
                aria-pressed={s.scenario === v}
                onClick={() => setCase({ scenario: v })}
              >
                {v === "as-is" ? "As-is" : "Recommended"}
              </button>
            ))}
          </div>
          <label className="day-control">
            <span>
              Day{" "}
              <b>
                {dayText(s.day)} / {d.meta.horizonDays}
              </b>
              <em>{phase.name}</em>
            </span>
            <input
              type="range"
              aria-label="Turnaround day"
              min="0"
              max={d.meta.horizonDays}
              value={s.day}
              style={
                {
                  "--progress": (s.day / d.meta.horizonDays) * 100 + "%",
                } as CSSProperties
              }
              onChange={(e) => setCase({ day: +e.target.value })}
              onKeyDown={(e) => {
                if (e.shiftKey && ["ArrowLeft", "ArrowRight"].includes(e.key)) {
                  e.preventDefault();
                  setCase({
                    day: Math.min(
                      d.meta.horizonDays,
                      Math.max(0, s.day + (e.key === "ArrowRight" ? 10 : -10)),
                    ),
                  });
                }
              }}
            />
          </label>
          <div className="commands">
            <button
              className="secondary tiny tour-btn"
              onClick={() => tourTo(0)}
              title="Start tour"
            >
              <Play size={13} />
              <span>Tour</span>
            </button>
            <button
              className="copilot-button"
              onClick={() => (drawer === "copilot" ? close() : ask())}
              title="Ask PMO Copilot"
            >
              <Orb />
              <span>Ask PMO Copilot</span>
              <kbd>⌘K</kbd>
            </button>
            <button
              className="iconbtn"
              aria-label="Evidence"
              title="Evidence"
              onClick={() => evidence()}
            >
              <BookOpen size={16} />
            </button>
            <div className="effects-wrap">
              <button
                aria-expanded={effects}
                className="iconbtn"
                aria-label="Effects and presenter tools"
                title="Effects and presenter tools"
                onClick={() => menu(!effects)}
              >
                <SlidersHorizontal size={16} />
              </button>
              {effects && (
                <div className="effects-menu overlay">
                  <b>Effects</b>
                  {(["Full", "Lite", "Off"] as const).map((v) => (
                    <button
                      key={v}
                      aria-pressed={s.effects === v}
                      onClick={() => {
                        setCase({ effects: v });
                        menu(false);
                      }}
                    >
                      {v}
                      <span>{s.effects === v ? "✓" : ""}</span>
                    </button>
                  ))}
                  <hr />
                  <button
                    onClick={() => {
                      menu(false);
                      setElapsed(0);
                      present(!presenter);
                    }}
                  >
                    <Monitor size={14} />
                    Presenter view <kbd>P</kbd>
                  </button>
                  <button
                    onClick={() => {
                      menu(false);
                      window.print();
                    }}
                  >
                    <Printer size={14} />
                    Print CEO readout
                  </button>
                </div>
              )}
            </div>
            <button
              className="iconbtn"
              aria-label={
                "Switch to " +
                (s.theme === "Command" ? "Board" : "Command") +
                " theme"
              }
              title={"Theme · " + s.theme}
              onClick={() =>
                setCase({ theme: s.theme === "Command" ? "Board" : "Command" })
              }
            >
              {s.theme === "Command" ? <Moon size={16} /> : <Sun size={16} />}
            </button>
          </div>
        </header>
        <main
          tabIndex={-1}
          ref={ref}
          id="main-view"
          className={"content " + (tour !== null ? "tour-active" : "")}
        >
          <div key={sc.id} className={"screen screen-" + sc.id}>
            {index !== 0 && sc.id !== "stress-test" && (
              <div className="screen-head">
                <h1>{sc.headline}</h1>
                <p>{sc.subhead}</p>
              </div>
            )}
            <Suspense
              fallback={<div className="panel loading">Loading screen…</div>}
            >
              <Screen />
            </Suspense>
          </div>
        </main>
        <footer className="status">
          <span>
            <LED tone={incident ? "red" : ""} />
            {incident ? "Live inject running" : "Demo mode, offline"}
          </span>
          <span>
            Day <b>{dayText(s.day)}</b> of {d.meta.horizonDays}
          </span>
          <span>
            Scenario{" "}
            <b>{s.scenario === "recommended" ? "Recommended" : "As-is"}</b>
          </span>
          <span>
            Decisions{" "}
            <b>
              {Object.keys(s.decided).length} of {d.decisions.length}
            </b>
          </span>
          <button onClick={() => navigate("operating-system")}>
            Tripwires{" "}
            <b className={trip ? "critical-text" : ""}>
              {trip
                ? "1 tripped"
                : d.operatingSystem.tripwires.length + " armed"}
            </b>
          </button>
          <span>
            <LED tone="cyan" />
            Copilot ready
          </span>
          <small>
            Concept prototype for an interview case. Illustrative data; not an
            IKS Health system.
          </small>
        </footer>
        {presenter && (
          <div className="presenter-clock">
            <Monitor size={15} />
            {timerText(elapsed)}
            <button onClick={() => present(false)}>Exit presenter</button>
          </div>
        )}
        {drawer && (
          <button
            className={"backdrop " + (drawer === "copilot" ? "subtle" : "")}
            tabIndex={-1}
            aria-label="Dismiss overlay"
            onClick={close}
          />
        )}
        {drawer === "copilot" && (
          <Copilot request={request} screen={sc.id} close={close} />
        )}
        {drawer === "sources" && <Sources selected={source} close={close} />}
        {drawer === "palette" && (
          <div
            className="palette overlay"
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
          >
            <header>
              <Search size={18} />
              <input
                autoFocus
                aria-label="Find a screen or ask the copilot"
                placeholder="Find a screen or ask the copilot"
                value={query}
                onChange={(e) => querySet(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && query.trim()) ask(query);
                }}
              />
              <Close act={close} />
            </header>
            <div className="palette-body">
              <h3>Go to</h3>
              {d.screens
                .filter((v) =>
                  v.nav.toLowerCase().includes(query.toLowerCase()),
                )
                .map((v) => (
                  <button
                    key={v.id}
                    onClick={() => {
                      close();
                      navigate(v.id);
                    }}
                  >
                    {v.nav}
                    <kbd>{v.n}</kbd>
                  </button>
                ))}
              <h3>Ask or run a what-if</h3>
              {(query
                ? [query]
                : [
                    d.copilot.suggested[1].q,
                    "What if full scope moves to day 140?",
                  ]
              ).map((q) => (
                <button key={q} onClick={() => ask(q)}>
                  <Orb />
                  {q}
                </button>
              ))}
              <h3>Actions</h3>
              <button onClick={() => tourTo(0)}>Start the tour</button>
              <button
                onClick={() => {
                  close();
                  window.print();
                }}
              >
                Print CEO readout
              </button>
            </div>
          </div>
        )}
        {tour !== null && (
          <div className="tour-card overlay" data-tour="">
            <div className="between">
              <span className="meta">
                <LED /> Guided tour · {tour + 1} of {d.tour.length}
              </span>
              <Close
                label="Exit tour"
                act={() => {
                  showTour(null);
                  autoTour(false);
                }}
              />
            </div>
            <div className="tour-progress">
              {d.tour.map((t, i) => (
                <button
                  aria-label={"Tour stop " + (i + 1)}
                  key={t.screen}
                  className={i <= tour ? "done" : ""}
                  onClick={() => tourTo(i)}
                />
              ))}
            </div>
            <h3>{sc.headline}</h3>
            {d.tour[tour].points.map((p) => (
              <p key={p}>{p}</p>
            ))}
            <div className="actions">
              <button className="quiet tiny" onClick={() => autoTour(!auto)}>
                {auto ? <Pause size={14} /> : <Play size={14} />}{" "}
                {auto ? "Pause" : "Auto-play"}
              </button>
              <button
                className="secondary tiny"
                disabled={tour === 0}
                onClick={() => tourTo(tour - 1)}
              >
                <ChevronLeft size={14} />
                Back
              </button>
              <button className="primary tiny" onClick={() => tourTo(tour + 1)}>
                {tour === d.tour.length - 1 ? "Finish" : "Next"}
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
        {readout && <ExplainReadout r={readout} close={() => inspect(null)} />}
        <Beams trace={trace} />
        <div className={"toast " + (toast ? "show" : "")} role="status">
          {toast}
        </div>
      </div>
      <Readout />
    </UIContext.Provider>
  );
}
