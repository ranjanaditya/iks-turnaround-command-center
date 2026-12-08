import { z } from "zod";
import raw from "./case-data.json";

const id = z.string().min(1);
const entity = z.object({ id }).passthrough();
const cases = z.object({
  meta: z.object({
    horizonDays: z.number().positive(),
    product: id,
    company: id,
  }),
  screens: z
    .array(z.object({ id, n: z.number(), nav: id, headline: id, subhead: id }))
    .length(8),
  programmes: z
    .array(
      entity.extend({
        spend: z.number(),
        claimed: z.number(),
        decision: id,
        draws: z.record(z.enum(["heavy", "some"])),
      }),
    )
    .length(7),
  functions: z
    .array(
      entity.extend({
        available: z.number().positive(),
        demanded: z.number().positive(),
      }),
    )
    .length(5),
  outcomes: z
    .array(
      entity.extend({
        current: z.number(),
        target: z.number(),
        trajectory: z
          .array(z.object({ day: z.number(), value: z.number() }))
          .min(2),
      }),
    )
    .length(3),
  capacity: z.object({
    totalAvailable: z.number(),
    totalDemanded: z.number(),
    squadSize: z.object({ low: z.number(), high: z.number() }),
  }),
  benefits: z.object({
    steps: z.array(entity.extend({ value: z.number() })).length(6),
    planningRange: z.object({
      realisationLow: z.number(),
      realisationHigh: z.number(),
    }),
  }),
  decisions: z
    .array(entity.extend({ affects: z.array(id), programmes: z.array(id) }))
    .length(6),
  commitments: z.array(entity).length(7),
  assumptions: z.array(entity),
  evidence: z.array(entity),
  claimGuard: z.array(entity).length(9),
  inject: z.object({
    shocks: z.array(entity).length(4),
    script: z.array(z.object({ minute: z.number(), text: id })),
  }),
  tour: z.array(z.object({ screen: id, points: z.array(id) })).length(8),
  answer: z.object({ facts: z.array(entity) }),
  criticalPath: z.object({
    lanes: z.array(entity),
    edges: z.array(z.tuple([id, id])),
  }),
  roadmap: z.object({
    phases: z.array(entity),
    cells: z.record(z.record(z.array(id))),
  }),
  operatingSystem: z.object({
    rapid: z.array(z.object({ type: id })),
    tripwires: z.array(entity),
  }),
  stakeholders: z.array(z.object({ role: id, decides: z.array(id) })),
  contract: z.object({
    annualValue: z.number(),
    options: z.array(entity),
    offer: z.array(z.object({ term: id, proposal: id })),
  }),
  copilot: z.object({
    demoAnswers: z.array(entity),
    whatIfs: z.array(entity),
    suggested: z.array(z.object({ q: id, answer: id })),
  }),
});
export const validation = cases.safeParse(raw);
// Keep the supplied exhibit intact and use the final solution's distinction between the two cuts.
const screenCopy: Record<string, { headline?: string; subhead: string }> = {
  answer: {
    headline: "Protect three outcomes and renegotiate five commitments",
    subhead:
      "Pause the new service launch and stop the operating model redesign. Technology squads and Operations senior managers set the pace.",
  },
  "stress-test": {
    subhead:
      "Four shocks put the launch pause, the redesign stop and the client counter-offer to the steering committee.",
  },
};
export const data = {
  ...raw,
  screens: raw.screens.map((s) => ({ ...s, ...screenCopy[s.id] })),
};
export type Programme = (typeof raw.programmes)[number];
export type Scenario = "recommended" | "as-is";
export type Entity = Record<string, unknown>;
const index = new Map<string, Entity>();
function collect(value: unknown) {
  if (!value || typeof value !== "object") return;
  const obj = value as Entity;
  if (typeof obj.id === "string") index.set(obj.id, obj);
  Object.values(obj).forEach(collect);
}
collect(raw);
raw.stakeholders.forEach((s) => index.set(s.role, s));
export function getEntity(id: string) {
  return index.get(id);
}
export const labelFor = (id: string) => {
  const e = getEntity(id);
  return String(
    e?.short ??
      e?.name ??
      e?.label ??
      e?.dimension ??
      e?.role ??
      e?.text ??
      e?.claim ??
      id,
  );
};
