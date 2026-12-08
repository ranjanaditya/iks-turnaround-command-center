import { create } from "zustand";
import { z } from "zod";
import { data as d, type Scenario } from "../data/schema";
import type { Answer } from "../ai/demo";
import { isSignedOff } from "./brief";
export type Stored = {
  scenario: Scenario;
  day: number;
  decided: Record<string, number>;
  squad: boolean;
  inject: number;
  runRate: number;
  fullScope: number;
  theme: "Command" | "Board";
  effects: "Full" | "Lite" | "Off";
  pins: string[];
  history: Answer[];
  readiness: string[];
};
const reduced = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const defaults: Stored = {
  scenario: "recommended",
  day: 0,
  decided: {},
  squad: false,
  inject: 0,
  runRate: 13,
  fullScope: d.contract.simulator.default,
  theme: "Command",
  effects: reduced()
    ? "Off"
    : typeof navigator !== "undefined" &&
        Math.min(
          navigator.hardwareConcurrency || 8,
          (navigator as Navigator & { deviceMemory?: number }).deviceMemory ||
            8,
        ) <= 4
      ? "Lite"
      : "Full",
  pins: [],
  history: [],
  readiness: [],
};
const key = "iks-command-center-v1";
const savedState = z.object({
  scenario: z.enum(["recommended", "as-is"]).catch(defaults.scenario),
  day: z.number().int().min(0).max(d.meta.horizonDays).catch(0),
  decided: z
    .record(
      z.enum(d.decisions.map((v) => v.id) as [string, ...string[]]),
      z.number().int().min(0).max(d.meta.horizonDays),
    )
    .catch({}),
  squad: z.boolean().catch(false),
  inject: z
    .number()
    .int()
    .min(0)
    .max(d.inject.shocks.length + 1)
    .catch(0),
  runRate: z.number().min(5).max(25).catch(defaults.runRate),
  fullScope: z
    .number()
    .int()
    .min(d.contract.simulator.min)
    .max(d.contract.simulator.max)
    .catch(defaults.fullScope),
  theme: z.enum(["Command", "Board"]).catch(defaults.theme),
  effects: z.enum(["Full", "Lite", "Off"]).catch(defaults.effects),
  pins: z.array(z.string()).catch([]),
  history: z
    .array(
      z.object({
        q: z.string(),
        text: z.string(),
        sources: z.array(z.string()),
        trust: z.string(),
        tools: z.array(
          z.object({
            name: z.string(),
            input: z.string(),
            result: z.string(),
            ms: z.number(),
          }),
        ),
        draft: z.boolean().optional(),
        notice: z.string().optional(),
      }),
    )
    .catch([]),
  readiness: z.array(z.string()).catch([]),
});
function restore(): Stored {
  try {
    return savedState.parse(JSON.parse(localStorage.getItem(key) || "{}"));
  } catch {
    return defaults;
  }
}
export const useCase = create<Stored>(() => restore());
export const setCase = (value: Partial<Stored>) => useCase.setState(value);
useCase.subscribe((state) => {
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    /* Session works when storage is unavailable. */
  }
});
export function markDecision(id: string) {
  const s = useCase.getState(),
    decided = { ...s.decided };
  if (id in decided) delete decided[id];
  else {
    if (id === "D6" && !isSignedOff(s.readiness)) return;
    decided[id] = s.day;
  }
  setCase({ decided });
}
export function pin(text: string) {
  setCase({ pins: [...new Set([...useCase.getState().pins, text])] });
}
export function stepInject() {
  setCase({
    inject: Math.min(d.inject.shocks.length + 1, useCase.getState().inject + 1),
  });
}
export function timerText(seconds: number) {
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

// The five-minute clock keeps running while the presenter visits another screen.
export const useRehearsalClock = create<{
  started: number | null;
  elapsed: number;
  toggle: () => void;
  reset: () => void;
}>((set) => ({
  started: null,
  elapsed: 0,
  toggle: () =>
    set(({ started, elapsed }) => {
      const now = Date.now();
      const spent = elapsed + (started === null ? 0 : now - started);
      if (spent >= d.inject.script.length * 60000)
        return { started: now, elapsed: 0 };
      return started === null
        ? { started: now }
        : { started: null, elapsed: spent };
    }),
  reset: () => set({ started: null, elapsed: 0 }),
}));
