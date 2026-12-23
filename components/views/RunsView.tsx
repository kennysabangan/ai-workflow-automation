"use client";

import { ChevronRight, X } from "lucide-react";
import { useState } from "react";
import type { ZapRun } from "@/lib/zaps/types";
import { ago, go, useStore } from "../store";
import { AppChain, AppIcon } from "../ui/AppIcon";
import { DoneCheck, Drawer, SearchBox, Select, StatusTag, TechnicalDetails } from "../ui/ui";
import { Empty, Missing } from "./shared";

function started(run: ZapRun, now: number) {
  const time = run.startedAt ?? now - (run.minutesAgo ?? 0) * 60_000;
  const d = new Date(time);
  const day = (t: number) => new Date(t).toDateString();
  const clock = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  const date = day(time) === day(now) ? "Today" : day(time) === day(now - 86_400_000) ? "Yesterday" : d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return { full: `${date}, ${clock}`, ago: ago(Math.max(0, Math.floor((now - time) / 60_000))) };
}

const completed = (run: ZapRun) => `${run.steps.filter((s) => s.status === "done").length} of ${run.steps.length}`;
const GRID = "md:grid md:grid-cols-[88px_minmax(0,1fr)_112px_148px_116px_20px] md:gap-4";

export function RunsView({ openId }: { openId?: string }) {
  const { runs, zaps } = useStore();
  const [now] = useState(() => Date.now());
  const [query, setQuery] = useState("");
  const [zapId, setZapId] = useState("all");
  const open = runs.find((r) => r.id === openId);
  // Keep the last run around so the drawer still has content while it slides away.
  const [last, setLast] = useState(open);
  if (open && open !== last) setLast(open);

  const q = query.trim().toLowerCase();
  const shown = runs.filter((r) => zapId === "all" || r.zapId === zapId).filter((r) => !q || [r.zapName, ...r.steps.map((s) => s.sentence)].some((t) => t.toLowerCase().includes(q)));
  const names = [...new Map(runs.map((r) => [r.zapId, r.zapName]))];

  return (
    <div className="page">
      <h1 className="page-title">Zap runs</h1>
      <p className="mt-1 text-base text-muted">See everything your Zaps have done for you.</p>
      {openId && !open && <Missing what="run" />}

      <div className="mt-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_280px]">
        <SearchBox value={query} onChange={setQuery} label="Search by Zap, person or company" />
        <Select hideLabel label="Show runs from" value={zapId} onChange={setZapId} options={[{ value: "all", label: "All Zaps" }, ...names.map(([value, label]) => ({ value, label }))]} />
      </div>

      <div role="table" aria-label="Zap runs" className="card mt-4">
        <div role="row" className={`hidden rounded-t-lg border-b border-line bg-soft px-5 py-2.5 text-[13px] font-medium text-muted ${GRID}`}>
          {["Status", "Zap", "Apps", "Started", "Steps completed"].map((h) => (
            <span role="columnheader" key={h}>
              {h}
            </span>
          ))}
          <span role="columnheader">
            <span className="sr-only">Details</span>
          </span>
        </div>
        {shown.length === 0 && <Empty title="No runs found" onClear={() => (setQuery(""), setZapId("all"))}>Try another name, or test a Zap to add a run.</Empty>}
        {shown.map((run) => {
          const when = started(run, Math.max(now, run.startedAt ?? 0));
          return (
            <div role="row" key={run.id} className={`relative flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line px-4 py-3 transition-colors last:rounded-b-lg last:border-b-0 hover:bg-row md:px-5 ${GRID}`}>
              <span role="cell" className="order-2 md:order-none">
                <StatusTag>Success</StatusTag>
              </span>
              <span role="cell" className="order-1 w-full min-w-0 pr-6 md:order-none md:w-auto md:pr-0">
                <a href={`#/runs/${run.id}`} className="block truncate text-sm font-semibold after:absolute after:inset-0">
                  {run.zapName}
                </a>
                <span className="mt-0.5 block truncate text-xs text-muted">{run.steps[0]?.sentence}</span>
              </span>
              <span role="cell" className="hidden md:block">
                <AppChain apps={run.steps.map((s) => s.app)} size={30} />
              </span>
              <span role="cell" className="order-3 text-[13px] text-muted tabular-nums md:order-none">
                {when.full}
              </span>
              <span role="cell" className="order-4 ml-auto text-[13px] text-muted tabular-nums md:order-none md:ml-0 md:text-sm md:text-ink">
                {completed(run)}
              </span>
              <ChevronRight className="absolute top-3.5 right-3 size-4 text-faint md:static" aria-hidden />
            </div>
          );
        })}
      </div>

      <Drawer open={Boolean(open)} side="right" label="Zap run" width={460} onClose={() => go("runs")}>
        {last && <RunDetails run={last} now={Math.max(now, last.startedAt ?? 0)} canOpen={zaps.some((z) => z.id === last.zapId)} />}
      </Drawer>
    </div>
  );
}

function RunDetails({ run, now, canOpen }: { run: ZapRun; now: number; canOpen: boolean }) {
  const when = started(run, now);
  return (
    <>
      <div className="border-b border-line px-5 py-4">
        <div className="flex items-start justify-between gap-3">
          <StatusTag>Success</StatusTag>
          <button type="button" aria-label="Close" onClick={() => go("runs")} className="btn-icon -mt-1.5 -mr-2 touch:-mt-3">
            <X className="size-4.5" />
          </button>
        </div>
        <h2 className="mt-1 text-base font-semibold break-words">{run.zapName}</h2>
        <p className="mt-0.5 text-[13px] text-muted tabular-nums">
          {when.full} ({when.ago.toLowerCase()})
        </p>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
        <p className="mb-4 text-[13px] font-medium text-muted tabular-nums">Steps completed: {completed(run)}</p>
        <ol>
          {run.steps.map((s, i) => (
            <li key={i} className="relative flex gap-3 pb-6 last:pb-2">
              {i < run.steps.length - 1 && <span className="absolute top-9 bottom-0 left-[17px] w-0.5 bg-line-strong" aria-hidden />}
              <AppIcon app={s.app} size={36} />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold">{s.title}</h3>
                  {s.status === "done" && (
                    <>
                      <DoneCheck size={18} />
                      <span className="sr-only">Done</span>
                    </>
                  )}
                </div>
                <p className="mt-0.5 text-sm break-words text-muted">{s.sentence}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="h-4" />
        <TechnicalDetails value={run.steps.map(({ title, input, output }) => ({ step: title, input, output }))} />
      </div>
      {canOpen && (
        <div className="border-t border-line px-5 py-3">
          <a href={`#/zaps/${run.zapId}`} className="btn-outline w-full">
            Open this Zap
          </a>
        </div>
      )}
    </>
  );
}
