// Optional serverless route. The static Site and the standalone copy use the offline provider.
import { z } from "zod";
import { data, getEntity } from "../src/data/schema";
import {
  getBenefits,
  getCapacity,
  getDeferredRevenue,
  getTrailingAttrition,
} from "../src/lib/calc";
import { guard } from "../src/ai/demo";
import { systemPrompt } from "../src/ai/prompt";
import type { IncomingMessage, ServerResponse } from "node:http";

const schemas = {
  getCapacity: z.object({
    scenario: z.enum(["as-is", "recommended"]).default("as-is"),
    squadsWithdrawn: z.number().int().min(0).max(2).default(0),
  }),
  getBenefits: z.object({
    scenario: z.enum(["as-is", "recommended"]).default("recommended"),
    realisationLow: z.number().min(0).max(1).default(0.37),
    realisationHigh: z.number().min(0).max(1).default(0.67),
  }),
  getDeferredRevenue: z.object({
    fullScopeDay: z
      .number()
      .int()
      .min(data.contract.simulator.min)
      .max(data.contract.simulator.max),
  }),
  getTrailingAttrition: z.object({
    runRate: z.number().min(0).max(100),
    month: z.number().int().min(0).max(12).default(6),
  }),
  getEntity: z.object({ id: z.string().max(32) }),
};
const properties: Record<keyof typeof schemas, object> = {
  getCapacity: {
    scenario: { type: "string", enum: ["as-is", "recommended"] },
    squadsWithdrawn: { type: "integer" },
  },
  getBenefits: {
    scenario: { type: "string", enum: ["as-is", "recommended"] },
    realisationLow: { type: "number" },
    realisationHigh: { type: "number" },
  },
  getDeferredRevenue: { fullScopeDay: { type: "integer" } },
  getTrailingAttrition: {
    runRate: { type: "number" },
    month: { type: "integer" },
  },
  getEntity: { id: { type: "string" } },
};
function calculate(name: string, input: unknown) {
  switch (name) {
    case "getCapacity":
      return getCapacity(schemas.getCapacity.parse(input));
    case "getBenefits":
      return getBenefits(schemas.getBenefits.parse(input));
    case "getDeferredRevenue":
      return getDeferredRevenue(schemas.getDeferredRevenue.parse(input));
    case "getTrailingAttrition":
      return getTrailingAttrition(schemas.getTrailingAttrition.parse(input));
    case "getEntity":
      return getEntity(schemas.getEntity.parse(input).id) ?? null;
    default:
      throw Error("Unknown tool");
  }
}
const inputSchema = z.object({
  question: z.string().trim().min(1).max(1000),
  day: z.number().int().min(0).max(data.meta.horizonDays),
  screen: z.string().max(40),
  decisions: z.array(z.string().regex(/^D[1-6]$/)).max(6),
  scenario: z.enum(["as-is", "recommended"]),
  inject: z.number().int().min(0).max(5),
  squad: z.boolean(),
  runRate: z.number().min(5).max(25),
  fullScope: z.number().min(60).max(150),
});
export default async function handler(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse,
) {
  const send = (status: number, body: object) => {
    res.statusCode = status;
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "no-store");
    res.end(JSON.stringify(body));
  };
  if (req.method !== "POST") return send(405, { error: "POST required" });
  const key = process.env.COPILOT_API_KEY,
    model = process.env.COPILOT_MODEL;
  if (!key || !model) return send(503, { error: "Offline provider available" });
  const parsed = inputSchema.safeParse(req.body);
  if (!parsed.success) return send(400, { error: "Invalid case request" });
  const { question, ...state } = parsed.data;
  if (guard(question)) return send(422, { error: "Use the local claim guard" });
  const tools = Object.entries(properties).map(([name, fields]) => ({
    type: "function",
    function: {
      name,
      description: "Read the case or calculate " + name,
      parameters: {
        type: "object",
        properties: fields,
        additionalProperties: false,
      },
    },
  }));
  const messages: object[] = [
    { role: "system", content: systemPrompt },
    {
      role: "system",
      content: JSON.stringify({ CASE_DATA: data, STATE: state }),
    },
    { role: "user", content: question },
  ];
  const trace: { name: string; input: string; result: string; ms: number }[] =
    [];
  try {
    for (let i = 0; i < 3; i++) {
      const r = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + key,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          messages,
          tools,
          temperature: 0.2,
          max_tokens: 650,
        }),
        signal: AbortSignal.timeout(8500),
      });
      if (!r.ok) throw Error("Provider unavailable");
      const payload = await r.json(),
        message = payload.choices?.[0]?.message;
      if (!message) throw Error("Missing response");
      if (message.tool_calls?.length) {
        messages.push(message);
        for (const call of message.tool_calls.slice(0, 5)) {
          const start = performance.now(),
            args = JSON.parse(call.function.arguments),
            value = calculate(call.function.name, args),
            result = JSON.stringify(value);
          trace.push({
            name: call.function.name,
            input: JSON.stringify(args),
            result,
            ms: performance.now() - start,
          });
          messages.push({
            role: "tool",
            tool_call_id: call.id,
            content: result,
          });
        }
        continue;
      }
      const text = message.content;
      if (typeof text !== "string" || guard(text)) throw Error("Invalid claim");
      const sources = [
        ...new Set<string>(
          Array.from(
            text.matchAll(/\[([A-Z]+\d+)\]/g),
            (m: RegExpMatchArray) => m[1],
          ),
        ),
      ];
      if (!sources.length || sources.some((id) => !getEntity(id)))
        throw Error("Sources missing");
      const trust =
        text.includes("Calculated") && trace.length
          ? "Calculated"
          : text.includes("Judgement")
            ? "Judgement"
            : "From the recommendation";
      return send(200, { text, sources, trust, tools: trace });
    }
  } catch {
    /* The client deterministically falls back to the case-only provider. */
  }
  return send(503, { error: "Offline provider available" });
}
