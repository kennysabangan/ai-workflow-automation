"use client";

import { ArrowLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { APPS, getApp } from "@/lib/zaps/apps";
import type { EventDef } from "@/lib/zaps/types";
import { AppIcon } from "../ui/AppIcon";
import { Modal, SearchBox } from "../ui/ui";
import { Empty } from "../views/shared";

export type PickerMode = { kind: "trigger" | "action"; title: string };

export function AppPicker({ mode, onClose, onPick }: { mode: PickerMode | null; onClose: () => void; onPick: (app: string, event: string) => void }) {
  return (
    <Modal open={Boolean(mode)} title={mode?.title ?? "Add a step"} onClose={onClose} wide>
      {mode && <Picker kind={mode.kind} onPick={onPick} />}
    </Modal>
  );
}

function Picker({ kind, onPick }: { kind: EventDef["kind"]; onPick: (app: string, event: string) => void }) {
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState<string | null>(null);
  const app = getApp(chosen);
  const q = query.trim().toLowerCase();
  const apps = APPS.map((a) => ({ ...a, events: a.events.filter((e) => e.kind === kind) }))
    .filter((a) => a.events.length)
    .filter((a) => !q || [a.name, a.category, ...a.events.map((e) => e.label)].some((t) => t.toLowerCase().includes(q)));

  if (app) {
    return (
      <div className="min-h-0 overflow-y-auto p-5">
        <button type="button" onClick={() => setChosen(null)} className="-ml-1 mb-3 inline-flex touch:min-h-11 items-center gap-1.5 rounded px-1 text-[13px] font-medium text-muted hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden /> All apps
        </button>
        <p className="mb-3 text-sm text-muted">{kind === "trigger" ? `What should happen in ${app.name} to start this Zap?` : `What should ${app.name} do?`}</p>
        <ul className="space-y-2">
          {app.events
            .filter((e) => e.kind === kind)
            .map((e) => (
              <li key={e.id}>
                <button type="button" onClick={() => onPick(app.id, e.id)} className="flex w-full items-center gap-3 rounded-lg border border-line p-3 text-left transition-colors hover:border-orange hover:bg-row">
                  <AppIcon app={app.id} size={36} />
                  <span className="min-w-0 flex-1 text-sm font-semibold">{e.label}</span>
                  <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden />
                </button>
              </li>
            ))}
        </ul>
      </div>
    );
  }

  return (
    <>
      <div className="flex px-5 pt-4 pb-3">
        <SearchBox value={query} onChange={setQuery} label="Search apps" autoFocus />
      </div>
      <div className="min-h-0 overflow-y-auto px-5 pb-5">
        {apps.length === 0 && (
          <Empty title="No apps found" onClear={() => setQuery("")}>
            Try another name.
          </Empty>
        )}
        <ul className="grid gap-2 sm:grid-cols-2">
          {apps.map((a) => (
            <li key={a.id}>
              <button
                type="button"
                onClick={() => (a.events.length === 1 ? onPick(a.id, a.events[0].id) : setChosen(a.id))}
                className="flex w-full items-center gap-3 rounded-lg border border-line p-2.5 text-left transition-colors hover:border-orange hover:bg-row"
              >
                <AppIcon app={a.id} size={36} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{a.name}</span>
                  <span className="block truncate text-xs text-muted">{a.events.length === 1 ? a.events[0].label : `${a.events.length} ways to use it`}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
