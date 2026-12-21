"use client";

import { Fragment, useEffect, useState } from "react";
import { Icons } from "@/components/icons";
import type { StepDef, StepRecord, StepStatus } from "@/lib/workflows/types";

const STATUS: Record<StepStatus, { label: string; tone: string }> = {
  pending: { label: "Pending", tone: "text-muted" },
  running: { label: "Running", tone: "text-accent" },
  success: { label: "Success", tone: "text-ok" },
  skipped: { label: "Skipped", tone: "text-muted" },
  waiting: { label: "Needs you", tone: "text-warn" },
  failed: { label: "Failed", tone: "text-bad" },
};

export function StatusLabel({ status }: { status: StepStatus }) {
  const { label, tone } = STATUS[status];
  const Glyph = { success: Icons.check, failed: Icons.close, waiting: Icons.pause, skipped: Icons.skip, pending: null, running: null }[status];
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 text-xs font-medium ${tone}`}>
      {Glyph ? (
        <Glyph className="size-3.5" />
      ) : (
        <span aria-hidden className={status === "running" ? "size-3 animate-spin rounded-full border-2 border-accent/25 border-t-accent" : "size-2 rounded-full border border-line-strong"} />
      )}
      {label}
    </span>
  );
}

/** Counts up while a step is running. Mounted only for the running step. */
function ElapsedMs() {
  const [ms, setMs] = useState(0);
  useEffect(() => {
    const start = performance.now();
    const t = setInterval(() => setMs(Math.round(performance.now() - start)), 50);
    return () => clearInterval(t);
  }, []);
  return <>{ms} ms</>;
}

const frame: Record<StepStatus, string> = {
  pending: "border-line",
  running: "border-accent",
  success: "border-line-strong",
  skipped: "border-dashed border-line-strong",
  waiting: "border-warn",
  failed: "border-bad",
};

export function Pipeline({
  steps,
  records,
  running,
  selected,
  onSelect,
}: {
  steps: StepDef[];
  records: Partial<Record<string, StepRecord>>;
  running: string | null;
  selected: string;
  onSelect: (id: string) => void;
}) {
  return (
    <ol className="canvas-grid flex flex-col px-4 py-5 lg:flex-row lg:items-stretch lg:px-5" aria-label="Workflow steps">
      {steps.map((step, i) => {
        const record = records[step.id];
        const status: StepStatus = running === step.id ? "running" : (record?.status ?? "pending");
        const reached = status !== "pending";
        const Icon = Icons[step.icon];
        const tokens = record?.tokens ? record.tokens.prompt + record.tokens.completion : null;
        return (
          <Fragment key={step.id}>
            {i > 0 && (
              <li aria-hidden className="relative mx-auto h-5 w-px shrink-0 lg:mx-0 lg:h-auto lg:w-6 xl:w-7">
                <span className={`absolute inset-0 transition-colors lg:top-1/2 lg:bottom-auto lg:h-px ${reached ? "bg-accent" : "bg-line-strong"}`} />
                {status === "running" && <span className="packet" />}
              </li>
            )}
            <li className="min-w-0 lg:flex-1">
              <button
                type="button"
                onClick={() => onSelect(step.id)}
                aria-pressed={selected === step.id}
                data-step={step.id}
                data-status={status}
                className={`flex h-full w-full cursor-pointer flex-col rounded-lg border bg-panel p-3 text-left transition-[border-color,box-shadow] hover:border-ink/40 ${frame[status]} ${
                  selected === step.id ? "shadow-[0_0_0_3px_rgba(31,75,216,0.14)]" : ""
                }`}
              >
                <span className="grid w-full grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-x-3 lg:grid-cols-[minmax(0,1fr)_auto]">
                  <span className={`grid size-7 shrink-0 place-items-center rounded-md border ${step.kind === "ai" ? "border-accent/25 bg-accent-wash text-accent" : "border-line bg-paper text-body"}`}>
                    <Icon className="size-4" />
                  </span>
                  <span className="min-w-0 lg:order-3 lg:col-span-2 lg:mt-2.5">
                    <span className="block text-sm leading-snug font-medium text-ink">{step.name}</span>
                    <span className="mt-0.5 block text-xs text-muted">{step.app}</span>
                  </span>
                  <StatusLabel status={status} />
                </span>
                <span className={`mt-2 pl-10 text-xs leading-snug lg:pl-0 [overflow-wrap:anywhere] lg:min-h-8 ${status === "failed" ? "text-bad" : "text-body"} ${record ? "" : "hidden lg:block"}`}>{record?.summary}</span>
                <span className="mt-auto flex w-full flex-wrap justify-between gap-x-2 pt-1.5 pl-10 lg:pl-0 lg:pt-2 font-mono text-[11px] text-muted tabular-nums">
                  <span>{status === "running" ? <ElapsedMs /> : record ? `${record.ms} ms` : "– ms"}</span>
                  {step.promptOverhead && <span>{tokens === null ? "– tokens" : `${tokens.toLocaleString("en-US")} tokens`}</span>}
                </span>
              </button>
            </li>
          </Fragment>
        );
      })}
    </ol>
  );
}
