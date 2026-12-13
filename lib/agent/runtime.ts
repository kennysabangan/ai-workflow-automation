// The agent loop: ask the planner (LLM or mock) what to do, run the tools it picks,
// feed results back, and pause for a human when a low-confidence lead needs approval.
import { CONFIDENCE_THRESHOLD, type Lead } from "../leads";
import { TOOL_MAP, type QualificationInput, type ReviewOutput } from "./tools";

export type ToolCall = { id: string; name: string; input: Record<string, unknown> };
export type ToolResult = { id: string; name: string; output: unknown; isError?: boolean };
export type PlannerTurn = { model: string; text: string; calls: ToolCall[]; ms: number };

/** Anything that can decide the next tool calls: Claude, OpenAI, or the deterministic mock. */
export interface Planner {
  readonly mode: "mock" | "live";
  /** `results` are the outputs of the previous turn's tool calls (empty on the first turn). */
  next(results: ToolResult[]): Promise<PlannerTurn>;
  snapshot(): unknown;
}

export type AgentEvent =
  | { type: "trigger"; ms: number; source: string; payload: Lead }
  | { type: "llm"; ms: number; model: string; text: string; calls: string[] }
  | {
      type: "tool";
      ms: number;
      id: string;
      name: string;
      input: unknown;
      output: unknown;
      status: "ok" | "error" | "blocked";
    }
  | { type: "approval_required"; ms: number; reason: string; suggested: string; confidence: number }
  | { type: "human_decision"; ms: number; decision: "approve" | "reject"; reviewer: string; note: string }
  | { type: "notice"; ms: number; text: string }
  | { type: "done"; ms: number; text: string };

export type PausedState = {
  planner: unknown;
  pending: ToolResult[];
  reviewCallId: string;
  qualification: QualificationInput | null;
};

export type AgentRun = {
  mode: "mock" | "live";
  status: "completed" | "awaiting_approval";
  events: AgentEvent[];
  state?: PausedState;
};

export type Resume = { state: PausedState; decision: "approve" | "reject"; reviewer?: string };

// Integrations are mocked, so their latency is simulated to mirror typical API timings.
const TOOL_LATENCY: Record<string, number> = {
  record_qualification: 40,
  update_crm_record: 420,
  book_calendar_slot: 380,
  send_followup_email: 520,
  post_slack_alert: 260,
  request_human_review: 120,
};

const MAX_TURNS = 8;

export async function runAgent(lead: Lead, planner: Planner, resume?: Resume): Promise<AgentRun> {
  const events: AgentEvent[] = [];
  const ctx = { lead, now: new Date() };
  let qualification = resume?.state.qualification ?? null;
  // Once a person has decided, the agent may act on that decision (approve or reject).
  const reviewed = !!resume;
  let results: ToolResult[] = [];

  if (resume) {
    const decision: ReviewOutput = {
      decision: resume.decision,
      reviewer: resume.reviewer ?? "Priya Shah",
      note: resume.decision === "approve" ? "Looks worth a consult. Go ahead." : "Not a fit right now. Nurture only.",
    };
    events.push({ type: "human_decision", ms: 0, ...decision });
    results = [...resume.state.pending, { id: resume.state.reviewCallId, name: "request_human_review", output: decision }];
  } else {
    events.push({ type: "trigger", ms: 90, source: "POST /api/agent (website form webhook)", payload: lead });
  }

  for (let turn = 0; turn < MAX_TURNS; turn++) {
    const step = await planner.next(results);
    events.push({ type: "llm", ms: step.ms, model: step.model, text: step.text, calls: step.calls.map((c) => c.name) });
    if (step.calls.length === 0) {
      events.push({ type: "done", ms: 0, text: step.text || "Run complete." });
      return { mode: planner.mode, status: "completed", events };
    }

    results = [];
    let reviewCall: ToolCall | null = null;
    for (const call of step.calls) {
      const tool = TOOL_MAP.get(call.name);
      const lowConfidence = qualification !== null && qualification.confidence < CONFIDENCE_THRESHOLD;
      let output: unknown;
      let status: "ok" | "error" | "blocked" = "ok";

      if (!tool) {
        status = "error";
        output = { error: `Unknown tool ${call.name}` };
      } else if (tool.requiresApproval && lowConfidence && !reviewed) {
        // Guardrail enforced in code, not just in the prompt.
        status = "blocked";
        output = { error: "Blocked: low-confidence lead needs human approval first. Call request_human_review." };
      } else {
        try {
          output = await tool.run(call.input as never, ctx);
        } catch (e) {
          status = "error";
          output = { error: e instanceof Error ? e.message : "Tool failed" };
        }
      }

      if (call.name === "record_qualification" && status === "ok") qualification = call.input as QualificationInput;
      if (call.name === "request_human_review" && status === "ok") reviewCall = call;
      events.push({ type: "tool", ms: TOOL_LATENCY[call.name] ?? 200, id: call.id, name: call.name, input: call.input, output, status });
      if (call !== reviewCall) results.push({ id: call.id, name: call.name, output, isError: status !== "ok" });
    }

    if (reviewCall) {
      events.push({
        type: "approval_required",
        ms: 0,
        reason: String(reviewCall.input.reason ?? ""),
        suggested: String(reviewCall.input.suggested_action ?? ""),
        confidence: qualification?.confidence ?? 0,
      });
      return {
        mode: planner.mode,
        status: "awaiting_approval",
        events,
        state: { planner: planner.snapshot(), pending: results, reviewCallId: reviewCall.id, qualification },
      };
    }
  }

  events.push({ type: "done", ms: 0, text: `Stopped after ${MAX_TURNS} turns.` });
  return { mode: planner.mode, status: "completed", events };
}
