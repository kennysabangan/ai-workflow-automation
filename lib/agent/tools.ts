// Tool definitions the agent can call. Each tool pairs a JSON Schema (what the LLM sees)
// with a typed TypeScript handler (what actually runs). Integrations are mocked here;
// in a client build each `run` calls the real API (HubSpot, Gmail, Google Calendar, Slack...).
import { BUSINESS, CONFIDENCE_THRESHOLD, shortId, type Lead, type Tier } from "../leads";

export type ToolContext = { lead: Lead; now: Date };

// #region tool-definition
export interface ToolDefinition<Input, Output> {
  name: string;
  description: string;
  input_schema: {
    type: "object";
    properties: Record<string, unknown>;
    required: (keyof Input & string)[];
    additionalProperties: false;
  };
  /** Customer-facing tools are blocked for low-confidence leads until a human has reviewed them. */
  requiresApproval?: boolean;
  run: (input: Input, ctx: ToolContext) => Promise<Output> | Output;
}

export const defineTool = <I, O>(tool: ToolDefinition<I, O>) => tool;

export type BookSlotInput = {
  email: string;
  event_type: "onsite-walkthrough-60" | "design-consult-30" | "quick-call-15";
  earliest: "today" | "this_week" | "next_week";
};

export const bookCalendarSlot = defineTool<BookSlotInput, BookingResult>({
  name: "book_calendar_slot",
  description:
    "Hold the first open slot on the team calendar for this lead and return a one-click confirmation link to include in the follow-up email.",
  input_schema: {
    type: "object",
    properties: {
      email: { type: "string", description: "Lead's email address" },
      event_type: { type: "string", enum: ["onsite-walkthrough-60", "design-consult-30", "quick-call-15"] },
      earliest: { type: "string", enum: ["today", "this_week", "next_week"] },
    },
    required: ["email", "event_type", "earliest"],
    additionalProperties: false,
  },
  requiresApproval: true,
  run: (input, ctx) => calendar.holdSlot(input, ctx.now),
});
// #endregion tool-definition

/* ------------------------------------------------------------------ */

export type QualificationInput = {
  score: number;
  tier: Tier;
  confidence: number;
  summary: string;
  reasoning: { signal: string; points: number; note: string }[];
};

export const recordQualification = defineTool<QualificationInput, { recorded: true; route: "auto" | "human_review" }>({
  name: "record_qualification",
  description:
    "Record your qualification of the lead. Call this first, before any other tool. score is 1-99 (75+ Hot, 50-74 Warm, under 50 Nurture). confidence is 0-1: how sure you are of the score.",
  input_schema: {
    type: "object",
    properties: {
      score: { type: "integer", minimum: 1, maximum: 99 },
      tier: { type: "string", enum: ["Hot", "Warm", "Nurture"] },
      confidence: { type: "number", minimum: 0, maximum: 1 },
      summary: { type: "string", description: "One sentence for the sales team" },
      reasoning: {
        type: "array",
        description: "4-7 signals with their point contribution",
        items: {
          type: "object",
          properties: { signal: { type: "string" }, points: { type: "integer" }, note: { type: "string" } },
          required: ["signal", "points", "note"],
          additionalProperties: false,
        },
      },
    },
    required: ["score", "tier", "confidence", "summary", "reasoning"],
    additionalProperties: false,
  },
  run: (input) => ({ recorded: true, route: input.confidence < CONFIDENCE_THRESHOLD ? "human_review" : "auto" }),
});

export type CrmInput = {
  email: string;
  name: string;
  company: string | null;
  stage: "Estimate requested" | "Qualified" | "Needs review" | "Nurture";
  owner: "Marcus Lee" | "Priya Shah" | "Automated";
  score: number;
  deal_value: number;
  note: string;
};

export const updateCrmRecord = defineTool<CrmInput, CrmInput & { record_id: string; action: "upserted"; url: string }>({
  name: "update_crm_record",
  description: "Create or update the contact and deal in the CRM, set pipeline stage, owner and lead score.",
  input_schema: {
    type: "object",
    properties: {
      email: { type: "string" },
      name: { type: "string" },
      company: { type: ["string", "null"] },
      stage: { type: "string", enum: ["Estimate requested", "Qualified", "Needs review", "Nurture"] },
      owner: { type: "string", enum: ["Marcus Lee", "Priya Shah", "Automated"] },
      score: { type: "integer" },
      deal_value: { type: "integer", description: "Estimated deal value in USD" },
      note: { type: "string", description: "Short note for the deal timeline" },
    },
    required: ["email", "name", "company", "stage", "owner", "score", "deal_value", "note"],
    additionalProperties: false,
  },
  run: (input) => {
    const record_id = `LRK-${shortId(input.email)}`;
    return { record_id, action: "upserted", url: `https://crm.larkspur-demo.example/deals/${record_id}`, ...input };
  },
});

export type EmailInput = { to: string; subject: string; body: string; send_mode: "send_now" | "save_draft" };

export const sendFollowupEmail = defineTool<EmailInput, { message_id: string; status: "sent" | "draft_saved"; from: string }>({
  name: "send_followup_email",
  description:
    "Send (or save as draft) a personalized follow-up email to the lead. Write in a warm, concise, professional tone. Include the booking link when one was created.",
  input_schema: {
    type: "object",
    properties: {
      to: { type: "string" },
      subject: { type: "string" },
      body: { type: "string", description: "Plain-text email body" },
      send_mode: { type: "string", enum: ["send_now", "save_draft"] },
    },
    required: ["to", "subject", "body", "send_mode"],
    additionalProperties: false,
  },
  requiresApproval: true,
  run: (input) => ({
    message_id: `msg_${shortId(input.to + input.subject).toLowerCase()}`,
    status: input.send_mode === "send_now" ? "sent" : "draft_saved",
    from: BUSINESS.emailFrom,
  }),
});

export type SlackInput = {
  channel: "#hot-leads" | "#new-leads" | "#lead-review" | "#nurture-feed";
  text: string;
  mention: string | null;
};

export const postSlackAlert = defineTool<SlackInput, { ok: true; channel: string; ts: string }>({
  name: "post_slack_alert",
  description: "Post a short alert about this lead to the right Slack channel, mentioning the owner when action is needed.",
  input_schema: {
    type: "object",
    properties: {
      channel: { type: "string", enum: ["#hot-leads", "#new-leads", "#lead-review", "#nurture-feed"] },
      text: { type: "string" },
      mention: { type: ["string", "null"], description: "e.g. @marcus" },
    },
    required: ["channel", "text", "mention"],
    additionalProperties: false,
  },
  run: (input, ctx) => ({ ok: true, channel: input.channel, ts: (ctx.now.getTime() / 1000).toFixed(6) }),
});

export type ReviewInput = { reason: string; suggested_action: string };
export type ReviewOutput = { decision: "approve" | "reject"; reviewer: string; note: string };

export const requestHumanReview = defineTool<ReviewInput, ReviewOutput | { status: "pending" }>({
  name: "request_human_review",
  description: `Pause and ask a person to approve the next steps. Required when your confidence is below ${CONFIDENCE_THRESHOLD}. Do not email or book before the decision comes back.`,
  input_schema: {
    type: "object",
    properties: {
      reason: { type: "string" },
      suggested_action: { type: "string", description: "What you will do if approved" },
    },
    required: ["reason", "suggested_action"],
    additionalProperties: false,
  },
  // The runtime intercepts this tool and pauses the run; a human decision becomes its result.
  run: () => ({ status: "pending" }),
});

/* ------------------------------------------------------------------ */

export type BookingResult = {
  status: "held";
  event_type: BookSlotInput["event_type"];
  slot_start: string;
  slot_label: string;
  confirm_url: string;
};

/** Mock calendar: finds the next weekday slot that fits the event type. */
const calendar = {
  holdSlot(input: BookSlotInput, now: Date): BookingResult {
    const d = new Date(now);
    const offset = { today: 1, this_week: 2, next_week: 7 }[input.earliest];
    d.setDate(d.getDate() + offset);
    while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
    const hour = { "onsite-walkthrough-60": 9, "design-consult-30": 16, "quick-call-15": 11 }[input.event_type];
    d.setHours(hour, 0, 0, 0);
    const slot_label = `${d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })} · ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
    const token = shortId(input.email + input.event_type).toLowerCase();
    return {
      status: "held",
      event_type: input.event_type,
      slot_start: d.toISOString(),
      slot_label,
      confirm_url: `${BUSINESS.bookingBase}/c/${token}`,
    };
  },
};

export const TOOLS = [
  recordQualification,
  updateCrmRecord,
  bookCalendarSlot,
  sendFollowupEmail,
  postSlackAlert,
  requestHumanReview,
] as const;

// Handlers are stored with their input/output types erased so the runtime can dispatch by name.
export const TOOL_MAP = new Map<string, ToolDefinition<never, unknown>>(
  TOOLS.map((t) => [t.name, t as unknown as ToolDefinition<never, unknown>]),
);

/** The tool list in the shape the Anthropic Messages API expects. */
export const toolSchemas = () =>
  TOOLS.map(({ name, description, input_schema }) => ({ name, description, input_schema }));
