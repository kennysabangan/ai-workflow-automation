"use client";

import { useState } from "react";
import { APPS, getApp } from "@/lib/zaps/apps";
import { blankStep, defaultConfig, runSteps } from "@/lib/zaps/engine";
import type { AppDef, Step } from "@/lib/zaps/types";
import { appsOf, useStore } from "../store";
import { AppIcon } from "../ui/AppIcon";
import { SearchBox } from "../ui/ui";
import { Empty } from "./shared";

/** A two-step Zap with this app already in place. */
function starter(app: AppDef): Step[] {
  const event = app.events[0];
  if (event.kind === "trigger") return [{ ...blankStep(), app: app.id, event: event.id, config: defaultConfig(event) }, blankStep()];
  const form = getApp("typeform")!;
  const first = { ...blankStep(), app: form.id, event: form.events[0].id, config: defaultConfig(form.events[0]) };
  return [first, { ...blankStep(), app: app.id, event: event.id, config: defaultConfig(event, Object.keys(runSteps([first]).data)) }];
}

export function AppsView() {
  const { zaps, createZap } = useStore();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const shown = APPS.filter((a) => !q || [a.name, a.category, a.description].some((t) => t.toLowerCase().includes(q)));
  return (
    <div className="page">
      <h1 className="page-title">Apps</h1>
      <p className="mt-1 text-base text-muted">Connect the tools you already use.</p>
      <div className="mt-5 flex">
        <SearchBox value={query} onChange={setQuery} label="Search apps" />
      </div>
      {shown.length === 0 && <Empty title="No apps found" onClear={() => setQuery("")}>Try another name.</Empty>}
      <ul className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {shown.map((app) => {
          const used = zaps.filter((z) => appsOf(z).includes(app.id)).length;
          return (
            <li key={app.id} className="card flex min-w-0 flex-col p-4 transition-colors hover:border-line-hover">
              <div className="flex items-center gap-3">
                <AppIcon app={app.id} />
                <div className="min-w-0">
                  <h2 className="truncate text-[15px] font-semibold">{app.name}</h2>
                  <p className="text-xs text-muted">{app.category}</p>
                </div>
              </div>
              <p className="mt-3 mb-4 text-[13px] text-muted">{app.description}</p>
              <div className="mt-auto flex items-center justify-between gap-3">
                <span className="text-xs text-muted tabular-nums">{used === 0 ? "Not used yet" : `Used in ${used} ${used === 1 ? "Zap" : "Zaps"}`}</span>
                <button type="button" className="btn-outline" aria-label={`Use ${app.name} in a new Zap`} onClick={() => createZap(`My ${app.name} Zap`, starter(app))}>
                  Use in a Zap
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
