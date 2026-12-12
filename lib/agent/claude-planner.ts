// Live planner: Claude decides which tools to call (server-side only; needs ANTHROPIC_API_KEY).
import Anthropic from "@anthropic-ai/sdk";
import { BUSINESS, CONFIDENCE_THRESHOLD, type Lead } from "../leads";
import type { Planner, PlannerTurn, ToolResult } from "./runtime";
import { toolSchemas } from "./tools";

const MODEL = process.env.ANTHROPIC_MODEL || "claude-opus-5-5";

const SYSTEM = `You are the lead-qualification agent for ${BUSINESS.name}, an electrical and remodeling contractor in ${BUSINESS.city}. The service area is ZIP codes 786xx-787xx.

For each new lead:
1. Call record_qualification first: score 1-99 (75+ Hot, 50-74 Warm, under 50 Nurture), a confidence from 0 to 1, a one-sentence summary and 4-7 reasoning signals.
2. Call update_crm_record. Hot leads go to Marcus Lee (stage "Estimate requested"), Warm to Priya Shah ("Qualified"), Nurture to "Automated" ("Nurture").
3. If confidence is below ${CONFIDENCE_THRESHOLD}, set the CRM stage to "Needs review" and call request_human_review. Do not email or book until the decision comes back. If it is rejected, move the lead to Nurture and send only a short, friendly reply.
4. Otherwise, for Hot and Warm leads call book_calendar_slot (Hot: onsite-walkthrough-60, today; Warm: design-consult-30, this_week), then send_followup_email with the confirm_url and slot time, then post_slack_alert mentioning the owner (@marcus or @priya). For Nurture leads, send a short helpful email and post to #nurture-feed with no mention.
Keep emails under 120 words, warm and specific to what the lead wrote. When everything is done, reply with one sentence summarizing what you did.`;

type State = { messages: Anthropic.Beta.BetaMessageParam[] };

export class ClaudePlanner implements Planner {
  readonly mode = "live" as const;
  private client = new Anthropic({ timeout: 60_000, maxRetries: 1 });
  private s: State;

  constructor(private lead: Lead, snapshot?: unknown) {
    this.s = (snapshot as State) ?? { messages: [] };
  }

  snapshot() {
    return this.s;
  }

  async next(results: ToolResult[]): Promise<PlannerTurn> {
    if (this.s.messages.length === 0) {
      this.s.messages.push({ role: "user", content: `New lead from the website form:\n${JSON.stringify(this.lead, null, 2)}` });
    } else if (results.length) {
      this.s.messages.push({
        role: "user",
        content: results.map((r) => ({
          type: "tool_result" as const,
          tool_use_id: r.id,
          content: JSON.stringify(r.output),
          is_error: r.isError || undefined,
        })),
      });
    }

    const started = Date.now();
    const res = await this.client.beta.messages.create({
      model: MODEL,
      max_tokens: 8000,
      system: SYSTEM,
      tools: toolSchemas() as Anthropic.Beta.BetaTool[],
      messages: this.s.messages,
      output_config: { effort: "low" },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    });
    if (res.stop_reason === "refusal") throw new Error("Model declined the request");

    // Keep the full content (including thinking blocks) so the conversation can continue.
    this.s.messages.push({ role: "assistant", content: res.content });

    const text = res.content
      .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
      .map((b) => b.text)
      .join(" ")
      .trim();
    const calls = res.content
      .filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use")
      .map((b) => ({ id: b.id, name: b.name, input: b.input as Record<string, unknown> }));

    return { model: res.model, text: text || (calls.length ? `Calling ${calls.map((c) => c.name).join(", ")}` : "Done."), calls, ms: Date.now() - started };
  }
}
