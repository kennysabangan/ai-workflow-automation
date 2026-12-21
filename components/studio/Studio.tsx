"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Icons } from "@/components/icons";
import { JsonView } from "@/components/JsonView";
import { WORKFLOWS } from "@/lib/workflows";
import { executeStep, sumTokens, tokenCost } from "@/lib/workflows/engine";
import type { Decision, Json, StepContext, StepRecord } from "@/lib/workflows/types";
import { Pipeline, StatusLabel } from "./Pipeline";
import { RoiSummary, type LastRun } from "./RoiSummary";

type Phase = "idle" | "running" | "waiting" | "success" | "failed";
type LogLine = { at: number; level: "info" | "ok" | "warn" | "error"; step: string; text: string };
type Panel = "payload" | "step" | "log";

const pretty = (v: unknown) => JSON.stringify(v, null, 2);
const clock = (ms: number) => `+${(ms / 1000).toFixed(3)}`;
const LEVEL = { info: "text-body", ok: "text-ok", warn: "text-warn", error: "text-bad" };
const PANELS: { id: Panel; label: string }[] = [
  { id: "payload", label: "Payload" },
  { id: "step", label: "Step JSON" },
  { id: "log", label: "Log" },
];

function parsePayload(text: string): { value: Json; error: null } | { value: null; error: string } {
  try {
    const value: unknown = JSON.parse(text);
    if (!value || typeof value !== "object" || Array.isArray(value)) return { value: null, error: "The payload must be a JSON object." };
    return { value: value as Json, error: null };
  } catch (e) {
    return { value: null, error: e instanceof Error ? e.message : "Invalid JSON" };
  }
}

export function Studio() {
  const [workflow, setWorkflow] = useState(WORKFLOWS[0]);
  const [draft, setDraft] = useState(() => pretty(WORKFLOWS[0].samples[0].payload));
  const [phase, setPhase] = useState<Phase>("idle");
  const [records, setRecords] = useState<Record<string, StepRecord>>({});
  const [running, setRunning] = useState<string | null>(null);
  const [selected, setSelected] = useState(WORKFLOWS[0].steps[0].id);
  const [log, setLog] = useState<LogLine[]>([]);
  const [panel, setPanel] = useState<Panel>("payload");
  const [ioTab, setIoTab] = useState<"output" | "input">("output");
  const [lastRun, setLastRun] = useState<LastRun>(null);

  const token = useRef(0); // Bumped to cancel a run in progress.
  const seed = useRef(0);
  const paused = useRef<{ ctx: StepContext; index: number; elapsed: number } | null>(null);
  const inspector = useRef<HTMLDivElement>(null);
  const logBox = useRef<HTMLDivElement>(null);
  const approval = useRef<HTMLDivElement>(null);

  useEffect(() => () => void token.current++, []);
  useEffect(() => {
    logBox.current?.scrollTo({ top: logBox.current.scrollHeight });
  }, [log]);
  useEffect(() => {
    if (phase === "waiting") approval.current?.scrollIntoView({ block: "nearest" });
  }, [phase]);

  const parsed = useMemo(() => parsePayload(draft), [draft]);
  const step = workflow.steps.find((s) => s.id === selected) ?? workflow.steps[0];
  const record = records[step.id];
  const done = Object.values(records);
  const totalMs = done.reduce((s, r) => s + r.ms, 0);
  const tokens = sumTokens(done);
  const busy = phase === "running";
  const activeSample = workflow.samples.find((s) => pretty(s.payload) === draft)?.id;

  function clearRun() {
    token.current++;
    paused.current = null;
    setPhase("idle");
    setRecords({});
    setRunning(null);
    setLog([]);
  }

  function chooseWorkflow(id: string) {
    const next = WORKFLOWS.find((w) => w.id === id);
    if (!next || next.id === workflow.id) return;
    clearRun();
    setWorkflow(next);
    setDraft(pretty(next.samples[0].payload));
    setSelected(next.steps[0].id);
    setLastRun(null);
    setPanel("payload");
  }

  function choosePayload(payload: Json) {
    clearRun();
    setDraft(pretty(payload));
    setSelected(workflow.steps[0].id);
  }

  async function play(ctx: StepContext, from: number, startMs: number) {
    const mine = ++token.current;
    let elapsed = startMs;
    setPhase("running");
    for (let i = from; i < workflow.steps.length; i++) {
      const def = workflow.steps[i];
      const at = elapsed;
      const result = executeStep(workflow, i, ctx, seed.current);
      setRunning(def.id);
      setSelected(def.id);
      setLog((l) => [...l, { at, level: "info", step: def.id, text: `${def.name} started` }]);
      await new Promise((r) => setTimeout(r, result.ms));
      if (token.current !== mine) return;

      elapsed += result.ms;
      const end = elapsed;
      const level = ({ success: "ok", skipped: "warn", waiting: "warn", failed: "error" } as const)[result.status];
      const usage = result.tokens ? [`${result.tokens.prompt} prompt + ${result.tokens.completion} completion tokens`] : [];
      setLog((l) => [...l, ...[...result.log, ...usage].map((text, n) => ({ at: end, level: n === 0 ? level : ("info" as const), step: def.id, text }))]);
      setRecords((r) => ({ ...r, [def.id]: result }));
      setRunning(null);
      ctx.outputs[def.id] = result.output;

      if (result.status === "waiting") {
        paused.current = { ctx, index: i, elapsed };
        setPhase("waiting");
        return;
      }
      if (result.status === "failed") {
        setPhase("failed");
        return;
      }
    }
    setLog((l) => [...l, { at: elapsed, level: "ok", step: "run", text: `Workflow finished in ${(elapsed / 1000).toFixed(2)} s` }]);
    setPhase("success");
  }

  function run() {
    if (!parsed.value || busy) return;
    seed.current++;
    paused.current = null;
    setRecords({});
    setLog([]);
    setIoTab("output");
    setPanel((p) => (p === "payload" ? "step" : p));
    void play({ payload: parsed.value, outputs: {}, now: new Date() }, 0, 0);
  }

  function decide(decision: Decision) {
    const p = paused.current;
    if (!p) return;
    paused.current = null;
    setLog((l) => [...l, { at: p.elapsed, level: "info", step: "approval", text: `You chose ${decision}` }]);
    void play({ ...p.ctx, decision }, p.index, p.elapsed);
  }

  function inspect(id: string) {
    setSelected(id);
    setPanel("step");
    if (window.matchMedia("(max-width: 1023px)").matches) inspector.current?.scrollIntoView({ block: "start" });
  }

  // Keep the ROI panel on the latest completed run while a new one is in progress.
  const finished = phase === "success" ? { ms: totalMs, cost: tokenCost(tokens) } : null;
  if (finished && (lastRun?.ms !== finished.ms || lastRun.cost !== finished.cost)) setLastRun(finished);

  const stepNumber = running ? workflow.steps.findIndex((s) => s.id === running) + 1 : 0;
  const phaseText = {
    idle: "Ready to run",
    running: stepNumber ? `Running step ${stepNumber} of ${workflow.steps.length}` : "Running",
    waiting: "Paused for approval",
    success: "Finished",
    failed: "Stopped with an error",
  }[phase];
  const phaseTone = { idle: "text-muted", running: "text-accent", waiting: "text-warn", success: "text-ok", failed: "text-bad" }[phase];
  const shown = (id: Panel) => (panel === id ? "flex" : "hidden lg:flex");

  return (
    <div>
      <div role="group" aria-label="Workflow templates" className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {WORKFLOWS.map((w) => {
          const active = w.id === workflow.id;
          return (
            <button
              key={w.id}
              type="button"
              aria-pressed={active}
              data-workflow={w.id}
              onClick={() => chooseWorkflow(w.id)}
              className={`cursor-pointer rounded-lg border px-3 py-2.5 text-left transition-colors sm:px-4 ${active ? "border-accent bg-accent-wash" : "border-line bg-panel hover:border-line-strong"}`}
            >
              <span className={`block text-sm font-medium ${active ? "text-accent" : "text-ink"}`}>{w.short}</span>
              <span className="mt-0.5 block text-xs leading-snug text-muted">{w.route}</span>
            </button>
          );
        })}
      </div>

      <section aria-label={workflow.name} className="card mt-3 overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:justify-between lg:px-5 lg:py-3">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-balance text-ink">{workflow.name}</h2>
            <p className="mt-0.5 text-sm text-pretty text-body">{workflow.description}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button type="button" onClick={run} disabled={busy || !parsed.value} className="btn-primary flex-1 sm:flex-none">
              {phase === "idle" || busy ? <Icons.play className="size-4" /> : <Icons.refresh className="size-4" />}
              {busy ? "Running…" : phase === "idle" ? "Run workflow" : "Run again"}
            </button>
            <button type="button" onClick={clearRun} disabled={phase === "idle"} className="btn-secondary">
              {busy ? "Stop" : "Clear"}
            </button>
          </div>
        </div>

        <Pipeline steps={workflow.steps} records={records} running={running} selected={step.id} onSelect={inspect} />

        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-line px-4 py-2 font-mono text-xs text-muted tabular-nums lg:px-5">
          <span aria-live="polite" data-phase={phase} className={`font-medium ${phaseTone}`}>
            {phaseText}
          </span>
          <span>{totalMs.toLocaleString("en-US")} ms</span>
          <span>{(tokens.prompt + tokens.completion).toLocaleString("en-US")} tokens</span>
          <span>${tokenCost(tokens).toFixed(4)}</span>
          <span className="lg:ml-auto">Simulated integrations, no data leaves your browser</span>
        </div>

        {phase === "waiting" && (
          <div ref={approval} className="flex scroll-my-4 flex-col gap-3 border-t border-line bg-warn-wash px-4 py-3 sm:flex-row sm:items-center sm:justify-between lg:px-5">
            <p className="min-w-0 text-sm text-ink">
              <span className="font-medium">This run is waiting for you.</span> <span className="text-body">{Object.values(records).find((r) => r.status === "waiting")?.preview?.body}</span>
            </p>
            <div className="flex shrink-0 gap-2">
              <button type="button" className="btn-primary flex-1" onClick={() => decide("approve")}>
                Approve bill
              </button>
              <button type="button" className="btn-secondary flex-1" onClick={() => decide("reject")}>
                Reject
              </button>
            </div>
          </div>
        )}

        <div ref={inspector} className="scroll-mt-16 border-t border-line">
          <div role="group" aria-label="Inspector view" className="grid grid-cols-3 border-b border-line lg:hidden">
            {PANELS.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={panel === p.id}
                onClick={() => setPanel(p.id)}
                className={`min-h-11 cursor-pointer border-b-2 text-sm font-medium ${panel === p.id ? "border-accent text-accent" : "border-transparent text-body"}`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="grid lg:h-[460px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)_minmax(0,1fr)] lg:divide-x lg:divide-line">
            {/* Trigger payload */}
            <div className={`${shown("payload")} min-h-0 min-w-0 flex-col`}>
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-line px-4 py-2.5">
                <label htmlFor="payload" className="text-sm font-medium text-ink">
                  Trigger payload
                </label>
                <span className="text-xs text-muted">Edit it, then run</span>
              </div>
              <div role="group" aria-label="Sample payloads" className="flex flex-wrap gap-1.5 border-b border-line px-4 py-2">
                {workflow.samples.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={activeSample === s.id}
                    onClick={() => choosePayload(s.payload)}
                    className={`min-h-9 cursor-pointer rounded-md border px-2.5 text-xs font-medium transition-colors lg:min-h-7 ${activeSample === s.id ? "border-accent bg-accent-wash text-accent" : "border-line text-body hover:border-line-strong"}`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
              <textarea
                id="payload"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                aria-invalid={!!parsed.error}
                aria-describedby="payload-status"
                className="h-80 w-full resize-none bg-panel px-4 py-3 font-mono text-base leading-relaxed text-ink [overflow-wrap:anywhere] focus-visible:-outline-offset-2 sm:text-[12px] lg:h-auto lg:min-h-0 lg:flex-1"
              />
              <p id="payload-status" className={`border-t border-line px-4 py-2 font-mono text-[11px] leading-snug [overflow-wrap:anywhere] ${parsed.error ? "bg-bad-wash text-bad" : "text-muted"}`}>
                {parsed.error ? `Invalid JSON: ${parsed.error}` : activeSample ? "Valid JSON" : "Valid JSON, edited"}
              </p>
            </div>

            {/* Step inspector */}
            <div className={`${shown("step")} min-h-0 min-w-0 flex-col`}>
              <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
                <h3 className="min-w-0 truncate text-sm font-medium text-ink">{step.name}</h3>
                <StatusLabel status={running === step.id ? "running" : (record?.status ?? "pending")} />
              </div>
              <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2">
                <div role="group" aria-label="Payload direction" className="flex gap-1.5">
                  {(["input", "output"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={ioTab === t}
                      onClick={() => setIoTab(t)}
                      className={`min-h-9 cursor-pointer rounded-md border px-2.5 text-xs font-medium capitalize transition-colors lg:min-h-7 ${ioTab === t ? "border-accent bg-accent-wash text-accent" : "border-line text-body hover:border-line-strong"}`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                {record && (
                  <span className="font-mono text-[11px] text-muted tabular-nums">
                    {record.ms} ms{record.tokens ? `, ${record.tokens.prompt} in / ${record.tokens.completion} out` : ""}
                  </span>
                )}
              </div>
              <div tabIndex={0} role="region" aria-label={`${step.name} ${ioTab}`} className="min-h-64 flex-1 overflow-y-auto px-4 py-3 lg:min-h-0">
                {record ? (
                  <>
                    {ioTab === "output" && record.preview && (
                      <div className="mb-3 rounded-md border border-line bg-paper p-3">
                        <p className="text-xs text-muted">{record.preview.channel}</p>
                        {record.preview.title && <p className="mt-1 text-sm font-medium text-ink">{record.preview.title}</p>}
                        <p className="mt-1 text-sm leading-relaxed whitespace-pre-line text-body [overflow-wrap:anywhere]">{record.preview.body}</p>
                      </div>
                    )}
                    <JsonView value={ioTab === "input" ? record.input : record.output} />
                  </>
                ) : (
                  <div className="text-sm leading-relaxed text-body">
                    <p>{step.description}</p>
                    <p className="mt-2 text-muted">{running === step.id ? "Working on it…" : "Run the workflow to see this step's JSON."}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Execution log */}
            <div className={`${shown("log")} min-h-0 min-w-0 flex-col`}>
              <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
                <h3 className="text-sm font-medium text-ink">Execution log</h3>
                <span className="font-mono text-[11px] text-muted">{log.length} lines</span>
              </div>
              <div ref={logBox} tabIndex={0} role="region" aria-label="Execution log" className="min-h-64 flex-1 overflow-y-auto px-4 py-3 font-mono text-[11.5px] leading-relaxed lg:min-h-0">
                {log.length === 0 ? (
                  <p className="font-sans text-sm text-muted">Each step writes here as it runs.</p>
                ) : (
                  <ol className="space-y-1.5">
                    {log.map((l, i) => (
                      <li key={i} className="grid grid-cols-[52px_minmax(0,1fr)] gap-2">
                        <span className="text-muted tabular-nums">{clock(l.at)}</span>
                        <span className="[overflow-wrap:anywhere]">
                          <span className="text-muted">{l.step}</span> <span className={LEVEL[l.level]}>{l.text}</span>
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <RoiSummary key={workflow.id} defaults={workflow.roi} lastRun={lastRun} />
    </div>
  );
}
