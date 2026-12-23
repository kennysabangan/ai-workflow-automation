"use client";

import { Plus } from "lucide-react";
import { useSyncExternalStore } from "react";
import { TEMPLATES } from "@/lib/zaps/seed";
import { ago, appsOf, useStore } from "../store";
import { AppChain } from "../ui/AppIcon";
import { useMedia } from "../ui/hooks";
import { TemplateCard, ZapMenu, ZapSwitch } from "./shared";

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
};

export function HomeView({ onCreate }: { onCreate: () => void }) {
  const { zaps, totals } = useStore();
  const wide = useMedia("(min-width: 640px)", true);
  const hello = useSyncExternalStore(
    () => () => {},
    greeting,
    () => "Good morning",
  );
  const hours = Math.round(totals.minutes / 60);
  const totalsRow = [
    ["Zaps on", `${zaps.filter((z) => z.on).length} of ${zaps.length}`],
    ["Tasks this month", totals.tasks.toLocaleString("en-US")],
    ["Saved this month", `${hours} hours`],
  ];

  return (
    <div className="page">
      <div className="flex items-center justify-between gap-3">
        <h1 className="page-title">{hello}</h1>
        <button type="button" onClick={onCreate} className="btn-primary lg:hidden">
          <Plus className="size-4" aria-hidden />
          Create Zap
        </button>
      </div>
      <p className="mt-1 text-base text-balance text-muted">Automate the repetitive work between the apps you already use.</p>

      <dl className="mt-6 grid grid-cols-3 divide-x divide-line rounded-lg border border-line">
        {totalsRow.map(([label, value]) => (
          <div key={label} className="flex min-w-0 flex-col-reverse justify-end px-3 py-3 sm:px-5 sm:py-4">
            <dt className="text-xs text-muted sm:text-[13px]">{label}</dt>
            <dd className="text-lg leading-7 font-semibold tabular-nums sm:text-xl">{value}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="your-zaps" className="mt-8">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 id="your-zaps" className="text-base font-semibold">
            Your Zaps
          </h2>
          <a href="#/zaps" className="inline-flex items-center text-sm font-semibold text-orange-hover hover:underline touch:-my-3 touch:min-h-11">
            See all Zaps
          </a>
        </div>
        <ul className="card divide-y divide-line">
          {zaps.slice(0, 6).map((zap) => (
            <li key={zap.id} className="relative flex items-center gap-3 px-3.5 py-3 transition-colors first:rounded-t-lg last:rounded-b-lg hover:bg-row sm:gap-4 sm:px-5">
              <AppChain apps={appsOf(zap)} size={32} max={wide ? 4 : 2} className="sm:w-[116px]" />
              <div className="min-w-0 flex-1">
                <a href={`#/zaps/${zap.id}`} className="line-clamp-2 text-sm text-balance font-semibold after:absolute after:inset-0 after:rounded-lg sm:line-clamp-1">
                  {zap.name}
                </a>
                <p className="mt-0.5 truncate text-xs text-muted tabular-nums sm:hidden">{ago(zap.lastRun)}</p>
              </div>
              <p className="hidden w-44 shrink-0 text-[13px] text-muted tabular-nums sm:block">{zap.lastRun === null ? "Has not run yet" : `Last run ${ago(zap.lastRun).toLowerCase()}`}</p>
              <span className="relative z-10 flex items-center gap-2 sm:gap-4">
                <ZapSwitch zap={zap} />
                <ZapMenu zap={zap} />
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="start-template" className="mt-8">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 id="start-template" className="text-base font-semibold">
            Start from a template
          </h2>
          <a href="#/templates" className="inline-flex items-center text-sm font-semibold text-orange-hover hover:underline touch:-my-3 touch:min-h-11">
            See all templates
          </a>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {TEMPLATES.slice(0, 4).map((t) => (
            <TemplateCard key={t.id} template={t} />
          ))}
        </div>
      </section>
    </div>
  );
}
