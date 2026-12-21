"use client";

import { useState } from "react";
import { usd } from "@/lib/workflows/engine";
import type { RoiDefaults } from "@/lib/workflows/types";

export type LastRun = { ms: number; cost: number } | null;

function Slider({ label, value, min, max, step = 1, format, onChange }: { label: string; value: number; min: number; max: number; step?: number; format: (n: number) => string; onChange: (n: number) => void }) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-3 text-sm text-body">
        {label}
        <span className="font-mono text-[13px] text-ink tabular-nums">{format(value)}</span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="mt-1 block h-6 w-full cursor-pointer accent-accent" />
    </label>
  );
}

/** Remounted (via key) when the template changes, so the sliders start from that template's defaults. */
export function RoiSummary({ defaults, lastRun }: { defaults: RoiDefaults; lastRun: LastRun }) {
  const [runs, setRuns] = useState(defaults.runsPerMonth);
  const [minutes, setMinutes] = useState(defaults.manualMinutes);
  const [rate, setRate] = useState(defaults.hourlyCost);

  const hours = (runs * Math.max(0, minutes - defaults.residualMinutes)) / 60;
  const reworkAvoided = Math.round((runs * (defaults.errorBefore - defaults.errorAfter)) / 100);
  const reduction = Math.round((1 - defaults.errorAfter / defaults.errorBefore) * 100);

  const figures = [
    { label: "Hours saved per month", value: hours.toLocaleString("en-US", { maximumFractionDigits: hours < 100 ? 1 : 0 }), note: `${usd(hours * rate).replace(/\.\d+$/, "")} of staff time` },
    { label: "Fewer errors", value: `${reduction}%`, note: `${defaults.errorBefore}% to ${defaults.errorAfter}% assumed, about ${reworkAvoided} fewer fixes` },
    { label: "Latency per run", value: lastRun ? `${(lastRun.ms / 1000).toFixed(2)} s` : "–", note: lastRun ? `versus ${minutes} min by hand` : "Run the workflow to measure" },
    { label: "Model cost per month", value: lastRun ? usd(lastRun.cost * runs) : "–", note: lastRun ? `${usd(lastRun.cost).replace("$0.00", "under $0.01")} for the last run` : "Run the workflow to measure" },
  ];

  return (
    <section aria-label="Return on investment estimate" className="card mt-4 grid overflow-hidden lg:grid-cols-[320px_1fr]">
      <div className="space-y-3 border-b border-line p-4 sm:p-5 lg:border-r lg:border-b-0">
        <h2 className="text-base font-semibold text-ink">What it would save you</h2>
        <Slider label="Runs per month" value={runs} min={10} max={defaults.maxRuns} step={10} format={(n) => n.toLocaleString("en-US")} onChange={setRuns} />
        <Slider label="Minutes per run by hand" value={minutes} min={1} max={120} format={(n) => `${n} min`} onChange={setMinutes} />
        <Slider label="Hourly staff cost" value={rate} min={15} max={150} format={(n) => `$${n}`} onChange={setRate} />
      </div>
      <div className="flex min-w-0 flex-col">
        <dl className="grid flex-1 grid-cols-2 gap-px bg-line xl:grid-cols-4">
          {figures.map((f) => (
            <div key={f.label} className="min-w-0 bg-panel p-4 sm:p-5">
              <dt className="text-sm text-body">{f.label}</dt>
              <dd className="mt-1 text-2xl font-semibold tracking-tight text-ink tabular-nums sm:text-[28px]">{f.value}</dd>
              <dd className="mt-1 text-xs leading-snug text-muted">{f.note}</dd>
            </div>
          ))}
        </dl>
        <p className="border-t border-line px-4 py-2.5 text-xs leading-relaxed text-muted sm:px-5">
          An estimate, not a promise. It allows {defaults.residualMinutes} min per run for human review. Latency is simulated at typical API speeds. Token cost assumes $3 in and $15 out per million.
        </p>
      </div>
    </section>
  );
}
