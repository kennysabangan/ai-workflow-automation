"use client";

import { Copy, MoreHorizontal, Pencil, Power, Trash2 } from "lucide-react";
import type { Template } from "@/lib/zaps/seed";
import type { Zap } from "@/lib/zaps/types";
import { appsOf, useStore } from "../store";
import { AppChain } from "../ui/AppIcon";
import { Menu, Switch } from "../ui/ui";

export function ZapSwitch({ zap }: { zap: Zap }) {
  const { toggleZap } = useStore();
  return (
    <span className="flex items-center gap-2">
      <Switch on={zap.on} onChange={() => toggleZap(zap)} label={`${zap.name} is ${zap.on ? "on" : "off"}`} />
      <span className={`hidden w-6 text-[13px] font-medium sm:inline ${zap.on ? "text-ok" : "text-muted"}`}>{zap.on ? "On" : "Off"}</span>
    </span>
  );
}

export function ZapMenu({ zap }: { zap: Zap }) {
  const { askRename, duplicateZap, toggleZap, deleteZap } = useStore();
  const icon = "size-4 shrink-0";
  return (
    <Menu
      label={`More options for ${zap.name}`}
      trigger={<MoreHorizontal className="size-4.5" />}
      items={[
        { label: "Rename", icon: <Pencil className={icon} />, onSelect: () => askRename(zap) },
        { label: "Duplicate", icon: <Copy className={icon} />, onSelect: () => duplicateZap(zap) },
        { label: zap.on ? "Turn off" : "Turn on", icon: <Power className={icon} />, onSelect: () => toggleZap(zap) },
        { label: "Delete", icon: <Trash2 className={icon} />, onSelect: () => deleteZap(zap), danger: true },
      ]}
    />
  );
}

export function TemplateCard({ template, heading: Heading = "h3" }: { template: Template; heading?: "h2" | "h3" }) {
  const { createZap } = useStore();
  return (
    <article className="card flex min-w-0 flex-col p-4 transition-colors hover:border-line-hover">
      <AppChain apps={appsOf(template)} size={36} />
      <Heading className="mt-4 text-[15px] leading-5 font-semibold">{template.name}</Heading>
      <p className="mt-1 mb-4 text-[13px] text-muted">{template.description}</p>
      <button type="button" className="btn-outline mt-auto w-full" aria-label={`Use template: ${template.name}`} onClick={() => createZap(template.name, template.steps)}>
        Use template
      </button>
    </article>
  );
}

/** Shown when a link points at something that is no longer here. */
export function Missing({ what }: { what: string }) {
  return (
    <p role="status" className="mt-5 rounded-lg border border-line-strong bg-canvas px-4 py-3 text-sm text-ink-80">
      We could not find that {what}. This demo starts fresh each time the page reloads, so anything you added is cleared.
    </p>
  );
}

export function Empty({ title, onClear, children }: { title: string; onClear?: () => void; children?: React.ReactNode }) {
  return (
    <div className="px-5 py-14 text-center">
      <p className="text-base font-semibold">{title}</p>
      <p className="mt-1 text-sm text-muted">{children}</p>
      {onClear && (
        <button type="button" onClick={onClear} className="btn-outline mt-4">
          Clear search
        </button>
      )}
    </div>
  );
}
