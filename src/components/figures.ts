import { data as d } from "../data/schema";
import { explain, type Explained } from "../lib/calc";
// Index verbatim case prose once. An embedded number retains the record it came from.
const catalogue = new Map<string, string[]>();
function index(value: unknown, sources: string[]) {
  if (typeof value === "string") {
    if (/\d/.test(value) && value.length > 4 && !catalogue.has(value))
      catalogue.set(value, sources);
    return;
  }
  if (!value || typeof value !== "object") return;
  const item = value as Record<string, unknown>;
  const own = typeof item.id === "string" ? [item.id] : sources;
  for (const v of Object.values(item)) index(v, own);
}
const sections = {
  commitments: ["X1"],
  programmes: ["X2"],
  capacity: ["X3", "A6"],
  functions: ["X3"],
  benefits: ["B5", "E2"],
  roadmap: ["R1", "R2"],
  criticalPath: ["R1", "R2"],
  contract: ["X4"],
  operatingSystem: ["X3", "E18"],
  stakeholders: ["X5"],
  inject: ["X5"],
  ceoReframe: ["X5", "E11"],
} as const;
for (const [key, ids] of Object.entries(sections))
  index(d[key as keyof typeof sections], [...ids]);
const fallback: Record<string, string[]> = {
  answer: ["X2", "X3"],
  commitments: ["X1"],
  portfolio: ["X3", "X2"],
  roadmap: ["R1", "R2"],
  "operating-system": ["X3"],
  deal: ["X4"],
  stakeholders: ["X5"],
  "stress-test": ["X5", "B5"],
};
export function provenance(text: string, screen: string) {
  return catalogue.get(text) ?? fallback[screen] ?? ["X1"];
}
export function quoted(
  value: string,
  text: string,
  sources: string[],
  title?: string,
  illustrative = false,
): Explained {
  return explain(
    value,
    value,
    title ? title + " · " + text : text,
    "Case input from " + sources.join(" / ") + " · " + value,
    sources,
    illustrative,
  );
}
