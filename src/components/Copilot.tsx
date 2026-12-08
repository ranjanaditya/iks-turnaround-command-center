import { useEffect, useRef, useState } from "react";
import {
  Sparkles,
  Send,
  Check,
  Copy,
  Pin,
  LocateFixed,
  FileText,
  Printer,
} from "lucide-react";
import { data as d, labelFor } from "../data/schema";
import { ask, type Answer } from "../ai/demo";
import { answerQuestion } from "../ai/provider";
import { useCase, setCase, pin } from "../lib/store";
import { contractStatus } from "../lib/brief";
import { Orb, Close, LED, Chips, useUI, Fold } from "./ui";
export type Request = { seq: number; q: string; direct?: string };
const isCeoReadout = (a: Answer) =>
  a.draft && a.text.startsWith("CEO readout, fortnight to day");
export function screenFor(id: string) {
  if (/^P\d|^X3$|^A6$|^A8$/.test(id)) return "portfolio";
  if (/^C\d|^O\d|^A1$/.test(id)) return "commitments";
  if (/^K\d|^X4$|^A3$/.test(id)) return "deal";
  if (/^R\d|^N\d/.test(id)) return "roadmap";
  if (/^T\d/.test(id)) return "operating-system";
  if (/^B\d|^S\d|^X5/.test(id)) return "stress-test";
  return "answer";
}
export default function Copilot({
  request,
  screen,
  close,
}: {
  request: Request | null;
  screen: string;
  close: () => void;
}) {
  const u = useUI(),
    s = useCase(),
    [query, setQuery] = useState(""),
    [busy, thinking] = useState(false),
    [stream, setStream] = useState(""),
    [draft, setDraft] = useState<Answer | null>(null),
    [draftType, setType] = useState("CEO readout"),
    tail = useRef<HTMLDivElement>(null),
    received = useRef(0),
    current = useRef(0),
    scroll = useRef<HTMLDivElement>(null),
    stay = useRef(true);
  useEffect(
    () => () => {
      current.current++;
    },
    [],
  );
  useEffect(() => {
    if (!draft) return;
    const closeDraft = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopImmediatePropagation();
        setDraft(null);
      }
    };
    document.addEventListener("keydown", closeDraft, true);
    return () => document.removeEventListener("keydown", closeDraft, true);
  }, [draft]);
  async function send(q: string, direct?: string) {
    if (!q.trim()) return;
    const turn = ++current.current;
    stay.current = true;
    thinking(true);
    setQuery("");
    setStream("");
    if (direct === "screen") {
      document.body.classList.add("scanning");
      setTimeout(() => document.body.classList.remove("scanning"), 650);
    }
    const answer =
      direct === "metric"
        ? {
            q: "Explain this value",
            text: q,
            sources: q.match(/\b[A-Z]+\d+\b/g) ?? [],
            trust: "From the recommendation",
            tools: [],
          }
        : await answerQuestion(q.trim(), useCase.getState(), screen, direct);
    if (turn !== current.current) return;
    const instant =
      s.effects === "Off" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const complete = () => {
      setCase({ history: [...useCase.getState().history, answer].slice(-24) });
      thinking(false);
      setStream("");
      if ("draft" in answer && answer.draft) setDraft(answer as Answer);
    };
    if (instant || answer.draft) {
      complete();
      return;
    }
    let count = 0;
    const tick = () => {
      if (turn !== current.current) return;
      count += 4;
      setStream(answer.text.slice(0, count));
      if (count >= answer.text.length) {
        complete();
        return;
      }
      setTimeout(tick, 85);
    };
    tick();
  }
  useEffect(() => {
    if (request && request.seq !== received.current) {
      received.current = request.seq;
      void send(request.q, request.direct);
    }
  }, [request]);
  useEffect(() => {
    if (stay.current && scroll.current)
      scroll.current.scrollTop = scroll.current.scrollHeight;
  }, [stream, s.history.length, busy]);
  async function copy(v: string) {
    try {
      await navigator.clipboard.writeText(v);
      u.toast("Copied to clipboard");
    } catch {
      u.toast("Clipboard unavailable. Select the answer text to copy it.");
    }
  }
  const add = (a: Answer) => {
    pin(a.text);
    u.toast("Added to CEO readout");
  };
  function show(a: Answer) {
    const id = a.sources[0];
    if (!id) return;
    u.navigate(screenFor(id));
    close();
    setTimeout(() => {
      const el = Array.from(
        document.querySelectorAll<HTMLElement>("[data-node]"),
      ).find((el) => el.dataset.node === id);
      if (el) {
        el.scrollIntoView({ block: "center" });
        u.setTrace(id);
        setTimeout(() => u.setTrace(""), 2600);
      } else u.source(id);
    }, 180);
  }
  const draftQuestion = () =>
    draftType === "CEO readout"
      ? "Draft the fortnightly CEO readout"
      : draftType === "Client counter-offer"
        ? "Draft the counter-offer note"
        : "Draft decision " + draftType;
  return (
    <aside
      className="drawer copilot overlay"
      aria-label="PMO Copilot"
      role="dialog"
      aria-modal="true"
    >
      <header>
        <Orb />
        <h2>PMO Copilot</h2>
        <span className="chip">
          <LED />
          {import.meta.env.VITE_LIVE_COPILOT === "true" && navigator.onLine
            ? "Live enabled"
            : "Demo, offline"}
        </span>
        <Close act={close} />
      </header>
      <div
        className="conversation"
        ref={scroll}
        onScroll={() => {
          const e = scroll.current;
          if (e)
            stay.current = e.scrollHeight - e.scrollTop - e.clientHeight < 72;
        }}
      >
        {s.history.length === 0 && !busy && (
          <div className="copilot-empty">
            <div className="console-icon">
              <Sparkles size={25} />
            </div>
            <h3>Explore the turnaround plan</h3>
            <p>
              Ask about a decision, test a change or follow a figure back to its
              source.
            </p>
            <div className="suggestions">
              {d.copilot.suggested.map((v) => (
                <button key={v.answer} onClick={() => send(v.q, v.answer)}>
                  {v.q}
                </button>
              ))}
            </div>
          </div>
        )}
        {s.history.map((a, i) => (
          <article className="exchange" key={i}>
            <div className="question">{a.q}</div>
            <details
              className="trace-steps"
              open={i === s.history.length - 1 || undefined}
            >
              <summary>
                How I got this ·{" "}
                {a.tools.length
                  ? a.tools.length +
                    (a.tools.length === 1 ? " tool call" : " tool calls")
                  : "case lookup"}
              </summary>
              <div>
                <p>
                  <Check size={13} />
                  Checked the claim guard
                </p>
                {a.tools.map((t, j) => (
                  <p key={j}>
                    <Check size={13} />
                    <code>
                      {t.name}({t.input})<br />
                      {t.result}
                    </code>
                    <small>{t.ms.toFixed(2)} ms</small>
                  </p>
                ))}
                <p>
                  <Check size={13} />{" "}
                  {a.sources.length
                    ? "Read the cited case records"
                    : "Checked case coverage"}
                </p>
              </div>
            </details>
            <div className="agent-answer">
              {a.text.split("\n").map((line, n) =>
                line.startsWith("- ") ? (
                  <p key={n} className="agent-point">
                    {line.slice(2)}
                  </p>
                ) : (
                  <p key={n}>{line}</p>
                ),
              )}
            </div>
            <div className="between">
              <Chips ids={a.sources} />
              <small className="trust">{a.trust}</small>
            </div>
            {a.notice && <small>{a.notice}</small>}
            <div className="actions answer-tools">
              <button onClick={() => copy(a.text)}>
                <Copy />
                Copy
              </button>
              {isCeoReadout(a) ? (
                <button onClick={() => window.print()}>
                  <Printer />
                  Print current readout
                </button>
              ) : (
                <button onClick={() => add(a)}>
                  <Pin />
                  Pin to readout
                </button>
              )}
              {a.sources.length > 0 && (
                <button onClick={() => show(a)}>
                  <LocateFixed />
                  Show on screen
                </button>
              )}
              {a.draft && (
                <button onClick={() => setDraft(a)}>Review draft</button>
              )}
            </div>
          </article>
        ))}
        {busy && (
          <div className="agent-answer streaming" aria-live="off">
            {stream || "Reading case data"}
            <i />
          </div>
        )}
        <div ref={tail} />
      </div>
      <footer>
        <div className="tools-line">
          <button
            className="quiet tiny"
            onClick={() => send("Explain this screen", "screen")}
          >
            <Sparkles size={13} />
            Explain this screen
          </button>
          <button className="quiet tiny" onClick={() => window.print()}>
            <Printer size={13} />
            Print readout
          </button>
        </div>
        <details className="draft-options">
          <summary>
            <FileText size={13} />
            Draft a note or run a what-if
          </summary>
          <div>
            <select
              aria-label="Draft type"
              value={draftType}
              onChange={(e) => setType(e.target.value)}
            >
              {[
                "CEO readout",
                "Client counter-offer",
                ...d.decisions.map((v) => v.id),
              ].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            <button
              className="secondary tiny"
              onClick={() => send(draftQuestion())}
            >
              Draft
            </button>
          </div>
          <div className="suggestions">
            {[
              "Full scope at day 140?",
              "What if attrition runs at 13%?",
              "What if we realise 50%?",
              "What if we lose another squad?",
            ].map((q) => (
              <button key={q} onClick={() => send(q)}>
                {q}
              </button>
            ))}
          </div>
        </details>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(query);
          }}
        >
          <input
            aria-label="Ask PMO Copilot"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask about the plan, or try a what-if"
          />
          <button aria-label="Send question" disabled={!query.trim()}>
            <Send size={16} />
          </button>
        </form>
      </footer>
      {draft && (
        <div
          className="draft-dialog overlay"
          role="dialog"
          aria-label="AI draft: review before use"
        >
          <div className="between">
            <h3>AI draft: review before use</h3>
            <Close act={() => setDraft(null)} />
          </div>
          <div className="draft-text">{draft.text}</div>
          {draft.sources.includes("K2") && <p>{contractStatus(s)}</p>}
          <Chips ids={draft.sources} />
          <div className="actions">
            <button className="secondary" onClick={() => copy(draft.text)}>
              Copy
            </button>
            <button
              className="primary"
              onClick={() => {
                if (isCeoReadout(draft)) window.print();
                else add(draft);
                setDraft(null);
              }}
            >
              {isCeoReadout(draft) ? "Print current readout" : "Add to readout"}
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
