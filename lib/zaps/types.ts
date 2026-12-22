/** Plain-English values that flow from one step to the next, e.g. { Name: "Dana Whitlock" }. */
export type Data = Record<string, string>;

export type Field = {
  key: string;
  label: string;
  /** "text"/"textarea" are plain inputs. "tokens"/"tokens-long" accept data from earlier steps. */
  type: "text" | "textarea" | "select" | "tokens" | "tokens-long";
  options?: string[];
  value: string;
  help?: string;
  /** Trigger fields that make up the sample record. Their label is the name later steps use. */
  sample?: boolean;
};

export type StepResult = {
  /** Short line shown on the step card. */
  line: string;
  /** One full sentence shown in Test and in the run history. */
  sentence: string;
  output: Data;
  status: "done" | "skipped";
};

export type EventDef = {
  id: string;
  kind: "trigger" | "action";
  label: string;
  title: string;
  /** Minutes this would take by hand. */
  minutes: number;
  /** Word used in "We found a sample ___!" */
  noun?: string;
  fields: Field[];
  run: (config: Data) => { line: string; sentence: string; output: Data };
};

export type AppDef = {
  id: string;
  name: string;
  category: string;
  description: string;
  color: string;
  events: EventDef[];
};

export type Step = {
  id: string;
  app: string | null;
  event: string | null;
  on: boolean;
  config: Data;
};

export type Zap = {
  id: string;
  name: string;
  on: boolean;
  steps: Step[];
  runs: number;
  /** Minutes since the last run. null when it never ran, 0 when it ran in this visit. */
  lastRun: number | null;
};

export type RunStep = StepResult & { app: string; title: string; input: Data };

export type ZapRun = {
  id: string;
  zapId: string;
  zapName: string;
  /** Sample history is stored as "minutes ago"; runs from this visit carry a real time. */
  minutesAgo?: number;
  startedAt?: number;
  steps: RunStep[];
};
