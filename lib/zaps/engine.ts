import { getApp, getEvent } from "./apps";
import type { Data, EventDef, Field, RunStep, Step, Zap } from "./types";

const TOKEN = /\{\{([^{}]+)\}\}/g;

/** Swap {{Name}} style placeholders for real values. */
export const fill = (text: string, data: Data) => text.replace(TOKEN, (_, key: string) => data[key] ?? "not available");

export const isReady = (step: Step) => Boolean(getEvent(step.app, step.event));

/** The step's settings with every inserted value filled in. */
export function resolveConfig(step: Step, event: EventDef, data: Data): Data {
  return Object.fromEntries(event.fields.map((f) => [f.key, f.type.startsWith("tokens") ? fill(step.config[f.key] ?? "", data) : (step.config[f.key] ?? "")]));
}

/** Run every configured step in order. Steps that are turned off are skipped. */
export function runSteps(steps: Step[]): { results: RunStep[]; data: Data } {
  const data: Data = {};
  const results: RunStep[] = [];
  for (const step of steps) {
    const app = getApp(step.app);
    const event = getEvent(step.app, step.event);
    if (!app || !event) continue;
    const base = { app: app.id, title: event.title };
    if (!step.on) {
      results.push({ ...base, status: "skipped", input: {}, output: {}, line: "Skipped", sentence: "Skipped because this step is turned off." });
      continue;
    }
    const input = resolveConfig(step, event, data);
    const out = event.run(input);
    Object.assign(data, out.output);
    results.push({ ...base, status: "done", input, ...out });
  }
  return { results, data };
}

/** Everything the steps before `index` make available. */
export const dataBefore = (steps: Step[], index: number) => runSteps(steps.slice(0, index)).data;

export const minutesSaved = (steps: Step[]) => steps.reduce((sum, s) => sum + (s.on ? (getEvent(s.app, s.event)?.minutes ?? 0) : 0), 0);

function defaultValue(field: Field, available: string[]): string {
  if (!field.type.startsWith("tokens")) return field.value;
  const needed = [...field.value.matchAll(TOKEN)].map((m) => m[1]);
  if (needed.every((t) => available.includes(t))) return field.value;
  // This Zap has different data, so start with the closest thing it does have.
  if (field.type === "tokens-long") return available.slice(0, 4).map((t) => `${t}: {{${t}}}`).join("\n");
  return needed.filter((t) => available.includes(t)).map((t) => `{{${t}}}`).join(" ");
}

export function defaultConfig(event: EventDef, available: string[] = []): Data {
  return Object.fromEntries(event.fields.map((f) => [f.key, defaultValue(f, available)]));
}

let counter = 0;
export const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}${(counter++).toString(36)}`;

export const blankStep = (): Step => ({ id: newId("step"), app: null, event: null, on: true, config: {} });

/* ---------- Share links carry the whole Zap, so they open for anyone ---------- */

export function encodeZap(zap: Zap): string {
  const json = JSON.stringify([zap.name, zap.steps.map((s) => [s.app, s.event, s.on ? 1 : 0, s.config])]);
  const bytes = new TextEncoder().encode(json);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Returns null for anything that is not a Zap made by encodeZap. */
export function decodeZap(code: string): { name: string; steps: Step[] } | null {
  try {
    const bin = atob(code.replace(/-/g, "+").replace(/_/g, "/"));
    const [name, rawSteps] = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
    if (typeof name !== "string" || !Array.isArray(rawSteps) || !rawSteps.length || rawSteps.length > 30) return null;
    const steps = rawSteps.map(([app, eventId, on, config], i): Step => {
      const event = getEvent(app, eventId);
      if (!event || (event.kind === "trigger") !== (i === 0)) return blankStep();
      const base = defaultConfig(event);
      for (const f of event.fields) {
        const v = config?.[f.key];
        if (typeof v === "string" && (f.type !== "select" || f.options?.includes(v))) base[f.key] = v;
      }
      return { id: newId("step"), app, event: eventId, on: i === 0 || on === 1, config: base };
    });
    return { name: name.trim().slice(0, 120) || "Shared Zap", steps };
  } catch {
    return null;
  }
}
