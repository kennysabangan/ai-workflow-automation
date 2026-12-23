"use client";

import { ArrowDown, ArrowUp, Plus } from "lucide-react";
import { useState } from "react";
import { getApp } from "@/lib/zaps/apps";
import type { Zap } from "@/lib/zaps/types";
import { ago, appsOf, useStore } from "../store";
import { AppChain } from "../ui/AppIcon";
import { Chips, SearchBox, Select } from "../ui/ui";
import { Empty, Missing, ZapMenu, ZapSwitch } from "./shared";

type SortKey = "name" | "apps" | "status" | "last" | "runs";
const COLUMNS: { key: SortKey; label: string }[] = [
  { key: "name", label: "Name" },
  { key: "apps", label: "Apps" },
  { key: "status", label: "Status" },
  { key: "last", label: "Last run" },
  { key: "runs", label: "Runs this month" },
];
const firstApp = (z: Zap) => getApp(z.steps[0]?.app)?.name ?? "";
const COMPARE: Record<SortKey, (a: Zap, b: Zap) => number> = {
  name: (a, b) => a.name.localeCompare(b.name),
  apps: (a, b) => firstApp(a).localeCompare(firstApp(b)),
  status: (a, b) => Number(b.on) - Number(a.on),
  last: (a, b) => (a.lastRun ?? 1e12) - (b.lastRun ?? 1e12),
  runs: (a, b) => b.runs - a.runs,
};
const GRID = "md:grid md:grid-cols-[minmax(0,1fr)_128px_96px_120px_136px_40px] md:gap-4";

export function ZapsView({ onCreate, missing }: { onCreate: () => void; missing: boolean }) {
  const { zaps } = useStore();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState<{ key: SortKey; flip: boolean }>({ key: "last", flip: false });

  const q = query.trim().toLowerCase();
  const rows = zaps
    .filter((z) => filter === "all" || (filter === "on") === z.on)
    .filter((z) => !q || [z.name, ...appsOf(z).map((a) => getApp(a)?.name ?? "")].some((t) => t.toLowerCase().includes(q)))
    .sort((a, b) => COMPARE[sort.key](a, b) * (sort.flip ? -1 : 1));
  const onCount = zaps.filter((z) => z.on).length;

  return (
    <div className="page">
      <div className="flex items-center justify-between gap-3">
        <h1 className="page-title">Zaps</h1>
        <button type="button" onClick={onCreate} className="btn-primary lg:hidden">
          <Plus className="size-4" aria-hidden />
          Create Zap
        </button>
      </div>
      {missing && <Missing what="Zap" />}

      <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center">
        <SearchBox value={query} onChange={setQuery} label="Search by name or app" />
        <div className="flex items-center justify-between gap-2">
          <Chips
            label="Show"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: `All (${zaps.length})` },
              { value: "on", label: `On (${onCount})` },
              { value: "off", label: `Off (${zaps.length - onCount})` },
            ]}
          />
          <div className="max-w-44 min-w-0 flex-1 md:hidden">
            <Select hideLabel label="Sort by" value={sort.key} onChange={(v) => setSort({ key: v as SortKey, flip: false })} options={COLUMNS.map((c) => ({ value: c.key, label: c.key === "runs" ? "Runs" : c.label }))} />
          </div>
        </div>
      </div>

      <div role="table" aria-label="Your Zaps" className="card mt-4">
        <div role="row" className={`hidden rounded-t-lg border-b border-line bg-soft px-5 py-2 ${GRID}`}>
          {COLUMNS.map((c) => {
            const active = sort.key === c.key;
            const Arrow = sort.flip ? ArrowUp : ArrowDown;
            return (
              <span role="columnheader" key={c.key} aria-sort={active ? (sort.flip ? "descending" : "ascending") : "none"}>
                <button type="button" onClick={() => setSort({ key: c.key, flip: active && !sort.flip })} className={`-mx-1.5 inline-flex items-center gap-1 rounded px-1.5 py-1 text-[13px] font-medium hover:text-ink ${active ? "text-ink" : "text-muted"}`}>
                  {c.label}
                  <Arrow className={`size-4 ${active ? "" : "opacity-0"}`} aria-hidden />
                </button>
              </span>
            );
          })}
          <span role="columnheader">
            <span className="sr-only">Options</span>
          </span>
        </div>
        {rows.length === 0 && <Empty title="No Zaps found" onClear={() => (setQuery(""), setFilter("all"))}>Try another name, or create a new Zap.</Empty>}
        {rows.map((zap) => (
          <div role="row" key={zap.id} className={`relative flex items-center gap-3 border-b border-line px-3.5 py-3 transition-colors last:rounded-b-lg last:border-b-0 hover:bg-row md:px-5 ${GRID}`}>
            <span role="cell" className="min-w-0 flex-1">
              <a href={`#/zaps/${zap.id}`} className="line-clamp-2 text-sm font-semibold after:absolute after:inset-0 md:line-clamp-1" title={zap.name}>
                {zap.name}
              </a>
              <span className="mt-0.5 block truncate text-xs text-muted tabular-nums md:hidden">
                {ago(zap.lastRun)}, {zap.runs} runs this month
              </span>
            </span>
            <span role="cell" className="hidden md:block">
              <AppChain apps={appsOf(zap)} size={30} />
            </span>
            <span role="cell" className="relative z-10">
              <ZapSwitch zap={zap} />
            </span>
            <span role="cell" className="hidden text-[13px] text-muted tabular-nums md:block">
              {ago(zap.lastRun)}
            </span>
            <span role="cell" className="hidden text-sm tabular-nums md:block">
              {zap.runs}
            </span>
            <span role="cell" className="relative z-10">
              <ZapMenu zap={zap} />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
