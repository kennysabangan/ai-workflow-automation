import Anthropic from "@anthropic-ai/sdk";
import { qualifyDeterministic, tierFor, type Lead, type Qualification } from "@/lib/workflow";

// Optional live AI scoring. With no ANTHROPIC_API_KEY set (the default on Vercel),
// this returns the deterministic rules-engine result so the demo always works.
const MODEL = process.env.ANTHROPIC_MODEL || "claude-opus-5-5";

const schema = {
  type: "object",
  additionalProperties: false,
  required: ["score", "summary", "reasoning"],
  properties: {
    score: { type: "integer", description: "Lead quality score from 1 to 99" },
    summary: { type: "string", description: "One-sentence recommendation for the sales team" },
    reasoning: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["signal", "points", "note"],
        properties: {
          signal: { type: "string" },
          points: { type: "integer" },
          note: { type: "string" },
        },
      },
    },
  },
} as const;

export async function POST(req: Request) {
  let lead: Lead;
  try {
    lead = (await req.json()) as Lead;
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const fallback = qualifyDeterministic(lead);

  if (!process.env.ANTHROPIC_API_KEY) return Response.json(fallback);

  try {
    const client = new Anthropic({ timeout: 15_000, maxRetries: 1 });
    const res = await client.messages.create({
      model: MODEL,
      max_tokens: 2000,
      output_config: { effort: "low", format: { type: "json_schema", schema } },
      system:
        "You qualify inbound leads for Larkspur Home Services, an electrical and remodeling contractor in Austin, TX (service area ZIPs 786xx-787xx). Score 1-99. 75+ means hot, 50-74 warm, below 50 nurture. Give 4-6 short reasoning signals with point contributions.",
      messages: [{ role: "user", content: `Lead form submission:\n${JSON.stringify(lead, null, 2)}` }],
    });
    if (res.stop_reason === "refusal") return Response.json(fallback);
    const text = res.content.find((b) => b.type === "text");
    if (!text || text.type !== "text") return Response.json(fallback);
    const parsed = JSON.parse(text.text) as Omit<Qualification, "tier" | "model" | "mode">;
    const score = Math.max(1, Math.min(99, Math.round(parsed.score)));
    const result: Qualification = {
      score,
      tier: tierFor(score),
      summary: parsed.summary,
      reasoning: parsed.reasoning.slice(0, 7),
      model: res.model,
      mode: "live",
    };
    return Response.json(result);
  } catch {
    return Response.json(fallback);
  }
}
