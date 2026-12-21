export type Json = Record<string, unknown>;

export type StepKind = "trigger" | "ai" | "action" | "logic" | "human";
export type StepStatus = "pending" | "running" | "success" | "skipped" | "waiting" | "failed";
export type Decision = "approve" | "reject";
export type TokenUsage = { prompt: number; completion: number };

/** A human-readable view of what a step produced: the Slack post, the drafted email, etc. */
export type Preview = { channel: string; title?: string; body: string };

export type StepContext = {
  payload: Json;
  /** Outputs of the steps that already ran, keyed by step id. */
  outputs: Record<string, unknown>;
  decision?: Decision;
  now: Date;
};

export type StepResult = {
  status?: "success" | "skipped" | "waiting";
  input: unknown;
  output: unknown;
  /** One line shown on the pipeline node. */
  summary: string;
  log: string[];
  preview?: Preview;
};

export type StepDef = {
  id: string;
  name: string;
  app: string;
  kind: StepKind;
  icon: "webhook" | "search" | "sparkle" | "crm" | "slack" | "email" | "file" | "rules" | "user" | "route" | "card" | "box" | "booking";
  description: string;
  /** Simulated latency in ms: [floor, spread]. AI steps also scale with output size. */
  latency: [number, number];
  /** Tokens in the system prompt and JSON Schema. Present on AI steps only. */
  promptOverhead?: number;
  run: (ctx: StepContext) => StepResult;
};

export type Sample = { id: string; label: string; payload: Json };

export type RoiDefaults = {
  runsPerMonth: number;
  maxRuns: number;
  manualMinutes: number;
  hourlyCost: number;
  /** Assumed share of runs that need rework, before and after, in percent. */
  errorBefore: number;
  errorAfter: number;
  /** Minutes a person still spends per run on exceptions and approvals. */
  residualMinutes: number;
};

export type Workflow = {
  id: string;
  name: string;
  short: string;
  route: string;
  description: string;
  steps: StepDef[];
  samples: Sample[];
  roi: RoiDefaults;
};

export type StepRecord = {
  id: string;
  status: Exclude<StepStatus, "pending" | "running">;
  ms: number;
  tokens?: TokenUsage;
  input: unknown;
  output: unknown;
  summary: string;
  log: string[];
  preview?: Preview;
};
