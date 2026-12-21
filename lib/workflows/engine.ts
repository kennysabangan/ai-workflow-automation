import type { Decision, Json, StepContext, StepRecord, TokenUsage, Workflow } from "./types";

/** Thrown by a step to stop the run: bad input, unpaid invoice, failed guardrail. */
export class StepError extends Error {
  constructor(message: string, readonly details: Json = {}) {
    super(message);
  }
}

/** Token prices used for the cost estimate, in USD per million tokens. */
export const TOKEN_PRICE = { prompt: 3, completion: 15 };
export const tokenCost = (t: TokenUsage) => (t.prompt * TOKEN_PRICE.prompt + t.completion * TOKEN_PRICE.completion) / 1e6;

// Payloads are user-edited JSON, so every read is defensive.
export const str = (v: unknown, fallback = "") => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : fallback);
export const num = (v: unknown, fallback = 0) => {
  const n = typeof v === "string" ? parseFloat(v.replace(/[^0-9.-]/g, "")) : v;
  return typeof n === "number" && Number.isFinite(n) ? n : fallback;
};
export const obj = (v: unknown): Json => (v && typeof v === "object" && !Array.isArray(v) ? (v as Json) : {});
export const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
export const round2 = (n: number) => Math.round(n * 100) / 100;
export const usd = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });
export const firstName = (name: string) => name.split(/\s+/)[0] || "there";
export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

/** Fails the trigger when a required field is missing, before anything downstream runs. */
export function requireFields(payload: Json, fields: string[]) {
  const missing = fields.filter((f) => !str(payload[f]));
  if (missing.length) throw new StepError(`Missing required field: ${missing.join(", ")}`, { missing });
}

/** Stable short id, so the same payload always produces the same record ids. */
export function shortId(seed: string, length = 8) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  let out = "";
  while (out.length < length) {
    h = Math.imul(h ^ (h >>> 13), 1540483477) >>> 0;
    out += h.toString(36);
  }
  return out.slice(0, length);
}

const estimateTokens = (v: unknown) => Math.ceil((JSON.stringify(v) ?? "").length / 4);

/** Runs one step. The browser studio and the API route both go through here. */
export function executeStep(workflow: Workflow, index: number, ctx: StepContext, seed = 0): StepRecord {
  const step = workflow.steps[index];
  const jitter = (parseInt(shortId(`${step.id}:${seed}`, 4), 36) % 1000) / 1000;
  let ms = Math.round(step.latency[0] + step.latency[1] * jitter);

  try {
    const { status = "success", ...result } = step.run(ctx);
    if (status === "skipped") return { id: step.id, status, ms: 4, ...result };
    let tokens: TokenUsage | undefined;
    if (step.promptOverhead) {
      tokens = { prompt: step.promptOverhead + estimateTokens(result.input), completion: estimateTokens(result.output) };
      ms += tokens.completion * 3;
    }
    return { id: step.id, status, ms, tokens, ...result };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Step failed";
    return {
      id: step.id,
      status: "failed",
      ms,
      input: index === 0 ? ctx.payload : { previous_step: workflow.steps[index - 1].id },
      output: { error: message, ...(e instanceof StepError ? e.details : {}) },
      summary: message,
      log: [message, "Run stopped. No later step was executed."],
    };
  }
}

export type RunResult = {
  workflow: string;
  status: "success" | "waiting_approval" | "failed";
  duration_ms: number;
  tokens: TokenUsage;
  steps: StepRecord[];
};

/** Runs a whole workflow without waiting for the simulated latency. Used by the API route. */
export function runWorkflow(workflow: Workflow, payload: Json, decision?: Decision): RunResult {
  const ctx: StepContext = { payload, outputs: {}, decision, now: new Date() };
  const steps: StepRecord[] = [];
  let status: RunResult["status"] = "success";
  for (let i = 0; i < workflow.steps.length; i++) {
    const record = executeStep(workflow, i, ctx);
    steps.push(record);
    ctx.outputs[record.id] = record.output;
    if (record.status === "failed" || record.status === "waiting") {
      status = record.status === "failed" ? "failed" : "waiting_approval";
      break;
    }
  }
  return {
    workflow: workflow.id,
    status,
    duration_ms: steps.reduce((s, r) => s + r.ms, 0),
    tokens: sumTokens(steps),
    steps,
  };
}

export const sumTokens = (steps: StepRecord[]): TokenUsage =>
  steps.reduce((s, r) => ({ prompt: s.prompt + (r.tokens?.prompt ?? 0), completion: s.completion + (r.tokens?.completion ?? 0) }), {
    prompt: 0,
    completion: 0,
  });
